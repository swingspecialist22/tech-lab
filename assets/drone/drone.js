/* 기술 실습실 · 수송 › 드론 띄우기 (화면)
   ① 프로펠러 방향  ② 세기로 움직이기  ③ 배터리와 무게  ④ 조종기로 배달하기  자유 비행
   계산은 drone-sim.js, 3D 그림은 drone-scene.js, 미션 틀은 건설 단원과 함께 쓰는 construct/page.js */
import { $, clamp, makePage, ask } from '../construct/page.js';
import { DT, DIAG, SPOT, HOVER, LEG, SOFT, LIMIT, BEST, MAXN, GOALS, WORLD, fresh, testFlight, moveFlight, effect, reached, weight, power, minutes, freeFlight, surface } from './drone-sim.js';
import { Scene3 } from './drone-scene.js';

const missions = [
  { key: 'spin', name: '① 프로펠러 방향', text: '떠 있을 때도, 움직일 때도 몸통이 돌지 않게 프로펠러 방향을 정하세요.', learn: ['프로펠러가 돌면 몸통은 <b>반대쪽으로 돌려는 힘</b>을 받아요(작용과 반작용).', '시계 방향 2개와 반시계 방향 2개면 그 힘이 서로 지워져요.', '<b>대각선끼리 같은 방향</b>이어야 기울어 움직일 때도 돌지 않아요.'] },
  { key: 'move', name: '② 세기로 움직이기', text: '프로펠러 세기를 바꿔 네 가지로 움직여 보세요.', learn: ['뒤쪽을 세게 하면 앞으로 기울고, <b>기운 쪽으로 날아가요.</b>', '한쪽을 세게 한 만큼 반대쪽을 약하게 해야 높이가 그대로예요.', '대각선 두 개만 세게 하면 반작용이 남아서 <b>제자리에서 돌아요.</b>'] },
  { key: 'power', name: '③ 배터리와 무게', text: '상자를 싣고 가장 오래 떠 있으려면 배터리를 몇 개 달아야 할까요?', learn: ['배터리를 더 달면 전기도 늘지만 <b>무게도 늘어요.</b>', '무거우면 프로펠러를 더 세게 돌려야 해서 전기를 빨리 써요.', '그래서 무조건 많이 다는 것보다 <b>알맞은 개수</b>를 찾는 것이 중요해요.'] },
  { key: 'deliver', name: '④ 배달하기', text: '상자를 싣고 날아가 주황 빛기둥 아래 옥상에 살살 내리세요.', learn: ['스틱을 움직이면 드론 속 컴퓨터가 <b>네 프로펠러의 세기를 나눠 줘요.</b>', '드론은 미끄러지듯 움직여서 미리 속도를 줄여야 해요.', '장애물보다 높이 떠서 가고, 내릴 때는 천천히 내려요.'] },
  { key: 'free', name: '자유 비행', text: '바람과 상자를 바꿔 가며 마음대로 날아 보세요.' }
];
const make = {
  spin: () => ({ d: [1, 1, 1, 1], s: fresh(), run: null, rec: [] }),
  move: () => ({ lv: [0, 0, 0, 0], s: fresh({ y: HOVER, spin: 1, f: [1, 1, 1, 1] }), run: null, goal: 'up', got: {} }),
  power: () => ({ n: 1, s: fresh(), run: null, rec: {}, last: 0 }),
  deliver: () => ({ F: null, s: fresh(), on: false }),
  free: () => ({ F: null, s: fresh(), on: false, box: false, wind: 0 })
};
const S = {}, page = makePage({ prefix: 'drone', missions, aspect: .72, enter, reset, draw }), { say, solve, store, cv } = page, scene = new Scene3(cv);
const K = () => page.key(), st = () => S[K()] || (S[K()] = make[K()]()), flying = () => K() === 'deliver' || K() === 'free';
const busy = () => flying() ? st().on : !!st().run;
const clock = m => { const s = Math.round(m * 60); return `${Math.floor(s / 60)}분 ${s % 60}초`; };

