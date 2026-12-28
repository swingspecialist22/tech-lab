/* 기술 실습실 · 발명 › 스캠퍼 발명 공방 (화면)
   ① 바꿔 보기 ② 무엇을 했을까 ③ 세 가지로 해결하기 ④ 하나 고르기. 내용 data.js, 그림 art.js, 미션 틀 construct/page.js, 모양은 특허 받기(.pt-)와 .sc-
   저장: star(게임마다 가장 많이 받은 별), mine(③에서 찾은 세 기법, ④에서 이어서 씀) */
import { $, makePage } from '../construct/page.js';
import { KEYS, TECH, GUEST, THINGS, COUNT, NEED, IDEA, PMI, RULE } from './data.js';
import { umbrella, person, thing, desk, mini } from './art.js';

const MISSIONS = [
  { key: 'change', name: '① 바꿔 보기', text: '단추를 누르면 우산이 바뀌어요. 손님의 불편을 없애 줄 우산을 찾아 주세요.', learn: ['<b>스캠퍼(SCAMPER)</b>는 일곱 가지 질문으로 새로운 생각을 떠올리는 기법이에요.', '질문의 영어 머리글자를 따서 이름을 지었어요.', '막힐 때는 <b>질문을 바꿔</b> 보면 돼요.'] },
  { key: 'guess', name: '② 무엇을 했을까', text: `물건이 어떻게 바뀌었는지 보고, 어떤 기법을 썼는지 고르세요. ${COUNT}개 중 ${NEED}개를 맞히면 완수예요.`, learn: ['우리가 쓰는 물건에도 스캠퍼가 숨어 있어요.', '<b>적용하기</b>는 자연이나 다른 물건의 방법을 빌려 오는 것이에요.', '<b>제거하기</b>는 꼭 있어야 한다고 여긴 것을 없애 보는 것이에요.'] },
  { key: 'three', name: '③ 세 가지로 해결하기', text: '물병이 책상에서 자꾸 굴러떨어져요. 서로 다른 기법 세 가지로 해결하세요.', learn: ['해결 방안을 많이 떠올리는 것을 <b>확산적 사고</b>라고 해요.', '같은 문제도 질문이 다르면 <b>전혀 다른 해결 방안</b>이 나와요.', '바꾼다고 다 풀리지는 않아요. <b>문제가 풀렸는지</b> 확인해야 해요.'] },
  { key: 'pick', name: '④ 하나 고르기', text: '세 방안의 장점, 단점, 흥미로운 점을 나누고, 손님에게 가장 알맞은 하나를 고르세요.', learn: ['장점, 단점, 흥미로운 점으로 나누어 보는 것을 <b>PMI 기법</b>이라고 해요.', '여러 방안에서 가장 알맞은 것을 고르는 것을 <b>수렴적 사고</b>라고 해요.', '고를 때는 <b>기준</b>을 정하고, 고른 까닭을 말할 수 있어야 해요.'] }
];
const RANK = [[0, '🌱 새싹 발명가'], [4, '🔩 뚝딱 발명가'], [8, '💡 아이디어 박사'], [12, '🏆 아이디어왕']], stars = n => '★'.repeat(n) + '☆'.repeat(3 - n), byMiss = m => (m ? (m < 4 ? 2 : 1) : 3);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const deck = $('deck'), ctl = $('ctl'), run = $('run'), GUESTS = 5;
let store = null, U = null, Q = null, T = null, W = null;
const page = makePage({ prefix: 'scamper', missions: MISSIONS, aspect: .86, single: w => (w > 560 ? .7 : 1.14), enter: start, reset: start, draw() { /* 그릴 것 없음 */ } });
store = page.store;
const { say, solve } = page, tip = m => say('💡 ' + m), key = () => page.key();
function start(k) {
  U = Q = T = W = null;
  if (k === 'change') U = { list: shuffle(KEYS).slice(0, GUESTS), i: 0, pick: '', miss: 0, done: false };
  if (k === 'guess') Q = quiz();
  if (k === 'three') T = { pick: '', opt: null, last: null, n: 0, got: [], miss: 0 };
  if (k === 'pick') { const mine = store.get('mine', []).filter(x => IDEA[x]), m = mine.length === 3 ? mine : shuffle(KEYS).slice(0, 3); W = { m, own: mine.length === 3, i: 0, stage: 'sort', q: shuffle(m.flatMap(x => [0, 1, 2].map(n => [x, n]))).sort((a, b) => m.indexOf(a[0]) - m.indexOf(b[0])), rule: Math.floor(Math.random() * 3), miss: 0, choice: '', name: '' }; }
  rank(); view();
}
function award(k, n) { const s = store.get('star', {}); if (n > (s[k] || 0)) { s[k] = n; store.set('star', s); } rank(true); }
function rank(pop) {
  const s = store.get('star', {}), sum = MISSIONS.reduce((t, m) => t + (s[m.key] || 0), 0), r = RANK.filter(([n]) => sum >= n).pop(), next = RANK.find(([n]) => n > sum), el = $('rank');
  el.innerHTML = `<b>${r[1]}</b><span class="st">${stars(s[key()] || 0)}</span><small>${next ? `별 ${sum}/12 · 승급까지 ${next[0] - sum}개` : '별 12/12'}</small>`;
  el.classList.remove('pop'); if (pop) { void el.offsetWidth; el.classList.add('pop'); }
}
const VIEW = { change: changeView, guess: guessView, three: threeView, pick: pickView }, seen = {};
function put(el, id, html) { if (seen[id] !== html) { seen[id] = html; el.innerHTML = html; } } // 같은 화면은 다시 그리지 않는다(움직임이 되풀이되지 않게)
function view() { const v = VIEW[key()](); deck.className = 'pt-deck sc-' + key(); put(deck, 'deck', v.deck); put(ctl, 'ctl', v.ctl); run.hidden = !v.run; run.textContent = v.run || ''; page.later(); }
run.addEventListener('click', () => ({ change: changeRun, guess: guessRun, three: () => redo('three'), pick: pickRun }[key()]()));
const redo = k => { say(''); start(k); };
ctl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, k = key(); if (k === 'change') turn(d.k); if (k === 'guess') guess(d.k); if (k === 'three') { if (d.k) ask3(d.k); if (d.o) test(d.o); } if (k === 'pick') { if (d.p) sort(+d.p); if (d.k) choose(d.k); } });
ctl.addEventListener('input', e => { if (W && e.target.id === 'nm') { W.name = e.target.value; const h = $('cardName'); if (h) h.textContent = title(); } });
ctl.addEventListener('keydown', e => { if (e.target.id === 'nm' && e.key === 'Enter' && !e.isComposing) pickRun(); });
/* 기법 단추 일곱 개 */
const keys = (cls, off) => `<div class="sc-keys">${KEYS.map(k => `<button data-k="${k}" class="${cls(k)}"${off(k) ? ' disabled' : ''}><i>${k}</i><b>${TECH[k][0]}</b><small>${TECH[k][1]}</small></button>`).join('')}</div>`;

