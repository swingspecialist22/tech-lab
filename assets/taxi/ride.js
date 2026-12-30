/* 자율주행 택시 ④ 택시 보내기: 관제실에서 빠른 길을 고르고(판 1), 택시 세 대를 손님에게 보내고(판 2), 비 오는 저녁에 멈춘 택시의 물음에 답한다(판 3).
   길마다 걸리는 분이 다르다(1 잘 뚫림, 2 보통, 4 막힘, 0 공사). 배터리는 길 한 칸에 6씩 */
import { TAU, clamp, mix, tx, pill, P2, box, line, dot, fill, INK, pickOne, shuffle, small, cab, dummy, lamp, rain } from './art.js';
import { street } from './eye.js';

export const NAMES = ['길 고르기', '손님 태우기', '비 오는 저녁'];
const NX = 4, NY = 3, X = c => 112 + c * 159, Y = r => 112 + r * 134, at = n => [X(n % NX), Y(Math.floor(n / NX))], N = NX * NY, id = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const NEAR = Array.from({ length: N }, (_, n) => { const c = n % NX, r = Math.floor(n / NX), o = []; if (c) o.push(n - 1); if (c < NX - 1) o.push(n + 1); if (r) o.push(n - NX); if (r < NY - 1) o.push(n + NX); return o; });
const EDGE = []; NEAR.forEach((l, a) => l.forEach(b => a < b && EDGE.push([a, b])));
const COST = { 1: ['#4bb36b', '1'], 2: ['#e8a522', '2'], 4: ['#dc4a3a', '4'], 0: ['#9aa4a8', '공사'] };
/* 가장 빠른 길: 칸 수가 아니라 분으로 잰다 */
export function best(map, a, b) { const d = Array(N).fill(1e9), p = {}, left = new Set(d.keys()); d[a] = 0; while (left.size) { let u = -1; for (const n of left) if (u < 0 || d[n] < d[u]) u = n; left.delete(u); if (u === b || d[u] > 1e8) break; for (const v of NEAR[u]) { const c = map[id(u, v)]; if (c && d[u] + c < d[v]) { d[v] = d[u] + c; p[v] = u; } } } const way = [b]; while (way[0] !== a) { if (p[way[0]] == null) return { t: 1e9, way: [a] }; way.unshift(p[way[0]]); } return { t: d[b], way }; }
const city = (w, block) => { const m = {}; EDGE.forEach(([a, b]) => { m[id(a, b)] = pickOne(w); }); shuffle(EDGE).slice(0, block).forEach(([a, b]) => { m[id(a, b)] = 0; }); return m; };
const whole = m => { for (let n = 1; n < N; n++) if (best(m, 0, n).t > 1e8) return false; return true; };
const time = (m, w) => w.slice(1).reduce((t, n, i) => t + m[id(w[i], n)], 0);
/* 판 1: 곧장 가는 길보다 돌아가는 길이 빠른 지도 */
function puzzle() { for (let k = 0; k < 400; k++) { const m = city([1, 1, 2, 4, 4], 2), a = pickOne([0, 4, 8]), g = pickOne([3, 7, 11]), c = pickOne([1, 2, 5, 6, 9, 10]); if (!whole(m)) continue; const p = best(m, a, c), q = best(m, c, g), t = p.t + q.t, steps = p.way.length + q.way.length - 2, row = Math.abs(a % NX - c % NX) + Math.abs(Math.floor(a / NX) - Math.floor(c / NX)) + Math.abs(c % NX - g % NX) + Math.abs(Math.floor(c / NX) - Math.floor(g / NX)); if (p.way[p.way.length - 2] !== q.way[1] && steps >= row + 2 && steps <= 8 && t <= 13) return { map: m, a, c, g, best: t }; } const m = city([1], 0); m['0-1'] = 4; return { map: m, a: 0, c: 1, g: 3, best: best(m, 0, 1).t + best(m, 1, 3).t }; }

