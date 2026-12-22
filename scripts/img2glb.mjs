// img2glb.mjs — zero-dependency PNG → GLB model generator for 3DBridge sessions.
// The connected agent drops any PNG in the workspace and mints a game-ready model:
//
//   node scripts/img2glb.mjs <input.png> <output.glb> [--mode relief|extrude|voxel]
//                            [--size N] [--height H] [--threshold T] [--steps N]
//
// modes:
//   relief   smooth heightfield from luminance — terrain, plaques, medallions (default)
//   extrude  flat silhouette slab (alpha cutout, or luminance threshold) — logos, icons
//   voxel    quantized stepped columns — blocky / pixel-art look
//
// PNG only (8-bit, non-interlaced; gray / RGB / palette / RGBA).
// Convert first if needed:  magick in.jpg out.png   or   python3 -c "from PIL import Image; Image.open('in.jpg').save('out.png')"
//
// Output: binary glTF (.glb) with per-vertex colors — load it in any realm with
//   const m = await new GLTFLoader().loadAsync(bridge.assets.url('models/<name>.glb'));

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { inflateSync } from 'node:zlib';

/* ------------------------------ CLI ------------------------------ */
const argv = process.argv.slice(2);
if (argv.length < 2 || argv.includes('--help')) {
  console.log(`usage: node scripts/img2glb.mjs <input.png> <output.glb> [options]
  --mode relief|extrude|voxel   mesh style (default: relief)
  --size N          max grid resolution, longest side (default 128)
  --height H        relief depth as fraction of model width (default 0.28)
  --threshold T     extrude luminance cut, 0..1 (default 0.5)
  --steps N         voxel height steps (default 6)
input must be a non-interlaced 8-bit PNG (convert jpg first, see header comment)`);
  process.exit(argv.includes('--help') ? 0 : 1);
}
const [inputPath, outputPath] = argv;
const opt = { mode: 'relief', size: 128, height: 0.28, threshold: 0.5, steps: 6 };
for (let i = 2; i < argv.length; i++) {
  const flag = argv[i];
  const next = argv[i + 1];
  if (['--mode', '--size', '--height', '--threshold', '--steps'].includes(flag)) {
    if (next === undefined) { console.error(`missing value for ${flag}`); process.exit(1); }
    if (flag === '--mode') opt.mode = next;
    else opt[flag.slice(2)] = Number(next);
    i++;
  } else { console.error(`unknown option ${flag}`); process.exit(1); }
}
if (!['relief', 'extrude', 'voxel'].includes(opt.mode)) { console.error(`bad --mode ${opt.mode}`); process.exit(1); }
for (const k of ['size', 'height', 'threshold', 'steps']) {
  if (!Number.isFinite(opt[k]) || opt[k] <= 0) { console.error(`bad --${k}`); process.exit(1); }
}

/* --------------------------- PNG decode --------------------------- */
function paeth(a, b, c) {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}
function decodePNG(buf) {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) if (buf[i] !== sig[i]) {
    throw new Error('not a PNG — convert first: magick input.jpg output.png');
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
  if (ihdr.bitDepth !== 8) throw new Error(`unsupported bit depth ${ihdr.bitDepth} (need 8) — re-save with ImageMagick`);
  if (ihdr.interlace !== 0) throw new Error('interlaced PNG unsupported — re-save: magick in.png out.png');
  const chan = { 0: 1, 2: 3, 3: 1, 6: 4 }[ihdr.colorType];
  if (!chan) throw new Error(`unsupported color type ${ihdr.colorType}`);
  if (ihdr.colorType === 3 && !plte) throw new Error('palette PNG missing PLTE');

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
      else if (filter !== 0) throw new Error(`bad PNG filter ${filter}`);
      cur[x] = v;
    }
  }
  // expand to RGBA
  const rgba = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    if (ihdr.colorType === 0) { const g = out[i]; rgba.set([g, g, g, 255], i * 4); }
    else if (ihdr.colorType === 2) rgba.set([out[i * 3], out[i * 3 + 1], out[i * 3 + 2], 255], i * 4);
    else if (ihdr.colorType === 3) {
      const idx = out[i];
      rgba.set([plte[idx * 3], plte[idx * 3 + 1], plte[idx * 3 + 2], trns && idx < trns.length ? trns[idx] : 255], i * 4);
    } else rgba.set([out[i * 4], out[i * 4 + 1], out[i * 4 + 2], out[i * 4 + 3]], i * 4);
  }
  return { w, h, rgba };
}

