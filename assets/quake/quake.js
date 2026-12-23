/* 기술 실습실 · 건설 › 지진에 견디는 건물 (화면)
   ① 모형 셋을 흔들며 높이와 흔들림의 관계 찾기  ② 1층이 빈 건물에 가새 넣기
   ③ 내진·제진·면진 견주기  ④ 정해진 돈으로 10층 아파트 설계  자유 실험
   같은 설계에 같은 지진이면 결과가 늘 같다(계산은 quake-sim.js, 그림은 quake-draw.js). */
import { DT, DMG, QUAKES, makeQuake, worst, worstDmg } from './quake-sim.js';
import * as track from '../track/track.js';
import { W, H, Scene, cellAt, drawModels, newModels, stepModels, MODELS } from './quake-draw.js';

const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = track.box().getItem('quake-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { track.box().setItem('quake-' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } }
};
const fill = (n, x) => Array(n).fill(x);
const STRONG = 1.3;
const solved = track.joined() ? track.solvedOf('quake') : store.get('solved', {});

/* ---------- 미션 ---------- */
const MIS = [
  { key: 'sway', name: '① 높이와 흔들림', text: '흔드는 빠르기를 바꿔 가며, 세 건물을 하나씩 가장 크게 흔들어 보세요.' },
  { key: 'weak', name: '② 약한 층', text: '1층이 주차장인 건물이에요. 가새 2개로 지진을 버티게 해 보세요.' },
  { key: 'three', name: '③ 세 가지 방법', text: '같은 지진에 네 번 흔들어 보고, 병원에 맞는 방법을 찾으세요.' },
  { key: 'design', name: '④ 설계 도전', text: '예산 12로, 세 지진에 모두 크게 부서지지 않는 아파트를 만드세요.' },
  { key: 'free', name: '자유 실험', text: '건물과 지진을 마음대로 바꿔 흔들어 보세요.' }
];
let mi = store.get('m', 0);
if (!(mi >= 0 && mi < MIS.length)) mi = 0;
const M = () => MIS[mi].key;

const PERIODS = [.2, .25, .3, .35, .4, .5, .6, .7, .8, .9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2, 2.2];
const SWAY_GOAL = 6;
const sway = { T: 9, best: MODELS.map(() => null) };
const weak = { cells: store.get('weak', fill(10, 0)), tries: [] };
const WAYS = {
  none: { name: '그냥', desc: '아무것도 더하지 않은 건물이에요.' },
  brace: { name: '내진', desc: '가새를 넣어 <b>단단하게 버텨요.</b>' },
  damper: { name: '제진', desc: '댐퍼가 <b>흔들림을 받아 줄여요.</b>' },
  iso: { name: '면진', desc: '고무 받침이 <b>땅의 흔들림을 덜 전해요.</b>' }
};
const three = { way: 'none', rec: {} };
const COST = { brace: 1, damper: 2, iso: 6 }, BUDGET = 12;
const design = Object.assign({ brace: fill(10, 0), damper: fill(10, 0), iso: false }, store.get('design', {}));
design.q = 'mid'; design.res = {};
const free = Object.assign({ n: 8, brace: false, damper: false, iso: false, open: false, q: 'mid', pw: 1 }, store.get('free', {}));
free.rec = [];
const cost = () => design.brace.reduce((a, x) => a + x * COST.brace, 0) + design.damper.reduce((a, x) => a + x * COST.damper, 0) + (design.iso ? COST.iso : 0);

function plan() { // 지금 미션의 건물과 지진
  switch (M()) {
    case 'weak': return { d: { n: 5, wall: [0, 1.5, 1.5, 1.5, 1.5], brace: [0, 1, 2, 3, 4].map(i => weak.cells[i * 2] + weak.cells[i * 2 + 1]), cells: weak.cells }, look: { use: 'home', open1: true }, q: 'mid', pw: STRONG, edit: ['가새', '가새'] };
    case 'three': return { d: { n: 8, brace: three.way === 'brace' ? fill(8, 2) : null, damper: three.way === 'damper' ? fill(8, 1) : null, iso: three.way === 'iso' }, look: { use: 'hospital', sign: '병원' }, q: 'mid', pw: STRONG };
    case 'design': return { d: { n: 10, brace: design.brace, damper: design.damper, iso: design.iso }, look: { use: 'home', sign: '아파트', split: true }, q: design.q, pw: design.q === 'fast' ? 1 : STRONG, edit: ['가새', '댐퍼'] };
    default: return { d: { n: free.n, brace: free.brace ? fill(free.n, 2).map((x, i) => (free.open && !i ? 0 : x)) : null, damper: free.damper ? fill(free.n, 1).map((x, i) => (free.open && !i ? 0 : x)) : null, wall: free.open ? fill(free.n, 1.5).map((x, i) => (i ? x : 0)) : null, iso: free.iso }, look: { use: 'home', open1: free.open }, q: free.q, pw: free.pw };
  }
}

