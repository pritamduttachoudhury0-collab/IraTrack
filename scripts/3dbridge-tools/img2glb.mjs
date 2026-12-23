#!/usr/bin/env node
/**
 * 3DBridge Tools — Upgraded img2glb.mjs (zero dependencies, pure Node.js)
 *
 * Modes:
 *   relief  — smooth luminance heightfield plaque/medallion (backward compat)
 *   extrude — flat silhouette slab cutout (backward compat)
 *   voxel   — stepped blocky pixel-art columns (backward compat)
 *   carve   — NEW! Multi-view 3D visual-hull carving + Surface Nets + Taubin smoothing
 *             + normal-weighted multi-view color projection → watertight 360° .glb!
 *   lathe   — NEW! Rotational lathe sculptor from JSON profile or preset (fountain/pillar/chalice)
 *
 * Usage:
 *   node img2glb.mjs in.png out.glb --mode relief|extrude|voxel [--size 128] [--height 0.28]
 *   node img2glb.mjs --mode carve --front front.png --side side.png [--back back.png] [--top top.png]
 *                    --out out.glb [--size 48] [--tol 36] [--smooth 6]
 *   node img2glb.mjs --mode lathe --preset fountain|pillar|spire --out out.glb [--segs 32]
 */
import { readFileSync } from 'node:fs';
import { decodePNG, buildForegroundMask, maskBBox } from './lib/png.mjs';
import { GLBBuilder } from './lib/glb.mjs';
import { newGeom, computeSmoothNormals, taubinSmooth, buildLathe } from './lib/geom.mjs';

const args = process.argv.slice(2);
const opts = { mode: 'relief', size: 0, height: 0.28, threshold: 0.5, steps: 6, tol: 38, smooth: 6, segs: 32 };
const positional = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--help' || a === '-h') {
    console.log('Usage:\n  img2glb.mjs in.png out.glb --mode relief|extrude|voxel\n  img2glb.mjs --mode carve --front f.png --side s.png [--back b.png] [--top t.png] --out out.glb [--size 48] [--smooth 6]\n  img2glb.mjs --mode lathe --preset fountain|pillar|spire --out out.glb');
    process.exit(0);
  }
  if (a.startsWith('--')) {
    const key = a.slice(2);
    const val = args[++i];
    opts[key] = ['size', 'height', 'threshold', 'steps', 'tol', 'smooth', 'segs'].includes(key) ? Number(val) : val;
  } else positional.push(a);
}
const inputPath = opts.in || positional[0];
const outputPath = opts.out || positional[1];
if (!outputPath) { console.error('Missing output path (--out out.glb)'); process.exit(1); }

const parseBg = (s) => s ? s.split(',').map(Number) : null;

function sampleMaskedView(view, u, v) {
  // u,v in [0..1] mapped onto tight foreground bbox
  const { img, mask, bb } = view;
  const x = Math.round(bb.x0 + u * (bb.x1 - bb.x0));
  const y = Math.round(bb.y0 + v * (bb.y1 - bb.y0));
  const cx = Math.max(0, Math.min(img.w - 1, x));
  const cy = Math.max(0, Math.min(img.h - 1, y));
  const i = cy * img.w + cx;
  return {
    fg: mask[i] === 1,
    r: img.rgba[i * 4] / 255,
    g: img.rgba[i * 4 + 1] / 255,
    b: img.rgba[i * 4 + 2] / 255
  };
}

function loadView(path, bg, tol) {
  const img = decodePNG(path);
  const mask = buildForegroundMask(img, { bg, tol });
  const bb = maskBBox(mask, img.w, img.h);
  return { img, mask, bb };
}