const CC = ['#f08a24', '#3f7fd6', '#2f9d6a'], CD = ['#8a4308', '#1c447f', '#17573a'], PAL = ['#ef5b7b', '#8b6fc4', '#3d9c86', '#c2620c'], CH = 10, USE = 6;
const NEED = [0, 6, 7], WAIT = [0, 40, 56], GAPS = [0, 5.2, 6];
/* 물어보는 택시의 카메라 화면 */
const SHOT = {}, SEE = {
  tree(g) { line(g, [[120, 372], [560, 330]], '#5d3f22', 40); line(g, [[120, 372], [560, 330]], '#8a6743', 32); for (const [x, y, r] of [[560, 300, 46], [612, 330, 52], [570, 360, 40], [640, 282, 34]]) dot(g, x, y, r, '#4c9460'); for (const [x, y, r] of [[552, 290, 22], [604, 318, 26]]) dot(g, x, y, r, '#7cc189'); },
  cop(g) { lamp(g, 520, 128, 'green', 1.1); dummy(g, 330, 400, 2, { c: '#3f6fc0' }); fill(g, box(290, 194, 80, 22, 8), '#1c2f57', '#0f1a33', 3); fill(g, box(302, 172, 56, 28, 10), '#1c2f57', '#0f1a33', 3); dot(g, 330, 188, 7, '#ffd84d'); line(g, [[384, 268], [420, 196]], '#ff5a3c', 14); line(g, [[384, 268], [420, 196]], '#ffd0c4', 5); },
  truck(g) { fill(g, box(400, 196, 190, 176, 8), '#e9edf0', '#66747b', 5); line(g, [[495, 200], [495, 368]], '#9fabb1', 5); for (const x of [426, 536]) fill(g, box(x, 368, 34, 32, 5), '#26292b'); for (const x of [410, 566]) fill(g, box(x, 340, 16, 20, 3), '#dc2626'); pill(g, '내릴 곳', 495, 420, '#6d3fd6', 26); }
};
const shot = k => { if (!SHOT[k]) { const c = document.createElement('canvas'); c.width = 560; c.height = 212; const g = c.getContext('2d'); g.setTransform(.8, 0, 0, .8, 0, -84); g.lineCap = g.lineJoin = 'round'; street(g); SEE[k](g); g.fillStyle = 'rgba(16,26,52,.26)'; g.fillRect(0, 0, 700, 504); rain(g, 1.3, 60); SHOT[k] = c.toDataURL('image/jpeg', .85); } return SHOT[k]; };
/* 멈춘 택시의 물음. 첫 번째가 알맞은 답 */
const HELP = [
  { q: '길에 나무가 쓰러져 있어요. 어떻게 할까요?', art: 'tree', a: ['다른 길로 돌아가기', '나무를 넘어가기', '계속 기다리기'], no: ['', '나무를 넘다가 차가 걸릴 수 있어요.', '기다려도 나무는 치워지지 않아요.'] },
  { q: '신호는 초록불인데 경찰이 멈추라고 해요.', art: 'cop', a: ['경찰 손짓을 따르기', '초록불이니 가기', '빵빵 울리기'], no: ['', '신호등보다 경찰의 손짓을 먼저 따라야 해요.', '빵빵 울려도 길은 열리지 않아요.'] },
  { q: '손님이 내릴 곳에 트럭이 서 있어요.', art: 'truck', a: ['가까운 안전한 곳에 세우기', '길 한가운데 세우기', '손님을 안 내려 주기'], no: ['', '길 한가운데는 손님이 내리기에 위험해요.', '손님은 내려야 해요. 다른 곳을 찾아보세요.'] }
];
export function fresh(i) {
  if (!i) { const p = puzzle(); return { i, ...p, way: [p.a], tries: 0, play: null, last: null, t: 0 }; }
  let m; do m = city(i === 1 ? [1, 1, 1, 2, 2, 4] : [1, 1, 2, 2, 4, 4], i === 1 ? 1 : 2); while (!whole(m));
  return { i, map: m, t: 0, on: false, sel: null, cust: [], made: 0, next: 1.2, ok: 0, lost: 0, cars: [[4, 90], [2, 60], [11, 34]].map(([n, b], k) => ({ k, n, b, st: 'free', way: [], p: 0, x: 0, y: 0, who: null })), help: null, asked: 0, pops: [], order: shuffle([0, 1, 2]), mix: null };
}
const SAY = { free: '빈 차', go: '태우러 가요', ride: '손님을 태웠어요', tow: '충전하러 가요', charge: '충전하고 있어요', help: '도와주세요!' };
const hops = w => w.length - 1;
function send(s, c, n, st) { c.way = best(s.map, c.n, n).way; c.p = 0; c.st = st; }
const spot = c => { if (c.way.length < 2) return at(c.n); const [a, b] = [at(c.way[0]), at(c.way[1])]; return [mix(a[0], b[0], c.p), mix(a[1], b[1], c.p)]; };

