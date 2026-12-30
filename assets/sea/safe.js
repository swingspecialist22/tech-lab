/* 해저 터널 ④ 대피 훈련: 연습용 연막이 퍼지는 기차 터널에서, 바람과 문으로 인형 승객을 아래 서비스 터널로 내보낸다.
   연기는 14px 칸 50개의 진하기로 퍼지고 바람에 밀린다. 인형은 연기를 지나가지 않고 가장 가까운 열린 문으로 간다 */
import { TAU, clamp, mix, tx, pill, P2, box, line, dot, fill, rnd, pickOne, choice, small, soil, sea, dummy } from './art.js';

export const NAMES = ['바람 방향', '문 고르기', '한꺼번에'];
const M = 50, CW = 14, DOOR = [84, 217, 350, 483, 616], Y0 = 262, Y1 = 432, WALK = 26, WIND = [3, 1.2, 3], SPREAD = [24, 6, 24], THICK = .33, PASS = [1.2, .95, 1], // PASS: 문은 한 명씩 지나간다(초)
  COL = ['#ef5b7b', '#8b6fc4', '#3d9c86', '#c2620c', '#4a8fe7'];
const cell = x => clamp(Math.floor(x / CW), 0, M - 1);
export function fresh(i) {
  const side = pickOne([-1, 1]), src = i === 0 ? (side > 0 ? 505 : 195) : i === 1 ? pickOne([284, 296]) : pickOne([340, 360]), xs = [];
  const put = (a, b, n) => { for (let k = 0; k < n; k++) xs.push(a + (b - a) * (k + .5) / n + rnd(-5, 5)); };
  if (i === 0) side > 0 ? put(130, 430, 11) : put(270, 570, 11); else if (i === 1) { put(60, 210, 5); put(385, 590, 8); } else { put(60, 262, 7); put(438, 640, 7); }
  return { i, src, dead: i === 2 ? pickOne([1, 3]) : -1, wind: i === 1 ? 1 : 0, open: DOOR.map((x, k) => i === 0 && k === (side > 0 ? 1 : 3)), busy: DOOR.map(() => 0), c: Array(M).fill(0), p: xs.map((x, k) => ({ x, y: 0, st: 'wait', e: 0, hurt: 0, c: COL[k % 5], f: rnd(0, 6) })), on: false, time: 0, leak: 0, inside: 0, t: 0, fan: 0, said: 0, over: false };
}
const opened = s => s.open.filter(Boolean).length;
export function smoke(s, dt) { // 연막이 퍼지고 바람에 밀린다. 잘게 나눠 계산해야 값이 튀지 않는다
  if (dt > .009) { const n = Math.ceil(dt / .008); for (let i = 0; i < n; i++) smoke(s, dt / n); return; } const c = s.c, u = s.wind * WIND[s.i], D = SPREAD[s.i], n = c.slice(); for (let k = 0; k < M; k++) { const l = k ? c[k - 1] : 0, r = k < M - 1 ? c[k + 1] : 0; n[k] = clamp(c[k] + dt * (D * (l + r - 2 * c[k]) - (u > 0 ? u * (c[k] - l) : u * (r - c[k])) - .012 * c[k]), 0, 1); } const q = cell(s.src); for (const k of [q - 1, q, q + 1]) n[k] = Math.min(1, n[k] + dt * 1.7); s.c = n;
}
const goal = (s, p) => { const side = Math.sign(p.x - s.src); return DOOR.map((x, k) => [k, Math.abs(x - p.x)]).filter(([k]) => s.open[k] && Math.sign(DOOR[k] - s.src) === side).sort((a, b) => a[1] - b[1])[0]; };
export function tick(s, dt, api) {
  s.t += dt; s.fan += dt * (s.wind ? 9 : 0); if (!s.on) return; s.time += dt; smoke(s, dt); const was = s.p.filter(p => p.st === 'safe' || p.st === 'car').length;
  s.busy = s.busy.map(b => Math.max(0, b - dt)); const near = {}; for (const p of s.p) if (p.st === 'wait' || p.st === 'go') { const g = goal(s, p); p.g = g ? g[0] : -1; if (g) (near[g[0]] ||= []).push([g[1], p]); } for (const k in near) near[k].sort((a, b) => a[0] - b[0]).forEach(([, p], j) => { p.q = j; });
  for (const p of s.p) {
    if (p.st === 'down') { p.y += dt / .7; if (p.y >= 1) { p.st = 'safe'; p.y = 1; } continue; } if (p.st === 'safe') { const d = 350 - p.x; if (Math.abs(d) < 60) p.st = 'car'; else p.x += Math.sign(d) * dt * 62; continue; } if (p.st === 'car') continue;
    const c = s.c[cell(p.x)]; if (c > THICK) p.e += dt; if (p.e > 1.1 && !p.hurt) { p.hurt = 1; if (!s.said) { s.said = 1; api.tip('인형이 <b>연기</b>를 마셨어요. 연기가 사람 쪽으로 가지 않게 하세요.'); } }
    const sp = WALK * (c > THICK ? .6 : 1) * dt; if (p.g >= 0) { const d = DOOR[p.g] - p.x, a = Math.abs(d); p.st = 'go'; if (a < 5 && !s.busy[p.g]) { p.st = 'down'; p.x = DOOR[p.g]; s.busy[p.g] = PASS[s.i]; } else if (a > p.q * 17 + 3) p.x += Math.sign(d) * Math.min(a, sp); } else { p.st = 'wait'; if (c > .12) p.x = clamp(p.x + Math.sign(p.x - s.src) * sp, 14, 686); }
  }
  DOOR.forEach((x, k) => { if (s.open[k] && s.c[cell(x)] > .42 && s.i) { s.leak += dt; if (s.leak > 1 && s.said < 2) { s.said = 2; api.tip('열린 문으로 <b>연기</b>가 내려가요. 그 문을 닫으세요!'); } } });
  const safe = s.p.filter(p => p.st === 'safe' || p.st === 'car').length, hurt = s.p.filter(p => p.hurt).length; if (was !== safe) api.view();
  if (hurt > 3 || s.time > 40) { s.on = false; s.over = true; api.tip(hurt > 3 ? '연기를 마신 인형이 많아요. <b>연기가 가는 쪽</b> 인형부터 내보내 보세요.' : '너무 오래 걸렸어요. <b>인형 가까운 문</b>을 열어 보세요.'); return api.view(); }
  if (safe === s.p.length) { s.on = false; const good = !hurt && s.leak < 1.4, m = Math.round(s.time); api.finish(good, good ? `${m}초 만에 모두 대피했어요!` : hurt ? `모두 대피했지만 인형 ${hurt}개가 연기를 마셨어요.` : '모두 대피했지만 서비스 터널에 연기가 들어왔어요.', '양쪽 승객이 모두 안전하게 대피했어요!', `승객 ${s.p.length}명을 ${m}초 만에 서비스 터널로 대피시켰어요.`); }
}
export const act = {
  w(s, v, api) { if (s.i === 1) return api.tip('왼쪽 송풍기가 고장이라 바람은 <b>오른쪽</b>으로만 불어요.'); s.wind = +v; },
  door(s, k, api) { k = +k; if (!s.i) return; if (k === s.dead) return api.tip('이 문은 고장 나서 안 열려요. <b>다른 문</b>을 쓰세요.'); if (!s.open[k] && opened(s) > 1) return api.tip('문은 <b>두 개</b>까지만 열 수 있어요. 하나를 먼저 닫으세요.'); s.open[k] = !s.open[k]; if (s.said < 2) api.say(''); }
};
export function down(s, x, y, api) { if (!s.i) return; const k = DOOR.findIndex(d => Math.abs(d - x) < 44); if (k >= 0 && y > 176 && y < 440) act.door(s, k, api); }
export function key(s, k, api) { if (/^[1-5]$/.test(k) && s.i) { act.door(s, k - 1, api); return true; } if (/^Arrow(Left|Right|Down)$/.test(k) && s.i !== 1) { s.wind = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0; return true; } return false; }
export function run(s) { if (s.over) { const f = fresh(s.i); Object.assign(s, { ...f, src: s.src, dead: s.dead, wind: s.wind, open: s.open }); if (!s.i) { const g = fresh(0); while (g.src !== s.src) Object.assign(g, fresh(0)); s.p = g.p; } } s.on = true; }
export const chip = s => `대피한 승객 ${s.p.filter(p => p.st === 'safe' || p.st === 'car').length} / ${s.p.length}`;
export function view(s, edit) {
  return { run: edit && !s.on ? (s.over ? '다시 훈련하기 ▶' : '훈련 시작 ▶') : '', ctl: `<p class="md-l">바람 보내기</p>${choice('w', [[-1, '◀ 왼쪽'], [0, '끄기'], [1, '오른쪽 ▶']], s.wind, s.i === 1)}${s.i ? `<p class="md-big">열린 문 <b>${opened(s)}</b><small>두 개까지</small></p>` : ''}<p class="md-how">${['연기가 <b>승객 반대쪽</b>으로 가게 바람을 보내세요.', '바람은 오른쪽으로만 불어요. 판에서 <b>문</b>을 눌러 여닫으세요. 누구부터 내보내야 할까요?', '문은 한 명씩 지나가요. <b>바람과 문</b>을 바꿔 가며 모두 내보내세요.'][s.i]}</p><p class="md-how">⭐ 아무도 연기를 안 마시기${s.i ? ', 아래 터널에 연기 안 보내기' : ''}</p>` };
}
/* ---------- 그림 ---------- */
export function draw(g, s, T) {
  const sm = small(g), B = x => 74 + Math.sin(x * .02) * 5; soil(g, 'good', P2(q => { q.moveTo(-600, 520); for (let x = -600; x <= 1300; x += 20) q.lineTo(x, B(x)); q.lineTo(1300, 520); q.closePath(); }), -600, 60, 1300, 520); sea(g, T, 30, B);
  for (const [y, h] of [[112, 164], [350, 94]]) { g.fillStyle = '#d8dcd6'; g.fillRect(-600, y - 10, 1900, h + 20); g.fillStyle = y < 200 ? '#58666d' : '#6b7a70'; g.fillRect(-600, y, 1900, h); } g.fillStyle = 'rgba(255,240,190,.13)'; g.fillRect(-600, 112, 1900, 66);
  for (let i = -4; i < 14; i++) { fill(g, box(i * 100 + 34, 116, 34, 6, 3), '#fff3c4'); fill(g, box(i * 100 + 34, 354, 30, 5, 2), '#e6ffd9'); } g.fillStyle = '#39454a'; g.fillRect(-600, Y0, 1900, 14); line(g, [[-600, Y0 - 1], [1300, Y0 - 1]], '#a5b1b6', 3); g.fillStyle = '#46534a'; g.fillRect(-600, Y1, 1900, 12);
  for (let i = 0; i < 3; i++) { const x = 176 + i * 118; fill(g, box(x, 172, 112, 80, 10), '#e9eef1', '#5f7683', 3); g.fillStyle = '#3f7fd6'; g.fillRect(x + 1.5, 224, 109, 9); for (let q = 0; q < 3; q++) fill(g, box(x + 10 + q * 34, 184, 25, 24, 4), '#bfdcec'); }
  for (const [x, q] of [[30, 1], [670, -1]]) { fill(g, box(x - 26, 124, 52, 34, 12), '#f4bb3c', '#8a5a0c', 3); dot(g, x + q * 14, 141, 13, '#33413f'); for (let i = 0; i < 3; i++) { const a = s.fan + i * TAU / 3; line(g, [[x + q * 14, 141], [x + q * 14 + Math.cos(a) * 4, 141 + Math.sin(a) * 11]], '#fff', 4); } }
  if (s.wind) for (let i = 0; i < 7; i++) { const x = ((i * 110 + T * 90 * s.wind) % 770 + 770) % 770 - 35, y = 146 + i % 3 * 12; line(g, [[x - 20 * s.wind, y], [x + 12 * s.wind, y]], 'rgba(200,240,255,.75)', 3); line(g, [[x + 4 * s.wind, y - 6], [x + 12 * s.wind, y], [x + 4 * s.wind, y + 6]], 'rgba(200,240,255,.75)', 3); }
  DOOR.forEach((x, k) => { const o = s.open[k], z = k === s.dead; g.fillStyle = '#d8dcd6'; g.fillRect(x - 27, 274, 54, 78); g.fillStyle = o ? '#7c9a86' : '#3a4448'; g.fillRect(x - 20, 262, 40, 92); for (let i = 0; i < 5; i++) line(g, [[x - 18, 284 + i * 15], [x + 18, 284 + i * 15]], o ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.16)', 3);
    if (o) { fill(g, box(x - 24, 186, 48, 76, 5), 'rgba(170,255,190,.42)', '#16a34a', 4); fill(g, box(x + 20, 184, 12, 78, 3), '#16a34a'); } else { fill(g, box(x - 24, 186, 48, 76, 5), z ? '#8d8f92' : '#2f7a52', '#173f2a', 3); dot(g, x + 14, 226, 3.5, '#fff'); } fill(g, box(x - 17, 193, 34, 22, 4), '#fff'); tx(g, z ? '고장' : String(k + 1), x, 205, z ? 14 : 18, z ? '#b91c1c' : '#15803d', { min: 8 }); });
  fill(g, box(296, 384, 108, 44, 8), '#fff', '#2563b0', 3); g.fillStyle = '#e2643a'; g.fillRect(297, 404, 106, 8); for (const x of [318, 382]) { dot(g, x, 430, 10, '#26292b'); dot(g, x, 430, 4, '#cbd3d6'); } fill(g, box(366, 389, 30, 14, 3), '#8ed0ee'); fill(g, box(336, 376, 26, 9, 4), T % .8 < .4 ? '#ffb020' : '#ff6a3c'); if (!sm) { pill(g, '구조 차량', 350, 462, '#2563b0', 14); pill(g, '기차 터널', 60, 176, 'rgba(31,45,56,.75)', 14); pill(g, '서비스 터널', 70, 374, 'rgba(31,45,56,.75)', 14); }
  fill(g, box(s.src - 20, 240, 40, 22, 5), '#e2643a', '#7c2d12', 3); if (!sm) pill(g, '연습용 연막', s.src, 288, '#9a3412', 13);
  for (const p of s.p) if (p.st !== 'car') { const y = p.st === 'down' ? mix(Y0, Y1, clamp(p.y, 0, 1)) : p.st === 'safe' ? Y1 : Y0; dummy(g, p.x, y, .62, { c: p.hurt ? '#9aa4a8' : p.c, t: p.st === 'wait' ? 0 : T + p.f }); if (p.hurt && p.st !== 'safe' && T % 1 < .5) pill(g, '콜록', p.x, y - 72, '#64748b', 13); }
  const n = s.on || s.over || s.time ? s.c : s.c.map((_, k) => Math.max(0, .75 - Math.abs(k - cell(s.src)) * .22)); for (let k = 0; k < M; k++) if (n[k] > .03) { const x = k * CW + 7, a = Math.min(.95, n[k] * 1.25); for (let i = 0; i < 4; i++) dot(g, x + Math.sin(T * 1.4 + k + i * 2) * 7, 136 + i * 34 + Math.cos(T * 1.1 + k * 1.7 + i) * 7, 21, `rgba(226,230,233,${a * .62})`); if (s.i && n[k] > .42) DOOR.forEach((d, j) => { if (s.open[j] && cell(d) === k) for (let i = 0; i < 5; i++) dot(g, d + Math.sin(T * 2 + i) * 10, 280 + (i * 30 + T * 70) % 150, 15, 'rgba(226,230,233,.6)'); }); }
  if (!s.on && !s.over && !s.time && !s.quiet) pill(g, '정하고 훈련 시작을 누르세요', 350, 326, 'rgba(31,45,56,.92)', 19);
}
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
