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
import { createAudio } from './core/audio.js';
import { createFxTextures, buildEnvMaps } from './world/envAndFx.js';
import { createGLBHero } from './world/glbHero.js';
import { createSkyAndParticles } from './world/skyAndFx.js';
import { buildHeaven } from './world/heavenBuilder.js';
import { buildGrandHall } from './world/grandHallBuilder.js';
import { createPickups } from './world/pickups.js';
import { createCombatSystem } from './world/combatSystem.js';
import { createPlayerController } from './world/playerController.js';
import { createCharacterSelect } from './ui/characterSelect.js';
import { createDialogueBox } from './ui/dialogue.js';
import { createHolyBag } from './ui/holyBag.js';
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

// --- World, Grand Hall, Sky, Collectibles & Audio ---
const audio = createAudio(masterState.get().settings);
const skyFx = createSkyAndParticles(scene);
const heaven = buildHeaven(scene, fx);
const grandHall = buildGrandHall(scene, fx);
const pickups = createPickups(scene, masterState.get().collected);
window.addEventListener('pointerdown', () => audio.unlock(), { once: true, passive: true });
let zone = 'plaza'; // 'plaza' | 'hall'
let playerDead = false;
let hurtInvuln = 0;
let skillCd1 = 0;
let skillCd2 = 0;
let wispsDefeated = 0;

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

// --- Controller (dynamically switches colliders between Plaza & Grand Hall!) ---
const controller = createPlayerController({
  dom: renderer.domElement,
  camera,
  getColliders: () => (zone === 'hall' ? grandHall.colliders : heaven.colliders)
});

// --- Phase 3 Dialogue Box & Phase 4 Separate Holy Bag ---
const dialogue = createDialogueBox({
  container: app,
  onModalChange: (isOpen) => {
    controller.setInputBlocked(isOpen || playerDead);
    if (isOpen) audio.playTap();
  }
});
const holyBag = createHolyBag({
  container: app,
  state: masterState,
  onModalChange: (isOpen) => {
    controller.setInputBlocked(isOpen || playerDead);
    if (isOpen) audio.playTap();
  }
});

// --- Phase 4 Combat System (Corrupted Wisps + Rift Warden Sanctuary Trial Mini-Boss) ---
const combat = createCombatSystem({
  scene,
  camera,
  container: app,
  callbacks: {
    onPlayerHit(dmg, fromPos) {
      if (playerDead || hurtInvuln > 0 || dialogue.isOpen() || holyBag.isOpen()) return;
      hurtInvuln = 0.65;
      audio.playHurt();
      hud.triggerHurtFlash();
      masterState.restoreVitals(-dmg, 0);
      // Small knockback away from attacker
      const p = controller.getPos();
      const dx = p.x - fromPos.x;
      const dz = p.z - fromPos.z;
      const d = Math.hypot(dx, dz) || 1;
      p.x += (dx / d) * 0.85;
      p.z += (dz / d) * 0.85;
      if (masterState.get().hp <= 0) {
        playerDead = true;
        hud.showDeath();
      }
    },
    onEnemyDefeated(enemy) {
      const xpGain = enemy.isBoss ? 120 : 40;
      const goldGain = enemy.isBoss ? 80 : 20;
      inventory.addItem('gold_coin', goldGain);
      const { leveledUp, level } = masterState.addXp(xpGain);
      if (leveledUp) {
        audio.playLevelUp();
        hud.showToast(`✦ LEVEL UP! Now Lv. ${level} (+HP, +MP, +ATK)`, 3400);
      } else {
        hud.showToast(`Defeated ${enemy.name}! (+${xpGain} XP, +${goldGain} Gold)`, 2400);
      }

      if (enemy.isBoss) {
        inventory.addItem('sky_crystal', 2);
        inventory.addItem('health_potion', 1);
        masterState.setFlag('trialCleared', true);
        masterState.setObjective('Return to Lumina in the Hall', 1, 1, 'trial_done');
        hud.setBoss(null);
        dialogue.open([
          {
            avatarKey: 'lumina',
            name: 'Arch-Fairy Lumina',
            title: 'Voice of the Sanctum',
            text: 'Magnificent! You vanquished the Rift Warden. Your Holy Bag is now awakened — return to the Grand Hall when you are ready for what comes next!'
          }
        ]);
      } else {
        wispsDefeated += 1;
        const clamped = Math.min(3, wispsDefeated);
        if (clamped < 3) {
          masterState.setObjective('Defeat Corrupted Wisps', clamped, 3, 'trial_wisps');
        } else {
          masterState.setObjective('Defeat the Rift Warden', 0, 1, 'trial_boss');
          combat.spawnBoss();
          hud.showToast('⚠ Sanctuary Trial Boss appeared: Rift Warden!', 3200);
        }
      }
    }
  }
});

