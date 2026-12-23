/**
 * ELYSIUM — Procedural IBL Sky Environment, Soft FX Sprites & Bloom Helpers
 * Turns flat plastic shading into gleaming radiant celestial gold, sunlit marble,
 * glowing stained glass, misty waterfalls, and billowing animated fire/smoke plumes.
 */
import * as THREE from 'three';

function makeCanvasTex(size, draw) {
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  draw(cv.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFxTextures() {
  const contactShadow = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s/2, s/2, s*0.05, s/2, s/2, s*0.48);
    g.addColorStop(0, 'rgba(18, 28, 48, 0.48)');
    g.addColorStop(0.55, 'rgba(18, 28, 48, 0.18)');
    g.addColorStop(1, 'rgba(18, 28, 48, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  const glowHalo = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s/2, s/2, 2, s/2, s/2, s*0.49);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    g.addColorStop(0.32, 'rgba(190, 232, 255, 0.55)');
    g.addColorStop(0.68, 'rgba(110, 195, 255, 0.16)');
    g.addColorStop(1, 'rgba(110, 195, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  const mistCloud = makeCanvasTex(128, (ctx, s) => {
    const puffs = [[0.5, 0.52, 0.34], [0.34, 0.58, 0.26], [0.66, 0.58, 0.26], [0.42, 0.40, 0.22], [0.58, 0.40, 0.22]];
    for (const [px, py, r] of puffs) {
      const g = ctx.createRadialGradient(s*px, s*py, 2, s*px, s*py, s*r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
      g.addColorStop(0.6, 'rgba(220, 245, 255, 0.22)');
      g.addColorStop(1, 'rgba(220, 245, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
  });

  const flameSprite = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s*0.5, s*0.66, s*0.04, s*0.5, s*0.5, s*0.48);
    g.addColorStop(0, 'rgba(255, 252, 200, 1.0)');
    g.addColorStop(0.28, 'rgba(255, 192, 62, 0.92)');
    g.addColorStop(0.58, 'rgba(255, 78, 22, 0.62)');
    g.addColorStop(1, 'rgba(180, 18, 12, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(s*0.5, s*0.08);
    ctx.bezierCurveTo(s*0.85, s*0.42, s*0.92, s*0.85, s*0.5, s*0.96);
    ctx.bezierCurveTo(s*0.08, s*0.85, s*0.15, s*0.42, s*0.5, s*0.08);
    ctx.fill();
  });

  const smokeSprite = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s/2, s/2, s*0.06, s/2, s/2, s*0.48);
    g.addColorStop(0, 'rgba(42, 24, 24, 0.62)');
    g.addColorStop(0.55, 'rgba(58, 28, 26, 0.28)');
    g.addColorStop(1, 'rgba(30, 14, 14, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  const runeCircle = makeCanvasTex(256, (ctx, s) => {
    const c = s / 2;
    ctx.clearRect(0, 0, s, s);
    // Outer soft golden halo
    const g = ctx.createRadialGradient(c, c, s*0.18, c, c, s*0.49);
    g.addColorStop(0, 'rgba(255, 248, 210, 0.55)');
    g.addColorStop(0.65, 'rgba(255, 218, 118, 0.35)');
    g.addColorStop(0.84, 'rgba(255, 210, 92, 0.92)');
    g.addColorStop(0.92, 'rgba(255, 224, 132, 0.25)');
    g.addColorStop(1, 'rgba(255, 210, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, s*0.49, 0, Math.PI * 2);
    ctx.fill();

    // Crisp concentric geometric gold lines
    ctx.strokeStyle = 'rgba(255, 245, 198, 0.92)';
    ctx.lineWidth = 3.5;
    for (const r of [0.39, 0.34, 0.24]) {
      ctx.beginPath();
      ctx.arc(c, c, s*r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 8 delicate star rays
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a)*s*0.24, c + Math.sin(a)*s*0.24);
      ctx.lineTo(c + Math.cos(a)*s*0.42, c + Math.sin(a)*s*0.42);
      ctx.stroke();
    }
  });

  const godRay = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, 'rgba(215, 242, 255, 0.42)');
    g.addColorStop(0.55, 'rgba(180, 228, 255, 0.16)');
    g.addColorStop(1, 'rgba(180, 228, 255, 0)');
    const hg = ctx.createLinearGradient(0, 0, s, 0);
    hg.addColorStop(0, 'rgba(255,255,255,0)');
    hg.addColorStop(0.5, 'rgba(255,255,255,1)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, s, s);
  });

  const waterfallTex = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, 0);
    g.addColorStop(0, 'rgba(120, 220, 255, 0.0)');
    g.addColorStop(0.18, 'rgba(145, 228, 255, 0.72)');
    g.addColorStop(0.5, 'rgba(235, 252, 255, 0.92)');
    g.addColorStop(0.82, 'rgba(145, 228, 255, 0.72)');
    g.addColorStop(1, 'rgba(120, 220, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    // Vertical foam streaks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let i = 0; i < 16; i++) {
      const x = 18 + (i * 6.2) % 92;
      const y = (i * 37) % s;
      ctx.fillRect(x, y, 2.5, 28 + (i % 3) * 14);
    }
  });
  waterfallTex.wrapS = THREE.ClampToEdgeWrapping;
  waterfallTex.wrapT = THREE.RepeatWrapping;

  return { contactShadow, glowHalo, mistCloud, flameSprite, smokeSprite, runeCircle, godRay, waterfallTex };
}

/**
 * Generates dual-state PMREM Sky Environment maps so gold gleams radiantly,
 * marble catches soft cerulean bounce, and Destroyed Heaven catches crimson ember bounce!
 */
export function buildEnvMaps(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  function makeEnv(topHex, midHex, botHex, sunHex) {
    const s = new THREE.Scene();
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 12),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          uTop: { value: new THREE.Color(topHex) },
          uMid: { value: new THREE.Color(midHex) },
          uBot: { value: new THREE.Color(botHex) },
          uSun: { value: new THREE.Color(sunHex) }
        },
        vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `
          uniform vec3 uTop,uMid,uBot,uSun; varying vec3 vD;
          void main(){
            float h = vD.y;
            vec3 c = h > 0.0 ? mix(uMid, uTop, pow(h, 0.6)) : mix(uMid, uBot, pow(-h, 0.7));
            float sun = pow(max(dot(vD, normalize(vec3(0.45,0.65,0.60))), 0.0), 12.0);
            c += uSun * sun * 1.4;
            gl_FragColor = vec4(c, 1.0);
          }
        `
      })
    );
    s.add(sky);
    // Warm bounce panels so metallic gold shows bright studio highlights
    const card1 = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ color: sunHex }));
    card1.position.set(10, 8, 8);
    card1.lookAt(0, 0, 0);
    s.add(card1);
    const rt = pmrem.fromScene(s, 0.04);
    return rt.texture;
  }

  return {
    beautiful: makeEnv(0x1f52a8, 0x7cb0d8, 0x8e8068, 0xffe4a0),
    destroyed: makeEnv(0x28060a, 0x902218, 0x3b1816, 0xff6e38)
  };
}
