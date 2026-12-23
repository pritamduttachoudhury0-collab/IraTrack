#!/usr/bin/env node
/**
 * 3DBridge Tools — rig2glb.mjs v2 (Exact Panel-1 Reference Proportions & Silhouettes)
 * 3.4-heads-tall heroic stylized Roblox-meets-anime proportions matched 1-to-1 to
 * ref_kael.png and ref_lyra.png:
 *   - Kael: pointed up-swept winged shoulder epaulets, high flared collar, diagonal
 *     V-lapels, diamond belt buckle, ankle-length open flared coat w/ navy inner lining
 *     & gold border, dark gauntlets w/ heroic fists, silver-white/navy armored boots,
 *     compact feathered messy dark hair w/ low sharp bangs & center ahoge.
 *   - Lyra: sleeveless bare shoulders w/ gold bicep armbands, white/blue hourglass bodice,
 *     gold halter neckline & diamond belt buckle, navy shorts w/ gold hem & pointed blue
 *     center tabard, mid-calf sweeping open coat w/ navy lining, V-pointed knee-high
 *     white/gold boots, single continuous silky draped hair mantle curving at the elbows!
 */
import { readFileSync, existsSync } from 'node:fs';
import { GLBBuilder, mat4FromTRS, mat4Mul, quatFromEulerXYZ } from './lib/glb.mjs';
import {
  newGeom, appendGeom, loftRings, superellipseRing, buildDrapedShell,
  buildHairLock, buildSoftBlock, buildLathe, computeSmoothNormals
} from './lib/geom.mjs';

const args = process.argv.slice(2);
const opts = { hero: 'male', out: 'hero.glb', face: null, crest: null };
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) opts[args[i].slice(2)] = args[++i];
}
const isFemale = opts.hero === 'female';

const lin = (hex) => {
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  const f = (v) => Math.pow(v / 255, 2.2);
  return [f(r), f(g), f(b), 1];
};

const B = {
  ROOT: 0, HIPS: 1, SPINE: 2, CHEST: 3, HEAD: 4,
  ARM_L: 5, ARM_R: 6, LEG_L: 7, LEG_R: 8, CAPE: 9
};

// EXACT 3.4-HEADS-TALL HEROIC PROPORTIONS (total height ~2.02u)
const hipY = 0.90;
const spineH = 0.22;
const chestH = 0.34;
const hCY = 1.72;
const shX = isFemale ? 0.25 : 0.32;
const hipX = isFemale ? 0.132 : 0.158;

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
  { name: 'Cape',  parent: B.HIPS,  t: [0, 0.08, -0.14] }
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
const coatSkin = (_, y) => {
  const t = Math.max(0, Math.min(1, (hipY + 0.10 - y) / 0.72));
  return [[B.CAPE, B.HIPS, 0, 0], [t, 1 - t, 0, 0]];
};

// Material buckets
const buckets = {
  skin: newGeom(), white: newGeom(), silver: newGeom(), gold: newGeom(),
  navy: newGeom(), black: newGeom(), royalBlue: newGeom(),
  hair: newGeom(), hairHi: newGeom(), face: newGeom(), crest: newGeom(),
  lining: newGeom()
};

/* ---------- Helper: Build 3D Diamond Ornament ---------- */
function addDiamond(bucket, cx, cy, cz, rx, ry, rz, skin) {
  const g = newGeom();
  // 6 vertices octahedron diamond
  const v = [
    [cx, cy + ry, cz], [cx, cy - ry, cz],
    [cx + rx, cy, cz], [cx - rx, cy, cz],
    [cx, cy, cz + rz], [cx, cy, cz - rz]
  ];
  for (const p of v) { g.pos.push(...p); g.nrm.push(0, 0, 1); g.uv.push(0.5, 0.5); }
  const f = [[0, 4, 2], [0, 3, 4], [1, 2, 4], [1, 4, 3], [0, 2, 5], [0, 5, 3], [1, 5, 2], [1, 3, 5]];
  for (const tri of f) g.idx.push(...tri);
  computeSmoothNormals(g);
  appendGeom(bucket, g, { skinFn: skin });
}