/* ---------- ① 바꿔 보기 ---------- */
function turn(k) { if (U.done || U.ok) return; U.pick = k; say(''); view(); }
function changeRun() {
  if (U.done) return redo('change');
  if (U.ok) { U.i++; U.ok = false; U.pick = ''; say(''); return view(); }
  if (U.pick !== U.list[U.i]) { U.miss++; return tip('손님의 불편이 그대로예요. 다른 단추로 바꿔 봐요.'); }
  U.ok = true; U.done = U.i + 1 === GUESTS; view(); if (!U.done) return say('손님이 만족했어요!', 'ok');
  const n = byMiss(U.miss); solve(`손님 ${GUESTS}명이 모두 만족했어요! 🎉 ${stars(n)}`, U.miss ? `${U.miss}번 고쳐서 알맞은 우산을 모두 찾았어요.` : '한 번에 알맞은 우산을 모두 찾았어요.'); award('change', n);
}
function changeView() {
  const g = GUEST[U.list[U.i]], k = U.pick;
  return {
    deck: `<div class="sc-shop"><div class="sc-guest"><span>${person(!!U.ok, U.i)}</span><p><em>손님 ${U.i + 1}/${GUESTS}</em>${U.ok ? g.ok : g.say}</p></div><figure class="sc-pop${U.ok ? '' : ' in'}">${umbrella(k)}</figure><p class="sc-cap${U.done ? ' end' : ''}">${k ? `<b>${k} ${TECH[k][0]}</b> ${GUEST[k].made}` : '보통 우산이에요. 오른쪽 단추를 눌러 바꿔 보세요.'}</p></div>`,
    ctl: keys(x => (x === k ? 'on' : ''), () => U.ok), run: U.done ? '↻ 다시 하기' : U.ok ? '다음 손님 ▶' : k ? '이 우산 드리기' : ''
  };
}

