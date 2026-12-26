/* 기술 실습실 · 수송 › 드론 코딩
   파이썬 코드로 드론을 날린다. 명령은 이 활동에서 쓰려고 만든 drone 모듈이다(한 번에 20~500 cm).
   실행기는 라즈베리파이 실습의 py.js, 비행 계산은 code-sim.js. 저장: code-<미션>(코드), m, solved */
import { createPython, BF, Mod, E, P, isNum, nv } from '../rpi/py.js';
import { pyEditor } from '../rpi/editor.js';
import { $, clamp, makePage } from '../construct/page.js';
import { course, flyer } from './code-sim.js';
import { CodeScene } from './code-scene.js';
import { myDesign, useDrone } from './my-drone.js';

/* ---------- 미션 ---------- */
const HEAD = 'from drone import Drone\n\ndrone = Drone()\ndrone.connect()\n\n';
const START = {
  seq: HEAD + 'drone.takeoff()\ndrone.move_forward(100)\ndrone.land()\n',
  loop: HEAD + 'drone.takeoff()\ndrone.move_forward(300)\ndrone.rotate_clockwise(90)\ndrone.land()\n',
  sense: HEAD + 'drone.takeoff()\nprint(drone.get_distance_tof())\ndrone.move_forward(100)\nprint(drone.get_distance_tof())\ndrone.land()\n',
  farm: HEAD + 'drone.takeoff()\ndrone.move_forward(100)\ndrone.move_forward(300)\ndrone.move_right(100)\ndrone.land()\n',
  free: HEAD + 'drone.takeoff()\nfor i in range(5):\n    drone.move_forward(300)\n    drone.rotate_clockwise(144)\ndrone.land()\n'
};
const MISSIONS = [
  { key: 'seq', name: '① 순서대로', text: '코드를 고쳐 담을 넘고 착륙장에 내리세요. 바닥 한 칸은 1\u00a0m(100\u00a0cm)예요.', learn: ['프로그램은 위에서부터 <b>한 줄씩 차례대로</b> 해요. 순서가 바뀌면 결과도 달라져요.', '드론에게는 <b>어느 쪽으로, 얼마나</b> 갈지 숫자로 정확히 알려 줘야 해요.', '부딪힐 것이 있으면 <b>먼저 올라간 뒤</b> 움직여요.'] },
  { key: 'loop', name: '② 반복하기', text: '고리 네 개를 모두 지나 제자리에 내리세요. 앞으로 가는 명령은 한 줄만 써요.', learn: ['똑같은 일은 <b>반복문(for)</b>으로 묶어 한 번만 써요.', '네모 그리기는 <b>앞으로 가고 도는 일</b>을 네 번 되풀이한 것이에요.', '횟수와 각도를 바꾸면 세모나 별도 그릴 수 있어요.'] },
  { key: 'sense', name: '③ 센서로 찾기', text: '상자 위에 내리세요. 실행할 때마다 상자 자리가 바뀌어요.', learn: ['<b>센서로 재고, 판단하고, 움직이기</b>를 되풀이했어요. 이것이 자동 제어예요.', '숫자로 정해 두지 않아서 <b>자리가 바뀌어도</b> 같은 코드로 찾아요.', '진짜 드론도 아래쪽 거리 센서로 높이를 맞추고 천천히 내려요.'] },
  { key: 'farm', name: '④ 논에 비료 주기', text: '논 16칸 위를 모두 날고 논 밖에 내리세요. 움직이는 명령은 다섯 줄까지만 써요.', learn: ['넓은 곳을 빠짐없이 지나려면 <b>지그재그</b>로 날아요.', '여러 명령을 묶어 되풀이하면 넓은 논도 <b>짧은 코드</b>로 돌볼 수 있어요.', '농업용 드론은 이렇게 논 위를 날며 비료나 약을 뿌려요. 사진을 찍어 지도를 만들 때도 같은 길로 날아요.'] },
  { key: 'free', name: '자유 비행', text: '마음대로 코딩해서 날려 보세요. 지나간 길이 점으로 남아요.' }
];

