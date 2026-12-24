/**
 * ELYSIUM — Inventory System ("Inventory" w/ Bag, Items, Materials & Quest tabs)
 * Exact visual match to user's Inventory mockup (Health Potion 5, Mana Potion 3,
 * Sky Crystal 2, Gold Coin 100).
 * Kept architecturally separate from future "Holy Bag" (7 Celestial Crystals).
 */
export const BAG_CAPACITY = 12;

// Rich painted fantasy SVG icons matching the mockup
export const ITEM_ICONS = Object.freeze({
  shield_verdant: `<svg viewBox="0 0 64 64" fill="none">
    <path d="M32 6L52 14v18c0 14-9 22-20 26C21 54 12 46 12 32V14L32 6z" fill="#3a2414" stroke="#f0c858" stroke-width="3"/>
    <path d="M32 10L47 16v15c0 11-7 18-15 22-8-4-15-11-15-22V16l15-6z" fill="#523620" stroke="#3ae882" stroke-width="1.8"/>
    <path d="M32 14v36M19 28l13 4 13-4" stroke="#5cf598" stroke-width="1.8" opacity="0.7"/>
    <polygon points="32,20 39,30 32,42 25,30" fill="#2ee87c" stroke="#d8ffe6" stroke-width="1.5"/>
    <circle cx="22" cy="18" r="3" fill="#4cf596"/><circle cx="42" cy="18" r="3" fill="#4cf596"/>
  </svg>`,

  bag: `<svg viewBox="0 0 64 64" fill="none">
    <path d="M22 18c0-6 4.5-10 10-10s10 4 10 10" stroke="#7d4a22" stroke-width="5" stroke-linecap="round"/>
    <path d="M16 24c0-4 3-7 7-7h18c4 0 7 3 7 7l3 27c.5 4-2.5 7-6.5 7h-25c-4 0-7-3-6.5-7l3-27z" fill="url(#bagBody)" stroke="#4c2c12" stroke-width="3"/>
    <path d="M15 26c0-4 3.5-8 8-8h18c4.5 0 8 4 8 8v5c0 3-2 5-5 5H20c-3 0-5-2-5-5v-5z" fill="url(#bagFlap)" stroke="#4c2c12" stroke-width="2.5"/>
    <rect x="27" y="30" width="10" height="10" rx="2" fill="#e8ba4c" stroke="#5a3914" stroke-width="2"/>
    <rect x="19" y="42" width="26" height="11" rx="3" fill="#9a6332" stroke="#4c2c12" stroke-width="2"/>
    <path d="M21 20h10" stroke="rgba(255,232,190,0.4)" stroke-width="2.5" stroke-linecap="round"/>
    <defs>
      <linearGradient id="bagBody" x1="16" y1="18" x2="48" y2="58" gradientUnits="userSpaceOnUse"><stop stop-color="#c98544"/><stop offset="1" stop-color="#7c471e"/></linearGradient>
      <linearGradient id="bagFlap" x1="16" y1="18" x2="48" y2="36" gradientUnits="userSpaceOnUse"><stop stop-color="#e09a52"/><stop offset="1" stop-color="#9e5d2a"/></linearGradient>
    </defs>
  </svg>`,

  health_potion: `<svg viewBox="0 0 64 64" fill="none">
    <rect x="25" y="6" width="14" height="8" rx="2.5" fill="#c98a52" stroke="#5e3a1a" stroke-width="2.5"/>
    <rect x="23" y="13" width="18" height="5" rx="2" fill="#d9eef8" stroke="#6d8ea4" stroke-width="2"/>
    <path d="M26 18h12v7c10 4 14 14 12 22-2 7-8 11-18 11s-16-4-18-11c-2-8 2-18 12-22v-7z" fill="#e9f6fc" stroke="#85a6be" stroke-width="2.5"/>
    <path d="M16.5 40c1 8 6.5 14.5 15.5 14.5S46.5 48 47.5 40c-5 2.5-10 3-15.5 1.5S22 39 16.5 40z" fill="url(#hpLiq)"/>
    <ellipse cx="32" cy="40" rx="15" ry="3.6" fill="#ff7878" opacity="0.88"/>
    <path d="M21 31c-2 4-2 9-1 13" stroke="rgba(255,255,255,0.8)" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="24" cy="48" r="2.2" fill="rgba(255,255,255,0.65)"/>
    <defs><linearGradient id="hpLiq" x1="16" y1="36" x2="48" y2="56" gradientUnits="userSpaceOnUse"><stop stop-color="#ff4d4d"/><stop offset="0.6" stop-color="#dc1c26"/><stop offset="1" stop-color="#9e0e18"/></linearGradient></defs>
  </svg>`,

  mana_potion: `<svg viewBox="0 0 64 64" fill="none">
    <rect x="25" y="6" width="14" height="8" rx="2.5" fill="#c98a52" stroke="#5e3a1a" stroke-width="2.5"/>
    <rect x="23" y="13" width="18" height="5" rx="2" fill="#d9eef8" stroke="#6d8ea4" stroke-width="2"/>
    <path d="M26 18h12v7c10 4 14 14 12 22-2 7-8 11-18 11s-16-4-18-11c-2-8 2-18 12-22v-7z" fill="#e9f6fc" stroke="#85a6be" stroke-width="2.5"/>
    <path d="M16.5 40c1 8 6.5 14.5 15.5 14.5S46.5 48 47.5 40c-5 2.5-10 3-15.5 1.5S22 39 16.5 40z" fill="url(#mpLiq)"/>
    <ellipse cx="32" cy="40" rx="15" ry="3.6" fill="#7be0ff" opacity="0.9"/>
    <path d="M21 31c-2 4-2 9-1 13" stroke="rgba(255,255,255,0.8)" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="24" cy="48" r="2.2" fill="rgba(255,255,255,0.65)"/>
    <defs><linearGradient id="mpLiq" x1="16" y1="36" x2="48" y2="56" gradientUnits="userSpaceOnUse"><stop stop-color="#4cc2ff"/><stop offset="0.6" stop-color="#1d74eb"/><stop offset="1" stop-color="#1244a8"/></linearGradient></defs>
  </svg>`,

  shard: `<svg viewBox="0 0 64 64" fill="none">
    <polygon points="32,4 48,24 44,50 32,60 20,50 16,24" fill="url(#cryMain)" stroke="#a8f0ff" stroke-width="2"/>
    <polygon points="32,4 32,60 44,50 48,24" fill="rgba(16,96,210,0.45)"/>
    <polygon points="32,4 22,26 32,36 42,26" fill="rgba(210,250,255,0.65)"/>
    <polygon points="22,26 20,50 32,60 32,36" fill="rgba(64,175,255,0.35)"/>
    <defs><linearGradient id="cryMain" x1="16" y1="6" x2="48" y2="58" gradientUnits="userSpaceOnUse"><stop stop-color="#bff4ff"/><stop offset="0.45" stop-color="#3eb2ff"/><stop offset="1" stop-color="#1650d6"/></linearGradient></defs>
  </svg>`,

  coin: `<svg viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="24" fill="url(#coinOuter)" stroke="#8c5810" stroke-width="3"/>
    <circle cx="32" cy="32" r="18" fill="url(#coinInner)" stroke="#fff2a8" stroke-width="1.8"/>
    <path d="M32 19l4 9 9.5 1-7 6.5 2 9.5L32 40l-8.5 5 2-9.5-7-6.5 9.5-1 4-9z" fill="#b87414" stroke="#ffe98a" stroke-width="1.2"/>
    <path d="M18 22a18 18 0 0 1 16-10" stroke="rgba(255,255,230,0.75)" stroke-width="3" stroke-linecap="round"/>
    <defs>
      <linearGradient id="coinOuter" x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse"><stop stop-color="#ffe785"/><stop offset="0.55" stop-color="#eba92a"/><stop offset="1" stop-color="#a86a12"/></linearGradient>
      <linearGradient id="coinInner" x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse"><stop stop-color="#ffd966"/><stop offset="1" stop-color="#d4921e"/></linearGradient>
    </defs>
  </svg>`,

  sword: `<svg viewBox="0 0 64 64" fill="none">
    <path d="M48 12l4 4-24 24-6 2 2-6L48 12z" fill="#e6f2ff" stroke="#5b789c" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M22 38l-8 8M18 32l14 14" stroke="#e8b84c" stroke-width="4" stroke-linecap="round"/>
    <circle cx="13" cy="49" r="3.5" fill="#ffd970" stroke="#7c5218" stroke-width="1.8"/>
  </svg>`,

  crest: `<svg viewBox="0 0 64 64" fill="none">
    <path d="M32 6l20 8v18c0 13-9 22-20 26C21 54 12 45 12 32V14l20-8z" fill="#2c6fe0" stroke="#f0c454" stroke-width="3.5"/>
    <circle cx="32" cy="29" r="9" fill="#ffe694" stroke="#9e6c1a" stroke-width="2"/>
  </svg>`,

  scroll: `<svg viewBox="0 0 64 64" fill="none">
    <rect x="16" y="10" width="32" height="44" rx="4" fill="#f3dfc0" stroke="#855a2c" stroke-width="3"/>
    <rect x="12" y="10" width="40" height="8" rx="4" fill="#e0be8c" stroke="#6e4620" stroke-width="2.5"/>
    <rect x="12" y="46" width="40" height="8" rx="4" fill="#e0be8c" stroke="#6e4620" stroke-width="2.5"/>
    <path d="M23 26h18M23 33h18M23 40h12" stroke="#8b6238" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`,

  relic: `<svg viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="21" stroke="url(#relGold)" stroke-width="4.5"/>
    <ellipse cx="32" cy="32" rx="22" ry="9" transform="rotate(-32 32 32)" stroke="#ffe694" stroke-width="3"/>
    <ellipse cx="32" cy="32" rx="22" ry="9" transform="rotate(32 32 32)" stroke="#f0be4a" stroke-width="2.6"/>
    <polygon points="32,20 40,32 32,44 24,32" fill="url(#relGem)" stroke="#d8f8ff" stroke-width="2"/>
    <defs>
      <linearGradient id="relGold" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse"><stop stop-color="#fff0aa"/><stop offset="1" stop-color="#b87e1b"/></linearGradient>
      <linearGradient id="relGem" x1="24" y1="20" x2="40" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#d2f8ff"/><stop offset="1" stop-color="#2882f2"/></linearGradient>
    </defs>
  </svg>`
});

