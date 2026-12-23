/* 기술 실습실 · 건물 짓는 순서 (그림)
   drawSite: 일마다 진행 정도 p(0~1)를 받아 공사장을 그린다. ①과 ③이 함께 쓴다.
   drawSlab: ② 콘크리트 바닥과 거푸집 */
import { clamp } from '../construct/page.js';
import { rr, rnd, seg, ease, label, sky, soil, tree, man, digger, mixer } from '../construct/art.js';

export const W = 960, H = 600;
const GY = 440, X0 = 310, X1 = 650, MX = 480;
const F1 = 432, C1 = 338, F2 = 326, C2 = 230, RT = 218, PT = 196; // 1층 바닥·천장, 2층 바닥·천장, 지붕 위, 난간 위
const ROOMS = [[328, 475, C1, F1], [485, 632, C1, F1], [328, 475, C2, F2], [485, 632, C2, F2]];
const WINS = [[362, 440, 360, 404], [560, 616, 360, 400], [362, 440, 254, 298], [512, 604, 254, 298]], DOOR = [500, 538, 356, F1];
const CON = '#b7bfca', CON2 = '#cfd5dd', EDGE = '#8d97a6';

let bg = null;
function backdrop(g) { // 넓게 그려 두고 다시 쓴다
  if (!bg) { bg = document.createElement('canvas'); bg.width = 2500 * 1.5; bg.height = 760 * 1.5; const c = bg.getContext('2d'); c.scale(1.5, 1.5); c.translate(770, 120); sky(c, -770, 1730, -120, GY); soil(c, -770, 1730, GY, 640); }
  g.drawImage(bg, -770, -120, 2500, 760);
}
const holes = g => { for (const [a, b, c, d] of [...WINS, DOOR]) g.rect(a, c, b - a, d - c); };
function backWall(g, top, bottom, color, rooms = ROOMS) { // 창 자리를 비운 뒤쪽 벽, top~bottom 사이만
  g.save(); g.beginPath(); g.rect(0, top, W, Math.max(0, bottom - top)); g.clip();
  g.beginPath(); for (const [a, b, c, d] of rooms) g.rect(a, c, b - a, d - c); g.clip();
  g.beginPath(); g.rect(X0, 0, X1 - X0, GY); holes(g); g.fillStyle = color; g.fill('evenodd'); g.restore();
}
function line(g, pts, p) { // 길이의 p만큼만 그리기
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  g.setLineDash([L * p, 9999]); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (p > 0) g.stroke(); g.setLineDash([]);
}

