/* 표준이 사라진 날 ③ 책상과 신호등: 첫 판은 키에 맞는 책상과 의자, 둘째 판은 초록불 시간 정하기, 셋째 판은 마을마다 다른 신호등 사이로 운전하기 */
import { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, rnd, shuffle, pickOne, choice, small, sky, room, dummy, mark, puff, note, spark, why, btn, goblin } from './art.js';

export const NAMES = ['책상 맞추기', '초록불 몇 초', '제각각 신호등'];
/* 첫 판. 교과서 ① 137쪽 책상과 의자 높이 표준: [호, 키, 책상, 의자] (cm) */
const STD = [[3, 135, 58, 34], [4, 150, 64, 38], [5, 165, 70, 42], [6, 180, 76, 46]], PX = 2.15, FY = 440;
const KID = ['#4b86c9', '#ef5b7b', '#4f9a6b', '#d99a12'];
/* 둘째 판. [횡단보도 길이 m, 1초에 걷는 거리] */
const STEP = 7, ROADS = [[10, 12, 15], [18, 20, 24], [8, 12, 16]];
/* 셋째 판. 마을마다 [이름, 가요, 멈춰요] */
const HUE = { 보라색: '#a24fd6', 하늘색: '#38b6e8', 빨간색: '#e02d2d', 초록색: '#22a354' };
const TOWN = [['첫 번째 마을', '보라색', '하늘색'], ['두 번째 마을', '빨간색', '초록색'], ['표준이 돌아온 마을', '초록색', '빨간색']], EACH = 3, AP = 2.5, HOLD = 1.25, SHOW = 2.8;
export function fresh(i) {
  const s = { i, t: 0, go: null, slips: 0 };
  if (!i) { s.kid = [pickOne([149, 151]), ...shuffle([pickOne([133, 137]), pickOne([163, 167]), pickOne([178, 181])])]; s.j = 0; s.miss = 0; s.c = 48; s.d = 52; s.no = null; }
  if (i === 1) { s.len = ROADS.map(pickOne); s.j = 0; s.sec = 10; s.miss = 0; }
  if (i === 2) Object.assign(s, drive());
  return s;
}
const drive = () => ({ on: 0, k: 0, ph: 'card', p: 0, pick: null, err: [0, 0, 0], x: 0, hit: null, list: [0, 1, 2].flatMap(() => shuffle([1, 0, Math.random() < .5 ? 1 : 0])) });
const speed = s => (s.j === 2 ? .8 : 1), secs = s => STEP + s.len[s.j] / speed(s);
export const swipe = s => !s.i && !s.j;
/* 앉은 자세 살피기: 문제가 없으면 null */
const pose = (h, c, d) => { const a = c - h * .253, b = d - c - h * .172; return a > 2.4 ? ['foot', '의자가 높아 발이 떠요'] : a < -2.4 ? ['knee', '의자가 낮아 무릎이 올라와요'] : b > 3.4 ? ['arm', '책상이 높아 어깨가 올라가요'] : b < -3.4 ? ['back', '책상이 낮아 허리가 굽어요'] : null; };
/* ---------- 누르기와 끌기 ---------- */
const cy = s => FY - s.c * PX, dy = s => FY - s.d * PX;
export function down(s, x, y, api) {
  if (s.go) return;
  if (!s.i) { if (s.j) return; s.hold = x < 350 ? 'c' : 'd'; s.off = y - (s.hold === 'c' ? cy(s) : dy(s)); s.moved = 1; api.say(''); return; }
  if (s.i === 2 && s.on && y > 400) act.pick(s, x < 350 ? 'stop' : 'go');
}
export function move(s, x, y) { if (s.i || !s.hold || s.go) return; const v = Math.round((FY - (y - s.off)) / PX); if (s.hold === 'c') s.c = clamp(v, 24, 56); else s.d = clamp(v, 40, 86); }
export const up = s => { s.hold = null; };
export function key(s, k, api) {
  if (s.go) return false; const v = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0, h = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0;
  if (!s.i && s.j && k >= '3' && k <= '6') { act.no(s, k, api); return true; } if (s.i === 1 && (v || h)) { act.sec(s, v ? v * 5 : h); return true; } if (s.i === 2 && s.on && h) { act.pick(s, h < 0 ? 'stop' : 'go'); return true; } return false;
}
export const act = {
  c(s, d) { if (!s.go) s.c = clamp(s.c + +d, 24, 56); }, d(s, d) { if (!s.go) s.d = clamp(s.d + +d, 40, 86); },
  no(s, n, api) { if (s.go) return; s.no = +n; api.say(''); },
  sec(s, d) { if (!s.go) s.sec = clamp(s.sec + +d, 5, 45); },
  pick(s, p) { if (s.on && !s.go && s.ph === 'run' && !s.res) s.pick = p; }
};
/* ---------- 해 보기 ---------- */
export function run(s) {
  if (s.go) return; s.why = '';
  if (!s.i) { if (s.j) { const q = STD.find(r => r[0] === s.no); s.d = q[2]; s.c = q[3]; } const bad = pose(s.kid[s.j], s.c, s.d); s.go = { t: 0, bad, ok: !bad }; }
  else if (s.i === 1) { const n = secs(s); s.go = { t: 0, clock: 0, ok: s.sec >= n && s.sec <= n + 3, less: s.sec < n }; } else { s.on = 1; s.ph = 'card'; s.p = 0; }
}
export function tick(s, dt, api) {
  s.t += dt; const g = s.go; if (g && g.done) return; if (g) g.t += dt;
  if (!s.i) {
    if (!g || g.t < 1.9) return; if (!g.ok) { s.miss++; s.why = g.bad[1]; s.go = null; api.tip(s.j ? `${g.bad[1]}. 키와 <b>가장 가까운 호수</b>를 찾아보세요.` : `${g.bad[1]}. 발은 바닥에 닿고, 책상은 <b>팔꿈치 높이</b>여야 해요.`); return api.view(); }
    if (s.j === 3) { g.done = 1; return api.finish(s.miss < 2, '호수만 고르면 되니 네 명이 금방 편하게 앉았어요!'); }
    s.j++; s.no = null; s.go = null; api.say(s.j === 1 ? '🎉 편하게 앉았어요! 이번에는 <b>표준 호수표</b>가 돌아왔어요. 키를 재고 호수를 고르세요.' : '🎉 딱 맞아요! 다음 친구예요.', 'ok'); return api.view();
  }
  if (s.i === 1) {
    if (!g) return; const need = secs(s); g.clock = Math.min(g.t / .13, Math.max(s.sec, 0) + 6); if (g.t < Math.max(Math.min(s.sec, need + 8), need * .4) * .13 + (g.ok ? 1.6 : 2.3)) return;
    if (g.ok) { if (s.j === 2) { g.done = 1; return api.finish(s.miss < 2, '모두 안전하게 건너고, 차도 오래 기다리지 않았어요!'); } s.j++; s.go = null; s.sec = 10; api.say(s.j === 2 ? '🎉 모두 건넜어요! 이번에는 <b>어린이 보호 구역</b>이에요. 더 천천히 걸어요.' : '🎉 모두 건넜어요! 이번에는 더 넓은 길이에요.', 'ok'); return api.view(); }
    s.miss++; s.go = null; s.why = g.less ? `${s.sec}초는 짧아서 다 건너지 못했어요` : `${s.sec}초는 길어서 차가 밀렸어요`; api.tip(g.less ? `다 건너기 전에 빨간불이 됐어요. <b>발을 들여놓는 7초</b>에 ${s.j === 2 ? '<b>0.8m마다 1초</b>' : '<b>1m마다 1초</b>'}를 더해 보세요.` : '사람이 다 건넜는데도 초록불이 오래 켜져 차가 밀렸어요. 시간을 조금 줄이세요.'); return api.view();
  }
  if (!s.on || g) { if (g && g.t > 1.2) { g.done = 1; const a = s.err[0] + s.err[1]; api.finish(a + s.err[2] < 2, '', '표준 신호등이 있는 마을에 도착했어요!', `뜻이 제각각인 마을에서 ${a}번, 표준이 돌아온 마을에서 ${s.err[2]}번 틀렸어요.`); } return; }
  s.p += dt; const w = Math.floor(s.k / EACH);
  if (s.ph === 'card') { s.x += dt * 120; if (s.p > SHOW) { s.ph = 'run'; s.p = 0; s.pick = null; s.res = null; api.view(); } return; }
  if (!s.res) { s.x += dt * 190; if (s.p < AP) return; const green = s.list[s.k], stop = s.pick === 'stop', ok = stop ? !green : !!green; s.res = { stop, ok, green, t: 0 }; if (!ok) s.err[w]++; api.view(); return; }
  s.res.t += dt; if (!s.res.stop || s.res.t > .8) s.x += dt * 190; if (s.res.t < HOLD) return; s.res = null; s.pick = null; s.p = 0; s.k++;
  if (s.k >= s.list.length) { const e = s.err[0] + s.err[1] + s.err[2]; if (e > 4) { const n = s.slips + 1; Object.assign(s, drive(), { slips: n, why: `${e}번이나 틀려서 차가 멈췄어요` }); api.tip('너무 많이 틀렸어요. 마을에 들어갈 때 나오는 <b>신호등 뜻</b>을 잘 외워 두세요.'); } else s.go = { t: 0 }; return api.view(); }
  if (s.k % EACH === 0) s.ph = 'card'; api.view();
}
export const chip = s => (!s.i ? `${s.j + 1}번째 친구 / 4` : s.i === 1 ? (s.go ? (s.go.clock < s.sec ? `초록불 ${Math.max(0, Math.ceil(s.sec - s.go.clock))}초` : '빨간불') : `${s.j + 1}번째 횡단보도 / 3`) : s.on ? `신호등 ${Math.min(s.k + 1, 9)} / 9` : '출발 준비');
export function view(s, edit) {
  const b = !edit || !!s.go, bt = (f, t) => `<button class="btn sm" data-do="${f}"${b ? ' disabled' : ''}>${t}</button>`;
  if (!s.i && !s.j) return { run: edit ? '앉아 보기 ▶' : '', off: b, ctl: `<p class="md-how">표준 호수가 없어서 하나하나 눈으로 맞춰야 해요. 판의 <b>의자와 책상을 위아래로</b> 끌거나 단추로 높이를 바꾸세요.</p><div class="ct-btns">${bt('c 1', '의자 ▲')}${bt('c -1', '의자 ▼')}${bt('d 1', '책상 ▲')}${bt('d -1', '책상 ▼')}</div><p class="md-how">발은 <b>바닥</b>에 닿고, 책상은 <b>팔꿈치</b> 높이가 편해요.</p>${why(s)}<p class="md-how">⭐ 네 명을 앉히며 한 번만 틀리기</p>` };
  if (!s.i) return { run: edit ? '앉아 보기 ▶' : '', off: b || !s.no, ctl: `<p class="md-l">책상과 의자 호수</p><div class="md-opt st-no">${STD.map(([n, h]) => `<button data-do="no ${n}" class="${s.no === n ? 'on' : ''}"${b ? ' disabled' : ''}>${n}호<small>키 ${h}</small></button>`).join('')}</div><p class="md-how">눈금으로 키를 재고 <b>가장 가까운 호수</b>를 고르세요. 의자와 책상 높이가 한꺼번에 정해져요.</p>${why(s)}<p class="md-how">⭐ 네 명을 앉히며 한 번만 틀리기</p>` };
  if (s.i === 1) return { run: edit ? '초록불 켜기 ▶' : '', off: b, ctl: `<div class="md-big">초록불 <b>${s.sec}</b>초</div><div class="ct-btns">${bt('sec -5', '－5')}${bt('sec -1', '－1')}${bt('sec 1', '＋1')}${bt('sec 5', '＋5')}</div><ul class="se-cost"><li>길이 <b>${s.len[s.j]}m</b></li><li>발 들여놓기 <b>7초</b></li><li>1초에 <b>${speed(s)}m</b></li></ul><p class="md-how">마지막 사람은 <b>7초</b>에 발을 들여놓아요. 다 건널 만큼 켜되, 너무 길면 차가 밀려요.</p>${why(s)}<p class="md-how">⭐ 세 곳을 정하며 한 번만 틀리기</p>` };
  return { run: edit && !s.on ? '출발 ▶' : '', ctl: `<p class="md-how">마을에 들어갈 때 <b>신호등 색의 뜻</b>이 잠깐 나와요. 외워 두었다가 신호등을 보고 <b>멈춰요</b>나 <b>가요</b>를 누르세요.</p>${s.on ? `<div class="ct-btns"><button class="btn sm" data-do="pick stop"${b ? ' disabled' : ''}>멈춰요</button><button class="btn sm" data-do="pick go"${b ? ' disabled' : ''}>가요</button></div>` : ''}<ul class="se-cost"><li>틀린 신호 <b>${s.err[0] + s.err[1] + s.err[2]}</b></li></ul>${why(s)}<p class="md-how">⭐ 틀린 신호 한 번까지</p>` };
}
/* ---------- 그림 ---------- */
/* 옆에서 본 앉은 학생. h 키, c 의자, d 책상 (cm). 엉덩이 x */
function sitter(g, h, c, d, x, col, bad, T) {
  const dk = '#33413f', k = h * .253 * PX, seat = FY - c * PX, th = h * .245 * PX, tor = h * .3 * PX, R = h * .062 * PX + 5, w = 17, leg = (a, cc, ww) => { line(g, a, dk, ww + 6); line(g, a, cc, ww); };
  const b = d - c - h * .172, lean = clamp(-b * .028, 0, .55) + (bad && bad[0] === 'back' ? Math.sin(T * 5) * .015 : 0), lift = clamp(b * 1.1, 0, 16), hip = [x, seat - 9], kneeY = Math.min(seat - 9, FY - k + 2), knee = [x + th * Math.cos(Math.asin(clamp((hip[1] - kneeY) / th, -1, 1))), c * PX > k ? seat - 7 : kneeY], sw = c * PX > k + 5 ? Math.sin(T * 5) * 8 : 0, foot = [knee[0] + sw, Math.min(FY - 8, knee[1] + k - 6)];
  const sh = [hip[0] + Math.sin(lean) * tor, hip[1] - Math.cos(lean) * tor], hd = [sh[0] + Math.sin(lean * 1.5) * R * 1.5 + 4, sh[1] - Math.cos(lean * 1.5) * R * 1.45 + lift * .3], S = [sh[0], sh[1] + 12 - lift], hand = [x + th * .98, FY - d * PX - 8], el = [mix(S[0], hand[0], .42), Math.max(S[1] + 8, hand[1] - (b > 0 ? 0 : 0)) + clamp(16 - b * 1.6, -4, 30)];
  leg([hip, knee], '#5a6b8c', w); leg([knee, foot], '#5a6b8c', w - 2); leg([[foot[0] - 2, foot[1] + 2], [foot[0] + 17, foot[1] + 2]], '#f5f5f0', 9); leg([hip, [mix(hip[0], sh[0], .5) - lean * 22, mix(hip[1], sh[1], .5)], sh], col, w + 13);
  fill(g, P2(p => p.arc(hd[0], hd[1], R + 3, 0, TAU)), '#ffd9b8', dk, 3); fill(g, P2(p => { p.arc(hd[0], hd[1], R + 3, Math.PI * .85, Math.PI * 1.95); p.quadraticCurveTo(hd[0] + 2, hd[1] - 4, hd[0] - R * .7, hd[1] + 5); p.closePath(); }), '#4a3526', dk, 2.5); dot(g, hd[0] + R * .55, hd[1] + 1, 2.8, dk); g.strokeStyle = dk; g.lineWidth = 2.6; g.beginPath(); if (bad) g.arc(hd[0] + R * .5, hd[1] + R * .75, 5, Math.PI + .3, TAU - .3); else g.arc(hd[0] + R * .5, hd[1] + R * .4, 5, .3, Math.PI - .3); g.stroke(); leg([S, el, hand], '#ffd9b8', 9); line(g, [S, [mix(S[0], el[0], .6), mix(S[1], el[1], .6)]], col, 12); return { hd, foot, hand, sh, knee };
}
/* 앞에서 본 서 있는 학생. 머리끝이 바닥에서 키만큼 올라간다 */
function stander(g, h, x, col, k) {
  const dk = '#33413f', H = h * k, y = FY - H, R = H * .075, w = H * .075, leg = (a, c, z) => { line(g, a, dk, z + 6); line(g, a, c, z); }; for (const q of [-1, 1]) { leg([[x + q * w * .75, FY - H * .47], [x + q * w * .85, FY - 8]], '#5a6b8c', w); leg([[x + q * w * .85, FY - 6], [x + q * w * 1.35, FY - 6]], '#f5f5f0', 8); leg([[x + q * w * 1.5, y + H * .24], [x + q * w * 2.1, y + H * .4], [x + q * w * 2, y + H * .52]], '#ffd9b8', w * .62); line(g, [[x + q * w * 1.5, y + H * .24], [x + q * w * 1.95, y + H * .36]], col, w * .8); }
  fill(g, box(x - w * 1.45, y + H * .19, w * 2.9, H * .36, w * .8), col, dk, 3); fill(g, P2(p => p.arc(x, y + R + 1, R, 0, TAU)), '#ffd9b8', dk, 3); fill(g, P2(p => { p.arc(x, y + R + 1, R, Math.PI * 1.02, TAU - .06); p.quadraticCurveTo(x, y + R * .45, x - R, y + R * .95); p.closePath(); }), '#4a3526', dk, 2.5); for (const q of [-1, 1]) dot(g, x + q * R * .38, y + R * 1.2, 2.8, dk); g.strokeStyle = dk; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y + R * 1.35, R * .3, .3, Math.PI - .3); g.stroke();
}
function set(g, c, d, x, lab, hold) { // 의자와 책상
  const y = FY - c * PX, Y = FY - d * PX, W = '#c98f55', E = '#6d4418'; line(g, [[x - 34, FY], [x - 28, y + 6]], '#56636f', 8); line(g, [[x + 40, FY], [x + 34, y + 6]], '#56636f', 8); line(g, [[x - 34, y], [x - 46, y - 82]], '#56636f', 8); fill(g, box(x - 40, y, 88, 11, 4), W, E, 3); fill(g, box(x - 56, y - 88, 14, 46, 5), W, E, 3);
  const l = x + 96; line(g, [[l + 14, FY], [l + 14, Y + 8]], '#56636f', 9); line(g, [[l + 150, FY], [l + 150, Y + 8]], '#56636f', 9); fill(g, box(l - 8, Y, 182, 13, 4), W, E, 3); fill(g, poly([[l + 62, Y - 1], [l + 116, Y - 1], [l + 122, Y - 9], [l + 68, Y - 9]]), '#fff', '#8b98a5', 2);
  if (lab) for (const [a, b, t, on] of [[x - 104, y + 5, '의자', hold === 'c'], [l + 214, Y + 6, '책상', hold === 'd']]) { dot(g, a, b, 24, on ? '#b8431b' : '#d2562a'); fill(g, poly([[a, b - 16], [a - 8, b - 6], [a + 8, b - 6]]), '#fff'); fill(g, poly([[a, b + 16], [a - 8, b + 6], [a + 8, b + 6]]), '#fff'); tx(g, t, a, b + 40, 17, '#6b4a2a'); }
}
function drawDesk(g, s, T) {
  room(g, '#eaf0ea', '#d8c7a6', FY); const h = s.kid[s.j], col = KID[s.j], go = s.go;
  fill(g, box(240, 26, 250, 104, 8), '#3f6b57', '#8a6242', 7);
  if (!s.j || go) {
    const c = s.c, d = s.d, bad = pose(h, c, d), x = 236; set(g, c, d, x, !s.j && !go, s.hold); const q = sitter(g, h, c, d, x, col, bad, T); if (!small(g)) tx(g, s.j ? `${s.no}호 책상과 의자` : '표준 호수가 없어요', 365, 78, 19, '#eaf5ee'); else tx(g, s.j ? `${s.no}호` : '호수 없음', 365, 78, 20, '#eaf5ee');
    if (go && go.t > .5) { if (go.bad) { const p = { foot: [q.foot[0] + 8, q.foot[1]], knee: q.knee, arm: q.sh, back: [mix(236, q.sh[0], .5) - 12, mix(FY - c * PX, q.sh[1], .5)] }[go.bad[0]]; g.strokeStyle = '#dc2626'; g.lineWidth = 5; g.beginPath(); g.arc(p[0], p[1], 32 + Math.sin(T * 6) * 3, 0, TAU); g.stroke(); note(g, go.bad[1], 360, 164, '#b91c1c', 20); } else { note(g, '편해요!', 360, 164, '#15803d', 21); spark(g, q.hd[0], q.hd[1], (go.t - .5) / .9); } }
    return;
  }
  /* 키 재기 */
  const X = 292, K = 1.5, y = FY - h * K; line(g, [[X - 84, FY], [X - 84, FY - 194 * K]], '#8a6242', 12); for (let v = 100; v <= 190; v += 5) { const y = FY - v * K, b = !(v % 10); line(g, [[X - 78, y], [X - (b ? 50 : 62), y]], INK, b ? 3.5 : 2.2); if (b && (!small(g) || !(v % 20))) tx(g, String(v), X - 112, y, 15, INK); }
  stander(g, h, X, col, K); fill(g, box(X - 88, y - 10, 124, 9, 3), '#d2562a', '#7c2d12', 2.5); if (!small(g)) tx(g, '키를 재 보세요', 98, 146, 17, '#7c2d12');
  STD.forEach(([n, , D, C], i) => { const x = 470 + (i % 2) * 122, yb = 276 + Math.floor(i / 2) * 134, on = s.no === n, k = .92; fill(g, box(x - 52, yb - 92, 108, 112, 12), on ? '#fff1e6' : 'rgba(255,255,255,.75)', on ? '#d2562a' : '#a9b3b0', on ? 5 : 2.5); const w = '#c98f55', e = '#6d4418'; line(g, [[x - 34, yb], [x - 34, yb - C * k]], '#56636f', 4); line(g, [[x - 14, yb], [x - 14, yb - C * k]], '#56636f', 4); line(g, [[x - 38, yb - C * k], [x - 40, yb - C * k - 26]], w, 5); fill(g, box(x - 40, yb - C * k - 3, 32, 6, 2), w, e, 1.5); line(g, [[x + 4, yb], [x + 4, yb - D * k]], '#56636f', 4); line(g, [[x + 42, yb], [x + 42, yb - D * k]], '#56636f', 4); fill(g, box(x - 2, yb - D * k - 3, 50, 6, 2), w, e, 1.5); pill(g, `${n}호`, x + 28, yb - 82, on ? '#d2562a' : '#56636f', 15); });
  tx(g, '표준 호수표가 돌아왔어요', 365, 78, small(g) ? 18 : 19, '#eaf5ee');
}
const auto = (g, x, y, c) => { fill(g, box(x - 24, y - 44, 48, 88, 13), c, '#22333f', 3); fill(g, box(x - 18, y - 22, 36, 20, 5), '#cfe6f3', '#22333f', 2); fill(g, box(x - 17, y + 22, 34, 11, 4), '#cfe6f3', '#22333f', 2); for (const q of [-15, 15]) dot(g, x + q, y - 41, 4.5, '#ffe9a0'); };
function ped(g, x, y, on, n) { line(g, [[x, y + 48], [x, y + 92]], '#56636f', 8); fill(g, box(x - 31, y - 52, 62, 102, 10), '#23292c', '#0f1315', 3); dot(g, x, y - 25, 19, on ? '#4b2323' : '#ff4a3d'); dot(g, x, y + 21, 19, on ? '#2fdc6d' : '#1e3b29'); if (n != null) { fill(g, box(x - 31, y - 96, 62, 40, 8), '#23292c', '#0f1315', 3); tx(g, n, x, y - 75, 28, on ? '#7df0a4' : '#ff8a80'); } }
function drawCross(g, s, T) {
  g.fillStyle = '#b9d3a4'; g.fillRect(-600, -200, 1900, 900); const L = s.len[s.j], v = speed(s), px = Math.min(24, 452 / L), w = L * px, x0 = 350 - w / 2, go = s.go, need = secs(s), t = go ? go.clock : 0, on = go && t < s.sec, school = s.j === 2; g.fillStyle = '#d9d3c5'; g.fillRect(x0 - 104, -200, w + 208, 900); g.fillStyle = '#5b6469'; g.fillRect(x0, -200, w, 900); line(g, [[350, -200], [350, 158]], '#ffd23c', 5); line(g, [[350, 340], [350, 700]], '#ffd23c', 5);
  if (school) { g.fillStyle = 'rgba(214,74,50,.55)'; g.fillRect(x0, 340, w, 400); g.fillRect(x0, -200, w, 358); } g.fillStyle = '#f7f7f2'; for (let x = x0 + 10; x < x0 + w - 12; x += 30) g.fillRect(x, 172, 17, 154); for (const y of [348, 150]) line(g, y > 200 ? [[352, y], [x0 + w, y]] : [[x0, y], [348, y]], '#f7f7f2', 6);
  const C = ['#4b86c9', '#d99a12', '#e8e8e4', '#4f9a6b'], q = go && on ? clamp(1 + Math.floor((t - need + 2) / 2), 1, 4) : 2, lanes = w > 300 ? [x0 + w * .64, x0 + w * .87] : [x0 + w * .76]; lanes.forEach((lx, a) => { for (let n = 0; n < q - a; n++) auto(g, lx, 400 + n * 98 - (go && go.ok && !on ? Math.min(1, (t - s.sec) / 4) * 560 : 0), C[(n + a * 2) % 4]); });
  ped(g, x0 - 58, 104, !!on, go ? Math.max(0, Math.ceil(s.sec - t)) : s.sec); if (school) { const X = x0 + w + 52; fill(g, poly([[X, 26], [X + 42, 98], [X - 42, 98]]), '#ffc72c', '#22302e', 5); for (const [q, z] of [[-10, 1], [11, .8]]) { dot(g, X + q, 92 - 34 * z, 5 * z, INK); line(g, [[X + q, 92 - 24 * z], [X + q, 92 - 13 * z]], INK, 8 * z); line(g, [[X + q - 3, 80], [X + q - 4, 90]], INK, 4 * z); line(g, [[X + q + 3, 80], [X + q + 4, 90]], INK, 4 * z); } if (!small(g)) pill(g, '어린이 보호 구역', X + 40, 124, '#7c2d12', 14); }
  /* 사람들. 마지막 사람은 7초에 발을 들여놓는다 */
  const P = [[1, 1.35, '#ef5b7b', .92], [4, 1.12, '#4b86c9', .84], [STEP, 1, '#a98ac9', .78]]; let last = 0; P.forEach(([a, k, c, z], i) => { const sp = v * k, d = clamp((t - a) * sp, 0, L + 3), stop = go && !on && d > 0 && d < L, D = stop ? clamp((s.sec - a) * sp, 0, L) : go && !on && d <= 0 ? 0 : d; if (i === 2) last = D; dummy(g, x0 - (go && t > a ? 0 : 34) + D * px + (D > L ? i * 14 : -i * 6), 238 + i * 38, z, { c, t: go && !stop && d > 0 && d < L + 2.5 ? T : 0 }); if (stop && i === 2) { note(g, '아직 다 못 건넜어요', x0 + D * px, 150, '#b91c1c', 20); } });
  if (!go) { line(g, [[x0 + 3, 124], [x0 + w - 3, 124]], '#fff', 4); for (const x of [x0 + 3, x0 + w - 3]) line(g, [[x, 113], [x, 135]], '#fff', 4); pill(g, `${L}m`, 350, 124, '#33413f', 23); if (!small(g)) pill(g, school ? '1초에 0.8m씩 걸어요' : '1초에 1m씩 걸어요', 350, 76, '#33413f', 17); } else { if (go.ok && t > s.sec) note(g, '모두 건넜어요!', 350, 134, '#15803d', 21); if (!go.ok && !go.less && t > need + 3) note(g, '차가 너무 오래 기다려요', 350, 134, '#b91c1c', 20); void last; }
}
/* 옆에서 본 자동차(바퀴 바닥 y) */
const ride = (g, x, y, c, T, o = 0) => { g.save(); g.translate(x, y - Math.abs(Math.sin(T * 12)) * 2); g.rotate(o); fill(g, P2(p => { p.moveTo(-74, -14); p.lineTo(-74, -42); p.quadraticCurveTo(-70, -50, -52, -52); p.lineTo(-34, -84); p.lineTo(30, -84); p.lineTo(54, -52); p.quadraticCurveTo(76, -48, 76, -34); p.lineTo(76, -14); p.closePath(); }), c, '#22333f', 3.5); fill(g, poly([[-42, -54], [-28, -76], [-3, -76], [-3, -54]]), '#d8eefb', '#22333f', 2.5); fill(g, poly([[5, -54], [5, -76], [26, -76], [43, -54]]), '#d8eefb', '#22333f', 2.5); for (const q of [-42, 42]) { dot(g, q, -13, 16, '#22302e'); dot(g, q, -13, 7, '#c9d2d6'); } g.restore(); };
function signal(g, x, on, off, lit) { line(g, [[x, 392], [x, 150]], '#56636f', 10); line(g, [[x, 158], [x - 70, 158]], '#56636f', 8); fill(g, box(x - 176, 108, 128, 62, 14), '#23292c', '#0f1315', 3.5); [off, on].forEach((c, i) => { const p = x - 144 + i * 64, l = lit === c; if (l) { g.globalAlpha = .35; dot(g, p, 139, 36, HUE[c]); g.globalAlpha = 1; } dot(g, p, 139, 22, l ? HUE[c] : '#454d51'); }); pill(g, lit, x - 112, 192, '#fff', 18, INK); }
function drawDrive(g, s, T) {
  const n = Math.min(s.k, s.list.length - 1), w = Math.floor(n / EACH), [name, gc, rc] = TOWN[w], std = w === 2, x = s.x; g.save(); g.translate(-(x * .25) % 72, 0); sky(g, 'now', T, 348); g.restore(); for (let i = -1; i < 7; i++) { const q = i * 150 - (x * .7) % 150; dot(g, q, 338, 25, '#5aa469'); line(g, [[q, 356], [q, 372]], '#7a5a36', 7); dot(g, q - 7, 330, 14, '#7cc189'); }
  g.fillStyle = '#c9c2b2'; g.fillRect(-600, 364, 1900, 30); g.fillStyle = '#5b6469'; g.fillRect(-600, 392, 1900, 400); for (let i = -1; i < 9; i++) g.fillStyle = '#f7f7f2', g.fillRect(i * 110 - x % 110, 448, 60, 7); const r = s.res;
  if (s.on && s.ph === 'run' && !s.go) { const at = r ? 0 : (AP - s.p) * 190, px = 420 + at - (r && !r.stop ? r.t * 190 : r && r.t > .8 ? (r.t - .8) * 190 : 0), lit = s.list[s.k] ? gc : rc; g.fillStyle = '#f7f7f2'; g.fillRect(px - 96, 394, 12, 46); const sw = !std && s.k % 2; signal(g, px + 80, sw ? rc : gc, sw ? gc : rc, lit); if (r && !r.stop && !r.green) { ride(g, 392 + Math.min(1, r.t * 3) * 0, 432, '#d99a12', 0, r.t > .2 ? .12 : 0); } }
  if (r && r.stop && r.green) ride(g, 44, 432, '#4f9a6b', T); const bump = r && !r.ok && !r.stop && r.t > .15; ride(g, 236 - (bump ? Math.sin(Math.min(1, r.t * 2) * Math.PI) * 18 : 0), 432, '#d9534a', s.on && !(r && r.stop && r.t < .8) && !bump && !s.go ? T : 0);
  if (r && r.t < 1.1) { if (r.ok) note(g, r.stop ? '잘 멈췄어요' : '잘 지나갔어요', 236, 326, '#15803d', 20); else note(g, r.stop ? '빵빵! 가도 되는 불이었어요' : '쿵! 멈추는 불이었어요', 250, 326, '#b91c1c', 20); if (bump) puff(g, 320, 402, (r.t - .15) / .8, 9, '230,200,120'); }
  if (s.on && s.ph === 'run' && !r && !s.go) { btn(g, '멈춰요', 190, 472, 250, s.pick === 'stop', '#33413f'); btn(g, '가요', 510, 472, 250, s.pick === 'go', '#d2562a'); }
  if (s.on && s.ph === 'card' && !s.go) { fill(g, box(150, 74, 400, 176, 18), '#fff', '#33413f', 4); tx(g, name, 350, 106, 24, std ? '#15803d' : INK); [[gc, '가요', 254], [rc, '멈춰요', 446]].forEach(([c, t, q]) => { dot(g, q, 162, 28, HUE[c]); tx(g, `${c} = ${t}`, q, 214, 21, INK); }); if (!std) goblin(g, 622, 360, .92, T, { up: 1 }); }
  if (!s.on) { fill(g, box(162, 90, 376, 104, 18), 'rgba(255,255,255,.95)', '#33413f', 4); tx(g, '마을마다 신호등 뜻이 달라요', 350, 126, 22, INK); tx(g, '들어갈 때 잘 외워 두세요', 350, 162, 18, '#56636f'); goblin(g, 606, 392, 1.05, T, { up: 1 }); }
  if (s.go) { note(g, '도착!', 350, 110, '#15803d', 26); spark(g, 350, 110, s.go.t / .9); dummy(g, 430, 430, .9, { t: T, c: '#4b86c9' }); dummy(g, 500, 430, .9, { t: T, c: '#4f9a6b' }); }
}
export function draw(g, s, T) { [drawDesk, drawCross, drawDrive][s.i](g, s, T); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
