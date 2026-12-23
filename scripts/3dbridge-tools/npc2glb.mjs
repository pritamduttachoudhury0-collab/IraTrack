#!/usr/bin/env node
/**
 * 3DBridge Tools — npc2glb.mjs
 * Generates rigged, animated, Panel-1-matched .glb NPCs for ELYSIUM Phase 1:
 *   - guard.glb       (Royal Celestial Guard w/ gold-crested helm, cape & glowing spear)
 *   - villager_m.glb  (Male Celestial Citizen w/ cerulean vest, linen tunic, chestnut hair)
 *   - villager_f.glb  (Female Celestial Citizen w/ cream bodice, sky-blue skirt, gold ribbon)
 *
 * Uses the exact same 3.4-heads-tall (~2.02u) stylized proportions, 10-bone skeleton,
 * smooth normals, and zoomed anime face textures as rig2glb.mjs v2.
 */
import { readFileSync, existsSync } from 'node:fs';
import { GLBBuilder, mat4FromTRS, mat4Mul, quatFromEulerXYZ } from './lib/glb.mjs';
import {
  newGeom, appendGeom, loftRings, superellipseRing, buildDrapedShell,
  buildHairLock, buildSoftBlock, buildLathe, computeSmoothNormals
} from './lib/geom.mjs';

const args = process.argv.slice(2);
const opts = { npc: 'guard', face: null, out: 'npc.glb' };
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) opts[args[i].slice(2)] = args[++i];
}

const lin = (hex) => {
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  const f = (v) => Math.pow(v / 255, 2.2);
  return [f(r), f(g), f(b), 1];
};

const kind = opts.npc; // 'guard' | 'villager_m' | 'villager_f'
const isGuard = kind === 'guard';
const isFemale = kind === 'villager_f';

const B = {
  ROOT: 0, HIPS: 1, SPINE: 2, CHEST: 3, HEAD: 4,
  ARM_L: 5, ARM_R: 6, LEG_L: 7, LEG_R: 8, CAPE: 9
};

const hipY = 0.90;
const spineH = 0.22;
const chestH = 0.34;
const hCY = 1.72;
const shX = isFemale ? 0.24 : (isGuard ? 0.32 : 0.28);
const hipX = isFemale ? 0.125 : (isGuard ? 0.155 : 0.14);

const boneSpecs = [
  { name: 'Root',  parent: -1,      t: [0, 0, 0] },
  { name: 'Hips',  parent: B.ROOT,  t: [0, hipY, 0] },
  { name: 'Spine', parent: B.HIPS,  t: [0, spineH * 0.4, 0] },
  { name: 'Chest', parent: B.SPINE, t: [0, spineH * 0.6, 0] },
  { name: 'Head',  parent: B.CHEST, t: [0, chestH + 0.08, 0] },
  { name: 'ArmL',  parent: B.CHEST, t: [shX, chestH - 0.06, 0] },
  { name: 'ArmR',  parent: B.CHEST, t: [-shX, chestH - 0.06, 0] },
  { name: 'LegL',  parent: B.HIPS,  t: [hipX, -0.02, 0] },
  { name: 'LegR',  parent: B.HIPS,  t: [-hipX, -0.02, 0] },
  { name: 'Cape',  parent: B.HIPS,  t: [0, isGuard ? 0.48 : 0.08, -0.15] }
];

const worldBind = [];
for (let i = 0; i < boneSpecs.length; i++) {
  const b = boneSpecs[i];
  const local = mat4FromTRS(b.t);
  worldBind.push(b.parent < 0 ? local : mat4Mul(worldBind[b.parent], local));
}
const rigidSkin = (boneIdx) => () => [[boneIdx, 0, 0, 0], [1, 0, 0, 0]];
const torsoSkin = (_, y) => {
  const t = Math.max(0, Math.min(1, (y - hipY) / 0.56));
  return t < 0.35
    ? [[B.SPINE, B.HIPS, 0, 0], [t / 0.35, 1 - t / 0.35, 0, 0]]
    : [[B.CHEST, B.SPINE, 0, 0], [Math.min(1, (t - 0.35) / 0.45), 1 - Math.min(1, (t - 0.35) / 0.45), 0, 0]];
};
const skirtSkin = (_, y) => {
  const t = Math.max(0, Math.min(1, (hipY + 0.08 - y) / 0.58));
  return [[B.CAPE, B.HIPS, 0, 0], [t * 0.55, 1 - t * 0.55, 0, 0]];
};

// Material buckets
const buckets = {
  skin: newGeom(), white: newGeom(), silver: newGeom(), gold: newGeom(),
  navy: newGeom(), primary: newGeom(), secondary: newGeom(), leather: newGeom(),
  hair: newGeom(), hairHi: newGeom(), face: newGeom(), gem: newGeom()
};

