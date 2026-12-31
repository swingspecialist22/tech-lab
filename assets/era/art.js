/* 기술 실습실 · 건설 › 시간 여행 건축가 (네 게임이 함께 쓰는 그림). 좌표 700×504. 시대마다 하늘과 언덕, 일꾼 모자가 다르다 */
import { TAU, P2, box, line, dot, fill, poly, tx, pill, INK, small } from '../med/kit.js';
import { dummy } from '../taxi/art.js';
export { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, rnd, pickOne, shuffle, choice, small, star } from '../med/kit.js';
export { dummy, mark, rain } from '../taxi/art.js';

/* ---------- 배경. gy: 땅이 시작하는 높이 ---------- */
const SKY = { rome: ['#bfe3f2', '#fdf0d5'], silla: ['#cfe6ee', '#fbeedd'], mid: ['#cfd6f0', '#fbe9e2'], now: ['#bfe0f5', '#eef7fb'] }, LAND = { rome: ['#c9d08a', '#a3ad5f'], silla: ['#a9c795', '#7fa56d'], mid: ['#b3cd94', '#86a867'], now: ['#c9d3d8', '#9fabb2'] };
const hill = (g, y, a, k, c, o = 0) => fill(g, P2(p => { p.moveTo(-600, 700); for (let x = -600; x <= 1300; x += 20) p.lineTo(x, y - Math.sin(x * k + o) * a - Math.sin(x * k * 2.3 + o * 2) * a * .35); p.lineTo(1300, 700); p.closePath(); }), c);
const cloud = (g, x, y, s) => { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); for (const [a, b, r] of [[0, 0, 20], [24, -8, 26], [52, 0, 20], [26, 6, 22]]) { g.moveTo(x + a * s + r * s, y + b * s); g.arc(x + a * s, y + b * s, r * s, 0, TAU); } g.fill(); };
export function sky(g, era, T = 0, gy = 420) {
  const c = g.createLinearGradient(0, 0, 0, gy); c.addColorStop(0, SKY[era][0]); c.addColorStop(1, SKY[era][1]); g.fillStyle = c; g.fillRect(-600, -200, 1900, gy + 220);
  for (let i = 0; i < 4; i++) cloud(g, ((i * 310 + T * 5) % 1500) - 420, 46 + i * 37 % 70, .8 + i % 2 * .3);
  if (era === 'rome') { hill(g, gy - 46, 26, .007, '#dcd9a4'); hill(g, gy - 18, 16, .011, '#c4c985', 2); for (const x of [-60, 34, 668, 742]) cypress(g, x, gy + 2, 1); }
  if (era === 'silla') { hill(g, gy - 92, 44, .006, '#a9c4cd'); hill(g, gy - 46, 34, .009, '#8fb5a4', 1.4); for (const x of [-40, 40, 664, 730]) pine(g, x, gy + 2, 1); }
  if (era === 'mid') { hill(g, gy - 30, 22, .008, '#c3d3b4', 1); for (const [x, h, q] of [[-70, 52, '#c9694f'], [4, 66, '#b45a48'], [66, 46, '#cf7b58'], [628, 58, '#b45a48'], [694, 48, '#c9694f'], [760, 66, '#cf7b58']]) cot(g, x, gy + 2, h, q); }
  if (era === 'now') { for (let i = 0; i < 26; i++) { const x = -560 + i * 72, h = 60 + (i * 53) % 110; fill(g, box(x, gy - h, 54, h + 10, 4), i % 2 ? '#c4d6e2' : '#b4cad9'); g.fillStyle = 'rgba(255,255,255,.5)'; for (let y = gy - h + 10; y < gy - 8; y += 15) g.fillRect(x + 8, y, 38, 5); } }
  fill(g, box(-600, gy, 1900, 420, 0), LAND[era][0]); line(g, [[-600, gy], [1300, gy]], LAND[era][1], 4);
}
const cypress = (g, x, y, s) => { line(g, [[x, y], [x, y - 12 * s]], '#7a5a36', 5 * s); fill(g, P2(p => { p.moveTo(x, y - 78 * s); p.quadraticCurveTo(x + 17 * s, y - 30 * s, x + 9 * s, y - 8 * s); p.lineTo(x - 9 * s, y - 8 * s); p.quadraticCurveTo(x - 17 * s, y - 30 * s, x, y - 78 * s); }), '#6f8f4e', '#4f6b35', 2); };
const pine = (g, x, y, s) => { line(g, [[x, y], [x + 5, y - 26 * s], [x - 2, y - 52 * s]], '#7d5136', 6 * s); for (const [a, b, w] of [[-10, -40, 24], [14, -50, 22], [-2, -64, 26]]) { g.beginPath(); g.ellipse(x + a * s, y + b * s, w * s, 11 * s, 0, 0, TAU); g.fillStyle = '#5b8a63'; g.fill(); g.strokeStyle = '#3f6a48'; g.lineWidth = 2; g.stroke(); } };
const cot = (g, x, y, h, c) => { fill(g, box(x - 24, y - h * .55, 48, h * .55, 2), '#f4e6cf', '#a88a66', 2); fill(g, poly([[x - 31, y - h * .5], [x, y - h], [x + 31, y - h * .5]]), c, '#7d3f2e', 2); fill(g, box(x - 7, y - 18, 14, 18, 3), '#8a6242'); };

