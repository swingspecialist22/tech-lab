/* AI 탐정 사무소 ① AI 가르치기: 첫 판은 사진에 이름표 붙이기, 둘째 판은 골고루 고르기, 셋째 판은 처음 보는 동물까지 가르치기 */
import { TAU, ease, mix, tx, pill, P2, box, line, dot, fill, rnd, shuffle, pickOne, small, animal, bot, talkBox, photo, place, COL, NAME, TAG } from './art.js';
import * as exam from './exam.js';

export const NAMES = ['이름표 붙이기', '골고루 고르기', '처음 보는 동물'];
const P = (k, c, o = {}) => ({ k, c, bg: pickOne(['wall', 'grass', 'room']), flip: Math.random() < .5, r: rnd(-.09, .09), z: rnd(1.18, 1.34), dx: rnd(-14, 14), ...o }), many = (...a) => a.flatMap(([k, c, n = 1]) => Array.from({ length: n }, () => P(k, c)));
/* 사진 한 장. bad: 못 쓰는 사진(어두움, 꼬리만, 손가락) */
export function face(g, p) {
  if (p.bad === 'dark') { place(g, 'night'); g.fillStyle = 'rgba(8,10,18,.86)'; g.fillRect(-60, -60, 320, 300); dot(g, 92, 74, 2, '#5b6070'); return; }
  if (p.bad === 'thumb') { place(g, 'grass'); fill(g, P2(q => q.ellipse(112, 92, 92, 74, .3, 0, TAU)), '#f0b796'); fill(g, P2(q => q.ellipse(70, 60, 34, 26, .3, 0, TAU)), 'rgba(255,255,255,.25)'); return; }
  if (p.bad === 'tail') { place(g, 'room'); line(g, [[214, 122], [178, 112], [166, 82]], '#6b665c', 15); line(g, [[214, 122], [178, 112], [166, 82]], '#b9b2a4', 10); return; }
  place(g, p.bg); animal(g, 100 + p.dx, 152, p.z, p.k, p.c, p); if (p.bg === 'night' && p.sack) { fill(g, P2(q => { q.moveTo(26, 152); q.quadraticCurveTo(16, 108, 40, 106); q.quadraticCurveTo(66, 108, 60, 152); q.closePath(); }), '#d8b98a', '#7a5a2c', 3); for (const [x, y, a] of [[34, 104, -.5], [48, 100, .3]]) { g.save(); g.translate(x, y); g.rotate(a); fill(g, P2(q => q.roundRect(-5, -24, 11, 32, 5)), '#dd9a4b', '#8a5418', 2); g.restore(); } }
}
const LIMIT = [0, 6, 9], TRAY = [['cat', '고양이'], ['dog', '강아지'], ['bin', '못 쓰는 사진']];
export function fresh(i) {
  const s = { i, t: 0, tries: 0, exam: null, last: null, on: 0, fly: null, wrong: 0 };
  if (!i) { const cs = shuffle(['yellow', 'black', 'white', 'gray']), ds = shuffle(['brown', 'black', 'white', 'yellow']); s.q = shuffle([...cs.map(c => P('cat', c)), ...ds.map(c => P('dog', c)), ...shuffle(['dark', 'thumb', 'tail']).slice(0, 2).map(bad => ({ bad, k: 'bin' }))]); s.at = {}; s.when = {}; }
  if (i === 1) { s.q = shuffle(many(['cat', 'yellow', 3], ['cat', 'black'], ['cat', 'white', 2], ['dog', 'black', 3], ['dog', 'white'], ['dog', 'yellow'], ['dog', 'brown'])); s.tests = shuffle(many(['cat', 'yellow'], ['cat', 'black'], ['cat', 'white'], ['cat', 'gray'], ['dog', 'black'], ['dog', 'white'], ['dog', 'yellow'], ['dog', 'brown'])); }
  if (i === 2) { s.q = shuffle(many(['cat', 'gray'], ['cat', 'black', 2], ['cat', 'yellow', 2], ['dog', 'brown', 2], ['dog', 'black', 2], ['dog', 'yellow'], ['coon', 'gray', 3], ['coon', 'brown', 2])); s.tests = [...shuffle(many(['cat', 'gray'], ['cat', 'black'], ['cat', 'yellow'], ['dog', 'brown'], ['dog', 'black'], ['coon', 'brown'], ['dog', 'yellow'])), P('coon', 'gray', { bg: 'night', sack: 1, flip: true, dx: 22, z: 1.3, r: 0 })]; }
  s.sel = {}; return s;
}
const taught = s => (s.i ? s.q.filter((_, n) => s.sel[n]).map(p => ({ ...p, n: p.k })) : s.q.map((p, n) => ({ ...p, n: s.at[n] })).filter(p => p.n !== 'bin'));
const count = s => (s.i ? Object.keys(s.sel).filter(n => s.sel[n]).length : Object.keys(s.at).length), ready = s => count(s) === (s.i ? LIMIT[s.i] : s.q.length);
/* 놓을 자리 */
const grid = s => { const c = s.i === 1 ? 4 : 5, w = s.i === 1 ? 119 : 99, h = 100; return s.q.map((p, n) => [22 + w / 2 + (n % c) * (w + 8), 60 + h / 2 + Math.floor(n / c) * (h + 8), w, h]); };
const slot = (s, n) => { const k = s.at[n], a = TRAY.findIndex(t => t[0] === k), j = Object.keys(s.at).map(Number).filter(m => s.at[m] === k).sort((x, y) => (s.when[x] || 0) - (s.when[y] || 0)).indexOf(n); return [44 + a * 226 + (j % 5) * 41, 414 + Math.floor(j / 5) * 46]; };
export const swipe = () => false;
export function move() { } export function up() { }
export function down(s, x, y, api) {
  if (s.exam) return exam.skip(s.exam);
  if (s.i) { const n = grid(s).findIndex(([a, b, w, h]) => Math.abs(x - a) < w / 2 + 3 && Math.abs(y - b) < h / 2 + 4); if (n < 0) return; if (!s.sel[n] && ready(s)) return api.tip(`사진은 <b>${LIMIT[s.i]}장</b>까지 보여 줄 수 있어요. 고른 사진을 다시 누르면 빠져요.`); s.sel[n] = !s.sel[n]; s.same = 0; api.say(''); return; }
  if (y > 356) { const n = Object.keys(s.at).map(Number).find(m => { const [a, b] = slot(s, m); return Math.abs(x - a) < 21 && Math.abs(y - b) < 23; }); if (n != null) { const j = TRAY.findIndex(t => t[0] === s.at[n]); put(s, n, TRAY[(j + 1) % 3][0]); } }
}
function put(s, n, k) { s.at[n] = k; s.when[n] = s.t + 1; s.fly = { n, t: 0 }; }
export const act = {
  tag(s, k, api) { if (s.exam || ready(s)) return; const n = s.q.findIndex((_, m) => !(m in s.at)); put(s, n, k); api.say(''); },
  none(s) { if (!s.exam) { s.sel = {}; s.same = 0; } }
};
export const key = (s, k, api) => { const n = ['1', '2', '3'].indexOf(k); if (s.i || n < 0) return false; act.tag(s, TRAY[n][0], api); return true; };
export function run(s) {
  if (s.exam || !ready(s)) return; s.tries++; if (!s.i) { const bad = p => (s.at[s.q.indexOf(p)] === p.k ? 0 : 1); s.tests = shuffle(shuffle(s.q.filter(p => !p.bad)).sort((a, b) => bad(b) - bad(a)).slice(0, 6).map(p => P(p.k, p.c))); } // 잘못 붙인 것과 같은 동물은 꼭 시험에 나온다
  s.exam = exam.start(s.tests, taught(s)); poison(s); }
