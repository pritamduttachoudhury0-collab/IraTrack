/**
 * ELYSIUM: THE FALL OF HEAVEN — Optimized Main Bootstrap
 * Performance-tuned: direct ACES Filmic WebGL rendering (zero costly bloom post-pass stall),
 * capped pixelRatio, hardware PCF shadows, lazy per-realm PBR building, throttled HUD/minimap.
 */
import * as THREE from 'three';
import { createMasterState } from './core/state.js';
import { createInventory } from './core/inventory.js';
import { createAudio } from './core/audio.js';
import { setMaxAnisotropy } from './core/textures.js';
import { setProceduralAnisotropy } from './core/proceduralPbr.js';
import { createFxTextures, buildEnvMaps } from './world/envAndFx.js';
import { createGLBHero } from './world/glbHero.js';
import { createSkyAndParticles } from './world/skyAndFx.js';
import { buildHeaven } from './world/heavenBuilder.js';
import { buildGrandHall } from './world/grandHallBuilder.js';
import { buildHouseInterior, buildMarketStreet } from './world/prologueBuilder.js';
import { buildVerdantOpenWorld } from './world/verdant/verdantWorld.js';
import { buildVerdantRealm, buildInfernalRealm, buildFrozenRealm, buildAbyssalRealm, buildForgottenRealm, buildStormRealm, buildCorruptedRealm } from './world/realmBuilder.js';
import { createPickups } from './world/pickups.js';
import { createCombatSystem } from './world/combatSystem.js';
import { createPlayerController } from './world/playerController.js';
import { createCharacterSelect } from './ui/characterSelect.js';
import { createDialogueBox } from './ui/dialogue.js';
import { createHolyBag } from './ui/holyBag.js';
import { createPortalSanctum } from './ui/portalSanctum.js';
import { createVictoryOverlay } from './ui/victoryOverlay.js';
import { createCutscene } from './ui/cutscene.js';
import { createPrologueDirector } from './story/prologueDirector.js';
import { createHud } from './ui/hud.js';

const app = document.getElementById('app');
const masterState = createMasterState();

// --- Renderer (Performance-First: crisp ACES Filmic without costly bloom passes!) ---
const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 860;
const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.className = 'webgl';
app.appendChild(renderer.domElement);
const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
setMaxAnisotropy(maxAniso);
setProceduralAnisotropy(maxAniso);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc4e2ff, 95, 290);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.2, 420);

const bloom = null;
const composer = null;
const renderFrame = () => renderer.render(scene, camera);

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
sun.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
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
// Lazy prologue scenes (built only on demand — zero boot overhead!)
let houseScene = null;
let marketScene = null;
function ensureHouse() {
  if (!houseScene) houseScene = buildHouseInterior(scene, fx);
  return houseScene;
}
function ensureMarket() {
  if (!marketScene) marketScene = buildMarketStreet(scene, fx);
  return marketScene;
}
// --- Lazy Realm Builders (built ONLY when entering that realm — cuts boot time by ~5x!) ---
const REALM_BUILDERS = {
  verdant: buildVerdantRealm,
  infernal: buildInfernalRealm,
  frozen: buildFrozenRealm,
  abyssal: buildAbyssalRealm,
  forgotten: buildForgottenRealm,
  storm: buildStormRealm,
  corrupted: buildCorruptedRealm
};
const REALMS_BY_ID = {};
function ensureRealm(id) {
  if (!REALM_BUILDERS[id]) return null;
  if (!REALMS_BY_ID[id]) REALMS_BY_ID[id] = REALM_BUILDERS[id](scene, fx);
  return REALMS_BY_ID[id];
}
const REALM_META = {
  verdant: { crystalKey: 'life', crystalName: 'Crystal of Life', bossName: 'Bramble Sovereign', lootItem: 'health_potion', minimapState: 'beautiful', ruinedSky: false, ambientHz: 220, sky: { zenith: 0x165e3a, mid: 0x3ea868, horiz: 0xaef2c2, cloud: 0xe6ffe8, moteColor: 0x9cffb4, moteSize: 0.28 } },
  infernal: { crystalKey: 'flame', crystalName: 'Crystal of Flame', bossName: 'Pyroclast Rex', lootItem: 'mana_potion', minimapState: 'destroyed', ruinedSky: true, ambientHz: 146.8, sky: { zenith: 0x260604, mid: 0x8a1a0c, horiz: 0xff6220, cloud: 0x52120c, moteColor: 0xff7828, moteSize: 0.34 } },
  frozen: { crystalKey: 'frost', crystalName: 'Crystal of Frost', bossName: 'Glacier Archon', lootItem: 'mana_potion', minimapState: 'beautiful', ruinedSky: false, ambientHz: 261.6, sky: { zenith: 0x144e78, mid: 0x4ca8d8, horiz: 0xd0f4ff, cloud: 0xf0fcff, moteColor: 0xdcfaff, moteSize: 0.26 } },
  abyssal: { crystalKey: 'depths', crystalName: 'Crystal of Depths', bossName: 'Leviathan Regent', lootItem: 'dawn_elixir', minimapState: 'beautiful', ruinedSky: false, ambientHz: 164.8, sky: { zenith: 0x04122e, mid: 0x0e3878, horiz: 0x2f8cff, cloud: 0x1a569e, moteColor: 0x62f2ff, moteSize: 0.3 } },
  forgotten: { crystalKey: 'earth', crystalName: 'Crystal of Earth', bossName: 'Monolith Warden', lootItem: 'health_potion', minimapState: 'beautiful', ruinedSky: false, ambientHz: 174.6, sky: { zenith: 0x6e4a1c, mid: 0xc49442, horiz: 0xffe6a4, cloud: 0xf2d896, moteColor: 0xffe084, moteSize: 0.26 } },
  storm: { crystalKey: 'storms', crystalName: 'Crystal of Storms', bossName: 'Tempest Lord', lootItem: 'dawn_elixir', minimapState: 'destroyed', ruinedSky: true, ambientHz: 185.0, sky: { zenith: 0x120826, mid: 0x3f1e78, horiz: 0xa46eff, cloud: 0x2e1854, moteColor: 0xd8a8ff, moteSize: 0.32 } },
  corrupted: { crystalKey: 'eternity', crystalName: 'Crystal of Eternity', bossName: 'Void Sovereign', lootItem: 'dawn_elixir', minimapState: 'destroyed', ruinedSky: true, ambientHz: 130.8, sky: { zenith: 0x080414, mid: 0x2b124a, horiz: 0xc8a464, cloud: 0x1e0e38, moteColor: 0xfff3ba, moteSize: 0.34 } }
};
let verdantWorld = null;
function ensureVerdant() {
  if (!verdantWorld) verdantWorld = buildVerdantOpenWorld(scene, fx);
  return verdantWorld;
}

