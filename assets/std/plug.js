/* 표준이 사라진 날 ① 충전선 대소동: 첫 판은 끝 모양이 맞는 것끼리 잇기, 둘째 판은 시험해 보고 하나로 정하기, 셋째 판은 규격에 맞는 전구 골라내기 */
import { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, shuffle, choice, small, room, dummy, mark, note, spark, why, KIND, plugAt, holeAt, bubble } from './art.js';

export const NAMES = ['모양 잇기', '하나로 정하기', '전구 검사하기'];
/* 첫 판. 이음매 세 곳의 x, 줄 세 개의 y, 아래 물건 칸 */
const JX = [150, 340, 530], RY = [90, 168, 246], DEV = ['전화기', '태블릿', '이어폰'], CARD = i => [92 + (i % 4) * 172, 340 + Math.floor(i / 4) * 92], CW = 162, CH = 82;
/* 둘째 판 */
const TEST = { thin: '얇은 기기', flip: '뒤집기', hard: '천 번 꽂기' }, WHY = { thin: '얇은 기기에 들어가지 않아요', flip: '뒤집어 꽂으면 안 들어가요', hard: '여러 번 꽂으면 부러져요' }, NM = ['1번', '2번', '3번', '4번'], CX = i => 98 + i * 168, MAX = 8;
/* 셋째 판. 전구 꼭지의 굵기 차이 */
const HOLE = [[232, '큰 구멍', 66], [396, '작은 구멍', 55]], SIZE = { '-1': 51, 0: 60, 1: 71 }, LOTS = [0, 0, 0, 1, 1, -1, -1], CAP = { 1: '너무 굵어요', 0: '합격', '-1': '너무 가늘어요' };
export function fresh(i) {
  const s = { i, t: 0, go: null, slips: 0 };
  if (!i) { const k = shuffle(Object.keys(KIND)), w = k.slice(0, 3), m = k.slice(3), d = [w[1], w[2], w[0]]; s.w = w; s.d = d; s.pcs = shuffle([...[0, 1, 2].flatMap(r => [[w[r], m[r]], [m[r], d[r]]]), [w[0], m[1]], [m[2], d[0]]]).map(([a, b]) => ({ a, b, at: -1 })); s.at = 0; s.bad = []; }
  if (i === 1) { s.c = shuffle([{ thin: 1, flip: 1, hard: 1 }, { thin: 0, flip: 1, hard: 1 }, { thin: 1, flip: 0, hard: 1 }, { thin: 1, flip: 1, hard: 0 }]); s.res = s.c.map(() => ({})); s.sel = 0; s.n = 0; s.test = null; }
  if (i === 2) Object.assign(s, lot());
  return s;
}
const lot = () => ({ q: shuffle(LOTS), j: 0, r: [null, null], put: null, out: [], miss: 0 });
const inSlot = (s, k) => s.pcs.find(p => p.at === k), empty = s => [0, 1, 2, 3, 4, 5].find(k => !inSlot(s, k));
/* 줄 r에서 전기가 끊기는 이음매(없으면 3) */
const cut = (s, r) => { const a = inSlot(s, r * 2), b = inSlot(s, r * 2 + 1); return a.a !== s.w[r] ? 0 : a.b !== b.a ? 1 : b.b !== s.d[r] ? 2 : 3; };
/* ---------- 누르기 ---------- */
export function down(s, x, y, api) {
  if (s.go || s.test || s.put) return;
  if (!s.i) {
    for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) if (Math.abs(y - RY[r]) < 39 && x > JX[q] - 4 && x < JX[q + 1] - 4) { const k = r * 2 + q, p = inSlot(s, k); if (p) p.at = -1; s.at = k; s.bad = []; return api.say(''); }
    const n = s.pcs.findIndex((_, i) => { const [a, b] = CARD(i); return Math.abs(x - a) < CW / 2 && Math.abs(y - b) < CH / 2 + 3; }); if (n >= 0) act.piece(s, n, api); return;
  }
  if (s.i === 1) { const n = [0, 1, 2, 3].findIndex(i => Math.abs(x - CX(i)) < 80); if (y > 330 && n >= 0) { s.sel = n; api.say(''); } return; }
  const h = HOLE.findIndex(([a]) => Math.abs(x - a) < 78); if (h >= 0 && y > 180 && y < 420) act.hole(s, h);
}
export function key(s, k, api) {
  if (s.go || s.test || s.put) return false;
  if (!s.i && k >= '1' && k <= '8') { act.piece(s, +k - 1, api); return true; }
  if (s.i === 1 && (k === 'ArrowLeft' || k === 'ArrowRight')) { s.sel = clamp(s.sel + (k === 'ArrowLeft' ? -1 : 1), 0, 3); return true; }
  if (s.i === 2 && (k === '1' || k === '2')) { act.hole(s, +k - 1); return true; } return false;
}
export const act = {
  piece(s, n, api) { const p = s.pcs[n]; if (s.go || !p) return; s.bad = []; if (p.at >= 0) { s.at = p.at; p.at = -1; return api.say(''); } if (inSlot(s, s.at)) return api.tip('빈자리가 없어요. 바꿀 자리를 눌러 빼 주세요.'); p.at = s.at; s.at = empty(s) ?? s.at; api.say(''); },
  test(s, k, api) { if (s.go || s.test) return; const c = s.c[s.sel]; if (s.res[s.sel][k] != null) return api.tip(`${NM[s.sel]}은 그 시험을 이미 했어요.`); s.n++; s.test = { k, c: s.sel, t: 0, ok: c[k] }; api.say(''); },
  hole(s, h) { if (s.go || s.put || s.test || s.r[h] != null) return; const v = s.q[s.j]; s.test = { h, t: 0, ok: h ? v < 0 : v < 1 }; },
  judge(s, v, api) { if (s.go || s.put || s.test) return; if (s.r[0] == null && s.r[1] == null) return api.tip('먼저 <b>구멍</b>을 눌러 전구를 넣어 보세요.'); const q = s.q[s.j]; s.put = { v: +v, ok: +v === q, t: 0 }; if (+v !== q) s.miss++; api.say(''); }
};
/* ---------- 해 보기 ---------- */
export function run(s) { if (s.go) return; s.why = ''; if (!s.i) { s.end = [0, 1, 2].map(r => cut(s, r)); s.go = { t: 0, ok: s.end.every(e => e === 3) }; } else if (s.i === 1) { const c = s.c[s.sel], k = Object.keys(TEST).find(q => !c[q]); s.go = { t: 0, ok: !k, k }; } }
export function tick(s, dt, api) {
  s.t += dt; const g = s.go; if (g && g.done) return; if (g) g.t += dt;
  if (!s.i && g) {
    if (g.t < 2.6) return; if (g.ok) { g.done = 1; return api.finish(!s.slips, '기기 세 대를 켜는 데 물건이 여섯 개나 들었어요!'); }
    const r = s.end.findIndex(e => e < 3); s.slips++; s.bad = s.end.map((e, k) => [k, e]).filter(q => q[1] < 3); s.go = null; s.why = `${DEV[r]} 줄에서 모양이 안 맞았어요`; api.tip('<b>빨간 ✕</b> 자리에서 전기가 끊겼어요. 그 물건을 눌러 바꿔 보세요.'); api.view();
  }
  if (s.i === 1) {
    if (s.test) { s.test.t += dt; if (s.test.t > (s.test.k === 'hard' ? 2 : 1.7)) { s.res[s.test.c][s.test.k] = s.test.ok; s.test = null; api.view(); } }
    if (g) { if (g.ok) { if (g.t > 3) { g.done = 1; api.finish(!s.slips && s.n <= MAX, '이제 선 하나로 모든 기기를 충전해요!'); } } else if (g.t > 1.9) { s.slips++; s.why = `${NM[s.sel]}은 ${WHY[g.k]}`; s.res[s.sel][g.k] = 0; s.go = null; api.tip(`모두가 쓰려면 <b>세 시험을 다</b> 통과해야 해요.`); api.view(); } }
  }
  if (s.i === 2) {
    if (s.test && (s.test.t += dt) > 1.05) { s.r[s.test.h] = s.test.ok; s.test = null; api.view(); }
    if (s.put && (s.put.t += dt) > 1.9) { const q = s.q[s.j]; s.why = s.put.ok ? '' : s.put.v ? (q ? '굵은지 가는지 거꾸로 골랐어요' : '멀쩡한 전구를 돌려보냈어요') : q > 0 ? '굵은 전구가 소켓에 안 들어갔어요' : '가는 전구가 헐거워 빠졌어요'; s.out.push(s.put.ok); s.put = null; s.r = [null, null]; s.j++; if (s.j >= s.q.length) { if (s.miss > 2) { const n = s.slips + 1; Object.assign(s, lot(), { slips: n }); api.tip('세 개 이상 틀렸어요. <b>두 구멍에 모두</b> 넣어 보고 정하세요.'); } else { s.go = { t: 2, done: 1 }; api.finish(!s.miss && !s.slips, '', '이제 어느 회사 전구든 딱 맞아요!', `크기가 맞는 전구만 골라내며 ${s.q.length}개를 검사했어요.`); } } api.view(); }
  }
}
const used = s => s.pcs.filter(p => p.at >= 0).length;
export const chip = s => (!s.i ? (s.go ? '전기가 흘러요' : `이은 자리 ${used(s)} / 6`) : s.i === 1 ? `시험 ${s.n}번` : `전구 ${Math.min(s.j + 1, s.q.length)} / ${s.q.length}`);
export function view(s, edit) {
  const b = !edit || !!s.go || !!s.test || !!s.put;
  if (!s.i) return { run: edit ? '전기 켜기 ▶' : '', off: b || used(s) < 6, ctl: `<p class="md-how">주황 칸이 지금 이을 자리예요. 아래에서 <b>양쪽 끝 모양이 맞는 물건</b>을 눌러 넣으세요.</p><p class="md-how">넣은 물건을 누르면 빠져요. 남는 물건이 두 개 있어요.</p>${why(s)}<p class="md-how">⭐ 한 번에 모두 켜기</p>` };
  if (s.i === 1) { const r = s.res[s.sel]; return { run: edit ? `${NM[s.sel]}으로 정하기 ▶` : '', off: b, ctl: `<p class="md-l"><b>${NM[s.sel]}</b> 시험하기</p><div class="md-opt st-test">${Object.entries(TEST).map(([k, n]) => `<button data-do="test ${k}" class="${r[k] == null ? '' : r[k] ? 'ok' : 'no'}"${b ? ' disabled' : ''}>${n}${r[k] == null ? '' : r[k] ? ' ○' : ' ✕'}</button>`).join('')}</div><p class="md-how">판 아래에서 충전선을 고르고 시험해 보세요. <b>세 시험을 다 통과한 것</b>을 모두가 쓸 충전선으로 정해요.</p>${why(s)}<p class="md-how">⭐ 시험 ${MAX}번 안에, 한 번에 정하기</p>` }; }
  return { run: '', ctl: `<p class="md-how">구멍을 눌러 전구를 넣어 보세요. <b>큰 구멍에는 들어가고 작은 구멍에는 안 들어가야</b> 합격이에요.</p><p class="md-l">이 전구는</p>${choice('judge', [[1, CAP[1]], [0, CAP[0]], [-1, CAP[-1]]], null, b)}${why(s)}<ul class="se-cost"><li>틀린 전구 <b>${s.miss}</b></li></ul><p class="md-how">⭐ 하나도 틀리지 않기</p>` };
}
/* ---------- 그림 ---------- */
/* 양쪽 끝 모양이 다른 물건: 왼쪽 꽂는 끝이 x */
function piece(g, p, x, y, w = 190, k = 1) { line(g, [[x + 6, y], [x + 34, y]], '#4b5a57', 13); fill(g, box(x + 28, y - 23, w - 6, 46, 14), '#5d6f6b', '#2c3a37', 3); line(g, [[x + 62, y], [x + w - 42, y]], 'rgba(255,255,255,.28)', 7); plugAt(g, p.a, x, y, 14 * k); holeAt(g, p.b, x + w, y, 16 * k); }
function gadget(g, i, x, y, on, T) {
  const glow = on ? '#fff3b0' : '#c9d2d6';
  if (i === 2) { fill(g, box(x + 24, y - 27, 74, 54, 18), on ? '#8fd3a0' : '#e6ebec', '#33413f', 3); for (const q of [-1, 1]) { dot(g, x + 61 + q * 14, y - 4, 9, '#fff'); line(g, [[x + 61 + q * 14, y - 2], [x + 61 + q * 14, y + 15]], '#fff', 6); } }
  else { const w = i ? 104 : 88, h = i ? 72 : 54; fill(g, box(x + 24, y - h / 2, w, h, 9), '#33413f', '#1c2625', 3); fill(g, box(x + 32, y - h / 2 + 7, w - 16, h - 14, 4), glow); if (on) tx(g, '충전 중', x + 24 + w / 2, y + Math.sin(T * 5) * 1.5, 15, '#15803d'); }
  if (!on && i < 2) tx(g, '꺼짐', x + 24 + (i ? 52 : 44), y, 15, '#7a878b'); line(g, [[x + 4, y], [x + 26, y]], '#4b5a57', 13);
}
function drawLink(g, s, T) {
  room(g, '#eef1ea', '#dfe4da', 292); fill(g, box(-20, 14, 128, 266, 0), '#d6cdbd', '#a3957c', 3); const go = s.go;
  for (let r = 0; r < 3; r++) {
    const y = RY[r], e = go ? s.end[r] : 9, f = go ? go.t / 2.1 * 3.4 : 0, on = go && e === 3 && f > 3.1; fill(g, box(66, y - 27, 74, 54, 12), '#fff', '#8b7b5e', 3); line(g, [[104, y], [JX[0] - 6, y]], '#c9beaa', 24);
    for (let q = 0; q < 2; q++) { const k = r * 2 + q, p = inSlot(s, k); if (p) piece(g, p, JX[q], y); else { const now = s.at === k && !go; g.setLineDash([10, 8]); fill(g, box(JX[q] + 26, y - 25, 138, 50, 14), now ? '#fff1e6' : 'rgba(255,255,255,.5)', now ? '#d2562a' : '#a9b3b0', now ? 4.5 : 3); g.setLineDash([]); if (now) tx(g, '여기', JX[q] + 95, y, 17, '#b8431b'); } }
    holeAt(g, s.w[r], JX[0], y); if (inSlot(s, r * 2)) plugAt(g, inSlot(s, r * 2).a, JX[0], y); if (inSlot(s, r * 2 + 1)) plugAt(g, inSlot(s, r * 2 + 1).a, JX[1], y); gadget(g, r, JX[2], y, on, T); plugAt(g, s.d[r], JX[2], y);
    if (go) { const to = Math.min(f, e === 3 ? 3 : e); if (to > 0) { g.setLineDash([16, 12]); g.lineDashOffset = -T * 90; line(g, [[100, y], [mix(JX[0], JX[2], clamp(to, 0, 2) / 2), y]], '#ffd23c', 7); g.setLineDash([]); g.lineDashOffset = 0; } if (e < 3 && f > e) { spark(g, JX[e], y, (f - e) / 1.2); mark(g, JX[e], y, false, 15); } } else if (s.bad.some(q => q[0] === r)) mark(g, JX[s.bad.find(q => q[0] === r)[1]], y - 26, false, 13);
  }
  s.pcs.forEach((p, i) => { const [x, y] = CARD(i), off = p.at >= 0; fill(g, box(x - CW / 2, y - CH / 2, CW, CH, 13), off ? '#e4e8e4' : '#fff', off ? '#ccd4d0' : '#8b98a5', 2.5); if (off) return tx(g, '넣었어요', x, y, 15, '#8b98a5'); g.save(); g.translate(x - 58, y); g.scale(.94, .94); piece(g, p, 0, 0, 124, 1.18); g.restore(); });
}
/* 둘째 판. 충전선 끝을 앞에서 본 모습: 두께, 위아래가 같은지로 그린다 */
const TINT = ['#e0573a', '#2f7fd1', '#3a9a5c', '#9a55c0'];
function face(g, c, x, y, s = 1, col = '#8d979b') { g.save(); g.translate(x, y); g.scale(s, s); const h = c.thin ? 24 : 58, p = c.flip ? box(-42, -h / 2, 84, h, c.thin ? 12 : 10) : poly([[-42, -h / 2], [42, -h / 2], [27, h / 2], [-27, h / 2]]); fill(g, p, '#dfe5e6', col, 6); if (c.flip) fill(g, box(-25, -3.5, 50, 7, 3), '#4b5a57'); else fill(g, box(-24, -h / 2 + 5, 48, 5, 2), '#4b5a57'); g.restore(); }
/* 옆에서 본 충전선: 끝이 x */
function side(g, c, x, y, col, o = {}) { g.save(); g.translate(x, y); if (o.rot) g.scale(1, Math.cos(o.rot)); const h = c.thin ? 20 : 48; line(g, [[-300, 0], [-96, 0]], '#4b5a57', 13); fill(g, box(-124, -33, 74, 66, 13), col, '#22302e', 3.5); g.save(); g.translate(-50, 0); if (o.bend) g.rotate(o.bend); fill(g, c.flip ? box(-2, -h / 2, 52, h, 4) : poly([[-2, -h / 2], [50, -h / 2], [50, h / 2 - 8], [-2, h / 2]]), '#dfe5e6', '#56636f', 3); if (!c.flip) line(g, [[4, -h / 2 + 5], [46, -h / 2 + 5]], '#4b5a57', 4); g.restore(); g.restore(); }
function drawPick(g, s, T) {
  room(g, '#e9eef5', '#cfd8e2', 306); const go = s.go, q = s.test, c = s.c[q ? q.c : s.sel], col = TINT[q ? q.c : s.sel];
  if (go && go.ok) {
    const u = ease((go.t - .3) / 1.1); [92, 226, 360, 494, 618].forEach((x, i) => { const y = 128; fill(g, box(x - 50, y - 74, 100, 116, 11), '#33413f', '#1c2625', 3); fill(g, box(x - 41, y - 64, 82, 92, 5), u > .8 ? '#dff6e5' : '#c9d2d6'); if (u > .8) tx(g, '충전 중', x, y - 18, 16, '#15803d'); const w = u < .5 ? s.c[i % 4] : c; g.globalAlpha = Math.abs(u - .5) * 2; face(g, w, x, 222, .72, u < .5 ? TINT[i % 4] : col); g.globalAlpha = 1; });
    if (u > .9) { dummy(g, 60, 300, .8, { t: T }); dummy(g, 640, 300, .8, { t: T, c: '#4b86c9' }); note(g, '모양을 하나로!', 350, 280, '#15803d', 21); spark(g, 350, 222, (go.t - 1.3) / .9); }
  } else {
    const k = go ? go.k : q ? q.k : null, thin = k === 'thin', t = go ? go.t : q ? q.t : 0, ok = go ? 0 : q ? q.ok : 1, sx = 452, y = 150;
    let x = 372, o = {}, hit = 0; if (k === 'thin' || k === 'flip') { const p = ease(t / .8); if (k === 'flip') o.rot = Math.PI * ease(t / .5); x = mix(330, ok ? sx + 40 : sx - 7, k === 'flip' ? ease((t - .5) / .5) : p); hit = t > (k === 'flip' ? 1 : .8); } if (k === 'hard') { x = sx + 14 + Math.sin(t * 26) * 26; hit = t > 1.5; if (hit) x = ok ? sx + 40 : sx - 34; if (!ok && t > .8) o.bend = hit ? .62 : Math.sin(t * 30) * .12; }
    const h = thin ? 27 : c.thin ? 26 : 54, H = thin ? 44 : 132; side(g, c, x, y, col, o);
    fill(g, P2(p => { p.roundRect(sx, y - H / 2, 210, H, 12); p.rect(sx - 2, y - h / 2, 58, h); }), '#33413f', '#1c2625', 3.5); if (!hit || !ok) { g.fillStyle = '#10201d'; g.fillRect(sx, y - h / 2, 56, h); } g.save(); g.beginPath(); g.rect(sx - 200, y - h / 2 - 40, 256, h + 80); g.clip(); if (hit && ok) { g.fillStyle = '#10201d'; g.fillRect(sx, y - h / 2, 56, h); side(g, c, x, y, col, o); } g.restore(); fill(g, box(sx + 74, y - H / 2 + 8, 126, H - 16, 6), hit && ok ? '#dff6e5' : '#c9d2d6'); tx(g, thin ? '얇은 기기' : '기기', sx + 137, y, 17, hit && ok ? '#15803d' : '#56636f');
    if (k) { const n = Math.min(1000, Math.round(t / 1.5 * 100) * 10); pill(g, k === 'hard' ? `${n}번 꽂았어요` : k === 'flip' ? '위아래를 뒤집어요' : '얇은 기기에 꽂아요', 350, 30, '#33413f', 18); if (hit) { mark(g, sx + 4, y - H / 2 - 24, ok, 19); note(g, ok ? '통과!' : k === 'hard' ? '부러졌어요' : '안 들어가요', 350, 262, ok ? '#15803d' : '#b91c1c', 20); } }
    else { face(g, c, 126, 246, .8, col); tx(g, '앞에서 본 모습', 250, 246, 16, '#56636f'); pill(g, `${NM[s.sel]} 충전선`, 350, 30, col, 19); }
  }
  s.c.forEach((v, i) => { const x = CX(i), on = s.sel === i, r = s.res[i]; fill(g, box(x - 78, 336, 156, 154, 14), on ? '#fff1e6' : '#fff', on ? '#d2562a' : '#a9b3b0', on ? 5 : 2.5); tx(g, NM[i], x - 46, 360, 21, TINT[i]); face(g, v, x + 24, 386, .66, TINT[i]); Object.keys(TEST).forEach((k, n) => { const px = x + (n - 1) * 46; if (!small(g)) tx(g, ['얇은', '뒤집기', '천 번'][n], px, 432, 13, '#6b777b'); if (r[k] == null) { dot(g, px, 458, 15, '#e4e8e4'); tx(g, '?', px, 459, 16, '#8b98a5'); } else mark(g, px, 458, !!r[k], 13); }); });
}
/* 셋째 판. 전구: 꼭지 끝이 x, y. w 꼭지 굵기 */
const GLASS = ['#fff6cf', '#e6f2ff', '#fdeaea', '#eaf7e6'];
function bulb(g, x, y, w, on, i = 0, r = 0) { g.save(); g.translate(x, y); g.rotate(r); if (on) { g.globalAlpha = .35; dot(g, 0, -108, 78, '#ffe066'); g.globalAlpha = 1; } fill(g, P2(p => { p.moveTo(-w / 2 + 3, -52); p.bezierCurveTo(-w / 2, -72, -46, -80, -46, -112); p.arc(0, -112, 46, Math.PI, 0); p.bezierCurveTo(46, -80, w / 2, -72, w / 2 - 3, -52); p.closePath(); }), on ? '#ffe066' : GLASS[i % 4], '#7f8b8f', 3); line(g, [[-9, -56], [-13, -98], [0, -88], [13, -98], [9, -56]], on ? '#e07a2f' : '#a9b3b0', 3.5); fill(g, box(-w / 2, -54, w, 42, 4), '#c2cbce', '#56636f', 3); for (let k = 0; k < 3; k++) line(g, [[-w / 2 + 2, -44 + k * 12], [w / 2 - 2, -40 + k * 12]], '#7f8b8f', 3); fill(g, box(-w * .22, -13, w * .44, 12, 4), '#56636f'); g.restore(); }
function drawBulb(g, s, T) {
  room(g, '#f1ede2', '#d8c7a6', 416); const end = s.go, j = Math.min(s.j, s.q.length - 1), v = s.q[j], w = SIZE[v], q = s.test, p = s.put;
  /* 소켓이 달린 전등 */
  const LX = 606, LY = 326; line(g, [[LX, LY + 30], [LX, 416]], '#56636f', 12); fill(g, box(LX - 50, 402, 100, 16, 6), '#56636f'); fill(g, P2(z => { z.moveTo(LX - 46, LY - 24); z.lineTo(LX - 32, LY - 24); z.lineTo(LX - 32, LY + 16); z.lineTo(LX + 32, LY + 16); z.lineTo(LX + 32, LY - 24); z.lineTo(LX + 46, LY - 24); z.lineTo(LX + 38, LY + 36); z.lineTo(LX - 38, LY + 36); z.closePath(); }), '#8a6242', '#4d3520', 3); if (!small(g)) tx(g, '마을 전등', LX, 442, 16, '#6b5f49');
  /* 검사 틀 */
  fill(g, box(140, 300, 350, 120, 12), '#9fb4c4', '#4a5f70', 4); HOLE.forEach(([x, n, d], h) => { fill(g, box(x - d / 2, 296, d, 82, 3), '#2b3942'); if (!q && !p && !end && s.r[h] == null) { g.setLineDash([9, 7]); g.strokeStyle = '#d2562a'; g.lineWidth = 4; g.stroke(box(x - 72, 290, 144, 124, 10)); g.setLineDash([]); } tx(g, n, x, 397, 19, '#1f2f3a'); if (s.r[h] != null) { const good = h ? !s.r[h] : s.r[h]; tx(g, s.r[h] ? '들어가요' : '안 들어가요', x, 262, 18, good ? '#15803d' : '#b91c1c', { halo: '#f1ede2' }); } });
  if (!end) {
    let x = 314, y = 206, on = 0, r = 0; if (q) { const u = q.t, h = HOLE[q.h][0]; x = mix(314, h, ease(u / .35)); y = u < .35 ? 206 : q.ok ? mix(206, 372, ease((u - .35) / .3)) : mix(206, 303, ease((u - .35) / .3)); if (u > .85) { y = mix(y, 206, ease((u - .85) / .2)); x = mix(h, 314, ease((u - .85) / .2)); } }
    if (p) { const u = ease(p.t / .6); if (!p.v) { x = mix(314, LX, u); y = mix(206, v > 0 ? LY - 24 : LY + 14, u) - Math.sin(u * Math.PI) * 60; if (p.t > .7) { if (!v) on = 1; else if (v < 0) { r = Math.min(1.5, (p.t - .7) * 3); y += (p.t - .7) ** 2 * 60; } } if (p.t > .75) note(g, v > 0 ? '굵어서 안 들어가요' : v ? '헐거워서 기울어요' : '딱 맞아요!', LX - 40, 96, v ? '#b91c1c' : '#15803d'); } else { x = mix(314, 62, u); y = mix(206, 402, u) - Math.sin(u * Math.PI) * 40; if (p.t > .6) note(g, p.ok ? '잘 골라냈어요' : v ? '반대로 골랐어요' : '멀쩡한 전구였어요', 150, 176, p.ok ? '#15803d' : '#b91c1c'); } }
    bulb(g, x, y, w, on, j, r); if (!q && !p) tx(g, `전구 ${j + 1}`, 420, 104, 19, '#6b5f49');
  } else { bulb(g, LX, LY + 14, 60, 1, 0); for (const [x, c] of [[232, '#4b86c9'], [396, '#ef5b7b']]) dummy(g, x, 296, .95, { t: T, c }); note(g, '어느 회사 전구든 딱!', 314, 130, '#15803d', 21); }
  /* 고쳐 올 상자 */
  fill(g, box(16, 392, 96, 74, 6), '#d8a566', '#85572a', 3); tx(g, '돌려보냄', 64, 432, 16, '#5f3b18');
  s.q.forEach((_, k) => { const x = 250 + k * 34; if (s.out[k] == null) dot(g, x, 462, 11, k === s.j ? '#f2b48f' : '#e4ddcc'); else mark(g, x, 462, s.out[k], 10); });
}
export function draw(g, s, T) { [drawLink, drawPick, drawBulb][s.i](g, s, T); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
