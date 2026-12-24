/**
 * ELYSIUM — GLB-Powered Unified Dual-State Heaven Builder (v4 World Overhaul)
 * Powered by 3DBridge Tools world2glb.mjs architectural .glb assets:
 *   - ./models/citadel.glb         (Soaring 9-spire pyramidal Gothic-Celestial Citadel)
 *   - ./models/astrolabe.glb       (Stepped fountain, floating crystal, 3 golden rings, 4 obelisks)
 *   - ./models/floating_island.glb (Craggy stalactite cone + tiered turf + mini celestial temple)
 *   - ./models/side_arch.glb       (Ornate colonnade wing archways framing left & right plaza)
 * Exact same underlying city transforms cleanly between Beautiful (Panel 2) & Destroyed (Panel 3).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { loadTex, makePbrSet } from '../core/textures.js';
import { getGoldTrimPbr, getBarkPbr } from '../core/proceduralPbr.js';
import { createGLBHero } from './glbHero.js';
import { createFairySwarm } from './fairies.js';

const loader = new GLTFLoader();

/** Build a crisp layered sprite fire cluster seated directly in rubble (Panel 3!) */
function makeFireCluster(fx, scale = 1.0) {
  const g = new THREE.Group();
  const tongues = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const mat = new THREE.SpriteMaterial({
      map: fx.flameSprite,
      color: i === 0 ? 0xffe066 : 0xff7020,
      transparent: true,
      opacity: i === 0 ? 0.94 : 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sp = new THREE.Sprite(mat);
    const w = (i === 0 ? 1.55 : 1.15) * scale;
    const h = (i === 0 ? 2.45 : 1.85) * scale;
    sp.position.set(i === 0 ? 0 : Math.cos(a) * 0.42 * scale, h * 0.44, i === 0 ? 0 : Math.sin(a) * 0.42 * scale);
    sp.scale.set(w, h, 1);
    g.add(sp);
    tongues.push({ mesh: sp, baseH: h, baseW: w, phase: i * 2.1 + Math.random() * 4 });
  }
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4 * scale, 3.4 * scale),
    new THREE.MeshBasicMaterial({ map: fx.glowHalo, color: 0xff5010, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.78, depthWrite: false })
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0.05;
  g.add(bed);

  const smoke = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: fx.smokeSprite, color: 0x3b2222, transparent: true, opacity: 0.62, depthWrite: false })
  );
  smoke.position.set(0, 2.8 * scale, 0);
  smoke.scale.set(3.2 * scale, 2.8 * scale, 1);
  g.add(smoke);

  const pt = new THREE.PointLight(0xff6222, 5.2, 16);
  pt.position.y = 1.4 * scale;
  g.add(pt);

  return { group: g, tongues, smoke, light: pt, scale, phase: Math.random() * 10 };
}