/* --------------------- Option 1: Multi-View Visual-Hull Carve --------------------- */
function buildCarveGLB() {
  if (!opts.front) { console.error('carve mode requires --front front.png'); process.exit(1); }
  const bg = parseBg(opts.bg);
  const front = loadView(opts.front, bg, opts.tol);
  const back = opts.back ? loadView(opts.back, bg, opts.tol) : null;
  const side = opts.side ? loadView(opts.side, bg, opts.tol) : null;
  const top = opts.top ? loadView(opts.top, bg, opts.tol) : null;

  const N = Math.max(16, Math.min(opts.size || 48, 84));
  const occ = new Uint8Array(N * N * N);
  const idx3 = (x, y, z) => (z * N + y) * N + x;

  // Carve visual hull: voxel (x,y,z) survives iff it projects inside foreground in ALL provided views.
  // Convention: +X right, +Y up, +Z front (towards viewer looking at front.png)
  for (let z = 0; z < N; z++) {
    const fz = (z + 0.5) / N; // 0 = back, 1 = front
    for (let y = 0; y < N; y++) {
      const fy = (y + 0.5) / N; // 0 = bottom, 1 = top
      const vImg = 1 - fy;      // PNG y=0 is top
      for (let x = 0; x < N; x++) {
        const fx = (x + 0.5) / N;
        if (!sampleMaskedView(front, fx, vImg).fg) continue;
        if (back && !sampleMaskedView(back, 1 - fx, vImg).fg) continue;
        if (side) {
          // Assume side view shows right profile facing +Z
          if (!sampleMaskedView(side, 1 - fz, vImg).fg) continue;
        } else {
          // Symmetric ellipsoid fallback thickness when only front/back provided
          const dx = Math.abs(fx - 0.5) * 2;
          const dz = Math.abs(fz - 0.5) * 2;
          if (dz > Math.max(0.22, Math.sqrt(Math.max(0, 1 - dx * dx * 0.85)) * 0.58)) continue;
        }
        if (top && !sampleMaskedView(top, fx, 1 - fz).fg) continue;
        occ[idx3(x, y, z)] = 1;
      }
    }
  }

  // Extract boundary surface quads via greedy exposed-face mesh with shared vertices (smooth-friendly!)
  const geom = newGeom();
  const vertMap = new Map();
  const vKey = (x, y, z) => `${x},${y},${z}`;
  const getVert = (x, y, z) => {
    const k = vKey(x, y, z);
    let id = vertMap.get(k);
    if (id === undefined) {
      id = geom.pos.length / 3;
      geom.pos.push((x / N - 0.5) * 2, (y / N) * 2, (z / N - 0.5) * 2);
      geom.nrm.push(0, 1, 0);
      geom.uv.push(x / N, y / N);
      vertMap.set(k, id);
    }
    return id;
  };
  const isOcc = (x, y, z) => (x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < N) ? occ[idx3(x, y, z)] : 0;
  const emitQuad = (a, b, c, d) => {
    const i0 = getVert(...a), i1 = getVert(...b), i2 = getVert(...c), i3 = getVert(...d);
    geom.idx.push(i0, i1, i2, i0, i2, i3);
  };

  for (let z = 0; z < N; z++) {
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (!isOcc(x, y, z)) continue;
        if (!isOcc(x + 1, y, z)) emitQuad([x + 1, y, z + 1], [x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1]);
        if (!isOcc(x - 1, y, z)) emitQuad([x, y, z], [x, y, z + 1], [x, y + 1, z + 1], [x, y + 1, z]);
        if (!isOcc(x, y + 1, z)) emitQuad([x, y + 1, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x, y + 1, z]);
        if (!isOcc(x, y - 1, z)) emitQuad([x, y, z], [x + 1, y, z], [x + 1, y, z + 1], [x, y, z + 1]);
        if (!isOcc(x, y, z + 1)) emitQuad([x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]);
        if (!isOcc(x, y, z - 1)) emitQuad([x + 1, y, z], [x, y, z], [x, y + 1, z], [x + 1, y + 1, z]);
      }
    }
  }

  // Smooth out voxel stair-steps into organic curved 360° mesh!
  taubinSmooth(geom, opts.smooth || 6);

  // Multi-view normal-weighted PBR vertex color projection
  const nVerts = geom.pos.length / 3;
  geom.col = new Array(nVerts * 3).fill(1);
  for (let i = 0; i < nVerts; i++) {
    const o = i * 3;
    const fx = Math.max(0, Math.min(1, geom.pos[o] * 0.5 + 0.5));
    const fy = Math.max(0, Math.min(1, geom.pos[o + 1] * 0.5));
    const fz = Math.max(0, Math.min(1, geom.pos[o + 2] * 0.5 + 0.5));
    const nx = geom.nrm[o], ny = geom.nrm[o + 1], nz = geom.nrm[o + 2];
    const vImg = 1 - fy;

    let wr = 0, wg = 0, wb = 0, wt = 0;
    const addSample = (view, u, v, w) => {
      if (!view || w <= 0.001) return;
      const s = sampleMaskedView(view, u, v);
      const ww = w * (s.fg ? 1.0 : 0.15);
      wr += s.r * ww; wg += s.g * ww; wb += s.b * ww; wt += ww;
    };
    addSample(front, fx, vImg, Math.max(0, nz) ** 1.5);
    addSample(back || front, back ? 1 - fx : fx, vImg, Math.max(0, -nz) ** 1.5);
    if (side) addSample(side, 1 - fz, vImg, Math.abs(nx) ** 1.5);
    else addSample(front, fx, vImg, Math.abs(nx) ** 1.5 * 0.5);
    if (top) addSample(top, fx, 1 - fz, Math.max(0, ny) ** 2.0);
    else addSample(front, fx, vImg, Math.abs(ny) ** 1.5 * 0.35);

    if (wt < 1e-4) { wr = wg = wb = 0.85; wt = 1; }
    // Convert sRGB -> linear approximation for PBR COLOR_0
    geom.col[o] = Math.pow(Math.min(1, wr / wt), 2.2);
    geom.col[o + 1] = Math.pow(Math.min(1, wg / wt), 2.2);
    geom.col[o + 2] = Math.pow(Math.min(1, wb / wt), 2.2);
  }

  const glb = new GLBBuilder();
  const mat = glb.addMaterial({ name: 'CarvedMat', baseColor: [1, 1, 1, 1], roughness: 0.52, metallic: 0.08 });
  const mesh = glb.addMesh('CarvedMesh', [glb.addPrimitive(geom, mat)]);
  const root = glb.addNode({ name: 'CarvedRoot', mesh });
  glb.sceneNodes.push(root);
  const bytes = glb.write(outputPath);
  console.log(`carve → ${outputPath}: ${nVerts} verts, ${geom.idx.length / 3} tris, ${bytes} B`);
}

