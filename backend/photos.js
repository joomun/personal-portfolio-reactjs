// Photo service: upload from the phone, automatic edit on this PC, view and download again.
//   Page: https://api.noorpersonalspace.africa/photos
//   API:  /api/photos...   (see hosting/README-windows.md)
//
// Sign-in uses the normal /api/login, then swaps that 8-hour admin token for a 60-day token that
// opens photos only. It is signed with a different key, so it is useless on the admin routes.
// Changing JWT_SECRET signs every phone out.
const crypto = require('crypto');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { pipeline } = require('stream/promises');
const { Transform } = require('stream');
const { Worker } = require('worker_threads');
const jwt = require('jsonwebtoken');

const PHOTO_DIR = path.resolve(process.env.PHOTO_DIR || path.join(__dirname, '..', 'hosting', 'photos'));
const TRASH_DIR = path.join(PHOTO_DIR, '_trash');
const TMP_DIR = path.join(PHOTO_DIR, '_incoming');
const MAX_BYTES = 80 * 1024 * 1024;
const MIN_FREE_BYTES = 5 * 1024 ** 3; // never fill the disk the game server also needs
const EDIT_TIMEOUT_MS = 3 * 60 * 1000;
const SESSION_DAYS = 60;
const COOKIE = 'photos_session';
const LOOKS = ['natural', 'huawei', 'vivid'];
const ID = /^[a-f0-9]{24}$/;

// Really loads it, so a broken or wrong-platform install switches photos off instead of failing later.
function hasSharp() {
  try {
    require('sharp');
    return true;
  } catch {
    return false;
  }
}

// Goes by the file's first bytes, not its name.
function imageType(head) {
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'jpg';
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function cleanName(raw) {
  const base = path.basename(String(raw || '').replace(/\\/g, '/')).replace(/\.[^.]*$/, '');
  return base.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 80) || 'photo';
}

