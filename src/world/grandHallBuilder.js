/**
 * ELYSIUM — Phase 3 Accessible Citadel Grand Hall Interior
 * Full vaulted ivory-marble & celestial-gold hall with stained-glass windows,
 * crystal chandelier, royal dais, Arch-Fairy Lumina, Captain Vael, Scholar Elira,
 * Royal Attendants, Hall Guards, and swirling glowing fairies.
 * Supports Beautiful & Destroyed states seamlessly!
 */
import * as THREE from 'three';
import { createGLBHero } from './glbHero.js';
import { createArchFairy, createFairySwarm } from './fairies.js';
import { makePbrSet } from '../core/textures.js';
import { getGoldTrimPbr, getStainedGlassTex, getRoyalCarpetTex } from '../core/proceduralPbr.js';

export function buildGrandHall(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const colliders = [];
  const npcs = [];
  const beautifulOnly = [];
  const braziers = [];

  // --- Max-detail PBR Materials following ART_BIBLE.md ---
  const floorMat = makePbrSet('marble_plaza', { repeatX: 6, repeatY: 8, roughness: 0.36, metalness: 0.08, normalScale: 0.78, color: 0xf8f3e8 });
  const wallMat = makePbrSet('castle_ivory', { repeatX: 4, repeatY: 2, roughness: 0.56, metalness: 0.04, normalScale: 0.92, color: 0xf8f4ec });
  const goldPbr = getGoldTrimPbr(3, 2);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: goldPbr.map,
    normalMap: goldPbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: goldPbr.roughnessMap,
    roughness: 0.3,
    metalness: 0.88
  });
  const carpetMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getRoyalCarpetTex(),
    roughness: 0.82,
    metalness: 0.05
  });
  const windowMat = new THREE.MeshBasicMaterial({ map: getStainedGlassTex() });
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x1c4da8, map: getRoyalCarpetTex(), roughness: 0.72, side: THREE.DoubleSide });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xaef0ff,
    emissive: 0x3eb4ff,
    emissiveIntensity: 1.05,
    roughness: 0.16,
    metalness: 0.18
  });

  // Hall bounds: width 28m (x: -14..14), length 38m (z: -19..19), height 14m
  const W = 28;
  const L = 38;
  const H = 13.5;

  // Marble Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Royal Sapphire Carpet Runner with Gold Borders
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(5.6, L - 6), carpetMat);
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.02, 1.0);
  carpet.receiveShadow = true;
  root.add(carpet);

  for (const s of [-1, 1]) {
    const border = new THREE.Mesh(new THREE.PlaneGeometry(0.26, L - 6), trimMat);
    border.rotation.x = -Math.PI / 2;
    border.position.set(s * 2.93, 0.026, 1.0);
    root.add(border);
  }

  // Outer Walls
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(W, H, 1.2), wallMat);
  wallBack.position.set(0, H / 2, -L / 2);
  wallBack.receiveShadow = true;
  root.add(wallBack);

  const wallFrontL = new THREE.Mesh(new THREE.BoxGeometry(10.5, H, 1.2), wallMat);
  wallFrontL.position.set(-8.75, H / 2, L / 2);
  const wallFrontR = new THREE.Mesh(new THREE.BoxGeometry(10.5, H, 1.2), wallMat);
  wallFrontR.position.set(8.75, H / 2, L / 2);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.6, H - 6.6, 1.2), wallMat);
  lintel.position.set(0, 6.6 + (H - 6.6) / 2, L / 2);
  root.add(wallFrontL, wallFrontR, lintel);

  // Literal Massive Carved Ivory-and-Gold Double Citadel Doors (NO flat glowing portal!)
  const ironGateMat = new THREE.MeshStandardMaterial({ color: 0x2f343f, metalness: 0.78, roughness: 0.35 });
  const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.65, metalness: 0.12 });
  for (const s of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.65, 6.2, 0.38), doorWoodMat);
    leaf.position.set(s * 1.36, 3.1, L / 2 - 0.5);
    const panelGold = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.8, 0.42), trimMat);
    panelGold.position.set(s * 1.36, 3.1, L / 2 - 0.5);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 16), trimMat);
    ring.position.set(s * 0.42, 2.65, L / 2 - 0.74);
    root.add(leaf, panelGold, ring);
    // Flanking iron gate bars on outer edges
    for (let bi = 0; bi < 4; bi++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.8, 6), ironGateMat);
      bar.position.set(s * (4.1 + bi * 0.38), 2.9, L / 2 - 0.52);
      root.add(bar);
    }
  }
  const exitPortalMat = new THREE.MeshBasicMaterial({ color: 0xbaf2ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
  const exitTransom = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24, 0, Math.PI), exitPortalMat);
  exitTransom.position.set(0, 6.3, L / 2 - 0.54);
  root.add(exitTransom);

  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.65, 1.6), trimMat);
  doorFrameTop.position.set(0, 6.55, L / 2 - 0.1);
  root.add(doorFrameTop);
  for (const s of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.6, 1.6), trimMat);
    jamb.position.set(s * 3.3, 3.3, L / 2 - 0.1);
    root.add(jamb);
  }

  for (const s of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, H, L), wallMat);
    sideWall.position.set(s * (W / 2), H / 2, 0);
    sideWall.receiveShadow = true;
    root.add(sideWall);

    // Tall Glowing Stained-Glass Windows along side walls
    for (const wz of [-11, -3, 5, 13]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7.6), windowMat);
      win.position.set(s * (W / 2 - 0.66), 6.2, wz);
      win.rotation.y = s === -1 ? Math.PI / 2 : -Math.PI / 2;
      root.add(win);

      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 8.0, 3.6), trimMat);
      arch.position.set(s * (W / 2 - 0.62), 6.2, wz);
      root.add(arch);

      // Soft angled sunbeam light shaft streaming inward
      const shaft = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 12),
        new THREE.MeshBasicMaterial({
          color: 0xbff2ff,
          transparent: true,
          opacity: 0.11,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      shaft.position.set(s * (W / 2 - 4.2), 4.6, wz);
      shaft.rotation.z = s * 0.62;
      root.add(shaft);
      beautifulOnly.push(shaft);
    }

    // Grand Marble Columns with Gold Capitals + Banners
    for (const cz of [-5, 2, 9, 15]) {
      const colX = s * 7.2;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 1.5), trimMat);
      base.position.set(colX, 0.35, cz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, H - 1.4, 14), wallMat);
      shaft.position.set(colX, H / 2, cz);
      shaft.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 1.6), trimMat);
      cap.position.set(colX, H - 0.85, cz);
      root.add(base, shaft, cap);
      colliders.push({ x: colX, z: cz, r: 0.92 });

      if (cz !== 15) {
        const ban = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 3.6), bannerMat);
        ban.position.set(colX - s * 0.62, 6.2, cz);
        ban.rotation.y = s === -1 ? Math.PI / 2 : -Math.PI / 2;
        root.add(ban);
      }
    }
  }

  // Vaulted Ceiling & Golden Transverse Ribs
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W + 2, L + 2), wallMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  root.add(ceiling);
  for (const rz of [-12, -5, 2, 9]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(W, 0.65, 0.75), trimMat);
    rib.position.set(0, H - 0.35, rz);
    root.add(rib);
  }

  // Great North Stained-Glass Rose Window behind Dais
  const northWin = new THREE.Mesh(new THREE.CircleGeometry(4.6, 32), windowMat);
  northWin.position.set(0, 7.6, -L / 2 + 0.68);
  root.add(northWin);
  const northRing = new THREE.Mesh(new THREE.TorusGeometry(4.75, 0.25, 10, 32), trimMat);
  northRing.position.set(0, 7.6, -L / 2 + 0.72);
  root.add(northRing);

  // Raised Royal Dais at North End (z = -12)
  const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.4, 0.45, 32), wallMat);
  dais1.position.set(0, 0.225, -12.0);
  dais1.receiveShadow = true;
  const daisRim = new THREE.Mesh(new THREE.TorusGeometry(6.9, 0.14, 8, 36), trimMat);
  daisRim.rotation.x = Math.PI / 2;
  daisRim.position.set(0, 0.44, -12.0);
  const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.42, 28), wallMat);
  dais2.position.set(0, 0.66, -12.0);
  dais2.receiveShadow = true;
  root.add(dais1, daisRim, dais2);

  // Miniature Spinning Seal-of-Heaven Astrolabe behind Arch-Fairy
  const miniAst = new THREE.Group();
  miniAst.position.set(0, 3.6, -15.4);
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 10, 32), trimMat);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.06, 10, 28), trimMat);
  r2.rotation.x = Math.PI / 3;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystalMat);
  miniAst.add(r1, r2, core);
  root.add(miniAst);

  // Grand Hanging Crystal Chandelier
  const chand = new THREE.Group();
  chand.position.set(0, 9.8, 0.5);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.8, 8), trimMat);
  chain.position.y = 1.9;
  const cRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.14, 10, 32), trimMat);
  cRing.rotation.x = Math.PI / 2;
  const cCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
  cCore.scale.set(0.7, 1.4, 0.7);
  chand.add(chain, cRing, cCore);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMat);
    drop.position.set(Math.cos(a) * 2.6, -0.35, Math.sin(a) * 2.6);
    chand.add(drop);
  }
  root.add(chand);

  // Warm Interior Lighting (keeps hall radiant without blowing out exposure)
  const hallLight = new THREE.PointLight(0xd8f4ff, 6.5, 42, 1.2);
  hallLight.position.set(0, 8.8, 0.5);
  root.add(hallLight);
  const daisLight = new THREE.PointLight(0xffe8b4, 5.2, 24, 1.2);
  daisLight.position.set(0, 5.2, -11.5);
  root.add(daisLight);

  // Twin Golden Braziers flanking the Dais
  for (const s of [-1, 1]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.34, 1.15, 12), trimMat);
    bowl.position.set(s * 5.2, 0.575, -8.5);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMat);
    orb.position.set(s * 5.2, 1.48, -8.5);
    root.add(bowl, orb);
    braziers.push(orb);
    colliders.push({ x: s * 5.2, z: -8.5, r: 0.78 });
  }

  // --- HALL INHABITANTS (Arch-Fairy, Captain, Scholar, Guards, Attendants) ---
  const lumina = createArchFairy(fx.glowHalo);
  lumina.root.position.set(0, 0.88, -11.8);
  root.add(lumina.root);

  const captain = createGLBHero('guard', fx.contactShadow);
  captain.root.position.set(-3.8, 0, 10.6);
  captain.root.rotation.y = 0.6;
  root.add(captain.root);
  npcs.push(captain);

  const guardR = createGLBHero('guard', fx.contactShadow);
  guardR.root.position.set(3.8, 0, 10.6);
  guardR.root.rotation.y = -0.6;
  root.add(guardR.root);
  npcs.push(guardR);

  const scholar = createGLBHero('villager_f', fx.contactShadow);
  scholar.root.position.set(-4.9, 0, -2.5);
  scholar.root.rotation.y = 1.25;
  root.add(scholar.root);
  npcs.push(scholar);

  const attendM = createGLBHero('villager_m', fx.contactShadow);
  attendM.root.position.set(5.1, 0, -1.8);
  attendM.root.rotation.y = -1.2;
  root.add(attendM.root);
  npcs.push(attendM);

  const attendF = createGLBHero('villager_f', fx.contactShadow);
  attendF.root.position.set(4.5, 0, -11.2);
  attendF.root.rotation.y = -1.0;
  root.add(attendF.root);
  npcs.push(attendF);

  const attendM2 = createGLBHero('villager_m', fx.contactShadow);
  attendM2.root.position.set(-4.5, 0, -11.2);
  attendM2.root.rotation.y = 1.0;
  root.add(attendM2.root);
  npcs.push(attendM2);

  // Swirling Glowing Fairies inside the Grand Hall!
  const fairies = createFairySwarm(root, [
    { x: 0, y: 3.4, z: -11.2, rx: 3.2, rz: 2.2, ry: 0.45, color: 0xffe484, scale: 1.05, speed: 0.85 },
    { x: 0, y: 4.1, z: -11.4, rx: 2.5, rz: 1.8, ry: 0.4, color: 0x8ef0ff, scale: 0.95, speed: 1.05 },
    { x: 0, y: 7.4, z: 0.5, rx: 4.2, rz: 3.4, ry: 0.55, color: 0xbaf6ff, scale: 1.0, speed: 0.65 },
    { x: -4.2, y: 3.0, z: -2.5, rx: 1.5, rz: 1.4, ry: 0.35, color: 0x9cf0d4, scale: 0.88, speed: 1.15 },
    { x: 4.4, y: 3.2, z: 2.0, rx: 1.6, rz: 1.5, ry: 0.35, color: 0xffd2f0, scale: 0.88, speed: 0.95 },
    { x: 0, y: 4.4, z: 8.8, rx: 3.4, rz: 1.8, ry: 0.4, color: 0xffe89e, scale: 0.92, speed: 0.8 }
  ], fx.glowHalo);

  // --- 7 NAMED CIRCULAR WALK-IN PORTAL RINGS (stepping/jumping into any ring teleports!) ---
  function makePortalVortexTex(hexStr, coreHex) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, coreHex);
    g.addColorStop(0.75, hexStr);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const a0 = i * (Math.PI / 2);
      ctx.arc(64, 64, 18 + i * 10, a0, a0 + Math.PI * 1.15);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeRingLabelSprite(label, colorHex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(10,16,32,0.82)';
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(10, 8, 236, 48, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff8e6';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 33);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(2.9, 0.72, 1);
    return sp;
  }

  const RING_DEFS = [
    { realmId: 'verdant', label: 'VERDANT', color: '#4ee678', core: '#c2ffca', hex: 0x38d868 },
    { realmId: 'infernal', label: 'INFERNAL', color: '#ff6432', core: '#ffd28e', hex: 0xff4c24 },
    { realmId: 'frozen', label: 'FROZEN', color: '#5ee8ff', core: '#e6fcff', hex: 0x4ad8ff },
    { realmId: 'abyssal', label: 'ABYSSAL', color: '#4284ff', core: '#b6d8ff', hex: 0x2e6eff },
    { realmId: 'forgotten', label: 'FORGOTTEN', color: '#e6a84c', core: '#fff0be', hex: 0xd89432 },
    { realmId: 'storm', label: 'STORM', color: '#b474ff', core: '#e8d4ff', hex: 0x9b54ff },
    { realmId: 'corrupted', label: 'CORRUPTED', color: '#ff3c62', core: '#ffc2d2', hex: 0xe62048 }
  ];
  const portalRings = [];
  for (let i = 0; i < RING_DEFS.length; i++) {
    const def = RING_DEFS[i];
    const tNorm = i / (RING_DEFS.length - 1); // 0..1
    const angle = (tNorm - 0.5) * Math.PI * 0.86; // unobstructed majestic semicircle behind Lumina!
    const rx = Math.sin(angle) * 11.4;
    const rz = -9.2 - Math.cos(angle) * 7.6;

    const rg = new THREE.Group();
    rg.position.set(rx, 0, rz);
    rg.rotation.y = -angle;

    // Stone base pedestal anchored cleanly on marble floor
    const ped = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 1.05), wallMat);
    ped.position.y = 0.18;
    const pedTrim = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.1, 1.15), trimMat);
    pedTrim.position.y = 0.36;
    rg.add(ped, pedTrim);

    // Outer circular golden portal ring
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf6cf62, emissive: def.hex, emissiveIntensity: 0.48, roughness: 0.24, metalness: 0.86
    });
    const outer = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.14, 12, 32), ringMat);
    outer.position.y = 1.78;
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: def.hex }));
    innerRim.position.y = 1.78;

    // Swirling circular vortex disc (walk/jump right through!)
    const vortex = new THREE.Mesh(
      new THREE.CircleGeometry(1.18, 28),
      new THREE.MeshBasicMaterial({
        map: makePortalVortexTex(def.color, def.core),
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    vortex.position.y = 1.78;

    // Floating crisp name plaque right above each ring
    const plaque = makeRingLabelSprite(def.label, def.color);
    plaque.position.set(0, 3.68, 0);

    rg.add(outer, innerRim, vortex, plaque);
    root.add(rg);
    portalRings.push({ realmId: def.realmId, label: def.label, x: rx, z: rz, r: 1.75, vortex, innerRim });
  }

  // NPC interaction directory inside Grand Hall
  const interactables = [
    { id: 'exit_hall', label: 'Exit', sub: 'Heaven Plaza', x: 0, z: 16.8, r: 3.6 },
    { id: 'lumina', label: 'Talk', sub: 'Arch-Fairy Lumina', x: 0, z: -10.8, r: 7.4 },
    { id: 'captain', label: 'Talk', sub: 'Guard Captain Vael', x: -3.8, z: 10.6, r: 3.8 },
    { id: 'scholar', label: 'Talk', sub: 'Scholar Elira', x: -4.9, z: -2.5, r: 3.8 }
  ];

  function setHeavenState(state) {
    const ruined = state === 'destroyed';
    floorMat.color.setHex(ruined ? 0x3b2d2e : 0xf0eadb);
    wallMat.color.setHex(ruined ? 0x453233 : 0xf5f1e6);
    trimMat.color.setHex(ruined ? 0x9e7036 : 0xe6bc52);
    carpetMat.color.setHex(ruined ? 0x5c141c : 0x1a449a);
    windowMat.color.setHex(ruined ? 0xff4632 : 0xbaf0ff);
    bannerMat.color.setHex(ruined ? 0x5e141c : 0x1c4da8);
    crystalMat.color.setHex(ruined ? 0xff624a : 0xaef0ff);
    crystalMat.emissive.setHex(ruined ? 0xd61e1e : 0x3eb4ff);
    hallLight.color.setHex(ruined ? 0xff6442 : 0xd8f4ff);
    daisLight.color.setHex(ruined ? 0xff3b28 : 0xffe8b4);
    exitPortalMat.color.setHex(ruined ? 0xff6446 : 0xbaf2ff);
    for (const o of beautifulOnly) o.visible = !ruined;
  }

  let t = 0;
  function update(dt) {
    if (!root.visible) return;
    t += dt;
    miniAst.rotation.y += dt * 0.45;
    r2.rotation.z += dt * 0.7;
    chand.rotation.y += dt * 0.16;
    for (const b of braziers) {
      b.rotation.y += dt * 1.4;
      b.position.y = 1.48 + Math.sin(t * 2.5 + b.position.x) * 0.1;
    }
    lumina.update(dt);
    fairies.update(dt);
    for (const pr of portalRings) {
      pr.vortex.rotation.z += dt * 1.15;
      pr.innerRim.rotation.z -= dt * 0.45;
    }
    for (const n of npcs) n.update(dt);
  }

  return {
    root,
    colliders,
    interactables,
    portalRings,
    clampPosition(pos) {
      pos.x = Math.max(-W / 2 + 1.3, Math.min(W / 2 - 1.3, pos.x));
      pos.z = Math.max(-L / 2 + 1.8, Math.min(L / 2 - 1.5, pos.z));
    },
    getFloorY(x, z) {
      const d = Math.hypot(x, z + 12.0);
      if (d < 4.3) return 0.87;
      if (d < 7.0) return 0.45;
      return 0;
    },
    clampCamera(camPos) {
      camPos.x = Math.max(-W / 2 + 1.6, Math.min(W / 2 - 1.6, camPos.x));
      camPos.z = Math.max(-L / 2 + 1.6, Math.min(L / 2 - 1.15, camPos.z));
      camPos.y = Math.max(0.85, Math.min(H - 1.2, camPos.y));
    },
    setVisible(v) { root.visible = v; },
    setHeavenState,
    isReady: () => npcs.every((n) => n.isReady()),
    luminaPos: { x: 0, z: -11.8 },
    update
  };
}
