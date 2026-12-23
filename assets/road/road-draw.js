/* 기술 실습실 · 건설 › 산 넘어 도로 내기 (그림)
   가로 1 m = 1칸, 높이는 3배로 늘려 그린다. 왼쪽 −60 ~ 오른쪽 1060 m */
import { rr, rnd, label, sky, tree, digger, dump } from '../construct/art.js';
import { ground, roadAt, cutArea, N, SEG, LEN, MAXG, COVER, ROADW } from './road-sim.js';
export const W = 1120, H = 560, X0 = -60, X1 = 1060;
const VY = 3, BASE = 492;
export const Y = h => BASE - VY * h;

export function view(cw, ch) { const s = Math.min(cw / W, ch / H); return { s, ox: (cw - W * s) / 2 - X0 * s, oy: ch - H * s }; }
export function toWorld(cv, clientX, clientY) { const b = cv.getBoundingClientRect(), v = view(b.width, b.height); return { x: (clientX - b.left - v.ox) / v.s, h: (BASE - (clientY - b.top - v.oy) / v.s) / VY, px: v.s }; }

const gh = (t, x) => ground(t, x), line = (g, f, a, b, step = 10, first = true) => { for (let x = a; ; x = Math.min(b, x + step)) { const y = Y(f(x)); if (first) { g.moveTo(x, y); first = false; } else g.lineTo(x, y); if (x >= b) break; } };
function band(g, f1, f2, a, b, step = 5) { g.beginPath(); line(g, f1, a, b, step); for (let x = b; ; x = Math.max(a, x - step)) { g.lineTo(x, Y(f2(x))); if (x <= a) break; } g.closePath(); }
function clipX(g, a, b) { g.save(); g.beginPath(); g.rect(a, -900, Math.max(0, b - a), 3000); g.clip(); }

function hills(g) { g.fillStyle = '#d5e4ee'; g.beginPath(); g.moveTo(-400, BASE); for (let x = -400; x <= 1500; x += 20) g.lineTo(x, 300 - 70 * Math.sin(x * .006 + 1) - 34 * Math.sin(x * .017)); g.lineTo(1500, BASE); g.fill(); }
function earth(g, top) { // 땅 속 (겹겹이 보이는 흙)
  g.fillStyle = '#b08a63'; band(g, top, () => -160, -400, 1500, 10); g.fill();
  g.save(); g.clip();
  for (const [d, c] of [[17, '#a47e57'], [36, '#96704a'], [60, '#87643f']]) { g.fillStyle = c; band(g, x => top(x) - d - 2.4 * Math.sin(x * .021 + d), () => -160, -400, 1500, 10); g.fill(); }
  const r = rnd(5); g.fillStyle = 'rgba(70,45,20,.22)'; for (let i = 0; i < 230; i++) { const x = X0 + r() * W; g.beginPath(); g.ellipse(x, Y(top(x)) + 16 + r() * 330, 2 + r() * 5, 1.5 + r() * 2.4, 0, 0, 7); g.fill(); }
  g.restore();
}
function house(g, x, y, c, k = 1) { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#fffaf0'; g.fillRect(-15, -22, 30, 22); g.fillStyle = c; g.beginPath(); g.moveTo(-20, -21); g.lineTo(0, -38); g.lineTo(20, -21); g.fill(); g.fillStyle = '#9ac7ee'; g.fillRect(-10, -16, 8, 8); g.fillStyle = '#8b5e3c'; g.fillRect(3, -14, 8, 14); g.restore(); }

function river(g, t, level = 0) {
  if (!t.river) return; const c = (t.river[0] + t.river[1]) / 2, lv = gh(t, c) + 3.5 + level; let a = c, b = c;
  while (a > 0 && gh(t, a) < lv) a -= 2; while (b < LEN && gh(t, b) < lv) b += 2;
  g.save(); g.globalAlpha = level ? .82 : 1; g.fillStyle = '#5aa9e6'; band(g, () => lv, x => Math.min(lv, gh(t, x)), a, b, 4); g.fill(); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); for (let x = a + 8; x < b - 14; x += 26) { g.moveTo(x, Y(lv) + 5); g.quadraticCurveTo(x + 6, Y(lv) + 1, x + 12, Y(lv) + 5); } g.stroke();
}

