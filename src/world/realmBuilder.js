/**
 * ELYSIUM — Max-Detail PBR Realm Builder (All 7 Realms)
 * Every floor, monolith, tree, coral, ice spire, obelisk, lava sea, rune circle,
 * and return gate uses crisp seamless 512x512 procedural PBR maps + normal/roughness/emissive.
 */
import * as THREE from 'three';
import { createFairySwarm } from './fairies.js';
import { loadTex, makePbrSet } from '../core/textures.js';
import {
  getGoldTrimPbr,
  getBarkPbr,
  getVerdantFloorPbr,
  getInfernalBasaltPbr,
  getLavaSeaPbr,
  getFrozenIcePbr,
  getAbyssalSeabedPbr,
  getCoralPbr,
  getSandstonePbr,
  getStormSlatePbr,
  getVoidObsidianPbr,
  getCrystalEnemyPbr,
  getRuneRingTex
} from '../core/proceduralPbr.js';

function pbrMat(set, opts = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0xffffff,
    map: set.map,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(opts.normalScale ?? 1.0, opts.normalScale ?? 1.0),
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.05
  });
  if (set.roughnessMap) m.roughnessMap = set.roughnessMap;
  if (set.emissiveMap && opts.emissive) {
    m.emissive = new THREE.Color(opts.emissive);
    m.emissiveMap = set.emissiveMap;
    m.emissiveIntensity = opts.emissiveIntensity ?? 1.35;
  }
  if (opts.transparent) {
    m.transparent = true;
    m.opacity = opts.opacity ?? 0.9;
  }
  return m;
}

function makeRuneOverlay(radius, hexColor) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: getRuneRingTex(hexColor),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.045;
  return m;
}

function makeReturnGate(colorHex, goldHex) {
  const g = new THREE.Group();
  const goldPbr = getGoldTrimPbr(3, 1);
  const trim = pbrMat(goldPbr, { color: goldHex, roughness: 0.28, metalness: 0.86, normalScale: 0.6 });
  const pane = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.17, 12, 28, Math.PI), trim);
  arch.position.y = 2.3;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.2, 26, 0, Math.PI), pane);
  disc.position.y = 2.3;
  const ring = makeRuneOverlay(2.55, '#' + new THREE.Color(colorHex).getHexString());
  ring.position.y = 0.055;
  g.add(arch, disc, ring);
  g.userData.ring = ring;
  return g;
}

