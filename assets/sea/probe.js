/* 해저 터널 ① 바다 밑 살피기: 배에서 구멍을 뚫어(시추) 땅속을 조금씩 알아낸 뒤, 파기 좋은 땅만 지나도록 터널 길을 긋는다.
   칸 아홉 개(X)마다 점이 하나. 양 끝은 육지에서 파 내려간 자리라 이미 안다. 코인 10개, 구멍 하나에 1, 공사가 멈추면 5 */
import { clamp, mix, tx, pill, P2, box, line, dot, fill, rnd, pickOne, small, INK, SOIL, soil, sea, ship, mole, mark } from './art.js';

export const NAMES = ['완만한 땅', '휘어진 땅', '깊은 골짜기'];
const N = 9, X = c => 62 + c * 72, SL = [46, 50, 56], NEED = [7, 6, 6], R = 13, TOPY = 64, DRILL = 1, FAIL = 5;
const bump = (x, c, a, w) => a * Math.exp(-(((x - X(c)) / w) ** 2));
function make(i) {
  for (let k = 0; k < 500; k++) {
    const y0 = rnd(255, 300), tilt = rnd(-26, 26), th = [94, 86, 90][i], q = pickOne([-1, 1]), a = rnd(62, 82), c = rnd(3.2, 4.8), d = rnd(104, 124);
    const f = [x => y0 + tilt * (x / 700) + bump(x, c, q * a, 120), x => y0 + tilt * (x / 700) + bump(x, 2.3, q * a * .8, 86) - bump(x, 5.7, q * a * .8, 86), x => y0 - 34 + bump(x, c, d, 118)][i];
    const bed = i === 2 ? x => 136 + bump(x, c, 74, 92) + Math.sin(x * .03) * 4 : x => 138 + Math.sin(x * .021 + y0) * 9, g = { top: f, bot: x => f(x) + th, bed };
    if (ok(g, i) && !flat(g)) return g;
  } return make(0);
}
const inside = (g, x, y, r) => (y - r < g.top(x) ? 'sand' : y + r > g.bot(x) ? 'rock' : '');
const clear = (g, c, a, b, r) => { for (let j = 0; j <= 6; j++) if (inside(g, mix(X(c), X(c + 1), j / 6), mix(a, b, j / 6), r)) return false; return true; };
const end = (g, c) => Math.round((g.top(X(c)) + g.bot(X(c))) / 2);
/* 풀 수 있는 땅인지: 칸마다 닿을 수 있는 높이를 이어 본다 */
function ok(g, i) { let live = [end(g, 0)]; for (let c = 0; c < N - 1; c++) { const next = new Set(); for (const a of live) for (let b = c === N - 2 ? end(g, N - 1) : 190; b <= (c === N - 2 ? end(g, N - 1) : 480); b += 6) if (Math.abs(a - b) <= SL[i] - 5 && clear(g, c, a, b, R)) next.add(b); live = [...next]; if (!live.length) return false; } return true; }
function flat(g) { const a = end(g, 0), b = end(g, N - 1); for (let c = 0; c < N - 1; c++) if (!clear(g, c, mix(a, b, c / 8), mix(a, b, (c + 1) / 8), R - 4)) return false; return true; }

