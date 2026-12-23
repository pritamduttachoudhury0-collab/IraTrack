/**
 * ELYSIUM — Reference-Matched Stylized Character Builder (v6 Silhouette Overhaul)
 * Rebuilt using sculpted tapered CatmullRomCurve3 anime hair ribbons, ExtrudeGeometry
 * bevelled coat panels/collars/gauntlets/boots, heroic A-stance, and crisp Roblox-meets-anime
 * head proportions matching Panel 1 & Panel 4 directly.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { loadTex } from '../core/textures.js';

const C = {
  skin: 0xfbe0c8,
  white: 0xfaf7f2,
  whiteTrim: 0xede8dc,
  gold: 0xf0c454,
  goldEdge: 0xd9a232,
  navy: 0x1a284e,
  navyDark: 0x111932,
  royalBlue: 0x266ae0,
  black: 0x1f1c24,
  maleHair: 0x261a16,
  maleHairHi: 0x52392e,
  femaleHair: 0x452b20,
  femaleHairHi: 0x764c38
};

const makeMat = (color, roughness = 0.48, metalness = 0.0, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...opts });

/**
 * Custom tapered curved ribbon mesh along a 3D CatmullRomCurve3.
 * Produces real soft sculpted anime hair locks instead of spiky cones!
 */
function makeHairRibbon(points, { wStart = 0.14, wMid = 0.17, wEnd = 0.02, thick = 0.55, segs = 12, mat }) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const radial = 8;
  const positions = [];
  const uvs = [];
  const indices = [];

  const frames = curve.computeFrenetFrames(segs, false);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const n = frames.normals[i];
    const b = frames.binormals[i];
    // Smooth swell in middle, graceful taper to sharp-soft tip
    const r = t < 0.35
      ? THREE.MathUtils.lerp(wStart, wMid, t / 0.35)
      : THREE.MathUtils.lerp(wMid, wEnd, Math.pow((t - 0.35) / 0.65, 1.15));

    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const cx = Math.cos(a) * r;
      const cy = Math.sin(a) * r * thick;
      positions.push(
        p.x + n.x * cx + b.x * cy,
        p.y + n.y * cx + b.y * cy,
        p.z + n.z * cx + b.z * cy
      );
      uvs.push(j / radial, t);
    }
  }
  const stride = radial + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/** Paint ultra-crisp cute anime face matching Panel 1 portraits */
