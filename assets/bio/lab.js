/* 기술 실습실 · 생명기술 › 생명공학 연구소 (화면)
   ① 핵이식(cell.js) ② 유전자 재조합 ③ 유전자 가위(gene.js) ④ 연구 의뢰(quest.js), 미션 틀은 construct/page.js
   말은 쉽게: 핵은 설계도, 유전자는 설계도 조각. 글자 암호(ATGC)나 어려운 용어는 쓰지 않는다.
   저장: star(게임마다 가장 많이 받은 별), best(④ 최고 점수). 별을 모으면 연구원 등급이 오른다 */
import { $, clamp, makePage } from '../construct/page.js';
import { guide, guideWhenFree, guiding } from '../guide.js';
import { W, H, DONOR, STEP, cloneGame, starOf, toneOf, drawCell, art } from './cell.js';
import { faceIcon } from './sheep.js';
import { SH, ORDERS, JOBS, PICK, icon, makeSplice, judge, spliceSvg, spliceDone, brewSvg, makeCrispr, hits, tileAt, crisprSvg, afterSvg, ART } from './gene.js';
import { TECH, LIMIT, COUNT, NEED, deal } from './quest.js';

const MISSIONS = [
  { key: 'clone', name: '① 핵이식', text: '핵에는 몸의 설계도가 들어 있어요. 검은 얼굴 양의 난자에서 흰 얼굴 새끼 양이 태어나게 하세요.', learn: ['새끼는 <b>핵(설계도)을 준 쪽</b>을 닮아요.', '우유가 많이 나오는 소처럼 <b>좋은 가축</b>을 늘리거나 사라져 가는 동물을 지키는 데 써요.', '1996년에 이 방법으로 <b>복제 양 돌리</b>가 태어났어요. 난자 <b>277개</b>로 해서 딱 <b>한 마리</b>였어요.'] },
  { key: 'recomb', name: '② 유전자 재조합', text: '필요한 설계도 조각을 잘라 대장균에 끼우세요. 조각의 양쪽과 고리 한 곳에 모두 있는 모양을 찾아요.', learn: ['<b>같은 가위</b>로 자르면 끝 모양이 맞아서 끼울 수 있어요.', '대장균은 금방 늘어나서 <b>작은 공장</b>처럼 물건을 많이 만들어요.', '당뇨병 약과 치즈 만드는 효소를 이 기술로 만들어요.'] },
  { key: 'crispr', name: '③ 유전자 가위', text: '바꾸고 싶은 설계도 한 줄만 자르세요. 다른 줄에는 없는 모양 세 개를 골라요.', learn: ['<b>길잡이</b>가 자를 곳을 찾고, 가위가 그곳을 잘라요.', '같은 모양이 다른 줄에도 있으면 <b>엉뚱한 곳</b>까지 잘려요.', '이 기술의 이름은 <b>크리스퍼 유전자 가위</b>예요.'] },
  { key: 'quest', name: '④ 연구 의뢰', text: `어떤 기술로 만들면 좋을지 고르세요. ${COUNT}개 중 ${NEED}개를 맞히면 완수예요.`, learn: ['만들려는 것에 따라 <b>알맞은 기술</b>이 달라요.', '사람을 복제하는 일은 <b>법으로 금지</b>되어 있어요.', '새 기술은 <b>안전한지, 해도 되는 일인지</b> 함께 따져야 해요.'] }
];
const RANK = [[0, '🥼 수습 연구원'], [4, '🔬 연구원'], [8, '🧬 선임 연구원'], [12, '🏆 연구소장']], stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const svg = $('board'), deck = $('deck'), run = $('run'), ctl = $('ctl'), cv = $('field'), g = cv.getContext('2d');
let store = null, S = null, K = null, E = null, held = false, off = { x: 0, y: 0 }; // held: 마우스로 바늘을 잡았는지
const seen = new Set(), touch = matchMedia('(pointer: coarse)'), work = $('work');
const G = cloneGame({
  step(s) { if (key() !== 'clone') return; $('phase').textContent = STEP[s]; view(); if (s === 'out') held = false; if (MINE.clone.includes(s)) teach(s); },
  dead() { tip('난자가 망가졌어요. 난자 안에서는 바늘을 아주 천천히 움직여요.'); },
  miss() { tip('초록 칸을 벗어나서 난자가 조금 상했어요. 다시 맞춰 봐요.'); },
  born(d, life) { if (d !== 'white') return tip('검은 얼굴 새끼 양이 태어났어요. 흰 얼굴 양이 태어나게 하려면 무엇을 바꿔야 할까요?'); const n = starOf(life); solve(`흰 얼굴 새끼 양이 태어났어요! 🎉 ${stars(n)}`, `난자 상태를 ${life}%로 지키며 흰 얼굴 양을 태어나게 했어요.`); award('clone', n); }
});

