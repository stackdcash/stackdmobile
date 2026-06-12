/* eslint-disable */
// Generates the app's brand assets (icon, adaptive icon, splash, favicon)
// from the Stackd mark — three green rounded bars — without any image deps.
// Output is written to assets/images/. Run: node scripts/gen-assets.js

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// ---- minimal PNG encoder (8-bit RGBA, no interlace) ------------------------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  // filter byte 0 at the start of each scanline
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---- drawing ---------------------------------------------------------------

function makeCanvas(w, h, bg /* [r,g,b,a] or null for transparent */) {
  const buf = Buffer.alloc(w * h * 4);
  if (bg) {
    for (let i = 0; i < w * h; i++) {
      buf[i * 4] = bg[0];
      buf[i * 4 + 1] = bg[1];
      buf[i * 4 + 2] = bg[2];
      buf[i * 4 + 3] = bg[3];
    }
  }
  return { w, h, buf };
}

/** Distance from point to segment AB. */
function segDist(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const apx = px - ax;
  const apy = py - ay;
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby) / (abx * abx + aby * aby || 1)));
  const dx = apx - abx * t;
  const dy = apy - aby * t;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Draw an anti-aliased horizontal capsule (rounded bar) with src-over blending. */
function drawCapsule(canvas, x0, y0, x1, y1, radius, color /* [r,g,b,a 0..1] */) {
  const minX = Math.max(0, Math.floor(Math.min(x0, x1) - radius - 2));
  const maxX = Math.min(canvas.w - 1, Math.ceil(Math.max(x0, x1) + radius + 2));
  const minY = Math.max(0, Math.floor(Math.min(y0, y1) - radius - 2));
  const maxY = Math.min(canvas.h - 1, Math.ceil(Math.max(y0, y1) + radius + 2));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d = segDist(x + 0.5, y + 0.5, x0, y0, x1, y1) - radius;
      const cov = Math.max(0, Math.min(1, 0.5 - d)); // 1px anti-alias band
      if (cov <= 0) continue;
      const a = color[3] * cov;
      const i = (y * canvas.w + x) * 4;
      const da = canvas.buf[i + 3] / 255;
      const outA = a + da * (1 - a);
      if (outA <= 0) continue;
      for (let c = 0; c < 3; c++) {
        const sc = color[c];
        const dc = canvas.buf[i + c];
        canvas.buf[i + c] = Math.round((sc * a + dc * da * (1 - a)) / outA);
      }
      canvas.buf[i + 3] = Math.round(outA * 255);
    }
  }
}

const GREEN = [0x22, 0xc5, 0x5e];
const WHITE = [0xff, 0xff, 0xff];

/** The Stackd mark: three bars with decreasing opacity, centered in a box. */
function drawMark(canvas, cx, cy, barW, barH, gap, rgb) {
  const alphas = [1, 0.7, 0.4];
  const r = barH / 2;
  const totalH = barH * 3 + gap * 2;
  let yc = cy - totalH / 2 + r;
  for (const a of alphas) {
    drawCapsule(canvas, cx - barW / 2 + r, yc, cx + barW / 2 - r, yc, r, [...rgb, a]);
    yc += barH + gap;
  }
}

function writePng(name, canvas) {
  const out = path.join(__dirname, '..', 'assets', 'images', name);
  fs.writeFileSync(out, encodePng(canvas.w, canvas.h, canvas.buf));
  console.log('wrote', path.relative(process.cwd(), out));
}

// App icon — black tile, mark at ~45% width.
{
  const c = makeCanvas(1024, 1024, [0, 0, 0, 255]);
  drawMark(c, 512, 512, 460, 92, 70, GREEN);
  writePng('icon.png', c);
}

// Android adaptive foreground — transparent, mark inside the 66% safe zone.
{
  const c = makeCanvas(1024, 1024, null);
  drawMark(c, 512, 512, 430, 86, 66, GREEN);
  writePng('adaptive-icon.png', c);
}

// Android monochrome — white mark on transparent.
{
  const c = makeCanvas(1024, 1024, null);
  drawMark(c, 512, 512, 430, 86, 66, WHITE);
  writePng('adaptive-icon-mono.png', c);
}

// Splash mark — transparent (splash background is configured black).
{
  const c = makeCanvas(512, 512, null);
  drawMark(c, 256, 256, 300, 60, 46, GREEN);
  writePng('splash-icon.png', c);
}

// Web favicon.
{
  const c = makeCanvas(64, 64, [0, 0, 0, 255]);
  drawMark(c, 32, 32, 36, 7.5, 5.5, GREEN);
  writePng('favicon.png', c);
}