/* ---------- Helper: Custom Pointed Shoulder Epaulet (EXACT ref_kael!) ---------- */
function addWingedEpaulet(side) {
  // Dramatic sweeping shoulder wing peaking UP & OUT cleanly at side * 0.44
  const rx0 = side * 0.18, rx1 = side * 0.34, rx2 = side * 0.48;
  const gWhite = newGeom(), gGold = newGeom();
  const buildWing = (dst, pad = 0) => {
    const stations = [
      // inner neck base -> mid shoulder -> pointed soaring wing tip
      [[rx0, 1.44 + pad, -0.14 - pad], [rx0, 1.44 + pad, 0.14 + pad], [rx0, 1.38 - pad, 0.12 + pad], [rx0, 1.38 - pad, -0.12 - pad]],
      [[rx1, 1.47 + pad, -0.17 - pad], [rx1, 1.47 + pad, 0.17 + pad], [rx1, 1.36 - pad, 0.14 + pad], [rx1, 1.36 - pad, -0.14 - pad]],
      [[rx2, 1.50 + pad, -0.05 - pad], [rx2, 1.50 + pad, 0.05 + pad], [rx2 * 0.88, 1.30 - pad, 0.08 + pad], [rx2 * 0.88, 1.30 - pad, -0.08 - pad]]
    ];
    // For side < 0 reverse ring order so winding stays outward
    const rings = stations.map((r) => side > 0 ? r : [r[1], r[0], r[3], r[2]]);
    appendGeom(dst, loftRings(rings, { capBottom: true, capTop: true }), { skinFn: rigidSkin(B.CHEST) });
  };
  buildWing(gWhite, 0);
  appendGeom(buckets.white, gWhite);
  // Crisp thin gold border trim underneath & sweeping along peak!
  appendGeom(buckets.gold, buildHairLock(
    [[side * 0.17, 1.445, 0.155], [side * 0.32, 1.48, 0.175], [side * 0.475, 1.495, 0.05]],
    { wStart: 0.024, wMid: 0.028, wEnd: 0.020, thick: 0.72, segs: 8, radial: 8 }
  ), { skinFn: rigidSkin(B.CHEST) });
  appendGeom(buckets.gold, buildHairLock(
    [[side * 0.17, 1.445, -0.155], [side * 0.32, 1.48, -0.175], [side * 0.475, 1.495, -0.05]],
    { wStart: 0.024, wMid: 0.028, wEnd: 0.020, thick: 0.72, segs: 8, radial: 8 }
  ), { skinFn: rigidSkin(B.CHEST) });
  // Lower angled trim flaring around bicep
  appendGeom(buckets.gold, buildHairLock(
    [[side * 0.25, 1.28, 0.15], [side * 0.41, 1.28, 0.13], [side * 0.44, 1.38, 0.0]],
    { wStart: 0.022, wMid: 0.026, wEnd: 0.020, thick: 0.72, segs: 8, radial: 8 }
  ), { skinFn: rigidSkin(B.CHEST) });
}

/* ==================== 1. TORSO & WAIST (CINCHED!) ==================== */
const torsoRings = isFemale
  ? [
      superellipseRing(0.20, 0.135, 2.5, 24, { y: 0.90 }),
      superellipseRing(0.165, 0.125, 2.4, 24, { y: 1.05 }),
      superellipseRing(0.215, 0.155, 2.3, 24, { y: 1.24 }),
      superellipseRing(0.205, 0.135, 2.4, 24, { y: 1.38 }),
      superellipseRing(0.145, 0.115, 2.5, 24, { y: 1.45 })
    ]
  : [
      superellipseRing(0.23, 0.16, 3.0, 24, { y: 0.90 }),
      superellipseRing(0.205, 0.15, 3.0, 24, { y: 1.05 }),
      superellipseRing(0.265, 0.18, 3.0, 24, { y: 1.27 }),
      superellipseRing(0.285, 0.185, 3.0, 24, { y: 1.42 }),
      superellipseRing(0.20, 0.145, 3.0, 24, { y: 1.49 })
    ];
appendGeom(buckets.white, loftRings(torsoRings), { skinFn: torsoSkin });

// Smooth slender neck
appendGeom(buckets.skin, buildLathe([[0.072, 1.42], [0.068, 1.50], [0.074, 1.56]], 16), { skinFn: rigidSkin(B.CHEST) });