function addDiamond(bucket, cx, cy, cz, rx, ry, rz, skin) {
  const g = newGeom();
  g.pos.push(
    cx, cy + ry, cz,   cx + rx, cy, cz,  cx, cy, cz + rz,
    cx - rx, cy, cz,   cx, cy, cz - rz,  cx, cy - ry, cz
  );
  for (let i = 0; i < 6; i++) g.uv.push(0.5, 0.5);
  g.idx.push(
    0,2,1, 0,3,2, 0,4,3, 0,1,4,
    5,1,2, 5,2,3, 5,3,4, 5,4,1
  );
  computeSmoothNormals(g);
  appendGeom(bucket, g, { skinFn: skin });
}

function rotateZ(geom, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  for (let i = 0; i < geom.pos.length; i += 3) {
    const x = geom.pos[i], y = geom.pos[i + 1];
    geom.pos[i] = x * c - y * s;
    geom.pos[i + 1] = x * s + y * c;
    const nx = geom.nrm[i], ny = geom.nrm[i + 1];
    geom.nrm[i] = nx * c - ny * s;
    geom.nrm[i + 1] = nx * s + ny * c;
  }
  return geom;
}

/* ==================== 1. HEAD & ZOOMED ANIME FACE ==================== */
{
  const head = buildSoftBlock(0.275, 0.235, 0.235, { pXZ: 3.4, pY: 3.0, rings: 10, segs: 20, cy: hCY });
  appendGeom(buckets.skin, head, { skinFn: rigidSkin(B.HEAD) });

  // Slightly proud curved face decal on +Z (same UV orientation as rig2glb v2!)
  const fg = newGeom();
  const cols = 10, rows = 8;
  const fw = 0.42, fh = 0.36;
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const y = hCY - fh * 0.5 + (1 - v) * fh - 0.02;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const x = (u - 0.5) * fw;
      const curve = Math.cos((u - 0.5) * Math.PI) * 0.022;
      fg.pos.push(x, y, 0.228 + curve);
      fg.nrm.push(0, 0, 1);
      fg.uv.push(u, v);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + (cols + 1);
      fg.idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  appendGeom(buckets.face, fg, { skinFn: rigidSkin(B.HEAD) });
}

