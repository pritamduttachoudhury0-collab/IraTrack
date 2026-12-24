/**
 * ELYSIUM — Crafted Prologue Zones (Continuous Village + Detailed Architecture)
 * 1. Cozy Cottage Bedroom ('house') — Grounded timber room, morning window mullions,
 *    bookshelf, framed art, royal bed, dresser, sunlit front doorway.
 * 2. Continuous Village Market ('market') — Seamless 260m rolling meadow + misty hillside ring,
 *    unobstructed cobblestone avenue, charming side-facing Hero's Cottage + 5 flanking cottages
 *    (stone plinth, half-timber beams, pitched tiled gable roofs, recessed doors, mullioned windows,
 *    flower boxes, chimneys), 4 brightly lit honey-oak market stalls packed with 3D merchandise,
 *    properly proportioned iron-and-stone street lanterns, thick carved stone north waterfall archway,
 *    wooden fences, barrels, crates, multi-puff trees, and naturally positioned villagers with lively idles.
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
    ctx.fillRect(i * 16, 0, 16, 56);
    // Scalloped trim edge
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.beginPath();
    ctx.arc(i * 16 + 8, 56, 8, 0, Math.PI);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWindowGlowTex(warm = true) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 30, 4, 32, 32, 38);
  if (warm) {
    g.addColorStop(0, '#fff7d4');
    g.addColorStop(0.65, '#ffdc8a');
    g.addColorStop(1, '#c9964c');
  } else {
    g.addColorStop(0, '#e8f6ff');
    g.addColorStop(0.7, '#9ac6e8');
    g.addColorStop(1, '#5882a6');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  // Crisp dark oak window mullions
  ctx.fillStyle = '#4f3520';
  ctx.fillRect(30, 0, 4, 64);
  ctx.fillRect(0, 30, 64, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPitchedGableRoof(w, d, ridgeH, mat, trimMat) {
  const group = new THREE.Group();
  const overhangW = 0.55;
  const overhangD = 0.45;
  const halfW = w / 2 + overhangW;
  const slopeLen = Math.hypot(halfW, ridgeH);
  const angle = Math.atan2(ridgeH, halfW);
  const roofD = d + overhangD * 2;

  for (const s of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.22, roofD), mat);
    slab.position.set(s * (halfW / 2), ridgeH / 2, 0);
    slab.rotation.z = -s * angle;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);

    // Timber fascia board along outer eaves
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, roofD + 0.04), trimMat);
    fascia.position.set(s * halfW, 0.02, 0);
    group.add(fascia);
  }

  // Ridge beam capping roof peak cleanly
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, roofD + 0.12), trimMat);
  ridge.position.y = ridgeH + 0.06;
  group.add(ridge);

  // Triangular gable walls closing front & back ends so NOTHING floats!
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, ridgeH - 0.02);
  shape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false });
  const gMat = new THREE.MeshStandardMaterial({ color: 0xf4ead6, roughness: 0.78 });
  for (const s of [-1, 1]) {
    const g = new THREE.Mesh(gableGeo, gMat);
    g.position.set(0, 0, s * (d / 2) - (s > 0 ? 0.24 : 0));
    g.castShadow = true;
    group.add(g);
  }
  return group;
}

/**
 * Reusable detailed medieval-celestial cottage (front faces local +Z!).
 */