/* ---------- 일꾼(발이 x, y). era에 따라 모자가 다르다 ---------- */
const COAT = { rome: '#d9675a', silla: '#4b86c9', mid: '#4f9a6b', now: '#f08a24' };
export function crew(g, x, y, s = 1, era = 'now', o = {}) {
  dummy(g, x, y, s, { c: COAT[era], ...o }); g.save(); g.translate(x, y); g.scale(s, s);
  if (era === 'now') { fill(g, P2(p => { p.arc(0, -84, 20, Math.PI, 0); p.closePath(); }), '#ffd23c', '#8a6a00', 2.4); line(g, [[-25, -84], [25, -84]], '#8a6a00', 6); line(g, [[-24, -84], [24, -84]], '#ffd23c', 3); }
  if (era === 'rome') for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * .36; g.save(); g.translate(Math.cos(a) * 21, -78 + Math.sin(a) * 20); g.rotate(a + Math.PI / 2 + Math.sign(i) * .9); g.beginPath(); g.ellipse(0, 0, 4, 8, 0, 0, TAU); g.fillStyle = '#5d9a4d'; g.fill(); g.strokeStyle = '#3b6b32'; g.lineWidth = 1.5; g.stroke(); g.restore(); }
  if (era === 'silla') { dot(g, 0, -104, 7, '#2c2a2e'); line(g, [[-20, -86], [20, -86]], '#fff', 6); line(g, [[-20, -89], [20, -89]], '#33413f', 1.5); line(g, [[-20, -83], [20, -83]], '#33413f', 1.5); }
  if (era === 'mid') fill(g, P2(p => { p.moveTo(-23, -82); p.quadraticCurveTo(-14, -106, 16, -116); p.quadraticCurveTo(12, -98, 23, -82); p.closePath(); }), '#8a5fb0', '#573a75', 2.4);
  g.restore();
}
/* 시간의 문(바닥 가운데가 x, y) */
export function gate(g, x, y, s = 1, T = 0, name = '') {
  g.save(); g.translate(x, y); g.scale(s, s); const door = P2(p => { p.moveTo(-54, 0); p.lineTo(-54, -92); p.arc(0, -92, 54, Math.PI, 0); p.lineTo(54, 0); p.closePath(); });
  fill(g, P2(p => { p.moveTo(-76, 0); p.lineTo(-76, -92); p.arc(0, -92, 76, Math.PI, 0); p.lineTo(76, 0); p.closePath(); }), '#8d9aa8', '#4a5663', 4); const c = g.createRadialGradient(0, -80, 6, 0, -80, 96); c.addColorStop(0, '#fffbe2'); c.addColorStop(.5, '#8fe0ea'); c.addColorStop(1, '#4b7fd1'); fill(g, door, c, '#4a5663', 3);
  g.save(); g.clip(door); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i < 34; i++) { const a = i * .24 + k * 2.09 + T * 1.4, r = 5 + i * 2.6; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -80 + Math.sin(a) * r); } g.stroke(); } g.restore();
  if (name) pill(g, name, 0, -176, '#33413f', 22, '#fff', 1); g.restore();
}
/* 돌 하나: 옅은 결과 테두리 */
export const ROCK = ['#e9dcc0', '#8f7a56'];
export const rock = (g, p, c = ROCK[0], e = ROCK[1], w = 2.5) => fill(g, p, c, e, w);
/* 벽돌 무늬로 채운 벽 */
export function wall(g, x, y, w, h, c = ROCK[0], e = ROCK[1], bw = 26, bh = 15) {
  g.save(); const b = box(x, y, w, h, 2); fill(g, b, c); g.clip(b); g.strokeStyle = e; g.globalAlpha = .45; g.lineWidth = 1.6; g.beginPath(); for (let j = 0; j * bh < h; j++) { g.moveTo(x, y + j * bh); g.lineTo(x + w, y + j * bh); for (let i = 0; i * bw < w + bw; i++) { const q = x + i * bw - (j % 2 ? bw / 2 : 0); g.moveTo(q, y + j * bh); g.lineTo(q, y + j * bh + bh); } } g.stroke(); g.restore(); g.strokeStyle = e; g.lineWidth = 2.5; g.stroke(b);
}
export const water = (g, x, y, w, h, T, c = '#5db7e4') => { fill(g, box(x, y, w, h, 2), c); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < w / 26; i++) { const q = x + ((i * 26 + T * 40) % w); if (q + 12 < x + w) { g.moveTo(q, y + h * .45); g.lineTo(q + 12, y + h * .45); } } g.stroke(); };
export const puff = (g, x, y, t, n = 9, c = '190,170,130') => { if (t < 0 || t > 1) return; for (let i = 0; i < n; i++) { const a = i / n * TAU; dot(g, x + Math.cos(a) * t * 70, y + Math.sin(a) * t * 26 - t * 12, 8 + t * 16, `rgba(${c},${.6 * (1 - t)})`); } };
export const arrow = (g, x0, y0, x1, y1, c, w = 6) => { const a = Math.atan2(y1 - y0, x1 - x0), q = w * 2.6; line(g, [[x0, y0], [x1 - Math.cos(a) * q * .5, y1 - Math.sin(a) * q * .5]], c, w); fill(g, poly([[x1, y1], [x1 - Math.cos(a - .5) * q, y1 - Math.sin(a - .5) * q], [x1 - Math.cos(a + .5) * q, y1 - Math.sin(a + .5) * q]]), c); };
/* 판에 잠깐 뜨는 짧은 말 */
export const note = (g, t, x, y, c = '#b91c1c', z = 18) => pill(g, t, x, y, c, small(g) ? 15 : z);
export const spark = (g, x, y, t) => { if (t < 0 || t > 1) return; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 16 + t * 46; line(g, [[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * (r + 12), y + Math.sin(a) * (r + 12)]], `rgba(250,190,30,${1 - t})`, 5); } };
/* 오른쪽 칸에 남겨 두는 지난번 결과 */
export const why = s => (s.why ? `<ul class="tx-res"><li class="no">지난번 결과: ${s.why}</li></ul>` : '');