export function buildHeaven(scene, fx) {
  const root = new THREE.Group();
  scene.add(root);

  const plazaBeautifulMat = makePbrSet('marble_plaza', { repeatX: 12, repeatY: 12, roughness: 0.42, normalScale: 0.72 });
  const plazaDestroyedMat = makePbrSet('marble_ruined', { repeatX: 10, repeatY: 10, roughness: 0.80, normalScale: 1.35, emissiveMap: 'marble_ruined_em' });

  const foliageMat = makePbrSet('foliage_lush', { repeatX: 2, repeatY: 2, roughness: 0.82, normalScale: 0.9, color: 0xffffff });
  const foliageLitMat = makePbrSet('foliage_lush', { repeatX: 2, repeatY: 2, roughness: 0.80, normalScale: 0.8, color: 0xc2f292 });
  const planterMat = makePbrSet('castle_ivory', { repeatX: 2, repeatY: 1, roughness: 0.52, color: 0xf4efe4 });
  const goldPbr = getGoldTrimPbr(4, 2);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: goldPbr.map,
    normalMap: goldPbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: goldPbr.roughnessMap,
    roughness: 0.32,
    metalness: 0.88
  });
  const barkPbr = getBarkPbr(2, 3);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: barkPbr.map,
    normalMap: barkPbr.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.90
  });
  const rubbleMat = makePbrSet('island_rock', { repeatX: 1, repeatY: 1, roughness: 0.90, normalScale: 1.35, color: 0x5c4440 });

  // Cached PBR maps bound directly onto GLB Citadel / Astrolabe / Islands / Side Arches
  const glbIvoryMap = loadTex('./textures/castle_ivory.jpg', { repeatX: 3, repeatY: 3, srgb: true });
  const glbIvoryNrm = loadTex('./textures/castle_ivory_n.jpg', { repeatX: 3, repeatY: 3, srgb: false });
  const glbRoofMap = loadTex('./textures/roof_celestial.jpg', { repeatX: 3, repeatY: 3, srgb: true });
  const glbRoofNrm = loadTex('./textures/roof_celestial_n.jpg', { repeatX: 3, repeatY: 3, srgb: false });
  const glbRockMap = loadTex('./textures/island_rock.jpg', { repeatX: 3, repeatY: 3, srgb: true });
  const glbRockNrm = loadTex('./textures/island_rock_n.jpg', { repeatX: 3, repeatY: 3, srgb: false });
  const glbGrassMap = loadTex('./textures/foliage_lush.jpg', { repeatX: 3, repeatY: 3, srgb: true });
  const glbGrassNrm = loadTex('./textures/foliage_lush_n.jpg', { repeatX: 3, repeatY: 3, srgb: false });

  const bannerBeautifulTex = loadTex('./textures/banner_celestial.png', { clamp: true });
  const bannerDestroyedTex = loadTex('./textures/banner_ruined.png', { clamp: true });
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerBeautifulTex,
    transparent: true,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.54
  });

  const beautifulOnly = [];
  const destroyedOnly = [];
  const trackedMats = []; // { mat, beautiful, destroyed }
  const waterfalls = [];
  const trees = [];
  const floatingIslands = [];
  const banners = [];
  const firePlumes = [];
  const colliders = [];
  const npcs = [];

  function trackGLBMaterials(obj) {
    obj.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const m = o.material.clone();
      o.material = m;
      const n = m.name || '';
      if (n.includes('Ivory') || n.includes('Marble')) {
        m.map = glbIvoryMap; m.normalMap = glbIvoryNrm; m.normalScale = new THREE.Vector2(0.85, 0.85);
        m.needsUpdate = true;
        trackedMats.push({
          mat: m,
          b: { color: m.color.getHex(), em: 0x000000, ei: 0, rough: 0.58 },
          d: { color: 0x5e4542, em: 0x160404, ei: 0.18, rough: 0.86 }
        });
      } else if (n.includes('Roof')) {
        m.map = glbRoofMap; m.normalMap = glbRoofNrm; m.normalScale = new THREE.Vector2(1.05, 1.05);
        m.needsUpdate = true;
        trackedMats.push({
          mat: m,
          b: { color: m.color.getHex(), em: 0x000000, ei: 0, rough: 0.44 },
          d: { color: 0x2a1a22, em: 0x080002, ei: 0.1, rough: 0.78 }
        });
      } else if (n.includes('Gold')) {
        m.map = goldPbr.map; m.normalMap = goldPbr.normalMap; m.normalScale = new THREE.Vector2(0.55, 0.55);
        m.roughnessMap = goldPbr.roughnessMap; m.needsUpdate = true;
        trackedMats.push({
          mat: m,
          b: { color: 0xffffff, em: 0x000000, ei: 0, rough: 0.3, metal: 0.88 },
          d: { color: 0xa46c3a, em: 0x140602, ei: 0.12, rough: 0.56, metal: 0.62 }
        });
      } else if (n.includes('Glow') || n.includes('Water')) {
        trackedMats.push({
          mat: m,
          b: { color: 0x9ceaff, em: 0x42b4ff, ei: 0.92, rough: 0.12 },
          d: { color: 0xff3b28, em: 0xe61c14, ei: 1.45, rough: 0.18 }
        });
      } else if (n.includes('Grass')) {
        m.map = glbGrassMap; m.normalMap = glbGrassNrm; m.normalScale = new THREE.Vector2(0.95, 0.95);
        m.needsUpdate = true;
        trackedMats.push({
          mat: m,
          b: { color: 0xffffff, em: 0x000000, ei: 0, rough: 0.82 },
          d: { color: 0x4a3028, em: 0x000000, ei: 0, rough: 0.94 }
        });
      } else if (n.includes('Rock')) {
        m.map = glbRockMap; m.normalMap = glbRockNrm; m.normalScale = new THREE.Vector2(1.25, 1.25);
        m.needsUpdate = true;
        trackedMats.push({
          mat: m,
          b: { color: 0xbcb2a8, em: 0x161820, ei: 0.16, rough: 0.86 },
          d: { color: 0x5c3e3c, em: 0x120202, ei: 0.12, rough: 0.94 }
        });
      }
    });
  }

  // --- Ground Plaza with Golden Inlaid Radial Strips (Panel 2 & 4) ---
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(78, 72), plazaBeautifulMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.receiveShadow = true;
  root.add(plaza);

  for (const r of [8.2, 16.5, 25.5, 36.0]) {
    const inlay = new THREE.Mesh(new THREE.RingGeometry(r - 0.16, r + 0.16, 72), goldMat);
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.y = 0.015;
    root.add(inlay);
  }
  // Golden walkway border lines guiding eye directly from spawn toward the crystal fountain!
  for (const s of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 34), goldMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(s * 3.8, 0.018, 12.0);
    root.add(strip);
  }

  // --- Load All 4 Sculpted .glb World Assets ---
  let ready = false;
  let astrolabeRef = null;
  let citadelRef = null;
  const sideArchRefs = [];

  const loadPromise = Promise.all([
    loader.loadAsync('./models/citadel.glb'),
    loader.loadAsync('./models/astrolabe.glb'),
    loader.loadAsync('./models/floating_island.glb'),
    loader.loadAsync('./models/side_arch.glb')
  ]).then(([citGltf, astGltf, islGltf, archGltf]) => {
    // 1. GRAND PYRAMIDAL 9-SPIRE CITADEL (z = -38, focal centerpiece!)
    const cit = citGltf.scene;
    cit.position.set(0, 0, -40);
    cit.scale.setScalar(1.08);
    trackGLBMaterials(cit);
    root.add(cit);
    citadelRef = cit;
    colliders.push({ x: 0, z: -40, r: 16.5 });

    // 2. CENTRAL CELESTIAL ASTROLABE FOUNTAIN (z = -6.5)
    const ast = astGltf.scene;
    ast.position.set(0, 0, -6.5);
    ast.scale.setScalar(0.95);
    trackGLBMaterials(ast);
    root.add(ast);
    astrolabeRef = ast;
    colliders.push({ x: 0, z: -6.5, r: 5.8 });

    // 3. SIDE COLONNADE WING ARCHES framing left & right plaza (zero empty void!)
    const archSpots = [
      [-23.5, -16, 0.52],
      [ 23.5, -16, -0.52],
      [-29.0,   4, 1.32],
      [ 29.0,   4, -1.32]
    ];
    for (const [ax, az, ry] of archSpots) {
      const a = archGltf.scene.clone(true);
      a.position.set(ax, 0, az);
      a.rotation.y = ry;
      a.scale.setScalar(1.12);
      trackGLBMaterials(a);
      root.add(a);
      sideArchRefs.push(a);
      colliders.push({ x: ax, z: az, r: 6.0 });
    }

    // 4. FLOATING TEMPLE ISLANDS + Twin Cascading Waterfalls (Panel 2 & 3!)
    const islSpecs = [
      { x: -34, y: 31.5, z: -46, s: 1.18, wf: true,  tilt: -0.22 },
      { x:  35, y: 30.0, z: -44, s: 1.14, wf: true,  tilt:  0.24 },
      { x: -20, y: 38.0, z: -64, s: 0.62, wf: false, tilt:  0.18 },
      { x:  22, y: 36.5, z: -60, s: 0.58, wf: false, tilt: -0.20 }
    ];
    for (const sp of islSpecs) {
      const g = new THREE.Group();
      g.position.set(sp.x, sp.y, sp.z);
      const mesh = islGltf.scene.clone(true);
      mesh.scale.setScalar(sp.s);
      trackGLBMaterials(mesh);
      g.add(mesh);

      if (sp.wf) {
        const wTex = fx.waterfallTex.clone();
        wTex.needsUpdate = true;
        wTex.repeat.set(1, 2.2);
        const wMat = new THREE.MeshBasicMaterial({ map: wTex, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, color: 0xdff8ff });
        const wf = new THREE.Mesh(new THREE.PlaneGeometry(3.2 * sp.s, 23 * sp.s), wMat);
        wf.position.set(0, -11.5 * sp.s, 4.6 * sp.s);
        g.add(wf);
        beautifulOnly.push(wf);
        waterfalls.push({ tex: wTex });

        // Soft glowing mist cloud where waterfall hits air
        const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: fx.mistCloud, transparent: true, opacity: 0.62, depthWrite: false, color: 0xeaf8ff }));
        mist.position.set(0, -20.5 * sp.s, 4.6 * sp.s);
        mist.scale.set(10 * sp.s, 5.2 * sp.s, 1);
        g.add(mist);
        beautifulOnly.push(mist);
      }

      root.add(g);
      floatingIslands.push({ group: g, baseY: sp.y, baseTilt: sp.tilt, phase: Math.random() * 6 });
    }

    ready = true;
    // Re-apply current heaven state immediately so Destroyed works seamlessly after load
    setHeavenState(currentState);
  }).catch((err) => {
    console.error('Failed loading world GLBs', err);
  });

  // --- Soaring Central Heavenly Light Beam / Crimson Fracture Beam ---
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xa6efff,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 2.2, 110, 16, 1, true), beamMat);
  beam.position.set(0, 82, -43.2);
  root.add(beam);

  const beamHaloMat = new THREE.MeshBasicMaterial({
    color: 0x62d2ff,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const beamHalo = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 6.2, 110, 16, 1, true), beamHaloMat);
  beamHalo.position.set(0, 82, -43.2);
  root.add(beamHalo);

  // Soft sunlit sky glow behind the spire tip (Panel 2) + blood-moon vortex orb (Panel 3!)
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: fx.glowHalo, color: 0xbff2ff, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.75, depthWrite: false }));
  sunGlow.position.set(0, 56, -45);
  sunGlow.scale.set(28, 28, 1);
  root.add(sunGlow);
  beautifulOnly.push(sunGlow);

  const ruinOrb = new THREE.Sprite(new THREE.SpriteMaterial({ map: fx.glowHalo, color: 0xff2818, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.96, depthWrite: false }));
  ruinOrb.position.set(0, 62, -48);
  ruinOrb.scale.set(34, 34, 1);
  ruinOrb.visible = false;
  root.add(ruinOrb);
  destroyedOnly.push(ruinOrb);

  // --- Celestial Avenue Banners (Panel 2 & 3!) ---
  const bannerSpots = [
    [-8.2,  12.5, 0.28], [ 8.2,  12.5, -0.28],
    [-11.8, -1.5, 0.35], [11.8,  -1.5, -0.35],
    [-13.5, -18,  0.42], [13.5,  -18,  -0.42]
  ];
  for (const [bx, bz, ry] of bannerSpots) {
    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    g.rotation.y = ry;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 9.2, 10), goldMat);
    pole.position.y = 4.6;
    pole.castShadow = true;
    g.add(pole);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 10), goldMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 8.6, 0);
    g.add(bar);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 5.4), bannerMat);
    cloth.position.set(0, 5.8, 0.08);
    g.add(cloth);
    root.add(g);
    banners.push({ group: g, cloth });
  }

  // --- Lush Multi-Cluster Sunlit Trees in Stone Planters ---
  const treeSpots = [
    [-16.8,  9.5, 1.15], [ 16.8,  9.5, 1.12],
    [-19.5, -4.5, 1.25], [ 19.5, -4.5, 1.20],
    [-20.5, -22,  1.30], [ 20.5, -22,  1.35]
  ];
  for (const [tx, tz, sc] of treeSpots) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const planter = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.9, 3.4, 2, 0.12), planterMat);
    planter.position.y = 0.45;
    planter.receiveShadow = true;
    tg.add(planter);
    const pTrim = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.18, 3.6, 2, 0.05), goldMat);
    pTrim.position.y = 0.92;
    tg.add(pTrim);

    const treeBody = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * sc, 0.45 * sc, 3.6 * sc, 10), trunkMat);
    trunk.position.y = 2.4 * sc;
    trunk.castShadow = true;
    treeBody.add(trunk);
    // Layered sunlit canopy puffs (olive-emerald bright crown!)
    for (const [cx, cy, cz, cr, lit] of [
      [0, 4.9, 0, 2.0, true], [-1.3, 4.3, 0.6, 1.45, false], [1.3, 4.4, -0.5, 1.5, true],
      [0.4, 4.6, 1.2, 1.3, true], [-0.6, 5.5, -0.4, 1.35, true]
    ]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(cr * sc, 12, 10), lit ? foliageLitMat : foliageMat);
      puff.position.set(cx * sc, cy * sc, cz * sc);
      puff.scale.set(1.15, 0.85, 1.1);
      puff.castShadow = true;
      treeBody.add(puff);
    }
    tg.add(treeBody);
    root.add(tg);
    trees.push(treeBody);
    colliders.push({ x: tx, z: tz, r: 2.0 });
  }

  // --- Destroyed State: Jagged Broken Rubble & Multi-Tongue Fire Clusters (NO egg balloons!) ---
  const rubbleSpots = [
    [-8.5, 8.2, 1.0], [9.2, 7.6, 1.1], [-12.5, 1.5, 1.3], [13.0, 2.0, 1.2],
    [-6.0, -14.5, 1.2], [7.2, -16.0, 1.35], [-16.0, -12, 1.5], [16.5, -10, 1.4]
  ];
  for (const [rx, rz, rs] of rubbleSpots) {
    const slab = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * rs, 0), rubbleMat);
    slab.position.set(rx, 0.35 * rs, rz);
    slab.scale.set(1.35, 0.55, 1.1);
    slab.rotation.set(Math.random() * 0.5, Math.random() * 3, Math.random() * 0.4);
    slab.castShadow = true;
    slab.visible = false;
    root.add(slab);
    destroyedOnly.push(slab);
  }

  const fireSpots = [
    [-7.8, 7.5, 0.95], [8.8, 6.8, 1.0], [-14.2, -3.5, 1.2],
    [13.8, -5.0, 1.15], [-4.8, -16.2, 1.1], [6.2, -18.5, 1.25]
  ];
  for (const [fxX, fxZ, fs] of fireSpots) {
    const fc = makeFireCluster(fx, fs);
    fc.group.position.set(fxX, 0, fxZ);
    fc.group.visible = false;
    root.add(fc.group);
    destroyedOnly.push(fc.group);
    firePlumes.push(fc);
  }

  // --- NPCs (GLB Royal Guard + 2 Male & 2 Female Villagers) ---
  const guard = createGLBHero('guard', fx.contactShadow);
  guard.root.position.set(0, 0, 2.2);
  guard.root.rotation.y = Math.PI;
  root.add(guard.root);
  npcs.push(guard);

  const questMark = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: fx.glowHalo, color: 0xffe066, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.95, depthWrite: false })
  );
  questMark.position.set(0, 2.88, 2.2);
  questMark.scale.set(0.95, 0.95, 1);
  root.add(questMark);
  beautifulOnly.push(questMark);

  const villagerSpecs = [
    ['villager_f', -6.5,  5.2,  0.8],
    ['villager_m',  6.8,  3.8, -1.1],
    ['villager_m', -11.2, -9.5,  0.3],
    ['villager_f',  10.5, -8.5, -2.2]
  ];
  for (const [kind, nx, nz, ry] of villagerSpecs) {
    const v = createGLBHero(kind, fx.contactShadow);
    v.root.position.set(nx, 0, nz);
    v.root.rotation.y = ry;
    root.add(v.root);
    npcs.push(v);
    beautifulOnly.push(v.root);
  }

  // --- Glowing Golden Entrance Portal to Accessible Citadel Grand Hall (z = -22.8) ---
  const hallGate = new THREE.Group();
  hallGate.position.set(0, 0, -22.8);
  const gateGlowMat = new THREE.MeshBasicMaterial({
    color: 0xaef0ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const gateArch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 10, 28, Math.PI), goldMat);
  gateArch.position.y = 2.6;
  const gatePane = new THREE.Mesh(new THREE.CircleGeometry(2.5, 24, 0, Math.PI), gateGlowMat);
  gatePane.position.y = 2.6;
  const gateFloorRing = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 2.75, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  gateFloorRing.rotation.x = -Math.PI / 2;
  gateFloorRing.position.y = 0.05;
  hallGate.add(gateArch, gatePane, gateFloorRing);
  root.add(hallGate);

  // --- Animated Glowing Plaza Fairies fluttering around fountain & trees ---
  const plazaFairies = createFairySwarm(root, [
    { x: 0, y: 3.8, z: -6.5, rx: 4.8, rz: 4.2, ry: 0.55, color: 0x8ef2ff, scale: 1.05, speed: 0.72 },
    { x: -1.5, y: 4.6, z: -6.8, rx: 3.6, rz: 3.2, ry: 0.45, color: 0xffe684, scale: 0.95, speed: 0.95 },
    { x: -9.5, y: 3.2, z: 3.0, rx: 2.2, rz: 1.8, ry: 0.35, color: 0x9cf0d4, scale: 0.9, speed: 0.85 },
    { x: 9.8, y: 3.4, z: 3.5, rx: 2.0, rz: 2.2, ry: 0.38, color: 0xffd2f0, scale: 0.9, speed: 0.88 },
    { x: 0, y: 3.5, z: -20.5, rx: 3.0, rz: 1.2, ry: 0.4, color: 0xffe89e, scale: 1.0, speed: 1.1 },
    { x: 0, y: 4.2, z: -21.2, rx: 2.2, rz: 1.0, ry: 0.35, color: 0xaef2ff, scale: 0.88, speed: 1.25 }
  ], fx.glowHalo);
  beautifulOnly.push(plazaFairies.root);

  // --- STATE SWITCH: Beautiful <-> Destroyed ---
  let currentState = 'beautiful';
  function setHeavenState(state) {
    const ruined = state === 'destroyed';
    currentState = ruined ? 'destroyed' : 'beautiful';

    plaza.material = ruined ? plazaDestroyedMat : plazaBeautifulMat;
    bannerMat.map = ruined ? bannerDestroyedTex : bannerBeautifulTex;
    bannerMat.needsUpdate = true;

    foliageMat.color.setHex(ruined ? 0x4c3028 : 0xffffff);
    foliageLitMat.color.setHex(ruined ? 0x523228 : 0xc2f292);
    planterMat.color.setHex(ruined ? 0x604642 : 0xf4efe4);
    goldMat.color.setHex(ruined ? 0xa66e3a : 0xf0c24d);
    goldMat.metalness = ruined ? 0.58 : 0.88;

    beamMat.color.setHex(ruined ? 0xff281c : 0xa6efff);
    beamMat.opacity = ruined ? 0.85 : 0.72;
    beamHaloMat.color.setHex(ruined ? 0xe61414 : 0x62d2ff);
    beamHaloMat.opacity = ruined ? 0.42 : 0.34;

    for (const tm of trackedMats) {
      const cfg = ruined ? tm.d : tm.b;
      tm.mat.color.setHex(cfg.color);
      tm.mat.emissive.setHex(cfg.em);
      tm.mat.emissiveIntensity = cfg.ei;
      tm.mat.roughness = cfg.rough;
      if (cfg.metal !== undefined) tm.mat.metalness = cfg.metal;
    }

    for (const o of beautifulOnly) o.visible = !ruined;
    for (const o of destroyedOnly) o.visible = ruined;
    for (const t of trees) t.scale.y = ruined ? 0.72 : 1.0;
  }

  let tAccum = 0;
  function update(dt) {
    tAccum += dt;
    questMark.position.y = 2.88 + Math.sin(tAccum * 3.2) * 0.12;
    if (astrolabeRef) astrolabeRef.rotation.y += dt * 0.14;

    const ruined = currentState === 'destroyed';
    for (const fi of floatingIslands) {
      fi.group.position.y = fi.baseY + Math.sin(tAccum * 0.65 + fi.phase) * (ruined ? 0.25 : 0.68);
      fi.group.rotation.z = ruined ? fi.baseTilt * 1.45 : Math.sin(tAccum * 0.4 + fi.phase) * 0.015;
    }
    for (const b of banners) {
      b.cloth.rotation.x = Math.sin(tAccum * 2.2 + b.group.position.x) * (ruined ? 0.20 : 0.07);
    }
    for (const wf of waterfalls) wf.tex.offset.y += dt * 0.95;

    if (ruined) {
      for (const f of firePlumes) {
        for (const tg of f.tongues) {
          const flick = 0.84 + Math.sin(tAccum * 13 + tg.phase) * 0.18;
          tg.mesh.scale.set(tg.baseW * (0.94 + Math.cos(tAccum * 10 + tg.phase) * 0.08), tg.baseH * flick, 1);
          tg.mesh.position.y = tg.baseH * flick * 0.44;
        }
        f.smoke.position.y = 2.8 * f.scale + Math.sin(tAccum * 1.8 + f.phase) * 0.45;
        f.light.intensity = 5.0 + Math.sin(tAccum * 15 + f.phase) * 1.6;
      }
      ruinOrb.scale.setScalar(34 + Math.sin(tAccum * 3.0) * 3.5);
    }
    for (const n of npcs) n.update(dt);
    plazaFairies.update(dt);
    gateFloorRing.rotation.z += dt * 0.65;
  }

  return {
    root,
    readyPromise: loadPromise,
    isReady: () => ready && npcs.every((n) => n.isReady()),
    setHeavenState,
    getHeavenState: () => currentState,
    setVisible: (v) => { root.visible = v; },
    setQuestMarkVisible: (v) => { questMark.visible = v && currentState === 'beautiful'; },
    setNpcsVisible: (v) => {
      for (const n of npcs) n.root.visible = v;
      questMark.visible = v && currentState === 'beautiful';
      plazaFairies.setVisible(v && currentState === 'beautiful');
      hallGate.visible = v;
    },
    guardPos: { x: 0, z: 2.2 },
    hallDoorPos: { x: 0, z: -22.2 },
    colliders,
    update
  };
}