// --- Apply Beautiful <-> Destroyed Heaven Lighting, IBL & Fog ---
function applyHeavenState(hs) {
  const ruined = hs === 'destroyed';
  heaven.setHeavenState(hs);
  grandHall.setHeavenState(hs);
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

function collectWorldItem(pickup) {
  const got = pickups.collect(pickup.id);
  if (!got) return false;
  const added = inventory.addItem(got.itemId, got.qty);
  if (!added) {
    hud.showToast('Inventory full (12 / 12)!', 2600);
    return false;
  }
  masterState.markCollected(got.id);
  audio.playPickup();
  hud.showToast(`Collected ${got.label} (+${got.qty}) → ${got.category}`, 3000);
  return true;
}

function enterZone(nextZone) {
  zone = nextZone === 'hall' ? 'hall' : 'plaza';
  const inHall = zone === 'hall';
  heaven.setVisible(!inHall);
  pickups.setVisible(!inHall && masterState.get().heavenState === 'beautiful');
  combat.setVisible(!inHall);
  grandHall.setVisible(inHall);
  controller.setZoneClamp(inHall ? grandHall.clampPosition : null);
  controller.setCameraClamp(inHall ? grandHall.clampCamera : null);
  controller.setFloorHeight(inHall ? grandHall.getFloorY : null);
  audio.playPortal();

  if (inHall) {
    scene.fog.near = 68;
    scene.fog.far = 190;
    controller.teleport(0, 12.6, 0, 0);
    camera.position.set(0, 2.35, 17.6);
    const obj = masterState.get().objective;
    if (obj.id === 'enter_hall' && obj.done < obj.total) {
      masterState.setObjective('Speak with Arch-Fairy Lumina', 0, 1, 'talk_lumina');
    }
    hud.showToast('Entered Citadel Grand Hall', 2200);
  } else {
    applyHeavenState(masterState.get().heavenState);
    controller.teleport(0, -19.5, Math.PI, Math.PI);
    hud.showToast('Heaven Central Plaza', 2000);
  }
}

function startSanctumTrial() {
  wispsDefeated = 0;
  masterState.setFlag('trialActive', true);
  masterState.setObjective('Defeat Corrupted Wisps', 0, 3, 'trial_wisps');
  combat.spawnWave();
  if (zone === 'hall') enterZone('plaza');
  hud.showToast('⚔ Sanctum Trial started! Defeat 3 Corrupted Wisps!', 3200);
}

function triggerSkill(num) {
  if (mode !== 'play' || playerDead || dialogue.isOpen() || holyBag.isOpen()) return;
  if (num === 1) {
    if (skillCd1 > 0) return;
    if (!masterState.spendMp(12)) { hud.showToast('Not enough Energy (12 MP)', 1600); return; }
    skillCd1 = 3.5;
    activeHero?.triggerAttack();
    audio.playSkill();
    const atk = masterState.get().atk || 18;
    const hits = combat.playerAoeSkill(controller.getPos(), 5.0, Math.round(atk * 2.0), '#7ceeff');
    combat.spawnFloatText(controller.getPos(), 'Starlight Slash!', '#8cf0ff', false);
    if (hits === 0) hud.showToast('Starlight Slash!', 1200);
  } else if (num === 2) {
    if (skillCd2 > 0) return;
    if (!masterState.spendMp(18)) { hud.showToast('Not enough Energy (18 MP)', 1600); return; }
    skillCd2 = 7.0;
    audio.playSkill();
    masterState.restoreVitals(28, 0);
    const atk = masterState.get().atk || 18;
    combat.playerAoeSkill(controller.getPos(), 5.6, Math.round(atk * 1.4), '#ffe684');
    combat.spawnFloatText(controller.getPos(), '+28 HP Nova!', '#86ff9c', true);
  }
}

function getNearbyInteractable() {
  if (mode !== 'play' || playerDead) return null;
  const p = controller.getPos();

  if (zone === 'hall') {
    for (const item of grandHall.interactables) {
      if (Math.hypot(p.x - item.x, p.z - item.z) < item.r) {
        return item;
      }
    }
    return null;
  }

  // Plaza interactions: collectibles -> Grand Hall Portal -> Royal Guard
  if (masterState.get().heavenState === 'beautiful') {
    const nearbyPickup = pickups.getNearby(p, 3.2);
    if (nearbyPickup) {
      return { id: 'pickup', pickup: nearbyPickup, label: 'Collect', sub: nearbyPickup.label };
    }
  }
  if (Math.hypot(p.x - heaven.hallDoorPos.x, p.z - heaven.hallDoorPos.z) < 4.5) {
    return { id: 'enter_hall', label: 'Enter', sub: 'Grand Hall' };
  }
  if (masterState.get().heavenState === 'beautiful' && Math.hypot(p.x - heaven.guardPos.x, p.z - heaven.guardPos.z) < 4.8) {
    return { id: 'guard', label: 'Talk', sub: 'Royal Guard' };
  }
  return null;
}

function handleInteract() {
  if (dialogue.isOpen()) return;
  const target = getNearbyInteractable();
  if (!target) return;

  if (target.id === 'pickup') {
    collectWorldItem(target.pickup);
    return;
  }
  if (target.id === 'enter_hall') {
    enterZone('hall');
    return;
  }
  if (target.id === 'exit_hall') {
    enterZone('plaza');
    return;
  }

  audio.playTalk();
  if (target.id === 'guard') {
    const obj = masterState.get().objective;
    dialogue.open([
      {
        avatarKey: 'guard',
        name: 'Royal Guard',
        title: 'Plaza Sentinel',
        text: 'Welcome, Celestial Guard. The great astrolabe grows restless, and strange murmurs echo from the Grand Hall.'
      },
      {
        avatarKey: 'guard',
        name: 'Royal Guard',
        title: 'Plaza Sentinel',
        text: 'Take these Guard Orders. Follow the golden path north past the fountain and enter the Citadel Grand Hall to meet Arch-Fairy Lumina!'
      }
    ], () => {
      if (obj.id === 'talk_guard') {
        heaven.setQuestMarkVisible(false);
        inventory.addItem('guard_letter', 1);
        masterState.setObjective('Enter the Grand Hall', 0, 1, 'enter_hall');
        hud.showToast('+Guard Orders added to Quest Items!', 2800);
      }
    });
  } else if (target.id === 'captain') {
    dialogue.open([
      {
        avatarKey: 'guard',
        name: 'Guard Captain Vael',
        title: 'Citadel Garrison',
        text: 'The Grand Hall doors remain open for the sworn guards. Speak with Arch-Fairy Lumina upon the royal dais — she watches over the Seal of Heaven.'
      }
    ]);
  } else if (target.id === 'scholar') {
    dialogue.open([
      {
        avatarKey: 'scholar',
        name: 'Scholar Elira',
        title: 'Keeper of Relics',
        text: 'Seven Celestial Crystals bind Heaven’s sky together: Life, Flame, Frost, Depths, Earth, Storms, and Eternity.'
      },
      {
        avatarKey: 'scholar',
        name: 'Scholar Elira',
        title: 'Keeper of Relics',
        text: 'Your Holy Bag holds those sacred crystals separately from your everyday satchel. Press the star icon or H to inspect it!'
      }
    ]);
  } else if (target.id === 'lumina') {
    const flags = masterState.get().flags || {};
    if (flags.trialCleared) {
      dialogue.open([
        {
          avatarKey: 'lumina',
          name: 'Arch-Fairy Lumina',
          title: 'Elder of the Fairies',
          text: 'You have proven your heart and steel against the Rift Warden. Rest inside the Grand Hall — dark skies loom ahead in the next chapter of Elysium.'
        }
      ]);
    } else {
      dialogue.open([
        {
          avatarKey: 'lumina',
          name: 'Arch-Fairy Lumina',
          title: 'Elder of the Fairies',
          text: 'Greetings, Celestial Sentinel. Feel how the Grand Hall fairies tremble? Shadows already test the outer edge of the plaza.'
        },
        {
          avatarKey: 'lumina',
          name: 'Arch-Fairy Lumina',
          title: 'Elder of the Fairies',
          text: 'Before the Seal weakens further, I entrust you with the Sanctum Trial. Defeat the Corrupted Wisps and the Rift Warden on the plaza!',
          choices: [
            { label: 'Accept Sanctum Trial', onPick: () => startSanctumTrial() },
            { label: 'Open Holy Bag', onPick: () => holyBag.open() },
            { label: 'Wait a moment', onPick: () => {} }
          ]
        }
      ]);
    }
  }
}

// Apply saved camera settings immediately
controller.setSensitivity(masterState.get().settings.camSensitivity);
controller.setInvertY(masterState.get().settings.invertY);

const hud = createHud({
  container: app,
  state: masterState,
  inventory,
  callbacks: {
    onJoystick: (x, y) => controller.setJoystick(x, y),
    onRunToggle: (v) => controller.setRunning(v),
    onJump: () => { if (controller.jump()) audio.playJump(); },
    onAttack() {
      if (playerDead || dialogue.isOpen() || holyBag.isOpen()) return;
      activeHero?.triggerAttack();
      if (zone === 'plaza') {
        const hits = combat.playerMeleeAttack(controller.getPos(), controller.getYaw(), masterState.get().atk || 18);
        if (hits > 0) audio.playHit();
        else audio.playAttack();
      } else {
        audio.playAttack();
      }
    },
    onSkill: triggerSkill,
    onOpenHolyBag: () => {
      if (holyBag.isOpen()) holyBag.close();
      else holyBag.open();
    },
    onRespawn: () => {
      playerDead = false;
      const s = masterState.get();
      masterState.restoreVitals(s.maxHp, s.maxMp);
      controller.teleport(0, 12.2, 0, 0);
      controller.setInputBlocked(false);
      hud.showToast('Restored at the Fountain of Heaven.', 2200);
    },
    onInteract: handleInteract,
    onModalChange: (blocked) => {
      controller.setInputBlocked(blocked || dialogue.isOpen() || holyBag.isOpen() || playerDead);
      audio.playTap();
    },
    onSettingsChange: (patch) => {
      masterState.updateSettings(patch);
      const cfg = masterState.get().settings;
      controller.setSensitivity(cfg.camSensitivity);
      controller.setInvertY(cfg.invertY);
      audio.syncSettings(cfg);
    },
    onToggleHeaven() {
      const next = masterState.get().heavenState === 'beautiful' ? 'destroyed' : 'beautiful';
      applyHeavenState(next);
      pickups.setVisible(next === 'beautiful' && zone === 'plaza');
      hud.showToast(next === 'destroyed' ? 'Heaven — Destroyed State (Same City)' : 'Heaven — Beautiful State');
    },
    onOpenSelect() { enterSelect(); }
  }
});

// Block browser pinch-zoom, double-tap zoom, Safari gesture zoom, and context menu over the game
document.addEventListener('touchstart', (e) => {
  if (e.touches.length > 1) e.preventDefault();
}, { passive: false });
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 1) e.preventDefault();
}, { passive: false });
['gesturestart', 'gesturechange', 'gestureend'].forEach((evt) => {
  document.addEventListener(evt, (e) => e.preventDefault(), { passive: false });
});
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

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
  zone = 'plaza';
  selectStage.visible = true;
  heaven.setVisible(true);
  heaven.setNpcsVisible(false);
  grandHall.setVisible(false);
  pickups.setVisible(false);
  combat.setVisible(false);
  if (activeHero) activeHero.root.visible = false;
  controller.setZoneClamp(null);
  controller.setCameraClamp(null);
  controller.setFloorHeight(null);
  controller.setEnabled(false);
  dialogue.close();
  holyBag.close();
  selectUi.sync(masterState.get().characterId);
  selectUi.setVisible(true);
  hud.setVisible(false);
  hud.setBoss(null);
  applyHeavenState('beautiful');
  updatePedestalHighlight();
  positionSelectCamera();
}

