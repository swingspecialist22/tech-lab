/* 기술 실습실 · 수송 › 자율주행 택시 회사 (네 게임이 함께 쓰는 그림). 좌표 700×504. 사람 대신 시험장의 풍선 인형이 나온다 */
import { TAU, clamp, P2, box, line, dot, fill, poly, INK } from '../med/kit.js';
export { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, rnd, pickOne, shuffle, meter, choice, small } from '../med/kit.js';
export const OR = '#f08a24', DK = '#8a4308';

/* 위에서 본 택시: 앞이 오른쪽. o: { brake, on, c } */
export function cab(g, x, y, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s); const c = o.c || OR, d = o.d || DK;
  g.fillStyle = 'rgba(20,30,30,.18)'; g.fill(box(-84, -34, 172, 78, 26));
  for (const q of [-1, 1]) for (const p of [-52, 50]) fill(g, box(p - 15, q * 38 - 6, 30, 12, 4), '#26292b');
  fill(g, P2(p => { p.moveTo(-86, -28); p.quadraticCurveTo(-86, -39, -72, -39); p.lineTo(58, -39); p.quadraticCurveTo(88, -36, 88, 0); p.quadraticCurveTo(88, 36, 58, 39); p.lineTo(-72, 39); p.quadraticCurveTo(-86, 39, -86, 28); p.closePath(); }), c, d, 3);
  fill(g, P2(p => { p.moveTo(24, -31); p.quadraticCurveTo(48, -26, 50, 0); p.quadraticCurveTo(48, 26, 24, 31); p.lineTo(12, 25); p.lineTo(12, -25); p.closePath(); }), '#2f4753');
  fill(g, P2(p => { p.moveTo(-60, -28); p.lineTo(-48, -23); p.lineTo(-48, 23); p.lineTo(-60, 28); p.quadraticCurveTo(-66, 0, -60, -28); }), '#2f4753'); for (const q of [-1, 1]) fill(g, box(-44, q * 31 - 4, 52, 8, 3), '#2f4753');
  if (!o.bare) { fill(g, box(-26, -13, 22, 26, 5), '#fff7e6', d, 2.5); }
  for (const q of [-1, 1]) { fill(g, box(74, q * 26 - 6, 10, 12, 4), '#fff6c9', d, 1.5); fill(g, box(-86, q * 27 - 7, 8, 14, 3), o.brake ? '#ff2d20' : '#a5281c'); if (o.brake) { g.fillStyle = 'rgba(255,60,40,.28)'; g.beginPath(); g.arc(-90, q * 27, 17, 0, TAU); g.fill(); } }
  g.restore();
}
/* 풍선 인형(발이 x, y). fly 0~1: 부딪혀 튕겨 나감 */
export function dummy(g, x, y, s = 1, o = {}) {
  const f = o.fly || 0; g.save(); g.translate(x + f * 90, y - Math.sin(Math.min(1, f) * Math.PI) * 110); g.rotate(f * 6); g.scale(s, s); const c = o.c || '#ef5b7b', d = '#9d2743', w = o.t ? Math.sin(o.t * 9) * 5 : 0;
  for (const q of [-1, 1]) line(g, [[q * 7, -22], [q * 8 + q * w * .7, -3]], d, 14); for (const q of [-1, 1]) line(g, [[q * 7, -22], [q * 8 + q * w * .7, -3]], c, 9);
  for (const q of [-1, 1]) { line(g, [[q * 13, -52], [q * 27, -66 + q * w]], d, 13); line(g, [[q * 13, -52], [q * 27, -66 + q * w]], c, 8); }
  fill(g, box(-18, -62, 36, 44, 16), c, d, 2.8); fill(g, P2(p => p.arc(0, -78, 19, 0, TAU)), c, d, 2.8); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-8, -86, 4, 7, .5, 0, TAU); g.fill();
  dot(g, -6, -78, 2.6, '#3a1420'); dot(g, 6, -78, 2.6, '#3a1420'); g.strokeStyle = '#3a1420'; g.lineWidth = 2; g.beginPath(); if (f) g.arc(0, -68, 3, 0, TAU); else g.arc(0, -74, 5, .3, Math.PI - .3); g.stroke(); fill(g, box(-6, -46, 12, 12, 3), '#ffd84d'); g.restore();
}
export function carton(g, x, y, s = 1, f = 0) { g.save(); g.translate(x + f * 100, y - Math.sin(Math.min(1, f) * Math.PI) * 80); g.rotate(f * 4); g.scale(s, s); fill(g, box(-27, -44, 54, 44, 4), '#d8a566', '#85572a', 3); line(g, [[0, -44], [0, 0]], '#c08a4b', 9); line(g, [[-27, -30], [27, -30]], 'rgba(133,87,42,.5)', 2); g.restore(); }
/* 가로 신호등: 빨강·노랑·초록 */
export function lamp(g, x, y, on, s = 1, dark) { g.save(); g.translate(x, y); g.scale(s, s); fill(g, box(-47, -18, 94, 36, 12), '#23292c', '#0f1315', 3); [['red', '#ff3b30'], ['yellow', '#ffc531'], ['green', '#2fdc6d']].forEach(([k, c], i) => { if (k === on && !dark) { g.globalAlpha = .3; dot(g, (i - 1) * 28, 0, 20, c); g.globalAlpha = 1; } dot(g, (i - 1) * 28, 0, 11, k === on && !dark ? c : '#454d51'); }); g.restore(); }
export function tree(g, x, y, s = 1) { dot(g, x + 4 * s, y + 5 * s, 22 * s, 'rgba(20,50,30,.18)'); dot(g, x, y, 22 * s, '#5aa469'); dot(g, x - 6 * s, y - 6 * s, 12 * s, '#7cc189'); }
export function flag(g, x, y, c, t = 0) { line(g, [[x, y], [x, y - 40]], INK, 4); fill(g, P2(p => { p.moveTo(x, y - 40); p.quadraticCurveTo(x + 14, y - 46 + Math.sin(t * 4) * 3, x + 28, y - 38); p.lineTo(x + 28, y - 20); p.quadraticCurveTo(x + 14, y - 28 + Math.sin(t * 4) * 3, x, y - 21); p.closePath(); }), c, INK, 2); }

