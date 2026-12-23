/* 기술 실습실 · 건설 › 건물 짓는 순서 (화면)
   ① 공사 8단계 순서 맞추기  ② 콘크리트가 굳을 때까지 기다리기  ③ 공정표를 옮겨 공사 기간 줄이기 */
import { $, clamp, makePage, ask } from '../construct/page.js';
import { seg } from '../construct/art.js';
import { STAGES, SEASON, concrete, TASKS, SERIAL, serialPlan, endOf, best, checkPlan } from './order-data.js';
import { W, H, drawSite, drawSlab } from './order-draw.js';

const missions = [
  { key: 'order', name: '① 순서 맞추기', text: '무엇부터 해야 할까요? 차례대로 눌러 집을 완성하세요.', learn: ['<b>착공 → 가설 → 토공사 → 기초 → 골조 → 설비 → 마감 → 준공</b> 순서로 지어요.', '앞 단계가 받쳐 주어야 다음 단계를 할 수 있어요.', '착공 전에는 기획, 설계, 건축 허가를 먼저 해요.'] },
  { key: 'wait', name: '② 콘크리트 굳히기', text: '콘크리트 바닥의 거푸집을 떼려고 해요. 며칠을 기다려야 할까요? 여름과 겨울에 가장 빠른 날을 찾으세요.', learn: ['콘크리트는 마르는 것이 아니라 <b>물과 시멘트가 반응</b>하며 굳어요.', '추우면 천천히 굳어서 더 오래 기다려야 해요.', '잘 굳도록 온도와 물기를 지켜 주는 일을 <b>양생</b>이라고 해요.'] },
  { key: 'plan', name: '③ 공사 기간 줄이기', text: `한 가지씩 하면 ${SERIAL}주가 걸려요. ${best.end}주 안에 끝내 보세요.`, flex: true, learn: ['앞일이 끝나야 하는 일은 기다리고, 서로 상관없는 일은 함께 해요.', '일의 순서와 기간을 나타낸 표를 <b>공정표</b>라고 해요.', '늦어지면 전체가 늦어지는 일을 <b>주공정</b>이라고 해요. 표에 빨간 테두리로 보여요.'] }
];

let t = 0, run = false;
const page = makePage({ prefix: 'order', missions, aspect: H / W, enter, reset, draw });
const { say, solve, cv } = page, g = cv.getContext('2d');

/* ---------- ① 순서 맞추기 ---------- */
const DUR = { start: 1.3, temp: 1.7, dig: 2, found: 3, frame: 3.8, pipe: 2, finish: 5.2, done: 1.7 };
const shuffle = a => { const b = [...a]; do { for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } } while (b[0].k === 'start' || b.every((x, i) => x === a[i])); return b; };
let A = null; const newA = () => ({ cards: shuffle(STAGES), n: 0, at: null, a: 0, miss: 0, ghost: null });
function stageP(k, a) { // 단계 하나의 진행을 그림의 일들로 나누기
  if (k === 'finish') return { window: seg(a, 0, .24), roof: seg(a, .06, .26), insul: seg(a, .24, .42), paint: seg(a, .26, .5), paper: seg(a, .42, .74), yard: seg(a, .6, 1) };
  return { [k === 'done' ? 'check' : k]: a };
}
function cardsHTML() {
  $('ctl').innerHTML = `<div class="od-cards">${A.cards.map(s => { const i = STAGES.indexOf(s), d = i < A.n; return `<button class="od-card${d ? ' done' : ''}" data-k="${s.k}"${d ? ' disabled' : ''}><b data-n="${i + 1}">${s.name}</b><small>${s.sub}</small></button>`; }).join('')}</div>`;
  $('rail').innerHTML = STAGES.map((s, i) => `<li${i < A.n ? ` class="${i === A.n - 1 && A.at ? 'now' : 'on'}"` : ''}>${i < A.n ? s.name.replace(' 공사', '').replace('토공사', '토공') : i + 1}</li>`).join('');
}
$('ctl').addEventListener('click', e => {
  const b = e.target.closest('.od-card'); if (!b || page.key() !== 'order') return;
  const s = STAGES.find(x => x.k === b.dataset.k), next = STAGES[A.n];
  if (s === next) { say(''); A.n++; A.at = s.k; A.a = 0; A.ghost = null; cardsHTML(); return; }
  A.miss++; A.ghost = { k: s.k, a: 1 };
  say('💡 ' + (s.k === 'finish' && A.n < 5 ? s.no2 : s.no));
  b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
});
function stepA(dt) {
  if (A.ghost && (A.ghost.a -= dt / 1.7) <= 0) A.ghost = null;
  if (!A.at) return;
  A.a += dt / DUR[A.at];
  if (A.a >= 1) { const last = A.at === 'done'; A.at = null; A.a = 0; cardsHTML(); if (last) solve('집을 다 지었어요!', A.miss ? `8단계를 마쳤어요. 순서가 틀린 적은 ${A.miss}번이에요.` : '8단계를 한 번도 틀리지 않고 마쳤어요.'); }
}
function drawA() { const p = {}; STAGES.slice(0, A.n).forEach(s => Object.assign(p, stageP(s.k, s.k === A.at ? clamp(A.a, .001, 1) : 1))); drawSite(g, cv.width, cv.height, p, { t, ghost: A.ghost }); }