/* ==================== 2. HAIR & HEADGEAR ==================== */
if (isGuard) {
  // Compact dark hair cap under Royal Celestial Helm
  const cap = buildSoftBlock(0.285, 0.14, 0.245, { pXZ: 3.0, pY: 2.6, rings: 8, segs: 18, cy: hCY + 0.11 });
  appendGeom(buckets.hair, cap, { offset: [0, 0, -0.02], skinFn: rigidSkin(B.HEAD) });
  // Neat bangs peeking beneath visor
  for (const [x, z, len, w] of [[-0.14, 0.21, 0.13, 0.052], [0, 0.23, 0.11, 0.048], [0.14, 0.21, 0.13, 0.052]]) {
    const pts = [[x, hCY + 0.17, z - 0.03], [x * 1.04, hCY + 0.11, z + 0.02], [x * 0.9, hCY + 0.17 - len, z + 0.03]];
    appendGeom(buckets.hair, buildHairLock(pts, { wStart: w, wMid: w * 0.95, wEnd: 0.01, thick: 0.45 }), { skinFn: rigidSkin(B.HEAD) });
  }
  // Royal silver dome helmet
  const helmDome = buildSoftBlock(0.305, 0.165, 0.275, { pXZ: 2.8, pY: 2.4, rings: 8, segs: 20, cy: hCY + 0.19 });
  appendGeom(buckets.silver, helmDome, { offset: [0, 0, -0.02], skinFn: rigidSkin(B.HEAD) });
  // Gold brow circlet
  const brow = loftRings([
    superellipseRing(0.312, 0.274, 2.8, 22, { y: hCY + 0.095, cz: -0.01 }),
    superellipseRing(0.318, 0.280, 2.8, 22, { y: hCY + 0.15, cz: -0.01 })
  ]);
  appendGeom(buckets.gold, brow, { skinFn: rigidSkin(B.HEAD) });
  // Cheek guards + swept golden side wings!
  for (const s of [-1, 1]) {
    const cheek = buildSoftBlock(0.045, 0.125, 0.095, { pXZ: 3.4, pY: 3.0, rings: 5, segs: 12, cy: hCY - 0.02 });
    appendGeom(buckets.silver, cheek, { offset: [s * 0.285, 0, 0.09], skinFn: rigidSkin(B.HEAD) });
    const wing = buildHairLock(
      [[s * 0.29, hCY + 0.14, 0.06], [s * 0.41, hCY + 0.25, -0.06], [s * 0.46, hCY + 0.41, -0.22]],
      { wStart: 0.055, wMid: 0.075, wEnd: 0.014, thick: 0.30 }
    );
    appendGeom(buckets.gold, wing, { skinFn: rigidSkin(B.HEAD) });
  }
  // Forehead diamond sky gem + royal-blue crest plume
  addDiamond(buckets.gem, 0, hCY + 0.155, 0.282, 0.045, 0.068, 0.03, rigidSkin(B.HEAD));
  const plume = buildHairLock(
    [[0, hCY + 0.35, 0.08], [0, hCY + 0.49, -0.08], [0, hCY + 0.40, -0.30], [0, hCY + 0.22, -0.39]],
    { wStart: 0.058, wMid: 0.092, wEnd: 0.018, thick: 0.42 }
  );
  appendGeom(buckets.primary, plume, { skinFn: rigidSkin(B.HEAD) });
} else if (!isFemale) {
  // Male Villager: fuller swept chestnut hair cap + feathered overlapping bangs (no floating nubs!)
  const cap = buildSoftBlock(0.31, 0.20, 0.275, { pXZ: 2.8, pY: 2.4, rings: 8, segs: 20, cy: hCY + 0.13 });
  appendGeom(buckets.hair, cap, { offset: [0, 0, -0.01], skinFn: rigidSkin(B.HEAD) });
  const back = buildSoftBlock(0.30, 0.21, 0.14, { pXZ: 2.8, pY: 2.5, rings: 6, segs: 18, cy: hCY - 0.02 });
  appendGeom(buckets.hair, back, { offset: [0, 0, -0.16], skinFn: rigidSkin(B.HEAD) });
  // Side temple locks blending cap cleanly around cheeks
  for (const s of [-1, 1]) {
    appendGeom(buckets.hair, buildHairLock(
      [[s * 0.24, hCY + 0.17, 0.12], [s * 0.285, hCY + 0.04, 0.13], [s * 0.245, hCY - 0.12, 0.10]],
      { wStart: 0.075, wMid: 0.068, wEnd: 0.014, thick: 0.50 }
    ), { skinFn: rigidSkin(B.HEAD) });
  }
  const bangData = [
    [-0.19, 0.18, -0.02, 0.16],
    [-0.10, 0.22, -0.01, 0.16],
    [ 0.00, 0.24,  0.02, 0.14],
    [ 0.10, 0.22,  0.03, 0.16],
    [ 0.19, 0.18,  0.04, 0.17]
  ];
  for (const [x, z, dx, len] of bangData) {
    const pts = [[x, hCY + 0.27, z - 0.08], [x + dx * 0.5, hCY + 0.18, z + 0.02], [x + dx, hCY + 0.21 - len, z + 0.025]];
    appendGeom(buckets.hair, buildHairLock(pts, { wStart: 0.082, wMid: 0.072, wEnd: 0.014, thick: 0.48 }), { skinFn: rigidSkin(B.HEAD) });
  }
  appendGeom(buckets.hairHi, buildHairLock(
    [[-0.19, hCY + 0.26, 0.06], [0, hCY + 0.315, 0.10], [0.19, hCY + 0.26, 0.06]],
    { wStart: 0.026, wMid: 0.042, wEnd: 0.024, thick: 0.42 }
  ), { skinFn: rigidSkin(B.HEAD) });
} else {
  // Female Villager: honey-auburn shoulder-length soft mantle + golden ribbon bow!
  const cap = buildSoftBlock(0.305, 0.19, 0.265, { pXZ: 2.8, pY: 2.4, rings: 8, segs: 20, cy: hCY + 0.125 });
  appendGeom(buckets.hair, cap, { offset: [0, 0, -0.01], skinFn: rigidSkin(B.HEAD) });
  const mantle = loftRings([
    superellipseRing(0.34, 0.12, 2.2, 18, { y: hCY - 0.44, cz: -0.15 }),
    superellipseRing(0.32, 0.15, 2.2, 18, { y: hCY - 0.18, cz: -0.13 }),
    superellipseRing(0.295, 0.175, 2.2, 18, { y: hCY + 0.08, cz: -0.10 })
  ]);
  appendGeom(buckets.hair, mantle, { skinFn: rigidSkin(B.HEAD) });
  for (const s of [-1, 1]) {
    const pts = [[s * 0.245, hCY + 0.13, 0.14], [s * 0.275, hCY - 0.10, 0.15], [s * 0.265, hCY - 0.34, 0.11]];
    appendGeom(buckets.hair, buildHairLock(pts, { wStart: 0.072, wMid: 0.068, wEnd: 0.014, thick: 0.48 }), { skinFn: rigidSkin(B.HEAD) });
  }
  for (const [x, len] of [[-0.14, 0.13], [-0.03, 0.12], [0.09, 0.13], [0.18, 0.14]]) {
    appendGeom(buckets.hair, buildHairLock(
      [[x, hCY + 0.24, 0.14], [x, hCY + 0.15, 0.24], [x + 0.02, hCY + 0.19 - len, 0.235]],
      { wStart: 0.07, wMid: 0.064, wEnd: 0.012, thick: 0.44 }
    ), { skinFn: rigidSkin(B.HEAD) });
  }
  // Golden headband + blue bow diamond
  const band = loftRings([
    superellipseRing(0.308, 0.268, 2.6, 20, { y: hCY + 0.16, cz: -0.01 }),
    superellipseRing(0.312, 0.272, 2.6, 20, { y: hCY + 0.20, cz: -0.01 })
  ]);
  appendGeom(buckets.gold, band, { skinFn: rigidSkin(B.HEAD) });
  addDiamond(buckets.primary, 0.24, hCY + 0.22, 0.14, 0.07, 0.048, 0.03, rigidSkin(B.HEAD));
  appendGeom(buckets.hairHi, buildHairLock(
    [[-0.18, hCY + 0.25, 0.06], [0, hCY + 0.295, 0.11], [0.18, hCY + 0.25, 0.06]],
    { wStart: 0.026, wMid: 0.042, wEnd: 0.022, thick: 0.40 }
  ), { skinFn: rigidSkin(B.HEAD) });
}