function buildDetailedCottage({ w = 6.6, h = 3.55, d = 5.4, roofColor = 0x355c9e, isHero = false, mats }) {
  const g = new THREE.Group();
  const plinthH = 0.45;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, plinthH, d + 0.3), mats.stone);
  plinth.position.y = plinthH / 2;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.plaster);
  body.position.y = plinthH + h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Half-timber oak framing (corner posts + mid-rail + top plate)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, h + 0.04, 0.24), mats.oakDark);
      post.position.set(sx * (w / 2 - 0.04), plinthH + h / 2, sz * (d / 2 - 0.04));
      g.add(post);
    }
  }
  const railFront = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.2, 0.16), mats.oakDark);
  railFront.position.set(0, plinthH + h - 0.1, d / 2 + 0.03);
  const railBack = railFront.clone();
  railBack.position.z = -d / 2 - 0.03;
  const midBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.16, d + 0.12), mats.oakDark);
  midBand.position.y = plinthH + 2.15;
  g.add(railFront, railBack, midBand);

  // Pitched overhanging gable roof flush on top of wall body
  const roofMat = makePbrSet('roof_celestial', { repeatX: 2.5, repeatY: 1.5, roughness: 0.62, normalScale: 0.8, color: roofColor });
  const roof = buildPitchedGableRoof(w, d, 2.25, roofMat, mats.oakDark);
  roof.position.y = plinthH + h - 0.04;
  g.add(roof);

  // Stone chimney rising solidly through right roof slope
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.8, 0.85), mats.stone);
  chim.position.set(w * 0.28, plinthH + h + 1.15, -d * 0.18);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.18, 1.06), mats.stoneDark);
  chimCap.position.set(w * 0.28, plinthH + h + 2.58, -d * 0.18);
  g.add(chim, chimCap);

  // Front stone porch steps + recessed oak plank door + brass ring + awning + lantern
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 1.25), mats.stone);
  step1.position.set(0, 0.12, d / 2 + 0.62);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 0.72), mats.stone);
  step2.position.set(0, 0.34, d / 2 + 0.36);
  const doorSurround = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.38, 0.22), mats.stoneDark);
  doorSurround.position.set(0, plinthH + 1.16, d / 2 + 0.06);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.15, 0.14), mats.oakWarm);
  door.position.set(0, plinthH + 1.08, d / 2 + 0.14);
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.gold);
  handle.position.set(0.42, plinthH + 1.05, d / 2 + 0.24);
  // Porch canopy supported by 2 timber brackets
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 1.05), roofMat);
  porchRoof.position.set(0, plinthH + 2.55, d / 2 + 0.48);
  porchRoof.rotation.x = 0.28;
  for (const s of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.25, 6), mats.oakDark);
    col.position.set(s * 0.92, plinthH + 1.2, d / 2 + 0.85);
    g.add(col);
  }
  g.add(step1, step2, doorSurround, door, handle, porchRoof);

  // Warm porch wall lantern beside door
  const lanternBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), mats.lampGlow);
  lanternBody.position.set(1.06, plinthH + 1.75, d / 2 + 0.22);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.14, 4), mats.iron);
  lanternCap.position.set(1.06, plinthH + 1.94, d / 2 + 0.22);
  lanternCap.rotation.y = Math.PI / 4;
  g.add(lanternBody, lanternCap);

  // Mullioned front windows + sills + blooming flower boxes
  for (const s of [-1, 1]) {
    const wx = s * (w * 0.31);
    const wy = plinthH + 1.55;
    const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 0.14), mats.oakDark);
    wFrame.position.set(wx, wy, d / 2 + 0.05);
    const wPane = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), mats.winWarm);
    wPane.position.set(wx, wy, d / 2 + 0.13);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.18, 0.34), mats.oakWarm);
    sill.position.set(wx, wy - 0.64, d / 2 + 0.18);
    // Flower blooms in box
    const bloomColors = isHero ? [0xf26478, 0xffd258, 0x7cb8ff] : [0xf47a8e, 0xffbe52, 0xb88cf5];
    for (let bi = -1; bi <= 1; bi++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 6, 6),
        new THREE.MeshStandardMaterial({ color: bloomColors[bi + 1], roughness: 0.7 })
      );
      fl.position.set(wx + bi * 0.3, wy - 0.48, d / 2 + 0.26);
      g.add(fl);
    }
    g.add(wFrame, wPane, sill);
  }

  // Side mullioned windows so house looks great from EVERY angle
  for (const s of [-1, 1]) {
    const swFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 1.1), mats.oakDark);
    swFrame.position.set(s * (w / 2 + 0.04), plinthH + 1.55, 0);
    const swPane = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), mats.winCool);
    swPane.position.set(s * (w / 2 + 0.12), plinthH + 1.55, 0);
    swPane.rotation.y = s * Math.PI / 2;
    g.add(swFrame, swPane);
  }

  return g;
}

/**
 * Reusable detailed wooden market stall with warm honey-oak frame,
 * striped scalloped cloth awning, crate shelf, and recognizable 3D goods!
 */
