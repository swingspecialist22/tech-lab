/* 화성 기지 ② 기지 자리 찾기: 얼음·햇빛·땅 모양·먼지 지도를 한 장씩 보며 안 되는 곳을 ✕로 지우고, 모두 좋은 자리에 깃발을 꽂는다.
   칸 10×6. 지도 값은 2 좋음, 1 보통, 0 나쁨. 모두 좋은 칸은 하나뿐 */
import { TAU, clamp, mix, P2, box, line, dot, fill, rnd, pickOne, INK, RED, mars, dome, solar, astro, rocket, ice, mark } from './art.js';

export const NAMES = ['얼음과 햇빛', '땅 모양까지', '먼지 늪까지'];
const C = 10, R = 6, S = 66, X0 = 20, Y0 = 72, N = C * R, at = n => [X0 + S * (n % C) + S / 2, Y0 + S * Math.floor(n / C) + S / 2];
const LAY = { ice: ['얼음', ['얼음이 없어요', '얼음이 깊이 있어요', '얼음이 가까이 있어요'], ['#7a4a35', '#8f8fa3', '#7fd0f2']], sun: ['햇빛', ['햇빛이 약해요', '햇빛이 보통이에요', '햇빛이 넉넉해요'], ['#5b4a5e', '#c08a4a', '#ffd84d']], flat: ['땅 모양', ['가팔라요', '울퉁불퉁해요', '평평해요'], ['#7d3b22', '#c07a52', '#9ed08c']], dust: ['먼지 늪', ['먼지에 푹 빠져요', '먼지가 조금 있어요', '땅이 단단해요'], ['#6b5140', '#b08a63', '#cfd8dc']] };
const USE = [['ice', 'sun'], ['ice', 'sun', 'flat'], ['ice', 'sun', 'flat', 'dust']];
function field() { const b = Array.from({ length: 5 }, () => [rnd(0, C), rnd(0, R), rnd(1.6, 3.1), pickOne([1, 1, -1])]); return Array.from({ length: N }, (_, n) => b.reduce((t, [x, y, w, k]) => t + k * Math.exp(-(((n % C + .5 - x) / w) ** 2 + ((Math.floor(n / C) + .5 - y) / w) ** 2)), 0)); }
function make(i) {
  const L = USE[i], map = {}, good = [.34, .46, .56][i]; for (const k of L) { const f = field(), o = [...f].sort((a, b) => b - a), a = o[Math.floor(N * good)], b = o[Math.floor(N * (good + (1 - good) * .5))]; map[k] = f.map(v => (v > a ? 2 : v > b ? 1 : 0)); }
  const all = [...Array(N).keys()].filter(n => L.every(k => map[k][n] === 2)), inner = n => n % C > 0 && n % C < C - 1 && n >= C && n < N - C; let goal = pickOne(all.filter(inner)); if (goal == null) { goal = pickOne([...Array(N).keys()].filter(inner)); for (const k of L) map[k][goal] = 2; }
  for (const n of all) if (n !== goal) map[pickOne(L)][n] = 1; return { map, goal };
}
export const fresh = i => ({ i, ...make(i), on: 'ice', x: {}, flag: -1, tool: 'x', seen: { ice: 1 }, tries: 0, res: null, play: null, t: 0, paint: null });
const cell = (x, y) => { const c = Math.floor((x - X0) / S), r = Math.floor((y - Y0) / S); return c >= 0 && c < C && r >= 0 && r < R ? r * C + c : -1; };
export const swipe = s => !s.play && s.tool === 'x';
export function down(s, x, y) { const n = cell(x, y); if (n < 0 || s.play) return; s.res = null; if (s.tool === 'x') { s.paint = !s.x[n]; put(s, n); } else { s.flag = n; s.x[n] = 0; } }
const put = (s, n) => { s.x[n] = s.paint ? 1 : 0; if (s.paint && s.flag === n) s.flag = -1; };
export function move(s, x, y, dx, dy) { if (s.paint == null || s.tool !== 'x') return; const m = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 20)); for (let j = 0; j < m; j++) { const n = cell(x - dx * j / m, y - dy * j / m); if (n >= 0) put(s, n); } }
export const up = s => { s.paint = null; };
export const act = { see(s, k) { s.on = k; s.seen[k] = 1; }, tool(s, k) { s.tool = k; }, wipe(s, _, api) { s.x = {}; s.flag = -1; s.res = null; api.say(''); } };
export function run(s, api) {
  const L = USE[s.i], bad = L.filter(k => s.map[k][s.flag] < 2); s.tries++; if (!bad.length) { s.res = null; s.play = { t: 0 }; return; }
  s.res = { n: s.flag, bad }; api.tip(`여기는 ${bad.map(k => `<b>${LAY[k][1][s.map[k][s.flag]]}</b>`).join(', ')}. 다른 자리를 찾아보세요.`);
}
export function tick(s, dt, api) { s.t += dt; const p = s.play; if (!p) return; p.t += dt; if (p.t > 3.4 && !p.end) { p.end = 1; const k = s.tries === 1; api.finish(k, k ? '한 번에 딱 맞는 자리를 찾았어요!' : `${s.tries}번 만에 좋은 자리를 찾았어요.`, '네 가지가 모두 좋은 자리에 기지를 세웠어요!', `지도 네 장을 겹쳐 보고 ${s.tries}번 만에 자리를 골랐어요.`); } }
export const chip = s => (s.play ? '기지를 짓고 있어요' : `${LAY[s.on][0]} 지도`);
export function view(s, edit) {
  const L = USE[s.i], b = !!s.play || !edit;
  return { run: edit ? '여기에 짓기 ▶' : '', off: b || s.flag < 0, ctl: `<p class="md-l">지도 바꿔 보기</p><div class="md-opt">${L.map(k => `<button data-do="see ${k}" class="${s.on === k ? 'on' : ''}"${b ? ' disabled' : ''}>${LAY[k][0]}</button>`).join('')}</div><div class="se-key">${[2, 1, 0].map(v => `<span style="--c:${LAY[s.on][2][v]}"${v === 2 ? ' class="on"' : ''}>${LAY[s.on][1][v]}</span>`).join('')}</div><p class="md-l">판에서 할 일</p><div class="md-opt"><button data-do="tool x" class="${s.tool === 'x' ? 'on' : ''}"${b ? ' disabled' : ''}>✕ 안 되는 곳</button><button data-do="tool flag" class="${s.tool === 'flag' ? 'on' : ''}"${b ? ' disabled' : ''}>🚩 깃발 꽂기</button><button data-do="wipe"${b ? ' disabled' : ''}>모두 지우기</button></div><p class="md-how">지도마다 안 되는 곳을 <b>✕로 칠해</b> 지우면 좋은 자리가 남아요.</p><p class="md-how">⭐ 한 번에 맞히기</p>` };
}
/* ---------- 그림 ---------- */
function look(g, k, v, x, y, n) { const c = LAY[k][2][v]; g.fillStyle = c; g.fillRect(x - S / 2, y - S / 2, S, S); const h = (n * 29) % 9;
  if (k === 'ice') { if (v === 2) ice(g, x, y + 16, .72); else if (v) { g.globalAlpha = .3; ice(g, x, y + 16, .6); g.globalAlpha = 1; } }
  else if (k === 'sun') { if (v) { const r = v === 2 ? 12 : 7; dot(g, x, y, r, v === 2 ? '#ff9f1c' : '#8a5a2c'); if (v === 2) for (let i = 0; i < 8; i++) { const a = i * TAU / 8; line(g, [[x + Math.cos(a) * 17, y + Math.sin(a) * 17], [x + Math.cos(a) * 23, y + Math.sin(a) * 23]], '#ff9f1c', 3.5); } } }
  else if (k === 'flat') { if (v === 2) line(g, [[x - 18, y + 4], [x + 18, y + 4]], '#4d8a3d', 4); else if (v) line(g, [[x - 20, y + 6], [x - 10, y - 3], [x, y + 6], [x + 10, y - 3], [x + 20, y + 6]], '#7a4426', 4); else line(g, [[x - 20, y + 14], [x - 5, y - 16], [x + 5, y + 2], [x + 11, y - 8], [x + 21, y + 14]], '#f0b592', 4); }
  else if (v < 2) for (let i = 0; i < (v ? 3 : 7); i++) dot(g, x - 20 + (i * 17 + h * 3) % 42, y - 18 + (i * 23 + h) % 38, v ? 3 : 5, v ? '#8a6540' : '#4b3627'); else { line(g, [[x - 14, y - 6], [x + 2, y - 10], [x + 15, y - 4]], '#94a3a9', 3); line(g, [[x - 10, y + 10], [x + 12, y + 7]], '#94a3a9', 3); }
}
export function base(g, x, y, s = 1, T = 0) { g.save(); g.translate(x, y); g.scale(s, s); solar(g, -150, 0, 1, 0); solar(g, 160, 0, 1, 0); dome(g, 0, 0, 150, 78); fill(g, box(-18, -44, 36, 44, 14), '#39505c', '#6f7f88', 3); dome(g, 92, 0, 66, 46, { glass: 1, c: '#e6f5ea' }); dome(g, -84, 0, 60, 42); astro(g, -28, 26, .62, { t: T }); astro(g, 34, 28, .62, { t: T + .5, c: '#ffd9b0' }); g.restore(); }
export function draw(g, s, T) {
  if (s.play) { const t = s.play.t, k = clamp(t / 1.3, 0, 1); mars(g, T, 300); if (t < 1.5) rocket(g, 350, mix(-20, 402, 1 - (1 - k) ** 2), 2.2, 1 - k * .8); else { const z = clamp((t - 1.5) / .6, 0, 1); rocket(g, 612, 372, 1.5); base(g, 300, 408, 1.75 * (z * (2 - z)), T); } return; }
  g.fillStyle = '#6d2f18'; g.fillRect(-600, -10, 1900, 530); g.fillStyle = RED; g.fillRect(-600, 0, 1900, 60);
  for (let n = 0; n < N; n++) { const [x, y] = at(n); look(g, s.on, s.map[s.on][n], x, y, n); g.strokeStyle = 'rgba(40,20,10,.28)'; g.lineWidth = 1.5; g.strokeRect(x - S / 2, y - S / 2, S, S); if (s.x[n]) { g.fillStyle = 'rgba(40,24,18,.55)'; g.fillRect(x - S / 2, y - S / 2, S, S); line(g, [[x - 14, y - 14], [x + 14, y + 14]], '#fff', 5); line(g, [[x + 14, y - 14], [x - 14, y + 14]], '#fff', 5); } }
  if (s.flag >= 0) { const [x, y] = at(s.flag); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(box(x - S / 2 + 2, y - S / 2 + 2, S - 4, S - 4, 9)); g.strokeStyle = '#ffd640'; g.lineWidth = 4; g.stroke(box(x - S / 2 + 2, y - S / 2 + 2, S - 4, S - 4, 9)); line(g, [[x - 8, y + 22], [x - 8, y - 24]], INK, 5); fill(g, P2(p => { p.moveTo(x - 7, y - 24); p.quadraticCurveTo(x + 8, y - 31 + Math.sin(T * 4) * 3, x + 23, y - 22); p.lineTo(x + 23, y - 3); p.quadraticCurveTo(x + 8, y - 11 + Math.sin(T * 4) * 3, x - 7, y - 4); p.closePath(); }), '#e2342a', INK, 2.5); if (s.res && s.res.n === s.flag) mark(g, x + 20, y + 20, false, 13); }
}
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
