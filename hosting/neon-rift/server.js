#!/usr/bin/env node
// NEON RIFT — multiplayer host server
// Zero dependencies. Requires Node.js 16+.
//   node server.js            (port 8080)
//   node server.js 9000       (custom port)
// Serves neon_rift.html and relays game traffic. Any number of players can host their own
// lobby at the same time; each lobby has a 4-letter code and up to 10 players.
// GET /lobbies returns the open lobbies as JSON (used by the game menu and the portfolio).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const zlib = require('zlib');

const PORT = parseInt(process.argv[2] || process.env.PORT || '8080', 10);
const GAME_FILE = path.join(__dirname, 'neon_rift.html');
const MAX_PLAYERS = 10;
const MAX_FRAME = 4 * 1024 * 1024;
const MAX_ROOMS = 30;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  return out;
}
let publicIp = null;
(async () => {
  try {
    if (typeof fetch !== 'function') return;
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch('https://api.ipify.org', { signal: ctl.signal }); clearTimeout(t);
    const ip = (await r.text()).trim(); if (/^[0-9a-f.:]+$/i.test(ip)) { publicIp = ip; console.log('  Public IP detected:  http://' + ip + ':' + PORT + '   (needs TCP port ' + PORT + ' forwarded on your router)'); }
  } catch (e) { /* offline or blocked: friends can still use your IP manually */ }
})();

// ---------------------------------------------------------------- announcement (set from /admin)
const ANN_FILE = path.join(__dirname, 'announcement.json');
let announcement = null;
try { announcement = JSON.parse(fs.readFileSync(ANN_FILE, 'utf8')); } catch (e) { /* none yet */ }
function currentAnnouncement() {
  if (announcement && announcement.until && Date.parse(announcement.until) < Date.now()) return null;
  return announcement;
}
function setAnnouncement(a) {
  announcement = a;
  try { if (a) fs.writeFileSync(ANN_FILE, JSON.stringify(a)); else if (fs.existsSync(ANN_FILE)) fs.unlinkSync(ANN_FILE); } catch (e) { console.error('announcement save failed: ' + e.message); }
}
// Requests from this machine that did not come through Caddy (Caddy adds X-Forwarded-For).
function isLocalReq(req) { return /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress || '') && !req.headers['x-forwarded-for']; }

