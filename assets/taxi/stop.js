/* 자율주행 택시 ③ 부드럽게 멈추기: 언제(깃발) 얼마나 세게(세 단계) 브레이크를 밟을지 정해, 손님의 케이크를 지키며 정지선 앞에 선다.
   10px = 1m. 시속 40km에서 살살 22m, 보통 12m, 세게 6m(마른 길). 비·눈에는 더 멀리 가고, 세게 밟으면 미끄러진다. 값은 알기 쉽게 줄인 것 */
import { TAU, clamp, tx, pill, P2, box, line, dot, fill, INK, small, rain, snow, lamp } from './art.js';

export const NAMES = ['마른 길', '빗길', '눈길'];
const STR = [['1', '살살'], ['2', '보통'], ['3', '세게']], WORD = { 1: '살살', 2: '보통', 3: '세게' };
/* d: 멈추는 데 걸리는 거리(px), slip: 미끄러지는 세기 */
const WAY = [{ d: { 1: 220, 2: 120, 3: 60 }, slip: 9, goal: '마른 길이에요' }, { d: { 1: 310, 2: 170, 3: 270 }, slip: 3, goal: '비가 와서 길이 젖었어요' }, { d: { 1: 430, 2: 400, 3: 470 }, slip: 2, goal: '눈이 와서 길이 미끄러워요' }];
const LINE = 612, X0 = 104, V = 240, GY = 408, ZONE = 30, m = px => Math.round(px / 10);

export const fresh = i => ({ i, flag: 380, str: null, play: null, last: null, log: [], end: null, t: 0 });
export const swipe = s => !s.play;
const place = (s, x) => { s.flag = clamp(Math.round((x - LINE) / 10) * 10 + LINE, X0 + 28, LINE - 32); s.end = null; };
export function down(s, x) { if (!s.play) place(s, x); }
export function move(s, x) { if (!s.play) place(s, x); }
export const up = () => {};
export function key(s, k) { if (s.play || !/^Arrow(Left|Right)$/.test(k)) return false; place(s, s.flag + (k === 'ArrowLeft' ? -10 : 10)); return true; }
const begin = (s, f, st, re) => { const w = WAY[s.i], slip = st >= w.slip; return { f, st, re, slip, d: w.d[st], a: V * V / (2 * w.d[st]), x: X0, v: V, tilt: 0, spin: 0, fall: 0, drop: !!(st === 3 || slip), t: 0, wait: 0 }; };
export const act = { str(s, v) { if (!s.play) { s.str = +v; s.end = null; } }, nudge(s, v) { if (!s.play) place(s, s.flag + v * 10); } };
export const run = s => { s.end = null; s.play = begin(s, s.flag, s.str); s.last = [s.flag, s.str]; };
export const again = s => !!(s.last && !s.play), replay = s => { s.end = null; s.play = begin(s, ...s.last, 1); };
export function tick(s, dt, api) {
  s.t += dt; const p = s.play; if (!p) return; p.t += dt; const brake = p.x >= p.f;
  if (brake && p.v > 0) { const q = Math.min(dt, p.v / p.a); p.x += p.v * q - p.a * q * q / 2; p.v = Math.max(0, p.v - p.a * dt); } else if (!brake) { const n = p.x + V * dt; if (n >= p.f) { p.x = p.f; } else p.x = n; }
  const on = brake && p.v > 0; p.tilt += ((on ? [0, .1, .2, .7][p.st] : 0) - p.tilt) * Math.min(1, dt * 9); if (on && p.slip) p.spin = Math.sin(p.t * 13) * .05; else p.spin *= .85; if (p.drop && brake) p.fall = Math.min(1, p.fall + dt * 2.2);
  if (p.v > 0) return; p.wait += dt; if (p.wait < .7) return;
  const gap = LINE - Math.round((p.f + p.d) / 10) * 10, ok = gap >= 0 && gap <= ZONE && !p.drop; s.play = null; s.end = { x: p.x, fall: p.fall, ok, gap, drop: p.drop, slip: p.slip }; if (p.re) return;
  s.log.push({ f: p.f, st: p.st, gap, drop: p.drop, slip: p.slip, ok });
  if (ok) { const n = s.log.length; return api.finish(n <= 3, ['케이크도 그대로, 정지선에 딱 섰어요!', '빗길에서도 부드럽게 멈췄어요!'][s.i], '눈길에서도 부드럽게 멈췄어요!', `눈길에서는 정지선 ${m(LINE - p.f)}m 앞에서 ${WORD[p.st]} 밟았어요.`); }
  api.tip(p.slip ? '바퀴가 <b>미끄러졌어요</b>. 길이 미끄러울 때는 어떻게 밟아야 할까요?' : p.drop ? '너무 <b>세게</b> 밟아서 케이크가 엎어졌어요.' : gap < 0 ? `정지선을 <b>${m(-gap)}m</b> 지나쳤어요. 깃발을 옮겨 보세요.` : `정지선까지 <b>${m(gap)}m</b>나 남았어요. 깃발을 옮겨 보세요.`); api.view();
}
export const chip = s => (s.play ? (s.play.x >= s.play.f ? '멈추는 중' : '시속 40km') : WAY[s.i].goal);
const out = l => (l.slip ? '미끄러짐' : l.drop ? '케이크 엎음' : l.gap < 0 ? `${m(-l.gap)}m 지나침` : l.gap > ZONE ? `${m(l.gap)}m 모자람` : '성공');
export function view(s, edit) {
  const off = !!s.play || !edit;
  return { run: edit ? '달려 보기 ▶' : '', off: off || !s.str, ctl: `<p class="md-l">어디서 밟기 시작할까요?</p><div class="tx-pos"><button data-do="nudge -1"${off ? ' disabled' : ''} aria-label="1미터 뒤로">◀</button><span>정지선 <b>${m(LINE - s.flag)}m</b> 앞</span><button data-do="nudge 1"${off ? ' disabled' : ''} aria-label="1미터 앞으로">▶</button></div><p class="md-l">얼마나 세게 밟을까요?</p><div class="md-opt">${STR.map(([k, n]) => `<button data-do="str ${k}" class="${s.str === +k ? 'on' : ''}"${off ? ' disabled' : ''}>${n}</button>`).join('')}</div>` + (s.log.length ? `<table class="md-log"><tr><th>깃발</th><th>세기</th><th>결과</th></tr>${s.log.slice(-3).map(l => `<tr><td>${m(LINE - l.f)}m 앞</td><td>${WORD[l.st]}</td><td class="${l.ok ? 'ok' : 'no'}">${out(l)}</td></tr>`).join('')}</table>` : '') + '<p class="md-how">판에서 <b>깃발</b>을 끌어도 돼요. ⭐ 세 번 안에 성공하기</p>' };
}

