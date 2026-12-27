/* 기술 실습실 · 발명 › 특허 받기 (화면)
   ① 심사관 되기(exam.js) ② 먼저 찾아보기(search.js) ③ 설명서 만들기(doc.js) ④ 등록까지 가기(path.js), 미션 틀은 construct/page.js
   왼쪽은 책상(#deck), 오른쪽은 고르는 단추(#ctl). 저장: star(게임마다 가장 많이 받은 별). 별을 모으면 등급이 오른다 */
import { $, makePage } from '../construct/page.js';
import { STAMP, COUNT, NEED, deal, shuffle } from './exam.js';
import { ROUNDS, makeSearch, find } from './search.js';
import { DOC, answer, wrong, sheet } from './doc.js';
import { DO, date, newGame, act } from './path.js';

const MISSIONS = [
  { key: 'exam', name: '① 심사관 되기', text: `심사관이 되어 찾은 자료를 읽고 알맞은 도장을 찍으세요. ${COUNT}건 중 ${NEED}건을 맞히면 완수예요.`, learn: ['<b>산업상 이용 가능성</b>: 실제로 만들거나 쓸 수 있어야 해요.', '<b>신규성</b>: 내기 전에 이미 알려져 있으면 안 돼요. 다른 나라에서 알려진 것도, 내가 먼저 알린 것도 마찬가지예요.', '<b>진보성</b>: 있던 것을 합치거나 재료, 크기만 바꾼 것처럼 쉽게 떠올릴 수 있으면 안 돼요.'] },
  { key: 'search', name: '② 먼저 찾아보기', text: '낱말 두 개로 비슷한 발명을 찾아, 내 발명에서 정말 새로운 점 하나를 가려내세요.', learn: ['출원하기 전에 비슷한 발명이 있는지 찾는 것을 <b>선행 기술 조사</b>라고 해요.', '같은 물건도 <b>다른 말</b>로 적혀 있을 수 있어요. 가방은 배낭으로도 찾아봐요.', '정말 새로운 점을 알아야 특허를 받을 수 있는지 알 수 있어요.'] },
  { key: 'doc', name: '③ 설명서 만들기', text: '도면에 부호를 붙이고, 다른 사람도 똑같이 만들 수 있게 설명서를 쓰세요.', learn: ['발명은 <b>도면</b>과 <b>발명 설명서</b>로 나타내요.', '도면에는 긴 글 대신 <b>부호</b>를 넣고, 부호의 뜻은 따로 적어요.', '설명서는 다른 사람이 읽고 <b>똑같이 만들 수 있게</b> 써야 해요.'] },
  { key: 'path', name: '④ 등록까지 가기', text: '우산 발명으로 특허를 받으세요. 할 일은 언제나 직접 골라요.', learn: ['같은 발명이면 <b>먼저 출원한 사람</b>이 특허를 받아요.', '심사는 저절로 시작되지 않아요. <b>3년 안에 심사해 달라고 신청</b>해야 해요. 이것을 심사 청구라고 해요.', '출원하고 1년 6개월이 지나면 발명 내용이 모두에게 공개돼요.', '<b>등록료</b>를 내야 특허권이 생기고, 출원한 날부터 20년까지 지켜져요.'] }
];
const RANK = [[0, '💡 새내기 발명가'], [4, '🔧 발명가'], [8, '📐 특허 박사'], [12, '🏆 발명왕']], stars = n => '★'.repeat(n) + '☆'.repeat(3 - n), byMiss = m => (m ? (m < 3 ? 2 : 1) : 3);
const deck = $('deck'), ctl = $('ctl'), run = $('run');
let store = null, E = null, S = null, C = null, G = null;
const page = makePage({ prefix: 'patent', missions: MISSIONS, aspect: .86, single: w => (w > 560 ? .84 : 1.22), enter: start, reset: start, draw() { /* 그릴 것 없음 */ } });
store = page.store;
const { say, solve } = page, tip = m => say('💡 ' + m), key = () => page.key();
function start(k) {
  E = S = C = G = null; if (k === 'exam') E = { stage: 'idle', i: 0, ok: 0, miss: [] }; if (k === 'search') round(0, 0); if (k === 'doc') paper(0, 0); if (k === 'path') G = newGame();
  rank(); view();
}
function award(k, n) { const s = store.get('star', {}); if (n > (s[k] || 0)) { s[k] = n; store.set('star', s); } rank(true); }
function rank(pop) {
  const s = store.get('star', {}), sum = MISSIONS.reduce((t, m) => t + (s[m.key] || 0), 0), r = RANK.filter(([n]) => sum >= n).pop(), next = RANK.find(([n]) => n > sum), el = $('rank');
  el.innerHTML = `<b>${r[1]}</b><span class="st">${stars(s[key()] || 0)}</span><small>${next ? `별 ${sum}/12 · 승급까지 ${next[0] - sum}개` : '별 12/12'}</small>`;
  el.classList.remove('pop'); if (pop) { void el.offsetWidth; el.classList.add('pop'); }
}
const VIEW = { exam: examView, search: searchView, doc: docView, path: pathView };
function view() { const v = VIEW[key()](); deck.className = 'pt-deck ' + key(); if (deck.innerHTML !== v.deck) deck.innerHTML = v.deck; if (ctl.innerHTML !== v.ctl) ctl.innerHTML = v.ctl; run.hidden = !v.run; run.textContent = v.run || ''; page.later(); }
run.addEventListener('click', () => { const k = key(); if (k === 'exam') examNext(); if (k === 'search') round(S.r + 1 < ROUNDS && S.done ? S.r + 1 : 0, S.r + 1 < ROUNDS ? S.miss : 0, true); if (k === 'doc') docRun(); if (k === 'path') { say(''); G = newGame(); view(); } });
const choice = (id, a, b, cls = '', off = false) => `<button data-c="${id}"${cls ? ` class="${cls}"` : ''}${off ? ' disabled' : ''}><b>${a}</b>${b ? `<small>${b}</small>` : ''}</button>`;
const click = (el, f) => el.addEventListener('click', e => { const b = e.target.closest('button, [data-tag]'); if (b && !b.disabled) f(b.dataset); });
click(ctl, d => { const k = key(); if (k === 'exam') stamp(d.c); if (k === 'search') { if (d.has) has(+d.has); if (d.fresh) fresh(+d.fresh); } if (k === 'doc') { if (d.no) { C.sel = +d.no; say(''); view(); } if (d.line) { C.pick[+d.line] = d.v; say(''); view(); } } if (k === 'path') todo(d.c); });
click(deck, d => { const k = key(); if (k === 'exam') { if ('begin' in d) examNext(); if ('open' in d) { E.open = true; say(''); view(); } } if (k === 'search') { if (d.w) word(d.w); if (d.doc) { S.doc = +d.doc; say(''); view(); } } if (k === 'doc' && d.tag) label(+d.tag); });

