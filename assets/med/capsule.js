/* 미래 병원 ② 캡슐 로봇: 배 밖의 자석으로 위 속 카메라 알약을 움직여 아픈 곳을 찍는다.
   자석을 배에 가까이 대면 캡슐이 떠오르고, 멀리 떼면 가라앉는다(실제 자석 캡슐 검사와 같음). 위는 동그라미를 이어 붙인 모양 */
import { TAU, clamp, mix, tx, pill, P2, box, line, dot, fill, INK, rnd, shuffle, small } from './kit.js';

export const NAMES = ['움직이기', '숨은 곳', '꿈틀꿈틀'];
const TIME = [95, 85, 80], GOAL = 30, SEE = 80, SHOT = 62, R = 15, NEAR = [40, 116];
const KEY = [[222, 268, 92], [262, 304, 98], [326, 340, 92], [396, 354, 78], [456, 340, 60], [510, 314, 44], [566, 294, 33], [650, 288, 30]], n = 80;
const TUBE = Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * (KEY.length - 1), k = Math.min(KEY.length - 2, Math.floor(u)), f = u - k; return KEY[k].map((v, j) => mix(v, KEY[k + 1][j], f)); });
const KIND = { sore: { n: '상처', bad: 1 }, lump: { n: '혹', bad: 1 }, bub: { n: '물방울' }, rice: { n: '밥알' }, fold: { n: '주름' } };
const rad = (s, i) => TUBE[i][2] * (1 - (s.i === 2 ? .2 * Math.exp(-(((i / (n - 1) - wave(s)) / .11) ** 2)) : 0)), wave = s => (s.t % 4.4) / 2.6 - .1;
function deep(s, x, y) { let b = -1e9, k = 0; for (let i = 0; i < n; i++) { const d = rad(s, i) - Math.hypot(x - TUBE[i][0], y - TUBE[i][1]); if (d > b) { b = d; k = i; } } return [b, k]; }
/* 벽에 붙은 자리를 서로 떨어지게 고른다 */
function places(k) {
  const all = []; for (let i = 0; i < 64; i += 3) for (let a = 0; a < 24; a++) { const q = a / 24 * TAU, [cx, cy, r] = TUBE[i], x = cx + Math.cos(q) * (r - 11), y = cy + Math.sin(q) * (r - 11), d = deep({ i: 0 }, x, y)[0]; if (d < 13 && y > 196 && y < 436) all.push([x, y, Math.atan2(Math.sin(q), Math.cos(q))]); }
  for (let gap = 125; ; gap -= 8) for (let t = 0; t < 30; t++) { const out = []; for (const p of shuffle(all)) if (out.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > gap)) { out.push(p); if (out.length === k) return out; } }
}
const SET = [['sore', 'lump', 'sore'], ['sore', 'lump', 'sore', 'bub', 'rice'], ['sore', 'lump', 'sore', 'lump', 'bub', 'rice', 'fold']];
export function fresh(i) { const ps = places(SET[i].length); return { i, go: true, t: 0, left: 100, m: [300, 60], p: [300, 400], v: [0, 0], face: 1, cool: 0, flash: 0, shots: [], items: SET[i].map((k, j) => ({ k, x: ps[j][0], y: ps[j][1], a: ps[j][2] })), hold: false, near: null }; }
const need = s => s.items.filter(o => KIND[o.k].bad), left = s => need(s).filter(o => !o.got).length;
export const swipe = () => true;
export function down(s) { s.hold = true; }
export function move(s, dx, dy) { if (s.hold) s.used = true, s.m = [clamp(s.m[0] + dx, 110, 660), clamp(s.m[1] + dy, ...NEAR)]; }
export function up(s) { s.hold = false; }