/* ==================== 3. TORSO, NECK & OUTFIT ==================== */
{
  const neck = buildLathe([[0.095, hCY - 0.29], [0.088, hCY - 0.20], [0.082, hCY - 0.14]], 12);
  appendGeom(buckets.skin, neck, { skinFn: rigidSkin(B.CHEST) });

  if (isGuard) {
    // Broad heroic white-and-royal-blue armored chestplate
    const torso = loftRings([
      superellipseRing(0.21, 0.15, 2.6, 18, { y: hipY + 0.02 }),
      superellipseRing(0.20, 0.15, 2.6, 18, { y: hipY + 0.18 }),
      superellipseRing(0.27, 0.19, 2.8, 18, { y: hipY + 0.42 }),
      superellipseRing(0.255, 0.17, 2.6, 18, { y: hipY + 0.56 })
    ]);
    appendGeom(buckets.white, torso, { skinFn: torsoSkin });
    // Tailored wrap-around royal-blue chest tabard panel + gold collar border (no oval blob!)
    const tabard = buildDrapedShell([
      { y: hipY + 0.54, rx: 0.262, rz: 0.178 },
      { y: hipY + 0.34, rx: 0.268, rz: 0.188 },
      { y: hipY + 0.08, rx: 0.218, rz: 0.158 }
    ], { angStart: -0.52, angEnd: 0.52, uSegs: 12, thickness: 0.018 });
    appendGeom(buckets.primary, tabard, { skinFn: torsoSkin });
    const collar = loftRings([
      superellipseRing(0.245, 0.168, 2.6, 18, { y: hipY + 0.51 }),
      superellipseRing(0.258, 0.175, 2.6, 18, { y: hipY + 0.57 })
    ]);
    appendGeom(buckets.gold, collar, { skinFn: torsoSkin });
    // Gold belt + center diamond buckle + glowing chest gem
    const belt = loftRings([
      superellipseRing(0.225, 0.165, 2.6, 18, { y: hipY + 0.01 }),
      superellipseRing(0.228, 0.168, 2.6, 18, { y: hipY + 0.095 })
    ]);
    appendGeom(buckets.gold, belt, { skinFn: torsoSkin });
    addDiamond(buckets.gold, 0, hipY + 0.052, 0.18, 0.072, 0.074, 0.036, rigidSkin(B.SPINE));
    addDiamond(buckets.gem, 0, hipY + 0.36, 0.21, 0.052, 0.076, 0.025, rigidSkin(B.CHEST));
    // Sculpted winged silver-and-gold pauldrons
    for (const s of [-1, 1]) {
      const pBase = rotateZ(buildSoftBlock(0.115, 0.062, 0.135, { pXZ: 3.2, pY: 2.8, rings: 5, segs: 12 }), s * -0.24);
      appendGeom(buckets.silver, pBase, { offset: [s * 0.305, hipY + 0.505, 0], skinFn: rigidSkin(B.CHEST) });
      const pTrim = rotateZ(buildSoftBlock(0.125, 0.022, 0.145, { pXZ: 3.2, pY: 2.8, rings: 3, segs: 12 }), s * -0.24);
      appendGeom(buckets.gold, pTrim, { offset: [s * 0.325, hipY + 0.458, 0], skinFn: rigidSkin(B.CHEST) });
    }
    // Royal-blue flowing waist cape behind Guard (tucked neatly along shoulders & back!)
    const cape = buildDrapedShell([
      { y: hipY + 0.50, rx: 0.22, rz: 0.165, shiftZ: -0.02 },
      { y: hipY + 0.14, rx: 0.26, rz: 0.20, shiftZ: -0.05, waveAmp: 0.012, waveFreq: 3 },
      { y: hipY - 0.30, rx: 0.31, rz: 0.25, shiftZ: -0.10, waveAmp: 0.022, waveFreq: 4, hemDip: -0.04 },
      { y: hipY - 0.58, rx: 0.34, rz: 0.29, shiftZ: -0.14, waveAmp: 0.028, waveFreq: 4, hemDip: -0.06 }
    ], { angStart: Math.PI * 0.72, angEnd: Math.PI * 1.28, uSegs: 16, thickness: 0.024 });
    appendGeom(buckets.primary, cape, { skinFn: rigidSkin(B.CAPE) });
    // Front/side armored tassets
    const tasset = buildDrapedShell([
      { y: hipY + 0.03, rx: 0.22, rz: 0.17 },
      { y: hipY - 0.15, rx: 0.27, rz: 0.21, waveAmp: 0.012, waveFreq: 3 },
      { y: hipY - 0.31, rx: 0.31, rz: 0.24, waveAmp: 0.018, waveFreq: 3 }
    ], { angStart: Math.PI * 0.18, angEnd: Math.PI * 1.82, uSegs: 20, thickness: 0.024 });
    appendGeom(buckets.white, tasset, { skinFn: skirtSkin });
  } else if (!isFemale) {
    // Male Villager: cream linen tunic with tailored cerulean vest & crisp white V-shirt front!
    const torso = loftRings([
      superellipseRing(0.19, 0.14, 2.5, 16, { y: hipY + 0.02 }),
      superellipseRing(0.19, 0.14, 2.5, 16, { y: hipY + 0.22 }),
      superellipseRing(0.24, 0.16, 2.6, 16, { y: hipY + 0.44 }),
      superellipseRing(0.22, 0.14, 2.4, 16, { y: hipY + 0.55 })
    ]);
    appendGeom(buckets.primary, torso, { skinFn: torsoSkin });
    // Crisp curved white V-neck shirt insert (no oval sticker!)
    const shirt = buildDrapedShell([
      { y: hipY + 0.54, rx: 0.224, rz: 0.148 },
      { y: hipY + 0.36, rx: 0.236, rz: 0.164 },
      { y: hipY + 0.08, rx: 0.195, rz: 0.145 }
    ], { angStart: -0.34, angEnd: 0.34, uSegs: 10, thickness: 0.016 });
    appendGeom(buckets.white, shirt, { skinFn: torsoSkin });
    // Gold vest neckline trim
    const neckTrim = loftRings([
      superellipseRing(0.226, 0.146, 2.4, 16, { y: hipY + 0.505 }),
      superellipseRing(0.226, 0.146, 2.4, 16, { y: hipY + 0.545 })
    ]);
    appendGeom(buckets.gold, neckTrim, { skinFn: torsoSkin });
    const belt = loftRings([
      superellipseRing(0.205, 0.152, 2.5, 16, { y: hipY + 0.00 }),
      superellipseRing(0.208, 0.155, 2.5, 16, { y: hipY + 0.075 })
    ]);
    appendGeom(buckets.leather, belt, { skinFn: torsoSkin });
    addDiamond(buckets.gold, 0, hipY + 0.038, 0.162, 0.048, 0.048, 0.022, rigidSkin(B.SPINE));
    const hem = loftRings([
      superellipseRing(0.245, 0.185, 2.4, 16, { y: hipY - 0.17 }),
      superellipseRing(0.21, 0.155, 2.5, 16, { y: hipY + 0.02 })
    ]);
    appendGeom(buckets.white, hem, { skinFn: rigidSkin(B.HIPS) });
  } else {
    // Female Villager: fitted cream bodice + tailored cerulean corset waist wrap + flared sky-blue skirt!
    const torso = loftRings([
      superellipseRing(0.155, 0.125, 2.4, 16, { y: hipY + 0.02 }),
      superellipseRing(0.155, 0.125, 2.4, 16, { y: hipY + 0.18 }),
      superellipseRing(0.20, 0.145, 2.4, 16, { y: hipY + 0.40 }),
      superellipseRing(0.18, 0.125, 2.4, 16, { y: hipY + 0.54 })
    ]);
    appendGeom(buckets.white, torso, { skinFn: torsoSkin });
    // Tailored wrap-around cerulean corset belt (matches skirt cleanly — no oval blob!)
    const corset = loftRings([
      superellipseRing(0.163, 0.132, 2.4, 16, { y: hipY + 0.06 }),
      superellipseRing(0.172, 0.136, 2.4, 16, { y: hipY + 0.24 }),
      superellipseRing(0.194, 0.144, 2.4, 16, { y: hipY + 0.34 })
    ]);
    appendGeom(buckets.primary, corset, { skinFn: torsoSkin });
    const cTrim = loftRings([
      superellipseRing(0.198, 0.148, 2.4, 16, { y: hipY + 0.32 }),
      superellipseRing(0.198, 0.148, 2.4, 16, { y: hipY + 0.355 })
    ]);
    appendGeom(buckets.gold, cTrim, { skinFn: torsoSkin });
    const sash = loftRings([
      superellipseRing(0.175, 0.138, 2.4, 16, { y: hipY + 0.02 }),
      superellipseRing(0.178, 0.140, 2.4, 16, { y: hipY + 0.085 })
    ]);
    appendGeom(buckets.gold, sash, { skinFn: torsoSkin });
    const skirt = loftRings([
      superellipseRing(0.39, 0.33, 2.0, 20, { y: hipY - 0.52, pleatAmp: 0.035, pleatFreq: 8 }),
      superellipseRing(0.29, 0.24, 2.1, 20, { y: hipY - 0.22, pleatAmp: 0.02, pleatFreq: 8 }),
      superellipseRing(0.175, 0.14, 2.2, 20, { y: hipY + 0.04 })
    ]);
    appendGeom(buckets.primary, skirt, { skinFn: skirtSkin });
    const sHem = loftRings([
      superellipseRing(0.398, 0.338, 2.0, 20, { y: hipY - 0.53 }),
      superellipseRing(0.378, 0.318, 2.0, 20, { y: hipY - 0.48 })
    ]);
    appendGeom(buckets.gold, sHem, { skinFn: skirtSkin });
    const apron = buildDrapedShell([
      { y: hipY + 0.03, rx: 0.185, rz: 0.155 },
      { y: hipY - 0.18, rx: 0.28, rz: 0.245 },
      { y: hipY - 0.40, rx: 0.355, rz: 0.305 }
    ], { angStart: -0.45, angEnd: 0.45, uSegs: 10, thickness: 0.02 });
    appendGeom(buckets.white, apron, { skinFn: skirtSkin });
  }
}

