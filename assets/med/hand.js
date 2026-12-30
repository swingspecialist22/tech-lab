/* 미래 병원 ③ 로봇 손: 팔 근육 신호로 로봇 손을 움직인다.
   첫 판: 신호를 보고 손동작 알아맞히기. 둘째·셋째 판: 꾹 누르면 근육에 힘이 들어가고, 힘이 셀수록 로봇 손도 세게 쥔다. */
import { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, rnd, shuffle, small } from './kit.js';

export const NAMES = ['신호 읽기', '힘 맞추기', '하루 보내기'];
const MOVE = { fist: ['주먹 쥐기', 1, .25], open: ['손 펴기', .22, 1], pinch: ['집기', .6, .55] }, KEYS = Object.keys(MOVE);
/* lo~hi: 알맞은 힘, max: 넘으면 망가짐 */
const THING = {
  cup: { n: '물이 든 종이컵', grip: 'fist', lo: 34, hi: 56, max: 70, bad: '종이컵이 찌그러져서 물이 넘쳤어요. 조금 살살 쥐어 보세요.' },
  egg: { n: '달걀', grip: 'fist', lo: 18, hi: 34, max: 46, bad: '달걀이 깨졌어요. 아주 살살 쥐어 보세요.' },
  bell: { n: '무거운 아령', grip: 'fist', lo: 72, hi: 94, max: 999, bad: '' },
  pencil: { n: '연필', say: '책상 위의 <b>연필</b>을 들어요.', grip: 'pinch', lo: 24, hi: 42, max: 60, bad: '연필이 부러졌어요. 조금 살살 집어 보세요.', no: { fist: '주먹으로 쥐면 글씨를 쓸 수 없어요.', open: '손을 펴면 연필을 들 수 없어요.' } },
  tray: { n: '간식 쟁반', say: '<b>간식 쟁반</b>을 손바닥에 올려요.', grip: 'open', lo: 0, hi: 0, max: 999, bad: '', no: { fist: '주먹 위에서는 쟁반이 흔들려요.', pinch: '두 손가락으로는 쟁반이 기울어요.' } },
  shake: { n: '친구와 악수', say: '<b>친구와 악수</b>해요.', grip: 'fist', lo: 20, hi: 36, max: 48, bad: '아야! 친구 손이 아파요. 더 살살 잡아 주세요.', no: { open: '손을 펴고만 있으면 악수가 안 돼요.', pinch: '손끝으로 집으면 친구가 놀라요.' } },
  bag: { n: '무거운 가방', say: '책이 가득 든 <b>가방</b>을 들어요.', grip: 'fist', lo: 66, hi: 90, max: 999, bad: '', no: { open: '손을 펴면 가방이 떨어져요.', pinch: '두 손가락으로는 너무 무거워요.' } }
};
const LIST = [[], ['cup', 'egg', 'bell'], ['pencil', 'shake', 'tray', 'bag']], QN = 5;
export function fresh(i) {
  const s = { i, go: true, t: 0, miss: 0, f: 0, hold: false, c: 0, sig: [] };
  if (!i) return Object.assign(s, { learn: {}, play: null, quiz: null, q: 0, ans: null });
  return Object.assign(s, { list: LIST[i], j: 0, grip: i === 1 ? 'fist' : null, good: 0, st: 'grip', st_t: 0 });
}
const cur = s => THING[s.list[s.j]];
export const swipe = s => s.i > 0;
export function down(s) { if (s.i) s.hold = true; }
export function up(s) { s.hold = false; }
export function move() { }