export function tick(s, dt, api) {
  s.t += dt; s.cool -= dt; s.flash = Math.max(0, s.flash - dt * 2.2); if (s.out) return;
  const near = (s.m[1] - NEAR[0]) / (NEAR[1] - NEAR[0]), to = [s.m[0], mix(436, 186, near) + Math.sin(s.t * 2.1) * 3];
  for (const k of [0, 1]) { s.v[k] += (clamp((to[k] - s.p[k]) * 8, -900, 900) - s.v[k] * 4.4) * dt; }
  if (s.i === 2) { const w = wave(s), u = deep(s, ...s.p)[1] / (n - 1); if (Math.abs(u - w) < .12) { s.v[0] += 620 * dt; s.v[1] += Math.sin(s.t * 9) * 500 * dt; } }
  s.p = [s.p[0] + s.v[0] * dt, s.p[1] + s.v[1] * dt]; if (Math.abs(s.v[0]) > 14) s.face = Math.sign(s.v[0]);
  const shut = left(s) > 0; if (shut && s.p[0] > 556) { s.p[0] = 556; s.v[0] = Math.min(0, s.v[0]); if (s.m[0] > 610 && s.cool <= 0) { s.cool = 3; api.tip(`아직 못 찾은 곳이 ${left(s)}군데 있어요.`); } }
  const [d, k] = deep(s, ...s.p); if (d < R) { const [cx, cy] = TUBE[k], l = Math.hypot(cx - s.p[0], cy - s.p[1]) || 1, ux = (cx - s.p[0]) / l, uy = (cy - s.p[1]) / l, hit = -(s.v[0] * ux + s.v[1] * uy); s.p = [s.p[0] + ux * (R - d), s.p[1] + uy * (R - d)]; if (hit > 0) s.v = [s.v[0] + ux * hit, s.v[1] + uy * hit]; if (hit > 260 && s.cool <= 0) { s.cool = 1; s.left -= 4; s.bump = .4; api.tip('쿵! 벽에 부딪혔어요. 자석을 <b>천천히</b> 움직이세요.'); } }
  s.bump = Math.max(0, (s.bump || 0) - dt); s.left -= dt * 100 / TIME[s.i];
  s.near = s.items.filter(o => !o.got && Math.hypot(o.x - s.p[0], o.y - s.p[1]) < SHOT).sort((a, b) => !!KIND[b.k].bad - !!KIND[a.k].bad)[0] || null;
  if (s.p[0] > 612 && !shut) { s.out = true; s.go = false; const q = Math.max(1, Math.round(s.left)); return api.finish(q >= GOAL, ['캡슐이 위를 지나 장으로 갔어요. 나중에 똥과 함께 나와요!', '숨은 곳을 모두 찍었어요!'][s.i], '꿈틀거리는 위에서도 모두 찍었어요!', `아픈 곳 ${need(s).length}군데를 찍고 배터리를 ${q}% 남겼어요.`); }
  if (s.left <= 0) { const f = fresh(s.i); Object.assign(s, f); api.tip('배터리가 다 됐어요. 새 캡슐로 다시 해 보세요.'); api.view(); }
}
export function run(s, api) {
  if (s.out) return; s.flash = 1; const o = s.near;
  if (!o) { s.left -= 3; api.tip('벽만 찍혔어요. 빛을 비춰서 이상한 곳을 먼저 찾으세요.'); return; }
  o.got = true; s.shots.push(o.k); if (KIND[o.k].bad) { api.say(left(s) ? `찰칵! ${o.k === 'sore' ? '상처를' : '혹을'} 찍었어요.` : '모두 찍었어요! 이제 캡슐을 <b>오른쪽 출구</b>로 보내세요.', 'ok'); } else { s.left -= 8; api.tip(`${KIND[o.k].n}이에요. 아픈 곳이 아니에요.`); }
  api.view();
}
export const chip = s => `찾은 곳 ${need(s).length - left(s)} / ${need(s).length}`;
export function view(s, edit) {
  const list = need(s), got = list.filter(o => o.got), junk = s.items.filter(o => !KIND[o.k].bad && o.got);
  return { run: edit && !s.out ? '📷 사진 찍기' : '', ctl: `<div class="md-shots">${list.map((_, j) => `<span class="${got[j] ? 'on' : ''}">${got[j] ? `<img src="${snap(got[j].k)}" alt="">${KIND[got[j].k].n}` : '?'}</span>`).join('')}</div>` + (junk.length ? `<p class="md-how">잘못 찍은 것: ${junk.map(o => KIND[o.k].n).join(', ')}</p>` : '') + '<ul class="md-ul"><li>자석을 옆으로 옮기면 캡슐이 <b>따라와요</b>.</li><li>배에 가까이 대면 <b>떠오르고</b>, 멀리 떼면 <b>가라앉아요</b>.</li></ul><p class="md-how">⭐ 배터리를 30% 넘게 남기고 끝내기</p>' };
}