/* 길 표면 */
function asphalt(g, f, a, b) {
  g.lineJoin = 'round'; g.lineCap = 'butt';
  g.strokeStyle = '#475569'; g.lineWidth = 9; g.beginPath(); line(g, f, a, b, 100 / 4); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.setLineDash([12, 10]); g.beginPath(); line(g, x => f(x) + .4, a, b, 25); g.stroke(); g.setLineDash([]);
}
const at = i => i * SEG;
/* 다 지어진 모습 (왼쪽부터 공사한 데까지) */
function built(g, t, r, c) {
  const rd = x => roadAt(r, x), gr = x => gh(t, x);
  for (const s of c.segs) {
    const a = at(s.i), b = a + SEG;
    if (s.earth) {
      if (s.cut > 0) { g.save(); band(g, x => Math.max(gr(x), rd(x)), rd, a - .8, b + .8); g.fillStyle = '#dcc3a0'; g.fill(); g.clip(); g.strokeStyle = 'rgba(140,100,60,.4)'; g.lineWidth = 2; for (let k = 1; k < 12; k++) { g.beginPath(); line(g, x => rd(x) + k * 9, a, b, 25); g.stroke(); } g.restore(); g.strokeStyle = '#6fae5a'; g.lineWidth = 5; clipX(g, a, b); g.beginPath(); let on = false; for (let x = a; x <= b; x += 5) { if (gr(x) > rd(x) + .3) { if (on) g.lineTo(x, Y(gr(x))); else g.moveTo(x, Y(gr(x))); on = true; } else on = false; } g.stroke(); g.restore(); }
      if (s.fill > 0) { g.save(); band(g, x => Math.max(gr(x), rd(x)), gr, a - .8, b + .8); g.fillStyle = '#cf9f63'; g.fill(); g.clip(); g.strokeStyle = 'rgba(120,75,30,.3)'; g.lineWidth = 2; for (let k = 1; k < 16; k++) { g.beginPath(); line(g, x => rd(x) - k * 5, a, b, 25); g.stroke(); } g.restore(); }
    } else if (s.kind === 'tunnel') {
      band(g, x => rd(x) + 9.5, rd, a - .8, b + .8); g.fillStyle = '#334155'; g.fill();
      g.strokeStyle = '#cbd5e1'; g.lineWidth = 5; g.beginPath(); line(g, x => rd(x) + 9.5, a, b, 25); g.stroke();
      g.fillStyle = '#fde68a'; for (let x = a + 12; x < b; x += 25) g.fillRect(x - 5, Y(rd(x) + 8.4), 10, 3);
      for (const [x, j] of [[a, s.i - 1], [b, s.i + 1]]) if (!c.segs[j] || c.segs[j].kind !== 'tunnel') { g.fillStyle = '#e2e8f0'; g.strokeStyle = '#94a3b8'; g.lineWidth = 1.5; g.fillRect(x - 5, Y(rd(x) + 13), 10, 40); g.strokeRect(x - 5, Y(rd(x) + 13), 10, 40); }
    } else {
      const pier = x => { const y0 = Y(rd(x)) + 8, y1 = Y(gr(x)) + 10; if (y1 - y0 < 14) return; g.fillStyle = '#aab4c2'; g.fillRect(x - 5, y0, 10, y1 - y0); g.fillStyle = '#8d98a8'; g.fillRect(x + 2, y0, 3, y1 - y0); g.fillStyle = '#aab4c2'; g.fillRect(x - 13, y0, 26, 7); g.fillRect(x - 11, y1 - 5, 22, 7); };
      pier(a + 50); if (c.segs[s.i + 1] && c.segs[s.i + 1].kind === 'bridge') pier(b);
      g.strokeStyle = '#94a3b8'; g.lineWidth = 12; g.beginPath(); g.moveTo(a - 3, Y(rd(a)) + 6); g.lineTo(b + 3, Y(rd(b)) + 6); g.stroke();
    }
  }
  asphalt(g, rd, 0, LEN);
  for (const s of c.segs) if (s.kind === 'bridge') { const a = at(s.i); g.strokeStyle = '#e2e8f0'; g.lineWidth = 2.5; g.beginPath(); line(g, x => rd(x) + 4.6, a, a + SEG, 50); for (let x = a; x <= a + SEG; x += 12.5) { g.moveTo(x, Y(rd(x))); g.lineTo(x, Y(rd(x) + 4.6)); } g.stroke(); }
}
/* 계획한 길 */
function hatch(g, color, tint) { g.fillStyle = tint; g.fill(); g.save(); g.clip(); g.strokeStyle = color; g.lineWidth = 1.6; g.beginPath(); for (let x = -500; x < 1500; x += 13) { g.moveTo(x, 600); g.lineTo(x + 520, 0); } g.stroke(); g.restore(); }
function planned(g, t, r, c, sel, edit) {
  const rd = x => roadAt(r, x), gr = x => gh(t, x);
  for (const s of c.segs) {
    const a = at(s.i), b = a + SEG;
    if (s.earth) { if (s.cut) { band(g, x => Math.max(gr(x), rd(x)), rd, a, b); hatch(g, 'rgba(220,38,38,.35)', 'rgba(254,202,202,.42)'); } if (s.fill) { band(g, x => Math.max(gr(x), rd(x)), gr, a, b); hatch(g, 'rgba(180,83,9,.35)', 'rgba(253,230,138,.5)'); } }
    else if (s.kind === 'tunnel') { band(g, x => rd(x) + 9.5, rd, a, b); g.fillStyle = 'rgba(51,65,85,.6)'; g.fill(); }
    else { g.strokeStyle = 'rgba(100,116,139,.75)'; g.lineWidth = 9; g.beginPath(); for (const x of [a + 50]) { g.moveTo(x, Y(rd(x))); g.lineTo(x, Y(gr(x)) + 4); } g.stroke(); g.lineWidth = 13; g.beginPath(); line(g, rd, a, b, 50); g.stroke(); }
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 9; g.beginPath(); line(g, rd, 0, LEN, 25); g.stroke();
  for (const s of c.segs) { g.strokeStyle = Math.abs(s.g) > MAXG ? '#dc2626' : '#3457d5'; g.lineWidth = 5; g.beginPath(); line(g, rd, at(s.i), at(s.i) + SEG, 50); g.stroke(); }
  if (!edit) return;
  for (let i = 0; i <= N; i++) { const x = at(i), y = Y(r[i]); if (i === 0 || i === N) { g.fillStyle = '#1d2433'; rr(g, x - 7, y - 7, 14, 14, 3); g.fill(); continue; } g.fillStyle = i === sel ? '#3457d5' : '#fff'; g.strokeStyle = i === sel ? '#fff' : '#3457d5'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, i === sel ? 13 : 11, 0, 7); g.fill(); g.stroke(); }
}