/* ---------- 드론 명령 ---------- */
const MOVE = { move_forward: ['forward', '앞으로'], move_back: ['back', '뒤로'], move_left: ['left', '왼쪽으로'], move_right: ['right', '오른쪽으로'], move_up: ['up', '위로'], move_down: ['down', '아래로'] };
const TURN = { rotate_clockwise: ['cw', '오른쪽으로 돌기'], rotate_counter_clockwise: ['ccw', '왼쪽으로 돌기'] };
const FLIP = { flip_forward: '앞으로', flip_back: '뒤로', flip_left: '왼쪽으로', flip_right: '오른쪽으로' };
const NAMES = ['connect', 'takeoff', 'land', ...Object.keys(MOVE), ...Object.keys(TURN), ...Object.keys(FLIP), 'get_distance_tof', 'get_height', 'get_battery', 'set_speed', 'end'];

const scene = new CodeScene($('field')), code = $('code');
const own = myDesign(); if (own) { useDrone(scene, own); document.querySelector('.page-h p').textContent = '내가 만든 드론을 파이썬 코드로 날려 보세요.'; } // 드론 만들기에서 설계한 드론
let F = flyer(course('seq')), running = false, gen = 0, rate = 1, top = false, now = '', lines = new Set(), reads = 0, spin = 0, linked = false, out = '', live = -1, cur = 0;

const fail = msg => { throw E('DroneError', msg); };
const val = (n, a, k, key, lo, hi, unit) => {
  const o = P(n, a, k, [key]), v = nv(o[key]);
  if (!isNum(o[key])) throw E('TypeError', `${n}()의 괄호 안에는 숫자를 넣어요. 예: ${n}(${lo === 1 ? 90 : 100})`);
  if (v < lo || v > hi) fail(unit === 'cm' && v > 0 && v < lo ? `지금은 ${v} cm예요. 한 번에 20 cm부터 움직일 수 있어요. 1 m는 100이에요.` : `${n}()에는 ${lo}부터 ${hi}까지 넣을 수 있어요. 지금은 ${v}${unit === 'cm' ? ' cm' : ''}예요.`);
  return v;
};
const ready = air => {
  if (!linked) fail('드론과 아직 이어지지 않았어요. 먼저 connect()를 써요.');
  if (air === true && !F.fly) fail('드론이 땅에 있어요. 움직이기 전에 takeoff()로 떠올라요.');
  if (air === false && F.fly) fail('이미 떠 있어요. takeoff()는 한 번만 써요.');
};
function* fly(kind, v, text) {
  const c = F.go(kind, v); live = py.line; now = text; spin = 0; reveal(live - 1); strip();
  if (c.error) fail(page.key() === 'sense' ? '연습장 끝이에요. 상자를 지나쳤는지 살펴보세요.' : '연습장 밖으로 나가는 명령이에요. 거리나 방향을 살펴보세요.');
  yield { until: () => c.done };
  if (c.note === 'high') tip('이 연습장에서는 5 m까지만 올라가요.');
  if (c.note === 'low') tip('바닥에 가까워서 20 cm 높이에서 멈췄어요. 내릴 때는 land()를 써요.');
  return null;
}
function drone() {
  return {
    pyType: 'Drone', hint: '쓸 수 있는 명령은 코드 칸 위 단추에 있어요.', repr: () => '<드론>', pyNames: () => NAMES,
    pyGet(n) {
      if (MOVE[n]) return new BF(n, function* (a, k) { const v = val(n, a, k, 'x', 20, 500, 'cm'); ready(true); lines.add(py.line); return yield* fly(MOVE[n][0], v, `${MOVE[n][1]} ${v} cm`); }, true);
      if (TURN[n]) return new BF(n, function* (a, k) { const v = val(n, a, k, 'x', 1, 360, '도'); ready(true); return yield* fly(TURN[n][0], v, `${TURN[n][1]} ${v}°`); }, true);
      if (FLIP[n]) return new BF(n, function* (a, k) { P(n, a, k, []); ready(true); return yield* fly(n, 0, `${FLIP[n]} 뒤집기`); }, true);
      switch (n) {
        case 'connect': return new BF(n, function* (a, k) { P(n, a, k, []); live = py.line; now = '드론과 잇는 중'; strip(); yield { sleep: .5 / rate }; linked = true; now = '이어졌어요'; return null; }, true);
        case 'takeoff': return new BF(n, function* (a, k) { P(n, a, k, []); ready(false); return yield* fly('takeoff', 0, '이륙'); }, true);
        case 'land': return new BF(n, function* (a, k) { P(n, a, k, []); ready(true); return yield* fly('land', 0, '착륙'); }, true);
        case 'end': return new BF(n, function* (a, k) { P(n, a, k, []); if (F.fly) return yield* fly('land', 0, '착륙'); return null; }, true);
        case 'get_distance_tof': return new BF(n, function* (a, k) { P(n, a, k, []); ready(); reads++; live = py.line; if (++spin === 40) tip('거리만 계속 재고 있어요. 되풀이하는 동안 드론이 움직이게 해 보세요.'); yield { sleep: .02 }; return F.tof(); }, true);
        case 'get_height': return new BF(n, (a, k) => { P(n, a, k, []); ready(); return F.height(); });
        case 'get_battery': return new BF(n, (a, k) => { P(n, a, k, []); ready(); return Math.max(10, Math.round(100 - F.dist)); });
        case 'set_speed': return new BF(n, (a, k) => { const v = val(n, a, k, 'x', 10, 100, ''); ready(); F.speed = v / 100; return null; });
      }
      return undefined;
    }
  };
}
const DRONE = new Mod('drone', { Drone: new BF('Drone', (a, k) => { P('Drone', a, k, []); return drone(); }) });
const py = createPython({
  print(t) { out = (out + t).slice(-4000); shell(); }, warn: tip,
  importHint: n => (n === 'Drone' ? '맨 위에 from drone import Drone을 먼저 써 주세요.' : n === 'drone' ? '먼저 drone = Drone()으로 드론을 만들어요.' : '')
});

