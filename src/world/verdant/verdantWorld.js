/**
 * ELYSIUM — VERDANT REALM: THE KINGDOM OF ETERNAL GROWTH
 * ONE continuous, seamlessly connected open-world fantasy kingdom (z: +20..-252, x: -56..+56)!
 * Zero disconnected arenas — follow the main stone highway OR branch into side forests,
 * abandoned cottages, hidden chests, and the underground Rootlands cave w/ Seven Kings Mural!
 */
import * as THREE from 'three';
import { makePbrSet } from '../../core/textures.js';
import { getBarkPbr, getGoldTrimPbr } from '../../core/proceduralPbr.js';
import { createVerdantCreature } from './verdantCreatures.js';
import {
  displaceNoiseGeometry,
  createSculptedTerrain,
  createAnimatedWaterShader,
  createContactShadow,
  createGlowHalo,
  createVolumetricSunbeam,
  buildInstancedGrass,
  buildInstancedFlowers,
  buildInstancedBoulders,
  createParticleField
} from '../envPolish.js';

function makeSignTex(title, sub, borderHex = '#4af096') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#251a12';
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.fillRect(6, 6, 500, 180);
  ctx.strokeRect(6, 6, 500, 180);
  ctx.fillStyle = '#b4ffd0';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 68);
  ctx.fillStyle = '#e8f5e6';
  ctx.font = 'italic 20px system-ui, sans-serif';
  const words = sub.split(' ');
  let line = '', y = 112;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (test.length > 40) { ctx.fillText(line, 256, y); line = w; y += 28; }
    else line = test;
  }
  if (line) ctx.fillText(line, 256, y);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSevenKingsMuralTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#10241c'); g.addColorStop(1, '#1d382a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#f0c858'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, 496, 240);
  const colors = ['#42e87a', '#ff5a32', '#5ee8ff', '#3b7cff', '#e6a84c', '#b474ff', '#ff3c62'];
  const names = ['LIFE', 'FLAME', 'FROST', 'DEPTHS', 'EARTH', 'STORMS', 'ETERNITY'];
  for (let i = 0; i < 7; i++) {
    const x = 52 + i * 68;
    // Noble king silhouette + glowing crystal held overhead
    ctx.fillStyle = '#d4e8dc';
    ctx.fillRect(x - 12, 128, 24, 72);
    ctx.beginPath(); ctx.arc(x, 112, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = colors[i];
    ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x + 12, 74); ctx.lineTo(x, 94); ctx.lineTo(x - 12, 74); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4e4be'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(names[i], x, 224);
  }
  ctx.fillStyle = '#ffe89e'; ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('THE SEVEN KINGS OF ELYSIUM', 256, 36);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildVerdantOpenWorld(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const barkPbr = getBarkPbr(2, 4);
  const goldPbr = getGoldTrimPbr(2, 1);
  const grassMat = makePbrSet('foliage_lush', { repeatX: 38, repeatY: 64, roughness: 0.9, color: 0x3b8644 });
  const roadMat = makePbrSet('marble_plaza', { repeatX: 4, repeatY: 64, roughness: 0.78, color: 0xc2bea8 });
  const stoneMat = makePbrSet('island_rock', { repeatX: 2, repeatY: 2, roughness: 0.85, color: 0x6d7466 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0x454e46, roughness: 0.9 });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, map: barkPbr.map, roughness: 0.88 });
  const barkAncient = new THREE.MeshStandardMaterial({ color: 0x402a1a, map: barkPbr.map, roughness: 0.9 });
  const woodLight = new THREE.MeshStandardMaterial({ color: 0xa47448, roughness: 0.75 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c84d, map: goldPbr.map, metalness: 0.86, roughness: 0.25 });
  const leafMat = makePbrSet('foliage_lush', { repeatX: 1.5, repeatY: 1.5, roughness: 0.82, color: 0x2f7d3a });
  const leafCorrupt = new THREE.MeshStandardMaterial({ color: 0x1e4028, roughness: 0.84 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x34f088, emissive: 0x1ce874, emissiveIntensity: 1.3, roughness: 0.18 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x26c4c8, emissive: 0x0e6e78, emissiveIntensity: 0.35, roughness: 0.12, transparent: true, opacity: 0.86 });
  const chestWood = new THREE.MeshStandardMaterial({ color: 0x7c4c24, roughness: 0.65 });

  const colliders = [];
  const interactables = [];
  const enemies = [];
  const waterfalls = [];
  const birds = [];
  const regionLabels = [
    { zMin: -2, zMax: 22, name: 'The Forgotten Gateway' },
    { zMin: -42, zMax: -2, name: 'The Whispering Woods' },
    { zMin: -78, zMax: -42, name: 'The Forgotten Village' },
    { zMin: -112, zMax: -78, name: 'The Ancient Grove' },
    { zMin: -156, zMax: -112, name: 'Crystal Waterfalls Valley' },
    { zMin: -186, zMax: -156, name: 'The Royal Road' },
    { zMin: -216, zMax: -186, name: "The Beast King's Kingdom" },
    { zMin: -260, zMax: -216, name: 'Royal Castle & Throne Chamber' }
  ];

  // --- CONTINUOUS SCULPTED OPEN TERRAIN (vertex-colored rolling hills + flat road/plaza mask!) ---
  const terrainGeom = createSculptedTerrain({ width: 160, depth: 310, segX: 52, segZ: 78, centerZ: -120, seed: 11 });
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.02
  });
  const ground = new THREE.Mesh(terrainGeom, terrainMat);
  ground.position.set(0, 0, -120);
  ground.receiveShadow = true;
  root.add(ground);

  // Winding main stone highway running straight north from Portal (+12) -> Castle (-242) w/ mossy curbs!
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 260), roadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.012, -118);
  mainRoad.receiveShadow = true;
  root.add(mainRoad);
  for (const s of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 256), stoneMat);
    curb.position.set(s * 5.15, 0.08, -118);
    curb.receiveShadow = true;
    root.add(curb);
  }

  // Animated GLSL water shaders (Whispering Stream, Crystal River & 4 roaring waterfalls!)
  const waterMats = [];
  const riverShader = createAnimatedWaterShader({ colorDeep: 0x0d7484, colorShallow: 0x3ad8cf, foamColor: 0xeafffb, flowSpeed: 1.0, isWaterfall: false, opacity: 0.88 });
  const fallShader = createAnimatedWaterShader({ colorDeep: 0x1688a8, colorShallow: 0x6ceeff, foamColor: 0xffffff, flowSpeed: 1.45, isWaterfall: true, opacity: 0.84 });
  waterMats.push(riverShader, fallShader);

  // Sculpted noise-displaced alpine mountain ridge encircling ENTIRE valley well OUTSIDE gateway & castle!
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x2e5e46, roughness: 0.94 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const x = Math.cos(a) * 116;
    const z = -118 + Math.sin(a) * 194;
    const h = 28 + (i % 4) * 11;
    const mtnGeom = displaceNoiseGeometry(new THREE.ConeGeometry(26 + (i % 3) * 9, h, 9, 4), {
      amp: 0.24, freq: 0.09, seed: i + 3, yScale: 0.14, baseFlatY: -h * 0.42
    });
    const mtn = new THREE.Mesh(mtnGeom, ridgeMat);
    mtn.position.set(x, h / 2 - 2.5, z);
    root.add(mtn);
  }

  // Helper: Celestial glowing lantern lamppost with soft bloom halo
  const lampGlassMat = new THREE.MeshBasicMaterial({ color: 0xffe492 });
  function addLantern(x, z, emerald = false) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 3.2, 7), stoneDark);
    post.position.set(x, 1.6, z); post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.34, 6), goldMat);
    cap.position.set(x, 3.45, z);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      emerald ? emeraldMat : lampGlassMat
    );
    orb.position.set(x, 3.12, z);
    const halo = createGlowHalo(2.3, emerald ? 0x54ffaa : 0xffd878, 0.36);
    halo.position.set(x, 3.12, z);
    root.add(post, cap, orb, halo);
  }
  for (const lz of [2, -28, -46, -64, -78, -162, -176, -190]) {
    addLantern(-5.6, lz, lz <= -78);
    addLantern(5.6, lz, lz <= -78);
  }

  // Helper: Mossy stone ruin archway framing zone transitions
  function addStoneArch(z, width = 11.4, height = 7.4) {
    const ag = new THREE.Group();
    for (const s of [-1, 1]) {
      const pilGeom = displaceNoiseGeometry(new THREE.BoxGeometry(1.8, height, 1.9, 2, 4, 2), { amp: 0.1, freq: 0.9, seed: z + s });
      const pil = new THREE.Mesh(pilGeom, stoneMat);
      pil.position.set(s * width * 0.5, height * 0.5, 0); pil.castShadow = true; pil.receiveShadow = true;
      ag.add(pil);
      const ao = createContactShadow(2.2, 0.48);
      ao.position.set(s * width * 0.5, 0.03, 0);
      ag.add(ao);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(width * 0.5, 0.85, 8, 24, Math.PI), stoneMat);
    arch.position.set(0, height - 0.3, 0); arch.castShadow = true;
    const mossCap = new THREE.Mesh(new THREE.TorusGeometry(width * 0.5 + 0.35, 0.38, 6, 18, Math.PI * 0.72), leafMat);
    mossCap.position.set(0, height + 0.05, 0); mossCap.rotation.z = 0.45;
    ag.add(arch, mossCap);
    ag.position.set(0, 0, z);
    root.add(ag);
  }
  addStoneArch(-3.2, 11.8, 6.8);
  addStoneArch(-158.0, 12.6, 8.2);
  addStoneArch(-217.5, 13.6, 9.6);

  // GPU-Instanced Foliage & Mossy Boulders (3 draw calls total for 414 organic props!)
  const grassPts = [];
  const flowerPts = [];
  const boulderPts = [];
  for (let i = 0; i < 260; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (5.8 + Math.random() * 24);
    const z = 14 - Math.random() * 224;
    if ((z < -126 && z > -142) || (z < -186 && Math.abs(x) < 25)) continue;
    grassPts.push({ x, z, s: 0.85 + Math.random() * 0.9, h: Math.random(), ry: Math.random() * Math.PI * 2 });
  }
  for (let i = 0; i < 110; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (5.9 + Math.random() * 14);
    const z = 14 - Math.random() * 210;
    if (z < -126 && z > -142) continue;
    flowerPts.push({ x, z, s: 0.75 + Math.random() * 0.65, ry: Math.random() * Math.PI * 2 });
  }
  for (let i = 0; i < 44; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (8.5 + Math.random() * 26);
    const z = 12 - Math.random() * 228;
    boulderPts.push({ x, y: 0.15, z, sx: 0.8 + Math.random() * 1.6, sy: 0.6 + Math.random() * 1.2, sz: 0.8 + Math.random() * 1.5, ry: Math.random() * Math.PI });
  }
  root.add(buildInstancedGrass(grassPts));
  root.add(buildInstancedFlowers(flowerPts));
  root.add(buildInstancedBoulders(boulderPts, stoneMat));

  // Atmospheric Particle Fields: Fireflies, Falling Leaves & Waterfall Mist Spray!
  const fxParticles = [
    createParticleField({ count: 95, color: 0xaaffc4, size: 0.58, opacity: 0.8, mode: 'drift', bounds: { x0: -26, x1: 26, y0: 0.8, y1: 11, z0: -210, z1: 14 } }),
    createParticleField({ count: 70, color: 0x98e868, size: 0.42, opacity: 0.65, mode: 'fall', bounds: { x0: -28, x1: 28, y0: 0.2, y1: 14, z0: -115, z1: 12 } }),
    createParticleField({ count: 80, color: 0xdcfbff, size: 1.6, opacity: 0.48, mode: 'spray', bounds: { x0: -30, x1: 30, y0: 0.4, y1: 6.8, z0: -146.5, z1: -140.5 } })
  ];
  for (const pf of fxParticles) root.add(pf.points);

  // Volumetric golden-emerald sunbeams (god-rays) over Ancient Grove, Waterfalls & Throne Dais!
  const sb1 = createVolumetricSunbeam(2.2, 6.4, 24, 0xd8ffd2, 0.14);
  sb1.position.set(0, 11.5, -89.5); sb1.rotation.z = 0.24;
  const sb2 = createVolumetricSunbeam(3.2, 8.8, 28, 0xd6fcff, 0.12);
  sb2.position.set(0, 12.5, -136); sb2.rotation.z = -0.22;
  const sb3 = createVolumetricSunbeam(3.0, 8.2, 26, 0xa8ffe0, 0.14);
  sb3.position.set(0, 12.5, -238); sb3.rotation.z = 0.16;
  root.add(sb1, sb2, sb3);

  // Helper: Sculpted fluted ancient tree with flaring buttress roots & multi-tier lush canopies!
  const leafLimeMat = new THREE.MeshStandardMaterial({ color: 0x6cb844, roughness: 0.78 });
  function addGiantTree(x, z, s = 1, corrupt = false) {
    const g = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.48 * s, 0.88 * s, 7.6 * s, 10), barkMat);
    tr.position.y = 3.8 * s; tr.castShadow = true;
    // Buttress root flares grounding trunk naturally into moss grass
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + 0.4;
      const rootFlare = new THREE.Mesh(new THREE.ConeGeometry(0.42 * s, 2.2 * s, 5), barkAncient);
      rootFlare.position.set(Math.cos(a) * 0.75 * s, 0.75 * s, Math.sin(a) * 0.75 * s);
      rootFlare.rotation.z = -Math.cos(a) * 0.65;
      rootFlare.rotation.x = Math.sin(a) * 0.65;
      g.add(rootFlare);
    }
    // Layered lush canopies (deep + mid + sunlit lime crest)
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2 * s, 1), corrupt ? leafCorrupt : leafMat);
    c1.scale.set(1.2, 0.82, 1.15); c1.position.set(0, 7.8 * s, 0); c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3 * s, 1), corrupt ? leafCorrupt : leafLimeMat);
    c2.scale.set(1.15, 0.76, 1.1); c2.position.set(1.6 * s, 7.1 * s, 0.8 * s);
    const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0 * s, 1), corrupt ? leafCorrupt : leafMat);
    c3.scale.set(1.1, 0.78, 1.0); c3.position.set(-1.5 * s, 7.3 * s, -0.7 * s);
    g.add(tr, c1, c2, c3);
    g.add(createContactShadow(2.8 * s, 0.52));
    g.position.set(x, 0, z);
    root.add(g);
    colliders.push({ x, z, r: 1.05 * s });
  }

  // Helper: Timber-framed cottage with pitched mossy gable roof, arched door, glowing amber windows & chimney!
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xefe2c6, roughness: 0.78 });
  const warmWinMat = new THREE.MeshBasicMaterial({ color: 0xffd278 });
  const tealRoofMat = new THREE.MeshStandardMaterial({ color: 0x206852, roughness: 0.68 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x1e8a62, emissive: 0x0a3826, emissiveIntensity: 0.25, roughness: 0.7 });
  function addVillageCottage(x, z, rotY = 0) {
    const cg = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.65, 6.2), stoneMat);
    plinth.position.y = 0.32;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.8, 5.6), plasterMat);
    wall.position.y = 2.55; wall.castShadow = true; wall.receiveShadow = true;
    // Timber corner beams & horizontal fascia
    for (const sx of [-3.3, 3.3]) for (const sz of [-2.8, 2.8]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.0, 0.32), barkAncient);
      post.position.set(sx, 2.55, sz); cg.add(post);
    }
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.26, 5.9), barkAncient);
    fascia.position.y = 4.4;
    // Pitched mossy emerald roof w/ overhang eaves
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.9, 4), tealRoofMat);
    roof.position.y = 5.85; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.1, 0.85), stoneDark);
    chimney.position.set(2.0, 5.6, -1.2);
    // Arched carved oak front door & glowing amber windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.35, 0.16), barkMat);
    door.position.set(0, 1.82, 2.84);
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.55, 0.12), barkAncient);
    doorFrame.position.set(0, 1.88, 2.8);
    for (const sx of [-1.95, 1.95]) {
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 0.14), barkAncient);
      winFrame.position.set(sx, 2.75, 2.82);
      const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.88), warmWinMat);
      winGlass.position.set(sx, 2.75, 2.9);
      cg.add(winFrame, winGlass);
    }
    cg.add(plinth, wall, fascia, roof, chimney, doorFrame, door);
    cg.add(createContactShadow(5.4, 0.52));
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    root.add(cg);
    colliders.push({ x, z, r: 4.1 });
  }

  // Helper: Ornate Royal Plaza District Building (replaces flat beige boxes completely!)
  function addRoyalBuilding(x, z, w, h, d, faceTowardCenter = 1) {
    const bg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 1.1, d + 0.9), stoneMat);
    base.position.y = 0.55; base.receiveShadow = true;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plasterMat);
    body.position.y = 1.1 + h / 2; body.castShadow = true; body.receiveShadow = true;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.75, 0.65, d + 0.75), stoneMat);
    cornice.position.y = 1.1 + h;
    // Pitched emerald-slate roof w/ golden ridge crest
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.76, 4.2, 4), tealRoofMat);
    roof.position.y = 1.1 + h + 2.35; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
    finial.position.y = 1.1 + h + 4.7;
    // Carved corner pilasters & front royal banners
    for (const sx of [-w / 2, w / 2]) for (const sz of [-d / 2, d / 2]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.65, h + 0.4, 0.65), stoneMat);
      pil.position.set(sx, 1.1 + h / 2, sz); bg.add(pil);
    }
    const faceX = faceTowardCenter * (w / 2 + 0.08);
    // Arched door + glowing upper stained-glass windows facing the Royal Plaza
    const archDoor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 2.2), barkAncient);
    archDoor.position.set(faceX, 2.7, 0);
    for (const wz of [-2.3, 2.3]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.1, 1.3), warmWinMat);
      win.position.set(faceX, 5.2, wz); bg.add(win);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.45, 1.65), stoneDark);
      trim.position.set(faceX, 5.2, wz); bg.add(trim);
    }
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.6, 1.25), bannerMat);
    banner.position.set(faceX + faceTowardCenter * 0.14, h * 0.62, 0);
    const bTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 1.35), goldMat);
    bTrim.position.set(faceX + faceTowardCenter * 0.14, h * 0.62 - 1.75, 0);
    // Hanging emerald moss draped along cornice
    const moss = new THREE.Mesh(new THREE.BoxGeometry(w + 0.85, 0.65, d + 0.85), leafMat);
    moss.position.y = 1.1 + h + 0.15;
    bg.add(base, body, cornice, roof, finial, archDoor, banner, bTrim, moss);
    bg.add(createContactShadow(Math.max(w, d) * 0.78, 0.55));
    bg.position.set(x, 0, z);
    root.add(bg);
    colliders.push({ x, z, r: Math.max(w, d) * 0.56 });
  }

  // Helper: Hidden treasure chest
  function addChest(id, x, z, label, reward) {
    const cg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 0.78), chestWood);
    base.position.y = 0.32; base.castShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 0.82), goldMat);
    lid.position.y = 0.74;
    cg.add(base, lid);
    cg.position.set(x, 0, z);
    root.add(cg);
    interactables.push({ id, x, z, r: 3.4, label: 'Open Chest', sub: label, reward, mesh: lid });
    return cg;
  }

  // Helper: Spawn enemy with full species AI metadata
  function spawnEnemy(id, kind, x, z, opts = {}) {
    const rig = createVerdantCreature(kind);
    rig.root.position.set(x, 0, z);
    root.add(rig.root);
    // SIGNIFICANTLY HARDER, tactical Soulslike-lite Verdant combat balance!
    const stats = {
      thornling: { name: 'Thornling', hp: 68, atk: 11, speed: 3.6, xp: 20, range: 1.9 },
      spore_sprite: { name: 'Spore Sprite', hp: 58, atk: 10, speed: 2.9, xp: 22, range: 4.8, ranged: true },
      corrupted_wolf: { name: 'Corrupted Wolf', hp: 118, atk: 16, speed: 5.0, xp: 34, range: 2.2, retreatLow: true },
      root_guardian: { name: 'Root Guardian', hp: 225, atk: 22, speed: 2.7, xp: 58, range: 2.5 },
      forest_stalker: { name: 'Forest Stalker', hp: 175, atk: 21, speed: 4.5, xp: 54, range: 2.3 },
      spore_brute: { name: 'Spore Brute', hp: 265, atk: 24, speed: 2.4, xp: 66, range: 2.6 },
      ancient_treant: { name: 'Ancient Treant', hp: 340, atk: 28, speed: 2.2, xp: 84, range: 3.0 },
      emerald_beetle: { name: 'Emerald Beetle', hp: 195, atk: 20, speed: 4.2, xp: 50, range: 2.1 },
      forest_harpy: { name: 'Forest Harpy', hp: 155, atk: 18, speed: 4.6, xp: 52, range: 3.1 },
      corrupted_stag: { name: 'Corrupted Stag', hp: 188, atk: 22, speed: 5.2, xp: 60, range: 2.4 },
      verdant_knight: { name: 'Verdant Knight', hp: 255, atk: 25, speed: 3.6, xp: 78, range: 2.4 },
      beast_king: { name: 'Corrupted Beast King', hp: 1150, atk: 34, speed: 3.9, xp: 450, range: 3.9, isBoss: true }
    }[kind];

    enemies.push({
      id,
      kind,
      name: stats.name,
      rig,
      x, z,
      homeX: x, homeZ: z,
      hp: stats.hp,
      maxHp: stats.hp,
      atk: stats.atk,
      speed: stats.speed,
      xp: stats.xp,
      range: stats.range,
      ranged: Boolean(stats.ranged),
      retreatLow: Boolean(stats.retreatLow),
      isBoss: Boolean(stats.isBoss),
      stage: 1,
      attackCd: 0.6 + Math.random() * 0.8,
      dashHitLock: false,
      dead: false,
      aggroDist: stats.isBoss ? 22 : (opts.aggroDist || 12)
    });
  }

  // --- 1. PORTAL ARRIVAL — THE FORGOTTEN GATEWAY (z = +14..0) ---
  const gateRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.22, 10, 28), goldMat);
  gateRing.position.set(0, 2.3, 14.5);
  const gateVortex = new THREE.Mesh(
    new THREE.CircleGeometry(1.9, 24),
    new THREE.MeshBasicMaterial({ color: 0x62ffb8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  gateVortex.position.set(0, 2.3, 14.5);
  const gateHalo = createGlowHalo(6.2, 0x54ffbe, 0.42);
  gateHalo.position.set(0, 2.3, 14.5);
  root.add(gateRing, gateVortex, gateHalo);
  interactables.push({ id: 'verdant_return', x: 0, z: 14.2, r: 3.6, label: 'Return', sub: 'Heaven Grand Hall' });

  // Ancient glowing wooden signboard grounded strictly BEHIND board (zero text clipping!)
  const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.5, 0.24), barkAncient);
  signPost.position.set(4.8, 1.25, 5.88);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.65, 0.16),
    new THREE.MeshBasicMaterial({ map: makeSignTex('THE VERDANT KINGDOM', 'Follow the path to the Royal Sanctuary. Corruption reigns where life once flourished.') })
  );
  signBoard.position.set(4.8, 2.45, 6.24);
  signBoard.rotation.y = -0.18;
  root.add(signPost, signBoard);
  interactables.push({ id: 'verdant_sign', x: 4.8, z: 6.2, r: 4.0, label: 'Read', sub: 'Ancient Signboard' });

  // Glowing flowers & birds flying gracefully between giant gateway trees
  for (let i = 0; i < 16; i++) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), emeraldMat);
    fl.position.set((Math.random() - 0.5) * 20, 0.2, 12 - Math.random() * 14);
    root.add(fl);
  }
  for (let i = 0; i < 6; i++) {
    const bird = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.85, 3), new THREE.MeshBasicMaterial({ color: 0xe6fff0 }));
    bird.rotation.z = Math.PI / 2;
    bird.position.set(-14 + i * 5, 11 + (i % 3) * 2.5, -6 - i * 8);
    root.add(bird);
    birds.push({ mesh: bird, phase: i * 1.1, baseY: bird.position.y, baseZ: bird.position.z });
  }

  // Enormous gateway & whispering woods trees flanking road
  for (let z = 14; z >= -40; z -= 8.5) {
    addGiantTree(-10.5 - (Math.abs(z) % 5), z, 1.15);
    addGiantTree(10.5 + (Math.abs(z) % 6), z - 2, 1.2);
  }

  // --- 2. THE WHISPERING WOODS (z = 0..-42) ---
  // Animated turquoise stream crossing under a wooden bridge at z = -18
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(42, 4.8, 12, 4), riverShader);
  stream.rotation.x = -Math.PI / 2; stream.position.set(0, 0.04, -18);
  root.add(stream);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.35, 5.2), woodLight);
  bridge.position.set(0, 0.22, -18); bridge.receiveShadow = true;
  root.add(bridge);
  for (const sx of [-4.9, 4.9]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 5.4), barkMat);
    rail.position.set(sx, 0.85, -18); root.add(rail);
  }
  // Abandoned cart & hidden woods chest
  const cart = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 3.2), woodLight);
  cart.position.set(-7.2, 0.55, -26); cart.rotation.y = 0.4;
  root.add(cart);
  addChest('chest_woods', -14.5, -31, 'Hidden Woods Chest', { gold: 45, potion: 2 });

  // Gradual beginner monster encounters (teaching sword combat naturally!)
  spawnEnemy('w_t1', 'thornling', -2.8, -10);
  spawnEnemy('w_t2', 'thornling', 3.0, -13);
  spawnEnemy('w_s1', 'spore_sprite', -4.5, -24);
  spawnEnemy('w_w1', 'corrupted_wolf', 3.6, -34);
  spawnEnemy('w_w2', 'corrupted_wolf', -3.2, -37);

  // --- 3. THE FORGOTTEN VILLAGE (z = -42..-78) — timber-framed mossy cottages! ---
  for (const h of [
    { x: -12.5, z: -50, ry: Math.PI / 2 }, { x: 12.5, z: -52, ry: -Math.PI / 2 },
    { x: -13, z: -66, ry: Math.PI / 2 }, { x: 13, z: -68, ry: -Math.PI / 2 }
  ]) {
    addVillageCottage(h.x, h.z, h.ry);
  }
  // Central dry fountain w/ inscription
  const fRing = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.85, 16), stoneMat);
  fRing.position.set(0, 0.42, -60); root.add(fRing);
  const fPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 2.2, 10), stoneDark);
  fPillar.position.set(0, 1.35, -60); root.add(fPillar);
  colliders.push({ x: 0, z: -60, r: 3.3 });
  interactables.push({ id: 'village_fountain', x: 0, z: -55.8, r: 4.2, label: 'Read', sub: 'Fountain Inscription' });

  // 3 Optional Village Discoveries!
  addChest('chest_village', -16.5, -59, 'Locked Cottage Cache', { gold: 80, potion: 2 });
  interactables.push({ id: 'village_stall', x: 7.4, z: -59, r: 3.6, label: 'Search', sub: 'Abandoned Stall' });
  interactables.push({ id: 'village_journal', x: 8.5, z: -72, r: 3.6, label: 'Read', sub: 'Kingdom Journal' });
  spawnEnemy('v_t1', 'thornling', -5.2, -55);
  spawnEnemy('v_w1', 'corrupted_wolf', 5.2, -64);

  // --- 4. THE ANCIENT GROVE — ACQUIRING THE AEGIS OF THE VERDANT GUARDIAN (z = -78..-112) ---
  const motherTree = new THREE.Group();
  motherTree.position.set(0, 0, -96);
  const mTrunk = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.8, 16, 12), barkAncient);
  mTrunk.position.y = 8; mTrunk.castShadow = true;
  const mCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(9.5, 1), leafMat);
  mCrown.position.y = 16.5;
  motherTree.add(mTrunk, mCrown);
  root.add(motherTree);
  colliders.push({ x: 0, z: -96, r: 4.6 });

  // Stone Shield Altar right in front of Mother Tree
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.1, 0.9, 12), stoneMat);
  altar.position.set(0, 0.45, -89.5); altar.receiveShadow = true;
  root.add(altar);

  // Suspended glowing Aegis of the Verdant Guardian inside magical dome (faces player south +Z!)
  const altarShield = new THREE.Group();
  altarShield.position.set(0, 2.35, -89.5);
  const sPlate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.48, 0.16), barkAncient);
  const sRim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.58, 0.12), goldMat);
  const sCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), emeraldMat);
  sCore.position.z = 0.14;
  for (const sx of [-0.34, 0.34]) {
    const sSide = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), emeraldMat);
    sSide.position.set(sx, 0.38, 0.14);
    altarShield.add(sSide);
  }
  altarShield.add(sRim, sPlate, sCore);
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0x3eff98, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  shieldDome.position.set(0, 2.35, -89.5);
  const shieldHalo = createGlowHalo(5.4, 0x48ff9e, 0.45);
  shieldHalo.position.set(0, 2.35, -89.5);
  root.add(altarShield, shieldDome, shieldHalo);
  interactables.push({ id: 'aegis_altar', x: 0, z: -89.5, r: 4.4, label: 'Awaken', sub: 'Aegis of the Verdant Guardian' });

  // --- 5. THE ROOTLANDS — OPTIONAL UNDERGROUND CAVE (x = +18..+46, z = -100..-138) ---
  const caveFloor = new THREE.Mesh(new THREE.PlaneGeometry(30, 40), stoneDark);
  caveFloor.rotation.x = -Math.PI / 2; caveFloor.position.set(32, -0.02, -118);
  root.add(caveFloor);
  // Arching giant roots forming subterranean tunnel roof
  for (let rz = -102; rz >= -134; rz -= 8) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(10.5, 1.1, 8, 18, Math.PI), barkAncient);
    arch.position.set(32, 0, rz);
    root.add(arch);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), emeraldMat);
    crystal.position.set(24 + (rz % 2 === 0 ? 15 : 0), 1.6, rz);
    root.add(crystal);
  }
  // Ancient Seven Kings Mural Chamber!
  const muralWall = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 6.2, 0.6),
    new THREE.MeshBasicMaterial({ map: makeSevenKingsMuralTex() })
  );
  muralWall.position.set(32, 3.3, -135.5);
  root.add(muralWall);
  interactables.push({ id: 'seven_kings_mural', x: 32, z: -133, r: 4.8, label: 'Examine', sub: 'Seven Kings Mural' });
  addChest('chest_rootlands', 41, -124, 'Rootlands Relic Chest', { gold: 120, potion: 3 });
  spawnEnemy('rl_1', 'root_guardian', 27, -112);
  spawnEnemy('rl_2', 'forest_stalker', 35, -119);
  spawnEnemy('rl_3', 'spore_brute', 31, -128);

  // --- 6. CRYSTAL WATERFALLS VALLEY (z = -112..-156) — Animated GLSL River + Sculpted Crags! ---
  const river = new THREE.Mesh(new THREE.PlaneGeometry(110, 15, 24, 6), riverShader);
  river.rotation.x = -Math.PI / 2; river.position.set(0, 0.03, -134);
  root.add(river);
  const vBridge = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.45, 15.2), stoneMat);
  vBridge.position.set(0, 0.24, -134); vBridge.receiveShadow = true;
  root.add(vBridge);
  for (const wx of [-24, -13, 13, 25]) {
    const cliffGeom = displaceNoiseGeometry(new THREE.BoxGeometry(10.8, 22, 7.2, 4, 6, 3), {
      amp: 0.22, freq: 0.22, seed: Math.abs(wx) + 5, yScale: 0.14
    });
    const cliff = new THREE.Mesh(cliffGeom, stoneDark);
    cliff.position.set(wx, 10.6, -148.5); cliff.castShadow = true; cliff.receiveShadow = true;
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 21.8, 1, 8), fallShader);
    fall.position.set(wx, 10.7, -144.4);
    const mistHalo = createGlowHalo(7.5, 0x9ef6ff, 0.34);
    mistHalo.position.set(wx, 2.2, -143.5);
    root.add(cliff, fall, mistHalo);
    waterfalls.push(fall);
  }
  spawnEnemy('cw_1', 'ancient_treant', -11, -124);
  spawnEnemy('cw_2', 'emerald_beetle', 8, -126);
  spawnEnemy('cw_3', 'forest_harpy', -6, -141);
  spawnEnemy('cw_4', 'corrupted_stag', 9, -143);

  // --- 7. THE ROYAL ROAD (z = -156..-186) ---
  for (let rz = -160; rz >= -184; rz -= 8) {
    for (const s of [-1, 1]) {
      const stat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 1.4), stoneMat);
      stat.position.set(s * 7.8, 2.2, rz); stat.castShadow = true;
      root.add(stat);
    }
  }
  spawnEnemy('rr_1', 'verdant_knight', -4.2, -168);
  spawnEnemy('rr_2', 'verdant_knight', 4.2, -172);
  spawnEnemy('rr_3', 'verdant_knight', 3.4, -182);

  // --- 8. THE BEAST KING'S KINGDOM (z = -186..-216) ---
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(46, 32), roadMat);
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.02, -200);
  root.add(plaza);
  // Noble Statue of Uncorrupted Beast King in Royal Plaza
  const kPed = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 1.6, 10), stoneMat);
  kPed.position.set(0, 0.8, -199);
  const kStat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.6, 1.2), goldMat);
  kStat.position.set(0, 3.4, -199);
  root.add(kPed, kStat);
  colliders.push({ x: 0, z: -199, r: 2.5 });
  interactables.push({ id: 'kingdom_records', x: -12, z: -198, r: 4.0, label: 'Read', sub: 'Ancient Library Records' });

  // Ornate Royal Kingdom District Architecture (Library, Gardens, Barracks, Cathedral!)
  addRoyalBuilding(-16, -198, 8.6, 7.2, 8.4, 1);
  addRoyalBuilding(16, -198, 8.2, 6.8, 8.0, -1);
  addRoyalBuilding(-15.5, -212, 8.8, 8.2, 8.6, 1);
  addRoyalBuilding(15.5, -212, 9.2, 9.2, 8.8, -1);

  // Sculpted Uncorrupted King Statue in the Royal Plaza (replaces golden box!)
  kStat.visible = false;
  const statueBody = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 2.5, 10), ivoryWhiteMatOrGold());
  function ivoryWhiteMatOrGold() { return new THREE.MeshStandardMaterial({ color: 0xe6e0d0, roughness: 0.42, metalness: 0.2 }); }
  statueBody.position.set(0, 2.85, -199);
  const statueHead = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), ivoryWhiteMatOrGold());
  statueHead.position.set(0, 4.45, -199);
  const statueCrown = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 6, 14), goldMat);
  statueCrown.rotation.x = Math.PI / 2; statueCrown.position.set(0, 4.85, -199);
  root.add(statueBody, statueHead, statueCrown);

  // --- 9–11. BEAST KING'S CASTLE & THRONE CHAMBER (z = -216..-248) ---
  const throneFloor = new THREE.Mesh(new THREE.CylinderGeometry(20, 21, 0.5, 28), roadMat);
  throneFloor.position.set(0, 0.25, -234); throneFloor.receiveShadow = true;
  root.add(throneFloor);
  for (const s of [-1, 1]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.5, 24, 14), stoneMat);
    tower.position.set(s * 17.5, 12, -228); tower.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.0, 1.2, 14), stoneDark);
    collar.position.set(s * 17.5, 23.6, -228);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.8, 9.2, 12), tealRoofMat);
    spire.position.set(s * 17.5, 28.4, -228);
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), goldMat);
    finial.position.set(s * 17.5, 33.2, -228);
    const ban = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.5, 0.18), bannerMat);
    ban.position.set(s * 17.5, 14.5, -223.4);
    root.add(tower, collar, spire, finial, ban);
  }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 16, 2.5), stoneMat);
  backWall.position.set(0, 8, -252);
  // Glowing stained-glass rose window behind the Beast King's throne!
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.45, 8, 28), goldMat);
  roseRing.position.set(0, 10.5, -250.5);
  const roseGlass = new THREE.Mesh(
    new THREE.CircleGeometry(4.0, 24),
    new THREE.MeshBasicMaterial({ color: 0x3ef0b4, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  roseGlass.position.set(0, 10.5, -250.6);
  const roseHalo = createGlowHalo(11.5, 0x48ffc0, 0.36);
  roseHalo.position.set(0, 10.5, -250.2);
  root.add(backWall, roseRing, roseGlass, roseHalo);

  // Crystal of Life Altar (unlocked upon purifying the Beast King!)
  const crystalPed = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.9, 1.2, 10), goldMat);
  crystalPed.position.set(0, 0.9, -245);
  const lifeCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), emeraldMat);
  lifeCrystal.position.set(0, 2.9, -245);
  lifeCrystal.visible = false;
  root.add(crystalPed, lifeCrystal);
  interactables.push({ id: 'life_crystal_altar', x: 0, z: -245, r: 4.2, label: 'Claim', sub: 'Crystal of Life' });

  // Spawn THE ANCIENT BEAST KING standing firmly on the raised throne dais (y = 0.5!)
  spawnEnemy('boss_beast_king', 'beast_king', 0, -235, { aggroDist: 22 });
  enemies[enemies.length - 1].rig.root.position.y = 0.5;

  let t = 0;
  let bossDefeated = false;

  return {
    root,
    colliders,
    interactables,
    enemies,
    spawnPos: { x: 0, z: 8.8 },
    getRegionName(z, x) {
      if (x > 19 && z < -98 && z > -138) return 'The Rootlands (Underground)';
      for (const r of regionLabels) {
        if (z >= r.zMin && z <= r.zMax) return r.name;
      }
      return 'Verdant Kingdom';
    },
    clampPosition(p) {
      p.x = Math.max(-46, Math.min(46, p.x));
      p.z = Math.max(-248, Math.min(16.5, p.z));
    },
    hideAltarShield() {
      altarShield.visible = false;
      shieldDome.visible = false;
    },
    unlockCrystalOfLife() {
      bossDefeated = true;
      lifeCrystal.visible = true;
    },
    isBossDefeated: () => bossDefeated,
    setVisible: (v) => { root.visible = v; },
    resetBossAndMonsters() {
      // Optional soft reset helper
    },
    update(dt, cam) {
      if (!root.visible) return;
      t += dt;
      gateVortex.rotation.z += dt * 1.2;
      if (altarShield.visible) {
        altarShield.rotation.y += dt * 1.1;
        altarShield.position.y = 2.35 + Math.sin(t * 2.2) * 0.22;
      }
      if (lifeCrystal.visible) {
        lifeCrystal.rotation.y += dt * 1.5;
        lifeCrystal.position.y = 2.9 + Math.sin(t * 2.5) * 0.25;
      }
      for (const b of birds) {
        b.mesh.position.x = Math.sin(t * 0.35 + b.phase) * 18;
        b.mesh.position.y = b.baseY + Math.sin(t * 1.4 + b.phase) * 1.2;
        b.mesh.rotation.y = Math.cos(t * 0.35 + b.phase) > 0 ? 0 : Math.PI;
      }
      for (const wm of waterMats) wm.uniforms.uTime.value = t;
      for (const pf of fxParticles) pf.update(dt);
      for (const wf of waterfalls) {
        wf.position.y = 10.7 + Math.sin(t * 2.5 + wf.position.x) * 0.04;
      }
      for (const e of enemies) {
        if (!e.dead && cam) e.rig.lookAtCam(cam);
      }
    }
  };
}
