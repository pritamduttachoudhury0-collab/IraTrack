#!/usr/bin/env node
/**
 * 3DBridge Tools — world2glb.mjs
 * Zero-dependency pure-Node architectural & environment .glb compiler matching
 * Panel 2 (Beautiful Heaven), Panel 3 (Destroyed Heaven), and Panel 4 (Plaza).
 * Generates:
 *   - citadel.glb         (Soaring pyramidal Gothic-Celestial Citadel w/ 9 spires & pointed arches)
 *   - astrolabe.glb       (Stepped fountain basin, floating cyan crystal, 3 golden rings, 4 obelisks)
 *   - floating_island.glb (Craggy stalactite island w/ tiered turf & miniature ivory-gold temple)
 *   - side_arch.glb       (Ornate colonnaded ivory-and-gold plaza wing arch framing courtyard)
 */
import { GLBBuilder, mat4FromTRS } from './lib/glb.mjs';
import {
  newGeom, appendGeom, loftRings, superellipseRing, buildLathe,
  buildHairLock, buildSoftBlock, computeSmoothNormals
} from './lib/geom.mjs';

const outDir = process.argv[2] || '/home/user/elysium/public/models';

const lin = (hex) => {
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  const f = (v) => Math.pow(v / 255, 2.2);
  return [f(r), f(g), f(b), 1];
};

function box(dst, cx, cy, cz, sx, sy, sz, p = 6.0) {
  appendGeom(dst, buildSoftBlock(sx * 0.5, sy * 0.5, sz * 0.5, { pXZ: p, pY: p, rings: 6, segs: 12, cy }), { offset: [cx, 0, cz] });
}

function spire(dst, goldDst, cx, baseY, cz, r, h, segs = 12, roofH = 0) {
  // Fluted ivory tower shaft
  const rh = roofH || h * 0.52;
  const shaftH = h - rh;
  appendGeom(dst, loftRings([
    superellipseRing(r, r, 2.4, segs, { y: baseY, cx, cz }),
    superellipseRing(r * 0.90, r * 0.90, 2.4, segs, { y: baseY + shaftH, cx, cz })
  ]));
  // Ornate stepped gold ring gallery
  appendGeom(goldDst, loftRings([
    superellipseRing(r * 1.15, r * 1.15, 2.4, segs, { y: baseY + shaftH - 0.18, cx, cz }),
    superellipseRing(r * 1.15, r * 1.15, 2.4, segs, { y: baseY + shaftH + 0.18, cx, cz })
  ]));
  // Steep conical gold/blue pinnacle spire tapering to sharp needle
  appendGeom(goldDst, loftRings([
    superellipseRing(r * 1.05, r * 1.05, 2.2, segs, { y: baseY + shaftH + 0.12, cx, cz }),
    superellipseRing(r * 0.56, r * 0.56, 2.2, segs, { y: baseY + shaftH + rh * 0.45, cx, cz }),
    superellipseRing(r * 0.18, r * 0.18, 2.2, segs, { y: baseY + shaftH + rh * 0.82, cx, cz }),
    superellipseRing(0.03, 0.03, 2.0, segs, { y: baseY + h, cx, cz })
  ]));
}

function pointedArch(dst, glowDst, cx, baseY, cz, w, h, depth, thick = 0.65) {
  // Build soaring Gothic pointed arch ribs using curved hair locks
  for (const s of [-1, 1]) {
    appendGeom(dst, buildHairLock(
      [[cx + s * w * 0.5, baseY, cz], [cx + s * w * 0.5, baseY + h * 0.52, cz], [cx + s * w * 0.28, baseY + h * 0.84, cz], [cx, baseY + h, cz]],
      { wStart: thick, wMid: thick * 0.95, wEnd: thick * 0.72, thick: depth / thick, segs: 10, radial: 8 }
    ));
  }
  // Glowing stained-glass cyan lancet infill recessed cleanly behind arch
  if (glowDst) {
    const g = newGeom();
    const hw = w * 0.46;
    const zf = cz - depth * 0.35;
    g.pos.push(
      cx - hw, baseY, zf,  cx + hw, baseY, zf,
      cx + hw, baseY + h * 0.54, zf,  cx - hw, baseY + h * 0.54, zf,
      cx, baseY + h * 0.96, zf
    );
    g.nrm.push(0,0,1, 0,0,1, 0,0,1, 0,0,1, 0,0,1);
    g.uv.push(0,0, 1,0, 1,0.55, 0,0.55, 0.5,1);
    g.idx.push(0,1,2, 0,2,3, 3,2,4);
    appendGeom(glowDst, g);
  }
}

