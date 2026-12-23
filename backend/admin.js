// Admin API: status and control of the Windows hosting services (see hosting/service-control.ps1).
// Every route needs a valid login token. Mounted from server.js with registerAdminRoutes(...).
const fs = require('fs');
const path = require('path');
const net = require('net');
const tls = require('tls');
const dns = require('dns').promises;
const http = require('http');
const { execFile } = require('child_process');

const HOSTING_DIR = path.join(__dirname, '..', 'hosting');
const LOG_DIR = path.join(HOSTING_DIR, 'logs');
const CONTROL_SCRIPT = path.join(HOSTING_DIR, 'service-control.ps1');
const SERVICES = ['Backend', 'NeonRift', 'Caddy', 'DuckDNS', 'LLM'];
const DOMAINS = ['api.noorpersonalspace.africa', 'game.noorpersonalspace.africa', 'llm.noorpersonalspace.africa'];
const DUCKDNS_HOST = 'noorpersonalspace.duckdns.org';
const GAME_PORT = 8080;
const RUNNER_PORT = 3200; // local-llm-optmize-runner

// Local LLM dashboard (analysis-of-local-llm). Its port is PORT in hosting/llm.env (default 3100).
function llmPort() {
  try {
    const m = fs.readFileSync(path.join(HOSTING_DIR, 'llm.env'), 'utf8').match(/^\s*PORT\s*=\s*(\d+)/m);
    if (m) return Number(m[1]);
  } catch { /* no env file yet */ }
  return 3100;
}

// Actions that would cut off the admin panel itself are not offered:
// stopping Backend or Caddy would leave no way back in from the browser.
const ALLOWED = {
  Backend: ['restart'],
  NeonRift: ['start', 'stop', 'restart'],
  Caddy: ['restart'],
  DuckDNS: ['start', 'stop', 'restart'],
  LLM: ['start', 'stop', 'restart'],
};

function runControl(action, name) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve({ ok: false, message: 'Service control only works on the Windows host.' });
      return;
    }
    const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', CONTROL_SCRIPT, '-Action', action];
    if (name) args.push('-Name', name);
    execFile('powershell.exe', args, { timeout: 30000, windowsHide: true }, (error, stdout) => {
      const text = String(stdout || '').trim();
      try {
        resolve(JSON.parse(text.slice(text.indexOf('{'))));
      } catch {
        resolve({ ok: false, message: error ? error.message : 'Could not read the service status.' });
      }
    });
  });
}

function withTimeout(promise, ms, fallback) {
  return Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(fallback), ms))]);
}

function checkGame() {
  return new Promise((resolve) => {
    const req = http.get({ host: '127.0.0.1', port: GAME_PORT, path: '/lobbies', timeout: 3000 }, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c; });
      res.on('end', () => {
        try {
          const d = JSON.parse(raw);
          resolve({ ok: true, lobbies: (d.lobbies || []).length, players: d.players || 0, list: d.lobbies || [] });
        } catch {
          resolve({ ok: false, error: 'Unexpected reply from the game server.' });
        }
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (e) => resolve({ ok: false, error: e.message }));
  });
}

function getJson(pathname, port = GAME_PORT, timeout = 3000) {
  return new Promise((resolve) => {
    const req = http.get({ host: '127.0.0.1', port, path: pathname, timeout }, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c; });
      res.on('end', () => {
        try { resolve(res.statusCode === 200 ? JSON.parse(raw) : null); } catch { resolve(null); }
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', () => resolve(null));
  });
}

// Sends JSON to the game server on this machine (used for the announcement).
function sendJson(method, pathname, body) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : '';
    const req = http.request({
      host: '127.0.0.1', port: GAME_PORT, path: pathname, method, timeout: 3000,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
    }, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c; });
      res.on('end', () => { try { resolve({ status: res.statusCode, data: JSON.parse(raw) }); } catch { resolve(null); } });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', () => resolve(null));
    req.end(data);
  });
}

// Connects to Caddy on this machine and reads each domain's certificate.
function checkCert(servername) {
  return new Promise((resolve) => {
    const socket = tls.connect({ host: '127.0.0.1', port: 443, servername, rejectUnauthorized: false, timeout: 3000 }, () => {
      const cert = socket.getPeerCertificate();
      const validTo = cert && cert.valid_to ? new Date(cert.valid_to) : null;
      resolve({
        domain: servername,
        ok: !!validTo,
        trusted: socket.authorized,
        issuer: cert && cert.issuer ? cert.issuer.O || cert.issuer.CN : null,
        validTo: validTo ? validTo.toISOString() : null,
        daysLeft: validTo ? Math.floor((validTo - Date.now()) / 86400000) : null,
      });
      socket.end();
    });
    socket.on('timeout', () => socket.destroy(new Error('timeout')));
    socket.on('error', (e) => resolve({ domain: servername, ok: false, error: e.message }));
  });
}

