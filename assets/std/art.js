/* 기술 실습실 · 발명 › 표준이 사라진 날 (네 게임이 함께 쓰는 그림). 좌표 700×504 */
import { TAU, P2, box, line, dot, fill, poly, tx, pill, INK } from '../med/kit.js';
import { sky, crew } from '../era/art.js';
export { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, rnd, pickOne, shuffle, choice, small } from '../med/kit.js';
export { dummy, mark } from '../taxi/art.js';
export { sky, crew, puff, arrow, note, spark, why, water } from '../era/art.js';

/* ---------- 충전선 끝 모양 여섯 가지. 모양과 색이 함께 다르다 ---------- */
export const KIND = { o: '#e0573a', t: '#2f7fd1', s: '#3a9a5c', d: '#9a55c0', p: '#d99a12', h: '#0f98a6' };
const EDGE = { o: '#8d2f1b', t: '#174a80', s: '#1d5f36', d: '#5d2c78', p: '#7d5600', h: '#075b64' };
const N = { t: 3, s: 4, d: 4, h: 6 }, TURN = { t: -Math.PI / 2, s: Math.PI / 4, d: 0, h: 0 }, BIG = { t: 1.24, s: 1.2, d: 1.2, h: 1.08 };
export const shape = (k, x, y, r) => P2(p => {
  if (k === 'o') return p.arc(x, y, r, 0, TAU);
  if (k === 'p') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, q = i % 2 ? r * .56 : r * 1.24; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } return p.closePath(); }
  for (let i = 0; i < N[k]; i++) { const a = TURN[k] + i * TAU / N[k]; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * BIG[k], y + Math.sin(a) * r * BIG[k]); } p.closePath();
});
/* 꽂는 쪽(속이 찬 모양)과 받는 쪽(구멍) */
export const plugAt = (g, k, x, y, r = 14) => fill(g, shape(k, x, y, r), KIND[k], EDGE[k], 3);
export const holeAt = (g, k, x, y, r = 18) => fill(g, shape(k, x, y, r), '#fff', KIND[k], 5);

/* ---------- 도깨비(발이 x, y). o.c 방망이를 드는지 ---------- */
export function goblin(g, x, y, s = 1, T = 0, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); const c = '#6cc3b0', d = '#2b7566', w = Math.sin(T * 7) * 4;
  for (const q of [-1, 1]) { line(g, [[q * 9, -24], [q * 11, -4]], d, 16); line(g, [[q * 9, -24], [q * 11, -4]], c, 11); }
  line(g, [[-19, -56], [-36, -44 + w]], d, 14); line(g, [[-19, -56], [-36, -44 + w]], c, 9);
  g.save(); g.translate(22, -58); g.rotate(o.up ? -.5 + Math.sin(T * 8) * .5 : -.2); line(g, [[0, 0], [20, -16]], d, 14); line(g, [[0, 0], [20, -16]], c, 9); g.translate(20, -16); g.rotate(.5); fill(g, P2(p => { p.moveTo(-5, 10); p.lineTo(-12, -44); p.quadraticCurveTo(0, -60, 12, -44); p.lineTo(5, 10); p.closePath(); }), '#b98246', '#6d4418', 3); for (const [a, b] of [[-5, -40], [5, -34], [-2, -24], [4, -14]]) dot(g, a, b, 3, '#ffe08a'); g.restore();
  fill(g, box(-23, -68, 46, 48, 18), c, d, 3); fill(g, P2(p => { p.moveTo(-24, -34); p.lineTo(24, -34); p.lineTo(20, -14); p.lineTo(-20, -14); p.closePath(); }), '#f2a93b', '#8a5a0b', 3); for (const a of [-12, 2, 14]) dot(g, a, -25, 3.2, '#8a5a0b');
  fill(g, poly([[-8, -104], [0, -130], [9, -104]]), '#ffe08a', '#a87b12', 3); fill(g, P2(p => p.arc(0, -86, 24, 0, TAU)), c, d, 3); for (const q of [-1, 1]) { dot(g, q * 9, -90, 5.5, '#fff'); dot(g, q * 9 + 1, -89, 2.8, '#1f2b2a'); dot(g, q * 15, -79, 3.6, '#f29b8f'); }
  g.strokeStyle = '#1f2b2a'; g.lineWidth = 2.6; g.beginPath(); if (o.sad) g.arc(0, -68, 7, Math.PI + .4, TAU - .4); else g.arc(0, -82, 9, .3, Math.PI - .3); g.stroke(); if (!o.sad) fill(g, poly([[3, -74], [7, -75], [6, -68]]), '#fff'); g.restore();
}
/* 책상과 의자, 전구, 상자, 신호등이 제각각이 된 마을 */
export function chaos(g, T = 0, ok = 0) {
  sky(g, 'now', T, 420); const L = ok ? [58, 58, 58] : [34, 84, 56], C = ['#e0573a', '#2f7fd1', '#3a9a5c'];
  L.forEach((h, i) => { const w = ok ? 92 : [130, 66, 98][i], x = ok ? 480 : [470, 480, 474][i], y = 420 - L.slice(0, i).reduce((a, b) => a + b, 0) - h; fill(g, box(x, y, w, h, 4), C[i], '#33413f', 3); for (let k = 1; k * 15 < w; k++) line(g, [[x + k * 15, y + 8], [x + k * 15, y + h - 8]], 'rgba(255,255,255,.35)', 4); });
  (ok ? [[96, 'o'], [176, 'o'], [256, 'o']] : [[90, 't'], [174, 'p'], [262, 's']]).forEach(([x, k], i) => { const y = 170 + (ok ? 0 : i % 2 * 34); line(g, [[x, 90], [x, y - 24]], '#4b5a57', 7); fill(g, box(x - 24, y - 26, 48, 34, 8), '#4b5a57', '#22302e', 3); plugAt(g, k, x, y + 20, 15); });
}

