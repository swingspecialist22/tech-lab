/* 시간 여행 건축가 ③ 중세의 높은 성당: 첫 판은 천장 모양과 벽 두께 정하기, 둘째 판은 휘는 벽에 버팀 팔 대기, 셋째 판은 무게가 내려갈 돌을 남기고 색유리 창 내기 */
import { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, pickOne, small, sky, crew, rock, wall, puff, spark, note, arrow, why } from './art.js';

export const NAMES = ['뾰족한 천장', '버팀 팔 대기', '색유리 창'];
/* 첫 판. a: 너비의 반, y: 천장이 시작하는 높이, up: 한 칸 높일 때, push: 지붕이 벽을 미는 정도, max: 돌 */
const HALL = [{ a: 100, y: 296, up: 29, push: 4, max: 14, name: '작은 성당' }, { a: 150, y: 322, up: 25, push: 6, max: 15, name: '넓은 성당' }], X = 350, GY = 420, WW = w => 8 + w * 15;
/* 둘째 판. need: 기둥 위에 얹을 돌, tol: 버팀 팔이 받치는 범위 */
const WX = 92, PX = 238, TOL = 25, STOCK = 7, jig = v => v + Math.round(Math.random() * 24 - 12);
/* 셋째 판. 여덟 칸 여섯 줄, 가운데 둥근 창과 문은 처음부터 뚫려 있다 */
const GC = 8, GR = 6, CW = 46, CH = 45, GX = X - GC * CW / 2, GT = 136, GOAL = 18, GLASS = ['#e2574c', '#3f86d9', '#f2b632', '#4aa564', '#9b62c9', '#ee8a3a'];
const open = (r, c) => (c === 3 || c === 4) && (r === 1 || r === 2 || r > 3);
export function fresh(i) {
  const s = { i, t: 0, go: null, slips: 0 };
  if (!i) Object.assign(s, { j: 0, p: 0, w: 5 });
  if (i === 1) Object.assign(s, { j: 0, stock: STOCK, more: 0, sites: [[[jig(205)], 1], [[jig(290)], 2], [[jig(192), jig(318)], 3]] }, site(0));
  if (i === 2) Object.assign(s, { load: pickOne([[1, 3, 6], [2, 3, 6], [1, 4, 5], [1, 4, 6], [2, 3, 5], [2, 4, 5]]), win: new Set(), tries: 0, red: null });
  return s;
}
const site = j => ({ arm: j === 2 ? [230, 270] : [250], stone: 0, bad: null }), cost = s => 4 * s.w + s.p, h0 = s => HALL[s.j], rise = s => h0(s).a + s.p * h0(s).up;
export const swipe = () => true;
/* ---------- 누르기와 끌기 ---------- */
export function down(s, x, y, api) {
  if (s.go) return; s.drag = null;
  if (!s.i) { const q = h0(s), ax = Math.hypot(x - X, y - (q.y - rise(s))), wx = Math.min(...[-1, 1].map(k => Math.hypot(x - X - k * (q.a + WW(s.w)), y - 370))); if (Math.min(ax, wx) < 64) { s.drag = ax < wx ? 'p' : 'w'; api.say(''); } return; }
  if (s.i === 1) { const u = Math.abs(x - X); if (u > PX - 30 && u < PX + 34) return act.stone(s, '1', api); if (u > WX - 50) { s.drag = s.arm.reduce((b, v, k) => (Math.abs(v - y) < Math.abs(s.arm[b] - y) ? k : b), 0); s.arm[s.drag] = clamp(y, 176, 344); s.bad = null; api.say(''); } return; }
  const c = Math.floor((x - GX) / CW), r = Math.floor((y - GT) / CH); if (c < 0 || c >= GC || r < 0 || r >= GR || open(r, c)) return; const id = r * 10 + c; s.drag = s.win.has(id) ? 'off' : 'on'; paint(s, id); api.say('');
}
const paint = (s, id) => { s.win[s.drag === 'on' ? 'add' : 'delete'](id); s.red = null; };
export function move(s, x, y, dx, dy, api) {
  if (s.go || s.drag == null) return;
  if (!s.i) { const q = h0(s), o = s.p + s.w * 10; if (s.drag === 'p') s.p = clamp(Math.round((q.y - y - q.a) / q.up), 0, 4); else s.w = clamp(Math.round((Math.abs(x - X) - q.a - 8) / 15), 1, 5); if (o !== s.p + s.w * 10) api.view(); }
  else if (s.i === 1) s.arm[s.drag] = clamp(y, 176, 344);
  else { const c = Math.floor((x - GX) / CW), r = Math.floor((y - GT) / CH); if (c >= 0 && c < GC && r >= 0 && r < GR && !open(r, c) && s.win.has(r * 10 + c) === (s.drag === 'off')) { paint(s, r * 10 + c); api.view(); } }
}
export const up = s => { s.drag = null; };
export function key(s, k) {
  if (s.go) return false; const d = { ArrowUp: 1, ArrowDown: -1, ArrowRight: 1, ArrowLeft: -1 }[k]; if (!d) return false;
  if (!s.i) { if (k === 'ArrowUp' || k === 'ArrowDown') s.p = clamp(s.p + d, 0, 4); else s.w = clamp(s.w + d, 1, 5); return true; }
  if (s.i === 1 && (k === 'ArrowUp' || k === 'ArrowDown')) { s.arm[0] = clamp(s.arm[0] - d * 8, 176, 344); s.bad = null; return true; } return false;
}
export const act = {
  stone(s, d, api) { if (s.go) return; if (+d > 0 && s.stone >= 4) return; if (+d > 0 && s.stock < 1) return api.tip('얹을 돌이 없어요. <b>돌 더 받기</b>를 누르세요.'); if (+d < 0 && !s.stone) return; s.stone += +d; s.stock -= +d; s.bad = null; api.say(''); },
  more(s, _, api) { if (s.go) return; s.stock++; s.more++; api.say(''); },
  all(s, _, api) { if (s.go) return; s.win.clear(); s.red = null; api.say(''); }
};
/* ---------- 해 보기 ---------- */
/* 무게 셋이 서로 다른 돌을 밟고 땅까지 가는 길 찾기. 못 찾으면 어디서 끊겼는지 */
const solid = (s, r, c) => c >= 0 && c < GC && !open(r, c) && !s.win.has(r * 10 + c);
function route(s) {
  let now = [s.load.map(c => [c])]; if (!s.load.every(c => solid(s, 0, c))) return { r: 0, k: s.load.findIndex(c => !solid(s, 0, c)), path: s.load.map(() => []) };
  for (let r = 1; r < GR; r++) { const next = new Map(); for (const st of now) { const at = st.map(p => p[r - 1]); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const n = [at[0] + a, at[1] + b, at[2] + c]; if (n[0] < n[1] && n[1] < n[2] && n.every(q => solid(s, r, q)) && !next.has(n.join())) next.set(n.join(), st.map((p, k) => [...p, n[k]])); } } if (!next.size) return stuck(s, r, now); now = [...next.values()]; }
  return { ok: true, path: now[0] };
}
/* 하나씩 따로 내려보내서, 혼자서도 막히는 무게가 있으면 그것을, 없으면 둘이 한 돌에서 만난 것 */
function stuck(s, r, now) { for (let k = 0; k < 3; k++) { let q = [[s.load[k]]]; for (let y = 1; y < GR; y++) { const n = new Map(); for (const p of q) for (const d of [0, -1, 1]) { const c = p[y - 1] + d; if (solid(s, y, c) && !n.has(c)) n.set(c, [...p, c]); } if (!n.size) return { r: y, k, path: s.load.map((c, m) => (m === k ? q[0] : now[0][m])) }; q = [...n.values()]; } } return { r, k: -1, path: now[0] }; }
export function run(s) {
  if (s.go) return;
  s.why = '';
  if (!s.i) { const need = Math.max(1, h0(s).push - s.p); s.go = { t: 0, ok: s.w >= need, over: need - s.w }; }
  if (s.i === 1) { const [b, need] = s.sites[s.j], miss = b.filter(y => !s.arm.some(a => Math.abs(a - y) <= TOL)); s.go = { t: 0, miss, slide: !miss.length && s.stone < need, ok: !miss.length && s.stone >= need }; }
  if (s.i === 2) { s.tries++; s.go = { t: 0, ...route(s) }; s.red = null; }
}
export function tick(s, dt, api) {
  s.t += dt; const g = s.go; if (!g || g.done) return; g.t += dt;
  if (!s.i) {
    if (g.t < (g.ok ? 2.6 : 2.7)) return;
    if (!g.ok) { s.go = null; s.slips++; s.why = `벽 두께 ${s.w}칸이 벌어졌어요`; api.tip('지붕이 벽을 옆으로 밀어서 벌어졌어요. <b>천장 모양</b>이나 <b>벽 두께</b>를 바꿔 보세요.'); return api.view(); }
    if (!s.j) { Object.assign(s, { j: 1, p: 0, w: 5, go: null }); api.say('튼튼해요! 이번에는 <b>더 넓은 성당</b>이에요. 넓을수록 지붕이 벽을 세게 밀어요.', 'ok'); return api.view(); }
    g.done = 1; return api.finish(s.slips <= 2, '얇은 벽으로 넓고 높은 천장을 받쳤어요!', '', '');
  }
  if (s.i === 1) {
    if (g.t < 3) return;
    if (!g.ok) { s.go = null; s.slips++; s.bad = g.slide ? 'p' : 'w'; s.why = g.slide ? `돌 ${s.stone}개로는 기둥이 밀렸어요` : '받치지 않은 곳이 터졌어요'; api.tip(g.slide ? '버팀 기둥이 가벼워서 밀렸어요. 기둥 위에 <b>돌을 더</b> 얹으세요.' : '버팀 팔이 없는 곳에서 벽이 무너졌어요. <b>가장 많이 휘는 곳</b>을 찾아 받치세요.'); return api.view(); }
    if (s.j < 2) { s.j++; Object.assign(s, { go: null }, site(s.j)); api.say(s.j === 2 ? '좋아요! 마지막 성당은 <b>두 군데</b>가 휘어요. 버팀 팔도 두 개예요.' : '벽이 꼿꼿해졌어요! 다음은 <b>더 무거운 지붕</b>이에요.', 'ok'); return api.view(); }
    g.done = 1; return api.finish(s.slips <= 2 && !s.more, '버팀 팔이 벽을 든든하게 잡아 줘요!', '', '');
  }
  if (g.t < (g.ok ? 4.2 : 3.1)) return;
  if (g.ok) { g.done = 1; return api.finish(s.tries <= 2, '', '성당 안이 색유리 빛으로 가득해요!', `돌기둥 길 세 줄만 남기고 창을 ${s.win.size}칸 냈어요.`); }
  s.go = null; s.red = g.k < 0 ? null : { k: g.k, r: g.r }; s.why = g.k < 0 ? '한 돌에 무게 둘이 몰렸어요' : '무게가 내려갈 돌이 끊겼어요'; api.tip(g.k < 0 ? '두 무게가 <b>같은 돌</b>로 몰렸어요. 돌 하나는 무게 하나만 받칠 수 있어요.' : '무게가 내려갈 <b>돌이 끊겼어요</b>. 빨간 무게 아래에 돌을 다시 놓으세요.'); api.view();
}
export const chip = s => (!s.i ? (s.go ? '지붕을 얹어요' : h0(s).name) : s.i === 1 ? (s.go ? '지붕이 눌러요' : `성당 ${s.j + 1} / 3`) : s.go ? '무게가 내려가요' : `색유리 창 ${s.win.size} / ${GOAL}`);
export function view(s, edit) {
  const b = !edit || !!s.go, bt = (d, t, off) => `<button class="btn sm" data-do="${d}"${b || off ? ' disabled' : ''}>${t}</button>`;
  if (!s.i) { const c = cost(s), m = h0(s).max, no = c > m; return { run: edit ? '지붕 얹기 ▶' : '', off: b || no, ctl: `<div class="md-big">쓸 돌 <b${no ? ' class="se-no"' : ''}>${c * 10}</b> / ${m * 10}개</div>${no ? '<ul class="tx-res"><li class="no">돌이 모자라요. 벽을 얇게 해 보세요</li></ul>' : why(s)}<p class="md-how">꼭대기 동그라미는 <b>천장 모양</b>, 벽의 동그라미는 <b>벽 두께</b>를 바꿔요. 지붕을 얹어도 벽이 벌어지지 않아야 해요.</p><p class="md-how">⭐ 무너지는 횟수 두 번까지</p>` }; }
  if (s.i === 1) return { run: edit ? '지붕 얹기 ▶' : '', off: b, ctl: `<p class="md-how">벽이 <b>가장 많이 휘는 곳</b>을 보고, 버팀 팔의 동그라미를 그 높이로 끄세요.</p><p class="md-l">버팀 기둥 위에 얹은 돌 ${s.stone}개</p><div class="ct-btns">${bt('stone 1', '돌 얹기', s.stone > 3)}${bt('stone -1', '돌 내리기', !s.stone)}${s.stock ? '' : bt('more', '돌 더 받기')}</div><p class="md-how">남은 돌 <b>${s.stock}개</b>로 성당 세 채를 지어요.</p>${why(s)}<p class="md-how">⭐ 실수 두 번까지, 돌 더 받지 않기</p>` };
  const n = s.win.size, few = n < GOAL; return { run: edit ? '지붕 얹기 ▶' : '', off: b || few, ctl: `<div class="md-big">창 <b>${n}</b> / ${GOAL}칸</div><p class="md-how">돌을 눌러 색유리 창으로 바꾸세요. 지붕의 <b>무게 셋</b>은 돌을 밟고 바로 아래나 비스듬히 아래로 내려가요.</p><p class="md-how">돌 하나는 <b>무게 하나</b>만 받칠 수 있어요.</p><div class="ct-btns">${bt('all', '창 모두 메우기', !n)}</div>${why(s)}<p class="md-how">⭐ 두 번 안에 성공</p>` };
}
/* ---------- 그림 ---------- */
const S1 = '#e6e0d6', S2 = '#cfc7ba', E1 = '#7b7266', ROOF = '#5b6b8c', ROOF2 = '#364360';
/* 뾰족한 아치. 가운데 x, 시작 높이 y, 너비 반 a, 높이 h */
const geo = (a, h) => { const c = (h * h - a * a) / (2 * a), R = a + c; return { c, R, t: Math.acos(clamp(c / R, -1, 1)) }; };
const inner = (p, x, y, a, h, on) => { const { c, R, t } = geo(a, h); p[on ? 'lineTo' : 'moveTo'](x + a, y); p.arc(x - c, y, R, 0, -t, true); p.arc(x + c, y, R, t - Math.PI, -Math.PI, true); };
const band = (x, y, a, h, w) => P2(p => { inner(p, x, y, a, h); const { c, R } = geo(a, h), o = R + w, t = Math.acos(clamp(c / o, -1, 1)); p.lineTo(x - a - w, y); p.arc(x + c, y, o, -Math.PI, t - Math.PI, false); p.arc(x - c, y, o, -t, 0, false); p.closePath(); });
const lancet = (x, y, w, h) => P2(p => { p.moveTo(x, y + h); p.lineTo(x, y + w * .7); p.quadraticCurveTo(x + w * .08, y + w * .2, x + w / 2, y); p.quadraticCurveTo(x + w * .92, y + w * .2, x + w, y + w * .7); p.lineTo(x + w, y + h); p.closePath(); });
const knob = (g, x, y, v, on) => { dot(g, x, y, on ? 23 : 20, '#fff'); dot(g, x, y, on ? 20 : 17, on ? '#d2562a' : '#e07a3f'); for (const q of [-1, 1]) fill(g, v ? poly([[x - 6, y + q * 5], [x + 6, y + q * 5], [x, y + q * 13]]) : poly([[x + q * 5, y - 6], [x + q * 5, y + 6], [x + q * 13, y]]), '#fff'); };
function drawHall(g, s, T) {
  sky(g, 'mid', T, GY); const q = h0(s), a = q.a, h = rise(s), y = q.y, W = WW(s.w), go = s.go, k = go ? ease(clamp(go.t / .7, 0, 1)) : 0, e = go && !go.ok ? clamp((go.t - .8) / 1.2, 0, 1) : 0, lean = e * e * .34, drop = e > .35 ? (e - .35) ** 2 * 560 : 0, top = y - h * .45, peak = y - h - 46;
  if (!e) fill(g, P2(p => { inner(p, X, y, a, h); p.lineTo(X - a, GY); p.lineTo(X + a, GY); p.closePath(); }), go && go.t > 1 ? '#fff3cf' : '#8d8799');
  for (const d of [-1, 1]) { g.save(); g.translate(X + d * (a + W), GY); g.rotate(d * lean); g.translate(-X - d * (a + W), -GY); const x = d < 0 ? X - a - W : X + a; wall(g, x, top, W, GY - top, S1, E1, 22, 16); g.restore(); }
  g.save(); g.translate(0, drop); g.globalAlpha = 1 - clamp(drop / 200, 0, 1); g.save(); g.translate(0, (1 - k) * -14); g.globalAlpha *= go ? k : .45; if (!go) g.setLineDash([9, 8]); line(g, [[X - a - W - 16, top + 4], [X, peak], [X + a + W + 16, top + 4]], go ? ROOF2 : '#6b7280', go ? 26 : 3); g.setLineDash([]); if (go) line(g, [[X - a - W - 16, top + 4], [X, peak], [X + a + W + 16, top + 4]], ROOF, 19); g.restore();
  if (!e) rock(g, band(X, y, a, h, 17), S2, E1, 3); else for (const d of [-1, 1]) { g.save(); g.beginPath(); g.rect(d < 0 ? -600 : X, -200, X + 600, 1200); g.translate(X + d * a, y); g.rotate(d * e * .5); g.translate(-X - d * a, -y); g.beginPath(); g.rect(d < 0 ? X - 400 : X, -100, 400, 700); g.clip(); rock(g, band(X, y, a, h, 17), S2, E1, 3); g.restore(); } g.restore();
  if (go && go.t > .5) { const u = go.ok ? 1 : 1 + go.over * .35, n = clamp((go.t - .5) * 3, 0, 1); if (go.t < 1.6 || go.ok) for (const d of [-1, 1]) arrow(g, X + d * (a - 62 * u * n), y - 8, X + d * (a - 8), y - 8, '#d2562a', 7 * u); if (!go.ok) { note(g, '벽이 벌어져요', X, y + 62); puff(g, X, GY - 10, (go.t - 1.7) / .9, 11, '150,145,140'); } }
  if (go && go.ok && go.t > 1) { crew(g, X - 44, GY, .8, 'mid', { t: T }); crew(g, X + 44, GY, .8, 'mid', { t: T, c: '#d9675a' }); note(g, '벽이 꼿꼿해요', X, y - 44, '#15803d'); } if (!go) { crew(g, 90, 482, .86, 'mid'); if (!small(g)) { pill(g, '천장 모양', X + 88, y - h - 2, '#33413f', 16); pill(g, '벽 두께', X + a + W + 62, 370, '#33413f', 16); } knob(g, X, y - h, 1, s.drag === 'p'); for (const d of [-1, 1]) knob(g, X + d * (a + W), 370, 0, s.drag === 'w'); }
}
const bend = (s, y, amp) => { let v = 0; s.sites[s.j][0].forEach((b, k) => { v += amp[k] * Math.exp(-(((y - b) / 34) ** 2)); }); return v; };
function drawArms(g, s, T) {
  sky(g, 'mid', T, GY); const go = s.go, [bs] = s.sites[s.j], top = 170, AH = 126, late = go ? clamp((go.t - .6) / .8, 0, 1) : 0, fall = go && go.miss.length ? clamp((go.t - 1.5) / .9, 0, 1) : 0, wob = go ? late : Math.abs(Math.sin(s.t * 1.7));
  const amp = bs.map(b => (go && !go.miss.includes(b) ? 3 : go ? late * 52 : wob * 27) + (go && go.slide ? late * 24 : 0)), slide = go && go.slide ? ease(clamp((go.t - .9) / 1.1, 0, 1)) : 0;
  const ins = P2(p => { p.moveTo(X + WX, GY); for (let y = GY; y >= top; y -= 10) p.lineTo(X + WX + bend(s, y, amp), y); inner(p, X, top, WX, AH, 1); for (let y = top; y <= GY; y += 10) p.lineTo(X - WX - bend(s, y, amp), y); p.closePath(); }); fill(g, ins, go && go.ok && go.t > 1.4 ? '#fff0c2' : '#8d8799'); if (go && go.ok && go.t > 1.4) for (let i = 0; i < 6; i++) fill(g, lancet(X - 72 + i * 25, 190, 18, 96), GLASS[i], '#5a5148', 2);
  for (const d of [-1, 1]) {
    for (const v of s.arm) { const x1 = X + d * (WX + 7), x0 = X + d * (PX - 14 + slide * 44), y0 = Math.min(v + 66, GY - 42), A = P2(p => { p.moveTo(x0, y0); p.quadraticCurveTo(X + d * (WX + 52), v + 4, x1, v - 9); p.lineTo(x1, v + 13); p.quadraticCurveTo(X + d * (WX + 50), v + 30, x0, y0 + 40); p.closePath(); }); g.globalAlpha = 1 - fall; rock(g, A, s.bad === 'w' ? '#f3c9c0' : '#ece6da', s.bad === 'w' ? '#b91c1c' : E1, 3); g.globalAlpha = 1; }
    const pt = Math.min(...s.arm) + 40; g.save(); g.translate(X + d * (PX + 18), GY); g.rotate(d * slide * .3); g.translate(-X - d * (PX + 18), -GY); wall(g, X + d * PX - 18, pt, 36, GY - pt, S1, s.bad === 'p' ? '#b91c1c' : E1, 20, 15); for (let n = 0; n < s.stone; n++) rock(g, box(X + d * PX - 21 + n * 2, pt - 19 - n * 19, 42 - n * 4, 18, 3), '#b9c2cf', '#4c5766'); if (s.stone) fill(g, poly([[X + d * PX - 12, pt - s.stone * 19], [X + d * PX, pt - s.stone * 19 - 26], [X + d * PX + 12, pt - s.stone * 19]]), ROOF, ROOF2, 2); g.restore();
    g.globalAlpha = 1 - fall * .8; const L = []; for (let y = GY; y >= top - 14; y -= 8) L.push([X + d * (WX + 5 + bend(s, y, amp)), y]); line(g, L, E1, 17); line(g, L, S2, 11); g.globalAlpha = 1; }
  g.save(); g.translate(0, fall * fall * 190); g.globalAlpha = 1 - fall * .7; rock(g, band(X, top, WX - 2, AH, 13), S2, E1, 3); const k = go ? ease(clamp(go.t / .6, 0, 1)) : 0, py = top - AH - 26 - s.j * 4; g.globalAlpha *= go ? k : .5; if (!go) g.setLineDash([9, 8]); const rf = [[X - WX - 32, top - 56], [X, py], [X + WX + 32, top - 56]]; line(g, rf, go ? ROOF2 : '#6b7280', go ? 20 + s.j * 5 : 3); g.setLineDash([]); if (go) line(g, rf, ROOF, 14 + s.j * 5); g.restore();
  if (go) { if (late && !fall) for (const d of [-1, 1]) for (const b of bs) arrow(g, X + d * 26, b, X + d * (WX - 12), b, '#d2562a', 6 + s.j); if (go.miss.length && go.t > 1.1) note(g, '벽이 터졌어요', X, 330); if (go.slide && go.t > 1.1) note(g, '기둥이 밀렸어요', X, 360); if (!go.ok) puff(g, X, GY - 8, (go.t - 2) / .9, 11, '150,145,140'); if (go.ok && go.t > 1.4) { crew(g, X - 40, GY, .74, 'mid', { t: T }); crew(g, X + 40, GY, .74, 'mid', { t: T, c: '#d9675a' }); } return; }
  crew(g, 54, 484, .8, 'mid'); s.arm.forEach((v, k) => { for (const d of [-1, 1]) knob(g, X + d * (WX + 30), v + 4, 1, s.drag === k); }); if (!small(g)) { pill(g, '버팀 팔', X + WX + 88, Math.min(...s.arm) - 8, '#33413f', 16); pill(g, '버팀 기둥', X + PX, GY + 24, '#33413f', 16); }
}
const tint = (r, c) => GLASS[(r * 5 + c * 3 + (r * c) % 4) % 6];
function rose(g, on) { const x = GX + 4 * CW, y = GT + 2 * CH, r = CW - 5; dot(g, x, y, r + 4, E1); dot(g, x, y, r, '#3b3a52'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, p = P2(q => { q.moveTo(x + Math.cos(a + .08) * 11, y + Math.sin(a + .08) * 11); q.arc(x, y, r - 4, a + .05, a + TAU / 12 - .05); q.closePath(); }); g.globalAlpha = on ? 1 : .85; fill(g, p, GLASS[i % 6], '#4a4438', 1.5); } g.globalAlpha = 1; dot(g, x, y, 9, '#f2b632'); }
function drawGlass(g, s, T) {
  const go = s.go, lit = go && go.ok ? clamp((go.t - 2.3) / .9, 0, 1) : 0, broke = go && !go.ok && go.t > 1.7, sh = broke ? Math.sin(go.t * 50) * 4 * clamp(2.6 - go.t, 0, 1) : 0, R = GX + GC * CW, B = GT + GR * CH; sky(g, 'mid', T, 408); if (lit) { g.fillStyle = `rgba(40,38,74,${lit * .72})`; g.fillRect(-600, -200, 1900, 1200); }
  g.save(); g.translate(sh, 0); for (const x of [GX - 26, R + 26]) { wall(g, x - 24, 112, 48, B - 112, S2, E1, 22, 15); fill(g, poly([[x - 30, 114], [x, 34], [x + 30, 114]]), ROOF, ROOF2, 3); line(g, [[x, 34], [x, 16]], '#d9a520', 4); } fill(g, poly([[GX - 4, GT], [X, 40], [R + 4, GT]]), ROOF, ROOF2, 3.5); fill(g, box(GX - 2, GT, R - GX + 4, B - GT, 0), S1, E1, 3.5);
  for (let r = 0; r < GR; r++) for (let c = 0; c < GC; c++) { if (open(r, c)) continue; const x = GX + c * CW, y = GT + r * CH; if (s.win.has(r * 10 + c)) { fill(g, box(x + 1, y + 1, CW - 2, CH - 2, 2), S2); if (lit) { g.save(); g.shadowColor = tint(r, c); g.shadowBlur = 18 * lit; } fill(g, lancet(x + 7, y + 4, CW - 14, CH - 7), tint(r, c), '#4a4438', 2.5); if (lit) g.restore(); line(g, [[x + CW / 2, y + 6], [x + CW / 2, y + CH - 4]], '#4a4438', 1.8); line(g, [[x + 8, y + CH * .58], [x + CW - 8, y + CH * .58]], '#4a4438', 1.8); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 11, y + 20, 5, 16); } else { fill(g, box(x + 1.5, y + 1.5, CW - 3, CH - 3, 4), '#ded7cb', '#a59b8c', 1.8); line(g, [[x + 8, y + CH - 11], [x + 19, y + CH - 11]], 'rgba(123,114,102,.45)', 2.5); line(g, [[x + 24, y + 12], [x + 36, y + 12]], 'rgba(123,114,102,.45)', 2.5); } }
  rose(g, lit); fill(g, box(GX + 3 * CW + 2, GT + 4 * CH, 2 * CW - 4, 2 * CH, 0), S2); fill(g, lancet(GX + 3 * CW + 9, GT + 4 * CH + 5, 2 * CW - 18, 2 * CH - 5), lit ? '#ffe9ad' : '#8a5f3a', '#4d3218', 3.5); if (!lit) { line(g, [[X, GT + 4 * CH + 6], [X, B]], '#4d3218', 3); dot(g, X - 8, B - 30, 3, '#f0c040'); dot(g, X + 8, B - 30, 3, '#f0c040'); }
  const spot = (k, u) => { const p = go.path[k], n = p.length, r = Math.min(Math.floor(u), n - 1), f = clamp(u - r, 0, 1), P = q => [GX + (p[q] + .5) * CW, GT + (q + .5) * CH]; if (!n) return [GX + (s.load[k] + .5) * CW, GT - 26 + u * 20]; const a = P(r), b = r + 1 < n ? P(r + 1) : a; return [mix(a[0], b[0], f), mix(a[1], b[1], f)]; };
  if (go) go.path.forEach((p, k) => { const u = clamp((go.t - .3) * 3.2, 0, 5.4), P = []; for (let q = 0; q <= Math.min(u, p.length - 1); q += .25) P.push(spot(k, q)); if (P.length > 1 && !lit) { line(g, P, 'rgba(210,86,42,.85)', 7); } });
  s.load.forEach((c, k) => { let x = GX + (c + .5) * CW, y = GT - 24; const bad = (s.red && s.red.k === k) || (broke && (go.k === k || go.k < 0)); if (go && !lit) { const u = (go.t - .3) * 3.2; if (u > 0) [x, y] = spot(k, Math.min(u, 5.4)); if (broke) y += (go.t - 1.7) ** 2 * 240 * (go.k === k || go.k < 0 ? 1 : 0); } if (lit) return; dot(g, x, y, 17, '#fff'); dot(g, x, y, 14.5, bad ? '#dc2626' : '#33413f'); fill(g, poly([[x - 7, y - 4], [x + 7, y - 4], [x, y + 8]]), '#fff'); }); g.restore();
  if (go && go.ok && go.t > 2) for (let i = 0; i < 9; i++) { g.globalAlpha = .32 * lit; fill(g, poly([[GX + i * 41, B - 20], [GX + i * 41 + 26, B - 20], [GX + i * 41 + 70, 520], [GX + i * 41 - 10, 520]]), GLASS[i % 6]); g.globalAlpha = 1; } if (broke) note(g, go.k < 0 ? '한 돌에 둘이 몰렸어요' : '받칠 돌이 없어요', X, 96);
  crew(g, 74, 470, .86, 'mid', { t: lit ? T : 0 }); crew(g, 626, 470, .86, 'mid', { t: lit ? T : 0, c: '#d9675a' }); if (!go && !s.win.size && !small(g)) pill(g, '지붕의 무게', X, 60, '#33413f', 16);
}
export function draw(g, s, T) { [drawHall, drawArms, drawGlass][s.i](g, s, T); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
