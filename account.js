/* Eerah accounts: optional sign-up and log-in (Supabase), and sync of saved cards and reading places.
   Started by app.js once device storage is ready. Does nothing until account-config.js is filled in. */
(() => {
'use strict';
const CFG = window.EERAH_ACCOUNTS || {};
const AUTH_KEY = 'underline.auth', BASE_KEY = 'underline.sync';
const NATIVE_REDIRECT = 'io.github.mopip6667ui.eera://auth';
const $ = s => document.querySelector(s);
let A = null, sb = null, user = null, view = 'signup', email = '', codeFor = 'signup', providers = {}, busy = false, recovering = false;

const enabled = () => !!(CFG.url && CFG.key);
const nameOf = u => String((u && u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || '').trim();

/* ---------- start ---------- */
function loadLib() {
  if (window.supabase) return Promise.resolve();
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/supabase.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
}
async function start(api) {
  A = api;
  if (!enabled() || sb) return;
  const q = new URLSearchParams(location.search), oauthError = q.get('error_description') || q.get('error');
  try { await loadLib(); } catch { return; }
  sb = window.supabase.createClient(CFG.url, CFG.key, { auth: {
    flowType: 'pkce', storageKey: AUTH_KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: !A.NATIVE,
    storage: { getItem: k => A.store.get(k, null), setItem: (k, v) => A.store.set(k, v), removeItem: k => A.store.del(k) }
  } });
  sb.auth.onAuthStateChange((ev, session) => setTimeout(() => onAuth(ev, session), 0));   // never call Supabase from inside its own callback
  if (oauthError) { history.replaceState(null, '', location.pathname); A.toast('Sign-in didn’t finish. Please try again.'); }
  if (A.NATIVE && A.P.App) {
    A.P.App.addListener('appUrlOpen', e => fromLink(e && e.url));
    if (A.P.App.getLaunchUrl) A.P.App.getLaunchUrl().then(r => fromLink(r && r.url)).catch(() => {});
  }
  document.addEventListener('visibilitychange', () => { if (user) syncSoon(document.hidden ? 0 : 500); });
  window.addEventListener('online', () => { if (user) syncSoon(500); });
  providers = A.store.get('underline.providers', {});
  renderMenu(); window.EerahPersonal.renderMenu();
  try {   // show the Apple / Google buttons only once they are switched on in Supabase
    const r = await fetch(CFG.url + '/auth/v1/settings', { headers: { apikey: CFG.key } });
    if (r.ok) { const ext = (await r.json()).external || {}; providers = { apple: !!ext.apple, google: !!ext.google }; A.store.set('underline.providers', providers); if (!$('#acctSheet').hidden && !user && !typing()) render(); }
  } catch {}
}
const typing = () => [...document.querySelectorAll('#acctPanel input')].some(i => i.value);
async function fromLink(url) {
  if (!url || !url.startsWith(NATIVE_REDIRECT)) return;
  if (A.P.Browser) A.P.Browser.close().catch(() => {});
  const code = new URLSearchParams((url.split('?')[1] || '').split('#')[0]).get('code');
  if (!code) { A.toast('Sign-in didn’t finish. Please try again.'); return; }
  if (A.store.get('underline.lastCode', '') === code) return;   // Android can hand over the same link twice
  A.store.set('underline.lastCode', code);
  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) A.toast('Sign-in didn’t finish. Please try again.');
}
function onAuth(ev, session) {
  const was = user && user.id; user = (session && session.user) || null;
  if (ev === 'PASSWORD_RECOVERY') { recovering = true; open('newpass'); }
  renderMenu();
  if (user && user.id !== was) {
    if (!recovering && !$('#acctSheet').hidden) { A.closeSheets(); A.toast(nameOf(user) ? `Welcome, ${nameOf(user).split(/\s+/)[0]}` : 'You’re logged in'); }
    else if (ev === 'SIGNED_IN' && !recovering && !was) A.toast('You’re logged in');
    const id = user.id; clearTimeout(syncT);
    sync().then(() => { if (user && user.id === id && !recovering) window.EerahPersonal.loggedIn(); });
  }
  if (!user && was) window.EerahPersonal.loggedOut();
}

/* ---------- sync: three-way merge, so removals on one device carry over to the others ---------- */
function mergeSaved(local, remote, base) {
  const L = new Set(local), R = new Set(remote), B = new Set(base);
  return [...new Set([...local, ...remote])].filter(id => (L.has(id) && R.has(id)) || !B.has(id));
}
function mergeReads(local, remote) {
  const out = { ...remote };
  for (const f in local) if (!out[f] || (local[f].t || 0) >= (out[f].t || 0)) out[f] = local[f];
  return out;
}
let syncT = 0, running = null, again = false;
function syncSoon(ms) { if (!sb || !user) return; clearTimeout(syncT); syncT = setTimeout(sync, ms); }
function sync() {
  if (running) { again = true; return running; }
  running = doSync().catch(() => false).then(ok => { running = null; if (again) { again = false; syncSoon(300); } return ok; });
  return running;
}
async function doSync() {
  if (!sb || !user) return false;
  const uid = user.id;
  const { data, error } = await sb.from('user_data').select('saved,reads,interests').eq('user_id', uid).maybeSingle();
  if (error || !user || user.id !== uid) return false;
  const base = A.store.get(BASE_KEY, null), other = base && base.uid !== uid;   // left over from a different account: don't mix the two
  const rs = data && Array.isArray(data.saved) ? data.saved.filter(x => typeof x === 'string') : [], rr = (data && data.reads) || {};
  const saved = mergeSaved(other ? [] : A.getSaved(), rs, base && !other ? base.saved : []);
  const reads = mergeReads(other ? {} : A.getReads(), rr);
  const li = other ? { ids: [], t: 0 } : A.getInterests(), ri = data && data.interests && Array.isArray(data.interests.ids) ? data.interests : { ids: [], t: 0 };
  const interests = (ri.t || 0) > (li.t || 0) ? { ids: ri.ids.filter(x => typeof x === 'string'), t: ri.t } : li;
  if (other) A.clearLocal();
  A.setSaved(saved); A.setReads(reads); if (interests !== A.getInterests()) A.setInterests(interests);
  if (!data || JSON.stringify(saved) !== JSON.stringify(rs) || !sameReads(reads, rr) || (interests.t || 0) !== (ri.t || 0)) {
    const w = await sb.from('user_data').upsert({ user_id: uid, saved, reads, interests });
    if (w.error) return false;
  }
  A.store.set(BASE_KEY, { uid, saved });
  return true;
}
const sameReads = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(f => b[f] && (b[f].t || 0) === (a[f].t || 0)); };

/* ---------- actions ---------- */
function explain(e) {
  const c = (e && e.code) || '', m = (e && e.message) || '';
  if (c === 'invalid_credentials') return 'That email and password don’t match. Check them, or reset your password.';
  if (c === 'user_already_exists' || c === 'email_exists') return 'That email already has an account. Log in instead.';
  if (c === 'otp_expired') return 'That code is wrong or has expired. Check it, or send a new one.';
  if (c === 'weak_password') return 'Choose a stronger password. A longer one works best.';
  if (c === 'same_password') return 'That’s your current password. Choose a different one.';
  if (c === 'email_address_invalid' || c === 'validation_failed') return 'That email address doesn’t look right.';
  if (/^over_.*rate_limit$/.test(c) || (e && e.status === 429)) return 'Too many tries. Wait a few minutes, then try again.';
  if (c === 'email_address_not_authorized') return 'We couldn’t send the email. Please try again later.';
  if (/fetch|network|load failed/i.test(m) || (e && e.name === 'AuthRetryableFetchError')) return 'Can’t reach the server. Check your connection and try again.';
  return 'Something went wrong. Please try again.';
}
const fail = t => { const el = $('#acctErr'); if (el) { el.textContent = t; el.hidden = !t; } };
async function run(fn) {
  if (busy) return; busy = true; fail('');
  const b = $('#acctPanel [type=submit]'); if (b) b.disabled = true;
  try { await fn(); } catch (e) { fail(explain(e)); }
  busy = false; const b2 = $('#acctPanel [type=submit]'); if (b2) b2.disabled = false;
}
const must = r => { if (r.error) throw r.error; return r.data; };
const val = n => { const i = $(`#acctPanel [name=${n}]`); return i ? i.value : ''; };
const webRedirect = () => A.NATIVE ? A.REMOTE : location.origin + location.pathname;

const submit = {
  async signup() {
    email = val('email').trim();
    const d = must(await sb.auth.signUp({ email, password: val('password'), options: { data: { full_name: val('name').trim() }, emailRedirectTo: webRedirect() } }));
    if (d.session) return;
    if (d.user && Array.isArray(d.user.identities) && !d.user.identities.length) throw { code: 'user_already_exists' };
    codeFor = 'signup'; show('code');
  },
  async login() {
    email = val('email').trim();
    const r = await sb.auth.signInWithPassword({ email, password: val('password') });
    if (r.error && r.error.code === 'email_not_confirmed') { await sb.auth.resend({ type: 'signup', email }); codeFor = 'signup'; show('code'); return; }
    must(r);
  },
  async code() {
    const token = val('code').replace(/\D/g, '');
    recovering = codeFor === 'recovery';
    const r = await sb.auth.verifyOtp({ email, token, type: codeFor === 'recovery' ? 'recovery' : 'email' });
    if (r.error) { recovering = false; throw r.error; }
    if (recovering) show('newpass');
  },
  async forgot() {
    email = val('email').trim();
    must(await sb.auth.resetPasswordForEmail(email, { redirectTo: webRedirect() }));
    codeFor = 'recovery'; show('code');
  },
  async newpass() {
    must(await sb.auth.updateUser({ password: val('password') }));
    recovering = false; A.closeSheets(); A.toast('Password changed');
  }
};
async function resend() {
  must(codeFor === 'recovery' ? await sb.auth.resetPasswordForEmail(email, { redirectTo: webRedirect() }) : await sb.auth.resend({ type: 'signup', email }));
  A.toast('New code sent');
}
async function oauth(provider) {
  const d = must(await sb.auth.signInWithOAuth({ provider, options: { redirectTo: A.NATIVE ? NATIVE_REDIRECT : webRedirect(), skipBrowserRedirect: true } }));
  if (A.NATIVE && A.P.Browser) await A.P.Browser.open({ url: d.url }); else location.assign(d.url);
}
async function forgetSession() {
  const r = await sb.auth.signOut({ scope: 'local' }).catch(e => ({ error: e }));
  if (r && r.error) { A.store.del(AUTH_KEY); location.reload(); }   // offline: drop the login on this device anyway
}
async function logout() {
  clearTimeout(syncT);
  if (!(await sync()) && !confirm('Your latest changes couldn’t be saved to your account. Log out anyway? They will be lost.')) return;
  clearTimeout(syncT); again = false;
  A.store.del(BASE_KEY); A.clearLocal();
  await forgetSession();
  A.closeSheets(); A.toast('Logged out');
}
async function removeAccount() {
  if (!confirm('Delete your Eerah account? Your login, name, email and synced data are removed for good. This can’t be undone.')) return;
  clearTimeout(syncT); if (running) await running;
  must(await sb.rpc('delete_account'));
  A.store.del(BASE_KEY);
  await forgetSession();
  A.closeSheets(); A.toast('Account deleted');
}

/* ---------- screens ---------- */
const field = (label, name, type, auto, extra) => `<label class="fld"><span>${label}</span><input name="${name}" type="${type}" autocomplete="${auto}" ${extra || ''}></label>`;
const emailField = () => field('Email', 'email', 'email', 'email', `required autocapitalize="none" spellcheck="false" maxlength="254" value="${A.esc(email)}"`);
const newPass = label => field(label, 'password', 'password', 'new-password', 'required minlength="8" maxlength="72" placeholder="At least 8 characters"');
const head = (t, s) => `<div class="hd"><div><h3 id="acctTitle">${t}</h3><p class="sub">${s}</p></div><button type="button" class="x" data-close aria-label="Close">✕</button></div>`;
const err = '<p class="ferr" id="acctErr" role="alert" hidden></p>';
const go = t => `<button class="btn wide" type="submit">${t}</button>`;
const link = (act, t) => `<button type="button" class="lnk" data-go="${act}">${t}</button>`;
function social() {
  const b = [['apple', 'Continue with Apple'], ['google', 'Continue with Google']].filter(([p]) => providers[p]);
  return b.length ? `${b.map(([p, t]) => `<button type="button" class="btn wide ghost" data-oauth="${p}">${t}</button>`).join('')}<div class="or">or use email</div>` : '';
}
const screens = {
  signup: () => `${head('Create your account', 'Free. Keeps your saved cards and reading place on every device you use.')}${social()}
    <form>${field('Name', 'name', 'text', 'name', 'required maxlength="80"')}${emailField()}${newPass('Password')}${err}${go('Create account')}</form>
    <p class="sub fine">We store your name, email, saved cards, reading place, interests, and the full books you ask for or open. <a href="${A.REMOTE}privacy.html" target="_blank" rel="noopener">Privacy policy</a></p>
    <p class="swap">Already have an account? ${link('login', 'Log in')}</p>`,
  login: () => `${head('Log in', 'Your saved cards will be waiting.')}${social()}
    <form>${emailField()}${field('Password', 'password', 'password', 'current-password', 'required')}${err}${go('Log in')}</form>
    <p class="swap">${link('forgot', 'Forgot your password?')}</p><p class="swap">New to Eerah? ${link('signup', 'Create an account')}</p>`,
  code: () => `${head('Check your email', `We sent a code to <b>${A.esc(email)}</b>. If it’s not there, look in spam.`)}
    <form>${field('Code', 'code', 'text', 'one-time-code', 'required inputmode="numeric" maxlength="12" pattern="[0-9 ]{6,12}" title="The digits from the email"')}${err}${go('Continue')}</form>
    <p class="swap">${link('resend', 'Send a new code')}</p><p class="swap">${link(codeFor === 'recovery' ? 'forgot' : 'signup', 'Use a different email')}</p>`,
  forgot: () => `${head('Reset your password', 'Enter your email and we’ll send you a code.')}<form>${emailField()}${err}${go('Send code')}</form><p class="swap">${link('login', 'Back to log in')}</p>`,
  newpass: () => `${head('Choose a new password', 'You’ll use it the next time you log in.')}<form>${newPass('New password')}${err}${go('Save password')}</form>`,
  account: () => `${head(A.esc(nameOf(user) || 'Your account'), A.esc(user.email || ''))}
    <p class="sub">Your saved cards and reading place are kept in your account.</p>${err}
    <button type="button" class="btn wide ghost" data-go="logout">Log out</button>
    <button type="button" class="btn wide ghost danger" data-go="delete">Delete account</button>`
};
function render() { $('#acctPanel').innerHTML = (screens[user && view !== 'newpass' && view !== 'code' ? 'account' : view] || screens.signup)(); $('#acctPanel').scrollTop = 0; }
function show(v) { view = v; render(); const i = v === 'code' && $('#acctPanel input'); if (i) i.focus(); }
function open(v) { A.closeSheets(); if (v !== 'newpass') recovering = false; show(v); $('#acctSheet').hidden = false; }
function renderMenu() {
  const box = $('#acctBox'); if (!box) return;
  box.hidden = !sb; if (!sb) return;
  $('#savedNote').textContent = user ? 'Saved cards are kept in your account and on this device.' : 'Saved cards stay on this device. Create an account or copy a backup to move them to another phone.';
  box.innerHTML = user
    ? `<button class="cont" data-acct="account"><span><b>${A.esc(nameOf(user) || 'Your account')}</b><small>${A.esc(user.email || '')}</small></span><span>Account ›</span></button>`
    : `<h4>Account</h4><p class="sub">Keep your saved cards and reading place on every device. Optional and free.</p><div class="row2"><button class="btn" data-acct="signup">Sign up</button><button class="btn ghost" data-acct="login">Log in</button></div>`;
}
$('#acctBox').addEventListener('click', e => { const b = e.target.closest('[data-acct]'); if (b) open(b.dataset.acct); });
$('#acctPanel').addEventListener('submit', e => { e.preventDefault(); const f = submit[view]; if (f) run(f); });
$('#acctPanel').addEventListener('click', e => {
  const o = e.target.closest('[data-oauth]'); if (o) { run(() => oauth(o.dataset.oauth)); return; }
  const g = e.target.closest('[data-go]'); if (!g) return;
  const a = g.dataset.go;
  if (a === 'resend') run(resend); else if (a === 'logout') run(logout); else if (a === 'delete') run(removeAccount);
  else { if (val('email')) email = val('email').trim(); show(a); }
});

window.EerahAccount = {
  start, open, session: () => ({ sb, user, enabled: enabled() }),
  changed(what) {   // app.js calls this after a card is saved or removed, or a reading place moves
    if (user) { syncSoon(what === 'read' ? 8000 : 1500); return; }
    if (what === 'saved' && sb && !A.store.get('underline.acctAsked', false)) {   // ask once, after the first saved card
      A.store.set('underline.acctAsked', true);
      setTimeout(() => { if (!user && !document.querySelector('.scrim:not([hidden])') && $('#reader').hidden) open('signup'); }, 1100);
    }
  }
};
})();
