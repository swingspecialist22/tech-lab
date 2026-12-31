/* 기술 실습실 · 수송 › 자율주행 택시 코딩 (도로와 택시). 화면 없이도 돌릴 수 있게 계산과 그림을 나눔.
   길이는 px(10px = 1m), X는 택시 앞 끝의 자리. 택시는 앞 25m까지 본다. 시속 40km = 240px/s, 천천히 = 시속 25km */
import { TAU, clamp, tx, pill, P2, box, poly, line, dot, fill, INK, rnd, shuffle, small, cab, dummy, lamp, flag, road, RY } from './art.js';

export const SEE = 250, FAST = 240, SLOW = 150, LIMIT = 185, kmh = v => Math.round(v / 6);
const NOSE = 262, CY = 303, CS = .9, HALF = 79; // 화면에서 택시 앞 끝, 차로 가운데, 크기, 차 길이의 반
export const DO = { go: ['가기', '#15803d'], slow: ['천천히', '#a16207'], stop: ['멈추기', '#b91c1c'], pick_up: ['태우기', '#6d3fd6'], drop_off: ['내려 주기', '#6d3fd6'] };
const PAL = ['#ef5b7b', '#8b6fc4', '#3d9c86', '#4a8fe7'];

/* ---------- 길 만들기 ---------- */
const man = (x, c = 0) => ({ k: 'man', x, y: 372, c: PAL[c % 4], t: -1 }), light = (x, seq) => ({ k: 'light', x, seq, t: -1 }), zone = (x, w) => ({ k: 'zone', x, w });
export function course(key) {
  let l = [], end = 0;
  if (key === 'look') { l = [man(560 + rnd(0, 70), 0), man(1240 + rnd(0, 130), 1)]; end = 1800; }
  if (key === 'light') { shuffle(['red', 'green', 'yellow']).forEach((s, i) => l.push(light(520 + i * 620 + rnd(0, 50), s))); end = 2330; }
  if (key === 'first') { // 두 가지가 한꺼번에 보이는 곳 셋: 초록불+사람, 학교 앞+사람, 학교 앞+초록불
    shuffle([0, 1, 2]).forEach((s, i) => { const x = 520 + i * 800; if (!s) l.push(light(x + 60, 'green'), man(x + 118, 0)); else if (s === 1) l.push(zone(x, 460), man(x + 290, 1)); else l.push(zone(x, 500), light(x + 260, 'green')); }); end = 2860;
  }
  if (key === 'work') { l = [{ k: 'rider', x: 560, n: 0 }, light(1080 + rnd(0, 60), 'red'), { k: 'drop', x: 1600, n: 0 }, man(2225 + rnd(0, 25), 2), { k: 'rider', x: 2350, n: 1 }, { k: 'drop', x: 2980, n: 1 }]; end = 3420; }
  return { key, l, end, X: 0, v: 0, cmd: null, t: 0, last: null, why: null, by: {}, job: null, seat: null, stall: 0, waits: 0, rode: 0, done: false, fail: null, pops: [] };
}

/* ---------- 택시가 알아보는 것 ---------- */
const crossing = m => m.t >= 0 && !m.off;
const color = s => (s.seq === 'green' ? 'green' : s.seq === 'red' ? (s.t > 3.2 ? 'green' : 'red') : s.t < 0 ? 'green' : s.t < 3 ? 'yellow' : s.t < 5.2 ? 'red' : 'green');
const lit = (R, c) => R.l.some(s => { const d = s.x - R.X; return s.k === 'light' && d > 0 && d <= SEE && color(s) === c; });
export const EYE = {
  '사람': R => R.l.some(m => m.k === 'man' && crossing(m) && m.x > R.X - 20 && m.x - R.X <= SEE + 4),
  '빨간불': R => lit(R, 'red'), '노란불': R => lit(R, 'yellow'), '초록불': R => lit(R, 'green'),
  '학교 앞': R => R.l.some(z => z.k === 'zone' && R.X > z.x - SEE && R.X < z.x + z.w),
  '손님': R => !!R.l.find(p => p.k === 'rider' && !p.got && p.x - R.X <= SEE && R.X < p.x + 150),
  '내릴 곳': R => !!R.l.find(p => p.k === 'drop' && R.seat === p.n && p.x - R.X <= SEE && R.X < p.x + 150)
};
export const seen = R => Object.keys(EYE).filter(k => EYE[k](R));