function createAnimeFace({ gender = 'male', smile = 'calm' }) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function draw(blink = false) {
    ctx.fillStyle = '#fbe0c8';
    ctx.fillRect(0, 0, 512, 512);

    // Warm bangs shadow across upper brow
    const sg = ctx.createLinearGradient(0, 0, 0, 190);
    sg.addColorStop(0, 'rgba(176, 108, 76, 0.30)');
    sg.addColorStop(1, 'rgba(176, 108, 76, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 190);

    const drawEye = (cx, side) => {
      const cy = 282;
      // Expressive soft eyebrows
      ctx.strokeStyle = gender === 'male' ? '#1e1514' : '#40261c';
      ctx.lineWidth = gender === 'male' ? 16 : 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (gender === 'male') {
        ctx.moveTo(cx - 64, cy - 92 + (side > 0 ? -6 : 6));
        ctx.quadraticCurveTo(cx, cy - 110, cx + 64, cy - 88 + (side > 0 ? 6 : -6));
      } else {
        ctx.moveTo(cx - 56, cy - 94);
        ctx.quadraticCurveTo(cx, cy - 114, cx + 56, cy - 92);
      }
      ctx.stroke();

      if (blink) {
        ctx.strokeStyle = '#1b1111';
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(cx - 58, cy + 12);
        ctx.quadraticCurveTo(cx, cy + 28, cx + 58, cy + 12);
        ctx.stroke();
        return;
      }

      // Large bright sclera
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 62, gender === 'male' ? 56 : 66, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rich warm anime iris gradient
      const ig = ctx.createLinearGradient(cx, cy - 54, cx, cy + 60);
      if (gender === 'female') {
        ig.addColorStop(0, '#2a160f');
        ig.addColorStop(0.42, '#6a3b22');
        ig.addColorStop(0.84, '#be7f48');
        ig.addColorStop(1, '#e6b06e');
      } else {
        ig.addColorStop(0, '#120e12');
        ig.addColorStop(0.50, '#262024');
        ig.addColorStop(0.85, '#4e4240');
        ig.addColorStop(1, '#84706a');
      }
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, 46, gender === 'male' ? 46 : 54, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp dark pupil
      ctx.fillStyle = '#0e080c';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, 23, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft lower crescent glow
      ctx.fillStyle = gender === 'female' ? 'rgba(255, 224, 156, 0.54)' : 'rgba(215, 224, 255, 0.36)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 34, 25, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dual anime sparkle catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx - 18, cy - 18, 16, 14, -0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 19, cy + 20, 8, 0, Math.PI * 2);
      ctx.fill();

      // Bold upper eyelash sweep
      ctx.strokeStyle = '#160d0e';
      ctx.lineWidth = gender === 'female' ? 22 : 18;
      ctx.beginPath();
      ctx.arc(cx, cy + 8, 60, Math.PI * 1.07, Math.PI * 1.93);
      ctx.stroke();

      // Outer lash flick
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx + side * 56, cy - 12);
      ctx.lineTo(cx + side * 72, cy - 22);
      ctx.stroke();
    };

    drawEye(148, -1);
    drawEye(364, 1);

    // Warm soft blush
    for (const bx of [104, 408]) {
      const bg = ctx.createRadialGradient(bx, 372, 2, bx, 372, 42);
      bg.addColorStop(0, gender === 'female' ? 'rgba(246, 128, 132, 0.44)' : 'rgba(232, 132, 122, 0.22)');
      bg.addColorStop(1, 'rgba(246, 128, 132, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(bx, 372, 44, 21, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle nose + cute smile
    ctx.fillStyle = 'rgba(182, 118, 86, 0.35)';
    ctx.beginPath();
    ctx.ellipse(256, 360, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6c3630';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (smile === 'warm') {
      ctx.moveTo(222, 408);
      ctx.quadraticCurveTo(256, 434, 290, 408);
    } else {
      ctx.moveTo(228, 412);
      ctx.quadraticCurveTo(256, 418, 284, 412);
    }
    ctx.stroke();
    tex.needsUpdate = true;
  }

  draw(false);
  return { tex, draw };
}

/**
 * Male Hair — exact thick layered curving anime hair silhouette (Panel 1!)
 * Soft full dark volume with curved bangs & playful flicked side locks — NO sea-urchin cones!
 */
function buildMaleHair(mat, hiMat) {
  const g = new THREE.Group();

  // Slightly flattened rounded base volume hugging square Roblox head
  const cap = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.38, 0.72, 4, 0.17), mat);
  cap.position.set(0, 0.22, 0.04);
  cap.castShadow = true;
  g.add(cap);

  // Full sculpted back volume
  const back = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.56, 0.30, 4, 0.13), mat);
  back.position.set(0, 0.04, 0.24);
  back.castShadow = true;
  g.add(back);

  // Glossy hair highlight arc
  const hi = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 6, 20, Math.PI * 0.9), hiMat);
  hi.position.set(0, 0.34, -0.02);
  hi.rotation.set(1.22, 0, 0.18);
  g.add(hi);

  // Softly curved front layered bangs draping gently across forehead (-Z is face!)
  const frontLocks = [
    [[-0.18, 0.35, -0.06], [-0.26, 0.22, -0.26], [-0.22, 0.06, -0.34]],
    [[-0.08, 0.36, -0.06], [-0.12, 0.21, -0.29], [-0.04, 0.05, -0.35]],
    [[0.04, 0.36, -0.06], [0.06, 0.21, -0.30], [0.01, 0.03, -0.36]],
    [[0.16, 0.35, -0.06], [0.22, 0.22, -0.28], [0.18, 0.07, -0.34]],
    [[0.26, 0.32, -0.04], [0.33, 0.18, -0.20], [0.30, 0.00, -0.28]]
  ];
  for (const pts of frontLocks) {
    g.add(makeHairRibbon(pts, { wStart: 0.12, wMid: 0.145, wEnd: 0.018, thick: 0.55, mat }));
  }

  // Swept cheeky side curls hugging temples & curving slightly outward (EXACT Panel 1!)
  for (const s of [-1, 1]) {
    // Upper side sweep
    g.add(makeHairRibbon(
      [[s * 0.24, 0.34, 0.02], [s * 0.42, 0.28, -0.02], [s * 0.50, 0.20, -0.06]],
      { wStart: 0.13, wMid: 0.14, wEnd: 0.02, thick: 0.58, mat }
    ));
    // Mid cheek sweep
    g.add(makeHairRibbon(
      [[s * 0.28, 0.22, 0.06], [s * 0.43, 0.10, -0.02], [s * 0.44, -0.08, -0.10]],
      { wStart: 0.12, wMid: 0.135, wEnd: 0.02, thick: 0.58, mat }
    ));
    // Jawline framing lock curving gently inward
    g.add(makeHairRibbon(
      [[s * 0.32, 0.12, -0.06], [s * 0.36, -0.06, -0.14], [s * 0.28, -0.20, -0.22]],
      { wStart: 0.095, wMid: 0.105, wEnd: 0.016, thick: 0.56, mat }
    ));
  }

  // Playful swept crown cowlick tufts (thick & soft, curving backward/sideways!)
  g.add(makeHairRibbon(
    [[-0.08, 0.38, 0.04], [-0.20, 0.48, 0.02], [-0.30, 0.50, 0.08]],
    { wStart: 0.12, wMid: 0.125, wEnd: 0.02, thick: 0.58, mat }
  ));
  g.add(makeHairRibbon(
    [[0.08, 0.38, 0.06], [0.22, 0.46, 0.06], [0.34, 0.44, 0.10]],
    { wStart: 0.115, wMid: 0.12, wEnd: 0.02, thick: 0.58, mat }
  ));

  // Layered nape locks curving out softly behind neck
  for (const bx of [-0.24, -0.08, 0.08, 0.24]) {
    g.add(makeHairRibbon(
      [[bx, 0.14, 0.26], [bx * 1.12, -0.04, 0.36], [bx * 1.25, -0.22, 0.42]],
      { wStart: 0.12, wMid: 0.135, wEnd: 0.025, thick: 0.55, mat }
    ));
  }

  return g;
}

