/**
 * ELYSIUM — Phase 6 Playable Realms: Verdant (Life) & Infernal (Flame)
 * Built cleanly in Three.js following ART_BIBLE.md chunky stylized bevelled proportions
 * & mobile-safe draw budgets (zero heavy extra GLB downloads).
 */
import * as THREE from 'three';
import { createFairySwarm } from './fairies.js';

function makeReturnGate(colorHex, goldHex) {
  const g = new THREE.Group();
  const trim = new THREE.MeshStandardMaterial({ color: goldHex, roughness: 0.28, metalness: 0.8 });
  const pane = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.16, 10, 24, Math.PI), trim);
  arch.position.y = 2.3;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.2, 22, 0, Math.PI), pane);
  disc.position.y = 2.3;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.0, 2.5, 28),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(arch, disc, ring);
  g.userData.ring = ring;
  return g;
}

export function buildVerdantRealm(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  // Lush moss stone arena floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(29, 48),
    new THREE.MeshStandardMaterial({ color: 0x3b7a42, roughness: 0.86, metalness: 0.02 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Ancient mossy rune center ring
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb8c2ac, roughness: 0.72 });
  const centerDisc = new THREE.Mesh(new THREE.CircleGeometry(10.5, 32), stoneMat);
  centerDisc.rotation.x = -Math.PI / 2;
  centerDisc.position.y = 0.02;
  centerDisc.receiveShadow = true;
  root.add(centerDisc);

  const lifeRing = new THREE.Mesh(
    new THREE.RingGeometry(10.2, 10.65, 36),
    new THREE.MeshBasicMaterial({ color: 0x62f290, side: THREE.DoubleSide })
  );
  lifeRing.rotation.x = -Math.PI / 2;
  lifeRing.position.y = 0.035;
  root.add(lifeRing);

  // Stylized Giant Emerald Trees around outer ring
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.88 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ca84a, roughness: 0.78 });
  const glowLeafMat = new THREE.MeshStandardMaterial({ color: 0x70e87c, emissive: 0x1a7838, emissiveIntensity: 0.45, roughness: 0.72 });
  const trees = 10;
  for (let i = 0; i < trees; i++) {
    const a = (i / trees) * Math.PI * 2 + 0.16;
    if (Math.abs(Math.sin(a) - 1) < 0.1 && Math.abs(Math.cos(a)) < 0.35) continue; // keep south portal clear
    const r = 21.8 + (i % 2) * 1.4;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (tz > 14 && Math.abs(tx) < 6) continue;
    const t = new THREE.Group();
    t.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.98, 5.2, 8), trunkMat);
    trunk.position.y = 2.6;
    trunk.castShadow = true;
    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), i % 2 === 0 ? leafMat : glowLeafMat);
    crown1.position.y = 6.2;
    crown1.castShadow = true;
    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), glowLeafMat);
    crown2.position.set(1.2, 7.6, -0.8);
    t.add(trunk, crown1, crown2);
    root.add(t);
    colliders.push({ x: tx, z: tz, r: 1.5 });
  }

  // Ancient Mossy Pillars framing boss arena
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xa4b39a, roughness: 0.7 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(a) * 13.5;
    const pz = Math.sin(a) * 13.5;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 6.2, 8), pillarMat);
    col.position.set(px, 3.1, pz);
    col.castShadow = true;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: 0x62f290, emissive: 0x1ea84c, emissiveIntensity: 1.1 })
    );
    gem.position.set(px, 6.8, pz);
    root.add(col, gem);
    colliders.push({ x: px, z: pz, r: 1.1 });
  }

  // Lush glowing mushrooms & pollen fairies
  const capMat = new THREE.MeshStandardMaterial({ color: 0x56f0b0, emissive: 0x1aa878, emissiveIntensity: 0.8 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mx = Math.cos(a) * 11.4;
    const mz = Math.sin(a) * 11.4;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.7, 6), stoneMat);
    stem.position.set(mx, 0.35, mz);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.4, 8), capMat);
    cap.position.set(mx, 0.78, mz);
    root.add(stem, cap);
  }

  const fairies = createFairySwarm(root, [
    { x: 0, y: 3.2, z: -2, rx: 6.2, rz: 4.5, ry: 0.65, color: 0x70ff9c, scale: 1.0, speed: 0.65 },
    { x: -6, y: 2.8, z: 4, rx: 2.5, rz: 2.0, ry: 0.45, color: 0xb0ffda, scale: 0.9, speed: 0.9 },
    { x: 6, y: 3.4, z: -4, rx: 2.8, rz: 2.2, ry: 0.45, color: 0xffe88c, scale: 0.9, speed: 0.82 },
    { x: 0, y: 3.0, z: 14, rx: 3.0, rz: 1.4, ry: 0.4, color: 0x9cf2ff, scale: 0.92, speed: 1.0 }
  ], fx.glowHalo);

  // Return Portal at South Spawn (z = 18.2)
  const returnGate = makeReturnGate(0x74ffaa, 0xe8c45c);
  returnGate.position.set(0, 0, 18.2);
  root.add(returnGate);

  return {
    id: 'verdant',
    name: 'Verdant Realm',
    root,
    colliders,
    returnGatePos: { x: 0, z: 18.2 },
    skyConfig: {
      fogColor: 0x8fd6a8,
      fogNear: 34,
      fogFar: 135,
      hemiSky: 0xd4ffe0,
      hemiGround: 0x2c5634,
      hemiInt: 0.95,
      sunColor: 0xfff5d4,
      sunInt: 1.65,
      exposure: 0.95
    },
    setVisible: (v) => { root.visible = v; },
    update(dt) {
      if (!root.visible) return;
      fairies.update(dt);
      returnGate.userData.ring.rotation.z += dt * 0.8;
    }
  };
}

