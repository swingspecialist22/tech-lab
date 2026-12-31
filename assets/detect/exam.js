/* AI 탐정 사무소: 배운 AI를 시험하는 장면(① ②가 함께 씀). 사진을 한 장씩 보고 답하고, 틀리면 떠올린 사진을 보여 준다 */
import { clamp, ease, pill, box, line, fill, tx, guess, bot, talkBox, photo, small } from './art.js';
/* tests: 물을 사진, list: 배운 사진, name(k): 이름 */
export function start(tests, list) { return { t: 0, n: 0, end: false, r: tests.map(q => { const a = guess(list, q); return { q, a, ok: a.n === q.k }; }) }; }
const LONG = r => (r.ok ? 1.35 : 3);
export function tick(e, dt) { if (e.end) return false; e.t += dt; if (e.t >= LONG(e.r[e.n])) { e.t = 0; e.n++; if (e.n >= e.r.length) { e.n = e.r.length; return e.end = true; } } return false; }
export function skip(e) { if (!e.end && e.t > .3) e.t = 99; }
export const score = e => e.r.filter(r => r.ok).length;
export function strip(g, e, face, n = e.r.length, y = 446, cx = 350, span = 660) { const w = Math.min(82, span / e.r.length - 8), x0 = cx - (e.r.length - 1) * (w + 8) / 2; e.r.forEach((r, i) => { const x = x0 + i * (w + 8); if (i < n) photo(g, x, y, w, w * .86, q => face(q, r.q), { ok: r.ok, m: 11 }); else { fill(g, box(x - w / 2, y - w * .43, w, w * .86, 7), 'rgba(255,255,255,.5)', '#b9b4a6', 2); tx(g, '?', x, y, 24, '#a49d8c'); } }); }
export function draw(g, e, T, face, name, color) {
  const i = Math.min(e.n, e.r.length - 1), r = e.r[i], t = e.end ? 9 : e.t, said = t > .55, no = said && !r.ok, lite = small(g);
  g.fillStyle = '#f3ecdc'; g.fillRect(-600, -10, 1900, 530); g.fillStyle = '#e3d6bd'; g.fillRect(-600, 384, 1900, 160);
  bot(g, 98, 372, 1.45, { t: T, mood: said ? (r.ok ? 'ok' : 'no') : 'think' });
  const X = no ? 318 : 380, k = ease(clamp(t / .3, 0, 1)); photo(g, X, 196 - (1 - k) * 40, 300, 240, q => face(q, r.q), { ok: said ? r.ok : null, m: 22 });
  if (said) talkBox(g, r.a.n ? `${name(r.a.n)}!` : '모르겠어요', 104, 128, 98, 186, 25, r.ok ? '#15803d' : '#b91c1c');
  if (no && r.a.by) { const a = clamp((t - .7) / .4, 0, 1); g.globalAlpha = a; line(g, [[474, 190], [512, 190]], '#b91c1c', 5); line(g, [[502, 180], [513, 190], [502, 200]], '#b91c1c', 5); photo(g, 602, 196, 160, 136, q => face(q, r.a.by), { tag: name(r.a.by.n), c: color(r.a.by.n), z: 17 }); pill(g, lite ? '떠올린 사진' : '이 사진을 떠올렸어요', 596, 98, '#b91c1c', 18); g.globalAlpha = 1; }
  strip(g, e, face, e.end ? e.r.length : e.n);
}