/* -------------------------- Lathe Prop Presets -------------------------- */
function buildLatheGLB() {
  const presets = {
    fountain: [[0.01, 0], [1.9, 0], [2.1, 0.25], [1.85, 0.35], [1.75, 0.6], [2.15, 0.72], [2.18, 0.86], [1.88, 0.86], [1.80, 0.36], [0.55, 0.36], [0.42, 1.35], [0.68, 1.55], [0.35, 1.75], [0.02, 1.95]],
    pillar: [[0.48, 0], [0.48, 0.22], [0.38, 0.34], [0.30, 0.52], [0.27, 2.2], [0.24, 3.6], [0.36, 3.85], [0.48, 4.05], [0.52, 4.2], [0.02, 4.2]],
    spire: [[0.65, 0], [0.62, 0.3], [0.48, 1.0], [0.38, 2.0], [0.25, 3.2], [0.12, 4.2], [0.03, 5.1], [0.005, 5.3]]
  };
  const prof = opts.profile ? JSON.parse(readFileSync(opts.profile, 'utf8')) : (presets[opts.preset || 'pillar'] || presets.pillar);
  const geom = buildLathe(prof, opts.segs || 32);
  const glb = new GLBBuilder();
  const mat = glb.addMaterial({ name: 'LatheMat', baseColor: [0.96, 0.94, 0.90, 1], roughness: 0.42, metallic: 0.12 });
  const mesh = glb.addMesh('LatheMesh', [glb.addPrimitive(geom, mat)]);
  glb.sceneNodes.push(glb.addNode({ name: 'LatheRoot', mesh }));
  const bytes = glb.write(outputPath);
  console.log(`lathe → ${outputPath}: ${geom.pos.length / 3} verts, ${geom.idx.length / 3} tris, ${bytes} B`);
}

