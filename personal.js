/* Eerah: interests (what the feed and Library show first) and book requests. Started by app.js; requests need accounts to be switched on. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const PER_DAY = 5;
let A = null, C = null, picks = new Set(), rows = [], rowsLoaded = false, catalog = null, catalogP = null, waiting = null, qT = 0, query = '', sending = false;
const acct = () => (window.EerahAccount && window.EerahAccount.session()) || {};
const X = '<button type="button" class="x" data-close aria-label="Close">✕</button>';

/* ---------- interests ---------- */
function openInterests(first) {
  if (first) A.store.set('underline.interestsAsked', true);
  A.closeSheets(); picks = new Set(A.getInterests().ids);
  $('#intPanel').innerHTML = `<div class="hd"><div><h3 id="intTitle">What are you into?</h3><p class="sub">Pick as many as you like. Your feed, Reels and Library will start with these.</p></div>${first ? '' : X}</div>
  ${A.libs().filter(l => l.id !== 'unsorted').map(l => `<div class="ig"><div class="igh"><h4>${A.esc(l.name)}</h4>${l.shelves.length > 1 ? `<button type="button" class="lnk" data-all="${A.esc(l.id)}"></button>` : ''}</div><div class="ics">${l.shelves.map(s => `<button type="button" class="ic" data-pick="${A.esc(l.id + '/' + s.id)}">${A.esc(s.name)}</button>`).join('')}</div></div>`).join('')}
  <div class="ibar"><button type="button" class="btn ghost" data-skip>${first ? 'Skip' : 'Show everything'}</button><button type="button" class="btn" data-done></button></div>`;
  paint(); $('#intSheet').hidden = false; $('#intPanel').scrollTop = 0;
}
const keysOf = lib => [...document.querySelectorAll('#intPanel [data-pick]')].map(b => b.dataset.pick).filter(k => k.startsWith(lib + '/'));
function paint() {
  document.querySelectorAll('#intPanel [data-pick]').forEach(b => b.setAttribute('aria-pressed', String(picks.has(b.dataset.pick))));
  document.querySelectorAll('#intPanel [data-all]').forEach(b => { b.textContent = keysOf(b.dataset.all).every(k => picks.has(k)) ? 'Clear' : 'Pick all'; });
  const d = $('#intPanel [data-done]'); d.disabled = !picks.size; d.textContent = picks.size ? `Done · ${picks.size}` : 'Done';
}
function finish(ids) {
  A.store.set('underline.interestsAsked', true);
  A.closeSheets();
  if (ids) { A.setInterests({ ids, t: Date.now() }); A.toast(ids.length ? 'Your feed is ready' : 'Showing everything'); window.EerahAccount.changed('interests'); }
  renderMenu();
}

/* ---------- finding a book ---------- */
function loadCatalog() {
  if (!catalogP) catalogP = A.getText('data/free-books.txt').then(t => {
    catalog = t.split('\n').filter(Boolean).map(l => { const [id, title, author] = l.split('\t'); return { id: +id, title, author: author || '', k: ' ' + A.plain(title + ' ' + (author || '')) + ' ', n: A.norm(title) }; });
  }).catch(e => { catalogP = null; throw e; });
  return catalogP;
}
function findFree(q) {
  const words = A.plain(q).split(' ').filter(Boolean), nq = A.norm(q); if (!catalog || !words.length) return [];
  const hits = [];
  for (const b of catalog) {
    if (!words.every(w => b.k.includes(' ' + w))) continue;
    hits.push([b.n === nq ? 0 : b.n.startsWith(nq) ? 1 : 2, b.title.length, b.id, b]);
  }
  hits.sort((x, y) => x[0] - y[0] || (x[0] ? x[1] - y[1] : 0) || x[2] - y[2]);
  const seen = new Set(), out = [];
  for (const h of hits) { const b = h[3], k = b.n + '|' + A.norm(b.author); if (seen.has(k)) continue; seen.add(k); out.push(b); if (out.length === 8) break; }
  return out;
}
function findHere(q) {
  const words = A.plain(q).split(' ').filter(Boolean); if (!words.length) return [];
  const hit = (t, a) => { const k = ' ' + A.plain(t + ' ' + (a || '')); return words.every(w => k.includes(' ' + w)); };
  const bs = A.books().filter(b => hit(b.title, b.author)).slice(0, 6).map(b => ({ book: b.id, title: b.title, author: b.author, full: !!A.textFor(b) }));
  const have = new Set(bs.map(b => A.norm(b.title)));
  const ts = Object.entries(A.allTexts()).filter(([, m]) => hit(m.title, m.author) && !have.has(A.norm(m.title))).slice(0, 6).map(([f, m]) => ({ file: f, title: m.title, author: m.author, full: true }));
  return [...bs, ...ts];
}

