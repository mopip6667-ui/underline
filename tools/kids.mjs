// Builds data/kids/episodes.json from data/kids/episodes.txt and checks every name, place and topic.
import { readFileSync, writeFileSync } from 'node:fs';
globalThis.window = {}; globalThis.Audio = function () { this.setAttribute = () => {}; };
new Function(readFileSync('kids.js', 'utf8'))(); const { cast, things, places, ACTS, MOODS } = window.EerahKids.art;
const shelves = new Set(JSON.parse(readFileSync('data/libraries.json', 'utf8')).libraries.flatMap(l => l.shelves.map(s => l.id + '/' + s.id)));
const eps = []; let ep = null, scene = null, no = 0, on = new Map();
const bad = m => { throw new Error(`line ${no}: ${m}`); };
const real = n => cast.includes(n) || things.includes(n) || things.includes(n.replace(/\d+$/, '')) || bad('unknown "' + n + '"');
const num = s => /^-?\d+$/.test(s || '');
function placed(t) { const [n, ...r] = t.trim().split(/\s+/); real(n); const o = { n, x: +r.shift() }; if (!num(String(o.x))) bad('needs x: ' + t); if (num(r[0])) o.y = +r.shift(); for (const w of r) { if (w === 'left') o.flip = 1; else if (MOODS.includes(w)) o.mood = w; else if (/^s?[\d.]+$/.test(w)) o.s = +w.replace('s', ''); else bad('what is "' + w + '"?'); } on.set(n, o.x); return o; }
function cue(t) {
  t = t.trim(); if (t[0] === '+') return { ...placed(t.slice(1)), add: 1 };
  if (t[0] === '-') { const n = t.slice(1); on.has(n) || bad(n + ' is not on stage'); on.delete(n); return { n, del: 1 }; }
  const [n, a, x, y] = t.split(/\s+/); on.has(n) || bad(n + ' is not on stage');
  if (a === 'go' || a === 'zoom') { num(x) || bad(t); on.set(n, +x); return { n, go: +x, ...(num(y) ? { up: +y } : {}), ...(a === 'zoom' ? { fast: 1 } : {}) }; }
  if (a === 'face') return { n, face: x }; if (MOODS.includes(a)) return cast.includes(n) ? { n, mood: a } : bad(t); if (ACTS.includes(a)) return { n, act: a }; bad('what is "' + t + '"?');
}
function walk(n) {   // the emptiest spot
  const xs = [...on.values()], x = [90, 200, 310, 420, 530, 640, 720].map(x => [Math.min(999, ...xs.map(v => Math.abs(v - x))), x]).sort((a, b) => b[0] - a[0])[0][1];
  if (Math.min(...xs.map(v => Math.abs(v - x))) < 100) console.log('crowded at line', no, n); on.set(n, x); return { n, x, add: 1, ...(x > 400 ? { flip: 1 } : {}) };
}
for (const raw of readFileSync('data/kids/episodes.txt', 'utf8').split('\n')) {
  no++; const l = raw.trim(); if (!l || l[0] === '#') continue;
  if (l[0] === '=') { const [shelf, title, idea, talk] = l.slice(1).split('|').map(s => s.trim()); shelves.has(shelf) || bad('no such topic ' + shelf); talk || bad('four parts needed'); eps.push(ep = { id: shelf.replace('/', '-'), lib: shelf.split('/')[0], title, idea, talk, lines: [] }); continue; }
  if (l[0] === '~') { const [bg, ...p] = l.slice(1).split('|').map(s => s.trim()); places.includes(bg) || bad('no place ' + bg); on = new Map(); scene = { bg, put: p.map(placed) }; continue; }
  const m = l.match(/^(\*|\w+)(\?)?:\s*([^{]*)(?:\{(.*)\})?$/) || bad('cannot read this line'); const w = m[1]; w === '*' || cast.includes(w) || w === 'eerah' || bad('who is ' + w);
  const o = { w, t: m[3].trim() }; if (scene) { o.scene = scene; scene = null; } if (m[2]) o.ask = 1; const walkOn = cast.includes(w) && !on.has(w) && !(m[4] || '').includes('+' + w + ' ') ? [walk(w)] : [];   // someone who speaks from off stage walks on
  const c = [...walkOn, ...(m[4] ? m[4].split(';').map(cue) : [])]; if (c.length) o.cues = c; ep.lines.push(o);
}
for (const s of shelves) if (!eps.some(e => e.id === s.replace('/', '-'))) console.log('no cartoon yet for', s);
if (new Set(eps.map(e => e.id)).size !== eps.length) throw new Error('two cartoons share a topic');
for (const e of eps) if (!e.lines.some(l => l.ask)) throw new Error(e.id + ' has no question');
writeFileSync('data/kids/episodes.json', JSON.stringify(eps)); console.log(eps.length, 'cartoons,', eps.reduce((n, e) => n + e.lines.length, 0), 'lines');