export const ITEM_CATALOG = Object.freeze({
  health_potion: Object.freeze({
    id: 'health_potion',
    name: 'Health Potion',
    category: 'Consumable',
    tab: 'items',
    icon: 'health_potion',
    color: '#ff6464',
    stackable: true,
    usable: true,
    description: 'Restores 50 HP.'
  }),
  mana_potion: Object.freeze({
    id: 'mana_potion',
    name: 'Mana Potion',
    category: 'Consumable',
    tab: 'items',
    icon: 'mana_potion',
    color: '#52b8ff',
    stackable: true,
    usable: true,
    description: 'Restores 35 Energy.'
  }),
  sky_crystal: Object.freeze({
    id: 'sky_crystal',
    name: 'Sky Crystal',
    category: 'Material',
    tab: 'materials',
    icon: 'shard',
    color: '#7be0ff',
    stackable: true,
    usable: false,
    description: 'A pure celestial shard infused with Heaven’s light.'
  }),
  gold_coin: Object.freeze({
    id: 'gold_coin',
    name: 'Gold Coin',
    category: 'Currency',
    tab: 'bag',
    icon: 'coin',
    color: '#ffd866',
    stackable: true,
    usable: false,
    description: 'Standard currency minted in the Citadel treasury.'
  }),
  guardian_blade: Object.freeze({
    id: 'guardian_blade',
    name: "Guardian's Blade",
    category: 'Equipment',
    tab: 'items',
    icon: 'sword',
    color: '#ffd978',
    stackable: false,
    usable: false,
    description: 'Standard-issue celestial steel blade inlaid with golden runes.'
  }),
  celestial_crest: Object.freeze({
    id: 'celestial_crest',
    name: 'Celestial Insignia',
    category: 'Relic',
    tab: 'quest',
    icon: 'crest',
    color: '#7ed0ff',
    stackable: false,
    usable: false,
    description: 'Golden compass crest granted to every sworn guard of Elysium.'
  }),
  dawn_elixir: Object.freeze({
    id: 'dawn_elixir',
    name: 'Elixir of Dawn',
    category: 'Consumable',
    tab: 'items',
    icon: 'health_potion',
    color: '#6ff0a8',
    stackable: true,
    usable: true,
    description: 'Restores 35 HP and 15 Energy with a faint warmth of Heavenly Light.'
  }),
  sky_shard: Object.freeze({
    id: 'sky_shard',
    name: 'Starlight Shard',
    category: 'Material',
    tab: 'materials',
    icon: 'shard',
    color: '#8ee6ff',
    stackable: true,
    usable: false,
    description: 'A luminous fragment drifted down from the floating sanctuary islands.'
  }),
  guard_letter: Object.freeze({
    id: 'guard_letter',
    name: 'Guard Orders',
    category: 'Quest Item',
    tab: 'quest',
    icon: 'scroll',
    color: '#ffe2a8',
    stackable: false,
    usable: false,
    description: 'Royal orders received from the Guard before the Central Fountain plaza.'
  }),
  astrolabe_relic: Object.freeze({
    id: 'astrolabe_relic',
    name: 'Sunlit Astrolabe Relic',
    category: 'Artefact',
    tab: 'artefacts',
    icon: 'relic',
    color: '#ffe89a',
    stackable: false,
    usable: false,
    description: 'An ancient miniature celestial compass discovered beside the Fountain of Heaven.'
  }),
  aegis_verdant: Object.freeze({
    id: 'aegis_verdant',
    name: 'Aegis of the Verdant Guardian',
    category: 'Artefact',
    tab: 'artefacts',
    icon: 'shield_verdant',
    color: '#52f096',
    stackable: false,
    usable: false,
    description: 'Enchanted ancient wooden shield set with three living emeralds. Permanently unlocks Verdant Dash (straight shield rush, 3× sword damage, piercing spikes).'
  }),
  verdant_journal: Object.freeze({
    id: 'verdant_journal',
    name: 'Verdant Kingdom Journal',
    category: 'Quest Item',
    tab: 'quest',
    icon: 'scroll',
    color: '#a8f0b8',
    stackable: false,
    usable: false,
    description: 'A tattered chronicle describing how the seven kings united beneath Heavenly Light before the shadow fell.'
  })
});