function enterPlay() {
  mode = 'play';
  zone = 'plaza';
  selectStage.visible = false;
  heaven.setVisible(true);
  heaven.setNpcsVisible(true);
  grandHall.setVisible(false);
  pickups.setVisible(masterState.get().heavenState === 'beautiful');
  combat.setVisible(true);
  selectUi.setVisible(false);
  spawnPlayerHero(masterState.get().characterId);
  activeHero.root.visible = true;
  controller.setZoneClamp(null);
  controller.setCameraClamp(null);
  controller.setFloorHeight(null);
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

function syncViewportSize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer?.setSize(w, h);
  if (mode === 'select') positionSelectCamera();
}
window.addEventListener('resize', syncViewportSize);
window.addEventListener('orientationchange', () => setTimeout(syncViewportSize, 120));
window.visualViewport?.addEventListener('resize', syncViewportSize);

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;

  skyFx.update(dt);
  heaven.update(dt);
  grandHall.update(dt);
  pickups.update(dt);
  if (hurtInvuln > 0) hurtInvuln -= dt;
  if (skillCd1 > 0) skillCd1 = Math.max(0, skillCd1 - dt);
  if (skillCd2 > 0) skillCd2 = Math.max(0, skillCd2 - dt);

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
    const pausedOrModal = dialogue.isOpen() || holyBag.isOpen() || playerDead;
    combat.update(dt, controller.getPos(), zone === 'plaza' && !pausedOrModal);
    hud.setBoss(zone === 'plaza' ? combat.getActiveBoss() : null);
    hud.setSkillCooldowns(skillCd1, skillCd2);

    // Auto-collect if hero walks directly onto a celestial pickup on the plaza
    if (zone === 'plaza' && masterState.get().heavenState === 'beautiful') {
      const closePickup = pickups.getNearby(controller.getPos(), 1.6);
      if (closePickup) collectWorldItem(closePickup);
    }
    hud.setInteractPrompt(pausedOrModal ? null : getNearbyInteractable());
    hud.drawMinimap(
      controller.getPos(),
      controller.getYaw(),
      heaven.getHeavenState(),
      zone === 'plaza' ? heaven.guardPos : null,
      zone === 'plaza' ? pickups.getActivePositions() : [],
      {
        zone,
        hallDoorPos: heaven.hallDoorPos,
        luminaPos: grandHall.luminaPos,
        enemyDots: zone === 'plaza' ? combat.getEnemyPositions() : []
      }
    );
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
  openBag: (tab) => hud.openBag(tab),
  closeBag: () => hud.closeBag(),
  openPause: (view) => hud.openPause(view),
  closePause: () => hud.closePause(),
  addItem: (id, qty = 1) => inventory.addItem(id, qty),
  clearBag: () => inventory.clear(),
  getState: () => ({ ...masterState.get(), mode, bagItems: inventory.getItems() }),
  getPickups: () => pickups.getActivePositions(),
  enterZone,
  getZone: () => zone,
  openHolyBag: () => holyBag.open(),
  closeHolyBag: () => holyBag.close(),
  startTrial: startSanctumTrial,
  spawnBoss: () => combat.spawnBoss(),
  getEnemyCount: () => combat.getEnemyCount(),
  getBoss: () => combat.getActiveBoss(),
  triggerSkill,
  triggerAttackAndHit: () => {
    activeHero?.triggerAttack();
    return combat.playerMeleeAttack(controller.getPos(), controller.getYaw(), masterState.get().atk || 18);
  },
  isDialogueOpen: () => dialogue.isOpen(),
  interactNow: handleInteract,
  getHero: () => ({
    x: controller.getPos().x,
    y: controller.getPos().y,
    z: controller.getPos().z,
    yaw: controller.getYaw(),
    camYaw: controller.getCamYaw(),
    camPitch: controller.getCamPitch(),
    camDist: controller.getCameraDistance(),
    camDragging: controller.isCameraDragging()
  }),
  guardPos: () => ({ x: heaven.guardPos.x, z: heaven.guardPos.z }),
  heroesReady: () => maleHeroSelect.isReady() && femaleHeroSelect.isReady() && heaven.isReady() && grandHall.isReady() && (!activeHero || activeHero.isReady()),
  triggerAttack: () => activeHero?.triggerAttack(),
  renderNow: renderFrame,
  setCamera: (x, y, z, lx, ly, lz) => {
    controller.setEnabled(false);
    camera.position.set(x, y, z);
    camera.lookAt(lx, ly, lz);
    renderFrame();
  }
};