if (!isFemale) {
  // === KAEL: High flared white/gold standing collar + navy tunic + diamond brooch + V-lapels + diamond belt buckle ===
  const collarSt = [
    { y: 1.40, rx: 0.165, rz: 0.135, shiftZ: -0.02 },
    { y: 1.48, rx: 0.195, rz: 0.16,  shiftZ: -0.03 },
    { y: 1.55, rx: 0.225, rz: 0.185, shiftZ: -0.04 }
  ];
  appendGeom(buckets.white, buildDrapedShell(collarSt, { angStart: Math.PI * 0.28, angEnd: Math.PI * 1.72, uSegs: 20, thickness: 0.026 }), { skinFn: rigidSkin(B.CHEST) });
  appendGeom(buckets.gold, buildDrapedShell(collarSt, { angStart: Math.PI * 0.26, angEnd: Math.PI * 1.74, uSegs: 20, thickness: 0.032, trimOnly: true, trimBand: 0.13 }), { skinFn: rigidSkin(B.CHEST) });

  // Navy inner tunic down front V-opening
  appendGeom(buckets.navy, loftRings([
    superellipseRing(0.115, 0.045, 2.8, 14, { y: 0.88, cz: 0.14 }),
    superellipseRing(0.088, 0.045, 2.8, 14, { y: 1.06, cz: 0.14 }),
    superellipseRing(0.11,  0.048, 2.8, 14, { y: 1.28, cz: 0.165 }),
    superellipseRing(0.095, 0.042, 2.8, 14, { y: 1.46, cz: 0.14 })
  ]), { skinFn: torsoSkin });
  // Small golden diamond chest brooch
  addDiamond(buckets.gold, 0, 1.32, 0.21, 0.052, 0.068, 0.022, rigidSkin(B.CHEST));

  // Sweeping diagonal golden V-lapels converging right into the waist belt buckle!
  for (const s of [-1, 1]) {
    appendGeom(buckets.gold, buildHairLock(
      [[s * 0.065, 1.01, 0.175], [s * 0.13, 1.20, 0.195], [s * 0.20, 1.42, 0.185]],
      { wStart: 0.024, wMid: 0.032, wEnd: 0.026, thick: 0.58, segs: 10, radial: 8 }
    ), { skinFn: torsoSkin });
    // Winged pointed shoulders!
    addWingedEpaulet(s);
  }
  // Ornate gold waist belt + big diamond center buckle!
  appendGeom(buckets.gold, loftRings([
    superellipseRing(0.228, 0.165, 3.0, 24, { y: 0.96 }),
    superellipseRing(0.222, 0.160, 3.0, 24, { y: 1.02 })
  ]), { skinFn: rigidSkin(B.HIPS) });
  appendGeom(buckets.navy, loftRings([
    superellipseRing(0.232, 0.168, 3.0, 24, { y: 0.975 }),
    superellipseRing(0.230, 0.166, 3.0, 24, { y: 1.005 })
  ]), { skinFn: rigidSkin(B.HIPS) });
  addDiamond(buckets.gold, 0, 0.99, 0.19, 0.088, 0.085, 0.042, rigidSkin(B.HIPS));
  addDiamond(buckets.navy, 0, 0.99, 0.215, 0.042, 0.042, 0.024, rigidSkin(B.HIPS));
} else {
  // === LYRA: Sleeveless white/blue hourglass bodice + gold halter collar + diamond belt buckle + navy shorts w/ blue front tabard ===
  // Gold halter neckband
  appendGeom(buckets.gold, loftRings([
    superellipseRing(0.115, 0.095, 2.5, 20, { y: 1.42 }),
    superellipseRing(0.115, 0.095, 2.5, 20, { y: 1.455 })
  ]), { skinFn: rigidSkin(B.CHEST) });
  // Royal-blue hourglass center panel running from chest gem down through hips!
  appendGeom(buckets.royalBlue, loftRings([
    superellipseRing(0.068, 0.036, 2.4, 14, { y: 0.88, cz: 0.13 }),
    superellipseRing(0.056, 0.035, 2.4, 14, { y: 1.04, cz: 0.125 }),
    superellipseRing(0.072, 0.040, 2.4, 14, { y: 1.24, cz: 0.15 }),
    superellipseRing(0.055, 0.034, 2.4, 14, { y: 1.38, cz: 0.13 })
  ]), { skinFn: torsoSkin });
  // Delicate gold V-trim framing the bust & waist
  for (const s of [-1, 1]) {
    appendGeom(buckets.gold, buildHairLock(
      [[s * 0.055, 1.02, 0.155], [s * 0.095, 1.20, 0.18], [s * 0.16, 1.38, 0.145], [s * 0.06, 1.43, 0.10]],
      { wStart: 0.017, wMid: 0.022, wEnd: 0.016, thick: 0.65, segs: 10, radial: 8 }
    ), { skinFn: torsoSkin });
  }
  addDiamond(buckets.gold, 0, 1.32, 0.185, 0.044, 0.062, 0.025, rigidSkin(B.CHEST));
  // Gold waist belt + iconic diamond center buckle
  appendGeom(buckets.gold, loftRings([
    superellipseRing(0.182, 0.138, 2.5, 24, { y: 0.99 }),
    superellipseRing(0.180, 0.136, 2.5, 24, { y: 1.04 })
  ]), { skinFn: rigidSkin(B.HIPS) });
  addDiamond(buckets.gold, 0, 1.015, 0.165, 0.076, 0.076, 0.036, rigidSkin(B.HIPS));
  addDiamond(buckets.royalBlue, 0, 1.015, 0.19, 0.038, 0.038, 0.022, rigidSkin(B.HIPS));

  // Fitted dark navy shorts with crisp gold trim cuff!
  appendGeom(buckets.navy, loftRings([
    superellipseRing(0.215, 0.155, 2.8, 24, { y: 0.72 }),
    superellipseRing(0.20,  0.140, 2.6, 24, { y: 0.96 })
  ]), { skinFn: rigidSkin(B.HIPS) });
  appendGeom(buckets.gold, loftRings([
    superellipseRing(0.222, 0.160, 2.8, 24, { y: 0.715 }),
    superellipseRing(0.218, 0.157, 2.8, 24, { y: 0.742 })
  ]), { skinFn: rigidSkin(B.HIPS) });
  // Pointed royal-blue front center tabard hanging straight between coat wings!
  const tab = newGeom();
  tab.pos.push(-0.085, 0.98, 0.16,  0.085, 0.98, 0.16,  0, 0.66, 0.195);
  tab.nrm.push(0, 0.1, 0.99, 0, 0.1, 0.99, 0, 0.1, 0.99);
  tab.uv.push(0, 0, 1, 0, 0.5, 1);
  tab.idx.push(0, 2, 1);
  appendGeom(buckets.royalBlue, tab, { skinFn: rigidSkin(B.HIPS) });
}

/* ==================== 2. LONG SWEEPING OPEN A-LINE COAT (BOTH HEROES!) ==================== */
// Wraps smoothly around sides + back, opening into a dramatic wide V-front exposing boots/legs!
const coatStations = [
  { y: 1.00, rx: isFemale ? 0.21  : 0.24,  rz: isFemale ? 0.145 : 0.165, shiftZ: 0.0,   waveAmp: 0.008, waveFreq: 5 },
  { y: 0.78, rx: isFemale ? 0.315 : 0.33,  rz: isFemale ? 0.22  : 0.23,  shiftZ: -0.04, waveAmp: 0.016, waveFreq: 5 },
  { y: 0.52, rx: isFemale ? 0.44  : 0.44,  rz: isFemale ? 0.295 : 0.305, shiftZ: -0.09, waveAmp: 0.025, waveFreq: 5 },
  { y: isFemale ? 0.24 : 0.22, rx: isFemale ? 0.56 : 0.54, rz: isFemale ? 0.36 : 0.37, shiftZ: -0.14, waveAmp: 0.032, waveFreq: 5, hemDip: -0.02 }
];
// Outer white coat
appendGeom(buckets.white, buildDrapedShell(coatStations, {
  angStart: isFemale ? Math.PI * 0.26 : Math.PI * 0.24,
  angEnd: isFemale ? Math.PI * 1.74 : Math.PI * 1.76,
  uSegs: 42,
  thickness: 0.028
}), { skinFn: coatSkin });
// Crisp gold border along diagonal front edges + flaring bottom hem!
appendGeom(buckets.gold, buildDrapedShell(coatStations, {
  angStart: isFemale ? Math.PI * 0.252 : Math.PI * 0.232,
  angEnd: isFemale ? Math.PI * 1.748 : Math.PI * 1.768,
  uSegs: 42,
  thickness: 0.035,
  trimOnly: true,
  trimBand: 0.046
}), { skinFn: coatSkin });