/* ---------- ① 심사관 되기 ---------- */
function examNext() { say(''); if (E.stage === 'idle' || E.stage === 'end') E = { stage: 'read', d: deal(), i: 0, ok: 0, miss: [], open: false }; else if (++E.i < COUNT) { E.stage = 'read'; E.open = false; E.my = null; } else examEnd(); view(); }
function stamp(id) {
  if (E.stage !== 'read') return; if (!E.open) return tip('찾은 자료부터 열어서 읽어 봐요.');
  const c = E.d[E.i]; E.my = id; E.stage = 'show'; if (id === c.a) E.ok++; else E.miss.push(c); say(''); view();
}
function examEnd() {
  E.stage = 'end'; if (E.ok < NEED) return tip(`${NEED}건을 맞히면 완수예요. 놓친 발명을 보고 다시 해 봐요.`);
  const n = E.ok === COUNT ? 3 : E.ok > NEED ? 2 : 1; solve(`심사를 잘 마쳤어요! 🎉 ${stars(n)}`, `${COUNT}건 중 ${E.ok}건을 맞혔어요.`); award('exam', n);
}
function examView() {
  if (E.stage === 'idle') return { deck: `<div class="pt-mid"><i>🗂️</i><p>오늘 심사할 발명 ${COUNT}건이 도착했어요.</p><button class="btn primary" data-begin>▶ 심사 시작</button></div>`, ctl: `<div class="bio-tech">${STAMP.map(s => choice(s.id, s.name, s.text, '', true)).join('')}</div>`, run: '' };
  if (E.stage === 'end') return { deck: `<div class="pt-mid"><i>${E.ok >= NEED ? '🏅' : '📋'}</i><p>${COUNT}건 중 ${E.ok}건을 맞혔어요.</p>${E.miss.length ? `<ul>${E.miss.map(c => `<li>${c.e} <b>${c.n}</b> ${STAMP.find(s => s.id === c.a).name}</li>`).join('')}</ul>` : ''}</div>`, ctl: '', run: '↻ 다시 하기' };
  const c = E.d[E.i], show = E.stage === 'show', good = show && E.my === c.a, s = STAMP.find(x => x.id === c.a);
  return {
    deck: `<div class="pt-desk${show ? '' : E.open ? ' n2' : ' n1'}"><article class="pt-app"><em>특허 출원서 ${E.i + 1} / ${COUNT}</em><i>${c.e}</i><h3>${c.n}</h3><p>${c.t}</p>${show ? `<span class="pt-seal ${c.a === 'ok' ? 'ok' : ''}">${c.a === 'ok' ? '등록' : '거절'}</span>` : ''}</article>
      ${E.open ? `<div class="pt-docs"><em>출원하기 전에 있던 자료</em>${c.d.map(d => `<div class="pt-doc"><b>${d[0]}</b><p>${d[1]}</p></div>`).join('')}</div>` : `<button class="pt-drawer" data-open><i>🗄️</i><b>찾은 자료 ${c.d.length}건</b><small>눌러서 열기</small></button>`}</div>
      ${show ? `<p class="pt-say ${good ? 'good' : 'bad'}"><b>${good ? '맞았어요!' : `정답은 ‘${s.name}’`}</b> ${c.w}</p>` : ''}`,
    ctl: `<div class="bio-tech">${STAMP.map(x => choice(x.id, x.name, x.text, show ? (x.id === c.a ? 'right' : x.id === E.my ? 'no' : '') : '', show)).join('')}</div>`,
    run: show ? (E.i + 1 < COUNT ? '다음 발명 ▶' : '결과 보기 ▶') : ''
  };
}

