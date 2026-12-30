/* 해저 터널 ③ 가운데서 만나기: 육지와 섬에서 따로 파 온 굴착기 두 대가 바다 밑 한가운데서 만난다.
   레이저 점이 계획한 길에서 벗어난 만큼(cm)을 알려 준다. 화면을 누르면 그쪽으로 조금 방향을 튼다. 판 2는 5초에 한 번만 재고, 판 3은 두 대를 함께 몬다 */
import { TAU, clamp, mix, pill, P2, box, line, dot, fill, rnd, pickOne, small, soil, sea, mole, crew, tube } from './art.js';

export const NAMES = ['레이저 따라가기', '띄엄띄엄 재기', '두 대를 함께'];
const DUR = [34, 38, 36], STAR = [20, 25, 30], OK = 50, STEP = 5, GAP = 4.5, BUMP = [6, 8, 9], NAME = ['육지 쪽 굴착기', '섬 쪽 굴착기'];
const SCR = i => (i === 2 ? [[180, 340, 142], [520, 340, 142]] : [[350, 340, 146]]), K = r => (r - 12) / 105;
const one = () => ({ x: pickOne([-1, 1]) * rnd(32, 58), y: pickOne([-1, 1]) * rnd(28, 52), vx: rnd(-2.5, 2.5), vy: rnd(-2.5, 2.5), pts: [], ping: 0, bump: rnd(4, 7), hit: 0, tap: null });
export const fresh = i => ({ i, m: i === 2 ? [one(), one()] : [one()], time: 0, on: false, meet: null, last: null, taps: 0, t: 0, over: false });
const gap = s => { const [a, b] = s.m; return b ? Math.hypot(a.x + b.x, a.y - b.y) : Math.hypot(a.x, a.y); };
function push(s, k, dx, dy) { const m = s.m[k], n = Math.hypot(dx, dy) || 1; m.vx = clamp(m.vx + dx / n * STEP, -24, 24); m.vy = clamp(m.vy + dy / n * STEP, -24, 24); m.tap = { a: Math.atan2(dy, dx), t: 0 }; s.taps++; }
export function tick(s, dt, api) {
  s.t += dt; if (s.meet) { s.meet.t += dt; if (s.meet.t < 3.1) return; const { gap: d, re } = s.meet; s.meet = null; s.over = true; if (re) return; const n = Math.round(d);
    if (d > OK) { api.tip(`<b>${n}cm</b>나 어긋났어요. 한 번 누르고 점이 어디로 가는지 본 다음 또 누르세요.`); return api.view(); }
    return api.finish(d <= STAR[s.i], `${n}cm 차이로 만났어요!`, `바다 밑에서 ${n}cm 차이로 만났어요!`, `양쪽에서 판 터널이 ${n}cm 차이로 만났어요.`); }
  if (!s.on) return; s.time += dt;
  for (const m of s.m) {
    m.x = clamp(m.x + m.vx * dt, -115, 115); m.y = clamp(m.y + m.vy * dt, -115, 115); if (Math.abs(m.x) > 114) m.vx = 0; if (Math.abs(m.y) > 114) m.vy = 0; if (m.tap && (m.tap.t += dt) > .45) m.tap = null; m.hit = Math.max(0, m.hit - dt);
    if ((m.bump -= dt) <= 0) { m.bump = BUMP[s.i] + rnd(-1, 2); if (DUR[s.i] - s.time > 7) { const a = rnd(0, TAU); m.vx += Math.cos(a) * 5.5; m.vy += Math.sin(a) * 5.5; m.hit = 1; } }
    if ((m.ping -= dt) <= 0) { m.ping = s.i === 1 ? GAP : .5; m.pts.push([m.x, m.y]); if (m.pts.length > (s.i === 1 ? 4 : 9)) m.pts.shift(); }
  }
  if (s.time >= DUR[s.i]) { s.on = false; s.meet = s.last = { t: 0, gap: gap(s), dy: (s.m[1] ? s.m[1].y : 0) - s.m[0].y }; s.last = { ...s.last }; api.view(); }
}
export const again = s => !!(s.last && !s.meet), replay = s => { s.meet = { ...s.last, t: 0, re: 1 }; };
const DIR = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
export const act = { go(s, v) { if (s.on) push(s, 0, ...DIR[v]); } };
export function down(s, x, y, api) { if (!s.on) { if (!s.meet) api.tip('<b>출발</b>을 먼저 누르세요.'); return; } SCR(s.i).forEach(([a, b, r], k) => { const d = Math.hypot(x - a, y - b); if (d < r + 22 && d > 12) push(s, k, x - a, y - b); }); }
export function key(s, k) { const a = /^Arrow(Left|Right|Up|Down)$/.exec(k), w = { a: 'left', d: 'right', w: 'up', s: 'down' }[k]; if (!s.on || !(a || (w && s.i === 2))) return false; if (w) push(s, 0, ...DIR[w]); else push(s, s.i === 2 ? 1 : 0, ...DIR[a[1].toLowerCase()]); return true; }
export function run(s) { Object.assign(s, fresh(s.i), { on: true }); }
export const chip = s => (s.on ? `만나기까지 ${Math.ceil(DUR[s.i] - s.time)}초` : s.meet ? '드디어 만나요' : '가운데까지 파기');
const pad = '<div class="se-pad">' + [['up', '▲'], ['left', '◀'], ['right', '▶'], ['down', '▼']].map(([k, c]) => `<button class="${k}" data-do="go ${k}" aria-label="${{ up: '위', left: '왼쪽', right: '오른쪽', down: '아래' }[k]}로">${c}</button>`).join('') + '</div>';
export function view(s, edit) {
  const how = ['빨간 점이 우리 굴착기예요. <b>가고 싶은 쪽</b>을 한 번 누르면 그쪽으로 조금씩 움직여요.', '이번에는 <b>5초에 한 번</b>만 재요. 점 두 개를 이어 보면 어디로 가는지 알 수 있어요.', '화면 두 개를 번갈아 보면서 <b>두 대 모두</b> 가운데로 보내세요.'][s.i];
  return { run: edit && !s.on && !s.meet ? (s.over ? '다시 파기 ▶' : '출발 ▶') : '', ctl: `${s.i < 2 ? pad : ''}<p class="md-how">${how}</p><ul class="se-cost"><li>성공 <b>50cm 안</b></li><li>⭐ <b>${STAR[s.i]}cm 안</b></li></ul>` };
}
/* ---------- 그림 ---------- */
function screen(g, s, k, [x, y, r], T, sm) {
  const m = s.m[k], q = K(r); fill(g, box(x - r - 14, y - r - 14, r * 2 + 28, r * 2 + 28, 24), '#33413f', '#1b2422', 3); dot(g, x, y, r, '#0f2a2c'); g.save(); g.clip(P2(p => p.arc(x, y, r, 0, TAU)));
  dot(g, x, y, OK * q, 'rgba(74,222,128,.18)'); dot(g, x, y, STAR[s.i] * q, 'rgba(250,204,21,.32)'); for (const c of [25, 50, 75, 100]) { g.strokeStyle = 'rgba(150,230,210,.34)'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, c * q, 0, TAU); g.stroke(); }
  line(g, [[x - r, y], [x + r, y]], 'rgba(150,230,210,.4)', 1.6); line(g, [[x, y - r], [x, y + r]], 'rgba(150,230,210,.4)', 1.6);
  if (m.tap) { const { a, t } = m.tap, z = t / .45; g.fillStyle = `rgba(255,214,64,${.45 * (1 - z)})`; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - .4, a + .4); g.fill(); }
  const P = m.pts.map(([a, b]) => [x + a * q, y + b * q]); if (s.i === 1) { if (P.length > 1) line(g, P, 'rgba(255,255,255,.4)', 2.5); P.forEach(([a, b], j) => dot(g, a, b, j === P.length - 1 ? 0 : 5, `rgba(255,140,120,${.3 + j * .15})`)); const e = P[P.length - 1]; if (e) { const z = 1 - m.ping / GAP; g.strokeStyle = `rgba(255,90,70,${1 - z})`; g.lineWidth = 3; g.beginPath(); g.arc(...e, 10 + z * 34, 0, TAU); g.stroke(); dot(g, ...e, 11, '#fff'); dot(g, ...e, 9, '#ff3b30'); } else beam(g, x + m.x * q, y + m.y * q); }
  else { P.forEach(([a, b], j) => dot(g, a, b, 3, `rgba(255,140,120,${.12 + j * .06})`)); const a = x + m.x * q, b = y + m.y * q, v = Math.hypot(m.vx, m.vy); if (s.on && v > 1) { const ex = a + m.vx * 3.2, ey = b + m.vy * 3.2, w = Math.atan2(m.vy, m.vx); line(g, [[a, b], [ex, ey]], '#ffd23c', 4); line(g, [[ex - Math.cos(w - .6) * 11, ey - Math.sin(w - .6) * 11], [ex, ey], [ex - Math.cos(w + .6) * 11, ey - Math.sin(w + .6) * 11]], '#ffd23c', 4); } beam(g, a, b); }
  g.restore(); if (m.hit > 0) pill(g, '쿵! 돌을 만났어요', x, y - r + 26, '#c2410c', 16); if (!sm && s.i === 2) pill(g, NAME[k], x, y + r + 2, k ? '#2563b0' : '#8a5a0c', 15);
}
const beam = (g, x, y) => { dot(g, x, y, 15, 'rgba(255,70,50,.35)'); dot(g, x, y, 9, '#ff3b30'); dot(g, x, y, 4, '#fff'); };
function strip(g, s, T) { // 위: 두 굴착기가 다가오는 모습
  const y = 128, p = s.meet || s.over ? 1 : s.time / DUR[s.i], B = x => 76 + Math.sin(x * .02) * 5; soil(g, 'good', P2(q => { q.moveTo(-600, 520); for (let x = -600; x <= 1300; x += 20) q.lineTo(x, B(x)); q.lineTo(1300, 520); q.closePath(); }), -600, 60, 1300, 184); g.fillStyle = '#93b98a'; g.fillRect(-600, 182, 1900, 340); sea(g, T, 34, B);
  for (const q of [-1, 1]) fill(g, P2(r => { r.moveTo(350 + q * 950, 18); r.lineTo(350 + q * 312, 18); r.quadraticCurveTo(350 + q * 288, 40, 350 + q * 276, 82); r.lineTo(350 + q * 950, 90); r.closePath(); }), '#8dba7c', '#5b8450', 3);
  const a = mix(110, 346, p), b = mix(590, 354, p), oy = k => (s.m[k] ? s.m[k].y * .12 * (s.i === 1 && s.on ? 0 : 1) : 0); g.setLineDash([8, 8]); line(g, [[a, y], [b, y]], 'rgba(40,50,50,.5)', 2.5); g.setLineDash([]);
  tube(g, -600, a - 40, y, 21, 0); g.save(); g.translate(700, 0); g.scale(-1, 1); tube(g, -600, 700 - b - 40, y, 21, 0); g.restore(); mole(g, a, y + oy(0), .5, { t: s.on ? T * 2 : 0 }); mole(g, b, y + oy(1), .5, { t: s.on ? T * 2 : 0, flip: 1 });
}
function join(g, s, T, q) { // 만나는 순간
  const k = clamp(q.t / 1, 0, 1), dy = clamp(q.dy, -100, 100) * .55, y = 330, R = 96; g.save(); g.clip(box(20, 186, 660, 302, 22)); soil(g, 'good', box(20, 186, 660, 302, 22), 20, 186, 680, 488);
  const w = q.t < 1 ? Math.sin(T * 60) * 2 : 0, L = 350 - 26 * (1 - k), H = 350 + 26 * (1 - k); tube(g, -40, L, y - dy / 2 + w, R, 0); g.save(); g.translate(700, 0); g.scale(-1, 1); tube(g, -40, 700 - H, y + dy / 2 - w, R, 0); g.restore();
  if (q.t < 1.15) for (let i = 0; i < 14; i++) { const z = (T * 1.6 + i / 14) % 1; dot(g, 350 + (i % 2 ? 1 : -1) * z * 70, y - 80 + i * 12, 5 + z * 9, `rgba(120,150,110,${.8 * (1 - z)})`); }
  const u = clamp((q.t - 1) / 1, 0, 1); crew(g, mix(150, 318, u), y - dy / 2 + R - 18, 1.15, { t: q.t < 2 ? T : T * 1.4 }); crew(g, mix(550, 382, u), y + dy / 2 + R - 18, 1.15, { t: q.t < 2 ? T : T * 1.4, c: '#4a8fe7', hat: '#fff' });
  if (q.t > 1.2) { for (const e of [-1, 1]) line(g, [[350 - 40, y - R + (e < 0 ? -dy / 2 : dy / 2)], [350 + 40, y - R + (e < 0 ? -dy / 2 : dy / 2)]], '#ffd23c', 4); pill(g, `${Math.round(q.gap)}cm 차이`, 350, 214, q.gap <= OK ? '#15803d' : '#dc2626', 24); } g.restore();
}
export function draw(g, s, T) { const sm = small(g); strip(g, s, T); const q = s.meet || (s.over && !s.on && s.last && { ...s.last, t: 3 }); if (q) return join(g, s, T, q); SCR(s.i).forEach((c, k) => screen(g, s, k, c, T, sm)); if (!s.on && !s.over) pill(g, '출발을 누르세요', 350, 470, 'rgba(31,45,56,.92)', 20); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
