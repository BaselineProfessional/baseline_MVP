/* Baseline staff demo: light, dark or system theme, shared by the sign-in page and the staff app.
   Runs in <head> so the right theme paints first. */
window.BL_THEME = (() => {
  const KEY = 'bl-theme', root = document.documentElement;
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
  const subs = [];
  function pref() { try { return localStorage.getItem(KEY) || 'system'; } catch (e) { return 'system'; } }
  function resolved(p = pref()) { return p === 'system' ? (mq && mq.matches ? 'light' : 'dark') : p; }
  function apply() {
    const t = resolved(); root.dataset.theme = t; root.style.colorScheme = t;
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'light' ? '#FBFAF7' : '#0B0B0C';
    subs.forEach(f => f(t));
  }
  function set(p) { try { localStorage.setItem(KEY, p); } catch (e) {} apply(); }
  function onChange(f) { subs.push(f); }
  if (mq) (mq.addEventListener ? mq.addEventListener('change', () => pref() === 'system' && apply()) : mq.addListener(() => pref() === 'system' && apply()));
  window.addEventListener('storage', e => { if (e.key === KEY) apply(); });
  apply();
  return { pref, resolved, set, onChange };
})();