export function tick(s, dt, api) {
  s.t += dt;
  if (!s.i) {
    const k = s.play ? s.play.k : s.quiz && !s.ans ? s.quiz[s.q] : null, m = k ? MOVE[k] : null, on = m && (s.t % 1.9) < 1.25 ? 1 : .04, w = s.quiz && !s.ans ? s.wob : [1, 1];
    s.sig.push([m ? m[1] * w[0] * on : .05, m ? m[2] * w[1] * on : .05, Math.random(), Math.random()]); if (s.sig.length > 150) s.sig.shift();
    if (s.play) { s.play.t += dt; if (s.play.t > 2.3) { s.learn[s.play.k] = 1; s.play = null; if (!s.quiz && KEYS.every(q => s.learn[q])) { ask(s); api.guide('quiz'); } api.view(); } }
    if (s.ans) { s.ans.t += dt; if (s.ans.t > 1.5) { const ok = s.ans.ok; s.ans = null; if (ok) { s.q++; if (s.q >= QN) return api.finish(s.miss <= 1, '신호 다섯 개를 모두 알아들었어요!'); wob(s); } api.view(); } }
    const q = s.play ? s.play.k : s.ans ? s.ans.k : null; s.pose = q; s.c = clamp(s.c + (q ? dt : -dt) * 3, 0, 1); if (q) s.last = q; return;
  }
  const o = cur(s); s.st_t += dt;
  if (s.st === 'break') { if (s.st_t > 1.7) { s.st = 'grip'; s.f = 0; s.good = 0; s.st_t = 0; api.view(); } return; }
  if (s.st === 'lift') { if (s.st_t > 1.7) { if (s.j === s.list.length - 1) { s.go = false; s.st = 'end'; return s.i === 1 ? api.finish(!s.miss, '세 가지를 모두 들었어요!') : api.finish(s.miss <= 1, '', '로봇 손으로 하루를 잘 보냈어요!', `연필, 악수, 쟁반, 가방에 맞게 로봇 손을 움직였어요. 실수는 ${s.miss}번이에요.`); } s.j++; Object.assign(s, { st: 'grip', st_t: 0, f: 0, good: 0, grip: s.i === 1 ? 'fist' : null }); api.view(); } return; }
  if (s.st === 'end') return;
  if (!s.grip) { s.f = 0; return; }
  if (s.grip === 'open') { s.good += dt; if (s.good > .8) { s.st = 'lift'; s.st_t = 0; api.view(); } return; }
  s.f = clamp(s.f + (s.hold ? 32 : -24) * dt, 0, 100);
  if (s.f > o.max) { s.st = 'break'; s.st_t = 0; s.miss++; s.hold = false; api.tip(o.bad); return api.view(); }
  s.good = s.f >= o.lo && s.f <= o.hi ? s.good + dt : Math.max(0, s.good - dt * .8);
  if (s.good > 1.6) { s.st = 'lift'; s.st_t = 0; s.hold = false; api.say(s.i === 1 ? `${o.n} 들기 성공!` : '알맞은 힘으로 잡았어요!', 'ok'); api.view(); }
}
const wob = s => { s.wob = [rnd(.86, 1.12), rnd(.86, 1.12)]; s.sig = []; };
function ask(s) { let q; do q = shuffle([...KEYS, KEYS[Math.floor(rnd(0, 3))], KEYS[Math.floor(rnd(0, 3))]]); while (q.some((k, i) => i && k === q[i - 1])); s.quiz = q; s.q = 0; wob(s); }
export const act = {
  sig(s, k, api) { if (s.play || s.ans) return; api.say(''); if (!s.quiz) { s.play = { k, t: 0 }; s.t = 0; s.sig = []; return; } const ok = k === s.quiz[s.q]; s.ans = { k, ok, t: 0 }; if (ok) api.say('맞아요! 로봇 손이 신호대로 움직였어요.', 'ok'); else { s.miss++; api.tip('다른 동작이에요. <b>어느 쪽 근육이 더 큰지</b> 수첩과 견주어 보세요.'); } },
  grip(s, k, api) { const o = cur(s); if (k !== o.grip) { s.miss++; return api.tip(o.no[k]); } api.say(''); s.grip = k; s.good = 0; s.f = 0; }
};
export const chip = s => (!s.i ? (s.quiz ? `신호 ${Math.min(QN, s.q + 1)} / ${QN}` : `수첩 ${Object.keys(s.learn).length} / 3`) : `${s.j + 1} / ${s.list.length} · ${cur(s).n}`);
const feel = s => { const o = cur(s); return s.f < o.lo ? ['미끄러져요', '#d97706'] : s.f <= o.hi ? ['딱 좋아요', '#16a34a'] : ['너무 세요', '#dc2626']; };
const bars = k => `<i class="md-bar"><u style="height:${MOVE[k][1] * 100}%"></u><u style="height:${MOVE[k][2] * 100}%"></u></i>`;
export function view(s, edit) {
  if (!s.i) return { ctl: `<p class="md-l">${s.quiz ? '이 신호는 어떤 동작일까요?' : '눌러서 신호를 살펴보세요'}</p><div class="md-sig">${KEYS.map(k => `<button data-do="sig ${k}" class="${s.play && s.play.k === k ? 'on' : ''}"${!edit || s.play || s.ans ? ' disabled' : ''}>${s.learn[k] ? bars(k) : '<i class="md-bar no">?</i>'}<b>${MOVE[k][0]}</b></button>`).join('')}</div><p class="md-key"><span class="a">안쪽 근육</span><span class="b">바깥쪽 근육</span></p>${s.quiz ? '<p class="md-how">⭐ 한 번까지는 틀려도 괜찮아요</p>' : ''}` };
  const o = cur(s), done = s.list.map((k, j) => `<span class="${j < s.j || !edit ? 'on' : ''}">${THING[k].n.split(' ').pop()}</span>`).join('');
  return { ctl: `<div class="md-list">${done}</div>` + (!edit ? '' : (s.i === 2 ? `<p class="md-ask">${o.say}</p>` : '') + (s.i === 2 && !s.grip ? `<p class="md-l">어떤 손동작이 좋을까요?</p><div class="md-opt">${KEYS.map(k => `<button data-do="grip ${k}">${MOVE[k][0]}</button>`).join('')}</div>` : s.grip === 'open' ? '<p class="md-how">손을 펴서 쟁반을 받쳐요.</p>' : `<button class="md-hold" id="hold"${s.st === 'grip' ? '' : ' disabled'}>💪 꾹 눌러서 힘 주기</button><p class="md-how">누르면 힘이 <b>세지고</b>, 떼면 <b>약해져요</b>. ${s.i === 1 ? '초록 칸에 머무르세요.' : '손끝 센서를 보며 맞추세요.'}</p>`)) + `<p class="md-how">⭐ ${s.i === 1 ? '한 번도 깨뜨리지 않기' : '실수 한 번까지'}</p>` };
}