/* ---------- 명령 ---------- */
export function order(R, cmd, line) {
  R.last = { cmd, line, why: R.why }; R.cmd = cmd; for (const [k, w, ok] of [['man', '사람', 'stop'], ['miss', '손님', 'pick_up'], ['over', '내릴 곳', 'drop_off']]) if (cmd !== ok && EYE[w](R)) R.by[k] = R.last; // 보이는데 다른 일을 한 줄
  if (cmd === 'pick_up' || cmd === 'drop_off') { const p = R.l.find(q => q.k === (cmd === 'pick_up' ? 'rider' : 'drop') && !q.got && (cmd === 'pick_up' || R.seat === q.n) && q.x - R.X <= SEE && R.X < q.x + 150); if (!p) return null; R.job = { cmd, p, t: 0, on: false }; return R.job; }
  return true;
}
/* 멈출 자리: 앞에 보이는 사람이나 신호 가운데 가장 가까운 곳 앞 */
const target = R => { let x = 1e9; for (const s of R.l) { if (s.k === 'man' && crossing(s) && s.x - 58 > R.X - 30) x = Math.min(x, s.x - 66); if (s.k === 'light' && s.x > R.X && s.x - R.X <= SEE && color(s) !== 'green') x = Math.min(x, s.x - 10); } return x; };
const to = (v, w, up, down, dt) => (v < w ? Math.min(w, v + up * dt) : Math.max(w, v - down * dt));

export function step(R, dt) {
  R.t += dt; R.pops.forEach(p => { p.t += dt; }); R.pops = R.pops.filter(p => p.t < 1.6);
  for (const m of R.l) if (m.k === 'man') { if (m.fly != null) { m.fly = Math.min(1, m.fly + dt * 1.3); continue; } if (m.t < 0 && m.x - R.X <= SEE && !R.done) { m.t = 0; R.waits++; } if (m.t >= 0 && !m.gone) { m.t += dt; m.y -= (m.y > 238 ? 38 : 100) * dt; if (m.y < 160) m.off = true; if (m.y < 126) { m.y = 126; m.gone = true; } } } else if (m.k === 'light') { if (m.t < 0 && m.x - R.X <= SEE) m.t = 0; if (m.t >= 0) m.t += dt; } else if (m.k === 'drop' && m.out != null) m.out = Math.min(1, m.out + dt * .8);
  if (R.fail) { R.v = to(R.v, 0, 0, 700, dt); R.X += R.v * dt; return; }
  const was = R.X, j = R.job;
  if (R.done) R.v = to(R.v, 0, 0, 260, dt);
  else if (j) {
    const d = j.p.x + HALF - R.X;
    if (!j.on) { R.v = Math.min(to(R.v, FAST, 260, 400, dt), Math.sqrt(2 * 230 * Math.max(0, d))); if (d < 1.5) { R.v = 0; j.on = true; } }
    else { j.t += dt; if (j.t > 1.5) { if (j.cmd === 'pick_up') { j.p.got = true; R.seat = j.p.n; } else { j.p.got = true; j.p.out = 0; R.seat = null; R.rode++; R.pops.push({ x: j.p.x, t: 0, s: '고마워요!' }); } R.job = null; R.cmd = null; j.done = true; } }
  }
  else if (R.cmd === 'go') R.v = to(R.v, FAST, 260, 300, dt);
  else if (R.cmd === 'slow') R.v = to(R.v, SLOW, 260, 300, dt);
  else { const d = target(R) - R.X, a = d < 8 ? 900 : d > 400 ? 330 : clamp(R.v * R.v / (2 * d), 60, 900); R.v = to(R.v, 0, 0, a, dt); }
  R.X += R.v * dt;
  /* 사고와 잘못 */
  const bad = (k, o) => { if (R.by[k]) R.last = R.by[k]; R.fail = { k, ...R.last, ...o, v: R.v }; R.job = null; };
  for (const m of R.l) {
    if (m.k === 'man' && crossing(m) && R.X > m.x - 16 && R.X - 156 < m.x + 14 && Math.abs(m.y - 12 - CY) < 48 && R.v > 8) { m.fly = 0; return bad('man'); }
    if (m.k === 'light' && was < m.x + 4 && R.X >= m.x + 4) { const c = color(m); if (c !== 'green') return bad(c); }
    if (m.k === 'zone' && R.X > m.x + 60 && R.X < m.x + m.w && R.v > LIMIT) return bad('zone');
    if (m.k === 'rider' && !m.got && !j && R.X > m.x + 170) return bad('miss');
    if (m.k === 'drop' && R.seat === m.n && !j && R.X > m.x + 170) return bad('over');
  }
  const why = R.job || R.done || EYE['사람'](R) || lit(R, 'red') || lit(R, 'yellow');
  R.stall = R.v < 3 && !why ? R.stall + dt : 0; if (R.stall > 2.4) return bad('stall', { see: seen(R) });
  if (R.X >= R.end && !R.done) { R.done = true; R.time = R.t; }
}