/* ---------- 그림 ---------- */
function thing(g, k, x, y, a = Math.PI / 2, z = 1) {
  g.save(); g.translate(x, y); g.scale(z, z); g.rotate(a - Math.PI / 2);
  if (k === 'sore') { fill(g, P2(p => p.ellipse(0, 2, 17, 11, 0, 0, TAU)), '#b3202c', '#7c0f1a', 2.5); fill(g, P2(p => p.ellipse(0, 1, 8, 5, 0, 0, TAU)), '#f4d9a0'); }
  if (k === 'lump') { fill(g, P2(p => { p.moveTo(-17, 10); p.bezierCurveTo(-20, -18, 20, -18, 17, 10); p.closePath(); }), '#c25584', '#7d2d50', 2.5); dot(g, -5, -4, 4, 'rgba(255,255,255,.55)'); }
  if (k === 'bub') for (const [q, w, r] of [[-9, 2, 8], [5, -4, 10], [12, 8, 5]]) { fill(g, P2(p => p.arc(q, w, r, 0, TAU)), 'rgba(225,245,255,.55)', '#fff', 2); }
  if (k === 'rice') for (const [q, w, r] of [[-8, 4, .4], [6, 6, -.5], [0, -4, .1]]) fill(g, P2(p => p.ellipse(q, w, 9, 4.500, r, 0, TAU)), '#fffdf2', '#c9bd95', 1.8);
  if (k === 'fold') for (const q of [-12, 0, 12]) line(g, [[q, 10], [q + 2, -8]], '#b56a5f', 6);
  g.restore();
}
const pics = {}; const snap = k => pics[k] || (pics[k] = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.lineCap = 'round'; g.fillStyle = '#eda79a'; g.fillRect(0, 0, 64, 64); thing(g, k, 32, 34, Math.PI / 2, 1.5); return c.toDataURL(); })());
const sack = (s, add) => P2(p => { for (let i = 0; i < n; i++) { const r = rad(s, i) + add; p.moveTo(TUBE[i][0] + r, TUBE[i][1]); p.arc(TUBE[i][0], TUBE[i][1], r, 0, TAU); } });
function blob(g, s, add, c) { g.fillStyle = c; g.fill(sack(s, add)); }
function capsule(g, [x, y], face, a) { g.save(); g.translate(x, y); g.rotate(a); g.scale(face, 1); fill(g, box(-22, -11, 44, 22, 11), '#f8fafb', '#3f5563', 2.5); g.save(); g.clip(box(-22, -11, 44, 22, 11)); g.fillStyle = '#3b82c4'; g.fillRect(-24, -12, 26, 24); g.restore(); g.strokeStyle = '#3f5563'; g.lineWidth = 2.5; g.stroke(box(-22, -11, 44, 22, 11)); dot(g, 14, 0, 6, '#1f2d38'); dot(g, 15.500, -1.500, 2.2, '#fff'); g.restore(); }
export function draw(g, s, T) {
  g.fillStyle = '#dcebea'; g.fillRect(-600, 0, 1900, 504);
  const belly = P2(p => { p.moveTo(-600, 190); p.lineTo(-60, 178); p.quadraticCurveTo(330, 118, 780, 182); p.lineTo(1300, 190); p.lineTo(1300, 700); p.lineTo(-600, 700); p.closePath(); }); fill(g, belly, '#f7d6b5', '#d29d72', 5);
  const near = (s.m[1] - NEAR[0]) / (NEAR[1] - NEAR[0]), [mx, my] = s.m;
  for (let k = 0; k < 3; k++) { const q = (T * .9 + k / 3) % 1; g.strokeStyle = `rgba(214,69,69,${(.25 + near * .5) * (1 - q)})`; g.lineWidth = 4; g.beginPath(); g.arc(mx, my + 8, 34 + q * 50, .18 * Math.PI, .82 * Math.PI); g.stroke(); }
  blob(g, s, 13, '#a9554f'); blob(g, s, 7, '#e89a8e'); blob(g, s, 0, '#57302f');
  g.save(); g.clip(sack(s, 0)); g.beginPath(); g.arc(s.p[0], s.p[1], SEE, 0, TAU); g.clip(); blob(g, s, 0, '#f0b3a4'); const c = g.createRadialGradient(s.p[0], s.p[1], 20, s.p[0], s.p[1], SEE); c.addColorStop(0, 'rgba(255,250,225,.4)'); c.addColorStop(.7, 'rgba(255,240,215,.1)'); c.addColorStop(1, 'rgba(87,48,47,.75)'); s.items.forEach(o => thing(g, o.k, o.x, o.y, o.a)); g.fillStyle = c; g.fillRect(s.p[0] - 90, s.p[1] - 90, 180, 180); g.restore();
  s.items.forEach(o => { if (o.got) { dot(g, o.x, o.y, 13, KIND[o.k].bad ? '#16a34a' : '#94a3b8'); tx(g, KIND[o.k].bad ? '✓' : '×', o.x, o.y + 1, 17, '#fff', { min: 9 }); } else if (!s.i && s.near !== o) { dot(g, o.x, o.y, 14, 'rgba(255,225,90,.9)'); tx(g, '?', o.x, o.y + 1, 18, '#5b3a10', { min: 9 }); } });
  if (s.near && !s.out) { const o = s.near; g.strokeStyle = '#fff'; g.lineWidth = 4; const q = 25; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line(g, [[o.x + a * q, o.y + b * (q - 11)], [o.x + a * q, o.y + b * q], [o.x + a * (q - 11), o.y + b * q]], '#fff', 4); }
  const open = !left(s); if (open) { const q = Math.sin(T * 5) * 5; line(g, [[590 + q, 236], [640 + q, 236]], '#15803d', 9); line(g, [[624 + q, 222], [642 + q, 236], [624 + q, 250]], '#15803d', 9); pill(g, '출구', 616, 206, '#15803d', 17); } else line(g, [[582, 262], [582, 326]], '#a9554f', 13);
  capsule(g, s.p, s.face, clamp(s.v[1] * .003 * s.face, -.5, .5));
  line(g, [[mx, -40], [mx, my - 24]], '#5c6d78', 17); line(g, [[mx, -40], [mx, my - 24]], '#c5ced6', 11);
  const dome = P2(p => { p.moveTo(mx - 46, my - 20); p.lineTo(mx + 46, my - 20); p.lineTo(mx + 46, my - 4); p.quadraticCurveTo(mx + 40, my + 30, mx, my + 32); p.quadraticCurveTo(mx - 40, my + 30, mx - 46, my - 4); p.closePath(); }); g.save(); g.clip(dome); g.fillStyle = '#d64545'; g.fillRect(mx - 50, my - 24, 50, 60); g.fillStyle = '#3b6fc4'; g.fillRect(mx, my - 24, 50, 60); g.restore(); g.strokeStyle = '#33413f'; g.lineWidth = 3.500; g.stroke(dome); tx(g, '자석', mx, my + 4, 17, '#fff');
  if (!s.hold && !s.used && !s.i) pill(g, '눌러서 끌어요', clamp(mx + 110, 90, 600), my + 2, INK, 16);
  const q = clamp(s.left, 0, 100), col = q >= GOAL ? '#16a34a' : q > 15 ? '#e08a1e' : '#dc2626'; fill(g, box(20, 446, 150, 36, 9), '#fff', INK, 3); fill(g, box(170, 456, 8, 16, 3), INK); g.fillStyle = col; g.fill(box(25, 451, 140 * q / 100, 26, 6)); line(g, [[25 + 140 * GOAL / 100, 451], [25 + 140 * GOAL / 100, 477]], INK, 2); tx(g, `${small(g) ? '' : '배터리 '}${Math.ceil(q)}%`, 95, 465, 16, q > 55 ? '#fff' : INK);
  if (s.flash > 0) { g.fillStyle = `rgba(255,255,255,${s.flash * .7})`; g.fillRect(-600, 0, 1900, 504); }
}