/* ==================== 4. ARMS, HANDS & GUARD SPEAR ==================== */
for (const side of ['L', 'R']) {
  const s = side === 'L' ? 1 : -1;
  const bone = side === 'L' ? B.ARM_L : B.ARM_R;
  const ax = s * shX;
  const ay = hipY + spineH + chestH - 0.06;

  // Smooth rounded shoulder cap eliminating boxy top edge
  const capW = isFemale ? 0.092 : (isGuard ? 0.095 : 0.096);
  const shCap = buildSoftBlock(capW, isFemale ? 0.088 : 0.082, capW, { pXZ: 2.2, pY: 2.2, rings: 6, segs: 12, cy: ay + 0.01 });
  appendGeom(buckets.white, shCap, { offset: [ax - s * 0.015, 0, 0], skinFn: rigidSkin(bone) });

  const sleeve = loftRings([
    superellipseRing(isFemale ? 0.068 : 0.082, isFemale ? 0.068 : 0.082, 2.2, 12, { y: ay - 0.26, cx: ax + s * 0.03 }),
    superellipseRing(isFemale ? 0.072 : 0.088, isFemale ? 0.072 : 0.088, 2.2, 12, { y: ay + 0.02, cx: ax })
  ]);
  appendGeom(buckets.white, sleeve, { skinFn: rigidSkin(bone) });

  const foreBucket = isGuard ? buckets.navy : buckets.skin;
  const fore = loftRings([
    superellipseRing(isFemale ? 0.056 : 0.066, isFemale ? 0.056 : 0.066, 2.2, 12, { y: ay - 0.48, cx: ax + s * 0.05 }),
    superellipseRing(isFemale ? 0.062 : 0.074, isFemale ? 0.062 : 0.074, 2.2, 12, { y: ay - 0.25, cx: ax + s * 0.03 })
  ]);
  appendGeom(foreBucket, fore, { skinFn: rigidSkin(bone) });
  if (isGuard) {
    const cuff = loftRings([
      superellipseRing(0.082, 0.082, 2.2, 12, { y: ay - 0.29, cx: ax + s * 0.03 }),
      superellipseRing(0.082, 0.082, 2.2, 12, { y: ay - 0.24, cx: ax + s * 0.03 })
    ]);
    appendGeom(buckets.gold, cuff, { skinFn: rigidSkin(bone) });
  }

  const hand = buildSoftBlock(0.056, 0.06, 0.056, { pXZ: 2.6, pY: 2.4, rings: 5, segs: 10, cy: ay - 0.53 });
  appendGeom(buckets.skin, hand, { offset: [ax + s * 0.055, 0, 0], skinFn: rigidSkin(bone) });

  // Tall blessed Celestial Spear held snugly through Guard's right hand!
  if (isGuard && side === 'R') {
    const sx = ax + s * 0.062;
    const shaft = loftRings([
      superellipseRing(0.026, 0.026, 2.0, 10, { y: 0.04, cx: sx, cz: 0.02 }),
      superellipseRing(0.024, 0.024, 2.0, 10, { y: 2.16, cx: sx, cz: 0.02 })
    ]);
    appendGeom(buckets.gold, shaft, { skinFn: rigidSkin(bone) });
    const butt = buildSoftBlock(0.042, 0.055, 0.042, { pXZ: 2.4, pY: 2.4, rings: 4, segs: 10, cy: 0.05 });
    appendGeom(buckets.gold, butt, { offset: [sx, 0, 0.02], skinFn: rigidSkin(bone) });
    const collar = buildSoftBlock(0.085, 0.038, 0.038, { pXZ: 3.0, pY: 2.8, rings: 4, segs: 10, cy: 2.16 });
    appendGeom(buckets.gold, collar, { offset: [sx, 0, 0.02], skinFn: rigidSkin(bone) });
    addDiamond(buckets.gem, sx, 2.42, 0.02, 0.078, 0.27, 0.03, rigidSkin(bone));
  }
}

