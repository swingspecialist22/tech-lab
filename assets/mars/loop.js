/* 화성 기지 ③ 돌려 쓰기 잇기: 한 곳에서 나온 것을 다른 곳에 관으로 이어, 버리는 것 없이 돌려 쓴다.
   OUT: 나오는 것(k 종류), IN: 받는 곳(k 알맞은 종류). 나오는 곳에서 받는 곳으로 끌거나 차례로 누른다 */
import { zz } from '../mat/art.js';
import { clamp, tx, pill, box, line, dot, fill, small, INK, mars, astro, dome, leaf, ice } from './art.js';

export const NAMES = ['숨과 채소', '물 돌려 쓰기', '남김없이 쓰기'];
const COL = { co2: '#8b6fc4', o2: '#2f9fe0', food: '#4fae5c', dirty: '#a9853a', clean: '#22b8cf', waste: '#a1622f', soil: '#6b4a2b', melt: '#a9853a' };
const NODE = { room: [110, 236], farm: [590, 236], filter: [350, 424], heap: [350, 96], miner: [84, 440] };
/* [집, x, y, 이름, (받는 것), 이름표 쪽] */
const OUT = { co2: ['room', 270, 178, '내쉰 숨', 'l'], dirty: ['room', 158, 334, '오줌과 땀', 'd'], waste: ['room', 110, 134, '음식 찌꺼기', 'u'], food: ['farm', 430, 178, '채소', 'r'], o2: ['farm', 430, 282, '산소', 'r'], clean: ['filter', 438, 424, '깨끗한 물', 'r'], soil: ['heap', 436, 96, '거름', 'r'], melt: ['miner', 164, 440, '얼음 녹인 물', 'd'] };
const IN = { breath: ['room', 270, 230, '숨쉬기', 'o2', 'l'], eat: ['room', 270, 282, '먹기', 'food', 'l'], drink: ['room', 66, 334, '마시기', 'clean', 'd'], leaf: ['farm', 430, 230, '잎', 'co2', 'r'], root: ['farm', 590, 334, '뿌리', 'clean', 'd'], bed: ['farm', 590, 134, '화분 흙', 'soil', 'u'], wash: ['filter', 264, 398, '거르기', 'dirty', 'l'], wash2: ['filter', 264, 446, '거르기', 'melt', 'l'], rot: ['heap', 264, 96, '삭히기', 'waste', 'l'] };
const HAVE = [['room', 'farm'], ['room', 'farm', 'filter'], ['room', 'farm', 'filter', 'heap', 'miner']], NEED = [3, 6, 9];
const outs = i => Object.keys(OUT).filter(k => HAVE[i].includes(OUT[k][0]) && (i === 2 || k !== 'waste') && (i || k !== 'dirty')), ins = i => Object.keys(IN).filter(k => HAVE[i].includes(IN[k][0]) && (i || !/drink|root/.test(k)) && (i === 2 || !/bed|wash2/.test(k)));
const WHY = { 'co2-breath': '방금 내쉰 숨이에요. 대원에게는 <b>새 산소</b>가 필요해요.', 'dirty-drink': '바로 마실 수 없어요. 먼저 <b>깨끗하게 걸러야</b> 해요.', 'dirty-root': '바로 주면 식물이 시들 수 있어요. 먼저 <b>걸러</b> 주세요.', 'melt-drink': '흙이 섞여 있어요. 먼저 <b>걸러</b> 주세요.', 'melt-root': '흙이 섞여 있어요. 먼저 <b>걸러</b> 주세요.', 'clean-wash': '이미 깨끗한 물이에요. <b>물이 필요한 곳</b>에 보내세요.', 'clean-wash2': '이미 깨끗한 물이에요. <b>물이 필요한 곳</b>에 보내세요.', 'food-rot': '아직 먹을 수 있어요. <b>대원</b>에게 주세요.', 'waste-bed': '그대로는 안 돼요. 먼저 <b>삭혀서 거름</b>을 만들어야 해요.', 'waste-eat': '먹고 남은 찌꺼기예요. <b>거름통</b>을 써 보세요.' };
export const fresh = i => ({ i, ln: [], sel: null, hold: null, bad: 0, shake: null, play: null, day: 0, t: 0 });
const taken = (s, k) => s.ln.some(l => l[1] === k), used = (s, k) => s.ln.some(l => l[0] === k);
export const swipe = s => !s.play;
const find = (s, x, y, r = 34) => { const all = [...outs(s.i).map(k => ['o', k, OUT[k]]), ...ins(s.i).map(k => ['i', k, IN[k]])].map(a => [...a, Math.hypot(a[2][1] - x, a[2][2] - y)]).filter(a => a[3] < r).sort((a, b) => a[3] - b[3]); return all[0]; };
function join(s, o, k, api) {
  s.sel = s.hold = null; if (taken(s, k)) return; let q = IN[k][4]; if (/^wash/.test(k) && /dirty|melt/.test(o)) { if (used(s, o)) return; q = o; }
  if (q === o) { s.ln.push([o, k, 0]); api.say(''); return; } s.bad++; s.shake = { k, t: .5 }; api.tip(WHY[`${o}-${k}`] || `<b>${OUT[o][3]}</b>은(는) 여기에 쓸 수 없어요. 무엇이 필요한 곳인지 생각해 보세요.`);
}
export function down(s, x, y, api) {
  if (s.play) return; const f = find(s, x, y); if (!f) { s.sel = null; return; } if (f[0] === 'o') { s.sel = s.sel === f[1] ? null : f[1]; s.hold = s.sel ? { x, y, m: 0 } : null; return; }
  if (s.sel) return join(s, s.sel, f[1], api); const j = s.ln.findIndex(l => l[1] === f[1]); if (j < 0) api.tip('<b>색이 칠해진 동그라미</b>에서 시작하세요. 거기서 무언가가 나와요.');
}
export function move(s, x, y, dx, dy) { if (s.hold) { s.hold.x = x; s.hold.y = y; s.hold.m += Math.abs(dx) + Math.abs(dy); } }
export function up(s, api) { const h = s.hold; s.hold = null; if (!h || h.m < 24 || !s.sel) return; const f = find(s, h.x, h.y, 44); if (f && f[0] === 'i') join(s, s.sel, f[1], api); else s.sel = null; }
export const act = {};
export function run(s) { s.play = { t: 0 }; }
export function tick(s, dt, api) {
  s.t += dt; for (const l of s.ln) l[2] = Math.min(1, l[2] + dt * 3); if (s.shake && (s.shake.t -= dt) <= 0) s.shake = null; const p = s.play; if (!p || p.end) return; p.t += dt; s.day = Math.round(clamp(p.t / 3.6, 0, 1) * 100);
  if (p.t > 4.1) { p.end = 1; const k = s.bad < 2; api.finish(k, k ? '돌려 쓰며 100일을 지냈어요!' : `100일을 지냈어요. ${s.bad}번 잘못 이었어요.`, '버리는 것 없이 100일을 지냈어요!', `관 ${s.ln.length}개로 숨과 물, 음식 찌꺼기를 모두 돌려 썼어요.`); }
}
export const chip = s => (s.play ? `${s.day}일째` : `이은 관 ${s.ln.length} / ${NEED[s.i]}`);
export function view(s, edit) {
  const left = outs(s.i).filter(k => !used(s, k)); return { run: edit ? '돌려 보기 ▶' : '', off: !!s.play || s.ln.length < NEED[s.i], ctl: `<p class="md-big">이은 관 <b>${s.ln.length}</b><span>/ ${NEED[s.i]}개</span></p><p class="md-l">나오는 것</p><div class="se-key">${outs(s.i).map(k => `<span style="--c:${COL[k]}"${left.includes(k) ? '' : ' class="on"'}>${OUT[k][3]}${left.includes(k) ? '' : ' ✓'}</span>`).join('')}</div><p class="md-how"><b>색 동그라미</b>에서 나온 것을 필요한 <b>흰 고리</b>로 끌어다 이으세요.${s.i ? ' 깨끗한 물은 <b>두 곳</b>에 필요해요.' : ''}</p><p class="md-how">⭐ 한 번까지만 잘못 잇기</p>` };
}
/* ---------- 그림 ---------- */
const way = (a, b) => { const e = (p, q) => { const [n, x, y] = p, [cx, cy] = NODE[n], dx = x - cx, dy = y - cy; return Math.abs(dx) * 1.1 > Math.abs(dy) ? [Math.sign(dx) * q, 0] : [0, Math.sign(dy) * q]; }; const d = Math.min(90, Math.hypot(a[1] - b[1], a[2] - b[2]) * .42), p = e(a, d), q = e(b, d); return [[a[1], a[2]], [a[1] + p[0], a[2] + p[1]], [b[1] + q[0], b[2] + q[1]], [b[1], b[2]]]; };
const bez = (w, t) => { const u = 1 - t, c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(j => w.reduce((s, p, i) => s + p[j] * c[i], 0)); };
const pipe = (g, w, c, wd, k = 1) => line(g, Array.from({ length: 25 }, (_, i) => bez(w, i / 24 * k)), c, wd);
const PIC = {
  room(g, x, y, s, T) { dome(g, x, y + 66, 180, 140); fill(g, box(x - 54, y - 20, 108, 84, 16), '#fbe7c8', '#c79a5b', 2.5); astro2(g, x - 24, y + 60, T, '#ef5b7b'); astro2(g, x + 22, y + 60, T + .6, '#4a8fe7'); },
  farm(g, x, y, s, T, ok) { dome(g, x, y + 66, 196, 146, { glass: 1, c: '#e6f5ea' }); for (let i = 0; i < 4; i++) { const q = x - 54 + i * 36; leaf(g, q, y + 40 + Math.sin(T * 2 + i) * .6, ok ? .98 : .78, !ok); fill(g, box(q - 14, y + 38, 28, 24, 4), '#c2653a', '#7c3516', 2.5); } },
  filter(g, x, y, s, T) { fill(g, box(x - 58, y - 48, 116, 96, 14), '#eef3f5', '#6f7f88', 3); fill(g, box(x - 38, y - 34, 34, 66, 9), '#d9c79b', '#8a7440', 2.5); fill(g, box(x + 6, y - 34, 34, 66, 9), '#bfeaf4', '#2b8296', 2.5); const h = 8 + Math.sin(T * 3) * 3; g.fillStyle = '#a9853a'; g.fillRect(x - 36, y - 6 + h, 30, 34 - h); g.fillStyle = '#22b8cf'; g.fillRect(x + 8, y - 14 - h, 30, 42 + h); line(g, [[x - 4, y], [x + 6, y]], '#6f7f88', 6); },
  heap(g, x, y) { fill(g, box(x - 46, y - 34, 92, 74, 12), '#b8834d', '#6b3f17', 3); for (let i = 0; i < 3; i++) line(g, [[x - 44, y - 14 + i * 20], [x + 44, y - 14 + i * 20]], '#8a5a2b', 3); fill(g, box(x - 54, y - 46, 108, 16, 7), '#4f8f55', '#28552d', 3); },
  miner(g, x, y, s, T) { fill(g, box(x - 40, y - 26, 80, 38, 9), '#f4bb3c', '#8a5a0c', 3); fill(g, box(x - 50, y + 8, 100, 20, 10), '#3a4448'); for (let i = 0; i < 4; i++) dot(g, x - 36 + i * 24, y + 18, 6, '#aab6bc'); ice(g, x - 14, y - 22, .8); }
};
function astro2(g, x, y, T, c) { astro(g, x, y, .78, { t: T * .4, c }); }
export function draw(g, s, T) {
  const sm = small(g); mars(g, T, 176); const L = HAVE[s.i], S = s.sel, names = [];
  for (const [o, k, t] of s.ln) { const w = way(OUT[o], IN[k]); pipe(g, w, INK, 19, t); pipe(g, w, COL[o], 13, t); pipe(g, w, 'rgba(255,255,255,.4)', 4, t); if (t >= 1) for (let i = 0; i < 4; i++) { const [x, y] = bez(w, (T * (s.play ? .8 : .3) + i / 4) % 1); dot(g, x, y, 5.5, '#fff'); } }
  for (const n of L) PIC[n](g, ...NODE[n], s, T, n !== 'farm' || taken(s, 'leaf'));
  if (s.hold && S) { g.setLineDash([4, 12]); line(g, [[OUT[S][1], OUT[S][2]], [s.hold.x, s.hold.y]], COL[S], 7); g.setLineDash([]); dot(g, s.hold.x, s.hold.y, 13, COL[S]); }
  for (const k of ins(s.i)) { const [n, x0, y, t] = IN[k], x = x0 + (s.shake && s.shake.k === k ? Math.sin(T * 60) * 4 : 0), on = taken(s, k), c = on ? COL[s.ln.find(l => l[1] === k)[0]] : null, p = S && !on ? 1 + Math.sin(T * 7) * .1 : 1; dot(g, x, y, 21 * p, INK); dot(g, x, y, 18 * p, s.shake && s.shake.k === k ? '#f7b4a8' : '#fff'); dot(g, x, y, 9 * p, on ? c : '#c9d2d6'); if (!sm || (!on && k !== 'wash2')) names.push([t, x0, y, sm && k === 'rot' ? 'd' : IN[k][5], 0]); }
  for (const k of outs(s.i)) { const [n, x, y, t] = OUT[k], on = S === k, p = on ? 1.18 : used(s, k) ? 1 : 1 + Math.sin(T * 4 + x) * .05; if (on) dot(g, x, y, 32, 'rgba(255,214,64,.65)'); dot(g, x, y, 21 * p, INK); dot(g, x, y, 18 * p, COL[k]); line(g, [[x - 6, y + 2], [x, y - 6], [x + 6, y + 2]].map(([a, b]) => { const q = Math.atan2(y - NODE[n][1], x - NODE[n][0]) + Math.PI / 2, u = a - x, v = b - y; return [x + u * Math.cos(q) - v * Math.sin(q), y + u * Math.sin(q) + v * Math.cos(q)]; }), '#fff', 4); if (!used(s, k) || !sm) names.push([t, x, y, sm && k === 'dirty' ? 'r' : OUT[k][4], COL[k]]); }
  names.forEach(a => label(g, sm, ...a)); if (s.play) pill(g, `${s.day}일째`, 350, 250, '#15803d', 24);
}
/* 이름표: q는 동그라미의 어느 쪽에 붙일지 (l 왼쪽, r 오른쪽, u 위, d 아래) */
function label(g, sm, t, x, y, q, c) {
  g.save(); const z = zz(g, 14, 10.5); g.font = `700 ${z}px Pretendard, "Malgun Gothic", sans-serif`; const w = g.measureText(t).width + z, h = z * 1.7, cx = clamp(q === 'l' ? x - 24 - w / 2 : q === 'r' ? x + 24 + w / 2 : x, w / 2 + 4, 696 - w / 2), cy = q === 'u' ? y - 22 - h / 2 : q === 'd' ? y + 22 + h / 2 : y;
  fill(g, box(cx - w / 2, cy - h / 2, w, h, h / 2), c || 'rgba(255,255,255,.95)', c ? null : 'rgba(51,65,63,.35)', 1.5); tx(g, t, cx, cy + 1, 14, c ? '#fff' : INK, { min: 10.5 }); g.restore();
}
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