// Inner dark navy tabard stripes flanking legs right inside front opening (exact ref_kael!)
if (!isFemale) {
  for (const s of [-1, 1]) {
    appendGeom(buckets.navy, buildHairLock(
      [[s * 0.14, 0.96, 0.135], [s * 0.19, 0.72, 0.155], [s * 0.25, 0.52, 0.165]],
      { wStart: 0.055, wMid: 0.052, wEnd: 0.025, thick: 0.32, segs: 8, radial: 8 }
    ), { skinFn: coatSkin });
  }
}

// Golden 8-point celestial star emblem on back center (-Z) — non-glare rich satin gold!
if (opts.crest && existsSync(opts.crest)) {
  const cg = newGeom();
  const yTop = 0.78, yBot = 0.36, hw = 0.19;
  const zTop = -0.355, zBot = -0.565;
  cg.pos.push(-hw, yTop, zTop,  hw, yTop, zTop,  hw, yBot, zBot,  -hw, yBot, zBot);
  cg.nrm.push(0, 0.45, -0.89, 0, 0.45, -0.89, 0, 0.45, -0.89, 0, 0.45, -0.89);
  cg.uv.push(1, 0, 0, 0, 0, 1, 1, 1);
  cg.idx.push(0, 2, 1, 0, 3, 2);
  appendGeom(buckets.crest, cg, { skinFn: coatSkin });
}

/* ==================== 3. ARMS, BICEP BANDS, GAUNTLETS & HERO FISTS ==================== */
for (const [side, boneIdx] of [[1, B.ARM_L], [-1, B.ARM_R]]) {
  const ax = side * shX;
  const ay = 1.38;
  const flare = side * (isFemale ? 0.21 : 0.18);

  if (isFemale) {
    // LYRA: COMPLETELY BARE PEACH SHOULDERS & UPPER ARMS + DELICATE GOLD BICEP ARMBANDS!
    appendGeom(buckets.skin, loftRings([
      superellipseRing(0.064, 0.064, 2.2, 16, { y: ay - 0.34, cx: ax + flare * 0.75 }),
      superellipseRing(0.068, 0.068, 2.2, 16, { y: ay - 0.16, cx: ax + flare * 0.38 }),
      superellipseRing(0.072, 0.072, 2.2, 16, { y: ay + 0.01, cx: ax })
    ]), { skinFn: rigidSkin(boneIdx) });
    // Gold upper-arm ring
    appendGeom(buckets.gold, loftRings([
      superellipseRing(0.076, 0.076, 2.2, 16, { y: ay - 0.18, cx: ax + flare * 0.42 }),
      superellipseRing(0.076, 0.076, 2.2, 16, { y: ay - 0.14, cx: ax + flare * 0.32 })
    ]), { skinFn: rigidSkin(boneIdx) });
    // Flared white-and-gold forearm bracer
    appendGeom(buckets.white, loftRings([
      superellipseRing(0.072, 0.072, 2.6, 16, { y: ay - 0.48, cx: ax + flare * 1.12 }),
      superellipseRing(0.088, 0.088, 2.6, 16, { y: ay - 0.26, cx: ax + flare * 0.62 })
    ]), { skinFn: rigidSkin(boneIdx) });
    appendGeom(buckets.gold, loftRings([
      superellipseRing(0.092, 0.092, 2.6, 16, { y: ay - 0.29, cx: ax + flare * 0.68 }),
      superellipseRing(0.092, 0.092, 2.6, 16, { y: ay - 0.24, cx: ax + flare * 0.56 })
    ]), { skinFn: rigidSkin(boneIdx) });
    appendGeom(buckets.gold, loftRings([
      superellipseRing(0.078, 0.078, 2.6, 16, { y: ay - 0.50, cx: ax + flare * 1.16 }),
      superellipseRing(0.078, 0.078, 2.6, 16, { y: ay - 0.46, cx: ax + flare * 1.07 })
    ]), { skinFn: rigidSkin(boneIdx) });
  } else {
    // KAEL: Crisp white sleeve + chunky flared dark navy/gold gauntlet!
    appendGeom(buckets.white, loftRings([
      superellipseRing(0.088, 0.088, 2.6, 16, { y: ay - 0.26, cx: ax + flare * 0.55 }),
      superellipseRing(0.104, 0.104, 2.6, 16, { y: ay + 0.02, cx: ax })
    ]), { skinFn: rigidSkin(boneIdx) });
    appendGeom(buckets.navy, loftRings([
      superellipseRing(0.094, 0.094, 2.8, 16, { y: ay - 0.48, cx: ax + flare * 1.08 }),
      superellipseRing(0.118, 0.118, 2.8, 16, { y: ay - 0.22, cx: ax + flare * 0.50 })
    ]), { skinFn: rigidSkin(boneIdx) });
    appendGeom(buckets.gold, loftRings([
      superellipseRing(0.125, 0.125, 2.8, 16, { y: ay - 0.26, cx: ax + flare * 0.56 }),
      superellipseRing(0.125, 0.125, 2.8, 16, { y: ay - 0.20, cx: ax + flare * 0.45 })
    ]), { skinFn: rigidSkin(boneIdx) });
    appendGeom(buckets.gold, loftRings([
      superellipseRing(0.098, 0.098, 2.8, 16, { y: ay - 0.50, cx: ax + flare * 1.12 }),
      superellipseRing(0.098, 0.098, 2.8, 16, { y: ay - 0.45, cx: ax + flare * 1.02 })
    ]), { skinFn: rigidSkin(boneIdx) });
  }

  // Confident chunky hero fist!
  appendGeom(buckets.skin, buildSoftBlock(isFemale ? 0.068 : 0.084, isFemale ? 0.072 : 0.088, isFemale ? 0.072 : 0.088, { pXZ: 3.0, pY: 2.6, cy: ay - 0.56 }), { skinFn: rigidSkin(boneIdx), offset: [ax + flare * 1.24, 0, 0.01] });
}

