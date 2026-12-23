/**
 * ELYSIUM — Phase 3 Portrait RPG Dialogue Box
 * Replaces toast banners for real story conversations with portraits,
 * speaker titles, line-by-line tap-to-advance, and optional choices.
 */
const SVG_PORTRAITS = {
  lumina: `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="bg" cx="50%" cy="40%"><stop stop-color="#8ef0ff"/><stop offset="1" stop-color="#19448e"/></radialGradient></defs><rect width="100" height="100" fill="url(#bg)"/><ellipse cx="50" cy="84" rx="28" ry="22" fill="#f2f7ff"/><ellipse cx="50" cy="48" rx="22" ry="24" fill="#ffe6d4"/><path d="M24 44c4-24 48-24 52 0-8-10-44-10-52 0z" fill="#7cd8ff"/><circle cx="42" cy="48" r="4" fill="#1e5cd6"/><circle cx="58" cy="48" r="4" fill="#1e5cd6"/><circle cx="41" cy="46" r="1.4" fill="#fff"/><circle cx="57" cy="46" r="1.4" fill="#fff"/><ellipse cx="50" cy="22" rx="18" ry="4" fill="none" stroke="#ffe47a" stroke-width="3.2"/><path d="M44 60q6 5 12 0" fill="none" stroke="#c06c64" stroke-width="2" stroke-linecap="round"/></svg>`)}`,
  guard: `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#193b78"/><ellipse cx="50" cy="86" rx="30" ry="20" fill="#eef4ff"/><rect x="28" y="34" width="44" height="34" rx="16" fill="#ffe2cc"/><path d="M24 38c4-24 48-24 52 0l-6 6H30z" fill="#cbd8eb" stroke="#e8bc50" stroke-width="3"/><circle cx="50" cy="18" r="7" fill="#2e74e8"/><circle cx="42" cy="48" r="3.6" fill="#1d2f4e"/><circle cx="58" cy="48" r="3.6" fill="#1d2f4e"/><path d="M44 59h12" stroke="#9e5a50" stroke-width="2.2" stroke-linecap="round"/></svg>`)}`,
  scholar: `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#1e4484"/><ellipse cx="50" cy="86" rx="28" ry="20" fill="#3a7ae0"/><ellipse cx="50" cy="48" rx="21" ry="23" fill="#ffe6d4"/><path d="M25 46c2-24 48-24 50 0v22H25z" fill="#6b4428" opacity="0.9"/><ellipse cx="50" cy="50" rx="19" ry="20" fill="#ffe6d4"/><circle cx="42" cy="50" r="3.6" fill="#3b5f9e"/><circle cx="58" cy="50" r="3.6" fill="#3b5f9e"/><path d="M44 61q6 4 12 0" fill="none" stroke="#b56b60" stroke-width="2" stroke-linecap="round"/></svg>`)}`
};

export function createDialogueBox({ container, onModalChange }) {
  const el = document.createElement('div');
  el.className = 'dlg-overlay hidden';
  el.innerHTML = `
    <div class="dlg-box" role="dialog" aria-live="polite">
      <div class="dlg-avatar">
        <img data-role="dlg-img" alt="Speaker" />
      </div>
      <div class="dlg-body">
        <div class="dlg-head">
          <b data-role="dlg-name">Speaker</b>
          <small data-role="dlg-title">Title</small>
        </div>
        <p data-role="dlg-text"></p>
        <div class="dlg-choices hidden" data-role="dlg-choices"></div>
        <div class="dlg-foot">
          <span data-role="dlg-step">1 / 1</span>
          <button class="dlg-next" data-role="dlg-next" type="button">Next ▸</button>
        </div>
      </div>
    </div>
  `;
  container.appendChild(el);

  const imgEl = el.querySelector('[data-role="dlg-img"]');
  const nameEl = el.querySelector('[data-role="dlg-name"]');
  const titleEl = el.querySelector('[data-role="dlg-title"]');
  const textEl = el.querySelector('[data-role="dlg-text"]');
  const stepEl = el.querySelector('[data-role="dlg-step"]');
  const choicesEl = el.querySelector('[data-role="dlg-choices"]');
  const nextBtn = el.querySelector('[data-role="dlg-next"]');

  let queue = [];
  let idx = 0;
  let onComplete = null;

  function renderLine() {
    const line = queue[idx];
    if (!line) {
      close();
      return;
    }
    imgEl.src = line.portrait || SVG_PORTRAITS[line.avatarKey] || SVG_PORTRAITS.guard;
    nameEl.textContent = line.name || 'Celestial';
    titleEl.textContent = line.title || '';
    textEl.textContent = line.text || '';
    stepEl.textContent = `${idx + 1} / ${queue.length}`;

    if (Array.isArray(line.choices) && line.choices.length) {
      choicesEl.innerHTML = '';
      choicesEl.classList.remove('hidden');
      nextBtn.classList.add('hidden');
      for (const ch of line.choices) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dlg-choice-btn';
        b.textContent = ch.label;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          close();
          ch.onPick?.();
        });
        choicesEl.appendChild(b);
      }
    } else {
      choicesEl.classList.add('hidden');
      nextBtn.classList.remove('hidden');
      nextBtn.textContent = idx >= queue.length - 1 ? 'Close ✕' : 'Next ▸';
    }
  }

  function advance() {
    const cur = queue[idx];
    if (cur && Array.isArray(cur.choices) && cur.choices.length) return;
    if (idx < queue.length - 1) {
      idx += 1;
      renderLine();
    } else {
      const doneCb = onComplete;
      close();
      doneCb?.();
    }
  }

  function open(lines, cb = null) {
    queue = Array.isArray(lines) ? lines : [lines];
    idx = 0;
    onComplete = cb;
    el.classList.remove('hidden');
    onModalChange?.(true);
    renderLine();
  }

  function close() {
    el.classList.add('hidden');
    queue = [];
    onComplete = null;
    onModalChange?.(false);
  }

  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    advance();
  });
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  window.addEventListener('keydown', (e) => {
    if (el.classList.contains('hidden')) return;
    if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      advance();
    }
  });

  return {
    open,
    close,
    isOpen: () => !el.classList.contains('hidden')
  };
}