// Exact starter inventory matching the reference mockup!
export const STARTER_BAG = Object.freeze([
  { id: 'health_potion', qty: 5 },
  { id: 'mana_potion', qty: 3 },
  { id: 'sky_crystal', qty: 2 },
  { id: 'gold_coin', qty: 100 }
]);

export function createInventory({ capacity = BAG_CAPACITY, onUseItem = null } = {}) {
  let slots = [];
  const listeners = new Set();

  const emit = () => {
    const snap = getItems();
    listeners.forEach((fn) => fn(snap));
  };

  function getItems() {
    return slots
      .map((s) => {
        const def = ITEM_CATALOG[s.id];
        return def ? { ...def, qty: s.qty } : null;
      })
      .filter(Boolean);
  }

  function addItem(id, qty = 1) {
    const def = ITEM_CATALOG[id];
    if (!def || qty <= 0) return false;
    const existing = def.stackable ? slots.find((s) => s.id === id) : null;
    if (existing) {
      existing.qty += qty;
    } else {
      if (slots.length >= capacity) return false;
      slots.push({ id, qty: def.stackable ? qty : 1 });
    }
    emit();
    return true;
  }

  function removeItem(id, qty = 1) {
    const idx = slots.findIndex((s) => s.id === id);
    if (idx < 0) return false;
    slots[idx].qty -= qty;
    if (slots[idx].qty <= 0) slots.splice(idx, 1);
    emit();
    return true;
  }

  function useItem(id) {
    const def = ITEM_CATALOG[id];
    if (!def || !def.usable) return false;
    if (!slots.some((s) => s.id === id && s.qty > 0)) return false;
    const ok = onUseItem ? onUseItem(def) !== false : true;
    if (ok) removeItem(id, 1);
    return ok;
  }

  function clear() {
    slots = [];
    emit();
  }

  function serialize() {
    return slots.map((s) => ({ id: s.id, qty: s.qty }));
  }

  function load(raw) {
    slots = [];
    if (Array.isArray(raw)) {
      for (const entry of raw) {
        if (entry && ITEM_CATALOG[entry.id] && entry.qty > 0 && slots.length < capacity) {
          slots.push({ id: entry.id, qty: entry.qty });
        }
      }
    }
    emit();
  }

  function onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  return { capacity, getItems, addItem, removeItem, useItem, clear, serialize, load, onChange };
}