// 1. VERDANT REALM (Crystal of Life)
export function buildVerdantRealm(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  const floorMat = pbrMat(getVerdantFloorPbr(8, 8), { roughness: 0.78, normalScale: 1.15 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(29, 56), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const stoneMat = makePbrSet('castle_ivory', { repeatX: 3, repeatY: 3, roughness: 0.62, normalScale: 0.9, color: 0xd2dec2 });
  const centerDisc = new THREE.Mesh(new THREE.CircleGeometry(10.5, 40), stoneMat);
  centerDisc.rotation.x = -Math.PI / 2;
  centerDisc.position.y = 0.025;
  centerDisc.receiveShadow = true;
  root.add(centerDisc);

  const lifeRune = makeRuneOverlay(10.8, '#66ff9e');
  root.add(lifeRune);

  const trunkMat = pbrMat(getBarkPbr(2, 3), { roughness: 0.92, normalScale: 1.25 });
  const leafMat = makePbrSet('foliage_lush', { repeatX: 2, repeatY: 2, roughness: 0.78, normalScale: 1.05, color: 0x9ef0a2 });
  const glowLeafMat = makePbrSet('foliage_lush', { repeatX: 2, repeatY: 2, roughness: 0.72, normalScale: 0.95, color: 0xbaffb0 });
  glowLeafMat.emissive = new THREE.Color(0x1b7a38);
  glowLeafMat.emissiveIntensity = 0.32;

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.16;
    const tx = Math.cos(a) * (21.8 + (i % 2) * 1.4);
    const tz = Math.sin(a) * (21.8 + (i % 2) * 1.4);
    if (tz > 14 && Math.abs(tx) < 6) continue;
    const t = new THREE.Group();
    t.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.02, 5.2, 10), trunkMat);
    trunk.position.y = 2.6; trunk.castShadow = true;
    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 2), i % 2 === 0 ? leafMat : glowLeafMat);
    crown1.position.y = 6.2; crown1.castShadow = true;
    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 2), glowLeafMat);
    crown2.position.set(1.2, 7.6, -0.8);
    t.add(trunk, crown1, crown2);
    root.add(t);
    colliders.push({ x: tx, z: tz, r: 1.5 });
  }

  const cryPbr = getCrystalEnemyPbr();
  const gemMat = pbrMat(cryPbr, { color: 0x62f290, emissive: 0x22e068, emissiveIntensity: 1.25, roughness: 0.18, metalness: 0.3 });
  const pillarMat = makePbrSet('castle_ivory', { repeatX: 1, repeatY: 3, roughness: 0.65, normalScale: 1.0, color: 0xc2d4b8 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(a) * 13.5, pz = Math.sin(a) * 13.5;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.88, 6.2, 10), pillarMat);
    col.position.set(px, 3.1, pz); col.castShadow = true;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), gemMat);
    gem.position.set(px, 6.8, pz);
    root.add(col, gem);
    colliders.push({ x: px, z: pz, r: 1.1 });
  }

  const capMat = new THREE.MeshStandardMaterial({ color: 0x56f0b0, emissive: 0x1aa878, emissiveIntensity: 0.85, roughness: 0.45 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mx = Math.cos(a) * 11.4, mz = Math.sin(a) * 11.4;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.7, 8), stoneMat);
    stem.position.set(mx, 0.35, mz);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.42, 10), capMat);
    cap.position.set(mx, 0.78, mz);
    root.add(stem, cap);
  }

  const fairies = createFairySwarm(root, [
    { x: 0, y: 3.2, z: -2, rx: 6.2, rz: 4.5, ry: 0.65, color: 0x70ff9c, scale: 1.0, speed: 0.65 },
    { x: -6, y: 2.8, z: 4, rx: 2.5, rz: 2.0, ry: 0.45, color: 0xb0ffda, scale: 0.9, speed: 0.9 },
    { x: 6, y: 3.4, z: -4, rx: 2.8, rz: 2.2, ry: 0.45, color: 0xffe88c, scale: 0.9, speed: 0.82 },
    { x: 0, y: 3.0, z: 14, rx: 3.0, rz: 1.4, ry: 0.4, color: 0x9cf2ff, scale: 0.92, speed: 1.0 }
  ], fx.glowHalo);

  const returnGate = makeReturnGate(0x74ffaa, 0xffe080);
  returnGate.position.set(0, 0, 18.2);
  root.add(returnGate);

  return {
    id: 'verdant', name: 'Verdant Realm', root, colliders, returnGatePos: { x: 0, z: 18.2 },
    skyConfig: { fogColor: 0x8fd6a8, fogNear: 36, fogFar: 140, hemiSky: 0xd4ffe0, hemiGround: 0x2c5634, hemiInt: 1.02, sunColor: 0xfff5d4, sunInt: 1.75, exposure: 0.96 },
    setVisible: (v) => { root.visible = v; },
    update(dt) {
      if (!root.visible) return;
      fairies.update(dt);
      lifeRune.rotation.z += dt * 0.08;
      returnGate.userData.ring.rotation.z += dt * 0.4;
    }
  };
}

