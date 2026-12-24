/**
 * ELYSIUM — Phase 9 Grand Restoration Finale / Victory Card
 */
export function createVictoryOverlay({ container, state, callbacks }) {
  const el = document.createElement('div');
  el.className = 'modal-backdrop hidden';
  el.innerHTML = `
    <div class="modal-panel victory-panel" style="max-width:460px;text-align:center;border-color:#ffe58a;box-shadow:0 0 42px rgba(255,220,120,0.45)">
      <div style="font-size:2.4rem;line-height:1.1;margin-bottom:4px">✦</div>
      <h2 style="margin:0;font-size:1.35rem;letter-spacing:0.08em;color:#fff0a8">HEAVEN RESTORED</h2>
      <p style="margin:8px 0 14px;color:#d6e6ff;font-size:0.86rem;line-height:1.45">
        All seven Celestial Crystals shine once again inside the Holy Bag. The Great Seal is reborn, the skies blaze cerulean, and the realms stand at peace.
      </p>
      <div data-role="vic-stats" style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-bottom:16px"></div>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <button class="pause-btn primary" data-act="vic-explore" type="button" style="min-width:168px;justify-content:center">Explore Restored Heaven</button>
        <button class="pause-btn" data-act="vic-bag" type="button" style="min-width:140px;justify-content:center">View Holy Bag</button>
      </div>
    </div>
  `;
  container.appendChild(el);

  const statsEl = el.querySelector('[data-role="vic-stats"]');

  function pill(label, val) {
    return `<div style="background:rgba(12,24,52,0.86);border:1px solid rgba(255,224,132,0.45);border-radius:10px;padding:7px 12px;min-width:84px">
      <div style="font-size:0.62rem;text-transform:uppercase;color:#a8c0ea;letter-spacing:0.06em">${label}</div>
      <div style="font-size:0.95rem;font-weight:700;color:#ffe68a">${val}</div>
    </div>`;
  }

  function open() {
    const s = state.get();
    const claimed = Object.values(s.holyBag?.crystals || {}).filter(Boolean).length;
    statsEl.innerHTML = [
      pill('Crystals', `${claimed} / 7`),
      pill('Level', `Lv. ${s.level || 1}`),
      pill('Hero', s.characterId === 'female' ? 'Lyra' : 'Kael')
    ].join('');
    el.classList.remove('hidden');
    callbacks.onModalChange?.(true);
  }
  function close() {
    el.classList.add('hidden');
    callbacks.onModalChange?.(false);
  }

  el.querySelector('[data-act="vic-explore"]').addEventListener('click', () => {
    close();
    callbacks.onExplore?.();
  });
  el.querySelector('[data-act="vic-bag"]').addEventListener('click', () => {
    close();
    callbacks.onOpenHolyBag?.();
  });

  return { open, close, isOpen: () => !el.classList.contains('hidden') };
}