export function fresh(i) { const g = make(i), a = end(g, 0), b = end(g, N - 1); return { i, g, y: Array.from({ length: N }, (_, c) => Math.round(mix(a, b, c / 8))), core: Array.from({ length: N }, (_, c) => (c % 8 ? 0 : 1)), coin: 10, seen: 0, play: null, fail: null, hold: -1, t: 0, bad: 0 }; }
const steep = (s, c) => Math.abs(s.y[c] - s.y[c + 1]) > SL[s.i], anySteep = s => s.y.some((_, c) => c < N - 1 && steep(s, c));
const at = (s, x) => { const c = clamp(Math.floor((x - X(0)) / 72), 0, N - 2); return mix(s.y[c], s.y[c + 1], (x - X(c)) / 72); };
export const swipe = s => !s.play;
export function down(s, x, y, api) {
  if (s.play) return; const c = clamp(Math.round((x - X(0)) / 72), 0, N - 1);
  if (y < 122) return act.drill(s, c, api); if (c % 8 === 0) return; s.hold = c; move(s, x, y);
}
export function move(s, x, y) { if (s.hold > 0) { s.y[s.hold] = Math.round(clamp(y, s.g.bed(X(s.hold)) + 24, 488)); s.fail = null; } }
export const up = s => { s.hold = -1; };
export const act = {
  drill(s, c, api) { c = +c; if (s.play || s.pipe) return; if (s.core[c]) return api.tip('여기는 이미 아는 곳이에요. <b>다른 부표</b>를 눌러 보세요.'); if (s.coin < DRILL) return api.tip('코인이 없어요. 지금까지 본 것으로 길을 그어 보세요.'); api.say(''); s.coin -= DRILL; s.pipe = { c, t: 0 }; }
};
export function key(s, k) { if (s.play || !/^Arrow(Up|Down|Left|Right)$/.test(k)) return false; s.cur = clamp((s.cur || 1) + (k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0), 1, N - 2); if (/Up|Down/.test(k)) { s.y[s.cur] = clamp(s.y[s.cur] + (k === 'ArrowUp' ? -4 : 4), s.g.bed(X(s.cur)) + 24, 488); s.fail = null; } return true; }
export function run(s) { s.fail = null; s.play = { x: X(0), t: 0 }; }
export function tick(s, dt, api) {
  s.t += dt; if (s.pipe) { s.pipe.t += dt; if (s.pipe.t > .75) { s.core[s.pipe.c] = 1; s.pipe = null; api.view(); } }
  const p = s.play; if (!p) return; p.t += dt; p.x = Math.min(X(8), p.x + dt * 128); s.seen = Math.max(s.seen, p.x + 16);
  const y = at(s, p.x), no = inside(s.g, p.x, y, R - 4);
  if (no) { s.play = null; s.bad++; s.fail = { x: p.x, y: y + (no === 'sand' ? -R : R), k: no }; s.coin = Math.max(0, s.coin - FAIL); api.tip(no === 'sand' ? '<b>모래</b>를 만나 물이 새요. 여기서는 길을 <b>아래로</b> 내려 보세요.' : '<b>단단한 바위</b>에 칼날이 닳았어요. 여기서는 길을 <b>위로</b> 올려 보세요.'); return api.view(); }
  if (p.x >= X(8)) { s.play = null; s.done = true; const n = s.core.filter(Boolean).length - 2; api.finish(s.coin >= NEED[s.i], `코인 ${s.coin}개를 남기고 길을 냈어요!`, '깊은 골짜기 아래로도 길을 냈어요!', `구멍 ${n}개로 땅속을 알아보고 터널 길을 냈어요.`); }
}
export const chip = s => (s.play ? '터널을 파고 있어요' : `코인 ${s.coin}개`);
export function view(s, edit) {
  const st = anySteep(s);
  return { run: edit ? '터널 파기 ▶' : '', off: !!s.play || !!s.pipe || st, ctl: `<p class="md-big">남은 코인 <b>${s.coin}</b><small>⭐ ${NEED[s.i]}개 이상 남기기</small></p><div class="se-key">${['sand', 'good', 'rock'].map(k => `<span style="--c:${SOIL[k][0]}"${k === 'good' ? ' class="on"' : ''}>${SOIL[k][1]}</span>`).join('')}</div><p class="md-how">${st ? '<b class="se-no">빨간 곳은 너무 가팔라요.</b> 기차는 가파른 길을 못 올라가요.' : '<b>부표</b>를 누르면 구멍을 뚫어 땅속을 봐요. <b>동그란 점</b>을 끌어 초록 땅만 지나게 하세요.'}</p><ul class="se-cost"><li>구멍 하나 <b>코인 ${DRILL}</b></li><li>공사가 멈추면 <b>코인 ${FAIL}</b></li></ul>` };
}
/* ---------- 그림 ---------- */
const band = (a, b, x0, x1) => P2(p => { for (let x = x0; x <= x1; x += 8) p[x === x0 ? 'moveTo' : 'lineTo'](x, a(x)); for (let x = x1; x >= x0; x -= 8) p.lineTo(x, b(x)); p.closePath(); });
function layers(g, G, x0, x1) { soil(g, 'sand', band(x => G.bed(x), G.top, x0, x1), x0, 100, x1, 504); soil(g, 'good', band(G.top, G.bot, x0, x1), x0, 100, x1, 504); soil(g, 'rock', band(G.bot, () => 520, x0, x1), x0, 100, x1, 520); line(g, Array.from({ length: Math.ceil((x1 - x0) / 10) + 1 }, (_, i) => [Math.min(x1, x0 + i * 10), G.top(Math.min(x1, x0 + i * 10))]), 'rgba(60,70,50,.45)', 2.5); line(g, Array.from({ length: Math.ceil((x1 - x0) / 10) + 1 }, (_, i) => [Math.min(x1, x0 + i * 10), G.bot(Math.min(x1, x0 + i * 10))]), 'rgba(60,70,50,.45)', 2.5); }
export function draw(g, s, T, o = {}) {
  const G = s.g, sm = small(g); sea(g, T, TOPY, G.bed);
  fill(g, band(G.bed, () => 520, -600, 1296), '#a08d74'); g.save(); g.clip(band(G.bed, () => 520, -600, 1296)); for (let i = -14; i < 34; i++) for (let j = 0; j < 7; j++) tx(g, '?', i * 40 + (j % 2) * 20 + 8, 176 + j * 52, 19, 'rgba(255,255,255,.2)', { min: 8 }); g.restore();
  if (s.done || o.all) layers(g, G, -600, 1296); else if (s.seen) { g.save(); g.clip(box(-600, 0, 600 + s.seen, 520, 0)); layers(g, G, -600, 1296); g.restore(); }
  for (let c = 0; c < N; c++) if (s.core[c]) { const x = X(c), b = box(x - 15, G.bed(x) - 2, 30, 520, 5); g.save(); g.clip(b); layers(g, G, x - 24, x + 24); g.restore(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(b); }
  /* 양쪽 육지와 내려가는 구멍 */
  for (const [x, q] of [[X(0), -1], [X(8), 1]]) { fill(g, P2(p => { p.moveTo(x + q * 700, 30); p.lineTo(x + q * 6, 30); p.quadraticCurveTo(x - q * 24, 44, x - q * 32, G.bed(x - q * 32) + 6); p.lineTo(x + q * 700, G.bed(x) + 30); p.closePath(); }), '#8dba7c', '#5b8450', 3); }
  for (const c of [0, 8]) { const x = X(c), y = s.y[c]; fill(g, box(x - 9, 30, 18, y - 30, 3), '#4d5a61', '#d8dcd6', 3); }
  if (!sm) { pill(g, '육지', 20, 116, '#3f6b35', 14); pill(g, '섬', 684, 116, '#3f6b35', 14); }
  /* 부표 */
  if (!s.play && !s.done) for (let c = 1; c < N - 1; c++) if (!s.core[c] && !(s.pipe && s.pipe.c === c)) { const x = X(c), y = TOPY + 14 + Math.sin(T * 2 + c) * 2.5; dot(g, x, y, 17, '#fff'); dot(g, x, y, 14, '#e2643a'); line(g, [[x, y - 6], [x, y + 6]], '#fff', 3.5); line(g, [[x - 5, y + 1], [x, y + 6], [x + 5, y + 1]], '#fff', 3.5); }
  if (s.pipe) { const x = X(s.pipe.c); ship(g, x, TOPY, .8, T); line(g, [[x, TOPY + 8], [x, mix(TOPY, 500, clamp(s.pipe.t / .7, 0, 1))]], '#33413f', 6); line(g, [[x, TOPY + 8], [x, mix(TOPY, 500, clamp(s.pipe.t / .7, 0, 1))]], '#dfe5e8', 3); }
  /* 터널 길 */
  const pts = s.y.map((y, c) => [X(c), y]); if (s.play || s.done) { const x = s.done ? X(8) : s.play.x, path = [...pts.filter(p => p[0] < x), [x, at(s, x)]]; line(g, path, '#d8dcd6', 32); line(g, path, '#4d5a61', 23); line(g, [...pts.filter(p => p[0] < x), [x, at(s, x)]].map(([a, b]) => [a, b + 8]), '#9aa6ac', 2.5); if (s.play) { const y = at(s, x), a = Math.atan2(at(s, x + 6) - y, 6); mole(g, x + 8, y, .36, { t: T * 3, a }); } else train(g, s, T); }
  if (!s.play && !s.done) { for (let c = 0; c < N - 1; c++) { line(g, [pts[c], pts[c + 1]], 'rgba(255,255,255,.92)', 26); line(g, [pts[c], pts[c + 1]], steep(s, c) ? '#dc2626' : 'rgba(45,58,64,.8)', 18); } for (let c = 1; c < N - 1; c++) { dot(g, pts[c][0], pts[c][1], 14, INK); dot(g, pts[c][0], pts[c][1], 11, s.hold === c || s.cur === c ? '#ffd23c' : '#fff'); line(g, [[pts[c][0] - 4, pts[c][1] - 2], [pts[c][0], pts[c][1] - 6], [pts[c][0] + 4, pts[c][1] - 2]], INK, 2.4); line(g, [[pts[c][0] - 4, pts[c][1] + 2], [pts[c][0], pts[c][1] + 6], [pts[c][0] + 4, pts[c][1] + 2]], INK, 2.4); } }
  if (s.fail) { const { x, y, k } = s.fail; mark(g, x, y, false, 16); if (k === 'sand') for (let i = 0; i < 6; i++) dot(g, x - 20 + i * 8, y + 14 + (T * 60 + i * 13) % 34, 3.5, '#3b8fc4'); if (!sm) pill(g, k === 'sand' ? '물이 새요' : '너무 단단해요', x, y + (k === 'sand' ? -36 : 38), '#dc2626', 16); }
}
function train(g, s, T) { const L = X(8) - X(0) + 160, h = (T * 170) % L; for (let i = 0; i < 4; i++) { const x = X(0) + h - i * 34; if (x < X(0) + 14 || x > X(8) - 14) continue; const y = at(s, x), a = Math.atan2(at(s, x + 5) - at(s, x - 5), 10); g.save(); g.translate(x, y + 1); g.rotate(a); fill(g, box(-16, -8, 31, 15, i ? 3 : 7), '#fff', '#2563b0', 2.5); for (const q of [-9, 0, 9]) fill(g, box(q - 3, -4, 6, 6, 1), '#2563b0'); g.restore(); } }
export const still = (i, f, o) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3, o); };