/* ---------- 흔들기 ---------- */
let P = null, sc = null, models = null, run = false, qk = null, qi = 0, acc = 0, done = false, trace = [], traceT = 0;
let ph = 0, on = 0, nowT = 0.8, settle = 0, mul = [1, 1, 1], cur = [0, 0, 0], hover = null;
const newScene = () => { P = plan(); sc = new Scene(P.d, P.look); done = false; };
function rebuild() { // 새 건물로 다시 세우기
  run = false; trace = []; traceT = 0; qk = null; qi = 0; acc = 0;
  if (M() === 'sway') { models = newModels(); ph = 0; on = 0; mul = [1, 1, 1]; cur = [0, 0, 0]; sc = null; } else { models = null; newScene(); }
  syncRun(); dash();
}
function start() {
  say('');
  if (M() === 'sway') { if (!models) rebuild(); run = true; } else { rebuild(); qk = makeQuake(P.q, P.pw); run = true; }
  syncRun();
}
function halt() {
  if (!run) return;
  run = false;
  if (M() !== 'sway') rebuild();
  syncRun();
}
function advance(dt) {
  acc += dt * ($('slow').checked ? .35 : 1);
  if (M() === 'sway') {
    const T = PERIODS[sway.T];
    while (acc >= DT) {
      // 빠르기는 부드럽게 바꾸고(갑자기 바꾸면 그 충격으로 다른 건물이 흔들린다), 자리 잡은 뒤에만 기록한다
      nowT *= Math.exp(Math.log(T / nowT) * DT * 5);
      settle = Math.abs(nowT / T - 1) < .02 ? settle + DT : 0;
      acc -= DT; ph += 2 * Math.PI / nowT * DT; traceT += DT;
      on += ((run ? 1 : 0) - on) * DT * (run ? 4 : 8);
      stepModels(models, ph, nowT, on);
      const gx = Math.sin(ph) * on;
      models.forEach((b, j) => { cur[j] = Math.max(cur[j], Math.abs(gx + b.u[b.n])); });
      if (ph > 2 * Math.PI) {
        ph -= 2 * Math.PI;
        if (run && on > .9 && settle > 1.2) cur.forEach((v, j) => { mul[j] = v; if (!sway.best[j] || v > sway.best[j].v + .05) { sway.best[j] = { v, T }; recDirty = true; } });
        cur = [0, 0, 0];
        if (run && !swayAll && MODELS.every((_, j) => foundJ(j))) { swayAll = true; answers(); say('세 건물을 모두 크게 흔들었어요.' + (learnedNow() ? '' : ' 표를 보고 아래 물음에 답해 보세요.')); }
      }
      cur.forEach((v, j) => { if (v > mul[j]) mul[j] = v; });
      if (traceT > 1 / 50) { traceT = 0; trace.push([gx, ...models.map(b => gx + b.u[b.n])]); if (trace.length > 400) trace.shift(); }
    }
    return;
  }
  while (acc >= DT) {
    acc -= DT;
    if (qi >= qk.N) { finish(); return; }
    sc.step(qk.ag[qi], qk.xg[qi]); qi++;
    if (qi % 20 === 0) trace.push([sc.xg, sc.xg + sc.b.u[sc.b.n]]);
    if (sc.b.downT > 1.9) { finish(); return; }
  }
}
const foundJ = j => !!sway.best[j] && sway.best[j].v >= SWAY_GOAL;
let swayAll = false, recDirty = false;

function finish() {
  run = false; done = true; acc = 0;
  const b = sc.b, dmg = worstDmg(b), at = b.down || worst(b), tip = sc.tipped, all = sc.items.length;
  const R = { dmg, at, tip, all, top: b.topMax };
  if (M() === 'weak') endWeak(R);
  else if (M() === 'three') endThree(R);
  else if (M() === 'design') endDesign(R, b);
  else { free.rec.unshift({ name: `${free.n}층 · ${[free.open && '1층 빔', free.brace && '내진', free.damper && '제진', free.iso && '면진'].filter(Boolean).join('+') || '그냥'}`, q: QUAKES[free.q].name.slice(0, 2), ...R }); free.rec.length = Math.min(free.rec.length, 7); discover(R); }
  records(); dash(); syncRun();
}
function solve(html, mine) { // mine: 배운 내용 카드에 함께 적는 내 실험 결과
  if (!solved[M()]) { solved[M()] = 1; if (!track.joined()) store.set('solved', solved); renderMis(); }
  track.done('quake', M()); // 수업에 들어와 있으면 선생님께 기록
  learned[M()] = mine;
  say(html + '<br><span class="sub at-side">배운 내용을 오른쪽에서 확인하세요.</span><span class="sub at-below">배운 내용을 아래에서 확인하세요.</span>', 'ok');
  answers(); learnCard(true);
}