function buildMarketStall(kind, c1, c2, mats) {
  const g = new THREE.Group();
  const W = 3.6, D = 1.5, counterH = 1.0, roofH = 2.65;

  // Ground stone curb under stall
  const base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.08, D + 0.2), mats.stone);
  base.position.y = 0.04;
  base.receiveShadow = true;
  g.add(base);

  // Bright warm honey-oak counter box (NO pitch black rectangle!)
  const body = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, counterH - 0.08, D - 0.22), mats.oakWarm);
  body.position.set(0, counterH / 2 + 0.02, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Lighter plank apron panels on front face for authentic carpenter look
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.6, counterH - 0.26, 0.06), mats.oakLight);
    slat.position.set(i * 0.66, counterH / 2, D / 2 - 0.09);
    g.add(slat);
  }

  // Thick counter top overhanging lip
  const top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.18, 0.11, D + 0.16), mats.oakLight);
  top.position.set(0, counterH + 0.04, 0.03);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // 4 solid corner timber posts supporting the awning
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ph = sz < 0 ? roofH + 0.28 : roofH - 0.12;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, ph, 0.14), mats.oakDark);
      post.position.set(sx * (W / 2 - 0.08), ph / 2, sz * (D / 2 - 0.08));
      post.castShadow = true;
      g.add(post);
    }
  }

  // Back display rail & cross-shelf
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 1.45, 0.12), mats.oakWarm);
  backWall.position.set(0, counterH + 0.72, -D / 2 + 0.12);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 0.25, 0.08, 0.42), mats.oakLight);
  shelf.position.set(0, counterH + 0.62, -D / 2 + 0.34);
  g.add(backWall, shelf);

  // Striped cloth awning sloped warmly toward street + hanging valence
  const awningTex = makeStripedAwningTex(c1, c2);
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, side: THREE.DoubleSide, roughness: 0.78 });
  const awning = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.36, D + 0.95), awningMat);
  awning.position.set(0, roofH + 0.06, 0.18);
  awning.rotation.x = -Math.PI * 0.42;
  awning.castShadow = true;
  g.add(awning);

  // Hanging brass corner lantern on front post
  const lOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.lampGlow);
  lOrb.position.set(W / 2 - 0.08, roofH - 0.35, D / 2 + 0.06);
  g.add(lOrb);

  // --- Recognizable 3D Merchandise per Stall Kind ---
  const yTop = counterH + 0.12;
  if (kind === 'fruit') {
    const crates = [
      { x: -1.1, col: 0xd9382e }, // apples
      { x: -0.35, col: 0xf48c24 }, // oranges
      { x: 0.4, col: 0x7bc244 }, // pears
      { x: 1.15, col: 0xd29c54 } // rustic bread loaves
    ];
    for (const c of crates) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.56), mats.oakDark);
      box.position.set(c.x, yTop + 0.09, 0.15);
      g.add(box);
      const itemMat = new THREE.MeshStandardMaterial({ color: c.col, roughness: 0.45 });
      if (c.col === 0xd29c54) {
        for (const lx of [-0.14, 0.14]) {
          const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), itemMat);
          loaf.scale.set(1, 0.65, 1.3);
          loaf.position.set(c.x + lx, yTop + 0.22, 0.15);
          g.add(loaf);
        }
      } else {
        for (let r = 0; r < 5; r++) {
          const f = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 7), itemMat);
          f.position.set(c.x + ((r % 3) - 1) * 0.17, yTop + 0.22 + (r > 2 ? 0.11 : 0), 0.15 + (Math.floor(r / 3) - 0.5) * 0.18);
          g.add(f);
        }
      }
    }
  } else if (kind === 'potions') {
    const cols = [0x3aa8ff, 0xff486a, 0x48dc7e, 0xffbc38, 0xa864ff, 0x38e4d8];
    for (let i = 0; i < 6; i++) {
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.11, 0.28, 8),
        new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.45, roughness: 0.18 })
      );
      const onShelf = i >= 3;
      const bx = onShelf ? (i - 4) * 0.72 : (i - 1) * 0.78;
      bottle.position.set(bx, onShelf ? counterH + 0.8 : yTop + 0.14, onShelf ? -D / 2 + 0.34 : 0.12);
      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 6), mats.oakDark);
      cork.position.copy(bottle.position); cork.position.y += 0.17;
      g.add(bottle, cork);
    }
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), new THREE.MeshStandardMaterial({ color: 0xf4e4be, roughness: 0.85 }));
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(0.95, yTop + 0.06, 0.22);
    g.add(scroll);
  } else if (kind === 'flowers') {
    const potMat = new THREE.MeshStandardMaterial({ color: 0xb85e38, roughness: 0.82 });
    const fCols = [0xf2648c, 0xffd248, 0xa474f4, 0xff8c52, 0xffffff];
    for (let i = 0; i < 5; i++) {
      const px = -1.25 + i * 0.62;
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.26, 8), potMat);
      pot.position.set(px, yTop + 0.13, i % 2 === 0 ? 0.2 : -0.18);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), mats.foliage);
      leaf.position.set(px, yTop + 0.32, pot.position.z);
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 7), new THREE.MeshStandardMaterial({ color: fCols[i], roughness: 0.6 }));
      petal.position.set(px, yTop + 0.46, pot.position.z);
      g.add(pot, leaf, petal);
    }
  } else {
    // Textiles, folded silks & lanterns
    const bolts = [
      { x: -1.1, col: 0x3558b8 },
      { x: -0.45, col: 0xd93c44 },
      { x: 0.2, col: 0xe6a82e },
      { x: 0.85, col: 0x2f8f6e }
    ];
    for (const b of bolts) {
      const roll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.56, 10),
        new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.65 })
      );
      roll.rotation.x = Math.PI / 2;
      roll.position.set(b.x, yTop + 0.13, 0.08);
      g.add(roll);
    }
    const brassLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.32, 8), mats.gold);
    brassLamp.position.set(1.38, yTop + 0.16, 0.18);
    g.add(brassLamp);
  }

  return g;
}