/* ------------------------ grid + sampling ------------------------- */
const img = decodePNG(readFileSync(inputPath));
const W = Math.max(2, Math.min(opt.size, 1024));
const H = Math.max(2, Math.round((W * img.h) / img.w));
const sample = (gx, gy) => { // nearest sample at grid coord (0..W, 0..H)
  const sx = Math.min(img.w - 1, Math.floor((gx * img.w) / W));
  const sy = Math.min(img.h - 1, Math.floor((gy * img.h) / H));
  const o = (sy * img.w + sx) * 4;
  return { r: img.rgba[o], g: img.rgba[o + 1], b: img.rgba[o + 2], a: img.rgba[o + 3] };
};
const lum = (p) => (0.299 * p.r + 0.587 * p.g + 0.114 * p.b) / 255;
let hasAlpha = false;
for (let y = 0; y <= H && !hasAlpha; y++) for (let x = 0; x <= W && !hasAlpha; x++) if (sample(x, y).a < 255) hasAlpha = true;

const cell = 1 / Math.max(W, H);          // world size of one grid cell (model ≈ 1 unit wide)
const X = (gx) => (gx - W / 2) * cell;
const Z = (gy) => (gy - H / 2) * cell;
const depth = opt.height;                 // world units

/* --------------------------- mesh build --------------------------- */
const pos = [], nrm = [], col = [], idx = [];
const push = (p, n, c) => { pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); col.push(c[0], c[1], c[2]); return pos.length / 3 - 1; };
const tri = (a, b, c) => { idx.push(a, b, c); };
const quad = (p0, p1, p2, p3, n, c) => { // p0..p3 CCW seen from normal side
  const i0 = push(p0, n, c), i1 = push(p1, n, c), i2 = push(p2, n, c), i3 = push(p3, n, c);
  tri(i0, i1, i2); tri(i0, i2, i3);
};
const crossNorm = (e1, e2) => {
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
};
const colOf = (p, mul = 1) => [(p.r / 255) * mul, (p.g / 255) * mul, (p.b / 255) * mul];

let verts = 0;
if (opt.mode === 'relief') {
  // smooth shared-vertex heightfield (one vertex per grid point)
  const hv = new Float32Array((W + 1) * (H + 1));
  const px = new Array((W + 1) * (H + 1));
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const p = sample(x, y);
    px[y * (W + 1) + x] = p;
    hv[y * (W + 1) + x] = (lum(p) * (p.a / 255)) * depth;
  }
  const at = (x, y) => hv[Math.max(0, Math.min(H, y)) * (W + 1) + Math.max(0, Math.min(W, x))];
  const vi = new Int32Array((W + 1) * (H + 1));
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const dhdx = (at(x + 1, y) - at(x - 1, y)) / (2 * cell);
    const dhdz = (at(x, y + 1) - at(x, y - 1)) / (2 * cell);
    const l = Math.hypot(-dhdx, 1, -dhdz) || 1;
    vi[y * (W + 1) + x] = push(
      [X(x), hv[y * (W + 1) + x], Z(y)],
      [-dhdx / l, 1 / l, -dhdz / l],
      colOf(px[y * (W + 1) + x])
    );
  }
  verts = (W + 1) * (H + 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c00 = px[y * (W + 1) + x], c10 = px[y * (W + 1) + x + 1];
    const c01 = px[(y + 1) * (W + 1) + x], c11 = px[(y + 1) * (W + 1) + x + 1];
    if (c00.a === 0 && c10.a === 0 && c01.a === 0 && c11.a === 0) continue; // fully transparent hole
    const i00 = vi[y * (W + 1) + x], i01 = vi[(y + 1) * (W + 1) + x];
    const i11 = vi[(y + 1) * (W + 1) + x + 1], i10 = vi[y * (W + 1) + x + 1];
    tri(i00, i01, i11); tri(i00, i11, i10);
  }
} else {
  // column mesh: top face + culled side walls (extrude / voxel)
  const levels = new Int32Array(W * H);
  const px = new Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = sample(Math.min(x, W - 1), Math.min(y, H - 1));
    px[y * W + x] = p;
    const visible = hasAlpha ? p.a >= 128 : true;
    if (!visible) { levels[y * W + x] = 0; continue; }
    if (opt.mode === 'extrude') levels[y * W + x] = lum(p) >= opt.threshold ? 1 : 0;
    else { // voxel
      const lv = Math.round(lum(p) * opt.steps);
      levels[y * W + x] = Math.max(1, Math.min(opt.steps, lv));
    }
  }
  const lvl = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : levels[y * W + x]);
  const hOf = (l) => (l / (opt.mode === 'extrude' ? 1 : opt.steps)) * depth;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const L = levels[y * W + x];
    if (L <= 0) continue;
    const h = hOf(L);
    const c = colOf(px[y * W + x]);
    const cs = colOf(px[y * W + x], 0.55);
    // top
    const y0 = Z(y), y1 = Z(y + 1), x0 = X(x), x1 = X(x + 1);
    quad([x0, h, y0], [x0, h, y1], [x1, h, y1], [x1, h, y0], [0, 1, 0], c);
    verts += 4;
    // walls toward lower neighbors (out-of-bounds = 0)
    const hN = hOf(lvl(x, y - 1)), hS = hOf(lvl(x, y + 1)), hW = hOf(lvl(x - 1, y)), hE = hOf(lvl(x + 1, y));
    if (h > hN) { quad([x0, h, y0], [x1, h, y0], [x1, hN, y0], [x0, hN, y0], [0, 0, -1], cs); verts += 4; }        // north wall (-z)
    if (h > hS) { quad([x1, h, y1], [x0, h, y1], [x0, hS, y1], [x1, hS, y1], [0, 0, 1], cs); verts += 4; }          // south wall (+z)
    if (h > hW) { quad([x0, h, y1], [x0, h, y0], [x0, hW, y0], [x0, hW, y1], [-1, 0, 0], cs); verts += 4; }         // west wall (-x)
    if (h > hE) { quad([x1, h, y0], [x1, h, y1], [x1, hE, y1], [x1, hE, y0], [1, 0, 0], cs); verts += 4; }          // east wall (+x)
  }
}
if (verts === 0) throw new Error('empty model — nothing above the visibility threshold (try lowering --threshold)');

