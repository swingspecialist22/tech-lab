/* 기술 실습실 · 발명 › 줄 없는 줄넘기 만들기 (화면)
   ① 불편 찾기 ② 조립하기 ③ 돌려 보고 고치기 ④ 평가하기. 내용 data.js, 그림 art.js, 미션 틀 construct/page.js, 모양은 .pt- .sc- .jr-
   저장: star(게임마다 가장 많이 받은 별), look(④에서 고른 색) */
import { $, makePage } from '../construct/page.js';
import { ROOMS, ASK, PART, SET, SAFE, pull, BALL, GUEST, flaw, FLAW, RATE, COLOR } from './data.js';
import { room, plan, bit, thread, tool, scene, pose, LAST, pair } from './art.js';

const MISSIONS = [
  { key: 'find', name: '① 불편 찾기', text: '불편해 보이는 곳 네 군데를 찾아 누르고, 누가 언제 왜 불편한지 적으세요.', learn: ['물건을 고치기 전에 <b>누가, 언제, 왜</b> 불편한지부터 확인해요.', '“그냥 불편하다”라고만 쓰면 무엇을 고칠지 알 수 없어요.', '문제를 확인하는 것이 문제 해결의 <b>첫 단계</b>예요.'] },
  { key: 'build', name: '② 조립하기', text: '줄에 안 걸리게 줄을 짧게 자르고 끝에 공을 달았어요. 제작도를 보고 만드세요.', learn: ['만들 때 보는 자세한 그림을 <b>제작도</b>라고 해요. 부품의 번호와 개수도 적혀 있어요.', '<b>와셔</b>는 매듭이 공 구멍으로 빠지지 않게 막아 줘요.', '날카로운 도구를 쓸 때는 <b>장갑</b>을 끼고 둘레를 살펴요.'] },
  { key: 'tune', name: '③ 돌려 보고 고치기', text: '손님이 가져온 시제품을 돌려 보고, 안 되는 곳을 고치세요.', learn: ['시험해 보려고 먼저 만든 것을 <b>시제품</b>이라고 해요.', '만들고, 시험하고, 고치기를 되풀이하면 점점 좋아져요.', '알맞은 제품은 <b>쓰는 사람</b>에 따라 달라요.'] },
  { key: 'rate', name: '④ 평가하기', text: '써 본 친구들의 말을 평가 항목에 나누고, 아쉬운 두 가지를 고치세요.', learn: ['다 만든 뒤에는 <b>창의성, 기능성, 실용성, 경제성, 심미성</b>을 살펴봐요.', '아쉬운 점은 <b>더 좋은 제품</b>을 만드는 실마리가 돼요.', '고친 다음에는 다시 써 보고 또 평가해요.'] }
];
const RANK = [[0, '🌱 새내기 제작자'], [4, '🔩 뚝딱 제작자'], [8, '🛠️ 솜씨 좋은 제작자'], [12, '🏆 발명 장인']], stars = n => '★'.repeat(n) + '☆'.repeat(3 - n), byMiss = m => (m ? (m < 4 ? 2 : 1) : 3);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const deck = $('deck'), ctl = $('ctl'), run = $('run'), SPOTS = Object.keys(ROOMS).filter(k => !ROOMS[k].fine), LENS = [10, 20, 30, 40, 50, 60, 70, 80, 90];
let store = null, F = null, B = null, G = null, V = null, S = null; // S: 화면 속 사람과 공 { v, mode, t0 }
const page = makePage({ prefix: 'rope', missions: MISSIONS, aspect: .86, single: w => (w > 560 ? .7 : 1.24), enter: start, reset: start, draw });
store = page.store;
const { say, solve } = page, tip = m => say('💡 ' + m), key = () => page.key(), now = () => performance.now() / 1000;
function start(k) {
  F = B = G = V = S = null;
  if (k === 'find') F = { order: shuffle(Object.keys(ROOMS)), at: '', opt: null, pick: {}, ok: false, got: [], miss: 0, done: false };
  if (k === 'build') B = { stage: 'count', n: { 1: 0, 2: 0, 3: 0, 4: 0 }, safe: shuffle([0, 1, 2]), a: [], fall: -1, shut: false, miss: 0 };
  if (k === 'tune') { G = { i: 0, n: 0, busy: false, ok: false, done: false, seen: {} }; guest(); }
  if (k === 'rate') { const bad = shuffle([1, 2, 3, 4]).slice(0, 2); V = { stage: 'sort', q: shuffle([0, 1, 2, 3, 4]), bad, i: 0, got: [], f: 0, opt: null, miss: 0, t: 0, c: 5 }; }
  rank(); view();
}
function award(k, n) { const s = store.get('star', {}); if (n > (s[k] || 0)) { s[k] = n; store.set('star', s); } rank(true); }
function rank(pop) {
  const s = store.get('star', {}), sum = MISSIONS.reduce((t, m) => t + (s[m.key] || 0), 0), r = RANK.filter(([n]) => sum >= n).pop(), next = RANK.find(([n]) => n > sum), el = $('rank');
  el.innerHTML = `<b>${r[1]}</b><span class="st">${stars(s[key()] || 0)}</span><small>${next ? `별 ${sum}/12 · 승급까지 ${next[0] - sum}개` : '별 12/12'}</small>`;
  el.classList.remove('pop'); if (pop) { void el.offsetWidth; el.classList.add('pop'); }
}
const VIEW = { find: findView, build: buildView, tune: tuneView, rate: rateView }, seen = {};
function put(el, id, html) { if (seen[id] !== html) { seen[id] = html; el.innerHTML = html; } } // 같은 화면은 다시 그리지 않는다(움직임이 끊기지 않게)
function view() { const v = VIEW[key()](); deck.className = 'pt-deck jr-' + key(); put(deck, 'deck', v.deck); put(ctl, 'ctl', v.ctl); run.hidden = !v.run; run.disabled = !!v.off; run.textContent = v.run || ''; page.later(); }
function draw() { const el = S && deck.querySelector('.jr-sc'); if (el) pose(el, S.v, S.mode, S.mode ? now() - S.t0 : 0); }
const redo = () => { say(''); start(key()); };
run.addEventListener('click', () => ({ find: findRun, build: buildRun, tune: tuneRun, rate: rateRun }[key()]()));
const click = e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const [f, x, y] = b.dataset.do.split(' '); ACT[f](x, y); };
deck.addEventListener('click', click); ctl.addEventListener('click', click);
ctl.addEventListener('input', e => { if (G && e.target.id === 'len') set('L', LENS[+e.target.value]); });
const ACT = { room: goRoom, back: () => { F.at = ''; say(''); view(); }, pick: (k, i) => { F.pick[k] = +i; say(''); view(); }, cnt, safe, add, drop: () => { B.a.pop(); B.fall = -1; say(''); view(); }, ball: k => set('b', k), hole: n => set('o', +n), sort, fix, col: (k, i) => { V[k] = +i; view(); } };
const seg = (list, on, act) => `<span class="seg">${list.map(([v, t]) => `<button data-do="${act} ${v}"${v === on ? ' class="on"' : ''}${G.busy || G.ok ? ' disabled' : ''}>${t}</button>`).join('')}</span>`;