/**
 * Female Hair — exact long wavy flowing ribbons fanning over shoulders (Panel 1!)
 */
function buildFemaleHair(mat, hiMat) {
  const g = new THREE.Group();

  const cap = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.38, 0.72, 4, 0.18), mat);
  cap.position.set(0, 0.22, 0.04);
  cap.castShadow = true;
  g.add(cap);

  // Glossy hair highlight arc
  const hi = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.032, 6, 20, Math.PI * 1.0), hiMat);
  hi.position.set(0, 0.34, -0.02);
  hi.rotation.set(1.22, 0, 0);
  g.add(hi);

  // Parted soft curved bangs framing cheeks (-Z is face!)
  const bangs = [
    [[-0.22, 0.34, -0.06], [-0.26, 0.22, -0.26], [-0.20, 0.08, -0.34]],
    [[-0.08, 0.36, -0.06], [-0.11, 0.22, -0.29], [-0.04, 0.07, -0.35]],
    [[0.07, 0.36, -0.06], [0.10, 0.22, -0.29], [0.04, 0.07, -0.35]],
    [[0.22, 0.34, -0.06], [0.27, 0.22, -0.26], [0.21, 0.08, -0.34]]
  ];
  for (const pts of bangs) {
    g.add(makeHairRibbon(pts, { wStart: 0.125, wMid: 0.145, wEnd: 0.018, thick: 0.52, mat }));
  }

  // Graceful long S-curved front/shoulder framing tresses
  for (const s of [-1, 1]) {
    g.add(makeHairRibbon(
      [[s * 0.29, 0.24, -0.04], [s * 0.38, -0.04, -0.10], [s * 0.42, -0.38, -0.06], [s * 0.48, -0.72, -0.02]],
      { wStart: 0.115, wMid: 0.14, wEnd: 0.028, thick: 0.56, mat }
    ));
    g.add(makeHairRibbon(
      [[s * 0.30, 0.18, 0.08], [s * 0.43, -0.14, 0.04], [s * 0.46, -0.52, 0.08], [s * 0.54, -0.88, 0.14]],
      { wStart: 0.125, wMid: 0.16, wEnd: 0.035, thick: 0.56, mat }
    ));
  }

  // Full smooth rounded back hair volume (NOT a boxy shelf!)
  const backFill = new THREE.Mesh(new THREE.SphereGeometry(0.40, 16, 14), mat);
  backFill.scale.set(1.04, 0.96, 0.84);
  backFill.position.set(0, -0.01, 0.16);
  backFill.castShadow = true;
  g.add(backFill);

  // Silky cascading layered wavy back mantle fanning softly over upper-to-mid back
  const backStrands = [
    [-0.27, -0.34, -0.78],
    [-0.14, -0.17, -0.84],
    [0.0, 0.0, -0.86],
    [0.14, 0.17, -0.84],
    [0.27, 0.34, -0.78]
  ];
  for (const [bxTop, bxBot, byEnd] of backStrands) {
    g.add(makeHairRibbon(
      [[bxTop, 0.28, 0.22], [bxTop * 1.12, -0.08, 0.29], [bxBot * 0.96, -0.44, 0.32], [bxBot * 1.06, byEnd, 0.34]],
      { wStart: 0.175, wMid: 0.21, wEnd: 0.048, thick: 0.56, mat }
    ));
  }
  return g;
}

