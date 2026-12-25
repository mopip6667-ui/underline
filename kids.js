/* Eerah Kids: Pip & Mo cartoons, one per topic. Original characters. Pro only (see supabase/setup.sql).
   Episodes: data/kids/episodes.txt -> tools/kids.mjs -> data/kids/episodes.json. Voices: tools/kids_voice.py.
   Nothing here links out, sells anything or counts what a child watches. */
(() => {
'use strict';
const INK = '#2b2440';
const el = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, li = (d, w = 4, c = INK, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const ci = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`, ov = (x, y, a, b, f, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
const re = (x, y, w, h, r, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`, g = (t, s) => `<g transform="${t}">${s}</g>`;

/* ---------- faces: eyes, brows and mouth follow the mood; the mouth moves while talking ---------- */
function face(m, x, y, gap, r, cheeks) {
  const L = x - gap, R = x + gap, my = y + r * 2.5, w = r * 1.5; let s = '';
  const eye = (cx, k) => ci(cx, y, r * k, INK) + ci(cx + r * .32, y - r * .34, r * .34 * k, '#fff');
  if (m === 'happy' || m === 'plain') s += `<g class="blink">${eye(L, 1)}${eye(R, 1)}</g>`;
  else if (m === 'joy') s += li(`M${L - r} ${y + 2}q${r} ${-r * 1.5} ${r * 2} 0M${R - r} ${y + 2}q${r} ${-r * 1.5} ${r * 2} 0`, r * .6);
  else if (m === 'wow' || m === 'scared') s += [L, R].map(c => ci(c, y, r * 1.6, '#fff', `stroke="${INK}" stroke-width="2.5"`) + ci(c, y, r * (m === 'wow' ? .8 : .5), INK)).join('');
  else if (m === 'sleepy') s += li(`M${L - r} ${y}q${r} ${r} ${r * 2} 0M${R - r} ${y}q${r} ${r} ${r * 2} 0`, r * .55);
  else if (m === 'dizzy') s += [L, R].map(c => li(`M${c - r} ${y - r}l${r * 2} ${r * 2}M${c + r} ${y - r}l${-r * 2} ${r * 2}`, r * .5)).join('');
  else s += eye(L, .95) + eye(R, .95);
  if (m === 'sad' || m === 'scared') s += li(`M${L - r * 1.3} ${y - r * 1.7}l${r * 2} ${-r * .9}M${R + r * 1.3} ${y - r * 1.7}l${-r * 2} ${-r * .9}`, r * .5);
  if (m === 'cross') s += li(`M${L - r * 1.2} ${y - r * 2.4}l${r * 2.3} ${r * 1.1}M${R + r * 1.2} ${y - r * 2.4}l${-r * 2.3} ${r * 1.1}`, r * .65);
  if (m === 'sad') s += `<g class="tear">${el(`M${R + r} ${y + r}q${-r * .8} ${r * 1.4} 0 ${r * 1.6}q${r * .8} ${-r * .2} 0 ${-r * 1.6}`, '#6fc3f2')}</g>`;
  if (cheeks) s += ci(L - r * 1.7, y + r * 1.9, r * .95, cheeks, 'opacity=".6"') + ci(R + r * 1.7, y + r * 1.9, r * .95, cheeks, 'opacity=".6"');
  const shut = m === 'sad' || m === 'cross' || m === 'scared' ? `M${x - w} ${my + r * .8}q${w} ${-r * 1.2} ${w * 2} 0` : m === 'wow' ? '' : `M${x - w} ${my}q${w} ${r * 1.4} ${w * 2} 0`;
  return s + `<g class="mshut">${m === 'joy' ? el(`M${x - w} ${my - 1}q${w} ${r * 3.4} ${w * 2} 0z`, '#8c2f3f') + ov(x, my + r * 1.2, w * .5, r * .4, '#f58b97') : shut ? li(shut, r * .5) : ov(x, my + r * .5, r * .7, r * .95, '#8c2f3f')}</g><g class="mopen">${ov(x, my + r * .5, r * 1.05, r * 1.1, '#8c2f3f')}${ov(x, my + r * 1.05, r * .62, r * .42, '#f58b97')}</g>`;
}

/* ---------- the cast (feet at 0,0, facing right) ---------- */
const PIPCOL = { happy: ['#fff', '#e4eefb'], joy: ['#fff6d6', '#ffe39b'], sad: ['#dfe5ee', '#b9c4d4'], cross: ['#f1ccd0', '#d9a1ac'], scared: ['#eef0ff', '#c9cdf2'], wow: ['#fff', '#d9f1ff'], sleepy: ['#e9e6fb', '#cfc8f0'], dizzy: ['#eefbe9', '#c7e6bd'], plain: ['#fff', '#e4eefb'] };
const cloud = (a, b) => ci(-40, -34, 29, b) + ci(41, -34, 27, b) + re(-64, -46, 128, 42, 21, b) + ci(-36, -40, 30, a) + ci(38, -40, 28, a) + ci(-4, -58, 41, a) + re(-62, -48, 124, 38, 19, a);
const cast = {
  pip: { h: 105, y: -22, float: 1, art: m => { const [a, b] = PIPCOL[m] || PIPCOL.happy; return cloud(a, b) + ci(-24, -98, 9, a) + ci(-12, -103, 11, a) + face(m, 2, -52, 17, 7.2, '#f7a9b4') + ov(-22, -4, 11, 6, b) + ov(22, -4, 11, 6, b); } },
  mo: { h: 125, y: 0, art: m => el('M-74 0Q-84-20-58-22L34-26Q40-60 46-84Q74-104 84-78Q86-40 78-14Q74 0 60 0Z', '#8cc56e') + el('M-74 0Q-60-9 60-7L72-6Q68 0 60 0Z', '#6da653') + ci(-14, -52, 43, '#e8a04c') + ci(-14, -52, 43, 'none', 'stroke="#c47a2c" stroke-width="4"') + li('M-14-52q0-9 9-9q13 0 13 14q0 18-21 18q-26 0-26-26q0-30 32-30q34 0 34 32', 6, '#c47a2c') + li('M56-88L52-112M74-90L80-113', 6, '#8cc56e') + ci(52, -114, 6, '#8cc56e') + ci(80, -115, 6, '#8cc56e') + g('translate(66 -70)', face(m === 'happy' ? 'happy' : m, 2, 0, 10, 5, '#f2a58c') + (m === 'happy' || m === 'plain' ? el('M-14-6h12v5q-6-3-12 0zM6-6h12v5q-6-3-12 0z', '#76b058') : '')) },
  dot: { h: 100, y: 0, art: m => li('M-20-10l-6 10M0-8v8M20-10l6 10', 6) + ci(0, -42, 37, '#e2473f') + el('M0-79A37 37 0 0 0-37-42Q-37-24-24-14Q-6-40 0-79Z', '#c93a35', 'opacity=".45"') + ci(-23, -50, 7, INK) + ci(-17, -26, 6, INK) + ci(0, -14, 6, INK) + ci(18, -25, 6, INK) + ci(-9, -68, 5.5, INK) + g('translate(16 -58)', ci(6, -8, 25, INK) + ci(8, -5, 20, '#ffe2c8') + face(m, 9, -9, 8, 4.4, '#f49a8c')) + li('M12-88q-6-14-14-14M30-88q4-14 12-14', 4) + ci(-3, -102, 4.5, INK) + ci(43, -102, 4.5, INK) },
  bumble: { h: 120, y: -26, float: 1, art: m => `<g class="wing">${ov(-20, -98, 15, 25, '#dff3ff', 'opacity=".9" transform="rotate(-24 -20 -98)"')}${ov(6, -102, 14, 23, '#eef9ff', 'opacity=".9" transform="rotate(12 6 -102)"')}</g>` + ov(0, -48, 60, 45, '#f8c53f') + el('M-34-86Q-22-94-10-93V-3Q-24-4-34-11ZM12-93Q24-90 32-84Q30-46 32-13Q24-7 12-3Z', '#4a3527', 'opacity=".92"') + el('M-59-34Q0-20 59-36L57-26Q0-10-57-24Z', '#a4693a') + re(-8, -30, 16, 12, 3, '#ffe08a') + re(20, -30, 6, 18, 2, '#8b99ab') + g('translate(50 -60)', ci(0, 0, 25, '#f8c53f') + face(m, 3, -5, 9, 5, '#f39b76') + li('M-6-23q-2-13-10-14M9-23q4-12 13-12', 4)) },
  wiggs: { h: 105, y: 0, art: m => li('M-66-10Q-46-34-26-12T14-14Q36-22 34-66', 27, '#ef93a2') + li('M-50-14l5 9M-28-10l7-9M-2-7l4-11M20-10l-7-10M24-28l18 4M22-44l20 0', 3, '#d56f82') + re(-8, -64, 30, 36, 9, '#4e8fd0') + re(-4, -48, 20, 14, 4, '#79b1e6') + ci(36, -78, 24, '#f4a2af') + face(m, 40, -82, 9, 5, '#e66f86') + el('M16-94Q36-122 58-96Z', '#c79a57') + li('M10-94h54', 6, '#a87b3e') },
  grum: { h: 105, y: -22, float: 1, art: m => cloud('#8b90a6', '#6b7089') + li('M-14-100l8-10 7 9 8-12', 5, '#8b90a6') + face(m === 'happy' || m === 'plain' ? 'cross' : m, 2, -52, 17, 7, '#a77f98') + (m === 'cross' || m === 'plain' || m === 'happy' ? `<g class="spark">${el('M-70-20l-10 16h8l-4 12 14-18h-8l5-10zM70-22l-8 15h8l-4 12 14-18h-8l4-9z', '#ffd84d')}</g>` : '') }
};

/* ---------- things in the stories (base at 0,0) ---------- */
const acorn = ov(0, -14, 12, 15, '#c98a45') + el('M-15-20Q0-40 15-20Q0-14-15-20Z', '#7a4f28') + li('M0-31v-7', 4, '#7a4f28');
const block = (c, x, y) => re(x - 22, y - 44, 44, 44, 6, c) + re(x - 14, y - 36, 28, 28, 4, '#fff', 'opacity=".25"');
const leaf = (x, y, r, c = '#5fa957') => g(`translate(${x} ${y}) rotate(${r})`, el('M0 0Q16-14 36 0Q16 14 0 0Z', c) + li('M4 0h24', 2, '#417d3c'));
const jar = n => re(-32, -78, 64, 78, 14, '#d8f0fa', 'opacity=".85"') + Array.from({ length: n }, (_, i) => g(`translate(${-17 + (i % 3) * 17} ${-4 - Math.floor(i / 3) * 21}) scale(.62)`, acorn)).join('') + re(-34, -88, 68, 14, 6, '#d98b5f') + li('M-22-66v44', 4, '#fff', 'opacity=".8"');
const house = (c, r) => re(-44, -66, 88, 66, 5, c) + el('M-56-62L0-112L56-62Z', r) + re(-12, -36, 24, 36, 10, '#7a4f38') + ci(6, -18, 2.5, '#ffe08a') + re(18, -54, 18, 16, 3, '#fff3b8') + re(-36, -54, 18, 16, 3, '#fff3b8');
const things = {
  acorn, jar: jar(0), jarsome: jar(3), jarfull: jar(9), acorns: g('translate(-20 0)', acorn) + g('translate(20 0)', acorn) + g('translate(0 -4)', acorn),
  sprout: li('M0 0Q-3-18 0-32', 5, '#5fa957') + leaf(0, -28, -30) + leaf(0, -22, 210), tree: li('M0 0V-90', 20, '#8a5a35') + ci(-34, -110, 38, '#5fa957') + ci(34, -110, 38, '#6fb866') + ci(0, -146, 44, '#7cc572') + g('translate(-30 -84)', acorn) + g('translate(28 -92)', acorn) + g('translate(2 -130)', acorn),
  flower: li('M0 0V-44', 5, '#5fa957') + leaf(0, -14, -25) + [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-60" rx="9" ry="14" fill="#fff" transform="rotate(${a} 0 -48)"/>`).join('') + ci(0, -48, 9, '#f5c84b'), wilt: li('M0 0Q4-34 26-30', 5, '#8d9a56') + ov(32, -22, 12, 9, '#d9cba0') + ci(32, -22, 6, '#b98f3b'),
  robot: re(-34, -76, 68, 56, 12, '#9fb6c9') + re(-26, -112, 52, 38, 10, '#b9ccdb') + ci(-11, -94, 7, '#ffe08a') + ci(11, -94, 7, '#ffe08a') + li('M0-112v-14', 4, '#7c93a6') + ci(0, -129, 6, '#e8644c') + li('M-34-60l-18 20M34-60l18 20', 8, '#7c93a6') + ci(-18, -10, 12, '#5a6b7a') + ci(18, -10, 12, '#5a6b7a') + re(-16, -62, 32, 20, 4, '#5fc7a5'),
  machine: re(-60, -64, 120, 64, 10, '#e07a5f') + g('translate(-28 -34)', ci(0, 0, 20, '#f2cc8f') + ci(0, 0, 7, '#a4693a')) + g('translate(20 -30)', ci(0, 0, 15, '#f2cc8f') + ci(0, 0, 5, '#a4693a')) + re(-50, -100, 20, 38, 4, '#81b29a') + li('M60-40h26', 12, '#81b29a') + li('M-40-108q-6-12 4-20M-26-106q8-10 2-22', 5, '#fff', 'opacity=".8"'),
  cart: re(-56, -52, 112, 34, 8, '#d08a4e') + ci(-32, -14, 14, '#6b4a32') + ci(32, -14, 14, '#6b4a32') + ci(-32, -14, 5, '#e6c79b') + ci(32, -14, 5, '#e6c79b') + li('M56-40l30-12', 6, '#6b4a32'),
  cookie: ci(0, -16, 16, '#d9a25f') + ci(-6, -20, 3, '#6b4226') + ci(6, -12, 3, '#6b4226') + ci(4, -23, 2.5, '#6b4226') + ci(-5, -9, 2.5, '#6b4226'), cookies: [[-24, 0], [24, 0], [0, -4], [-12, -26], [12, -26], [0, -50]].map(([x, y]) => g(`translate(${x} ${y})`, ci(0, -16, 16, '#d9a25f') + ci(-6, -20, 3, '#6b4226') + ci(6, -12, 3, '#6b4226'))).join(''),
  glider: g('translate(0 -20)', el('M-46 0L46-8L-10 12Z', '#e8644c') + el('M-46 0L46-8L-14-20Z', '#ffb38a') + li('M-46 0L46-8', 3, '#a33c2a')), brokenglider: g('translate(0 -6)', el('M-40 0L0-22L10 0Z', '#e8644c') + el('M10 0L46-14L30 4Z', '#ffb38a')),
  rock: el('M-34 0Q-42-30-14-38Q16-48 32-22Q42 0 34 0Z', '#a3a3ad') + el('M-20-28Q-6-36 6-34', 'none', 'stroke="#c9c9d2" stroke-width="5" stroke-linecap="round"'), gem: el('M-24-34L-12-50H12L24-34L0 0Z', '#6fd0e8') + el('M-12-50L0-34L12-50M-24-34H24L0 0Z', '#a6e6f5', 'opacity=".7"') + li('M-24-34H24', 2.5, '#fff'),
  ice: re(-34, -62, 68, 62, 10, '#a9dcf5', 'opacity=".9"') + re(-34, -62, 68, 20, 10, '#d6f1fd') + li('M-20-34l14-14M-14-18l26-26', 5, '#fff'),
  house: house('#f6e0b8', '#d9604c'), house2: house('#cfe6f5', '#5b7fb5'), mudhouse: g('rotate(-14)', house('#d8bc93', '#a4693a')), puddle: ov(0, -4, 62, 13, '#7cc4ee') + ov(-14, -7, 26, 5, '#b7e2f8'), mud: ov(0, -5, 74, 16, '#9a7048') + ov(-16, -9, 28, 6, '#b48a5f'),
  spade: li('M0-6V-66', 6, '#a4693a') + li('M-10-68h20', 6, '#a4693a') + el('M-13-26h26v14q-13 16-26 0z', '#9fb1c2'), stand: re(-62, -50, 124, 50, 6, '#d08a4e') + re(-62, -110, 6, 62, 2, '#8a5a35') + re(56, -110, 6, 62, 2, '#8a5a35') + el('M-72-108h144l-10 22h-124z', '#fff') + [-60, -20, 20].map(x => el(`M${x}-108h20l-1 22h-19z`, '#e8644c')).join('') + g('translate(-26 -50) scale(.8)', re(-12, -30, 24, 30, 5, '#f8d95c')) + g('translate(8 -50) scale(.8)', re(-12, -30, 24, 30, 5, '#f8d95c')) + g('translate(38 -50) scale(.8)', re(-12, -30, 24, 30, 5, '#f8d95c')),
  bottle: re(-16, -44, 32, 44, 9, '#8fd3b6') + re(-9, -60, 18, 18, 4, '#d9604c') + re(-10, -32, 20, 18, 3, '#fff'), bottle2: re(-16, -44, 32, 44, 9, '#c79be0') + re(-9, -60, 18, 18, 4, '#5b7fb5') + re(-10, -32, 20, 18, 3, '#fff'), cloudlet: ov(0, -30, 30, 14, '#c7cfda') + ci(-10, -40, 14, '#d8dfe8') + ci(12, -38, 12, '#d8dfe8'), umbrella: el('M-52-70Q0-134 52-70Q34-80 17-70Q0-82-17-70Q-34-80-52-70Z', '#e8644c') + li('M0-74V-10q0 10-10 8', 5, '#7a4f38'),
  lens: ci(0, -48, 24, '#d5f0fb', 'stroke="#c98a45" stroke-width="7" opacity=".9"') + li('M0-22V0', 9, '#a4693a'), box: re(-46, -70, 92, 70, 6, '#c79a57') + re(-46, -70, 92, 16, 6, '#a87b3e') + ci(46, -34, 5, '#2b2440'), picture: re(-44, -66, 88, 66, 5, '#fffbe8', 'stroke="#c79a57" stroke-width="5"') + g('rotate(180 0 -33) translate(0 -12) scale(.5)', li('M0 0V-44', 6, '#5fa957') + ci(0, -52, 18, '#e8644c') + ci(0, -52, 7, '#f5c84b')),
  mag: el('M-24-50V-22A24 24 0 0 0 24-22V-50H8V-22A8 8 0 0 1-8-22V-50Z', '#e2473f') + re(-24, -58, 16, 14, 2, '#dfe5ee') + re(8, -58, 16, 14, 2, '#dfe5ee'), spoon: li('M0-4V-34', 6, '#9fb1c2') + ov(0, -44, 11, 14, '#b9c8d6'),
  bricks: block('#e8a04c', -23, 0) + block('#81b29a', 23, 0), arch: el('M-90 0V-60A90 78 0 0 1 90-60V0H58V-50A58 52 0 0 0-58-50V0Z', '#c9b79a') + li('M-88-30h28M60-30h28M-76-84l24 18M76-84l-24 18M0-137v28M-42-122l12 26M42-122l-12 26', 4, '#a08c6c') + el('M-10-138h20l-4 30h-12z', '#e8644c'), stream: el('M-58 0Q0-12 58 0V40H-58Z', '#7cc4ee'), basket: re(-34, -34, 68, 34, 10, '#c79a57') + li('M-34-20h68M-20-34v34M0-34v34M20-34v34', 3, '#a87b3e') + ci(-16, -40, 12, '#e2473f') + ci(4, -44, 12, '#f0b63c') + ci(20, -38, 11, '#e2473f') + li('M-34-30Q0-96 34-30', 5, '#a87b3e'),
  map: re(-40, -56, 80, 56, 4, '#f6e6bd', 'stroke="#c79a57" stroke-width="3"') + li('M-28-14Q-10-44 4-24T28-42', 4, '#e8644c', 'stroke-dasharray="7 7"') + li('M22-48l10 10M32-48l-10 10', 4, '#e8644c'), flag: li('M0 0V-92', 6, '#8a5a35') + el('M0-92L48-78L0-60Z', '#e8644c'), log: re(-72, -40, 144, 40, 20, '#9a6a42') + ov(66, -20, 13, 19, '#d9b083') + ov(66, -20, 7, 10, '#c0905f'), nest: el('M-34-24Q0 14 34-24Z', '#a4753f') + ov(-12, -24, 9, 12, '#bfe3f7') + ov(10, -24, 9, 12, '#bfe3f7'),
  apple: ci(-7, -16, 15, '#e2473f') + ci(7, -16, 15, '#e2473f') + li('M0-28q2-10 8-12', 4, '#7a4f28') + leaf(3, -34, -20), mirror: ov(0, -56, 34, 46, '#cfeaf6', 'stroke="#c98a45" stroke-width="8"') + li('M-14-72l18-18M-10-52l26-26', 5, '#fff') + re(-22, -10, 44, 10, 4, '#a4693a'), kite: g('translate(0 -110)', el('M0-44L30 0L0 44L-30 0Z', '#e8644c') + el('M0-44L30 0H-30Z', '#f5c84b') + li('M0 44Q14 64-2 82T4 112', 3)), chess: re(-48, -14, 96, 14, 3, '#a4693a') + [0, 1, 2, 3].map(i => re(-46 + i * 23, -14, 23, 7, 0, i % 2 ? '#fff3d6' : '#6b4226')).join('') + g('translate(-20 -14)', el('M-9 0L-6-22H6L9 0Z', '#6b4226') + ci(0, -26, 8, '#6b4226')) + g('translate(22 -14)', el('M-9 0L-6-26H6L9 0Z', '#fff3d6') + ci(0, -30, 8, '#fff3d6')),
  bigbox: re(-52, -90, 104, 90, 8, '#8d6bc9') + re(-8, -90, 16, 90, 0, '#f5c84b') + re(-52, -58, 104, 14, 0, '#f5c84b') + ci(-14, -98, 13, '#f5c84b') + ci(14, -98, 13, '#f5c84b'), smallbox: re(-20, -32, 40, 32, 5, '#5fc7a5') + re(-3, -32, 6, 32, 0, '#fff') + ci(0, -34, 6, '#fff'), marble: ci(0, -13, 13, '#5b9fe0') + li('M-7-16q6-8 13-3', 4, '#fff'), bell: el('M-22-10Q-20-46 0-48Q20-46 22-10Z', '#f5c84b') + re(-26, -12, 52, 8, 4, '#d9a22e') + ci(0, -1, 6, '#a87b1e'),
  slide: li('M-50 0V-110M-26 0V-110M-50-30h24M-50-60h24M-50-88h24', 6, '#a4693a') + el('M-28-110Q20-90 34-40Q42-8 86-8V6Q30 8 18-34Q8-78-28-96Z', '#e8644c'), brush: li('M-24-4H26', 8, '#5b9fe0') + re(-26, -18, 22, 12, 3, '#fff', 'stroke="#c9d6e2" stroke-width="2"'), drum: ov(0, -42, 34, 12, '#fff6df') + el('M-34-42V-10Q0 8 34-10V-42Q0-24-34-42Z', '#e8644c') + li('M-34-36l17 26 17-20 17 20 17-26', 3, '#ffe08a'), bean: li('M0 0Q-26-40 0-80T0-160T0-240T0-330', 11, '#5fa957') + leaf(-10, -46, 200) + leaf(8, -90, -20) + leaf(-8, -140, 195) + leaf(8, -190, -25) + leaf(-8, -240, 200) + leaf(6, -290, -20), star: el('M0-46L12-20L40-17L19 2L25 30L0 15L-25 30L-19 2L-40-17L-12-20Z', '#ffd84d')
};

/* ---------- places ---------- */
const hill = (a, b) => el('M0 300Q180 240 420 290T800 262V450H0Z', a) + el('M0 352Q240 322 470 350T800 338V450H0Z', b);
const puff = (x, y, s, o = .8) => g(`translate(${x} ${y}) scale(${s})`, `<g class="drift" opacity="${o}">${ci(-26, 0, 18, '#fff')}${ci(0, -10, 25, '#fff')}${ci(28, 0, 18, '#fff')}${re(-44, -4, 90, 22, 11, '#fff')}</g>`);
const dais = (x, y) => ci(x, y, 7, '#fff') + ci(x, y, 3, '#f5c84b');
const sky = (id, a, b) => `<defs><linearGradient id="k${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${re(0, 0, 800, 450, 0, `url(#k${id})`)}`;
const fence = Array.from({ length: 17 }, (_, i) => el(`M${i * 50 - 4} 300V218l19-16 19 16v82z`, i % 2 ? '#c99c6b' : '#d4aa7a')).join('') + re(0, 236, 800, 10, 0, '#b58656');
const places = {
  patch: sky('a', '#8fd0f5', '#e8f7ff') + ci(690, 76, 40, '#ffe08a') + puff(150, 86, 1) + puff(460, 58, .7) + hill('#a8dc93', '#7cc26c') + [[60, 400], [150, 425], [330, 418], [520, 430], [640, 408], [750, 428]].map(p => dais(...p)).join(''),
  fence: sky('b', '#9ad6f2', '#f2faf0') + puff(260, 70, .9) + puff(620, 96, .7) + fence + el('M0 292Q400 262 800 292V450H0Z', '#8ccf7e') + el('M0 352Q300 330 800 348V450H0Z', '#74bb66') + dais(90, 410) + dais(420, 426) + dais(700, 412),
  pond: sky('c', '#a5dcf2', '#eefaf3') + puff(580, 74, .9) + hill('#9fd49a', '#7fc177') + ov(400, 424, 330, 40, '#6cbbe6') + ov(340, 416, 170, 14, '#9ad7f3') + ov(560, 432, 34, 9, '#5fa957') + ov(230, 436, 28, 8, '#5fa957'),
  night: sky('d', '#1d2450', '#4a4f8f') + ci(660, 84, 38, '#fff3c4') + ci(676, 74, 34, '#2b3163') + [[80, 60], [190, 110], [300, 50], [420, 96], [520, 40], [740, 170], [130, 180]].map(([x, y], i) => `<g class="twk" style="animation-delay:${i * .4}s">${ci(x, y, 3, '#fff')}</g>`).join('') + hill('#33506b', '#274257'),
  shop: re(0, 0, 800, 450, 0, '#f3c766') + Array.from({ length: 48 }, (_, i) => { const r = Math.floor(i / 8), x = (i % 8) * 110 + (r % 2) * 55, y = r * 64 + 10; return `<path d="M${x} ${y - 36}l32 18v36l-32 18-32-18v-36z" fill="${(i * 7) % 5 ? '#f7d482' : '#eebb4f'}" stroke="#e0a83c" stroke-width="4"/>`; }).join('') + re(0, 352, 800, 98, 0, '#b97d43') + re(0, 352, 800, 10, 0, '#9a6534'),
  tunnel: re(0, 0, 800, 450, 0, '#6f4a33') + [[70, 60], [240, 30], [520, 56], [710, 110], [640, 26], [120, 150]].map(([x, y]) => ov(x, y, 26, 16, '#5d3c28')).join('') + el('M0 170Q400 70 800 170V450H0Z', '#8f6546') + el('M0 220Q400 130 800 220V450H0Z', '#a37a57') + re(0, 356, 800, 94, 0, '#7a543a') + ci(120, 216, 60, '#ffe9a8', 'opacity=".25"') + ci(120, 216, 14, '#ffe08a') + ci(660, 210, 60, '#ffe9a8', 'opacity=".25"') + ci(660, 210, 14, '#ffe08a'),
  home: re(0, 0, 800, 450, 0, '#cfe3bd') + el('M0 0H800V120Q600 170 400 120T0 130Z', '#8dbb74') + re(80, 170, 170, 14, 4, '#a4693a') + [[96, '#e8644c', 44], [116, '#5b7fb5', 52], [138, '#f5c84b', 40], [156, '#81b29a', 50], [178, '#8d6bc9', 46]].map(([x, c, h]) => re(x, 170 - h, 16, h, 2, c)).join('') + ci(640, 190, 58, '#bfe3f7', 'stroke="#a4693a" stroke-width="12"') + li('M640 134v112M584 190h112', 7, '#a4693a') + re(0, 350, 800, 100, 0, '#c99c6b') + ov(400, 398, 230, 30, '#e07a5f', 'opacity=".75"'),
  sky: sky('e', '#6db8ec', '#d9f1fd') + puff(120, 110, 1.3) + puff(640, 80, 1.1) + puff(420, 200, .8, .6) + puff(230, 300, 1, .6) + puff(700, 280, 1.2, .7) + el('M0 392Q200 366 420 386T800 380V450H0Z', '#8ccf7e'),
  snow: sky('f', '#b9d7ee', '#f1f8fd') + hill('#e4eff7', '#fbfdff') + Array.from({ length: 22 }, (_, i) => `<g class="flake" style="animation-delay:${-(i * .53)}s;animation-duration:${5 + i % 4}s">${ci((i * 137) % 800, 0, 3 + i % 3, '#fff')}</g>`).join('')
};

let uid = 0;
const place = n => { uid++; return places[n].replace(/id="k(\w)"/g, `id="k$1${uid}"`).replace(/url\(#k(\w)\)/g, `url(#k$1${uid})`); };   // each picture needs its own colour ids
const size = p => (p.s || 1) * (cast[p.n] ? 1.18 : 1);

/* ---------- sound effects, made on the spot ---------- */
let AC = null;
function sfx(kind) {
  if (K.mute) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const t = AC.currentTime, out = AC.createGain(); out.gain.value = .16; out.connect(AC.destination);
    const tone = (f0, f1, at, d, type = 'sine', v = 1) => { const o = AC.createOscillator(), a = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + d); a.gain.setValueAtTime(v, t + at); a.gain.exponentialRampToValueAtTime(.001, t + at + d); o.connect(a); a.connect(out); o.start(t + at); o.stop(t + at + d); };
    if (kind === 'hop') tone(260, 620, 0, .2); else if (kind === 'squash' || kind === 'fall') { tone(700, 90, 0, .4, 'triangle'); tone(120, 60, .4, .18, 'square', .5); }
    else if (kind === 'spin') { tone(300, 900, 0, .3); tone(900, 300, .3, .3); } else if (kind === 'shake') { for (let i = 0; i < 4; i++) tone(190, 150, i * .09, .08, 'triangle'); }
    else if (kind === 'zoom') tone(240, 1500, 0, .28, 'sawtooth', .3); else if (kind === 'pop') tone(420, 980, 0, .1); else if (kind === 'grow') [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i * .1, .22)); else if (kind === 'theme') [392, 523, 659, 523, 784].forEach((f, i) => tone(f, f, i * .16, .26, 'triangle'));
  } catch {}
}

/* ---------- player ---------- */
const GROUND = 384, NAMES = { pip: 'Pip', mo: 'Mo', dot: 'Dot', bumble: 'Bumble', wiggs: 'Wiggs', grum: 'Grum', eerah: 'Eerah' };
const ACTS = ['hop', 'shake', 'spin', 'squash', 'fall', 'grow', 'shrink', 'dance'], MOODS = ['plain', 'happy', 'joy', 'sad', 'cross', 'scared', 'wow', 'sleepy', 'dizzy'];
const K = { eps: [], aud: {}, ep: null, i: -1, run: 0, paused: false, mute: false, on: new Map(), timers: new Set() };
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VO = new Audio(); VO.preload = 'auto'; VO.setAttribute('playsinline', '');
const kindOf = n => n.replace(/\d+$/, '') in cast ? 'cast' : 'thing', baseOf = n => things[n] ? n : n.replace(/\d+$/, '');
function draw(n, mood) { return cast[n] ? cast[n].art(mood || 'happy') : things[baseOf(n)] || ''; }
function put(layer, n, x, y, o = {}) {
  const c = cast[n], e = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  e.setAttribute('class', 'ac' + (c ? ' who' : '')); const a = { e, x, y: y ?? GROUND + (c ? c.y : 0), s: size({ n, s: o.s }), flip: !!o.flip, mood: o.mood };
  e.innerHTML = `<g class="sc"><g class="an"><g class="${c && c.float ? 'bob' : 'still'}" style="animation-delay:-${(n.length * .7) % 3}s"><g class="art">${draw(n, o.mood)}</g></g></g></g>`;
  layer.appendChild(e); K.on.set(n, a); pose(a, 0); return a;
}
function pose(a, sec) { a.e.style.transition = sec ? `transform ${sec}s ${sec < .6 ? 'cubic-bezier(.3,0,.2,1)' : 'ease-in-out'}` : 'none'; a.e.style.transform = `translate(${a.x}px,${a.y}px)`; a.e.firstChild.style.transform = `scale(${a.flip ? -a.s : a.s},${a.s})`; }
function scene(s) {
  K.on.clear(); const v = $('#kStage'); v.innerHTML = `<g>${place(s.bg)}</g><g class="layer"></g>`; const L = v.querySelector('.layer');
  for (const p of s.put) put(L, p.n, p.x, p.y, p);
}
function cue(c) {
  let a = K.on.get(c.n); const L = $('#kStage .layer');
  if (c.add) { if (a) a.e.remove(); put(L, c.n, c.x, c.y, c).e.classList.add('in'); sfx('pop'); return; }
  if (!a) return;
  if (c.del) { a.e.remove(); K.on.delete(c.n); sfx('pop'); return; }
  if (c.mood) { a.mood = c.mood; a.e.querySelector('.art').innerHTML = draw(c.n, c.mood); }
  if (c.go != null || c.up != null) { const far = c.go != null ? c.go : a.x; if (cast[c.n] && far !== a.x && c.n !== 'wiggs') a.flip = far < a.x; else if (cast[c.n] && far !== a.x) a.flip = far < a.x; a.x = far; if (c.up != null) a.y = c.up; const d = c.fast ? .42 : 1.1; pose(a, d); if (c.fast) sfx('zoom'); }
  if (c.face) { a.flip = c.face === 'left'; pose(a, 0); }
  if (c.act) { const n = a.e.querySelector('.an'); n.setAttribute('class', 'an'); void n.getBoundingClientRect(); n.setAttribute('class', 'an a-' + c.act); if (c.act === 'grow' || c.act === 'shrink') { a.s *= c.act === 'grow' ? 1.25 : .7; pose(a, 0); a.e.firstChild.style.transition = 'transform .6s cubic-bezier(.3,1.6,.5,1)'; } sfx(c.act === 'dance' ? 'theme' : c.act); }
}
const later = (f, ms) => { const o = { f, left: ms, at: performance.now() }; o.id = setTimeout(() => { K.timers.delete(o); f(); }, ms); K.timers.add(o); };
function clearAll() { K.timers.forEach(o => clearTimeout(o.id)); K.timers.clear(); VO.onended = VO.onerror = null; try { VO.pause(); } catch {} if (window.speechSynthesis) speechSynthesis.cancel(); }
function speak(ln, i, done) {
  const a = K.aud[K.ep.id + ':' + i], run = K.run; let over = false; const fin = () => { if (!over && run === K.run) { over = true; done(); } };
  const read = Math.max(1600, ln.t.split(/\s+/).length * 330 + 500);
  if (K.mute) { later(fin, a ? a[1] * 1000 + 200 : read); return; }
  const tts = () => { if (over || run !== K.run) return; const S = window.speechSynthesis; if (!S) { later(fin, read); return; } const u = new SpeechSynthesisUtterance(ln.t); u.lang = 'en-GB'; u.pitch = { pip: 1.7, dot: 1.5, wiggs: 1.2, mo: .7, grum: .4, bumble: .8 }[ln.w] || 1; u.rate = .95; u.onend = fin; S.speak(u); later(fin, read * 2.2); };
  if (!a) { tts(); return; }
  VO.onended = fin; VO.onerror = tts; VO.src = K.src ? K.src(a[0]) : 'data/kids/audio/' + a[0]; const p = VO.play(); if (p) p.catch(e => { if (e.name !== 'AbortError') tts(); });
  later(fin, a[1] * 1000 + 6000);
}
function talk(w, on) { document.querySelectorAll('#kStage .talk').forEach(x => x.classList.remove('talk')); const a = K.on.get(w); if (on && a) a.e.classList.add('talk'); }
function line(i) {
  clearAll(); K.run++; const E = K.ep, ln = E.lines[i]; K.i = i; if (!ln) { ending(); return; }
  $('#kBar').style.width = (i / E.lines.length * 100) + '%';
  if (ln.scene) scene(ln.scene);
  (ln.cues || []).forEach((c, k) => later(() => cue(c), (ln.scene ? 350 : 60) + k * (ln.w === '*' ? 420 : 260)));
  const next = () => { talk('', false); later(() => line(i + 1), ln.ask ? 2600 : 420); if (ln.ask) $('#kCap').classList.add('ask'); };
  $('#kCap').classList.remove('ask');
  if (ln.w === '*') { $('#kCap').innerHTML = `<i>${esc(ln.t || '')}</i>`; later(next, 1100 + (ln.cues || []).length * 420); return; }
  $('#kCap').innerHTML = `<b class="c-${ln.w}">${NAMES[ln.w]}</b> ${esc(ln.t)}`;
  later(() => { talk(ln.w, true); speak(ln, i, next); }, ln.scene ? 500 : 120);
}
function pause(p) {
  if (!K.ep || K.i < 0 || K.i >= K.ep.lines.length) return; K.paused = p; const now = performance.now();
  $('#kids').classList.toggle('kpaused', p); $('#kPlay').innerHTML = p ? ICON.play : ICON.pause; $('#kPlay').setAttribute('aria-label', p ? 'Play' : 'Pause');
  if (p) { K.timers.forEach(o => { clearTimeout(o.id); o.left -= now - o.at; }); VO.pause(); if (window.speechSynthesis) speechSynthesis.pause(); }
  else { K.timers.forEach(o => { o.at = now; o.id = setTimeout(() => { K.timers.delete(o); o.f(); }, Math.max(0, o.left)); }); if (VO.onended && VO.src && !VO.ended && !K.mute) VO.play().catch(() => {}); if (window.speechSynthesis) speechSynthesis.resume(); }
}
const ICON = { play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>', pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>', back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>', again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5"/></svg>' };
function play(id) {
  const E = K.eps.find(x => x.id === id); if (!E) return; K.ep = E; K.paused = false;
  $('#kids').className = 'kplaying'; $('#kPlay').innerHTML = ICON.pause; $('#kEnd').hidden = true; $('#kTitle').textContent = E.title; sfx('theme');
  try { VO.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; const p = VO.play(); if (p) p.catch(() => {}); } catch {}   // inside the tap: lets iPhones play the voices that follow
  VO.muted = K.mute; line(0);
}
const seen = () => (K.store ? K.store.get('underline.kids', []) : []);
function ending() {
  clearAll(); talk('', false); $('#kBar').style.width = '100%'; $('#kCap').innerHTML = ''; sfx('grow');
  if (K.store && !seen().includes(K.ep.id)) K.store.set('underline.kids', [...seen(), K.ep.id]);
  const n = K.eps[(K.eps.indexOf(K.ep) + 1) % K.eps.length];
  $('#kEnd').innerHTML = `<h3>The end!</h3><p><b>Talk about it:</b> ${esc(K.ep.talk)}</p><div><button data-kplay="${K.ep.id}">Again</button><button class="kgo" data-kplay="${n.id}">Next: ${esc(n.title)}</button></div>`; $('#kEnd').hidden = false;
}
function stop() { K.run++; clearAll(); K.ep = null; K.i = -1; }

/* ---------- the page ---------- */
const thumb = E => { const s = E.lines[0].scene, two = s.put; return `<svg viewBox="0 0 800 450" aria-hidden="true">${place(s.bg)}${two.map(p => `<g transform="translate(${p.x} ${p.y ?? GROUND + (cast[p.n] ? cast[p.n].y : 0)}) scale(${(p.flip ? -1 : 1) * size(p)} ${size(p)})">${draw(p.n, p.mood)}</g>`).join('')}</svg>`; };
function shelf() {
  stop(); const done = new Set(seen()), groups = new Map(); for (const e of K.eps) { if (!groups.has(e.lib)) groups.set(e.lib, []); groups.get(e.lib).push(e); }
  $('#kids').className = '';
  $('#kShelf').innerHTML = [...groups].map(([l, es]) => `<h3>${esc(K.names[l] || l)}</h3><div class="kgrid">${es.map(e => `<button class="kt" data-kplay="${e.id}">${thumb(e)}<b>${esc(e.title)}${done.has(e.id) ? ' <i aria-label="Watched">★</i>' : ''}</b><small>${esc(e.idea)}</small></button>`).join('')}</div>`).join('') + '<p class="kfoot">Pip &amp; Mo. Original stories for ages 3 to 7, best watched with a grown-up.</p>';
}
function shell() {
  if ($('#kids')) return; const d = document.createElement('div'); d.id = 'kids'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Eerah Kids');
  d.innerHTML = `<style>${CSS}</style><header><button id="kExit" aria-label="Leave Kids: press and hold"><i></i><span>Hold to leave</span></button><h2>Kids</h2><button id="kMute" aria-pressed="false">Sound on</button></header>
  <div id="kShelf"></div>
  <div id="kPlayer"><div class="kbox"><svg id="kStage" viewBox="0 0 800 450" role="img" aria-label="Cartoon"></svg><div class="kbar"><i id="kBar"></i></div><div id="kEnd" hidden></div></div><h3 id="kTitle"></h3><p id="kCap" aria-live="polite"></p><nav><button id="kBack" aria-label="All cartoons">${ICON.back}</button><button id="kPlay" aria-label="Pause">${ICON.pause}</button><button id="kAgain" aria-label="Start again">${ICON.again}</button></nav></div>`;
  document.body.appendChild(d);
  d.addEventListener('click', e => { const b = e.target.closest('[data-kplay]'); if (b) play(b.dataset.kplay); else if (e.target.closest('#kStage')) pause(!K.paused); });
  $('#kBack').onclick = () => { const id = K.ep && K.ep.id; shelf(); const b = id && $(`#kShelf [data-kplay="${id}"]`); if (b) b.scrollIntoView({ block: 'center' }); }; $('#kPlay').onclick = () => pause(!K.paused); $('#kAgain').onclick = () => K.ep && play(K.ep.id);
  $('#kMute').onclick = () => { K.mute = !K.mute; VO.muted = K.mute; $('#kMute').textContent = K.mute ? 'Sound off' : 'Sound on'; $('#kMute').setAttribute('aria-pressed', String(K.mute)); };
  const x = $('#kExit'); let h = 0; const down = e => { if (e.type === 'keydown' && !['Enter', ' '].includes(e.key)) return; e.preventDefault(); if (h) return; x.classList.add('hold'); h = setTimeout(() => { up(); close(); }, 1100); }, up = () => { clearTimeout(h); h = 0; x.classList.remove('hold'); };
  x.addEventListener('pointerdown', down); x.addEventListener('keydown', down); ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach(n => x.addEventListener(n, up)); x.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden && !d.hidden && K.ep && !K.paused) pause(true); });
  document.addEventListener('keydown', e => { if (d.hidden) return; e.stopImmediatePropagation(); if (e.key === ' ' && K.ep && !/BUTTON/.test(e.target.tagName)) { e.preventDefault(); pause(!K.paused); } }, true);
}
function close() { stop(); $('#kids').hidden = true; if (K.onclose) K.onclose(); }
async function open(o) {
  shell(); K.store = o.store; K.names = o.names; K.src = o.src; K.onclose = o.onclose;
  if (!K.eps.length) { const [e, a] = await Promise.all([o.getJSON('data/kids/episodes.json'), o.getJSON('data/kids/audio.json').catch(() => ({}))]); K.eps = e; K.aud = a || {}; }
  shelf(); $('#kids').hidden = false; $('#kShelf').scrollTop = 0;
}
const CSS = `
#kids{position:fixed;inset:0;z-index:45;background:#dff1fb;color:${INK};font-family:Fredoka,Nunito,Manrope,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center}#kids[hidden]{display:none}#kids *{box-sizing:border-box}
#kids header{width:100%;max-width:900px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px}#kids h2{margin:0;font-size:26px;font-weight:600}
#kids button{font:600 16px/1.2 Fredoka,Nunito,Manrope,system-ui,sans-serif;color:${INK};border:0;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}#kids button:focus-visible{outline:4px solid #e8644c;outline-offset:2px}
#kids header button{position:relative;overflow:hidden;min-height:44px;padding:0 14px;border-radius:99px;background:#fff;font-size:14px;min-width:116px}#kExit i{position:absolute;inset:0;background:#ffd98a;transform:scaleX(0);transform-origin:left}#kExit.hold i{transform:none;transition:transform 1.1s linear}#kExit span{position:relative}
#kShelf{flex:1;width:100%;max-width:900px;overflow-y:auto;padding:4px 14px calc(24px + env(safe-area-inset-bottom,0px));-webkit-overflow-scrolling:touch}#kShelf h3{margin:18px 4px 10px;font-size:20px;font-weight:600}
.kgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:12px}#kids .kt{background:#fff;border-radius:20px;padding:0 0 12px;text-align:left;overflow:hidden;display:flex;flex-direction:column}.kt svg{display:block;width:100%;height:auto;margin-bottom:10px}.kt b{padding:0 12px;font-size:17px;font-weight:600}.kt b i{color:#d98a00;font-style:normal}.kt small{padding:4px 12px 0;font:500 14px/1.35 Nunito,Manrope,system-ui,sans-serif;color:#554e6e}
.kfoot{text-align:center;color:#554e6e;font:500 14px/1.4 Nunito,Manrope,system-ui,sans-serif;margin:24px 0 0}
#kPlayer{display:none;flex:1;width:100%;max-width:900px;flex-direction:column;align-items:center;justify-content:center;padding:0 0 calc(18px + env(safe-area-inset-bottom,0px))}.kplaying #kPlayer{display:flex}.kplaying #kShelf{display:none!important}
.kbox{position:relative;width:min(100%,calc((100dvh - 250px)*16/9));aspect-ratio:16/9;overflow:hidden;background:#fff}@media(min-width:700px){.kbox{border-radius:24px}}#kStage{width:100%;height:100%;display:block;cursor:pointer}.kbar{position:absolute;left:0;right:0;bottom:0;height:6px;background:#ffffff80}.kbar i{display:block;height:100%;width:0;background:#e8644c;transition:width .4s}
#kTitle{margin:14px 16px 0;font-size:16px;font-weight:600;color:#554e6e}#kCap{min-height:5.2em;max-width:30em;margin:6px 18px 0;font-size:21px;line-height:1.3;text-align:center;font-weight:500}#kCap b{display:block;font-size:16px;font-weight:600}#kCap i{color:#554e6e}#kCap.ask{animation:kask .6s ease 2}@keyframes kask{50%{transform:scale(1.05)}}
.c-pip{color:#1f6fb0}.c-mo{color:#3c7424}.c-dot{color:#b52a24}.c-bumble{color:#8a5a00}.c-wiggs{color:#b03a55}.c-grum{color:#565b78}.c-eerah{color:#0f6b4c}
#kPlayer nav{display:flex;gap:18px;margin-top:8px}#kPlayer nav button{width:64px;height:64px;border-radius:50%;background:#fff;display:grid;place-items:center;padding:0}#kPlayer nav svg{width:28px;height:28px}#kids #kPlay{background:#e8644c;color:#fff}
#kEnd{position:absolute;inset:0;background:#fffaf0f2;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:12px 18px;gap:8px}#kEnd[hidden]{display:none}#kEnd h3{margin:0;font-size:26px;font-weight:600}#kEnd p{margin:0;font-size:16px;line-height:1.3;max-width:28em}#kEnd div{display:flex;gap:10px;margin-top:4px}#kEnd button{min-height:46px;padding:6px 16px;border-radius:99px;background:#dff1fb}#kEnd .kgo{background:#e8644c;color:#fff}
@media(orientation:landscape) and (max-height:520px){#kids.kplaying header,#kids.kplaying #kTitle{display:none}.kplaying .kbox{width:min(100%,calc((100dvh - 74px)*16/9))}#kids.kplaying #kPlayer{padding:0;justify-content:flex-start}#kids.kplaying #kCap{min-height:0;font-size:17px;margin-top:4px;max-width:calc(100% - 210px)}#kids.kplaying #kCap b{display:inline}#kids.kplaying nav{position:fixed;right:10px;bottom:8px;gap:8px;margin:0}#kids.kplaying nav button{width:52px;height:52px}}
#kStage .ac,#kStage .sc{will-change:transform}.mopen{opacity:0}.talk .mopen{animation:kt .26s steps(1) infinite}.talk .mshut{animation:kt .26s steps(1) infinite reverse}@keyframes kt{0%,49%{opacity:0}50%,100%{opacity:1}}.talk .an:not([class*=a-]){animation:ktalk .5s ease-in-out infinite alternate}@keyframes ktalk{to{transform:rotate(1.6deg) scaleY(1.03)}}
.blink{animation:kbl 4.2s infinite}@keyframes kbl{0%,94%,100%{transform:none}}.bob{animation:kbob 2.6s ease-in-out infinite alternate}@keyframes kbob{to{transform:translateY(-10px)}}.wing{animation:kwing .16s linear infinite alternate;transform-origin:-6px -80px}@keyframes kwing{to{transform:scaleY(.72)}}.tear{animation:ktear 1.5s ease-in infinite}@keyframes ktear{70%{opacity:1}100%{transform:translateY(26px);opacity:0}}.spark{animation:kspark .7s steps(1) infinite}@keyframes kspark{50%{opacity:0}}.twk{animation:kspark2 2.4s ease-in-out infinite alternate}@keyframes kspark2{to{opacity:.25}}.drift{animation:kdrift 14s ease-in-out infinite alternate}@keyframes kdrift{to{transform:translateX(40px)}}.flake{animation:kfall 6s linear infinite}@keyframes kfall{from{transform:translateY(-10px)}to{transform:translate(24px,460px)}}
.in .an{animation:kin .4s cubic-bezier(.3,1.6,.5,1)}@keyframes kin{from{transform:scale(0)}}
.a-hop{animation:khop .55s ease}@keyframes khop{20%{transform:scale(1.12,.84)}55%{transform:translateY(-70px) scale(.94,1.08)}88%{transform:scale(1.1,.88)}}.a-shake{animation:kshake .5s linear}@keyframes kshake{20%,60%{transform:translateX(-10px) rotate(-4deg)}40%,80%{transform:translateX(10px) rotate(4deg)}}.a-spin{animation:kspin .75s ease-in-out}@keyframes kspin{to{transform:translateY(0) rotate(720deg)}}.a-squash{animation:ksq 1.1s cubic-bezier(.3,0,.3,1)}@keyframes ksq{25%,55%{transform:scale(1.55,.22)}75%{transform:scale(.8,1.3)}90%{transform:scale(1.08,.94)}}.a-fall{animation:kfl 1.3s ease}@keyframes kfl{25%,65%{transform:rotate(96deg)}85%{transform:rotate(-8deg)}}.a-dance{animation:kdance .5s ease-in-out 3 alternate}@keyframes kdance{from{transform:rotate(-9deg)}50%{transform:translateY(-18px)}to{transform:rotate(9deg)}}
.kpaused #kStage *{animation-play-state:paused!important}@media(prefers-reduced-motion:reduce){#kStage .bob,#kStage .drift,#kStage .flake,#kStage .a-spin,#kStage .a-shake,.talk .an{animation:none!important}}`;
window.EerahKids = { open, art: { cast: Object.keys(cast), things: Object.keys(things), places: Object.keys(places), ACTS, MOODS } };
})();
