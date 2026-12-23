/**
 * ELYSIUM — Phase 5 Portal Sanctum UI
 * Lets the player travel between Heaven and the 7 Realms, showing
 * Locked / Available / Purified status for each Celestial Crystal.
 */
const REALMS = [
  {
    id: 'verdant',
    crystalKey: 'life',
    name: 'Verdant Realm',
    crystal: 'Crystal of Life',
    boss: 'Bramble Sovereign',
    color: '#4ee67a',
    unlocked: true,
    desc: 'Overgrown emerald ruins watched over by ancient forest spirits.'
  },
  {
    id: 'infernal',
    crystalKey: 'flame',
    name: 'Infernal Realm',
    crystal: 'Crystal of Flame',
    boss: 'Pyroclast Rex',
    color: '#ff6438',
    unlocked: true,
    desc: 'Volcanic obsidian citadel suspended over rivers of molten magma.'
  },
  {
    id: 'frozen',
    crystalKey: 'frost',
    name: 'Frozen Realm',
    crystal: 'Crystal of Frost',
    boss: 'Glacier Archon',
    color: '#6ee2ff',
    unlocked: false,
    desc: 'Phase 7 — Crystalline ice spires beneath eternal aurora snows.'
  },
  {
    id: 'abyssal',
    crystalKey: 'depths',
    name: 'Abyssal Realm',
    crystal: 'Crystal of Depths',
    boss: 'Leviathan Regent',
    color: '#3b82ff',
    unlocked: false,
    desc: 'Phase 7 — Bioluminescent coral sanctum deep beneath the tides.'
  },
  {
    id: 'forgotten',
    crystalKey: 'earth',
    name: 'Forgotten Realm',
    crystal: 'Crystal of Earth',
    boss: 'Monolith Warden',
    color: '#eab44c',
    unlocked: false,
    desc: 'Phase 8 — Sunken desert temples of shifting golden stone.'
  },
  {
    id: 'storm',
    crystalKey: 'storms',
    name: 'Storm Realm',
    crystal: 'Crystal of Storms',
    boss: 'Tempest Lord',
    color: '#b078ff',
    unlocked: false,
    desc: 'Phase 8 — Floating sky-bridges torn by perpetual lightning.'
  },
  {
    id: 'corrupted',
    crystalKey: 'eternity',
    name: 'Corrupted Realm',
    crystal: 'Crystal of Eternity',
    boss: 'Void Sovereign',
    color: '#fff3ba',
    unlocked: false,
    desc: 'Phase 9 — Final mirror-void fortress before restoring Heaven.'
  }
];

export function createPortalSanctum({ container, state, callbacks }) {
  const el = document.createElement('div');
  el.className = 'modal-backdrop hidden';
  el.innerHTML = `
    <div class="modal-panel portal-panel">
      <div class="modal-head">
        <h2>PORTAL SANCTUM</h2>
        <span class="holy-count" data-role="ps-count">0 / 7 Purified</span>
        <button class="modal-close" data-role="ps-close" type="button">✕</button>
      </div>
      <p class="holy-sub">Choose a realm portal to reclaim a scattered Celestial Crystal.</p>
      <div class="portal-list" data-role="ps-list"></div>
      <div class="portal-foot">
        <button class="pause-btn primary" data-act="ps-heaven" type="button" style="justify-content:center">Return to Heaven Citadel</button>
      </div>
    </div>
  `;
  container.appendChild(el);

  const listEl = el.querySelector('[data-role="ps-list"]');
  const countEl = el.querySelector('[data-role="ps-count"]');

  function render() {
    const s = state.get();
    const crystals = s.holyBag?.crystals || {};
    const purified = REALMS.filter((r) => crystals[r.crystalKey]).length;
    countEl.textContent = `${purified} / 7 Purified`;

    listEl.innerHTML = '';
    for (const r of REALMS) {
      const done = Boolean(crystals[r.crystalKey]);
      const card = document.createElement('div');
      card.className = `portal-card${done ? ' purified' : ''}${!r.unlocked ? ' locked' : ''}`;
      card.style.borderColor = done ? '#ffe68c' : (r.unlocked ? r.color : 'rgba(110,140,194,0.32)');

      card.innerHTML = `
        <div class="portal-orb" style="background:radial-gradient(circle,${r.color},rgba(10,18,36,0.9));box-shadow:0 0 12px ${r.unlocked ? r.color : 'transparent'}"></div>
        <div class="portal-meta">
          <b>${r.name} <em>${done ? '✦ Purified' : (r.unlocked ? r.crystal : 'Sealed')}</em></b>
          <small>${r.unlocked ? `Monster King: ${r.boss}` : r.desc}</small>
        </div>
        ${r.unlocked ? `<button class="portal-go" data-realm="${r.id}" type="button">${done ? 'Revisit' : 'Enter'}</button>` : `<span class="portal-lock">🔒</span>`}
      `;
      const goBtn = card.querySelector('[data-realm]');
      if (goBtn) {
        goBtn.addEventListener('click', () => {
          close();
          callbacks.onTravel?.(r.id);
        });
      }
      listEl.appendChild(card);
    }
  }

  function open() {
    el.classList.remove('hidden');
    render();
    callbacks.onModalChange?.(true);
  }
  function close() {
    el.classList.add('hidden');
    callbacks.onModalChange?.(false);
  }

  el.querySelector('[data-role="ps-close"]').addEventListener('click', close);
  el.querySelector('[data-act="ps-heaven"]').addEventListener('click', () => {
    close();
    callbacks.onTravel?.('plaza');
  });
  state.onChange(() => { if (!el.classList.contains('hidden')) render(); });

  return { open, close, isOpen: () => !el.classList.contains('hidden') };
}