/* ---------- ② 콘크리트 굳히기 ---------- */
let B = null; const newB = () => ({ season: 'summer', day: 7, tests: { summer: {}, winter: {} }, rec: [], ph: 'ready', x: 0, now: null });
const foundB = s => { for (let d = 1; d <= 14; d++) if (B.tests[s][d] === 0 && (d === 1 || B.tests[s][d - 1] > 0)) return d; return 0; };
function ctlB() {
  $('ctl').innerHTML = `<div class="qk-line"><span class="lb">날씨</span><div class="seg sm" id="season">${Object.entries(SEASON).map(([k, s]) => `<button data-v="${k}"${k === B.season ? ' class="on"' : ''}>${s.name} ${s.temp}℃</button>`).join('')}</div></div>
    <div class="qk-line"><span class="lb">기다림</span><input type="range" class="grow" id="day" min="1" max="14" value="${B.day}" aria-label="기다리는 날"><b class="tilt-v">${B.day}일</b></div>
    <div class="od-found">${Object.entries(SEASON).map(([k, s]) => { const f = foundB(k); return `<span${f ? ' class="ok"' : ''}>${s.name} ${f ? f + '일 ✓' : '?일'}</span>`; }).join('')}</div>`;
  $('ctl').querySelectorAll('button, input').forEach(e => { e.disabled = run; });
}
$('ctl').addEventListener('input', e => { if (e.target.id === 'day') { B.day = +e.target.value; e.target.nextElementSibling.textContent = B.day + '일'; if (B.ph !== 'ready') readyB(); } });
$('ctl').addEventListener('click', e => { const b = e.target.closest('#season button'); if (!b || run) return; B.season = b.dataset.v; readyB(); ctlB(); });
function readyB() { B.ph = 'ready'; B.x = 0; B.now = null; say(''); sync(); }
function recB() { page.records(B.rec.length ? `<tr><th>날씨</th><th>기다린 날</th><th>굳은 정도</th><th>결과</th></tr>` + B.rec.map(r => `<tr><td>${SEASON[r.season].name}</td><td>${r.day}일</td><td>${Math.round(r.s * 100)}%</td><td class="r${[0, 1, 3][r.r]}">${['튼튼함', '금이 가고 처짐', '무너짐'][r.r]}</td></tr>`).join('') : ''); }
function stepB(dt) {
  if (B.ph === 'ready' || B.ph === 'end') return;
  const T = { pour: 1.5, wait: B.day * .26, strip: 1, fall: 1.1 }[B.ph]; B.x += dt / T;
  if (B.x < 1) return;
  B.x = 0;
  if (B.ph === 'pour') B.ph = 'wait'; else if (B.ph === 'wait') { B.ph = 'strip'; B.now = concrete(B.day, B.season); } else if (B.ph === 'strip') B.ph = 'fall'; else endB();
}
function endB() {
  B.ph = 'end'; run = false;
  const r = B.now.r, s = B.season, nm = SEASON[s].name, had = foundB(s);
  B.tests[s][B.day] = r; B.rec.unshift({ season: s, day: B.day, ...B.now }); B.rec.length = Math.min(B.rec.length, 8);
  const f = foundB(s), o = s === 'summer' ? 'winter' : 'summer', fo = foundB(o);
  ctlB(); recB(); sync();
  if (f && fo && !page.learned()) return solve('두 계절 모두 찾았어요! 추우면 더 오래 기다려야 해요.', `여름에는 ${foundB('summer')}일, 겨울에는 ${foundB('winter')}일 만에 뗄 수 있었어요.`);
  if (f && !had) return say(`${r ? '하루만 빨라도 금이 가요. ' : ''}${nm}에는 ${f}일이 가장 빨라요!${fo ? '' : `<br><span class="sub">이제 ${SEASON[o].name}에도 찾아보세요.</span>`}`);
  if (r === 2) say(`💡 ${B.day}일 만에 뗐더니 무너졌어요. 아직 덜 굳었어요.`);
  else if (r === 1) say('💡 무너지지는 않았지만 금이 가고 처졌어요. 조금 더 기다려 볼까요?');
  else say('버텼어요! 하루 더 일찍 떼도 될까요?');
}
function drawB() {
  const ph = B.ph, x = B.x, i = ['ready', 'pour', 'wait', 'strip', 'fall', 'end'].indexOf(ph), day = i < 2 ? null : i === 2 ? x * B.day : B.day;
  drawSlab(g, cv.width, cv.height, { season: B.season, pour: i === 0 ? 0 : i === 1 ? clamp(x, .001, 1) : 1, day, s: day == null ? 0 : concrete(Math.max(.01, day), B.season).s, strip: i < 3 ? 0 : i === 3 ? x : 1, r: i >= 4 ? B.now.r : null, fall: i < 4 ? 0 : i === 4 ? x : 1 }, t);
}