// ---------------------------------------------------------------- leaderboard
// Shared by the website and the Android app. Saved to leaderboard.json next to this file.
//   wave   solo: best wave reached (per player)
//   score  solo: best score (kills x10 + bosses x500 + wave x200, x1.5 on HARD; computed here, not trusted from the game)
//   mp     multiplayer: total kills, recorded by this server from the host's end-of-match summary
// Each board has an all-time and a weekly version (weeks start Monday, server time).
// A player is a random device id kept by the game; only a salted hash of it is ever sent out.
const LB_FILE = path.join(__dirname, 'leaderboard.json');
const LB_BOARDS = ['wave', 'score', 'mp'];
// Allowed cosmetics sent by the game (rank titles and name colours from the ARMORY)
const LB_TITLES = ['RECRUIT', 'RUNNER', 'STRIKER', 'VETERAN', 'ELITE', 'RIFTWALKER', 'VOIDBORN', 'LEGEND'];
const LB_NC = ['gold', 'mag', 'green', 'violet'];
// Daily challenge: one board per UTC day (today and yesterday are kept).
const utcDay = (off) => new Date(Date.now() - (off || 0) * 86400000).toISOString().slice(0, 10);
const LB_MAX = 5000;
const emptyBoards = () => ({ wave: {}, score: {}, mp: {} });
function weekKey() {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toLocaleDateString('en-CA');
}
let lb = { week: weekKey(), all: emptyBoards(), weekly: emptyBoards(), lastWeek: null, banned: [], daily: {} };
try { const d = JSON.parse(fs.readFileSync(LB_FILE, 'utf8')); if (d && d.all) lb = Object.assign(lb, d); } catch (e) { /* first run */ }
if (!lb.daily) lb.daily = {};
function dailyBoard(day) {
  for (const k of Object.keys(lb.daily)) if (k !== utcDay(0) && k !== utcDay(1)) { delete lb.daily[k]; lbDirty = true; }
  if (!lb.daily[day]) lb.daily[day] = {};
  return lb.daily[day];
}
let lbDirty = false;
const lbSecret = () => stats.secret;
const lbId = (dev) => crypto.createHash('sha256').update('lb' + lbSecret() + dev).digest('hex').slice(0, 10);
function lbSorted(board) {
  return Object.values(board).sort((a, b) => b.value - a.value || (b.kills || 0) - (a.kills || 0) || String(a.at).localeCompare(String(b.at)));
}
function lbPublic(e, i) {
  return { rank: i + 1, id: lbId(e.dev), name: e.name, value: e.value, wave: e.wave, kills: e.kills, bosses: e.bosses, level: e.level,
    time: e.time, role: e.role, diff: e.diff, plat: e.plat, matches: e.matches, at: e.at, title: e.title || undefined, nc: e.nc || undefined };
}
function lbRoll() {
  const k = weekKey();
  if (lb.week === k) return;
  const top = {}; for (const b of LB_BOARDS) top[b] = lbSorted(lb.weekly[b]).slice(0, 10).map(lbPublic);
  lb.lastWeek = { week: lb.week, top };
  lb.week = k; lb.weekly = emptyBoards(); lbDirty = true;
}
function lbPut(boardName, entry, add) {
  lbRoll();
  for (const per of ['all', 'weekly']) {
    const board = lb[per][boardName], old = board[entry.dev];
    if (add) {
      board[entry.dev] = Object.assign({}, entry, {
        value: (old ? old.value : 0) + entry.value, kills: (old ? old.kills || 0 : 0) + (entry.kills || 0), matches: (old ? old.matches || 0 : 0) + 1,
      });
    } else if (!old || entry.value > old.value) board[entry.dev] = entry;
    else old.name = entry.name;   // keep their latest callsign
    if (Object.keys(board).length > LB_MAX) for (const e of lbSorted(board).slice(LB_MAX)) delete board[e.dev];
  }
  lbDirty = true;
}
function lbRank(boardName, per, dev) {
  const list = lbSorted(lb[per][boardName]); const i = list.findIndex(e => e.dev === dev);
  return i < 0 ? null : i + 1;
}
function saveLb() {
  if (!lbDirty) return;
  lbDirty = false;
  const tmp = LB_FILE + '.tmp';
  try { fs.writeFileSync(tmp, JSON.stringify(lb)); fs.renameSync(tmp, LB_FILE); } catch (e) { lbDirty = true; }
}
setInterval(saveLb, 15000).unref();
const lbDevOk = (d) => typeof d === 'string' && /^[A-Za-z0-9]{12,40}$/.test(d);
function lbName(n) { n = String(n || '').replace(/[^A-Za-z0-9 _\-]/g, '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 12); return n.length >= 2 ? n : null; }
const lbInt = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : null);
const lbLast = new Map();   // ip or device -> last submit time
function lbTooSoon(key) {
  const now = Date.now(), t = lbLast.get(key) || 0;
  if (lbLast.size > 20000) lbLast.clear();
  if (now - t < 8000) return true;
  lbLast.set(key, now); return false;
}
// A solo run ended in the game (sent again after a revive, so the best result counts).
function lbSubmitSolo(b, ip) {
  if (!lbDevOk(b.dev)) return { status: 400, body: { ok: false, message: 'Bad player id.' } };
  if (lb.banned.includes(lbId(b.dev))) return { status: 200, body: { ok: true, ignored: true } };
  const name = lbName(b.name); if (!name) return { status: 400, body: { ok: false, message: 'Pick a callsign (2-12 letters or numbers).' } };
  const wave = lbInt(b.wave, 1, 500), kills = lbInt(b.kills, 0, 200000), bosses = lbInt(b.bosses, 0, 200), level = lbInt(b.level, 1, 999), time = lbInt(b.time, 0, 6 * 3600);
  if ([wave, kills, bosses, level, time].includes(null)) return { status: 400, body: { ok: false, message: 'Bad run data.' } };
  // Rough limits a real run cannot break.
  if (kills > wave * 250 || bosses > Math.floor(wave / 5) + 1 || time < (wave - 1) * 8) return { status: 400, body: { ok: false, message: 'Run rejected.' } };
  if (lbTooSoon('ip|' + ip) || lbTooSoon('dev|' + b.dev)) return { status: 429, body: { ok: false, message: 'Too fast, try again in a few seconds.' } };
  const diff = b.diff === 'hard' ? 'hard' : 'normal';
  const score = Math.round((kills * 10 + bosses * 500 + wave * 200) * (diff === 'hard' ? 1.5 : 1));
  const base = { dev: b.dev, name, wave, kills, bosses, level, time, diff, role: String(b.role || '').replace(/[^a-z]/g, '').slice(0, 12), plat: b.plat === 'app' ? 'app' : 'web', at: new Date().toISOString(),
    title: LB_TITLES.includes(b.title) ? b.title : '', nc: LB_NC.includes(b.nc) ? b.nc : '' };
  if (b.daily !== undefined) {
    if (b.daily !== utcDay(0) && b.daily !== utcDay(1)) return { status: 400, body: { ok: false, message: 'That daily challenge has ended.' } };
    const board = dailyBoard(b.daily), old = board[b.dev], entry = Object.assign({}, base, { value: score });
    if (!old || score > old.value) board[b.dev] = entry; else old.name = name;
    if (Object.keys(board).length > LB_MAX) for (const e of lbSorted(board).slice(LB_MAX)) delete board[e.dev];
    lbDirty = true;
    const dl = lbSorted(board), i = dl.findIndex(e => e.dev === b.dev);
    // compare this run (not your best) with the player above it
    const above = dl.filter(e => e.value > score && e.dev !== b.dev).pop();
    return { status: 200, body: { ok: true, score, ranks: { daily: i + 1 }, next: { daily: above ? { rank: dl.indexOf(above) + 1, name: above.name, value: above.value } : null } } };
  }
  lbPut('wave', Object.assign({}, base, { value: wave }), false);
  lbPut('score', Object.assign({}, base, { value: score }), false);
  const ranks = {};
  for (const bd of ['wave', 'score']) ranks[bd] = { all: lbRank(bd, 'all', b.dev), week: lbRank(bd, 'weekly', b.dev) };
  // the player just above THIS run on the weekly boards (even if your best is already higher)
  const nextOf = (bd, v) => { const l = lbSorted(lb.weekly[bd]), a = l.filter(e => e.value > v && e.dev !== b.dev).pop(); return a ? { rank: l.indexOf(a) + 1, name: a.name, value: a.value } : null; };
  return { status: 200, body: { ok: true, score, ranks, next: { score: nextOf('score', score), wave: nextOf('wave', wave) } } };
}
// Multiplayer: the host's end-of-match summary passes through this server. Only real, connected players
// count (no bots), each match once, and only matches with at least 2 people.
function lbFromMatch(r, text) {
  if (r.lbDone) return;
  r.lbDone = true;
  if (r.members.size < 2) return;
  let m; try { m = JSON.parse(text); } catch (e) { return; }
  if (!m || !Array.isArray(m.rows) || !['coop', 'pvp', 'mix'].includes(m.mode)) return;
  for (const row of m.rows.slice(0, 12)) {
    const c = clients.get(row && row.id);
    if (!c || c.room !== r.code || !c.dev || lb.banned.includes(lbId(c.dev))) continue;
    const name = lbName(c.name); if (!name) continue;
    const k = m.mode === 'coop' ? Number(row.mob) || 0 : (Number(row.kills) || 0) + (Number(row.mob) || 0);
    const kills = Math.max(0, Math.min(3000, Math.floor(k)));
    if (!kills) continue;
    lbPut('mp', { dev: c.dev, name, value: kills, kills, mode: m.mode, plat: c.plat === 'app' ? 'app' : 'web', at: new Date().toISOString() }, true);
  }
}
function lbGet(q) {
  lbRoll();
  if (q.get('board') === 'daily') {
    const day = utcDay(0), list = lbSorted(dailyBoard(day)), limit = Math.max(1, Math.min(100, parseInt(q.get('limit'), 10) || 50));
    const dev = q.get('dev'); let me = null;
    if (lbDevOk(dev)) { const i = list.findIndex(e => e.dev === dev); if (i >= 0) me = lbPublic(list[i], i); }
    const y = lbSorted(dailyBoard(utcDay(1)))[0];
    return { board: 'daily', period: 'day', day, week: lb.week, total: list.length, top: list.slice(0, limit).map(lbPublic), me, yesterday: y ? lbPublic(y, 0) : null };
  }
  const board = LB_BOARDS.includes(q.get('board')) ? q.get('board') : 'wave';
  const per = q.get('period') === 'week' ? 'weekly' : 'all';
  const limit = Math.max(1, Math.min(100, parseInt(q.get('limit'), 10) || 50));
  const list = lbSorted(lb[per][board]);
  const dev = q.get('dev'); let me = null;
  if (lbDevOk(dev)) { const i = list.findIndex(e => e.dev === dev); if (i >= 0) me = lbPublic(list[i], i); }
  return { board, period: per === 'weekly' ? 'week' : 'all', week: lb.week, total: list.length, top: list.slice(0, limit).map(lbPublic), me, lastWeek: lb.lastWeek };
}
// Admin (this machine only): remove a player from the boards, optionally ban them.
function lbRemove(id, board, ban) {
  let n = 0;
  for (const per of ['all', 'weekly']) for (const b of LB_BOARDS) {
    if (board && board !== b) continue;
    for (const [dev] of Object.entries(lb[per][b])) if (lbId(dev) === id) { delete lb[per][b][dev]; n++; }
  }
  if (!board || board === 'daily') for (const day of Object.keys(lb.daily)) for (const dev of Object.keys(lb.daily[day])) if (lbId(dev) === id) { delete lb.daily[day][dev]; n++; }
  if (ban && !lb.banned.includes(id)) lb.banned.push(id);
  lbDirty = true;
  return n;
}
function readBody(req, max, cb) {
  let raw = '';
  req.on('data', (c) => { raw += c; if (raw.length > max) req.destroy(); });
  req.on('end', () => { let b = {}; try { b = JSON.parse(raw || '{}'); } catch (e) { b = null; } cb(b || {}); });
}

// ---------------------------------------------------------------- HTTP
const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/stat') {
    // Beacon from the game page (solo runs never touch the server otherwise).
    // 'app' = the Android app was opened (it never loads '/', so count it as a visit here).
    const ev = new URL(req.url, 'http://x').searchParams.get('e'), key = clientIp(req) + '|' + ev, now = Date.now();
    if ((ev === 'solo' || ev === 'app') && !isBot(req) && now - (beaconSeen.get(key) || 0) > 5000) {
      beaconSeen.set(key, now);
      if (ev === 'solo') bump('solo'); else { countView(req); bump('app'); }
    }
    if (beaconSeen.size > 5000) beaconSeen.clear();
    res.writeHead(204, { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' }); res.end();
    return;
  }
  if (url === '/leaderboard' || url === '/scores' || url === '/leaderboard/remove') {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type' };
    const send = (st, obj) => { res.writeHead(st, Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, cors)); res.end(JSON.stringify(obj)); };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
    if (url === '/leaderboard' && req.method === 'GET') { send(200, lbGet(new URL(req.url, 'http://x').searchParams)); return; }
    if (url === '/scores' && req.method === 'POST') {
      if (isBot(req)) { send(403, { ok: false }); return; }
      readBody(req, 4096, (b) => { const r = lbSubmitSolo(b, clientIp(req)); send(r.status, r.body); });
      return;
    }
    if (url === '/leaderboard/remove' && req.method === 'POST' && isLocalReq(req)) {
      readBody(req, 2048, (b) => {
        const id = String(b.id || '').replace(/[^a-f0-9]/g, '').slice(0, 10);
        if (id.length !== 10) { send(400, { ok: false, message: 'Bad id.' }); return; }
        const n = lbRemove(id, LB_BOARDS.includes(b.board) || b.board === 'daily' ? b.board : null, !!b.ban);
        send(200, { ok: true, removed: n, banned: !!b.ban });
      });
      return;
    }
    send(404, { ok: false }); return;
  }
  if (url === '/announcement') {
    // GET: anyone (the game on the website and in the app shows it).
    // POST / DELETE: this machine only (the admin backend), same rule as /stats.
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET' }); res.end(); return; }
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ announcement: currentAnnouncement() }));
      return;
    }
    if (!isLocalReq(req)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
    if (req.method === 'DELETE') { setAnnouncement(null); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"ok":true,"announcement":null}'); return; }
    if (req.method === 'POST') {
      let raw = '';
      req.on('data', (c) => { raw += c; if (raw.length > 8192) req.destroy(); });
      req.on('end', () => {
        let b = {}; try { b = JSON.parse(raw || '{}'); } catch (e) { /* bad JSON */ }
        const text = String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 280);
        if (!text) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end('{"ok":false,"message":"Write a message first."}'); return; }
        const level = ['info', 'warn', 'maint'].includes(b.level) ? b.level : 'info';
        const hours = Math.max(0, Math.min(24 * 30, Number(b.hours) || 0));
        const a = { id: crypto.randomBytes(4).toString('hex'), text, level, at: new Date().toISOString(), until: hours ? new Date(Date.now() + hours * 3600e3).toISOString() : null };
        setAnnouncement(a);
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: true, announcement: a }));
      });
      return;
    }
    res.writeHead(405, { 'Content-Type': 'text/plain' }); res.end('Method not allowed');
    return;
  }
  if (url === '/stats') {
    // Local only: the admin backend reads this on 127.0.0.1. Requests through Caddy carry X-Forwarded-For.
    const local = isLocalReq(req);
    if (!local) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
    const days = {};
    for (const [k, d] of Object.entries(stats.days)) { const { _v, ...rest } = d; days[k] = rest; }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({
      since: stats.since, today: dayKey(), totals: stats.totals, peak: stats.peak, days,
      traffic: { sentMB: +(netBytes.sent / 1048576).toFixed(1), uncompressedMB: +(netBytes.raw / 1048576).toFixed(1), compressedConnections: netBytes.zConn, plainConnections: netBytes.plainConn },
      live: { players: [...clients.values()].filter(x => x.role).length, lobbies: rooms.size, playing: [...rooms.values()].filter(r => r.playing).length },
    }));
    return;
  }
  if (url === '/lobbies') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ lobbies: lobbyList(), max: MAX_PLAYERS, players: [...clients.values()].filter(x => x.role).length }));
    return;
  }
  // Live updates for the Android app: it asks which game version is current, downloads a newer one,
  // and uses it from the next launch (solo keeps working offline with the saved or bundled copy).
  // Version = the game file's modification time, so editing the file and restarting NeonRift publishes it.
  if (url === '/app/game-version' || url === '/app/game.html') {
    fs.stat(GAME_FILE, (err, st) => {
      if (err) { res.writeHead(500, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); res.end('game file missing'); return; }
      const v = Math.floor(st.mtimeMs);
      if (url === '/app/game-version') {
        fs.readFile(GAME_FILE, 'utf8', (e2, html) => {
          const m = !e2 && /<meta name="nr-shell-min" content="(\d+)"/.exec(html);
          res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify({ v, shellMin: m ? +m[1] : 1, bytes: st.size }));
        });
        return;
      }
      fs.readFile(GAME_FILE, (e2, data) => {
        if (e2) { res.writeHead(500, { 'Access-Control-Allow-Origin': '*' }); res.end(); return; }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'X-Game-Version': String(v), 'Access-Control-Expose-Headers': 'X-Game-Version' });
        res.end(data);
      });
    });
    return;
  }
  if (url === '/' || url === '/index.html' || url === '/neon_rift.html') {
    countView(req);
    fs.readFile(GAME_FILE, (err, data) => {
      if (err) { res.writeHead(500, { 'Content-Type': 'text/plain' }); res.end('neon_rift.html not found next to server.js'); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(data);
    });
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found');
});