/** Build a thick beveled flared coat panel with crisp gold trim border (ExtrudeGeometry!) */
function makeCoatPanel(widthTop, widthBot, height, whiteMat, goldMat, skewX = 0) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-widthTop * 0.5, 0);
  shape.lineTo(widthTop * 0.5, 0);
  shape.lineTo(widthBot * 0.5 + skewX, -height);
  shape.lineTo(-widthBot * 0.5 + skewX, -height);
  shape.closePath();

  const main = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }),
    whiteMat
  );
  main.position.z = -0.025;
  main.castShadow = true;
  g.add(main);

  // Thick crisp gold border framing outer & bottom edges!
  const bShape = new THREE.Shape();
  const pad = 0.028;
  bShape.moveTo(-widthTop * 0.5 - pad, pad * 0.5);
  bShape.lineTo(widthTop * 0.5 + pad, pad * 0.5);
  bShape.lineTo(widthBot * 0.5 + skewX + pad, -height - pad);
  bShape.lineTo(-widthBot * 0.5 + skewX - pad, -height - pad);
  bShape.closePath();

  const gold = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 }),
    goldMat
  );
  gold.position.z = -0.022;
  g.add(gold);

  return g;
}

function buildSword(goldMat) {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: 0x72c8ff,
    emissiveIntensity: 0.30,
    metalness: 0.92,
    roughness: 0.14
  });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.26, 8), makeMat(C.navyDark, 0.55));
  handle.rotation.x = Math.PI / 2;
  g.add(handle);
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.056), goldMat);
  pommel.position.z = 0.15;
  g.add(pommel);
  const guard = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.058, 0.08, 2, 0.02), goldMat);
  guard.position.z = -0.13;
  g.add(guard);
  const blade = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.028, 0.96, 2, 0.01), bladeMat);
  blade.position.z = -0.62;
  blade.castShadow = true;
  g.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.24, 4), bladeMat);
  tip.rotation.set(-Math.PI / 2, Math.PI / 4, 0);
  tip.position.z = -1.20;
  g.add(tip);
  return g;
}