/* o: { t(지형), r, c(계산), sel, edit, b(공사한 데까지 m, −60이면 공사 전), truck:{x, back, smoke}, flood 0~1, flip(시간), sx(앞에서 본 자리) } */
export function drawRoad(g, cw, ch, o) {
  const { t, r, c } = o, v = view(cw, ch), gr = x => gh(t, x), rd = x => x <= 0 ? r[0] : x >= LEN ? r[N] : roadAt(r, x);
  const L = -v.ox / v.s - 5, R = (cw - v.ox) / v.s + 5, T = -v.oy / v.s - 5, B = o.b;
  g.setTransform(v.s, 0, 0, v.s, v.ox, v.oy);
  sky(g, L, R, T, BASE + 40, { city: false, clouds: [[150, 70, 1.1], [560, 44, .8], [930, 82, 1.2]] }); hills(g);
  /* 땅: 공사한 곳은 깎인 만큼 낮아진다 */
  const cutTo = x => { const i = Math.floor(x / SEG), s = c.segs[i]; return x > 0 && x < LEN && s && s.earth ? Math.min(gr(x), roadAt(r, x)) : gr(x); };
  const scene = done => {
    if (done) { g.fillStyle = '#dcc3a0'; } earth(g, done ? cutTo : gr);
    g.strokeStyle = '#6fae5a'; g.lineWidth = 7; g.lineJoin = 'round'; g.lineCap = 'butt'; g.beginPath();
    let on = false; for (let x = -400; x <= 1500; x += 5) { const show = !done || cutTo(x) >= gr(x) - .3; if (show) { if (on) g.lineTo(x, Y(gr(x))); else g.moveTo(x, Y(gr(x))); } on = show; } g.stroke();
    const q = rnd(12); for (let i = 0; i < 34; i++) { const x = 14 + q() * 972, k = .42 + q() * .3, s = c.segs[Math.floor(x / SEG)]; if (t.river && x > t.river[0] - 30 && x < t.river[1] + 30) continue; if (done && s && (s.earth ? Math.abs(gr(x) - roadAt(r, x)) > .8 : s.kind === 'bridge' && s.mean < 14)) continue; tree(g, x, Y(gr(x)) + 2, k); }
    river(g, t);
  };
  if (B < X1) { clipX(g, B, R); scene(false); if (B <= X0 || o.ghost !== false) planned(g, t, r, c, o.sel, o.edit); g.restore(); }
  if (B > X0) { clipX(g, L, B); scene(true); built(g, t, r, c); if (o.flood) river(g, t, 16 * o.flood); g.restore(); }
  /* 양쪽 마을 */
  g.fillStyle = '#475569'; g.fillRect(L, Y(r[0]) - 4, -L, 9); g.fillRect(LEN, Y(r[N]) - 4, R - LEN, 9);
  house(g, -38, Y(r[0]) - 4, '#e4572e', .95); house(g, 1040, Y(r[N]) - 4, '#3457d5', .95);
  /* 공사 중인 굴착기 */
  if (B > 0 && B < LEN) { const s = c.segs[Math.floor(B / SEG)]; g.save(); g.translate(B, Y(s && s.kind === 'cut' ? Math.max(gr(B), 0) * .3 + rd(B) * .7 : rd(B)) - 3); digger(g, 0, 0, (o.time * 1.1) % 1, { k: .62 }); g.restore(); }
  /* 트럭 */
  const k = o.truck; if (k) {
    const y = Y(rd(k.x)) - 4, a = Math.atan2(Y(rd(k.x + 14)) - Y(rd(k.x - 14)), 28), s = c.segs[Math.floor(k.x / SEG)], inT = s && s.kind === 'tunnel';
    g.save(); g.translate(k.x, y); g.rotate(a); g.scale(.62, .62); dump(g, 1); g.restore();
    if (inT) { g.fillStyle = 'rgba(253,230,138,.35)'; g.beginPath(); g.moveTo(k.x + 20, y - 8); g.lineTo(k.x + 62, y - 20); g.lineTo(k.x + 62, y + 2); g.fill(); }
    if (k.smoke) for (let i = 0; i < 5; i++) { const u = (o.time * 1.2 + i / 5) % 1; g.fillStyle = `rgba(110,116,128,${.5 * (1 - u)})`; g.beginPath(); g.arc(k.x - 14 - u * 20, y - 6 - u * 34, 4 + u * 11, 0, 7); g.fill(); }
    if (k.stop) { const up = y - 50; g.fillStyle = '#dc2626'; g.beginPath(); g.moveTo(k.x, up - 20); g.lineTo(k.x + 19, up + 13); g.lineTo(k.x - 19, up + 13); g.closePath(); g.lineJoin = 'round'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); label(g, '!', k.x, up + 3, 21, '#fff', 'center', 900); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

/* 앞에서 본 모습 (자른 면). d: 도로 − 땅 (m) */
export function drawCross(g, cw, ch, d, kind) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch);
  const D = Math.abs(d), tun = kind === 'tunnel', bri = kind === 'bridge', half = ROADW / 2 + (tun || bri ? 6 : D * (d > 0 ? 1.5 : 1)), span = Math.max(76, half * 2 + 22), up = d > 0 ? D + 15 : 12, dn = d > 0 ? 8 : D + 9;
  const s = Math.min(cw / span, ch / (up + dn)), top = up * s + (ch - (up + dn) * s) * .4; g.setTransform(s, 0, 0, s, cw / 2, top);
  const L = -cw / 2 / s - 1, R = -L, yr = -d; // 땅 높이 = 0, 아래가 +
  g.fillStyle = '#e3effc'; g.fillRect(L, -ch / s, R - L, ch / s + 1); g.fillStyle = '#b08a63'; g.fillRect(L, 0, R - L, ch / s); g.fillStyle = '#6fae5a'; g.fillRect(L, -.5, R - L, 1.2);
  const w = ROADW / 2;
  if (tun) { g.fillStyle = '#334155'; g.strokeStyle = '#e2e8f0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-w, yr); g.lineTo(-w, yr - 3); g.arc(0, yr - 3, w, Math.PI, 0); g.lineTo(w, yr); g.closePath(); g.fill(); g.stroke(); }
  else if (bri) { g.fillStyle = '#aab4c2'; g.fillRect(-2, yr, 4, D + 1); g.fillRect(-w, yr, 2 * w, 2); }
  else if (d < 0) { g.fillStyle = '#e3effc'; g.beginPath(); g.moveTo(-w, yr); g.lineTo(-w - D, -.6); g.lineTo(w + D, -.6); g.lineTo(w, yr); g.fill(); g.strokeStyle = '#dc2626'; g.lineWidth = 1.6 / s * (cw / 330); g.setLineDash([5 / s * 1.6, 4 / s * 1.6]); g.beginPath(); g.moveTo(-w - D, 0); g.lineTo(w + D, 0); g.stroke(); g.setLineDash([]); }
  else { g.fillStyle = '#cf9f63'; g.beginPath(); g.moveTo(-w, yr); g.lineTo(-w - D * 1.5, .4); g.lineTo(w + D * 1.5, .4); g.lineTo(w, yr); g.fill(); }
  g.fillStyle = '#475569'; g.fillRect(-w, yr - .1, 2 * w, 1.1);
  g.fillStyle = '#e4572e'; g.fillRect(-1.4, yr - 3.4, 2.8, 2.8); g.fillStyle = '#d7ebfb'; g.fillRect(-1.1, yr - 3.1, 2.2, 1); g.fillStyle = '#1f2937'; g.fillRect(-1.4, yr - .8, .8, .8); g.fillRect(.6, yr - .8, .8, .8);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
export const crossText = (d, kind) => { const D = Math.round(Math.abs(d)); return kind === 'tunnel' ? `땅속 ${D} m에 뚫는 터널` : kind === 'bridge' ? `높이 ${D} m인 다리` : D < 1 ? '땅과 거의 같은 높이' : d < 0 ? `깊이 ${D} m, 깎는 너비 ${ROADW + 2 * D} m` : `높이 ${D} m, 쌓는 너비 ${ROADW + 3 * D} m`; };