/* ---------- ① 불편 찾기 ---------- */
const line = p => `<b class="${p.who ? '' : 'q'}">${p.who || '누가?'}</b>은 <b class="${p.when ? '' : 'q'}">${p.when || '언제?'}</b> <b class="${p.why ? '' : 'q'}">${p.why || '왜?'}</b> 불편하다.`;
const full = k => { const r = ROOMS[k]; return line({ who: r.who[0], when: r.when[0], why: r.why[0] }); };
function goRoom(k) {
  if (F.got.includes(k) || F.done) return; if (ROOMS[k].fine) return tip(ROOMS[k].fine + ' 다른 곳을 살펴봐요.');
  F.at = k; F.pick = {}; F.ok = false; F.opt = ASK.map(() => shuffle([0, 1])); say(''); view();
}
function findRun() {
  if (F.done) return redo();
  if (F.ok) { F.at = ''; F.ok = false; say(''); if (F.got.length < SPOTS.length) return view(); F.done = true; view(); const n = byMiss(F.miss); solve(`불편 네 가지를 또렷하게 적었어요! 🎉 ${stars(n)}`, '누가 언제 왜 불편한지 네 가지를 정리했어요.'); return award('find', n); }
  const bad = ASK.filter(([k]) => F.pick[k]); if (bad.length) { F.miss++; return tip(`‘${bad[0][1]}’가 그림과 달라요. 그림을 다시 살펴봐요.`); }
  F.ok = true; F.got.push(F.at); view(); say('무엇이 문제인지 또렷해졌어요!', 'ok');
}
function findView() {
  if (F.done) return { deck: `<div class="jr-list"><p>우리 학교의 불편</p>${SPOTS.map(k => `<div class="${k === 'rope' ? 'hot' : ''}"><span>${room(k, 1)}</span><p>${full(k)}${k === 'rope' ? '<small>이 불편을 ②에서 해결해요</small>' : ''}</p></div>`).join('')}</div>`, ctl: '', run: '↻ 다시 하기' };
  if (!F.at) return { deck: `<div class="jr-map">${F.order.map(k => `<button data-do="room ${k}" class="${F.got.includes(k) ? 'ok' : ''}">${room(k, 1)}<b>${F.got.includes(k) ? '✓ ' : ''}${ROOMS[k].place}</b></button>`).join('')}</div>`, ctl: `<p class="bio-o">찾은 불편 <b>${F.got.length} / ${SPOTS.length}</b></p>`, run: '' };
  const r = ROOMS[F.at], p = {}; ASK.forEach(([k]) => { if (k in F.pick) p[k] = r[k][F.pick[k]]; });
  return {
    deck: `<div class="jr-note"><figure>${room(F.at)}</figure><p class="${F.ok ? 'ok' : ''}">${line(p)}</p></div>`,
    ctl: ASK.map(([k, t], n) => `<div class="jr-ask"><b>${t}</b>${F.opt[n].map(i => `<button data-do="pick ${k} ${i}" class="${F.pick[k] === i ? 'on' : ''}"${F.ok ? ' disabled' : ''}>${r[k][i]}</button>`).join('')}</div>`).join('') + (F.ok ? '' : '<button class="btn sm sc-back" data-do="back">◀ 학교 그림</button>'),
    run: F.ok ? (F.got.length < SPOTS.length ? '다른 곳 찾기 ▶' : '모아 보기 ▶') : Object.keys(F.pick).length === 3 ? '이렇게 적기' : ''
  };
}