/* --------------------------- GLB write ---------------------------- */
const use32 = verts > 65536;
const posBuf = Buffer.from(new Float32Array(pos).buffer);
const nrmBuf = Buffer.from(new Float32Array(nrm).buffer);
const colBuf = Buffer.from(new Float32Array(col).buffer);
const idxArr = use32 ? new Uint32Array(idx) : new Uint16Array(idx);
const idxBuf = Buffer.from(idxArr.buffer);
const pad4 = (b) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b);
const P = pad4(posBuf), N = pad4(nrmBuf), C = pad4(colBuf), I = pad4(idxBuf);
const bin = Buffer.concat([P, N, C, I]);
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], pos[i + k]); max[k] = Math.max(max[k], pos[i + k]); }

const gltf = {
  asset: { version: '2.0', generator: '3dbridge-img2glb' },
  scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: dirname(outputPath).split('/').pop() || 'model', mesh: 0 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0, mode: 4 }] }],
  materials: [{ name: 'img2glb', doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1 } }],
  buffers: [{ byteLength: bin.length }],
  bufferViews: [
    { buffer: 0, byteOffset: 0, byteLength: P.length, target: 34962 },
    { buffer: 0, byteOffset: P.length, byteLength: N.length, target: 34962 },
    { buffer: 0, byteOffset: P.length + N.length, byteLength: C.length, target: 34962 },
    { buffer: 0, byteOffset: P.length + N.length + C.length, byteLength: I.length, target: 34963 }
  ],
  accessors: [
    { bufferView: 0, componentType: 5126, count: verts, type: 'VEC3', min: min.map(v => +v.toFixed(5)), max: max.map(v => +v.toFixed(5)) },
    { bufferView: 1, componentType: 5126, count: verts, type: 'VEC3' },
    { bufferView: 2, componentType: 5126, count: verts, type: 'VEC3' },
    { bufferView: 3, componentType: use32 ? 5125 : 5123, count: idx.length, type: 'SCALAR' }
  ]
};
let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
const jpad = (4 - (jsonBuf.length % 4)) % 4;
if (jpad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jpad, 0x20)]);
const head = Buffer.alloc(12);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4);
head.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + bin.length, 8);
const jc = Buffer.alloc(8); jc.writeUInt32LE(jsonBuf.length, 0); jc.writeUInt32LE(0x4e4f534a, 4);
const bc = Buffer.alloc(8); bc.writeUInt32LE(bin.length, 0); bc.writeUInt32LE(0x004e4942, 4);
const glb = Buffer.concat([head, jc, jsonBuf, bc, bin]);

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, glb);
console.log(`img2glb  ${opt.mode}: ${img.w}×${img.h} png → grid ${W}×${H} → ${verts} verts, ${idx.length / 3} tris → ${outputPath} (${glb.length} B)`);