function endWeak(R) {
  const first = weak.cells[0] + weak.cells[1], used = weak.cells.reduce((a, x) => a + x, 0);
  const where = [0, 1, 2, 3, 4].filter(i => weak.cells[i * 2] + weak.cells[i * 2 + 1]).map(i => `${i + 1}층${weak.cells[i * 2] + weak.cells[i * 2 + 1] > 1 ? ' 2개' : ''}`).join(', ') || '없음';
  weak.tries.unshift({ where, ...R }); weak.tries.length = Math.min(weak.tries.length, 6);
  if (R.dmg <= 1) solve('버텼어요! 가장 약한 층을 찾아서 고쳤어요.', first === 2 ? '가새 2개를 모두 1층에 넣었더니 버텼어요.' : `가새를 넣은 곳은 ${where}`);
  else if (!used) say('💡 1층이 무너졌어요. 가새를 어디에 넣으면 좋을까요?');
  else if (!first) say('💡 가새를 넣은 층은 괜찮은데 1층이 무너졌어요. 가장 약한 층은 어디일까요?');
  else say('💡 1층이 덜 부서졌지만 아직 약해요.');
}
function endThree(R) {
  three.rec[three.way] = R;
  const left = Object.keys(WAYS).filter(k => !three.rec[k]);
  if (left.length) say(`${WAYS[three.way].name} 건물: ${DMG[R.dmg]}<br><span class="sub">이제 ${left.map(k => WAYS[k].name).join(', ')}도 흔들어 보세요.</span>`);
  else say('네 번 모두 흔들어 봤어요.' + (learnedNow() ? '' : ' 표를 보고 아래 물음에 답해 보세요.'));
  answers();
}
function endDesign(R, b) {
  design.res[design.q] = R.dmg <= 1 ? 1 : -1;
  const left = Object.keys(QUAKES).filter(k => design.res[k] !== 1), c = cost();
  if (R.dmg <= 1 && !left.length) {
    const best = store.get('best', null);
    if (best == null || c < best) store.set('best', c);
    const sum = a => a.reduce((x, y) => x + y, 0), nb = sum(design.brace), nd = sum(design.damper);
    solve(`세 지진을 모두 버텼어요! ${c > 8 ? '더 적은 돈으로도 만들 수 있을까요?' : '아주 알뜰한 설계예요.'}`, [nb && `가새 ${nb}개`, nd && `댐퍼 ${nd}개`, design.iso && '면진 받침', `쓴 돈 ${c}`].filter(Boolean).join(', '));
  } else if (R.dmg <= 1) {
    const nx = left.find(k => !design.res[k]) || left[0];
    say(`${QUAKES[design.q].name} 통과! 다음은 ${QUAKES[nx].name}이에요.`);
    design.q = nx;
  } else {
    const s = R.at - 1, strong = i => design.brace[i] || design.damper[i];
    if (design.iso && design.q === 'slow') say('💡 면진 받침은 느린 지진에 오히려 크게 흔들려요. 다른 방법도 함께 써 보세요.');
    else if (s > 0 && !strong(s) && strong(s - 1)) say(`💡 아래층만 튼튼해서 바로 위 ${R.at}층에 힘이 몰렸어요.`);
    else say(`💡 ${R.at}층이 가장 많이 찌그러졌어요. 그 층을 도와주세요.`);
  }
  controls();
}

/* ---------- 배운 내용 (오른쪽 아래 카드) ----------
   미션: 완수하기 전에는 숨기고, 완수하는 순간 내 실험 결과와 배운 내용이 나타난다. 저장하지 않으므로 새로 열면 다시 풀어야 보인다.
   자유 실험: 실험으로 확인한 사실이 하나씩 채워진다. 실제 결과가 그렇게 나왔을 때만 켠다. */