function registerPhotoRoutes(app, { authRequired, log, jwtSecret }) {
  const secretIsSafe = !!jwtSecret && jwtSecret !== 'change-this-to-a-long-random-secret';
  const photoKey = crypto.createHmac('sha256', String(jwtSecret)).update('photos-session').digest('hex');
  const photos = new Map();
  const queue = [];
  let working = false;

  const dirOf = (id) => path.join(PHOTO_DIR, id);

  async function save(p) {
    const file = path.join(dirOf(p.id), 'meta.json');
    await fsp.writeFile(`${file}.tmp`, JSON.stringify(p, null, 2));
    await fsp.rename(`${file}.tmp`, file);
  }

  function publicView(p) {
    const { id, name, added, look, status, error, width, height, bytes, version } = p;
    return { id, name, added, look, status, error: error || null, width, height, bytes, version };
  }

  function edit(p) {
    return new Promise((resolve) => {
      const worker = new Worker(path.join(__dirname, 'photo-worker.js'), {
        workerData: { input: path.join(dirOf(p.id), `original.${p.ext}`), dir: dirOf(p.id), look: p.look },
      });
      let done = false;
      const finish = (result) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        worker.terminate();
        resolve(result);
      };
      const timer = setTimeout(() => finish({ ok: false, message: 'Editing took too long.' }), EDIT_TIMEOUT_MS);
      worker.on('message', finish);
      worker.on('error', (e) => finish({ ok: false, message: e.message }));
      worker.on('exit', () => finish({ ok: false, message: 'The editor stopped unexpectedly.' }));
    });
  }

  // One photo at a time, so a big batch does not slow down the game server.
  async function work() {
    if (working) return;
    working = true;
    while (queue.length) {
      const p = photos.get(queue.shift());
      if (!p) continue;
      try {
        p.status = 'editing';
        const r = await edit(p);
        p.status = r.ok ? 'ready' : 'failed';
        p.error = r.ok ? null : r.message;
        if (r.ok) { p.width = r.width; p.height = r.height; p.version += 1; }
        log(`[photos] ${p.id} ${p.status}${p.error ? `: ${p.error}` : ''}`);
        if (photos.has(p.id)) await save(p);
      } catch (error) {
        p.status = 'failed';
        p.error = error.message;
        log(`[photos] ${p.id} failed: ${error.message}`);
      }
    }
    working = false;
  }

  function enqueue(p) {
    p.status = 'queued';
    p.error = null;
    if (!queue.includes(p.id)) queue.push(p.id);
    work();
  }

  function loadLibrary() {
    fs.mkdirSync(TRASH_DIR, { recursive: true });
    fs.mkdirSync(TMP_DIR, { recursive: true });
    for (const f of fs.readdirSync(TMP_DIR)) fs.rmSync(path.join(TMP_DIR, f), { force: true }); // half-finished uploads
    for (const id of fs.readdirSync(PHOTO_DIR).filter((n) => ID.test(n))) {
      try {
        const p = JSON.parse(fs.readFileSync(path.join(dirOf(id), 'meta.json'), 'utf8'));
        photos.set(id, p);
        if (p.status === 'queued' || p.status === 'editing') enqueue(p); // interrupted by a restart
      } catch (error) {
        log(`[photos] skipped ${id}: ${error.message}`);
      }
    }
  }

  function photoAuth(req, res, next) {
    const header = req.headers.authorization || '';
    const cookie = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
    const token = header.startsWith('Bearer ') ? header.slice(7) : cookie && cookie.slice(COOKIE.length + 1);
    try {
      jwt.verify(token || '', photoKey, { algorithms: ['HS256'] });
      return next();
    } catch {
      return res.status(401).json({ ok: false, message: 'Sign in to see your photos.' });
    }
  }

  const route = (fn) => (req, res) => fn(req, res).catch((error) => {
    log(`[photos] ${req.method} failed: ${error.message}`);
    if (!res.headersSent) res.status(500).json({ ok: false, message: 'Something went wrong on the PC. See the Backend log.' });
    else res.destroy();
  });

  function find(req, res) {
    const p = ID.test(req.params.id) ? photos.get(req.params.id) : null;
    if (!p) res.status(404).json({ ok: false, message: 'Photo not found.' });
    return p;
  }

  app.get('/photos', (req, res) => {
    res.set({
      'Cache-Control': 'no-cache',
      'X-Robots-Tag': 'noindex',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    });
    res.sendFile(path.join(__dirname, 'photos.html'));
  });

  if (!secretIsSafe || !hasSharp()) {
    const message = secretIsSafe
      ? 'Photo editing is not installed yet: run "npm install" in the backend folder, then restart Backend.'
      : 'Set a long random JWT_SECRET in backend/.env before using photos.';
    log(`[photos] disabled. ${message}`);
    app.use('/api/photos', (req, res) => res.status(503).json({ ok: false, message }));
    return;
  }

  try {
    loadLibrary();
  } catch (error) {
    log(`[photos] disabled. Cannot use ${PHOTO_DIR}: ${error.message}`);
    app.use('/api/photos', (req, res) => res.status(503).json({ ok: false, message: 'The photo folder on the PC cannot be opened.' }));
    return;
  }

  app.use('/api/photos', (req, res, next) => {
    res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    next();
  });

  app.post('/api/photos/session', authRequired, (req, res) => {
    const token = jwt.sign({ scope: 'photos' }, photoKey, { expiresIn: `${SESSION_DAYS}d` });
    res.cookie(COOKIE, token, {
      httpOnly: true, secure: req.secure, sameSite: 'strict', path: '/api/photos', maxAge: SESSION_DAYS * 86400000,
    });
    res.json({ ok: true, token, days: SESSION_DAYS }); // an app keeps the token, the web page uses the cookie
  });

  app.post('/api/photos/logout', (req, res) => {
    res.clearCookie(COOKIE, { path: '/api/photos' });
    res.json({ ok: true });
  });

  app.get('/api/photos', photoAuth, (req, res) => {
    const list = [...photos.values()].sort((a, b) => b.added.localeCompare(a.added)).map(publicView);
    res.json({ ok: true, looks: LOOKS, photos: list });
  });

  // Body = the image file itself. ?name=DSC_0001.JPG&look=huawei
  // Sending the same file twice returns the photo that is already here, so retrying is always safe.
  app.post('/api/photos', photoAuth, route(async (req, res) => {
    const refuse = (status, message) => {
      res.set('Connection', 'close');
      res.status(status).json({ ok: false, message });
    };
    if (!/^(image\/|application\/octet-stream)/.test(req.headers['content-type'] || '')) return refuse(415, 'Send the image file as the request body.');
    if (Number(req.headers['content-length']) > MAX_BYTES) return refuse(413, 'This photo is larger than 80 MB.');
    const disk = await fsp.statfs(PHOTO_DIR);
    if (disk.bavail * disk.bsize < MIN_FREE_BYTES) return refuse(507, 'The PC has less than 5 GB free. Make some space first.');

    const look = LOOKS.includes(req.query.look) ? req.query.look : 'huawei';
    const tmp = path.join(TMP_DIR, crypto.randomUUID());
    const hash = crypto.createHash('sha256');
    let bytes = 0;
    let head = Buffer.alloc(0);
    const meter = new Transform({
      transform(chunk, enc, cb) {
        bytes += chunk.length;
        if (bytes > MAX_BYTES) return cb(Object.assign(new Error('too large'), { tooLarge: true }));
        if (head.length < 16) head = Buffer.concat([head, chunk.subarray(0, 16)]);
        hash.update(chunk);
        return cb(null, chunk);
      },
    });
    try {
      await pipeline(req, meter, fs.createWriteStream(tmp));
      const ext = imageType(head);
      if (!ext) return refuse(415, 'Only JPEG, PNG and WebP photos work. RAW (.NEF) and HEIC are not supported.');
      const id = hash.digest('hex').slice(0, 24);
      const existing = photos.get(id);
      if (existing) return res.json({ ok: true, duplicate: true, photo: publicView(existing) });

      const p = {
        id, ext, name: cleanName(req.query.name), added: new Date().toISOString(), look, status: 'queued', error: null, bytes, version: 0,
      };
      photos.set(id, p);
      try {
        await fsp.mkdir(dirOf(id), { recursive: true });
        await fsp.rename(tmp, path.join(dirOf(id), `original.${ext}`));
        await save(p);
      } catch (error) {
        photos.delete(id);
        throw error;
      }
      log(`[photos] received ${id} (${Math.round(bytes / 1024)} KB)`);
      enqueue(p);
      return res.status(201).json({ ok: true, photo: publicView(p) });
    } catch (error) {
      if (error.tooLarge) return refuse(413, 'This photo is larger than 80 MB.');
      throw error;
    } finally {
      await fsp.rm(tmp, { force: true });
    }
  }));

  app.post('/api/photos/:id/look', photoAuth, route(async (req, res) => {
    const p = find(req, res);
    if (!p) return undefined;
    if (!LOOKS.includes(req.body && req.body.look)) return res.status(400).json({ ok: false, message: 'Unknown look.' });
    if (p.status === 'queued' || p.status === 'editing') return res.status(409).json({ ok: false, message: 'This photo is still being edited.' });
    p.look = req.body.look;
    enqueue(p);
    return res.json({ ok: true, photo: publicView(p) });
  }));

  const FILES = { thumb: 'thumb.webp', before: 'before.jpg', after: 'after.jpg', edited: 'edited.jpg' };
  app.get('/api/photos/:id/:file', photoAuth, (req, res) => {
    const p = find(req, res);
    if (!p) return undefined;
    const { file } = req.params;
    const onDisk = file === 'original' ? `original.${p.ext}` : Object.hasOwn(FILES, file) ? FILES[file] : null;
    if (!onDisk) return res.status(404).json({ ok: false, message: 'File not found.' });
    if (file === 'edited') res.attachment(`${p.name}_edited.jpg`);
    if (file === 'original') res.attachment(`${p.name}.${p.ext}`);
    res.set('Cache-Control', 'private, max-age=31536000'); // the page adds ?v=<version>
    return res.sendFile(onDisk, { root: dirOf(p.id), cacheControl: false }, (error) => {
      if (error && !res.headersSent) res.status(404).json({ ok: false, message: 'File not ready.' });
    });
  });

  // Nothing is erased: the folder moves to _trash, which you can empty on the PC.
  app.delete('/api/photos/:id', photoAuth, route(async (req, res) => {
    const p = find(req, res);
    if (!p) return undefined;
    if (p.status === 'queued' || p.status === 'editing') return res.status(409).json({ ok: false, message: 'This photo is still being edited.' });
    await fsp.rename(dirOf(p.id), path.join(TRASH_DIR, `${p.id}-${Date.now()}`));
    photos.delete(p.id);
    return res.json({ ok: true });
  }));

  log(`[photos] ready, ${photos.size} photo(s) in ${PHOTO_DIR}`);
}

module.exports = { registerPhotoRoutes };