export function createCharacter(kind = 'male', shadowTex = null) {
  const isFemale = kind === 'female';
  const isGuard = kind === 'guard';
  const isVillager = kind === 'villager';

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  if (shadowTex) {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.45),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.68, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.02;
    root.add(sh);
  }

  const skinMat = makeMat(C.skin, 0.55);
  const whiteMat = makeMat(C.white, 0.42);
  const goldMat = makeMat(C.gold, 0.20, 0.90);
  const navyMat = makeMat(C.navy, 0.48);
  const blackMat = makeMat(C.black, 0.42);
  const blueGemMat = makeMat(C.royalBlue, 0.14, 0.45, { emissive: 0x3b9eff, emissiveIntensity: 0.72 });
  const crestTex = loadTex('./textures/hero_back_crest.png', { clamp: true });
  const crestMat = new THREE.MeshStandardMaterial({
    map: crestTex,
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.25,
    metalness: 0.80
  });

  const hipY = isFemale ? 0.68 : 0.72;
  const torsoH = isFemale ? 0.54 : 0.58;
  const torsoW = isFemale ? 0.52 : 0.62;

  // --- LEGS (Confident slightly-apart heroic stance!) ---
  const legs = [];
  for (const s of [-1, 1]) {
    const legPivot = new THREE.Group();
    legPivot.position.set(s * (isFemale ? 0.145 : 0.175), hipY, 0);
    // Subtle heroic A-stance splay
    legPivot.rotation.z = s * (isFemale ? 0.045 : 0.055);

    const legColor = isFemale ? skinMat : (isVillager ? makeMat(0x4a5870, 0.68) : navyMat);
    const thigh = new THREE.Mesh(
      new RoundedBoxGeometry(isFemale ? 0.195 : 0.235, isFemale ? 0.40 : 0.42, isFemale ? 0.20 : 0.235, 3, 0.06),
      legColor
    );
    thigh.position.y = -0.20;
    thigh.castShadow = true;
    legPivot.add(thigh);

    // Chunky armored flared boots matching Panel 1!
    const bootMat = isFemale ? whiteMat : (isVillager ? makeMat(0x523928, 0.72) : blackMat);
    const bootH = isFemale ? 0.44 : 0.35;
    const boot = new THREE.Mesh(
      new RoundedBoxGeometry(isFemale ? 0.235 : 0.29, bootH, 0.34, 3, 0.065),
      bootMat
    );
    boot.position.set(0, isFemale ? -0.45 : -0.50, -0.04);
    boot.castShadow = true;
    legPivot.add(boot);

    // Sculpted gold knee/boot cuff band
    const cuff = new THREE.Mesh(
      new RoundedBoxGeometry(isFemale ? 0.25 : 0.305, 0.065, 0.32, 2, 0.018),
      goldMat
    );
    cuff.position.set(0, isFemale ? -0.24 : -0.34, -0.015);
    legPivot.add(cuff);

    // White/gold toe armor cap & chunky dark sole
    const toe = new THREE.Mesh(
      new RoundedBoxGeometry(isFemale ? 0.22 : 0.27, 0.11, 0.14, 2, 0.03),
      isFemale ? whiteMat : whiteMat
    );
    toe.position.set(0, -0.58, -0.15);
    legPivot.add(toe);

    const sole = new THREE.Mesh(
      new RoundedBoxGeometry(isFemale ? 0.235 : 0.29, 0.065, 0.36, 2, 0.018),
      isFemale ? goldMat : navyMat
    );
    sole.position.set(0, -0.665, -0.045);
    legPivot.add(sole);

    body.add(legPivot);
    legs.push(legPivot);
  }

  // --- TORSO ---
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, hipY, 0);
  body.add(torsoPivot);

  const torsoMat = isVillager ? makeMat(0x5a7cb5, 0.62) : whiteMat;
  const chest = new THREE.Mesh(new RoundedBoxGeometry(torsoW, torsoH, 0.38, 3, 0.08), torsoMat);
  chest.position.y = torsoH * 0.5;
  chest.castShadow = true;
  torsoPivot.add(chest);

  if (!isVillager) {
    // 1. Thick sculpted BACK coat panel flaring dramatically outward + gold edge trim!
    const backPanel = makeCoatPanel(torsoW * 0.96, isFemale ? 1.06 : 1.08, isFemale ? 0.68 : 0.70, whiteMat, goldMat, 0);
    backPanel.position.set(0, 0.08, 0.19);
    backPanel.rotation.x = -0.28;
    torsoPivot.add(backPanel);

    // Flush golden 8-point celestial star emblem right on back panel center!
    const backCrest = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), crestMat);
    backCrest.position.set(0, -0.33, 0.044);
    backPanel.add(backCrest);

    // 2. GRACEFUL A-LINE side coat wings tucked seamlessly into the back mantle!
    for (const s of [-1, 1]) {
      const wing = makeCoatPanel(
        isFemale ? 0.32 : 0.31,
        isFemale ? 0.44 : 0.40,
        isFemale ? 0.68 : 0.70,
        whiteMat,
        goldMat,
        s * (isFemale ? 0.10 : 0.08)
      );
      wing.position.set(s * (torsoW * 0.40), 0.08, 0.06);
      wing.rotation.y = s * -0.48;
      wing.rotation.z = s * 0.25;
      wing.rotation.x = -0.18;
      torsoPivot.add(wing);
    }

    if (isFemale) {
      // Navy pleated inner skirt clearly visible between the sweeping white-gold coat wings!
      const innerSkirt = new THREE.Mesh(new RoundedBoxGeometry(torsoW * 0.88, 0.22, 0.34, 2, 0.03), navyMat);
      innerSkirt.position.set(0, -0.02, -0.01);
      torsoPivot.add(innerSkirt);
      const skirtTrim = new THREE.Mesh(new RoundedBoxGeometry(torsoW * 0.90, 0.038, 0.36, 2, 0.01), goldMat);
      skirtTrim.position.set(0, -0.12, -0.01);
      torsoPivot.add(skirtTrim);
    }

    if (!isFemale) {
      // Male high standing white collar + bold gold trim
      for (const s of [-1, 1]) {
        const colWing = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.16, 0.06, 2, 0.02), whiteMat);
        colWing.position.set(s * 0.22, torsoH + 0.06, 0.02);
        colWing.rotation.y = s * 0.55;
        colWing.rotation.z = -s * 0.24;
        torsoPivot.add(colWing);
      }
      // Navy inner tunic + golden V-lapels + buckle belt
      const vest = new THREE.Mesh(new RoundedBoxGeometry(0.30, torsoH * 0.94, 0.07, 2, 0.02), navyMat);
      vest.position.set(0, torsoH * 0.48, -0.175);
      torsoPivot.add(vest);
      for (const s of [-1, 1]) {
        const lapel = new THREE.Mesh(new RoundedBoxGeometry(0.065, torsoH * 0.92, 0.065, 2, 0.015), goldMat);
        lapel.position.set(s * 0.165, torsoH * 0.48, -0.195);
        lapel.rotation.z = s * 0.08;
        torsoPivot.add(lapel);
      }
      const belt = new THREE.Mesh(new RoundedBoxGeometry(torsoW + 0.06, 0.095, 0.42, 2, 0.022), blackMat);
      belt.position.set(0, 0.08, 0);
      torsoPivot.add(belt);
      const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.13, 0.085, 2, 0.02), goldMat);
      buckle.position.set(0, 0.08, -0.21);
      torsoPivot.add(buckle);
    } else {
      // Female royal-blue V bodice accent, diamond gem & waist sash
      const bodiceTrim = new THREE.Mesh(new RoundedBoxGeometry(torsoW + 0.04, 0.065, 0.40, 2, 0.02), goldMat);
      bodiceTrim.position.set(0, torsoH * 0.88, 0);
      torsoPivot.add(bodiceTrim);

      const gemFrame = new THREE.Mesh(new THREE.OctahedronGeometry(0.10), goldMat);
      gemFrame.position.set(0, torsoH * 0.72, -0.20);
      gemFrame.scale.set(0.86, 1.18, 0.48);
      torsoPivot.add(gemFrame);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.072), blueGemMat);
      gem.position.set(0, torsoH * 0.72, -0.22);
      gem.scale.set(0.80, 1.14, 0.48);
      torsoPivot.add(gem);

      const sash = new THREE.Mesh(new RoundedBoxGeometry(torsoW + 0.05, 0.095, 0.41, 2, 0.02), makeMat(C.royalBlue, 0.36));
      sash.position.set(0, 0.08, 0);
      torsoPivot.add(sash);
      const sashGold = new THREE.Mesh(new RoundedBoxGeometry(torsoW + 0.07, 0.04, 0.43, 2, 0.01), goldMat);
      sashGold.position.set(0, 0.135, 0);
      torsoPivot.add(sashGold);
    }

    // Tailored structured shoulder caps (white/gold for Kael, sleek gold for Lyra — NOT sphere domes!)
    for (const s of [-1, 1]) {
      if (isFemale) {
        const p = new THREE.Mesh(
          new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
          goldMat
        );
        p.position.set(s * (torsoW * 0.5 + 0.04), torsoH - 0.08, 0);
        p.rotation.z = -s * 0.42;
        p.scale.set(1.05, 0.72, 1.12);
        p.castShadow = true;
        torsoPivot.add(p);
      } else {
        const p = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.12, 0.32, 2, 0.03), whiteMat);
        p.position.set(s * (torsoW * 0.5 + 0.06), torsoH - 0.04, 0);
        p.rotation.z = -s * 0.26;
        p.castShadow = true;
        torsoPivot.add(p);
        const trim = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.042, 0.34, 2, 0.015), goldMat);
        trim.position.set(s * (torsoW * 0.5 + 0.065), torsoH - 0.085, 0);
        trim.rotation.z = -s * 0.26;
        torsoPivot.add(trim);
      }
    }
  }

  // --- ARMS (Relaxed confident outward angle matching Panel 1!) ---
  const arms = [];
  for (const s of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(s * (torsoW * 0.5 + (isFemale ? 0.115 : 0.145)), torsoH - 0.09, 0);
    armPivot.rotation.z = s * (isFemale ? 0.18 : 0.20);

    const sleeveMat = isFemale ? skinMat : whiteMat;
    const arm = new THREE.Mesh(
      new RoundedBoxGeometry(isFemale ? 0.17 : 0.22, 0.42, isFemale ? 0.17 : 0.22, 3, 0.055),
      sleeveMat
    );
    arm.position.y = -0.17;
    arm.castShadow = true;
    armPivot.add(arm);

    if (!isVillager) {
      // Chunky flared armored gauntlets/bracers with gold cuff!
      const bracer = new THREE.Mesh(
        new RoundedBoxGeometry(isFemale ? 0.195 : 0.245, 0.19, isFemale ? 0.195 : 0.245, 3, 0.048),
        isFemale ? whiteMat : blackMat
      );
      bracer.position.y = -0.32;
      armPivot.add(bracer);
      const bTrim = new THREE.Mesh(
        new RoundedBoxGeometry(isFemale ? 0.208 : 0.26, 0.048, isFemale ? 0.208 : 0.26, 2, 0.012),
        goldMat
      );
      bTrim.position.y = -0.235;
      armPivot.add(bTrim);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), skinMat);
    hand.position.y = -0.46;
    armPivot.add(hand);

    torsoPivot.add(armPivot);
    arms.push(armPivot);
  }

  const sword = buildSword(goldMat);
  sword.position.set(0, -0.47, -0.04);
  sword.rotation.set(0.32, 0, 0);
  sword.visible = isGuard;
  arms[1].add(sword);

  const slashMat = new THREE.MeshBasicMaterial({
    color: 0xffe482,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending
  });
  const slashArc = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.55, 28, 1, Math.PI * 0.15, Math.PI * 0.85), slashMat);
  slashArc.rotation.x = Math.PI / 2;
  slashArc.position.set(0, 0.96, -0.5);
  root.add(slashArc);

  // --- HEAD (Wider rounded Roblox-anime block proportion!) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, torsoH + 0.31, 0);
  torsoPivot.add(headPivot);

  const face = createAnimeFace({ gender: isFemale ? 'female' : 'male', smile: isFemale ? 'warm' : 'calm' });
  const headMesh = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.56, 0.58, 4, 0.13), skinMat);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.46),
    new THREE.MeshStandardMaterial({ map: face.tex, roughness: 0.50 })
  );
  facePlane.position.set(0, -0.015, -0.293);
  facePlane.rotation.y = Math.PI;
  headPivot.add(facePlane);

  const hairMat = makeMat(isFemale ? C.femaleHair : (isVillager ? 0x5c3c28 : C.maleHair), 0.46);
  const hairHiMat = makeMat(isFemale ? C.femaleHairHi : C.maleHairHi, 0.30);
  headPivot.add(isFemale ? buildFemaleHair(hairMat, hairHiMat) : buildMaleHair(hairMat, hairHiMat));

  if (isGuard) {
    const visor = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.048, 6, 18, Math.PI * 1.1), goldMat);
    visor.position.set(0, 0.22, -0.05);
    visor.rotation.x = Math.PI * 0.42;
    headPivot.add(visor);
  }

  let blinkTimer = 1.6 + Math.random() * 2.5;
  let blinking = false;
  let attackTimer = 0;
  let animPhase = Math.random() * 6;

  function update(dt, { speed = 0, running = false, airborne = false, wave = false } = {}) {
    animPhase += dt * (speed > 0.2 ? (running ? 13 : 8.5) : 2.1);

    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      blinking = !blinking;
      face.draw(blinking);
      blinkTimer = blinking ? 0.13 : (2.2 + Math.random() * 2.8);
    }

    if (attackTimer > 0) {
      attackTimer = Math.max(0, attackTimer - dt);
      const t = 1 - attackTimer / 0.36;
      sword.visible = true;
      arms[1].rotation.x = -1.6 + Math.sin(t * Math.PI) * 2.6;
      arms[1].rotation.z = -0.35 + t * 0.9;
      torsoPivot.rotation.y = Math.sin(t * Math.PI) * -0.45;
      slashMat.opacity = Math.sin(t * Math.PI) * 0.92;
      slashArc.rotation.z = -1.2 + t * 2.5;
      return;
    }
    slashMat.opacity = 0;
    torsoPivot.rotation.y *= 0.85;

    if (wave) {
      body.position.y = Math.sin(animPhase) * 0.025;
      legs[0].rotation.x = 0;
      legs[1].rotation.x = 0;
      arms[0].rotation.x = Math.sin(animPhase) * 0.04;
      arms[0].rotation.z = -0.20;
      arms[1].rotation.x = -2.05 + Math.sin(animPhase * 2.2) * 0.14;
      arms[1].rotation.z = 0.58 + Math.sin(animPhase * 2.2) * 0.16;
      headPivot.rotation.z = Math.sin(animPhase * 0.8) * 0.04;
      return;
    }

    if (airborne) {
      legs[0].rotation.x = 0.35;
      legs[1].rotation.x = -0.25;
      arms[0].rotation.x = -0.45;
      arms[1].rotation.x = -0.45;
      return;
    }

    if (speed > 0.2) {
      const amp = running ? 0.82 : 0.48;
      legs[0].rotation.x = Math.sin(animPhase) * amp;
      legs[1].rotation.x = -Math.sin(animPhase) * amp;
      arms[0].rotation.x = -Math.sin(animPhase) * amp * 0.8;
      arms[1].rotation.x = Math.sin(animPhase) * amp * 0.8;
      arms[0].rotation.z = -0.16;
      arms[1].rotation.z = 0.16;
      body.position.y = Math.abs(Math.sin(animPhase)) * (running ? 0.11 : 0.055);
      torsoPivot.rotation.x = running ? -0.14 : -0.05;
    } else {
      body.position.y = Math.sin(animPhase) * 0.02;
      legs[0].rotation.x *= 0.82;
      legs[1].rotation.x *= 0.82;
      arms[0].rotation.x *= 0.82;
      arms[1].rotation.x *= 0.82;
      arms[0].rotation.z = -0.18 - Math.sin(animPhase) * 0.02;
      arms[1].rotation.z = 0.18 + Math.sin(animPhase) * 0.02;
      torsoPivot.rotation.x *= 0.85;
    }
    headPivot.rotation.z *= 0.85;
  }

  return {
    root,
    update,
    triggerAttack: () => { attackTimer = 0.36; },
    setSwordVisible: (v) => { sword.visible = v; }
  };
}