/* ==================== 4. LONG HEROIC LEGS & V-POINTED ARMORED BOOTS ==================== */
for (const [side, boneIdx] of [[1, B.LEG_L], [-1, B.LEG_R]]) {
  const lx = side * hipX;
  const sp = side * 0.055; // Slight heroic wide stance!

  if (isFemale) {
    // LYRA: Smooth peach thighs + TALL V-pointed knee-high white/gold boots!
    appendGeom(buckets.skin, loftRings([
      superellipseRing(0.082, 0.082, 2.3, 16, { y: 0.48, cx: lx + sp * 0.8 }),
      superellipseRing(0.094, 0.094, 2.3, 16, { y: 0.78, cx: lx + sp * 0.25 })
    ]), { skinFn: rigidSkin(boneIdx) });
    appendGeom(buckets.white, loftRings([
      superellipseRing(0.106, 0.155, 2.8, 20, { y: 0.04, cx: lx + sp * 1.3, cz: 0.045 }),
      superellipseRing(0.088, 0.098, 2.6, 20, { y: 0.24, cx: lx + sp * 1.0, cz: 0.01 }),
      superellipseRing(0.102, 0.108, 2.6, 20, { y: 0.54, cx: lx + sp * 0.65 })
    ]), { skinFn: rigidSkin(boneIdx) });
    // Crisp gold V-crest chevron & diamond badge across boot top!
    appendGeom(buckets.gold, buildHairLock(
      [[lx + sp * 0.65 - 0.09, 0.52, 0.08], [lx + sp * 0.65, 0.42, 0.125], [lx + sp * 0.65 + 0.09, 0.52, 0.08]],
      { wStart: 0.016, wMid: 0.022, wEnd: 0.016, thick: 0.65, segs: 8, radial: 6 }
    ), { skinFn: rigidSkin(boneIdx) });
    addDiamond(buckets.gold, lx + sp * 0.65, 0.47, 0.128, 0.028, 0.042, 0.016, rigidSkin(boneIdx));
    appendGeom(buckets.gold, loftRings([
      superellipseRing(0.112, 0.162, 2.8, 20, { y: 0.0, cx: lx + sp * 1.3, cz: 0.045 }),
      superellipseRing(0.112, 0.162, 2.8, 20, { y: 0.042, cx: lx + sp * 1.3, cz: 0.045 })
    ]), { skinFn: rigidSkin(boneIdx) });
  } else {
    // KAEL: Dark navy fitted trousers + chunky dark/silver armored boots!
    appendGeom(buckets.navy, loftRings([
      superellipseRing(0.098, 0.098, 2.8, 16, { y: 0.40, cx: lx + sp * 0.9 }),
      superellipseRing(0.118, 0.118, 2.8, 16, { y: 0.90, cx: lx })
    ]), { skinFn: rigidSkin(boneIdx) });
    // Silver-white shin armor + dark navy top cuff + gold trim + gold sole!
    appendGeom(buckets.silver, loftRings([
      superellipseRing(0.122, 0.175, 3.0, 20, { y: 0.04, cx: lx + sp * 1.35, cz: 0.05 }),
      superellipseRing(0.110, 0.125, 2.8, 20, { y: 0.22, cx: lx + sp * 1.05, cz: 0.01 }),
      superellipseRing(0.118, 0.128, 2.8, 20, { y: 0.36, cx: lx + sp * 0.85 })
    ]), { skinFn: rigidSkin(boneIdx) });
    appendGeom(buckets.navy, loftRings([
      superellipseRing(0.124, 0.132, 2.8, 20, { y: 0.34, cx: lx + sp * 0.85 }),
      superellipseRing(0.130, 0.138, 2.8, 20, { y: 0.45, cx: lx + sp * 0.72 })
    ]), { skinFn: rigidSkin(boneIdx) });
    appendGeom(buckets.gold, loftRings([
      superellipseRing(0.134, 0.142, 2.8, 20, { y: 0.43, cx: lx + sp * 0.74 }),
      superellipseRing(0.134, 0.142, 2.8, 20, { y: 0.465, cx: lx + sp * 0.70 })
    ]), { skinFn: rigidSkin(boneIdx) });
    addDiamond(buckets.gold, lx + sp * 0.82, 0.37, 0.145, 0.036, 0.048, 0.018, rigidSkin(boneIdx));
    appendGeom(buckets.gold, loftRings([
      superellipseRing(0.126, 0.180, 3.0, 20, { y: 0.0, cx: lx + sp * 1.35, cz: 0.05 }),
      superellipseRing(0.126, 0.180, 3.0, 20, { y: 0.046, cx: lx + sp * 1.35, cz: 0.05 })
    ]), { skinFn: rigidSkin(boneIdx) });
  }
}

