/* Baseline demo sign-in: Supabase Auth over its REST API, no library needed.
   Usernames map to demo emails; each account opens one staff view. */
window.BL_AUTH = (() => {
  const URL = 'https://fplhlgqavdfvnsjvykys.supabase.co';
  const KEY = 'sb_publishable_lhxZIZJwgW1wYow5tbZWiA_rjaZMDxZ';
  const DOMAIN = 'baseline-demo.com';
  const ROLES = { cliniciandemo: 'clinician', coachdemo: 'coach' };
  const STORE = 'bl-demo-session';
  const toEmail = u => (u.includes('@') ? u : `${u}@${DOMAIN}`).trim().toLowerCase();
  const roleOf = user => (user.app_metadata && user.app_metadata.role) || ROLES[(user.email || '').split('@')[0]] || null;
  function read() { try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {} }
  async function signIn(username, password) {
    const r = await fetch(`${URL}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: toEmail(username), password })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 400 ? 'bad' : 'net');
    const role = roleOf(d.user);
    if (!role) throw new Error('role');
    const s = { token: d.access_token, refresh: d.refresh_token, exp: Date.now() + d.expires_in * 1000, role, user: d.user.email.split('@')[0] };
    save(s); return s;
  }
  async function refresh(s) {
    const r = await fetch(`${URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh })
    });
    if (!r.ok) return null;
    const d = await r.json(); const n = { ...s, token: d.access_token, refresh: d.refresh_token, exp: Date.now() + d.expires_in * 1000 };
    save(n); return n;
  }
  /* returns a live session or null; confirms the token with Supabase */
  async function current() {
    let s = read(); if (!s) return null;
    if (Date.now() > s.exp - 60000) s = await refresh(s);
    if (!s) { signOut(true); return null; }
    const r = await fetch(`${URL}/auth/v1/user`, { headers: { apikey: KEY, Authorization: `Bearer ${s.token}` } }).catch(() => null);
    if (r && r.status === 401) { signOut(true); return null; }
    return s;
  }
  function signOut(silent) {
    const s = read(); try { localStorage.removeItem(STORE); } catch (e) {}
    if (s && !silent) fetch(`${URL}/auth/v1/logout`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${s.token}` } }).catch(() => {});
  }
  return { signIn, current, signOut, read };
})();