/* 화면에 그릴 자리: 같은 곳에 선 택시와 충전하는 택시는 나란히 */
const place = (s, c) => { if (c.st === 'charge') { const k = s.cars.filter(q => q.st === 'charge' && q.k < c.k).length; return [at(CH)[0] + [-54, 54, 118][k], at(CH)[1] + 30]; } if (c.st !== 'free') return spot(c); const k = s.cars.filter(q => q.st === 'free' && q.n === c.n && q.k < c.k).length; return [at(c.n)[0] + [0, 74, -74][k], at(c.n)[1]]; };
const seat = (s, c) => (c.sx == null ? place(s, c) : [c.sx, c.sy]);
export function tick(s, dt, api) {
  s.t += dt; if (s.i) for (const c of s.cars) { const [x, y] = place(s, c), k = Math.min(1, dt * 11); if (c.sx == null) { c.sx = x; c.sy = y; } c.sx += (x - c.sx) * k; c.sy += (y - c.sy) * k; }
  if (!s.i) { const p = s.play; if (!p) return; const c = s.map[id(p.way[p.j], p.way[p.j + 1])]; p.p += dt / (c * .36); p.min += dt / .36; if (p.p >= 1) { p.p = 0; p.j++; if (p.way[p.j] === s.c) p.got = true; }
    if (p.j < p.way.length - 1) return; s.play = null; if (p.re) return; s.tries++; const t = time(s.map, p.way); if (t <= s.best + 2) return api.finish(t === s.best, t === s.best ? `가장 빠른 ${t}분 길이에요!` : `${t}분 걸렸어요. 더 빠른 길도 있었어요.`); api.tip(`${t}분이나 걸렸어요. <b>${s.best + 2}분</b> 안에 갈 길을 찾아보세요.`); return api.view(); }
  if (!s.on) return; const before = s.cars.map(c => c.st).join() + s.ok + s.lost;
  if (s.made < NEED[s.i] && (s.next -= dt) <= 0) { const busy = new Set([CH, ...s.cust.map(c => c.n)]), free = [...Array(N).keys()].filter(n => !busy.has(n)); if (free.length) { const n = pickOne(free), to = pickOne([...Array(N).keys()].filter(q => q !== n && hops(best(s.map, n, q).way) >= 2)); s.cust.push({ id: s.made, n, to, wait: 0, st: 'wait', c: PAL[s.made % 4] }); s.made++; s.next = GAPS[s.i]; } }
  for (const c of s.cust) if (c.st === 'wait' || c.st === 'call') { c.wait += dt; if (c.wait > WAIT[s.i] && c.st === 'wait') { c.st = 'gone'; s.lost++; s.pops.push({ x: at(c.n)[0], y: at(c.n)[1], t: 0, s: '못 태웠어요', no: 1 }); if (s.sel && s.sel[0] === 'c' && s.sel[1] === c.id) s.sel = null; } }
  s.cust = s.cust.filter(c => c.st !== 'gone' && c.st !== 'done');
  for (const c of s.cars) {
    if (c.st === 'charge') { c.b = Math.min(100, c.b + dt * 24); if (c.b >= 100) c.st = 'free'; continue; }
    if (!/go|ride|tow/.test(c.st)) continue;
    if (c.way.length > 1) { const k = s.map[id(c.way[0], c.way[1])] || 1; c.p += dt / (.55 + k * .4); c.b = Math.max(0, c.b - dt / (.55 + k * .4) * USE); if (s.i === 2 && c.st === 'ride' && s.asked < 3 && !s.help && c.p > .5 && c.hop && s.ok >= s.asked * 2) { s.help = { k: s.order[s.asked], car: c.k, t: 0 }; s.asked++; c.st = 'help'; s.mix = shuffle([0, 1, 2]); api.tip(`<b>${c.k + 1}호 택시</b>가 물어봐요. 답을 골라 주세요.`); continue; } if (c.p >= 1) { c.p = 0; c.way.shift(); c.n = c.way[0]; c.hop = 1; } if (c.way.length > 1) continue; }
    if (c.st === 'go') { c.who.st = 'in'; send(s, c, c.who.to, 'ride'); c.hop = 0; } else if (c.st === 'ride') { c.who.st = 'done'; s.ok++; s.pops.push({ x: at(c.n)[0], y: at(c.n)[1], t: 0, s: '고마워요!' }); c.who = null; c.st = 'free'; } else c.st = 'charge';
  }
  if (s.help) s.help.t += dt; s.pops.forEach(p => { p.t += dt; }); s.pops = s.pops.filter(p => p.t < 1.5);
  if (s.ok + s.lost >= NEED[s.i]) { s.on = false; s.sel = null; if (s.lost > 2) { api.tip(`손님 <b>${s.lost}명</b>을 못 태웠어요. 가까운 택시부터 보내 보세요.`); return api.view(); } return api.finish(!s.lost, `손님 ${s.ok}명을 태워다 줬어요!`, '비 오는 저녁도 무사히 넘겼어요!', `손님 ${s.ok}명을 태우고 택시의 물음 ${s.asked}개에 답했어요.`); }
  if (before !== s.cars.map(c => c.st).join() + s.ok + s.lost) api.view();
}
export const act = {
  undo(s) { if (!s.play && s.way.length > 1) s.way.pop(); },
  car(s, v, api) { const c = s.cars[+v]; if (!s.on) return; if (c.st !== 'free') return api.tip(`${c.k + 1}호는 지금 바빠요. <b>빈 차</b>를 골라 주세요.`); api.say(''); if (s.sel && s.sel[0] === 'c') return pair(s, c, s.cust.find(q => q.id === s.sel[1]), api); s.sel = s.sel && s.sel[0] === 't' && s.sel[1] === c.k ? null : ['t', c.k]; },
  ans(s, v, api) { const h = s.help; if (!h) return; const q = HELP[h.k]; if (+v) return api.tip(q.no[+v]); const c = s.cars[h.car]; c.st = 'ride'; if (q.art === 'tree') { const a = c.way[0], b = c.way[1], old = s.map[id(a, b)]; s.map[id(a, b)] = 0; const w = best(s.map, a, c.who.to); if (w.t < 1e8) { c.way = [b, ...w.way]; c.p = 1 - c.p; } else s.map[id(a, b)] = old; } s.help = null; api.say('사람이 알려 준 대로 택시가 다시 출발했어요.', 'ok'); }
};
function pair(s, c, u, api) { s.sel = null; if (!u) return; const a = best(s.map, c.n, u.n), b = best(s.map, u.n, u.to), z = best(s.map, u.to, CH); if (c.b < (hops(a.way) + hops(b.way) + hops(z.way) + 1) * USE) return api.tip(`${c.k + 1}호는 <b>배터리</b>가 모자라요. 충전소로 보내 주세요.`); u.st = 'call'; c.who = u; send(s, c, u.n, 'go'); }
export function down(s, x, y, api) {
  if (!s.i) { if (s.play) return; let n = -1, m = 52; for (let k = 0; k < N; k++) { const [a, b] = at(k), d = Math.hypot(a - x, b - y); if (d < m) { m = d; n = k; } } if (n < 0) return; const w = s.way, e = w[w.length - 1]; api.say(''); if (n === e) { if (w.length > 1) w.pop(); return; } if (w.length > 1 && e === s.g && w.includes(s.c)) return; if (!NEAR[e].includes(n)) return api.tip('바로 <b>옆 교차로</b>를 눌러 길을 이으세요.'); if (!s.map[id(e, n)]) return api.tip('<b>공사 중</b>이라 지나갈 수 없어요.'); if (w.length < 16) w.push(n); return; }
  if (!s.on) return api.tip('<b>영업 시작</b>을 누르세요.');
  const near = [...s.cars.map(c => { const [a, b] = seat(s, c); return ['car', c, Math.hypot(a - x, b - y)]; }), ...s.cust.filter(c => c.st === 'wait').map(c => { const [a, b] = at(c.n); return ['cust', c, Math.hypot(a - x, b - 30 - y)]; }), ['ch', null, Math.hypot(at(CH)[0] - x, at(CH)[1] + 26 - y)]].filter(q => q[2] < 46).sort((a, b) => a[2] - b[2]);
  const t = s.sel && s.sel[0] === 't' && near.find(q => q[0] !== 'car'), hit = t || near.find(q => q[0] !== 'car' || q[1].st === 'free') || near[0]; if (!hit) { s.sel = null; return; }
  if (hit[0] === 'car') return act.car(s, hit[1].k, api);
  if (hit[0] === 'ch') { if (!s.sel || s.sel[0] !== 't') return api.tip('충전할 <b>빈 차</b>를 먼저 누르세요.'); const c = s.cars[s.sel[1]]; s.sel = null; api.say(''); return send(s, c, CH, 'tow'); }
  api.say(''); if (s.sel && s.sel[0] === 't') return pair(s, s.cars[s.sel[1]], hit[1], api); s.sel = ['c', hit[1].id];
}
const full = s => s.way.includes(s.c) && s.way[s.way.length - 1] === s.g && s.way.indexOf(s.c) < s.way.length - 1;
export function run(s) { if (!s.i) { s.play = { way: [...s.way], j: 0, p: 0, min: 0 }; s.last = s.play.way; return; } const f = fresh(s.i); if (s.made) Object.assign(s, f); s.on = true; }
export const again = s => !s.i && !!(s.last && !s.play), replay = s => { s.play = { way: s.last, j: 0, p: 0, min: 0, re: 1 }; };
export const chip = s => (!s.i ? (s.play ? `${Math.min(time(s.map, s.play.way), Math.round(s.play.min))}분 지났어요` : `지금 길 ${time(s.map, s.way)}분`) : s.on || s.ok ? `손님 ${s.ok} / ${NEED[s.i]}` : `손님 ${NEED[s.i]}명`);
export function view(s, edit) {
  if (!s.i) { const got = s.way.includes(s.c), no = !!s.play || !edit || s.way.length < 2; return { run: edit ? '출발 ▶' : '', off: !!s.play || !full(s), ctl: `<p class="md-big">지금 고른 길 <b>${time(s.map, s.way)}분</b><button class="btn sm" data-do="undo"${no ? ' disabled' : ''}>↶ 한 칸 지우기</button></p><ul class="tx-res"><li class="${got ? 'ok' : ''}">${got ? '✓' : '·'} 손님을 태우기</li><li class="${full(s) ? 'ok' : ''}">${full(s) ? '✓' : '·'} 놀이공원까지 가기</li></ul><p class="md-how">택시에서 시작해 <b>옆 교차로</b>를 차례로 누르세요.</p><p class="tx-key"><span>1분</span><span>2분</span><span>4분</span><span>공사</span></p><p class="md-how">${s.best + 2}분 안에 가면 성공, ⭐ 가장 빠른 길</p>` }; }
  if (s.help && s.on) { const q = HELP[s.help.k]; return { run: '', ctl: `<p class="md-ask"><b>${s.help.car + 1}호 택시</b>가 물어봐요<br>${q.q}</p><img class="tx-shot" src="${shot(q.art)}" alt="택시 카메라에 보이는 장면"><div class="tx-help">${s.mix.map(j => `<button data-do="ans ${j}">${q.a[j]}</button>`).join('')}</div><p class="md-how">다른 택시는 계속 달리고 있어요.</p>` }; }
  return { run: edit ? (s.on ? '' : s.made ? '다시 영업하기 ▶' : '영업 시작 ▶') : '', ctl: `<div class="tx-cars">${s.cars.map(c => `<button data-do="car ${c.k}" style="--c:${CC[c.k]}" class="${s.sel && s.sel[0] === 't' && s.sel[1] === c.k ? 'on' : ''}"${s.on ? '' : ' disabled'}><b>${c.k + 1}호</b><span>${SAY[c.st]}</span></button>`).join('')}</div><p class="md-how"><b>빈 차</b>를 누르고 <b>손님</b>을 누르면 태우러 가요. 배터리가 적으면 <b>충전소</b>를 누르세요.</p><p class="md-how">두 명까지 놓쳐도 성공, ⭐ 한 명도 안 놓치기</p>` };
}