const LEARN = {
  sway: ['높은 건물일수록 <b>느린 흔들림</b>에 크게 흔들려요.', '땅이 건물에 딱 맞는 빠르기로 흔들리면 흔들림이 점점 커져요. 이것을 <b>공진</b>이라고 해요.'],
  weak: ['지진의 힘은 <b>가장 약한 층</b>에 몰려요. 1층이 빈 건물은 1층부터 튼튼하게 해야 해요.', '2017년 포항 지진 때도 이런 건물의 1층 기둥이 많이 부서졌어요.'],
  three: ['<b>내진</b>은 단단하게 버텨요. 방 안은 많이 흔들려요.', '<b>제진</b>은 댐퍼로 흔들림을 받아 줄여요.', '<b>면진</b>은 땅의 흔들림을 덜 전해요. 병원에 알맞아요.'],
  design: ['아래층만 튼튼하면 바로 위층에 힘이 몰려요. <b>고르게 이어서</b> 넣어야 해요.', '지진마다 위험한 건물이 달라서 <b>여러 지진으로 시험</b>해야 해요.', '정해진 돈 안에서 알맞은 답을 찾는 것이 <b>설계</b>예요.']
};
const FIND = [ // todo: 해 볼 실험, got: 알아낸 것, ok: 이번 결과로 확인되었나
  { k: 'low', todo: '5층 이하 건물에 빠른 지진', got: '낮은 건물은 빠른 지진에 약해요.', ok: R => free.n <= 5 && free.q === 'fast' && !free.iso && R.dmg >= 1 },
  { k: 'tall', todo: '12층 이상 건물에 느린 지진', got: '높은 건물은 느린 지진에 약해요.', ok: R => free.n >= 12 && free.q === 'slow' && !free.iso && R.dmg >= 1 },
  { k: 'open', todo: '빈 1층 건물에 보통 지진', got: '1층이 비면 1층부터 부서져요.', ok: R => free.open && !free.iso && R.dmg >= 2 && R.at === 1 },
  { k: 'items', todo: '같은 지진에 내진과 면진 비교', got: '내진은 물건이 넘어지고, 면진은 안 넘어져요.', ok: (R, s) => s.brace && s.iso && s.brace.dmg <= 1 && s.brace.tip > 0 && !s.iso.dmg && !s.iso.tip },
  { k: 'isoslow', todo: '면진 건물에 느리고 강한 지진', got: '면진 건물도 느린 지진에는 약해요.', ok: R => free.iso && free.q === 'slow' && R.dmg >= 1 }
];
const learned = {}; // 이번에 완수한 미션마다 내 실험 결과 글
let found = {}, seen = {};
const learnedNow = () => !!learned[M()];
function learnCard(pop) {
  const c = $('learn'), k = M(), n = FIND.filter(f => found[f.k]).length;
  c.hidden = k !== 'free' && !learnedNow();
  if (k === 'free') c.innerHTML = `<h2>${n ? '실험으로 알아낸 것' : '이런 실험을 해 보세요'} <span>${n} / ${FIND.length}</span></h2><ul class="find">${FIND.map(f => `<li${found[f.k] ? ` class="got${pop === f.k ? ' new' : ''}"` : ''}>${found[f.k] ? f.got : f.todo}</li>`).join('')}</ul>`;
  else c.innerHTML = c.hidden ? '' : `<h2>배운 내용</h2><p class="mine"></p><ul>${LEARN[k].map(t => `<li>${t}</li>`).join('')}</ul>`;
  const m = c.querySelector('.mine');
  if (m) m.textContent = '내 실험: ' + learned[k];
  c.classList.remove('pop'); if (pop) { void c.offsetWidth; c.classList.add('pop'); }
  fitRec();
}
function discover(R) { // 자유 실험이 끝날 때마다 새로 알아낸 것을 채운다
  const id = [free.n, free.q, free.pw, free.open].join(), s = seen[id] || (seen[id] = {});
  if (!free.damper && free.brace !== free.iso) s[free.iso ? 'iso' : 'brace'] = R;
  const f = FIND.find(x => !found[x.k] && x.ok(R, s));
  if (!f) return;
  found[f.k] = 1;
  say(`알아냈어요! ${f.got}`, 'ok'); learnCard(f.k);
}

/* ---------- 알림 ---------- */
function say(html, cls = '') { const g = $('goal'); g.innerHTML = html; g.className = 'goal-msg' + (html ? '' : ' off') + (cls ? ' ' + cls : ''); }
$('goal').addEventListener('click', () => say(''));

