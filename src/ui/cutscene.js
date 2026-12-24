/**
 * ELYSIUM — Lightweight Hardware-Accelerated Cutscene & Eyelid Blink Overlay
 * Uses pure CSS transform:scaleY() eyelids + subtle letterbox bars + micro-flash (0 GPU overhead!).
 */
export function createCutscene({ container }) {
  const el = document.createElement('div');
  el.className = 'cs-overlay hidden';
  el.innerHTML = `
    <div class="cs-lid cs-lid-top"></div>
    <div class="cs-lid cs-lid-bot"></div>
    <div class="cs-flash"></div>
    <div class="cs-bar cs-bar-top hidden"></div>
    <div class="cs-bar cs-bar-bot hidden">
      <div class="cs-caption" data-role="cs-cap"></div>
      <button class="cs-skip hidden" data-role="cs-skip" type="button">Skip ▸</button>
    </div>
  `;
  container.appendChild(el);

  const topLid = el.querySelector('.cs-lid-top');
  const botLid = el.querySelector('.cs-lid-bot');
  const flash = el.querySelector('.cs-flash');
  const barTop = el.querySelector('.cs-bar-top');
  const barBot = el.querySelector('.cs-bar-bot');
  const capEl = el.querySelector('[data-role="cs-cap"]');
  const skipBtn = el.querySelector('[data-role="cs-skip"]');

  let active = false;
  let onSkipCb = null;

  skipBtn.addEventListener('click', () => {
    if (onSkipCb) {
      const fn = onSkipCb;
      onSkipCb = null;
      fn();
    }
  });

  function setLids(closedRatio, durationMs = 240) {
    // closedRatio: 1 = fully shut, 0 = fully open
    const v = Math.max(0, Math.min(1, closedRatio));
    const tr = `transform ${durationMs}ms cubic-bezier(.4,0,.2,1)`;
    topLid.style.transition = tr;
    botLid.style.transition = tr;
    topLid.style.transform = `scaleY(${v})`;
    botLid.style.transform = `scaleY(${v})`;
  }

  function showBars(text = '', allowSkip = false, onSkip = null) {
    active = true;
    el.classList.remove('hidden');
    barTop.classList.remove('hidden');
    barBot.classList.remove('hidden');
    capEl.textContent = text;
    onSkipCb = onSkip;
    skipBtn.classList.toggle('hidden', !allowSkip);
  }

  function setCaption(text = '') {
    capEl.textContent = text;
  }

  function hideAll() {
    active = false;
    onSkipCb = null;
    setLids(0, 220);
    barTop.classList.add('hidden');
    barBot.classList.add('hidden');
    skipBtn.classList.add('hidden');
    flash.classList.remove('active');
    setTimeout(() => { if (!active) el.classList.add('hidden'); }, 260);
  }

  function pulseFlash(color = 'rgba(220,24,18,0.68)', durMs = 180) {
    el.classList.remove('hidden');
    flash.style.background = color;
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), durMs);
  }

  function wait(ms) {
    return new Promise((res) => setTimeout(res, ms));
  }

  async function blink(closeMs = 160, holdMs = 80, openMs = 220) {
    el.classList.remove('hidden');
    setLids(1, closeMs);
    await wait(closeMs + holdMs);
    setLids(0, openMs);
    await wait(openMs);
  }

  return {
    setLids,
    showBars,
    setCaption,
    hideAll,
    pulseFlash,
    blink,
    wait,
    isActive: () => active,
    ensureVisible: () => el.classList.remove('hidden')
  };
}