/* ---------- 틀 ---------- */
const page = makePage({
  prefix: 'bio', missions: MISSIONS, aspect: .72, single: w => (w > 560 ? .6 : .76),
  enter(k) { start(k); }, reset(k) { (MINE[k] || []).forEach(s => seen.delete(s)); start(k); }, draw
});
store = page.store;
const { say, solve } = page, tip = m => say('💡 ' + m), key = () => page.key();
function start(k) {
  G.stop(); G.donor = null; S = K = E = null; $('phase').textContent = '';
  if (k === 'recomb') splice(0, 0); if (k === 'crispr') crispr(0, 0); if (k === 'quest') E = { stage: 'idle', i: 0, score: 0, combo: 0, ok: 0, left: LIMIT };
  $('ask').hidden = k === 'quest'; held = false; work.classList.toggle('cell', k === 'clone'); work.classList.toggle('snip', k === 'crispr');
  svg.style.display = k === 'recomb' || k === 'crispr' ? 'block' : ''; deck.hidden = k !== 'quest'; cv.style.cursor = ''; rank(); view(); if (k === 'quest') card();
}
function award(k, n) { const s = store.get('star', {}); if (n > (s[k] || 0)) { s[k] = n; store.set('star', s); } rank(true); }
function rank(pop) {
  const s = store.get('star', {}), sum = MISSIONS.reduce((t, m) => t + (s[m.key] || 0), 0), r = RANK.filter(([n]) => sum >= n).pop(), next = RANK.find(([n]) => n > sum), el = $('rank');
  el.innerHTML = `<b>${r[1]}</b><span class="st">${stars(s[key()] || 0)}</span><small>${next ? `별 ${sum}/12 · 승급까지 ${next[0] - sum}개` : '별 12/12'}</small>`;
  el.classList.remove('pop'); if (pop) { void el.offsetWidth; el.classList.add('pop'); }
}
/* 오른쪽 조작 칸과 단추 */
const steps = (a, i) => `<ol class="bio-step">${a.map((t, k) => `<li class="${k < i ? 'ok' : k === i ? 'on' : ''}">${t}</li>`).join('')}</ol>`;
const order = (r, want) => `<p class="bio-o"><b class="n">의뢰 ${r + 1}/3</b> ${want}</p>`;
function view() {
  const k = key(); let h = '', b = '', off = false;
  if (k === 'clone') {
    const i = { out: 0, pull: 0, in: 1, pull2: 1, zap: 2, grow: 2, ready: 3, carry: 3, born: 4 }[G.step];
    h = `<p class="bio-l">누구의 핵을 넣을까요?</p><div class="seg" id="donor">${Object.entries(DONOR).map(([id, d]) => `<button data-d="${id}"${G.donor === id ? ' class="on"' : ''}${G.busy() ? ' disabled' : ''}>${faceIcon(id)}${d.name}</button>`).join('')}</div>${steps(['난자의 핵 빼기', '새 핵 넣기', '전기로 깨우기', '어미 양에게 옮기기'], i ?? -1)}`;
    b = G.step === 'zap' ? '⚡ 전기 주기' : G.busy() ? '진행 중' : G.step === 'pick' ? '▶ 시작' : '↻ 다시 하기'; off = G.busy() && G.step !== 'zap';
  }
  if (k === 'recomb') {
    const cut = S.stage === 'cut';
    h = order(S.r, ORDERS[S.r].want) + `<div class="bio-cut">${S.q.enz.map(z => `<button data-z="${z}"${S.sel === z ? ' class="on"' : ''}${cut ? '' : ' disabled'}>${icon(z)}${SH[z].name} 가위</button>`).join('')}</div>${S.stage === 'done' && S.r === 2 ? '' : steps(['조각 자르기', '고리에 끼우기', '공장에서 기르기', '제품 담기'], cut ? 0 : S.stage === 'move' ? (S.t < .7 ? 0 : 1) : S.stage === 'brew' ? (S.t < 2 ? 2 : 3) : 4)}`;
    b = cut ? '✂ 자르기' : S.stage === 'move' ? (S.t < .7 || S.cut.why ? '자르는 중' : '끼우는 중') : S.stage === 'brew' ? '만드는 중' : S.r < 2 ? '다음 의뢰 ▶' : '↻ 다시 하기'; off = !cut && S.stage !== 'done';
  }
  if (k === 'crispr') {
    const pick = K.stage === 'pick';
    h = order(K.r, JOBS[K.r].want) + steps(['자를 모양 고르기', '가위 보내기', '길러 보기', '비교하기'], pick ? 0 : { scan: 1, after: 2, done: 4 }[K.stage]);
    b = pick ? '✂ 가위 보내기' : K.stage === 'scan' ? '찾는 중' : K.stage === 'after' ? '기르는 중' : K.r < 2 ? '다음 의뢰 ▶' : '↻ 다시 하기'; off = K.stage === 'scan' || K.stage === 'after';
  }
  if (k === 'quest') {
    h = E.stage === 'end' && E.ok >= NEED ? `<p class="bio-l">놓친 의뢰</p><div class="bio-miss">${E.miss.length ? E.miss.map(([e, a]) => `<span>${e} ${TECH.find(t => t.id === a).name}</span>`).join('') : '하나도 없어요'}</div>`
      : `<div class="bio-tech">${TECH.map(t => `<button data-t="${t.id}"${E.stage === 'play' ? '' : ' disabled'}><b>${t.name}</b><small>${t.text}</small></button>`).join('')}</div>`;
    b = E.stage === 'idle' ? '▶ 의뢰 받기' : E.stage === 'end' ? '↻ 다시 하기' : '진행 중'; off = E.stage === 'play' || E.stage === 'show';
  }
  work.classList.toggle('zapping', k === 'clone' && G.step === 'zap'); if (ctl.innerHTML !== h) ctl.innerHTML = h; run.textContent = b; run.disabled = off;
}
run.addEventListener('click', () => {
  const k = key(); if (k === 'clone') { if (G.step === 'zap') return G.zap(); if (!G.donor) return tip('넣을 핵을 먼저 골라요.'); say(''); G.start(G.donor); return; }
  say(''); if (k === 'recomb') { if (S.stage === 'done') splice(S.r < 2 ? S.r + 1 : 0, S.r < 2 ? S.miss : 0); else doCut(); } if (k === 'crispr') { if (K.stage === 'done') crispr(K.r < 2 ? K.r + 1 : 0, K.r < 2 ? K.miss : 0); else send(); } if (k === 'quest') deal1();
});
ctl.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.d) { if (G.step !== 'pick') G.stop(); G.donor = d.d; say(''); $('phase').textContent = ''; view(); }
  if (d.z) { S.sel = d.z; S.cut = null; say(''); paint(); view(); } if (d.t) answer(d.t);
});