// 2. INFERNAL REALM (Crystal of Flame)
export function buildInfernalRealm(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  const lavaPbr = getLavaSeaPbr(6, 6);
  const lavaMat = new THREE.MeshBasicMaterial({ map: lavaPbr.map, color: 0xffffff });
  const lava = new THREE.Mesh(new THREE.CircleGeometry(48, 56), lavaMat);
  lava.rotation.x = -Math.PI / 2;
  lava.position.y = -0.35;
  root.add(lava);

  const basaltMat = pbrMat(getInfernalBasaltPbr(6, 6), { roughness: 0.72, metalness: 0.16, normalScale: 1.35, emissive: 0xff5a18, emissiveIntensity: 1.85 });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(24.5, 26.2, 0.7, 48), basaltMat);
  floor.position.y = -0.3; floor.receiveShadow = true;
  root.add(floor);

  const flameRune = makeRuneOverlay(10.6, '#ff7828');
  root.add(flameRune);

  const obsMat = makePbrSet('island_rock', { repeatX: 2, repeatY: 4, roughness: 0.65, metalness: 0.35, normalScale: 1.4, color: 0x3b2a2e });
  const emberMat = pbrMat(getCrystalEnemyPbr(), { color: 0xff8c28, emissive: 0xff4010, emissiveIntensity: 1.65, roughness: 0.22 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rx = Math.cos(a) * 20.5, rz = Math.sin(a) * 20.5;
    if (rz > 14 && Math.abs(rx) < 6) continue;
    const h = 10 + (i % 3) * 3.5;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.85, h, 6), obsMat);
    spire.position.set(rx, h / 2, rz); spire.castShadow = true;
    root.add(spire);
    colliders.push({ x: rx, z: rz, r: 1.8 });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(a) * 13.5, bz = Math.sin(a) * 13.5;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 2.2, 8), obsMat);
    base.position.set(bx, 1.1, bz);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), emberMat);
    orb.position.set(bx, 2.9, bz);
    root.add(base, orb);
    colliders.push({ x: bx, z: bz, r: 1.2 });
  }

  const infernalLight = new THREE.PointLight(0xff6228, 7.6, 48, 1.1);
  infernalLight.position.set(0, 6.5, -2);
  root.add(infernalLight);

  const embers = createFairySwarm(root, [
    { x: 0, y: 3.4, z: -2, rx: 7.5, rz: 5.5, ry: 0.9, color: 0xff7828, wingColor: 0xffc864, scale: 0.85, speed: 0.88 },
    { x: -7, y: 2.5, z: 3, rx: 3.0, rz: 2.5, ry: 0.65, color: 0xffa838, wingColor: 0xffd27a, scale: 0.72, speed: 1.1 },
    { x: 7, y: 3.0, z: -5, rx: 3.0, rz: 2.4, ry: 0.7, color: 0xff4c24, wingColor: 0xffa452, scale: 0.75, speed: 1.0 }
  ], fx.glowHalo);

  const returnGate = makeReturnGate(0xffaa52, 0xe89838);
  returnGate.position.set(0, 0, 18.2);
  root.add(returnGate);

  let t = 0;
  return {
    id: 'infernal', name: 'Infernal Realm', root, colliders, returnGatePos: { x: 0, z: 18.2 },
    skyConfig: { fogColor: 0x5c1814, fogNear: 28, fogFar: 124, hemiSky: 0xff8c58, hemiGround: 0x3b120e, hemiInt: 1.05, sunColor: 0xff8844, sunInt: 1.82, exposure: 0.94 },
    setVisible: (v) => { root.visible = v; },
    update(dt) {
      if (!root.visible) return;
      t += dt;
      lavaPbr.map.offset.x += dt * 0.035;
      lavaPbr.map.offset.y += dt * 0.022;
      infernalLight.intensity = 7.2 + Math.sin(t * 7.5) * 1.4;
      embers.update(dt);
      flameRune.rotation.z -= dt * 0.1;
      returnGate.userData.ring.rotation.z += dt * 0.45;
    }
  };
}