/* 못 쓰는 사진을 배우면 그 이름표로 헛짚는다 */
function poison(s) { const L = taught(s).filter(p => p.bad); for (const b of L) { const r = s.exam.r.find(q => q.ok && q.q.k !== b.n); if (r) { r.ok = false; r.a = { n: b.n, by: b }; } } }
function why(s) {
  const r = s.last.r.find(q => !q.ok), t = r.q, n = r.a.n; if (!n) return 'AI가 배운 사진이 없어요.'; const who = `<b>${COL[t.c][2]} ${NAME[t.k]}</b>를 ${NAME[n]}라고 했어요.`;
  if (r.a.by.bad) return `${who} 알아볼 수 없는 사진을 ‘${NAME[n]}’라고 배웠어요.`; if (!s.i) return `${who} 이름표가 잘못 붙은 사진이 있어요. 아래 사진을 누르면 옮길 수 있어요.`;
  if (!taught(s).some(p => p.k === t.k)) return `${who} ${NAME[t.k]} 사진을 한 장도 못 봤거든요.`; return `${who} ${COL[t.c][2]} 동물은 ${NAME[n]} 사진만 봤거든요.`;
}
export function tick(s, dt, api) {
  s.t += dt; if (s.fly && (s.fly.t += dt * 3.2) >= 1) s.fly = null; const e = s.exam; if (!e || s.fin) return;
  if (!e.end) { if (exam.tick(e, dt)) { s.last = e; const n = exam.score(e), all = e.r.length; if (n === all) { s.fin = 1; const k = s.tries <= (s.i ? 2 : 1); api.finish(k, `${all}장을 모두 맞혔어요!`, `${all}장을 모두 맞혔어요. 빵을 가져간 범인은 너구리였어요!`, `동물 사진 ${LIMIT[2]}장을 골라 ${s.tries}번 만에 세 동물을 가르쳤어요.`); } else { s.exam = null; s.why = why(s); s.same = 1; if (!s.i) api.tip(`${all}장 가운데 ${n}장을 맞혔어요. ${s.why}`); api.view(); /* 둘째·셋째 판은 판에 결과 줄이 있어 알림이 가리지 않게 까닭을 오른쪽에 둔다 */ } } }
}
/* 지난 시험에서 가장 많이 틀린 동물 */
const hard = s => { const c = {}; for (const r of s.last.r) if (!r.ok) c[r.q.k] = (c[r.q.k] || 0) + 1; return Object.keys(c).sort((a, b) => c[b] - c[a])[0]; };
export const chip = s => (s.exam ? `시험 ${Math.min(s.exam.n + 1, s.exam.r.length)} / ${s.exam.r.length}` : s.i ? `공부할 사진 ${count(s)} / ${LIMIT[s.i]}` : ready(s) ? '이름표를 다 붙였어요' : `사진 ${count(s) + 1} / ${s.q.length}`);
export function view(s, edit) {
  const b = !edit || !!s.exam, res = s.last && !s.exam ? `<ul class="tx-res"><li class="no">💡 AI가 ${s.why} 사진을 바꿔 다시 골라 보세요.</li></ul>` : `<p class="md-how">AI는 고른 사진만 보고 공부한 뒤, <b>처음 보는 사진 ${(s.tests || []).length}장</b>으로 시험을 봐요.</p>`;
  if (!s.i) { const d = b || ready(s); return { run: edit ? 'AI에게 가르치기 ▶' : '', off: b || !ready(s), ctl: `<p class="md-l">이 사진의 이름표는?</p><div class="dt-tags">${TRAY.map(([k, n], j) => `<button data-do="tag ${k}" style="--c:${TAG[k] || '#7b8794'}"${d ? ' disabled' : ''}>${n}<small>${j + 1}</small></button>`).join('')}</div><p class="md-how">무엇인지 알아볼 수 없으면 <b>못 쓰는 사진</b>에 버려요. 붙인 사진을 누르면 옆 칸으로 옮겨요.</p><p class="md-how">⭐ 한 번에 모두 맞히기</p>` }; }
  const n = k => s.q.filter((p, j) => s.sel[j] && p.k === k).length, L = s.i === 1 ? ['cat', 'dog'] : ['cat', 'dog', 'coon'];
  return { run: edit ? '공부하고 시험 보기 ▶' : '', off: b || !ready(s), ctl: `<p class="md-l">AI가 공부할 사진 ${LIMIT[s.i]}장을 고르세요</p><div class="md-big">고른 사진 <b>${count(s)}</b> / ${LIMIT[s.i]}장</div><ul class="se-cost">${L.map(k => `<li>${NAME[k]} <b>${n(k)}</b></li>`).join('')}</ul>${res}<div class="ct-btns"><button class="btn sm" data-do="none"${b || !count(s) ? ' disabled' : ''}>모두 빼기</button></div><p class="md-how">⭐ 시험 두 번 안에 모두 맞히기</p>` };
}
/* ---------- 그림 ---------- */
export function draw(g, s, T) {
  if (s.exam) return exam.draw(g, s.exam, T, face, k => NAME[k], k => TAG[k]);
  g.fillStyle = '#f3ecdc'; g.fillRect(-600, -10, 1900, 530); const lite = small(g);
  if (!s.i) {
    g.fillStyle = '#e3d6bd'; g.fillRect(-600, 352, 1900, 170); const n = s.q.findIndex((_, m) => !(m in s.at)), done = n < 0;
    bot(g, 112, 334, 1.5, { t: T, mood: done ? 'ok' : 'think' }); if (!done) talkBox(g, '이건 뭐예요?', 118, 96, 112, 142, 22);
    if (done) { talkBox(g, s.last ? '다시 볼래요!' : '이제 시험 볼래요!', 126, 96, 112, 142, 20); if (s.last) { exam.strip(g, s.last, face, 99, 262, 460, 440); pill(g, `지난 시험 ${exam.score(s.last)} / ${s.last.r.length}`, 460, 206, '#b91c1c', 18); } } else photo(g, 420, 178, 330, 268, q => face(q, s.q[n]), { r: -.015 });
    TRAY.forEach(([k, t], a) => { const c = TAG[k] || '#7b8794'; fill(g, box(18 + a * 226, 372, 212, 120, 12), 'rgba(255,255,255,.75)', c, 3); pill(g, lite && a === 2 ? '못 써요' : t, 124 + a * 226, 372, c, 18, '#fff', 1); });
    for (const m of Object.keys(s.at).map(Number)) { let [x, y] = slot(s, m), w = 39; if (s.fly && s.fly.n === m) { const f = ease(s.fly.t); x = mix(420, x, f); y = mix(178, y, f); w = mix(200, w, f); } photo(g, x, y, w, w * .98, q => face(q, s.q[m])); }
    return;
  }
  g.fillStyle = '#e3d6bd'; g.fillRect(-600, 384, 1900, 150);
  grid(s).forEach(([x, y, w, h], n) => { const p = s.q[n], on = s.sel[n]; photo(g, x, y, w, h, q => face(q, p), { on, dim: on || !ready(s) ? 0 : .45, foot: 0, tag: on ? NAME[p.k] : null, c: TAG[p.k], z: 16 }); });
  const cx = 608; bot(g, cx, 372, 1.2, { t: T, mood: s.last ? 'no' : ready(s) ? 'ok' : 'think' });
  if (s.i === 2 && !s.last) { photo(g, cx, 122, 118, 100, q => { face(q, s.tests[7]); q.fillStyle = 'rgba(20,26,46,.93)'; q.fillRect(-60, -60, 320, 300); q.fillStyle = '#fff'; }, { r: .03 }); tx(g, '?', cx, 122, 58, '#ffd640'); pill(g, lite ? '범인' : '범인은 누구?', cx, 70, '#b91c1c', 17, '#fff', 1); }
  else talkBox(g, ready(s) && !s.same ? '시험 볼래요!' : s.last ? `${NAME[hard(s)]}가\n어려워요` : '뭘 보고\n공부할까요?', cx, 122, cx - 2, 176, 19);
  if (s.last) { exam.strip(g, s.last, face, 99, 461); pill(g, lite ? `지난 시험 ${exam.score(s.last)} / ${s.last.r.length}` : `지난 시험 결과 ${exam.score(s.last)} / ${s.last.r.length} · ✕는 AI가 틀린 사진`, 350, 403, '#b91c1c', 18); } else { const k = Math.min(1, count(s) / LIMIT[s.i]); tx(g, ready(s) ? '이제 시험을 보게 해 주세요' : `공부할 사진 ${LIMIT[s.i]}장 고르기`, 350, 424, 24, '#5b4a2e'); fill(g, box(180, 450, 340, 18, 9), '#cdbd9c'); if (k) fill(g, box(180, 450, 340 * k, 18, 9), '#d2562a'); }
}
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