/* ---------- 오른쪽 조작 칸 ---------- */
const seg = (id, list, val) => `<div class="seg sm" id="${id}">${list.map(([k, t]) => `<button data-v="${k}"${String(k) === String(val) ? ' class="on"' : ''}>${t}</button>`).join('')}</div>`;
const tg = (k, t, v) => `<label class="toggle chip"><input type="checkbox" data-k="${k}"${v ? ' checked' : ''}>${t}</label>`;
function controls() {
  const c = $('ctl');
  switch (M()) {
    case 'sway':
      c.innerHTML = `<div class="qk-line"><span class="ends">빠르게</span><input type="range" class="grow" id="per" min="0" max="${PERIODS.length - 1}" value="${sway.T}" aria-label="흔드는 빠르기"><span class="ends">느리게</span><b class="v" id="perV"></b></div>
        <p class="qk-desc">꼭대기가 땅보다 <b>${SWAY_GOAL}배</b> 넘게 흔들리면 찾은 거예요.</p>`;
      perText();
      break;
    case 'weak': {
      const n = 2 - weak.cells.reduce((a, x) => a + x, 0);
      c.innerHTML = `<p class="qk-desc">건물의 빈 칸을 눌러 <b>가새</b>(X자 버팀대)를 넣어요. 남은 가새 <b>${n}개</b></p>`;
      break;
    }
    case 'three':
      c.innerHTML = seg('way', Object.entries(WAYS).map(([k, w]) => [k, w.name + (three.rec[k] ? ' ✓' : '')]), three.way) + `<p class="qk-desc">${WAYS[three.way].desc}</p>`;
      break;
    case 'design': {
      const u = cost(), best = store.get('best', null);
      c.innerHTML = `<div class="budget${u > BUDGET ? ' over' : ''}"><span>쓴 돈</span><div class="meter"><i style="width:${Math.min(100, u / BUDGET * 100)}%"></i></div><b>${u} / ${BUDGET}</b></div>
        <p class="qk-key"><span><i style="background:#f0642f"></i>가새 1</span><span><i style="background:#0d9488"></i>댐퍼 2</span><span><i style="background:#111827"></i>면진 받침 6</span></p>
        <p class="qk-desc" id="tip">왼쪽 칸은 <b>가새</b>, 오른쪽 칸은 <b>댐퍼</b>예요. 누르거나 쓸어서 넣어요.</p>
        <div class="row" style="margin-top:8px">${tg('iso', '면진 받침 넣기', design.iso)}${best != null ? `<span class="score">가장 알뜰한 설계 <b>${best}</b></span>` : ''}</div>
        <div class="qk-line"><span class="lb">지진</span>${seg('quake', Object.entries(QUAKES).map(([k, q]) => [k, (design.res[k] === 1 ? '✓ ' : design.res[k] === -1 ? '✗ ' : '') + q.name.replace(' 지진', '')]), design.q)}</div>`;
      break;
    }
    default:
      c.innerHTML = `<div class="qk-line"><span class="lb">층수</span><input type="range" class="grow" id="nF" min="2" max="20" value="${free.n}" aria-label="층수"><b class="tilt-v">${free.n}층</b></div>
        <div class="qk-line"><span class="lb">방법</span><div class="row">${tg('brace', '내진', free.brace)}${tg('damper', '제진', free.damper)}${tg('iso', '면진', free.iso)}${tg('open', '빈 1층', free.open)}</div></div>
        <div class="qk-line"><span class="lb">지진</span>${seg('quake', Object.entries(QUAKES).map(([k, q]) => [k, q.name.replace(' 지진', '')]), free.q)}</div>
        <div class="qk-line"><span class="lb">세기</span>${seg('power', [[.7, '약하게'], [1, '보통'], [1.3, '강하게']], free.pw)}</div>`;
  }
  c.querySelectorAll('input[type=checkbox], input[type=range], button').forEach(e => { if (M() !== 'sway') e.disabled = run; });
}
function perText() { const T = PERIODS[sway.T]; $('perV').textContent = `${T}초에 한 번`; }
$('ctl').addEventListener('input', e => {
  if (e.target.id === 'per') { sway.T = +e.target.value; perText(); dash(); }
  if (e.target.id === 'nF') { free.n = +e.target.value; e.target.nextElementSibling.textContent = free.n + '층'; changed(false); }
});
$('ctl').addEventListener('change', e => {
  const k = e.target.dataset.k; if (!k) return;
  if (M() === 'design') {
    if (e.target.checked && cost() + COST.iso > BUDGET) { e.target.checked = false; tip(); return; }
    design.iso = e.target.checked; design.res = {};
  } else free[k] = e.target.checked;
  changed();
});
$('ctl').addEventListener('click', e => {
  const b = e.target.closest('.seg button'); if (!b) return;
  const id = b.parentElement.id, v = b.dataset.v;
  if (id === 'way') three.way = v;
  if (id === 'quake') (M() === 'design' ? design : free).q = v;
  if (id === 'power') free.pw = +v;
  changed();
});
function tip() { const t = $('tip'); if (t) t.innerHTML = '<b style="color:var(--bad)">돈이 모자라요.</b> 다른 것을 먼저 빼세요.'; }
function changed(redraw = true) {
  save(); say(''); rebuild();
  if (redraw) controls();
  if (M() === 'three') records();
}
function save() {
  store.set('weak', weak.cells);
  store.set('design', { brace: design.brace, damper: design.damper, iso: design.iso });
  store.set('free', { n: free.n, brace: free.brace, damper: free.damper, iso: free.iso, open: free.open, q: free.q, pw: free.pw });
}

