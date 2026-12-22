// Realm 2 — Sky Realm: LAZILY IMPORTED (its own Vite chunk).
// Proves demand #3: dynamic import + real binary assets (.glb, .png) from /assets.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createPlayer } from '../hero/player.js';
import { createControls } from '../../input/touch.js';

export async function createSkyRealm(bridge, { hud, color, onExit }) {
  const canvas = document.createElement('canvas');
  bridge.root.appendChild(canvas);
  const isTouch = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ec9f2);
  scene.fog = new THREE.Fog(0x9ec9f2, 60, 190);
  scene.add(new THREE.HemisphereLight(0xd8ecff, 0x3c5a3c, 1.0));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(30, 60, 20);
  scene.add(sun);

  // --- binary assets from public/assets (demand #2) ---
  const tex = await new THREE.TextureLoader().loadAsync(bridge.assets.url('textures/checker.png'));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;

  const gltf = await new GLTFLoader().loadAsync(bridge.assets.url('models/prism.glb'));
  const prism = gltf.scene;
  prism.scale.setScalar(2.2);
  prism.position.set(0, 6, -14);
  scene.add(prism);

  // generated asset: image → GLB via scripts/img2glb.mjs (dragon crest, relief mode)
  const crestGltf = await new GLTFLoader().loadAsync(bridge.assets.url('models/dragon-crest.glb'));
  const crestPivot = new THREE.Group();
  crestPivot.position.set(4, 3.6, -10);
  crestGltf.scene.rotation.x = Math.PI / 2 - 0.12; // stand the heightfield up like a medallion
  crestGltf.scene.scale.setScalar(5.5);
  crestPivot.add(crestGltf.scene);
  scene.add(crestPivot);

  // central island (walkable) + floating decoration
  const islandTop = new THREE.Mesh(
    new THREE.CylinderGeometry(28, 28, 1, 48),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })
  );
  islandTop.position.y = -0.5;
  scene.add(islandTop);
  const islandBase = new THREE.Mesh(
    new THREE.ConeGeometry(26, 18, 48),
    new THREE.MeshStandardMaterial({ color: 0x6b4f2f, roughness: 1, flatShading: true })
  );
  islandBase.position.y = -10;
  islandBase.rotation.x = Math.PI;
  scene.add(islandBase);

  const decorMat = new THREE.MeshStandardMaterial({ color: 0x5a8f4a, roughness: 0.95, flatShading: true });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a94a8, roughness: 1, flatShading: true });
  const decor = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = 40 + Math.random() * 45;
    const g = Math.random() > 0.5
      ? new THREE.ConeGeometry(3 + Math.random() * 3, 8 + Math.random() * 7, 6)
      : new THREE.DodecahedronGeometry(2.5 + Math.random() * 3, 0);
    const m = new THREE.Mesh(g, Math.random() > 0.5 ? decorMat : rockMat);
    m.position.set(Math.cos(a) * r, 2 + Math.random() * 14, Math.sin(a) * r);
    m.rotation.set(Math.random(), Math.random(), Math.random());
    scene.add(m);
    decor.push(m);
  }

  const player = createPlayer(scene, { color, bounds: 27, start: [0, 1.0, 8] });
  const controls = createControls(canvas, bridge.root);

  hud.hint('sky realm · loaded as a separate chunk · ← title to exit');
  const exitBtn = hud.exitButton(onExit);

  const resize = () => renderer.setSize(innerWidth, innerHeight, false);
  addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    player.update(dt, controls);
    prism.rotation.y += dt * 0.8;
    prism.position.y = 6 + Math.sin(t * 1.4) * 0.7;
    crestPivot.rotation.y = Math.sin(t * 0.6) * 0.5; // oscillate ±28° — always face-on, never edge-on
    crestPivot.position.y = 3.6 + Math.sin(t * 1.1 + 1.3) * 0.4;
    for (let i = 0; i < decor.length; i++) decor[i].rotation.y += dt * (0.1 + i * 0.01);
    renderer.render(scene, player.camera);
  });

  return {
    dispose() {
      renderer.setAnimationLoop(null);
      removeEventListener('resize', resize);
      controls.destroy();
      exitBtn.remove();
      player.dispose();
      tex.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          if (m.map && m.map !== tex) m.map.dispose();
          m.dispose();
        });
      });
      renderer.dispose();
      canvas.remove();
    }
  };
}
