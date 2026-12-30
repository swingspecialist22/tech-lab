/* 미래 병원 ① 수술 로봇: 떨리는 손과 로봇 팔로 과일 껍질 꿰매기.
   바늘은 끈 만큼만 움직인다(손가락이 가리지 않게). 바늘이 움직이는 거리 = 손이 움직인 거리 × 크게 보기 × 줄이기, 손떨림도 똑같이 줄어든다. */
import { TAU, clamp, ease, mix, tx, pill, P2, box, line, dot, fill, INK, meter, choice, small } from './kit.js';

export const NAMES = ['손으로', '포도', '블루베리'];
const SC = [['그대로', 1], ['3분의 1', 1 / 3], ['10분의 1', .1]], N = 8, OFF = 22, HIT = 13, SAFE = 44, GOAL = 80;
const GAIN = [2, 2, 3.2], TIME = [14, 45, 50], SHAKE = 12;
const SEAM = [u => [205 + 290 * u, 268 - 24 * Math.sin(Math.PI * u)], u => [205 + 290 * u, 268 - 24 * Math.sin(Math.PI * u)], u => [220 + 260 * u, 268 + 30 * Math.sin(TAU * u)]];
const normal = (i, u) => { const a = SEAM[i](u - .01), b = SEAM[i](u + .01), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
const at = (i, j) => { const u = (j + .5) / N, [x, y] = SEAM[i](u), [nx, ny] = normal(i, u), s = j % 2 ? OFF : -OFF; return [x + nx * s, y + ny * s]; };
const far = (i, p) => { let m = 1e9; for (let k = 0; k <= 30; k++) { const [x, y] = SEAM[i](k / 30); m = Math.min(m, Math.hypot(p[0] - x, p[1] - y)); } return m; };
let keep = { sc: 0, calm: 0 }; // 앞 게임에서 맞춘 로봇 설정

export function fresh(i) { if (i < 2) keep = { sc: 0, calm: 0 }; const [x, y] = at(i, 0); return { i, go: !i, ...keep, p: [x - 30, y - 8], tip: [x - 30, y - 8], done: 0, stay: 0, life: 100, left: TIME[i], cool: 0, juice: [], hold: false, tt: 0, hand: [0, 0], trace: [] }; }
const again = s => { const f = fresh(s.i); Object.assign(s, f, { sc: s.sc, calm: s.calm, go: false }); };
const gain = s => GAIN[s.i] * SC[s.sc][1];
export const swipe = () => true;
export function down(s) { s.hold = true; }
export function move(s, dx, dy) { if (!s.hold) return; const k = gain(s); s.p = [clamp(s.p[0] + dx * k, 70, 630), clamp(s.p[1] + dy * k, 80, 440)]; s.hand = [s.hand[0] + dx, s.hand[1] + dy]; }
export function up(s) { s.hold = false; }

export function tick(s, dt, api) {
  s.tt += dt; s.cool -= dt; s.juice = s.juice.filter(d => { d.t += dt; return d.t < 6; });
  const q = SHAKE * (s.hold ? 1 : .25), w = [q * (.62 * Math.sin(s.tt * 53) + .38 * Math.sin(s.tt * 71 + 1)), q * (.6 * Math.sin(s.tt * 59 + 2) + .4 * Math.sin(s.tt * 43))], k = gain(s) * (s.calm ? .1 : 1);
  s.tip = [s.p[0] + w[0] * k, s.p[1] + w[1] * k];
  if (s.hold) { s.trace.push([s.hand[0] + w[0], s.hand[1] + w[1], s.tip[0], s.tip[1]]); if (s.trace.length > 80) s.trace.shift(); }
  if (!s.go || s.done >= N) return;
  if (s.i || s.hold) s.left -= dt;
  if (s.hold) {
    const [x, y] = at(s.i, s.done), d = Math.hypot(s.tip[0] - x, s.tip[1] - y); s.stay = d < HIT ? s.stay + dt : Math.max(0, s.stay - dt * .5);
    if (s.stay > .22) { s.done++; s.stay = 0; if (s.i ? s.done === N : s.done === 3) return end(s, api); api.view(); }
    if (far(s.i, s.tip) > SAFE && s.cool <= 0) { s.cool = .6; s.life = Math.max(0, s.life - 6); s.hurt = 1; s.juice.push({ x: s.tip[0], y: s.tip[1], t: 0 }); if (s.i && s.life <= 20) { again(s); api.tip('껍질이 너무 많이 긁혔어요. <b>로봇 설정</b>을 바꿔서 다시 해 보세요.'); } api.view(); }
  }
  if (s.left <= 0) { if (!s.i) return end(s, api); again(s); api.tip('시간이 다 됐어요. <b>로봇 설정</b>을 바꿔서 다시 해 보세요.'); api.view(); }
}
function end(s, api) {
  s.go = false; s.hold = false;
  if (!s.i) return api.finish(true, s.done < 3 ? `${s.done ? s.done + '땀밖에 못 꿰맸어요' : '한 땀도 못 꿰맸어요'}. 손으로는 어려워요.` : s.life < 100 ? '겨우 세 땀을 꿰맸는데 껍질이 긁혔어요. 손으로는 어려워요.' : '겨우 세 땀을 꿰맸어요. 바늘이 계속 흔들려서 어려워요.');
  keep = { sc: s.sc, calm: s.calm }; const n = s.i === 1 ? '포도를' : '블루베리를';
  api.finish(s.life >= GOAL, `${n} 꿰맸어요!`, '작은 블루베리까지 꿰맸어요!', `블루베리 상태를 ${s.life}%로 지키며 여덟 땀을 꿰맸어요.`);
}
export const act = { sc(s, v) { s.sc = +v; }, calm(s, v) { s.calm = +v; } };
export const run = (s, api) => { s.go = true; s.left = TIME[s.i]; api.view(); };
export const chip = s => (s.i ? `${s.done} / ${N}땀 · ${Math.ceil(s.left)}초` : `맨손 · ${s.done}땀`);
export function view(s, edit) {
  if (!s.i) return { ctl: '<p class="md-how">바늘을 끌어 <b>반짝이는 점</b>에 잠깐 멈추면 한 땀이 꿰매져요.</p><p class="md-how">바늘이 상처에서 멀어지면 껍질이 긁혀요.</p>' };
  return { run: s.go || !edit ? '' : '수술 시작 ▶', ctl: meter('과일 상태', s.life, GOAL) + `<p class="md-l">움직임 줄이기</p>${choice('sc', SC.map(([n], i) => [i, n]), s.sc, !edit)}<p class="md-l">떨림 막기</p>${choice('calm', [[0, '끄기'], [1, '켜기']], s.calm, !edit)}<p class="md-how">설정은 수술하면서도 바꿀 수 있어요.</p>` };
}

/* ---------- 그림 ---------- */
function fruit(g, i, done) {
  g.fillStyle = 'rgba(20,60,70,.18)'; g.beginPath(); g.ellipse(356, 440, 230, 26, 0, 0, TAU); g.fill();
  const b = i === 2, c = g.createRadialGradient(270, 170, 20, 350, 268, 270); (b ? ['#8fa6e6', '#4d64b5', '#263573'] : ['#c79be0', '#8450ab', '#472765']).forEach((q, k) => c.addColorStop([0, .5, 1][k], q));
  if (b) fill(g, P2(p => { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, r = k % 2 ? 26 : 44; p[k ? 'lineTo' : 'moveTo'](122 + Math.cos(a) * r * .5, 268 + Math.sin(a) * r); } p.closePath(); }), '#33447f', '#1e2a57', 3); else { line(g, [[128, 262], [84, 240], [52, 246]], '#6c7f3a', 13); line(g, [[128, 262], [84, 240], [52, 246]], '#8fa64e', 7); }
  fill(g, P2(p => p.ellipse(352, 268, b ? 222 : 238, b ? 176 : 164, 0, 0, TAU)), c, b ? '#1e2a57' : '#371d50', 4);
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(262, 168, 66, 22, -.35, 0, TAU); g.fill();
  const up = [], dn = []; for (let k = 0; k <= 40; k++) { const u = k / 40, [x, y] = SEAM[i](u), [nx, ny] = normal(i, u), w = 17 * Math.pow(Math.sin(Math.PI * u), .6) * (1 - .88 * ease((done + .4 - u * N) / 1.2)); up.push([x - nx * w, y - ny * w]); dn.unshift([x + nx * w, y + ny * w]); }
  fill(g, P2(p => { [...up, ...dn].forEach(([x, y], k) => (k ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); }), b ? '#d7e2b8' : '#dcefad', b ? '#18224a' : '#2c1541', 4);
}
function metal(g, a, w) { line(g, a, '#4d5b66', w + 5); line(g, a, '#c5ced6', w); line(g, a.map(([x, y]) => [x - w * .18, y - w * .18]), '#eef2f5', w * .28); }
function needle(g, [x, y]) { g.lineCap = 'round'; for (const [c, w] of [['#4d5b66', 7], ['#f4f7f9', 3.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 26, x + 34, y - 34); g.stroke(); } }
function robot(g, [x, y], on) { metal(g, [[760, -60], [x + 92, y - 96]], 25); metal(g, [[x + 92, y - 96], [x + 48, y - 48]], 17); dot(g, x + 92, y - 96, 16, '#4d5b66'); dot(g, x + 92, y - 96, 10, on ? '#22c55e' : '#94a3b8'); for (const q of [-1, 1]) line(g, [[x + 50, y - 50], [x + 34 + q * 5, y - 34 - q * 5]], '#4d5b66', 8); }
function glove(g, [x, y]) { const c = '#8ec9d6', d = '#3f7f8e', part = (a, w) => { const p = a.map(([u, v]) => [x + u, y + v]); line(g, p, d, w + 6); line(g, p, c, w); };
  part([[330, 320], [168, 112]], 78); part([[176, 46], [150, 2], [120, 14]], 27); part([[158, 34], [126, -14], [96, 2]], 27); part([[146, 88], [112, 62]], 84); part([[138, 26], [92, -30], [38, -34]], 27); part([[104, 86], [62, 34], [36, -14]], 28); }
function traces(g, s) {
  [['내 손', 0, '#e07a2f', 12], [small(g) ? '로봇' : '로봇 팔', 2, '#2563eb', 128]].forEach(([n, k, c, x]) => {
    fill(g, box(x, 392, 108, 100, 10), 'rgba(255,255,255,.93)', '#9db7bb', 2); tx(g, n, x + 54, 408, 15, c);
    g.save(); g.clip(box(x + 3, 418, 102, 71, 8)); const e = s.trace[s.trace.length - 1]; if (e) { line(g, s.trace.map(q => [x + 54 + (q[k] - e[k]) * .7, 454 + (q[k + 1] - e[k + 1]) * .7]), c, 3); dot(g, x + 54, 454, 5, c); } else dot(g, x + 54, 454, 5, c); g.restore();
  });
}
export function draw(g, s, T) {
  g.fillStyle = '#cfe4e4'; g.fillRect(-600, 0, 1900, 504); g.strokeStyle = 'rgba(90,140,145,.22)'; g.lineWidth = 2; for (let k = -600; k < 1300; k += 40) { g.beginPath(); g.moveTo(k, 0); g.quadraticCurveTo(k + 26, 250, k - 8, 504); g.stroke(); }
  fruit(g, s.i, s.done); s.juice.forEach(d => { g.globalAlpha = clamp(6 - d.t, 0, 1); line(g, [[d.x - 12, d.y - 7], [d.x + 10, d.y + 8]], '#f3d9ff', 5); dot(g, d.x + 6, d.y + 12 + Math.min(50, d.t * 26), 7, s.i === 2 ? '#7c93e0' : '#c06fdc'); g.globalAlpha = 1; });
  const P = Array.from({ length: s.done }, (_, j) => at(s.i, j)); if (P.length) { line(g, [...P, ...(s.done < N ? [s.tip] : [])], '#0f3b44', 6); line(g, [...P, ...(s.done < N ? [s.tip] : [])], '#7de3f4', 3.4); }
  for (let j = 0; j < N; j++) { const [x, y] = at(s.i, j); if (j < s.done) dot(g, x, y, 5, '#eafcff'); else if (j === s.done) { const r = HIT + 4 + Math.sin(T * 5) * 2; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); dot(g, x, y, 5.500, '#ffe15a'); if (s.stay > 0) { g.strokeStyle = '#22c55e'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(s.stay / .22, 0, 1)); g.stroke(); } } else dot(g, x, y, 4, 'rgba(255,255,255,.55)'); }
  if (s.i) { metal(g, [[-60, -40], [118, 128]], 25); metal(g, [[118, 128], [158, 172]], 17); dot(g, 118, 128, 16, '#4d5b66'); dot(g, 118, 128, 10, '#22c55e'); needle(g, s.tip); robot(g, s.tip, s.hold); traces(g, s); } else { needle(g, s.tip); glove(g, s.tip); }
  if (!s.hold && s.go && s.done < N) pill(g, '여기를 눌러서 끌어요', clamp(s.tip[0] + 10, 150, 560), clamp(s.tip[1] + 42, 60, 380), INK, 17);
}
export const demo = (i, o = {}) => ({ ...fresh(i), go: false, ...o });
export { at, N };
