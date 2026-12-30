/* 해저 터널 ② 굴착기 몰기: 땅에 맞춰 빠르기를 바꾸고(판 1), 벽 조각 여섯 개를 둥글게 끼우고(판 2), 새는 물을 막으며 달린다(판 3).
   판 1·3은 4px = 1m, 굴착기 앞 끝은 화면 300에 있다. 땅마다 견디는 빠르기(lim)를 넘으면 칼날이 뜨거워진다 */
import { TAU, clamp, mix, tx, pill, P2, box, line, dot, fill, rnd, pickOne, choice, small, SOIL, soil, sea, mole, crew, tube, bar } from './art.js';

export const NAMES = ['땅에 맞춰 파기', '벽 끼우기', '새는 물 막기'];
const SPD = [0, 8, 16, 27], LIM = { soft: 3, mid: 2, hard: 1, wet: 2 }, SET = [['1', '천천히'], ['2', '보통'], ['3', '빨리']], PX = 3.2, NOSE = 420, Y = 292, R = 56;
const LONG = [460, 0, 230], SLOW = [1, 1, .55], cap = s => s.best * 1.15 + 2; // SLOW: 판 3은 새는 곳을 누를 틈이 있게 느리게
function lay(i) {
  const a = [], kinds = i ? ['mid', 'wet', 'hard', 'wet', 'soft', 'wet', 'mid'] : null; let d = 0, last = 'mid', n = 0; a.push({ k: 'mid', a: 0, b: d = 45 * SLOW[i] });
  while (d < LONG[i]) { const k = kinds ? kinds[++n % 7] : pickOne(['soft', 'mid', 'hard'].filter(x => x !== last)), w = Math.min(LONG[i] - d, (k === 'soft' ? rnd(75, 110) : k === 'hard' ? rnd(36, 52) : rnd(50, 72)) * SLOW[i]); a.push({ k, a: d, b: d + w }); d += w; last = k; }
  return a;
}
/* 벽 조각: 다섯 조각과 마지막 쐐기. 아래부터 끼우고 맨 위에서 끝난다 */
const KEY = .2, BIG = (TAU - KEY * 2) / 5, SLOT = Array.from({ length: 6 }, (_, i) => (i < 5 ? -Math.PI / 2 + KEY + BIG * (i + .5) : -Math.PI / 2)), ORDER = [2, 1, 3, 0, 4, 5], half = i => (i < 5 ? BIG / 2 : KEY);
export function fresh(i) {
  if (i === 1) return { i, ring: 0, n: 0, th: rnd(0, TAU), miss: 0, push: 0, on: false, bad: 0, pop: 0, t: 0 };
  const g = lay(i); return { i, g, d: 0, v: 2, heat: 0, max: 0, time: 0, on: false, fix: 0, broke: 0, best: g.reduce((t, q) => t + (q.b - q.a) / (SPD[LIM[q.k]] * SLOW[i]), 0), leaks: [], next: 2, water: 0, wmax: 0, t: 0, plug: 0 };
}
const ground = (s, d) => s.g.find(q => d < q.b) || s.g[s.g.length - 1];
const W2 = [1.25, 1.9], TOL = .19;
export function tick(s, dt, api) {
  s.t += dt;
  if (s.i === 1) { if (!s.on) return; if (s.push) { s.push += dt; if (s.push > 1.1) { s.push = 0; s.ring++; s.n = 0; if (s.ring > 1) { s.on = false; return api.finish(s.miss < 3, s.miss ? `벽 두 줄을 끼웠어요. ${s.miss}번 어긋났어요.` : '한 번도 안 어긋나고 벽 두 줄을 끼웠어요!'); } api.view(); } return; } s.bad = Math.max(0, s.bad - dt); s.pop = Math.max(0, s.pop - dt); if (!s.bad) s.th += dt * W2[s.ring] * (s.ring ? -1 : 1); return; }
  if (!s.on) return; s.time += dt; const q = ground(s, s.d);
  if (s.fix) { s.fix = Math.max(0, s.fix - dt); s.heat = Math.max(0, s.heat - dt * 30); s.water = Math.max(0, s.water - dt * 26); if (!s.fix) { api.say(''); api.view(); } return; }
  const over = s.v - LIM[q.k]; s.heat = clamp(s.heat + dt * (over > 0 ? 30 * over : over ? -20 : -7), 0, 100); s.d += SPD[s.v] * SLOW[s.i] * dt;
  if (s.i === 2) {
    const wet = q.k === 'wet'; s.next -= dt * (wet ? [0, .7, 1, 1.7][s.v] : .22); if (s.next <= 0) { s.next = rnd(1.5, 2.3); s.leaks.push({ d: s.d - rnd(70, 100), q: pickOne([-1, 1]), t: 0 }); }
    for (const l of s.leaks) { l.t += dt; if (!l.fix) s.water += dt * 6; if (!l.fix && at(s, l.d) < 14) { l.fix = 1; s.water += 9; } } s.leaks = s.leaks.filter(l => at(s, l.d) > -30);
    s.water = Math.max(0, s.water - dt * 2.6); s.wmax = Math.max(s.wmax, Math.min(100, s.water));
  }
  if (s.heat >= 100) { s.fix = 3.2; s.broke++; api.tip('칼날이 너무 뜨거워 <b>새 칼날</b>로 바꾸고 있어요. 단단한 땅에서는 천천히!'); return api.view(); }
  if (s.water >= 100) { s.water = 100; s.fix = 3.4; s.broke++; s.leaks.forEach(l => { l.fix = l.fix || 1; }); api.tip('물이 가득 차서 <b>퍼내고</b> 있어요. 새는 곳을 빨리 눌러 막으세요!'); return api.view(); }
  if (s.d >= LONG[s.i]) { s.on = false; const m = Math.round(s.time); if (!s.i) return api.finish(!s.broke && s.time <= cap(s), s.broke ? `${m}초 만에 다 팠어요. 칼날을 ${s.broke}번 바꿨어요.` : `${m}초 만에 다 팠어요!`); return api.finish(!s.broke && s.wmax < 60, s.broke ? `물길을 뚫고 지나왔어요. 공사가 ${s.broke}번 멈췄어요.` : '멈추지 않고 물길을 지나왔어요!', '물이 새는 바다 밑도 지나왔어요!', `새는 곳 ${s.plug}군데를 막고 물을 ${Math.round(s.wmax)}% 아래로 지켰어요.`); }
}
const at = (s, d) => NOSE + (d - s.d) * PX;
export const act = {
  v(s, v) { s.v = +v; },
  put(s, v, api) {
    if (!s.on || s.push || s.bad) return; const k = ORDER[s.n], e = Math.abs(((s.th - SLOT[k] + Math.PI) % TAU + TAU) % TAU - Math.PI);
    if (e < TOL) { s.n++; s.pop = .4; api.say(''); if (s.n > 5) { s.push = .01; api.say(s.ring ? '' : '한 줄을 다 끼웠어요. 다음 줄은 <b>더 빨리</b> 돌아요!'); } else if (s.n === 5) api.say('마지막은 작은 <b>쐐기 조각</b>이에요. 벽 전체를 꽉 조여 줘요.'); }
    else { s.miss++; s.bad = .7; api.tip('조금 어긋났어요. 조각이 <b>노란 자리</b>에 왔을 때 누르세요.'); }
  }
};
export function down(s, x, y, api) {
  if (s.i === 1) return act.put(s, 0, api); if (s.i !== 2 || !s.on) return;
  const l = s.leaks.filter(l => !l.fix).map(l => [l, Math.hypot(at(s, l.d) - x, Y + l.q * (R - 8) - y)]).filter(a => a[1] < 58).sort((a, b) => a[1] - b[1])[0]; if (l) { l[0].fix = 1; s.plug++; }
}
export function key(s, k, api) { if (s.i === 1) { if (k !== ' ' && k !== 'Enter') return false; if (s.on) act.put(s, 0, api); return s.on; } if (!/^[123]$/.test(k)) return false; s.v = +k; return true; }
export function run(s) { const f = fresh(s.i); if (s.i === 1) Object.assign(s, f, { on: true }); else Object.assign(s, f, { v: s.v, on: true, g: s.g, best: s.best }); }
export const chip = s => (s.i === 1 ? `벽 ${Math.min(2, s.ring + 1)}번째 줄 · ${s.n} / 6` : s.on || s.d ? `${Math.round(s.d)} / ${LONG[s.i]}m` : `${LONG[s.i]}m 파기`);
export function view(s, edit) {
  if (s.i === 1) return { run: edit && !s.on ? '팔 돌리기 ▶' : '', ctl: `${s.on ? `<button class="md-hold" data-do="put">여기에 끼우기!</button>` : ''}<p class="md-how">굴착기 뒤의 팔이 벽 조각을 들고 돌아요. <b>노란 자리</b>에 왔을 때 단추나 그림을 누르세요.</p><p class="md-how">⭐ 두 번까지만 어긋나기</p>` };
  return { run: edit && !s.on ? '파기 시작 ▶' : '', ctl: `<p class="md-l">굴착기 빠르기</p>${choice('v', SET, s.v)}<div class="se-key">${(s.i ? ['mid', 'wet', 'hard', 'soft'] : ['soft', 'mid', 'hard']).map(k => `<span style="--c:${SOIL[k][0]}">${SOIL[k][1]}</span>`).join('')}</div><p class="md-how">${s.i ? '물이 뿜어 나오는 곳을 <b>눌러서</b> 막으세요. 물 많은 모래에서 빨리 달리면 더 많이 새요.' : '앞에 어떤 땅이 오는지 보고 <b>빠르기</b>를 바꾸세요.'}</p><p class="md-how">⭐ ${s.i ? '물을 60% 아래로 지키고 한 번도 안 멈추기' : `${Math.round(cap(s))}초 안에, 칼날을 안 바꾸고 다 파기`}</p>` };
}
/* ---------- 그림 ---------- */
function cut(g, s, T) { // 앞에서 본 터널: 팔이 조각을 들고 돈다
  const x = 350, y = 258, r0 = 138, r1 = 178, k = s.push ? clamp((s.push - .35) / .7, 0, 1) : 0, seg = (i, c, e, z = 1, o = 0) => { const h = half(i) - .012, a = SLOT[i] + o, p = P2(q => { q.arc(x, y, r1 * z, a - h, a + h); q.arc(x, y, r0 * z, a + h, a - h, true); q.closePath(); }); fill(g, p, c, e, 3); };
  soil(g, 'good', box(-600, -10, 1900, 530, 0), -600, -10, 1300, 520); dot(g, x, y, 192, '#5f6b72'); dot(g, x, y, 186, '#3d484e');
  for (let q = 0; q < 6; q++) { g.strokeStyle = `rgba(216,220,214,${.12 + q * .05})`; g.lineWidth = 9 - q; g.beginPath(); g.arc(x, y, 118 - q * 18, 0, TAU); g.stroke(); } dot(g, x, y, 17, '#ffe9a8');
  if (s.ring) for (let i = 0; i < 6; i++) seg(i, '#aab3ae', '#77817c', .82);
  g.fillStyle = '#2f393e'; g.fill(P2(p => { p.arc(x, y, 137, .55, Math.PI - .55); p.closePath(); })); for (const q of [-1, 1]) line(g, [[x + q * 30, y + 136], [x + q * 9, y + 72]], '#9aa6ac', 4);
  crew(g, x - 74, y + 104, .72, { t: s.on ? T * .5 : 0 }); crew(g, x + 78, y + 104, .72, { c: '#4a8fe7', hat: '#fff' });
  const z = mix(1, .82, k); for (let j = 0; j < s.n; j++) seg(ORDER[j], j === 5 ? '#ffd98a' : '#e4e7e1', '#77817c', z);
  if (s.n < 6) { const i = ORDER[s.n]; g.globalAlpha = .78 + .22 * Math.sin(T * 7); seg(i, '#ffd640', '#8a6a00'); g.globalAlpha = 1; const a = s.th + (s.bad ? Math.sin(T * 50) * .03 : 0); line(g, [[x, y], [x + Math.cos(a) * 126, y + Math.sin(a) * 126]], '#8a5a0c', 18); line(g, [[x, y], [x + Math.cos(a) * 126, y + Math.sin(a) * 126]], '#f4bb3c', 11); dot(g, x, y, 21, '#8a5a0c'); dot(g, x, y, 16, '#f4bb3c'); seg(i, s.bad ? '#f7b4a8' : i === 5 ? '#ffd98a' : '#e4e7e1', s.bad ? '#b91c1c' : '#33413f', .93, a - SLOT[i]); }
  if (!s.on && !s.push && s.ring < 2) pill(g, '팔 돌리기를 누르세요', x, y + 214, 'rgba(31,45,56,.92)', 20);
}
export function draw(g, s, T) {
  if (s.i === 1) return cut(g, s, T); const sm = small(g), bed = x => 118 + Math.sin((x + s.d * PX) * .012) * 9;
  for (const q of s.g) { const x0 = Math.max(-600, q.a ? at(s, q.a) : -600), x1 = Math.min(1300, q.b >= LONG[s.i] ? 1300 : at(s, q.b)); if (x1 < -600 || x0 > 1300) continue; g.save(); g.translate(at(s, q.a) , 0); const o = at(s, q.a); soil(g, q.k, P2(p => { p.moveTo(x0 - o - 1, 60); p.lineTo(x1 - o + 1, 60); for (let y = 60; y <= 520; y += 20) p.lineTo(x1 - o + Math.sin(y * .05) * (q.b >= LONG[s.i] ? 0 : 7), y); p.lineTo(x0 - o - 1, 520); for (let y = 520; y >= 60; y -= 20) p.lineTo(x0 - o + (q.a ? Math.sin(y * .05) * 7 : 0), y); p.closePath(); }), x0 - o - 10, 60, x1 - o + 10, 520); g.restore(); }
  sea(g, T, 34, bed); const go = s.on && !s.fix, back = NOSE - 128; const ex = at(s, LONG[s.i]); if (ex < 900) { g.fillStyle = '#4d5a61'; g.fillRect(ex, Y - R, 900, R * 2); g.fillStyle = '#d8dcd6'; g.fillRect(ex, Y - R, 900, 10); g.fillRect(ex, Y + R - 10, 900, 10); if (ex < 640) crew(g, Math.max(ex + 56, NOSE + 60), Y + R - 12, .85, { t: T * .6, c: '#4a8fe7' }); }
  tube(g, -600, back + 4, Y, R, back - s.d * PX);
  if (s.water > 1) { const h = (R - 12) * 1.6 * Math.min(1, s.water / 100); g.fillStyle = 'rgba(66,150,205,.75)'; g.fillRect(-600, Y + R - 11 - h, 600 + back + 2, h); }
  g.fillStyle = '#2f393e'; g.fillRect(-600, Y + 20, 600 + back + 40, 7); for (let i = 0; i < 16; i++) { const x = back + 30 - ((i * 34 + (go ? s.t * 90 : 0)) % 560); dot(g, x, Y + 15, 6.5, SOIL[ground(s, Math.max(0, s.d - (back - x) / 60)).k][0]); }
  crew(g, 176, Y + R - 12, .8, { t: go ? T * .5 : 0 }); mole(g, NOSE, Y, 1.24, { t: go ? s.t * [0, .5, .9, 1.6][s.v] : 0, hot: s.heat / 100 });
  for (const l of s.leaks) { const x = at(s, l.d), y = Y + l.q * (R - 9); if (l.fix) { fill(g, box(x - 15, y - 8, 30, 16, 4), '#5f6b72', '#fff', 2.5); continue; } g.strokeStyle = '#d9f1ff'; for (let i = 0; i < 7; i++) { const k = (T * 2.2 + i / 7) % 1; dot(g, x + (i - 3) * 9 * k, y - l.q * (k * 78 - 40 * k * k * (l.q < 0 ? -1 : 1)), 6 - k * 3, '#bfe6fb'); } const p = 1 + Math.sin(T * 9) * .12; g.strokeStyle = '#dc2626'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 25 * p, 0, TAU); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 25 * p, 0, TAU); g.stroke(); }
  if (s.heat > 55 && !s.fix) for (let i = 0; i < 4; i++) { const k = (T + i / 4) % 1; dot(g, NOSE - 6 - k * 26, Y - 52 - k * 46, 6 + k * 11, `rgba(255,255,255,${.6 * (1 - k)})`); }
  const nx = s.g.find(q => q.a > s.d); if (nx && s.on) { const x = at(s, nx.a), m = Math.round(nx.a - s.d); if (x < 690 && !sm) pill(g, `${m}m 앞 ${SOIL[nx.k][1]}`, Math.min(x + 70, 590), 176, 'rgba(31,45,56,.9)', 16); }
  bar(g, 28, 462, s.i ? 300 : 420, '칼날 온도', s.heat, s.heat > 70 ? '#dc2626' : s.heat > 40 ? '#e8a522' : '#16a34a'); if (s.i) bar(g, 370, 462, 300, '물 높이', s.water, s.water > 60 ? '#dc2626' : '#3b8fc4', 60); else if (s.on || s.time) { pill(g, `${Math.floor(s.time)}초 / ${Math.round(cap(s))}초`, 590, 462, s.time > cap(s) ? '#7d898f' : '#15803d', 17); }
  if (s.fix) pill(g, s.water > 20 && s.i ? '물을 퍼내는 중' : '칼날을 바꾸는 중', NOSE, Y - 92, '#dc2626', 20); else if (!s.on && !s.d) pill(g, '파기 시작을 누르세요', 350, 398, 'rgba(31,45,56,.92)', 20);
}
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