/* ---------- 그림: 옆에서 본 길 ---------- */
const SKY = [['#a9d8f2', '#eaf6f8'], ['#8397a5', '#c3ced4'], ['#b7c6d3', '#eef3f6']], GR = ['#a9cf96', '#86ab82', '#f3f7f9'], RD = ['#5f686d', '#45525c', '#dbe4ea'];
function house(g, x, h, c) { fill(g, box(x, 300 - h, 78, h + 10, 4), c, 'rgba(51,65,63,.35)', 2); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 2; i++) for (let j = 0; j < Math.floor(h / 40); j++) g.fillRect(x + 14 + i * 30, 314 - h + j * 40, 18, 20); }
function cake(g, x, y, k = 1) { g.save(); g.translate(x, y); g.scale(k, k); fill(g, box(-23, -4, 46, 6, 3), '#fff', '#64748b', 2); fill(g, box(-18, -20, 36, 16, 3), '#ffd9b0', '#b26a35', 2); fill(g, P2(p => { p.moveTo(-19, -14); p.lineTo(-19, -24); p.lineTo(19, -24); p.lineTo(19, -14); p.quadraticCurveTo(12, -8, 8, -14); p.quadraticCurveTo(2, -7, -3, -14); p.quadraticCurveTo(-10, -7, -13, -14); p.closePath(); }), '#ff9ab5', '#c14d70', 2); dot(g, 0, -28, 5, '#e11d48'); g.restore(); }
/* 옆모습 택시. 앞 범퍼 끝이 x, 바퀴 바닥이 y. 손님 자리는 뒤쪽 */
function side(g, x, y, o = {}) {
  const c = '#f08a24', d = '#8a4308'; g.save(); g.translate(x - 122, y); g.rotate((o.spin || 0) + (o.tilt || 0) * .06); g.fillStyle = 'rgba(20,30,30,.2)'; g.beginPath(); g.ellipse(0, 0, 124, 9, 0, 0, TAU); g.fill();
  fill(g, P2(p => { p.moveTo(-120, -28); p.lineTo(-120, -66); p.quadraticCurveTo(-118, -76, -106, -78); p.lineTo(-92, -134); p.quadraticCurveTo(-88, -146, -74, -146); p.lineTo(28, -146); p.quadraticCurveTo(42, -146, 50, -136); p.lineTo(80, -82); p.quadraticCurveTo(122, -76, 122, -54); p.lineTo(122, -30); p.quadraticCurveTo(122, -20, 112, -20); p.lineTo(-110, -20); p.quadraticCurveTo(-120, -20, -120, -28); p.closePath(); }), c, d, 3.5);
  const win = P2(p => { p.moveTo(-94, -80); p.lineTo(-81, -129); p.quadraticCurveTo(-79, -136, -71, -136); p.lineTo(10, -136); p.lineTo(10, -80); p.closePath(); }); fill(g, win, '#d8f0f7', d, 2.5); fill(g, P2(p => { p.moveTo(20, -80); p.lineTo(20, -136); p.lineTo(32, -136); p.quadraticCurveTo(38, -135, 42, -129); p.lineTo(68, -80); p.closePath(); }), '#bfe3ee', d, 2.5);
  /* 손님과 케이크 */
  g.save(); g.clip(win); const t = o.tilt || 0, f = o.fall || 0; fill(g, box(-90, -112, 18, 44, 7), '#7c5a43'); g.save(); g.translate(-52, -72); g.rotate(t * .55); fill(g, box(-19, -30, 38, 40, 14), '#ef5b7b', '#9d2743', 2.5); dot(g, 0, -40, 17, '#ef5b7b'); g.strokeStyle = '#9d2743'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, -40, 17, 0, TAU); g.stroke(); dot(g, 2, -42, 2.6, '#3a1420'); dot(g, 11, -42, 2.6, '#3a1420'); g.strokeStyle = '#3a1420'; g.lineWidth = 2; g.beginPath(); if (f > .3) g.arc(7, -31, 4, 0, TAU); else g.arc(7, -36, 5, .3, Math.PI - .3); g.stroke(); line(g, [[4, -14], [26, -10]], '#9d2743', 11); line(g, [[4, -14], [26, -10]], '#ef5b7b', 7); g.restore();
  if (f < .55) { g.save(); g.translate(-14 + f * 20, -80 - Math.sin(f / .55 * Math.PI) * 10); g.rotate(t * 1.1 + f * 1.6); cake(g, 0, 0, .95); g.restore(); } else { fill(g, P2(p => { p.moveTo(10, -120); p.quadraticCurveTo(-12, -122, -8, -104); p.quadraticCurveTo(-22, -98, -10, -88); p.lineTo(-4, -72); p.lineTo(10, -72); p.closePath(); }), '#ff9ab5', '#c14d70', 2); dot(g, 2, -104, 5, '#e11d48'); } g.restore();
  fill(g, box(-34, -160, 42, 14, 5), '#fff7e6', d, 2.5); tx(g, 'AI', -13, -152, 12, d, { min: 9 }); fill(g, box(18, -158, 20, 12, 5), '#33413f'); line(g, [[15, -80], [15, -26]], d, 2.5); fill(g, box(108, -62, 14, 12, 4), '#fff6c9', d, 2); fill(g, box(-121, -64, 11, 15, 3), o.brake ? '#ff2d20' : '#a5281c'); if (o.brake) { g.fillStyle = 'rgba(255,60,40,.3)'; g.beginPath(); g.arc(-120, -56, 22, 0, TAU); g.fill(); }
  for (const q of [-72, 72]) { dot(g, q, -21, 22, '#26292b'); dot(g, q, -21, 11, '#cbd5d9'); g.save(); g.translate(q, -21); g.rotate(o.roll || 0); line(g, [[-10, 0], [10, 0]], '#7d898f', 3.5); line(g, [[0, -10], [0, 10]], '#7d898f', 3.5); g.restore(); } g.restore();
}
export function draw(g, s, T) {
  const p = s.play, e = s.end, i = s.i, c = g.createLinearGradient(0, 0, 0, 310); c.addColorStop(0, SKY[i][0]); c.addColorStop(1, SKY[i][1]); g.fillStyle = c; g.fillRect(-600, 0, 1900, 320);
  [[-560, 120, '#c9b8a4'], [-470, 84, '#b8c4b0'], [-380, 150, '#c4bfcf'], [-280, 96, '#d2bfa6'], [-190, 128, '#b9c7cd'], [-90, 90, '#c9b8a4'], [10, 118, '#c4bfcf'], [104, 84, '#d2bfa6'], [196, 146, '#b9c7cd'], [290, 100, '#c9b8a4'], [384, 122, '#b8c4b0'], [478, 84, '#c4bfcf'], [700, 130, '#d2bfa6'], [796, 90, '#b9c7cd'], [890, 140, '#c9b8a4'], [990, 100, '#c4bfcf'], [1090, 120, '#b8c4b0'], [1190, 90, '#d2bfa6']].forEach(h => house(g, ...h));
  g.fillStyle = GR[i]; g.fillRect(-600, 306, 1900, 60); g.fillStyle = RD[i]; g.fillRect(-600, 352, 1900, 84); g.fillStyle = i > 1 ? '#c3d0d8' : 'rgba(0,0,0,.18)'; g.fillRect(-600, 432, 1900, 5); g.fillStyle = GR[i]; g.fillRect(-600, 437, 1900, 80);
  if (i === 1) for (let k = -4; k < 9; k++) { g.fillStyle = 'rgba(170,205,230,.45)'; g.beginPath(); g.ellipse(k * 150 + 40, 420 - (k % 2) * 16, 46, 6, 0, 0, TAU); g.fill(); }
  /* 멈출 곳: 정지선 바로 앞 3m */
  fill(g, box(LINE - ZONE, 354, ZONE, 80, 2), 'rgba(34,197,94,.5)'); g.fillStyle = i > 1 ? '#e11d48' : '#fff'; g.fillRect(LINE, 354, 10, 80); g.fillStyle = i > 1 ? '#9fb0ba' : '#f4f1e8'; for (let k = 0; k < 4; k++) g.fillRect(LINE + 24 + k * 24, 356, 13, 76);
  line(g, [[LINE + 78, 352], [LINE + 78, 168]], '#5b666c', 8); lamp(g, LINE + 40, 160, 'red', .95); if (!small(g)) pill(g, '정지선', LINE - 6, 252, '#33413f', 16); line(g, [[LINE + 5, 268], [LINE + 5, 352]], 'rgba(51,65,63,.5)', 2);
  /* 자 */
  for (let k = 10; k <= 50; k += 10) { const x = LINE - k * 10; line(g, [[x, 437], [x, 450]], '#5b666c', 3); if (!small(g) || k % 20 === 0) tx(g, `${k}m`, x, 464, 16, '#46555b'); }
  /* 깃발 */
  const fx = s.flag, w = Math.sin(T * 4) * 2; line(g, [[fx, 436], [fx, 214]], '#bf5029', 5); fill(g, P2(q => { q.moveTo(fx, 214); q.quadraticCurveTo(fx + 28, 206 + w, fx + 58, 216); q.lineTo(fx + 58, 246); q.quadraticCurveTo(fx + 28, 238 + w, fx, 246); q.closePath(); }), '#e2643a', '#8f3417', 2.5); if (!small(g)) tx(g, '브레이크', fx + 29, 230 + w * .5, 14, '#fff'); if (!p) { dot(g, fx, 436, 15, '#fff'); dot(g, fx, 436, 11, '#bf5029'); line(g, [[fx - 5, 432], [fx - 5, 440]], '#fff', 2.5); line(g, [[fx + 5, 432], [fx + 5, 440]], '#fff', 2.5); }
  const x = p ? p.x : e ? e.x : X0, on = p && p.x >= p.f; if (on || e) { const f0 = p ? p.f : (s.last || [x])[0]; for (const q of [-194, -50]) line(g, [[f0 + q, GY - 1], [x + q, GY - 1]], i > 1 ? 'rgba(90,110,125,.5)' : 'rgba(20,24,26,.55)', (p || e).slip ? 9 : 5); }
  side(g, x, GY, { tilt: p ? p.tilt : 0, fall: p ? p.fall : e ? e.fall : 0, spin: p ? p.spin : 0, brake: on || !!e, roll: x / 22 });
  if (p && p.slip && on && p.v > 0) pill(g, '주르륵', x - 120, 226, '#2563eb', 21); else if (p && p.drop && p.fall > .5) pill(g, '철퍼덕!', x - 120, 226, '#dc2626', 21);
  if (i === 1) rain(g, T, 90); if (i === 2) snow(g, T, 80);
  if (e && !p && !e.ok) pill(g, e.slip ? '미끄러졌어요' : e.drop ? '케이크가 엎어졌어요' : e.gap < 0 ? `${m(-e.gap)}m 지나쳤어요` : `${m(e.gap)}m 모자라요`, 350, 150, '#dc2626', 20);
}
/* 안내 창 그림 */
export const still = (i, x, o = {}) => g => { const s = fresh(i); if (o.flag) s.flag = o.flag; if (x != null) s.play = { ...begin(s, s.flag, 1), x, tilt: o.tilt || 0, fall: o.fall || 0, st: 1, slip: false }; draw(g, s, 1.3); };