/* ---------- ①②③ 단계마다 안내 창 ----------
   방금 한 일과 이제 할 일을 한 번씩 보여 준다. 본 것은 다시 띄우지 않고 판의 ‘방법’ 단추로 연다(처음으로를 누르면 다시) */
const who = () => DONOR[G.donor || 'white'].name;
const TALK = {
  pick: () => ({ did: { tag: '핵이식이 뭐예요?', t: '난자의 설계도를 바꾸는 기술', p: '핵에는 몸의 설계도가 들어 있어요. 난자의 핵을 빼고 다른 양의 핵을 넣어요.', art: art('swap') }, next: { t: '누구의 핵을 넣을지 골라요', p: '흰 얼굴 새끼 양이 태어나야 해요. 골랐으면 시작을 눌러요.', art: art('choose') }, btn: '고르러 가기 ▶' }),
  out: () => ({ did: { t: '난자와 세포를 준비했어요!', p: `왼쪽은 검은 얼굴 양의 난자, 오른쪽은 ${who()}의 세포예요.`, art: art('ready', G.donor) }, next: { t: '1. 난자의 핵 빼기', p: '파란 핵에 바늘 끝을 대고 기다려요. <b>빨리 움직이면 난자 상태가 떨어지고 별이 줄어요.</b>', art: art('out', G.donor) } }),
  in: () => ({ did: { t: '난자의 핵을 뺐어요!', p: '이제 이 난자에는 설계도가 없어요.', art: art('empty', G.donor) }, next: { t: '2. 새 핵 넣기', p: `바늘에 ${who()}의 핵을 담았어요. 가운데 점선 원에 바늘 끝을 대고 기다려요.`, art: art('in', G.donor) } }),
  zap: () => ({ did: { t: '새 핵을 넣었어요!', p: `난자의 설계도가 ${who()}의 것으로 바뀌었어요.`, art: art('neo', G.donor) }, next: { t: '3. 전기로 깨우기', p: '전기를 주면 난자가 자라기 시작해요. 표시가 초록 칸에 올 때 전기 주기를 눌러요.', art: art('zap', G.donor) } }),
  ready: () => ({ did: { t: '난자가 깨어나 자랐어요!', p: '하나였던 세포가 16개로 늘었어요.', art: art('cells', G.donor) }, next: { t: '4. 어미 양에게 옮기기', p: '검은 얼굴 어미 양의 배 속에서 자라게 해요. 어떤 새끼가 태어날까요?', art: art('mother', G.donor) }, btn: '어미 양에게 옮기기 ▶' }),
  r0: () => ({ did: { tag: '유전자 재조합이 뭐예요?', t: '설계도 조각을 옮겨 끼우는 기술', p: '대장균에 사람의 설계도 조각을 끼우면, 대장균이 약을 대신 만들어 줘요.', art: ART.move(ORDERS[0]) }, next: { t: '알맞은 가위를 골라요', p: '조각의 양쪽과 아래 고리에 모두 있는 모양을 찾아요. 그 모양 가위를 고르고 자르기를 눌러요.', art: ART.pick(ORDERS[0]) }, btn: '고르러 가기 ▶' }),
  brew: () => ({ did: { t: '조각을 고리에 끼웠어요!', p: '같은 가위로 잘라서 끝 모양이 딱 맞아요.', art: ART.fit(ORDERS[S.r]) }, next: { t: '대장균 공장 돌리기', p: `대장균이 늘어나면서 ${ORDERS[S.r].gene}을 만들어요. 병에 담길 때까지 지켜봐요.`, art: ART.brew(ORDERS[S.r]) }, btn: '공장 돌리기 ▶' }),
  r1: () => ({ did: { t: '인슐린을 만들었어요!', p: '당뇨병이 있는 사람에게 꼭 필요한 약이에요.', art: ART.made(ORDERS[0]) }, next: { t: '이번 의뢰는 성장 호르몬', p: '조각 가운데에도 모양이 있어요. 조각이 망가지지 않게 가위를 골라요.', art: ART.board(S.q, ORDERS[1]) } }),
  r2: () => ({ did: { t: '성장 호르몬을 만들었어요!', p: '키가 잘 자라지 않을 때 쓰는 약이에요.', art: ART.made(ORDERS[1]) }, next: { t: '마지막 의뢰는 치즈 효소', p: '고리도 잘 살펴보세요. 같은 모양이 둘이면 두 곳이 모두 잘려요.', art: ART.board(S.q, ORDERS[2]) } }),
  c0: () => ({ did: { tag: '유전자 가위가 뭐예요?', t: '원하는 곳만 찾아 자르는 기술', p: '길잡이에 모양 세 개를 알려 주면, 가위가 똑같은 곳을 찾아가 잘라요.', art: ART.find() }, next: { t: '자를 모양 세 개를 골라요', p: '‘갈색으로 변해요’ 줄만 잘라야 해요. 다른 줄에는 없는 모양 세 개를 누르고 가위를 보내요.', art: ART.rows(K.q) }, btn: '고르러 가기 ▶' }),
  cmp: () => ({ did: { t: '원하는 줄만 잘랐어요!', p: '다른 줄은 그대로 남아 있어요.', art: ART.rows(K.q, { sel: K.sel, cuts: K.cuts }) }, next: { t: '길러서 비교해요', p: '보통 버섯과 새로 만든 버섯을 썰어서 하루 둔 뒤 견주어 봐요.', art: ART.grow(JOBS[K.r], 0) }, btn: '길러 보기 ▶' }),
  c1: () => ({ did: { t: '갈색으로 변하지 않아요!', p: '새로 만든 버섯은 썰어 두어도 하얀 그대로예요.', art: ART.grow(JOBS[0], 2.9) }, next: { t: '이번에는 병에 강한 밀', p: '어느 줄을 잘라야 할지 먼저 찾아요. 그다음 그 줄에만 있는 모양 세 개를 골라요.', art: ART.rows(K.q) } }),
  c2: () => ({ did: { t: '흰가루병을 이겨 냈어요!', p: '새로 만든 밀은 병이 돌아도 깨끗해요.', art: ART.grow(JOBS[1], 2.9) }, next: { t: '마지막은 카페인이 적은 커피', p: '줄이 네 개로 늘었어요. 가위를 보내기 전에 다른 줄도 꼭 살펴봐요.', art: ART.rows(K.q) } })
};
const PAGE = { pick: 'pick', out: 'out', pull: 'out', in: 'in', pull2: 'in', zap: 'zap' }, MINE = { clone: ['pick', 'out', 'in', 'zap', 'ready'], recomb: ['r0', 'brew', 'r1', 'r2'], crispr: ['c0', 'cmp', 'c1', 'c2'] };
const now = () => ({ clone: () => PAGE[G.step], recomb: () => S && S.stage === 'cut' && 'r' + S.r, crispr: () => K && K.stage === 'pick' && 'c' + K.r, quest: () => '' })[key()](); // 지금 단계의 안내
function teach(s) {
  const end = () => { if (s === 'ready') G.carry(); }; if (seen.has(s)) return end();
  if (s === 'pick' || s === 'r0' || s === 'c0') return guideWhenFree(() => { seen.add(s); return TALK[s](); }, () => now() === s && !seen.has(s));
  seen.add(s); held = false; guide(TALK[s](), end);
}
$('ask').addEventListener('click', () => { const s = now(); if (s) { held = false; guide(TALK[s]()); } });

