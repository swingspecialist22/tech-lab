/* 기술 실습실 · 발명 › 줄 없는 줄넘기 만들기 (그림)
   room: ① 학교 여섯 곳(200x150), plan·bit·thread: ② 제작도와 부품, tool: ② 구멍 뚫기, scene·pose: ③ 돌려 보기(640x540), pair: ④ 완성품 */
const K = '#44403c';
const P = (d, f = 'none', s = K, w = 2, x = '') => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
const C = (x, y, r, f, s = K, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const E = (x, y, a, b, f, s = K, w = 2) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const R = (x, y, w, h, f, s = K, r = 3, sw = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${sw}"/>`;
const T = (x, y, t, z = 14, f = K, a = 'middle') => `<text x="${x}" y="${y}" font-size="${z}" fill="${f}" text-anchor="${a}" font-weight="700" font-family="Pretendard, 'Malgun Gothic', sans-serif">${t}</text>`;
const SKIN = '#fcd9b6';

/* ---------- 앞을 보는 사람: 발끝이 (x, y), 키 100 ---------- */
function kid(x, y, s, o) {
  const [l, r] = o.arms || [[-22, -34], [22, -34]], leg = o.legs || 'M-7-32V-3M7-32V-3', arm = ([a, b], n) => P(`M${n * 12}-58Q${(n * 12 + a) / 2 + n * 5} ${(b - 58) / 2} ${a} ${b}`, 'none', o.c, 8) + C(a, b, 5, SKIN, K, 1.4);
  return `<g transform="translate(${x} ${y}) scale(${s})${o.tilt ? ` rotate(${o.tilt} 0 -40)` : ''}">${P(leg, 'none', '#475569', 9)}${o.back ? '' : arm(l, -1) + arm(r, 1)}${P('M-15-32q-3-32 15-32t15 32z', o.c)}${o.back ? arm(l, -1) + arm(r, 1) : ''}${C(0, -80, 18, SKIN)}${P(o.long ? 'M-19-66q-6-34 19-34t19 34q-3-18-8-22-14 6-24 2-4 6-6 20z' : 'M-18-82q0-19 18-19t18 19q-5-9-12-10-14 4-24 9z', o.hair || '#5b4636')}${C(-6, -79, 1.9, K, K, 0)}${C(6, -79, 1.9, K, K, 0)}${P(o.joy ? 'M-6-72q6 7 12 0' : 'M-5-70h10', 'none', K, 2)}</g>`;
}
const umb = (x, y) => `<g transform="translate(${x} ${y})">${P('M0-50V20', 'none', K, 3)}${P('M-7-44 0-56 7-44 5 8H-5z', '#475569', K, 1.6)}${P('M0-56v-8q0-6 6-6t5 6', 'none', K, 3)}</g>`;
const ROOM = {
  rope: () => R(0, 0, 200, 150, '#dbeefb', 'none', 0, 0) + R(0, 104, 200, 46, '#e8d3a6', 'none', 0, 0) + P('M0 104h200', 'none', '#b99b62', 2) + P('M150 104V52h36v52M150 66h36M162 52v14M174 52v14', 'none', '#94a3b8', 3) + P('M44 74Q18 138 66 134q30-8 24-18-14-4-12 14 40 14 58-6 14-20-2-46', 'none', '#dc2626', 3.5) + kid(88, 134, 1, { c: '#86b7e8', arms: [[-40, -58], [44, -52]], legs: 'M-6-32-12-14-22-5M6-32 20-18 12-3', tilt: 13 }),
  locker: () => R(0, 0, 200, 150, '#f3ead8', 'none', 0, 0) + R(0, 128, 200, 22, '#d9c7a3', 'none', 0, 0) + [0, 1, 2].map(c => [0, 1, 2].map(r => R(66 + c * 40, 6 + r * 41, 38, 39, r === 0 && c === 1 ? '#3f3f46' : '#8fb5cf', K, 2, 1.6) + (r === 0 && c === 1 ? R(112, 22, 7, 22, '#ef4444', K, 1, 1) + R(120, 18, 8, 26, '#facc15', K, 1, 1) + R(129, 24, 7, 20, '#22c55e', K, 1, 1) : C(98 + c * 40, 27 + r * 41, 2, K, K, 0))).join('')).join('') + kid(112, 143, .78, { c: '#f2a7b8', arms: [[-22, -34], [12, -118]], long: 1, back: 1 }),
  tray: () => R(0, 0, 200, 150, '#eef3e2', 'none', 0, 0) + R(0, 126, 200, 24, '#cfd8b8', 'none', 0, 0) + R(116, 18, 66, 112, '#c98f55', K, 3) + R(127, 30, 44, 34, '#dff1fb', K, 2, 1.6) + C(126, 82, 5, '#facc15', K, 1.6) + kid(66, 142, 1, { c: '#a7d7a0', arms: [[-15, -40], [15, -40]], back: 1 }) + R(36, 92, 60, 9, '#cbd5e1', K, 3) + E(52, 91, 10, 4, '#fff', K, 1.4) + E(80, 91, 9, 4, '#f59e0b', K, 1.4),
  umb: () => R(0, 0, 200, 150, '#e6ebf5', 'none', 0, 0) + R(0, 126, 200, 24, '#c4cbdb', 'none', 0, 0) + R(12, 14, 40, 52, '#93a4c4', K, 2) + P('M20 20l-5 11M32 24l-5 11M44 20l-5 11M22 40l-5 11M36 44l-5 11', 'none', '#fff', 2.4) + [96, 114, 132, 150, 168].map(x => umb(x, 108)).join('') + R(84, 92, 98, 42, '#b98a4e', K, 4) + kid(48, 144, .92, { c: '#f6c85f', arms: [[-22, -34], [16, -70]] }) + T(82, 58, '?', 30, '#dc2626'),
  read: () => R(0, 0, 200, 150, '#f4ecdf', 'none', 0, 0) + R(0, 128, 200, 22, '#d6bd92', 'none', 0, 0) + R(118, 14, 70, 114, '#a87c4a', K, 2) + [0, 1, 2].map(r => R(123, 20 + r * 36, 60, 30, '#f7efe0', K, 1, 1.4) + ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7'].map((c, i) => R(126 + i * 11, 27 + r * 36, 9, 23, c, K, 1, 1)).join('')).join('') + kid(58, 126, .95, { c: '#c4a7e7', arms: [[-13, -36], [13, -36]], joy: 1, long: 1, back: 1 }) + P('M58 92q-14-9-28-3v-19q14-6 28 3 14-9 28-3v19q-14-6-28 3zM58 73v19', '#fffdf6', K, 1.8) + R(18, 118, 80, 9, '#c98f55', K, 2) + P('M26 127v18M90 127v18', 'none', K, 4),
  song: () => R(0, 0, 200, 150, '#f6e9ee', 'none', 0, 0) + R(0, 128, 200, 22, '#dcbcc7', 'none', 0, 0) + P('M124 52h60v32h-60z', '#3f3f46') + R(118, 82, 72, 9, '#fff', K, 1, 1.6) + P('M130 82v9M140 82v9M150 82v9M160 82v9M170 82v9M180 82v9', 'none', K, 1.4) + P('M126 91v50M182 91v50', 'none', K, 4) + kid(62, 142, 1, { c: '#fdba74', arms: [[-32, -52], [32, -52]], joy: 1 }) + T(96, 42, '♪', 28, '#db2777') + T(26, 46, '♫', 24, '#7c3aed')
};
/* near: 학교 그림에서는 사람과 불편한 곳이 다 보이게 가운데만 보여 준다 */
const NEAR = { rope: 24, locker: 58, tray: 33, umb: 20, read: 14, song: 28 };
export const room = (k, near) => `<svg viewBox="${near ? NEAR[k] + ' 0 130' : '0 0 200'} 150" preserveAspectRatio="xMidYMid ${near ? 'slice' : 'meet'}">${ROOM[k]()}</svg>`;

/* ---------- ② 부품: 왼쪽 끝이 x, 가운데 높이가 y ---------- */
export const WIDE = { 1: 20, 2: 100, 3: 14, 4: 78 };
const BIT = {
  1: (x, y, c = '#fde047') => E(x + 13, y, 7, 25, c) + P(`M${x + 7} ${y - 25}h6M${x + 7} ${y + 25}h6`, 'none', K, 2) + E(x + 7, y, 7, 25, c) + E(x + 7, y, 2, 5, K, K, 0),
  2: (x, y, c = '#fb923c') => P(`M${x + 7} ${y - 22}h86a7 22 0 0 1 0 44h-86z`, c) + E(x + 7, y, 7, 22, '#e7d3b1') + E(x + 7, y, 4, 15, '#8a6a3f', K, 1),
  3: (x, y) => E(x + 7, y, 6, 16, '#22a06b') + E(x + 7, y, 2, 5, '#fff', K, 1.4),
  4: (x, y, c = '#facc15') => C(x + 39, y, 37, c) + P(`M${x + 14} ${y - 14}q9-15 25-17`, 'none', '#fff', 4, ' stroke-opacity=".8"') + E(x + 8, y, 3, 7, K, K, 0)
};
export const bit = n => { const w = WIDE[n], h = { 1: 60, 2: 60, 3: 42, 4: 84 }[n]; return `<svg viewBox="${-4} ${-h / 2} ${w + 8} ${h}">${BIT[n](0, 0)}</svg>`; };
/* 제작도: 한 개를 흩어 그린 선 그림 */
export function plan() {
  const at = [[1, 26], [2, 74], [1, 204], [3, 254], [4, 300], [3, 410]], W = '#fff';
  const line = { 1: x => E(x + 13, 84, 7, 25, W) + E(x + 7, 84, 7, 25, W) + E(x + 7, 84, 2, 5, K, K, 0), 2: x => P(`M${x + 7} 62h86a7 22 0 0 1 0 44h-86z`, W) + E(x + 7, 84, 7, 22, W), 3: x => E(x + 7, 84, 6, 16, W) + E(x + 7, 84, 2, 5, W, K, 1.4), 4: x => C(x + 39, 84, 37, W) + E(x + 8, 84, 3, 7, K, K, 0) };
  return `<svg viewBox="0 0 450 134"><path d="M6 84h438" stroke="${K}" stroke-width="1.4" stroke-dasharray="14 4 3 4"/>${at.map(([n, x]) => { const m = x + WIDE[n] / 2, t = { 1: 59, 2: 62, 3: 68, 4: 47 }[n]; return line[n](x) + P(`M${m} ${t}V32`, 'none', K, 1.2) + C(m, 19, 12, W, K, 1.6) + T(m, 24, n, 15); }).join('')}</svg>`;
}
/* 줄에 꿴 모습: fall 이 자리부터 떨어짐, end 다 만들었음 */
export function thread(a, fall = -1, end = false) {
  let x = 34; const pos = a.map((n, i) => { if (end && i === 3) x += 70; const p = x; x += WIDE[n] + (end ? 0 : 7); return p; }), w = Math.max(end ? 360 : 440, x + 46), knot = q => C(q, 60, 7, '#65a30d', K, 1.8), g = (i, s) => `<g${fall >= 0 && i >= fall ? ` class="jr-fall" style="animation-delay:${(i - fall) * .08}s"` : ''}>${s}</g>`;
  return `<svg viewBox="0 0 ${w} 122"><path d="M20 60H${end ? x : w - 8}" stroke="#84cc16" stroke-width="5" stroke-linecap="round"/>${knot(22)}${a.map((n, i) => g(i, BIT[n](pos[i], 60))).join('')}${end || fall >= 0 ? knot(x + 6) : ''}</svg>`;
}
export const tool = () => `<svg viewBox="0 0 420 220">${R(-200, 170, 820, 300, '#d9b27c', 'none', 0, 0)}${P('M-200 170h820', 'none', K, 2.5)}${C(120, 116, 54, '#facc15')}${P('M84 98q12-24 36-26', 'none', '#fff', 6, ' stroke-opacity=".8"')}${P('M111 107l18 18M129 107l-18 18', 'none', '#dc2626', 5)}${T(120, 206, '구멍 뚫을 곳', 15)}${`<g transform="translate(232 146)">${R(-24, -7, 62, 14, '#cbd5e1')}${R(38, -11, 70, 22, '#475569', K, 7)}${P('M-24-9h-9v18h9', '#e2e8f0')}</g>`}${T(270, 206, '구멍 뚫는 도구', 15)}${[[330, 96, 1], [384, 96, -1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s * .8} .8)">${P('M-20 40V4q-4-30 2-32t6 8q0-18 6-18t6 17q1-14 7-13t5 18q2-9 7-7t3 22q12-10 15-3-6 14-18 24v20z', '#57534e')}${R(-22, 36, 42, 12, '#a3a08f', K, 2)}</g>`).join('')}</svg>`;

/* ---------- ③ 옆에서 본 사람과 공 ---------- */
export const PX = 2.05, FLOOR = 468, HX = 330;
const BALLS = { ping: [8, '#fff7ed'], sponge: [14, '#facc15'], rubber: [13, '#ef4444'], iron: [10, '#94a3b8'] };
const BACK = [
  () => R(0, -60, 640, 560, '#dbeefb', 'none', 0, 0) + R(0, 440, 640, 120, '#e8d3a6', 'none', 0, 0) + P('M40 440V250h110v190M40 300h110M40 350h110M40 400h110', 'none', '#b6c4d4', 5),
  () => R(0, -60, 640, 560, '#fdf3e3', 'none', 0, 0) + R(0, 440, 640, 120, '#d9b27c', 'none', 0, 0) + R(54, 120, 120, 100, '#dbeefb', '#c9a873', 4, 5) + P('M114 120v100M54 170h120', 'none', '#c9a873', 4) + R(500, 330, 110, 110, '#e7cfa8', '#c9a873', 6, 4) + P('M500 384h110M540 357h30M540 411h30', 'none', '#c9a873', 4),
  () => R(0, -60, 640, 560, '#e9eef0', 'none', 0, 0) + R(0, 440, 640, 120, '#cfa267', 'none', 0, 0) + R(24, 150, 84, 60, '#fff', '#94a3b8', 3, 5) + P('M46 196h40l-6 34H52z', 'none', '#dc2626', 4) + P('M540 440V260h70v180M540 300h70M540 340h70M540 380h70', 'none', '#b8c2c9', 5)
];
/* 배경은 바닥이 440일 때의 그림이라 아래로 옮겨 쓴다. o: { i 배경과 사람(0 친구 1 동생 2 선생님), h 키 } 움직임은 pose가 바꾼다 */
export function scene(o) {
  const u = o.h / 100 * PX, c = ['#86b7e8', '#f2a7b8', '#4f7f6a'][o.i], hair = ['#5b4636', '#7c4a1e', '#292524'][o.i], hr = [14, 17, 12][o.i], hy = -72 - hr;
  return `<svg class="jr-sc" viewBox="0 0 640 540" preserveAspectRatio="xMidYMax slice"><g transform="translate(0 ${FLOOR - 440})">${BACK[o.i]()}</g><g data-g="trail"></g><path data-g="rope" fill="none" stroke="#65a30d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><g data-g="ball"></g><g data-g="man"><g transform="translate(${HX - 24 * u} ${FLOOR}) scale(${u})">${P('M-3-42Q-8-20-5-3h7', 'none', '#334155', 8)}${P('M4-42Q8-20 5-3h7', 'none', '#475569', 8)}${P('M-10-40q-5-32 6-33h7q11 2 7 33z', c, K, 1.6)}${C(2, hy, hr, SKIN, K, 1.6)}${P(o.i === 1 ? `M${3 + hr} ${hy - 3}q-3-${hr * .9} -${hr + 2}-${hr}-${hr + 2} 1-${hr + 1} ${hr + 6} 1 8 4 9 6-6 6-${hr}z` : `M${3 + hr} ${hy - 4}q-4-${hr * .8} -${hr + 1}-${hr * .8 + 1}-${hr} 1-${hr + 1} ${hr + 3} 1 5 3 6 4-4 4-${hr * .7}z`, hair, K, 1.4)}${C(9, hy, 1.4, K, K, 0)}<path data-g="mouth" fill="none" stroke="${K}" stroke-width="1.5" stroke-linecap="round" transform="translate(10 ${hy + 6})"/></g></g><path data-g="arm" fill="none" stroke="${c}" stroke-width="${7.5 * u}" stroke-linecap="round" stroke-linejoin="round"/><g data-g="hand"></g><g data-g="fx"></g></svg>`;
}
const MOUTH = { 1: 'M-3 0q4 4 6-1', 0: 'M-2 1h5', '-1': 'M-3 3q3-4 6-1' }, ease = k => 1 - (1 - k) * (1 - k);
export const LAST = 1.9; // 고칠 곳이 있을 때 보여 주는 시간(초)
/* 공과 줄은 사람 뒤에 그린다(앞에 그리면 얼굴에 맞는 것처럼 보인다). v: { h, L, b, c 공 색, t 손잡이 색 }, mode: '' 가만히, ok, 또는 flaw 이름, s: 지난 시간(초) */
export function pose(svg, v, mode, s) {
  const q = n => svg.querySelector(`[data-g="${n}"]`), u = v.h / 100 * PX, L = v.L * PX, [r0, c0] = BALLS[v.b], col = v.c || c0, r = r0, k = Math.min(1, s / LAST), spin = ['ok', 'small', 'soft', 'hard'].includes(mode), rest = !mode;
  let a = 0, up = 0, drop = 0, len = L;
  if (spin) { a = s * Math.PI * 2 / .85; up = mode === 'ok' ? 7 * u * Math.max(0, Math.cos(a)) ** 2 * Math.min(1, s * 2) : 0; }
  if (mode === 'drag') a = ease(k) * (Math.PI * 4 + .55);
  if (mode === 'twist') { a = ease(k) * Math.PI * 6; len = L * (1 - .55 * k); }
  if (mode === 'light') a = 2 * Math.sin(s * 5.6) * (1 - k * .93);
  if (mode === 'heavy') { a = ease(k) * Math.PI * 2; drop = 9 * u * k; }
  if (mode === 'hit') a = k < 1 ? s * 15 : 5.4;
  const hx = HX, hy = FLOOR - 52 * u - up + drop, low = FLOOR - r;
  let x = hx + len * Math.sin(a), y = hy + len * Math.cos(a), slack = 0; if (y > low) { slack = y - low; y = low; }
  if (mode === 'light' && Math.abs(a) > 1.2) slack = 20;
  q('man').setAttribute('transform', `translate(0 ${-up})`);
  const sx = hx - 24 * u + 2 * u, sy = FLOOR - 66 * u - up; q('arm').setAttribute('d', `M${sx} ${sy}Q${sx + 6 * u} ${hy + 5 * u} ${hx - 5 * u} ${hy + 1.5 * u}`);
  let d = `M${hx} ${hy}`;
  if (mode === 'twist' && k > .12) { const n = 14, dx = (x - hx) / n, dy = (y - hy) / n, l = Math.hypot(dx, dy) || 1; for (let i = 1; i < n; i++) { const w = 10 * k * (i % 2 ? 1 : -1); d += `L${hx + dx * i - dy / l * w} ${hy + dy * i + dx / l * w}`; } d += `L${x} ${y}`; }
  else if (slack) d += `Q${(hx + x) / 2 + (rest ? 26 : 0)} ${Math.min(FLOOR - 3, (hy + y) / 2 + slack + 26)} ${x} ${y}`; else d += `L${x} ${y}`;
  q('rope').setAttribute('d', d);
  const bk = v.b + col, B = q('ball'); if (B.dataset.k !== bk) { B.dataset.k = bk; B.innerHTML = C(0, 0, r, col) + (v.b === 'sponge' ? C(-5, -3, 1.8, '#a16207', 'none', 0) + C(4, 4, 1.6, '#a16207', 'none', 0) + C(4, -6, 1.3, '#a16207', 'none', 0) : P(`M${-r * .5} ${-r * .3}q2-${r * .4} ${r * .5}-${r * .4}`, 'none', '#fff', 2.5)); }
  B.setAttribute('transform', `translate(${x} ${y})`);
  const H = q('hand'), hk = v.t + (v.o ? 1 : 0); if (H.dataset.k !== hk) { H.dataset.k = hk; H.innerHTML = C(0, 0, 11, SKIN) + C(0, 0, 8, v.t) + C(0, 0, v.o ? 3.6 : 1.8, K, K, 0); }
  H.setAttribute('transform', `translate(${hx} ${hy})`);
  q('mouth').setAttribute('d', MOUTH[mode === 'ok' ? 1 : rest || spin ? 0 : -1]);
  q('trail').innerHTML = spin ? `<circle cx="${hx}" cy="${FLOOR - 52 * u}" r="${L}" fill="none" stroke="#fff" stroke-width="6" stroke-opacity=".75"/>` : '';
  const f = mode === 'drag' && slack ? P(`M${x - 34} ${FLOOR - 6}q-12-14-26-4M${x - 28} ${FLOOR - 18}q-8-12-20-8`, 'none', '#a8874b', 4) : mode === 'heavy' ? [0, 1, 2].map(i => `<path d="M${hx - 40 * u - i * 16} ${FLOOR - 92 * u + i * 13}q-7 11 0 15 7-4 0-15z" fill="#38bdf8"/>`).join('') : mode === 'hit' ? (Math.sin(s * 15) > -.2 || k === 1 ? P(`M${hx + 16} ${hy - 22}l9-15M${hx + 26} ${hy - 10}l17-6M${hx + 26} ${hy + 5}l16 6M${hx + 2} ${hy - 26}l-2-16`, 'none', '#dc2626', 5) : '') : '';
  const X = q('fx'); if (X.dataset.k !== f) { X.dataset.k = f; X.innerHTML = f; }
}

