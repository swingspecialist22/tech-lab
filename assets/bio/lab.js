/* 기술 실습실 · 생명기술 › 생명공학 연구소 (화면)
   ① 핵이식(cell.js) ② 유전자 재조합 ③ 유전자 가위(gene.js) ④ 연구 의뢰(quest.js), 미션 틀은 construct/page.js
   말은 쉽게: 핵은 설계도, 유전자는 설계도 조각. 글자 암호(ATGC)나 어려운 용어는 쓰지 않는다.
   저장: star(게임마다 가장 많이 받은 별), best(④ 최고 점수). 별을 모으면 연구원 등급이 오른다 */
import { $, clamp, makePage } from '../construct/page.js';
import { W, H, DONOR, STEP, cloneGame, starOf, drawCell } from './cell.js';
import { SH, ORDERS, JOBS, PICK, icon, makeSplice, judge, spliceSvg, spliceDone, brewSvg, makeCrispr, hits, tileAt, crisprSvg, afterSvg } from './gene.js';
import { TECH, LIMIT, COUNT, NEED, deal } from './quest.js';

const MISSIONS = [
  { key: 'clone', name: '① 핵이식', text: '핵에는 몸의 설계도가 들어 있어요. 난자의 핵을 바꿔서 늑대 새끼가 태어나게 하세요.', learn: ['새끼는 <b>핵(설계도)을 준 쪽</b>을 닮아요.', '우유가 많이 나오는 소처럼 <b>좋은 가축</b>을 늘리거나 사라져 가는 동물을 지키는 데 써요.', '아직 어려운 기술이에요. 핵을 바꾼 난자 <b>251개</b>에서 늑대는 <b>2마리</b>만 태어났어요.'] },
  { key: 'recomb', name: '② 유전자 재조합', text: '필요한 설계도 조각을 잘라 대장균에 끼우세요. 조각의 양쪽과 고리 한 곳에 모두 있는 모양을 찾아요.', learn: ['<b>같은 가위</b>로 자르면 끝 모양이 맞아서 끼울 수 있어요.', '대장균은 금방 늘어나서 <b>작은 공장</b>처럼 물건을 많이 만들어요.', '당뇨병 약과 치즈 만드는 효소를 이 기술로 만들어요.'] },
  { key: 'crispr', name: '③ 유전자 가위', text: '바꾸고 싶은 설계도 한 줄만 자르세요. 다른 줄에는 없는 모양 세 개를 골라요.', learn: ['<b>길잡이</b>가 자를 곳을 찾고, 가위가 그곳을 잘라요.', '같은 모양이 다른 줄에도 있으면 <b>엉뚱한 곳</b>까지 잘려요.', '이 기술의 이름은 <b>크리스퍼 유전자 가위</b>예요.'] },
  { key: 'quest', name: '④ 연구 의뢰', text: `어떤 기술로 만들면 좋을지 고르세요. ${COUNT}개 중 ${NEED}개를 맞히면 완수예요.`, learn: ['만들려는 것에 따라 <b>알맞은 기술</b>이 달라요.', '사람을 복제하는 일은 <b>법으로 금지</b>되어 있어요.', '새 기술은 <b>안전한지, 해도 되는 일인지</b> 함께 따져야 해요.'] }
];
const RANK = [[0, '🥼 수습 연구원'], [4, '🔬 연구원'], [8, '🧬 선임 연구원'], [12, '🏆 연구소장']], stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const svg = $('board'), deck = $('deck'), run = $('run'), ctl = $('ctl'), cv = $('field'), g = cv.getContext('2d');
let store = null, S = null, K = null, E = null;
const G = cloneGame({
  step(s) { if (key() !== 'clone') return; $('phase').textContent = STEP[s]; view(); },
  dead() { tip('난자가 망가졌어요. 난자 안에서는 바늘을 아주 천천히 움직여요.'); },
  miss() { tip('초록 칸을 벗어나서 난자가 조금 상했어요. 다시 맞춰 봐요.'); },
  born(d, life) { if (d !== 'wolf') return tip('강아지가 태어났어요. 늑대가 태어나게 하려면 무엇을 바꿔야 할까요?'); const n = starOf(life); solve(`늑대 새끼가 태어났어요! 🎉 ${stars(n)}`, `난자 상태를 ${life}%로 지키며 늑대를 태어나게 했어요.`); award('clone', n); }
});