// --- VERDANT DASH STATE (100% Locked Straight Trajectory, 3D Damage, Afterimages!) ---
let dashCd = 0;
let dashActiveTimer = 0;
let dashDirX = 0;
let dashDirZ = -1;
const dashHitIds = new Set();
const dashAfterimages = [];
const dashGhostGeo = new THREE.CapsuleGeometry(0.32, 0.9, 6, 8);
const dashWaveGeo = new THREE.RingGeometry(0.4, 2.2, 24);
const dashWaves = [];
let afterimageAccum = 0;
let lastVerdantRegion = '';
const openedVerdantChests = new Set();

function spawnAfterimage(pos, yaw) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0x3eff98, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const m = new THREE.Mesh(dashGhostGeo, mat);
  m.position.set(pos.x, pos.y + 0.85, pos.z);
  m.rotation.y = yaw;
  scene.add(m);
  dashAfterimages.push({ mesh: m, mat, life: 0.34, maxLife: 0.34 });
}

function spawnDashShockwave(x, z) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0x52ff9e, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const w = new THREE.Mesh(dashWaveGeo, mat);
  w.rotation.x = -Math.PI / 2;
  w.position.set(x, 0.28, z);
  w.scale.setScalar(0.3);
  scene.add(w);
  dashWaves.push({ mesh: w, mat, life: 0.32, maxLife: 0.32 });
}

function awakenVerdantShield() {
  const flags = masterState.get().flags || {};
  if (flags.aegisUnlocked) return;
  masterState.setFlag('aegisUnlocked', true);
  inventory.addItem('aegis_verdant', 1);
  ensureVerdant().hideAltarShield();
  activeHero?.setShieldEquipped?.(true);
  audio.playCrystal();
  spawnDashShockwave(controller.getPos().x, controller.getPos().z);
  dialogue.open([
    {
      avatarKey: 'lumina',
      name: 'Aegis of the Verdant Guardian',
      title: 'Ancient Shield Awakened!',
      text: 'The living emeralds ignite! The shield binds itself to your back and grants you VERDANT DASH — a locked straight-line rush piercing enemies for 3× sword damage! Tap the green Shield button (or press Q) anytime!'
    }
  ]);
  masterState.setObjective('Explore Crystal Waterfalls & Reach the Royal Castle', 0, 1, 'find_castle');
  hud.showToast('✦ NEW ABILITY UNLOCKED: VERDANT DASH (Q / Shield Button)!', 4200);
}

function triggerVerdantDash() {
  if (mode !== 'play' || playerDead || dialogue.isOpen() || holyBag.isOpen() || portalSanctum.isOpen()) return;
  if (!masterState.get().flags?.aegisUnlocked) {
    hud.showToast('Find the Aegis in the Ancient Grove first!', 2200);
    return;
  }
  if (dashCd > 0 || dashActiveTimer > 0) return;
  const yaw = controller.getYaw();
  // Lock exact straight direction vector at activation — ZERO mid-dash steering or auto-aim!
  dashDirX = -Math.sin(yaw);
  dashDirZ = -Math.cos(yaw);
  dashActiveTimer = 0.42;
  dashCd = 2.6;
  dashHitIds.clear();
  afterimageAccum = 0;
  activeHero?.triggerDashAnim?.();
  audio.playSkill();
  spawnDashShockwave(controller.getPos().x, controller.getPos().z);
}

function damageVerdantEnemy(e, dmg, sourcePos) {
  if (e.dead || (zone === 'verdant' && ensureVerdant().isBossDefeated())) return;
  e.hp = Math.max(0, e.hp - dmg);
  e.rig.setHpRatio(e.hp / e.maxHp);
  e.rig.flashHit?.();
  combat.spawnFloatText(e.rig.root.position, `-${dmg}`, dmg >= 40 ? '#52ff9e' : '#ffe884', dmg >= 40);
  audio.playHit();
  if (e.isBoss) {
    const st = e.hp / e.maxHp <= 0.34 ? 3 : e.hp / e.maxHp <= 0.67 ? 2 : 1;
    if (st !== e.stage) {
      e.stage = st;
      hud.showToast(st === 2 ? '⚠ Beast King Stage 2 — The Corruption Rises!' : '⚠ Beast King Stage 3 — Final Stand!', 3200);
    }
    hud.setBoss({ name: `${e.name} (Stage ${e.stage})`, hp: e.hp, maxHp: e.maxHp });
  }
  // Also ensure Beast King purification uses updated dual-form switch & tougher hit feedback!
  if (e.hp <= 0) {
    e.dead = true;
    const { leveledUp, level } = masterState.addXp(e.xp);
    inventory.addItem('gold_coin', e.isBoss ? 220 : 28);
    if (e.isBoss) {
      e.rig.purifyBoss();
      hud.setBoss(null);
      audio.playVictory();
      ensureVerdant().unlockCrystalOfLife();
      masterState.setObjective('Claim the Crystal of Life', 0, 1, 'claim_life');
      dialogue.open([
        {
          avatarKey: 'lumina',
          name: 'The Ancient Beast King',
          title: 'Original Purified Form',
          text: 'At last… the corruption shatters away. Forgive me, traveler. The kingdom rests in peace once more. Claim the Crystal of Life behind my throne, and restore the dawn of Elysium.'
        }
      ]);
    } else {
      e.rig.root.visible = false;
      hud.showToast(`Defeated ${e.name}! (+${e.xp} XP${leveledUp ? ` · Lv.${level}!` : ''})`, 2000);
    }
  } else if (sourcePos) {
    const dx = e.x - sourcePos.x;
    const dz = e.z - sourcePos.z;
    const d = Math.hypot(dx, dz) || 1;
    e.x += (dx / d) * (e.isBoss ? 0.25 : 0.75);
    e.z += (dz / d) * (e.isBoss ? 0.25 : 0.75);
  }
}

const ALL_REALM_IDS = Object.keys(REALM_BUILDERS);
const pickups = createPickups(scene, masterState.get().collected);
window.addEventListener('pointerdown', () => audio.unlock(), { once: true, passive: true });
let zone = 'plaza'; // 'plaza' | 'hall' | 'verdant' | 'infernal' | 'frozen' | 'abyssal' | 'forgotten' | 'storm'
let realmMinionsLeft = 0;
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

// --- Controller (dynamically switches colliders across Plaza, Hall & Realms!) ---
const controller = createPlayerController({
  dom: renderer.domElement,
  camera,
  getColliders: () => {
    if (zone === 'hall') return grandHall.colliders;
    if (zone === 'house') return ensureHouse().colliders;
    if (zone === 'market') return ensureMarket().colliders;
    if (zone === 'verdant') return ensureVerdant().colliders;
    if (REALM_BUILDERS[zone]) return ensureRealm(zone).colliders;
    return heaven.colliders;
  }
});