/* ---------- request screen ---------- */
const row = (t, a, btn) => `<li><span class="open" style="cursor:default"><span><b>${A.esc(t)}</b><small>${A.esc(a)}</small></span></span>${btn || ''}</li>`;
function openRequests() {
  A.closeSheets();
  $('#reqPanel').innerHTML = `<div class="hd"><div><h3 id="reqTitle">Ask for a book</h3><p class="sub">If it’s free to share, we’ll add the whole book to Eerah for you.</p></div>${X}</div>
  <label class="fld"><span>Title or author</span><input id="reqQ" type="search" autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="120" placeholder="Frankenstein" value="${A.esc(query)}"></label>
  <p class="ferr" id="reqErr" role="alert" hidden></p><div id="reqHits" aria-live="polite"></div><div id="reqMine"></div>`;
  $('#reqSheet').hidden = false; $('#reqPanel').scrollTop = 0;
  hits(); mine(); loadCatalog().then(hits, hits);
  refresh();
}
function hits() {
  const box = $('#reqHits'); if (!box) return;
  const q = query.trim(); if (q.length < 2) { box.innerHTML = ''; return; }
  const here = findHere(q), hereN = new Set(here.filter(h => h.full).map(h => A.norm(h.title))), free = findFree(q).filter(b => !A.hasFile(b.id) && !hereN.has(b.n));
  const asked = new Set(rows.map(r => r.gutenberg_id));
  box.innerHTML = `${here.length ? `<h4>Already in Eerah</h4><ul class="rows">${here.map(h => row(h.title, [h.author, h.full ? 'full book' : 'idea cards'].filter(Boolean).join(' · '), `<button type="button" class="mini" ${h.book ? `data-book="${A.esc(h.book)}"` : `data-file="${A.esc(h.file)}"`}>Open</button>`)).join('')}</ul>` : ''}
  ${free.length ? `<h4>Free to add</h4><ul class="rows">${free.map(b => row(b.title, b.author, asked.has(b.id) ? '<span class="st">Asked</span>' : `<button type="button" class="mini" data-get="${b.id}">Get it</button>`)).join('')}</ul>` : ''}
  ${!catalog ? `<p class="sub" style="margin-top:14px">${catalogP ? 'Searching free books…' : 'Can’t search free books right now. Check your connection.'}</p>` : `<h4>${free.length || here.length ? 'Not the one you want?' : 'No free copy found'}</h4>
  <p class="sub">It’s probably still under copyright, so we can’t give you the full book. You can often borrow it free with a library card, and you can ask us for idea cards.</p>
  <div class="links"><a href="https://www.overdrive.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noopener"><span>Libby / OverDrive</span><span>›</span></a><a href="https://openlibrary.org/search?q=${encodeURIComponent(q)}&mode=ebooks" target="_blank" rel="noopener"><span>Open Library</span><span>›</span></a></div>
  <button type="button" class="btn wide ghost" data-ask>Ask for cards from “${A.esc(q)}”</button>`}`;
}
function statusOf(r) {
  if (!r.gutenberg_id) { const b = A.books().find(x => A.norm(x.title) === A.norm(r.title)); return b ? ['Cards are ready', `data-book="${A.esc(b.id)}"`, 'Open'] : ['We’ve got your request']; }
  if (A.hasFile(r.gutenberg_id)) return ['Ready to read', `data-file="${A.fileOf(r.gutenberg_id)}"`, 'Read'];
  if (A.requestFailed(r.gutenberg_id)) return ['Sorry, no readable free copy of this one'];
  return ['On its way, usually within the hour'];
}
function mine() {
  const box = $('#reqMine'); if (!box) return;
  box.innerHTML = rows.length ? `<h4>Your requests</h4><ul class="rows">${rows.map(r => { const [t, attr, b] = statusOf(r); return row(r.title, t, b ? `<button type="button" class="mini" ${attr}>${b}</button>` : ''); }).join('')}</ul>` : '';
}
async function refresh() {
  const { sb, user } = acct(); if (!sb || !user) { rows = []; rowsLoaded = false; mine(); return; }
  const [r] = await Promise.all([sb.from('book_requests').select('id,title,author,gutenberg_id').order('created_at', { ascending: false }).limit(50), A.reloadRequested()]);
  if (r.error || !acct().user || acct().user.id !== user.id) return;
  rows = r.data || []; rowsLoaded = true;
  const seen = new Set(A.store.get('underline.reqSeen', [])), ready = rows.filter(x => statusOf(x)[1] && !seen.has(x.id));
  if (ready.length) { A.store.set('underline.reqSeen', [...seen, ...ready.map(x => x.id)].slice(-200)); if ($('#reqSheet').hidden) A.toast(ready.length > 1 ? `${ready.length} books you asked for are ready` : `“${ready[0].title}” is ready`); }
  hits(); mine();
}
const err = t => { const e = $('#reqErr'); if (e) { e.textContent = t; e.hidden = !t; } };
async function ask(item) {
  const { sb, user } = acct(); if (!sb || sending) return;
  if (!user) { waiting = item; window.EerahAccount.open('signup'); A.toast('Create an account so we can save your request'); return; }
  sending = true; err('');
  const r = await sb.from('book_requests').insert({ title: item.title.slice(0, 300), author: (item.author || '').slice(0, 200), gutenberg_id: item.id || null });
  sending = false;
  if (r.error && r.error.code !== '23505') {   // 23505: already asked for, so nothing to do
    const t = /request limit/.test(r.error.message || '') ? `You can ask for ${PER_DAY} books a day. Try again tomorrow.` : 'Couldn’t send your request. Check your connection and try again.';
    if ($('#reqSheet').hidden) A.toast(t); else err(t);
    return;
  }
  A.toast(item.id ? 'On its way. Usually within the hour.' : 'Thanks, we’ve got your request');
  await refresh();
}