/* ---------- 단계별 그림 ---------- */
const L = {
  temp(g, p, off = 0) { // 울타리와 현장 사무실. off: 마당을 꾸미며 치우는 정도
    const n = 15;
    for (let i = 0; i < n; i++) { const a = ease(seg(p * n - i, 0, 1)) * (1 - ease(seg(off * n - (n - 1 - i), 0, 1))); if (a <= 0) continue; const x = 52 + i * 58, h = 60 * a; g.fillStyle = i % 2 ? '#f1f5f9' : '#dfe7f1'; g.fillRect(x, GY - h, 57, h); g.fillStyle = '#4b86d9'; g.fillRect(x, GY - h, 57, Math.min(h, 9)); }
    const b = ease(seg(p, .55, 1)) * (1 - ease(seg(off, 0, .4)));
    if (b > 0) { g.save(); g.globalAlpha *= b; g.fillStyle = '#e8b04a'; g.fillRect(84, GY - 66, 116, 66); g.fillStyle = '#c98f2b'; g.fillRect(84, GY - 66, 116, 7); g.fillStyle = '#d7ebfb'; g.fillRect(96, GY - 34, 34, 20); g.fillStyle = '#7c5a22'; g.fillRect(162, GY - 38, 24, 38); label(g, '현장 사무실', 142, GY - 48, 13, '#4a3410'); g.restore(); }
  },
  start(g, p, off = 0) {
    const a = ease(p) * (1 - ease(seg(off, 0, .4))); if (a <= 0) return;
    g.save(); g.translate(0, (1 - a) * 70); g.globalAlpha *= a; g.fillStyle = '#7c5a3a'; g.fillRect(776, GY - 40, 6, 40); g.fillRect(858, GY - 40, 6, 40);
    g.fillStyle = '#fff'; rr(g, 762, GY - 104, 116, 68, 6); g.fill(); g.strokeStyle = '#3457d5'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#3457d5'; g.fillRect(763, GY - 103, 114, 22); label(g, '공사 안내', 820, GY - 91, 14, '#fff');
    g.fillStyle = '#cbd5e1'; for (let i = 0; i < 3; i++) g.fillRect(774, GY - 72 + i * 11, 92 - i * 18, 5); g.restore();
  },
  dig(g, p, fill = 0) { // 구덩이와 흙더미. fill: 되메운 정도
    const h = 84 * p, sl = 12;
    if (p > 0 && fill < 1) { g.fillStyle = '#d2bc9e'; g.beginPath(); g.moveTo(284, GY - 4); g.lineTo(676, GY - 4); g.lineTo(676 - sl * p, GY + h); g.lineTo(284 + sl * p, GY + h); g.fill(); g.strokeStyle = '#7d5f3e'; g.lineWidth = 3; g.beginPath(); g.moveTo(284, GY - 2); g.lineTo(284 + sl * p, GY + h); g.lineTo(676 - sl * p, GY + h); g.lineTo(676, GY - 2); g.stroke(); }
    const m = p * (1 - fill); if (m > .02) { g.fillStyle = '#a27c54'; g.beginPath(); g.moveTo(690, GY); g.quadraticCurveTo(724, GY - 88 * m, 762, GY); g.fill(); g.fillStyle = 'rgba(70,45,20,.2)'; g.beginPath(); g.moveTo(724, GY); g.quadraticCurveTo(736, GY - 52 * m, 762, GY); g.fill(); }
  },
  found(g, p) {
    const bar = seg(p, 0, .3), c = ease(seg(p, .3, .68)), f = ease(seg(p, .7, 1)), y0 = GY + 84;
    if (f > 0) { g.fillStyle = '#ab855d'; g.fillRect(285, y0 - 86 * f, 390, 86 * f + 1); }
    if (bar > 0 && c < 1) { g.strokeStyle = '#a0522d'; g.lineWidth = 2; g.beginPath(); for (const y of [y0 - 6, y0 - 18]) { g.moveTo(X0 - 6, y); g.lineTo(X0 - 6 + (X1 - X0 + 12) * bar, y); } for (let x = X0; x <= X1; x += 17) if ((x - X0) / (X1 - X0) < bar) { g.moveTo(x, y0 - 22); g.lineTo(x, y0 - 2); } for (const x of [314, 324, 478, 482, 636, 646]) if (bar > .6) { g.moveTo(x, y0 - 20); g.lineTo(x, y0 - 20 - 72 * seg(bar, .6, 1)); } g.stroke(); }
    if (c > 0) { g.fillStyle = CON; const m = 24 * seg(c, 0, .5); g.fillRect(X0 - 10, y0 - m, X1 - X0 + 20, m); const w = 64 * seg(c, .5, 1); for (const [a, b] of [[X0, 328], [475, 485], [632, X1]]) g.fillRect(a, y0 - 22 - w, b - a, w); }
    if (f > 0) { g.globalAlpha *= f; g.fillStyle = CON2; g.fillRect(X0, F1, X1 - X0, 12); g.fillStyle = EDGE; g.fillRect(X0, F1 + 11, X1 - X0, 1.5); g.globalAlpha /= f; }
  },
  frameBack(g, p) {
    const a = seg(p, 0, .3), c = seg(p, .42, .72);
    if (a > 0) backWall(g, F1 - (F1 - C1) * a, F1, '#dde2e8', ROOMS.slice(0, 2)); if (c > 0) backWall(g, F2 - (F2 - C2) * c, F2, '#dde2e8', ROOMS.slice(2));
  },
  frame(g, p, paint = 0) {
    const a = seg(p, 0, .3), b = seg(p, .3, .42), c = seg(p, .42, .72), d = seg(p, .72, .85), e = seg(p, .85, 1);
    const col = (y1, y0, k) => { const h = (y1 - y0) * k; if (k <= 0) return; for (const [x, w] of [[X0, 18], [475, 10], [632, 18]]) { if (k < 1) { g.strokeStyle = '#a0522d'; g.lineWidth = 2; g.beginPath(); for (let i = 3; i < w; i += 6) { g.moveTo(x + i, y1 - h); g.lineTo(x + i, Math.max(y0 - 8, y1 - h - 22)); } g.stroke(); } g.fillStyle = CON; g.fillRect(x, y1 - h, w, h); } };
    col(F1, C1, a); col(F2, C2, c);
    const slab = (y, k) => { if (k <= 0) return; g.save(); g.globalAlpha *= k; g.translate(0, -34 * (1 - ease(k))); g.fillStyle = CON2; g.fillRect(X0, y, X1 - X0, 12); g.fillStyle = EDGE; g.fillRect(X0, y + 11, X1 - X0, 1.5); g.restore(); };
    slab(F2, b); slab(RT, d);
    if (e > 0) { g.fillStyle = CON; const h = (RT - PT) * e; g.fillRect(X0, RT - h, 12, h); g.fillRect(X1 - 12, RT - h, 12, h); }
    if (paint > 0) { g.save(); g.beginPath(); g.rect(X0 - 2, PT, X1 - X0 + 4, (F1 + 12 - PT) * paint); g.clip(); g.fillStyle = '#f0a868'; for (const [x, w, y] of [[X0, 12, PT], [X1 - 12, 12, PT], [X0, 18, RT], [632, 18, RT]]) g.fillRect(x, y, w, F1 + 12 - y); g.fillStyle = '#fff3e2'; g.fillRect(X0, RT, X1 - X0, 5); g.fillRect(X0, F2, X1 - X0, 4); g.restore(); }
  },
  pipe(g, p) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#f59e0b'; g.lineWidth = 3.5; const e = seg(p, 0, .6);
    line(g, [[340, F1], [340, C1 + 8], [401, C1 + 8], [401, C1 + 2]], e); line(g, [[340, C1 + 8], [470, C1 + 8], [558, C1 + 8], [558, C1 + 2]], e); line(g, [[340, F1], [340, C2 + 8], [401, C2 + 8], [401, C2 + 2]], e); line(g, [[340, C2 + 8], [558, C2 + 8], [558, C2 + 2]], e);
    g.strokeStyle = '#3b82f6'; g.lineWidth = 5; const w = seg(p, .3, .95); line(g, [[626, GY + 60], [626, F2 - 22], [596, F2 - 22]], w); line(g, [[626, F1 - 26], [596, F1 - 26]], w);
    if (p > 0) { g.fillStyle = '#64748b'; g.fillRect(333, F1 - 44, 14, 18); }
  },
  insul(g, p) {
    ROOMS.forEach((r, i) => { const k = seg(p * 4 - i, 0, 1); if (k <= 0) return; backWall(g, r[3] - (r[3] - r[2]) * k, r[3], '#f7cfd8', [r]); g.save(); g.beginPath(); g.rect(r[0], r[3] - (r[3] - r[2]) * k, r[1] - r[0], r[3]); g.clip(); g.beginPath(); g.rect(r[0], r[2], r[1] - r[0], r[3] - r[2]); holes(g); g.clip('evenodd'); g.strokeStyle = '#eaa5b4'; g.lineWidth = 1.5; g.beginPath(); for (let x = r[0] - 60; x < r[1]; x += 14) { g.moveTo(x, r[3]); g.lineTo(x + 60, r[2] - 10); } g.stroke(); g.restore(); });
  },
  paper(g, p) {
    const C = ['#e9f1dc', '#fbf0d9', '#dfeaf8', '#e3f3f1'];
    ROOMS.forEach((r, i) => { const k = seg(p * 5 - i, 0, 1); if (k <= 0) return; backWall(g, r[2], r[2] + (r[3] - r[2]) * k, C[i], [r]); if (k === 1) { g.fillStyle = i === 3 ? '#a9c9d6' : '#c99a63'; g.fillRect(r[0], r[3] - 5, r[1] - r[0], 5); } });
    const q = seg(p, .8, 1); if (q <= 0) return; g.save(); g.globalAlpha *= q; g.translate(0, -10 * (1 - q));
    g.fillStyle = '#d98c6a'; rr(g, 352, F1 - 35, 78, 24, 6); g.fill(); g.fillStyle = '#c47654'; rr(g, 346, F1 - 23, 90, 17, 5); g.fill(); // 소파
    g.fillStyle = '#c2703d'; g.fillRect(448, F1 - 18, 14, 13); g.fillStyle = '#3f9b57'; g.beginPath(); g.ellipse(455, F1 - 30, 9, 14, 0, 0, 7); g.fill();
    g.fillStyle = '#f8fafc'; g.fillRect(566, F1 - 32, 58, 27); g.fillStyle = '#94a3b8'; g.fillRect(562, F1 - 35, 66, 4); g.strokeStyle = '#64748b'; g.lineWidth = 3; g.beginPath(); g.moveTo(600, F1 - 35); g.lineTo(600, F1 - 46); g.lineTo(590, F1 - 46); g.stroke(); // 싱크대
    g.fillStyle = '#8b5e3c'; g.fillRect(346, F2 - 14, 104, 9); g.fillStyle = '#fff'; g.fillRect(348, F2 - 26, 100, 13); g.fillStyle = '#7dbcf0'; g.fillRect(376, F2 - 28, 72, 15); g.fillStyle = '#8b5e3c'; g.fillRect(343, F2 - 40, 6, 35); // 침대
    g.fillStyle = '#fff'; rr(g, 520, F2 - 27, 84, 22, 10); g.fill(); g.strokeStyle = '#9fb3c8'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#bfe3f7'; g.fillRect(528, F2 - 26, 68, 5); // 욕조
    g.restore();
  },
  window(g, p) {
    const n = 5; [...WINS, DOOR].forEach(([a, b, c, d], i) => { const k = ease(seg(p * n - i, 0, 1)); if (k <= 0) return; g.save(); g.globalAlpha *= k; g.translate(0, -16 * (1 - k));
      if (i < 4) { g.fillStyle = 'rgba(176,216,244,.75)'; g.fillRect(a, c, b - a, d - c); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(a, c, b - a, d - c); g.beginPath(); g.moveTo((a + b) / 2, c); g.lineTo((a + b) / 2, d); g.stroke(); g.strokeStyle = '#7f8ea3'; g.lineWidth = 1; g.strokeRect(a - 3, c - 3, b - a + 6, d - c + 6); } else { g.fillStyle = '#9a6234'; g.fillRect(a, c, b - a, d - c); g.fillStyle = '#facc15'; g.beginPath(); g.arc(b - 7, (c + d) / 2, 2.6, 0, 7); g.fill(); } g.restore(); });
  },
  roof(g, p) { if (p > 0) { g.fillStyle = '#2f9e6b'; g.fillRect(X0 + 12, RT - 5, (X1 - X0 - 24) * p, 6); } },
  scaffold(g, a) {
    if (a <= 0) return; g.save(); g.globalAlpha *= a; g.strokeStyle = '#64748b'; g.lineWidth = 3;
    for (const [x, w] of [[270, 34], [656, 34]]) { g.beginPath(); for (const i of [0, w]) { g.moveTo(x + i, GY); g.lineTo(x + i, PT - 6); } for (const y of [380, 326, 272, 218]) { g.moveTo(x, y); g.lineTo(x + w, y); } g.stroke(); g.lineWidth = 1.5; g.beginPath(); for (const y of [GY, 326]) { g.moveTo(x, y); g.lineTo(x + w, y - 54); g.moveTo(x + w, y - 54); g.lineTo(x, y - 108); } g.stroke(); g.lineWidth = 3; g.fillStyle = '#c08a4e'; for (const y of [380, 326, 272, 218]) g.fillRect(x - 3, y - 3, w + 6, 4); }
    g.restore();
  },
  yard(g, p) {
    if (p <= 0) return; const k = ease(seg(p, .25, 1));
    g.fillStyle = '#86c46c'; g.fillRect(30, GY - 4, 240 * seg(p, 0, .4), 9); g.fillRect(690, GY - 4, 240 * seg(p, 0, .4), 9);
    for (const [x, s] of [[120, 1], [212, .72], [748, .78], [842, 1.05]]) if (k > 0) tree(g, x, GY - 2, s * k);
    if (p > .6) { const c = ['#ef6f6c', '#f7b538', '#e07be0']; for (let i = 0; i < 9; i++) { const x = 252 - i * 9 + (i > 4 ? 480 : 0); g.fillStyle = '#4f9a53'; g.fillRect(x, GY - 11, 2, 9); g.fillStyle = c[i % 3]; g.beginPath(); g.arc(x + 1, GY - 13, 4, 0, 7); g.fill(); } }
  }
};
function crane(g, a, t, p) {
  if (a <= 0) return; g.save(); g.globalAlpha *= a; const x = 728, top = 70;
  g.strokeStyle = '#f0a500'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 9, GY); g.lineTo(x - 9, top); g.moveTo(x + 9, GY); g.lineTo(x + 9, top); g.moveTo(x + 90, top); g.lineTo(290, top); g.moveTo(x, top - 34); g.lineTo(340, top); g.moveTo(x, top - 34); g.lineTo(x + 84, top); g.moveTo(x - 9, top); g.lineTo(x, top - 34); g.lineTo(x + 9, top); g.moveTo(290, top + 11); g.lineTo(x - 9, top + 11); g.stroke();
  g.lineWidth = 2; g.beginPath(); for (let y = GY; y > top + 20; y -= 22) { g.moveTo(x - 9, y); g.lineTo(x + 9, y - 22); } for (let i = 290; i < x - 14; i += 20) { g.moveTo(i, top + 11); g.lineTo(i + 10, top); g.lineTo(i + 20, top + 11); } g.stroke();
  g.fillStyle = '#64748b'; g.fillRect(x + 62, top, 28, 24); g.fillStyle = '#f0a500'; g.fillRect(x - 13, top + 12, 26, 24); g.fillStyle = '#d7ebfb'; g.fillRect(x - 10, top + 15, 13, 13);
  const hx = 480 + Math.sin(t * 1.1) * 120, hy = (p < .42 ? 250 : 150) + Math.sin(t * 1.7) * 26; g.strokeStyle = '#475569'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx, top + 12); g.lineTo(hx, hy); g.lineTo(hx - 24, hy + 16); g.moveTo(hx, hy); g.lineTo(hx + 24, hy + 16); g.stroke(); g.fillStyle = CON; g.fillRect(hx - 32, hy + 16, 64, 9); g.restore();
}
const between = p => (p > 0 && p < 1 ? Math.min(1, p * 8, (1 - p) * 8) : 0);