// 3. FROZEN REALM (Crystal of Frost)
export function buildFrozenRealm(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  const icePbr = getFrozenIcePbr(6, 6);
  const floorMat = pbrMat(icePbr, { roughness: 0.28, metalness: 0.24, normalScale: 1.15 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(29, 56), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  root.add(floor);

  const frostDiscMat = makePbrSet('marble_plaza', { repeatX: 4, repeatY: 4, roughness: 0.3, metalness: 0.15, normalScale: 0.85, color: 0xdff6ff });
  const frostDisc = new THREE.Mesh(new THREE.CircleGeometry(10.5, 40), frostDiscMat);
  frostDisc.rotation.x = -Math.PI / 2; frostDisc.position.y = 0.025; frostDisc.receiveShadow = true;
  root.add(frostDisc);

  const frostRune = makeRuneOverlay(10.8, '#72efff');
  root.add(frostRune);

  const spireMat = pbrMat(getFrozenIcePbr(2, 4), {
    color: 0xa0eeff, emissive: 0x166894, emissiveIntensity: 0.48, roughness: 0.16, metalness: 0.25, normalScale: 1.35, transparent: true, opacity: 0.9
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.1;
    const tx = Math.cos(a) * 21.5, tz = Math.sin(a) * 21.5;
    if (tz > 14 && Math.abs(tx) < 6) continue;
    const h = 8.5 + (i % 3) * 3.6;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.75, h, 6), spireMat);
    spire.position.set(tx, h / 2, tz); spire.rotation.y = i * 0.6; spire.castShadow = true;
    root.add(spire);
    colliders.push({ x: tx, z: tz, r: 1.6 });
  }

  const gemMat = pbrMat(getCrystalEnemyPbr(), { color: 0x9cf4ff, emissive: 0x22c8f8, emissiveIntensity: 1.4, roughness: 0.16 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(a) * 13.5, pz = Math.sin(a) * 13.5;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.82, 5.8, 8), frostDiscMat);
    col.position.set(px, 2.9, pz); col.castShadow = true;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), gemMat);
    gem.position.set(px, 6.5, pz);
    root.add(col, gem);
    colliders.push({ x: px, z: pz, r: 1.1 });
  }

  const auroraLight = new THREE.PointLight(0x6ee8ff, 5.6, 48, 1.2);
  auroraLight.position.set(0, 8.5, -2);
  root.add(auroraLight);

  const wisps = createFairySwarm(root, [
    { x: 0, y: 3.8, z: -2, rx: 7.0, rz: 4.8, ry: 0.7, color: 0xa4f4ff, scale: 0.9, speed: 0.58 },
    { x: -6, y: 2.8, z: 4, rx: 2.6, rz: 2.2, ry: 0.5, color: 0xdcfaff, scale: 0.8, speed: 0.78 },
    { x: 6, y: 3.2, z: -4, rx: 2.8, rz: 2.4, ry: 0.5, color: 0x6ce0ff, scale: 0.85, speed: 0.72 }
  ], fx.glowHalo);

  const returnGate = makeReturnGate(0x88efff, 0xd8ecff);
  returnGate.position.set(0, 0, 18.2);
  root.add(returnGate);

  return {
    id: 'frozen', name: 'Frozen Realm', root, colliders, returnGatePos: { x: 0, z: 18.2 },
    skyConfig: { fogColor: 0x9cd6f0, fogNear: 36, fogFar: 142, hemiSky: 0xdcf6ff, hemiGround: 0x4b7496, hemiInt: 1.08, sunColor: 0xeef8ff, sunInt: 1.75, exposure: 0.96 },
    setVisible: (v) => { root.visible = v; },
    update(dt) {
      if (!root.visible) return;
      wisps.update(dt);
      frostRune.rotation.z += dt * 0.08;
      returnGate.userData.ring.rotation.z += dt * 0.4;
    }
  };
}

