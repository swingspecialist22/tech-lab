/* 기술 실습실 · 건설 › 탄소 제로 도시 만들기 (그림)
   비스듬히 내려다본 7×7 도시. 화면 좌표 700×504, 칸의 뒤쪽 꼭짓점이 (r, c). 뒤에서 앞으로 차례로 그린다 */
import { N, id, rc, inside, near, isRoad, PEOPLE, tall, hot, down, carbon, ZERO, CARBON } from './data.js';
export const W = 700, H = 504;
const A = 46, B = 24, OX = 350, TAU = Math.PI * 2, INK = '#4a4742', FONT = 'Pretendard, "Malgun Gothic", sans-serif', clamp = (v, a, b) => Math.min(b, Math.max(a, v));
let OY = 74, PX = 15, SC = 1;
export const P = (r, c, z = 0) => [OX + (c - r) * A, OY + (c + r) * B - z];
export function begin(g, w, h, oy = 74, sky = ['#e6f3fb', '#f4f7ee']) {
  SC = Math.min(w / W, h / H); OY = oy; PX = Math.max(14.5, 11.5 * Math.min(2, devicePixelRatio || 1) / SC); g.setTransform(1, 0, 0, 1, 0, 0);
  const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, sky[0]); b.addColorStop(1, sky[1]); g.fillStyle = b; g.fillRect(0, 0, w, h);
  g.setTransform(SC, 0, 0, SC, (w - W * SC) / 2, (h - H * SC) / 2); g.lineCap = 'round'; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
}
/* 누른 자리의 칸. high: 칸마다의 높이(px) */
export function cellAt(x, y, high) {
  for (let i = N * N - 1; i >= 0; i--) { const [r, c] = rc(i), z = high ? high[i] : 0, u = (x - OX) / A, v = (y + z - OY) / B; if (Math.floor((u + v) / 2) === c && Math.floor((v - u) / 2) === r) return i; }
  return -1;
}
export function bodyAt(x, y, m, size) { for (let i = N * N - 1; i >= 0; i--) { const h = size[m[i]]; if (!h) continue; const [r, c] = rc(i), [cx, cy] = P(r + .5, c + .5), d = Math.abs(x - cx); if (d < A * .72 && y > cy - h - B * .5 + d * B / A * .5 && y < cy + B * .8 - d * B / A) return i; } return -1; }