/* ---------- ② 무엇을 했을까 ---------- */
function quiz() { // 일곱 기법이 하나씩은 나오게
  const all = shuffle(THINGS), a = KEYS.map(k => all.find(t => t.k === k)), list = shuffle(a.concat(all.filter(t => !a.includes(t)).slice(0, COUNT - a.length)));
  return { list, opt: list.map(t => [t.k, ...shuffle(t.no.split('')).slice(0, 2)].sort((x, y) => KEYS.indexOf(x) - KEYS.indexOf(y))), i: 0, ok: 0, my: '', miss: [], end: false };
}
function guess(k) { if (Q.my || Q.end) return; const t = Q.list[Q.i]; Q.my = k; if (k === t.k) Q.ok++; else Q.miss.push(t); say(''); view(); }
function guessRun() {
  if (Q.end) return redo('guess'); say(''); Q.my = ''; if (Q.i + 1 < COUNT) { Q.i++; return view(); }
  Q.end = true; view(); if (Q.ok < NEED) return tip(`${NEED}개를 맞히면 완수예요. 놓친 것을 보고 다시 해 봐요.`);
  const n = Q.ok === COUNT ? 3 : Q.ok > NEED ? 2 : 1; solve(`물건 속 스캠퍼를 찾아냈어요! 🎉 ${stars(n)}`, `${COUNT}개 중 ${Q.ok}개를 맞혔어요.`); award('guess', n);
}
function guessView() {
  if (Q.end) return { deck: `<div class="pt-mid"><i>${Q.ok >= NEED ? '🏅' : '📋'}</i><p>${COUNT}개 중 ${Q.ok}개를 맞혔어요.</p>${Q.miss.length ? `<ul>${Q.miss.map(t => `<li><b>${t.b}</b> ${TECH[t.k][0]}</li>`).join('')}</ul>` : ''}</div>`, ctl: '', run: '↻ 다시 하기' };
  const t = Q.list[Q.i], my = Q.my, good = my === t.k;
  return {
    deck: `<div class="sc-ba"><em>${Q.i + 1} / ${COUNT}</em><figure>${thing(t.id, false)}<figcaption>${t.a}</figcaption></figure><span>▶</span><figure class="new">${thing(t.id, true)}<figcaption>${t.b}</figcaption></figure></div>${my ? `<p class="pt-say ${good ? 'good' : 'bad'}"><b>${good ? '맞았어요!' : `정답은 ‘${TECH[t.k][0]}’`}</b> ${t.w}</p>` : ''}`,
    ctl: `<p class="bio-l">어떤 기법을 썼을까요?</p><div class="sc-keys one">${Q.opt[Q.i].map(k => `<button data-k="${k}" class="${my ? (k === t.k ? 'right' : k === my ? 'no' : '') : ''}"${my ? ' disabled' : ''}><i>${k}</i><b>${TECH[k][0]}</b><small>${TECH[k][1]}</small></button>`).join('')}</div>`,
    run: my ? (Q.i + 1 < COUNT ? '다음 물건 ▶' : '결과 보기 ▶') : ''
  };
}

/* ---------- ③ 세 가지로 해결하기 ---------- */
function ask3(k) { if (T.done) return; T.pick = T.pick === k ? '' : k; T.opt = T.pick ? shuffle(['g', 'b']) : null; say(''); view(); }
function test(o) {
  if (T.done || !T.pick) return; const k = T.pick, d = IDEA[k][o]; T.last = [k + o, d[1], d[2]]; T.n++;
  if (o === 'b') { T.miss++; view(); return tip(d[3] + ' 다른 생각을 골라 봐요.'); }
  T.got.push(k); T.pick = ''; T.opt = null; T.done = T.got.length === 3; view(); if (!T.done) return say(d[3], 'ok');
  store.set('mine', T.got); const n = byMiss(T.miss); solve(`서로 다른 방안 세 가지를 찾았어요! 🎉 ${stars(n)}`, T.got.map(x => `${TECH[x][0]}(${IDEA[x].name})`).join(', ') + '로 해결했어요.'); award('three', n);
}
function threeView() {
  const [k, pose, act] = T.last || ['', 'lie', 'roll'];
  return {
    deck: `<div class="sc-desk"><div class="sc-slots">${[0, 1, 2].map(i => { const g = T.got[i]; return `<div class="${g ? 'ok' : ''}">${g ? `<span>${mini(g + 'g')}</span><b>${IDEA[g].name}</b><small>${g} ${TECH[g][0]}</small>` : `<small>해결 방안 ${i + 1}</small>`}</div>`; }).join('')}</div><!--${T.n}-->${desk(k, pose, act)}</div>`,
    ctl: T.done ? '' : T.pick ? `<p class="bio-o"><b class="n">${T.pick} ${TECH[T.pick][0]}</b> ${TECH[T.pick][1]}</p><div class="bio-tech sc-opt">${T.opt.map(o => `<button data-o="${o}"><b>${IDEA[T.pick][o][0]}</b></button>`).join('')}</div><button class="btn sm sc-back" data-k="${T.pick}">◀ 다른 기법</button>` : keys(x => (T.got.includes(x) ? 'right' : ''), x => T.got.includes(x)),
    run: T.done ? '↻ 다시 하기' : ''
  };
}