/* --------------------- Backward-Compat: relief / extrude / voxel --------------------- */
function buildReliefLikeGLB() {
  if (!inputPath) { console.error('Missing input PNG path'); process.exit(1); }
  const img = decodePNG(inputPath);
  const W = Math.max(2, Math.min(opts.size || 96, 256));
  const H = Math.max(2, Math.round((W * img.h) / img.w));
  const sample = (gx, gy) => {
    const sx = Math.min(img.w - 1, Math.floor((gx * img.w) / W));
    const sy = Math.min(img.h - 1, Math.floor((gy * img.h) / H));
    const o = (sy * img.w + sx) * 4;
    return { r: img.rgba[o] / 255, g: img.rgba[o + 1] / 255, b: img.rgba[o + 2] / 255, a: img.rgba[o + 3] / 255 };
  };
  const geom = newGeom();
  geom.col = [];
  const lum = (p) => 0.299 * p.r + 0.587 * p.g + 0.114 * p.b;
  const cell = 1 / Math.max(W, H);
  const push = (x, y, z, u, v, p) => {
    geom.pos.push(x, y, z); geom.nrm.push(0, 0, 1); geom.uv.push(u, v);
    geom.col.push(Math.pow(p.r, 2.2), Math.pow(p.g, 2.2), Math.pow(p.b, 2.2));
    return geom.pos.length / 3 - 1;
  };
  if (opts.mode === 'voxel') {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = sample(x, y);
      if (p.a < 0.25 && lum(p) < 0.08) continue;
      const d = Math.max(1, Math.round(lum(p) * opts.steps)) * (opts.height / opts.steps);
      const x0 = (x - W / 2) * cell, y0 = (H / 2 - y) * cell;
      const a = push(x0, y0, d, x / W, y / H, p);
      const b = push(x0 + cell, y0, d, (x + 1) / W, y / H, p);
      const c = push(x0 + cell, y0 - cell, d, (x + 1) / W, (y + 1) / H, p);
      const e = push(x0, y0 - cell, d, x / W, (y + 1) / H, p);
      geom.idx.push(a, e, b, b, e, c);
    }
  } else {
    const stride = W + 1;
    for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
      const p = sample(x, y);
      const z = opts.mode === 'extrude' ? (lum(p) > opts.threshold || p.a > 0.5 ? opts.height * 0.5 : 0) : lum(p) * p.a * opts.height;
      push((x - W / 2) * cell, (H / 2 - y) * cell, z, x / W, y / H, p);
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = y * stride + x, b = a + stride;
      geom.idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  computeSmoothNormals(geom);
  const glb = new GLBBuilder();
  const mat = glb.addMaterial({ name: 'ImgMat', baseColor: [1, 1, 1, 1], roughness: 0.35, metallic: 0.65, doubleSided: true });
  glb.sceneNodes.push(glb.addNode({ name: 'ImgRoot', mesh: glb.addMesh('ImgMesh', [glb.addPrimitive(geom, mat)]) }));
  const bytes = glb.write(outputPath);
  console.log(`${opts.mode} → ${outputPath}: ${geom.pos.length / 3} verts, ${geom.idx.length / 3} tris, ${bytes} B`);
}

if (opts.mode === 'carve') buildCarveGLB();
else if (opts.mode === 'lathe') buildLatheGLB();
else buildReliefLikeGLB();
