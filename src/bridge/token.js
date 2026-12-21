// Bridge token panel — summoned (?bridge=1 / Ctrl+Shift+B / Bridge.token.open()),
// self-styled, self-mounted. The game never renders it and never sees BRIDGE_TOKEN.
const KEY = '3dbridge_token';
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');

function pasteMsg(t) {
  return `Here is the token= ${t}\nName is 3DBridge my own built tool. Connect it using ${location.origin}`;
}

export function mountTokenPanel() {
  let root = null;

  function ensure() {
    if (root) return root;
    const style = document.createElement('style');
    style.textContent = `
      #bpanel{position:fixed;top:12px;right:14px;z-index:9999;width:340px;max-width:calc(100vw - 28px);
        background:#0b1326f7;border:1px solid #24345a;border-radius:14px;padding:18px;
        box-shadow:0 18px 50px #000a;color:#dfe8ff;font-family:ui-sans-serif,system-ui,-apple-system,Roboto,sans-serif}
      #bpanel[hidden]{display:none}
      #bpanel h3{font-size:13px;letter-spacing:.14em;color:#5ef0d3;margin-bottom:10px;text-transform:uppercase}
      #bpanel .st{font-size:12.5px;color:#7d8db3;margin-bottom:12px;line-height:1.5;
        font-family:ui-monospace,Menlo,Consolas,monospace}
      #bpanel .st.ok{color:#5ef0d3}#bpanel .st.bad{color:#ff6b8a}
      #bpanel .mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;word-break:break-all}
      #bpanel .tok{background:#070d1c;border:1px solid #1d2b4d;border-radius:8px;padding:9px 10px;
        color:#ffb454;margin-bottom:9px;min-height:18px}
      #bpanel .msg{background:#070d1c;border:1px solid #1d2b4d;border-radius:8px;padding:9px 10px;
        color:#9fb2dd;font-size:11.5px;line-height:1.55;white-space:pre-wrap;margin-bottom:9px;
        max-height:130px;overflow:auto;font-family:ui-monospace,Menlo,Consolas,monospace}
      #bpanel .row{display:flex;gap:8px}
      #bpanel button{background:#16233f;color:#cfe0ff;border:1px solid #2a3b63;border-radius:9px;
        padding:9px 10px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit}
      #bpanel button:hover{border-color:#5ef0d3;color:#5ef0d3}
      #bpanel button.pri{background:#5ef0d3;color:#04221c;border-color:#5ef0d3}
      #bpanel .note{margin-top:11px;font-size:11.5px;color:#667599;line-height:1.55}
    `;
    document.head.appendChild(style);

    root = document.createElement('div');
    root.id = 'bpanel';
    root.hidden = true;
    root.innerHTML = `
      <h3>3DBridge connection</h3>
      <div class="st">checking…</div>
      <div class="tok mono"></div>
      <div class="row" style="margin-bottom:9px">
        <button class="pri" data-a="gen">Generate token</button>
        <button data-a="ct">Copy token</button>
      </div>
      <div class="msg"></div>
      <button data-a="cp" style="width:100%">Copy connect message</button>
      <p class="note">Paste into a <b>new Arena session</b>. That session binds the token on first connect.</p>
    `;
    document.body.appendChild(root);

    const $ = (s) => root.querySelector(s);
    const refresh = async () => {
      const t = localStorage.getItem(KEY) || '';
      $('.tok').textContent = t || '(no token yet)';
      $('.msg').textContent = t ? pasteMsg(t) : '';
      const st = $('.st');
      try {
        const r = await fetch('/api/connect?token=' + encodeURIComponent(t));
        const j = await r.json();
        if (!t) {
          // empty token: 401 means a token is bound (401 body has no `registered` field)
          st.textContent = (r.status === 401 || j.registered)
            ? '○ bridge live · token required — generate one'
            : '○ bridge live · no token bound yet — first connect binds yours';
          st.className = 'st';
        }
        else if (r.status === 401) { st.textContent = '✗ token rejected by bridge'; st.className = 'st bad'; }
        else if (j.registered && j.token_bound) { st.textContent = '✓ bound — this bridge accepts your token'; st.className = 'st ok'; }
        else if (!j.registered) { st.textContent = '○ bridge live · no token bound yet — first connect binds yours'; st.className = 'st'; }
        else { st.textContent = '○ bridge live · a different token is bound'; st.className = 'st'; }
      } catch { st.textContent = '○ bridge live · API not reachable here'; st.className = 'st'; }
    };
    root.addEventListener('click', async (e) => {
      const a = e.target && e.target.getAttribute && e.target.getAttribute('data-a');
      if (!a) return;
      if (a === 'gen') { localStorage.setItem(KEY, hex(32)); refresh(); }
      if (a === 'ct') { navigator.clipboard.writeText(localStorage.getItem(KEY) || ''); flash(e.target, 'Copied!'); }
      if (a === 'cp') {
        const t = localStorage.getItem(KEY); if (!t) return;
        navigator.clipboard.writeText(pasteMsg(t)); flash(e.target, 'Copied!');
      }
    });
    root._refresh = refresh;
    return root;
  }

  function flash(btn, text) {
    const old = btn.textContent;
    btn.textContent = text;
    setTimeout(() => { btn.textContent = old; }, 1200);
  }

  return {
    open() { ensure().hidden = false; ensure()._refresh(); },
    close() { if (root) root.hidden = true; },
    toggle() { const r = ensure(); r.hidden = !r.hidden; if (!r.hidden) r._refresh(); }
  };
}