// 4. ABYSSAL REALM (Crystal of Depths)
export function buildAbyssalRealm(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  const seabedPbr = getAbyssalSeabedPbr(7, 7);
  const floorMat = pbrMat(seabedPbr, { roughness: 0.58, metalness: 0.22, normalScale: 1.25, emissive: 0x2ca8ff, emissiveIntensity: 1.4 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(29, 56), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  root.add(floor);

  const centerMat = makePbrSet('marble_plaza', { repeatX: 4, repeatY: 4, roughness: 0.42, metalness: 0.25, normalScale: 0.95, color: 0x3b78b8 });
  const centerDisc = new THREE.Mesh(new THREE.CircleGeometry(10.5, 40), centerMat);
  centerDisc.rotation.x = -Math.PI / 2; centerDisc.position.y = 0.025;
  root.add(centerDisc);

  const tideRune = makeRuneOverlay(10.8, '#4cc4ff');
  root.add(tideRune);

  const coralMat = pbrMat(getCoralPbr(2, 3), { emissive: 0x0c44a8, emissiveIntensity: 0.65, roughness: 0.48, normalScale: 1.25 });
  const pearlMat = pbrMat(getCrystalEnemyPbr(), { color: 0x80f4ff, emissive: 0x1ea4ff, emissiveIntensity: 1.4, roughness: 0.14, metalness: 0.35 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const tx = Math.cos(a) * 20.8, tz = Math.sin(a) * 20.8;
    if (tz > 14 && Math.abs(tx) < 6) continue;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 6.2 + (i % 2) * 2, 10), coralMat);
    trunk.position.set(tx, 3.1, tz);
    const fan = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), coralMat);
    fan.position.set(tx, 6.6 + (i % 2) * 1.4, tz);
    fan.scale.set(1.3, 0.75, 0.75);
    root.add(trunk, fan);
    colliders.push({ x: tx, z: tz, r: 1.4 });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(a) * 13.5, pz = Math.sin(a) * 13.5;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 5.2, 10), coralMat);
    col.position.set(px, 2.6, pz);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 16), pearlMat);
    pearl.position.set(px, 5.9, pz);
    root.add(col, pearl);
    colliders.push({ x: px, z: pz, r: 1.15 });
  }

  const deepLight = new THREE.PointLight(0x3ca0ff, 7.2, 52, 1.1);
  deepLight.position.set(0, 7.5, -2);
  root.add(deepLight);

  const motes = createFairySwarm(root, [
    { x: 0, y: 3.5, z: -2, rx: 7.4, rz: 5.0, ry: 0.75, color: 0x56c8ff, wingColor: 0xa4f4ff, scale: 0.9, speed: 0.56 },
    { x: -6.5, y: 2.9, z: 3, rx: 2.6, rz: 2.0, ry: 0.55, color: 0x3b8eff, wingColor: 0x98e0ff, scale: 0.85, speed: 0.7 },
    { x: 6.5, y: 3.6, z: -4, rx: 2.5, rz: 2.2, ry: 0.6, color: 0x62f2ff, wingColor: 0xc2ffff, scale: 0.88, speed: 0.66 }
  ], fx.glowHalo);

  const returnGate = makeReturnGate(0x4ea8ff, 0x7cb8e8);
  returnGate.position.set(0, 0, 18.2);
  root.add(returnGate);

  return {
    id: 'abyssal', name: 'Abyssal Realm', root, colliders, returnGatePos: { x: 0, z: 18.2 },
    skyConfig: { fogColor: 0x0c2448, fogNear: 28, fogFar: 124, hemiSky: 0x58a8ff, hemiGround: 0x0b1830, hemiInt: 1.2, sunColor: 0x7cd4ff, sunInt: 1.72, exposure: 1.0 },
    setVisible: (v) => { root.visible = v; },
    update(dt) {
      if (!root.visible) return;
      seabedPbr.emissiveMap.offset.x += dt * 0.025;
      seabedPbr.emissiveMap.offset.y -= dt * 0.018;
      motes.update(dt);
      tideRune.rotation.z += dt * 0.09;
      returnGate.userData.ring.rotation.z += dt * 0.4;
    }
  };
}