/* ==================== 5. COMPACT ROUNDED BLOCK HEAD, FACE & EXACT HAIR ==================== */
const skinHex = isFemale ? 0xf5d2b6 : 0xf7d2b5;
appendGeom(buckets.skin, buildSoftBlock(0.255, 0.228, 0.23, { pXZ: 4.0, pY: 3.4, rings: 12, segs: 24, cy: hCY }), { skinFn: rigidSkin(B.HEAD) });

if (opts.face && existsSync(opts.face)) {
  const fg = newGeom();
  const fw = 0.22, fh = 0.185, fz = 0.233;
  fg.pos.push(-fw, hCY + fh - 0.018, fz,  fw, hCY + fh - 0.018, fz,  fw, hCY - fh - 0.018, fz,  -fw, hCY - fh - 0.018, fz);
  fg.nrm.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
  fg.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
  fg.idx.push(0, 3, 2, 0, 2, 1);
  appendGeom(buckets.face, fg, { skinFn: rigidSkin(B.HEAD) });
}

if (!isFemale) {
  // === KAEL: Compact rounded dark-espresso dome + feathery side spikes + low sharp bangs + cute center ahoge ===
  appendGeom(buckets.hair, buildSoftBlock(0.285, 0.19, 0.275, { pXZ: 2.5, pY: 2.3, rings: 10, segs: 24, cy: hCY + 0.14 }), { skinFn: rigidSkin(B.HEAD), offset: [0, 0, -0.025] });
  appendGeom(buckets.hair, buildSoftBlock(0.275, 0.21, 0.18,  { pXZ: 2.5, pY: 2.3, rings: 10, segs: 20, cy: hCY + 0.01 }), { skinFn: rigidSkin(B.HEAD), offset: [0, 0, -0.12] });

  // Low sharp anime bangs grazing eyebrows cleanly (exact ref_kael!)
  const bangs = [
    [[-0.20, hCY + 0.24, 0.14], [-0.22, hCY + 0.14, 0.25], [-0.18, hCY + 0.04, 0.27]],
    [[-0.08, hCY + 0.25, 0.15], [-0.09, hCY + 0.15, 0.265], [-0.02, hCY + 0.05, 0.285]],
    [[0.07,  hCY + 0.25, 0.15], [0.06,  hCY + 0.15, 0.265], [0.02,  hCY + 0.04, 0.285]],
    [[0.19,  hCY + 0.24, 0.14], [0.22,  hCY + 0.14, 0.25], [0.18,  hCY + 0.04, 0.27]]
  ];
  for (const pts of bangs) {
    appendGeom(buckets.hair, buildHairLock(pts, { wStart: 0.068, wMid: 0.076, wEnd: 0.008, thick: 0.45 }), { skinFn: rigidSkin(B.HEAD) });
  }
  // Crisp outward-flaring feathery side tufts (EXACT ref_kael silhouette!)
  for (const s of [-1, 1]) {
    appendGeom(buckets.hair, buildHairLock(
      [[s * 0.20, hCY + 0.22, -0.02], [s * 0.34, hCY + 0.16, 0.02], [s * 0.40, hCY + 0.10, 0.03]],
      { wStart: 0.070, wMid: 0.078, wEnd: 0.010, thick: 0.52 }
    ), { skinFn: rigidSkin(B.HEAD) });
    appendGeom(buckets.hair, buildHairLock(
      [[s * 0.23, hCY + 0.10, -0.04], [s * 0.34, hCY + 0.02, 0.01], [s * 0.35, hCY - 0.08, 0.06]],
      { wStart: 0.065, wMid: 0.072, wEnd: 0.010, thick: 0.52 }
    ), { skinFn: rigidSkin(B.HEAD) });
    appendGeom(buckets.hair, buildHairLock(
      [[s * 0.24, hCY + 0.04, 0.08], [s * 0.26, hCY - 0.08, 0.14], [s * 0.21, hCY - 0.18, 0.18]],
      { wStart: 0.048, wMid: 0.056, wEnd: 0.008, thick: 0.50 }
    ), { skinFn: rigidSkin(B.HEAD) });
  }
  // Cute single curved center ahoge/cowlick rising playfully!
  appendGeom(buckets.hair, buildHairLock(
    [[0.0, hCY + 0.30, 0.02], [0.06, hCY + 0.40, 0.03], [0.13, hCY + 0.41, 0.00]],
    { wStart: 0.042, wMid: 0.038, wEnd: 0.008, thick: 0.52 }
  ), { skinFn: rigidSkin(B.HEAD) });
  // Feathered nape locks
  for (const bx of [-0.18, -0.06, 0.06, 0.18]) {
    appendGeom(buckets.hair, buildHairLock(
      [[bx, hCY + 0.08, -0.19], [bx * 1.15, hCY - 0.06, -0.26], [bx * 1.25, hCY - 0.18, -0.30]],
      { wStart: 0.068, wMid: 0.078, wEnd: 0.014, thick: 0.48 }
    ), { skinFn: rigidSkin(B.HEAD) });
  }
} else {
  // === LYRA: SINGLE CONTINUOUS SILKY CURVED SHEET OF GLOSSY DARK-BROWN HAIR (zero dreadlocks!) ===
  // Tight smooth crown dome hugging head
  appendGeom(buckets.hair, buildSoftBlock(0.28, 0.20, 0.265, { pXZ: 2.3, pY: 2.2, rings: 12, segs: 28, cy: hCY + 0.12 }), { skinFn: rigidSkin(B.HEAD), offset: [0, 0, -0.02] });
  // Single smooth continuous billowing hair mantle sweeping down behind bare shoulders to elbows!
  const hairMantleStations = [
    { y: hCY + 0.18, rx: 0.285, rz: 0.255, shiftZ: -0.04, waveAmp: 0.006, waveFreq: 6 },
    { y: hCY - 0.02, rx: 0.305, rz: 0.27,  shiftZ: -0.06, waveAmp: 0.010, waveFreq: 6 },
    { y: hCY - 0.26, rx: 0.355, rz: 0.295, shiftZ: -0.09, waveAmp: 0.016, waveFreq: 6 },
    { y: hCY - 0.50, rx: 0.43,  rz: 0.32,  shiftZ: -0.13, waveAmp: 0.024, waveFreq: 6, hemDip: -0.05 },
    { y: hCY - 0.66, rx: 0.45,  rz: 0.31,  shiftZ: -0.15, waveAmp: 0.032, waveFreq: 6, hemDip: -0.04 }
  ];
  const hairSkin = (_, y) => {
    const t = Math.max(0, Math.min(1, (hCY - y) / 0.72));
    return [[B.HEAD, B.CHEST, 0, 0], [1 - t * 0.55, t * 0.55, 0, 0]];
  };
  // Open gently at the front face (+Z), wrapping seamlessly around both temples & back!
  appendGeom(buckets.hair, buildDrapedShell(hairMantleStations, {
    angStart: Math.PI * 0.27,
    angEnd: Math.PI * 1.73,
    uSegs: 40,
    thickness: 0.065
  }), { skinFn: hairSkin });

  // Soft side-parted silky bangs resting cleanly across brow (NO horn bumps!)
  const bangs = [
    [[-0.18, hCY + 0.25, 0.14], [-0.21, hCY + 0.16, 0.24], [-0.18, hCY + 0.06, 0.255]],
    [[-0.07, hCY + 0.26, 0.15], [-0.07, hCY + 0.16, 0.26], [-0.02, hCY + 0.06, 0.27]],
    [[0.05,  hCY + 0.26, 0.15], [0.06,  hCY + 0.16, 0.26], [0.09,  hCY + 0.07, 0.268]],
    [[0.16,  hCY + 0.25, 0.14], [0.20,  hCY + 0.16, 0.24], [0.19,  hCY + 0.05, 0.255]]
  ];
  for (const pts of bangs) {
    appendGeom(buckets.hair, buildHairLock(pts, { wStart: 0.068, wMid: 0.076, wEnd: 0.012, thick: 0.42 }), { skinFn: rigidSkin(B.HEAD) });
  }
}