/* ---------- wiring ---------- */
function renderMenu() {
  const n = A.getInterests().ids.length;
  $('#perBox').innerHTML = `<h4>For you</h4><ul class="rows"><li><button class="open" data-per="int"><span><b>Your interests</b><small>${n ? `${n} topic${n > 1 ? 's' : ''} picked` : 'Choose what your feed starts with'}</small></span><span class="chev">›</span></button></li>${acct().sb ? '<li><button class="open" data-per="req"><span><b>Ask for a book</b><small>We’ll add it if it’s free to share</small></span><span class="chev">›</span></button></li>' : ''}</ul>`;
}
$('#perBox').addEventListener('click', e => { const b = e.target.closest('[data-per]'); if (b) b.dataset.per === 'int' ? openInterests() : openRequests(); });
$('#intPanel').addEventListener('click', e => {
  const p = e.target.closest('[data-pick]'), a = e.target.closest('[data-all]');
  if (p) { const k = p.dataset.pick; picks.has(k) ? picks.delete(k) : picks.add(k); paint(); }
  else if (a) { const ks = keysOf(a.dataset.all), on = ks.every(k => picks.has(k)); ks.forEach(k => on ? picks.delete(k) : picks.add(k)); paint(); }
  else if (e.target.closest('[data-done]')) finish([...picks]);
  else if (e.target.closest('[data-skip]')) finish(A.getInterests().ids.length ? [] : null);
});
$('#reqPanel').addEventListener('input', e => { if (e.target.id === 'reqQ') { query = e.target.value; clearTimeout(qT); qT = setTimeout(hits, 180); } });
$('#reqPanel').addEventListener('click', e => {
  const g = e.target.closest('[data-get]'), b = e.target.closest('[data-book]'), f = e.target.closest('[data-file]');
  if (g) { const c = catalog.find(x => x.id === +g.dataset.get); if (c) ask(c); }
  else if (e.target.closest('[data-ask]')) ask({ title: query.trim() });
  else if (b) { A.closeSheets(); A.openBook(b.dataset.book); }
  else if (f) { A.closeSheets(); A.openReader(f.dataset.file); }
});

window.EerahPersonal = {
  start(api) { A = api; renderMenu(); },
  openRequests, renderMenu,
  async loggedIn(isNew) {   // after a log-in and its first sync
    renderMenu();
    if (waiting) { const w = waiting; waiting = null; await ask(w); } else refresh().catch(() => {});
    if (!A.getInterests().ids.length && !A.store.get('underline.interestsAsked', false) && $('#reader').hidden && !document.querySelector('.scrim:not([hidden])')) openInterests(true);
  },
  loggedOut() { rows = []; waiting = null; renderMenu(); }
};
})();