/* ==================== 1. CITADEL.GLB (Panel 2 & 3 Centerpiece!) ==================== */
{
  const ivory = newGeom(), blue = newGeom(), gold = newGeom(), glow = newGeom();

  // Grand terraced stepped base plinth & royal stairway
  box(ivory, 0, 1.5, 0, 42, 3.0, 20, 8);
  box(gold,  0, 3.1, 0, 42.6, 0.45, 20.6, 8);
  // Central sweeping broad stairway
  for (let i = 0; i < 6; i++) {
    box(ivory, 0, 0.25 + i * 0.48, 12.6 - i * 0.7, 13.5 - i * 0.4, 0.5, 1.2, 8);
  }

  // Tier 1: Wide flanking gallery wings with colonnade piers & pointed Gothic arches
  box(ivory, 0, 7.5, -1.5, 34, 9.0, 15, 7);
  box(gold,  0, 12.1, -1.5, 34.8, 0.55, 15.8, 7);
  for (const ax of [-13.5, -9.0, -4.5, 4.5, 9.0, 13.5]) {
    pointedArch(gold, glow, ax, 3.2, 6.2, 2.8, 6.4, 1.1, 0.34);
  }
  // Soaring grand central portal archway (focal point!)
  pointedArch(ivory, glow, 0, 3.0, 6.5, 7.4, 11.2, 2.2, 0.75);
  pointedArch(gold,  null, 0, 3.0, 7.1, 7.7, 11.5, 1.0, 0.34);

  // Tier 2: Upper sanctuary nave rising into soaring pyramidal silhouette
  box(ivory, 0, 16.5, -2.5, 21, 9.5, 12.5, 6);
  box(gold,  0, 21.4, -2.5, 21.8, 0.55, 13.2, 6);
  // Tall Gothic luminous center window
  pointedArch(gold, glow, 0, 12.4, 4.1, 4.6, 8.6, 1.2, 0.42);
  for (const sx of [-6.4, 6.4]) {
    pointedArch(gold, glow, sx, 12.4, 3.9, 2.5, 6.6, 1.0, 0.30);
  }

  // Tier 3: Central Cathedral Sanctum Tower + Flying Buttresses
  box(ivory, 0, 25.0, -3.0, 11.5, 8.2, 10.5, 5);
  pointedArch(gold, glow, 0, 21.6, 2.5, 3.8, 7.8, 1.2, 0.36);
  for (const s of [-1, 1]) {
    // Graceful curved flying buttresses tying upper sanctum to lower wings!
    appendGeom(ivory, buildHairLock(
      [[s * 5.8, 26.2, -2.5], [s * 8.8, 22.8, -1.8], [s * 11.2, 17.5, -1.5]],
      { wStart: 0.75, wMid: 0.65, wEnd: 0.90, thick: 1.8, segs: 8, radial: 6 }
    ));
    appendGeom(ivory, buildHairLock(
      [[s * 9.5, 18.0, -1.5], [s * 13.0, 14.5, -0.8], [s * 16.2, 9.5, 0.0]],
      { wStart: 0.75, wMid: 0.65, wEnd: 0.95, thick: 1.8, segs: 8, radial: 6 }
    ));
  }

  // 9 SOARING CLUSTERED CELESTIAL SPIRES (Exact Panel 2 & 3 fairytale pyramid!)
  // Main towering needle spire (blue-gold roof!)
  spire(ivory, blue, 0, 28.5, -3.0, 3.6, 24.0, 16, 15.5);
  appendGeom(gold, buildLathe([[0.65, 52.0], [0.18, 55.2], [0.04, 57.5]], 12), { offset: [0, 0, -3.0] });
  // Crown pinnacles flanking central spire
  for (const s of [-1, 1]) {
    spire(ivory, gold, s * 5.6, 21.0, 0.8, 1.85, 19.5, 12, 10.5);
    spire(ivory, blue, s * 9.6, 12.0, -0.8, 2.3, 18.5, 12, 9.8);
    spire(ivory, gold, s * 13.5, 12.0, 4.2, 1.65, 14.5, 10, 7.6);
    spire(ivory, blue, s * 19.2, 3.0, 1.2, 2.6, 19.0, 12, 9.5);
  }
  // Tiny front gate turrets with peaked blue roofs
  for (const s of [-1, 1]) {
    spire(ivory, gold, s * 5.2, 3.0, 8.2, 1.25, 12.2, 10, 5.2);
  }

  // Subtle decorative gold crest trim rings at base towers
  const glb = new GLBBuilder();
  const mIvory = glb.addMaterial({ name: 'CitadelIvory', baseColor: lin(0xf4f0e8), roughness: 0.56 });
  const mBlue  = glb.addMaterial({ name: 'CitadelRoof',  baseColor: lin(0x3a70c8), roughness: 0.36, metallic: 0.25 });
  const mGold  = glb.addMaterial({ name: 'CitadelGold',  baseColor: lin(0xecc04e), roughness: 0.24, metallic: 0.88 });
  const mGlow  = glb.addMaterial({ name: 'CitadelGlow',  baseColor: lin(0x9ce2ff), roughness: 0.15, emissive: [0.38, 0.78, 1.0], doubleSided: true });

  const mesh = glb.addMesh('Citadel', [
    glb.addPrimitive(ivory, mIvory),
    glb.addPrimitive(blue,  mBlue),
    glb.addPrimitive(gold,  mGold),
    glb.addPrimitive(glow,  mGlow)
  ]);
  glb.sceneNodes.push(glb.addNode({ name: 'CitadelRoot', mesh }));
  console.log('citadel.glb:', glb.write(`${outDir}/citadel.glb`), 'B');
}

