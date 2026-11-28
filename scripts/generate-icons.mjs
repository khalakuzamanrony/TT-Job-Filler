/**
 * Generates the PNG action icons (16/32/48/128) with no image dependencies.
 * Design: rounded green tile with a white check mark, drawn with supersampling.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT_DIR = path.join(process.cwd(), 'assets', 'icons');
const SIZES = [16, 32, 48, 128];
const SCALE = 4;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lengthSq));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function insideRoundedRect(x, y, left, top, right, bottom, radius) {
  if (x < left || x > right || y < top || y > bottom) return false;
  const cx = Math.min(Math.max(x, left + radius), right - radius);
  const cy = Math.min(Math.max(y, top + radius), bottom - radius);
  return Math.hypot(x - cx, y - cy) <= radius;
}

function render(size) {
  const dimension = size * SCALE;
  const pixels = Buffer.alloc(dimension * dimension * 4);
  const radius = dimension * 0.23;
  const stroke = dimension * 0.085;

  for (let y = 0; y < dimension; y += 1) {
    for (let x = 0; x < dimension; x += 1) {
      const nx = (x + 0.5) / dimension;
      const ny = (y + 0.5) / dimension;
      const offset = (y * dimension + x) * 4;

      const inTile = insideRoundedRect(
        x,
        y,
        0,
        0,
        dimension - 1,
        dimension - 1,
        radius,
      );

      // Check mark: two segments, always white.
      const onCheck =
        distToSegment(nx, ny, 0.27, 0.53, 0.44, 0.7) <= stroke / dimension / 2 + 0.004 ||
        distToSegment(nx, ny, 0.44, 0.7, 0.73, 0.33) <= stroke / dimension / 2 + 0.004;

      if (!inTile) {
        pixels[offset + 3] = 0;
        continue;
      }

      // Vertical green gradient.
      const t = ny;
      const r = Math.round(13 - 3 * t);
      const g = Math.round(122 - 38 * t);
      const b = Math.round(72 - 24 * t);

      if (onCheck) {
        pixels[offset] = 255;
        pixels[offset + 1] = 255;
        pixels[offset + 2] = 255;
      } else {
        pixels[offset] = r;
        pixels[offset + 1] = g;
        pixels[offset + 2] = b;
      }
      pixels[offset + 3] = 255;
    }
  }

  // Downsample by averaging SCALE x SCALE blocks (premultiplied for clean edges).
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SCALE; sy += 1) {
        for (let sx = 0; sx < SCALE; sx += 1) {
          const si = ((y * SCALE + sy) * dimension + (x * SCALE + sx)) * 4;
          const alpha = pixels[si + 3] / 255;
          r += pixels[si] * alpha;
          g += pixels[si + 1] * alpha;
          b += pixels[si + 2] * alpha;
          a += alpha;
        }
      }
      const count = SCALE * SCALE;
      const outOffset = (y * size + x) * 4;
      if (a === 0) {
        out[outOffset + 3] = 0;
        continue;
      }
      out[outOffset] = Math.round(r / a);
      out[outOffset + 1] = Math.round(g / a);
      out[outOffset + 2] = Math.round(b / a);
      out[outOffset + 3] = Math.round((a / count) * 255);
    }
  }
  return encodePng(size, size, out);
}

await fs.mkdir(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const file = path.join(OUT_DIR, `icon-${size}.png`);
  await fs.writeFile(file, render(size));
  console.log(`icons: wrote ${path.relative(process.cwd(), file)}`);
}