/* ---------- ② 먼저 찾아보기 ---------- */
function round(r, miss, keep) { S = { r, miss, q: makeSearch(r), w: [], doc: 0, proof: {}, n: 0, tried: {}, done: false }; if (keep) { say(''); view(); } }
function word(w) {
  if (S.done) return; const i = S.w.indexOf(w); if (i >= 0) S.w.splice(i, 1); else { if (S.w.length === 2) S.w.shift(); S.w.push(w); }
  S.doc = 0; const k = S.w.slice().sort().join(); if (S.w.length === 2 && !S.tried[k]) { S.tried[k] = 1; S.n++; } say(''); view();
}
function has(i) {
  if (S.done) return; const d = S.q.docs.find(x => x.id === S.doc); if (!d) return tip('왼쪽에서 찾은 자료를 하나 눌러 고른 다음 눌러요.');
  if (d.f !== i) { S.miss++; return tip(`‘${d.name}’에는 이 점이 들어 있지 않아요. 자료를 다시 읽어 봐요.`); }
  S.proof[i] = d; S.doc = 0; say(`‘${d.name}’에 이미 있던 점이네요.`, 'ok'); view();
}
function fresh(i) {
  if (S.done) return; const left = S.q.f.map((f, k) => k).filter(k => !S.proof[k]);
  if (left.length > 1) { S.miss++; return tip('다른 점들이 이미 있는지 더 찾아봐요. 컵은 통, 가방은 배낭처럼 다른 말로도 찾아봐요.'); }
  S.done = true; view(); if (S.r + 1 < ROUNDS) return say('정말 새로운 점을 찾았어요! 다음 발명으로 가요.', 'ok');
  const n = byMiss(S.miss); solve(`새로운 점을 모두 가려냈어요! 🎉 ${stars(n)}`, S.miss ? `${S.miss}번 잘못 짚었지만 끝까지 찾아냈어요.` : '한 번도 잘못 짚지 않았어요.'); award('search', n);
}
function searchView() {
  const q = S.q, r = find(q, S.w), one = S.w.length === 1;
  const list = !S.w.length ? '<p class="pt-none">낱말 두 개를 눌러 찾아보세요.</p>' : one ? `<p class="pt-none"><b>${q.many[S.w[0]]}건</b><br>너무 많아서 다 읽을 수 없어요. 낱말을 하나 더 눌러요.</p>` : !r.length ? '<p class="pt-none"><b>0건</b><br>찾은 자료가 없어요. 다른 낱말로 찾아봐요.</p>'
    : r.map(d => `<button class="pt-doc${S.doc === d.id ? ' on' : ''}" data-doc="${d.id}"><b>📄 ${d.name}</b><p>${d.text}</p></button>`).join('');
  return {
    deck: `<div class="pt-find"><em>특허 자료 찾기 <span>${S.n}번 찾음</span></em><div class="pt-words">${q.words.map(w => `<button data-w="${w}"${S.w.includes(w) ? ' class="on"' : ''}>${w}</button>`).join('')}</div><div class="pt-list">${list}</div></div>`,
    ctl: `<p class="bio-o"><b class="n">발명 ${S.r + 1}/${ROUNDS}</b> ${q.e} ${q.name}</p><div class="pt-feat">${q.f.map((t, i) => { const p = S.proof[i], win = S.done && i === q.fresh; return `<div class="${p ? 'old' : win ? 'win' : ''}"><p>${t}</p>${p ? `<small title="${p.name}">이미 있음</small>` : win ? '<small>✨ 새로운 점</small>' : `<span><button class="btn sm" data-has="${i}">이 자료에 있어요</button><button class="btn sm" data-fresh="${i}">새로워요</button></span>`}</div>`; }).join('')}</div>`,
    run: S.done ? (S.r + 1 < ROUNDS ? '다음 발명 ▶' : '↻ 다시 하기') : ''
  };
}