/* ---------- 그림: 왼쪽에서 팔이 들어오고 손가락은 오른쪽을 본다 ---------- */
const SEG = [46, 36, 28], BEND = [.72, 1, .85];
function chain(x, y, a, c, q, z = 1) { const p = [[x, y]]; SEG.forEach((l, k) => { a += q * c * BEND[k]; x += Math.cos(a) * l * z; y += Math.sin(a) * l * z; p.push([x, y]); }); return p; }
function finger(g, p, w, dark) { line(g, p, '#33465a', w + 6); line(g, p, dark ? '#a9b8c6' : '#dbe4ec', w); p.slice(1, 3).forEach(([x, y]) => { dot(g, x, y, w * .36, '#33465a'); dot(g, x, y, w * .2, '#4fb3d9'); }); const [x, y] = p[3]; dot(g, x, y, w * .5, dark ? '#4a7d92' : '#4fb3d9'); }
/* 손가락을 물건에 닿을 때까지만 굽힌다 */
function touch(x, y, a, q, ox, oy, rx, ry, most) { for (let c = 0; c < most; c += .02) if (chain(x, y, a, c, q).slice(1).some(([u, v]) => ((u - ox) / (rx + 11)) ** 2 + ((v - oy) / (ry + 11)) ** 2 < 1)) return c; return most; }
const POSE = { fist: [1.42, 1.42, 1.05], open: [.04, .04, .1], pinch: [.86, .3, .62], rest: [.34, .38, .36] };
export function arm(g, y, pose, glow = [0, 0], obj = null) { // pose: [검지, 나머지, 엄지], obj: { x, y, rx, ry, all }
  const X = 322; let [a, b, c] = pose; if (obj) { a = Math.min(a, touch(X, y - 26, .06, 1, obj.x, obj.y, obj.rx, obj.ry, 1.6)); if (obj.all) b = a; c = Math.min(c, touch(X - 34, y + 34, .62, -1, obj.x, obj.y, obj.rx, obj.ry, 1.3)); }
  for (const k of [3, 2, 1]) finger(g, chain(X - k * 5, y - 26 - k * 8, .06 - k * .03, b, 1, .98 - k * .02), 19, true);
  fill(g, P2(p => { p.moveTo(-700, y - 58); p.lineTo(-60, y - 58); p.quadraticCurveTo(60, y - 66, 168, y - 38); p.lineTo(168, y + 38); p.quadraticCurveTo(60, y + 70, -60, y + 62); p.lineTo(-700, y + 62); p.closePath(); }), '#f6cfa8', '#c99770', 4);
  [[-20, glow[0], '#e0573a'], [22, glow[1], '#2f7fd1']].forEach(([d, v, q]) => { g.globalAlpha = .28 + v * .72; g.fillStyle = q; g.beginPath(); g.ellipse(78, y - d * 1.2, 58 + v * 6, 15 + v * 8, d < 0 ? -.08 : .1, 0, TAU); g.fill(); g.globalAlpha = 1; });
  fill(g, box(140, y - 47, 104, 94, 16), '#3d5368', '#25384a', 4); [[-26, glow[1], '#5aa5ee'], [26, glow[0], '#ff8d6b']].forEach(([d, v, q]) => { fill(g, box(156, y + d - 9, 30, 18, 6), v > .3 ? q : '#8b9aa8', '#25384a', 2.5); }); line(g, [[196, y - 26], [216, y], [196, y + 26]], '#8b9aa8', 4); dot(g, 220, y, 7, '#22c55e');
  fill(g, box(240, y - 24, 34, 48, 8), '#8b9aa8', '#33465a', 3.500); fill(g, box(266, y - 48, 72, 92, 20), '#dbe4ec', '#33465a', 4); fill(g, box(282, y - 28, 34, 46, 9), '#4fb3d9', '#33465a', 3);
  if (obj && obj.draw) obj.draw();
  finger(g, chain(X - 34, y + 34, .62, c, -1), 21, false); finger(g, chain(X, y - 26, .06, a, 1), 21, false);
}
function graph(g, sig) {
  fill(g, box(24, 338, 652, 146, 14), '#fff', '#b9c4c4', 3);
  [['바깥쪽 근육', 1, '#2f7fd1', 376], ['안쪽 근육', 0, '#e0573a', 446]].forEach(([n, k, c, y]) => { tx(g, small(g) ? n.slice(0, -3) : n, 40, y, 16, c, { a: 'left' }); line(g, [[150, y], [660, y]], '#e3e7e5', 2); const a = sig.map((q, i) => [150 + i * 3.4, y + (i % 2 ? 1 : -1) * 31 * q[k] * (.45 + .55 * q[2 + k])]); if (a.length > 1) line(g, a, c, 2.6); });
  line(g, [[34, 411], [666, 411]], '#e3e7e5', 2);
}
function item(g, k, x, y, t, st) { // 물건. st: break면 망가진 모습
  const bad = st === 'break', q = bad ? ease(t / .3) : 0;
  if (k === 'cup') { const w = 44 - q * 16; if (!bad) { g.fillStyle = '#7cc3ea'; g.fillRect(x - w + 4, y - 66, w * 2 - 8, 8); } fill(g, P2(p => { p.moveTo(x - 46, y - 64); p.quadraticCurveTo(x - 46 + q * 34, y, x - 34, y + 66); p.lineTo(x + 34, y + 66); p.quadraticCurveTo(x + 46 - q * 34, y, x + 46, y - 64); p.closePath(); }), '#fbf7ee', '#a89c80', 3.500); g.fillStyle = '#e4785a'; g.fillRect(x - 36 + q * 14, y - 8, 72 - q * 28, 20); if (bad) for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .27, u = t * 190; dot(g, x + Math.cos(a) * u, y - 70 + Math.sin(a) * u + 330 * t * t, 7, '#7cc3ea'); } }
  if (k === 'egg') { if (!bad) fill(g, P2(p => { p.moveTo(x, y - 40); p.bezierCurveTo(x + 26, y - 40, x + 34, y + 34, x, y + 36); p.bezierCurveTo(x - 34, y + 34, x - 26, y - 40, x, y - 40); }), '#f3dcc0', '#b58e63', 3.500); else { for (const d of [-1, 1]) fill(g, poly([[x, y - 30], [x + d * 26, y - 14], [x + d * (26 + q * 8), y + 18], [x + d * 8, y + 8], [x + d * 14, y - 6]]), '#f3dcc0', '#b58e63', 3); const h = Math.min(56, t * 150); fill(g, P2(p => p.ellipse(x, y + 18 + h, 34, 15, 0, 0, TAU)), 'rgba(255,255,255,.85)', '#d9d4c4', 2); fill(g, P2(p => p.ellipse(x, y + 14 + h, 16, 11, 0, 0, TAU)), '#f9b233', '#c9830f', 2.5); } }
  if (k === 'bell') { for (const d of [-1, 1]) { fill(g, box(x + d * 66 - 16, y - 46, 32, 92, 9), '#3f4a55', '#1f272f', 4); fill(g, box(x + d * 92 - 11, y - 32, 22, 64, 7), '#55626e', '#1f272f', 4); } fill(g, box(x - 52, y - 12, 104, 24, 8), '#aab6c0', '#4d5b66', 3.500); }
  if (k === 'pencil') { const a = bad ? q * .5 : 0; for (const d of bad ? [-1, 1] : [0]) { g.save(); g.translate(x, y); g.rotate(-.9 + d * a); if (d !== 1) { fill(g, box(-96, -8, bad ? 96 : 176, 16, 3), '#f4b93a', '#a5731a', 3); fill(g, box(-110, -8, 18, 16, 4), '#e4785a', '#a5731a', 3); } if (d !== -1) { if (bad) fill(g, box(0, -8, 80, 16, 3), '#f4b93a', '#a5731a', 3); fill(g, poly([[80, -8], [104, 0], [80, 8]]), '#f6dcb4', '#a5731a', 3); dot(g, 101, 0, 3.500, '#2b2b2b'); } g.restore(); } }
  if (k === 'shake') { const u = bad ? Math.sin(t * 40) * 4 : 0; line(g, [[x + 330, y + 54 + u], [x + 70, y + 12 + u]], '#2f7a68', 84); line(g, [[x + 330, y + 54 + u], [x + 76, y + 13 + u]], '#3d9c86', 76); line(g, [[x + 66, y + 10 + u], [x - 8, y + u]], '#c99770', 60); line(g, [[x + 66, y + 10 + u], [x - 8, y + u]], '#fbd9b9', 53); line(g, [[x + 34, y - 22 + u], [x + 2, y - 36 + u]], '#c99770', 24); line(g, [[x + 34, y - 22 + u], [x + 2, y - 36 + u]], '#fbd9b9', 18); if (bad) { pill(g, '아야!', x + 130, y - 78, '#dc2626', 24); } }
  if (k === 'tray') { fill(g, box(x - 96, y - 10, 192, 14, 7), '#b97a3a', '#7a4a1c', 3.500); fill(g, box(x - 62, y - 54, 36, 44, 6), '#7cc3ea', '#3a7fa8', 3); fill(g, P2(p => p.arc(x + 34, y - 30, 21, 0, TAU)), '#d99a4e', '#8a5a26', 3); dot(g, x + 34, y - 30, 7, '#7a4a1c'); }
  if (k === 'bag') { g.strokeStyle = '#7a3d1d'; g.lineWidth = 15; g.beginPath(); g.moveTo(x - 44, y + 62); g.bezierCurveTo(x - 46, y - 18, x + 46, y - 18, x + 44, y + 62); g.stroke(); g.strokeStyle = '#a8562b'; g.lineWidth = 9; g.stroke(); fill(g, box(x - 74, y + 56, 148, 112, 16), '#c4672f', '#7a3d1d', 4); fill(g, box(x - 44, y + 92, 88, 50, 9), '#d98046', '#7a3d1d', 3); }
}
const SIZE = { cup: [40, 60, 402, 0], egg: [27, 37, 400, 4], bell: [30, 12, 402, 6], pencil: [9, 9, 404, 26], shake: [34, 27, 404, 2], bag: [34, 9, 402, 4], tray: [0, 0, 0, 0] };
function table(g, y = 392) { g.fillStyle = '#c9a173'; g.fillRect(-600, y, 1900, 16); g.fillStyle = '#a97f52'; g.fillRect(-600, y + 16, 1900, 300); }
export function draw(g, s) {
  g.fillStyle = '#e6eef0'; g.fillRect(-600, 0, 1900, 504); g.fillStyle = 'rgba(90,130,145,.13)'; for (let x = -580; x < 1300; x += 40) for (let y = 30; y < 330; y += 40) { g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
  if (!s.i) { const e = s.sig[s.sig.length - 1] || [0, 0], p = POSE.rest.map((v, k) => mix(v, POSE[s.last || 'open'][k], ease(s.c))); arm(g, 196, p, s.sig.length ? [e[0], e[1]] : [0, 0]); graph(g, s.sig);
    if (s.quiz && !s.ans && s.q < QN) { fill(g, box(486, 128, 150, 92, 18), '#fff', '#b9c4c4', 3); tx(g, '?', 561, 178, 58, '#bf5029'); } else if (s.play || s.ans) pill(g, MOVE[(s.play || s.ans).k][0], 566, 172, s.ans ? (s.ans.ok ? '#16a34a' : '#dc2626') : INK, 24); return; }
  const k = s.list[s.j], o = THING[k], lift = s.st === 'lift' ? ease(s.st_t / .7) * 62 : s.st === 'end' ? 62 : 0, [rx, ry, ox, oy] = SIZE[k], base = { cup: 326, egg: 300, bell: 344, pencil: 300, shake: 246, tray: 300, bag: 222 }[k], y = base - lift * (k === 'shake' ? 0 : 1), sway = k === 'shake' && lift ? Math.sin(s.st_t * 9) * 12 : 0;
  table(g); if (k === 'egg') fill(g, poly([[374, 392], [426, 392], [418, 336], [382, 336]]), '#8fb7c4', '#4f7d8b', 3.500); if (k === 'pencil') fill(g, box(320, 380, 150, 14, 3), '#fff', '#b9c4c4', 3);
  const f = s.f / 100;
  if (k === 'tray') { const up = s.grip === 'open'; if (!up) item(g, 'tray', 560, 384, 0); if (!up) arm(g, y + 20, POSE.rest, [.2, .1]); else { g.save(); g.translate(0, 2 * y); g.scale(1, -1); arm(g, y, [.04, .04, -.5], [.2, 1]); g.restore(); item(g, 'tray', 446, y + 9 - mix(60, 0, s.st === 'grip' ? ease(s.good / .5) : 1), 0); } return; } // 손바닥이 위로 가게 뒤집어 받친다
  const full = s.grip === 'pinch' ? [1.3, .3, 1.2] : [1.6, 1.6, 1.3], c = s.grip ? clamp(s.f / 14, 0, 1) : 0, open = [.1, .12, .02];
  arm(g, y + sway, open.map((v, q) => mix(v, full[q], c)), [f, .2 + f * .2], { x: ox, y: y + oy + sway, rx, ry, all: s.grip !== 'pinch', draw: () => item(g, k, ox, y + oy + sway, s.st_t, s.st) });
  if (!s.grip) return;
  fill(g, box(622, 94, 44, 280, 12), '#fff', INK, 3.500); const yy = v => 368 - v * 2.68; if (s.i === 1) { g.fillStyle = '#86dfa6'; g.fillRect(626, yy(o.hi), 36, yy(o.lo) - yy(o.hi)); if (o.max < 100) { g.fillStyle = '#f6b3b0'; g.fillRect(626, 100, 36, yy(o.max) - 100); } }
  g.fillStyle = s.i === 1 ? 'rgba(51,65,63,.28)' : 'rgba(47,127,209,.5)'; g.fillRect(626, yy(s.f), 36, 370 - yy(s.f)); line(g, [[612, yy(s.f)], [676, yy(s.f)]], INK, 6); if (!small(g)) tx(g, '힘', 644, 78, 18);
  const [w, q] = s.st === 'break' ? ['너무 세요', '#dc2626'] : s.st === 'grip' ? feel(s) : ['딱 좋아요', '#16a34a']; pill(g, small(g) ? w : `손끝 센서: ${w}`, 500, 104, q, 18);
  if (s.st === 'grip' && s.good > 0) { g.strokeStyle = '#d6dedc'; g.lineWidth = 9; g.beginPath(); g.arc(500, 158, 21, 0, TAU); g.stroke(); g.strokeStyle = '#16a34a'; g.beginPath(); g.arc(500, 158, 21, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(s.good / 1.6, 0, 1)); g.stroke(); }
}
export { MOVE, POSE, item, table };