// ---------------------------------------------------------------- WebSocket (RFC 6455, minimal)
let nextId = 1;
const clients = new Map();   // id -> client
const rooms = new Map();     // code -> { code, hostId, hostName, members:Set<id>, mode, map, playing, created }

function newCode() {
  for (;;) { let s = ''; for (let i = 0; i < 4; i++) s += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]; if (!rooms.has(s)) return s; }
}
function lobbyList() {
  return [...rooms.values()].sort((a, b) => a.created - b.created).map(r => ({
    code: r.code, host: r.hostName, players: r.members.size, max: MAX_PLAYERS, mode: r.mode, map: r.map, playing: r.playing,
  }));
}
function roomOf(c) { return c.room ? rooms.get(c.room) : null; }

// ---------------------------------------------------------------- play statistics
// Daily counters saved to stats.json next to this file. Visitors are counted as a salted hash
// of IP + browser per day (no IPs are stored). Read them from GET /stats on this machine only.
const STATS_FILE = path.join(__dirname, 'stats.json');
const STAT_FIELDS = ['views', 'visitors', 'app', 'solo', 'lobbies', 'joins', 'matches'];
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|skype|curl|wget|python|go-http|headless|monitor|scan/i;
let stats = { since: new Date().toISOString(), secret: crypto.randomBytes(16).toString('hex'), totals: {}, peak: { count: 0, at: null }, days: {} };
try { Object.assign(stats, JSON.parse(fs.readFileSync(STATS_FILE, 'utf8'))); } catch (e) { /* first run */ }
for (const f of STAT_FIELDS) stats.totals[f] = stats.totals[f] || 0;
let statsDirty = true;

