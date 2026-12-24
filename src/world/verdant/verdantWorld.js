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

  // --- CONTINUOUS OPEN TERRAIN (150m × 300m emerald kingdom + mountain rim!) ---
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(150, 300), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.05, -120);
  ground.receiveShadow = true;
  root.add(ground);

  // Winding main stone highway running straight north from Portal (+12) -> Castle (-242)
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 260), roadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.01, -118);
  mainRoad.receiveShadow = true;
  root.add(mainRoad);

  // Distant emerald mountain ridge encircling ENTIRE valley well OUTSIDE gateway & castle!
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x2a5434, roughness: 0.94 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const x = Math.cos(a) * 112;
    const z = -118 + Math.sin(a) * 188;
    const h = 24 + (i % 4) * 9;
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(24 + (i % 3) * 8, h, 7), ridgeMat);
    mtn.position.set(x, h / 2 - 2, z);
    root.add(mtn);
  }

  // Helper: Giant ancient tree
  function addGiantTree(x, z, s = 1, corrupt = false) {
    const g = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * s, 0.95 * s, 7.5 * s, 8), barkMat);
    tr.position.y = 3.75 * s; tr.castShadow = true;
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2 * s, 1), corrupt ? leafCorrupt : leafMat);
    c1.position.set(0, 7.8 * s, 0);
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3 * s, 1), corrupt ? leafCorrupt : leafMat);
    c2.position.set(1.6 * s, 6.8 * s, 0.9 * s);
    g.add(tr, c1, c2);
    g.position.set(x, 0, z);
    root.add(g);
    colliders.push({ x, z, r: 0.95 * s });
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
    const stats = {
      thornling: { name: 'Thornling', hp: 36, atk: 6, speed: 3.2, xp: 14, range: 1.8 },
      spore_sprite: { name: 'Spore Sprite', hp: 30, atk: 5, speed: 2.6, xp: 16, range: 4.5, ranged: true },
      corrupted_wolf: { name: 'Corrupted Wolf', hp: 58, atk: 9, speed: 4.5, xp: 24, range: 2.1, retreatLow: true },
      root_guardian: { name: 'Root Guardian', hp: 110, atk: 14, speed: 2.4, xp: 40, range: 2.4 },
      forest_stalker: { name: 'Forest Stalker', hp: 82, atk: 13, speed: 4.1, xp: 38, range: 2.2 },
      spore_brute: { name: 'Spore Brute', hp: 125, atk: 16, speed: 2.1, xp: 44, range: 2.5 },
      ancient_treant: { name: 'Ancient Treant', hp: 150, atk: 18, speed: 2.0, xp: 58, range: 2.8 },
      emerald_beetle: { name: 'Emerald Beetle', hp: 90, atk: 12, speed: 3.8, xp: 34, range: 2.0 },
      forest_harpy: { name: 'Forest Harpy', hp: 78, atk: 11, speed: 4.3, xp: 36, range: 3.0 },
      corrupted_stag: { name: 'Corrupted Stag', hp: 105, atk: 15, speed: 4.8, xp: 42, range: 2.3 },
      verdant_knight: { name: 'Verdant Knight', hp: 130, atk: 16, speed: 3.3, xp: 55, range: 2.3 },
      beast_king: { name: 'Corrupted Beast King', hp: 460, atk: 22, speed: 3.5, xp: 280, range: 3.6, isBoss: true }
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
  root.add(gateRing, gateVortex);
  interactables.push({ id: 'verdant_return', x: 0, z: 14.2, r: 3.6, label: 'Return', sub: 'Heaven Grand Hall' });

  // Ancient glowing wooden signboard grounded right beside the path (post BEHIND board — zero clipping!)
  const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.5, 0.24), barkAncient);
  signPost.position.set(4.8, 1.25, 6.08);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.65, 0.16),
    new THREE.MeshBasicMaterial({ map: makeSignTex('THE VERDANT KINGDOM', 'Follow the path to the Royal Sanctuary. Corruption reigns where life once flourished.') })
  );
  signBoard.position.set(4.8, 2.45, 6.24);
  signBoard.rotation.y = -0.22;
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
  // Small turquoise stream crossing under a wooden bridge at z = -18
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(36, 4.4), waterMat);
  stream.rotation.x = -Math.PI / 2; stream.position.set(0, 0.03, -18);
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

  // --- 3. THE FORGOTTEN VILLAGE (z = -42..-78) ---
  for (const h of [
    { x: -12, z: -50 }, { x: 12, z: -52 }, { x: -12.5, z: -66 }, { x: 12.5, z: -68 }
  ]) {
    const house = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.2, 5.8), woodLight);
    house.position.set(h.x, 2.1, h.z); house.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 4), leafCorrupt);
    roof.position.set(h.x, 5.6, h.z); roof.rotation.y = Math.PI / 4;
    root.add(house, roof);
    colliders.push({ x: h.x, z: h.z, r: 4.1 });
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

  // Suspended glowing Aegis of the Verdant Guardian inside magical dome!
  const altarShield = new THREE.Group();
  altarShield.position.set(0, 2.35, -89.5);
  const sPlate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.48, 0.16), barkAncient);
  const sRim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.58, 0.12), goldMat);
  const sCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), emeraldMat);
  sCore.position.z = 0.14;
  altarShield.add(sRim, sPlate, sCore);
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0x3eff98, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  shieldDome.position.set(0, 2.35, -89.5);
  root.add(altarShield, shieldDome);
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

  // --- 6. CRYSTAL WATERFALLS VALLEY (z = -112..-156) ---
  const river = new THREE.Mesh(new THREE.PlaneGeometry(88, 14), waterMat);
  river.rotation.x = -Math.PI / 2; river.position.set(0, 0.02, -134);
  root.add(river);
  const vBridge = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.45, 15.2), stoneMat);
  vBridge.position.set(0, 0.24, -134); vBridge.receiveShadow = true;
  root.add(vBridge);
  for (const wx of [-24, -13, 13, 25]) {
    const cliff = new THREE.Mesh(new THREE.BoxGeometry(9.5, 22, 6), stoneDark);
    cliff.position.set(wx, 11, -148);
    const fall = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 21.5),
      new THREE.MeshBasicMaterial({ color: 0x62f4ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    fall.position.set(wx, 10.7, -144.8);
    root.add(cliff, fall);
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
  spawnEnemy('rr_1', 'verdant_knight', -3.6, -168);
  spawnEnemy('rr_2', 'verdant_knight', 3.6, -172);
  spawnEnemy('rr_3', 'verdant_knight', 0, -180);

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

  // Flanking kingdom district buildings (Library, Gardens, Barracks, Cathedral)
  for (const [bx, bz, bh, col] of [
    [-16, -198, 7.5, 0xc8c0a8], [16, -198, 6.8, 0xbcb8a4],
    [-15, -211, 8.2, 0xb8b2a2], [15, -211, 9.2, 0xc2bcaa]
  ]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(8.2, bh, 8.0), new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 }));
    b.position.set(bx, bh / 2, bz); b.castShadow = true;
    const vine = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.8, 8.3), leafCorrupt);
    vine.position.set(bx, bh - 0.6, bz);
    root.add(b, vine);
    colliders.push({ x: bx, z: bz, r: 4.8 });
  }

  // --- 9–11. BEAST KING'S CASTLE & THRONE CHAMBER (z = -216..-248) ---
  const throneFloor = new THREE.Mesh(new THREE.CylinderGeometry(20, 21, 0.5, 28), roadMat);
  throneFloor.position.set(0, 0.25, -234); throneFloor.receiveShadow = true;
  root.add(throneFloor);
  for (const s of [-1, 1]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 24, 12), stoneDark);
    tower.position.set(s * 17.5, 12, -228); tower.castShadow = true;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 8.5, 12), leafCorrupt);
    spire.position.set(s * 17.5, 28, -228);
    root.add(tower, spire);
  }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 16, 2.5), stoneDark);
  backWall.position.set(0, 8, -252);
  root.add(backWall);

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
      for (const wf of waterfalls) {
        wf.material.opacity = 0.65 + Math.sin(t * 7 + wf.position.x) * 0.1;
      }
      for (const e of enemies) {
        if (!e.dead && cam) e.rig.lookAtCam(cam);
      }
    }
  };
}
