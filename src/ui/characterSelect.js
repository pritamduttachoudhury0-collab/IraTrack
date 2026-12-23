/**
 * ELYSIUM — Character Selection Overlay (Matches Panel 1!)
 * Strictly Male (Kael) & Female (Lyra) with zero customization options.
 */
import { getCharacterDef } from '../core/characters.js';

export function createCharacterSelect({ container, onSelect, onConfirm }) {
  const el = document.createElement('div');
  el.className = 'cs-overlay';
  el.innerHTML = `
    <div class="cs-header">
      <span class="star">✦</span>
      <h1>Choose Your Character</h1>
      <span class="star">✦</span>
    </div>
    <div class="cs-bottom">
      <div class="cs-btn-row">
        <button class="cs-gender-btn active" data-id="male" type="button">
          <span class="cs-diamond"></span><span>Male</span>
        </button>
        <button class="cs-gender-btn" data-id="female" type="button">
          <span class="cs-diamond"></span><span>Female</span>
        </button>
      </div>
      <div class="cs-confirm-bar">
        <div class="cs-bio">
          <b data-role="title"></b>
          <span data-role="desc"></span>
        </div>
        <button class="cs-confirm-btn" type="button">CONFIRM</button>
      </div>
    </div>
  `;
  container.appendChild(el);

  const btns = [...el.querySelectorAll('.cs-gender-btn')];
  const titleEl = el.querySelector('[data-role="title"]');
  const descEl = el.querySelector('[data-role="desc"]');
  const confirmBtn = el.querySelector('.cs-confirm-btn');
  let selectedId = 'male';

  function sync(id) {
    selectedId = id === 'female' ? 'female' : 'male';
    const def = getCharacterDef(selectedId);
    for (const b of btns) b.classList.toggle('active', b.dataset.id === selectedId);
    titleEl.textContent = `${def.name} — ${def.title}`;
    descEl.textContent = def.description;
  }

  for (const b of btns) {
    b.addEventListener('click', () => {
      sync(b.dataset.id);
      onSelect?.(selectedId);
    });
  }
  confirmBtn.addEventListener('click', () => onConfirm?.(selectedId));

  sync('male');

  return {
    sync,
    setVisible(v) { el.classList.toggle('hidden', !v); }
  };
}