/* ==================== 2. ASTROLABE.GLB (Panel 2 Fountain!) ==================== */
{
  const marble = newGeom(), gold = newGeom(), water = newGeom(), crystal = newGeom();

  // Ornate lathed stepped white-marble circular basin
  appendGeom(marble, buildLathe([
    [0.05, 0.0], [5.8, 0.0], [6.0, 0.35], [5.5, 0.55], [5.4, 0.95], [5.85, 1.18],
    [5.85, 1.42], [5.2, 1.42], [5.1, 0.65], [1.4, 0.65], [1.1, 1.85], [1.6, 2.1], [0.85, 2.3], [0.05, 2.4]
  ], 36));
  // Gold rim molding around basin lip & center pedestal
  appendGeom(gold, buildLathe([[5.92, 1.12], [6.0, 1.3], [5.92, 1.48], [5.16, 1.48], [5.16, 1.34]], 36));
  appendGeom(gold, buildLathe([[1.68, 2.02], [1.74, 2.16], [1.2, 2.28], [0.9, 2.28]], 28));

  // Shimmering cyan water surface inside basin
  appendGeom(water, buildLathe([[0.05, 1.18], [5.18, 1.18], [5.18, 1.24], [0.05, 1.24]], 32));

  // Central floating faceted diamond crystal core (glowing cyan!)
  const addCrystal = (cx, cy, cz, rx, ry, rz) => {
    const g = newGeom();
    const v = [[cx, cy + ry, cz], [cx, cy - ry, cz], [cx + rx, cy, cz], [cx - rx, cy, cz], [cx, cy, cz + rz], [cx, cy, cz - rz]];
    for (const p of v) { g.pos.push(...p); g.nrm.push(0, 1, 0); g.uv.push(0.5, 0.5); }
    for (const t of [[0,4,2],[0,3,4],[1,2,4],[1,4,3],[0,2,5],[0,5,3],[1,5,2],[1,3,5]]) g.idx.push(...t);
    computeSmoothNormals(g);
    appendGeom(crystal, g);
  };
  addCrystal(0, 4.9, 0, 1.15, 2.35, 1.15);

  // 4 smaller glowing cyan corner obelisk crystals perched around basin!
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const x = Math.cos(a) * 5.25, z = Math.sin(a) * 5.25;
    appendGeom(gold, buildLathe([[0.55, 1.35], [0.42, 1.75], [0.58, 1.9], [0.2, 2.0]], 12), { offset: [x, 0, z] });
    addCrystal(x, 2.85, z, 0.42, 1.05, 0.42);
  }

  // 3 thick sculpted golden interlocking gimbal rings framing the crystal!
  const addRing = (radius, tube, rx, ry, rz, cy = 4.9) => {
    const rings = [];
    const major = 36, minor = 10;
    const cxR = Math.cos(rx), sxR = Math.sin(rx), cyR = Math.cos(ry), syR = Math.sin(ry), czR = Math.cos(rz), szR = Math.sin(rz);
    const rot = (x, y, z) => {
      // X -> Y -> Z
      let y1 = y * cxR - z * sxR, z1 = y * sxR + z * cxR, x1 = x;
      let x2 = x1 * cyR + z1 * syR, z2 = -x1 * syR + z1 * cyR, y2 = y1;
      return [x2 * czR - y2 * szR, x2 * szR + y2 * czR + cy, z2];
    };
    for (let i = 0; i < major; i++) {
      const a = (i / major) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const r = [];
      for (let j = 0; j < minor; j++) {
        const b = (j / minor) * Math.PI * 2;
        const px = (radius + tube * Math.cos(b)) * ca;
        const py = (radius + tube * Math.cos(b)) * sa;
        const pz = tube * Math.sin(b);
        r.push(rot(px, py, pz));
      }
      rings.push(r);
    }
    appendGeom(gold, loftRings(rings, { capBottom: false, capTop: false, closeLoop: true }));
  };
  addRing(3.35, 0.19, 0.22, 0.35, 0.15);
  addRing(2.85, 0.17, -0.45, 1.08, 0.55);
  addRing(2.45, 0.14, 1.05, -0.35, -0.42);

  const glb = new GLBBuilder();
  const mesh = glb.addMesh('Astrolabe', [
    glb.addPrimitive(marble,  glb.addMaterial({ name: 'FountainMarble', baseColor: lin(0xf5f2eb), roughness: 0.38 })),
    glb.addPrimitive(gold,    glb.addMaterial({ name: 'FountainGold',   baseColor: lin(0xf0c24d), roughness: 0.18, metallic: 0.92 })),
    glb.addPrimitive(water,   glb.addMaterial({ name: 'FountainWater',  baseColor: lin(0x52c4ff), roughness: 0.08, metallic: 0.15, emissive: [0.16, 0.45, 0.72] })),
    glb.addPrimitive(crystal, glb.addMaterial({ name: 'AstrolabeGlow',  baseColor: lin(0x9eeaff), roughness: 0.12, metallic: 0.25, emissive: [0.32, 0.80, 1.0] }))
  ]);
  glb.sceneNodes.push(glb.addNode({ name: 'AstrolabeRoot', mesh }));
  console.log('astrolabe.glb:', glb.write(`${outDir}/astrolabe.glb`), 'B');
}