/* ---------- 틀 ---------- */
$('reset').addEventListener('click', e => { if (code.value !== START[page.key()] && !confirm('코드를 처음으로 되돌릴까요? 지금 코드는 지워져요.')) e.stopImmediatePropagation(); }, true);
const page = makePage({
  prefix: 'dcode', missions: MISSIONS, aspect: .74,
  enter(k) { halt(); setup(); code.value = page.store.get('code-' + k, START[k]).replace(/djitellopy/g, 'drone').replace(/\bTello\b/g, 'Drone'); opened(); /* 처음에 저장된 옛 이름 바꾸기 */ },
  reset(k) { halt(); setup(); code.value = START[k]; ed.flush(); opened(); },
  single: w => (w > 500 ? .45 : .74), after: fitEd, draw
});
const ed = pyEditor(code, $('gut'), $('err'), v => page.store.set('code-' + page.key(), v));
function opened() { ed.showErr(null); out = ''; shell(); now = ''; live = -1; cur = Math.max(0, code.value.split('\n').findIndex(l => /\.land\(/.test(l))); pal(); strip(); $('work').classList.toggle('solo', page.key() === 'free'); }
function setup() { F = flyer(course(page.key())); scene.course(F.c); }
function tip(m) { page.say('💡 ' + m); }

/* ---------- 실행 ---------- */
function ui() { $('run').textContent = running ? '↻ 다시 실행' : '▶ 실행'; $('stop').disabled = !running; $('work').classList.toggle('running', running); code.readOnly = running; document.querySelectorAll('#pal button, #tool button').forEach(b => { b.disabled = running; }); }
function halt() { gen++; py.stop(); running = false; live = -1; ui(); }
async function run() {
  halt(); const my = gen; ed.flush(); ed.showErr(null); page.say(''); out = ''; shell();
  setup(); lines = new Set(); reads = spin = 0; linked = false; now = '';
  running = true; ui(); let err = null;
  try { await py.start(code.value, { drone: DRONE }); } catch (e) { err = e; }
  if (my !== gen) return;
  running = false; live = -1; ui(); strip();
  if (err) { ed.showErr(err); now = '멈춤'; if (F.fly) F.go('land'); fitEd(); if (err.line) { cur = err.line - 1; strip(); } return; }
  judge();
}
function crash() {
  halt(); strip(); now = '부딪힘';
  page.say(F.dead === 'wall' ? '담에 부딪혔어요! 부딪히기 전에 무엇을 해야 할까요?' : '상자에 부딪혔어요! 상자보다 높이 떠서 가요.', 'bad');
}
$('run').addEventListener('click', run);
$('stop').addEventListener('click', () => { halt(); strip(); now = '멈춤'; if (F.fly) { F.cmd = null; F.go('land'); } });
$('fast').addEventListener('change', e => { rate = e.target.checked ? 3 : 1; });
$('view').addEventListener('click', () => { top = !top; $('view').textContent = top ? '비스듬히 보기' : '위에서 보기'; });

/* ---------- 결과 ---------- */
const m1 = v => (Math.round(v * 10) / 10).toFixed(1), len = () => code.value.split('\n').filter(l => /drone|for |while |if /.test(l) && !/^\s*#|import|Drone\(/.test(l)).length;
function judge() {
  const k = page.key(), s = F.s, L = F.landed;
  now = '끝';
  if (!F.n) return tip('드론이 아직 날지 않았어요. takeoff()로 떠올라요.');
  if (F.fly) { F.go('land'); return tip('코드가 끝났는데 드론이 아직 떠 있어요. 마지막에 land()를 써요.'); }
  if (!L) return;
  if (k === 'seq') {
    const p = F.c.pads[0], d = Math.hypot(s.x - p.x, s.z - p.z);
    if (d < .45) page.solve('담을 넘어 착륙장에 내렸어요! 🎉', `명령을 차례대로 해서 ${m1(F.dist)} m를 날았어요.`);
    else tip(`착륙장까지 ${m1(d)} m 남았어요. 바닥 칸을 세어 보세요.`);
  }
  if (k === 'loop') {
    const n = F.hoops.size, home = Math.hypot(s.x, s.z) < .45;
    if (n < 4) tip(`고리를 ${n}개 지났어요. 네 개를 모두 지나야 해요.`);
    else if (!home) tip('고리는 모두 지났어요. 출발한 자리에 내려요.');
    else if (lines.size > 1) tip(`모두 지났어요! 그런데 앞으로 가는 명령이 ${lines.size}줄이에요. 똑같은 일을 묶어 한 줄로 줄여 보세요.`);
    else page.solve('반복으로 네모를 그리며 모두 지났어요! 🎉', `앞으로 가는 명령 한 줄로 ${Math.round(F.dist)} m를 날았어요.`);
  }
  if (k === 'sense') {
    const b = F.c.boxes[0];
    if (L.h < .1) tip(s.z < b.z0 ? '상자를 지나쳐 바닥에 내렸어요. 상자 위에서는 재는 값이 달라져요.' : '상자에 닿기 전에 내렸어요. 상자 위에서는 재는 값이 달라져요.');
    else if (!reads) tip('이번에는 자리가 맞았네요! 다음에는 상자 자리가 바뀌어요. 거리를 재면서 찾아보세요.');
    else page.solve('센서로 상자를 찾아 내렸어요! 🎉', `${m1(-b.z1)} m 앞에 있는 상자를 거리를 재서 찾았어요.`);
  }
  if (k === 'farm') {
    const n = F.cells.size;
    if (F.inField()) tip(`논에 내려서 진흙에 빠졌어요. ${n < 16 ? `지금까지 ${n}칸에 뿌렸어요.` : '논 밖에 내려요.'}`);
    else if (!n) tip('비료가 하나도 닿지 않았어요. 논 위를 낮게 날아야 해요.');
    else if (n < 16) tip(`16칸 가운데 ${n}칸에 뿌렸어요. 색이 그대로인 칸을 살펴보세요.`);
    else if (lines.size > 5) tip(`모두 뿌렸어요! 그런데 움직이는 명령이 ${lines.size}줄이에요. 되풀이되는 부분을 찾아 다섯 줄로 줄여 보세요.`);
    else page.solve('논 전체에 비료를 뿌렸어요! 🎉', `움직이는 명령 ${lines.size}줄로 ${Math.round(F.dist)} m를 날았어요.`);
  }
  if (k === 'free') page.say(`${m1(F.dist)} m를 날고 내렸어요.`);
}

/* ---------- 그리기 ---------- */
let D = {};
const tile = (id, t, b) => `<div class="rd"><span>${t}</span><b id="${id}">${b}</b></div>`;
const put = (id, v) => { if (D[id] !== v) { D[id] = v; const e = $(id); if (e) e.textContent = v; } };
function draw(dt) {
  let left = dt * rate; while (left > 1e-6) { const h = Math.min(1 / 120, left); left -= h; const was = F.dead; F.step(h); if (F.dead && !was) crash(); }
  scene.draw(F, dt, top);
  const k = page.key(); if (D.k !== k) { D = { k }; $('dash').innerHTML = tile('dH', '높이', '') + tile('dT', '아래까지 거리', '') + tile('dD', '날아온 거리', '') + tile('dX', { loop: '지난 고리', farm: '비료 준 칸' }[k] || '방향', ''); }
  put('dH', F.height() + ' cm'); put('dT', F.tof() + ' cm'); put('dD', m1(F.dist) + ' m');
  put('dX', k === 'loop' ? `${F.hoops.size} / 4` : k === 'farm' ? `${F.cells.size} / 16` : (((Math.round(F.s.yaw * 180 / Math.PI) % 360) + 360) % 360) + '°');
  put('phase', now);
}
let drag = null; const cv = $('field');
cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 됨 */ } });
cv.addEventListener('pointermove', e => { if (!drag || top) return; scene.turn(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; });
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { drag = null; }));