// --- Phase 3 Dialogue Box, Phase 4 Holy Bag & Phase 5 Portal Sanctum ---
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
const portalSanctum = createPortalSanctum({
  container: app,
  state: masterState,
  callbacks: {
    onTravel: (dest) => enterZone(dest),
    onModalChange: (isOpen) => {
      controller.setInputBlocked(isOpen || playerDead);
      if (isOpen) audio.playTap();
    }
  }
});
const victoryUi = createVictoryOverlay({
  container: app,
  state: masterState,
  callbacks: {
    onExplore: () => enterZone('plaza'),
    onOpenHolyBag: () => holyBag.open(),
    onModalChange: (isOpen) => controller.setInputBlocked(isOpen || playerDead)
  }
});

// --- Phase 4 Combat System (Corrupted Wisps + Rift Warden Sanctuary Trial Mini-Boss) ---
const combat = createCombatSystem({
  scene,
  camera,
  container: app,
  callbacks: {
    onPlayerHit(dmg, fromPos) {
      if (playerDead || hurtInvuln > 0 || dialogue.isOpen() || holyBag.isOpen() || portalSanctum.isOpen()) return;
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
      const meta = enemy.realmTag ? REALM_META[enemy.realmTag] : null;
      const isRealm = Boolean(meta);
      const xpGain = enemy.isBoss ? (isRealm ? 220 : 120) : 50;
      const goldGain = enemy.isBoss ? (isRealm ? 180 : 80) : 25;
      inventory.addItem('gold_coin', goldGain);
      const { leveledUp, level } = masterState.addXp(xpGain);
      if (leveledUp) {
        audio.playLevelUp();
        hud.showToast(`✦ LEVEL UP! Now Lv. ${level} (+HP, +MP, +ATK)`, 3400);
      } else {
        hud.showToast(`Defeated ${enemy.name}! (+${xpGain} XP, +${goldGain} Gold)`, 2400);
      }

      if (isRealm) {
        if (enemy.isBoss) {
          hud.setBoss(null);
          audio.playCrystal();
          masterState.setHolyCrystal(meta.crystalKey, true);
          inventory.addItem(meta.lootItem, 2);
          inventory.addItem('sky_crystal', 2);

          const crystals = masterState.get().holyBag.crystals;
          const totalDone = ['life', 'flame', 'frost', 'depths', 'earth', 'storms', 'eternity'].filter((k) => crystals[k]).length;

          if (enemy.realmTag === 'corrupted' || totalDone >= 7) {
            masterState.setFlag('heavenRestored', true);
            masterState.setObjective('✦ Heaven Restored (7 / 7 Crystals!)', 7, 7, 'victory');
            applyHeavenState('beautiful');
            audio.playVictory();
            victoryUi.open();
            return;
          }

          masterState.setObjective(
            totalDone >= 6 ? 'Enter Corrupted Realm (Final Boss!)' : 'Reclaim the Celestial Crystals',
            totalDone,
            7,
            'reclaim_realms'
          );

          dialogue.open([
            {
              avatarKey: 'lumina',
              name: 'Arch-Fairy Lumina',
              title: 'Voice of the Sanctum',
              text: `✦ ${meta.crystalName} reclaimed! It shines inside your Holy Bag (${totalDone} / 7 Celestial Crystals purified). Return to Heaven to watch the dawn return!`,
              choices: [
                { label: 'Open Holy Bag', onPick: () => holyBag.open() },
                { label: 'Portal Sanctum', onPick: () => portalSanctum.open() },
                { label: 'Return to Heaven', onPick: () => enterZone('plaza') }
              ]
            }
          ]);
        } else {
          realmMinionsLeft = Math.max(0, realmMinionsLeft - 1);
          if (realmMinionsLeft === 0) {
            combat.spawnRealmBoss(enemy.realmTag);
            hud.showToast(`⚠ Monster King awakens: ${meta.bossName}!`, 3400);
          }
        }
        return;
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
            text: 'Magnificent! You vanquished the Rift Warden. Return to the Grand Hall right away — the Seal of Heaven is cracking!'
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
    // Progressive Heaven healing glow as crystals are reclaimed!
    const cr = masterState.get().holyBag?.crystals || {};
    const reclaimed = Object.values(cr).filter(Boolean).length;
    if (reclaimed >= 6) {
      scene.fog.color.setHex(0xd4b698); // radiant near-dawn sky!
      scene.fog.near = 84; scene.fog.far = 265;
      hemi.color.setHex(0xffe6c8); hemi.intensity = 1.0;
      sun.color.setHex(0xfff0c8); sun.intensity = 1.65;
      renderer.toneMappingExposure = 0.96;
    } else if (reclaimed >= 4) {
      scene.fog.color.setHex(0xc89672); // warm pastel golden dawn
      scene.fog.near = 76; scene.fog.far = 248;
      hemi.color.setHex(0xffd4a8); hemi.intensity = 1.02;
      sun.color.setHex(0xffdc9c); sun.intensity = 1.72;
      renderer.toneMappingExposure = 0.95;
    } else if (reclaimed >= 2) {
      scene.fog.color.setHex(0xb87654); // hopeful amber-dawn horizon
      scene.fog.near = 68; scene.fog.far = 225;
      hemi.color.setHex(0xffc292); hemi.intensity = 1.05;
      sun.color.setHex(0xffd088); sun.intensity = 1.75;
      renderer.toneMappingExposure = 0.94;
    } else if (reclaimed === 1) {
      scene.fog.color.setHex(0x9a4032); // softening twilight crimson
      scene.fog.near = 60; scene.fog.far = 208;
      hemi.color.setHex(0xf28c6c); hemi.intensity = 1.1;
      sun.color.setHex(0xffad72); sun.intensity = 1.8;
      renderer.toneMappingExposure = 0.9;
    } else {
      scene.fog.color.setHex(0x7c201b);
      scene.fog.near = 52; scene.fog.far = 195;
      hemi.color.setHex(0xe86852); hemi.groundColor.setHex(0x4c1e18); hemi.intensity = 1.15;
      sun.color.setHex(0xff9264); sun.intensity = 1.85;
      rim.color.setHex(0xff4c2c);
      renderer.toneMappingExposure = 0.88;
    }
    if (bloom) { bloom.strength = 0.24; bloom.threshold = 0.95; }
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

let fallTimer = 0;
function triggerFallOfHeaven() {
  clearTimeout(fallTimer);
  audio.playFall();
  hud.triggerFallFlash();
  masterState.setFlag('heavenFallen', true);
  applyHeavenState('destroyed');
  pickups.setVisible(false);
  const crystals = masterState.get().holyBag?.crystals || {};
  const totalDone = ['life', 'flame', 'frost', 'depths', 'earth', 'storms', 'eternity'].filter((k) => crystals[k]).length;
  masterState.setObjective('Reclaim the Celestial Crystals', totalDone, 7, 'reclaim_realms');
  hud.syncState();

  fallTimer = setTimeout(() => {
    if (portalSanctum.isOpen() || holyBag.isOpen()) return;
    dialogue.open([
      {
        avatarKey: 'lumina',
        name: 'Arch-Fairy Lumina',
        title: 'Elder of the Fairies',
        text: 'NO!! The crimson beam shattered the Great Seal! Heaven has fallen into ruin — and the seven Celestial Crystals have scattered into the seven realms!'
      },
      {
        avatarKey: 'lumina',
        name: 'Arch-Fairy Lumina',
        title: 'Elder of the Fairies',
        text: 'I have unlocked the Portal Sanctum (tap the glowing portal icon or press P). Journey across the six elemental realms to reclaim their crystals!',
        choices: [
          { label: 'Open Portal Sanctum', onPick: () => portalSanctum.open() },
          { label: 'Inspect Holy Bag', onPick: () => holyBag.open() }
        ]
      }
    ]);
  }, 420);
}

function enterZone(nextZone) {
  clearTimeout(fallTimer);
  dialogue.close();
  holyBag.close();
  portalSanctum.close();
  zone = (nextZone === 'hall' || nextZone === 'house' || nextZone === 'market' || REALM_BUILDERS[nextZone]) ? nextZone : 'plaza';
  const inPlaza = zone === 'plaza';
  const inHall = zone === 'hall';
  const inHouse = zone === 'house';
  const inMarket = zone === 'market';
  const inVerdant = zone === 'verdant';
  const activeRealm = (!inVerdant && REALM_BUILDERS[zone]) ? ensureRealm(zone) : null;
  const activeMeta = REALM_META[zone] || null;

  heaven.setVisible(inPlaza);
  grandHall.setVisible(inHall);
  if (houseScene) houseScene.setVisible(inHouse);
  if (marketScene) marketScene.setVisible(inMarket);
  if (verdantWorld) verdantWorld.setVisible(inVerdant);
  for (const id of Object.keys(REALMS_BY_ID)) REALMS_BY_ID[id].setVisible(id === zone && !inVerdant);
  pickups.setVisible(inPlaza && masterState.get().heavenState === 'beautiful');
  combat.setVisible(!inHall && !inHouse && !inMarket && !inVerdant);
  if (masterState.get().flags?.aegisUnlocked) activeHero?.setShieldEquipped?.(true);
  victoryUi.close();
  hud.setBoss(null);
  audio.playPortal();

  if (inHouse) {
    const h = ensureHouse();
    h.setVisible(true);
    skyFx.clearCustomSky();
    audio.setAmbientTone(220);
    controller.setZoneClamp(h.clampPosition);
    controller.setCameraClamp(h.clampCamera);
    controller.setFloorHeight(null);
    scene.fog.color.setHex(0xe8d8be);
    scene.fog.near = 18;
    scene.fog.far = 48;
    hemi.color.setHex(0xfff0d2); hemi.groundColor.setHex(0x886442); hemi.intensity = 1.05;
    sun.color.setHex(0xffe6b8); sun.intensity = 1.5;
    renderer.toneMappingExposure = 0.96;
    controller.teleport(h.standPos.x, h.standPos.z, Math.PI, Math.PI);
  } else if (inMarket) {
    const m = ensureMarket();
    m.setVisible(true);
    skyFx.clearCustomSky();
    audio.setAmbientTone(196);
    controller.setZoneClamp(m.clampPosition);
    controller.setCameraClamp(null);
    controller.setFloorHeight(null);
    scene.fog.color.setHex(0xcbe6ff);
    scene.fog.near = 42;
    scene.fog.far = 160;
    hemi.color.setHex(0xd6eeff); hemi.groundColor.setHex(0xb8a27c); hemi.intensity = 0.95;
    sun.color.setHex(0xfff0d0); sun.intensity = 1.65;
    renderer.toneMappingExposure = 0.9;
    // Camera stands SOUTH (+Z, camYaw = 0) looking STRAIGHT NORTH (-Z) up the market street toward the stone waterfall arch!
    controller.teleport(0, 14.5, 0, 0);
    camera.position.set(0, 3.1, 20.8);
    masterState.setObjective('Walk Through the Market to the Waterfall', 0, 1, 'visit_market');
    hud.showToast('The village looks bright... but listen closely to the people.', 3000);
  } else if (inHall) {
    skyFx.clearCustomSky();
    audio.setAmbientTone(220);
    controller.setZoneClamp(grandHall.clampPosition);
    controller.setCameraClamp(grandHall.clampCamera);
    controller.setFloorHeight(grandHall.getFloorY);
    scene.fog.near = 68;
    scene.fog.far = 190;
    controller.teleport(0, 12.6, 0, 0);
    camera.position.set(0, 2.35, 17.6);
    const obj = masterState.get().objective;
    if (obj.id === 'enter_hall' && obj.done < obj.total) {
      masterState.setObjective('Speak with Arch-Fairy Lumina', 0, 1, 'talk_lumina');
    }
    hud.showToast('Entered Citadel Grand Hall', 2200);
  } else if (inVerdant) {
    const v = ensureVerdant();
    v.setVisible(true);
    // Sunlit blue-sky -> misty emerald-teal atmospheric horizon matching Monster Design Sheet!
    skyFx.setCustomSky({
      zenith: 0x388ed6,
      mid: 0x78cce0,
      horiz: 0xcde8dc,
      cloud: 0xf6fff9,
      moteColor: 0x9effc0,
      moteSize: 0.24
    });
    audio.setAmbientTone(220);
    controller.setZoneClamp(v.clampPosition);
    controller.setCameraClamp(null);
    controller.setFloorHeight(null);
    scene.fog.color.setHex(0xb4ddd2);
    scene.fog.near = 48;
    scene.fog.far = 165;
    hemi.color.setHex(0xe8f7ff); hemi.groundColor.setHex(0x3a6a44); hemi.intensity = 1.15;
    sun.color.setHex(0xfff0c8); sun.intensity = 1.75;
    renderer.toneMappingExposure = 0.94;
    controller.teleport(v.spawnPos.x, v.spawnPos.z, 0, 0);
    camera.position.set(0, 3.1, v.spawnPos.z + 5.0);
    lastVerdantRegion = 'The Forgotten Gateway';
    masterState.setObjective('Find the Verdant Kingdom', 0, 1, 'find_verdant');
    hud.showToast('Entered THE VERDANT KINGDOM — Follow the glowing stone road north!', 3800);
  } else if (activeRealm) {
    const sc = activeRealm.skyConfig;
    skyFx.setCustomSky(activeMeta.sky);
    audio.setAmbientTone(activeMeta.ambientHz);
    controller.setZoneClamp((p) => {
      const r = Math.hypot(p.x, p.z);
      if (r > 22.8) { p.x = (p.x / r) * 22.8; p.z = (p.z / r) * 22.8; }
    });
    controller.setCameraClamp(null);
    controller.setFloorHeight(null);
    scene.fog.color.setHex(sc.fogColor);
    scene.fog.near = sc.fogNear;
    scene.fog.far = sc.fogFar;
    hemi.color.setHex(sc.hemiSky);
    hemi.groundColor.setHex(sc.hemiGround);
    hemi.intensity = sc.hemiInt;
    sun.color.setHex(sc.sunColor);
    sun.intensity = sc.sunInt;
    renderer.toneMappingExposure = sc.exposure;

    controller.teleport(0, 15.2, 0, 0);
    camera.position.set(0, 3.0, 20.8);
    realmMinionsLeft = 2;
    combat.spawnRealmMinions(zone);
    hud.showToast(`⚔ Entered ${activeRealm.name}! Defeat its guardians to summon ${activeMeta.bossName}!`, 3400);
  } else {
    skyFx.clearCustomSky();
    audio.setAmbientTone(masterState.get().heavenState === 'destroyed' ? 146.8 : 196.0);
    combat.clearEnemies();
    controller.setZoneClamp(null);
    controller.setCameraClamp(null);
    controller.setFloorHeight(null);
    applyHeavenState(masterState.get().heavenState);
    controller.teleport(0, -19.5, Math.PI, Math.PI);
    hud.showToast(masterState.get().flags?.heavenRestored ? '✦ Restored Heaven Central Plaza' : 'Heaven Central Plaza', 2200);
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

  if (zone === 'house') {
    const h = ensureHouse();
    if (Math.hypot(p.x - h.exitPos.x, p.z - h.exitPos.z) < 2.6) {
      return { id: 'leave_house', label: 'Exit', sub: 'Village Market' };
    }
    return null;
  }

  if (zone === 'market') {
    const m = ensureMarket();
    for (const item of m.interactables) {
      if (Math.hypot(p.x - item.x, p.z - item.z) < item.r) return item;
    }
    return null;
  }

  if (zone === 'hall') {
    for (const item of grandHall.interactables) {
      if (Math.hypot(p.x - item.x, p.z - item.z) < item.r) {
        return item;
      }
    }
    return null;
  }

  if (zone === 'verdant') {
    const v = ensureVerdant();
    for (const item of v.interactables) {
      if (item.id === 'aegis_altar' && masterState.get().flags?.aegisUnlocked) continue;
      if (item.id === 'life_crystal_altar' && (!v.isBossDefeated() || masterState.get().holyBag?.crystals?.life)) continue;
      if (item.id.startsWith('chest_') && openedVerdantChests.has(item.id)) continue;
      if (Math.hypot(p.x - item.x, p.z - item.z) < item.r) return item;
    }
    return null;
  }

  if (REALMS_BY_ID[zone]) {
    const realm = REALMS_BY_ID[zone];
    if (Math.hypot(p.x - realm.returnGatePos.x, p.z - realm.returnGatePos.z) < 4.2) {
      return { id: 'exit_realm', label: 'Return', sub: 'Heaven Citadel' };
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

  if (target.id === 'leave_house') {
    enterZone('market');
    return;
  }
  if (target.id === 'to_plaza_fountain') {
    masterState.setFlag('waitingForFountain', true);
    enterZone('plaza');
    masterState.setObjective('Walk to the Town Waterfall Fountain', 0, 1, 'to_fountain');
    hud.showToast('Approach the center fountain...', 2800);
    return;
  }
  if (target.id === 'verdant_return') {
    enterZone('hall');
    return;
  }
  if (target.id === 'verdant_sign') {
    audio.playTalk();
    dialogue.open([
      { avatarKey: 'scholar', name: 'Ancient Signboard', title: 'The Forgotten Gateway', text: 'THE VERDANT KINGDOM — FOLLOW THE PATH TO THE ROYAL SANCTUARY. Where life once flourished, corruption now reigns. The Beast King guards what remains of the Eternal Light.' }
    ]);
    return;
  }
  if (target.id === 'village_fountain') {
    audio.playTalk();
    dialogue.open([
      { avatarKey: 'scholar', name: 'Village Fountain Inscription', title: 'Forgotten Village', text: '“The King’s guardians have turned against their own people.”' }
    ]);
    masterState.setObjective('Find the Ancient Grove', 0, 1, 'find_grove');
    return;
  }
  if (target.id === 'village_stall') {
    audio.playPickup();
    inventory.addItem('gold_coin', 40);
    hud.showToast('Found 40 Gold inside the abandoned stall!', 2400);
    return;
  }
  if (target.id === 'village_journal') {
    audio.playPickup();
    inventory.addItem('verdant_journal', 1);
    dialogue.open([
      { avatarKey: 'scholar', name: 'Kingdom Journal', title: 'Before the Fall', text: '“Long ago, the Beast King walked peacefully among the villagers. When Heavenly Light vanished, roots erupted from his armor and his noble eyes burned emerald…”' }
    ]);
    return;
  }
  if (target.id === 'aegis_altar') {
    awakenVerdantShield();
    return;
  }
  if (target.id === 'seven_kings_mural') {
    audio.playTalk();
    dialogue.open([
      { avatarKey: 'scholar', name: 'Mural of the Seven Kings', title: 'The Rootlands (Underground)', text: 'Depicts all seven noble rulers standing side by side holding their glowing Celestial Crystals — Life, Flame, Frost, Depths, Earth, Storms, and Eternity.' }
    ]);
    return;
  }
  if (target.id === 'kingdom_records') {
    audio.playTalk();
    dialogue.open([
      { avatarKey: 'scholar', name: 'Ancient Library Records', title: "Beast King's Kingdom", text: '“Only purifying the Crystal of Life behind the throne can quiet the forest. Step carefully into the Castle courtyard ahead.”' }
    ]);
    return;
  }
  if (target.id.startsWith('chest_')) {
    openedVerdantChests.add(target.id);
    if (target.mesh) target.mesh.rotation.x = -0.9;
    inventory.addItem('gold_coin', target.reward?.gold || 50);
    inventory.addItem('health_potion', target.reward?.potion || 2);
    audio.playPickup();
    hud.showToast(`Opened ${target.sub}! (+${target.reward?.gold || 50} Gold, +${target.reward?.potion || 2} Potions)`, 3200);
    return;
  }
  if (target.id === 'life_crystal_altar') {
    audio.playCrystal();
    masterState.setHolyCrystal('life', true);
    hud.showToast('✦ RECLAIMED: CRYSTAL OF LIFE (Verdant Realm Cleared)!', 4600);
    dialogue.open([
      {
        avatarKey: 'lumina',
        name: 'Crystal of Life',
        title: 'Celestial Crystal Reclaimed!',
        text: 'The forest breathes softly in relief. Return through Heaven’s portal ring to enter the next Realm and restore the dawn!',
        choices: [
          { label: 'Return to Grand Hall', onPick: () => enterZone('hall') },
          { label: 'Open Holy Bag', onPick: () => holyBag.open() }
        ]
      }
    ]);
    return;
  }

  if (target.id === 'mkt_bram') {
    audio.playTalk();
    dialogue.open([
      { avatarKey: 'guard', name: 'Merchant Bram', title: 'Market Stall', text: 'What a lovely morning! Everything is fine. Everything is always fine.' },
      { avatarKey: 'guard', name: 'Merchant Bram', title: 'Market Stall', text: '...What a lovely morning! Everything is fine. Everything is always fine.' }
    ]);
    return;
  }
  if (target.id === 'mkt_mira') {
    audio.playTalk();
    dialogue.open([
      { avatarKey: 'scholar', name: 'Villager Mira', title: 'Waving at Empty Air', text: 'Oh! Hello there! Everything is fine... lovely morning, isn’t it? (She never stops waving at the blank wall.)' }
    ]);
    return;
  }
  if (target.id === 'mkt_nora') {
    audio.playTalk();
    dialogue.open([
      { avatarKey: 'scholar', name: 'Apothecary Nora', title: 'Potion Stall', text: 'Blue elixir for sleep, crimson for courage... Everything is fine. Everything is always fine.' }
    ]);
    return;
  }
  if (target.id === 'mkt_tomas') {
    audio.playTalk();
    dialogue.open([
      { avatarKey: 'guard', name: 'Villager Tomas', title: 'Smiling Frozenly', text: 'Head north to the waterfall fountain. Everything is fine. Everything is always fine...' }
    ]);
    return;
  }

  if (target.id === 'pickup') {
    collectWorldItem(target.pickup);
    return;
  }
  if (target.id === 'enter_hall') {
    enterZone('hall');
    return;
  }
  if (target.id === 'exit_hall' || target.id === 'exit_realm') {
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
    if (flags.heavenRestored) {
      dialogue.open([
        {
          avatarKey: 'lumina',
          name: 'Arch-Fairy Lumina',
          title: 'Elder of the Fairies',
          text: 'Heaven sings in gold and azure once again! All seven Celestial Crystals rest purified in your Holy Bag. Thank you, Champion of Elysium!',
          choices: [
            { label: 'View Victory Card', onPick: () => victoryUi.open() },
            { label: 'Portal Sanctum', onPick: () => portalSanctum.open() },
            { label: 'Open Holy Bag', onPick: () => holyBag.open() }
          ]
        }
      ]);
    } else if (flags.heavenFallen) {
      if (!flags.luminaIntroDone) {
        prologue.runLuminaStoryCutscene();
      } else {
        dialogue.open([
          {
            avatarKey: 'lumina',
            name: 'Elder Lumina',
            title: 'Elderly Keeper of Heaven',
            text: p6Check(masterState.get()),
            choices: [
              { label: 'Hear Her Story Again', onPick: () => prologue.runLuminaStoryCutscene() },
              { label: 'Open Portal Sanctum', onPick: () => portalSanctum.open() },
              { label: 'Open Holy Bag', onPick: () => holyBag.open() }
            ]
          }
        ]);
      }
    } else if (flags.trialCleared) {
      dialogue.open([
        {
          avatarKey: 'lumina',
          name: 'Arch-Fairy Lumina',
          title: 'Elder of the Fairies',
          text: 'You have proven your heart and steel against the Rift Warden. Wait — do you feel that tremor beneath the marble? The Great Seal is fracturing!',
          choices: [
            { label: 'Witness the Fall of Heaven', onPick: () => triggerFallOfHeaven() },
            { label: 'Wait a moment', onPick: () => {} }
          ]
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
    onDash: triggerVerdantDash,
    onAttack() {
      if (playerDead || dialogue.isOpen() || holyBag.isOpen() || portalSanctum.isOpen()) return;
      activeHero?.triggerAttack();
      const dmg = masterState.get().atk || 18;
      if (zone === 'verdant') {
        const pp = controller.getPos();
        const yaw = controller.getYaw();
        const fxX = -Math.sin(yaw), fxZ = -Math.cos(yaw);
        let hitCount = 0;
        for (const e of ensureVerdant().enemies) {
          if (e.dead) continue;
          const dx = e.x - pp.x, dz = e.z - pp.z;
          const d = Math.hypot(dx, dz);
          if (d < 3.6 + e.rig.radius && ((dx * fxX + dz * fxZ) / (d || 1) > -0.15 || d < 2.2)) {
            damageVerdantEnemy(e, dmg, pp);
            hitCount++;
          }
        }
        if (hitCount === 0) audio.playAttack();
      } else if (zone !== 'hall' && zone !== 'house' && zone !== 'market') {
        const hits = combat.playerMeleeAttack(controller.getPos(), controller.getYaw(), dmg);
        if (hits > 0) audio.playHit();
        else audio.playAttack();
      } else {
        audio.playAttack();
      }
    },
    onSkill: triggerSkill,
    onOpenHolyBag: () => {
      clearTimeout(fallTimer);
      dialogue.close();
      portalSanctum.close();
      if (holyBag.isOpen()) holyBag.close();
      else holyBag.open();
    },
    onOpenPortal: () => {
      if (!masterState.get().flags?.heavenFallen) {
        hud.showToast('Portal Sanctum unlocks during Act I climax (Fall of Heaven).', 2400);
        return;
      }
      clearTimeout(fallTimer);
      dialogue.close();
      holyBag.close();
      if (portalSanctum.isOpen()) portalSanctum.close();
      else portalSanctum.open();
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
  if (houseScene) houseScene.setVisible(false);
  if (marketScene) marketScene.setVisible(false);
  grandHall.setVisible(false);
  for (const id of Object.keys(REALMS_BY_ID)) REALMS_BY_ID[id].setVisible(false);
  pickups.setVisible(false);
  combat.setVisible(false);
  if (activeHero) activeHero.root.visible = false;
  controller.setZoneClamp(null);
  controller.setCameraClamp(null);
  controller.setFloorHeight(null);
  controller.setEnabled(false);
  dialogue.close();
  holyBag.close();
  portalSanctum.close();
  victoryUi.close();
  selectUi.sync(masterState.get().characterId);
  selectUi.setVisible(true);
  hud.setVisible(false);
  hud.setBoss(null);
  applyHeavenState('beautiful');
  updatePedestalHighlight();
  positionSelectCamera();
}

function p6Check(s) {
  const cr = s.holyBag?.crystals || {};
  const totalDone = ['life', 'flame', 'frost', 'depths', 'earth', 'storms', 'eternity'].filter((k) => cr[k]).length;
  if (totalDone >= 6) {
    return 'All six elemental crystals blaze together in harmony! Enter the Corrupted Realm to cure the Void Sovereign and reclaim the Crystal of Eternity!';
  }
  return `Come closer, child. What you saw at the fountain was the illusion shattering — Heaven fell long ago. Travel through the Portal Sanctum to defeat & cure the Monster Kings and reclaim all seven crystals (${totalDone} / 7)!`;
}

// --- Prologue Cutscene Overlay & Director (wake in bed -> blink -> eerie market -> fountain crimson blink -> Elder!) ---
const cutscene = createCutscene({ container: app });
const prologue = createPrologueDirector({
  cutscene,
  audio,
  hud,
  dialogue,
  applyHeavenState,
  enterZone,
  setHeroPose: (x, y, z, rx, ry) => {
    if (!activeHero) return;
    activeHero.root.position.set(x, y, z);
    activeHero.root.rotation.set(rx, ry, 0);
  },
  setCameraDirect: (cx, cy, cz, lx, ly, lz) => {
    controller.setEnabled(false);
    camera.position.set(cx, cy, cz);
    camera.lookAt(lx, ly, lz);
  },
  unlockGameplay: (x, z, yaw, camYaw) => {
    if (activeHero) activeHero.root.rotation.x = 0;
    controller.teleport(x, z, yaw, camYaw);
    controller.setEnabled(true);
  },
  setObjective: (t, d, tot, id) => masterState.setObjective(t, d, tot, id),
  markFlag: (k, v) => masterState.setFlag(k, v)
});

function enterPlay(skipPrologue = false) {
  mode = 'play';
  selectStage.visible = false;
  selectUi.setVisible(false);
  spawnPlayerHero(masterState.get().characterId);
  activeHero.root.visible = true;
  portalSanctum.close();
  victoryUi.close();
  heaven.setNpcsVisible(true);

  const flags = masterState.get().flags || {};
  if (!skipPrologue && !flags.wokeUp) {
    masterState.setFlag('wokeUp', true);
    enterZone('house');
    prologue.runWakeUpCutscene(ensureHouse());
    return;
  }

  zone = 'plaza';
  heaven.setVisible(true);
  grandHall.setVisible(false);
  if (houseScene) houseScene.setVisible(false);
  if (marketScene) marketScene.setVisible(false);
  for (const id of Object.keys(REALMS_BY_ID)) REALMS_BY_ID[id].setVisible(false);
  pickups.setVisible(masterState.get().heavenState === 'beautiful');
  combat.setVisible(true);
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
let minimapAccum = 0;
let lastBossSig = '';
let lastCd1 = -1;
let lastCd2 = -1;
let lastPromptId = null;

function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;

  skyFx.update(dt);
  if (zone === 'plaza') {
    heaven.update(dt);
    pickups.update(dt);
  } else if (zone === 'hall') {
    grandHall.update(dt);
  } else if (zone === 'market' && marketScene) {
    marketScene.update(dt);
  } else if (REALMS_BY_ID[zone]) {
    REALMS_BY_ID[zone].update(dt);
  }
  if (hurtInvuln > 0) hurtInvuln -= dt;
  if (skillCd1 > 0) skillCd1 = Math.max(0, skillCd1 - dt);
  if (skillCd2 > 0) skillCd2 = Math.max(0, skillCd2 - dt);
  if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);
  hud.setDashState(Boolean(masterState.get().flags?.aegisUnlocked), dashCd);

  // Update Verdant Dash ghost afterimages & emerald impact shockwave rings
  for (let i = dashAfterimages.length - 1; i >= 0; i--) {
    const a = dashAfterimages[i];
    a.life -= dt;
    if (a.life <= 0) { scene.remove(a.mesh); a.mat.dispose(); dashAfterimages.splice(i, 1); }
    else a.mat.opacity = (a.life / a.maxLife) * 0.44;
  }
  for (let i = dashWaves.length - 1; i >= 0; i--) {
    const w = dashWaves[i];
    w.life -= dt;
    if (w.life <= 0) { scene.remove(w.mesh); w.mat.dispose(); dashWaves.splice(i, 1); }
    else {
      const p = 1 - w.life / w.maxLife;
      w.mesh.scale.setScalar(0.3 + p * 2.4);
      w.mat.opacity = (1 - p) * 0.85;
    }
  }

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
  } else if (!prologue.isRunning()) {
    // Straight-line locked Verdant Dash movement (ZERO mid-dash steering or auto-aim!)
    if (dashActiveTimer > 0) {
      dashActiveTimer = Math.max(0, dashActiveTimer - dt);
      const hp = controller.getPos();
      const dashSpeed = 24.5;
      hp.x += dashDirX * dashSpeed * dt;
      hp.z += dashDirZ * dashSpeed * dt;
      if (zone === 'verdant') ensureVerdant().clampPosition(hp);
      afterimageAccum += dt;
      if (afterimageAccum >= 0.085) {
        afterimageAccum = 0;
        spawnAfterimage(hp, controller.getYaw());
      }
      // Hit enemies straight in path ONCE per dash for EXACT 3× sword damage (3D)!
      const dashDmg = Math.round((masterState.get().atk || 18) * 3);
      if (zone === 'verdant') {
        for (const e of ensureVerdant().enemies) {
          if (e.dead || dashHitIds.has(e.id)) continue;
          if (Math.hypot(e.x - hp.x, e.z - hp.z) < e.rig.radius + 1.65) {
            dashHitIds.add(e.id);
            spawnDashShockwave(e.x, e.z);
            damageVerdantEnemy(e, dashDmg, hp);
          }
        }
      } else if (zone !== 'hall' && zone !== 'house' && zone !== 'market') {
        combat.playerAoeSkill(hp, 2.2, dashDmg, '#52ff9e');
      }
    }

    controller.update(dt, activeHero);
    const pausedOrModal = dialogue.isOpen() || holyBag.isOpen() || portalSanctum.isOpen() || victoryUi.isOpen() || playerDead;
    combat.update(dt, controller.getPos(), zone !== 'hall' && zone !== 'house' && zone !== 'market' && zone !== 'verdant' && !pausedOrModal);

    // --- VERDANT OPEN-WORLD AI (12 DISTINCT SPECIES + 3-STAGE BEAST KING + REGION TOASTS!) ---
    if (zone === 'verdant' && verdantWorld) {
      verdantWorld.update(dt, camera);
      const pp = controller.getPos();
      const curRegion = verdantWorld.getRegionName(pp.z, pp.x);
      if (curRegion !== lastVerdantRegion) {
        lastVerdantRegion = curRegion;
        hud.showToast(`⟐ ${curRegion}`, 2400);
      }
      if (!pausedOrModal && !verdantWorld.isBossDefeated()) {
        for (const e of verdantWorld.enemies) {
          if (e.dead) continue;
          const dx = pp.x - e.x, dz = pp.z - e.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 48) continue; // distance-gated perf!
          let moving = false;
          if (dist < e.aggroDist) {
            // Corrupted Wolves retreat briefly at low HP; Spore Sprites drift back when approached!
            const flee = (e.retreatLow && e.hp / e.maxHp < 0.32) || (e.ranged && dist < 3.6);
            const speedMult = e.isBoss ? (e.stage === 3 ? 1.48 : e.stage === 2 ? 1.24 : 1.0) : 1.0;
            if (e.isBoss) hud.setBoss({ name: `${e.name} (Stage ${e.stage})`, hp: e.hp, maxHp: e.maxHp });
            if (dist > e.range || flee) {
              const dir = flee ? -1 : 1;
              e.x += (dx / (dist || 1)) * e.speed * speedMult * dir * dt;
              e.z += (dz / (dist || 1)) * e.speed * speedMult * dir * dt;
              moving = true;
            }
            e.rig.root.rotation.y = Math.atan2(dx, dz);
            e.attackCd -= dt * speedMult;
            if (dist <= e.range + 0.4 && e.attackCd <= 0) {
              e.attackCd = e.isBoss ? 1.05 : 1.25;
              if (hurtInvuln <= 0) {
                hurtInvuln = 0.52;
                const hitDmg = e.isBoss ? Math.round(e.atk * (1 + (e.stage - 1) * 0.25)) : e.atk;
                audio.playHurt();
                hud.triggerHurtFlash();
                masterState.restoreVitals(-hitDmg, 0);
                if (masterState.get().hp <= 0) { playerDead = true; hud.showDeath(); }
              }
            }
          }
          e.rig.root.position.set(e.x, e.isBoss ? 0.5 : 0, e.z);
          e.rig.update?.(dt, { moving, attacking: e.attackCd > 0.9, stage: e.stage || 1 });
        }
      }
    }

    // Trigger Town Waterfall / Fountain Blink-Horror Climax when walking up to the center fountain!
    if (zone === 'plaza' && masterState.get().flags?.waitingForFountain && !masterState.get().flags?.fountainClimaxDone && !pausedOrModal) {
      const pp = controller.getPos();
      if (Math.hypot(pp.x, pp.z + 6.5) < 9.5) {
        masterState.setFlag('waitingForFountain', false);
        prologue.runFountainHorrorClimax();
      }
    }

    // Walk/jump directly through any of the 7 Circular Portal Rings in Grand Hall to teleport!
    if (zone === 'hall' && !prologue.isRunning() && !pausedOrModal && grandHall.portalRings) {
      const hp = controller.getPos();
      for (const ring of grandHall.portalRings) {
        if (Math.hypot(hp.x - ring.x, hp.z - ring.z) < 1.55) {
          audio.playPortal();
          hud.showToast(`Entering ${ring.label} Realm...`, 2200);
          enterZone(ring.realmId);
          break;
        }
      }
    }

    // Only touch DOM when values actually change
    const activeBoss = zone !== 'hall' ? combat.getActiveBoss() : null;
    const bossSig = activeBoss ? `${activeBoss.name}:${activeBoss.hp}` : '';
    if (bossSig !== lastBossSig) { lastBossSig = bossSig; hud.setBoss(activeBoss); }

    const c1 = Math.ceil(skillCd1 * 10);
    const c2 = Math.ceil(skillCd2 * 10);
    if (c1 !== lastCd1 || c2 !== lastCd2) { lastCd1 = c1; lastCd2 = c2; hud.setSkillCooldowns(skillCd1, skillCd2); }

    // Auto-collect if hero walks directly onto a celestial pickup on the plaza
    if (zone === 'plaza' && masterState.get().heavenState === 'beautiful') {
      const closePickup = pickups.getNearby(controller.getPos(), 1.6);
      if (closePickup) collectWorldItem(closePickup);
    }
    const prompt = pausedOrModal ? null : getNearbyInteractable();
    const pId = prompt ? `${prompt.id}:${prompt.label}` : '';
    if (pId !== lastPromptId) { lastPromptId = pId; hud.setInteractPrompt(prompt); }

    // Throttle Canvas2D minimap redraw to ~12 Hz instead of 60 Hz!
    minimapAccum += dt;
    if (minimapAccum >= 0.08) {
      minimapAccum = 0;
      hud.drawMinimap(
        controller.getPos(),
        controller.getYaw(),
        REALM_META[zone]?.minimapState ?? heaven.getHeavenState(),
        zone === 'plaza' ? heaven.guardPos : null,
        zone === 'plaza' ? pickups.getActivePositions() : [],
        {
          zone,
          hallDoorPos: zone === 'plaza' ? heaven.hallDoorPos : (REALMS_BY_ID[zone] ? { x: 0, z: 18.2 } : null),
          luminaPos: grandHall.luminaPos,
          enemyDots: zone !== 'hall' ? combat.getEnemyPositions() : []
        }
      );
    }
  }

  renderFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__ELYSIUM__ = {
  selectCharacter: (id) => { selectId = id; selectUi.sync(id); masterState.setCharacter(id); updatePedestalHighlight(); },
  confirmCharacter: (id) => { selectId = id; masterState.confirmCharacter(id); enterPlay(); },
  enterSelect,
  enterPlay,
  triggerWakeUp: () => { enterZone('house'); prologue.runWakeUpCutscene(ensureHouse()); },
  triggerFountainClimax: () => { enterZone('plaza'); prologue.runFountainHorrorClimax(); },
  triggerLuminaStory: () => { enterZone('hall'); prologue.runLuminaStoryCutscene(); },
  awakenVerdantShield,
  triggerVerdantDash,
  getVerdantState: () => ({
    zone,
    aegisUnlocked: Boolean(masterState.get().flags?.aegisUnlocked),
    dashCd,
    enemiesCount: verdantWorld?.enemies?.length || 0,
    region: verdantWorld ? verdantWorld.getRegionName(controller.getPos().z, controller.getPos().x) : null
  }),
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
  openHolyBag: () => { clearTimeout(fallTimer); dialogue.close(); portalSanctum.close(); holyBag.open(); },
  closeHolyBag: () => holyBag.close(),
  startTrial: startSanctumTrial,
  spawnBoss: () => combat.spawnBoss(),
  spawnRealmBoss: (id) => combat.spawnRealmBoss(id),
  triggerFallOfHeaven,
  openPortalSanctum: () => { clearTimeout(fallTimer); dialogue.close(); holyBag.close(); portalSanctum.open(); },
  closePortalSanctum: () => portalSanctum.close(),
  openVictory: () => { clearTimeout(fallTimer); dialogue.close(); holyBag.close(); portalSanctum.close(); victoryUi.open(); },
  restoreHeaven: () => {
    for (const k of ['life', 'flame', 'frost', 'depths', 'earth', 'storms', 'eternity']) masterState.setHolyCrystal(k, true);
    masterState.setFlag('heavenRestored', true);
    applyHeavenState('beautiful');
    masterState.setObjective('✦ Heaven Restored (7 / 7 Crystals!)', 7, 7, 'victory');
    victoryUi.open();
  },
  claimCrystal: (k) => { masterState.setHolyCrystal(k, true); applyHeavenState(masterState.get().heavenState); },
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
