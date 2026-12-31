/* 시간 여행 건축가 ② 신라의 나무 탑: 첫 판은 홈에 맞게 나무를 깎아 끼우기, 둘째 판은 받침 나무를 겹쳐 처마 받치기, 셋째 판은 가운데 기둥에 맞춰 아홉 층 쌓기 */
import { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, shuffle, pickOne, small, sky, crew, puff, spark, note, arrow, rain, why } from './art.js';

export const NAMES = ['못 없이 끼우기', '처마 받치기', '아홉 층 쌓기'];
/* 첫 판: 홈의 깊이(칸)를 줄마다 적는다. 셋째 나무는 세워서 위에서 꽂는다 */
const Q = 44, R = 5, C = 4, HOLE = [[[0, 3, 3, 3, 0], [0, 0, 3, 3, 0], [0, 3, 3, 0, 0]], [[0, 4, 2, 4, 0], [3, 3, 0, 3, 3], [0, 2, 4, 2, 0]], [[1, 3, 0, 4, 2], [2, 0, 4, 1, 3], [3, 1, 0, 2, 4]]];
const BX = 566, BY = [120, 120, 104], SX = 336, UPX = 76, UPY = 246, MX = UPX + R * Q / 2;
/* 둘째 판: 받침 나무. n은 층수, top은 처마 끝까지 닿아야 할 길이 */
const HOUSE = [{ n: 3, top: 3, tray: [1, 2, 2, 3], name: '작은 절집' }, { n: 5, top: 5, tray: [1, 2, 3, 3, 4, 5], name: '큰 대웅전' }], CY = 304, LH = 34, U = 44;
/* 셋째 판: 탑 */
const FW = n => 268 - n * 19, FH = n => 38 - n * 1.5, BASE = 432, OK = 30, topY = n => { let y = BASE; for (let k = 0; k < n; k++) y -= FH(k); return y; };
const wood = () => new Set();
export function fresh(i) {
  const s = { i, t: 0, go: null, slips: 0 };
  if (!i) Object.assign(s, { j: 0, hole: HOLE.map(pickOne), cut: wood(), woods: 1, red: null, chips: [], end: null });
  if (i === 1) Object.assign(s, { j: 0 }, house(0));
  if (i === 2) Object.assign(s, { n: 0, x: [], ph: 0, drop: null, last: null, end: null });
  return s;
}
const house = j => ({ tray: shuffle(HOUSE[j].tray).map((l, id) => ({ l, id })), up: [], fall: null });
const has = (s, r, c) => !s.cut.has(r * 10 + c), len = (s, r) => { let c = C; while (c && !has(s, r, c - 1)) c--; return c; };
/* ---------- 누르기 ---------- */
function carve(s, r, c, api) {
  if (!has(s, r, c)) return; s.cut.add(r * 10 + c); const seen = new Set(), go = [...Array(R).keys()].filter(k => has(s, k, 0)).map(k => [k, 0]); // 몸통과 떨어진 조각은 함께 떨어져 나간다
  while (go.length) { const [a, b] = go.pop(), id = a * 10 + b; if (seen.has(id) || a < 0 || b < 0 || a >= R || b >= C || !has(s, a, b)) continue; seen.add(id); go.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
  for (let a = 0; a < R; a++) for (let b = 0; b < C; b++) if ((has(s, a, b) && !seen.has(a * 10 + b)) || (a === r && b === c)) { s.cut.add(a * 10 + b); s.chips.push({ x: BX - (b + .5) * Q, y: BY[s.j] + (a + .5) * Q, t: 0 }); }
  s.red = null; api.say('');
}
function stack(s, k, api) {
  const p = s.tray[k], h = HOUSE[s.j]; if (!p || p.on || s.up.length >= h.n) return; const under = s.up.length ? s.up[s.up.length - 1].l : 0;
  if (p.l - under > 1) { s.fall = { p, t: 0, y: CY - s.up.length * LH }; s.slips++; p.on = 1; return; } p.on = 1; s.up.push(p); s.pop = 0; api.say('');
}
function drop(s) { if (s.drop || s.end || s.n > 8) return; s.drop = { x: swing(s), t: 0, y0: hang(s) }; }
const swing = s => 350 + Math.sin(s.ph) * 172, hang = s => topY(s.n) - 84;
export function down(s, x, y, api) {
  if (s.go || s.end) return;
  if (!s.i) { const c = Math.floor((BX - x) / Q), r = Math.floor((y - BY[s.j]) / Q); if (c >= 0 && c < C && r >= 0 && r < R) carve(s, r, c, api); return; }
  if (s.i === 1) { if (s.fall) return; if (y > 416) return stack(s, Math.floor((x - 350 + s.tray.length * 54) / 108), api); const t = CY - s.up.length * LH; if (s.up.length && y > t - 14 && y < CY + 6) { const p = s.up.pop(); p.on = 0; api.say(''); } return; }
  api.say(''); drop(s);
}
export const act = {
  fresh(s, _, api) { if (s.go || s.end) return; s.cut = wood(); s.woods++; s.red = null; api.say(''); },
  undo(s, _, api) { if (s.go || s.fall || !s.up.length) return; s.up.pop().on = 0; api.say(''); },
  drop(s, _, api) { api.say(''); drop(s); }
};
export function key(s, k, api) { if (s.i === 2 && (k === ' ' || k === 'Enter')) { api.say(''); drop(s); return true; } if (s.i === 1 && !s.go && !s.fall && +k > 0 && +k <= s.tray.length) { stack(s, +k - 1, api); return true; } return false; }
/* ---------- 해 보기 ---------- */
export function run(s) {
  if (s.go || s.end) return;
  s.why = '';
  if (!s.i) { const d = s.hole[s.j], over = [], gap = []; let stop = 0; for (let r = 0; r < R; r++) { stop = Math.max(stop, len(s, r) - d[r]); for (let c = 0; c < C; c++) { if (has(s, r, c) && c >= d[r]) over.push([r, c]); if (!has(s, r, c) && c < d[r]) gap.push([r, c]); } } s.go = { t: 0, over, gap, stop: stop * Q }; }
  if (s.i === 1) { const l = s.up[s.up.length - 1].l; s.go = { t: 0, ok: l >= HOUSE[s.j].top, l }; }
}
export function tick(s, dt, api) {
  s.t += dt; if (s.chips) s.chips = s.chips.filter(c => (c.t += dt) < .8); if (s.pop != null && (s.pop += dt * 4) > 1) s.pop = null; const g = s.go;
  if (!s.i) {
    if (s.end) { if ((s.end.t += dt) > 3 && !s.end.done) { s.end.done = 1; const bad = s.slips + s.woods - 1; api.finish(bad <= 1, '못을 쓰지 않고 튼튼하게 끼웠어요!', '', ''); } return; }
    if (!g) return; g.t += dt; if (g.t < (g.over.length ? 1.7 : g.gap.length ? 2.4 : 1.8)) return; s.go = null;
    if (g.over.length) { s.red = g.over; s.slips++; s.why = '나무가 커서 걸렸어요'; api.tip('나무가 홈보다 커서 걸렸어요. <b>빨간 칸</b>을 더 깎으세요.'); }
    else if (g.gap.length) { s.cut = wood(); s.woods++; s.why = '많이 깎아서 헐거웠어요'; api.tip('너무 많이 깎아서 헐거워요. <b>새 나무</b>로 다시 깎아 보세요.'); }
    else if (s.j < 2) { s.j++; s.cut = wood(); s.red = null; api.say(s.j === 2 ? '딱 맞아요! 마지막 나무는 <b>세워서</b> 위에서 꽂아요.' : '딱 맞아요! 다음 나무도 깎아 보세요.', 'ok'); }
    else s.end = { t: 0 };
    return api.view();
  }
  if (s.i === 1) {
    if (s.fall && (s.fall.t += dt) > 1.1) { s.fall.p.on = 0; s.fall = null; api.tip('아래 나무보다 <b>너무 길어서</b> 기울어 떨어졌어요.'); api.view(); }
    if (!g || g.done) return; g.t += dt; if (g.t < 3.6) return;
    if (!g.ok) { s.go = null; s.slips++; s.why = '처마 끝이 처졌어요'; api.tip('받침이 <b>처마 끝까지</b> 닿지 않아 처마가 처졌어요. 나무를 누르면 다시 내려와요.'); return api.view(); }
    if (!s.j) { s.j = 1; Object.assign(s, { go: null }, house(1)); api.say('비가 와도 기둥이 젖지 않아요! 이번에는 <b>더 큰 지붕</b>이에요.', 'ok'); return api.view(); }
    g.done = 1; return api.finish(s.slips <= 1, '크고 무거운 지붕도 든든하게 받쳤어요!', '', '');
  }
  if (s.end) { if ((s.end.t += dt) > 3 && !s.end.done) { s.end.done = 1; api.finish(s.slips <= 2, '', '아홉 층 나무 탑을 세웠어요!', `가운데 기둥에 맞춰 아홉 층을 쌓았어요. 다시 내린 횟수는 ${s.slips}번이에요.`); } return; }
  s.ph += dt * (1.15 + s.n * .07); if (s.last) s.last.t += dt; const d = s.drop; if (!d) return; d.t += dt; const e = d.x - 350;
  if (Math.abs(e) <= OK) { if (d.t > .32) { s.x.push(e * .3); s.n++; s.last = { t: 0, y: topY(s.n - 1), good: Math.abs(e) < 9 }; s.drop = null; if (s.n > 8) s.end = { t: 0 }; api.view(); } }
  else if (d.t > 1.1) { s.drop = null; s.slips++; s.ph = Math.asin(clamp(e / 172, -1, 1)); api.tip('가운데 기둥에 부딪혔어요. 기둥 <b>바로 위</b>에 왔을 때 내리세요.'); }
}
export const chip = s => (!s.i ? (s.end ? '흔들어 보는 중' : `나무 ${s.j + 1} / 3`) : s.i === 1 ? (s.go ? '지붕을 얹어요' : `${HOUSE[s.j].name} ${s.up.length} / ${HOUSE[s.j].n}`) : `${s.n} / 9층`);
export function view(s, edit) {
  const b = !edit || !!s.go || !!s.end;
  if (!s.i) return { run: edit ? '끼우기 ▶' : '', off: b, ctl: `<p class="md-how">오른쪽 나무를 한 칸씩 눌러 깎으세요. 왼쪽 <b>홈에 딱 맞게</b> 남겨야 해요.</p><p class="md-how">깎은 나무는 다시 붙일 수 없어요.${s.j === 2 ? ' 이 나무는 <b>세워서</b> 꽂아요. 위쪽이 왼쪽으로 가요.' : ''}</p><div class="ct-btns"><button class="btn sm" data-do="fresh"${b || !s.cut.size ? ' disabled' : ''}>새 나무 받기</button></div><ul class="se-cost"><li>쓴 나무 <b>${s.woods - 1 + s.j + 1}</b></li><li>걸린 횟수 <b>${s.slips}</b></li></ul>${why(s)}<p class="md-how">⭐ 실수 한 번까지</p>` };
  if (s.i === 1) { const h = HOUSE[s.j]; return { run: edit ? '지붕 얹기 ▶' : '', off: b || s.up.length < h.n || !!s.fall, ctl: `<p class="md-how">아래 나무를 골라 기둥 위에 <b>${h.n}겹</b>으로 쌓으세요. 무거운 <b>처마 끝</b>까지 받쳐야 비가 들이치지 않아요.</p><div class="ct-btns"><button class="btn sm" data-do="undo"${b || !s.up.length || s.fall ? ' disabled' : ''}>맨 위 나무 내리기</button></div>${why(s)}<p class="md-how">⭐ 실수 한 번까지</p>` }; }
  return { run: '', ctl: `<p class="md-how">흔들리는 층이 가운데 기둥 <b>바로 위</b>에 왔을 때 내려놓으세요.</p><button class="md-hold" data-do="drop"${b ? ' disabled' : ''}>내려놓기</button><ul class="se-cost"><li>쌓은 층 <b>${s.n}</b></li><li>부딪힌 횟수 <b>${s.slips}</b></li></ul><p class="md-how">⭐ 부딪힌 횟수 두 번까지</p>` };
}
/* ---------- 그림 ---------- */
const W1 = '#dba766', W2 = '#8a5426', D1 = '#b57a42', D2 = '#6d3f1b';
const grainy = (g, x, y, w, h, c = 'rgba(110,64,24,.3)') => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); for (let k = 1; k < h / 12; k++) { g.moveTo(x, y + k * 12); g.bezierCurveTo(x + w * .3, y + k * 12 - 4, x + w * .6, y + k * 12 + 4, x + w, y + k * 12); } g.stroke(); };
/* 칸으로 된 나무 모양. on(r, c), 왼쪽 위가 (x, y) */
function cells(g, x, y, on, c, e, grid) { const p = P2(q => { for (let r = 0; r < R; r++) for (let k = 0; k < C; k++) if (on(r, k)) q.rect(x + k * Q, y + r * Q, Q, Q); }); g.save(); g.fillStyle = c; g.fill(p); g.clip(p); grainy(g, x, y, C * Q, R * Q); g.restore(); if (grid) { g.strokeStyle = 'rgba(90,50,18,.35)'; g.lineWidth = 1.5; g.stroke(p); } g.strokeStyle = e; g.lineWidth = 3.5; g.beginPath(); for (let r = 0; r <= R; r++) for (let k = 0; k <= C; k++) { const a = r < R && k < C && on(r, k); if (k < C && r >= 0 && a !== (r > 0 && on(r - 1, k)) && !(r === R && !on(R - 1, k))) { g.moveTo(x + k * Q, y + r * Q); g.lineTo(x + (k + 1) * Q, y + r * Q); } if (r < R && a !== (k > 0 && on(r, k - 1))) { g.moveTo(x + k * Q, y + r * Q); g.lineTo(x + k * Q, y + (r + 1) * Q); } } g.stroke(); }
function beam(g, s, y, grid) { fill(g, box(BX - 1, y, 420, R * Q, 0), W1); grainy(g, BX, y, 420, R * Q); line(g, [[BX, y], [BX + 420, y]], W2, 3.5); line(g, [[BX, y + R * Q], [BX + 420, y + R * Q]], W2, 3.5); cells(g, BX - C * Q, y, (r, k) => has(s, r, C - 1 - k), W1, W2, grid); fill(g, box(BX - 2, y + 2, 5, R * Q - 4, 0), W1); }
function post(g, s) {
  const d = s.hole[s.j]; if (s.j < 2) { const x = SX - C * Q, y = BY[s.j]; fill(g, box(70, 74, x - 69, 346, 0), D1); fill(g, box(70, 74, SX - 70, y - 73, 0), D1); fill(g, box(70, y + R * Q - 1, SX - 70, 420 - y - R * Q, 0), D1); grainy(g, 72, 76, x - 74, 340); line(g, [[SX, y], [SX, 74], [70, 74], [70, 420], [SX, 420], [SX, y + R * Q]], D2, 3.5); fill(g, box(x, y, C * Q, R * Q, 0), '#4a2b14'); cells(g, x, y, (r, k) => C - 1 - k >= d[r], D1, D2); for (let r = 0; r < R; r++) { g.setLineDash([4, 5]); line(g, [[x, y + r * Q], [SX, y + r * Q]], 'rgba(255,240,210,.35)', 1.5); g.setLineDash([]); } for (let k = 1; k < C; k++) { g.setLineDash([4, 5]); line(g, [[x + k * Q, y], [x + k * Q, y + R * Q]], 'rgba(255,240,210,.35)', 1.5); g.setLineDash([]); } return; }
  g.save(); g.translate(UPX, UPY); g.rotate(-Math.PI / 2); g.translate(-(SX), -0); /* 세운 홈: 오른쪽 입구가 위로 */ const x = SX - C * Q; fill(g, box(x - 90, -30, 90, R * Q + 60, 0), D1); fill(g, box(x, -30, C * Q, 31, 0), D1); fill(g, box(x, R * Q - 1, C * Q, 31, 0), D1); fill(g, box(x, 0, C * Q, R * Q, 0), '#4a2b14'); cells(g, x, 0, (r, k) => C - 1 - k >= d[r], D1, D2); line(g, [[SX, 0], [SX, -30], [x - 90, -30], [x - 90, R * Q + 30], [SX, R * Q + 30], [SX, R * Q]], D2, 3.5); g.setLineDash([4, 5]); for (let r = 1; r < R; r++) line(g, [[x, r * Q], [SX, r * Q]], 'rgba(255,240,210,.35)', 1.5); for (let k = 1; k < C; k++) line(g, [[x + k * Q, 0], [x + k * Q, R * Q]], 'rgba(255,240,210,.35)', 1.5); g.setLineDash([]); g.restore();
}
function drawJoin(g, s, T) {
  sky(g, 'silla', T, 420); if (s.end) return frame(g, s, T); const go = s.go, y = BY[s.j]; let k = 0, shake = 0;
  if (go) { const far = s.j < 2 ? BX - SX : 1, stop = go.over.length ? 1 - go.stop / (BX - SX) : 1; k = ease(clamp(go.t / .9, 0, 1)) * stop; if (go.over.length && go.t > .85) k -= Math.max(0, .03 * Math.sin((go.t - .85) * 20) * (1.3 - go.t)); if (!go.over.length && go.gap.length && go.t > .9) shake = Math.sin(go.t * 26) * 7; }
  post(g, s); g.save();
  if (s.j < 2) { g.translate(-k * (BX - SX), shake); beam(g, s, y, !go); marks(g, s, y); }
  else if (go) { /* 왼쪽으로 돌려 세운 다음 위에서 꽂는다 */ const a = ease(clamp(go.t / .7, 0, 1)), b = ease(clamp((go.t - .7) / .6, 0, 1)) * (go.over.length ? 1 : 1), lift = 160 * (1 - b) + (go.over.length ? go.stop * b : 0), px = mix(BX, UPX, a), py = mix(y, UPY - lift, a); g.translate(px + (b >= 1 ? shake : 0), py); g.rotate(-a * Math.PI / 2); g.translate(-BX, -y); beam(g, s, y); marks(g, s, y); }
  else { beam(g, s, y, 1); marks(g, s, y); } g.restore();
  if (!go) { if (s.j < 2) arrow(g, 408, y - 26, 356, y - 26, '#d2562a', 6); else { g.strokeStyle = '#d2562a'; g.lineWidth = 6; g.beginPath(); g.arc(350, 166, 34, -.3, -2.6, true); g.stroke(); fill(g, poly([[308, 164], [334, 150], [312, 134]]), '#d2562a'); arrow(g, MX, 168, MX, 236, '#d2562a', 6); tx(g, '세워서 꽂아요', MX, 142, 19, INK, { halo: '#f4efe2' }); } pill(g, '여기를 깎아요', BX - 2 * Q, y + R * Q + 26, '#33413f', 18); }
  for (const c of s.chips) { const q = c.t / .8; g.save(); g.translate(c.x + Math.sin(c.y) * 30 * q, c.y + 150 * q * q); g.rotate(q * 5); g.globalAlpha = 1 - q; fill(g, box(-12, -12, 24, 24, 3), W1, W2, 2); g.restore(); }
  if (go && !go.over.length && !go.gap.length && go.t > (s.j < 2 ? .85 : 1.3)) { const q = go.t - (s.j < 2 ? .85 : 1.3); spark(g, s.j < 2 ? 270 : MX, s.j < 2 ? 240 : 330, q / .5); note(g, '딱!', s.j < 2 ? 270 : MX, 54, '#15803d', 26); } if (go && go.gap.length && !go.over.length && go.t > 1) note(g, '헐렁헐렁', s.j < 2 ? 250 : MX, s.j < 2 ? 54 : 210); if (go && go.over.length && go.t > (s.j < 2 ? .85 : 1.25)) note(g, '걸렸어요', s.j < 2 ? 300 : MX + 150, s.j < 2 ? 54 : 230);
  crew(g, 640, 482, .9, 'silla', { t: go ? T : 0 });
}
const marks = (g, s, y) => { const L = s.red || (s.go && s.go.t > .85 && s.go.over); if (L) for (const [r, c] of L) if (has(s, r, c)) fill(g, box(BX - (c + 1) * Q + 3, y + r * Q + 3, Q - 6, Q - 6, 4), 'rgba(220,38,38,.55)', '#b91c1c', 2); };
function frame(g, s, T) { const w = s.end.t < 2 ? Math.sin(T * 22) * 8 * (1 - s.end.t / 2) : 0; for (let i = 0; i < 5; i++) if (s.end.t < 2) line(g, [[((i * 190 + T * 500) % 900) - 120, 90 + i * 52], [((i * 190 + T * 500) % 900) - 40, 84 + i * 52]], 'rgba(255,255,255,.85)', 4); g.save(); g.translate(350, 420); g.transform(1, 0, -w / 260, 1, 0, 0); for (const x of [-170, 170]) { fill(g, box(x - 24, -270, 48, 270, 3), D1, D2, 3.5); grainy(g, x - 22, -268, 44, 266); } fill(g, box(-230, -244, 460, 46, 3), W1, W2, 3.5); grainy(g, -228, -242, 456, 42); fill(g, box(-194, -110, 388, 34, 3), W1, W2, 3.5); fill(g, box(-20, -330, 40, 132, 3), D1, D2, 3.5); for (const [x, y] of [[-170, -221], [170, -221], [0, -221], [-170, -93], [170, -93]]) { fill(g, box(x - 13, y - 13, 26, 26, 3), W1, W2, 2.5); } fill(g, poly([[-270, -324], [0, -388], [270, -324], [250, -300], [-250, -300]]), '#5d6b76', '#39444d', 3); g.restore(); crew(g, 90, 474, 1, 'silla', { t: s.end.t > 2 ? T : 0 }); crew(g, 610, 474, 1, 'silla', { t: s.end.t > 2 ? T : 0, c: '#d9675a' }); if (s.end.t > 1.9) note(g, '흔들어도 튼튼해요', 350, 466, '#15803d', 22); }