function checkPort(port) {
  return new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port, timeout: 2000 }, () => { s.end(); resolve(true); });
    s.on('timeout', () => { s.destroy(); resolve(false); });
    s.on('error', () => resolve(false));
  });
}

function tailFile(file, maxLines) {
  try {
    const stat = fs.statSync(file);
    const size = Math.min(stat.size, 96 * 1024);
    const fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(size);
    fs.readSync(fd, buf, 0, size, stat.size - size);
    fs.closeSync(fd);
    let text = buf.toString('utf8');
    // Windows PowerShell 5 writes Add-Content logs as UTF-16 in some setups.
    if (text.includes('\u0000')) text = buf.toString('utf16le');
    const lines = text.replace(/\r/g, '').split('\n').filter((l, i, a) => l || i < a.length - 1);
    return { exists: true, updated: stat.mtime.toISOString(), lines: lines.slice(-maxLines) };
  } catch {
    return { exists: false, lines: [] };
  }
}

async function checkDuckDns(publicIp) {
  let resolved = null;
  try {
    resolved = (await withTimeout(dns.resolve4(DUCKDNS_HOST), 4000, [null]))[0];
  } catch {
    resolved = null;
  }
  const log = tailFile(path.join(LOG_DIR, 'duckdns.log'), 1);
  return {
    host: DUCKDNS_HOST,
    resolvedIp: resolved,
    publicIp: publicIp || null,
    match: !!resolved && !!publicIp && resolved === publicIp,
    lastLog: log.lines[0] || null,
  };
}

