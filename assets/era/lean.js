/* 시간 여행 건축가 ④ 기울어진 빌딩: 첫 판은 층이 올라갈 때마다 강철 줄을 당겨 버티기, 둘째 판은 막대로 두 건물 잇기, 셋째 판은 하늘 공원을 수평으로 올리기 */
import { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, shuffle, small, sky, crew, puff, spark, note, arrow, why } from './art.js';

export const NAMES = ['강철 줄 당기기', '두 건물 잇기', '하늘 공원'];
/* 첫 판. 층마다 무게 1~3, 당긴 만큼 버틴다. 초록 칸 안이면 안전 */
const FL = 10, FH = 23, DX = 16, BX = 236, FW = 118, GAP = 2.5, SAFE = .6, CR = 4;
/* 둘째 판. 붙박이 점(A 왼쪽, B 오른쪽)과 빈 점(T 바닥, U 아래) */
const ND = { A0: [240, 170], A1: [205, 270], B0: [520, 170], B1: [520, 270], T1: [310, 170], T2: [380, 170], T3: [450, 170], U1: [310, 270], U2: [380, 270], U3: [450, 270] }, DECK = ['A0T1', 'T1T2', 'T2T3', 'T3B0'], LONG = 150, BARS = 9, FEW = 6;
/* 셋째 판 */
const LOW = 398, HIGH = 158, BADT = 34, TREES = 5;
export function fresh(i) {
  const s = { i, t: 0, go: null, slips: 0 };
  if (!i) Object.assign(s, lift());
  if (i === 1) Object.assign(s, { bars: [], from: null, at: null, weak: null, tries: 0 });
  if (i === 2) Object.assign(s, park());
  return s;
}
const lift = () => ({ on: 0, n: 0, w: shuffle([1, 1, 1, 2, 2, 2, 2, 3, 3, 1]), load: 0, pull: 0, d: 0, red: 0, crack: 0, wait: 0, calm: 0, hit: null, tug: 0 });
const park = () => ({ on: 0, y: [LOW, LOW], hold: null, key: [0, 0], red: 0, trees: Array(TREES).fill(0), wind: null, calm: 1.6, land: 0 });
export const swipe = s => s.i > 0;
/* ---------- 둘째 판: 막대 ---------- */
const id = (a, b) => (a < b ? a + b : b + a), ends = k => [k.slice(0, 2), k.slice(2)], dist = (a, b) => Math.hypot(ND[a][0] - ND[b][0], ND[a][1] - ND[b][1]), fixed = n => n[0] === 'A' || n[0] === 'B';
const near = (x, y, r = 34) => { let b = null, m = r; for (const n in ND) { const d = Math.hypot(x - ND[n][0], y - ND[n][1]); if (d < m) { m = d; b = n; } } return b; };
function join(s, a, b, api) {
  const k = id(a, b); if (DECK.includes(k) || (a[0] === b[0] && fixed(a)) || (fixed(a) && fixed(b))) return api.tip('그 사이에는 막대가 필요 없어요.'); if (s.bars.includes(k)) { s.bars = s.bars.filter(q => q !== k); return api.say(''); }
  if (dist(a, b) > LONG || (ND[a][1] === ND[b][1] && dist(a, b) > 110)) return api.tip('막대가 짧아서 닿지 않아요. <b>가까운 점</b>끼리 이으세요.'); if (s.bars.length >= BARS) return api.tip('막대를 다 썼어요. 막대를 누르면 떼어 낼 수 있어요.'); s.bars.push(k); s.weak = null; api.say('');
}
/* 이은 막대로 바닥 점이 버티는지 계산한다(움직이는 양이 아주 크면 받침이 없는 것) */
function check(s) {
  const all = [...DECK, ...s.bars], free = Object.keys(ND).filter(n => !fixed(n) && all.some(k => ends(k).includes(n))), n = free.length * 2, M = Array.from({ length: n }, (_, r) => Array.from({ length: n + 1 }, (_, c) => (r === c ? 1e-7 : 0)));
  for (const k of all) { const [a, b] = ends(k), L = dist(a, b), v = [(ND[b][0] - ND[a][0]) / L, (ND[b][1] - ND[a][1]) / L], q = [free.indexOf(a), free.indexOf(b)]; for (let e = 0; e < 2; e++) for (let f = 0; f < 2; f++) if (q[e] >= 0 && q[f] >= 0) for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) M[q[e] * 2 + x][q[f] * 2 + y] += (e === f ? 1 : -1) * v[x] * v[y] * 100 / L; }
  free.forEach((f, k) => { if (f[0] === 'T') M[k * 2 + 1][n] = 1; });
  for (let c = 0; c < n; c++) { let p = c; for (let r = c; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; if (f) for (let x = c; x <= n; x++) M[r][x] -= f * M[c][x]; } }
  let bad = null, m = 1e3; free.forEach((f, k) => { const u = Math.abs(M[k * 2 + 1][n] / M[k * 2 + 1][k * 2 + 1]); if (f[0] === 'T' && u > m) { m = u; bad = f; } }); return bad;
}
/* 버티지 못할 때만 돌리는 처지는 움직임 */
function sagStart(s) { const p = {}; for (const n in ND) p[n] = { x: ND[n][0], y: ND[n][1], px: ND[n][0], py: ND[n][1] }; return { p, k: [...DECK, ...s.bars].map(k => [...ends(k), dist(...ends(k)) * 1.035]) }; }
function sagStep(o) { for (const n in o.p) if (!fixed(n)) { const q = o.p[n], x = q.x + (q.x - q.px) * .985, y = q.y + (q.y - q.py) * .985 + .16; q.px = q.x; q.py = q.y; q.x = x; q.y = y; } for (let i = 0; i < 24; i++) for (const [a, b, L] of o.k) { const A = o.p[a], B = o.p[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, fa = fixed(a), fb = fixed(b), w = (d - L) / d / (fa || fb ? 1 : 2); if (!fa) { A.x += dx * w; A.y += dy * w; } if (!fb) { B.x -= dx * w; B.y -= dy * w; } } }
/* ---------- 누르기와 끌기 ---------- */
export function down(s, x, y, api) {
  if (!s.i) { if (s.on && y > 424) act.tug(s, x < 350 ? '1' : '-1'); return; }
  if (s.i === 1) { if (s.go) return; const n = near(x, y); if (n) { if (s.from && s.from !== n && !s.drag) { join(s, s.from, n, api); s.from = null; return; } s.from = n; s.drag = 1; s.at = [x, y]; s.mv = 0; return; } s.from = null; const h = s.bars.find(k => { const [a, b] = ends(k).map(q => ND[q]), u = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), 0, 1); return Math.hypot(x - mix(a[0], b[0], u), y - mix(a[1], b[1], u)) < 13; }); if (h) { s.bars = s.bars.filter(k => k !== h); s.weak = null; api.say(''); } return; }
  if (s.on) s.hold = x < 350 ? 0 : 1;
}
export function move(s, x, y, dx, dy) { if (s.i === 1 && s.drag) { s.at = [x, y]; s.mv += Math.hypot(dx, dy); } if (s.i === 2 && s.hold != null) s.hold = x < 350 ? 0 : 1; }
export function up(s, api) { s.hold = null; if (s.i === 1 && s.drag) { s.drag = 0; const n = s.at && near(...s.at); if (n && n !== s.from) { join(s, s.from, n, api); s.from = null; } else if (s.mv > 24) s.from = null; s.at = null; } }
export function key(s, k) { if (!s.i && s.on && (k === 'ArrowLeft' || k === 'ArrowRight')) { act.tug(s, k === 'ArrowLeft' ? '1' : '-1'); return true; } if (s.i === 2 && s.on && (k === 'ArrowLeft' || k === 'ArrowRight')) { s.key[k === 'ArrowLeft' ? 0 : 1] = .2; return true; } return false; }
export const act = {
  tug(s, d) { if (!s.on || s.go) return; s.pull = Math.max(0, s.pull + +d); s.tug = +d * .35; },
  clear(s, _, api) { if (s.go) return; s.bars = []; s.weak = s.from = null; api.say(''); }
};
/* ---------- 해 보기 ---------- */
export function run(s) { if (s.go || (s.i !== 1 && s.on)) return; if (s.i === 1) { s.tries++; s.why = ''; s.from = null; const bad = check(s); s.go = { t: 0, bad, ok: !bad, sag: bad ? sagStart(s) : null, acc: 0 }; s.weak = null; } else s.on = 1; }
export function tick(s, dt, api) {
  s.t += dt; const g = s.go; if (g && g.done) return; if (g) g.t += dt;
  if (!s.i) {
    if (s.tug) s.tug = Math.sign(s.tug) * Math.max(0, Math.abs(s.tug) - dt); if (!s.on) return;
    if (g) { if (g.ok) { if (g.t > 2.4) { g.done = 1; api.finish(s.crack <= 1 && !s.slips, '기울어진 건물이 꿋꿋하게 서 있어요!', '', ''); } } else if (g.t > 1.8) { const k = s.slips + 1; Object.assign(s, { go: null }, lift(), { slips: k }); api.tip('금이 너무 많이 갔어요. 층이 <b>무거울수록 줄을 더</b> 당기세요.'); api.view(); } return; }
    const net = s.load - s.pull; s.d += (clamp(net * .36, -1.35, 1.35) - s.d) * dt * 1.5; if (s.hit && (s.hit.t += dt) > .7) s.hit = null;
    if (Math.abs(s.d) > SAFE) { s.red += dt; if (s.red > 1.3) { s.red = 0; s.crack++; s.hit = { t: 0 }; if (s.crack >= CR) { s.go = { t: 0 }; } api.view(); } } else s.red = Math.max(0, s.red - dt * 2);
    if (s.n < FL) { s.wait += dt; if (s.wait > GAP) { s.wait = 0; s.load += s.w[s.n]; s.n++; s.bump = 0; api.view(); } } else if (Math.abs(s.d) < SAFE && (s.calm += dt) > 1.8) { s.go = { t: 0, ok: 1 }; api.view(); } return;
  }
  if (s.i === 1) {
    if (!g) return; if (g.sag) { g.acc += Math.min(dt, .05); while (g.acc > 1 / 60) { g.acc -= 1 / 60; if (g.t > .7) sagStep(g.sag); } }
    if (g.t < (g.ok ? 4 : 3.2)) return; if (g.ok) { g.done = 1; return api.finish(s.bars.length <= FEW, '두 건물이 서로 단단히 잡고 있어요!', '', ''); }
    s.weak = g.bad; s.go = null; s.why = '받치지 않은 점에서 바닥이 처졌어요'; api.tip('바닥이 처졌어요. <b>빨간 점</b>이 움직이지 않게 막대로 받쳐 보세요.'); return api.view();
  }
  if (!s.on || s.land) { if (s.land) { s.land += dt; if (s.land > 3 && !s.done) { s.done = 1; const n = s.trees.filter(v => !v).length; api.finish(n >= 4, '', '구름 위에 하늘 공원이 생겼어요!', `나무 ${n}그루를 지키며 공원을 200m 높이까지 올렸어요.`); } } return; }
  s.trees = s.trees.map(v => (v ? v + dt : 0)); for (const q of [0, 1]) { if (s.key[q] > 0) s.key[q] -= dt; if (s.hold === q || s.key[q] > 0) s.y[q] = Math.max(HIGH, s.y[q] - 66 * dt); }
  if (s.wind) { s.wind.t += dt; if (s.wind.t > .9 && s.wind.t < 1.5 && s.y[s.wind.q] > HIGH) s.y[s.wind.q] = Math.min(LOW, s.y[s.wind.q] + 46 * dt); if (s.wind.t > 1.6) { s.wind = null; s.calm = 1.7 + Math.random() * 1.4; } } else if ((s.calm -= dt) < 0) s.wind = { q: Math.random() < .5 ? 0 : 1, t: 0 };
  const e = s.y[1] - s.y[0]; if (Math.abs(e) > BADT) { s.red += dt; if (s.red > .8) { s.red = 0; const L = s.trees.map((v, k) => (v ? -1 : k)).filter(k => k >= 0), k = e > 0 ? L[L.length - 1] : L[0]; s.trees[k] = .01; if (L.length < 2) { const c = s.slips + 1; Object.assign(s, park(), { slips: c }); api.tip('나무가 모두 미끄러졌어요. <b>낮은 쪽 줄</b>을 감아 수평을 맞추세요.'); } api.view(); } } else s.red = Math.max(0, s.red - dt);
  if (s.y[0] <= HIGH && s.y[1] <= HIGH) { s.land = .01; api.view(); }
}
const left = s => s.trees.filter(v => !v).length;
export const chip = s => (!s.i ? `${s.n} / ${FL}층` : s.i === 1 ? (s.go ? '사람들이 건너요' : `막대 ${s.bars.length} / ${BARS}`) : `나무 ${left(s)}그루`);
export function view(s, edit) {
  const b = !edit || !!s.go;
  if (!s.i) return { run: edit && !s.on ? '층 올리기 시작 ▶' : '', ctl: `<p class="md-how">기울어진 건물이라 층이 올라갈수록 <b>더 넘어지려고</b> 해요. 바늘이 <b>초록 칸</b>에 있게 강철 줄을 당기거나 푸세요.</p>${s.on ? `<div class="ct-btns"><button class="btn sm" data-do="tug 1"${b ? ' disabled' : ''}>줄 당기기</button><button class="btn sm" data-do="tug -1"${b ? ' disabled' : ''}>줄 풀기</button></div>` : ''}<p class="md-how">내려오는 층의 <b>점이 많을수록</b> 무거워요.</p><ul class="se-cost"><li>벽에 간 금 <b>${s.crack}</b> / ${CR}</li></ul><p class="md-how">⭐ 금이 하나까지</p>` };
  if (s.i === 1) return { run: edit ? '사람들 건너기 ▶' : '', off: b || !s.bars.length, ctl: `<div class="md-big">쓴 막대 <b>${s.bars.length}</b> / ${BARS}개</div><p class="md-how">점에서 점으로 끌어 <b>막대</b>를 이으세요. 막대를 누르면 떨어져요.</p><p class="md-how">사람들이 지나갈 때 바닥의 <b>세 점</b>이 처지지 않아야 해요. 양쪽 건물에 붙은 네 점은 움직이지 않아요.</p><div class="ct-btns"><button class="btn sm" data-do="clear"${b || !s.bars.length ? ' disabled' : ''}>막대 모두 떼기</button></div>${why(s)}<p class="md-how">⭐ 막대 ${FEW}개 이하로 잇기</p>` };
  return { run: edit && !s.on ? '올리기 시작 ▶' : '', ctl: `<p class="md-how">판의 <b>왼쪽을 누르고 있으면</b> 왼쪽 줄이, <b>오른쪽을 누르고 있으면</b> 오른쪽 줄이 감겨요. 방향키로도 할 수 있어요.</p><p class="md-how">한쪽으로 많이 기울면 나무가 미끄러져요. 바람이 불면 한쪽이 내려가요.</p><ul class="se-cost"><li>남은 나무 <b>${left(s)}</b> / ${TREES}</li></ul><p class="md-how">⭐ 나무 네 그루 이상 지키기</p>` };
}
/* ---------- 그림 ---------- */
const GL = '#8fc4e6', GL2 = '#2f5f86', STEEL = '#e07a2f', STEEL2 = '#8a4210';
function slab(g, x, y, x2, y2, w, k = 1) { fill(g, poly([[x, y], [x + w, y], [x2 + w, y2], [x2, y2]]), k ? GL : '#f3f0e8', GL2, 2.2); for (let i = 1; i < 6; i++) line(g, [[x + w * i / 6, y - 3], [x2 + w * i / 6, y2 + 5]], 'rgba(255,255,255,.65)', 3); line(g, [[x, y], [x + w, y]], '#f7f7f2', 4.5); }
const dots = (g, x, y, n) => { fill(g, box(x - 30, y - 12, 60, 24, 12), '#33413f'); for (let i = 0; i < n; i++) dot(g, x + (i - (n - 1) / 2) * 16, y, 5.5, '#ffd23c'); };
function drawLean(g, s, T) {
  sky(g, 'now', T, 420); const go = s.go, fall = go && !go.ok ? ease(clamp(go.t / 1.5, 0, 1)) : 0, d = s.d + fall * 2.2, X = n => BX + n * DX + d * (n / FL) ** 2 * 62, Y = n => 420 - n * FH + Math.max(0, d) * (n / FL) ** 2 * 26, n = s.n;
  fill(g, box(BX - 34, 412, FW + 60, 20, 4), '#8b98a5', '#56636f', 3); for (let k = 0; k < n; k++) slab(g, X(k), Y(k), X(k + 1), Y(k + 1), FW); if (!s.on) { g.setLineDash([9, 8]); fill(g, poly([[BX, 412], [BX + FW, 412], [BX + FL * DX + FW, 420 - FL * FH], [BX + FL * DX, 420 - FL * FH]]), 'rgba(255,255,255,.35)', '#56636f', 3); g.setLineDash([]); pill(g, '이렇게 기울여 지어요', BX + 5 * DX + 60, 304, '#33413f', 17); }
  const tight = clamp(s.pull / 18, 0, 1), top = Math.max(n, 1); if (n) for (const q of [0, 1]) { const P = [[176 - q * 16, 418]]; for (let k = Math.max(1, Math.ceil(top / 3)); k <= top; k++) P.push([X(k) - 4 + q * 12, Y(k) + 2]); line(g, P, STEEL2, 5 + tight * 3); line(g, P, s.tug > 0 ? '#ffb347' : STEEL, 2.5 + tight * 3); }
  fill(g, box(142, 408, 52, 22, 5), '#f0b429', '#8a6a00', 3); crew(g, 104 - Math.abs(s.tug) * 34, 424, .84, 'now', { t: s.tug ? T * 1.6 : 0 });
  for (let k = 0; k < s.crack; k++) { const a = 1 + (k * 3) % Math.max(1, n - 1), x = X(a) + 30 + k * 19, y = Y(a) - 4; line(g, [[x, y], [x + 7, y - 8], [x - 1, y - 15], [x + 8, y - 25]], '#7f1d1d', 3.5); } if (s.hit) { note(g, '금이 갔어요', X(n) + 130 > 560 ? 560 : X(n) + 130, Y(n) + 40); }
  if (s.on && n < FL && !go) { const w = s.w[n], u = ease(clamp(s.wait / GAP, 0, 1)), y = mix(104, Y(n), u), x = mix(X(n) + 60, X(n), u); line(g, [[x + FW / 2 + DX, -20], [x + FW / 2 + DX, y - FH - 18]], '#56636f', 4); for (const q of [0, 1]) line(g, [[x + FW / 2 + DX, y - FH - 18], [x + DX + q * FW, y - FH]], '#56636f', 2.5); slab(g, x, y, x + DX, y - FH, FW, w < 3); if (w > 2) { fill(g, box(x + DX + 16, y - FH - 7, FW - 32, 9, 4), '#38bdf8', GL2, 2); } dots(g, x + FW + 56, y - 12, w); }
  const gx = 350, W = 150, nx = gx - clamp(-s.d / 1.35, -1, 1) * W; fill(g, box(gx - W - 8, 18, W * 2 + 16, 40, 12), 'rgba(255,255,255,.94)', '#8b98a5', 2.5); fill(g, box(gx - W, 28, W * 2, 20, 6), '#f3a79d'); fill(g, box(gx - W * SAFE / 1.35, 28, W * 2 * SAFE / 1.35, 20, 0), '#8fd3a0'); fill(g, poly([[nx - 9, 14], [nx + 9, 14], [nx, 32]]), INK); line(g, [[nx, 28], [nx, 50]], INK, 4); if (!small(g)) { tx(g, '뒤로 당겨짐', gx - W + 40, 72, 14, '#7f1d1d', { halo: '#e6f2f8' }); tx(g, '앞으로 넘어짐', gx + W - 42, 72, 14, '#7f1d1d', { halo: '#e6f2f8' }); }
  if (!go && s.on) { [['줄 당기기', 195, '#d2562a'], ['줄 풀기', 505, '#3f6f8f']].forEach(([t, x, c], k) => { const on = s.tug && (k ? s.tug < 0 : s.tug > 0); fill(g, box(x - 105, on ? 443 : 440, 210, 50, 13), c, '#22333f', 3); tx(g, t, x, on ? 469 : 466, 22, '#fff'); }); }
  if (go && go.ok) { note(g, '꿋꿋해요!', 560, 150, '#15803d', 22); spark(g, X(n) + 60, Y(n), go.t / .9); crew(g, 560, 480, .9, 'now', { t: T, c: '#d9675a' }); } if (go && !go.ok) note(g, '기우뚱!', 350, 110);
}
const bar = (g, a, b, c = STEEL, e = STEEL2, w = 9) => { line(g, [a, b], e, w + 5); line(g, [a, b], c, w); };
function drawJoin(g, s, T) {
  sky(g, 'now', T, 420); const go = s.go, P = n => (go && go.sag ? [go.sag.p[n].x, go.sag.p[n].y] : ND[n]), lx = y => 152 + (420 - y) * .35;
  fill(g, poly([[lx(420) - 100, 420], [lx(96) - 100, 96], [lx(96), 96], [lx(420), 420]]), GL, GL2, 3); for (let y = 112; y < 420; y += 22) line(g, [[lx(y) - 97, y], [lx(y) - 4, y]], 'rgba(255,255,255,.75)', 5); fill(g, box(520, 96, 104, 324, 2), GL, GL2, 3); for (let y = 112; y < 420; y += 22) line(g, [[524, y], [620, y]], 'rgba(255,255,255,.75)', 5);
  for (const k of s.bars) bar(g, ...ends(k).map(P)); for (const k of DECK) bar(g, ...ends(k).map(P), '#5b7f9c', '#22405a', 11);
  if (s.from && s.at && s.drag) { const t = near(...s.at), ok = t && t !== s.from; g.setLineDash([10, 8]); line(g, [ND[s.from], ok ? ND[t] : s.at], ok ? '#d2562a' : '#8b98a5', 6); g.setLineDash([]); }
  for (const n in ND) { const [x, y] = P(n), f = fixed(n), bad = s.weak === n || (go && go.bad === n && go.t > 1.2); if (!f && n[0] === 'U' && go && !s.bars.some(k => ends(k).includes(n))) continue; if (bad) dot(g, x, y, 21 + Math.sin(T * 6) * 3, 'rgba(220,38,38,.3)'); dot(g, x, y, s.from === n ? 16 : 13, f ? '#22405a' : bad ? '#dc2626' : '#8a4210'); dot(g, x, y, s.from === n ? 11 : 8.5, f ? '#cfe0ee' : bad ? '#ffd9d4' : '#fff3e6'); }
  const at = u => { const L = ['A0', 'T1', 'T2', 'T3', 'B0'].map(P), f = clamp(u, 0, 1) * 4, i = Math.min(3, Math.floor(f)); return [mix(L[i][0], L[i + 1][0], f - i), mix(L[i][1], L[i + 1][1], f - i)]; };
  if (go) { for (let k = 0; k < 4; k++) { const u = go.bad ? .16 + k * .23 : (go.t / 4) * 1.5 - k * .16; if (u < -.05 || u > 1.05) continue; const [x, y] = at(u); crew(g, x, y - 7, .62, 'now', { t: T, c: ['#f08a24', '#d9675a', '#4f9a6b', '#8a5fb0'][k] }); } if (go.bad && go.t > 1.2) note(g, '바닥이 처져요', 380, 104); if (go.ok && go.t > 1) note(g, '끄떡없어요', 380, 104, '#15803d'); }
  else { crew(g, 196, 90, .6, 'now'); crew(g, 572, 90, .6, 'now', { c: '#d9675a' }); if (!s.bars.length && !s.drag) { pill(g, small(g) ? '점과 점을 이어요' : '점에서 점으로 끌어 막대를 이어요', 372, 338, '#33413f', 18); } if (!small(g)) tx(g, '사람이 지나갈 바닥', 380, 140, 16, INK, { halo: '#e6f2f8' }); }
}
const tree = (g, x, y) => { line(g, [[x, y], [x, y - 14]], '#7a5a36', 5); dot(g, x, y - 24, 14, '#3b7d4c'); dot(g, x, y - 24, 11.5, '#5fae6d'); };
function drawPark(g, s, T) {
  sky(g, 'now', T, 420); const [a, b] = s.y, land = clamp((s.land || 0) / .5, 0, 1), cy = (a + b) / 2, rot = Math.atan2(b - a, 380);
  for (const x of [160, 350, 540]) { fill(g, box(x - 42, 190, 84, 232, 2), GL, GL2, 3); for (let y = 206; y < 420; y += 20) line(g, [[x - 38, y], [x + 38, y]], 'rgba(255,255,255,.75)', 5); }
  for (const [x, y] of [[160, a], [540, b]]) { if (!s.land) { line(g, [[x, 190], [x, 62]], '#e0a11b', 9); line(g, [[x - 34, 62], [x + 34, 62]], '#e0a11b', 9); line(g, [[x, 62], [x, y - 8]], '#33413f', 3.5); } }
  g.save(); g.translate(350, cy + land * 14); g.rotate(rot); const red = Math.abs(b - a) > BADT; fill(g, P2(p => { p.moveTo(-268, -10); p.lineTo(268, -10); p.quadraticCurveTo(262, 24, 190, 26); p.lineTo(-190, 26); p.quadraticCurveTo(-262, 24, -268, -10); p.closePath(); }), '#eef1ee', red ? '#b91c1c' : '#56636f', red ? 5 : 3); fill(g, box(-262, -16, 524, 9, 4), '#7cb77f', '#3f7a4c', 2); fill(g, box(-60, -18, 120, 9, 4), '#38bdf8', '#1d6f9c', 2); s.trees.forEach((v, k) => { const x = [-228, -150, -92, 92, 200][k]; if (!v) tree(g, x, -15); else if (v < 1.2) { const q = v / 1.2; g.globalAlpha = 1 - q; tree(g, x + (b > a ? 1 : -1) * q * 110, -15 + q * q * 150); g.globalAlpha = 1; } }); g.restore();
  if (s.wind) { const q = s.wind.q, u = s.wind.t; g.strokeStyle = 'rgba(80,120,150,.75)'; g.lineWidth = 5; for (let i = 0; i < 3; i++) { const x = (q ? 520 : 60) + i * 34, y = 78 + ((u * 130 + i * 24) % 90); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y + 18, x, y + 38); g.stroke(); } note(g, '바람!', q ? 610 : 90, 100, '#3f6f8f'); }
  if (s.land) { puff(g, 350, 188, (s.land - .4) / .8, 12, '210,215,215'); if (land >= 1) { crew(g, 300, cy - 2, .58, 'now', { t: T }); crew(g, 416, cy - 2, .58, 'now', { t: T, c: '#d9675a' }); } spark(g, 350, 120, (s.land - .5) / .9); return; }
  if (s.on) [['왼쪽 줄 감기', 150], ['오른쪽 줄 감기', 550]].forEach(([t, x], k) => { const on = s.hold === k || s.key[k] > 0; fill(g, box(x - 118, on ? 445 : 441, 236, 50, 13), on ? '#b8431b' : '#d2562a', '#22333f', 3); tx(g, t, x, on ? 471 : 467, 21, '#fff'); }); else { crew(g, 70, 486, .84, 'now'); crew(g, 630, 486, .84, 'now', { c: '#d9675a' }); } if (red) note(g, '기울었어요', 350, cy - 74);
}
export function draw(g, s, T) { [drawLean, drawJoin, drawPark][s.i](g, s, T); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
