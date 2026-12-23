/* 기술 실습실 · 건설 단원 그림 조각 (하늘, 땅, 나무, 일하는 사람, 중장비) */
import { FONT } from './page.js';
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export function rnd(s) { let a = s * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
export const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
export const ease = t => t * t * (3 - 2 * t);
export function label(g, text, x, y, size = 18, color = '#1d2433', align = 'center', weight = 700) { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, x, y); }

/* 하늘과 먼 건물 (x0~x1, 땅 높이 gy) */
export function sky(g, x0, x1, y0, gy, o = {}) {
  const s = g.createLinearGradient(0, Math.max(y0, gy - 460), 0, gy);
  s.addColorStop(0, o.winter ? '#c4d0de' : '#cfe4fb'); s.addColorStop(1, o.winter ? '#eef2f6' : '#f7fafd');
  g.fillStyle = s; g.fillRect(x0, y0, x1 - x0, gy - y0 + 2);
  if (o.city !== false) { const r = rnd(4); g.fillStyle = o.winter ? '#d3dbe5' : '#dbe6f3'; for (let x = x0; x < x1; x += 34 + r() * 30) { const h = 50 + r() * 120; g.fillRect(x, gy - h, 30 + r() * 26, h); } }
  g.fillStyle = 'rgba(255,255,255,.85)';
  for (const [x, y, k] of o.clouds || [[130, 80, 1], [820, 110, 1.2], [640, 50, .7], [-240, 120, 1.1], [1180, 70, 1]]) { g.beginPath(); g.ellipse(x, y, 46 * k, 15 * k, 0, 0, 7); g.ellipse(x - 20 * k, y - 10 * k, 20 * k, 16 * k, 0, 0, 7); g.ellipse(x + 10 * k, y - 15 * k, 26 * k, 20 * k, 0, 0, 7); g.fill(); }
}
export function soil(g, x0, x1, gy, bottom, o = {}) {
  g.fillStyle = '#b08a63'; g.fillRect(x0, gy, x1 - x0, bottom - gy);
  g.fillStyle = '#9b7650'; g.fillRect(x0, gy + 60, x1 - x0, bottom - gy - 60);
  g.fillStyle = '#87643f'; g.fillRect(x0, gy + 112, x1 - x0, Math.max(0, bottom - gy - 112));
  const r = rnd(9); g.fillStyle = 'rgba(70,45,20,.26)';
  for (let i = 0; i < (x1 - x0) / 9; i++) { g.beginPath(); g.ellipse(x0 + r() * (x1 - x0), gy + 14 + r() * (bottom - gy - 14), 2 + r() * 5, 1.5 + r() * 2.5, 0, 0, 7); g.fill(); }
  g.fillStyle = o.snow ? '#f4f8fc' : '#6fae5a'; g.fillRect(x0, gy - 3, x1 - x0, o.snow ? 10 : 8);
}
export function tree(g, x, y, k = 1, winter) {
  g.save(); g.translate(x, y); g.scale(k, k);
  g.fillStyle = '#8a5a35'; g.fillRect(-4, -36, 8, 36);
  if (winter) { g.strokeStyle = '#8a5a35'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); for (const [a, b, c, d] of [[0, -34, 0, -78], [0, -40, -20, -66], [0, -46, 20, -72], [0, -58, -13, -80]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); g.fillStyle = '#fff'; for (const [a, b] of [[0, -80], [-20, -68], [20, -74]]) { g.beginPath(); g.ellipse(a, b, 8, 4, 0, 0, 7); g.fill(); } } else {
    g.fillStyle = '#4f9a53'; for (const [a, b, r] of [[0, -58, 26], [-16, -42, 18], [16, -42, 18]]) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(-8, -66, 11, 0, 7); g.fill();
  }
  g.restore();
}
/* 일하는 사람: 발이 (x,y), 키 46쯤. busy면 팔을 움직인다 */
export function man(g, x, y, t = 0, o = {}) {
  g.save(); g.translate(x, y); g.scale((o.flip ? -1 : 1) * (o.k || 1), o.k || 1);
  const a = o.busy === false ? .5 : .9 + Math.sin(t * 7 + x) * .55;
  g.lineCap = 'round'; g.strokeStyle = '#334155'; g.lineWidth = 5.5; g.beginPath(); g.moveTo(-3.5, -16); g.lineTo(-5, -2); g.moveTo(3.5, -16); g.lineTo(5, -2); g.stroke();
  g.fillStyle = o.vest || '#f97316'; rr(g, -8, -33, 16, 19, 5); g.fill();
  g.fillStyle = '#fde68a'; g.fillRect(-8, -25, 16, 3);
  g.strokeStyle = o.vest || '#f97316'; g.lineWidth = 5; g.beginPath(); g.moveTo(4, -29); g.lineTo(4 + 14 * Math.sin(a), -29 + 13 * Math.cos(a)); g.stroke();
  if (o.tool) { const hx = 4 + 14 * Math.sin(a), hy = -29 + 13 * Math.cos(a); g.save(); g.translate(hx, hy); g.rotate(-a + 1.9); TOOL[o.tool](g); g.restore(); }
  g.fillStyle = '#f2c9a4'; g.beginPath(); g.arc(0, -40, 7, 0, 7); g.fill();
  g.fillStyle = o.hat || '#facc15'; g.beginPath(); g.arc(0, -42, 8, Math.PI, 0); g.fill(); g.fillRect(-8, -43, 19, 3);
  g.restore();
}
const TOOL = {
  shovel(g) { g.strokeStyle = '#8b5e3c'; g.lineWidth = 3; g.beginPath(); g.moveTo(-10, 0); g.lineTo(18, 0); g.stroke(); g.fillStyle = '#94a3b8'; g.beginPath(); g.ellipse(24, 0, 8, 5.5, 0, 0, 7); g.fill(); },
  roller(g) { g.strokeStyle = '#64748b'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(16, 0); g.stroke(); g.fillStyle = '#f8fafc'; g.strokeStyle = '#94a3b8'; g.lineWidth = 1; g.fillRect(16, -8, 7, 16); g.strokeRect(16, -8, 7, 16); },
  hammer(g) { g.strokeStyle = '#8b5e3c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(13, 0); g.stroke(); g.fillStyle = '#475569'; g.fillRect(11, -6, 6, 12); },
  board(g) { g.fillStyle = '#8b5e3c'; g.fillRect(-2, -9, 14, 18); g.fillStyle = '#fff'; g.fillRect(0, -6, 10, 14); }
};
/* 굴착기: 바퀴 가운데 아래가 (x,y). a: 팔 움직임 0~1 */
export function digger(g, x, y, a, o = {}) {
  g.save(); g.translate(x, y); g.scale((o.flip ? -1 : 1) * (o.k || 1), o.k || 1);
  g.fillStyle = '#334155'; rr(g, -40, -18, 80, 18, 9); g.fill(); g.fillStyle = '#94a3b8'; for (const i of [-28, -9, 10, 28]) { g.beginPath(); g.arc(i, -9, 5, 0, 7); g.fill(); }
  g.fillStyle = '#f5b50a'; rr(g, -38, -46, 62, 28, 6); g.fill(); g.fillStyle = '#d99a00'; g.fillRect(-38, -26, 62, 5);
  g.fillStyle = '#f5b50a'; rr(g, -8, -74, 32, 32, 5); g.fill(); g.fillStyle = '#bfe0f7'; rr(g, -3, -69, 22, 19, 3); g.fill();
  const b = -.75 + Math.sin(a * 6.283) * .16, ex = 22 + 62 * Math.cos(b), ey = -40 + 62 * Math.sin(b), c = 1.15 + Math.sin(a * 6.283 + 1) * .3, hx = ex + 56 * Math.cos(c), hy = ey + 56 * Math.sin(c);
  g.strokeStyle = '#f5b50a'; g.lineCap = 'round'; g.lineWidth = 11; g.beginPath(); g.moveTo(20, -38); g.lineTo(ex, ey); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(ex, ey); g.lineTo(hx, hy); g.stroke();
  g.fillStyle = '#475569'; g.save(); g.translate(hx, hy); g.rotate(c - .4); g.beginPath(); g.moveTo(-4, -11); g.lineTo(16, -11); g.quadraticCurveTo(22, 8, 4, 13); g.lineTo(-4, 9); g.fill(); g.restore();
  g.restore();
}
/* 레미콘 차: 앞이 왼쪽. 뒤쪽 아래가 (x,y) */
export function mixer(g, x, y, t, o = {}) {
  g.save(); g.translate(x, y); g.scale(o.k || 1, o.k || 1);
  g.fillStyle = '#475569'; g.fillRect(-112, -20, 112, 7);
  g.fillStyle = '#2f6fdf'; rr(g, -124, -54, 34, 40, 6); g.fill(); g.fillStyle = '#d7ebfb'; rr(g, -121, -49, 18, 16, 3); g.fill();
  g.save(); g.translate(-46, -42); g.rotate(-.16); g.fillStyle = '#e2e8f0'; g.beginPath(); g.moveTo(-36, -13); g.quadraticCurveTo(0, -32, 34, -9); g.lineTo(34, 9); g.quadraticCurveTo(0, 26, -36, 13); g.fill();
  g.save(); g.clip(); g.strokeStyle = '#2f6fdf'; g.lineWidth = 6; const o2 = (t * 26) % 26; for (let i = -60; i < 60; i += 26) { g.beginPath(); g.moveTo(i + o2, -32); g.lineTo(i + o2 + 16, 30); g.stroke(); } g.restore(); g.restore();
  g.fillStyle = '#1f2937'; for (const i of [-106, -40, -18]) { g.beginPath(); g.arc(i, -9, 10, 0, 7); g.fill(); } g.fillStyle = '#cbd5e1'; for (const i of [-106, -40, -18]) { g.beginPath(); g.arc(i, -9, 4, 0, 7); g.fill(); }
  g.restore();
}
/* 덤프트럭: 앞이 오른쪽, 가운데 아래가 (0,0)인 좌표에서 그린다 */
export function dump(g, load = 1, color = '#e4572e') {
  g.fillStyle = '#475569'; g.fillRect(-40, -17, 78, 6);
  if (load > 0) { g.fillStyle = '#9b7650'; g.beginPath(); g.moveTo(-40, -36); g.quadraticCurveTo(-14, -36 - 20 * load, 12, -36); g.fill(); }
  g.fillStyle = color; g.beginPath(); g.moveTo(-44, -38); g.lineTo(15, -38); g.lineTo(11, -16); g.lineTo(-38, -16); g.fill();
  rr(g, 17, -44, 23, 31, 5); g.fill(); g.fillStyle = '#d7ebfb'; rr(g, 24, -39, 13, 13, 2); g.fill();
  g.fillStyle = '#1f2937'; for (const i of [-27, -9, 28]) { g.beginPath(); g.arc(i, -8, 8, 0, 7); g.fill(); } g.fillStyle = '#cbd5e1'; for (const i of [-27, -9, 28]) { g.beginPath(); g.arc(i, -8, 3.2, 0, 7); g.fill(); }
}
