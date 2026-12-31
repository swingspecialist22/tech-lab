/* AI 탐정 사무소 ② 왜 틀렸을까: 사진의 한 곳을 가려 보며 AI가 무엇을 보고 답했는지 찾고, 모자란 사진 두 장을 더해 고친다 */
import { TAU, clamp, tx, P2, box, line, dot, fill, INK, rnd, shuffle, small, bird, bot, talkBox, photo, label } from './art.js';
import * as exam from './exam.js';

export const NAMES = ['오리와 닭', '쿠키 검사', '사과 검사'];
const BX = 28, BY = 22, BW = 430, BH = 344, K = BW / 200; // 큰 사진 자리. 사진 안은 200×160
const L4 = (k, c) => Array.from({ length: 4 }, () => ({ k, c, r: rnd(-.05, .05), flip: Math.random() < .5, s: Math.random() }));
/* 물: 연못, 마당 */
function scene0(g, p) {
  g.fillStyle = '#cfe8f3'; g.fillRect(-60, -60, 320, 300); g.fillStyle = '#a9d294'; g.beginPath(); g.moveTo(-60, 74); g.quadraticCurveTo(40, 46, 110, 70); g.quadraticCurveTo(180, 90, 260, 60); g.lineTo(260, 240); g.lineTo(-60, 240); g.fill();
  if (p.c === 'pond') { g.fillStyle = '#58b3d8'; g.fillRect(-60, 92, 320, 200); for (let i = 0; i < 9; i++) line(g, [[(i * 47) % 210 - 6, 104 + i * 6], [(i * 47) % 210 + 18, 104 + i * 6]], 'rgba(255,255,255,.65)', 2.6); if (p.k === 'hen') { fill(g, P2(q => q.ellipse(100, 146, 46, 12, 0, 0, TAU)), '#9b9385', '#6b6459', 2.5); } else { g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(100, 146, 56, 8, 0, 0, TAU); g.fill(); } }
  else { g.fillStyle = '#d9b382'; g.fillRect(-60, 100, 320, 200); for (let i = 0; i < 8; i++) { fill(g, box(i * 28 - 8, 56, 9, 48, 3), '#f7efe0', '#a08d6c', 1.8); } line(g, [[-20, 70], [220, 70]], '#f7efe0', 6); line(g, [[-20, 90], [220, 90]], '#f7efe0', 6); for (let i = 0; i < 9; i++) dot(g, (i * 53) % 200, 116 + (i * 17) % 40, 2, '#a97b45'); }
  bird(g, 98, 146, 1.02, p.k === 'duck' ? 'duck' : 'hen', p);
}
/* 쿠키: 파란 접시, 빨간 접시 */
function scene1(g, p) {
  g.fillStyle = '#f7ead2'; g.fillRect(-60, -60, 320, 300); g.fillStyle = 'rgba(226,150,90,.28)'; for (let i = -3; i < 9; i++) { g.fillRect(i * 40, -60, 18, 320); g.fillRect(-60, i * 40, 320, 18); }
  const [a, d] = p.c === 'blue' ? ['#5b9be0', '#28599a'] : ['#e8655a', '#9c2c24']; fill(g, P2(q => q.arc(100, 80, 70, 0, TAU)), a, d, 3); fill(g, P2(q => q.arc(100, 80, 55, 0, TAU)), '#fff', a, 4);
  const b = p.k === 'burnt'; fill(g, P2(q => { for (let i = 0; i <= 24; i++) { const t = i / 24 * TAU, r = 42 + Math.sin(i * 2.6 + p.s * 9) * 2; q[i ? 'lineTo' : 'moveTo'](100 + Math.cos(t) * r, 80 + Math.sin(t) * r); } q.closePath(); }), b ? '#4b3222' : '#dda259', b ? '#241409' : '#96612a', 3);
  if (b) { g.fillStyle = 'rgba(20,10,5,.55)'; g.beginPath(); g.ellipse(116, 92, 22, 15, .5, 0, TAU); g.fill(); g.beginPath(); g.ellipse(80, 64, 14, 10, -.4, 0, TAU); g.fill(); }
  for (const [x, y] of [[82, 72], [106, 60], [122, 82], [96, 98], [112, 108], [76, 92]]) fill(g, P2(q => q.ellipse(x, y, 6.5, 5.5, .4, 0, TAU)), b ? '#17100b' : '#5b341b', b ? '#000' : '#3a1f0e', 1.5);
}
/* 사과: 자가 함께 찍힌 사진, 사과만 찍힌 사진 */
function scene2(g, p) {
  g.fillStyle = '#dfe9e4'; g.fillRect(-60, -60, 320, 300); g.fillStyle = '#c79a66'; g.fillRect(-60, 104, 320, 200); for (let i = 0; i < 4; i++) line(g, [[-20, 116 + i * 14], [220, 112 + i * 14]], 'rgba(122,82,40,.35)', 2);
  if (p.c === 'ruler') { g.save(); g.translate(100, 136); g.rotate(-.03); fill(g, box(-86, -10, 172, 20, 3), '#ffe173', '#a9831a', 2.5); for (let i = 0; i < 21; i++) line(g, [[-80 + i * 8, -10], [-80 + i * 8, i % 5 ? -4 : 1]], '#5f4a0c', 1.6); g.restore(); }
  const y = 72; line(g, [[100, y - 34], [105, y - 56]], '#6b4423', 6); fill(g, P2(q => { q.moveTo(106, y - 48); q.quadraticCurveTo(128, y - 68, 140, y - 46); q.quadraticCurveTo(122, y - 36, 106, y - 48); }), '#6fb356', '#3b7a2a', 2.4);
  fill(g, P2(q => { q.moveTo(100, y - 34); q.bezierCurveTo(128, y - 52, 158, y - 30, 150, y + 6); q.bezierCurveTo(144, y + 40, 118, y + 54, 100, y + 44); q.bezierCurveTo(82, y + 54, 56, y + 40, 50, y + 6); q.bezierCurveTo(42, y - 30, 72, y - 52, 100, y - 34); }), '#e4473b', '#8f1f18', 3); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(74, y - 8, 7, 15, .4, 0, TAU); g.fill();
  if (p.k === 'bad') { fill(g, P2(q => q.ellipse(121, y + 10, 17, 14, .3, 0, TAU)), '#7a4a26', '#5a3214', 2); dot(g, 117, y + 6, 4, '#4a2810'); dot(g, 127, y + 14, 3, '#4a2810'); }
}
/* 부위: [열쇠, 이름, 가림 종이 모양]. 앞에 있는 것부터 적는다 */
const CASE = [
  { f: scene0, name: { duck: '오리', hen: '닭' }, long: { duck: '오리', hen: '닭' }, C: { duck: '#d97706', hen: '#b91c1c' }, k: ['duck', 'hen'], c: ['pond', 'yard'], q: { k: 'hen', c: 'pond', r: 0, flip: false, s: .3 }, clue: '물', cl: ['연못', '마당'], by: '닭인데 <b>물가에 있다고</b> 오리라고 했네요.',
    parts: [['머리', P2(p => p.ellipse(126, 46, 40, 34, 0, 0, TAU))], ['몸', P2(p => p.ellipse(96, 98, 52, 40, 0, 0, TAU))], ['물', P2(p => p.roundRect(3, 92, 194, 66, 6))], ['하늘', P2(p => p.roundRect(3, 3, 194, 68, 6))]] },
  { f: scene1, name: { good: '잘 구움', burnt: '탔음' }, long: { good: '잘 구운 쿠키', burnt: '탄 쿠키' }, C: { good: '#15803d', burnt: '#7c4a1e' }, k: ['good', 'burnt'], c: ['blue', 'red'], q: { k: 'good', c: 'red', r: 0, flip: false, s: .3 }, clue: '접시', cl: ['파란 접시', '빨간 접시'], by: '잘 구웠는데 <b>빨간 접시에 있다고</b> 탔다고 했네요.',
    parts: [['초코칩', P2(p => { for (const [x, y] of [[82, 72], [106, 60], [122, 82], [96, 98], [112, 108], [76, 92]]) { p.moveTo(x + 10, y); p.arc(x, y, 10, 0, TAU); } })], ['쿠키', P2(p => p.arc(100, 80, 46, 0, TAU))], ['접시', P2(p => { p.arc(100, 80, 72, 0, TAU); p.moveTo(146, 80); p.arc(100, 80, 46, 0, TAU, true); })], ['식탁보', P2(p => { p.roundRect(3, 3, 194, 154, 6); p.moveTo(172, 80); p.arc(100, 80, 72, 0, TAU, true); })]] },
  { f: scene2, name: { fresh: '싱싱함', bad: '상했음' }, long: { fresh: '싱싱한 사과', bad: '상한 사과' }, C: { fresh: '#15803d', bad: '#7c4a1e' }, k: ['fresh', 'bad'], c: ['none', 'ruler'], q: { k: 'fresh', c: 'ruler', r: 0, flip: false, s: .3 }, clue: '자', cl: ['자 없음', '자 있음'], by: '싱싱한데 <b>자가 찍혔다고</b> 상했다고 했네요.',
    parts: [['잎', P2(p => p.ellipse(120, 20, 30, 17, 0, 0, TAU))], ['사과', P2(p => p.ellipse(100, 76, 55, 45, 0, 0, TAU))], ['자', P2(p => p.roundRect(8, 121, 184, 30, 5))], ['벽', P2(p => p.roundRect(3, 3, 194, 100, 6))]] }
];
const ALT = ['몸', '쿠키', '사과']; // 가려도 답이 그대로인 '진짜 봐야 할 곳'
export function fresh(i) {
  const c = CASE[i], L = [...L4(c.k[0], c.c[0]), ...L4(c.k[1], c.c[1])].map(p => ({ ...p, n: p.k })), one = (k, d) => ({ k: c.k[k], c: c.c[d], n: c.k[k], r: rnd(-.05, .05), flip: Math.random() < .5, s: Math.random() });
  return { i, t: 0, stage: 'look', hide: -1, tried: {}, p: 1, miss: 0, tries: 0, L: shuffle(L), more: shuffle([one(0, 0), one(0, 0), one(0, 1), one(1, 1), one(1, 1), one(1, 0)]), sel: {}, exam: null, last: null, found: 0 };
}
const C = s => CASE[s.i], wrongK = s => C(s).k.find(k => k !== C(s).q.k), part = s => (s.hide < 0 ? null : C(s).parts[s.hide][0]);
/* 틀린 답을 얼마나 믿는지(%): 단서를 가리면 뚝 떨어진다 */
const goal = s => (part(s) === C(s).clue ? .09 : part(s) === ALT[s.i] ? .9 : s.hide < 0 ? .95 : .93);
const pick = s => Object.keys(s.sel).filter(n => s.sel[n]).map(Number);
const card = n => [92 + (n % 3) * 142, 112 + Math.floor(n / 3) * 112, 132, 104];
const pen = document.createElement('canvas').getContext('2d');
export const swipe = () => false; export function move() { } export function up() { }
export function down(s, x, y, api) {
  if (s.exam) return exam.skip(s.exam);
  if (s.stage === 'look') { const u = (x - BX) / K, v = (y - BY) / K; if (u < 0 || u > 200 || v < 0 || v > 160) return; act.cover(s, C(s).parts.findIndex(q => pen.isPointInPath(q[1], u, v)), api); return; }
  const n = s.more.findIndex((_, j) => { const [a, b, w, h] = card(j); return Math.abs(x - a) < w / 2 + 4 && Math.abs(y - b) < h / 2 + 5; }); if (n < 0) return;
  if (!s.sel[n] && pick(s).length > 1) return api.tip('사진은 <b>두 장</b>만 더할 수 있어요. 고른 사진을 다시 누르면 빠져요.'); s.sel[n] = !s.sel[n]; api.say('');
}
export const act = { cover(s, n, api) { n = +n; if (s.stage !== 'look' || n < 0) return; s.hide = s.hide === n ? -1 : n; if (s.hide >= 0) s.tried[n] = 1; api.say(''); } };
export function run(s, api) {
  if (s.exam) return; const c = C(s);
  if (s.stage === 'look') {
    if (s.hide < 0) return; if (part(s) === c.clue) { s.stage = 'fix'; s.hide = -1; return api.say(`찾았어요! ${c.by} 이제 고쳐 주세요.`, 'ok'); }
    s.miss++; return api.tip(`<b>${part(s)}</b>${eul(part(s))} 가려도 대답이 그대로예요. 가렸을 때 대답이 바뀌는 곳을 찾아보세요.`);
  }
  if (pick(s).length < 2) return; s.tries++; s.exam = exam.start(shuffle([0, 1].flatMap(k => [0, 1].map(d => ({ k: c.k[k], c: c.c[d], r: rnd(-.05, .05), flip: Math.random() < .5, s: Math.random() })))), [...s.L, ...pick(s).map(n => s.more[n])]);
}
const eul = w => ((w.charCodeAt(w.length - 1) - 44032) % 28 ? '을' : '를');
function hint(s) { const c = C(s), q = s.last.r.find(r => !r.ok).q, k = c.long[q.k], d = c.cl[c.c.indexOf(q.c)]; return `아직 <b>${s.i === 0 ? `${d}에 있는 ${k}` : s.i === 1 ? `${d}의 ${k}` : `${q.c === 'ruler' ? '자가 찍힌' : '자가 없는'} ${k}`}</b> 사진을 못 봤어요.`; }
export function tick(s, dt, api) {
  s.t += dt; const g = goal(s); s.p += clamp(g - s.p, -dt * 2.4, dt * 2.4); const e = s.exam; if (!e || s.fin) return;
  if (exam.tick(e, dt)) { s.last = e; const n = exam.score(e); if (n === 4) { s.fin = 1; const k = !s.miss && s.tries === 1; api.finish(k, `AI가 이제 ${C(s).clue}에 속지 않아요!`, `AI가 이제 ${C(s).clue}에 속지 않아요. 까닭을 모두 밝혔어요!`, `사진을 가려 보고 AI가 ${C(s).clue}만 보고 있다는 것을 찾아 고쳤어요.`); } else { s.exam = null; api.tip(`네 장 가운데 ${n}장을 맞혔어요. ${hint(s)}`); api.view(); } }
}
export const chip = s => (s.exam ? `시험 ${Math.min(s.exam.n + 1, 4)} / 4` : s.stage === 'look' ? 'AI가 틀렸어요' : `더할 사진 ${pick(s).length} / 2`);
export function view(s, edit) {
  const c = C(s), b = !edit || !!s.exam;
  if (s.stage === 'look') return { run: '이곳 때문이에요 ▶', off: s.hide < 0, ctl: `<div class="md-big dt-case"><b>${c.long[c.q.k]}</b> 사진인데<br>AI는 <b class="no">${c.long[wrongK(s)]}</b>${s.i ? '라' : '라'}고 해요</div><p class="md-l">가림 종이로 덮어 볼 곳</p><div class="md-opt">${c.parts.map(([n], j) => `<button data-do="cover ${j}" class="${s.hide === j ? 'on' : ''}">${n}</button>`).join('')}</div><p class="md-how">한 곳씩 가려 보고, <b>대답이 바뀌는 곳</b>을 찾으세요.</p><p class="md-how">⭐ 까닭도 고치기도 한 번에 맞히기</p>` };
  return { run: edit ? '다시 가르치기 ▶' : '', off: b || pick(s).length < 2, ctl: `<div class="md-big">더할 사진 <b>${pick(s).length}</b> / 2장</div><p class="md-how">AI가 배운 사진 여덟 장이 가운데 줄에 있어요. 무엇이 모자란지 보고 <b>두 장</b>을 더하세요.</p><p class="md-how">⭐ 까닭도 고치기도 한 번에 맞히기</p>` };
}
/* ---------- 그림 ---------- */
function paper(g, p) { g.save(); g.clip(p, 'evenodd'); g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, 200, 160); g.strokeStyle = 'rgba(120,110,90,.4)'; g.lineWidth = 1.6; for (let i = -160; i < 200; i += 9) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 160, 160); g.stroke(); } g.restore(); g.strokeStyle = '#6b6354'; g.lineWidth = 2; g.setLineDash([6, 4]); g.stroke(p); g.setLineDash([]); }
/* 배운 사진 여덟 장: 이름표마다 네 장씩 묶어 보여 준다 */
function album(g, s, y) { const c = C(s); c.k.forEach((k, j) => { const x = 14 + j * 340; fill(g, box(x, y - 44, 332, 88, 10), 'rgba(255,255,255,.75)', c.C[k], 3); s.L.filter(p => p.k === k).forEach((p, n) => photo(g, x + 46 + n * 80, y + 4, 75, 68, q => c.f(q, p))); label(g, `${c.name[k]}${small(g) ? '' : ' · 배운 사진'}`, x + 166, y - 45, c.C[k], 16); }); }
export function draw(g, s, T) {
  const c = C(s); if (s.exam) return exam.draw(g, s.exam, T, c.f, k => c.name[k], k => c.C[k]); const lite = small(g);
  g.fillStyle = '#f3ecdc'; g.fillRect(-600, -10, 1900, 530); g.fillStyle = '#e3d6bd'; g.fillRect(-600, 384, 1900, 150);
  if (s.stage === 'look') {
    const w = wrongK(s), other = s.p < .5, k = other ? c.q.k : w; fill(g, box(BX - 9, BY - 9, BW + 18, BH + 18, 8), '#fff', '#b9b4a6', 2.5); g.save(); g.beginPath(); g.roundRect(BX, BY, BW, BH, 4); g.clip(); g.translate(BX, BY); g.scale(K, K); c.f(g, c.q); if (s.hide >= 0) paper(g, c.parts[s.hide][1]); g.restore();
    bot(g, 584, 268, 1.35, { t: T, mood: other ? 'think' : 'ok' }); talkBox(g, `${c.name[k]}!`, 538, 40, 570, 84, 25, c.C[k]);
    fill(g, box(486, 286, 196, 84, 12), '#fff', '#b9b4a6', 2.5); [[w, s.p], [c.q.k, 1 - s.p]].forEach(([n, v], j) => { const y = 311 + j * 35; tx(g, c.name[n], 496, y, lite ? 15 : 18, c.C[n], { a: 'left', min: lite ? 9 : 12.5 }); fill(g, box(562, y - 9, 66, 18, 9), '#ece7da'); if (v > .06) fill(g, box(562, y - 9, 66 * v, 18, 9), c.C[n]); tx(g, `${Math.round(v * 100)}%`, 676, y, lite ? 15 : 18, INK, { a: 'right', min: lite ? 9 : 12.5 }); });
    album(g, s, 448); return;
  }
  s.more.forEach((p, n) => { const [x, y, w, h] = card(n), on = s.sel[n]; photo(g, x, y, w, h, q => c.f(q, p), { on, tag: c.name[p.k], c: on ? c.C[p.k] : '#7b7565', z: 16, dim: !on && pick(s).length > 1 ? .4 : 0 }); if (on) { dot(g, x + w / 2 - 12, y - h / 2 + 12, 13, '#d2562a'); tx(g, '+', x + w / 2 - 12, y - h / 2 + 12, 22, '#fff', { min: 9 }); } });
  bot(g, 584, 284, 1.15, { t: T, mood: s.last ? 'no' : 'ok' }); talkBox(g, s.last ? '아직 헷갈려요' : '더 배울래요', 572, 84, 582, 126, 19); g.fillStyle = '#e3d6bd'; g.fillRect(-600, 288, 1900, 240); album(g, s, 354);
  const n = pick(s).length; tx(g, n < 2 ? '위에서 두 장을 골라 더하기' : '이제 다시 가르쳐 주세요', 350, 436, 24, '#5b4a2e'); for (let j = 0; j < 2; j++) fill(g, box(284 + j * 70, 460, 62, 16, 8), j < n ? '#d2562a' : '#cdbd9c');
}
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); s.p = goal(s); draw(g, s, 1.3); };