/* ---------- ② 조립하기 ---------- */
function cnt(p, d) { B.n[p] = Math.min(9, Math.max(0, B.n[p] + +d)); say(''); view(); }
function safe(i) { if (B.stage !== 'safe') return; if (+i) { B.miss++; return tip(SAFE[i][1] + ' 다른 방법을 골라요.'); } B.stage = 'thread'; view(); say('안전하게 구멍을 뚫었어요! 이제 줄에 꿰어요.', 'ok'); }
function add(p) { if (B.shut) return; if (B.a.length > 6) return tip('부품이 너무 많아요. ‘하나 빼기’로 빼 봐요.'); B.fall = -1; B.a.push(+p); say(''); view(); }
function buildRun() {
  if (B.shut) return redo();
  if (B.stage === 'count') {
    const no = Object.keys(SET).filter(p => B.n[p] !== SET[p]);
    if (!no.length) { B.stage = 'safe'; view(); return say('부품을 모두 챙겼어요!', 'ok'); }
    B.miss++; if (Object.keys(SET).every(p => B.n[p] * 2 === SET[p])) return tip('한 개만 만들 만큼이에요. 두 손에 하나씩 들어야 해요.');
    return tip(`‘${PART[no[0]]}’ 개수가 달라요. 제작도에서 ${no[0]}번을 세어 봐요.`);
  }
  const bad = pull(B.a); B.fall = -1;
  if (bad) { B.miss++; B.fall = bad[1]; seen.deck = ''; view(); return tip(bad[0]); }
  B.shut = true; view(); const n = byMiss(B.miss); solve(`당겨도 끄떡없어요! 🎉 ${stars(n)}`, '제작도의 차례대로 부품을 꿰어 완성했어요.'); award('build', n);
}
function buildView() {
  const paper = q => `<div class="jr-plan">${plan()}${q ? `<p>${Object.keys(PART).map(p => `<span><b>${p}</b> ${PART[p]}</span>`).join('')}</p>` : `<table><tr><th>품번</th><th>품명</th><th>수량</th></tr>${Object.keys(PART).map(p => `<tr><td>${p}</td><td>${PART[p]}</td><td>${B.n[p] || '?'}</td></tr>`).join('')}</table>`}</div>`;
  if (B.stage === 'count') return {
    deck: `<div class="jr-paper"><p class="jr-t"><b>제작도</b> 줄 없는 줄넘기 한 개</p>${paper()}</div>`,
    ctl: `<p class="bio-l">두 손에 하나씩, 두 개를 만들려면 몇 개씩 필요할까요?</p>${Object.keys(PART).map(p => `<div class="jr-cnt"><span>${bit(+p)}</span><b>${p} ${PART[p]}</b><button class="btn sm" data-do="cnt ${p} -1" aria-label="${PART[p]} 줄이기">−</button><output>${B.n[p]}</output><button class="btn sm" data-do="cnt ${p} 1" aria-label="${PART[p]} 늘리기">+</button></div>`).join('')}`, run: '부품 챙기기'
  };
  if (B.stage === 'safe') return {
    deck: `<div class="jr-paper mid"><p class="jr-t"><b>공에 구멍 뚫기</b> 줄이 지나갈 구멍이에요</p><figure>${tool()}</figure></div>`,
    ctl: `<p class="bio-l">어떻게 뚫어야 안전할까요?</p><div class="bio-tech sc-opt one">${B.safe.map(i => `<button data-do="safe ${i}"><b>${SAFE[i][0]}</b></button>`).join('')}</div>`, run: ''
  };
  return {
    deck: `<div class="jr-paper th">${paper(1)}<div class="jr-line${B.shut ? ' ok' : ''}"><small>${B.shut ? '완성!' : B.a.length ? '' : '매듭 옆부터 차례로 꿰어요'}</small>${thread(B.a, B.fall, B.shut)}</div></div>`,
    ctl: B.shut ? '' : `<p class="bio-l">제작도의 왼쪽부터 차례로 꿰어요</p><div class="jr-bits">${shuffleOnce().map(p => `<button data-do="add ${p}"><span>${bit(p)}</span><b>${PART[p]}</b></button>`).join('')}</div>${B.a.length ? '<button class="btn sm sc-back" data-do="drop">↩ 하나 빼기</button>' : ''}`,
    run: B.shut ? '↻ 다시 하기' : B.a.length > 1 ? '매듭 묶고 당겨 보기' : ''
  };
}
function shuffleOnce() { return B.mix || (B.mix = shuffle([1, 2, 3, 4])); }

