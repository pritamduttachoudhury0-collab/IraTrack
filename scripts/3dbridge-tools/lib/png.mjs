/**
 * 3DBridge Tools — Pure-Node PNG Decoder & Encoder (zero dependencies)
 * Supports 8-bit non-interlaced gray (0), RGB (2), palette (3), RGBA (6).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { inflateSync, deflateSync } from 'node:zlib';

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

export function decodePNG(bufOrPath) {
  const buf = typeof bufOrPath === 'string' ? readFileSync(bufOrPath) : bufOrPath;
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== sig[i]) throw new Error('Not a PNG file (convert JPG first with PIL/ImageMagick).');
  }
  let off = 8, ihdr = null, plte = null, trns = null;
  const idat = [];
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      ihdr = { w: data.readUInt32BE(0), h: data.readUInt32BE(4), bitDepth: data[8], colorType: data[9], interlace: data[12] };
    } else if (type === 'PLTE') plte = Buffer.from(data);
    else if (type === 'tRNS') trns = Buffer.from(data);
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (!ihdr) throw new Error('PNG missing IHDR');
  if (ihdr.bitDepth !== 8) throw new Error(`Unsupported bitDepth ${ihdr.bitDepth} (need 8)`);
  if (ihdr.interlace !== 0) throw new Error('Interlaced PNG unsupported');
  const chan = { 0: 1, 2: 3, 3: 1, 6: 4 }[ihdr.colorType];
  if (!chan) throw new Error(`Unsupported colorType ${ihdr.colorType}`);

  const raw = inflateSync(Buffer.concat(idat));
  const { w, h } = ihdr;
  const stride = w * chan;
  const out = Buffer.alloc(h * stride);
  let pos = 0;
  for (let y = 0; y < h; y++) {
    const filter = raw[pos++];
    const line = raw.subarray(pos, pos + stride); pos += stride;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    const prevY = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= chan ? cur[x - chan] : 0;
      const b = prevY ? prevY[x] : 0;
      const c = prevY && x >= chan ? prevY[x - chan] : 0;
      let v = line[x];
      if (filter === 1) v = (v + a) & 255;
      else if (filter === 2) v = (v + b) & 255;
      else if (filter === 3) v = (v + ((a + b) >> 1)) & 255;
      else if (filter === 4) v = (v + paeth(a, b, c)) & 255;
      cur[x] = v;
    }
  }
  const rgba = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    if (ihdr.colorType === 0) { const g = out[i]; rgba.set([g, g, g, 255], i * 4); }
    else if (ihdr.colorType === 2) rgba.set([out[i * 3], out[i * 3 + 1], out[i * 3 + 2], 255], i * 4);
    else if (ihdr.colorType === 3) {
      const idx = out[i];
      rgba.set([plte[idx * 3], plte[idx * 3 + 1], plte[idx * 3 + 2], trns && idx < trns.length ? trns[idx] : 255], i * 4);
    } else {
      rgba.set([out[i * 4], out[i * 4 + 1], out[i * 4 + 2], out[i * 4 + 3]], i * 4);
    }
  }
  return { w, h, rgba };
}

export function encodePNG(w, h, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    const rowOff = y * (1 + w * 4);
    raw[rowOff] = 0; // no filter
    const srcOff = y * w * 4;
    raw.set(rgba.subarray(srcOff, srcOff + w * 4), rowOff + 1);
  }
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', deflateSync(raw, { level: 6 })), pngChunk('IEND', Buffer.alloc(0))]);
}

export function writePNG(path, w, h, rgba) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, encodePNG(w, h, rgba));
}

/**
 * Compute foreground mask from RGBA image.
 * If the PNG already has transparency, uses alpha > 127.
 * Otherwise flood-fills from the 4 image corners matching bgColor (auto-sampled or explicit).
 */
export function buildForegroundMask(img, { bg = null, tol = 36 } = {}) {
  const { w, h, rgba } = img;
  let hasAlpha = false;
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 245) { hasAlpha = true; break; }
  const mask = new Uint8Array(w * h);
  if (hasAlpha) {
    for (let i = 0; i < w * h; i++) mask[i] = rgba[i * 4 + 3] > 110 ? 1 : 0;
    return mask;
  }
  // Estimate bg from corner average if not provided
  const corners = [0, w - 1, (h - 1) * w, h * w - 1];
  let br = 0, bgG = 0, bb = 0;
  if (bg) { [br, bgG, bb] = bg; }
  else {
    for (const c of corners) { br += rgba[c * 4]; bgG += rgba[c * 4 + 1]; bb += rgba[c * 4 + 2]; }
    br /= 4; bgG /= 4; bb /= 4;
  }
  const visited = new Uint8Array(w * h);
  const stack = [];
  const isBg = (idx) => {
    const dr = rgba[idx * 4] - br, dg = rgba[idx * 4 + 1] - bgG, db = rgba[idx * 4 + 2] - bb;
    return (dr * dr + dg * dg + db * db) <= tol * tol;
  };
  for (let x = 0; x < w; x++) { stack.push(x); stack.push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { stack.push(y * w); stack.push(y * w + (w - 1)); }
  while (stack.length) {
    const idx = stack.pop();
    if (visited[idx]) continue;
    visited[idx] = 1;
    if (!isBg(idx)) continue;
    mask[idx] = 2; // marked background
    const x = idx % w, y = (idx - x) / w;
    if (x > 0) stack.push(idx - 1);
    if (x < w - 1) stack.push(idx + 1);
    if (y > 0) stack.push(idx - w);
    if (y < h - 1) stack.push(idx + w);
  }
  for (let i = 0; i < w * h; i++) mask[i] = mask[i] === 2 ? 0 : 1;
  return mask;
}

/** Return tight bounding box { x0, y0, x1, y1 } of mask===1 */
export function maskBBox(mask, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < x0) return { x0: 0, y0: 0, x1: w - 1, y1: h - 1 };
  return { x0, y0, x1, y1 };
}