/* ---------- ① 핵이식: 바늘 움직이기 ---------- */
const local = e => { const r = cv.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H); return { x: (e.clientX - r.left - (r.width - W * s) / 2) / s, y: (e.clientY - r.top - (r.height - H * s) / 2) / s, s }; };
let last = null;
cv.addEventListener('pointerdown', e => { if (key() !== 'clone') return; if (G.step === 'zap') return G.zap(); last = local(e); if (e.pointerType !== 'mouse') { held = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 됨 */ } } });
cv.addEventListener('pointermove', e => {
  if (key() !== 'clone' || !G.needle()) return; const p = local(e);
  if (e.pointerType !== 'mouse') { if (last) { G.shift((p.x - last.x) * .8, (p.y - last.y) * .8); last = p; } return; } // 손가락은 바늘을 가리지 않게 움직인 만큼만
  if (!held) { if (Math.hypot(p.x - G.tip.x, p.y - G.tip.y) > 36) return; held = true; off = { x: G.tip.x - p.x, y: G.tip.y - p.y }; } // 바늘 끝에 닿아야 잡힌다(안내 창을 닫은 자리에서 바늘이 확 끌려오지 않게)
  G.move(p.x + off.x, p.y + off.y);
});
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { last = null; }));
const ARROW = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, -9], ArrowDown: [0, 9] };
addEventListener('keydown', e => {
  const k = key(); if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'clone' && G.needle() && !guiding() && ARROW[e.key]) { e.preventDefault(); held = true; off = { x: 0, y: 0 }; G.shift(...ARROW[e.key]); }
  if (k === 'quest' && E.stage === 'play' && e.key >= '1' && e.key <= '5') answer(TECH[+e.key - 1].id);
});