/* ---------- ③ 돌려 보고 고치기 ---------- */
function guest() { const g = GUEST[G.i]; G.ok = false; G.busy = false; G.seen = {}; S = { v: { h: g.h, L: g.L, b: g.b, o: g.o, t: '#fde047' }, mode: '', t0: 0 }; }
function set(k, x) { // 줄 길이는 숫자만 바꾼다(막대를 새로 그리면 끌던 손을 놓치게 된다)
  if (G.busy || G.ok) return; S.v[k] = x; S.mode = ''; say('');
  if (k === 'L') { ctl.querySelector('.jr-knob output').textContent = x + ' cm'; seen.ctl = ''; } else view();
}
function tuneRun() {
  if (G.busy) return; if (G.done) return redo();
  if (G.ok) { G.i++; guest(); say(''); return view(); }
  const g = GUEST[G.i], me = G, f = flaw(g, S.v); G.busy = true; G.n++; S.mode = f || 'ok'; S.t0 = now(); say(''); view();
  setTimeout(() => {
    if (G !== me || !G.busy) return; G.busy = false;
    if (f) { const again = G.seen[f]; G.seen[f] = 1; view(); return tip(FLAW[f][0] + (again ? ' ' + FLAW[f][1] : '')); }
    G.ok = true; G.done = G.i + 1 === GUEST.length; view(); if (!G.done) return say('잘 돌아가요! 손님이 만족했어요.', 'ok');
    const n = G.n < 11 ? 3 : G.n < 16 ? 2 : 1; solve(`시제품 세 개를 모두 고쳤어요! 🎉 ${stars(n)}`, `${G.n}번 돌려 보며 손님 세 명에게 맞췄어요.`); award('tune', n);
  }, f ? LAST * 1000 : 1800);
}
function tuneView() {
  const g = GUEST[G.i], v = S.v, off = G.busy || G.ok;
  return {
    deck: `<div class="jr-stage"><!--${G.i}-->${scene({ i: G.i, h: g.h })}</div><p class="jr-say"><em>${g.who} ${G.i + 1}/${GUEST.length}</em>${G.ok ? g.ok : g.say}</p>`,
    ctl: `<div class="jr-knob"><div><b>줄 길이</b><input type="range" id="len" min="0" max="${LENS.length - 1}" value="${LENS.indexOf(v.L)}" aria-label="줄 길이"${off ? ' disabled' : ''}><output>${v.L} cm</output></div><div><b>공</b>${seg(Object.entries(BALL).map(([k, t]) => [k, t.replace(' 공', '')]), v.b, 'ball')}</div><div><b>덮개 구멍</b>${seg([[0, '꼭 맞게'], [1, '조금 크게']], v.o, 'hole')}</div></div>`,
    run: G.done ? '↻ 다시 하기' : G.ok ? '다음 손님 ▶' : G.busy ? '돌리는 중…' : '▶ 돌려 보기', off: G.busy
  };
}

