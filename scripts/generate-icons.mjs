/**
 * Dependency-free PWA icon generator.
 *
 * Rasterizes the FieldCall Capture mark (orange location pin + waveform bars
 * on a dark tile) and writes valid PNGs using only node:zlib. Run with:
 *   npm run icons
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");

// --- Colors ---
const BG = [23, 27, 36]; // #171B24
const BG_DEEP = [10, 12, 17]; // #0A0C11
const PIN = [255, 106, 61]; // #FF6A3D
const BAR = [10, 12, 17]; // #0A0C11

// --- Scene definition in a 512-unit coordinate space ---
function sample(x, y, rounded) {
  // Background tile (rounded corners unless full-bleed/maskable).
  if (rounded && !insideRoundedRect(x, y, 0, 0, 512, 512, 116)) return null;

  // Vertical gradient background.
  const t = y / 512;
  const bg = [
    BG[0] + (BG_DEEP[0] - BG[0]) * t,
    BG[1] + (BG_DEEP[1] - BG[1]) * t,
    BG[2] + (BG_DEEP[2] - BG[2]) * t,
  ];

  // Location pin: circle + tail triangle.
  const inCircle = dist(x, y, 256, 218) <= 132;
  const inTail = insideTriangle(x, y, [256, 442], [166, 290], [346, 290]);
  if (inCircle || inTail) {
    // Waveform bars knocked out of the pin head.
    const bars = [
      [205, 218, 26, 64],
      [256, 218, 26, 124],
      [307, 218, 26, 50],
    ];
    for (const [cx, cy, w, h] of bars) {
      if (insideRoundedRect(x, y, cx - w / 2, cy - h / 2, w, h, w / 2)) return BAR;
    }
    return PIN;
  }

  return bg;
}

function dist(x, y, cx, cy) {
  return Math.hypot(x - cx, y - cy);
}

function insideRoundedRect(x, y, rx, ry, w, h, r) {
  if (x < rx || x > rx + w || y < ry || y > ry + h) return false;
  const dx = Math.max(rx + r - x, 0, x - (rx + w - r));
  const dy = Math.max(ry + r - y, 0, y - (ry + h - r));
  return dx * dx + dy * dy <= r * r;
}

function insideTriangle(px, py, a, b, c) {
  const s = (p1, p2) => (px - p2[0]) * (p1[1] - p2[1]) - (p1[0] - p2[0]) * (py - p2[1]);
  const d1 = s(a, b);
  const d2 = s(b, c);
  const d3 = s(c, a);
  const neg = d1 < 0 || d2 < 0 || d3 < 0;
  const pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(neg && pos);
}

// --- Rasterizer with 2x2 supersampling ---
function render(size, rounded) {
  const px = new Uint8Array(size * size * 4);
  const scale = 512 / size;
  const offsets = [0.25, 0.75];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0,
        g = 0,
        b = 0,
        a = 0;
      for (const oy of offsets) {
        for (const ox of offsets) {
          const c = sample((x + ox) * scale, (y + oy) * scale, rounded);
          if (c) {
            r += c[0];
            g += c[1];
            b += c[2];
            a += 255;
          }
        }
      }
      const i = (y * size + x) * 4;
      const samples = 4;
      const alpha = a / samples;
      const covered = a / 255 || 1;
      px[i] = Math.round(r / covered);
      px[i + 1] = Math.round(g / covered);
      px[i + 2] = Math.round(b / covered);
      px[i + 3] = Math.round(alpha);
    }
  }
  return px;
}

// --- Minimal PNG encoder ---
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(pixels, size) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  // scanlines with filter byte 0
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    Buffer.from(pixels.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// --- Generate ---
mkdirSync(OUT_DIR, { recursive: true });

const targets = [
  { file: "icon-192.png", size: 192, rounded: true },
  { file: "icon-512.png", size: 512, rounded: true },
  { file: "icon-512-maskable.png", size: 512, rounded: false },
  { file: "apple-touch-icon.png", size: 180, rounded: false },
];

for (const { file, size, rounded } of targets) {
  const png = encodePng(render(size, rounded), size);
  writeFileSync(join(OUT_DIR, file), png);
  console.log(`wrote public/icons/${file} (${png.length} bytes)`);
}