/* ==================== 6. ASSEMBLE GLB, SKELETON & 4 ANIMATIONS ==================== */
const glb = new GLBBuilder();
const faceTex = (opts.face && existsSync(opts.face)) ? glb.addPNGTexture(readFileSync(opts.face), { clamp: true }) : undefined;
const crestTex = (opts.crest && existsSync(opts.crest)) ? glb.addPNGTexture(readFileSync(opts.crest), { clamp: true }) : undefined;

const mats = {
  skin: glb.addMaterial({ name: 'Skin', baseColor: lin(skinHex), roughness: 0.64 }),
  white: glb.addMaterial({ name: 'CoatWhite', baseColor: lin(0xf8f6f2), roughness: 0.42, doubleSided: true }),
  silver: glb.addMaterial({ name: 'BootSilver', baseColor: lin(0xdce2ec), roughness: 0.28, metallic: 0.62 }),
  gold: glb.addMaterial({ name: 'TrimGold', baseColor: lin(0xe8b544), roughness: 0.26, metallic: 0.85, doubleSided: true }),
  navy: glb.addMaterial({ name: 'Navy', baseColor: lin(0x162244), roughness: 0.48 }),
  black: glb.addMaterial({ name: 'DarkLeather', baseColor: lin(0x1d1a26), roughness: 0.42 }),
  royalBlue: glb.addMaterial({ name: 'RoyalBlue', baseColor: lin(0x2868d8), roughness: 0.34 }),
  hair: glb.addMaterial({ name: 'Hair', baseColor: lin(isFemale ? 0x3b261d : 0x261a16), roughness: 0.46 }),
  hairHi: glb.addMaterial({ name: 'HairHi', baseColor: lin(0x6b4a3a), roughness: 0.30 }),
  face: glb.addMaterial({ name: 'AnimeFace', baseColor: [1, 1, 1, 1], baseColorTex: faceTex, roughness: 0.66, alphaMode: 'BLEND' }),
  crest: glb.addMaterial({ name: 'BackCrest', baseColor: lin(0xe5ae32), baseColorTex: crestTex, roughness: 0.52, metallic: 0.16, alphaMode: 'MASK', alphaCutoff: 0.2, doubleSided: true }),
  lining: glb.addMaterial({ name: 'CoatLining', baseColor: lin(0x1a2648), roughness: 0.65, doubleSided: true })
};

const primitives = [];
for (const [k, geom] of Object.entries(buckets)) {
  if (!geom.idx.length) continue;
  primitives.push(glb.addPrimitive(geom, mats[k]));
}
const meshIdx = glb.addMesh(isFemale ? 'LyraMesh' : 'KaelMesh', primitives);