/* ---------- ② 유전자 재조합 ---------- */
function splice(r, miss) { S = { r, miss, q: makeSplice(r), sel: '', cut: null, stage: 'cut', t: 0 }; paint(); view(); teach('r' + r); }
function doCut() { if (!S.sel) return tip('가위를 먼저 골라요.'); S.cut = judge(S.q, S.sel); S.t = 0; S.stage = 'move'; view(); }
function spliceStep(dt) {
  const was = S.t; S.t += dt;
  if (S.stage === 'move') { paint(); if (was < .7 && S.t >= .7) view(); if (!spliceDone(S.cut, S.t)) return; if (S.cut.why) { S.miss++; S.stage = 'cut'; tip(S.cut.why); } else { S.stage = 'brew'; S.t = 0; teach('brew'); } return view(); }
  if (S.t < 6) svg.innerHTML = brewSvg(ORDERS[S.r], S.t); if (was < 2 && S.t >= 2) view();
  if (S.stage !== 'brew' || S.t < 4.6) return; S.stage = 'done'; view();
  if (S.r < 2) return say(`${S.r + 1}번 의뢰를 해냈어요! 다음 의뢰로 가요.`, 'ok'); const m = S.miss, n = m ? (m < 3 ? 2 : 1) : 3;
  solve(`세 가지를 모두 만들었어요! 🎉 ${stars(n)}`, m ? `가위를 ${m}번 잘못 골랐어요.` : '가위를 한 번에 다 맞혔어요.'); award('recomb', n);
}