/* ---------- 틀 ---------- */
const page = makePage({
  prefix: 'bio', missions: MISSIONS, aspect: .72, single: w => (w > 560 ? .6 : .76),
  enter(k) { start(k); }, reset(k) { start(k); }, draw
});
store = page.store;
const { say, solve } = page, tip = m => say('💡 ' + m), key = () => page.key();
function start(k) {
  G.stop(); G.donor = null; S = K = E = null; $('phase').textContent = '';
  if (k === 'recomb') splice(0, 0); if (k === 'crispr') crispr(0, 0); if (k === 'quest') E = { stage: 'idle', i: 0, score: 0, combo: 0, ok: 0, left: LIMIT };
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
    const i = { out: 0, pull: 0, in: 1, pull2: 1, zap: 2, grow: 3, born: 4 }[G.step];
    h = `<p class="bio-l">어떤 핵을 넣을까요?</p><div class="seg" id="donor">${Object.entries(DONOR).map(([id, d]) => `<button data-d="${id}"${G.donor === id ? ' class="on"' : ''}${G.busy() ? ' disabled' : ''}>${d.face} ${d.name}의 핵</button>`).join('')}</div>${steps(['난자의 핵 빼기', '새 핵 넣기', '전기로 깨우기', '어미 개에게 옮기기'], i ?? -1)}`;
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
  if (ctl.innerHTML !== h) ctl.innerHTML = h; run.textContent = b; run.disabled = off;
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

/* ---------- ① 핵이식: 바늘 움직이기 ---------- */
const local = e => { const r = cv.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H); return { x: (e.clientX - r.left - (r.width - W * s) / 2) / s, y: (e.clientY - r.top - (r.height - H * s) / 2) / s, s }; };
let last = null;
cv.addEventListener('pointerdown', e => { if (key() !== 'clone') return; if (G.step === 'zap') return G.zap(); last = local(e); if (e.pointerType !== 'mouse') try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 됨 */ } });
cv.addEventListener('pointermove', e => { if (key() !== 'clone' || !G.needle()) return; const p = local(e); if (e.pointerType === 'mouse') G.move(p.x, p.y); else if (last) { G.shift((p.x - last.x) * .8, (p.y - last.y) * .8); last = p; } }); // 손가락은 바늘을 가리지 않게 움직인 만큼만
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { last = null; }));
const ARROW = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, -9], ArrowDown: [0, 9] };
addEventListener('keydown', e => {
  const k = key(); if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'clone' && G.needle() && ARROW[e.key]) { e.preventDefault(); G.shift(...ARROW[e.key]); }
  if (k === 'quest' && E.stage === 'play' && e.key >= '1' && e.key <= '5') answer(TECH[+e.key - 1].id);
});

/* ---------- ② 유전자 재조합 ---------- */
function splice(r, miss) { S = { r, miss, q: makeSplice(r), sel: '', cut: null, stage: 'cut', t: 0 }; paint(); view(); }
function doCut() { if (!S.sel) return tip('가위를 먼저 골라요.'); S.cut = judge(S.q, S.sel); S.t = 0; S.stage = 'move'; view(); }
function spliceStep(dt) {
  const was = S.t; S.t += dt;
  if (S.stage === 'move') { paint(); if (was < .7 && S.t >= .7) view(); if (!spliceDone(S.cut, S.t)) return; if (S.cut.why) { S.miss++; S.stage = 'cut'; tip(S.cut.why); } else { S.stage = 'brew'; S.t = 0; } return view(); }
  if (S.t < 6) svg.innerHTML = brewSvg(ORDERS[S.r], S.t); if (was < 2 && S.t >= 2) view();
  if (S.stage !== 'brew' || S.t < 4.6) return; S.stage = 'done'; view();
  if (S.r < 2) return say(`${S.r + 1}번 의뢰를 해냈어요! 다음 의뢰로 가요.`, 'ok'); const m = S.miss, n = m ? (m < 3 ? 2 : 1) : 3;
  solve(`세 가지를 모두 만들었어요! 🎉 ${stars(n)}`, m ? `가위를 ${m}번 잘못 골랐어요.` : '가위를 한 번에 다 맞혔어요.'); award('recomb', n);
}

/* ---------- ③ 유전자 가위 ---------- */
function crispr(r, miss) { K = { r, miss, q: makeCrispr(r), sel: null, stage: 'pick', cuts: null, scan: null, t: 0 }; paint(); view(); }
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
  if (K.t < .9) return; const t = K.t - .9; svg.innerHTML = afterSvg(JOBS[K.r], t); if (t < 2.9) return; K.stage = 'done'; view();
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
let dk = '';
function dash(a) { const t = a.map(x => x[0]).join(); if (t !== dk) { dk = t; $('dash').innerHTML = a.map(([n]) => `<div class="rd"><span>${n}</span><b></b></div>`).join(''); } const b = $('dash').querySelectorAll('b'); a.forEach(([, v], i) => { if (b[i].textContent !== v) b[i].textContent = v; }); }
function draw(dt) {
  const k = key();
  if (k === 'clone') { G.update(dt); drawCell(g, cv.width, cv.height, G); const p = Math.ceil(G.life); dash([['난자 상태', G.step === 'pick' ? '100%' : p + '%'], ['예상 별', G.step === 'pick' ? '★★★' : p ? stars(starOf(p)) : '☆☆☆'], ['난자', '개'], ['넣을 핵', DONOR[G.donor] ? DONOR[G.donor].name : '-']]); cv.style.cursor = G.needle() ? 'none' : ''; return; }
  if (k === 'recomb') { if (S.stage !== 'cut') spliceStep(dt); dash([['의뢰', `${S.r + 1} / 3`], ['잘못 고른 가위', S.miss + '번']]); return; }
  if (k === 'crispr') { if (K.stage === 'scan' || K.stage === 'after') crisprStep(dt); dash([['의뢰', `${K.r + 1} / 3`], ['잘못 자른 횟수', K.miss + '번']]); return; }
  questStep(dt); dash([['점수', E.score + '점'], ['이어서 맞힘', E.combo + '번'], ['맞힌 의뢰', E.ok + '개'], ['남은 의뢰', E.stage === 'idle' ? COUNT + '개' : Math.max(0, COUNT - E.i - (E.stage === 'show' ? 1 : 0)) + '개']]);
}
page.start();