/* ---------- ③ 설명서 만들기 ---------- */
function paper(r, miss, keep) { const D = DOC[r]; C = { r, miss, stage: 'draw', put: D.part.map(() => false), sel: null, order: shuffle(D.part.map((p, i) => i)), pick: D.line.map(() => ''), opt: D.line.map(l => shuffle(l.o)), made: null }; if (keep) { say(''); view(); } }
const ga = w => ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? '이' : '가');
function label(i) {
  if (C.stage !== 'draw' || C.put[i]) return; if (C.sel == null) return tip('오른쪽에서 부호를 먼저 골라요.');
  const P = DOC[C.r].part; if (C.sel !== i) { C.miss++; C.bad = i; view(); C.bad = null; return tip(`그곳은 ${P[C.sel][1]}${ga(P[C.sel][1])} 아니에요.`); }
  C.put[i] = true; C.sel = null; say(C.put.every(Boolean) ? '도면이 완성됐어요! 이제 설명서를 써요.' : '', 'ok'); view();
}
function docRun() {
  const D = DOC[C.r], more = C.r + 1 < DOC.length; say('');
  if (C.stage === 'draw') { C.stage = 'write'; return view(); }
  if (C.done) return more ? paper(C.r + 1, C.miss, true) : paper(0, 0, true);
  if (C.pick.includes('')) return tip('빈칸을 모두 채워요.');
  C.made = C.pick.slice(); const w = wrong(D, C.pick); C.done = !w; view();
  if (w) { C.miss++; return tip(w.no + ' 설명을 고쳐 봐요.'); }
  if (more) return say('설명서만 보고도 똑같이 만들었어요! 다음 발명으로 가요.', 'ok');
  const n = byMiss(C.miss); solve(`설명서를 모두 잘 썼어요! 🎉 ${stars(n)}`, C.miss ? `${C.miss}번 고쳐서 알맞은 설명서를 만들었어요.` : '한 번도 고치지 않고 해냈어요.'); award('doc', n);
}
function docView() {
  const D = DOC[C.r], head = `<p class="bio-o"><b class="n">발명 ${C.r + 1}/${DOC.length}</b> ${D.e} ${D.name}</p>`;
  if (C.stage === 'draw') return { deck: `<svg class="pt-sheet" viewBox="0 0 700 504" aria-label="${D.name} 도면">${sheet(C.r, C.put, C.sel, C.bad)}</svg>`, ctl: `${head}<p class="bio-l">부호를 고르고 도면의 물음표를 눌러요</p><div class="pt-nos">${C.order.map(i => `<button data-no="${i}" class="${C.put[i] ? 'ok' : C.sel === i ? 'on' : ''}"${C.put[i] ? ' disabled' : ''}><b>${D.part[i][0]}</b>${D.part[i][1]}</button>`).join('')}</div>`, run: C.put.every(Boolean) ? '설명서 쓰기 ▶' : '' };
  const side = (t, a, cls) => `<div class="pt-made ${cls}"><em>${t}</em>${a ? D.state.map((s, i) => `<figure><svg viewBox="0 0 160 140">${D.draw(a, !i)}</svg><figcaption>${s}</figcaption></figure>`).join('') : '<p>설명서를 다 쓰면<br>그대로 만들어 볼게요</p>'}</div>`;
  return {
    deck: `<div class="pt-cmp">${side('내 발명', answer(D), '')}${side('설명서대로 만든 것', C.made, C.made ? (C.done ? 'ok' : 'bad') : 'none')}</div>`,
    ctl: `${head}<p class="bio-l">왼쪽 그림을 보고 알맞은 말을 골라요</p><div class="pt-write">${D.line.map((l, i) => `<p>${l.a} <span>${C.opt[i].map(([v, t]) => `<button data-line="${i}" data-v="${v}"${C.pick[i] === v ? ' class="on"' : ''}${C.done ? ' disabled' : ''}>${t}</button>`).join('')}</span> <u>${l.b}</u></p>`).join('')}</div>`,
    run: C.done ? (C.r + 1 < DOC.length ? '다음 발명 ▶' : '↻ 다시 하기') : '설명서대로 만들기'
  };
}