/* ==================== 5. LEGS & BOOTS ==================== */
for (const side of ['L', 'R']) {
  const s = side === 'L' ? 1 : -1;
  const bone = side === 'L' ? B.LEG_L : B.LEG_R;
  const lx = s * hipX;

  const thighBucket = isGuard ? buckets.navy : (isFemale ? buckets.skin : buckets.navy);
  const leg = loftRings([
    superellipseRing(isFemale ? 0.072 : 0.088, isFemale ? 0.072 : 0.088, 2.3, 12, { y: 0.36, cx: lx }),
    superellipseRing(isFemale ? 0.078 : 0.092, isFemale ? 0.078 : 0.092, 2.3, 12, { y: hipY + 0.02, cx: lx })
  ]);
  appendGeom(thighBucket, leg, { skinFn: rigidSkin(bone) });

  const bootBucket = isGuard ? buckets.silver : buckets.leather;
  const boot = loftRings([
    superellipseRing(isFemale ? 0.076 : 0.092, isFemale ? 0.076 : 0.092, 2.4, 12, { y: 0.08, cx: lx }),
    superellipseRing(isFemale ? 0.078 : 0.096, isFemale ? 0.078 : 0.096, 2.4, 12, { y: 0.38, cx: lx })
  ]);
  appendGeom(bootBucket, boot, { skinFn: rigidSkin(bone) });
  const foot = buildSoftBlock(isFemale ? 0.078 : 0.092, 0.052, 0.142, { pXZ: 3.0, pY: 2.8, rings: 5, segs: 12, cy: 0.052 });
  appendGeom(bootBucket, foot, { offset: [lx, 0, 0.05], skinFn: rigidSkin(bone) });
  if (isGuard) {
    const bTrim = loftRings([
      superellipseRing(0.104, 0.104, 2.4, 12, { y: 0.33, cx: lx }),
      superellipseRing(0.104, 0.104, 2.4, 12, { y: 0.39, cx: lx })
    ]);
    appendGeom(buckets.gold, bTrim, { skinFn: rigidSkin(bone) });
  }
}