/* 위에서 본 두 차로 길. off: 지나온 거리 */
export const RY = [150, 252, 354];
export function road(g, off = 0, two = 0) { // two: 맞은편 차가 오는 길(노란 가운데 줄)
  g.fillStyle = '#cfe3c4'; g.fillRect(-600, 0, 1900, 504); g.fillStyle = '#e6e1d4'; g.fillRect(-600, RY[0] - 26, 1900, RY[2] - RY[0] + 52); g.fillStyle = '#5d666b'; g.fillRect(-600, RY[0], 1900, RY[2] - RY[0]);
  g.fillStyle = '#f4f1e8'; g.fillRect(-600, RY[0] + 5, 1900, 4); g.fillRect(-600, RY[2] - 9, 1900, 4);
  if (two) { g.fillStyle = '#ffc93c'; g.fillRect(-600, RY[1] - 3, 1900, 6); } else for (let i = -8; i < 16; i++) { const x = i * 90 - (off % 90); g.fillRect(x, RY[1] - 3, 46, 6); }
  for (let i = -5; i < 9; i++) { const x = i * 170 - (off % 170); tree(g, x, 76, 1.05); tree(g, x + 86, 440, 1.05); }
}
/* 날씨: 어두운 밤에는 (x, y)의 앞쪽만 전조등으로 밝다 */
export function night(g, x, y, k = .8) { const c = document.createElement('canvas'); c.width = 380; c.height = 101; const h = c.getContext('2d'); h.setTransform(.2, 0, 0, .2, 120, 0); h.fillStyle = `rgba(9,16,38,${k})`; h.fillRect(-600, 0, 1900, 504); h.globalCompositeOperation = 'destination-out'; const q = h.createRadialGradient(x, y, 10, x + 60, y, 170); q.addColorStop(0, 'rgba(0,0,0,.9)'); q.addColorStop(1, 'rgba(0,0,0,0)'); h.fillStyle = q; h.fill(poly([[x, y - 22], [x + 230, y - 95], [x + 230, y + 95], [x, y + 22]])); g.imageSmoothingEnabled = true; g.drawImage(c, -600, 0, 1900, 505); }
export function fog(g, k = .8, T = 0) { g.fillStyle = `rgba(233,238,239,${k})`; g.fillRect(-600, 0, 1900, 504); for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(((i * 260 + T * 22) % 1700) - 500, 70 + (i * 137) % 380, 210, 34, 0, 0, TAU); g.fill(); } }
export function rain(g, T, n = 60) { g.strokeStyle = 'rgba(160,200,235,.55)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < n; i++) { const x = (i * 97 % 1500) - 400, y = ((i * 61 + T * 620) % 560) - 30; g.moveTo(x, y); g.lineTo(x - 5, y + 18); } g.stroke(); }
export function snow(g, T, n = 60) { for (let i = 0; i < n; i++) dot(g, (i * 97 % 1500) - 400 + Math.sin(T + i) * 14, ((i * 61 + T * 60) % 540) - 20, 2.6 + i % 3, 'rgba(255,255,255,.92)'); }
export const mark = (g, x, y, ok, r = 17) => { dot(g, x, y, r + 3, '#fff'); dot(g, x, y, r, ok ? '#16a34a' : '#dc2626'); line(g, ok ? [[x - r * .42, y], [x - r * .1, y + r * .34], [x + r * .45, y - r * .32]] : [[x - r * .32, y - r * .32], [x + r * .32, y + r * .32]], '#fff', 4); if (!ok) line(g, [[x + r * .32, y - r * .32], [x - r * .32, y + r * .32]], '#fff', 4); };