/* ---------- 기본 모양 ---------- */
function poly(g, p, fill, line, w = 1.3) { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } }
const tile = (g, r, c, fill, z = 0, line = 'rgba(70,80,50,.14)', w = 1, k = 0) => poly(g, [P(r + k, c + k, z), P(r + k, c + 1 - k, z), P(r + 1 - k, c + 1 - k, z), P(r + 1 - k, c + k, z)], fill, line, w);
const dot = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
/* 상자: 뒤 꼭짓점 (r0, c0), 앞 꼭짓점 (r1, c1), 바닥 z, 높이 h, [윗면, 왼쪽 면, 오른쪽 면] */
function box(g, r0, c0, r1, c1, z, h, [t, l, d], line = INK) {
  poly(g, [P(r1, c0, z), P(r1, c1, z), P(r1, c1, z + h), P(r1, c0, z + h)], l, line); poly(g, [P(r1, c1, z), P(r0, c1, z), P(r0, c1, z + h), P(r1, c1, z + h)], d, line);
  poly(g, [P(r0, c0, z + h), P(r0, c1, z + h), P(r1, c1, z + h), P(r1, c0, z + h)], t, line);
}
function panes(g, r0, c0, r1, c1, z, h, nx, ny, on, off) { // 두 벽의 창문
  for (let k = 0; k < ny; k++) for (let j = 0; j < nx; j++) {
    const a = (j + .22) / nx, b = (j + .78) / nx, y0 = z + h * (k + .28) / ny, y1 = z + h * (k + .78) / ny, L = c1 - c0, D = r1 - r0;
    poly(g, [P(r1, c0 + a * L, y0), P(r1, c0 + b * L, y0), P(r1, c0 + b * L, y1), P(r1, c0 + a * L, y1)], (j * 7 + k * 5) % 3 ? on : off); poly(g, [P(r1 - a * D, c1, y0), P(r1 - b * D, c1, y0), P(r1 - b * D, c1, y1), P(r1 - a * D, c1, y1)], (j * 5 + k * 3) % 4 ? off : on);
  }
}
export function tree(g, r, c, z = 0, s = 1, col = '#5fae5a') { const [x, y] = P(r, c, z); g.fillStyle = '#8a6743'; g.fillRect(x - 1.8 * s, y - 9 * s, 3.6 * s, 9 * s); dot(g, x, y - 17 * s, 9.5 * s, '#4b8f49'); dot(g, x - 1.5 * s, y - 18.5 * s, 8 * s, col); dot(g, x - 4 * s, y - 21 * s, 3 * s, 'rgba(255,255,255,.28)'); }
export function pill(g, t, x, y, bg = '#fff', fg = '#33312d', k = 1) { const z = PX * k; g.font = `700 ${z}px ${FONT}`; const w = g.measureText(t).width + z * .95, h = z * 1.55; x = clamp(x, w / 2 + 3, W - w / 2 - 3); g.fillStyle = bg; g.strokeStyle = 'rgba(60,55,45,.25)'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.stroke(); g.fillStyle = fg; g.fillText(t, x, y + z * .05); }
function puff(g, x, y, s, a) { g.globalAlpha = a; for (const [dx, dy, r] of [[-6, 1, 5], [0, -3, 6.5], [6, 1, 5], [0, 3, 5]]) dot(g, x + dx * s, y + dy * s, r * s, '#8d8b88'); g.globalAlpha = 1; }
function cloud(g, x, y, n, t) { const s = (.86 + n * .07) * Math.max(1, PX / 17); y += Math.sin(t * 2 + x) * 2; g.fillStyle = 'rgba(60,58,55,.9)'; for (const k of [1.8, 0]) { g.fillStyle = k ? '#5b5854' : '#8b8782'; for (const [dx, dy, r] of [[-12, 3, 8], [-4, -5, 10], [7, -3, 9], [13, 4, 7], [0, 4, 10]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s + k, 0, TAU); g.fill(); } } g.fillStyle = '#fff'; g.font = `800 ${PX * 1.08}px ${FONT}`; g.fillText(n, x, y + 1); }