/* ---------- 건물 칸 누르기 ---------- */
const cv = $('field'), g = cv.getContext('2d');
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
let paint = null, from = null; // 쓸어서 넣기: 처음 누른 세로줄에서 지나간 층을 모두 채운다
const editable = () => !run && P && P.edit && sc;
function put(c, v) { // 넣거나 빼기. 바뀌었으면 true
  if (M() === 'weak') {
    const j = c.i * 2 + c.k; if (weak.cells[j] === v) return false;
    if (v && weak.cells.reduce((a, x) => a + x, 0) >= 2) { say('가새는 2개까지예요. 다른 칸에서 빼고 넣어 보세요.'); return false; }
    weak.cells[j] = v;
  } else {
    const a = c.k ? design.damper : design.brace; if (a[c.i] === v) return false;
    if (v && cost() + (c.k ? COST.damper : COST.brace) > BUDGET) { tip(); return false; }
    a[c.i] = v; design.res = {};
  }
  return true;
}
const has = c => (M() === 'weak' ? weak.cells[c.i * 2 + c.k] : (c.k ? design.damper : design.brace)[c.i]);
cv.addEventListener('pointerdown', e => {
  if (!editable()) return;
  const c = cellAt(sc.L, ...at(e)); if (!c) return;
  paint = has(c) ? 0 : 1; from = c; hover = null;
  if (put(c, paint)) changed();
});
cv.addEventListener('pointermove', e => {
  if (!editable()) { hover = null; return; }
  const c = cellAt(sc.L, ...at(e));
  if (paint != null && e.buttons) {
    if (!c || M() !== 'design') return;
    let any = false; const s = Math.sign(c.i - from.i);
    while (from.i !== c.i) { from = { i: from.i + s, k: from.k }; if (put(from, paint)) any = true; }
    if (any) changed();
    return;
  }
  hover = e.pointerType === 'mouse' && !done ? c : null;
});
addEventListener('pointerup', () => { paint = null; });
cv.addEventListener('pointerleave', () => { hover = null; });

/* ---------- 기록표와 물음 ---------- */
const td = R => `<td class="r${R.dmg}">${R.dmg ? R.at + '층 ' : ''}${['멀쩡', '금이 감', '크게 부서짐', '무너짐'][R.dmg]}</td>`;
function records() {
  const t = $('rec'); let h = '';
  if (M() === 'sway') h = `<tr><th>건물</th><th>가장 크게 흔들린 때</th><th>땅보다</th></tr>` + MODELS.map((m, j) => { const b = sway.best[j]; return `<tr${foundJ(j) ? ' class="best"' : ''}><td>${m.n}층</td><td>${foundJ(j) ? b.T + '초에 한 번 흔들 때' : '아직 못 찾았어요'}</td><td>${b ? '×' + b.v.toFixed(1) : '-'}</td></tr>`; }).join('');
  if (M() === 'weak' && weak.tries.length) h = `<tr><th>가새 넣은 곳</th><th>결과</th></tr>` + weak.tries.map(R => `<tr><td>${R.where}</td>${td(R)}</tr>`).join('');
  if (M() === 'three') h = `<tr><th>방법</th><th>건물</th><th>넘어진 물건</th></tr>` + Object.entries(WAYS).map(([k, w]) => { const R = three.rec[k]; return `<tr${k === three.way ? ' class="best"' : ''}><td>${w.name}</td>${R ? td(R) + `<td>${R.tip} / ${R.all}개</td>` : '<td class="mute">-</td><td class="mute">-</td>'}</tr>`; }).join('');
  if (M() === 'free' && free.rec.length) h = `<tr><th>건물</th><th>지진</th><th>결과</th><th>넘어진 물건</th></tr>` + free.rec.map(R => `<tr><td>${R.name}</td><td>${R.q}</td>${td(R)}<td>${R.tip} / ${R.all}개</td></tr>`).join('');
  t.innerHTML = h; $('recWrap').hidden = !h; fitRec();
}
function answers() {
  const a = $('ans'); a.innerHTML = '';
  if (learnedNow()) return; // 이미 맞혔으면 배운 내용 카드가 대신한다
  if (M() === 'sway' && swayAll) a.innerHTML = `<span class="ans-l">20층 건물은 언제 가장 크게 흔들릴까요?</span>` + [['.5', '0.5초에 한 번'], ['1', '1초에 한 번'], ['2', '2초에 한 번']].map(([v, t]) => `<button class="btn sm" data-a="${v}">${t}</button>`).join('');
  if (M() === 'three' && Object.keys(WAYS).every(k => three.rec[k])) a.innerHTML = `<span class="ans-l">지진 뒤에도 바로 수술해야 하는 병원에는?</span>` + ['brace', 'damper', 'iso'].map(k => `<button class="btn sm" data-a="${k}">${WAYS[k].name}</button>`).join('');
}
$('ans').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.a, right = v === (M() === 'sway' ? '2' : 'iso');
  b.classList.remove('wrong'); void b.offsetWidth; b.classList.add(right ? 'right' : 'wrong');
  if (M() === 'sway') {
    if (right) solve('맞아요! 20층 건물은 2초에 한 번 흔들 때 가장 크게 흔들려요.', MODELS.map((m, j) => `${m.n}층은 ${sway.best[j].T}초`).join(', ') + '에 한 번 흔들 때 가장 컸어요.');
    else say('💡 표를 보세요. 층이 높아질수록 시간이 어떻게 변하나요?');
  } else {
    const R = three.rec[v];
    if (right) solve(`맞아요! 면진 건물은 멀쩡하고 넘어진 물건도 ${R.tip ? R.tip + '개뿐이에요' : '없어요'}.`, '넘어진 물건은 ' + ['brace', 'damper', 'iso'].map(k => `${WAYS[k].name} ${three.rec[k].tip}개`).join(', '));
    else say(`💡 ${WAYS[v].name} 건물은 무너지지 않았지만, 벽에 금이 가고 물건이 ${R.tip}개 넘어졌어요.`);
  }
});