/* ---------- ④ 완성품 한 쌍 ---------- */
export function pair(t, c, o = {}) {
  const one = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s} 1)"><path d="M112 0q58-26 62 40 3 44 26 52" fill="none" stroke="#65a30d" stroke-width="5" stroke-linecap="round"/><g transform="rotate(-9)">${BIT[1](-6, 0)}${BIT[2](4, 0, t)}${o.deco ? [28, 48, 68].map((q, i) => `<path d="M${q} ${i % 2 ? 8 : -8}m0-6l1.900 4 4.300.6-3.100 3 .7 4.300-3.800-2-3.800 2 .7-4.300-3.100-3 4.300-.6z" fill="#fff"/>`).join('') : ''}${BIT[1](98, 0)}</g><g transform="translate(210 108)">${C(0, 0, 33, c)}${P('M-19-13q6-13 19-15', 'none', '#fff', 5, ' stroke-opacity=".8"')}${E(-8, -30, 13, 5, '#22a06b')}${o.twin ? C(-12, -36, 6, '#65a30d') : ''}</g></g>`;
  return `<svg viewBox="0 0 540 250">${o.ring ? '<path d="M136 50Q190 66 254 44M286 44Q340 84 404 86" fill="none" stroke="#78716c" stroke-width="4" stroke-linecap="round"/>' : ''}${one(26, 66, 1)}${one(514, 100, -1)}${o.ring ? `<circle cx="270" cy="34" r="20" fill="none" stroke="${K}" stroke-width="9"/><circle cx="270" cy="34" r="20" fill="none" stroke="#cbd5e1" stroke-width="5"/>` : ''}</svg>`;
}
