/**
 * ELYSIUM — Unified Persistent Game State
 * Save key: elysium_save_v1 (supports future realms, quests, crystals & story flags).
 */
import { STARTER_BAG } from './inventory.js';

const SAVE_KEY = 'elysium_save_v1';

export function createDefaultState() {
  return {
    version: 1,
    characterId: 'male',
    characterConfirmed: false,
    heavenState: 'beautiful', // 'beautiful' | 'destroyed'
    level: 1,
    xp: 0,
    xpNext: 100,
    atk: 18,
    hp: 100,
    maxHp: 100,
    mp: 50,
    maxMp: 50,
    objective: {
      id: 'talk_guard',
      text: 'Talk to the Guard',
      done: 0,
      total: 1
    },
    flags: {},
    collected: [],
    settings: {
      camSensitivity: 1.0,
      invertY: false,
      masterVolume: 0.7,
      sfxEnabled: true,
      musicEnabled: true
    },
    realms: { heaven: 'beautiful' },
    // Architecturally separate Holy Bag for the 7 Celestial Crystals (future phases)
    holyBag: {
      crystals: {
        life: false,
        flame: false,
        frost: false,
        depths: false,
        earth: false,
        storms: false,
        eternity: false
      }
    },
    bag: STARTER_BAG.map((i) => ({ ...i }))
  };
}

export function createMasterState() {
  let state = loadFromStorage();
  const listeners = new Set();

  function loadFromStorage() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('reset') === '1' || params.get('newgame') === '1') {
        localStorage.removeItem(SAVE_KEY);
        params.delete('reset');
        params.delete('newgame');
        const nextUrl = window.location.pathname + (params.toString() ? `?${params}` : '') + window.location.hash;
        window.history.replaceState({}, '', nextUrl);
        return createDefaultState();
      }
    } catch {
      // Ignore query/storage errors
    }
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const base = createDefaultState();
      const rawBag = Array.isArray(parsed.bag) ? parsed.bag : base.bag;
      const hasNewStarter = rawBag.some((e) => e && (e.id === 'health_potion' || e.id === 'mana_potion' || e.id === 'gold_coin'));
      return {
        ...base,
        ...parsed,
        objective: { ...base.objective, ...(parsed.objective || {}) },
        settings: { ...base.settings, ...(parsed.settings || {}) },
        collected: Array.isArray(parsed.collected) ? parsed.collected : [],
        holyBag: {
          crystals: { ...base.holyBag.crystals, ...((parsed.holyBag && parsed.holyBag.crystals) || {}) }
        },
        bag: hasNewStarter ? rawBag : base.bag
      };
    } catch {
      return createDefaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
    listeners.forEach((fn) => fn(state));
  }

  return {
    get: () => state,
    save,
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setCharacter(id) {
      state.characterId = id === 'female' ? 'female' : 'male';
      save();
    },
    confirmCharacter(id) {
      if (id) state.characterId = id === 'female' ? 'female' : 'male';
      state.characterConfirmed = true;
      save();
    },
    setHeavenState(hs) {
      state.heavenState = hs === 'destroyed' ? 'destroyed' : 'beautiful';
      state.realms.heaven = state.heavenState;
      save();
    },
    setObjective(text, done = 0, total = 1, id = state.objective.id) {
      state.objective = { id, text, done, total };
      save();
    },
    restoreVitals(dhp, dmp) {
      state.hp = Math.min(state.maxHp, Math.max(0, state.hp + dhp));
      state.mp = Math.min(state.maxMp, Math.max(0, state.mp + dmp));
      save();
    },
    spendMp(cost) {
      if (state.mp < cost) return false;
      state.mp = Math.max(0, state.mp - cost);
      save();
      return true;
    },
    addXp(amount) {
      state.xp = (state.xp || 0) + amount;
      let leveledUp = false;
      while (state.xp >= (state.xpNext || 100)) {
        state.xp -= state.xpNext || 100;
        state.level += 1;
        state.xpNext = Math.round((state.xpNext || 100) * 1.45);
        state.maxHp += 20;
        state.maxMp += 10;
        state.atk = (state.atk || 18) + 5;
        state.hp = state.maxHp;
        state.mp = state.maxMp;
        leveledUp = true;
      }
      save();
      return { leveledUp, level: state.level };
    },
    setFlag(key, value = true) {
      state.flags = state.flags || {};
      state.flags[key] = value;
      save();
    },
    setHolyCrystal(crystalKey, value = true) {
      if (crystalKey in state.holyBag.crystals) {
        state.holyBag.crystals[crystalKey] = Boolean(value);
        save();
      }
    },
    setBag(serialized) {
      state.bag = serialized;
      save();
    },
    updateSettings(patch) {
      state.settings = { ...state.settings, ...patch };
      save();
    },
    markCollected(pickupId) {
      if (!state.collected.includes(pickupId)) {
        state.collected.push(pickupId);
        save();
      }
    },
    reset() {
      state = createDefaultState();
      save();
    }
  };
}