/* ---------- 건물 ---------- */
export const TALL = { h: 30, a: 46, A: 66, X: 62, s: 34, m: 30, T: 34, f: 40 };
const WALL = { a: ['#f3f0e8', '#e2dccd', '#cfc7b4'], A: ['#eef2f6', '#d3dde7', '#b9c7d5'], X: ['#ffffff', '#f1f4f6', '#dbe2e7'], h: ['#fff', '#fbf1df', '#ecdcc0'] }, ROOF = [['#e07a5f', '#c96549'], ['#6d9dc5', '#5785ad'], ['#e0a458', '#c78c42'], ['#7fb285', '#689a6e']];
function house(g, r, c, z, tone, k = 0) {
  const a = .22 + k, b = .78 - k; box(g, r + a, c + a, r + b, c + b, z, 15, WALL.h); poly(g, [P(r + b, c + .43, z), P(r + b, c + .57, z), P(r + b, c + .57, z + 10), P(r + b, c + .43, z + 10)], '#8a6743'); poly(g, [P(r + .6, c + b, z + 5), P(r + .4, c + b, z + 5), P(r + .4, c + b, z + 11), P(r + .6, c + b, z + 11)], '#a9d4ee', INK, .8);
  const e = .05, q = z + 15, top = P(r + .5, c + .5, q + 17), [l, d] = ROOF[tone % 4]; poly(g, [P(r + b + e, c + a - e, q), P(r + b + e, c + b + e, q), top], l, INK); poly(g, [P(r + b + e, c + b + e, q), P(r + a - e, c + b + e, q), top], d, INK);
}
export function build(g, k, r, c, o = {}) { // o: { z, solar, vent, t }
  const z = o.z || 0, i = r * N + c;
  if (k === 'h') house(g, r, c, z, i);
  if (k === 'a') { box(g, r + .17, c + .17, r + .83, c + .83, z, 40, WALL.a); panes(g, r + .17, c + .17, r + .83, c + .83, z, 40, 3, 3, '#ffe3a1', '#9cc3dd'); }
  if (k === 'A') { box(g, r + .17, c + .17, r + .83, c + .83, z, 60, WALL.A); panes(g, r + .17, c + .17, r + .83, c + .83, z, 60, 3, 5, '#ffe3a1', '#8db4d1'); }
  if (k === 'X') { box(g, r + .17, c + .17, r + .83, c + .83, z, 56, WALL.X); panes(g, r + .17, c + .17, r + .83, c + .83, z, 34, 3, 3, '#cfe6f3', '#a9cde2'); const q = (a, b, y0, y1) => poly(g, [P(r + .83, c + a, z + y0), P(r + .83, c + b, z + y0), P(r + .83, c + b, z + y1), P(r + .83, c + a, z + y1)], '#dc2626'); q(.45, .55, 37, 53); q(.36, .64, 42, 48); }
  if (k === 's') { box(g, r + .12, c + .1, r + .88, c + .9, z, 24, ['#f6dcc0', '#f0c9a0', '#ddb185']); panes(g, r + .12, c + .1, r + .88, c + .9, z, 24, 4, 2, '#bfe0f2', '#8dbbd6'); if (!o.solar) { const [x, y] = P(r + .5, c + .5, z + 24); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 20); g.stroke(); poly(g, [[x, y - 20], [x + 15, y - 15], [x, y - 10]], '#2f6fdf'); } }
  if (k === 'm') { box(g, r + .12, c + .12, r + .88, c + .88, z, 20, ['#f8efe2', '#fdf6ea', '#eadcc5']); for (let j = 0; j < 6; j++) { const a = c + .12 + j * .76 / 6, b = a + .76 / 6; poly(g, [P(r + .88, a, z + 19), P(r + .88, b, z + 19), P(r + 1, b, z + 11), P(r + 1, a, z + 11)], j % 2 ? '#fff' : '#e4572e', INK, .7); const d = r + .88 - j * .76 / 6, e = d - .76 / 6; poly(g, [P(d, c + .88, z + 19), P(e, c + .88, z + 19), P(e, c + 1, z + 11), P(d, c + 1, z + 11)], j % 2 ? '#eee' : '#c74725', INK, .7); } }
  if (k === 'f') { box(g, r + .1, c + .1, r + .9, c + .9, z, 22, ['#c9cdd2', '#aeb4bb', '#939aa3']); panes(g, r + .1, c + .1, r + .9, c + .9, z, 22, 4, 1, '#ffd98a', '#d9dee3'); for (const [a, b] of [[.25, .3], [.25, .68]]) box(g, r + a, c + b, r + a + .14, c + b + .14, z + 22, 24, ['#5b5854', '#d98b73', '#b86f59']); }
  if (k === 'T') { box(g, r + .1, c + .1, r + .9, c + .9, z, 18, ['#dfe7ee', '#f7f3ea', '#e3dccd']); box(g, r + .36, c + .36, r + .64, c + .64, z + 18, 16, ['#54718c', '#f7f3ea', '#e3dccd']); const [x, y] = P(r + .64, c + .5, z + 26); dot(g, x, y, 5, '#fff'); g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.moveTo(x, y - 3); g.lineTo(x, y); g.lineTo(x + 2.4, y); g.stroke(); }
  if (k === 'g' || k === 't') for (const [a, b, s] of [[.3, .32, .85], [.34, .72, 1], [.72, .36, 1], [.7, .74, .8]]) tree(g, r + a, c + b, z, s);
  if (k === 'forest') for (const [a, b, s] of [[.2, .22, .95], [.2, .6, 1.1], [.45, .38, 1.15], [.42, .84, .95], [.68, .16, 1], [.72, .6, 1.2], [.88, .9, .9]]) tree(g, r + a, c + b, z, s, '#6cc067');
  if (k === 'reuse') { box(g, r + .14, c + .14, r + .86, c + .86, z, 20, ['#8fd19e', '#bfe6c6', '#9ed0a8']); const [x, y] = P(r + .5, c + .5, z + 20); g.font = '24px sans-serif'; g.fillText('♻️', x, y); }
  const top = { h: 0, a: 40, A: 60, s: 24, m: 20, f: 22 }[k];
  if (o.vent) { const w = { h: 13, a: 38, A: 58 }[k], u = k === 'h' ? .22 : .17; poly(g, [P(r + 1 - u, c + u, z), P(r + 1 - u, c + 1 - u, z), P(r + 1 - u, c + 1 - u, z + w), P(r + 1 - u, c + u, z + w)], null, '#16a34a', 3); poly(g, [P(r + 1 - u, c + 1 - u, z), P(r + u, c + 1 - u, z), P(r + u, c + 1 - u, z + w), P(r + 1 - u, c + 1 - u, z + w)], null, '#16a34a', 3); }
  if (o.solar) { if (k === 'h') { const q = z + 15, [x, y] = P(r + .5, c + .5, q + 17), [a, b] = P(r + .8, c + .25, q), [d, e] = P(r + .8, c + .75, q), f = (u, v) => { const lx = a + (d - a) * u, ly = b + (e - b) * u; return [lx + (x - lx) * v, ly + (y - ly) * v]; }; poly(g, [f(.12, .12), f(.88, .12), f(.76, .62), f(.24, .62)], '#1e3a5f', '#cfe0f2', 1); }
    else for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const m = k === 'a' || k === 'A' ? .24 : .2, s = (1 - 2 * m) / 2, y = r + m + a * s, x = c + m + b * s; poly(g, [P(y + .02, x + .02, z + top + 2), P(y + .02, x + s - .02, z + top + 5), P(y + s - .02, x + s - .02, z + top + 5), P(y + s - .02, x + .02, z + top + 2)], '#1e3a5f', '#cfe0f2', 1); } }
}
function vehicle(g, r, c, along, col, bus) { const a = bus ? .3 : .17, b = bus ? .13 : .1, h = bus ? 15 : 7, [dr, dc] = along ? [b, a] : [a, b]; box(g, r - dr, c - dc, r + dr, c + dc, 2, h, col); if (bus) panes(g, r - dr, c - dc, r + dr, c + dc, 7, 8, 3, 1, '#d9f0ff', '#bfe0f5'); }
const BUSC = ['#4ade80', '#16a34a', '#15803d'], CARC = [['#f87171', '#dc2626', '#b91c1c'], ['#fbbf24', '#d97706', '#b45309'], ['#93c5fd', '#3b82f6', '#2563eb'], ['#e5e7eb', '#9ca3af', '#6b7280']];
function road(g, m, i, col = '#c3c5c9') { const [r, c] = rc(i), L = (a, b) => inside(a, b) && isRoad(m, id(a, b)); tile(g, r, c, col, 0, 'rgba(0,0,0,.05)'); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2; const h = (r % 2 === 1 && c % 2 === 0) || (L(r, c - 1) && L(r, c + 1) && c % 2 === 0); g.setLineDash([7, 7]); g.beginPath(); if (r % 2 && c % 2 === 0) { g.moveTo(...P(r + .5, c + .08)); g.lineTo(...P(r + .5, c + .92)); } if (c % 2 && r % 2 === 0) { g.moveTo(...P(r + .08, c + .5)); g.lineTo(...P(r + .92, c + .5)); } g.stroke(); g.setLineDash([]); }
function river(g, r, c, t) { tile(g, r, c, '#8fcdec', 0, '#7cbfe0'); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); for (const k of [.3, .7]) { const u = (t * .25 + k + r * .3 + c * .2) % 1; const [x, y] = P(r + k, c + .15 + u * .6); g.moveTo(x - 6, y); g.quadraticCurveTo(x, y - 4, x + 6, y); } g.stroke(); }
const isLine = i => rc(i).map(v => v % 2);
/* 자동차: 버스를 안 타는 건물마다. 옆 길을 오간다 */
function cars(m, list, t, out) {
  list.forEach((i, n) => { const j = near(i).find(q => isRoad(m, q)); if (j == null) return; const [r, c] = rc(j), along = r % 2 === 1, u = (t * .22 + n * .37) % 1, p = u * 2.4 - 1.2, y = r + .5 + (along ? .2 : p), x = c + .5 + (along ? p : .2); const [ir, ic] = [Math.floor(y), Math.floor(x)]; if (!inside(ir, ic) || !isRoad(m, id(ir, ic))) return;
    out.push({ d: y + x, f: g => { g.globalAlpha = clamp(Math.min(u, 1 - u) * 7, 0, 1); const [a, b] = P(y, x, 14); puff(g, a - (along ? 14 : -14), b - 4 - (t * 9 + n * 5) % 12, .8, .5 * g.globalAlpha); g.globalAlpha = clamp(Math.min(u, 1 - u) * 7, 0, 1); vehicle(g, y, x, along, CARC[n % 4]); g.globalAlpha = 1; } }); });
}
const flush = (g, out) => out.sort((a, b) => a.d - b.d).forEach(o => o.f(g));