// 5. FORGOTTEN REALM (Crystal of Earth)
export function buildForgottenRealm(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  const sandPbr = getSandstonePbr(8, 8);
  const sandMat = pbrMat(sandPbr, { roughness: 0.88, normalScale: 1.25 });
  const sandFloor = new THREE.Mesh(new THREE.CircleGeometry(30, 56), sandMat);
  sandFloor.rotation.x = -Math.PI / 2; sandFloor.receiveShadow = true;
  root.add(sandFloor);

  const blockMat = pbrMat(getSandstonePbr(3, 3), { color: 0xe6c88a, roughness: 0.72, normalScale: 1.35 });
  const centerDisc = new THREE.Mesh(new THREE.CircleGeometry(10.5, 40), blockMat);
  centerDisc.rotation.x = -Math.PI / 2; centerDisc.position.y = 0.028;
  root.add(centerDisc);

  const earthRune = makeRuneOverlay(10.8, '#ffcf58');
  root.add(earthRune);

  const goldPbr = getGoldTrimPbr(2, 2);
  const runeMat = pbrMat(goldPbr, { color: 0xffd264, emissive: 0xc47e14, emissiveIntensity: 0.9, roughness: 0.28, metalness: 0.85 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tx = Math.cos(a) * 20.6, tz = Math.sin(a) * 20.6;
    if (tz > 14 && Math.abs(tx) < 6) continue;
    const h = 7.5 + (i % 3) * 2.8;
    const obelisk = new THREE.Mesh(new THREE.BoxGeometry(2.1, h, 2.1), blockMat);
    obelisk.position.set(tx, h / 2, tz); obelisk.rotation.y = a; obelisk.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.85, 4), runeMat);
    cap.position.set(tx, h + 0.92, tz); cap.rotation.y = a + Math.PI / 4;
    root.add(obelisk, cap);
    colliders.push({ x: tx, z: tz, r: 1.65 });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(a) * 13.5, pz = Math.sin(a) * 13.5;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.8, 1.5), blockMat);
    base.position.set(px, 2.4, pz);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), runeMat);
    gem.position.set(px, 5.5, pz);
    root.add(base, gem);
    colliders.push({ x: px, z: pz, r: 1.2 });
  }

  const sandMotes = createFairySwarm(root, [
    { x: 0, y: 3.1, z: -2, rx: 7.2, rz: 4.8, ry: 0.65, color: 0xffe084, scale: 0.86, speed: 0.62 },
    { x: -6, y: 2.5, z: 3, rx: 2.6, rz: 2.2, ry: 0.5, color: 0xf0c258, scale: 0.78, speed: 0.85 },
    { x: 6, y: 2.9, z: -4, rx: 2.5, rz: 2.4, ry: 0.55, color: 0xffd272, scale: 0.82, speed: 0.76 }
  ], fx.glowHalo);

  const returnGate = makeReturnGate(0xf5c852, 0xe8b84c);
  returnGate.position.set(0, 0, 18.2);
  root.add(returnGate);

  return {
    id: 'forgotten', name: 'Forgotten Realm', root, colliders, returnGatePos: { x: 0, z: 18.2 },
    skyConfig: { fogColor: 0xdcb97a, fogNear: 36, fogFar: 138, hemiSky: 0xffe8ba, hemiGround: 0x6b4b24, hemiInt: 1.05, sunColor: 0xffe6a8, sunInt: 1.9, exposure: 0.94 },
    setVisible: (v) => { root.visible = v; },
    update(dt) {
      if (!root.visible) return;
      sandMotes.update(dt);
      earthRune.rotation.z -= dt * 0.06;
      returnGate.userData.ring.rotation.z += dt * 0.4;
    }
  };
}