/* ==================== 3. FLOATING_ISLAND.GLB (Craggy Cone + Mini Temple!) ==================== */
{
  const rock = newGeom(), grass = newGeom(), ivory = newGeom(), gold = newGeom(), roof = newGeom();

  // Craggy irregular stalactite cone (deterministic faceted noise!)
  const nNoise = (i, r) => 1 + 0.16 * Math.sin(i * 2.7 + r * 1.9) + 0.10 * Math.cos(i * 4.3 - r * 2.4);
  const rockRings = [];
  const levels = [
    [0.4, -7.8], [1.9, -5.8], [3.8, -3.9], [5.8, -2.0], [7.2, -0.5], [7.6, 0.3]
  ];
  for (let l = 0; l < levels.length; l++) {
    const [rad, y] = levels[l];
    const ring = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const rr = rad * nNoise(i, l);
      const yy = y + (l < levels.length - 1 ? 0.35 * Math.sin(i * 3.1 + l) : 0);
      ring.push([Math.cos(a) * rr, yy, Math.sin(a) * rr]);
    }
    rockRings.push(ring);
  }
  appendGeom(rock, loftRings(rockRings));

  // Lush terraced emerald-green cap
  appendGeom(grass, loftRings([
    superellipseRing(7.7, 7.7, 2.1, 20, { y: 0.25 }),
    superellipseRing(7.9, 7.9, 2.1, 20, { y: 0.95 }),
    superellipseRing(6.8, 6.8, 2.1, 20, { y: 1.45 })
  ]));

  // Miniature ivory-and-gold celestial gazebo/temple atop the island!
  box(ivory, 0, 2.8, 0, 4.4, 2.8, 4.4, 6);
  box(gold,  0, 4.3, 0, 4.7, 0.32, 4.7, 6);
  spire(ivory, roof, 0, 4.4, 0, 2.2, 4.8, 12, 3.2);
  for (const [cx, cz] of [[-2.0, -2.0], [2.0, -2.0], [-2.0, 2.0], [2.0, 2.0]]) {
    spire(ivory, gold, cx, 1.4, cz, 0.55, 4.2, 8, 1.8);
  }

  const glb = new GLBBuilder();
  const mesh = glb.addMesh('FloatingIsland', [
    glb.addPrimitive(rock,  glb.addMaterial({ name: 'IslandRock',  baseColor: lin(0x7c746e), roughness: 0.88 })),
    glb.addPrimitive(grass, glb.addMaterial({ name: 'IslandGrass', baseColor: lin(0x569644), roughness: 0.82 })),
    glb.addPrimitive(ivory, glb.addMaterial({ name: 'MiniIvory',   baseColor: lin(0xf4efe6), roughness: 0.50 })),
    glb.addPrimitive(gold,  glb.addMaterial({ name: 'MiniGold',    baseColor: lin(0xebc04c), roughness: 0.22, metallic: 0.88 })),
    glb.addPrimitive(roof,  glb.addMaterial({ name: 'MiniRoof',    baseColor: lin(0x3a70c8), roughness: 0.38 }))
  ]);
  glb.sceneNodes.push(glb.addNode({ name: 'IslandRoot', mesh }));
  console.log('floating_island.glb:', glb.write(`${outDir}/floating_island.glb`), 'B');
}

