/* 화성 기지 ① 탐사차 보내기: 전파가 늦게 가서 바로바로 몰 수 없다. 사진으로 본 곳을 살펴 갈 길을 한꺼번에 보낸다(한 번에 하루).
   칸 11×7, 탐사차는 둘레 2칸까지 본다. 바위에 부딪히면 하루, 모래에 빠지면 이틀을 더 쓴다. par: 본 곳만 다니는 조심스러운 탐사차가 쓰는 날 + 1 */
import { TAU, clamp, mix, tx, pill, P2, box, line, dot, fill, pickOne, small, INK, RED, buggy, ice, rocket, earth } from './art.js';

export const NAMES = ['가까운 얼음', '바위 들판', '두 곳 들르기'];
const C = 11, R = 7, S = 60, X0 = 20, Y0 = 76, N = C * R, MAX = 6, SEE = 2.3, at = n => [X0 + S * (n % C) + S / 2, Y0 + S * Math.floor(n / C) + S / 2], far = (a, b) => Math.hypot(a % C - b % C, Math.floor(a / C) - Math.floor(b / C));
const NEAR = Array.from({ length: N }, (_, n) => [n % C ? n - 1 : -1, n % C < C - 1 ? n + 1 : -1, n - C, n + C].filter(q => q >= 0 && q < N));
/* 갈 수 있는 가장 짧은 길. can(칸): 지나갈 수 있는지, 값이 클수록 피한다(0이면 못 감) */
function route(a, goal, can) { const d = { [a]: 0 }, p = {}, q = [a]; while (q.length) { q.sort((x, y) => d[x] - d[y]); const u = q.shift(); if (goal(u)) { const w = [u]; while (w[0] !== a) w.unshift(p[w[0]]); return w; } for (const v of NEAR[u]) { const c = can(v); if (c && !(d[v] <= d[u] + c)) { d[v] = d[u] + c; p[v] = u; if (!q.includes(v)) q.push(v); } } } return null; }
const look = (seen, n) => { for (let k = 0; k < N; k++) if (far(k, n) <= SEE) seen[k] = 1; };
/* 본 곳만 다니며 모르는 곳으로 조금씩 나아가는 탐사차가 며칠 걸리는지 */
function careful(m, start, goals) {
  let at0 = start, days = 0; const seen = {}, todo = [...goals]; look(seen, at0);
  while (todo.length && days < 60) { const g = todo[0], w = route(at0, u => u === g, v => (seen[v] ? (m[v] ? 0 : 1) : 1.6)); if (!w) return 99; let k = 1; while (k < w.length && k <= MAX && seen[w[k]]) k++; at0 = w[k - 1]; days++; look(seen, at0); if (at0 === g) todo.shift(); } return days;
}
function make(i) {
  for (let z = 0; z < 900; z++) {
    const m = Array.from({ length: N }, () => { const r = Math.random(), k = [.2, .32, .27][i]; return r < k * .62 ? 1 : r < k ? 2 : 0; }), start = C * 3, goals = i === 0 ? [pickOne([7 + C, 7 + C * 5, 8 + C * 3])] : i === 1 ? [pickOne([10 + C, 10 + C * 3, 10 + C * 5])] : [pickOne([5 + C, 6]), pickOne([9 + C * 5, 10 + C * 4]), start];
    for (const n of [start, ...goals]) { m[n] = 0; NEAR[n].forEach(q => { if (Math.random() < .7) m[q] = 0; }); } const d = careful(m, start, goals); if (d > 60 || d < [4, 6, 9][i] || d > [6, 9, 14][i]) continue; return { m, start, goals, par: d + 1 };
  } const m = Array(N).fill(0); return { m, start: C * 3, goals: [7 + C], par: 6 };
}
export function fresh(i) { const g = make(i), s = { i, ...g, pos: g.start, plan: [], seen: {}, got: 0, day: 0, sig: null, drive: null, stuck: '', hist: [g.start], t: 0, drag: 0 }; look(s.seen, s.pos); return s; }
const tail = s => (s.plan.length ? s.plan[s.plan.length - 1] : s.pos), busy = s => !!(s.sig || s.drive);
const cell = (x, y) => { const c = Math.floor((x - X0) / S), r = Math.floor((y - Y0) / S); return c >= 0 && c < C && r >= 0 && r < R ? r * C + c : -1; };
export const swipe = s => !busy(s);
function add(s, n, api, quiet) {
  if (n < 0 || !NEAR[tail(s)].includes(n)) return false; if (s.seen[n] && s.m[n]) { if (!quiet) api.tip(s.m[n] === 1 ? '큰 <b>바위</b>가 있어서 못 지나가요.' : '<b>모래 구덩이</b>예요. 돌아가세요.'); return false; }
  if (s.plan.length >= MAX) { if (!quiet) api.tip(`한 번에 <b>${MAX}칸</b>까지만 보낼 수 있어요.`); return false; } s.plan.push(n); return true;
}
export function down(s, x, y, api) { if (busy(s)) return; const n = cell(x, y); if (n < 0) return; api.say(''); if (n === s.pos) { s.plan = []; s.drag = 1; return; } const k = s.plan.indexOf(n); if (k >= 0) { s.plan.length = k + 1; s.drag = 1; return; } s.drag = 1; if (add(s, n, api)) return; if (!NEAR[tail(s)].includes(n)) { const w = route(tail(s), u => u === n, v => (s.seen[v] && !s.m[v] && !s.plan.includes(v) ? 1 : 0)); if (w && s.seen[n]) { for (const q of w.slice(1)) if (!add(s, q, api, 1)) break; } else api.tip('탐사차 <b>바로 옆 칸</b>부터 차례로 이어 주세요.'); } }
/* 빨리 끌어도 지나간 칸이 빠지지 않게 잘게 나눠 따라간다 */
export function move(s, x, y, dx, dy, api) { if (!s.drag || busy(s)) return; const m = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 20)); for (let j = m - 1; j >= 0; j--) trace(s, cell(x - dx * j / m, y - dy * j / m), api); }
function trace(s, n, api) { if (n < 0 || n === tail(s)) return; const k = s.plan.indexOf(n); if (n === s.pos) s.plan = []; else if (k >= 0) s.plan.length = k + 1; else add(s, n, api, 1); api.view(); }
export const up = s => { s.drag = 0; };
export const act = { undo(s) { if (!busy(s)) s.plan.pop(); } };
export function key(s, k, api) { if (busy(s)) return false; if (k === 'Backspace') { s.plan.pop(); return true; } const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -C, ArrowDown: C }[k]; if (!d) return false; const e = tail(s); if ((d === -1 && e % C === 0) || (d === 1 && e % C === C - 1)) return true; add(s, e + d, api); return true; }
export function run(s) { s.sig = { t: 0 }; s.stuck = ''; }
export function tick(s, dt, api) {
  s.t += dt; if (s.sig) { s.sig.t += dt / 1.15; if (s.sig.t >= 1) { s.drive = { k: 0, t: 0 }; s.sig = null; s.day++; api.view(); } return; } const d = s.drive; if (!d) return;
  const n = s.plan[d.k], stop = () => { s.drive = null; s.plan = []; look(s.seen, s.pos); api.view(); };
  if (n == null) { stop(); if (s.got >= s.goals.length) { const k = s.day <= s.par; api.finish(k, k ? `${s.day}일 만에 해냈어요!` : `${s.day}일 걸렸어요. ${s.par}일 안에도 갈 수 있어요.`, '탐사차가 얼음을 싣고 돌아왔어요!', `명령을 묶어 보내 ${s.day}일 만에 두 곳을 다녀왔어요.`); } return; }
  if (s.m[n] === 1 && d.t > .5) { s.day++; s.stuck = 'rock'; s.seen[n] = 1; stop(); return api.tip('안 보이던 <b>바위</b>에 부딪혔어요. 바퀴를 살피느라 하루를 더 썼어요.'); }
  d.t += dt / .3; if (d.t < 1) return; d.t = 0; d.k++; s.pos = n; s.hist.push(n); look(s.seen, n);
  if (s.m[n] === 2) { s.day += 2; s.stuck = 'sand'; s.m[n] = 0; stop(); return api.tip('안 보이던 <b>모래</b>에 빠졌어요. 빠져나오느라 이틀을 더 썼어요.'); }
  if (n === s.goals[s.got]) { s.got++; api.view(); } else if (s.i === 2 && s.got === 0 && n === s.goals[1]) { [s.goals[0], s.goals[1]] = [s.goals[1], s.goals[0]]; s.got = 1; api.view(); }
}
export const chip = s => (s.sig ? '전파 보내는 중' : `${s.day}일째 · ⭐ ${s.par}일 안`);
export function view(s, edit) {
  const b = busy(s); return { run: edit ? '명령 보내기 ▶' : '', off: b || !s.plan.length, ctl: `<p class="md-big">보낼 명령 <b>${s.plan.length}</b><span>/ ${MAX}칸</span><button class="btn sm" data-do="undo"${b || !s.plan.length || !edit ? ' disabled' : ''}>↶ 한 칸 지우기</button></p><p class="md-how">탐사차에서 갈 길을 <b>끌어서</b> 이으세요. 한 번 보낼 때마다 <b>하루</b>가 지나고, 멈춘 뒤에 새 사진이 와요.</p><ul class="se-cost"><li>안 보이는 바위 <b>+1일</b></li><li>안 보이는 모래 <b>+2일</b></li></ul>${s.i === 2 ? `<ul class="tx-res"><li class="${s.got > 0 ? 'ok' : ''}">${s.got > 0 ? '✓' : '·'} 첫 번째 얼음</li><li class="${s.got > 1 ? 'ok' : ''}">${s.got > 1 ? '✓' : '·'} 두 번째 얼음</li><li class="${s.got > 2 ? 'ok' : ''}">${s.got > 2 ? '✓' : '·'} 로켓으로 돌아오기</li></ul>` : ''}` };
}
/* ---------- 그림 ---------- */
function rock(g, x, y, h) { fill(g, P2(p => { p.moveTo(x - 23, y + 17); p.lineTo(x - 19, y - 6 - h % 5); p.lineTo(x - 5, y - 21); p.lineTo(x + 13, y - 15 + h % 6); p.lineTo(x + 24, y + 6); p.lineTo(x + 20, y + 18); p.closePath(); }), '#7f4a34', '#4b2415', 3); line(g, [[x - 5, y - 19], [x - 1, y + 2], [x + 16, y + 8]], 'rgba(255,220,190,.4)', 3); }
function pit(g, x, y) { fill(g, P2(p => p.ellipse(x, y + 3, 26, 20, 0, 0, TAU)), '#e9bd84', '#b67a3f', 2.5); for (const k of [18, 11, 4]) { g.strokeStyle = 'rgba(150,90,40,.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + 5, k, k * .66, 0, 0, TAU); g.stroke(); } }
export function draw(g, s, T, o = {}) {
  g.fillStyle = '#1d2740'; g.fillRect(-600, -10, 1900, Y0 + 10); for (let i = 0; i < 50; i++) dot(g, (i * 83 % 1500) - 400, 6 + (i * 37) % 62, 1 + i % 2 * .7, 'rgba(255,255,255,.7)');
  const ex = 250, ey = 38, mx = 520; earth(g, ex, ey, 20); dot(g, mx, ey, 17, RED); g.fillStyle = 'rgba(110,45,20,.4)'; g.beginPath(); g.arc(mx - 5, ey - 4, 5, 0, TAU); g.arc(mx + 6, ey + 6, 3.5, 0, TAU); g.fill(); g.setLineDash([3, 9]); line(g, [[ex + 28, ey], [mx - 26, ey]], 'rgba(255,255,255,.45)', 2.5); g.setLineDash([]);
  if (s.sig || s.back) { const k = s.sig ? s.sig.t : .5, x = mix(ex + 30, mx - 28, clamp(k, 0, 1)); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,214,64,${1 - i * .3})`; g.lineWidth = 3.5; g.beginPath(); g.arc(x - i * 9, ey, 9, -.8, .8); g.stroke(); } }
  g.fillStyle = '#d9835a'; g.fillRect(-600, Y0, 1900, 520);
  for (let n = 0; n < N; n++) { const [x, y] = at(n), v = s.seen[n] || o.all; g.fillStyle = v ? ((n % C + Math.floor(n / C)) % 2 ? '#e09469' : '#db8b5f') : (n % C + Math.floor(n / C)) % 2 ? '#8a5138' : '#834b33'; g.fillRect(x - S / 2, y - S / 2, S, S); if (!v) { tx(g, '?', x, y + 1, 21, 'rgba(255,235,220,.22)', { min: 8 }); continue; } const h = (n * 37) % 11; dot(g, x - 18 + h * 3, y + 16 - h, 2.4, 'rgba(110,45,20,.35)'); if (s.m[n] === 1) rock(g, x, y, h); else if (s.m[n] === 2) pit(g, x, y); }
  line(g, s.hist.map(at), 'rgba(90,35,15,.4)', 9); const hx = at(s.start); rocket(g, hx[0], hx[1] + 24, .5);
  s.goals.forEach((n, k) => { if (s.i === 2 && k === 2) { if (s.got === 2) { const [x, y] = at(n), q = 24 + Math.sin(T * 5) * 3; g.strokeStyle = '#ffd640'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke(); } return; } if (k < s.got) return; const [x, y] = at(n); dot(g, x, y, 27, 'rgba(255,255,255,.35)'); ice(g, x, y + 16, .95); });
  const d = s.drive, a = at(s.pos), b = d && s.plan[d.k] != null ? at(s.plan[d.k]) : a, k = d ? d.t : 0, rx = mix(a[0], b[0], k), ry = mix(a[1], b[1], k);
  if (s.plan.length) { const w = [[rx, ry], ...s.plan.slice(d ? d.k : 0).map(at)]; line(g, w, INK, 15); line(g, w, '#ffd640', 9); if (!d) s.plan.forEach((n, j) => { const [x, y] = at(n); dot(g, x, y, 14, INK); dot(g, x, y, 11.5, s.seen[n] ? '#ffd640' : '#fff'); tx(g, String(j + 1), x, y + 1, 15, INK, { min: 8 }); }); }
  if (!busy(s) && s.plan.length < MAX && !o.quiet && s.got < s.goals.length) for (const n of NEAR[tail(s)]) if (n !== s.pos && !s.plan.includes(n) && !(s.seen[n] && s.m[n])) { const [x, y] = at(n); g.strokeStyle = 'rgba(255,240,190,.9)'; g.lineWidth = 2.5; g.setLineDash([6, 6]); g.stroke(box(x - 25, y - 25, 50, 50, 9)); g.setLineDash([]); }
  g.strokeStyle = 'rgba(255,255,255,.55)'; if (!d && !s.sig) { g.lineWidth = 2; g.beginPath(); g.arc(rx, ry, SEE * S, 0, TAU); g.stroke(); } buggy(g, rx, ry + 20, .86, { t: d ? T * 2 : 0, flip: d && b[0] < a[0] }); if (s.got && s.i === 2 || s.got === s.goals.length) ice(g, rx - 12, ry - 14, .42);
  if (!small(g) && s.sig) pill(g, '몇 분에서 20분쯤 걸려요', 385, 62, 'rgba(255,255,255,.92)', 13, INK);
}
export const still = (i, f, o) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3, { quiet: 1, ...o }); };
