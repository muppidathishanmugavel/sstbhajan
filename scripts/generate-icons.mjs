import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function renderIconPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const border1 = size * 0.06;
  const border2 = size * 0.095;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < size; x++) {
      const px = rowStart + 1 + x * 4;
      // Maroon background #5B1A18
      let r = 91, g = 26, b = 24, a = 255;

      const inOuterBorder =
        x >= border1 &&
        x <= size - border1 &&
        y >= border1 &&
        y <= size - border1 &&
        (x < border1 + size * 0.018 ||
          x > size - border1 - size * 0.018 ||
          y < border1 + size * 0.018 ||
          y > size - border1 - size * 0.018);

      // Gold border #D9AF5B
      if (inOuterBorder) {
        r = 217; g = 175; b = 91;
      }

      // Inner book rectangle (cream #FBF6EC)
      const bx1 = size * 0.22;
      const bx2 = size * 0.78;
      const by1 = size * 0.48;
      const by2 = size * 0.76;
      if (x >= bx1 && x <= bx2 && y >= by1 && y <= by2) {
        r = 251; g = 246; b = 236;
        if (Math.abs(x - cx) < size * 0.012) {
          r = 140; g = 74; b = 39; // spine
        }
      }

      // Temple lamp flame above book
      const dx = (x - cx) / (size * 0.06);
      const dy = (y - size * 0.30) / (size * 0.10);
      if (dx * dx + dy * dy <= 1.0 && y < size * 0.39) {
        r = 248; g = 216; b = 120;
      }
      // Lamp base
      if (y >= size * 0.39 && y <= size * 0.43 && Math.abs(x - cx) <= size * 0.11) {
        r = 217; g = 175; b = 91;
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = a;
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

  const compressed = zlib.deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = path.resolve('public');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), renderIconPng(192));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), renderIconPng(512));
console.log('Generated PWA PNG icons.');
