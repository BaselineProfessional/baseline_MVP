/* Baseline staff demo shell. Runs after the demo's scripts and before it boots:
   locks the signed-in role to its view, fills the window, and adds the account menu,
   settings, light and dark themes, a working search and visible toasts. */
(() => {
  const sess = BL_AUTH.read();
  if (!sess) { location.replace('./'); return; }
  const CLIN = sess.role === 'clinician', V = CLIN ? 'clinic' : 'coach';
  const WHO = CLIN
    ? { name: 'Dr. Sam Smith', ini: 'SS', role: 'Clinician', sel: '#clinic', list: 'athletes', title: 'Baseline for clinicians' }
    : { name: 'Coach Mike Dunn', ini: 'MD', role: 'Coach', sel: '#coach', list: 'roster', title: 'Baseline for coaches' };
  const doc = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  /* ---------- lock the view before the demo boots ---------- */
  document.title = WHO.title;
  document.body.classList.add('bl-staff', 'full');
  VIEW = V;
  const baseView = setView; setView = () => baseView(V);
  toggleFull = () => {};
  history.replaceState(null, '', location.pathname + '#' + sess.role);
  BL_AUTH.current().then(s => { if (!s) location.replace('./'); });

  /* ---------- text size ---------- */
  const TKEY = 'bl-text', ZOOM = { default: 1, large: 1.1 };
  const textPref = () => { try { return localStorage.getItem(TKEY) || 'default'; } catch (e) { return 'default'; } };
  const applyText = () => doc.style.setProperty('--bl-z', ZOOM[textPref()] || 1);
  applyText();

  /* ---------- light theme: deepen the status colors so they read on white ---------- */
  const toLin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), toS = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  function deepen(hex, Lmax = 0.6) {
    const [r, g, b] = [1, 3, 5].map(i => toLin(parseInt(hex.slice(i, i + 2), 16) / 255));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    let L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s; const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    let a = A, b2 = B; const hue = Math.atan2(B, A) * 180 / Math.PI;
    /* golds turn olive when darkened, so pull them toward amber */
    if (hue > 65 && hue < 115) { const C = Math.min(Math.hypot(A, B), 0.13), h = 76 * Math.PI / 180; a = C * Math.cos(h); b2 = C * Math.sin(h); Lmax = 0.62; }
    else if (L <= Lmax) return hex;
    L = Math.min(L, Lmax);
    const A2 = a, B2 = b2;
    const l2 = (L + 0.3963377774 * A2 + 0.2158037573 * B2) ** 3, m2 = (L - 0.1055613458 * A2 - 0.0638541728 * B2) ** 3, s2 = (L - 0.0894841775 * A2 - 1.291485548 * B2) ** 3;
    const rgb = [4.0767416621 * l2 - 3.3077115913 * m2 + 0.2309699292 * s2, -1.2684380046 * l2 + 2.6097574011 * m2 - 0.3413193965 * s2, -0.0041960863 * l2 - 0.7034186147 * m2 + 1.707614701 * s2];
    return '#' + rgb.map(c => Math.round(Math.min(1, Math.max(0, toS(c))) * 255).toString(16).padStart(2, '0')).join('');
  }
  const deep = new Map(), gradAt = GRAD.at;
  GRAD.at = t => { const c = gradAt(t); if (doc.dataset.theme !== 'light') return c; if (!deep.has(c)) deep.set(c, deepen(c)); return deep.get(c); };

  /* ---------- charts: size the trend charts to the space they get ---------- */
  let chartW = 320;
  window.BL_CW = () => {
    const el = $(WHO.sel + ' .c-zc'), main = $(WHO.sel + ' .c-main');
    const w = el ? el.clientWidth : main ? (Math.min(1040, main.clientWidth - 64) - 32) / 2 : 320;
    return (chartW = Math.round(Math.max(260, Math.min(600, w || 320))));
  };
  const rerender = () => { (CLIN ? window.Clinic : window.Coach)?.render(); };
  const chartsStale = () => { const el = $(WHO.sel + ' .c-zc'); return el && Math.abs(el.clientWidth - chartW) > 16; };

  /* ---------- toast ---------- */
  const toastEl = Object.assign(document.createElement('div'), { className: 'bl-toast' });
  toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
  let toastT;
  toast = msg => {
    toastEl.innerHTML = `<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i><span></span>`;
    toastEl.querySelector('span').textContent = msg;
    toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600);
  };

  const IC = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    sys: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
    chev: '<svg class="bl-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>'
  };
  const signOut = () => { BL_AUTH.signOut(); location.replace('./'); };

  /* ---------- after the demo has built its views ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    const root = $(WHO.sel), top = $('.c-top', root);
    document.body.append(toastEl);

    /* header: theme switch and account menu */
    const user = $('.c-user', top);
    user.insertAdjacentHTML('beforebegin', `<button class="bl-hbtn" id="blTheme" type="button"></button>`);
    user.outerHTML = `<button class="bl-acct" id="blAcct" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="blMenu"><span class="avatar">${WHO.ini}</span><span class="bl-name">${WHO.name}</span>${IC.chev}</button>`;
    const themeBtn = $('#blTheme'), acct = $('#blAcct');
    const paintThemeBtn = () => {
      const light = BL_THEME.resolved() === 'light', label = light ? 'Switch to dark theme' : 'Switch to light theme';
      themeBtn.innerHTML = light ? IC.moon : IC.sun; themeBtn.setAttribute('aria-label', label); themeBtn.title = label;
    };
    themeBtn.onclick = () => BL_THEME.set(BL_THEME.resolved() === 'light' ? 'dark' : 'light');

    const menu = Object.assign(document.createElement('div'), { className: 'bl-menu', id: 'blMenu' });
    menu.setAttribute('role', 'menu');
    menu.innerHTML = `<div class="bl-menu-h"><b>${WHO.name}</b><span>${WHO.role} account, ${sess.user}</span></div>
      <button role="menuitem" data-m="settings">${IC.gear}Settings<kbd>${mac ? '⌘,' : 'Ctrl+,'}</kbd></button>
      <button role="menuitem" data-m="out">${IC.out}Sign out</button>`;
    document.body.append(menu);
    const openMenu = on => {
      acct.setAttribute('aria-expanded', on);
      if (on) { const r = acct.getBoundingClientRect(); menu.style.top = r.bottom + 6 + 'px'; menu.style.right = Math.max(8, innerWidth - r.right) + 'px'; }
      menu.classList.toggle('open', on);
      if (on) $('button', menu).focus();
    };
    acct.onclick = e => { e.stopPropagation(); openMenu(!menu.classList.contains('open')); };
    menu.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; openMenu(false); b.dataset.m === 'out' ? signOut() : openSettings(); };
    menu.onkeydown = e => {
      const items = $$('button', menu), i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
      if (e.key === 'Escape' || e.key === 'Tab') { openMenu(false); acct.focus(); }
    };
    document.addEventListener('click', e => { if (!menu.contains(e.target)) openMenu(false); });
    window.addEventListener('resize', () => openMenu(false));

    /* settings */
    const dlg = Object.assign(document.createElement('dialog'), { className: 'bl-dlg' });
    dlg.setAttribute('aria-labelledby', 'blSetH');
    document.body.append(dlg);
    const seg = (key, opts, cur) => `<div class="bl-seg" role="group">${opts.map(([v, label, ic]) => `<button type="button" data-k="${key}" data-v="${v}" aria-pressed="${v === cur}">${ic || ''}${label}</button>`).join('')}</div>`;
    function paintSettings() {
      dlg.innerHTML = `<div class="bl-dlg-h"><h2 id="blSetH">Settings</h2><button class="bl-x" type="button" data-close aria-label="Close settings">${IC.x}</button></div>
        <section class="bl-grp"><h3>Appearance</h3>
          <div class="bl-row"><span>Theme<small>System follows your device setting</small></span>${seg('theme', [['light', 'Light', IC.sun], ['dark', 'Dark', IC.moon], ['system', 'System', IC.sys]], BL_THEME.pref())}</div>
          <div class="bl-row"><span>Text size</span>${seg('text', [['default', 'Default'], ['large', 'Large']], textPref())}</div>
        </section>
        <section class="bl-grp"><h3>Account</h3>
          <div class="bl-row"><div class="bl-who"><span class="bl-av">${WHO.ini}</span><span><b>${WHO.name}</b><small>${WHO.role} account, signed in as ${sess.user}</small></span></div><button class="bl-btn" type="button" data-act="out">Sign out</button></div>
        </section>
        <section class="bl-grp"><h3>Demo data</h3>
          <div class="bl-row"><p class="bl-note">Every athlete and number is simulated. Edits you make here last until you reset or reload.</p><button class="bl-btn warn" type="button" data-act="reset">Reset demo</button></div>
        </section>`;
    }
    function openSettings() { paintSettings(); dlg.showModal(); const on = $('[aria-pressed=true]', dlg); if (on) on.focus(); }
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.closest('[data-close]')) return dlg.close();
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k === 'theme') BL_THEME.set(b.dataset.v);
      else if (b.dataset.k === 'text') { try { localStorage.setItem(TKEY, b.dataset.v); } catch (x) {} applyText(); requestAnimationFrame(() => chartsStale() && rerender()); }
      else if (b.dataset.act === 'out') return signOut();
      else if (b.dataset.act === 'reset') return location.reload();
      else return;
      $$('.bl-seg button[data-k=' + b.dataset.k + ']', dlg).forEach(x => x.setAttribute('aria-pressed', x === b));
    });
    dlg.addEventListener('close', () => acct.focus());

    /* search that actually filters the list */
    const list = $('#cSide, #kSide', root), box = $('.c-search', root);
    box.outerHTML = `<label class="c-search bl-search">${IC.search}<input type="search" id="blQ" placeholder="Search ${WHO.list}" aria-label="Search ${WHO.list}" autocomplete="off" spellcheck="false"><kbd>/</kbd></label>`;
    const q = $('#blQ', root), empty = Object.assign(document.createElement('div'), { className: 'bl-empty' });
    list.after(empty);
    const filter = () => {
      const t = q.value.trim().toLowerCase(); let n = 0;
      $$('.c-pt', list).forEach(r => { const hit = !t || r.textContent.toLowerCase().includes(t); r.style.display = hit ? '' : 'none'; n += hit; });
      empty.textContent = n ? '' : `No ${WHO.list === 'roster' ? 'players' : 'athletes'} match “${q.value.trim()}”`;
      empty.style.display = n ? 'none' : '';
    };
    q.addEventListener('input', filter);
    q.addEventListener('keydown', e => {
      if (e.key === 'Escape') { q.value = ''; filter(); q.blur(); }
      if (e.key === 'Enter') { const first = $$('.c-pt', list).find(r => r.style.display !== 'none'); if (first) { first.click(); q.blur(); } }
    });
    new MutationObserver(filter).observe(list, { childList: true });
    filter();

    /* phones: the list opens as a drawer from the list button */
    document.addEventListener('click', e => {
      if (!document.body.classList.contains('mob')) return;
      if (e.target.closest('.sb-btn')) { e.preventDefault(); e.stopImmediatePropagation(); root.classList.toggle('bl-drawer'); return; }
      if (e.target.classList && e.target.classList.contains('c-body')) root.classList.remove('bl-drawer');
    }, true);
    list.addEventListener('click', e => { if (e.target.closest('.c-pt')) setTimeout(() => root.classList.remove('bl-drawer'), 60); });

    /* keyboard: / to search, Cmd or Ctrl + , for settings */
    document.addEventListener('keydown', e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
      if (e.key === '/' && !typing && !dlg.open) { e.preventDefault(); if (document.body.classList.contains('mob')) root.classList.add('bl-drawer'); q.focus(); }
      if (e.key === ',' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); dlg.open ? dlg.close() : openSettings(); }
    });

    /* theme changes */
    const applyTheme = t => {
      $$('#cZg stop').forEach(s => s.setAttribute('stop-color', t === 'light' ? '#3A3936' : '#EDECE9'));
      paintThemeBtn(); rerender();
    };
    BL_THEME.onChange(applyTheme);
    applyTheme(BL_THEME.resolved());

    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => chartsStale() && rerender(), 180); });
    requestAnimationFrame(() => { if (chartsStale()) rerender(); doc.classList.remove('bl-wait'); });
  });
})();