/* ---------- 계기판 ---------- */
let dashS = '';
function dash() {
  let a;
  if (M() === 'sway') a = [['땅 흔들기', run ? `${PERIODS[sway.T]}초에 한 번` : '멈춤'], ...MODELS.map((m, j) => [m.n + '층 건물', run ? `땅보다 ${mul[j].toFixed(1)}배` : '-'])];
  else {
    const b = sc.b, d = worstDmg(b), go = b.t > 0;
    a = [['한 번 왕복', b.T.toFixed(1) + '초'], ['꼭대기 흔들림', go ? Math.round(b.topMax * 100) + 'cm' : '-'], ['건물', go ? (d ? (b.down || worst(b)) + '층 ' : '') + ['멀쩡함', '금이 감', '크게 부서짐', '무너짐'][d] : '-'], ['넘어진 물건', go ? `${sc.tipped} / ${sc.items.length}개` : '-']];
  }
  const h = a.map(([k, v]) => `<div class="rd"><span>${k}</span><b>${v}</b></div>`).join('');
  if (h !== dashS) { dashS = h; $('dash').innerHTML = h; }
}

/* ---------- 흔들림 그래프 ---------- */
const tv = $('trace'), tg2 = tv.getContext('2d');
function drawTrace() {
  const w = tv.clientWidth, h = tv.clientHeight, k = tv.width / w; if (!w) return;
  const c = tg2; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, w, h);
  const x0 = 66, mid = h / 2, sw = M() === 'sway';
  const lines = sw ? [['땅', '#94a3b8'], ...MODELS.map(m => [m.n + '층', m.c])] : [['땅', '#94a3b8'], ['꼭대기', '#3457d5']];
  c.font = '700 12px Pretendard, "Malgun Gothic", sans-serif'; c.textBaseline = 'middle';
  lines.forEach(([t, col], i) => { const y = h / 2 + (i - (lines.length - 1) / 2) * 16; c.fillStyle = col; c.fillRect(10, y - 1.5, 10, 3); c.fillText(t, 24, y); });
  c.strokeStyle = '#dbe1ea'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, mid); c.lineTo(w - 8, mid); c.stroke();
  if (trace.length < 2) return;
  let top = sw ? 7 : .03; for (const p of trace) for (const v of p) top = Math.max(top, Math.abs(v));
  const n = sw ? 400 : qk ? qk.N / 20 : trace.length, X = i => x0 + (w - 8 - x0) * i / n, Y = v => mid - v / top * (h / 2 - 6);
  for (let j = lines.length - 1; j >= 0; j--) { c.strokeStyle = lines[j][1]; c.lineWidth = j ? 1.6 : 1.4; c.beginPath(); trace.forEach((p, i) => (i ? c.lineTo(X(i), Y(p[j])) : c.moveTo(X(i), Y(p[j])))); c.stroke(); }
}