// 6. STORM REALM (Crystal of Storms)
export function buildStormRealm(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  const slateMat = pbrMat(getStormSlatePbr(6, 6), { roughness: 0.58, metalness: 0.3, normalScale: 1.35, emissive: 0xb068ff, emissiveIntensity: 1.55 });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(24.5, 22.0, 1.4, 48), slateMat);
  floor.position.y = -0.7; floor.receiveShadow = true;
  root.add(floor);

  const stormRune = makeRuneOverlay(10.8, '#cc8eff');
  root.add(stormRune);

  const pylonMat = makePbrSet('island_rock', { repeatX: 1, repeatY: 3, roughness: 0.44, metalness: 0.65, normalScale: 1.2, color: 0x423862 });
  const boltMat = pbrMat(getCrystalEnemyPbr(), { color: 0xd8a8ff, emissive: 0x9842ff, emissiveIntensity: 1.75, roughness: 0.18 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tx = Math.cos(a) * 20.0, tz = Math.sin(a) * 20.0;
    if (tz > 14 && Math.abs(tx) < 6) continue;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.98, 9.5, 8), pylonMat);
    p.position.set(tx, 4.75, tz); p.castShadow = true;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.15, 10, 22), boltMat);
    coil.position.set(tx, 8.6, tz); coil.rotation.x = Math.PI / 2;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), boltMat);
    orb.position.set(tx, 10.1, tz);
    root.add(p, coil, orb);
    colliders.push({ x: tx, z: tz, r: 1.3 });
  }

  const stormLight = new THREE.PointLight(0xb87aff, 6.8, 56, 1.1);
  stormLight.position.set(0, 9.5, -2);
  root.add(stormLight);

  const sparks = createFairySwarm(root, [
    { x: 0, y: 3.6, z: -2, rx: 7.4, rz: 5.0, ry: 0.85, color: 0xd4a0ff, wingColor: 0xffe4ff, scale: 0.88, speed: 1.05 },
    { x: -6.5, y: 3.0, z: 3, rx: 2.8, rz: 2.2, ry: 0.7, color: 0xa474ff, wingColor: 0xe6d4ff, scale: 0.82, speed: 1.2 },
    { x: 6.5, y: 3.4, z: -4, rx: 2.8, rz: 2.2, ry: 0.75, color: 0xe2bcff, wingColor: 0xffffff, scale: 0.84, speed: 1.12 }
  ], fx.glowHalo);

  const returnGate = makeReturnGate(0xc48aff, 0xa878e8);
  returnGate.position.set(0, 0, 18.2);
  root.add(returnGate);

  let t = 0;
  return {
    id: 'storm', name: 'Storm Realm', root, colliders, returnGatePos: { x: 0, z: 18.2 },
    skyConfig: { fogColor: 0x3b2c5c, fogNear: 28, fogFar: 132, hemiSky: 0xc298ff, hemiGround: 0x221a38, hemiInt: 1.12, sunColor: 0xdcc0ff, sunInt: 1.78, exposure: 0.96 },
    setVisible: (v) => { root.visible = v; },
    update(dt) {
      if (!root.visible) return;
      t += dt;
      const flash = Math.sin(t * 1.9) * Math.sin(t * 6.3) > 0.92 ? 13.5 : 6.2;
      stormLight.intensity = flash + Math.sin(t * 5.0) * 0.8;
      sparks.update(dt);
      stormRune.rotation.z += dt * 0.14;
      returnGate.userData.ring.rotation.z += dt * 0.5;
    }
  };
}