export function buildInfernalRealm(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  // Glowing Molten Magma Sea beneath the Obsidian Citadel Arena
  const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff4c18 });
  const lava = new THREE.Mesh(new THREE.CircleGeometry(46, 48), lavaMat);
  lava.rotation.x = -Math.PI / 2;
  lava.position.y = -0.35;
  root.add(lava);

  // Charred Basalt Arena Platform
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(24.5, 26.2, 0.7, 36),
    new THREE.MeshStandardMaterial({ color: 0x2c2224, roughness: 0.78, metalness: 0.14 })
  );
  floor.position.y = -0.3;
  floor.receiveShadow = true;
  root.add(floor);

  // Cracked Lava Rune Ring around Boss Center
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff6e28, side: THREE.DoubleSide });
  const flameRing = new THREE.Mesh(new THREE.RingGeometry(10.0, 10.6, 36), ringMat);
  flameRing.rotation.x = -Math.PI / 2;
  flameRing.position.y = 0.06;
  root.add(flameRing);

  // Jagged Obsidian Spires & Blazing Braziers
  const obsMat = new THREE.MeshStandardMaterial({ color: 0x21181c, roughness: 0.56, metalness: 0.35 });
  const emberMat = new THREE.MeshStandardMaterial({ color: 0xff8c28, emissive: 0xff3b0e, emissiveIntensity: 1.5 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rx = Math.cos(a) * 20.5;
    const rz = Math.sin(a) * 20.5;
    if (rz > 14 && Math.abs(rx) < 6) continue;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.8, 10 + (i % 3) * 3.5, 6), obsMat);
    spire.position.set(rx, (10 + (i % 3) * 3.5) / 2, rz);
    spire.castShadow = true;
    root.add(spire);
    colliders.push({ x: rx, z: rz, r: 1.8 });
  }

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(a) * 13.5;
    const bz = Math.sin(a) * 13.5;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 2.2, 8), obsMat);
    base.position.set(bx, 1.1, bz);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), emberMat);
    orb.position.set(bx, 2.85, bz);
    root.add(base, orb);
    colliders.push({ x: bx, z: bz, r: 1.2 });
  }

  const infernalLight = new THREE.PointLight(0xff6228, 7.2, 46, 1.1);
  infernalLight.position.set(0, 6.5, -2);
  root.add(infernalLight);

  // Floating Golden-Orange Ember Motes
  const embers = createFairySwarm(root, [
    { x: 0, y: 3.4, z: -2, rx: 7.5, rz: 5.5, ry: 0.9, color: 0xff7828, wingColor: 0xffc864, scale: 0.85, speed: 0.88 },
    { x: -7, y: 2.5, z: 3, rx: 3.0, rz: 2.5, ry: 0.65, color: 0xffa838, wingColor: 0xffd27a, scale: 0.72, speed: 1.1 },
    { x: 7, y: 3.0, z: -5, rx: 3.0, rz: 2.4, ry: 0.7, color: 0xff4c24, wingColor: 0xffa452, scale: 0.75, speed: 1.0 }
  ], fx.glowHalo);

  // Return Portal at South Spawn (z = 18.2)
  const returnGate = makeReturnGate(0xffaa52, 0xc88232);
  returnGate.position.set(0, 0, 18.2);
  root.add(returnGate);

  let t = 0;
  return {
    id: 'infernal',
    name: 'Infernal Realm',
    root,
    colliders,
    returnGatePos: { x: 0, z: 18.2 },
    skyConfig: {
      fogColor: 0x5c1814,
      fogNear: 28,
      fogFar: 118,
      hemiSky: 0xff8052,
      hemiGround: 0x3b120e,
      hemiInt: 0.95,
      sunColor: 0xff8844,
      sunInt: 1.75,
      exposure: 0.92
    },
    setVisible: (v) => { root.visible = v; },
    update(dt) {
      if (!root.visible) return;
      t += dt;
      infernalLight.intensity = 6.8 + Math.sin(t * 7.5) * 1.4;
      lavaMat.color.setHex(Math.sin(t * 2.2) > 0 ? 0xff4c18 : 0xf04014);
      embers.update(dt);
      returnGate.userData.ring.rotation.z += dt * 0.8;
    }
  };
}