/* ---------- 그리기 ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  const sw = M() === 'sway';
  if (run || (sw && models && on > .002)) advance(dt);
  if (sc) sc.anim(run && $('slow').checked ? dt * .35 : dt);
  if (recDirty) { recDirty = false; records(); }
  const k = cv.width / W; g.setTransform(k, 0, 0, k, 0, 0);
  if (sw) drawModels(g, { b: models, ph, on, mul, goal: SWAY_GOAL, found: MODELS.map((_, j) => foundJ(j)) });
  else sc.draw(g, { edit: editable() && !done ? P.edit : null, hover, tag: sc.b.t > 0 });
  dash(); drawTrace();
  $('qName').textContent = sw ? '' : QUAKES[P.q].name + (run ? ` ${Math.min(qk.dur, qi * DT).toFixed(0)} / ${qk.dur}초` : cv.clientWidth > 520 ? ` · ${QUAKES[P.q].sub}` : '');
  $('scaleTxt').textContent = sw ? '' : cv.clientWidth > 520 ? '흔들림은 10배 크게 그렸어요' : '흔들림 10배';
  cv.classList.toggle('edit', !!editable()); cv.classList.toggle('swipe', M() === 'design');
  requestAnimationFrame(frame);
}
function fitCanvas() {
  const d = Math.min(2, devicePixelRatio || 1);
  for (const [c, r] of [[cv, H / W], [tv, 0]]) { const w = Math.round(c.clientWidth * d), h = r ? Math.round(w * r) : Math.round(c.clientHeight * d); if (w && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; } }
}
new ResizeObserver(fitCanvas).observe(cv); new ResizeObserver(fitCanvas).observe(tv);

/* ---------- 버튼과 미션 고르기 ---------- */
function syncRun() {
  $('run').disabled = run; $('stop').disabled = !run;
  $('run').textContent = done && M() !== 'sway' ? '↻ 다시' : '▶ 흔들기';
  if (M() !== 'sway') $('ctl').querySelectorAll('input, button').forEach(e => { e.disabled = run; });
}
$('run').addEventListener('click', start);
$('stop').addEventListener('click', halt);
$('reset').addEventListener('click', () => {
  if (M() === 'sway') { sway.best = MODELS.map(() => null); swayAll = false; }
  if (M() === 'weak') { weak.cells = fill(10, 0); weak.tries = []; }
  if (M() === 'three') { three.rec = {}; three.way = 'none'; }
  if (M() === 'design') { design.brace = fill(10, 0); design.damper = fill(10, 0); design.iso = false; design.res = {}; design.q = 'mid'; }
  if (M() === 'free') { Object.assign(free, { n: 8, brace: false, damper: false, iso: false, open: false, q: 'mid', pw: 1, rec: [] }); found = {}; seen = {}; }
  else delete learned[M()]; // 배운 내용을 다시 숨긴다
  changed(); records(); answers(); learnCard();
});
function renderMis() { $('mis').innerHTML = MIS.map((m, i) => `<button data-i="${i}"${i === mi ? ' class="on"' : ''}>${m.name}${solved[m.key] ? ' ✓' : ''}</button>`).join(''); }
$('mis').addEventListener('click', e => { const b = e.target.closest('button'); if (b && +b.dataset.i !== mi) setMission(+b.dataset.i); });
function setMission(i) {
  run = false; mi = i; store.set('m', i);
  $('mission').textContent = MIS[i].text; hover = null; done = false;
  say(''); rebuild(); renderMis(); controls(); records(); answers(); learnCard(); fitLater();
}

/* ---------- 한 화면에 맞추기 ---------- */
const work = $('work'), left = work.children[0];
function fit() {
  work.style.gridTemplateColumns = ''; $('recWrap').style.maxHeight = '';
  if (getComputedStyle(work).gridTemplateColumns.trim().split(/\s+/).length < 2) return;
  const gap = parseFloat(getComputedStyle(work).columnGap) || 0, total = work.clientWidth - gap;
  for (let i = 0; i < 2; i++) {
    const c = cv.getBoundingClientRect(), p = left.getBoundingClientRect(), side = p.width - c.width;
    const h = Math.max(240, innerHeight - (c.top + scrollY) - (p.bottom - c.bottom) - 18);
    const w = Math.floor(Math.max(380, Math.min(total * .66, total - Math.min(430, Math.max(345, total * .42)), h * W / H)));
    work.style.gridTemplateColumns = `${w + side}px minmax(0, 1fr)`;
  }
  fitRec();
}
function fitRec() { // 배운 내용 카드까지 한 화면에 들어오게, 줄이 늘어나는 기록표만 안에서 스크롤
  const r = $('recWrap'), side = work.children[1]; r.style.maxHeight = '';
  if (r.hidden || M() === 'sway' || M() === 'three' || getComputedStyle(work).gridTemplateColumns.trim().split(/\s+/).length < 2) return;
  const over = side.getBoundingClientRect().bottom + scrollY - (innerHeight - 18);
  if (over > 0) { const h = r.querySelector('tr').offsetHeight; r.style.maxHeight = Math.max(2, Math.floor((r.clientHeight - over) / h)) * h + 'px'; } // 줄이 반만 보이지 않게
}
let fitT = 0;
function fitLater() { clearTimeout(fitT); fitT = setTimeout(fit, 40); }
addEventListener('resize', fitLater);
let lastW = 0;
new ResizeObserver(() => { const w = document.querySelector('.main').clientWidth; if (w !== lastW) { lastW = w; fitLater(); } }).observe(document.querySelector('.main'));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLater);

setMission(mi);
fit(); fitCanvas();
requestAnimationFrame(frame);