function buildStreetLantern(mats) {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 6), mats.stoneDark);
  plinth.position.y = 0.225;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 2.35, 8), mats.iron);
  pole.position.y = 1.62;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.07), mats.iron);
  arm.position.set(0.24, 2.75, 0);
  const cageTop = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 4), mats.iron);
  cageTop.position.set(0.46, 2.72, 0); cageTop.rotation.y = Math.PI / 4;
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), mats.lampGlow);
  bulb.position.set(0.46, 2.52, 0);
  const cageBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.24), mats.iron);
  cageBase.position.set(0.46, 2.36, 0);
  g.add(plinth, pole, arm, cageTop, bulb, cageBase);
  return g;
}

function buildStylizedTree(mats, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.4, 7), mats.oakDark);
  trunk.position.y = 1.2; trunk.castShadow = true;
  g.add(trunk);
  const puffs = [
    [0, 3.0, 0, 1.35],
    [0.75, 2.55, 0.35, 0.95],
    [-0.7, 2.6, -0.35, 0.98],
    [0.2, 3.7, -0.25, 0.9]
  ];
  for (const [px, py, pz, r] of puffs) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mats.foliage);
    p.position.set(px, py, pz);
    p.castShadow = true;
    g.add(p);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildHouseInterior(scene, fx) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const colliders = [];

  const barkPbr = getBarkPbr(4, 4);
  const woodFloorMat = new THREE.MeshStandardMaterial({
    color: 0xd0a272,
    map: barkPbr.map,
    normalMap: barkPbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.72
  });
  const wallMat = makePbrSet('castle_ivory', { repeatX: 3, repeatY: 2, roughness: 0.76, normalScale: 0.55, color: 0xf6ecd8 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x7a5030, map: barkPbr.map, roughness: 0.8 });
  const goldPbr = getGoldTrimPbr(2, 1);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0c258, map: goldPbr.map, roughness: 0.32, metalness: 0.8 });

  const W = 11, L = 13, H = 4.6;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), woodFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 5.2),
    new THREE.MeshStandardMaterial({ map: getRoyalCarpetTex(), color: 0xffe4b8, roughness: 0.9 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.02, -0.4);
  rug.receiveShadow = true;
  root.add(rug);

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

  // Sealed timber ceiling + oak beams
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 0.4, L + 0.4),
    new THREE.MeshStandardMaterial({ color: 0x6b472b, map: barkPbr.map, roughness: 0.88, side: THREE.DoubleSide })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  root.add(ceiling);
  for (const bz of [-4, 0, 4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(W, 0.28, 0.32), timberMat);
    beam.position.set(0, H - 0.14, bz);
    root.add(beam);
  }

  // Mullioned morning window on right wall + sunbeam
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.0),
    new THREE.MeshBasicMaterial({ map: makeWindowGlowTex(true) })
  );
  winGlow.position.set(W / 2 - 0.2, 2.55, -2.0);
  winGlow.rotation.y = -Math.PI / 2;
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 2.85), timberMat);
  winFrame.position.set(W / 2 - 0.22, 2.55, -2.0);
  const shaft = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 5.0),
    new THREE.MeshBasicMaterial({ color: 0xffeeb0, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  shaft.position.set(W / 2 - 2.0, 1.5, -2.0);
  shaft.rotation.z = 0.55;
  root.add(winGlow, winFrame, shaft);

  // Cozy Wooden Bed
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
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.24, 2.0), new THREE.MeshStandardMaterial({ color: 0x2a54a8, roughness: 0.86 }));
  blanket.position.set(0, 0.82, 0.42);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.26, 0.28), new THREE.MeshStandardMaterial({ color: 0xf7f0e4, roughness: 0.84 }));
  trim.position.set(0, 0.83, -0.48);
  bed.add(frame, headboard, mattress, pillow, blanket, trim);
  root.add(bed);
  colliders.push({ x: -2.4, z: -3.4, r: 1.75 });

  // Nightstand & warm lamp
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), timberMat);
  stand.position.set(-0.65, 0.42, -4.45);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 8), brassMat);
  lampBase.position.set(-0.65, 1.05, -4.45);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.38, 10), new THREE.MeshBasicMaterial({ color: 0xffe49c }));
  shade.position.set(-0.65, 1.38, -4.45);
  const lampLight = new THREE.PointLight(0xffd284, 3.2, 14, 1.2);
  lampLight.position.set(-0.65, 2.0, -3.5);
  root.add(stand, lampBase, shade, lampLight);

  // Dresser & bookshelf along back/side wall for cozy lived-in detail
  const dresser = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 0.9), timberMat);
  dresser.position.set(3.2, 0.57, -5.2);
  const bookShelf = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.6, 2.2), timberMat);
  bookShelf.position.set(-4.95, 1.3, 1.8);
  const bookCols = [0xc23e3e, 0x3b6cb8, 0xd9a22e, 0x3e8f58];
  for (let row = 0; row < 3; row++) {
    for (let bi = 0; bi < 4; bi++) {
      const bk = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.36, 0.14),
        new THREE.MeshStandardMaterial({ color: bookCols[(bi + row) % 4], roughness: 0.7 })
      );
      bk.position.set(-4.72, 0.75 + row * 0.68, 1.25 + bi * 0.28);
      root.add(bk);
    }
  }
  root.add(dresser, bookShelf);
  colliders.push({ x: 3.2, z: -5.2, r: 1.3 }, { x: -4.95, z: 1.8, r: 1.35 });

  // Literal carved oak front exit door (z = +6.32) — NO flat glowing plane!
  const doorThreshold = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.65), new THREE.MeshStandardMaterial({ color: 0xa49b8c, roughness: 0.85 }));
  doorThreshold.position.set(0, 0.07, L / 2 - 0.35);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.75, 0.18), new THREE.MeshStandardMaterial({ color: 0xb87f48, roughness: 0.68 }));
  doorPanel.position.set(0, 1.38, L / 2 - 0.24);
  for (const hy of [0.7, 2.0]) {
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.05), new THREE.MeshStandardMaterial({ color: 0x2e3138, metalness: 0.75, roughness: 0.4 }));
    hinge.position.set(-0.56, hy, L / 2 - 0.34);
    root.add(hinge);
  }
  const brassKnob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), brassMat);
  brassKnob.position.set(0.72, 1.25, L / 2 - 0.36);
  // Warm sunlit transom window pane above the wooden door
  const transom = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.48), new THREE.MeshBasicMaterial({ color: 0xfff0be, side: THREE.DoubleSide }));
  transom.position.set(0, 3.12, L / 2 - 0.22);
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.28, 0.42), timberMat);
  doorFrameTop.position.set(0, 2.86, L / 2 - 0.22);
  for (const s of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.45, 0.42), timberMat);
    jamb.position.set(s * 1.18, 1.72, L / 2 - 0.22);
    root.add(jamb);
  }
  root.add(doorThreshold, doorPanel, brassKnob, transom, doorFrameTop);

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

  // Shared balanced bright materials (zero pitch-black boxes!)
  const barkPbr = getBarkPbr(2, 2);
  const goldPbr = getGoldTrimPbr(2, 1);
  const mats = {
    plaster: makePbrSet('castle_ivory', { repeatX: 2, repeatY: 1.5, roughness: 0.78, normalScale: 0.45, color: 0xf7eee0 }),
    stone: makePbrSet('marble_plaza', { repeatX: 1.5, repeatY: 1, roughness: 0.8, normalScale: 0.7, color: 0xd8d0c0 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x8d8578, roughness: 0.88 }),
    oakLight: new THREE.MeshStandardMaterial({ color: 0xd6a874, roughness: 0.68 }),
    oakWarm: new THREE.MeshStandardMaterial({ color: 0xb27e4c, map: barkPbr.map, roughness: 0.76 }),
    oakDark: new THREE.MeshStandardMaterial({ color: 0x624228, roughness: 0.84 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x3b3e46, roughness: 0.48, metalness: 0.65 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf0c252, map: goldPbr.map, roughness: 0.3, metalness: 0.82 }),
    lampGlow: new THREE.MeshBasicMaterial({ color: 0xffeba8 }),
    winWarm: new THREE.MeshBasicMaterial({ map: makeWindowGlowTex(true) }),
    winCool: new THREE.MeshBasicMaterial({ map: makeWindowGlowTex(false) }),
    foliage: makePbrSet('foliage_lush', { repeatX: 1.5, repeatY: 1.5, roughness: 0.85, color: 0x6cb858 })
  };

  // --- 1. CONTINUOUS 260m × 260m SUNLIT MEADOW + ROLLING HILLSIDE RING (NO floating slab!) ---
  const grassMat = makePbrSet('foliage_lush', { repeatX: 32, repeatY: 32, roughness: 0.9, normalScale: 0.7, color: 0x7eb862 });
  const meadow = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), grassMat);
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.04;
  meadow.receiveShadow = true;
  root.add(meadow);

  // Rolling lush hillside mounds encircling the town valley (far enough outside road — zero clipping!)
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x6ea656, roughness: 0.92 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dist = 92 + (i % 3) * 16;
    const radius = 22 + (i % 4) * 5;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), hillMat);
    hill.scale.set(1.45, 0.36 + (i % 3) * 0.12, 1.25);
    hill.position.set(Math.cos(a) * dist, -radius * 0.16, Math.sin(a) * dist);
    root.add(hill);
  }

  // --- 2. CONTINUOUS COBBLESTONE VILLAGE AVENUE (runs freely south -> north with ZERO dead end!) ---
  const roadMat = makePbrSet('marble_plaza', { repeatX: 4, repeatY: 22, roughness: 0.72, normalScale: 0.85, color: 0xe8dec8 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 96), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, 4);
  road.receiveShadow = true;
  root.add(road);

  // Curved garden stepping path connecting Hero's Cottage front porch cleanly to the main street!
  const cottagePath = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.8), roadMat);
  cottagePath.rotation.x = -Math.PI / 2;
  cottagePath.position.set(-7.6, 0.015, 13.8);
  root.add(cottagePath);

  // --- 3. HERO'S COTTAGE (tucked cleanly LEFT of road at x = -12.6, z = 13.8, facing +X — NEVER blocks path!) ---
  const heroHouse = buildDetailedCottage({ w: 6.8, h: 3.6, d: 5.5, roofColor: 0x355c9e, isHero: true, mats });
  heroHouse.position.set(-12.6, 0, 13.8);
  heroHouse.rotation.y = Math.PI / 2; // porch & door open onto the cobblestone garden path!
  root.add(heroHouse);
  colliders.push({ x: -12.6, z: 13.8, r: 4.1 });

  // --- 4. FLANKING NEIGHBORING COTTAGES (6 charming houses framing a living town!) ---
  const neighborDefs = [
    { x: 13.0, z: 13.5, rot: -Math.PI / 2, roof: 0x9c4838 },
    { x: -13.2, z: -2.0, rot: Math.PI / 2, roof: 0x3d7a5e },
    { x: 13.2, z: -2.6, rot: -Math.PI / 2, roof: 0x385c94 },
    { x: -12.8, z: -15.5, rot: Math.PI / 2, roof: 0xa46c32 },
    { x: 12.8, z: -15.2, rot: -Math.PI / 2, roof: 0x8f3e44 },
    { x: 12.8, z: 27.5, rot: -Math.PI / 2, roof: 0x3f6e8c }
  ];
  for (const h of neighborDefs) {
    const c = buildDetailedCottage({ w: 6.4, h: 3.45, d: 5.2, roofColor: h.roof, mats });
    c.position.set(h.x, 0, h.z);
    c.rotation.y = h.rot;
    root.add(c);
    colliders.push({ x: h.x, z: h.z, r: 4.0 });
  }

  // Timber picket/rail fences edging the grassy lawns beside the cottages
  for (const fz of [22.0, 2.0, -9.5]) {
    for (const s of [-1, 1]) {
      const fxPos = s * 8.2;
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 4.4), mats.oakWarm);
      railTop.position.set(fxPos, 0.85, fz);
      const railBot = railTop.clone(); railBot.position.y = 0.45;
      root.add(railTop, railBot);
      for (const pz of [-2.0, -0.66, 0.66, 2.0]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.08, 0.16), mats.oakDark);
        post.position.set(fxPos, 0.54, fz + pz);
        root.add(post);
      }
    }
  }

  // --- 5. FOUR CRAFTED WOODEN MARKET STALLS PACKED WITH 3D GOODS ---
  const stallDefs = [
    { x: -4.9, z: 6.8, kind: 'fruit', c1: '#c83e32', c2: '#fff4de', rot: Math.PI / 2 },
    { x: 4.9, z: 5.6, kind: 'potions', c1: '#2e68b8', c2: '#fff4de', rot: -Math.PI / 2 },
    { x: -4.9, z: -4.6, kind: 'flowers', c1: '#d89a28', c2: '#fff6e2', rot: Math.PI / 2 },
    { x: 4.9, z: -5.4, kind: 'textiles', c1: '#358c58', c2: '#fff4dc', rot: -Math.PI / 2 }
  ];
  for (const st of stallDefs) {
    const stall = buildMarketStall(st.kind, st.c1, st.c2, mats);
    stall.position.set(st.x, 0, st.z);
    stall.rotation.y = st.rot;
    root.add(stall);
    colliders.push({ x: st.x, z: st.z, r: 2.0 });

    // Wooden barrel + supply crate beside each stall
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.72, 10), mats.oakWarm);
    barrel.position.set(st.x + (st.x < 0 ? 0.45 : -0.45), 0.36, st.z + 2.18);
    barrel.castShadow = true;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.62), mats.oakLight);
    crate.position.set(st.x + (st.x < 0 ? -0.25 : 0.25), 0.26, st.z + 2.25);
    crate.castShadow = true;
    root.add(barrel, crate);
  }

  // --- 6. PROPORTIONAL WROUGHT-IRON STREET LANTERNS ---
  for (const lz of [12.0, 1.2, -10.2, -17.0]) {
    for (const s of [-1, 1]) {
      const lamp = buildStreetLantern(mats);
      lamp.position.set(s * 5.85, 0, lz);
      lamp.rotation.y = s < 0 ? 0 : Math.PI;
      root.add(lamp);
    }
  }

  // --- 7. CHUNKY CARVED STONE NORTH WATERFALL ARCHWAY (z = -20.5) ---
  const gate = new THREE.Group();
  gate.position.set(0, 0, -20.5);
  for (const s of [-1, 1]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 2.2), mats.stoneDark);
    plinth.position.set(s * 3.85, 0.325, 0);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 4.9, 1.75), mats.stone);
    pillar.position.set(s * 3.85, 2.95, 0);
    pillar.castShadow = true; pillar.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.45, 2.15), mats.stoneDark);
    cap.position.set(s * 3.85, 5.45, 0);
    // Low stone garden wall wings anchoring arch cleanly to the cottages!
    const wing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.45, 0.9), mats.stone);
    wing.position.set(s * 7.2, 0.72, 0);
    wing.castShadow = true; wing.receiveShadow = true;
    gate.add(plinth, pillar, cap, wing);
  }
  const archStone = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.56, 10, 24, Math.PI), mats.stone);
  archStone.position.set(0, 5.2, 0);
  archStone.castShadow = true;
  const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.14, 8, 24, Math.PI), mats.gold);
  goldTrim.position.set(0, 5.2, 0.56);
  const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.15, 1.35), mats.gold);
  keystone.position.set(0, 9.05, 0.05);
  const portalGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 5.6),
    new THREE.MeshBasicMaterial({ color: 0xaef0ff, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
  );
  portalGlow.position.set(0, 2.8, 0);
  gate.add(archStone, goldTrim, keystone, portalGlow);
  root.add(gate);

  // --- 8. LUSH TREES FRAMING AVENUE & MEADOW ---
  const treeSpots = [
    [-9.5, 21.5, 1.1], [9.4, 21.2, 1.05], [-19.5, 8.0, 1.3], [19.8, 6.2, 1.25],
    [-19.2, -9.0, 1.35], [19.0, -9.8, 1.2], [-9.8, -24.5, 1.4], [10.2, -24.8, 1.35],
    [-5.5, -34.0, 1.45], [5.8, -33.5, 1.5], [-14.0, 32.0, 1.35], [1.5, 36.0, 1.25]
  ];
  for (const [tx, tz, ts] of treeSpots) {
    const tr = buildStylizedTree(mats, ts);
    tr.position.set(tx, 0, tz);
    root.add(tr);
  }

  // --- 9. NATURALLY POSITIONED VILLAGERS WITH LIVELY IDLES ---
  const npcDefs = [
    // Merchant Bram stands behind/beside his fruit counter welcoming travelers!
    { id: 'mkt_bram', kind: 'villager_m', x: -3.25, z: 6.8, yaw: Math.PI * 0.45, eerieWave: false, label: 'Talk', sub: 'Merchant Bram' },
    // Mira tends the flower stall, turning subtly & waving toward empty air
    { id: 'mkt_mira', kind: 'villager_f', x: -3.15, z: -4.4, yaw: Math.PI * 0.55, eerieWave: true, label: 'Talk', sub: 'Villager Mira' },
    // Tomas stands beside the east barrel & lantern post near the archway
    { id: 'mkt_tomas', kind: 'villager_m', x: 3.15, z: -7.6, yaw: -Math.PI * 0.35, eerieWave: true, label: 'Talk', sub: 'Villager Tomas' },
    // Nora welcomes hero near the porch/south lane
    { id: 'mkt_nora', kind: 'villager_f', x: 3.15, z: 5.6, yaw: -Math.PI * 0.52, eerieWave: false, label: 'Talk', sub: 'Apothecary Nora' }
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
  interactables.push({ id: 'to_plaza_fountain', x: 0, z: -19.5, r: 4.8, label: 'Approach', sub: 'Town Waterfall' });

  let t = 0;
  return {
    root,
    colliders,
    interactables,
    northGatePos: { x: 0, z: -19.5 },
    spawnPos: { x: -4.6, z: 13.8 }, // right on the stone cottage garden path overlooking the street!
    clampPosition(p) {
      p.x = Math.max(-7.6, Math.min(7.6, p.x));
      p.z = Math.max(-20.2, Math.min(26.0, p.z));
    },
    setVisible: (v) => { root.visible = v; },
    isReady: () => npcs.every((n) => n.rig.isReady()),
    update(dt) {
      if (!root.visible) return;
      t += dt;
      for (const n of npcs) {
        n.rig.update(dt, { speed: 0, running: false });
        // Natural breathing bob + subtle head/body turn (zero robotic cardboard tipping!)
        n.rig.root.position.y = Math.sin(t * 2.1 + n.phase) * 0.025;
        if (n.eerieWave) {
          n.rig.root.rotation.y = n.baseYaw + Math.sin(t * 1.6 + n.phase) * 0.24;
          n.rig.root.rotation.z = Math.sin(t * 3.1 + n.phase) * 0.022;
        } else {
          n.rig.root.rotation.y = n.baseYaw + Math.sin(t * 0.85 + n.phase) * 0.1;
          n.rig.root.rotation.z = 0;
        }
      }
    }
  };
}
