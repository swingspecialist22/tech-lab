/* 표준이 사라진 날 ② 제각각 컨테이너: 첫 판은 크기가 다른 상자를 배에 끼워 싣기, 둘째 판은 배·기차·트럭에 모두 맞는 길이 정하기, 셋째 판은 크기가 같아진 컨테이너를 크레인으로 옮기기 */
import { clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, shuffle, pickOne, small, sky, crew, dummy, puff, note, spark, why, water } from './art.js';

export const NAMES = ['끼워 싣기', '길이 정하기', '크레인 옮기기'];
/* 첫 판. 배 짐칸 8칸 × 5줄. [가로, 세로]를 순서대로 싣는다(모두 네 줄 안에 들어가는 묶음) */
const CW = 44, HX = 174, HY = 448, COL = 8, ROW = 5, COLS = ['#e0573a', '#2f7fd1', '#3a9a5c', '#9a55c0', '#d99a12', '#0f98a6'];
const SETS = [[[3, 2], [3, 2], [2, 1], [2, 1], [2, 2], [4, 1], [2, 2]], [[5, 1], [3, 2], [4, 1], [2, 2], [4, 1], [2, 2]], [[4, 1], [3, 2], [1, 3], [2, 2], [3, 1], [2, 2], [4, 1]]];
/* 둘째 판. [트럭, 기차, 배] 길이와 딱 맞는 가장 긴 길이. 앞엣것은 쉬운 것 */
const EASY = [[8, 16, 24], [6, 12, 24], [7, 14, 21]], HARD = [[6, 9, 12, 3], [8, 12, 20, 4], [10, 15, 20, 5]], U = 22, VN = ['트럭', '기차', '배'], VY = [112, 208, 322], LX = 116;
/* 셋째 판 */
const SX = i => 112 + i * 108, BY = 424, BH = 42, BW = 88, CAP = 4, GO = { a: ['서울', '#e0573a'], b: ['광주', '#2f7fd1'], c: ['강릉', '#3a9a5c'] };
export function fresh(i) {
  const s = { i, t: 0, go: null, slips: 0 };
  if (!i) Object.assign(s, pack());
  if (i === 1) { s.v = [pickOne(EASY), pickOne(HARD)]; s.j = 0; s.len = 5; s.miss = 0; }
  if (i === 2) Object.assign(s, yard());
  return s;
}
const pack = () => ({ q: pickOne(SETS), n: 0, x: 2, top: Array(COL).fill(0), put: [], fall: null, hold: 0 });
const gcd = (a, b) => (b ? gcd(b, a % b) : a), best = v => v.slice(0, 3).reduce(gcd);
/* 크레인 판: 꼭 옮겨야 하는 횟수가 3~5번인 모양만 쓴다 */
function yard() {
  for (let k = 0; k < 200; k++) { const all = shuffle(['a', 'a', 'a', 'b', 'b', 'c', 'c']), st = [[], [], [], []]; [3, 2, 2, 0].forEach((n, i) => { st[i] = all.splice(0, n); }); const s4 = shuffle(st), ord = shuffle(['a', 'a', 'a', 'b', 'b', 'c', 'c']), m = need(s4, ord); if (m >= 3 && m <= 4) return { st: s4, ord, o: 0, need: m, mv: 0, up: null, fly: null, sent: 0 }; }
  return { st: [['a', 'b', 'c'], ['b', 'a'], ['c', 'a'], []], ord: ['a', 'b', 'a', 'c', 'b', 'c', 'a'], o: 0, need: 3, mv: 0, up: null, fly: null, sent: 0 };
}
/* 가장 적게 옮기는 횟수 */
export function need(st, ord) {
  let now = [[st.map(a => a.join('')), 0]]; const seen = new Set();
  for (let d = 0; d < 6; d++) {
    const next = [], q = [...now]; while (q.length) { const [a, o] = q.pop(), key = a.join('|') + o; if (seen.has(key)) continue; seen.add(key); if (o === ord.length) return d; for (let i = 0; i < 4; i++) if (a[i].endsWith(ord[o])) { const b = [...a]; b[i] = b[i].slice(0, -1); q.push([b, o + 1]); } next.push([a, o]); }
    now = next.flatMap(([a, o]) => { const r = []; for (let i = 0; i < 4; i++) if (a[i]) for (let j = 0; j < 4; j++) if (i !== j && a[j].length < CAP) { const b = [...a]; b[j] += b[i].slice(-1); b[i] = b[i].slice(0, -1); r.push([b, o]); } return r; }); if (now.length > 9000) return 9;
  } return 9;
}
export const swipe = s => s.i < 2;
/* ---------- 누르기와 끌기 ---------- */
const cur = s => s.q[s.n], setX = (s, x) => { const b = cur(s); if (b) s.x = clamp(Math.round((x - HX) / CW - b[0] / 2), 0, COL - b[0]); };
const land = (s, x, w) => Math.max(...s.top.slice(x, x + w));
export function down(s, x, y, api) {
  if (s.go) return;
  if (!s.i) { if (s.fall) return; s.hold = 1; setX(s, x); return; }
  if (s.i === 1) { if (y > 392) { s.hold = 1; s.len = clamp(Math.round((x - LX) / U), 2, 12); api.say(''); } return; }
  if (s.fly) return; const n = [0, 1, 2, 3].findIndex(i => Math.abs(x - SX(i)) < 54); if (n >= 0 && y < 460) act.pick(s, n, api);
}
export function move(s, x) { if (!s.hold || s.go) return; if (!s.i) { if (!s.fall) setX(s, x); } else if (s.i === 1) s.len = clamp(Math.round((x - LX) / U), 2, 12); }
export function up(s, api) { if (!s.hold) return; s.hold = 0; if (!s.i) act.drop(s, 0, api); }
export function key(s, k, api) {
  if (s.go) return false; const d = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0;
  if (!s.i) { if (d && cur(s)) { s.x = clamp(s.x + d, 0, COL - cur(s)[0]); return true; } if (k === 'ArrowDown') { act.drop(s, 0, api); return true; } }
  if (s.i === 1 && d) { s.len = clamp(s.len + d, 2, 12); return true; } if (s.i === 2 && k >= '1' && k <= '4') { act.pick(s, +k - 1, api); return true; } return false;
}
export const act = {
  drop(s) { if (s.go || s.fall || !cur(s)) return; const [w, h] = cur(s), r = land(s, s.x, w); s.fall = { x: s.x, w, h, r, t: 0, c: COLS[s.n % 6] }; s.why = ''; },
  side(s, d) { if (cur(s) && !s.fall) s.x = clamp(s.x + +d, 0, COL - cur(s)[0]); },
  len(s, d) { if (!s.go) s.len = clamp(s.len + +d, 2, 12); },
  pick(s, n, api) {
    if (s.go || s.fly) return; const a = s.st[n], c = s.ord[s.o]; api.say('');
    if (s.up == null) { if (!a.length) return api.tip('빈자리예요. 컨테이너가 있는 줄을 누르세요.'); const top = a[a.length - 1]; if (top === c) { a.pop(); s.fly = { c, from: n, h: a.length, to: 'truck', t: 0 }; return; } s.up = n; return; }
    const f = s.up; if (f === n) { s.up = null; return; } if (a.length >= CAP) return api.tip('네 층까지만 쌓을 수 있어요. 다른 줄에 놓으세요.'); const k = s.st[f].pop(); s.fly = { c: k, from: f, h: s.st[f].length, to: n, t: 0 }; s.up = null; s.mv++;
  }
};
/* ---------- 해 보기 ---------- */
export function run(s) { if (s.i !== 1 || s.go) return; s.why = ''; const v = s.v[s.j], left = v.slice(0, 3).map(L => L % s.len), n = v.slice(0, 3).map(L => Math.floor(L / s.len)); s.go = { t: 0, left, n, all: n.reduce((a, b) => a + b), ok: left.every(q => !q) && s.len === best(v) }; }
export function tick(s, dt, api) {
  s.t += dt; const g = s.go; if (g && g.done) return; if (g) g.t += dt;
  if (!s.i) {
    if (g) { if (g.ok) { if (g.t > 1.6) { g.done = 1; const gap = holes(s); api.finish(!s.slips, `모두 실었지만 빈틈이 ${gap}칸 남았어요. 하나씩 자리를 맞추느라 오래 걸렸어요!`); } } else if (g.t > 2) { const n = s.slips + 1; Object.assign(s, pack(), { slips: n, go: null, why: '상자가 짐칸 위로 넘쳤어요' }); api.tip('짐칸 위로 넘쳤어요. <b>빈틈이 덜 생기게</b> 자리를 골라 보세요.'); api.view(); } return; }
    const f = s.fall; if (!f) return; f.t += dt; if (f.t < .42) return; for (let c = f.x; c < f.x + f.w; c++) s.top[c] = f.r + f.h; s.put.push(f); s.fall = null; s.n++; const b = cur(s); if (b) s.x = clamp(s.x, 0, COL - b[0]); if (f.r + f.h > ROW) s.go = { t: 0 }; else if (!b) s.go = { t: 0, ok: 1 }; api.view(); return;
  }
  if (s.i === 1) {
    if (!g || g.t < g.all * .16 + 1.7) return; const v = s.v[s.j], w = g.left.findIndex(q => q); if (g.ok) { if (!s.j) { s.j = 1; s.go = null; s.len = 5; api.say('🎉 빈틈없이 딱 맞아요! 이번에는 길이가 다른 트럭과 기차, 배예요.', 'ok'); return api.view(); } g.done = 1; return api.finish(s.miss < 2, '트럭, 기차, 배에 모두 딱 맞는 길이를 찾았어요!'); }
    s.miss++; s.go = null; if (w >= 0) { s.why = `길이 ${s.len}칸은 ${VN[w]}에 ${g.left[w]}칸이 남았어요`; api.tip(`<b>${VN[w]}</b>에 빈자리가 남았어요. 셋 모두 딱 나누어떨어지는 길이를 찾아보세요.`); } else { s.why = `길이 ${s.len}칸은 크레인이 ${g.all}번이나 일해요`; api.tip('빈틈은 없지만 너무 작아요. <b>더 긴 컨테이너</b>로 덜 옮기게 해 보세요.'); } return api.view();
  }
  if (s.fly) { s.fly.t += dt; if (s.fly.t < .62) return; const f = s.fly; s.fly = null; if (f.to === 'truck') { s.o++; s.sent = .01; if (s.o === s.ord.length) s.go = { t: 0 }; } else s.st[f.to].push(f.c); api.view(); }
  if (s.sent) { s.sent += dt; if (s.sent > .5) s.sent = 0; } if (g && g.t > 1.3) { g.done = 1; api.finish(s.mv <= s.need + 1, '', '컨테이너가 척척 옮겨져요!', `크기가 같으니 어디에나 딱 쌓여서, ${s.mv}번만 옮겨 놓고 모두 보냈어요.`); }
}
const holes = s => { const c = Array(COL).fill(0); s.put.forEach(f => { for (let x = f.x; x < f.x + f.w; x++) c[x] += f.h; }); return s.top.reduce((a, h, x) => a + h - c[x], 0); };
export const chip = s => (!s.i ? `상자 ${s.put.length} / ${s.q.length}` : s.i === 1 ? (s.go ? '크레인으로 싣는 중' : `${s.j + 1}번째 · 길이 ${s.len}칸`) : `보낸 것 ${s.o} / ${s.ord.length}`);
export function view(s, edit) {
  const b = !edit || !!s.go;
  if (!s.i) return { run: edit ? '내려놓기 ▼' : '', off: b || !!s.fall, ctl: `<p class="md-how">상자 크기가 모두 달라요. 판을 누른 채 좌우로 끌어 <b>자리를 고르고, 손을 떼면</b> 내려가요.</p><div class="ct-btns"><button class="btn sm" data-do="side -1"${b ? ' disabled' : ''}>◀ 왼쪽</button><button class="btn sm" data-do="side 1"${b ? ' disabled' : ''}>오른쪽 ▶</button></div><p class="md-how">상자 <b>${s.q.length}개</b>를 모두 빨간 선 아래에 실으세요.</p>${why(s)}<p class="md-how">⭐ 넘치지 않고 한 번에 싣기</p>` };
  if (s.i === 1) return { run: edit ? '실어 보기 ▶' : '', off: b, ctl: `<div class="md-big">컨테이너 길이 <b>${s.len}</b>칸</div><div class="ct-btns"><button class="btn sm" data-do="len -1"${b || s.len < 3 ? ' disabled' : ''}>－ 짧게</button><button class="btn sm" data-do="len 1"${b || s.len > 11 ? ' disabled' : ''}>＋ 길게</button></div><p class="md-how">트럭, 기차, 배에 <b>모두 빈틈없이</b> 실리는 길이를 정하세요. 그중 <b>가장 긴 것</b>이 좋아요. 그래야 크레인이 덜 움직여요.</p>${why(s)}<p class="md-how">⭐ 두 번째 배까지 한 번만 틀리기</p>` };
  return { run: '', ctl: `<p class="md-how">트럭이 갈 도시의 컨테이너가 <b>맨 위</b>에 있으면 눌러서 바로 보내요.</p><p class="md-how">다른 것에 막혀 있으면 그 줄을 눌러 들고, <b>옮겨 놓을 줄</b>을 누르세요.</p><ul class="se-cost"><li>옮겨 놓은 횟수 <b>${s.mv}</b></li></ul><p class="md-how">⭐ ${s.need + 1}번까지만 옮겨 놓기</p>` };
}
/* ---------- 그림 ---------- */
export function can(g, x, y, w, h, c, t) { fill(g, box(x, y, w, h, 4), c, '#22333f', 3); g.save(); g.beginPath(); g.rect(x + 4, y + 4, w - 8, h - 8); g.clip(); for (let q = x + 11; q < x + w - 4; q += 12) line(g, [[q, y + 7], [q, y + h - 7]], 'rgba(255,255,255,.3)', 4); g.restore(); if (t) { const q = t.length > 1 ? 26 : 17; fill(g, box(x + w / 2 - q, y + h / 2 - 12, q * 2, 24, 5), 'rgba(255,255,255,.92)'); tx(g, t, x + w / 2, y + h / 2 + 1, 17, INK); } }
const hook = (g, x, y, w) => { line(g, [[x, -20], [x, y - 22]], '#56636f', 4); line(g, [[x - w / 2 + 6, y], [x, y - 22], [x + w / 2 - 6, y]], '#56636f', 3); fill(g, box(x - 14, y - 32, 28, 13, 4), '#f0b429', '#8a6a00', 2.5); };
function drawPack(g, s, T) {
  sky(g, 'now', T, 400); water(g, -600, 440, 1900, 220, T, '#4aa3d4'); const go = s.go, b = cur(s), over = go && !go.ok, tilt = over ? Math.sin(go.t * 5) * .03 : 0, W = COL * CW;
  fill(g, box(-60, 396, 128, 120, 4), '#b9c0c4', '#7d878c', 3); g.save(); g.translate(350, 470); g.rotate(tilt); g.translate(-350, -470);
  fill(g, P2(p => { p.moveTo(HX - 74, 372); p.lineTo(HX - 10, 372); p.lineTo(HX - 10, HY + 6); p.lineTo(HX + W + 10, HY + 6); p.lineTo(HX + W + 10, 372); p.lineTo(HX + W + 80, 372); p.quadraticCurveTo(HX + W + 52, 452, HX + W + 14, 492); p.lineTo(HX - 34, 492); p.quadraticCurveTo(HX - 66, 440, HX - 74, 372); p.closePath(); }), '#2f4a63', '#182a3a', 3.5);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(HX, HY - ROW * CW, W, ROW * CW); g.strokeStyle = 'rgba(80,100,115,.28)'; g.lineWidth = 1.5; g.beginPath(); for (let c = 0; c <= COL; c++) { g.moveTo(HX + c * CW, HY - ROW * CW); g.lineTo(HX + c * CW, HY); } for (let r = 0; r <= ROW; r++) { g.moveTo(HX, HY - r * CW); g.lineTo(HX + W, HY - r * CW); } g.stroke();
  for (const f of s.put) can(g, HX + f.x * CW, HY - (f.r + f.h) * CW, f.w * CW, f.h * CW, f.c); if (go && go.ok) { const c = s.top.map((h, x) => { for (let r = 0; r < h; r++) if (!s.put.some(f => x >= f.x && x < f.x + f.w && r >= f.r && r < f.r + f.h)) { fill(g, box(HX + x * CW + 5, HY - (r + 1) * CW + 5, CW - 10, CW - 10, 5), 'rgba(220,38,38,.28)', '#dc2626', 3); } }); void c; }
  line(g, [[HX - 12, HY - ROW * CW], [HX + W + 12, HY - ROW * CW]], '#dc2626', 5); g.restore();
  const f = s.fall; if (f) { const y1 = HY - (f.r + f.h) * CW, y = mix(66, y1, ease(f.t / .4)); can(g, HX + f.x * CW, y, f.w * CW, f.h * CW, f.c); }
  else if (b && !go) { const w = b[0] * CW, h = b[1] * CW, x = HX + s.x * CW, r = land(s, s.x, b[0]), y = HY - (r + b[1]) * CW; g.setLineDash([8, 7]); fill(g, box(x + 2, y + 2, w - 4, h - 4, 4), 'rgba(255,255,255,.35)', r + b[1] > ROW ? '#dc2626' : COLS[s.n % 6], 3.5); g.setLineDash([]); hook(g, x + w / 2, 66, w); can(g, x, 66, w, h, COLS[s.n % 6]); }
  /* 기다리는 상자 */
  if (s.q[s.n + 1]) fill(g, box(584, 62, 110, 196, 12), 'rgba(255,255,255,.88)', '#8b98a5', 2.5), tx(g, '다음 상자', 639, 84, 15, '#56636f'); let y = 102; for (let k = 1; k < 4 && s.q[s.n + k]; k++) { const [w, h] = s.q[s.n + k]; can(g, 639 - w * 8.5, y, w * 17, h * 17, COLS[(s.n + k) % 6]); y += h * 17 + 9; if (y > 234) break; }
  crew(g, 34, 398, .8, 'now', { t: s.fall ? T : 0 }); if (over) note(g, '넘쳤어요!', 350, 190); if (go && go.ok) note(g, '다 실었지만 빈틈투성이', 350, 130, '#b45309', 20);
}
const wheel = (g, x, y, r = 13) => { dot(g, x, y, r, '#22302e'); dot(g, x, y, r * .45, '#c9d2d6'); };
function drawSize(g, s, T) {
  sky(g, 'now', T, 352); const v = s.v[s.j], go = s.go, L = s.len; fill(g, box(-600, 132, 1900, 12, 0), '#8d979b'); line(g, [[-600, 228], [1300, 228]], '#7a6248', 7); for (let x = -40; x < 760; x += 30) line(g, [[x, 234], [x + 12, 234]], '#7a6248', 5); water(g, -600, 338, 1900, 60, T, '#4aa3d4'); g.fillStyle = '#e8e2d4'; g.fillRect(-600, 392, 1900, 300); line(g, [[-600, 392], [1300, 392]], '#b7ab92', 4);
  let k = 0; v.slice(0, 3).forEach((len, r) => {
    const y = VY[r], w = len * U; if (!r) { fill(g, P2(p => { p.moveTo(LX + w + 8, y + 4); p.lineTo(LX + w + 8, y - 44); p.lineTo(LX + w + 38, y - 44); p.lineTo(LX + w + 58, y - 18); p.lineTo(LX + w + 58, y + 4); p.closePath(); }), '#f0b429', '#8a6a00', 3); fill(g, poly([[LX + w + 24, y - 37], [LX + w + 36, y - 37], [LX + w + 48, y - 19], [LX + w + 24, y - 19]]), '#d8eefb'); fill(g, box(LX - 4, y, w + 14, 10, 3), '#56636f', '#2c3a42', 2.5); for (const x of [LX + 18, LX + w - 20, LX + w + 36]) wheel(g, x, y + 14); }
    if (r === 1) { fill(g, box(LX - 4, y, w + 8, 10, 3), '#56636f', '#2c3a42', 2.5); for (let x = LX + 20; x < LX + w; x += 46) wheel(g, x, y + 13, 9); line(g, [[LX + w + 4, y + 6], [LX + w + 16, y + 6]], '#2c3a42', 5); fill(g, P2(p => { p.moveTo(LX + w + 16, y + 10); p.lineTo(LX + w + 16, y - 42); p.lineTo(LX + w + 62, y - 42); p.quadraticCurveTo(LX + w + 92, y - 26, LX + w + 92, y + 10); p.closePath(); }), '#4f8f6b', '#23492f', 3); fill(g, box(LX + w + 50, y - 33, 24, 16, 3), '#d8eefb'); }
    if (r === 2) { fill(g, P2(p => { p.moveTo(LX - 58, y - 10); p.lineTo(LX - 8, y - 10); p.lineTo(LX - 8, y + 4); p.lineTo(LX + w + 8, y + 4); p.lineTo(LX + w + 8, y - 10); p.lineTo(LX + w + 40, y - 10); p.quadraticCurveTo(LX + w + 24, y + 30, LX + w + 4, y + 46); p.lineTo(LX - 40, y + 46); p.quadraticCurveTo(LX - 54, y + 20, LX - 58, y - 10); p.closePath(); }), '#2f4a63', '#182a3a', 3); fill(g, box(LX - 50, y - 52, 34, 42, 4), '#f7f7f2', '#56636f', 2.5); fill(g, box(LX - 44, y - 44, 22, 11, 2), '#7fb8dc'); }
    for (let u = 0; u <= len; u++) line(g, [[LX + u * U, y - 2], [LX + u * U, y - (u % 5 ? 8 : 13)]], '#22302e', 2.5); if (!go) { line(g, [[LX, y - 24], [LX + w, y - 24]], '#33413f', 2.5); pill(g, `${VN[r]} ${len}칸`, LX + w / 2, y - 26, '#33413f', 17); }
    if (go) { for (let n = 0; n < go.n[r]; n++, k++) { const t = go.t - .15 - k * .16; if (t < 0) continue; const y1 = y - 38, yy = mix(y1 - 90, y1, ease(t / .3)); g.globalAlpha = clamp(t / .1, 0, 1); can(g, LX + n * L * U + 1, yy, L * U - 2, 38, COLS[n % 2 ? 1 : 0]); g.globalAlpha = 1; } const end = go.all * .16 + .4; if (go.left[r] && go.t > end) { const x = LX + go.n[r] * L * U; fill(g, box(x + 1, y - 38, go.left[r] * U - 2, 38, 3), 'rgba(220,38,38,.3)', '#dc2626', 3); note(g, `${go.left[r]}칸 남음`, x + go.left[r] * U / 2, y - 56); } }
  });
  if (go && go.t > go.all * .16 + .5) { if (go.ok) { note(g, '모두 딱!', 520, 84, '#15803d', 21); spark(g, 520, 84, (go.t - go.all * .16 - .5) / .9); } else if (!go.left.some(q => q)) note(g, `너무 작아서 ${go.all}번 옮겨요`, 530, 84, '#b45309'); }
  /* 정하는 컨테이너 */
  tx(g, '컨테이너', 60, 434, 17, '#6b5f49'); tx(g, '길이', 60, 457, 17, '#6b5f49'); can(g, LX, 418, L * U, 54, '#f08a24', String(L)); const hx = LX + L * U; if (!go) { dot(g, hx, 445, 19, '#fff'); dot(g, hx, 445, 16, '#d2562a'); fill(g, poly([[hx - 11, 445], [hx - 3, 438], [hx - 3, 452]]), '#fff'); fill(g, poly([[hx + 11, 445], [hx + 3, 438], [hx + 3, 452]]), '#fff'); } for (let u = 2; u <= 12; u++) { line(g, [[LX + u * U, 478], [LX + u * U, 486]], '#8b7b5e', 2.5); } crew(g, 640, 484, .84, 'now', { t: go ? T : 0 });
}
function drawYard(g, s, T) {
  sky(g, 'now', T, 392); water(g, -600, 432, 1900, 220, T, '#4aa3d4'); const go = s.go, f = s.fly; fill(g, box(504, 410, 900, 200, 4), '#c5ccd0', '#7d878c', 3);
  fill(g, P2(p => { p.moveTo(26, 396); p.lineTo(52, BY + 3); p.lineTo(490, BY + 3); p.lineTo(496, 396); p.lineTo(500, 396); p.quadraticCurveTo(494, 460, 470, 484); p.lineTo(70, 484); p.quadraticCurveTo(38, 450, 26, 396); p.closePath(); }), '#2f4a63', '#182a3a', 3.5);
  const at = (n, h) => [SX(n) - BW / 2, BY - (h + 1) * BH]; for (let n = 0; n < 4; n++) { if (!go && !f) { const on = s.up === n, ok = s.up != null && !on && s.st[n].length < CAP; if (ok) { const [x, y] = at(n, s.st[n].length); g.setLineDash([8, 7]); fill(g, box(x + 2, y + 2, BW - 4, BH - 4, 5), 'rgba(255,241,230,.75)', '#d2562a', 3.5); g.setLineDash([]); } } s.st[n].forEach((c, h) => { const lift = s.up === n && h === s.st[n].length - 1, [x, y] = at(n, h); if (lift) hook(g, x + BW / 2, y - 26 + Math.sin(T * 4) * 3, BW); can(g, x, y - (lift ? 26 - Math.sin(T * 4) * 3 : 0), BW, BH, GO[c][1], GO[c][0]); }); }
  /* 트럭 */
  const c = s.ord[s.o], out = s.sent ? ease(s.sent / .5) : 0, tr = (dx, col, full) => { const x = 524 + dx, y = 394; if (full) can(g, x, y - BH, BW, BH, col, GO[s.ord[s.o - 1]][0]); fill(g, box(x - 4, y, BW + 12, 9, 3), '#56636f', '#2c3a42', 2.5); fill(g, P2(p => { p.moveTo(x + BW + 6, y + 6); p.lineTo(x + BW + 6, y - 42); p.lineTo(x + BW + 30, y - 42); p.lineTo(x + BW + 46, y - 18); p.lineTo(x + BW + 46, y + 6); p.closePath(); }), col, '#22333f', 3); for (const q of [14, 66, BW + 28]) wheel(g, x + q, y + 12, 11); };
  if (s.sent) tr(out * 260, GO[s.ord[s.o - 1]][1], 1); else if (c) tr(0, GO[c][1], 0); if (go) { crew(g, 560, 408, .86, 'now', { t: T }); crew(g, 624, 408, .86, 'now', { t: T, c: '#d9675a' }); note(g, '모두 보냈어요!', 350, 80, '#15803d', 22); spark(g, 350, 80, go.t / .9); }
  if (c && !f && !s.sent) { const y = 306 + Math.sin(T * 3) * 3; pill(g, `${GO[c][0]}행`, 574, y, GO[c][1], 19); }
  if (f) { const u = f.t / .62, [x0, y0] = at(f.from, f.h), [x1, y1] = f.to === 'truck' ? [524, 394 - BH] : at(f.to, s.st[f.to].length), hi = Math.min(y0, y1) - 74, x = mix(x0, x1, ease((u - .25) / .5)), y = u < .3 ? mix(y0, hi, ease(u / .3)) : u > .7 ? mix(hi, y1, ease((u - .7) / .3)) : hi; hook(g, x + BW / 2, y, BW); can(g, x, y, BW, BH, GO[f.c][1], GO[f.c][0]); }
  if (!go) { fill(g, box(516, 62, 176, 78, 12), 'rgba(255,255,255,.9)', '#8b98a5', 2.5); tx(g, '트럭이 오는 순서', 604, 82, 14, '#56636f'); s.ord.slice(s.o, s.o + 4).forEach((q, k) => can(g, 526 + k * 40, k ? 104 : 98, k ? 32 : 36, k ? 20 : 28, GO[q][1])); }
}
export function draw(g, s, T) { [drawPack, drawSize, drawYard][s.i](g, s, T); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