/* ---------- ① 버스 길. s: { m, at, path, on(타는 건물 Set), t, go(버스 자리 0~path.length-1), bus } ---------- */
export function drawBus(g, s) {
  const { m, path, t } = s, out = [], [a, b] = rc(path[0]);
  m.forEach((k, i) => { const [r, c] = rc(i); if (k === '~') return river(g, r, c, t); if (k === '.') return road(g, m, i); tile(g, r, c, s.on.has(i) ? '#c9efc9' : k === 'g' ? '#cfe8b4' : '#e9e4d4'); });
  // 그은 길
  g.strokeStyle = 'rgba(22,163,74,.92)'; g.lineWidth = 11; g.beginPath(); path.forEach((i, n) => { const [r, c] = rc(i), p = P(r + .5, c + .5); if (n) g.lineTo(...p); else g.moveTo(...p); }); if (path.length === 1) { const p = P(a + .5, b + .5); g.lineTo(p[0] + .1, p[1]); } g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([2, 9]); g.stroke(); g.setLineDash([]);
  m.forEach((k, i) => { if ('.~'.includes(k)) return; const [r, c] = rc(i); out.push({ d: r + c + 1, f: q => build(q, k, r, c) }); });
  cars(m, m.map((k, i) => (PEOPLE[k] && !s.on.has(i) ? i : -1)).filter(i => i >= 0), t, out);
  const u = clamp(s.go || 0, 0, path.length - 1), n = Math.min(path.length - 2, Math.floor(u)), e = u - n; let y = a + .5, x = b + .5, al = a % 2 === 1; if (path.length > 1) { const [r1, c1] = rc(path[n]), [r2, c2] = rc(path[n + 1]); y = r1 + .5 + (r2 - r1) * e; x = c1 + .5 + (c2 - c1) * e; al = r1 === r2; }
  out.push({ d: y + x + .05, f: q => vehicle(q, y, x, al, BUSC, true) }); flush(g, out);
  // 건물에 가려진 길도 흐리게 비쳐 보이게
  g.globalAlpha = .5; g.strokeStyle = '#16a34a'; g.lineWidth = 5; g.beginPath(); path.forEach((i, n) => { const [r, c] = rc(i), p = P(r + .5, c + .5); if (n) g.lineTo(...p); else g.moveTo(...p); }); g.stroke(); g.globalAlpha = 1;
  if (s.next) for (const i of s.next) { const [r, c] = rc(i), [x, y] = P(r + .5, c + .5), z = 5 + Math.sin(t * 5) * 1.6; dot(g, x, y, z + 2.5, '#fff'); dot(g, x, y, z, '#16a34a'); }
  m.forEach((k, i) => { if (!PEOPLE[k] && k !== 'T') return; const [r, c] = rc(i), [px, py] = P(r + .5, c + .5, TALL[k] + 9), on = s.on.has(i); if (k === 'T') pill(g, '역', px, py, '#33312d', '#fff'); else if (s.label !== false) pill(g, PEOPLE[k] + '명', px, py, on ? '#16a34a' : '#fff', on ? '#fff' : '#33312d'); });
}

