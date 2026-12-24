/**
 * ELYSIUM — Phase 4 Separate HOLY BAG Panel (7 Celestial Crystals)
 * Kept architecturally separate from the 12-slot everyday Inventory Bag.
 */
const CRYSTALS = [
  { key: 'life', name: 'Crystal of Life', realm: 'Verdant Realm', color: '#4ee67a', glow: 'rgba(78,230,122,0.5)' },
  { key: 'flame', name: 'Crystal of Flame', realm: 'Infernal Realm', color: '#ff6438', glow: 'rgba(255,100,56,0.5)' },
  { key: 'frost', name: 'Crystal of Frost', realm: 'Frozen Realm', color: '#6ee2ff', glow: 'rgba(110,226,255,0.5)' },
  { key: 'depths', name: 'Crystal of Depths', realm: 'Abyssal Realm', color: '#3b82ff', glow: 'rgba(59,130,255,0.5)' },
  { key: 'earth', name: 'Crystal of Earth', realm: 'Forgotten Realm', color: '#eab44c', glow: 'rgba(234,180,76,0.5)' },
  { key: 'storms', name: 'Crystal of Storms', realm: 'Storm Realm', color: '#b078ff', glow: 'rgba(176,120,255,0.5)' },
  { key: 'eternity', name: 'Crystal of Eternity', realm: 'Corrupted Realm', color: '#fff3ba', glow: 'rgba(255,243,186,0.6)' }
];

function crystalSvg(color, active) {
  const fill = active ? color : '#2b3954';
  const stroke = active ? '#ffffff' : '#586d94';
  return `<svg viewBox="0 0 64 64" fill="none">
    <polygon points="32,4 50,24 44,52 32,60 20,52 14,24" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/>
    <polygon points="32,4 32,60 44,52 50,24" fill="rgba(0,0,0,0.22)"/>
    <polygon points="32,4 20,24 32,36 44,24" fill="rgba(255,255,255,${active ? '0.45' : '0.08'})"/>
  </svg>`;
}

export function createHolyBag({ container, state, onModalChange }) {
  const el = document.createElement('div');
  el.className = 'modal-backdrop hidden';
  el.innerHTML = `
    <div class="modal-panel holy-panel">
      <div class="modal-head">
        <h2>HOLY BAG</h2>
        <span class="holy-count" data-role="holy-count">0 / 7</span>
        <button class="modal-close" data-role="holy-close" type="button">✕</button>
      </div>
      <p class="holy-sub">Sacred vessel forged to hold the seven Celestial Crystals that seal Heaven.</p>
      <div class="holy-grid" data-role="holy-grid"></div>
      <div class="holy-trial" data-role="holy-trial">Sanctum Trial: Locked</div>
    </div>
  `;
  container.appendChild(el);

  const gridEl = el.querySelector('[data-role="holy-grid"]');
  const countEl = el.querySelector('[data-role="holy-count"]');
  const trialEl = el.querySelector('[data-role="holy-trial"]');

  function render() {
    const s = state.get();
    const map = (s.holyBag && s.holyBag.crystals) || {};
    let claimed = 0;
    gridEl.innerHTML = '';
    for (const c of CRYSTALS) {
      const ok = Boolean(map[c.key]);
      if (ok) claimed += 1;
      const card = document.createElement('div');
      card.className = `holy-slot${ok ? ' claimed' : ''}`;
      if (ok) card.style.boxShadow = `0 0 14px ${c.glow}`;
      card.innerHTML = `
        <div class="holy-ico">${crystalSvg(c.color, ok)}</div>
        <b>${c.name.replace('Crystal of ', '')}</b>
        <small>${ok ? 'Reclaimed' : c.realm.replace(' Realm', '')}</small>
      `;
      gridEl.appendChild(card);
    }
    countEl.textContent = `${claimed} / 7`;
    if (claimed >= 7) {
      trialEl.textContent = '✦ All Seven Crystals Reclaimed — Heaven Restored!';
    } else if (claimed >= 6) {
      trialEl.textContent = '✦ 6 / 7 Reclaimed — Only the Corrupted Realm of Eternity remains!';
    } else if (s.flags?.heavenFallen) {
      trialEl.textContent = `✦ Heaven Fallen — Reclaim remaining crystals via Portal Sanctum (${claimed} / 7)`;
    } else if (s.flags?.trialCleared) {
      trialEl.textContent = '✦ Sanctum Trial Cleared — Speak with Arch-Fairy Lumina!';
    } else {
      trialEl.textContent = 'Sanctum Trial: Defeat the Corrupted Wisps & Rift Warden';
    }
  }

  function open() {
    el.classList.remove('hidden');
    render();
    onModalChange?.(true);
  }
  function close() {
    el.classList.add('hidden');
    onModalChange?.(false);
  }

  el.querySelector('[data-role="holy-close"]').addEventListener('click', close);
  state.onChange(() => { if (!el.classList.contains('hidden')) render(); });

  return { open, close, isOpen: () => !el.classList.contains('hidden') };
}
