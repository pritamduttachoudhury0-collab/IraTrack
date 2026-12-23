/**
 * ELYSIUM: THE FALL OF HEAVEN — Phase 1 Main Bootstrap (v3 Visual Overhaul)
 * Integrates dual-state PMREM Sky Environment Maps, soft contact shadows, FX sprites,
 * glowing rune circle pedestals, and subtle UnrealBloomPass post-processing.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { createMasterState } from './core/state.js';
import { createInventory } from './core/inventory.js';
import { createFxTextures, buildEnvMaps } from './world/envAndFx.js';
import { createGLBHero } from './world/glbHero.js';
import { createSkyAndParticles } from './world/skyAndFx.js';
import { buildHeaven } from './world/heavenBuilder.js';
import { createPlayerController } from './world/playerController.js';
import { createCharacterSelect } from './ui/characterSelect.js';
import { createHud } from './ui/hud.js';

const app = document.getElementById('app');
const masterState = createMasterState();

// --- Renderer ---
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.className = 'webgl';
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc4e2ff, 95, 290);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.2, 420);

// --- Subtle Bloom Post-Processing (ONLY bright emissives glow — crisp marble & faces!) ---
let composer = null;
let bloom = null;
try {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.16, 0.34, 1.25);
  composer.addPass(bloom);
} catch {
  composer = null;
}

const renderFrame = () => {
  if (composer) composer.render();
  else renderer.render(scene, camera);
};

// --- IBL Sky Env Maps & Soft FX Sprites ---
const envMaps = buildEnvMaps(renderer);
const fx = createFxTextures();
scene.environment = envMaps.beautiful;

// --- Dual-State Lighting Rig ---
const hemi = new THREE.HemisphereLight(0xd6eeff, 0xe2d2b0, 1.05);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff4de, 1.95);
sun.position.set(22, 42, 34);
sun.castShadow = true;
const isSmall = window.innerWidth < 800;
sun.shadow.mapSize.set(isSmall ? 1024 : 2048, isSmall ? 1024 : 2048);
sun.shadow.camera.near = 5;
sun.shadow.camera.far = 145;
const sc = 38;
sun.shadow.camera.left = -sc;
sun.shadow.camera.right = sc;
sun.shadow.camera.top = sc;
sun.shadow.camera.bottom = -sc;
sun.shadow.bias = -0.0004;
scene.add(sun);

const rim = new THREE.DirectionalLight(0xaad8ff, 0.72);
rim.position.set(-20, 18, -32);
scene.add(rim);

// --- World, Sky & Particles ---
const skyFx = createSkyAndParticles(scene);
const heaven = buildHeaven(scene, fx);

// --- Character Selection Pedestals & Fixed Dual Heroes (z = +18 archway, Panel 1!) ---
const selectStage = new THREE.Group();
selectStage.position.set(0, 0, 18.0);
scene.add(selectStage);

function makeRunePedestal(x) {
  const mat = new THREE.MeshBasicMaterial({
    map: fx.runeCircle,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 2.65), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.03, 0);
  selectStage.add(m);
  return m;
}

const maleHeroSelect = createGLBHero('male', fx.contactShadow);
maleHeroSelect.root.position.set(-1.35, 0, 0);
maleHeroSelect.root.rotation.y = Math.PI;
selectStage.add(maleHeroSelect.root);
const malePed = makeRunePedestal(-1.35);

const femaleHeroSelect = createGLBHero('female', fx.contactShadow);
femaleHeroSelect.root.position.set(1.35, 0, 0);
femaleHeroSelect.root.rotation.y = Math.PI;
selectStage.add(femaleHeroSelect.root);
const femalePed = makeRunePedestal(1.35);

// --- Gameplay Hero ---
let activeHero = null;
function spawnPlayerHero(id) {
  if (activeHero) scene.remove(activeHero.root);
  activeHero = createGLBHero(id, fx.contactShadow);
  scene.add(activeHero.root);
}

// --- Inventory ---
const inventory = createInventory({
  onUseItem(def) {
    if (def.id === 'health_potion') {
      masterState.restoreVitals(50, 0);
      return true;
    }
    if (def.id === 'mana_potion') {
      masterState.restoreVitals(0, 35);
      return true;
    }
    if (def.id === 'dawn_elixir') {
      masterState.restoreVitals(35, 15);
      return true;
    }
    return true;
  }
});
inventory.load(masterState.get().bag);

// --- Controller ---
const controller = createPlayerController({
  dom: renderer.domElement,
  camera,
  getColliders: () => heaven.colliders
});

// --- Apply Beautiful <-> Destroyed Heaven Lighting, IBL & Fog ---
function applyHeavenState(hs) {
  const ruined = hs === 'destroyed';
  heaven.setHeavenState(hs);
  skyFx.setDestroyed(ruined);
  masterState.setHeavenState(hs);
  scene.environment = ruined ? envMaps.destroyed : envMaps.beautiful;

  if (ruined) {
    scene.fog.color.setHex(0x7c201b);
    scene.fog.near = 52;
    scene.fog.far = 195;
    hemi.color.setHex(0xe86852);
    hemi.groundColor.setHex(0x4c1e18);
    hemi.intensity = 1.15;
    sun.color.setHex(0xff9264);
    sun.intensity = 1.85;
    rim.color.setHex(0xff4c2c);
    renderer.toneMappingExposure = 0.88;
    if (bloom) { bloom.strength = 0.26; bloom.threshold = 0.92; }
  } else {
    scene.fog.color.setHex(0xbde0ff);
    scene.fog.near = 98;
    scene.fog.far = 290;
    hemi.color.setHex(0xcce8ff);
    hemi.groundColor.setHex(0xd4c29e);
    hemi.intensity = 0.46;
    sun.color.setHex(0xfff0d4);
    sun.intensity = 1.32;
    rim.color.setHex(0x9fd0ff);
    rim.intensity = 0.36;
    renderer.toneMappingExposure = 0.72;
    if (bloom) { bloom.strength = 0.14; bloom.threshold = 1.35; }
  }
}

let mode = 'select';
let selectId = masterState.get().characterId;

const selectUi = createCharacterSelect({
  container: app,
  onSelect(id) {
    selectId = id;
    masterState.setCharacter(id);
    updatePedestalHighlight();
  },
  onConfirm(id) {
    selectId = id;
    masterState.confirmCharacter(id);
    enterPlay();
  }
});

const hud = createHud({
  container: app,
  state: masterState,
  inventory,
  callbacks: {
    onJoystick: (x, y) => controller.setJoystick(x, y),
    onRunToggle: (v) => controller.setRunning(v),
    onAttack() {
      activeHero?.triggerAttack();
      const p = controller.getPos();
      const d = Math.hypot(p.x - heaven.guardPos.x, p.z - heaven.guardPos.z);
      if (d < 4.5 && masterState.get().heavenState === 'beautiful') {
        masterState.setObjective('Guard Spoken To', 1, 1, 'talk_guard');
        heaven.setQuestMarkVisible(false);
        inventory.addItem('guard_letter', 1);
        hud.showToast('Royal Guard: "Welcome, Celestial Guard. The sky spire grows restless…" (+Guard Orders)', 3600);
      }
    },
    onToggleHeaven() {
      const next = masterState.get().heavenState === 'beautiful' ? 'destroyed' : 'beautiful';
      applyHeavenState(next);
      hud.showToast(next === 'destroyed' ? 'Heaven — Destroyed State (Same City)' : 'Heaven — Beautiful State');
    },
    onOpenSelect() { enterSelect(); }
  }
});

function updatePedestalHighlight() {
  malePed.material.color.setHex(selectId === 'male' ? 0xffe482 : 0x7cb4ff);
  malePed.material.opacity = selectId === 'male' ? 1.0 : 0.48;
  femalePed.material.color.setHex(selectId === 'female' ? 0xffe482 : 0x7cb4ff);
  femalePed.material.opacity = selectId === 'female' ? 1.0 : 0.48;
}

function positionSelectCamera() {
  const short = window.innerHeight < 470;
  camera.position.set(0, short ? 1.56 : 1.62, short ? 24.8 : 23.8);
  camera.lookAt(0, short ? 1.06 : 1.15, 16.0);
}

function enterSelect() {
  mode = 'select';
  selectStage.visible = true;
  heaven.setNpcsVisible(false);
  if (activeHero) activeHero.root.visible = false;
  controller.setEnabled(false);
  selectUi.sync(masterState.get().characterId);
  selectUi.setVisible(true);
  hud.setVisible(false);
  applyHeavenState('beautiful');
  updatePedestalHighlight();
  positionSelectCamera();
}

function enterPlay() {
  mode = 'play';
  selectStage.visible = false;
  heaven.setNpcsVisible(true);
  selectUi.setVisible(false);
  spawnPlayerHero(masterState.get().characterId);
  activeHero.root.visible = true;
  controller.teleport(0, 12.2, 0, 0);
  controller.setEnabled(true);
  hud.setVisible(true);
  hud.syncState();
  applyHeavenState(masterState.get().heavenState);
}

selectUi.sync(selectId);
applyHeavenState(masterState.get().heavenState);
if (masterState.get().characterConfirmed) enterPlay();
else enterSelect();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer?.setSize(window.innerWidth, window.innerHeight);
  if (mode === 'select') positionSelectCamera();
});

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;

  skyFx.update(dt);
  heaven.update(dt);

  if (mode === 'select') {
    maleHeroSelect.update(dt, { wave: false });
    femaleHeroSelect.update(dt, { wave: false });
    const ms = selectId === 'male' ? 1.03 : 0.99;
    const fs = selectId === 'female' ? 1.03 : 0.99;
    maleHeroSelect.root.scale.setScalar(ms);
    femaleHeroSelect.root.scale.setScalar(fs);
    malePed.rotation.z += dt * 0.25;
    femalePed.rotation.z -= dt * 0.25;
    positionSelectCamera();
  } else {
    controller.update(dt, activeHero);
    hud.drawMinimap(controller.getPos(), controller.getYaw(), heaven.getHeavenState(), heaven.guardPos);
  }

  renderFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__ELYSIUM__ = {
  selectCharacter: (id) => { selectId = id; selectUi.sync(id); masterState.setCharacter(id); updatePedestalHighlight(); },
  confirmCharacter: (id) => { selectId = id; masterState.confirmCharacter(id); enterPlay(); },
  enterSelect,
  setHeavenState: (hs) => applyHeavenState(hs),
  teleport: (x, z, yaw = 0, camYaw = 0) => { controller.teleport(x, z, yaw, camYaw); controller.update(0.016, activeHero); },
  openBag: () => hud.openBag(),
  closeBag: () => hud.closeBag(),
  openPause: () => hud.openPause(),
  closePause: () => hud.closePause(),
  addItem: (id, qty = 1) => inventory.addItem(id, qty),
  clearBag: () => inventory.clear(),
  getState: () => ({ ...masterState.get(), mode, bagItems: inventory.getItems() }),
  heroesReady: () => maleHeroSelect.isReady() && femaleHeroSelect.isReady() && heaven.isReady() && (!activeHero || activeHero.isReady()),
  triggerAttack: () => activeHero?.triggerAttack(),
  renderNow: renderFrame,
  setCamera: (x, y, z, lx, ly, lz) => {
    controller.setEnabled(false);
    camera.position.set(x, y, z);
    camera.lookAt(lx, ly, lz);
    renderFrame();
  }
};
