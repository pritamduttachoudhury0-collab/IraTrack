// 3DBridge prebuild asset generator — idempotent.
// Creates demo binary assets under public/assets/ if missing (pass --force to overwrite).
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const force = process.argv.includes('--force');

function write(rel, buf) {
  const p = join(root, 'public', 'assets', rel);
  if (existsSync(p) && !force) { console.log('keep  ', rel); return; }
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, buf);
  console.log('gen   ', rel, `(${buf.length} B)`);
}

/* ---------------- GLB: unit octahedron ("prism") ---------------- */
function buildGlb() {
  const pos = new Float32Array([1,0,0, -1,0,0, 0,1,0, 0,-1,0, 0,0,1, 0,0,-1]);
  const nrm = new Float32Array(pos); // unit verts → normal = position
  const idx = new Uint16Array([
    0,2,4,  0,4,3,  0,3,5,  0,5,2,
    1,4,2,  1,3,4,  1,5,3,  1,2,5
  ]);
  const bin = Buffer.concat([Buffer.from(pos.buffer), Buffer.from(nrm.buffer), Buffer.from(idx.buffer)]);

  const json = {
    asset: { version: '2.0', generator: '3dbridge-gen' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: 'prism', mesh: 0 }],
    meshes: [{
      name: 'prism',
      primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0, mode: 4 }]
    }],
    materials: [{
      name: 'Prism',
      doubleSided: true,
      pbrMetallicRoughness: { baseColorFactor: [0.36, 0.94, 0.83, 1], metallicFactor: 0.15, roughnessFactor: 0.35 }
    }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteOffset: 0,   byteLength: 72, target: 34962 },
      { buffer: 0, byteOffset: 72,  byteLength: 72, target: 34962 },
      { buffer: 0, byteOffset: 144, byteLength: 48, target: 34963 }
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 6, type: 'VEC3', min: [-1,-1,-1], max: [1,1,1] },
      { bufferView: 1, componentType: 5126, count: 6, type: 'VEC3' },
      { bufferView: 2, componentType: 5123, count: 24, type: 'SCALAR', min: [0], max: [5] }
    ]
  };

  let jsonBuf = Buffer.from(JSON.stringify(json), 'utf8');
  const jpad = (4 - (jsonBuf.length % 4)) % 4;
  if (jpad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jpad, 0x20)]);
  const bpad = (4 - (bin.length % 4)) % 4;
  const bin2 = bpad ? Buffer.concat([bin, Buffer.alloc(bpad)]) : bin;

  const total = 12 + 8 + jsonBuf.length + 8 + bin2.length;
  const head = Buffer.alloc(12);
  head.writeUInt32LE(0x46546c67, 0); // magic 'glTF'
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(total, 8);
  const jc = Buffer.alloc(8);
  jc.writeUInt32LE(jsonBuf.length, 0);
  jc.writeUInt32LE(0x4e4f534a, 4);   // 'JSON'
  const bc = Buffer.alloc(8);
  bc.writeUInt32LE(bin2.length, 0);
  bc.writeUInt32LE(0x004e4942, 4);   // 'BIN\0'
  return Buffer.concat([head, jc, jsonBuf, bc, bin2]);
}

/* ---------------- WAV: short pickup blip ---------------- */
function buildWav() {
  const rate = 22050, dur = 0.16, n = Math.round(rate * dur);
  const data = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const env = Math.pow(1 - i / n, 2.2);
    const f = 880 + (1760 - 880) * (i / n);
    const s = Math.sin(2 * Math.PI * f * t) * env * 0.55;
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);        // PCM
  h.writeUInt16LE(1, 22);        // mono
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

/* ---------------- PNG: 64×64 checker ---------------- */
function crc32(buf) {
  let crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    crc ^= buf[n];
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length); // PNG is big-endian
  const t = Buffer.from(type, 'ascii');
  const c = Buffer.alloc(4); c.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, c]);
}
function buildPng() {
  const W = 64, H = 64;
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    const row = y * (1 + W * 4);
    raw[row] = 0; // filter: none
    for (let x = 0; x < W; x++) {
      const on = ((x >> 3) + (y >> 3)) % 2 === 0;
      const o = row + 1 + x * 4;
      raw[o] = on ? 0x1d : 0x0b;
      raw[o + 1] = on ? 0x3f : 0x16;
      raw[o + 2] = on ? 0x63 : 0x2c;
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

write('models/prism.glb', buildGlb());
write('audio/pickup.wav', buildWav());
write('textures/checker.png', buildPng());
console.log('assets ready');