/* ---------- ③ 유전자 가위 ---------- */
function crispr(r, miss) { K = { r, miss, q: makeCrispr(r), sel: null, stage: 'pick', cuts: null, scan: null, t: 0 }; paint(); view(); teach('c' + r); }
let hold = false;
function grab(e, down) {
  if (key() !== 'crispr' || K.stage !== 'pick') return; const m = svg.getScreenCTM(); if (!m) return; const p = tileAt(K.q, (e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d); if (down) hold = !!p; if (!hold || !p) return;
  if (K.sel && K.sel.r === p.r && K.sel.i === p.i && !K.cuts) return; K.sel = p; K.cuts = null; say(''); paint();
}
svg.addEventListener('pointerdown', e => grab(e, true));
svg.addEventListener('pointermove', e => { if (hold) grab(e, false); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => svg.addEventListener(t, () => { hold = false; }));
function send() { if (!K.sel) return tip('자를 모양 세 개를 먼저 골라요.'); K.stage = 'scan'; K.t = 0; K.cuts = null; view(); }
const PASS = .95;
function crisprStep(dt) {
  K.t += dt; const n = K.q.rows.length;
  if (K.stage === 'scan') {
    const w = K.q.rows[K.sel.r].seq.slice(K.sel.i, K.sel.i + PICK), all = hits(K.q.rows, w), r = Math.floor(K.t / PASS);
    if (r < n) { const x = 150 + (K.t / PASS - r) * 580; K.scan = { row: r, x }; K.cuts = all.map((h, k) => h.filter(i => k < r || (k === r && 224 + (i + 2) * 66 < x))); return paint(); }
    K.scan = null; K.cuts = all; paint(); const off = all.map((h, k) => (k !== K.q.t && h.length ? K.q.rows[k].name : '')).filter(Boolean);
    if (off.length || !all[K.q.t].length) { K.miss++; K.stage = 'pick'; view(); return tip(all[K.q.t].length ? `‘${off.join('’, ‘')}’ 줄까지 잘렸어요. 그 줄에도 같은 모양이 있어요.` : `‘${K.q.rows[K.q.t].name}’ 줄을 잘라야 해요.`); }
    K.stage = 'after'; K.t = 0; return view();
  }
  if (K.t < .9) return; if (!seen.has('cmp')) return teach('cmp'); const t = K.t - .9; svg.innerHTML = afterSvg(JOBS[K.r], t); if (t < 2.9) return; K.stage = 'done'; view();
  if (K.r < 2) return say(`${K.r + 1}번 의뢰를 해냈어요! 다음 의뢰로 가요.`, 'ok'); const m = K.miss, s = m ? (m < 3 ? 2 : 1) : 3;
  solve(`원하는 곳만 잘랐어요! 🎉 ${stars(s)}`, m ? `엉뚱한 곳을 ${m}번 잘랐어요.` : '한 번도 잘못 자르지 않았어요.'); award('crispr', s);
}
function paint() { if (key() === 'recomb') svg.innerHTML = spliceSvg(S.q, ORDERS[S.r], S.cut, S.stage === 'cut' ? 9 : S.t); else if (key() === 'crispr') svg.innerHTML = crisprSvg(K.q, K); }

/* ---------- ④ 연구 의뢰 ---------- */
function deal1() { E = { stage: 'play', d: deal(), i: 0, score: 0, combo: 0, miss: [], ok: 0, left: LIMIT }; card('in'); view(); }
function card(cls = '') {
  const best = store.get('best', 0); if (E.stage === 'idle') { deck.innerHTML = `<div class="bio-card idle"><i>📮</i><p>연구소에 의뢰 ${COUNT}개가 도착했어요.</p><small>한 장에 ${LIMIT}초, 빨리 맞히고 이어서 맞힐수록 점수가 커져요.${best ? ` 최고 점수 ${best}점` : ''}</small></div>`; return; }
  if (E.stage === 'end') { deck.innerHTML = `<div class="bio-card idle"><i>${E.ok >= NEED ? '🏅' : '📋'}</i><p>${COUNT}개 중 ${E.ok}개를 맞혔어요.</p><small>${E.score}점 · 최고 점수 ${best}점</small></div>`; return; }
  const c = E.d[E.i]; deck.innerHTML = `<div class="bio-card ${cls}"><em>의뢰 ${E.i + 1}</em><i>${c.e}</i><p>${c.t}</p><div class="bar"><b></b></div></div>`;
}
function answer(id) {
  if (E.stage !== 'play') return; const c = E.d[E.i], ok = c.a === id, el = deck.querySelector('.bio-card'), t = TECH.find(x => x.id === c.a); E.stage = 'show'; E.wait = ok ? .75 : 2.6;
  if (ok) { E.ok++; E.combo++; const p = 10 + Math.ceil(E.left / LIMIT * 5) + Math.min(5, E.combo - 1) * 2; E.score += p; el.classList.add('good'); el.insertAdjacentHTML('beforeend', `<strong>+${p}${E.combo > 1 ? ` · ${E.combo}연속` : ''}</strong>`); }
  else { E.combo = 0; E.miss.push([c.e, c.a]); el.classList.add('bad'); el.insertAdjacentHTML('beforeend', `<strong>${id ? '' : '시간이 지났어요. '}${t.name}: ${t.text}</strong>`); }
  view(); ctl.querySelectorAll('[data-t]').forEach(b => { if (b.dataset.t === c.a) b.classList.add('right'); else if (b.dataset.t === id) b.classList.add('no'); });
}
function questStep(dt) {
  if (E.stage === 'play') { E.left -= dt; const b = deck.querySelector('.bar b'); if (b) { b.style.width = clamp(E.left / LIMIT, 0, 1) * 100 + '%'; b.className = E.left < 4 ? 'low' : ''; } if (E.left <= 0) answer(''); return; }
  if (E.stage !== 'show' || (E.wait -= dt) > 0) return; ctl.querySelectorAll('.right, .no').forEach(b => b.classList.remove('right', 'no'));
  if (++E.i < COUNT) { E.stage = 'play'; E.left = LIMIT; card('in'); return view(); }
  E.stage = 'end'; if (E.score > store.get('best', 0)) store.set('best', E.score); card(); view();
  if (E.ok < NEED) return tip(`${NEED}개를 맞히면 완수예요. 기술마다 적힌 설명을 다시 읽어 보세요.`);
  const n = E.ok === COUNT ? 3 : E.ok === COUNT - 1 ? 2 : 1; solve(`의뢰를 ${E.ok}개 해결했어요! 🎉 ${stars(n)}`, `${E.score}점으로 의뢰 ${COUNT}개 중 ${E.ok}개를 해결했어요.`); award('quest', n);
}

/* ---------- 그리기 ---------- */
let dk = '', lp = 100;
/* 난자 상태 막대: 어디까지 떨어지면 별이 몇 개인지 함께 보여 준다 */
function lifeBar(p) {
  if (dk !== 'life') { dk = 'life'; $('dash').innerHTML = '<div class="bio-life" role="meter" aria-label="난자 상태" aria-valuemin="0" aria-valuemax="100"><span>난자 상태</span><b></b><div class="bl"><i></i><u style="width:50%"><s>★</s></u><u style="width:30%"><s>★★</s></u><u style="width:20%"><s>★★★</s></u></div></div>'; lp = -1; }
  if (p === lp) return; const el = $('dash').firstChild, n = p ? starOf(p) : 0; el.classList.toggle('hit', p < lp); if (p < lp) { clearTimeout(lifeBar.t); lifeBar.t = setTimeout(() => el.classList.remove('hit'), 400); } lp = p;
  el.setAttribute('aria-valuenow', p); el.style.setProperty('--c', toneOf(p)); el.querySelector('b').textContent = p + '%'; el.querySelector('i').style.width = p + '%'; el.querySelectorAll('u').forEach((u, i) => { u.className = i === n - 1 ? 'on' : i >= n ? 'off' : ''; });
}
function dash(a) { const t = a.map(x => x[0]).join(); if (t !== dk) { dk = t; $('dash').innerHTML = a.map(([n]) => `<div class="rd"><span>${n}</span><b></b></div>`).join(''); } const b = $('dash').querySelectorAll('b'); a.forEach(([, v], i) => { if (b[i].textContent !== v) b[i].textContent = v; }); }
function draw(dt) {
  const k = key();
  if (k === 'clone') { G.touch = touch.matches; G.small = cv.clientWidth < 480; G.wait = held || guiding() ? '' : touch.matches ? '화면을 밀면 바늘이 움직여요' : '바늘 끝을 잡아요'; G.update(guiding() ? 0 : dt); $('ask').hidden = !(G.needle() || G.step === 'pick' || G.step === 'zap'); drawCell(g, cv.width, cv.height, G); lifeBar(G.step === 'pick' ? 100 : Math.ceil(G.life)); cv.style.cursor = G.needle() && held ? 'none' : ''; return; }
  if (k === 'recomb') { if (S.stage !== 'cut') spliceStep(guiding() ? 0 : dt); $('ask').hidden = S.stage !== 'cut'; dash([['의뢰', `${S.r + 1} / 3`], ['잘못 고른 가위', S.miss + '번']]); return; }
  if (k === 'crispr') { if (K.stage === 'scan' || K.stage === 'after') crisprStep(guiding() ? 0 : dt); $('ask').hidden = K.stage !== 'pick'; dash([['의뢰', `${K.r + 1} / 3`], ['잘못 자른 횟수', K.miss + '번']]); return; }
  questStep(dt); dash([['점수', E.score + '점'], ['이어서 맞힘', E.combo + '번'], ['맞힌 의뢰', E.ok + '개'], ['남은 의뢰', E.stage === 'idle' ? COUNT + '개' : Math.max(0, COUNT - E.i - (E.stage === 'show' ? 1 : 0)) + '개']]);
}
page.start();