/* ---------- ③ 공정표 ---------- */
const WEEKS = 32, SPEED = .42;
let C = null; const newC = () => ({ plan: serialPlan(), w: null, bad: null, stop: null, rec: [], asked: false });
function ganttC() {
  const L = page.learned();
  $('gantt').innerHTML = `<div class="gt-box"><div class="gt-row axis"><span>(주)</span><div class="gt-lane">${Array.from({ length: 9 }, (_, i) => `<i style="left:${i * 12.5}%">${i * 4}</i>`).join('')}</div></div>${TASKS.map(x => `<div class="gt-row${C.bad === x.k ? ' bad' : ''}${L && best.critical.includes(x.k) ? ' crit' : ''}" data-k="${x.k}"><span>${x.name}</span><div class="gt-lane"><button class="gt-bar" style="left:${C.plan[x.k] / WEEKS * 100}%;width:${x.w / WEEKS * 100}%;background:${x.c}" aria-label="${x.name} ${x.w}주, ${C.plan[x.k]}주째 시작. 화살표 키로 옮기기">${x.w > 2 ? x.w + '주' : x.w}</button></div></div>`).join('')}<div class="gt-now" hidden></div></div>`;
}
function ctlC() {
  const e = endOf(C.plan);
  $('ctl').innerHTML = `<p class="qk-desc" style="margin-top:0">표의 막대를 좌우로 끌어 시작하는 때를 바꾸세요.</p>
    <div class="budget"><span>공사 기간</span><div class="meter"><i style="width:${Math.min(100, e / WEEKS * 100)}%;${e <= best.end ? 'background:var(--ok)' : ''}"></i></div><b>${e}주</b></div>
    <p class="qk-key"><span><i style="background:#a16207"></i>땅·기초</span><span><i style="background:#475569"></i>골조</span><span><i style="background:#2563eb"></i>설비</span><span><i style="background:#0d9488"></i>마감</span></p>`;
}
function moveC(k, w) { const x = TASKS.find(y => y.k === k), v = clamp(Math.round(w), 0, WEEKS - x.w); if (v === C.plan[k]) return; C.plan[k] = v; C.w = null; C.bad = null; ask(''); C.asked = false; say(''); const row = $('gantt').querySelector(`[data-k="${k}"]`); $('gantt').querySelectorAll('.bad').forEach(r => r.classList.remove('bad')); row.querySelector('.gt-bar').style.left = v / WEEKS * 100 + '%'; ctlC(); sync(); }
let drag = null;
$('gantt').addEventListener('pointerdown', e => { const r = e.target.closest('.gt-row[data-k]'); if (!r || run) return; const lane = r.querySelector('.gt-lane').getBoundingClientRect(); drag = { k: r.dataset.k, x: e.clientX, w0: C.plan[r.dataset.k], per: lane.width / WEEKS }; try { $('gantt').setPointerCapture(e.pointerId); } catch (x) { /* 합성 이벤트 */ } });
$('gantt').addEventListener('pointermove', e => { if (drag) moveC(drag.k, drag.w0 + (e.clientX - drag.x) / drag.per); });
for (const ev of ['pointerup', 'pointercancel']) $('gantt').addEventListener(ev, () => { drag = null; });
$('gantt').addEventListener('keydown', e => { const r = e.target.closest('.gt-row[data-k]'), d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!r || !d || run) return; e.preventDefault(); moveC(r.dataset.k, C.plan[r.dataset.k] + d); });
function recC() { page.records(C.rec.length ? `<tr><th>계획</th><th>기간</th><th>결과</th></tr>` + C.rec.map(r => `<tr><td>${r.i}번째</td><td>${r.end}주</td><td class="r${r.ok ? 0 : 3}">${r.ok ? '완성' : r.at + '주에 멈춤'}</td></tr>`).join('') : ''); }
function stepC(dt) {
  if (!run) return;
  C.w += dt / SPEED; const end = endOf(C.plan), bad = C.stop;
  if (bad && C.w >= bad.at + .5) { run = false; C.bad = bad.k; C.rec.unshift({ i: C.rec.length ? C.rec[0].i + 1 : 1, end, ok: 0, at: bad.at }); C.rec.length = Math.min(6, C.rec.length); ganttC(); recC(); sync(); say('💡 ' + bad.why); return; }
  if (C.w < end) return;
  C.w = end; run = false; C.rec.unshift({ i: C.rec.length ? C.rec[0].i + 1 : 1, end, ok: 1 }); C.rec.length = Math.min(6, C.rec.length); recC(); sync();
  if (end > best.end) { let idle = false; for (let i = 0; i < end; i++) if (!TASKS.some(x => C.plan[x.k] <= i && i < C.plan[x.k] + x.w)) idle = true; say(`${end}주 만에 완성했어요. ${idle ? '아무 일도 하지 않는 주가 있어요.' : '함께 할 수 있는 일을 더 찾아보세요.'}`); return; }
  if (page.learned()) { say(`${end}주 만에 완성했어요!`); return; }
  say(`${end}주 만에 완성했어요! 아래 물음에 답해 보세요.`);
  ask('공사를 더 줄이려면 어떤 일을 빨리 끝내야 할까요?', [['yard', '마당 꾸미기'], ['window', '창문 달기'], ['frame', '뼈대 세우기']],
    { v: 'frame', go() { solve(`맞아요! 뼈대가 늦어지면 뒤의 일이 모두 늦어져요.`, `${SERIAL}주 걸릴 공사를 ${end}주 만에 끝냈어요.`); ganttC(); } },
    v => say(v === 'yard' ? '💡 마당을 빨리 끝내도 벽지·바닥이 끝나야 검사를 받아요.' : '💡 창문을 빨리 달아도 전선·물관이 끝나야 단열재를 붙여요.'));
  page.fitRec();
}
function drawC() {
  const p = { start: C.w == null ? 0 : 1 }; if (C.w != null) for (const x of TASKS) p[x.k] = clamp((C.w - C.plan[x.k]) / x.w, 0, 1);
  drawSite(g, cv.width, cv.height, p, { t });
  const n = $('gantt').querySelector('.gt-now'); if (!n) return; n.hidden = C.w == null;
  if (C.w != null) { const lane = $('gantt').querySelector('.gt-lane'); n.style.left = lane.offsetLeft + lane.offsetWidth * C.w / WEEKS + 'px'; }
}

