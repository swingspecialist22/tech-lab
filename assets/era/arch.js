/* 시간 여행 건축가 ① 로마의 물길: 첫 판은 나무 틀 위에 돌을 쌓아 아치 만들기, 둘째 판은 물이 흐르게 다리 높이 맞추기, 셋째 판은 깊은 골짜기에 아치 겹쳐 쌓기 */
import { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, shuffle, pickOne, choice, small, sky, crew, rock, wall, water, puff, spark, note, arrow, why } from './art.js';

export const NAMES = ['아치 쌓기', '물길 기울기', '깊은 골짜기'];
/* 첫 판: 아치 */
const CX = 350, CY = 306, R0 = 112, R1 = 172, N = 7, DA = Math.PI / N, PT = (a, r) => [CX + Math.cos(a) * r, CY - Math.sin(a) * r];
/* 둘째 판: 물길. 왼쪽 샘은 10칸, 오른쪽 물통은 2칸 높이 */
const X0 = 64, UX = 71.5, HY = h => 352 - h * 22, TOP = 10, END = 2;
/* 셋째 판: 골짜기 여섯 칸 */
const VX = 80, VW = 90, VY = 166, VH = 76, KIND = { one: '키 큰 아치', tier: '겹친 아치', wall: '꽉 찬 벽' };
const cost = (k, d) => (k === 'wall' ? 4 * d : k === 'one' && d > 1 ? d + 1 : 2 * d);
export function fresh(i) {
  const s = { i, t: 0, tries: 0, go: null, slips: 0 };
  if (!i) Object.assign(s, { st: Array(N).fill(null), kind: null, tilt: null, pop: null });
  if (i === 1) { s.L = shuffle([1, 1, 2, 2, 2]); s.x = [X0]; s.L.forEach(l => s.x.push(s.x[s.x.length - 1] + l * UX)); s.h = pickOne([[6, 9, 3, 7], [8, 4, 7, 3], [5, 8, 8, 1], [9, 5, 8, 6]]); s.sel = -1; s.bad = null; }
  if (i === 2) { [s.d, s.r] = pickOne([[[1, 2, 3, 3, 2, 1], 3], [[1, 2, 2, 3, 3, 1], 3], [[2, 3, 3, 2, 1, 1], 1], [[1, 1, 3, 3, 2, 2], 2]]); s.b = Array(6).fill(null); s.max = s.d.reduce((a, d) => a + 2 * d, 0) + 2; }
  return s;
}
const count = s => s.st.filter(Boolean).length, used = s => s.b.reduce((a, k, c) => a + (k ? cost(k, s.d[c]) : 0), 0), H = s => [TOP, ...s.h, END];
export const swipe = s => s.i === 1;
/* ---------- 누르기와 끌기 ---------- */
function put(s, left, api) {
  if (!s.kind) return api.tip('아래에서 쌓을 <b>돌</b>을 먼저 고르세요.'); const e = s.st.map((k, n) => (k ? -1 : n)).filter(n => n >= 0); if (!e.length) return;
  const n = left ? e[0] : e[e.length - 1]; s.st[n] = s.kind; s.pop = { n, t: 0 }; api.say('');
  const l = s.st.slice(0, 3).filter(Boolean).length, r = s.st.slice(4).filter(Boolean).length; if (Math.abs(l - r) > 2) { s.tilt = { q: l > r ? -1 : 1, t: 0 }; s.slips++; }
}
export function down(s, x, y, api) {
  if (s.go || s.tilt) return;
  if (!s.i) {
    if (y > 434) { const k = Math.abs(x - 235) < 108 ? 'w' : Math.abs(x - 465) < 108 ? 'b' : null; if (k) { s.kind = k; api.say(''); } return; }
    const r = Math.hypot(x - CX, y - CY), a = Math.atan2(CY - y, x - CX), n = Math.floor((Math.PI - a) / DA); if (s.kind && r > R0 - 6 && r < R1 + 12 && n >= 0 && n < N && s.st[n] && s.st[n] !== s.kind) { s.st[n] = s.kind; s.pop = { n, t: 0 }; return api.say(''); }
    return put(s, x < CX, api);
  }
  if (s.i === 1) { let b = -1; s.h.forEach((_, j) => { if (Math.abs(x - s.x[j + 1]) < 36 && (b < 0 || Math.abs(x - s.x[j + 1]) < Math.abs(x - s.x[b + 1]))) b = j; }); s.sel = b; s.drag = b >= 0; if (b >= 0) api.say(''); return; }
  const c = Math.floor((x - VX) / VW); if (c < 0 || c > 5 || y < VY - 40 || y > VY + s.d[c] * VH + 30) return;
  const o = s.d[c] > 1 ? ['one', 'tier', 'wall', null] : ['one', 'wall', null]; s.b[c] = o[(o.indexOf(s.b[c]) + 1) % o.length]; api.say('');
}
export function move(s, x, y) { if (s.i === 1 && s.drag && s.sel >= 0 && !s.go) { s.h[s.sel] = clamp(Math.round((352 - y) / 22), 1, 12); s.bad = null; } }
export const up = s => { s.drag = false; };
export function key(s, k, api) {
  if (s.go || s.tilt) return false;
  if (!s.i) { if (k === '1' || k === '2') { s.kind = k === '1' ? 'w' : 'b'; return true; } if (k === 'ArrowLeft' || k === 'ArrowRight') { put(s, k === 'ArrowLeft', api); return true; } }
  if (s.i === 1) { if (k === 'ArrowLeft' || k === 'ArrowRight') { s.sel = clamp(s.sel + (k === 'ArrowLeft' ? -1 : 1), 0, 3); return true; } if ((k === 'ArrowUp' || k === 'ArrowDown') && s.sel >= 0) { s.h[s.sel] = clamp(s.h[s.sel] + (k === 'ArrowUp' ? 1 : -1), 1, 12); s.bad = null; return true; } }
  return false;
}
export const act = { kind(s, k) { if (!s.go) s.kind = k; } };
/* ---------- 해 보기 ---------- */
export function run(s) {
  if (s.go || s.tilt) return; s.tries++; s.why = '';
  if (!s.i) s.go = { t: 0, ok: s.st.every(k => k === 'w'), gap: s.st.some(k => !k) };
  if (s.i === 1) { const h = H(s); let bad = null; for (let k = 0; k < 5 && !bad; k++) { const r = (h[k] - h[k + 1]) / s.L[k]; if (r <= 0 || r > 1.5) bad = { k, up: r <= 0, flat: r === 0 }; } s.go = { t: 0, bad, end: bad ? s.L.slice(0, bad.k).reduce((a, b) => a + b, 0) + (bad.up ? .12 : .5) * s.L[bad.k] : 8 }; s.bad = null; s.sel = -1; }
  if (s.i === 2) { const dam = s.b[s.r] === 'wall', thin = s.b.map((k, c) => k === 'one' && s.d[c] > 1); s.go = { t: 0, dam, thin, ok: !dam && !thin.some(Boolean) }; }
}
export function tick(s, dt, api) {
  s.t += dt; if (s.pop && (s.pop.t += dt * 4) > 1) s.pop = null;
  if (s.tilt && (s.tilt.t += dt) > 1.1) { const q = s.tilt.q, a = q < 0 ? [2, 1, 0] : [4, 5, 6]; a.filter(n => s.st[n]).slice(0, 2).forEach(n => { s.st[n] = null; }); s.tilt = null; api.tip('한쪽만 쌓으니 나무 틀이 기울었어요. <b>양쪽을 번갈아</b> 쌓으세요.'); api.view(); }
  const g = s.go; if (!g || g.done) return; g.t += dt;
  if (!s.i) {
    if (g.ok) { if (g.t > 3.4) { g.done = 1; api.finish(s.tries === 1 && !s.slips, '틀을 빼도 아치가 서 있어요!', '아치 다리가 섰어요!', ''); } return; }
    if (g.t > 2.5) { s.go = null; s.st = s.st.map(k => (k === 'w' ? k : null)); s.why = g.gap ? '빈틈이 있어 무너졌어요' : '네모난 돌이 빠졌어요'; api.tip(g.gap ? '아치에 <b>빈틈</b>이 있었어요. 한가운데까지 꽉 채워야 돌끼리 서로 기대요.' : '<b>네모난 돌</b>은 붙잡아 주는 것이 없어서 쏙 빠졌어요.'); api.view(); }
  } else if (s.i === 1) {
    const at = g.t * 2.7; if (at < g.end + (g.bad ? 4.6 : 2.6)) return;
    if (!g.bad) { g.done = 1; return api.finish(s.tries <= 2, '샘물이 마을까지 왔어요!', '', ''); }
    s.go = null; s.bad = g.bad; const n = ['첫째', '둘째', '셋째', '넷째', '다섯째'][g.bad.k]; s.why = `${n} 칸에서 물이 ${g.bad.up ? '멈췄어요' : '튀어 넘쳤어요'}`; api.tip(g.bad.up ? `${n} 칸에서 물이 멈췄어요. 물은 <b>낮은 쪽으로만</b> 흘러요.` : `${n} 칸이 너무 가팔라서 물이 튀어 넘쳤어요. <b>조금씩</b> 낮아지게 해 보세요.`); api.view();
  } else {
    if (g.ok) { if (g.t > 4) { g.done = 1; api.finish(s.tries <= 2, '', '골짜기를 건너 물이 도착했어요!', `아치를 겹쳐 쌓아 돌 ${used(s)}개로 골짜기를 건넜어요.`); } return; }
    if (g.t > 2.8) { s.go = null; if (g.dam) { s.b[s.r] = null; s.why = '벽이 강물을 막았어요'; api.tip('벽이 강을 막아 물이 넘쳤어요. 강물이 지나갈 <b>구멍</b>이 있어야 해요.'); } else { s.b = s.b.map((k, c) => (g.thin[c] ? null : k)); s.why = '키 큰 아치가 바람에 무너졌어요'; api.tip('<b>키만 큰 아치</b>는 바람에 휘청거리다 무너졌어요. 다리 중간을 잡아 줄 것이 필요해요.'); } api.view(); }
  }
}
export const chip = s => (!s.i ? (s.go ? '나무 틀 빼는 중' : `쌓은 돌 ${count(s)} / ${N}`) : s.i === 1 ? (s.go ? '물이 흘러가요' : '물길 높이 맞추기') : s.go ? (s.go.t < 1.6 ? '바람이 불어요' : '물이 흘러가요') : `돌 ${used(s)} / ${s.max}개`);
export function view(s, edit) {
  const b = !edit || !!s.go;
  if (!s.i) return { run: edit ? '나무 틀 빼기 ▶' : '', off: b || !count(s) || !!s.tilt, ctl: `<p class="md-l">쌓을 돌을 고르세요</p>${choice('kind', [['w', '비스듬한 돌'], ['b', '네모난 돌']], s.kind, b)}${why(s)}<p class="md-how">다리의 <b>왼쪽이나 오른쪽</b>을 누르면 아래부터 돌이 쌓여요. 쌓은 돌을 누르면 고른 돌로 바뀌어요.</p><p class="md-how">⭐ 한 번에 세우기</p>` };
  if (s.i === 1) return { run: edit ? '물 흘려 보내기 ▶' : '', off: b, ctl: `<p class="md-how">기둥 위의 <b>동그라미를 위아래로</b> 끌어 물길을 내세요. 숫자는 높이예요.</p><p class="md-how">샘물이 멈추거나 넘치지 않고 마을까지 가야 해요.</p>${why(s)}<p class="md-how">⭐ 두 번 안에 보내기</p>` };
  const u = used(s), no = u > s.max, all = s.b.every(Boolean);
  return { run: edit ? '물 흘려 보내기 ▶' : '', off: b || no || !all, ctl: `<div class="md-big">쓴 돌 <b${no ? ' class="se-no"' : ''}>${u}</b> / ${s.max}개</div><p class="md-how">칸을 누를 때마다 <b>키 큰 아치, 겹친 아치, 꽉 찬 벽</b>으로 바뀌어요. 바람에도 버티고 강물도 지나가야 해요.</p>${no ? `<ul class="tx-res"><li class="no">돌이 ${u - s.max}개 모자라요</li></ul>` : why(s)}<p class="md-how">⭐ 두 번 안에 건너기</p>` };
}
/* ---------- 그림 ---------- */
const wedge = i => { const a = Math.PI - i * DA, b = a - DA; return P2(p => { p.arc(CX, CY, R0, -a, -b); p.arc(CX, CY, R1, -b, -a, true); p.closePath(); }); };
const SQ = 2 * R0 * Math.tan(DA / 2), block = (g, k, c) => { const w = SQ / 2, h = (R1 - R0) / 2, t = R1 * Math.tan(DA / 2); rock(g, k === 'w' ? poly([[-w, h], [w, h], [t, -h], [-t, -h]]) : box(-w, -h, w * 2, h * 2, 3), c || (k === 'w' ? '#ead9b4' : '#d9d3c7'), k === 'w' ? '#8f7a56' : '#7f776a'); };
function stone(g, s, n) {
  const k = s.st[n], am = Math.PI - (n + .5) * DA, [x, y] = PT(am, (R0 + R1) / 2), go = s.go; let dx = 0, dy = 0, a = Math.PI / 2 - am;
  if (go && !go.ok) { const w = (k === 'b' ? .75 : 1) + (n % 3) * .06, q = Math.max(0, go.t - w); dy = Math.min(430 * q * q, 402 - y + (n % 2) * 8); dx = (n - 3) * Math.min(q, .6) * 26; a += Math.min(q, .7) * (n - 3) * .5; }
  if (s.tilt) { const e = ease(clamp(s.tilt.t / .7, 0, 1)); dx = s.tilt.q * e * 22; dy = e * (n < 3 === s.tilt.q < 0 ? 16 : -12); }
  const z = s.pop && s.pop.n === n ? 1 + .22 * Math.sin(s.pop.t * Math.PI) : 1; g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.scale(z, z); block(g, k); g.restore();
}
function form(g, s) {
  const go = s.go, d = go ? ease(clamp((go.t - .2) / .9, 0, 1)) * 74 : 0; g.save(); g.globalAlpha = 1 - d / 74; if (s.tilt) { g.translate(CX, CY); g.rotate(s.tilt.q * .1 * ease(clamp(s.tilt.t / .6, 0, 1))); g.translate(-CX, -CY); }
  for (const x of [-72, 0, 72]) line(g, [[CX + x, CY + d], [CX + x, 400]], '#a8743c', 12); fill(g, P2(p => { p.arc(CX, CY + d, R0 - 3, Math.PI, 0); p.closePath(); }), '#d8a566', '#8a5a28', 3.5); for (const x of [-60, 0, 60]) line(g, [[CX, CY - 8 + d], [CX + x, CY - Math.sqrt(98 * 98 - x * x) + d]], '#a8743c', 7); line(g, [[CX - R0, CY + d], [CX + R0, CY + d]], '#a8743c', 9); g.restore();
}
function drawArch(g, s, T) {
  sky(g, 'rome', T, 400); water(g, 252, 402, 196, 34, T); const lite = small(g), go = s.go;
  for (const x of [CX - R1 - 8, CX + R0 - 8]) wall(g, x, CY, R1 - R0 + 16, 100, '#e3d3ae', '#8f7a56', 26, 17); for (const q of [0, 1]) { wall(g, q ? CX + R1 + 8 : -600, CY - 4, 600 + CX - R1 - 8, 104, '#d8c79f', '#8f7a56', 34, 18); }
  form(g, s); g.setLineDash([7, 7]); for (let n = 0; n < N; n++) if (!s.st[n]) { g.strokeStyle = 'rgba(80,70,50,.55)'; g.lineWidth = 2.5; if (!go) g.stroke(wedge(n)); } g.setLineDash([]); for (let n = 0; n < N; n++) if (s.st[n]) stone(g, s, n);
  if (go && !go.ok && go.t > 1.3) puff(g, CX, 402, (go.t - 1.3) / 1.1);
  if (go && go.ok) { const u = clamp((go.t - 1.3) / 1.9, 0, 1), road = CY - R1; if (go.t > 1.1) { const k = clamp((go.t - 1.1) * 3, 0, 1); g.globalAlpha = k; fill(g, P2(p => { p.moveTo(-600, CY - 4); p.lineTo(CX - R1 - 8, CY - 4); p.quadraticCurveTo(CX - 120, road - 16, CX, road - 14); p.quadraticCurveTo(CX + 120, road - 16, CX + R1 + 8, CY - 4); p.lineTo(1300, CY - 4); p.lineTo(1300, CY + 12); p.lineTo(CX + R1, CY + 10); p.arc(CX, CY, R1, 0, Math.PI, true); p.lineTo(-600, CY + 12); p.closePath(); }), '#cdb98a', '#8f7a56', 2.5); g.globalAlpha = 1; } const x = mix(90, 610, u), k = 1 - Math.abs(x - CX) / (R1 + 8), y = CY - 6 - (k > 0 ? Math.sin(Math.min(1, k * 1.25) * Math.PI / 2) * (R1 + 8) : 0); crew(g, x, y, .8, 'rome', { t: T }); spark(g, CX, road, (go.t - 2.2) / .8); }
  else { crew(g, 74, CY - 4, .86, 'rome', { t: s.tilt ? T : 0 }); crew(g, 626, CY - 4, .86, 'rome', { t: s.tilt ? T : 0, c: '#c98a3a' }); }
  if (go) return; [['w', 235, '비스듬한 돌'], ['b', 465, '네모난 돌']].forEach(([k, x, t]) => { const on = s.kind === k; fill(g, box(x - 104, 440, 208, 58, 12), on ? '#fff3e6' : 'rgba(255,255,255,.88)', on ? '#d2562a' : '#b8ab8c', on ? 4.5 : 2.5); g.save(); g.translate(x - 66, 469); g.scale(.72, .72); block(g, k); g.restore(); tx(g, lite ? t.slice(0, -2) : t, x + 28, 470, 20); });
}
function spring(g, T) { fill(g, P2(p => { p.moveTo(-600, 420); p.lineTo(-600, 40); p.quadraticCurveTo(-60, 60, 10, HY(TOP) - 4); p.lineTo(X0, HY(TOP) - 2); p.lineTo(X0 + 4, 420); p.closePath(); }), '#a9b58a', '#6f7f56', 3); fill(g, P2(p => p.ellipse(28, HY(TOP) + 4, 30, 10, 0, 0, TAU)), '#5db7e4', '#2f7fae', 2.5); for (let i = 0; i < 3; i++) dot(g, 22 + i * 8, HY(TOP) - 4 - Math.abs(Math.sin(T * 4 + i)) * 9, 3, '#8fd3f0'); }
function town(g, T, k) { const x = X0 + 8 * UX, y = HY(END); fill(g, box(x, 420 - (420 - y), 260, 420 - y, 0), '#d6c79a', '#8f7a56', 2.5); fill(g, box(x + 6, y - 26, 50, 28, 4), '#e9dcc0', '#8f7a56', 3); if (k > 0) fill(g, box(x + 9, y - 24 + 22 * (1 - k), 44, 24 * k, 2), '#5db7e4'); if (k >= 1) for (let i = 0; i < 5; i++) { const q = (T * 1.4 + i / 5) % 1; dot(g, x + 31 + Math.sin(i * 2) * 26 * q, y - 28 - Math.sin(q * Math.PI) * 38, 4, '#8fd3f0'); } }
const under = (g, xa, ya, xb, yb) => { const m = (xa + xb) / 2, w = xb - xa, r = Math.min(w * .5, 60), lo = Math.max(ya, yb) + 20; rock(g, P2(p => { p.moveTo(xa, ya); p.lineTo(xb, yb); p.lineTo(xb, lo + r); p.quadraticCurveTo(xb - 4, lo + 2, m, lo); p.quadraticCurveTo(xa + 4, lo + 2, xa, lo + r); p.closePath(); }), '#e3d3ae', '#8f7a56', 2.2); };
function drawFlow(g, s, T) {
  sky(g, 'rome', T, 400); const h = H(s), y = h.map(HY), go = s.go, at = go ? Math.min(go.t * 2.7, go.end) : 0, past = go ? go.t * 2.7 - go.end : 0; spring(g, T); town(g, T, go && !go.bad ? clamp(past / 1.3, 0, 1) : 0);
  for (let k = 0; k < 5; k++) under(g, s.x[k], y[k], s.x[k + 1], y[k + 1]); for (let j = 1; j < 5; j++) wall(g, s.x[j] - 14, y[j], 28, 402 - y[j], '#ddcda6', '#8f7a56', 20, 14);
  for (let k = 0; k < 5; k++) line(g, [[s.x[k], y[k]], [s.x[k + 1], y[k + 1]]], '#8f7a56', 15), line(g, [[s.x[k], y[k]], [s.x[k + 1], y[k + 1]]], '#f1e6cb', 10);
  if (go) { let a = 0; const P = [[s.x[0], y[0]]]; for (let k = 0; k < 5 && a < at; k++) { const f = Math.min(1, (at - a) / s.L[k]); P.push([mix(s.x[k], s.x[k + 1], f), mix(y[k], y[k + 1], f)]); a += s.L[k]; } line(g, P.map(([a, b]) => [a, b - 4]), '#3f9fd8', 9); const [ex, ey] = P[P.length - 1]; if (go.bad && past > 0) { if (go.bad.up) { fill(g, P2(p => p.ellipse(s.x[go.bad.k], y[go.bad.k] - 9, 34, 13, 0, 0, TAU)), '#3f9fd8'); for (let i = 0; i < 6; i++) { const q = (T * 1.3 + i / 6) % 1; dot(g, s.x[go.bad.k] - 20 + i * 8, y[go.bad.k] + q * (390 - y[go.bad.k]), 5 * (1 - q * .4), '#5db7e4'); } } else for (let i = 0; i < 16; i++) { const q = (T * 1.5 + i / 16) % 1, a = -.4 - i % 5 * .28; dot(g, ex + Math.cos(a) * q * 90, ey - 8 + Math.sin(a) * q * 80 + q * q * 130, 5, '#5db7e4'); } note(g, go.bad.up ? '물이 멈췄어요' : '물이 튀어 넘쳐요', clamp(ex, 110, 590), Math.max(70, ey - 58)); } else dot(g, ex, ey - 4, 7, '#8fd3f0'); if (!go.bad && past > .4) { crew(g, 560, 402, .72, 'rome', { t: T }); crew(g, 610, 402, .62, 'rome', { t: T + 1, c: '#c98a3a' }); } }
  if (s.bad) { const k = s.bad.k; line(g, [[s.x[k], y[k] - 1], [s.x[k + 1], y[k + 1] - 1]], '#dc2626', 5); }
  h.forEach((n, j) => { const e = !j || j === 5, x = !j ? 28 : j === 5 ? s.x[5] + 31 : s.x[j], Y = !j ? y[0] - 34 : j === 5 ? y[5] - 46 : y[j] - 2; if (go && !e) return; if (e) return pill(g, `${n}`, x, Y, j ? '#2f7fae' : '#4f7d3f', 19, '#fff', 1); const on = s.sel === j - 1; dot(g, x, Y, on ? 24 : 21, '#fff'); dot(g, x, Y, on ? 21 : 18, on ? '#d2562a' : '#e07a3f'); tx(g, n, x, Y + 1, 18, '#fff'); if (!s.drag) for (const q of [-1, 1]) fill(g, poly([[x - 7, Y + q * 27], [x + 7, Y + q * 27], [x, Y + q * 36]]), '#d2562a'); });
  if (!go) { crew(g, 300, 470, .84, 'rome'); crew(g, 372, 474, .84, 'rome', { c: '#c98a3a' }); }
}
const holed = (x, y, w, h, leg) => P2(p => { const r = (w - leg * 2) / 2, sp = y + Math.min(h - 6, r + 13); p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); p.lineTo(x + w - leg, y + h); p.lineTo(x + w - leg, sp); p.arc(x + w / 2, sp, r, 0, Math.PI, true); p.lineTo(x + leg, y + h); p.lineTo(x, y + h); p.closePath(); });
function drawGap(g, s, T) {
  sky(g, 'rome', T, 284); const go = s.go, X = c => VX + c * VW, D = c => (c < 0 || c > 5 ? 0 : s.d[c]), gy = c => VY + D(c) * VH, lite = small(g), flow = go && go.ok ? clamp((go.t - 1.7) / 1.7, 0, 1) : 0;
  const flood = go && go.dam ? clamp((go.t - .3) / 1.8, 0, 1) * 92 : 0; fill(g, P2(p => { p.moveTo(-600, 700); p.lineTo(-600, VY - 2); p.lineTo(X(0) - 4, VY - 2); for (let c = 0; c < 6; c++) { p.lineTo(X(c) - 2, gy(c)); p.lineTo(X(c) + VW + 2, gy(c)); } p.lineTo(X(6) + 4, VY - 2); p.lineTo(1300, VY - 2); p.lineTo(1300, 700); p.closePath(); }), '#b9b36c', '#7f7a42', 4);
  if (flood) { const lo = Math.max(...s.d), y = VY + lo * VH - flood; g.save(); g.beginPath(); for (let c = 0; c < 6; c++) g.rect(X(c), VY - 60, VW, D(c) * VH + 60); g.clip(); fill(g, box(X(0), y, VW * 6, flood + 4, 0), 'rgba(63,159,216,.75)'); g.restore(); }
  for (let c = 0; c < 6; c++) { const k = s.b[c], d = s.d[c], h = d * VH; g.save();
    if (go && go.thin[c] && !go.dam) { const w = Math.min(go.t / 1.3, 1); if (go.t < 1.4) { g.translate(X(c), gy(c)); g.transform(1, 0, Math.sin(go.t * 15) * .1 * w, 1, 0, 0); g.translate(-X(c), -gy(c)); } else { const f = clamp((go.t - 1.4) / .7, 0, 1); g.translate(X(c) + VW, gy(c)); g.rotate(f * f * 1.2); g.globalAlpha = 1 - f * f; g.translate(-X(c) - VW, -gy(c)); } }
    if (!k) { g.setLineDash([8, 8]); fill(g, box(X(c) + 5, VY + 4, VW - 10, h - 8, 8), 'rgba(255,255,255,.4)', 'rgba(80,70,40,.6)', 2.5); g.setLineDash([]); tx(g, '+', X(c) + VW / 2, VY + h / 2, 36, '#7a6a3a'); }
    if (k === 'wall') wall(g, X(c), VY, VW, h, '#dccba2', '#8f7a56', 28, 16); if (k === 'one') rock(g, holed(X(c), VY, VW, h, d > 1 ? 9 : 13), '#efe2c3'); if (k === 'tier') for (let l = 0; l < d; l++) rock(g, holed(X(c), VY + l * VH, VW, VH, 13), l % 2 ? '#e3d3ae' : '#ecdfbf'); g.restore();
    if (c === s.r) { water(g, X(c) + 2, gy(c) - 13, VW - 4, 20, T); if (k !== 'wall' && !go) arrow(g, X(c) + 24, gy(c) + 24, X(c) + 66, gy(c) + 24, '#2f7fae', 5); } }
  rock(g, box(-600, VY - 14, 600 + X(0), 15, 0), '#f1e6cb'); rock(g, box(X(6), VY - 14, 600, 15, 0), '#f1e6cb'); s.b.forEach((k, c) => { if (k && !(go && go.thin[c] && go.t > 1.4)) rock(g, box(X(c), VY - 14, VW, 15, 0), '#f1e6cb'); });
  if (flow) line(g, [[-600, VY - 13], [mix(20, 720, flow), VY - 13]], '#3f9fd8', 9); if (go && go.t < 1.6 && !go.dam) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { const x = ((i * 170 + go.t * 700) % 900) - 120, y = 184 + i * 34; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y - 12, x + 82, y); g.stroke(); } }
  if (go && go.dam && go.t > .8) note(g, '강물이 막혔어요', X(s.r) + 45, gy(s.r) + 44); if (go && !go.dam && !go.ok && go.t > .5) note(g, '휘청휘청', X(go.thin.findIndex(Boolean)) + 45, 84);
  crew(g, 40, VY - 14, .72, 'rome', { t: flow >= 1 ? T : 0 }); if (flow >= 1) crew(g, 660, VY - 14, .72, 'rome', { t: T, c: '#c98a3a' }); if (!go) s.b.forEach((k, c) => { if (k && !lite) pill(g, `돌 ${cost(k, s.d[c])}`, X(c) + VW / 2, gy(c) + (c === s.r ? 46 : 20), '#7a6a3a', 15, '#fff', 1); });
}
export function draw(g, s, T) { [drawArch, drawFlow, drawGap][s.i](g, s, T); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