/* 받침 나무: 양쪽 끝이 둥글게 올라간 배 모양 */
export function arm(g, x, y, l, k = 1, a = 0) { const w = (l * U + 16) * k, h = 22 * k; g.save(); g.translate(x, y); g.rotate(a); fill(g, P2(p => { p.moveTo(-w, -h); p.lineTo(w, -h); p.lineTo(w, -h * .55); p.quadraticCurveTo(w * .9, 0, w * .72, 0); p.lineTo(-w * .72, 0); p.quadraticCurveTo(-w * .9, 0, -w, -h * .55); p.closePath(); }), '#4f9a6b', '#28573a', 2.8 * Math.max(.6, k)); line(g, [[-w * .8, -h * .5], [w * .8, -h * .5]], '#e6a13c', 3.5 * k); for (const q of [-1, 0, 1]) if (q || l > 1) fill(g, box(q * (w - 12 * k) - 11 * k, -h - 12 * k, 22 * k, 12 * k, 2 * k), '#c4553d', '#7d2f20', 2 * Math.max(.6, k)); if (l === 1) fill(g, box(-11 * k, -h - 12 * k, 22 * k, 12 * k, 2 * k), '#c4553d', '#7d2f20', 2 * Math.max(.6, k)); g.restore(); }
function roof(g, y, top, droop) { const w = top * U + 52, D = droop; g.save(); g.translate(350, y); fill(g, P2(p => { p.moveTo(-w - 8, 4 + D); p.quadraticCurveTo(-w * .62, -26 + D * .2, -w * .42, -70); p.quadraticCurveTo(0, -78, w * .42, -70); p.quadraticCurveTo(w * .62, -26 + D * .2, w + 8, 4 + D); p.quadraticCurveTo(w * .7, 8 + D * .5, w * .4, 0); p.lineTo(-w * .4, 0); p.quadraticCurveTo(-w * .7, 8 + D * .5, -w - 8, 4 + D); p.closePath(); }), '#5d6b76', '#39444d', 3.5); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; g.beginPath(); for (let i = -7; i <= 7; i++) { g.moveTo(i * w * .055, -66); g.quadraticCurveTo(i * w * .08, -26, i * w * .125, 0 + D * Math.max(0, Math.abs(i) / 7 - .4)); } g.stroke(); line(g, [[-w * .43, -72], [w * .43, -72]], '#39444d', 9); for (const q of [-1, 1]) dot(g, q * w * .44, -76, 8, '#39444d'); g.restore(); }
function drawEave(g, s, T) {
  const h = HOUSE[s.j], go = s.go, lite = small(g), n = s.up.length, ry = CY - h.n * LH - 4; sky(g, 'silla', go && go.t > 1 ? T : 0, 404); if (go && go.t > .9) { g.fillStyle = 'rgba(70,90,120,.22)'; g.fillRect(-600, -10, 1900, 414); }
  const k = go ? ease(clamp(go.t / .8, 0, 1)) : 0, D = go && !go.ok ? clamp((go.t - .8) / .8, 0, 1) * 52 : 0, w = h.top * U + 52;
  fill(g, box(140, 390, 420, 18, 3), '#cfc7b5', '#8b8371', 3); fill(g, box(334, CY, 32, 88, 3), '#c4553d', '#7d2f20', 3.5); fill(g, box(324, CY - 14, 52, 16, 3), '#a9432e', '#7d2f20', 3); if (D > 20) for (const q of [-1, 1]) for (let i = 0; i < 5; i++) dot(g, 350 + q * (4 + i * 3), CY + 20 + i * 14, 4, '#7fb6de');
  s.up.forEach((p, j) => arm(g, 350, CY - 16 - j * LH, p.l, 1)); if (s.fall) { const q = s.fall.t, u = Math.max(0, q - .35), e = 1; arm(g, 350 + u * 150 * e, s.fall.y - 16 + u * u * 420, s.fall.p.l, 1, Math.min(q, .35) * .5 + u * 2); if (q < .9) note(g, '기우뚱', 350, s.fall.y - 66); }
  const y = mix(Math.max(66, ry - 100), ry, k); if (!go || k < 1) for (const q of [-1, 1]) line(g, [[350 + q * w * .42, y - 70], [350 + q * w * .42, -20]], '#7d5136', 4); roof(g, y, h.top, D); if (!go && !s.fall) { g.setLineDash([6, 8]); for (const q of [-1, 1]) line(g, [[350 + q * (h.top * U + 16), y + 14], [350 + q * (h.top * U + 16), CY + 4]], 'rgba(210,86,42,.7)', 3); g.setLineDash([]); if (!lite) tx(g, '처마 끝', 350 + h.top * U + 16, CY + 20, 16, '#b8431b', { halo: '#f4efe2' }); }
  if (go && go.t > 1) { g.strokeStyle = 'rgba(90,150,205,.75)'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 90; i++) { const x = (i * 83 % 900) - 100, f = ((i * 61 + T * 640) % 460) - 40, inn = Math.abs(x - 350) < w - (D ? 90 : 0); if (inn && f > y - 74) continue; g.moveTo(x, f); g.lineTo(x - 3, f + 17); } g.stroke(); if (go.ok) { crew(g, 280, 392, .8, 'silla', { t: T }); crew(g, 420, 392, .8, 'silla', { t: T, c: '#e8b23c' }); } else note(g, '처마가 처졌어요', 350, CY + 66); }
  if (go) return; const m = s.tray.length; s.tray.forEach((p, j) => { const x = 350 + (j - (m - 1) / 2) * 108; fill(g, box(x - 50, 420, 100, 74, 12), p.on ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.92)', '#b8ab8c', 2.5); if (!p.on) { g.save(); g.translate(x, 472); g.scale(m > 4 ? .19 : .29, .75); arm(g, 0, 0, p.l); g.restore(); } });
}
/* 탑 한 층: 아래 가운데가 (x, y) */
function floor(g, x, y, n, a = 0) { const w = FW(n), h = FH(n), b = w * .66; g.save(); g.translate(x, y); g.rotate(a); fill(g, box(-b / 2, -h * .56, b, h * .56, 1), '#f1e3c6', '#7d2f20', 2.2); const m = 5 - Math.floor(n / 3); for (let i = 0; i <= m; i++) line(g, [[-b / 2 + i * b / m, 0], [-b / 2 + i * b / m, -h * .56]], '#c4553d', 5); line(g, [[-b / 2 - 5, -2], [b / 2 + 5, -2]], '#4f9a6b', 4); fill(g, P2(p => { p.moveTo(-w / 2, -h * .5); p.quadraticCurveTo(-w * .36, -h * .66, -b * .4, -h); p.lineTo(b * .4, -h); p.quadraticCurveTo(w * .36, -h * .66, w / 2, -h * .5); p.quadraticCurveTo(0, -h * .42, -w / 2, -h * .5); p.closePath(); }), '#5d6b76', '#39444d', 2.4); g.restore(); }
function drawTower(g, s, T) {
  sky(g, 'silla', T, 440); fill(g, box(190, BASE, 320, 12, 2), '#cfc7b5', '#8b8371', 3); const n = s.n, top = topY(n), end = s.end; if (!end) { line(g, [[350, top], [350, top - 30]], D2, 13); line(g, [[350, top], [350, top - 30]], W1, 8); }
  for (let k = 0; k < n; k++) floor(g, 350 + s.x[k], topY(k), k);
  if (end) { const q = ease(clamp(end.t / .8, 0, 1)), y = mix(-60, top + 1, q); line(g, [[350, y], [350, y - 54]], '#a8791f', 6); for (let i = 0; i < 5; i++) line(g, [[350 - 15 + i * 2.2, y - 10 - i * 9], [350 + 15 - i * 2.2, y - 10 - i * 9]], '#f0c040', 6); dot(g, 350, y - 58, 7, '#f0c040'); spark(g, 350, top - 30, (end.t - .8) / .7); crew(g, 150, 446, .9, 'silla', { t: T }); crew(g, 550, 446, .9, 'silla', { t: T, c: '#d9675a' }); if (end.t > 1.1) pill(g, '높이 약 80m', 560, 200, '#33413f', 22); return; }
  const d = s.drop, X = d ? d.x : swing(s), hy = hang(s); let y = hy + FH(n), a = 0, x = X; if (d) { const e = X - 350; if (Math.abs(e) <= OK) { const q = Math.min(1, d.t / .32); y = mix(hy + FH(n), top, q * q); x = mix(X, 350 + e * .3, q); } else { const q = d.t; if (q < .22) y = mix(hy + FH(n), top - 24, q / .22); else { const u = clamp((q - .22) / .88, 0, 1); x = X + Math.sign(e) * Math.sin(u * Math.PI) * 26; y = mix(top - 24, hy + FH(n), ease(u)); a = Math.sin(u * 14) * .14 * (1 - u); } } }
  const rope = !d || Math.abs(X - 350) > OK; line(g, [[60, 26], [640, 26]], '#8a5426', 9); fill(g, box(X - 18, 16, 36, 20, 5), '#6d3f1b'); if (rope) for (const q of [-1, 1]) line(g, [[X, 34], [x + q * FW(n) * .22, y - FH(n)]], '#7d5136', 3); else line(g, [[X, 34], [X, 60]], '#7d5136', 3); floor(g, x, y, n, a);
  if (s.last && s.last.t < .8) { puff(g, 350, s.last.y, s.last.t / .6, 9, '200,185,150'); if (s.last.good) note(g, '딱 맞았어요!', 560, s.last.y - 20, '#15803d'); } if (d && Math.abs(X - 350) > OK && d.t > .2 && d.t < .9) note(g, '쿵!', 350, top - 56); crew(g, 120, 474, .9, 'silla', { t: d ? T : 0 }); crew(g, 580, 474, .9, 'silla', { c: '#d9675a' }); 
}
export function draw(g, s, T) { [drawJoin, drawEave, drawTower][s.i](g, s, T); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
