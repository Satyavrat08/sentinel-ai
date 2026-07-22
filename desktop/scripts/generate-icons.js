/**
 * Generates PNG icons for electron-builder from embedded minimal PNG templates.
 * Run: node scripts/generate-icons.js
 */
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const assetsDir = path.join(__dirname, "..", "assets");

// Minimal 256x256 PNG with dark bg + cyan shield-like center (pre-computed IDAT would be complex)
// Instead: create a valid small PNG programmatically via raw RGBA buffer

function crc32(buf) {
  let c = 0xffffffff;
  const table = [];
  for (let n = 0; n < 256; n++) {
    let cv = n;
    for (let k = 0; k < 8; k++) cv = cv & 1 ? 0xedb88320 ^ (cv >>> 1) : cv >>> 1;
    table[n] = cv;
  }
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.32;

  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1) + 1;
    raw[row - 1] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const i = row + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const inShield = dy > -r * 0.3 && dist < r && dy < r * 0.9;
      const inRing = dist > r * 0.85 && dist < r * 0.95 && dy > -r * 0.2;

      if (inShield || inRing) {
        raw[i] = 0;
        raw[i + 1] = 255;
        raw[i + 2] = 200;
        raw[i + 3] = inRing ? 180 : 220;
      } else if (dist < r * 1.1 && dy < r) {
        raw[i] = 0;
        raw[i + 1] = 255;
        raw[i + 2] = 200;
        raw[i + 3] = 40;
      } else {
        raw[i] = 10;
        raw[i + 1] = 14;
        raw[i + 2] = 23;
        raw[i + 3] = 255;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", compressed),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true });

const icon256 = createPng(256);
const icon16 = createPng(16);

fs.writeFileSync(path.join(assetsDir, "icon.png"), icon256);
fs.writeFileSync(path.join(assetsDir, "tray-icon.png"), icon16);

console.log("Generated assets/icon.png (256x256)");
console.log("Generated assets/tray-icon.png (16x16)");