/* ---------- ② 바람길. s: { m, t, sel, drop(움직인 칸), dt } ---------- */
export function drawWind(g, s) {
  const { m, t } = s, bad = new Set(hot(m)), stop = Array.from({ length: N }, (_, r) => { for (let c = 0; c < N; c++) if (tall(m[id(r, c)])) return c; return N; }); // 줄마다 바람이 멈추는 칸
  for (const [a, w, z, col] of [[4.6, 2.9, 62, '#8fbf8a'], [1.9, 3.2, 84, '#7fb37c'], [-.5, 2.9, 70, '#8fbf8a']]) { poly(g, [P(a + w, -.1), P(a + w * .55, -.1, z), P(a, -.1)], col, '#5d8f5c'); poly(g, [P(a + w * .55, -.1, z), P(a + w * .66, -.1, z * .74), P(a + w * .53, -.1, z * .8), P(a + w * .43, -.1, z * .74)], '#fff'); }
  for (let i = 0; i < N * N; i++) { const [r, c] = rc(i), k = m[i]; tile(g, r, c, bad.has(i) ? '#ffb9a6' : k === 'h' ? '#bfe9d2' : tall(k) ? '#ddd8c9' : c > stop[r] ? '#f5e2bd' : '#d3ecd2'); if (s.sel >= 0 && k === '.') tile(g, r, c, 'rgba(255,255,255,.35)', 0, '#bf5029', 1.6, .1); }
  for (let r = 0; r < N; r++) {
    const end = stop[r];
    for (let c = 0; c < N; c++) { const i = id(r, c), k = m[i]; if (k === '.') continue; const up = i === s.sel ? 9 + Math.sin(t * 6) * 3 : i === s.drop ? Math.max(0, 26 - s.dt * 130) : 0; if (i === s.sel) tile(g, r, c, 'rgba(191,80,41,.35)', 0, '#bf5029', 2.5); build(g, k, r, c, { z: up }); }
    // 줄마다 부는 바람: 높은 건물 앞에서 멈춘다
    const to = end === N ? N + .35 : end + .1; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3.4; g.setLineDash([26, 20]); g.lineDashOffset = -t * 70;
    for (const k of [.36, .66]) { g.beginPath(); for (let q = 0; q <= 24; q++) { const c = -.2 + (to + .2) * q / 24, p = P(r + k, c, 17 + Math.sin(c * 2.2 + t * 3 + k * 6) * 2.5); if (q) g.lineTo(...p); else g.moveTo(...p); } g.strokeStyle = 'rgba(66,140,190,.55)'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
    g.setLineDash([]); const [ax, ay] = P(r + .5, to, 17); if (end === N) poly(g, [[ax + 13, ay + 7], [ax - 1, ay - 8], [ax - 7, ay + 8]], '#4aa3d4');
  }
  for (const i of bad) { const [r, c] = rc(i), [x, y] = P(r + .5, c + .5, 40); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.75)'; for (const w of [0, 1]) { for (const d of [-9, 0, 9]) { g.beginPath(); for (let q = 0; q <= 8; q++) { const yy = y - q * 1.7 - (t * 8) % 5, xx = x + d + Math.sin(q * .9 + t * 4) * 2.4; if (q) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke(); } g.lineWidth = 2.8; g.strokeStyle = '#dc4a28'; } } // 더운 집 표시는 건물에 가리지 않게 맨 위에
  pill(g, '산바람', ...P(6.1, -.55, 62), '#33312d', '#fff');
}

/* ---------- ③ 빗물. s: { q, put, res, show(물길 보이기 0~1), rain, t, over } ---------- */
const STEP = 8, zAt = (q, i) => q.high[i] * STEP + 6; export const heights = q => q.high.map((h, i) => zAt(q, i));
export function drawRain(g, s) {
  const { q, put, res, t } = s, wet = new Set(s.over ? res.wet : []), mid = (i, z = 1) => { const [r, c] = rc(i); return P(r + .5, c + .5, zAt(q, i) + z); };
  const red = new Set(); if (wet.size) for (let i = 0; i < N * N; i++) for (let j = down(q.high, i); j >= 0; j = down(q.high, j)) if (wet.has(j)) { red.add(i); break; } // 잠긴 집으로 가는 물길은 빨갛게
  const has = i => res.f[i] >= (red.has(i) ? 1 : 3), wide = i => (red.has(i) ? clamp(res.f[i] * .62, 5, 15) : clamp(res.f[i] * .62, 0, 15)), hue = i => (red.has(i) ? '#e0402f' : wet.size ? '#79bbe6' : '#3f9fe0');
  for (let i = 0; i < N * N; i++) {
    const [r, c] = rc(i), k = q.map[i], z = zAt(q, i), p = put[i], col = p === 'garden' ? '#8fd08a' : p === 'pond' ? '#bfe3ad' : k === 'r' ? '#a9abb0' : k === 'h' ? '#e6dfcb' : '#cfe6b2';
    const l = k === 'r' ? '#85878c' : '#b99a72', d = k === 'r' ? '#74767b' : '#a48660'; poly(g, [P(r + 1, c, 0), P(r + 1, c + 1, 0), P(r + 1, c + 1, z), P(r + 1, c, z)], l); poly(g, [P(r + 1, c + 1, 0), P(r, c + 1, 0), P(r, c + 1, z), P(r + 1, c + 1, z)], d); tile(g, r, c, col, z, 'rgba(70,60,40,.22)');
    if (s.pick && k === '.' && !p) { const [x, y] = mid(i); dot(g, x, y, 2.4, 'rgba(60,90,40,.35)'); }
    // 물길: 이 칸으로 들어온 물과 나가는 물
    if (s.show > 0 && p !== 'pond') { const j = down(q.high, i), w = wide(i); if (has(i)) { const a = clamp(s.show * 9 - (8.8 - q.high[i]) * .8, 0, 1); if (a > 0) { const [x, y] = mid(i), e = j >= 0 ? rc(j) : [r + 1, c], [ex, ey] = P((r + e[0]) / 2 + .5, (c + e[1]) / 2 + .5, z + 1); g.globalAlpha = a; g.strokeStyle = hue(i); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); if (j >= 0 && q.high[j] < q.high[i]) { g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex, ey + (q.high[i] - q.high[j]) * STEP); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = Math.max(1.4, w * .16); g.setLineDash([5, 11]); g.lineDashOffset = -t * 40; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } } for (const n of near(i)) if (down(q.high, n) === i && has(n)) { const a = clamp(s.show * 9 - (8.8 - q.high[i]) * .8, 0, 1), [nr, nc] = rc(n), [x, y] = mid(i), [ex, ey] = P((r + nr) / 2 + .5, (c + nc) / 2 + .5, z + 1); if (a > 0) { g.globalAlpha = a; g.strokeStyle = hue(n); g.lineWidth = wide(n); g.beginPath(); g.moveTo(ex, ey); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; } } }
    if (p === 'garden') { const [x, y] = mid(i); g.fillStyle = 'rgba(63,159,224,.55)'; g.beginPath(); g.ellipse(x, y + 1, 26, 12, 0, 0, TAU); g.fill(); for (const [a, b] of [[-17, 0], [-6, -6], [7, -5], [17, 1], [2, 6]]) { g.strokeStyle = '#3f8f46'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + a, y + b + 3); g.lineTo(x + a, y + b - 9); g.moveTo(x + a, y + b); g.lineTo(x + a - 5, y + b - 7); g.moveTo(x + a, y + b); g.lineTo(x + a + 5, y + b - 7); g.stroke(); dot(g, x + a, y + b - 11, 3, ['#f472b6', '#facc15', '#c084fc'][Math.abs(a) % 3]); } }
    if (p === 'pond') { const [x, y] = mid(i), a = s.show > 0 ? clamp(res.kept / 24, .15, 1) * clamp(s.show * 1.4 - .3, 0, 1) : 0; g.fillStyle = '#8a7a5c'; g.beginPath(); g.ellipse(x, y, 34, 17, 0, 0, TAU); g.fill(); g.fillStyle = '#6d5f45'; g.beginPath(); g.ellipse(x, y + 2, 29, 13, 0, 0, TAU); g.fill(); if (a) { g.fillStyle = '#3f9fe0'; g.beginPath(); g.ellipse(x, y + 5 - a * 4, 22 + a * 8, 8 + a * 6, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(x - 8, y + 1 - a * 3, 8, 2.4, 0, 0, TAU); g.fill(); } }
    if (k === 'h') { house(g, r, c, z, i); if (wet.has(i)) { const h = 11 + Math.sin(t * 3) * 1.5; g.globalAlpha = .72; box(g, r + .04, c + .04, r + .96, c + .96, z, h, ['#5db3ea', '#3f9fe0', '#2f8bcb'], '#2f7fb8'); g.globalAlpha = 1; } }
  }
  for (const i of wet) { const [x, y] = mid(i, 48); pill(g, '잠겼어요', x, y, '#dc2626', '#fff', .95); }
  for (const [i, p] of Object.entries(put)) if (p === 'pond' && s.show >= 1) pill(g, `물 ${res.kept}통`, ...mid(+i, 30), '#2f7fb8', '#fff', .95);
  if (s.rain) { g.strokeStyle = 'rgba(70,130,190,.55)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 90 * s.rain; k++) { const x = (k * 97.3 + t * 60) % 720 - 10, y = (k * 61.7 + t * 620) % 540 - 20; g.moveTo(x, y); g.lineTo(x - 4, y + 15); } g.stroke(); }
}

/* ---------- ④ 탄소 제로. s: { put, t, tool, bad } ---------- */
export function drawZero(g, s) {
  const { put, t } = s, m = ZERO.map, res = carbon(put), out = [], L = i => { const [r, c] = rc(i); return [r % 2 ? 'r' + r : '', c % 2 ? 'c' + c : ''].filter(Boolean); };
  m.forEach((k, i) => { const [r, c] = rc(i); if (k === '.') { const on = L(i).some(q => put.line[q]); road(g, m, i, on ? '#a7dcb4' : '#c3c5c9'); if (s.tool === 'bus' && L(i).some(q => !put.line[q])) tile(g, r, c, 'rgba(250,204,21,.16)', 0, 'rgba(202,138,4,.18)'); return; }
    const v = put.at[i], can = s.can && s.can(i); tile(g, r, c, v === 'tree' ? '#a9d98f' : k === 'g' ? '#cfe8b4' : k === 'e' ? '#e3d6b8' : res.left[i] ? '#dedacf' : '#c9efc9', 0, can ? '#ca8a04' : 'rgba(70,80,50,.14)', can ? 3 : 1); if (k === 'e' && !v) tile(g, r, c, can ? 'rgba(250,204,21,.4)' : null, 0, 'rgba(140,110,60,.7)', 1.6, .14); });
  m.forEach((k, i) => { if (k === '.') return; const [r, c] = rc(i), v = put.at[i]; if (k === 'e' && !v) return; out.push({ d: r + c + 1, f: q => build(q, v === 'tree' ? 'forest' : v === 'reuse' ? 'reuse' : k, r, c, v && typeof v === 'object' ? v : {}) }); });
  Object.entries(ZERO.line).forEach(([q, n], z) => { const row = q[0] === 'r', a = +q[1], at = p => (row ? [a + .5, p] : [p, a + .5]); if (put.line[q]) { const u = (t * .16 + z * .23) % 2, p = .3 + (u < 1 ? u : 2 - u) * 6.4, [y, x] = at(p); out.push({ d: y + x, f: e => vehicle(e, y, x, row, BUSC, true) }); return; }
    for (let j = 0; j < n + 1; j++) { const u = (t * .07 + j / (n + 1) + z * .13) % 1, p = u * 7, [y, x] = at(p); out.push({ d: y + x, f: e => { e.globalAlpha = clamp(Math.min(u, 1 - u) * 16, 0, 1); const [px, py] = P(y, x, 15); puff(e, px, py - (t * 8 + j * 5) % 10, .7, .45 * e.globalAlpha); e.globalAlpha = clamp(Math.min(u, 1 - u) * 16, 0, 1); vehicle(e, y, x, row, CARC[(j + z) % 4]); e.globalAlpha = 1; } }); } });
  flush(g, out);
  if (s.label === false) return;
  const wood = Object.keys(put.at).filter(i => put.at[i] === 'tree').map(i => { const [r, c] = rc(+i); return P(r + .5, c + .5, 24); }); let k0 = 0;
  const put1 = (x, y, n) => { if (!s.done || !wood.length) return cloud(g, x, y, n, t); const [a, b] = wood[k0 % wood.length], u = (t * .28 + k0++ * .17) % 1, e = u * u; g.save(); g.globalAlpha = 1 - e; g.translate(x + (a - x) * e, y + (b - y) * e); g.scale(1 - e * .7, 1 - e * .7); cloud(g, 0, 0, n, 0); g.restore(); }; // 다 풀면 남은 구름이 숲으로 빨려 들어간다
  m.forEach((k, i) => { const n = res.left[i]; if (!n) return; const [r, c] = rc(i), [x, y] = P(r + .5, c + .5, TALL[k] + 14); put1(x, y, n); });
  for (const [q, n] of Object.entries(res.line)) { if (!n) continue; const [x, y] = q[0] === 'r' ? P(+q[1] + .5, 7.3, 4) : P(7.3, +q[1] + .5, 4); put1(x, y, n); }
}