/* ==================== 4. SIDE_ARCH.GLB (Plaza Colonnade Framing!) ==================== */
{
  const ivory = newGeom(), gold = newGeom(), roof = newGeom();
  // Ornate classical ivory colonnade wall with 3 soaring arches framing left/right plaza edges
  box(ivory, 0, 0.5, 0, 18, 1.0, 3.6, 8);
  box(ivory, 0, 9.2, 0, 18.4, 1.1, 3.8, 8);
  box(gold,  0, 8.6, 0, 18.6, 0.38, 4.0, 8);
  box(gold,  0, 9.9, 0, 18.6, 0.38, 4.0, 8);
  for (const px of [-7.5, -2.5, 2.5, 7.5]) {
    appendGeom(ivory, buildLathe([[0.95, 1.0], [0.78, 1.4], [0.68, 7.8], [0.95, 8.2], [1.05, 8.6]], 14), { offset: [px, 0, 0] });
    appendGeom(gold, buildLathe([[0.86, 1.2], [0.86, 1.45]], 14), { offset: [px, 0, 0] });
    appendGeom(gold, buildLathe([[0.92, 7.9], [0.92, 8.2]], 14), { offset: [px, 0, 0] });
  }
  for (const ax of [-5.0, 0.0, 5.0]) {
    pointedArch(gold, null, ax, 5.0, 0, 3.9, 3.4, 1.8, 0.38);
  }
  // Corner domed pavilion roof
  spire(ivory, roof, -7.5, 9.9, 0, 1.7, 5.2, 12, 3.0);
  spire(ivory, gold,  7.5, 9.9, 0, 1.4, 4.4, 10, 2.4);

  const glb = new GLBBuilder();
  const mesh = glb.addMesh('SideArch', [
    glb.addPrimitive(ivory, glb.addMaterial({ name: 'ArchIvory', baseColor: lin(0xf3efe6), roughness: 0.52 })),
    glb.addPrimitive(gold,  glb.addMaterial({ name: 'ArchGold',  baseColor: lin(0xecc04e), roughness: 0.24, metallic: 0.88 })),
    glb.addPrimitive(roof,  glb.addMaterial({ name: 'ArchRoof',  baseColor: lin(0x3a70c8), roughness: 0.38 }))
  ]);
  glb.sceneNodes.push(glb.addNode({ name: 'SideArchRoot', mesh }));
  console.log('side_arch.glb:', glb.write(`${outDir}/side_arch.glb`), 'B');
}