/* ---------- ④ 평가하기 ---------- */
const isBad = i => V.bad.includes(i);
function sort(i) {
  if (V.stage !== 'sort') return; const q = V.q[V.i]; if (+i !== q) { V.miss++; return tip(`‘${RATE[i].n}’은 ‘${RATE[i].q}’를 보는 항목이에요. 다른 항목을 골라 봐요.`); }
  say(''); V.got.push(q); if (++V.i === V.q.length) { V.stage = 'fix'; V.bad.sort(); V.opt = shuffle([0, 1]); } view();
}
function fix(i) {
  if (V.stage !== 'fix') return; const d = RATE[V.bad[V.f]].fix; if (+i) { V.miss++; return tip(d[2]); }
  V.f++; V.opt = shuffle([0, 1]); if (V.f === V.bad.length) V.stage = 'paint'; view(); say(V.stage === 'paint' ? '두 가지를 모두 고쳤어요! 색을 골라 마무리해요.' : '좋은 방법이에요!', 'ok');
}
function rateRun() {
  if (V.stage === 'done') return redo(); if (V.stage !== 'paint') return; V.stage = 'done'; say(''); store.set('look', [V.t, V.c]);
  S = { v: { h: GUEST[0].h, L: 50, b: 'sponge', o: 1, t: COLOR[V.t][1], c: COLOR[V.c][1] }, mode: 'ok', t0: now() }; view();
  const n = byMiss(V.miss); solve(`내 줄 없는 줄넘기를 완성했어요! 🎉 ${stars(n)}`, `${V.bad.map(i => RATE[i].n).join('과 ')}을 고쳤어요.`); award('rate', n);
}
function rateView() {
  const did = V.stage === 'done' ? V.bad : V.bad.slice(0, V.f), art = pair(COLOR[V.t][1], COLOR[V.c][1], { ring: did.includes(2), deco: did.includes(4), twin: did.includes(1) });
  if (V.stage === 'done') return { deck: `<div class="jr-stage">${scene({ i: 0, h: GUEST[0].h })}</div><p class="jr-say"><em>친구</em>${GUEST[0].ok}</p><figure class="jr-mine">${art}</figure>`, ctl: '', run: '↻ 다시 하기' };
  if (V.stage === 'sort') {
    const q = V.q[V.i], b = isBad(q);
    return {
      deck: `<div class="jr-tab"><p class="jr-talk ${b ? 'bad' : 'good'}" data-n="${V.i}"><i>${b ? '😟' : '😊'}</i><span><em>써 본 친구 ${V.i + 1}/${V.q.length}</em>${b ? RATE[q].bad : RATE[q].good}</span></p>${RATE.map((r, i) => { const g = V.got.includes(i); return `<div class="${g ? (isBad(i) ? 'bad' : 'good') : ''}"><b>${r.n}</b><span>${g ? (isBad(i) ? r.bad : r.good) : ''}</span><i>${g ? (isBad(i) ? '😟' : '😊') : ''}</i></div>`; }).join('')}</div>`,
      ctl: `<p class="bio-l">어떤 항목에 대한 말일까요?</p><div class="sc-keys one jr-keys">${RATE.map((r, i) => `<button data-do="sort ${i}"${V.got.includes(i) ? ' disabled' : ''}><i>${r.i}</i><b>${r.n}</b><small>${r.q}</small></button>`).join('')}</div>`, run: ''
    };
  }
  if (V.stage === 'fix') {
    const r = RATE[V.bad[V.f]];
    return { deck: `<div class="jr-show"><p class="jr-talk bad" data-n="f${V.f}"><i>😟</i><span><em>${r.n} · 아쉬운 점 ${V.f + 1}/${V.bad.length}</em>${r.bad}</span></p><figure>${art}</figure></div>`, ctl: `<p class="bio-l">어떻게 고칠까요?</p><div class="bio-tech sc-opt one">${V.opt.map(i => `<button data-do="fix ${i}"><b>${r.fix[i]}</b></button>`).join('')}</div>`, run: '' };
  }
  const dots = (k, t) => `<p class="bio-l">${t}</p><div class="jr-dots">${COLOR.map(([n, c], i) => `<button data-do="col ${k} ${i}" style="background:${c}" class="${V[k] === i ? 'on' : ''}" aria-label="${t} ${n}"></button>`).join('')}</div>`;
  return { deck: `<div class="jr-show"><ul>${V.bad.map(i => `<li><b>${RATE[i].n}</b>${RATE[i].fix[0]}</li>`).join('')}</ul><figure>${art}</figure></div>`, ctl: dots('t', '손잡이 색') + dots('c', '공 색'), run: '완성하기' };
}

page.start();
