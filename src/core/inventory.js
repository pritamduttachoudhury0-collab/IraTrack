/**
 * ELYSIUM — Simple Reusable Inventory Foundation ("Bag")
 * Kept architecturally separate from future "Holy Bag" (7 Celestial Crystals).
 */
export const BAG_CAPACITY = 12;

export const ITEM_ICONS = Object.freeze({
  sword: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>`,
  crest: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="11" r="2.5"/></svg>`,
  potion: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v5.5L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 8.5V3"/><path d="M7 15h10"/></svg>`,
  shard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 19 9 12 22 5 9 12 2"/></svg>`,
  scroll: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/></svg>`
});

export const ITEM_CATALOG = Object.freeze({
  guardian_blade: Object.freeze({
    id: 'guardian_blade',
    name: "Guardian's Blade",
    category: 'Equipment',
    icon: 'sword',
    color: '#ffd978',
    stackable: false,
    usable: false,
    description: 'Standard-issue celestial steel blade inlaid with warm golden runes.'
  }),
  celestial_crest: Object.freeze({
    id: 'celestial_crest',
    name: 'Celestial Insignia',
    category: 'Relic',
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
    icon: 'potion',
    color: '#6ff0a8',
    stackable: true,
    usable: true,
    description: 'Restores 35 HP and 15 Energy with a faint warmth of Heavenly Light.'
  }),
  sky_shard: Object.freeze({
    id: 'sky_shard',
    name: 'Starlight Shard',
    category: 'Material',
    icon: 'shard',
    color: '#8ee6ff',
    stackable: true,
    usable: false,
    description: 'A luminous fragment drifted down from the floating sanctuary islands.'
  }),
  guard_letter: Object.freeze({
    id: 'guard_letter',
    name: 'Guard Orders',
    category: 'Note',
    icon: 'scroll',
    color: '#ffe2a8',
    stackable: false,
    usable: false,
    description: 'Report to the Royal Guard standing before the Central Fountain plaza.'
  })
});

export const STARTER_BAG = Object.freeze([
  { id: 'guardian_blade', qty: 1 },
  { id: 'celestial_crest', qty: 1 },
  { id: 'dawn_elixir', qty: 2 }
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