/* p: { start,temp,dig,found,frame,pipe,window,roof,insul,paper,paint,yard,check }
   o: { t, ghost: { k, a } 순서가 틀렸을 때 잠깐 비치는 모습, stamp: 준공 글자 } */
export function drawSite(g, cw, ch, q, o = {}) {
  const t = o.t || 0, p = k => q[k] || 0, flat = ch / cw < .55;
  const s = ch / (flat ? 480 : 530);
  g.save(); g.clearRect(0, 0, cw, ch); g.translate(cw / 2, 0); g.scale(s, s); g.translate(-W / 2, -30);
  backdrop(g);
  const off = p('yard');
  L.temp(g, p('temp'), off); L.start(g, p('start'), off);
  const fill = seg(p('found'), .7, 1); L.dig(g, p('dig'), fill); if (p('found')) L.found(g, p('found'));
  crane(g, between(p('frame')), t, p('frame'));
  const inside = () => { L.frameBack(g, p('frame')); if (p('pipe')) L.pipe(g, p('pipe')); if (p('insul')) L.insul(g, p('insul')); if (p('paper')) L.paper(g, p('paper')); if (p('pipe') > .75) lamps(g, p('paper')); if (p('window')) L.window(g, p('window')); };
  inside(); L.frame(g, p('frame'), p('paint')); L.roof(g, p('roof')); L.scaffold(g, between(p('paint'))); L.yard(g, off);
  /* 일하는 사람과 장비 */
  if (between(p('start'))) { man(g, 690, GY, t, { tool: 'shovel', flip: true }); man(g, 640, GY, t + 1, { tool: 'shovel' }); }
  if (between(p('temp'))) man(g, 60 + 860 * p('temp'), GY + 2, t, { tool: 'hammer' });
  if (between(p('dig'))) { digger(g, 236, GY, t * .7); man(g, 600, GY + 84 * p('dig'), t, { tool: 'shovel' }); }
  if (between(p('found'))) { const f = p('found'); if (f > .26 && f < .74) { mixer(g, 268, GY, t); g.strokeStyle = '#94a3b8'; g.lineWidth = 7; g.beginPath(); g.moveTo(262, GY - 34); g.lineTo(322, GY + 22); g.stroke(); g.fillStyle = CON; g.fillRect(320, GY + 22, 6, 40); } man(g, f < .7 ? 560 : 700, f < .7 ? GY + 62 : GY, t, { tool: f < .3 ? 'hammer' : 'shovel' }); }
  if (between(p('frame'))) { const f = p('frame'); man(g, 400, f < .42 ? F1 : F2, t, { tool: 'hammer' }); man(g, 580, f < .42 ? F1 : f < .85 ? F2 : RT, t + 2, { tool: 'hammer', flip: true }); }
  if (between(p('pipe'))) { const f = p('pipe'); man(g, f < .5 ? 356 : 600, f < .5 ? F1 : F2, t, { tool: 'hammer', vest: '#2563eb' }); }
  if (between(p('window'))) { const i = Math.min(4, Math.floor(p('window') * 5)), w = [...WINS, DOOR][i]; man(g, w[0] - 8, w[3] > F2 + 10 ? F1 : F2, t, { tool: 'hammer', vest: '#0d9488' }); }
  if (between(p('roof'))) man(g, X0 + 26 + (X1 - X0 - 60) * p('roof'), RT, t, { tool: 'roller', vest: '#0d9488' });
  if (between(p('insul'))) { const r = ROOMS[Math.min(3, Math.floor(p('insul') * 4))]; man(g, r[0] + 60, r[3], t, { tool: 'hammer', vest: '#0d9488' }); }
  if (between(p('paper')) && p('paper') < .85) { const r = ROOMS[Math.min(3, Math.floor(p('paper') * 5))]; man(g, r[0] + 74, r[3], t, { tool: 'roller', vest: '#0d9488' }); }
  if (between(p('paint'))) { const y = [218, 272, 326, 380][Math.min(3, Math.floor(p('paint') * 4))]; man(g, 284, y, t, { tool: 'roller', vest: '#0d9488' }); man(g, 676, y, t + 1, { tool: 'roller', vest: '#0d9488', flip: true }); }
  if (between(off)) { man(g, 176, GY, t, { tool: 'shovel', vest: '#0d9488' }); man(g, 796, GY, t + 1, { tool: 'shovel', vest: '#0d9488', flip: true }); }
  if (p('check')) { man(g, 700, GY, t, { tool: 'board', vest: '#7c3aed', hat: '#fff', flip: true, busy: p('check') < 1 }); const k = ease(seg(p('check'), .5, 1)); if (k > 0) { g.save(); g.translate(480, 150); g.scale(2 - k, 2 - k); g.globalAlpha *= k; g.fillStyle = '#fff'; rr(g, -66, -27, 132, 54, 14); g.fill(); g.strokeStyle = '#dc2626'; g.lineWidth = 5; g.stroke(); label(g, '준공 합격', 0, 1, 26, '#dc2626', 'center', 800); g.restore(); } }
  /* 순서가 틀렸을 때: 하려던 일이 흐리게 비쳤다가 사라진다 */
  const gh = o.ghost; if (gh && gh.a > 0) {
    g.save(); g.globalAlpha = .55 * gh.a; g.translate(MX, GY); g.translate(Math.sin(t * 34) * 3 * gh.a, 0);
    if (gh.k === 'frame') g.rotate(.13 * (1 - gh.a * .4)); g.translate(-MX, -GY);
    if (gh.k === 'temp') L.temp(g, 1); if (gh.k === 'dig') { L.dig(g, 1); man(g, 560, GY + 84, t, { busy: false }); } if (gh.k === 'found') L.found(g, .69); if (gh.k === 'frame') { L.frameBack(g, 1); L.frame(g, 1); } if (gh.k === 'pipe') L.pipe(g, 1); if (gh.k === 'finish') { L.paper(g, 1); L.window(g, 1); } if (gh.k === 'done') { L.frameBack(g, 1); L.paper(g, 1); L.window(g, 1); L.frame(g, 1, 1); }
    g.restore(); g.save(); g.globalAlpha = gh.a; g.strokeStyle = '#dc2626'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(446, 286); g.lineTo(514, 354); g.moveTo(514, 286); g.lineTo(446, 354); g.stroke(); g.restore();
  }
  g.restore();
}
function lamps(g, p) { const lit = seg(p, .85, 1); for (const [x, y] of [[401, C1], [558, C1], [401, C2], [558, C2]]) { g.strokeStyle = '#475569'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 13); g.stroke(); if (lit) { g.fillStyle = `rgba(255,226,120,${.3 * lit})`; g.beginPath(); g.arc(x, y + 18, 20, 0, 7); g.fill(); } g.fillStyle = lit ? '#ffd84d' : '#e2e8f0'; g.beginPath(); g.arc(x, y + 18, 5, 0, 7); g.fill(); } }