/* ---------- 그림: 관제실 지도 ---------- */
function mini(g, x, y, k, a = 0, o = {}) { if (o.sel) { g.fillStyle = 'rgba(255,214,64,.55)'; g.beginPath(); g.arc(x, y, 38, 0, TAU); g.fill(); } cab(g, x, y, .4, { a, c: CC[k], d: CD[k] }); if (o.n) { dot(g, x, y, 11, '#fff'); tx(g, String(k + 1), x, y + 1, 16, CD[k], { min: 9 }); } if (o.b != null) { g.fillStyle = '#fff'; g.fill(box(x - 24, y + 21, 48, 11, 4)); g.fillStyle = o.b > 40 ? '#16a34a' : o.b > 20 ? '#e8a522' : '#dc2626'; g.fill(box(x - 22, y + 23, 44 * o.b / 100, 7, 2)); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(box(x - 24, y + 21, 48, 11, 4)); } }
function park(g, x, y) { dot(g, x, y, 25, '#fff'); g.strokeStyle = '#8b5cf6'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 25, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(x, y - 3, 13, 0, TAU); g.stroke(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; line(g, [[x, y - 3], [x + Math.cos(a) * 13, y - 3 + Math.sin(a) * 13]], '#8b5cf6', 2); dot(g, x + Math.cos(a) * 13, y - 3 + Math.sin(a) * 13, 3.6, PAL[i % 4]); } line(g, [[x - 9, y + 17], [x, y - 3], [x + 9, y + 17]], '#6d3fd6', 3); }
function plug(g, x, y, lit) { fill(g, box(x - 17, y - 22, 34, 44, 7), lit ? '#fff3b0' : '#eafaf0', '#15803d', 3); fill(g, P2(p => { p.moveTo(x + 3, y - 15); p.lineTo(x - 9, y + 3); p.lineTo(x - 1, y + 3); p.lineTo(x - 4, y + 15); p.lineTo(x + 9, y - 4); p.lineTo(x + 1, y - 4); p.closePath(); }), '#16a34a'); }
const dir = (a, b) => Math.atan2(at(b)[1] - at(a)[1], at(b)[0] - at(a)[0]);
function board(g, s, dark) {
  g.fillStyle = dark ? '#26364a' : '#dfe9d8'; g.fillRect(-600, 0, 1900, 504); for (let c = -1; c < NX; c++) for (let r = -1; r < NY; r++) { g.fillStyle = dark ? '#314560' : (c + r) % 2 ? '#cfe0c4' : '#e9ecdd'; g.fill(box(X(c) + 22, Y(r) + 20, 115, 94, 12)); const h = (c * 7 + r * 13 + 40) % 4; if (c >= 0 && r >= 0 && c < NX - 1 && r < NY - 1) for (let i = 0; i < 3; i++) { fill(g, box(X(c) + 34 + i * 33, Y(r) + 58 - ((h + i) % 3) * 9, 25, 42 + ((h + i) % 3) * 9, 3), dark ? '#40587a' : ['#d9c7b0', '#c5d0da', '#d8c3cd'][(h + i) % 3]); g.fillStyle = dark ? '#ffe08a' : 'rgba(255,255,255,.7)'; for (let j = 0; j < 2; j++) g.fillRect(X(c) + 40 + i * 33, Y(r) + 72 + j * 14, 13, 6); } }
  for (const [a, b] of EDGE) line(g, [at(a), at(b)], dark ? '#17222f' : '#fff', 27); for (const [a, b] of EDGE) { const k = s.map[id(a, b)]; if (!k) g.setLineDash([9, 9]); line(g, [at(a), at(b)], COST[k][0], 15); g.setLineDash([]); }
}
function labels(g, s) { for (const [a, b] of EDGE) { const k = s.map[id(a, b)], [p, q] = [at(a), at(b)], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; if (!k) { fill(g, P2(r => { r.moveTo(x, y - 19); r.lineTo(x + 20, y + 15); r.lineTo(x - 20, y + 15); r.closePath(); }), '#ffd23c', '#7a5b00', 3); tx(g, '!', x, y + 3, 20, '#5b4300', { min: 9 }); } else if (!s.i) { dot(g, x, y, 14, '#fff'); tx(g, COST[k][1], x, y + 1, 18, COST[k][0] === '#e8a522' ? '#a16207' : COST[k][0], { min: 9 }); } } }
export function draw(g, s, T) {
  board(g, s, s.i === 2);
  if (!s.i) {
    const p = s.play, w = p ? p.way : s.way; if (w.length > 1) { line(g, w.map(at), INK, 19); line(g, w.map(at), '#ffd640', 12); } labels(g, s); for (let n = 0; n < N; n++) { const [x, y] = at(n), e = w[w.length - 1], can = !p && NEAR[e].includes(n) && s.map[id(e, n)]; dot(g, x, y, 13, INK); dot(g, x, y, 10, can ? '#ffd640' : '#fff'); if (can) { g.strokeStyle = 'rgba(240,138,36,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 17 + Math.sin(T * 5) * 3, 0, TAU); g.stroke(); } }
    const [gx, gy] = at(s.g), [cx, cy] = at(s.c); park(g, gx, gy); if (!(p && p.got)) dummy(g, cx, cy + 10, .62, { t: T * .6 }); const a = p ? at(p.way[p.j]) : at(s.a), b = p && p.way[p.j + 1] != null ? at(p.way[p.j + 1]) : a, k = p ? p.p : 0; mini(g, mix(a[0], b[0], k), mix(a[1], b[1], k), 0, p && b !== a ? Math.atan2(b[1] - a[1], b[0] - a[0]) : 0); if (!small(g)) { pill(g, '놀이공원', gx, gy + 44, '#6d3fd6', 15); if (!p) { pill(g, '손님', cx, cy + 34, '#9d2743', 15); pill(g, '택시', at(s.a)[0], at(s.a)[1] + 36, CD[0], 15); } } return;
  }
  labels(g, s); const [hx, hy] = at(CH), lit = s.sel && s.sel[0] === 't';
  for (let n = 0; n < N; n++) { const [x, y] = at(n); dot(g, x, y, 11, s.i === 2 ? '#0f1822' : INK); dot(g, x, y, 8, '#fff'); }
  for (const c of s.cars) if (c.way.length > 1 && c.st !== 'charge') { line(g, [seat(s, c), ...c.way.slice(1).map(at)], '#fff', 8), line(g, [seat(s, c), ...c.way.slice(1).map(at)], CC[c.k], 4.5); if (c.who && c.st === 'ride') { const [x, y] = at(c.who.to); fill(g, P2(r => { r.arc(x, y - 30, 13, Math.PI * .85, Math.PI * 2.15); r.lineTo(x, y - 4); r.closePath(); }), CC[c.k], '#fff', 2.5); dot(g, x, y - 30, 5, '#fff'); } }
  plug(g, hx, hy + 26, lit && T % 1 < .6); if (!small(g)) pill(g, '충전소', hx, hy + 62, '#15803d', 14);
  for (const c of s.cust) if (c.st === 'wait' || c.st === 'call') { const [x, y] = at(c.n), k = clamp(1 - c.wait / WAIT[s.i], 0, 1), on = s.sel && s.sel[0] === 'c' && s.sel[1] === c.id; dot(g, x, y - 30, 32, on || (lit && c.st === 'wait') ? '#fff3b0' : 'rgba(255,255,255,.94)'); g.strokeStyle = c.st === 'call' ? '#94a3b8' : k > .5 ? '#16a34a' : k > .25 ? '#e8a522' : '#dc2626'; g.lineWidth = 6; g.beginPath(); g.arc(x, y - 30, 32, -TAU / 4, -TAU / 4 + TAU * (c.st === 'call' ? 1 : k)); g.stroke(); dummy(g, x, y - 8, .48, { c: c.c, t: k < .4 ? T : 0 }); }
  for (const c of s.cars) { const [x, y] = seat(s, c); mini(g, x, y, c.k, c.way.length > 1 ? dir(c.way[0], c.way[1]) : 0, { n: 1, b: c.b, sel: s.sel && s.sel[0] === 't' && s.sel[1] === c.k }); if (c.st === 'help') { const q = 1 + Math.sin(T * 8) * .08; dot(g, x, y - 38, 20 * q, '#dc2626'); tx(g, '?', x, y - 37, 26, '#fff', { min: 9 }); } }
  for (const p of s.pops) { g.globalAlpha = clamp(2.4 - p.t * 1.6, 0, 1); pill(g, p.s, p.x, p.y - 46 - p.t * 18, p.no ? '#dc2626' : '#16a34a', 17); g.globalAlpha = 1; }
  if (s.i === 2) rain(g, T, 70);
  if (!s.on && !s.made) pill(g, '영업 시작을 누르세요', 350, 260, 'rgba(31,45,56,.92)', 21);
}
/* 안내 창 그림 */
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
