/* 기술 실습실 · 건설 › 해저 터널 뚫기 (네 게임이 함께 쓰는 그림). 좌표 700×504. 사람 대신 풍선 인형이 안전모를 쓰고 나온다 */
import { TAU, P2, box, line, dot, fill, poly, tx, INK } from '../med/kit.js';
import { dummy } from '../taxi/art.js';
export { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, rnd, pickOne, shuffle, choice, small } from '../med/kit.js';
export { dummy, mark } from '../taxi/art.js';

/* 땅 종류: 색과 무늬를 모든 그림에서 똑같이 쓴다 */
export const SOIL = { sand: ['#e4cd94', '물이 새는 모래'], good: ['#a9cfa0', '파기 좋은 땅'], rock: ['#858c94', '아주 단단한 바위'], soft: ['#cfa27a', '무른 흙'], mid: ['#b0a56f', '자갈 섞인 흙'], hard: ['#7f868e', '단단한 바위'], wet: ['#8fbbd0', '물 많은 모래'] };
export function soil(g, k, p, x0, y0, x1, y1) {
  g.save(); g.clip(p); g.fillStyle = SOIL[k][0]; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const step = k === 'sand' || k === 'wet' ? 17 : 34; g.fillStyle = g.strokeStyle = 'rgba(40,40,30,.2)'; g.lineWidth = 3;
  for (let i = Math.floor(x0 / step); i * step < x1 + step; i++) for (let j = Math.floor(y0 / step); j * step < y1 + step; j++) {
    const h = ((i * 73 + j * 151) % 17 + 17) % 17, x = i * step + h % 7 * step / 9, y = j * step + h % 5 * step / 7;
    if (k === 'sand' || k === 'soft') { if (k === 'sand' || h % 2) { g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill(); } }
    else if (k === 'wet') { if (h % 2) { g.fillStyle = 'rgba(28,96,140,.38)'; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); } }
    else if (k === 'good') { if (h % 3 === 0) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 13, y - 1); g.stroke(); } }
    else if (k === 'mid') { g.beginPath(); g.ellipse(x, y, 5 + h % 4, 4 + h % 3, h, 0, TAU); g.fill(); }
    else if (h % 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 11, y + 6); g.lineTo(x + 8, y + 17); g.stroke(); }
  }
  g.restore();
}
/* 바다와 하늘. bed: 바다 바닥의 높이 y(x) */
export function sea(g, T, top = 64, bed = () => 150) {
  g.fillStyle = '#dff0f8'; g.fillRect(-600, -10, 1900, top + 10); const c = g.createLinearGradient(0, top, 0, 260); c.addColorStop(0, '#6cc0e2'); c.addColorStop(1, '#2a78ad');
  fill(g, P2(p => { p.moveTo(-600, top); for (let x = -600; x <= 1300; x += 20) p.lineTo(x, top + Math.sin(x * .05 + T * 2) * 3); for (let x = 1300; x >= -600; x -= 20) p.lineTo(x, bed(x) + 3); p.closePath(); }), c);
  for (let i = 0; i < 9; i++) { const x = ((i * 211 + T * 16) % 1500) - 400, y = top + 24 + i * 37 % 40; if (y < bed(x) - 12) { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x, y, 9, 4.5, 0, 0, TAU); g.moveTo(x - 7, y); g.lineTo(x - 15, y - 5); g.lineTo(x - 15, y + 5); g.fill(); } }
}
export function ship(g, x, y, s = 1, T = 0) {
  g.save(); g.translate(x, y + Math.sin(T * 2) * 2); g.scale(s, s); line(g, [[-14, -14], [0, -58], [14, -14]], '#8a4308', 5); line(g, [[-8, -34], [8, -34]], '#8a4308', 4);
  fill(g, box(24, -38, 30, 28, 5), '#fff', '#33413f', 2.5); fill(g, box(30, -32, 9, 9, 2), '#8ed0ee'); fill(g, box(42, -32, 8, 9, 2), '#8ed0ee');
  fill(g, P2(p => { p.moveTo(-62, -12); p.lineTo(68, -12); p.lineTo(52, 14); p.lineTo(-48, 14); p.closePath(); }), '#e2643a', '#8f3417', 3); g.restore();
}
/* 안전모 쓴 인형(발이 x, y) */
export function crew(g, x, y, s = 1, o = {}) {
  dummy(g, x, y, s, o); g.save(); g.translate(x, y); g.scale(s, s); const h = o.hat || '#ffd23c';
  fill(g, P2(p => { p.arc(0, -84, 20, Math.PI, 0); p.closePath(); }), h, '#8a6a00', 2.4); line(g, [[-25, -84], [25, -84]], '#8a6a00', 6); line(g, [[-24, -84], [24, -84]], h, 3); g.restore();
}
/* 옆에서 본 터널 굴착기: 앞 끝이 (x, y)이고 오른쪽을 본다. o: { t 칼날이 도는 시간, a, flip, hot 0~1 } */
export function mole(g, x, y, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(o.flip ? -s : s, s);
  fill(g, box(-168, -36, 112, 72, 8), '#f4bb3c', '#8a5a0c', 3); g.save(); g.clip(box(-168, -36, 112, 72, 8)); for (let i = 0; i < 4; i++) line(g, [[-172 + i * 22, 40], [-154 + i * 22, 22]], '#3a3f42', 9); g.restore();
  fill(g, box(-134, -26, 58, 36, 7), '#cfeaf6', '#8a5a0c', 2.5); g.save(); g.clip(box(-134, -26, 58, 36, 7)); crew(g, -105, 38, .62, { t: o.t }); g.restore();
  fill(g, box(-60, -41, 42, 82, 6), '#dfe5e8', '#5f6b72', 3); for (const q of [-26, 0, 26]) dot(g, -39, q, 4, '#8f9ba2');
  fill(g, P2(p => { p.moveTo(-20, -45); p.quadraticCurveTo(6, -40, 7, 0); p.quadraticCurveTo(6, 40, -20, 45); p.closePath(); }), '#c2412d', '#6d1d10', 3);
  if (o.hot > 0) { g.fillStyle = `rgba(255,190,40,${o.hot * .8})`; g.fill(P2(p => { p.moveTo(-14, -40); p.quadraticCurveTo(6, -36, 7, 0); p.quadraticCurveTo(6, 36, -14, 40); p.closePath(); })); }
  for (let i = 0; i < 6; i++) { const q = ((i / 6 + (o.t || 0) * .55) % 1 + 1) % 1 * 2 - 1, yy = q * 38, xx = 5 - q * q * 20, z = 1 - Math.abs(q) * .45; fill(g, poly([[xx - 5, yy - 8 * z], [xx + 11, yy], [xx - 5, yy + 8 * z]]), '#eef3f5', '#5f6b72', 2); }
  g.restore();
}
/* 벽 조각(세그먼트)을 두른 터널 안 */
export function tube(g, x0, x1, y, r, off = 0) {
  if (x1 <= x0) return; g.fillStyle = '#4d5a61'; g.fillRect(x0, y - r, x1 - x0, r * 2); g.fillStyle = 'rgba(255,240,190,.16)'; g.fillRect(x0, y - r * .55, x1 - x0, r * .5);
  const w = Math.max(5, r * .17); for (const q of [-1, 1]) { g.fillStyle = '#d8dcd6'; g.fillRect(x0, q < 0 ? y - r : y + r - w, x1 - x0, w); }
  g.strokeStyle = '#8b948f'; g.lineWidth = 2; g.beginPath(); for (let x = x1 - (((x1 - off) % 40) + 40) % 40; x > x0; x -= 40) { g.moveTo(x, y - r); g.lineTo(x, y - r + w); g.moveTo(x, y + r - w); g.lineTo(x, y + r); } g.stroke();
}
export const coin = (g, x, y, t) => { dot(g, x, y, 15, '#8a5a0c'); dot(g, x, y, 13, '#ffd23c'); tx(g, t, x, y + 1, 15, '#7a5200', { min: 9 }); };
/* 판 위의 막대: 칼날 온도, 물 높이 */
export function bar(g, x, y, w, name, v, c, goal) { fill(g, box(x - 8, y - 17, w + 16, 34, 11), 'rgba(255,255,255,.95)'); tx(g, name, x + 4, y + 1, 15, INK, { a: 'left' }); const k = g.measureText(name).width + 14; fill(g, box(x + k, y - 7, w - k, 14, 7), '#e2dfd6'); if (v > 1) fill(g, box(x + k, y - 7, (w - k) * Math.min(1, v / 100), 14, 7), c); if (goal) line(g, [[x + k + (w - k) * goal / 100, y - 10], [x + k + (w - k) * goal / 100, y + 10]], INK, 2.5); }