const jointNodes = [];
const childrenMap = Array.from({ length: boneSpecs.length }, () => []);
for (let i = 0; i < boneSpecs.length; i++) {
  if (boneSpecs[i].parent >= 0) childrenMap[boneSpecs[i].parent].push(i);
}
for (let i = 0; i < boneSpecs.length; i++) jointNodes.push(glb.addNode({ name: boneSpecs[i].name, translation: boneSpecs[i].t }));
for (let i = 0; i < boneSpecs.length; i++) if (childrenMap[i].length) glb.nodes[jointNodes[i]].children = childrenMap[i].map((c) => jointNodes[c]);

const skinIdx = glb.addSkin('HeroSkin', jointNodes, worldBind, jointNodes[B.ROOT]);
glb.sceneNodes.push(jointNodes[B.ROOT], glb.addNode({ name: isFemale ? 'LyraSkinned' : 'KaelSkinned', mesh: meshIdx, skin: skinIdx }));

const sampleRot = (node, times, fn) => { const values = []; for (const t of times) values.push(...quatFromEulerXYZ(...fn(t))); return { node, path: 'rotation', times, values }; };
const samplePos = (node, times, fn) => { const values = []; for (const t of times) values.push(...fn(t)); return { node, path: 'translation', times, values }; };

{
  const ts = [0, 0.7, 1.4, 2.1, 2.8];
  glb.addAnimation('Idle', [
    samplePos(jointNodes[B.HIPS], ts, (t) => [0, hipY + Math.sin((t / 2.8) * Math.PI * 2) * 0.014, 0]),
    sampleRot(jointNodes[B.CHEST], ts, (t) => [Math.sin((t / 2.8) * Math.PI * 2) * 0.02, 0, 0]),
    sampleRot(jointNodes[B.HEAD], ts, (t) => [-Math.sin((t / 2.8) * Math.PI * 2) * 0.016, 0, Math.sin((t / 2.8) * Math.PI * 2) * 0.014]),
    sampleRot(jointNodes[B.CAPE], ts, (t) => [-0.03 + Math.sin((t / 2.8) * Math.PI * 2) * 0.035, 0, 0])
  ]);
}
{
  const ts = [0, 0.2, 0.4, 0.6, 0.8], ph = (t) => (t / 0.8) * Math.PI * 2;
  glb.addAnimation('Walk', [
    samplePos(jointNodes[B.HIPS], ts, (t) => [0, hipY + Math.abs(Math.sin(ph(t))) * 0.04, 0]),
    sampleRot(jointNodes[B.LEG_L], ts, (t) => [Math.sin(ph(t)) * 0.44, 0, 0]),
    sampleRot(jointNodes[B.LEG_R], ts, (t) => [-Math.sin(ph(t)) * 0.44, 0, 0]),
    sampleRot(jointNodes[B.ARM_L], ts, (t) => [-Math.sin(ph(t)) * 0.34, 0, 0]),
    sampleRot(jointNodes[B.ARM_R], ts, (t) => [Math.sin(ph(t)) * 0.34, 0, 0]),
    sampleRot(jointNodes[B.CAPE], ts, (t) => [-0.12 + Math.sin(ph(t) * 2) * 0.05, 0, 0])
  ]);
}
{
  const ts = [0, 0.14, 0.28, 0.42, 0.56], ph = (t) => (t / 0.56) * Math.PI * 2;
  glb.addAnimation('Run', [
    samplePos(jointNodes[B.HIPS], ts, (t) => [0, hipY + Math.abs(Math.sin(ph(t))) * 0.08, 0]),
    sampleRot(jointNodes[B.SPINE], ts, () => [0.14, 0, 0]),
    sampleRot(jointNodes[B.LEG_L], ts, (t) => [Math.sin(ph(t)) * 0.72, 0, 0]),
    sampleRot(jointNodes[B.LEG_R], ts, (t) => [-Math.sin(ph(t)) * 0.72, 0, 0]),
    sampleRot(jointNodes[B.ARM_L], ts, (t) => [-Math.sin(ph(t)) * 0.62, 0, 0]),
    sampleRot(jointNodes[B.ARM_R], ts, (t) => [Math.sin(ph(t)) * 0.62, 0, 0]),
    sampleRot(jointNodes[B.CAPE], ts, (t) => [-0.28 + Math.sin(ph(t) * 2) * 0.08, 0, 0])
  ]);
}
{
  const ts = [0, 0.10, 0.22, 0.38];
  glb.addAnimation('Attack', [
    sampleRot(jointNodes[B.ARM_R], ts, (t) => [t < 0.11 ? -1.8 : (t < 0.23 ? 0.9 : 0), 0, t < 0.23 ? -0.4 : 0]),
    sampleRot(jointNodes[B.CHEST], ts, (t) => [t < 0.23 ? 0.12 : 0, t < 0.11 ? -0.32 : (t < 0.23 ? 0.44 : 0), 0]),
    sampleRot(jointNodes[B.CAPE], ts, (t) => [t < 0.23 ? -0.34 : -0.04, 0, 0])
  ]);
}

const totalVerts = Object.values(buckets).reduce((s, g) => s + g.pos.length / 3, 0);
const totalTris = Object.values(buckets).reduce((s, g) => s + g.idx.length / 3, 0);
const bytes = glb.write(opts.out);
console.log(`rig2glb v2 (${opts.hero}) → ${opts.out}: ${totalVerts} verts, ${totalTris} tris, 10 bones, 4 anims, ${bytes} B`);
