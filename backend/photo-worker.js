// Edits one photo, then exits. Runs in a worker thread (started by photos.js), so a slow or
// broken photo never blocks or crashes the login, the admin API or the game controls.
const path = require('path');
const { parentPort, workerData } = require('worker_threads');
const sharp = require('sharp');

sharp.cache(false);

const LOOKS = {
  natural: { lift: 0.4, colour: 0.16, warm: 0.5, contrast: 0.15, sharpen: 0.5 },
  huawei: { lift: 0.6, colour: 0.4, warm: 1, contrast: 0.35, sharpen: 0.9 },
  vivid: { lift: 0.7, colour: 0.7, warm: 1, contrast: 0.5, sharpen: 1.2 },
};
const MAX_PIXELS = 110e6;
const EPS = 1e-3;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// sRGB byte -> linear light
const TO_LINEAR = new Float32Array(256).map((_, i) => (i / 255) ** 2.2);
// linear light (0..1 in 65536 steps) -> display value 0..1
const TO_DISPLAY = new Float32Array(65537).map((_, i) => (i / 65536) ** (1 / 2.2));

// Box blur with edge clamping, O(1) per pixel whatever the radius.
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const n = 2 * r + 1;
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    let sum = 0;
    for (let i = -r; i <= r; i += 1) sum += src[row + clamp(i, 0, w - 1)];
    for (let x = 0; x < w; x += 1) {
      tmp[row + x] = sum / n;
      sum += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x += 1) {
    let sum = 0;
    for (let i = -r; i <= r; i += 1) sum += tmp[clamp(i, 0, h - 1) * w + x];
    for (let y = 0; y < h; y += 1) {
      out[y * w + x] = sum / n;
      sum += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

// Measures the light in a small copy of the photo. Returns the two maps of a guided filter:
// "base light" at a pixel = a * log2(brightness) + b, which follows edges instead of making halos.
function analyse(px, w, h) {
  const n = w * h;
  const L = new Float32Array(n);
  const LL = new Float32Array(n);
  let red = 0;
  let blue = 0;
  for (let i = 0, p = 0; i < n; i += 1, p += 3) {
    const r = TO_LINEAR[px[p]];
    const g = TO_LINEAR[px[p + 1]];
    const b = TO_LINEAR[px[p + 2]];
    red += r;
    blue += b;
    L[i] = Math.log2(0.2126 * r + 0.7152 * g + 0.0722 * b + EPS);
    LL[i] = L[i] * L[i];
  }
  const r = Math.max(2, Math.round(Math.max(w, h) * 0.037));
  const m = boxBlur(L, w, h, r);
  const m2 = boxBlur(LL, w, h, r);
  const a = new Float32Array(n);
  const b = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const v = Math.max(0, m2[i] - m[i] * m[i]);
    a[i] = v / (v + 0.25);
    b[i] = m[i] * (1 - a[i]);
  }
  const sorted = Float32Array.from(L).sort();
  return {
    a: boxBlur(a, w, h, r),
    b: boxBlur(b, w, h, r),
    median: sorted[n >> 1],
    redOverBlue: (red + EPS) / (blue + EPS),
  };
}

function tone(px, W, H, map, w, h, look) {
  // Night scenes stay night: the darker the typical pixel, the less the shadows are lifted.
  const night = clamp((Math.log2(0.03) - map.median) / 3, 0, 1);
  // Photos that are already bright (most phone photos) only get a light touch.
  const bright = clamp((map.median - Math.log2(0.14)) / 1.3, 0, 1);
  const lift = look.lift * (1 - 0.5 * night) * (1 - 0.5 * bright);
  const white = 0.93 + 0.07 * bright;
  const colour = look.colour * (1 - 0.6 * bright);
  const contrast = look.contrast * (1 - 0.8 * night);
  const maxLift = 2.8 - 1.1 * night;
  // Photos that are already warm (sunset, lamps) are not warmed again.
  const warm = look.warm * clamp(1 - (map.redOverBlue - 1) / 0.3, 0, 1);
  const wr = 1 + 0.08 * warm;
  const wb = 1 - 0.1 * warm;
  const target = Math.log2(0.42);

  for (let y = 0; y < H; y += 1) {
    const fy = clamp(((y + 0.5) * h) / H - 0.5, 0, h - 1);
    const y0 = Math.floor(fy);
    const y1 = Math.min(h - 1, y0 + 1);
    const ty = fy - y0;
    for (let x = 0; x < W; x += 1) {
      const fx = clamp(((x + 0.5) * w) / W - 0.5, 0, w - 1);
      const x0 = Math.floor(fx);
      const x1 = Math.min(w - 1, x0 + 1);
      const tx = fx - x0;
      const k00 = (1 - tx) * (1 - ty);
      const k10 = tx * (1 - ty);
      const k01 = (1 - tx) * ty;
      const k11 = tx * ty;
      const i00 = y0 * w + x0;
      const i10 = y0 * w + x1;
      const i01 = y1 * w + x0;
      const i11 = y1 * w + x1;
      const a = map.a[i00] * k00 + map.a[i10] * k10 + map.a[i01] * k01 + map.a[i11] * k11;
      const b = map.b[i00] * k00 + map.b[i10] * k10 + map.b[i01] * k01 + map.b[i11] * k11;

      const p = (y * W + x) * 3;
      const r = TO_LINEAR[px[p]];
      const g = TO_LINEAR[px[p + 1]];
      const bl = TO_LINEAR[px[p + 2]];
      const Y = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
      const L = Math.log2(Y + EPS);
      const base = a * L + b;
      let Y2 = 2 ** (base + clamp((target - base) * lift, -0.1, maxLift) + (L - base) * 1.12);
      if (Y2 > 0.6) Y2 = 0.6 + 0.4 * (1 - Math.exp(-(Y2 - 0.6) / 0.4)); // soft shoulder for highlights
      const gain = Y2 / (Y + EPS);

      let R = TO_DISPLAY[(clamp(r * gain * wr, 0, 1) * 65536) | 0] / white;
      let G = TO_DISPLAY[(clamp(g * gain, 0, 1) * 65536) | 0] / white;
      let B = TO_DISPLAY[(clamp(bl * gain * wb, 0, 1) * 65536) | 0] / white;

      // Contrast and colour work on brightness and colour separately, so hues do not shift.
      const luma = Math.min(1, 0.299 * R + 0.587 * G + 0.114 * B);
      const luma2 = luma + contrast * (luma - 0.45) * (1 - Math.abs(2 * luma - 1));
      const c = Math.max(R, G, B) - Math.min(R, G, B);
      const sat = 1 + colour * clamp(c / 0.35, 0, 1) * clamp(1.6 - c / 0.7, 0, 1);
      R = luma2 + (R - luma) * sat;
      G = luma2 + (G - luma) * sat;
      B = luma2 + (B - luma) * sat;
      px[p] = clamp(R * 255 + 0.5, 0, 255);
      px[p + 1] = clamp(G * 255 + 0.5, 0, 255);
      px[p + 2] = clamp(B * 255 + 0.5, 0, 255);
    }
  }
}

async function run({ input, dir, look }) {
  const open = () => sharp(input, { limitInputPixels: MAX_PIXELS, failOn: 'error' })
    .rotate() // apply the camera's orientation
    .flatten({ background: '#ffffff' })
    .toColourspace('srgb');
  const preview = (img) => img.resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 });

  const small = await open().resize(540, 540, { fit: 'inside', withoutEnlargement: true })
    .raw().toBuffer({ resolveWithObject: true });
  const map = analyse(small.data, small.info.width, small.info.height);

  const full = await open().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = full.info;
  if (full.info.channels !== 3) throw new Error('Unsupported colour format.');
  tone(full.data, width, height, map, small.info.width, small.info.height, LOOKS[look] || LOOKS.huawei);

  const result = () => sharp(full.data, { raw: { width, height, channels: 3 }, limitInputPixels: MAX_PIXELS });
  await preview(open()).toFile(path.join(dir, 'before.jpg'));
  await result().sharpen({ sigma: 1, m1: 0.2, m2: (LOOKS[look] || LOOKS.huawei).sharpen })
    .jpeg({ quality: 93, chromaSubsampling: '4:4:4' }).toFile(path.join(dir, 'edited.jpg'));
  await preview(result()).toFile(path.join(dir, 'after.jpg'));
  await result().resize(480, 480, { fit: 'cover' }).webp({ quality: 78 }).toFile(path.join(dir, 'thumb.webp'));
  return { width, height };
}

run(workerData).then(
  (info) => parentPort.postMessage({ ok: true, ...info }),
  (error) => parentPort.postMessage({ ok: false, message: error.message }),
);
