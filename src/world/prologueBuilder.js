/**
 * ELYSIUM — Lightweight Animated Prologue Zones
 * 1. Cozy Cottage Bedroom ('house') — Bed, pillow, quilted blanket, morning sunbeam window, exit door.
 * 2. Eerie Village Market ('market') — Cobble lane, 4 striped stalls, lanterns, villagers waving at nothing
 *    and repeating the same unsettling phrase, north waterfall gateway leading straight to Heaven Plaza!
 */
import * as THREE from 'three';
import { createGLBHero } from './glbHero.js';
import { makePbrSet } from '../core/textures.js';
import { getBarkPbr, getGoldTrimPbr, getRoyalCarpetTex } from '../core/proceduralPbr.js';

function makeStripedAwningTex(c1, c2) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(i * 16, 0, 16, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildHouseInterior(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  const barkPbr = getBarkPbr(4, 4);
  const woodFloorMat = new THREE.MeshStandardMaterial({
    color: 0xc29264,
    map: barkPbr.map,
    normalMap: barkPbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.72
  });
  const wallMat = makePbrSet('castle_ivory', { repeatX: 3, repeatY: 2, roughness: 0.76, normalScale: 0.65, color: 0xf4e8d2 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x6b4528, map: barkPbr.map, roughness: 0.85 });
  const goldPbr = getGoldTrimPbr(2, 1);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0c258, map: goldPbr.map, roughness: 0.32, metalness: 0.8 });

  // Cozy room: 11m wide (x: -5.5..5.5), 13m long (z: -6.5..6.5), 4.6m tall
  const W = 11, L = 13, H = 4.6;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), woodFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Woven bedroom rug
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 5.2),
    new THREE.MeshStandardMaterial({ map: getRoyalCarpetTex(), color: 0xffe4b8, roughness: 0.9 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.02, -0.4);
  rug.receiveShadow = true;
  root.add(rug);

  // Walls
  const backW = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.35), wallMat);
  backW.position.set(0, H / 2, -L / 2);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.35, H, L), wallMat);
  leftW.position.set(-W / 2, H / 2, 0);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.35, H, L), wallMat);
  rightW.position.set(W / 2, H / 2, 0);
  const frontWL = new THREE.Mesh(new THREE.BoxGeometry(4.2, H, 0.35), wallMat);
  frontWL.position.set(-3.4, H / 2, L / 2);
  const frontWR = new THREE.Mesh(new THREE.BoxGeometry(4.2, H, 0.35), wallMat);
  frontWR.position.set(3.4, H / 2, L / 2);
  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, H - 2.9, 0.35), wallMat);
  frontTop.position.set(0, 2.9 + (H - 2.9) / 2, L / 2);
  root.add(backW, leftW, rightW, frontWL, frontWR, frontTop);

  // Timber ceiling + beams (seals room cleanly — no sky slit!)
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 0.4, L + 0.4),
    new THREE.MeshStandardMaterial({ color: 0x5c3c24, map: barkPbr.map, roughness: 0.9, side: THREE.DoubleSide })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  root.add(ceiling);
  for (const bz of [-4, 0, 4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(W, 0.28, 0.32), timberMat);
    beam.position.set(0, H - 0.14, bz);
    root.add(beam);
  }

  // Morning window on right wall + soft sunbeam shaft
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.1), new THREE.MeshBasicMaterial({ color: 0xfff2c2 }));
  winGlow.position.set(W / 2 - 0.2, 2.55, -2.0);
  winGlow.rotation.y = -Math.PI / 2;
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 3.0), timberMat);
  winFrame.position.set(W / 2 - 0.22, 2.55, -2.0);
  const shaft = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.2),
    new THREE.MeshBasicMaterial({ color: 0xffeeb0, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  shaft.position.set(W / 2 - 2.0, 1.5, -2.0);
  shaft.rotation.z = 0.55;
  root.add(winGlow, winFrame, shaft);

  // --- Cozy Wooden Bed (x = -2.4, z = -3.4) ---
  const bed = new THREE.Group();
  bed.position.set(-2.4, 0, -3.4);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 3.2), timberMat);
  frame.position.y = 0.28; frame.castShadow = true;
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.55, 0.22), timberMat);
  headboard.position.set(0, 0.78, -1.55); headboard.castShadow = true;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.34, 2.95), new THREE.MeshStandardMaterial({ color: 0xf7f0e4, roughness: 0.85 }));
  mattress.position.y = 0.65;
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.72), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }));
  pillow.position.set(0, 0.9, -1.02);
  const blanketMat = new THREE.MeshStandardMaterial({ color: 0x2a54a8, roughness: 0.86 });
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.24, 2.0), blanketMat);
  blanket.position.set(0, 0.82, 0.42);
  bed.add(frame, headboard, mattress, pillow, blanket);
  root.add(bed);
  colliders.push({ x: -2.4, z: -3.4, r: 1.75 });

  // Nightstand & glowing warm lamp
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), timberMat);
  stand.position.set(-0.65, 0.42, -4.45);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 8), brassMat);
  lampBase.position.set(-0.65, 1.05, -4.45);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.38, 10), new THREE.MeshBasicMaterial({ color: 0xffe49c }));
  shade.position.set(-0.65, 1.38, -4.45);
  const lampLight = new THREE.PointLight(0xffd284, 3.2, 14, 1.2);
  lampLight.position.set(-0.65, 2.0, -3.5);
  root.add(stand, lampBase, shade, lampLight);

  // Small dresser with mirror on opposite side
  const dresser = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 0.9), timberMat);
  dresser.position.set(3.2, 0.57, -5.2);
  root.add(dresser);
  colliders.push({ x: 3.2, z: -5.2, r: 1.3 });

  // Glowing sunlit cottage exit door (z = +6.28, unmistakable doorway!)
  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.8),
    new THREE.MeshBasicMaterial({ color: 0xffe89c, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
  );
  doorGlow.position.set(0, 1.4, L / 2 - 0.18);
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.28, 0.42), timberMat);
  doorFrameTop.position.set(0, 2.88, L / 2 - 0.2);
  for (const s of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.95, 0.42), timberMat);
    jamb.position.set(s * 1.32, 1.45, L / 2 - 0.2);
    root.add(jamb);
  }
  root.add(doorFrameTop, doorGlow);

  return {
    root,
    colliders,
    exitPos: { x: 0, z: 5.5 },
    bedPos: { x: -2.4, y: 0.78, z: -2.95 },
    standPos: { x: 0, z: 0.2 },
    clampPosition(p) {
      p.x = Math.max(-4.5, Math.min(4.5, p.x));
      p.z = Math.max(-5.4, Math.min(5.7, p.z));
    },
    clampCamera(camPos) {
      camPos.x = Math.max(-4.9, Math.min(4.9, camPos.x));
      camPos.z = Math.max(-5.9, Math.min(5.9, camPos.z));
      camPos.y = Math.max(1.2, Math.min(4.1, camPos.y));
    },
    setVisible: (v) => { root.visible = v; },
    update: () => {}
  };
}