/* ==================== 6. ASSEMBLE GLB & IDLE ANIMATION ==================== */
const glb = new GLBBuilder();
const faceTex = (opts.face && existsSync(opts.face)) ? glb.addPNGTexture(readFileSync(opts.face), { clamp: true }) : undefined;

const palette = isGuard
  ? { primary: 0x1c5fd4, secondary: 0xf0c24d, hair: 0x262028, hairHi: 0x4b4252, skin: 0xf7d2b5 }
  : (!isFemale
      ? { primary: 0x2c6eb5, secondary: 0xd9a84e, hair: 0x5c3c28, hairHi: 0x8e6242, skin: 0xf5d0b4 }
      : { primary: 0x5fa4e6, secondary: 0xf0c24d, hair: 0x6b422a, hairHi: 0x9e6a48, skin: 0xf7d4ba });

const mats = {
  skin: glb.addMaterial({ name: 'Skin', baseColor: lin(palette.skin), roughness: 0.64 }),
  white: glb.addMaterial({ name: 'White', baseColor: lin(0xf8f6f2), roughness: 0.44, doubleSided: true }),
  silver: glb.addMaterial({ name: 'Silver', baseColor: lin(0xdce3ef), roughness: 0.28, metallic: 0.68 }),
  gold: glb.addMaterial({ name: 'Gold', baseColor: lin(0xebb745), roughness: 0.26, metallic: 0.86, doubleSided: true }),
  navy: glb.addMaterial({ name: 'Navy', baseColor: lin(0x1b294d), roughness: 0.50 }),
  primary: glb.addMaterial({ name: 'Primary', baseColor: lin(palette.primary), roughness: 0.42, doubleSided: true }),
  secondary: glb.addMaterial({ name: 'Secondary', baseColor: lin(palette.secondary), roughness: 0.44, doubleSided: true }),
  leather: glb.addMaterial({ name: 'Leather', baseColor: lin(0x4b3222), roughness: 0.58 }),
  hair: glb.addMaterial({ name: 'Hair', baseColor: lin(palette.hair), roughness: 0.46 }),
  hairHi: glb.addMaterial({ name: 'HairHi', baseColor: lin(palette.hairHi), roughness: 0.30 }),
  face: glb.addMaterial({ name: 'AnimeFace', baseColor: [1, 1, 1, 1], baseColorTex: faceTex, roughness: 0.64, alphaMode: 'BLEND' }),
  gem: glb.addMaterial({ name: 'Gem', baseColor: lin(0x6ae2ff), emissive: lin(0x32b8ff), emissiveFactor: 0.9, roughness: 0.16 })
};