/* ---------- 코드 칸: 단추로 넣기 ---------- */
const PAL = [['이륙', 'drone.takeoff()'], ['앞', 'drone.move_forward(100)'], ['뒤', 'drone.move_back(100)'], ['왼쪽', 'drone.move_left(100)'], ['오른쪽', 'drone.move_right(100)'], ['위', 'drone.move_up(50)'], ['아래', 'drone.move_down(50)'], ['↻ 돌기', 'drone.rotate_clockwise(90)'], ['↺ 돌기', 'drone.rotate_counter_clockwise(90)'], ['착륙', 'drone.land()'],
  ['횟수 반복', 'for i in range(2):', 'loop farm free'], ['거리 재기', 'print(drone.get_distance_tof())', 'sense free'], ['조건 반복', 'while drone.get_distance_tof() > 0:', 'sense free'], ['뒤집기', 'drone.flip_forward()', 'free']];
function pal() { const k = page.key(); $('pal').innerHTML = PAL.map(([t, c, on], i) => (on && !on.split(' ').includes(k) ? '' : `<button data-i="${i}" title="${c.replace(/"/g, '')}"${/:$/.test(c) ? ' class="ctl"' : ''}>${t}</button>`)).join(''); }
const rows = () => code.value.split('\n'), pad = l => l.match(/^ */)[0].length, opens = l => /:\s*(#.*)?$/.test(l);
const at = () => code.value.slice(0, code.selectionStart).split('\n').length - 1;
/* 코드를 바꾸고 n번째 줄(의 a~b 글자)에 커서를 둔다. 칸을 누르고 있을 때만 커서를 옮겨 태블릿 자판이 튀어나오지 않게 한다 */
function write(ls, n, a = null, b = null) {
  const v = ls.join('\n'), focus = document.activeElement === code;
  if (focus) { code.select(); if (!document.execCommand('insertText', false, v)) code.value = v; } else code.value = v;
  cur = clamp(n, 0, ls.length - 1); const s = ls.slice(0, cur).reduce((t, l) => t + l.length + 1, 0), e = ls[cur].length;
  if (focus) code.setSelectionRange(s + (a == null ? e : a), s + (b == null ? (a == null ? e : a) : b));
  code.dispatchEvent(new Event('input')); ed.showErr(null); reveal(); strip();
}
const NUM = /(\d+)(?=\D*$)/;
$('pal').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || running) return; const t = PAL[+b.dataset.i][1], ls = rows(), L = ls[cur] || '';
  let i = cur, ind = pad(L), del = 0;
  if (!L.trim()) { del = 1; const up = ls.slice(0, cur).reverse().find(l => l.trim()) || ''; ind = Math.max(ind, opens(up) ? pad(up) + 4 : 0); }
  else if (/\.land\(/.test(L) && !/takeoff/.test(t)) ind = pad(L); // 착륙 앞에 넣는다
  else { i++; if (opens(L)) ind += 4; }
  if (/\.(land|takeoff)\(/.test(t)) ind = 0; // 이륙과 착륙은 되풀이하지 않는다
  const line = ' '.repeat(ind) + t; ls.splice(i, del, line); const m = line.match(NUM);
  write(ls, i, m ? m.index : null, m ? m.index + m[1].length : null);
});
$('pal').addEventListener('pointerdown', e => e.preventDefault()); $('tool').addEventListener('pointerdown', e => e.preventDefault());
$('tool').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || running) return; const ls = rows(), L = ls[cur] || '', d = b.dataset.t;
  if (d === 'del') { ls.splice(cur, 1); if (!ls.length) ls.push(''); write(ls, Math.min(cur, ls.length - 1)); return; }
  if (d === 'in' || d === 'out') { if (!L.trim()) return; ls[cur] = d === 'in' ? '    ' + L : L.replace(/^ {1,4}/, ''); write(ls, cur); return; }
  const m = L.match(NUM); if (!m || /^\s*#/.test(L)) return tip('숫자가 있는 줄을 먼저 눌러요.');
  const [st, lo, hi] = /range\(/.test(L) ? [1, 1, 20] : /rotate/.test(L) ? [15, 15, 360] : /tof|height/.test(L) ? [10, 0, 500] : [10, 20, 500], big = /move_/.test(L) ? 50 : st, v = +m[1], up = d === 'plus';
  const n = big === 50 ? (up ? (v < 50 ? 50 : v + 50) : v <= 50 ? 20 : v - 50) : v + (up ? st : -st);
  ls[cur] = L.slice(0, m.index) + clamp(n, lo, hi) + L.slice(m.index + m[1].length); write(ls, cur);
});
/* 지금 고치는 줄(회색)과 지금 하는 줄(초록) */
const lh = () => parseFloat(getComputedStyle(code).lineHeight);
function strip() {
  const s = $('strip'), n = running ? live - 1 : cur; s.hidden = n < 0; s.className = 'ed-now' + (running ? ' run' : ''); s.style.height = lh() + 'px'; s.style.top = 10 + n * lh() - code.scrollTop + 'px';
  $('lineNo').textContent = `${cur + 1}번째 줄`;
}
function reveal(n = cur) { const y = n * lh(), h = code.clientHeight - 24; if (y < code.scrollTop) code.scrollTop = y; else if (y > code.scrollTop + h - lh()) code.scrollTop = y - h + lh(); }
code.addEventListener('scroll', strip);
['click', 'keyup', 'input', 'focus'].forEach(t => code.addEventListener(t, () => { if (document.activeElement === code && !running) { cur = at(); strip(); } }));

function shell() { const o = $('out'), was = o.hidden; o.hidden = !out; o.textContent = out; o.scrollTop = o.scrollHeight; if (was !== o.hidden) fitEd(); }
/* 코드 칸 높이를 남는 자리에 맞춘다. 배운 내용 카드가 나오면 그만큼 줄인다 */
function fitEd() {
  const e = $('ed'), side = document.querySelector('.qk-side'), one = getComputedStyle($('work')).gridTemplateColumns.trim().split(/\s+/).length < 2;
  if (one) { e.style.height = clamp(rows().length * 21 + 36, 230, 340) + 'px'; strip(); return; }
  const over = side.getBoundingClientRect().bottom + scrollY - (innerHeight - 18); e.style.height = clamp(Math.min(rows().length * 21 + 36, e.offsetHeight - over), 150, 460) + 'px'; reveal(); strip();
}
page.start(); ui();