export function buildMarketStreet(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];
  const npcs = [];
  const interactables = [];

  // Cobblestone lane
  const roadMat = makePbrSet('marble_plaza', { repeatX: 5, repeatY: 12, roughness: 0.7, normalScale: 0.9, color: 0xe6dcc8 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 42), roadMat);
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true;
  root.add(road);

  const grassMat = makePbrSet('foliage_lush', { repeatX: 6, repeatY: 10, roughness: 0.88, normalScale: 0.9, color: 0x92c872 });
  for (const s of [-1, 1]) {
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(16, 44), grassMat);
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(s * 15, -0.02, 0);
    lawn.receiveShadow = true;
    root.add(lawn);
  }

  const barkPbr = getBarkPbr(2, 2);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7b5232, map: barkPbr.map, roughness: 0.85 });
  const wallMat = makePbrSet('castle_ivory', { repeatX: 2, repeatY: 2, roughness: 0.72, color: 0xf4ead8 });
  const goldPbr = getGoldTrimPbr(2, 1);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0c252, map: goldPbr.map, roughness: 0.3, metalness: 0.82 });

  // 4 Market Stalls flanking the sunlit lane
  const stallDefs = [
    { x: -5.8, z: 6.5, c1: '#c83e32', c2: '#fff2d8', rot: Math.PI / 2 },
    { x: 5.8, z: 5.2, c1: '#2d68b8', c2: '#fff2d8', rot: -Math.PI / 2 },
    { x: -5.8, z: -4.2, c1: '#d89a28', c2: '#fff5e0', rot: Math.PI / 2 },
    { x: 5.8, z: -5.5, c1: '#388e56', c2: '#fff4da', rot: -Math.PI / 2 }
  ];
  for (const st of stallDefs) {
    const g = new THREE.Group();
    g.position.set(st.x, 0, st.z);
    g.rotation.y = st.rot;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.6), woodMat);
    counter.position.y = 0.55; counter.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.7, 0.25), wallMat);
    back.position.set(0, 1.35, -0.75);
    const awning = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 2.3),
      new THREE.MeshStandardMaterial({ map: makeStripedAwningTex(st.c1, st.c2), side: THREE.DoubleSide, roughness: 0.8 })
    );
    awning.position.set(0, 2.65, 0.15);
    awning.rotation.x = -Math.PI * 0.35;
    for (const px of [-1.9, 1.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.8, 6), woodMat);
      post.position.set(px, 1.4, 0.65);
      g.add(post);
    }
    g.add(counter, back, awning);
    root.add(g);
    colliders.push({ x: st.x, z: st.z, r: 2.2 });
  }

  // Stylized warm lanterns lining road
  for (const lz of [11, 2, -9]) {
    for (const s of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.5, 6), woodMat);
      pole.position.set(s * 3.8, 1.75, lz);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe49c }));
      orb.position.set(s * 3.8, 3.55, lz);
      root.add(pole, orb);
    }
  }

  // North Gateway Archway toward Town Center Waterfall / Fountain (z = -17.8)
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.32, 10, 28, Math.PI), goldMat);
  arch.position.set(0, 3.8, -17.8);
  const portalGlow = new THREE.Mesh(
    new THREE.CircleGeometry(4.0, 24, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xaef0ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
  );
  portalGlow.position.set(0, 3.8, -17.8);
  root.add(arch, portalGlow);

  // Cottage silhouette at south spawn behind player (z = 19.2)
  const cottage = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.4, 5.2), wallMat);
  cottage.position.set(0, 2.2, 19.8);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.8, 4), new THREE.MeshStandardMaterial({ color: 0x2c4e96, roughness: 0.65 }));
  roof.position.set(0, 5.8, 19.8); roof.rotation.y = Math.PI / 4;
  root.add(cottage, roof);

  // Uncanny Villagers — waving stiffly at EMPTY AIR & repeating the same eerie phrase!
  const npcDefs = [
    { id: 'mkt_bram', kind: 'villager_m', x: -3.2, z: 6.2, yaw: Math.PI * 0.48, eerieWave: false, label: 'Talk', sub: 'Merchant Bram' },
    { id: 'mkt_mira', kind: 'villager_f', x: 3.1, z: 4.5, yaw: Math.PI * 0.85, eerieWave: true, label: 'Talk', sub: 'Villager Mira' },
    { id: 'mkt_tomas', kind: 'villager_m', x: -2.9, z: -4.8, yaw: -Math.PI * 0.8, eerieWave: true, label: 'Talk', sub: 'Villager Tomas' }
  ];
  for (const n of npcDefs) {
    const rig = createGLBHero(n.kind, fx.contactShadow);
    rig.root.position.set(n.x, 0, n.z);
    rig.root.rotation.y = n.yaw;
    root.add(rig.root);
    npcs.push({ rig, baseYaw: n.yaw, eerieWave: n.eerieWave, phase: Math.random() * 6.28 });
    interactables.push({ id: n.id, x: n.x, z: n.z, r: 3.6, label: n.label, sub: n.sub });
    colliders.push({ x: n.x, z: n.z, r: 0.65 });
  }
  interactables.push({ id: 'to_plaza_fountain', x: 0, z: -17.2, r: 4.6, label: 'Approach', sub: 'Town Waterfall' });

  let t = 0;
  return {
    root,
    colliders,
    interactables,
    northGatePos: { x: 0, z: -17.2 },
    clampPosition(p) {
      p.x = Math.max(-7.8, Math.min(7.8, p.x));
      p.z = Math.max(-17.8, Math.min(16.0, p.z));
    },
    setVisible: (v) => { root.visible = v; },
    isReady: () => npcs.every((n) => n.rig.isReady()),
    update(dt) {
      if (!root.visible) return;
      t += dt;
      for (const n of npcs) {
        n.rig.update(dt, { speed: 0, running: false });
        // Uncanny robotic rocking/waving at NOTHING!
        if (n.eerieWave) {
          n.rig.root.rotation.z = Math.sin(t * 5.2 + n.phase) * 0.08;
          n.rig.root.rotation.y = n.baseYaw + Math.sin(t * 1.4 + n.phase) * 0.09;
        }
      }
    }
  };
}
