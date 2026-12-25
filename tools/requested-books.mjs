// Adds free books that people asked for, and refreshes the searchable list of free books.
//   node tools/requested-books.mjs            add up to 5 requested books
//   node tools/requested-books.mjs --catalog  rebuild data/free-books.txt
//   node tools/requested-books.mjs --ids 84,1342   add these books (by catalogue number)
// Search uses Project Gutenberg's public catalogue file; book files come from its mirrors, as its robot policy asks.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import * as cheerio from 'cheerio';
const MIRRORS = ['https://gutenberg.pglaf.org', 'https://aleph.gutenberg.org', 'https://mirrors.xmission.com/gutenberg'];
const LIST = 'data/texts/requests.json', CATALOG = 'data/free-books.txt', MAX = 5;
const clean = s => String(s || '').replace(/[\u00a0\t ]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();

export function parseCSV(t) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
export function authorName(a) {   // "Austen, Jane, 1775-1817; Someone, Else [Editor]" -> "Jane Austen"
  const p = String(a || '').split(';').filter(x => !/\[/.test(x))[0] || '';
  const [last, first] = p.split(',').map(x => x.trim());
  return first && !/\d/.test(first) ? `${first.replace(/\s*\(.*?\)/g, '')} ${last}` : last || '';
}
export function catalogLines(csv) {
  const [h, ...rows] = parseCSV(csv), at = n => h.indexOf(n), id = at('Text#'), ty = at('Type'), ti = at('Title'), la = at('Language'), au = at('Authors'), su = at('Subjects');
  if ([id, ty, ti, la, au, su].some(x => x < 0)) throw new Error('catalogue columns changed: ' + h);
  return rows.filter(r => r[ty] === 'Text' && /(^|; ?)en($|;)/.test(r[la] || '') && r[ti] && !/\b(erotic|sex|sexual|pornograph)/i.test(r[su] || '') && !/\b(kama sutra|erotic)/i.test(r[ti]) && !/^(index of the project gutenberg|the project gutenberg)/i.test(r[ti]))
    .map(r => [r[id], r[ti].replace(/([,;:])\s*[\r\n]+\s*/g, '$1 ').replace(/\s*[\r\n]+\s*/g, ': ').replace(/\s+/g, ' ').slice(0, 140), authorName(r[au]).slice(0, 80)].join('\t'));
}
const LABEL = /^(chapter|part|book|letter|canto|act|scene|section|volume|stave)\b.{0,14}$|^[ivxlcdm\d]+\.?$/i;   // a bare "CHAPTER I" heading, joined with the title under it
export function toBook(html) {
  if (/copyrighted project gutenberg|posted with permission of the copyright holder/i.test(html)) throw new Error('copyrighted');
  const $ = cheerio.load(html);
  // older files have no marked header and footer: cut at the *** START / END *** lines
  if (!$('#pg-header').length) {
    const s = html.search(/\*\*\*\s*START OF (THE|THIS) PROJECT/i), e = html.search(/\*\*\*\s*END OF (THE|THIS) PROJECT/i);
    if (s >= 0 && e > s) { const from = html.indexOf('***', s + 3) + 3; $('body').html(html.slice(from, e)); }
  }
  $('img').each((_, el) => { const a = ($(el).attr('alt') || '').trim(); if (/^[“"‘']?[A-Z]$/.test(a)) $(el).replaceWith(a); });   // decorated first letters
  $('script,style,head,img,figcaption,.caption,.figcenter,.figleft,.figright,.pagenum,.pageno,.pgnum,.page-number,.toc,#toc,#pg-header,#pg-footer,.pg-boilerplate,#pg-machine-header,sup a,a.fnanchor,.footnote,.footnotes,.transnote,.tnote').remove();
  $('p,li,table,div,ul').each((_, el) => { const t = $(el).text().replace(/\s/g, ''), l = $(el).find('a[href^="#"]').text().replace(/\s/g, ''); if (l.length > 3 && l.length >= t.length * .6 && !$(el).find('h1,h2,h3').length) $(el).remove(); });   // contents lists
  $('br').replaceWith('\u0001');
  const flat = [], BLOCK = 'h1,h2,h3,h4,h5,h6,p,li,pre,tr,dt,dd,blockquote,div,section,article,table,ul,ol,dl,center';
  const txt = (el, pre) => clean((pre ? $(el).text() : $(el).text().replace(/\s+/g, ' ')).replace(/\u0001/g, '\n')).replace(/\n{2,}/g, '\n');
  (function walk(el) {
    $(el).contents().each((_, n) => {
      if (n.type === 'text') { const t = clean(n.data.replace(/\s+/g, ' ').replace(/\u0001/g, '\n')); if (t) flat.push({ t }); return; }
      if (n.type !== 'tag') return;
      const tag = n.name;
      if (/^h[1-6]$/.test(tag)) { const t = txt(n).replace(/\n/g, ' '); if (t) flat.push({ h: +tag[1], t }); }
      else if (tag === 'tr') { const t = $(n).children('td,th').map((_, c) => txt(c)).get().filter(Boolean).join('  '); if (t) flat.push({ t }); }
      else if (!$(n).find(BLOCK).length || /^(p|pre)$/.test(tag)) { const t = txt(n, tag === 'pre'); if (t) flat.push({ t }); }
      else walk(n);
    });
  })($('body')[0]);
  const count = l => flat.filter(x => x.h === l).length;
  const lvl = [2, 3, 1, 4].find(l => count(l) >= 3) || [2, 3, 1].find(l => count(l) >= 1) || 0;
  let chapters = [], cur = { title: 'Opening', paras: [] };
  for (const x of flat) {
    if (x.h && x.h <= lvl) { if (/^(table of )?contents\.?$/i.test(x.t)) continue; if (!cur.paras.length && cur.head && LABEL.test(cur.title) && !LABEL.test(x.t)) cur.title = `${cur.title.replace(/[.:]$/, '')}: ${x.t}`.slice(0, 160); else { if (cur.paras.length) chapters.push(cur); cur = { title: x.t.slice(0, 160), paras: [], head: true }; } }
    else cur.paras.push(x.h ? '§ ' + x.t : x.t);
  }
  if (cur.paras.length) chapters.push(cur);
  if (chapters.length > 1 && chapters[0].title === 'Opening' && chapters[0].paras.join('').length < 1500) chapters.shift();   // title page
  if (chapters.length > 3 && chapters[0].paras.join('').length < 300) chapters.shift();   // book title with only a byline under it
  chapters = chapters.flatMap(c => {   // very long chapters are split so the reader stays quick
    const out = []; let p = [], n = 0;
    for (const t of c.paras) { p.push(t); n += t.length; if (n > 90000) { out.push(p); p = []; n = 0; } }
    if (p.length) out.push(p);
    return out.map((paras, i) => ({ title: out.length > 1 ? `${c.title} (part ${i + 1})` : c.title, paras }));
  });
  if (chapters.reduce((n, c) => n + c.paras.join('').length, 0) < 3000) throw new Error('too little text');
  return chapters;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(u) {
  const r = await fetch(u, { headers: { 'user-agent': 'Eerah book requests (github.com/mopip6667-ui/underline)' }, signal: AbortSignal.timeout(90000) });
  if (r.status === 404) return null; if (!r.ok) throw new Error(`${u} ${r.status}`);
  const b = Buffer.from(await r.arrayBuffer()), head = b.subarray(0, 3000).toString('latin1');
  return new TextDecoder(/charset=["']?(iso-8859-1|windows-1252|us-ascii)/i.test(head) ? 'windows-1252' : 'utf-8').decode(b);
}
async function download(id) {
  const s = String(id), dir = (s.length > 1 ? s.slice(0, -1).split('').join('/') : '0') + '/' + s; let last = null, answered = false;
  for (const m of MIRRORS) {
    try { for (const f of [`${s}-h/${s}-h.htm`, `${s}-h/${s}-h.html`]) { const h = await get(`${m}/${dir}/${f}`); answered = true; if (h) return h; await wait(1000); } }
    catch (e) { last = e; console.log('  ', e.message); }
  }
  if (!answered) throw Object.assign(last || new Error('mirrors down'), { retry: true });
  throw new Error('no web edition');
}
async function wanted() {
  const g = {}; new Function('window', readFileSync('account-config.js', 'utf8'))(g);
  const { url, key } = g.EERAH_ACCOUNTS || {}; if (!url || !key) { console.log('Accounts are off, nothing to do'); return []; }
  const r = await fetch(url + '/rest/v1/rpc/wanted_books', { method: 'POST', headers: { apikey: key, 'content-type': 'application/json' }, body: '{}' });
  if (!r.ok) throw new Error('wanted_books ' + r.status); return r.json();
}
async function main() {
  const arg = process.argv.slice(2);
  if (arg.includes('--catalog')) {
    const r = await fetch('https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv'); if (!r.ok) throw new Error('catalogue ' + r.status);
    const lines = catalogLines(await r.text()); if (lines.length < 30000) throw new Error('catalogue looks short: ' + lines.length);
    writeFileSync(CATALOG, lines.join('\n') + '\n'); console.log(lines.length, 'free books listed');
  }
  const i = arg.indexOf('--ids'); if (arg.includes('--catalog') && i < 0) return;
  const list = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : { meta: {}, failed: [] };
  const known = new Map(readFileSync(CATALOG, 'utf8').split('\n').map(l => { const [id, t, a] = l.split('\t'); return [+id, { title: t, author: a }]; }));
  const ids = (i >= 0 ? arg[i + 1].split(',').map(Number) : await wanted()).filter(n => Number.isInteger(n) && known.has(n) && !list.meta[`pg-${n}.json`] && !list.failed.includes(n)).slice(0, MAX);
  console.log(ids.length, 'to add');
  for (const id of ids) {
    const { title, author } = known.get(id);
    try {
      const chapters = toBook(await download(id));
      writeFileSync(`data/texts/pg-${id}.json`, JSON.stringify({ title, author, source: { name: 'Project Gutenberg · public domain in the US', url: `https://www.gutenberg.org/ebooks/${id}` }, chapters }));
      list.meta[`pg-${id}.json`] = { title, author, chapters: chapters.length };
      console.log('added', id, title, '·', chapters.length, 'chapters ·', chapters.slice(0, 4).map(c => c.title).join(' | '));
    } catch (e) { console.log('failed', id, title, e.message); if (!e.retry) list.failed.push(id); }
    await wait(2000);
  }
  if (ids.length) writeFileSync(LIST, JSON.stringify(list));
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) await main();