const dayKey = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in the server's time zone
function statDay() {
  const k = dayKey();
  if (!stats.days[k]) {
    for (const old of Object.keys(stats.days)) delete stats.days[old]._v; // past days keep counts only
    const keys = Object.keys(stats.days).sort();
    while (keys.length > 120) delete stats.days[keys.shift()];
    stats.days[k] = { peak: 0, _v: [] };
    for (const f of STAT_FIELDS) stats.days[k][f] = 0;
  }
  return stats.days[k];
}
function bump(field) { const d = statDay(); d[field] = (d[field] || 0) + 1; stats.totals[field] = (stats.totals[field] || 0) + 1; statsDirty = true; }
function clientIp(req) { return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(); }
function isBot(req) { return BOT_RE.test(String(req.headers['user-agent'] || '')) || !req.headers['user-agent']; }
function countView(req) {
  if (isBot(req)) return;
  bump('views');
  const d = statDay();
  const h = crypto.createHash('sha256').update(stats.secret + dayKey() + clientIp(req) + (req.headers['user-agent'] || '')).digest('hex').slice(0, 16);
  if (!d._v) d._v = [];
  if (!d._v.includes(h) && d._v.length < 50000) { d._v.push(h); bump('visitors'); }
}
function notePlayers() {
  const n = [...clients.values()].filter(x => x.role).length, d = statDay();
  if (n > d.peak) { d.peak = n; statsDirty = true; }
  if (n > stats.peak.count) { stats.peak = { count: n, at: new Date().toISOString() }; statsDirty = true; }
}
function saveStats() {
  if (!statsDirty) return;
  statsDirty = false;
  const tmp = STATS_FILE + '.tmp';
  try { fs.writeFileSync(tmp, JSON.stringify(stats)); fs.renameSync(tmp, STATS_FILE); } catch (e) { statsDirty = true; }
}
setInterval(saveStats, 15000).unref();
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { saveStats(); try { saveLb(); } catch (e) {} process.exit(0); });
const beaconSeen = new Map(); // ip -> last beacon time, to ignore spam

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  const tag = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '?').split(',')[0].trim() + ' http/' + req.httpVersion;
  if (!key || (req.headers.upgrade || '').toLowerCase() !== 'websocket') { netLog('REJECTED upgrade from ' + tag + ' (key ' + (key ? 'ok' : 'missing') + ', upgrade "' + (req.headers.upgrade || '') + '")'); socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  // Compression (permessage-deflate): browsers offer it; game snapshots are JSON and shrink 3-5x,
  // which matters because every snapshot is copied to every player and home upload speed is the limit.
  const deflate = /permessage-deflate/i.test(String(req.headers['sec-websocket-extensions'] || ''));
  if (deflate) netBytes.zConn++; else netBytes.plainConn++;   // shown on /admin: are connections arriving with compression offered?
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n' +
    (deflate ? 'Sec-WebSocket-Extensions: permessage-deflate; server_no_context_takeover\r\n' : '') + '\r\n');
  socket.setNoDelay(true);
  const c = { id: nextId++, socket, buf: Buffer.alloc(0), frag: [], fragZ: false, role: null, name: '', room: null, alive: true, deflate, tag, born: Date.now(), why: '' };
  netLog('open #' + c.id + ' ' + tag + (deflate ? ' deflate' : ''));
  if (deflate) {
    // Browsers keep their compression context between messages, so inflate with one stream per client, in order.
    c.inf = zlib.createInflateRaw(); c.infOut = []; c.inQ = Promise.resolve();
    c.inf.on('data', d => c.infOut.push(d)); c.inf.on('error', e => { c.why = c.why || 'inflate error: ' + e.message; drop(c); });
  }
  clients.set(c.id, c);
  socket.on('data', d => { c.buf = c.buf.length ? Buffer.concat([c.buf, d]) : d; parseFrames(c); });
  socket.on('close', () => { c.why = c.why || 'socket closed'; drop(c); });
  socket.on('error', e => { c.why = c.why || 'socket error: ' + e.code; drop(c); });
});