/* ---------- 그림 문자. 100×100 자리의 가운데가 x, y ---------- */
const RED = '#d62828', YEL = '#ffc72c', GRN = '#17864b', BLU = '#1f66b1', BLK = '#1d2323';
export const PIC = { exit: '비상구', aed: '심장 제세동기', bus: '버스 타는 곳', info: '안내소', quiet: '조용히 하는 곳', toilet: '화장실', lift: '승강기', slip: '미끄럼 주의', stair: '계단', run: '뛰지 마세요', chair: '의자 빼기 금지' };
export const LOOK = { exit: 'safe', aed: 'safe', bus: 'info', info: 'info', quiet: 'info', toilet: 'info', lift: 'info', stair: 'info', slip: 'warn', run: 'no', chair: 'no' };
const BACK = { safe: GRN, info: BLU, warn: YEL, no: '#fff' };
/* 사람 그림: 점 네 개로 팔다리를 놓는다 */
const limb = (g, a, c, w = 9) => line(g, a, c, w);
function glyph(g, k, c) {
  if (k === 'run' || k === 'exit') { dot(g, 10, -29, 8.5, c); limb(g, [[6, -16], [-4, 6]], c, 13); limb(g, [[5, -14], [20, -4], [29, -12]], c, 6.5); limb(g, [[4, -13], [-14, -13], [-19, 0]], c, 6.5); limb(g, [[-3, 6], [12, 15], [8, 33]], c, 8); limb(g, [[-5, 7], [-13, 20], [-30, 21]], c, 8); }
  if (k === 'slip') { dot(g, -21, -18, 8, c); limb(g, [[-14, -8], [4, 11]], c, 12); limb(g, [[-11, -7], [6, -17]], c, 6); limb(g, [[-13, -3], [-24, 10]], c, 6); limb(g, [[4, 11], [20, 2], [31, -9]], c, 7); limb(g, [[4, 12], [18, 18], [30, 12]], c, 7); for (const q of [-16, 6]) { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(q - 10, 31); g.quadraticCurveTo(q - 4, 25, q + 2, 31); g.quadraticCurveTo(q + 8, 37, q + 14, 31); g.stroke(); } }
  if (k === 'aed') { const h = P2(p => { p.moveTo(0, 32); p.bezierCurveTo(-46, 4, -36, -32, -14, -30); p.bezierCurveTo(-5, -30, 0, -22, 0, -17); p.bezierCurveTo(0, -22, 5, -30, 14, -30); p.bezierCurveTo(36, -32, 46, 4, 0, 32); }); fill(g, h, c); fill(g, poly([[5, -21], [-12, 4], [-1, 4], [-7, 23], [13, -5], [2, -5]]), GRN); }
  if (k === 'bus') { fill(g, box(-27, -31, 54, 54, 8), c); fill(g, box(-20, -18, 40, 20, 3), BLU); fill(g, box(-13, -27, 26, 5, 2), BLU); for (const q of [-17, 17]) { dot(g, q, 12, 4.5, BLU); fill(g, box(q - 6, 20, 12, 12, 3), c); } }
  if (k === 'info') { dot(g, 0, -24, 8, c); fill(g, box(-6.5, -10, 13, 42, 3), c); fill(g, box(-13, -10, 13, 8, 3), c); fill(g, box(-14, 25, 28, 8, 3), c); }
  if (k === 'quiet') { dot(g, 0, -2, 31, c); dot(g, -11, -11, 4, BLU); dot(g, 11, -11, 4, BLU); limb(g, [[-10, 9], [10, 9]], BLU, 4.5); limb(g, [[0, -2], [0, 27]], BLU, 14); limb(g, [[0, -1], [0, 34]], c, 7.5); }
  if (k === 'toilet') { for (const q of [-19, 19]) { dot(g, q, -26, 7.5, c); if (q < 0) { fill(g, box(q - 10, -16, 20, 27, 5), c); limb(g, [[q - 4.5, 10], [q - 4.5, 31]], c, 7.5); limb(g, [[q + 4.5, 10], [q + 4.5, 31]], c, 7.5); } else { fill(g, poly([[q - 6, -16], [q + 6, -16], [q + 16, 14], [q - 16, 14]]), c); limb(g, [[q - 4.5, 13], [q - 4.5, 31]], c, 6.5); limb(g, [[q + 4.5, 13], [q + 4.5, 31]], c, 6.5); } } limb(g, [[0, -34], [0, 34]], c, 3.5); }
  if (k === 'lift') { g.strokeStyle = c; g.lineWidth = 5.5; g.stroke(box(-31, -14, 62, 47, 4)); for (const q of [-14, 14]) { dot(g, q, -2, 6, c); fill(g, box(q - 7.5, 6, 15, 24, 5), c); } fill(g, poly([[-15, -37], [-4, -21], [-26, -21]]), c); fill(g, poly([[15, -21], [26, -37], [4, -37]]), c); }
  if (k === 'stair') { limb(g, [[-33, 32], [-16, 32], [-16, 18], [1, 18], [1, 4], [18, 4], [18, -10], [34, -10]], c, 7); dot(g, -9, -30, 7.5, c); limb(g, [[-10, -18], [-13, -2]], c, 11); limb(g, [[-12, -3], [-3, 6]], c, 6.5); limb(g, [[-14, -2], [-17, 9]], c, 6.5); limb(g, [[-9, -17], [3, -9]], c, 5.5); }
  if (k === 'chair') { limb(g, [[-6, -6], [-6, 30]], c, 6); limb(g, [[-6, 10], [14, 10]], c, 7); limb(g, [[14, 10], [14, 30]], c, 6); dot(g, -25, -24, 7, c); limb(g, [[-25, -12], [-25, 8]], c, 11); limb(g, [[-24, -10], [-8, -4]], c, 5.5); limb(g, [[-25, 8], [-28, 30]], c, 7); dot(g, 26, -13, 7, c); limb(g, [[25, -3], [21, 13]], c, 10); limb(g, [[21, 14], [32, 24]], c, 6.5); }
}
/* 판 없이 그림만 */
export function ink(g, k, x, y, s = 1, c = '#fff') { g.save(); g.translate(x, y); g.scale(s, s); glyph(g, k, c); if (k === 'exit') { g.strokeStyle = c; g.lineWidth = 5; g.stroke(P2(p => { p.moveTo(-40, 40); p.lineTo(40, 40); p.lineTo(40, -40); p.lineTo(-40, -40); })); } g.restore(); }
/* 판(모양과 색)과 그림. look: safe 초록 네모, info 파란 네모, warn 노란 세모, no 빨간 동그라미 */
export function sign(g, k, x, y, s = 1, look = LOOK[k]) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (look === 'warn') { fill(g, P2(p => { p.moveTo(-6, -46); p.quadraticCurveTo(0, -56, 6, -46); p.lineTo(55, 38); p.quadraticCurveTo(58, 47, 48, 47); p.lineTo(-48, 47); p.quadraticCurveTo(-58, 47, -55, 38); p.closePath(); }), YEL, BLK, 6); g.save(); g.translate(0, 13); g.scale(.68, .68); if (k) glyph(g, k, BLK); g.restore(); }
  else if (look === 'no') { dot(g, 0, 0, 50, RED); dot(g, 0, 0, 40, '#fff'); g.save(); g.scale(.86, .86); if (k) glyph(g, k, BLK); g.restore(); line(g, [[-29, -29], [29, 29]], RED, 9); }
  else { fill(g, box(-48, -48, 96, 96, 12), BACK[look], 'rgba(0,0,0,.28)', 2.5); if (k) ink(g, k, 0, 0); }
  g.restore();
}
export const bubble = (g, x, y, w, h, tail = 0) => { fill(g, box(x - w / 2, y - h / 2, w, h, 14), '#fff', '#8b98a5', 2.5); fill(g, poly([[x + tail - 9, y + h / 2 - 2], [x + tail + 9, y + h / 2 - 2], [x + tail, y + h / 2 + 13]]), '#fff'); line(g, [[x + tail - 9, y + h / 2], [x + tail, y + h / 2 + 13], [x + tail + 9, y + h / 2]], '#8b98a5', 2.5); };
/* 판 안의 큰 단추 */
export const btn = (g, t, x, y, w, on, c = '#d2562a', h = 50) => { fill(g, box(x - w / 2, y - h / 2 + (on ? 3 : 0), w, h, 13), c, '#22333f', 3); tx(g, t, x, y + (on ? 4 : 1), 21, '#fff'); };
export const room = (g, wall = '#f3ead9', floor = '#d9c3a0', y = 420) => { g.fillStyle = wall; g.fillRect(-600, -200, 1900, 900); g.fillStyle = floor; g.fillRect(-600, y, 1900, 400); line(g, [[-600, y], [1300, y]], '#b49a72', 4); };