const primitives = [];
for (const [k, geom] of Object.entries(buckets)) {
  if (!geom.idx.length) continue;
  primitives.push(glb.addPrimitive(geom, mats[k]));
}
const meshIdx = glb.addMesh(`${kind}Mesh`, primitives);

const jointNodes = [];
const childrenMap = Array.from({ length: boneSpecs.length }, () => []);
for (let i = 0; i < boneSpecs.length; i++) {
  if (boneSpecs[i].parent >= 0) childrenMap[boneSpecs[i].parent].push(i);
}
for (let i = 0; i < boneSpecs.length; i++) jointNodes.push(glb.addNode({ name: boneSpecs[i].name, translation: boneSpecs[i].t }));
for (let i = 0; i < boneSpecs.length; i++) if (childrenMap[i].length) glb.nodes[jointNodes[i]].children = childrenMap[i].map((c) => jointNodes[c]);

const skinIdx = glb.addSkin('NpcSkin', jointNodes, worldBind, jointNodes[B.ROOT]);
glb.sceneNodes.push(jointNodes[B.ROOT], glb.addNode({ name: `${kind}Skinned`, mesh: meshIdx, skin: skinIdx }));

const sampleRot = (node, times, fn) => { const values = []; for (const t of times) values.push(...quatFromEulerXYZ(...fn(t))); return { node, path: 'rotation', times, values }; };
const samplePos = (node, times, fn) => { const values = []; for (const t of times) values.push(...fn(t)); return { node, path: 'translation', times, values }; };

{
  const ts = [0, 0.9, 1.8, 2.7, 3.6];
  const ph = (t) => (t / 3.6) * Math.PI * 2;
  glb.addAnimation('Idle', [
    samplePos(jointNodes[B.HIPS], ts, (t) => [0, hipY + Math.sin(ph(t)) * 0.015, 0]),
    sampleRot(jointNodes[B.CHEST], ts, (t) => [Math.sin(ph(t)) * 0.022, 0, 0]),
    sampleRot(jointNodes[B.HEAD], ts, (t) => [-Math.sin(ph(t)) * 0.015, Math.sin(ph(t) * 0.5) * (isGuard ? 0.05 : 0.14), Math.sin(ph(t)) * 0.015]),
    sampleRot(jointNodes[B.ARM_L], ts, (t) => [0, 0, -0.05 - Math.sin(ph(t)) * 0.02]),
    sampleRot(jointNodes[B.ARM_R], ts, (t) => [isGuard ? -0.14 : 0, 0, 0.05 + Math.sin(ph(t)) * 0.02]),
    sampleRot(jointNodes[B.CAPE], ts, (t) => [-0.04 + Math.sin(ph(t)) * 0.04, 0, 0])
  ]);
}

const totalVerts = Object.values(buckets).reduce((s, g) => s + g.pos.length / 3, 0);
const totalTris = Object.values(buckets).reduce((s, g) => s + g.idx.length / 3, 0);
const bytes = glb.write(opts.out);
console.log(`npc2glb (${kind}) → ${opts.out}: ${totalVerts} verts, ${totalTris} tris, 10 bones, Idle anim, ${bytes} B`);