/* ---------- ② 콘크리트 바닥 ----------
   s: { season, pour 0~1, day, s 단단하기, strip 0~1 거푸집 떼기, r 결과, fall 0~1 } */
const SY = 480, TOP = 236, TH = 40, XA = 190, XB = 770;
export function drawSlab(g, cw, ch, s, t) {
  const k = Math.min(cw / W, ch / H), win = s.season === 'winter';
  g.save(); g.clearRect(0, 0, cw, ch); g.translate((cw - W * k) / 2, 0); g.scale(k, k);
  sky(g, -300, 1260, -50, SY, { winter: win }); soil(g, -300, 1260, SY, 620, { snow: win }); tree(g, 88, SY - 2, 1.15, win); tree(g, 884, SY - 2, .95, win);
  if (!win) { g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(872, 74, 30, 0, 7); g.fill(); g.fillStyle = 'rgba(255,211,77,.28)'; g.beginPath(); g.arc(872, 74, 44, 0, 7); g.fill(); }
  const e = ease(s.strip), sag = s.r === 1 ? 26 * ease(s.fall) : 0, down = s.r === 2 ? s.fall * s.fall : 0;
  /* 기둥 */
  g.fillStyle = CON; for (const x of [XA, XB - 46]) { g.fillRect(x, TOP + TH, 46, SY - TOP - TH + 2); g.fillStyle = 'rgba(60,70,90,.12)'; g.fillRect(x + 32, TOP + TH, 14, SY - TOP - TH + 2); g.fillStyle = CON; }
  /* 받침 기둥과 거푸집: 떼면 아래로 내려가 옆으로 빠진다 */
  if (e < 1) { g.save(); g.globalAlpha *= 1 - seg(e, .6, 1);
    g.strokeStyle = '#d97706'; g.lineWidth = 8; g.beginPath(); for (let i = 0; i < 6; i++) { const x = 276 + i * 82, a = e * (i % 2 ? 1 : -1) * .5; g.moveTo(x, SY); g.lineTo(x + Math.sin(a) * 190, SY - 192 * Math.cos(a) * (1 - e * .25)); } g.stroke();
    g.fillStyle = '#c99a63'; g.fillRect(XA + 46, TOP + TH + e * 120, XB - XA - 92, 13); g.fillStyle = '#a8793f'; for (let x = XA + 60; x < XB - 60; x += 48) g.fillRect(x, TOP + TH + 10 + e * 120, 30, 6);
    if (e === 0) { g.fillStyle = '#c99a63'; g.fillRect(XA - 10, TOP - 4, 10, TH + 10); g.fillRect(XB, TOP - 4, 10, TH + 10); } g.restore(); }
  /* 철근과 콘크리트 */
  const wet = [118, 128, 142], dry = [199, 205, 213], m = clamp((s.s || 0) / .7, 0, 1), col = `rgb(${wet.map((v, i) => Math.round(v + (dry[i] - v) * m)).join()})`;
  const bars = (x0, x1, f) => { g.strokeStyle = '#a0522d'; g.lineWidth = 3; g.beginPath(); for (const d of [10, TH - 9]) { g.moveTo(x0, f(x0) + d); for (let x = x0; x <= x1; x += 12) g.lineTo(x, f(x) + d); } g.stroke(); };
  if (down > 0) { // 가운데가 부러져 떨어진다
    for (const sd of [-1, 1]) { g.save(); const px = sd < 0 ? XA + 46 : XB - 46; g.translate(px, TOP + TH); g.rotate(-sd * .78 * Math.min(1, down * 1.15)); g.translate(-px, -(TOP + TH)); g.fillStyle = col; g.beginPath(); if (sd < 0) { g.moveTo(XA, TOP); g.lineTo(474, TOP); g.lineTo(484, TOP + 14); g.lineTo(470, TOP + 26); g.lineTo(478, TOP + TH); g.lineTo(XA, TOP + TH); } else { g.moveTo(XB, TOP); g.lineTo(478, TOP); g.lineTo(488, TOP + 14); g.lineTo(474, TOP + 26); g.lineTo(482, TOP + TH); g.lineTo(XB, TOP + TH); } g.fill(); g.restore(); }
    const r = rnd(5); g.fillStyle = `rgba(150,158,170,${.55 * (1 - seg(s.fall, .6, 1) * .6)})`; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(480 + (r() - .5) * 380 * s.fall, SY - 8 - r() * 90 * s.fall, 8 + r() * 24 * s.fall, 0, 7); g.fill(); } g.fillStyle = col; for (let i = 0; i < 16; i++) g.fillRect(400 + r() * 160, Math.min(SY - 9, TOP + 40 + r() * 60 + down * 260), 8 + r() * 12, 8);
  } else {
    const f = x => TOP + sag * Math.sin(Math.PI * clamp((x - XA - 46) / (XB - XA - 92), 0, 1));
    const c = ease(s.pour); if (c < 1) bars(XA + 6, XB - 6, f);
    if (c > 0) { g.save(); g.beginPath(); g.rect(0, TOP + TH * (1 - c) - 2, W, 400); g.clip(); g.fillStyle = col; g.beginPath(); g.moveTo(XA, f(XA)); for (let x = XA; x <= XB; x += 10) g.lineTo(x, f(x)); for (let x = XB; x >= XA; x -= 10) g.lineTo(x, f(x) + TH); g.fill(); g.restore(); }
    if (sag > 4) { g.strokeStyle = '#3f4752'; g.lineWidth = 2.5; g.beginPath(); for (const [x, h] of [[480, 30], [444, 22], [518, 24], [408, 14], [556, 15]]) { const y = f(x) + TH; g.moveTo(x, y); g.lineTo(x + 4, y - h * .4); g.lineTo(x - 3, y - h * .7); g.lineTo(x + 3, y - h); } g.stroke(); }
  }
  /* 붓는 중: 펌프 호스 */
  if (s.pour > 0 && s.pour < 1) { const x = XA + 60 + (XB - XA - 120) * s.pour; g.strokeStyle = '#475569'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(960, 60); g.quadraticCurveTo(x + 60, 20, x, 150); g.stroke(); g.fillStyle = '#7f8894'; g.fillRect(x - 6, 152, 12, TOP - 150); man(g, x + 44, TOP + 2, t, { tool: 'shovel', flip: true }); }
  else if (s.r === 0 && s.fall > 0) { man(g, 430, TOP, t, { busy: false }); man(g, 530, TOP, t, { flip: true, vest: '#2563eb', busy: false }); }
  if (win) { const r = rnd(3); g.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { const x = r() * 1000 - 20, v = 26 + r() * 30; g.beginPath(); g.arc(x + Math.sin(t + i) * 9, (r() * 500 + t * v) % 480, 2 + r() * 2, 0, 7); g.fill(); } }
  /* 날짜 */
  if (s.day != null) { g.fillStyle = '#fff'; rr(g, 412, 66, 136, 92, 12); g.fill(); g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; g.stroke(); g.fillStyle = win ? '#2563eb' : '#e4572e'; g.beginPath(); g.roundRect(412, 66, 136, 26, [12, 12, 0, 0]); g.fill(); label(g, '콘크리트 붓고', 480, 80, 15, '#fff'); label(g, `${Math.floor(s.day)}일`, 480, 126, 40, '#1d2433', 'center', 800); }
  g.restore();
}