// 7. CORRUPTED REALM (Crystal of Eternity — Final Boss Arena!)
export function buildCorruptedRealm(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  const voidFloorMat = pbrMat(getVoidObsidianPbr(6, 6), { roughness: 0.25, metalness: 0.58, normalScale: 1.3, emissive: 0xffffff, emissiveIntensity: 1.35 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(29.5, 56), voidFloorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  root.add(floor);

  const innerMat = pbrMat(getVoidObsidianPbr(3, 3), { color: 0x523c7a, roughness: 0.3, metalness: 0.55, normalScale: 1.15, emissive: 0xffe4a0, emissiveIntensity: 0.85 });
  const innerDisc = new THREE.Mesh(new THREE.CircleGeometry(10.8, 44), innerMat);
  innerDisc.rotation.x = -Math.PI / 2; innerDisc.position.y = 0.025;
  root.add(innerDisc);

  const eternityRune = makeRuneOverlay(11.1, '#fff0a8');
  root.add(eternityRune);

  const monoMat = makePbrSet('castle_ivory', { repeatX: 1, repeatY: 4, roughness: 0.42, metalness: 0.22, normalScale: 1.0, color: 0xebe6d6 });
  const voidMat = pbrMat(getCrystalEnemyPbr(), { color: 0x26123e, emissive: 0x8028d8, emissiveIntensity: 1.1, roughness: 0.25, metalness: 0.65 });
  const goldMat = pbrMat(getGoldTrimPbr(3, 1), { color: 0xfff0a8, emissive: 0xd4a428, emissiveIntensity: 1.05, roughness: 0.22, metalness: 0.88 });

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tx = Math.cos(a) * 20.8, tz = Math.sin(a) * 20.8;
    if (tz > 14 && Math.abs(tx) < 6) continue;
    const h = 8.5 + (i % 2) * 4.0;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.75, h, 1.75), i % 2 === 0 ? monoMat : voidMat);
    m.position.set(tx, h / 2, tz); m.rotation.y = a; m.castShadow = true;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), goldMat);
    shard.position.set(tx, h + 1.4, tz);
    root.add(m, shard);
    colliders.push({ x: tx, z: tz, r: 1.5 });
  }

  const eclipseGroup = new THREE.Group();
  eclipseGroup.position.set(0, 7.6, -15.2);
  const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.28, 16, 64), goldMat);
  const innerVoid = new THREE.Mesh(new THREE.CircleGeometry(5.6, 48), new THREE.MeshBasicMaterial({ color: 0x090414 }));
  const tiltHalo = new THREE.Mesh(new THREE.TorusGeometry(7.9, 0.16, 12, 64), voidMat);
  tiltHalo.rotation.x = Math.PI * 0.36;
  eclipseGroup.add(innerVoid, outerHalo, tiltHalo);
  root.add(eclipseGroup);

  const voidLight = new THREE.PointLight(0xe8d0ff, 6.8, 58, 1.05);
  voidLight.position.set(0, 9.0, -3);
  root.add(voidLight);

  const motes = createFairySwarm(root, [
    { x: 0, y: 3.8, z: -2, rx: 7.8, rz: 5.5, ry: 0.9, color: 0xfff3ba, wingColor: 0xd09cff, scale: 1.0, speed: 0.72 },
    { x: -6.8, y: 3.2, z: 3, rx: 2.8, rz: 2.4, ry: 0.75, color: 0xc888ff, wingColor: 0xfff2c2, scale: 0.9, speed: 0.85 },
    { x: 6.8, y: 3.5, z: -4, rx: 2.8, rz: 2.2, ry: 0.7, color: 0xffe694, wingColor: 0xffffff, scale: 0.92, speed: 0.8 }
  ], fx.glowHalo);

  const returnGate = makeReturnGate(0xfff0a8, 0xa878e8);
  returnGate.position.set(0, 0, 18.2);
  root.add(returnGate);

  return {
    id: 'corrupted', name: 'Corrupted Realm', root, colliders, returnGatePos: { x: 0, z: 18.2 },
    skyConfig: { fogColor: 0x201436, fogNear: 28, fogFar: 138, hemiSky: 0xd4c0ff, hemiGround: 0x160c28, hemiInt: 1.12, sunColor: 0xfff0c8, sunInt: 1.8, exposure: 0.98 },
    setVisible: (v) => { root.visible = v; },
    update(dt) {
      if (!root.visible) return;
      outerHalo.rotation.z += dt * 0.22;
      tiltHalo.rotation.z -= dt * 0.34;
      eternityRune.rotation.z += dt * 0.08;
      motes.update(dt);
      returnGate.userData.ring.rotation.z += dt * 0.45;
    }
  };
}