function parseFrames(c) {
  while (c.buf.length >= 2) {
    const b0 = c.buf[0], b1 = c.buf[1], fin = (b0 & 0x80) !== 0, op = b0 & 0x0f, masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f, off = 2;
    if (len === 126) { if (c.buf.length < 4) return; len = c.buf.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (c.buf.length < 10) return; const hi = c.buf.readUInt32BE(2); len = hi * 4294967296 + c.buf.readUInt32BE(6); off = 10; }
    if (len > MAX_FRAME) { c.why = 'frame too big'; c.socket.destroy(); return; }
    const need = off + (masked ? 4 : 0) + len;
    if (c.buf.length < need) return;
    let payload = c.buf.subarray(off + (masked ? 4 : 0), need);
    if (masked) { const m = c.buf.subarray(off, off + 4), out = Buffer.allocUnsafe(len); for (let i = 0; i < len; i++) out[i] = payload[i] ^ m[i & 3]; payload = out; }
    else payload = Buffer.from(payload);
    c.buf = c.buf.subarray(need);
    if (op === 0x8) { c.why = c.why || 'client closed (code ' + (payload.length >= 2 ? payload.readUInt16BE(0) : 'none') + ')'; sendFrame(c, 0x8, Buffer.alloc(0)); c.socket.end(); return; }
    if (op === 0x9) { sendFrame(c, 0xA, payload); continue; }
    if (op === 0xA) continue;
    if (op === 0x1 || op === 0x2 || op === 0x0) {
      if (op !== 0x0) c.fragZ = c.deflate && (b0 & 0x40) !== 0;   // RSV1 on the first frame = compressed message
      c.frag.push(payload);
      if (fin) {
        const data = Buffer.concat(c.frag), z = c.fragZ; c.frag = []; c.fragZ = false;
        if (!c.deflate) onMessage(c, data.toString('utf8'));
        else c.inQ = c.inQ.then(() => (z ? inflateMsg(c, data) : data)).then(b => { if (b && c.alive) onMessage(c, b.toString('utf8')); });
      }
    }
  }
}
const DEFLATE_TAIL = Buffer.from([0x00, 0x00, 0xff, 0xff]);
function inflateMsg(c, data) {
  return new Promise(resolve => {
    if (!c.alive) return resolve(null);
    c.inf.write(Buffer.concat([data, DEFLATE_TAIL]));
    c.inf.flush(zlib.constants.Z_SYNC_FLUSH, () => {
      const out = Buffer.concat(c.infOut); c.infOut = [];
      if (out.length > MAX_FRAME) { drop(c); return resolve(null); }
      resolve(out);
    });
  });
}
function sendFrame(c, op, payload, rsv1) {
  if (c.socket.destroyed) return;
  const len = payload.length, b0 = 0x80 | (rsv1 ? 0x40 : 0) | op; let head;
  if (len < 126) { head = Buffer.from([b0, len]); }
  else if (len < 65536) { head = Buffer.alloc(4); head[0] = b0; head[1] = 126; head.writeUInt16BE(len, 2); }
  else { head = Buffer.alloc(10); head[0] = b0; head[1] = 127; head.writeUInt32BE(Math.floor(len / 4294967296), 2); head.writeUInt32BE(len >>> 0, 6); }
  c.socket.write(Buffer.concat([head, payload]));
}
// One outgoing text message, compressed at most once however many players receive it.
function outMsg(s) {
  const raw = Buffer.from(s, 'utf8'); let z = null;
  return {
    raw,
    z() {
      if (!z) { const d = zlib.deflateRawSync(raw, { level: 6, finishFlush: zlib.constants.Z_SYNC_FLUSH }); z = d.subarray(0, d.length - 4); }
      return z;
    },
  };
}
function sendMsg(c, m) {
  if (c.deflate && m.raw.length >= 120) { const z = m.z(); netBytes.raw += m.raw.length; netBytes.sent += z.length; sendFrame(c, 0x1, z, true); }
  else { netBytes.raw += m.raw.length; netBytes.sent += m.raw.length; sendFrame(c, 0x1, m.raw); }
}
const netBytes = { raw: 0, sent: 0, zConn: 0, plainConn: 0 };   // shown in /stats so you can see how much compression saves
const sendText = (c, s) => sendMsg(c, outMsg(s));
const sendJSON = (c, o) => sendText(c, JSON.stringify(o));