/* ---------- ④ 하나 고르기 ---------- */
const title = () => W.name.trim() || IDEA[W.choice].name;
function sort(p) {
  p--; if (W.stage !== 'sort') return; const [, n] = W.q[W.i];
  if (p !== n) { if (n === 2 && p === 0) return tip('좋은 점 같지만 재미에 가까워요. 다른 칸에 넣어 봐요.'); W.miss++; return tip(['쓰는 사람에게 도움이 되는 말이에요.', '쓰는 사람이 불편해지는 말이에요.', '좋거나 나쁘다기보다 재미있는 말이에요.'][n]); }
  say(''); if (++W.i === W.q.length) W.stage = 'choose'; view();
}
const best = () => Math.max(...W.m.map(x => IDEA[x].sc[W.rule]));
function choose(k) {
  if (W.stage !== 'choose') return; if (IDEA[k].sc[W.rule] !== best()) { W.miss++; return tip(`이 손님에게는 ‘${RULE[W.rule][0]}’가 가장 중요해요. 그 줄을 견주어 봐요.`); }
  W.choice = k; W.stage = 'name'; say('손님이 좋아해요! 발명에 이름을 붙여 주세요.', 'ok'); view();
}
function pickRun() {
  if (W.stage === 'done') return redo('pick'); if (W.stage !== 'name') return; W.stage = 'done'; say(''); view(); const n = byMiss(W.miss);
  solve(`발명 카드를 완성했어요! 🎉 ${stars(n)}`, `‘${RULE[W.rule][0]}’를 기준으로 알맞은 방안을 골랐어요.`); award('pick', n);
}
function pickView() {
  if (W.stage === 'sort') {
    const [k, n] = W.q[W.i], done = W.q.slice(0, W.i).filter(q => q[0] === k), d = IDEA[k];
    return {
      deck: `<div class="sc-pmi"><div class="sc-idea"><em>방안 ${W.m.indexOf(k) + 1}/3${W.own ? '' : ' (예시)'}</em><span>${mini(k + 'g')}</span><b>${d.name}</b><small>${k} ${TECH[k][0]}</small></div><div class="sc-rows"><p class="sc-line" data-n="${W.i}">“${d.pmi[n]}”</p>${PMI.map((p, i) => `<div class="p${i}"><b>${p[0]}</b><span>${done.some(q => q[1] === i) ? d.pmi[i] : `<i>${p[1]}</i>`}</span></div>`).join('')}</div></div>`,
      ctl: `<p class="bio-l">이 말은 어디에 넣을까요?</p><div class="sc-keys one">${PMI.map((p, i) => `<button data-p="${i + 1}"><i>${p[0]}</i><b>${p[1]}</b><small>${p[2]}</small></button>`).join('')}</div>`, run: ''
    };
  }
  if (W.stage === 'choose') return {
    deck: `<div class="sc-cho"><div class="sc-guest"><span>${person(false, W.rule)}</span><p><em>손님</em>${RULE[W.rule][1]}</p></div><div class="sc-tri">${W.m.map(k => `<div><span>${mini(k + 'g')}</span><b>${IDEA[k].name}</b>${RULE.map((r, i) => `<p><small>${r[0]}</small><u>${'●'.repeat(IDEA[k].sc[i])}<s>${'●'.repeat(5 - IDEA[k].sc[i])}</s></u></p>`).join('')}</div>`).join('')}</div></div>`,
    ctl: `<p class="bio-l">이 손님에게 어떤 방안이 가장 알맞을까요?</p><div class="bio-tech sc-opt">${W.m.map(k => `<button data-k="${k}"><b>${IDEA[k].name}</b></button>`).join('')}</div>`, run: ''
  };
  const k = W.choice, d = IDEA[k];
  return {
    deck: `<div class="sc-card"><small>발명 카드</small><h3 id="cardName">${esc(W.stage === 'done' ? title() : IDEA[k].name)}</h3><div><span>${mini(k + 'g')}</span><dl><dt>문제</dt><dd>물병이 책상에서 굴러떨어진다</dd><dt>방법</dt><dd>${k} ${TECH[k][0]}: ${d.g[0]}</dd><dt>고른 까닭</dt><dd>세 방안 가운데 ‘${RULE[W.rule][0]}’ 점수가 가장 높다</dd><dt>장점</dt><dd>${d.pmi[0]}</dd></dl></div></div>`,
    ctl: W.stage === 'name' ? `<label class="sc-name">발명 이름<input id="nm" maxlength="12" placeholder="${d.name}" autocomplete="off"></label>` : '', run: W.stage === 'name' ? '카드 완성하기' : '↻ 다시 하기'
  };
}

page.start();