/* ---------- ④ 등록까지 가기 ---------- */
function todo(id) {
  if (!id || G.stage === 'done' || G.stage === 'fail') return; say(''); act(G, id); view(); if (G.stage !== 'done') return;
  const n = byMiss(G.slips); solve(`특허권을 받았어요! 🎉 ${stars(n)}`, G.slips ? `헛걸음이 ${G.slips}번 있었지만 특허를 받았어요.` : '헛걸음 없이 한 번에 특허를 받았어요.'); award('path', n);
}
const SIGN = ['출원 준비', '출원', '심사', '등록'];
function pathView() {
  const end = G.stage === 'done' || G.stage === 'fail', at = { prep: 0, filed: G.req == null ? 1 : 2, note: 2, grant: 2, done: 3 }[G.stage] ?? (G.filed == null ? 0 : G.req == null ? 1 : 2), e = G.ev, near = Math.min(1, G.m / Math.max(1, G.rival + 1));
  const road = `<ol class="pt-road">${SIGN.map((s, i) => `<li class="${i < at || G.stage === 'done' ? 'ok' : i === at ? 'on' : ''}">${s}</li>`).join('')}</ol>`;
  const rival = G.filed == null ? `<div class="pt-rival"><span>🏭 옆 회사</span><b><i style="width:${near * 100}%"></i></b><span>출원</span></div>` : '';
  const paper = G.stage === 'done' ? `<div class="pt-cert"><small>특허증</small><h3>컵이 내려오는 우산</h3><p>출원 ${date(G.filed)}<br>등록 ${date(G.m)}</p><b>${date(G.filed).replace(/^\d+/, y => +y + 20)}까지 내 권리예요</b></div>` : `<div class="pt-ev${e.bad ? ' bad' : ''}"><i>${e.e}</i><p>${e.t}</p>${e.s ? `<small>${e.s}</small>` : ''}</div>`;
  return {
    deck: `<div class="pt-path"><div class="pt-day"><b>${date(G.m)}</b><span>${G.m ? `시작한 지 ${G.m >= 12 ? Math.floor(G.m / 12) + '년 ' : ''}${G.m % 12 ? G.m % 12 + '달' : ''}` : '오늘 시작'}</span></div>${road}${rival}${paper}<div class="pt-log">${G.log.map(([m, i, t]) => `<span>${i} ${t}<small>${m ? m + '달' : '첫날'}</small></span>`).join('')}</div></div>`,
    ctl: G.stage === 'note' ? `<p class="bio-l">심사관에게 어떻게 답할까요?</p><div class="bio-tech">${G.note.o.map(([k, t]) => choice(k, t)).join('')}</div>` : end ? '' : `<div class="pt-do">${G.acts.map(k => `<button data-c="${k}"><i>${DO[k][0]}</i><b>${DO[k][1]}</b>${DO[k][2] ? `<small>${DO[k][2]}</small>` : ''}</button>`).join('')}</div>`,
    run: end ? '↻ 다시 하기' : ''
  };
}

page.start();