// ---------------------------------------------------------------- relay logic
function onMessage(c, text) {
  // Latency check from the game HUD: answer straight away, never relay.
  if (text.startsWith('{"t":"ping"')) { if (text.length < 64) sendText(c, '{"t":"pong"' + text.slice(11)); return; }
  if (!c.role) {
    let m; try { m = JSON.parse(text); } catch (e) { return; }
    if (m.t !== 'hello') return;
    c.name = String(m.name || 'MERC').slice(0, 16);
    c.dev = lbDevOk(m.dev) ? m.dev : null; c.plat = m.plat === 'app' ? 'app' : 'web';
    if (m.role === 'host') {
      if (rooms.size >= MAX_ROOMS) { sendJSON(c, { t: 'reject', reason: 'THE SERVER IS FULL (' + MAX_ROOMS + ' LOBBIES) — JOIN AN OPEN LOBBY INSTEAD' }); return; }
      const r = { code: newCode(), hostId: c.id, hostName: c.name, members: new Set([c.id]), mode: 'coop', map: '', playing: false, created: Date.now() };
      rooms.set(r.code, r);
      c.role = 'host'; c.room = r.code;
      bump('lobbies'); notePlayers();
      sendJSON(c, { t: 'welcome', id: c.id, role: 'host', room: r.code, port: PORT, pub: publicIp, lan: lanAddresses() });
      console.log('  [+] HOST ' + c.name + ' opened lobby ' + r.code + ' (' + rooms.size + ' lobbies)');
    } else {
      const want = String(m.room || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
      let r = null;
      if (want) {
        r = rooms.get(want);
        if (!r) { sendJSON(c, { t: 'reject', reason: 'LOBBY ' + want + ' NOT FOUND — IT MAY HAVE CLOSED' }); return; }
      } else if (rooms.size === 1) r = rooms.values().next().value;
      else if (rooms.size === 0) { sendJSON(c, { t: 'reject', reason: 'NO OPEN LOBBIES YET — PRESS HOST GAME TO START ONE' }); return; }
      else { sendJSON(c, { t: 'reject', reason: 'SEVERAL LOBBIES ARE OPEN — PICK ONE FROM THE LIST OR ENTER ITS CODE' }); return; }
      if (r.members.size >= MAX_PLAYERS) { sendJSON(c, { t: 'reject', reason: 'LOBBY ' + r.code + ' IS FULL (' + MAX_PLAYERS + '/' + MAX_PLAYERS + ')' }); return; }
      c.role = 'client'; c.room = r.code; r.members.add(c.id);
      bump('joins'); notePlayers();
      sendJSON(c, { t: 'welcome', id: c.id, role: 'client', room: r.code });
      sendJSON(clients.get(r.hostId), { t: 'peer', id: c.id, name: c.name });
      console.log('  [+] ' + c.name + ' joined lobby ' + r.code + ' (' + r.members.size + '/' + MAX_PLAYERS + ')');
    }
    return;
  }
  const r = roomOf(c); if (!r) return;
  if (c.role === 'client') {
    const h = clients.get(r.hostId); if (!h) return;
    if (text.charCodeAt(0) !== 123) return;
    sendText(h, '{"from":' + c.id + ',' + text.slice(1));
  } else if (c.role === 'host') {
    if (text.startsWith('{"to":')) {
      let m; try { m = JSON.parse(text); } catch (e) { return; }
      const t = clients.get(m.to); if (t && t.role === 'client' && t.room === r.code) sendText(t, text);
      if (m.t === 'kick' && t && t.room === r.code) setTimeout(() => t.socket.end(), 200);
      return;
    }
    // Keep the public lobby list up to date from the host's own lobby/start messages.
    if (text.startsWith('{"t":"lobby"')) {
      try { const m = JSON.parse(text); r.mode = String(m.mode || r.mode).slice(0, 12); r.map = String(m.map || r.map).slice(0, 24); if (m.back) r.playing = false; } catch (e) {}
    } else if (text.startsWith('{"t":"start"')) { r.playing = true; r.lbDone = false; bump('matches'); }
    else if (text.startsWith('{"t":"end"')) lbFromMatch(r, text);
    const out = outMsg(text);
    for (const id of r.members) { if (id === c.id) continue; const x = clients.get(id); if (x && x.role === 'client') sendMsg(x, out); }
  }
}
// Connection diary in NeonRift.log.out, with times, to find out why players get disconnected.
function netLog(s) { console.log('  ' + new Date().toISOString().slice(5, 19).replace('T', ' ') + ' ' + s); }
function drop(c) {
  if (!c.alive) return; c.alive = false;
  netLog('close #' + c.id + ' ' + (c.name || '?') + (c.role ? ' (' + c.role + ')' : '') + ' after ' + Math.round((Date.now() - c.born) / 1000) + 's: ' + (c.why || 'dropped'));
  clients.delete(c.id);
  const r = roomOf(c);
  if (r) {
    r.members.delete(c.id);
    if (c.role === 'host' && r.hostId === c.id) {
      rooms.delete(r.code);
      console.log('  [-] HOST ' + c.name + ' left — closing lobby ' + r.code + ' (' + rooms.size + ' lobbies)');
      for (const id of r.members) { const x = clients.get(id); if (x) { sendJSON(x, { t: 'hostleft' }); x.role = null; x.room = null; } }
    } else if (c.role === 'client') {
      console.log('  [-] ' + c.name + ' left lobby ' + r.code);
      const h = clients.get(r.hostId); if (h) sendJSON(h, { t: 'gone', id: c.id });
    }
  }
  try { c.socket.destroy(); } catch (e) {}
  if (c.inf) try { c.inf.close(); } catch (e) {}
}

server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error('\n  Port ' + PORT + ' is already in use. Try:  node server.js ' + (PORT + 1) + '\n');
  else console.error(e);
  process.exit(1);
});
server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  NEON RIFT host server running');
  console.log('  ------------------------------------------------------------');
  console.log('  You (host):   http://localhost:' + PORT + '   -> MULTIPLAYER -> HOST GAME');
  console.log('  Lobby list:   http://localhost:' + PORT + '/lobbies   (up to ' + MAX_ROOMS + ' lobbies at once)');
  for (const ip of lanAddresses()) console.log('  Same Wi-Fi:   http://' + ip + ':' + PORT);
  console.log('  Internet:     http://YOUR-PUBLIC-IP:' + PORT + '   (forward TCP ' + PORT + ' -> this PC on your router)');
  console.log('  ------------------------------------------------------------');
  console.log('  Press Ctrl+C to stop.\n');
});