function registerAdminRoutes(app, { authRequired, log, getPublicIp }) {
  const busy = new Set();

  app.get('/api/admin/status', authRequired, async (req, res) => {
    const [control, game, certs, port80, duck] = await Promise.all([
      runControl('status'),
      checkGame(),
      Promise.all(DOMAINS.map((d) => checkCert(d))),
      checkPort(80),
      checkDuckDns(getPublicIp()),
    ]);
    res.json({
      ok: true,
      time: new Date().toISOString(),
      host: {
        platform: process.platform,
        backendUptimeSec: Math.round(process.uptime()),
        backendMemoryMB: Math.round(process.memoryUsage().rss / 1048576),
        publicIp: getPublicIp() || null,
      },
      services: control.services || [],
      serviceError: control.ok === false ? control.message : null,
      allowed: ALLOWED,
      checks: { game, certs, port80, duckdns: duck },
    });
  });

  app.post('/api/admin/services/:name/:action', authRequired, async (req, res) => {
    const { name, action } = req.params;
    if (!SERVICES.includes(name) || !(ALLOWED[name] || []).includes(action)) {
      return res.status(400).json({ ok: false, message: `"${action}" is not allowed for ${name}.` });
    }
    if (busy.has(name)) return res.status(409).json({ ok: false, message: `${name} is already busy, try again in a moment.` });

    log(`[admin] ${req.user && req.user.username} requested ${action} ${name} from ${req.ip}`);

    // The backend cannot wait for its own restart: reply first, then exit and let the keep-alive loop start it again.
    if (name === 'Backend') {
      res.json({ ok: true, message: 'Backend is restarting (back in about 5-10 seconds).' });
      setTimeout(() => process.exit(0), 400);
      return undefined;
    }

    busy.add(name);
    try {
      const result = await runControl(action, name);
      res.status(result.ok ? 200 : 500).json(result);
    } finally {
      setTimeout(() => busy.delete(name), 3000);
    }
    return undefined;
  });

  // Play statistics collected by the game server (hosting/neon-rift/stats.json).
  app.get('/api/admin/analytics', authRequired, async (req, res) => {
    const data = await getJson('/stats');
    if (!data) {
      return res.json({ ok: false, message: 'No statistics yet: the game server is offline or still on the old version (restart NeonRift).' });
    }
    return res.json({ ok: true, ...data });
  });

  // Announcement shown in the game on the website and in the Android app (stored by the game server).
  const OFFLINE = 'The game server is offline or on the old version: start or restart NeonRift first.';
  app.get('/api/admin/announcement', authRequired, async (req, res) => {
    const data = await getJson('/announcement');
    if (!data) return res.json({ ok: false, message: OFFLINE });
    return res.json({ ok: true, announcement: data.announcement || null });
  });
  app.post('/api/admin/announcement', authRequired, async (req, res) => {
    const { text, level, hours } = req.body || {};
    const r = await sendJson('POST', '/announcement', { text, level, hours });
    if (!r) return res.status(503).json({ ok: false, message: OFFLINE });
    return res.status(r.status === 200 ? 200 : 400).json(r.data);
  });
  app.delete('/api/admin/announcement', authRequired, async (req, res) => {
    const r = await sendJson('DELETE', '/announcement');
    if (!r) return res.status(503).json({ ok: false, message: OFFLINE });
    return res.json(r.data);
  });

  // Local LLM: read-only summary from the runner and the LLM dashboard on this PC (control actions stay local-only).
  app.get('/api/admin/llm', authRequired, async (req, res) => {
    const port = llmPort();
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const [setup, sys, perf, runner] = await Promise.all([
      getJson('/api/setup-status', port, 8000),
      getJson('/api/system', port, 8000),
      getJson(`/api/performance-data?date=${today}`, port, 10000),
      getJson('/api/summary', RUNNER_PORT, 5000),
    ]);
    if (!setup && !sys && !perf && !runner) {
      return res.json({ ok: false, port, message: `Neither the runner (port ${RUNNER_PORT}) nor the LLM dashboard (port ${port}) is answering.` });
    }
    const health = (perf && perf.health) || {};
    return res.json({
      ok: true,
      port,
      today,
      runner,
      lms: setup ? setup.lms : null,
      logs: setup ? setup.logs : null,
      models: setup ? {
        available: setup.models.available,
        loaded: (setup.models.loaded || []).map((m) => ({
          key: m.key,
          context: m.config.context_length || null,
          parallel: m.config.parallel || null,
          flash: m.config.flash_attention,
        })),
      } : null,
      embedding: setup ? setup.embedding : null,
      system: sys ? { cpu: sys.cpu && sys.cpu.pct, cpuModel: sys.cpu && sys.cpu.model, ram: sys.ram, gpu: sys.gpu, llm: sys.llm && { rssMb: sys.llm.rssMb, cpuPct: sys.llm.cpuPct, processes: (sys.llm.processes || []).length }, uptimeSec: sys.host && sys.host.uptimeSec } : null,
      usage: perf ? {
        requests: perf.stats.totalTasks,
        genTokens: perf.stats.totalGenTokens,
        promptTokens: perf.stats.totalPromptTokens,
        genTps: perf.overall.genTps,
        promptTps: perf.overall.promptTps,
        warnings: health.warnings || 0,
        errors: health.errors || 0,
        models: (perf.models || []).sort((a, b) => b.tasks - a.tasks).slice(0, 6)
          .map((m) => ({ name: m.name, tasks: m.tasks, genTps: m.genTps, lastUsed: m.lastUsed, errors: m.errors })),
        recentErrors: (health.recent || []).filter((e) => e.level === 'error').slice(0, 5),
      } : null,
    });
  });

  // Leaderboard moderation (the game server keeps the boards; removing is allowed from this machine only).
  app.get('/api/admin/leaderboard', authRequired, async (req, res) => {
    const board = ['wave', 'score', 'mp', 'daily'].includes(req.query.board) ? req.query.board : 'wave';
    const period = req.query.period === 'all' ? 'all' : 'week';
    const data = await getJson(`/leaderboard?board=${board}&period=${period}&limit=100`);
    if (!data) return res.json({ ok: false, message: 'The game server is offline or on the old version: restart NeonRift.' });
    return res.json({ ok: true, ...data });
  });
  app.post('/api/admin/leaderboard/remove', authRequired, async (req, res) => {
    const { id, board, ban } = req.body || {};
    log(`[admin] ${req.user && req.user.username} removed leaderboard player ${id}${ban ? ' (banned)' : ''}`);
    const r = await sendJson('POST', '/leaderboard/remove', { id, board, ban: !!ban });
    if (!r) return res.status(503).json({ ok: false, message: 'The game server is offline.' });
    return res.status(r.status === 200 ? 200 : 400).json(r.data);
  });

  app.get('/api/admin/logs/:name', authRequired, (req, res) => {
    const { name } = req.params;
    if (!SERVICES.includes(name)) return res.status(400).json({ ok: false, message: 'Unknown service.' });
    const lines = Math.min(500, Math.max(10, parseInt(req.query.lines, 10) || 120));
    const files = name === 'DuckDNS'
      ? { log: tailFile(path.join(LOG_DIR, 'duckdns.log'), lines) }
      : {
        output: tailFile(path.join(LOG_DIR, `${name}.log.out`), lines),
        errors: tailFile(path.join(LOG_DIR, `${name}.log.err`), lines),
        restarts: tailFile(path.join(LOG_DIR, `${name}.log`), 30),
      };
    return res.json({ ok: true, name, files });
  });
}

module.exports = { registerAdminRoutes };