/* ---------- 프로펠러 판 (위에서 본 모습) ---------- */
const TURN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 1-7.4 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M12.6.6 18 4.4l-5.8 3.5z" fill="currentColor"/></svg>';
const LV = { '-1': '약하게', 0: '보통', 1: '세게' };
function pad() {
  const k = K(), s = st(), p = $('pad'); p.hidden = k === 'power'; if (p.hidden) { p.innerHTML = ''; return; }
  const dirs = k === 'spin' ? s.d : DIAG, live = flying(), tag = live ? 'div' : 'button', cell = i => {
    const way = dirs[i] > 0 ? '시계 방향' : '반시계 방향', val = k === 'spin' ? way : live ? '0%' : LV[s.lv[i]];
    return `<${tag} class="dr-p ${dirs[i] > 0 ? 'cw' : 'ccw'}" data-i="${i}"${live ? '' : ` aria-label="${SPOT[i]} 프로펠러 ${val}. 누르면 바뀌어요"${busy() ? ' disabled' : ''}`}><span class="t">${TURN}</span><b>${val}</b>${k === 'spin' ? '' : `<span class="bar"><i style="width:${live ? 0 : 50 + 40 * s.lv[i]}%"></i></span>`}</${tag}>`;
  };
  p.className = 'dr-pad' + (live ? ' live' : ''); p.innerHTML = cell(0) + '<span class="mid"><b>앞</b><i></i></span>' + cell(1) + cell(2) + cell(3);
}
function press(i) {
  const k = K(), s = st(); if (busy() || !(k === 'spin' || k === 'move')) return;
  if (k === 'spin') { s.d[i] *= -1; scene.dirs(s.d); s.s = fresh(); } else { s.lv[i] = s.lv[i] === 0 ? 1 : s.lv[i] === 1 ? -1 : 0; s.s.f = s.lv.map(l => 1 + .25 * l); }
  say(''); pad(); const b = $('pad').querySelector(`[data-i="${i}"]`); if (b) b.focus({ preventScroll: true });
}
$('pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(+b.dataset.i); });

/* ---------- 오른쪽 ---------- */
function ctl() {
  const k = K(), s = st(), c = $('ctl');
  if (k === 'spin') c.innerHTML = '<p class="qk-desc">프로펠러를 누르면 도는 방향이 바뀌어요.</p>';
  if (k === 'move') c.innerHTML = `<div class="dr-goals">${Object.entries(GOALS).map(([g, o]) => `<button class="chip${g === s.goal ? ' on' : ''}" data-g="${g}"${busy() ? ' disabled' : ''}>${o.name}${s.got[g] ? ' ✓' : ''}</button>`).join('')}</div><p class="qk-desc"><b>${GOALS[s.goal].ask}</b> 세기를 정하세요. 누르면 바뀌어요.</p>`;
  if (k === 'power') { c.innerHTML = `<div class="qk-line"><span class="lb w">배터리</span><input type="range" id="packs" class="grow" min="1" max="${MAXN}" step="1" value="${s.n}" aria-label="배터리 개수"${busy() ? ' disabled' : ''}><b class="v n" id="packV">${s.n}개</b></div><div class="dr-chart" id="chart"></div>`; chart(); }
  if (k === 'deliver') c.innerHTML = `<p class="qk-desc">그림 위 두 스틱으로 조종해요. 배터리는 ${LIMIT}초예요.</p>${KEYS}`;
  if (k === 'free') c.innerHTML = `<div class="qk-line"><span class="lb">바람</span><div class="seg sm" id="wind">${['없음', '약하게', '세게'].map((n, i) => `<button data-w="${i}"${i === s.wind ? ' class="on"' : ''}>${n}</button>`).join('')}</div><label class="toggle chip"><input type="checkbox" id="load"${s.box ? ' checked' : ''}${busy() ? ' disabled' : ''}>상자 싣기</label></div>${KEYS}`;
}
const KEYS = '<p class="dr-keys"><kbd>W</kbd><kbd>S</kbd> 위아래 <kbd>A</kbd><kbd>D</kbd> 돌기 <kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> 이동</p>';
function chart() {
  const s = st(), top = 15.5, ns = Array.from({ length: MAXN }, (_, i) => i + 1), done = ns.filter(n => s.rec[n]), mx = done.length > 1 ? Math.max(...done.map(n => s.rec[n])) : 0;
  $('chart').innerHTML = ns.map(n => { const v = s.rec[n]; return `<div class="${v ? 'has' : ''}${v && v === mx ? ' max' : ''}${n === s.n ? ' now' : ''}"><span>${v ? v.toFixed(1) : ''}</span><i style="--v:${v ? (v / top).toFixed(3) : 0}"></i><b>${n}</b></div>`; }).join('') + '<small>떠 있던 시간(분)</small>';
}
$('ctl').addEventListener('click', e => {
  const g = e.target.closest('[data-g]'), w = e.target.closest('[data-w]'), s = st();
  if (g && !busy()) { s.goal = g.dataset.g; s.lv = [0, 0, 0, 0]; s.s.f = [1, 1, 1, 1]; scene.goalMark(s.goal); say(''); ctl(); pad(); }
  if (w) { s.wind = +w.dataset.w; if (s.F) s.F.wind = WIND[s.wind]; ctl(); }
});
$('ctl').addEventListener('input', e => {
  const s = st();
  if (e.target.id === 'packs') { s.n = +e.target.value; $('packV').textContent = s.n + '개'; s.s = fresh(); scene.load(true, s.n); say(''); chart(); }
  if (e.target.id === 'load') { s.box = e.target.checked; scene.load(s.box, 2); }
});
const WIND = [0, 2.2, 4.4];

function records() {
  const s = st(); if (K() !== 'spin') { page.records(''); return; }
  page.records(s.rec.length ? '<tr><th>방향</th><th>떠 있을 때</th><th>움직일 때</th></tr>' + s.rec.map(r => `<tr><td><span class="dr-mini">${r.d.map(x => `<i class="${x > 0 ? 'cw' : 'ccw'}"></i>`).join('')}</span>${r.d.filter(x => x > 0).length} : ${r.d.filter(x => x < 0).length}</td><td class="${r.hover > 5 ? 'r2' : 'r0'}">${r.hover > 900 ? '아주 빨리 돌아요' : r.hover > 5 ? '돌아요' : '안 돌아요'}</td><td class="${r.hover > 5 ? '' : r.move > 5 ? 'r2' : 'r0'}">${r.hover > 5 ? '-' : r.move > 5 ? '돌아요' : '안 돌아요'}</td></tr>`).join('') : '');
}
let dashKey = '';
function dash(a) {
  const key = a.map(x => x[0]).join();
  if (key !== dashKey) { dashKey = key; $('dash').innerHTML = a.map(([k]) => `<div class="rd"><span>${k}</span><b></b></div>`).join(''); }
  const b = $('dash').querySelectorAll('b'); a.forEach(([, v], i) => { if (b[i].textContent !== v) b[i].textContent = v; });
}
function sync() {
  const k = K(), b = busy(); $('run').disabled = b; $('stop').disabled = !b;
  $('run').textContent = { spin: '▶ 띄우기', move: '▶ 움직이기', power: '▶ 띄워서 재기', deliver: st().F && !b ? '↻ 다시 날기' : '▶ 시동 걸기', free: st().F && !b ? '↻ 다시 날기' : '▶ 시동 걸기' }[k];
}

/* ---------- 미션 드나들기 ---------- */
function enter(k) {
  for (const q in S) if (q !== k) quiet(q);
  const s = st(); ask(''); dashKey = ''; $('work').classList.toggle('fly', flying()); scene.snap = true; scene.az = 0; scene.el = .36;
  scene.dirs(k === 'spin' ? s.d : DIAG); scene.load(k === 'power' || k === 'deliver' || (k === 'free' && s.box), k === 'power' ? s.n : k === 'spin' || k === 'move' ? 1 : 2);
  scene.goalMark(k === 'move' ? s.goal : ''); ctl(); pad(); records(); sync(); why(); phase('');
}
function quiet(k) { const s = S[k]; s.run = null; s.on = false; if (k === 'move') { s.s = make.move().s; s.lv = [0, 0, 0, 0]; } else { s.s = fresh(); if ('F' in s) s.F = null; } }
function reset(k) { S[k] = make[k](); enter(k); }
const phase = t => { const p = $('phase'); if (p.textContent !== t) p.textContent = t; };

/* ---------- 띄우기 ---------- */
$('run').addEventListener('click', () => {
  const k = K(), s = st(); if (busy()) return; say(''); ask('');
  if (k === 'spin') { s.run = testFlight(s.d.slice()); s.s = s.run.s; }
  if (k === 'move') { s.run = moveFlight(s.lv.slice()); s.s = s.run.s; }
  if (k === 'power') { s.s = fresh(); s.run = { n: s.n, t: -1.1, T: minutes(s.n), end: 0 }; }
  if (flying()) { s.F = freeFlight(k === 'deliver' ? { box: true, limit: LIMIT } : { box: s.box, wind: WIND[s.wind] }); s.s = s.F.s; s.on = true; s.lifted = false; scene.snap = true; Object.assign(want, zero()); Object.assign(stick, zero()); say('왼쪽 스틱을 위로 올리면 떠올라요.'); }
  ctl(); pad(); sync();
});
$('stop').addEventListener('click', () => { quiet(K()); say(''); phase(''); ctl(); pad(); sync(); why(); scene.snap = flying(); });

function spinEnd(s) {
  const L = s.run.log, d = s.run.dirs, cw = d.filter(x => x > 0).length, side = L.side > 0 ? '시계' : '반시계'; s.run = null; s.s = fresh();
  s.rec.unshift({ d, hover: L.hover, move: L.move }); s.rec.length = Math.min(s.rec.length, 8); records(); ctl(); pad(); sync();
  if (L.hover > 900) say(`몸통이 ${side} 방향으로 팽이처럼 돌았어요. 프로펠러는 어느 쪽으로 돌았나요?`);
  else if (L.hover > 5) say('덜 돌지만 아직 돌아요. 시계 방향과 반시계 방향의 수를 견주어 보세요.');
  else if (L.move > 5) say('떠 있을 때는 안 돌았는데, 움직일 때 돌았어요. 2개씩 놓는 자리를 바꿔 보세요.');
  else solve('떠 있을 때도, 움직일 때도 돌지 않아요! 🎉', `${s.rec.length}번 만에 찾았어요. 시계 방향 ${cw}개, 반시계 방향 ${4 - cw}개예요.`);
}
function moved(s) {
  const e = effect(s.lv), g = s.goal, go = [e.f > 0 ? '앞으로' : e.f < 0 ? '뒤로' : '', e.r > 0 ? '오른쪽으로' : e.r < 0 ? '왼쪽으로' : '', e.u > 0 ? '위로' : e.u < 0 ? '아래로' : ''].filter(Boolean), turn = e.t > 0 ? '시계 방향으로 돌았어요' : e.t < 0 ? '반시계 방향으로 돌았어요' : '';
  if (reached(g, s.lv)) { s.got[g] = 1; say(`${GOALS[g].name} 성공!`, 'ok'); return; }
  if (!go.length && !turn) { say('모두 보통이면 제자리에 떠 있어요. 세기를 바꿔 보세요.'); return; }
  const what = go.length ? go.join(', ') + (turn ? ' 가면서 ' + turn : ' 갔어요') : turn;
  say(`${what}. ${e.u && g !== 'up' ? '높이를 지키려면 세게 한 만큼 다른 곳은 약하게 해야 해요.' : `‘${GOALS[g].name}’만 되게 바꿔 보세요.`}`);
}
function moveEnd(s) {
  const hit = reached(s.goal, s.lv); s.run = null; s.s = make.move().s;
  if (hit) { s.lv = [0, 0, 0, 0]; const next = Object.keys(GOALS).find(g => !s.got[g]); if (next) { s.goal = next; say(`이번에는 ${GOALS[next].ask} 해 보세요.`); } } else s.s.f = s.lv.map(l => 1 + .25 * l);
  scene.goalMark(s.goal); ctl(); pad(); sync();
  if (hit && Object.keys(GOALS).every(g => s.got[g]) && !page.learned()) solve('네 가지 움직임을 모두 해냈어요! 🎉', '세기만 바꿔서 위로, 앞으로, 옆으로, 제자리 돌기를 했어요.');
}
function powerEnd(s) {
  const n = s.run.n, v = s.run.T, before = Object.keys(s.rec).map(Number), top = before.length ? Math.max(...before) : 0; s.run = null; s.rec[n] = v; s.s = fresh(); ctl(); sync();
  if (page.learned()) { say(`배터리 ${n}개: ${clock(v)}`); return; }
  if (why()) { say(`배터리 ${BEST}개일 때 가장 오래 떠 있어요. 까닭은 무엇일까요?`); return; }
  const best = Object.entries(s.rec).reduce((a, b) => (b[1] > a[1] ? b : a));
  say(`배터리 ${n}개로 ${clock(v)} 떠 있었어요. ${+best[0] === Math.max(n, top) ? '더 달면 어떻게 될까요?' : +best[0] === Math.min(n, ...before) ? '덜 달면 어떨까요?' : '사이에 있는 개수도 재 보세요.'}`);
}
function why() { // 가장 오래 뜬 개수와 그 양옆을 모두 재면 까닭을 묻는다
  const s = st(); if (K() !== 'power' || page.learned() || ![BEST - 1, BEST, BEST + 1].every(n => s.rec[n])) return false;
  ask('더 달았는데 왜 시간이 줄까요?', [['heat', '프로펠러가 닳아서'], ['heavy', '무거워져서'], ['wind', '바람이 막혀서']], { v: 'heavy', go: () => solve('맞아요! 무거워진 만큼 전기를 더 빨리 써요. 🎉', `배터리 ${BEST}개일 때 ${clock(s.rec[BEST])}로 가장 길었어요.`) }, () => say('배터리를 더 달 때 그림 아래의 무게와 쓰는 전기가 어떻게 바뀌는지 보세요.'));
  return true;
}

/* ---------- 조종기 ---------- */
const zero = () => ({ up: 0, turn: 0, fwd: 0, side: 0 }), stick = zero(), want = zero(), keys = new Set();
for (const [id, ax, ay] of [['stL', 'turn', 'up'], ['stR', 'side', 'fwd']]) {
  const e = $(id), knob = e.querySelector('i'); let pid = null;
  const at = p => { const b = e.getBoundingClientRect(), R = b.width * .34; let x = (p.clientX - b.left - b.width / 2) / R, y = (p.clientY - b.top - b.height / 2) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } knob.style.transform = `translate(${x * R}px, ${y * R}px)`; const z = v => (Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86); want[ax] = z(x); want[ay] = z(-y); };
  const off = () => { pid = null; want[ax] = want[ay] = 0; knob.style.transform = ''; e.classList.remove('on'); };
  e.addEventListener('pointerdown', p => { pid = p.pointerId; try { e.setPointerCapture(pid); } catch (x) { /* 합성 이벤트 */ } e.classList.add('on'); at(p); p.preventDefault(); });
  e.addEventListener('pointermove', p => { if (p.pointerId === pid) at(p); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, p => { if (p.pointerId === pid) off(); });
}
const KEY = { KeyW: ['up', 1], KeyS: ['up', -.62], KeyA: ['turn', -.8], KeyD: ['turn', .8], ArrowUp: ['fwd', .85], ArrowDown: ['fwd', -.85], ArrowLeft: ['side', -.85], ArrowRight: ['side', .85] };
addEventListener('keydown', e => { if (!KEY[e.code] || !flying() || !st().on || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; e.preventDefault(); keys.add(e.code); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

const LANDED = { start: '출발한 곳에 내렸어요. 다시 떠올라 보세요.', roof: '여기는 배달할 곳이 아니에요. 주황 빛기둥을 찾아가세요.', ground: '땅에 내렸어요. 주황 빛기둥을 찾아가세요.' };
const CRASH = { wall: '건물에 부딪혔어요. 더 높이 떠서 넘거나 옆으로 돌아가세요.', tree: '나무에 부딪혔어요. 조금 더 높이 날아 보세요.', hard: '쿵! 너무 세게 내렸어요. 땅에 가까워지면 스틱을 조금만 내리세요.' };
function over(s, html) { s.on = false; s.F.cut = !s.F.dead; if (html) say(html); ctl(); sync(); }
function flew(s, ev) {
  const F = s.F, d = K() === 'deliver';
  if (ev.crash) return over(s, CRASH[ev.crash]);
  if (ev.empty) return over(s, '배터리가 다 됐어요. 더 짧은 길을 찾아보세요.');
  if (!d) { say('내렸어요. 왼쪽 스틱을 올리면 다시 떠올라요.'); return; }
  if (ev.land !== 'goal') { say(LANDED[ev.land]); return; }
  const t = Math.round(F.t), best = store.get('best', 0), rec = !best || t < best; if (rec) store.set('best', t); F.over = true; over(s, '');
  solve(`배달 성공! ${t}초 걸렸어요. 🎉`, `${t}초 만에 배달했어요.${rec && best ? ` 전보다 ${best - t}초 빨라요.` : best && !rec ? ` 가장 빠른 기록은 ${best}초예요.` : ''}`);
}

/* ---------- 3D 화면 만지기: 프로펠러 누르기, 끌어서 돌려 보기 ---------- */
let hold = null;
cv.addEventListener('pointerdown', e => { hold = { x: e.clientX, y: e.clientY, az: scene.az, el: scene.el, far: false }; });
addEventListener('pointermove', e => { if (!hold || flying()) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; if (Math.hypot(dx, dy) > 7) hold.far = true; if (hold.far) { scene.az = hold.az - dx * .008; scene.el = clamp(hold.el + dy * .006, .06, 1.35); } });
addEventListener('pointerup', e => { if (hold && !hold.far && e.target === cv && !flying()) { const i = scene.pick(e); if (i >= 0) press(i); } hold = null; });
addEventListener('pointercancel', () => { hold = null; });

/* ---------- 매 순간 ---------- */
let acc = 0, idle = 0, tick = 0;
function draw(dt) {
  const k = K(), s = st(); acc = Math.min(acc + dt, .1); idle += dt;
  for (const a of Object.keys(stick)) { let v = want[a]; for (const c of keys) if (KEY[c][0] === a) v += KEY[c][1]; v = clamp(v, -1, 1); stick[a] += clamp(v - stick[a], -dt * 6, dt * 6); }
  while (acc >= DT) { acc -= DT; tickOnce(k, s); }
  if (k === 'move' && !s.run) s.s.y = HOVER + Math.sin(idle * 1.8) * .02;
  scene.draw(s.s, dt, { fly: flying(), goal: k === 'deliver', arrows: !flying(), far: k === 'spin' ? (s.run ? 3.7 : 2.3) : k === 'move' ? 4.9 : s.run ? 3.1 : 2.5 });
  tick += dt; if (tick > .09) { tick = 0; board(k, s); }
}
function tickOnce(k, s) {
  if (k === 'spin' && s.run) { if (!s.run.dirs) s.run.dirs = s.d.slice(); s.run.step(DT); if (s.run.done) spinEnd(s); }
  else if (k === 'move' && s.run) { const had = s.run.measured; s.run.step(DT); if (!had && s.run.measured) moved(s); if (s.run.done) moveEnd(s); }
  else if (k === 'power' && s.run) {
    const r = s.run, q = s.s, f = weight(r.n) / weight(BEST); r.t += DT;
    if (r.t < 0) { q.spin = clamp((r.t + 1.1) / .5, 0, 1); const u = clamp((r.t + .6) / .6, 0, 1); q.y = LEG + (HOVER - .3 - LEG) * u * u * (3 - 2 * u); q.f = [f, f, f, f]; }
    else if (r.t < r.T / SPEED) q.y = HOVER - .3 + Math.sin(r.t * 5) * .015;
    else { r.end += DT; const u = clamp(r.end / .6, 0, 1); q.y = LEG + (HOVER - .3 - LEG) * (1 - u * u * (3 - 2 * u)); if (u >= 1) powerEnd(s); }
  } else if (flying() && s.F) { const ev = s.F.step(s.on ? stick : NONE, DT); if (s.on) { if (s.F.air && !s.lifted) { s.lifted = true; say(''); } if (ev) flew(s, ev); } }
}
const SPEED = 5.2, NONE = zero(); // 배터리 실험: 1초에 5.2분씩 빨리 돌린다
const m1 = v => (Math.abs(v) < .05 ? 0 : v).toFixed(1) + ' m', pct = v => Math.round(v * 100) + '%';
function board(k, s) {
  const q = s.s;
  if (k === 'spin') { const cw = s.d.filter(x => x > 0).length; dash([['시계 방향', cw + '개'], ['반시계 방향', 4 - cw + '개'], ['높이', m1(q.y - LEG)], ['몸통 도는 빠르기', `1초에 ${Math.abs(Math.round(q.r * 180 / Math.PI / 5) * 5)}°`]]); phase(s.run ? s.run.phase : ''); }
  else if (k === 'move') { const d = Math.round(q.yaw * 180 / Math.PI); dash([['앞뒤', (q.z < -.05 ? '앞 ' : q.z > .05 ? '뒤 ' : '') + m1(Math.abs(q.z))], ['좌우', (q.x > .05 ? '오른쪽 ' : q.x < -.05 ? '왼쪽 ' : '') + m1(Math.abs(q.x))], ['높이', m1(q.y - LEG)], ['돈 각도', Math.abs(d) + '°']]); phase(s.run ? (s.run.t < 1.6 ? '움직이는 중' : s.run.t < 3 ? '멈춤' : '제자리로') : ''); }
  else if (k === 'power') { const r = s.run, t = r ? clamp(r.t * SPEED, 0, r.T) : 0; dash([['전체 무게', weight(s.n).toFixed(2) + ' kg'], ['쓰는 전기', Math.round(power(weight(s.n))) + ' W'], ['남은 배터리', pct(r ? 1 - t / r.T : 1)], ['떠 있는 시간', r ? clock(t) : s.rec[s.n] ? clock(s.rec[s.n]) : '-']]); phase(r ? '빨리 돌려 보는 중' : ''); }
  else {
    const F = s.F, g = surface(q.x, q.z), H = Math.max(0, q.y - g - LEG), v = F && !F.dead ? F.speed() : 0, far = Math.hypot(q.x - WORLD.goal.x, q.z - WORLD.goal.z);
    const a = [['바닥에서 높이', m1(H)], ['빠르기', v.toFixed(1) + ' m/s']];
    dash(a.concat(k === 'deliver' ? [['배달할 곳까지', Math.round(far) + ' m'], ['배터리', pct(F ? F.bat : 1)]] : [['출발한 곳에서', Math.round(Math.hypot(q.x, q.z)) + ' m'], ['바람', ['없음', '약하게', '세게'][s.wind]]]));
    const fast = s.on && F && F.air && H < 2.4 && -q.vy > SOFT; phase(fast ? '너무 빨리 내려가요' : s.on && F && F.bat < .2 && k === 'deliver' ? '배터리가 얼마 없어요' : ''); $('phase').classList.toggle('hot', !!fast);
    const p = $('pad').children, on = F && q.spin > .5; if (p.length) q.f.forEach((f, i) => { const c = $('pad').querySelector(`[data-i="${i}"]`), x = on ? f : 0; c.querySelector('i').style.width = clamp(x * 60, 0, 100) + '%'; c.querySelector('b').textContent = pct(x); });
  }
}
page.start();