/* ---------- 공통 ---------- */
function sync() {
  const k = page.key(); $('run').hidden = $('stop').hidden = k === 'order'; $('run').disabled = run; $('stop').disabled = !run;
  $('run').textContent = k === 'wait' ? (B.ph === 'end' ? '↻ 다시' : '▶ 거푸집 떼기') : C && C.w != null && !run ? '↻ 다시' : '▶ 공사 시작';
}
function enter(k) {
  run = false; ask('');
  if (k === 'order') { A = A || newA(); cardsHTML(); page.records(''); }
  if (k === 'wait') { B = B || newB(); if (B.ph !== 'end') { B.ph = 'ready'; B.x = 0; } ctlB(); recB(); }
  if (k === 'plan') { C = C || newC(); C.w = null; C.bad = null; ganttC(); ctlC(); recC(); }
  $('rail').hidden = k !== 'order'; $('gantt').hidden = k !== 'plan'; sync();
}
function reset(k) { run = false; if (k === 'order') A = null; if (k === 'wait') B = null; if (k === 'plan') C = null; enter(k); }
$('run').addEventListener('click', () => {
  const k = page.key(); say(''); ask(''); run = true;
  if (k === 'wait') { B.ph = 'pour'; B.x = 0; B.now = null; ctlB(); }
  if (k === 'plan') { C.w = 0; C.bad = null; C.stop = checkPlan(C.plan); ganttC(); }
  sync();
});
$('stop').addEventListener('click', () => { run = false; if (page.key() === 'wait') { readyB(); ctlB(); } else { C.w = null; } sync(); });
function draw(dt) {
  t += dt; const k = page.key();
  if (k === 'order') { stepA(dt); drawA(); } else if (k === 'wait') { stepB(dt); drawB(); } else { stepC(dt); drawC(); }
}
page.start();