/* ---------- 그림 ---------- */
function walk(g, x) { g.fillStyle = '#f4f1e8'; for (let y = RY[0] + 14; y < RY[2] - 14; y += 24) g.fillRect(x - 30, y, 60, 12); }
function sign(g, x, y) { line(g, [[x, y], [x, y + 46]], '#6b7580', 5); dot(g, x, y, 24, '#dc2626'); dot(g, x, y, 17, '#fff'); tx(g, '30', x, y + 1, 18, '#1f2937', { min: 9 }); }
function school(g, x, y) { fill(g, box(x - 62, y - 34, 124, 44, 4), '#f3d9a4', '#9a6b2c', 2.5); fill(g, poly([[x - 24, y - 34], [x, y - 58], [x + 24, y - 34]]), '#c9603f', '#7d3219', 2.5); g.fillStyle = '#6fa8c7'; for (const q of [-46, -24, 14, 36]) g.fillRect(x + q, y - 24, 13, 13); g.fillStyle = '#8a5a2c'; g.fillRect(x - 7, y - 12, 14, 22); dot(g, x, y - 43, 5, '#fff'); }
export function draw(g, R, T, o = {}) {
  const X = R.X, at = x => NOSE + x - X, near = x => at(x) > -700 && at(x) < 1400, lite = small(g);
  road(g, X, 1);
  for (const s of R.l) if (near(s.x)) { const x = at(s.x);
    if (s.k === 'zone') { g.fillStyle = 'rgba(196,72,48,.62)'; g.fillRect(x, RY[0] + 9, s.w, RY[2] - RY[0] - 18); tx(g, '학교 앞', x + 76, RY[1] + 52, 30, '#fff', { min: 9 }); sign(g, x + 6, 72); school(g, x + 150, 106); }
    if (s.k === 'man') walk(g, x);
    if (s.k === 'light') { walk(g, x + 58); g.fillStyle = '#fff'; g.fillRect(x, RY[1] + 6, 8, RY[2] - RY[1] - 16); }
  }
  const e = at(R.end); if (e < 1400) { for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) { g.fillStyle = (i + k) % 2 ? '#1f2937' : '#fff'; g.fillRect(e + k * 14, RY[0] + 9 + i * 15.5, 14, 15.5); } flag(g, e + 14, RY[0] - 18, '#16a34a', T); pill(g, '도착', e + 30, RY[0] - 74, '#15803d', 19, '#fff', 1); }
  /* 택시가 보는 곳 */
  const hot = seen(R).length > 0, c = g.createLinearGradient(NOSE, 0, NOSE + SEE, 0); c.addColorStop(0, hot ? 'rgba(255,196,40,.55)' : 'rgba(255,240,150,.42)'); c.addColorStop(1, hot ? 'rgba(255,196,40,.16)' : 'rgba(255,240,150,.08)'); g.fillStyle = c; g.fill(poly([[NOSE - 4, CY - 22], [NOSE + SEE, CY - 96], [NOSE + SEE, CY + 88], [NOSE - 4, CY + 22]]));
  for (const s of R.l) if (near(s.x) && s.k === 'light') { const x = at(s.x) + 58; line(g, [[x, 96], [x, RY[0] - 6]], '#6b7580', 6); lamp(g, x, 92, color(s), 1.25); }
  const riding = R.job && R.job.on ? R.job : null;
  for (const s of R.l) if (near(s.x)) { const x = at(s.x);
    if (s.k === 'rider' && !s.got) { const k = riding && riding.p === s ? clamp(riding.t / 1.1, 0, 1) : 0; if (k < 1) dummy(g, x, 402 - k * 62, .92, { c: PAL[s.n * 3], t: T }); if (!k) pill(g, '손님', x, 430, '#9d2743', 17, '#fff', 1); }
    if (s.k === 'drop') { if (!s.got) { flag(g, x - 8, 412, '#6d3fd6', T); pill(g, '내릴 곳', x, 434, '#6d3fd6', 17, '#fff', 1); } if (s.out != null) dummy(g, x, 340 + s.out * 62, .92, { c: PAL[s.n * 3], t: T }); }
  }
  const p = riding && riding.cmd === 'drop_off' ? riding : null, cx = NOSE - HALF; cab(g, cx, CY, CS, { brake: R.v < 4 || (R.cmd === 'stop' && R.v > 0) });
  if (R.seat != null) { dot(g, cx - 38, CY, 13, INK); dot(g, cx - 38, CY, 11, PAL[R.seat * 3]); dot(g, cx - 35, CY - 4, 1.8, '#3a1420'); dot(g, cx - 35, CY + 4, 1.8, '#3a1420'); } if (p) dummy(g, cx, 340 + clamp(p.t - .7, 0, 1) * 40, .9, { c: PAL[p.p.n * 3], t: T });
  for (const m of R.l) if (m.k === 'man' && near(m.x)) { dummy(g, at(m.x), m.y, .95, { c: m.c, t: crossing(m) ? T : 0, fly: m.fly || 0 }); if (m.fly != null) { const x = at(m.x) + 6; fill(g, P2(q => { for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 30 : 56; q[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 1.3, 252 + Math.sin(a) * r); } q.closePath(); }), '#ffdf3f', '#b45309', 3); tx(g, '통!', x, 254, 27, '#b91c1c', { min: 9 }); } }
  for (const q of R.pops) { g.globalAlpha = clamp(2.6 - q.t * 1.7, 0, 1); pill(g, q.s, at(q.x), 318 - q.t * 14, '#16a34a', 18, '#fff', 1); g.globalAlpha = 1; }
  /* 지금 판단: 무엇을 보고 무엇을 하는지 */
  if (R.last && !o.quiet && !R.done) { const [n, col] = DO[R.last.cmd]; pill(g, R.last.why ? `${R.last.why} → ${n}` : n, cx, 226, col, 19); }
  /* 가는 길 */
  if (!o.quiet) { const a = 66, w = 568, y = 480, q = x => a + w * clamp(x / R.end, 0, 1); g.fillStyle = 'rgba(255,255,255,.88)'; g.fill(box(a - 32, y - 15, w + 64, 30, 15)); line(g, [[a, y], [a + w, y]], '#cfd5d3', 7); line(g, [[a, y], [q(X), y]], '#f08a24', 7); for (const s of R.l) if (!lite || s.k !== 'zone') dot(g, q(s.x), y, 5.5, { man: '#ef5b7b', light: '#33413f', zone: '#c44830', rider: '#9d2743', drop: '#6d3fd6' }[s.k]); dot(g, a + w, y, 8, '#15803d'); g.save(); g.translate(q(X), y); cab(g, 0, 0, .2, { bare: 1 }); g.restore(); }
}
/* 안내 창 그림: 길을 만들어 X까지 보낸 모습 */
export function still(key, f) { const R = course(key); f(R); return g => draw(g, R, 1.3, { quiet: 1 }); }
export { man, light };
