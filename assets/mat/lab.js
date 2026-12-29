/* 기술 실습실 · 재료 › 재료 공방 (화면)
   ① 정체를 밝혀라 ② 어디에 뭘 쓸까 ③ 자르고 휘기 ④ 신소재 해결사. 내용 data.js, 그림 art.js·art2.js, 안내 창 guide.js, 미션 틀 construct/page.js, 모양은 .mt-
   저장: star(게임마다 가장 많이 받은 별) */
import { $, clamp, makePage } from '../construct/page.js';
import { guide, guiding, guideWhenFree } from '../guide.js';
import { MAT, TEST, GUESS, LETTER, pieces, USE, WEAR, SAW, HEAT, BEND, starOf, toneOf, NEW, SMART } from './data.js';
import { W, H, begin, pill, tx, box, skin, swatch, room, drawGuess, DUR, DRAW, USE_DUR, tiny, zz } from './art.js';
import { drawMake, TRY, TRY_DUR, ASK, ASK_DUR } from './art2.js';

const MISSIONS = [
  { key: 'guess', name: '① 정체를 밝혀라', text: '조각을 시험해서 무엇으로 만들었는지 알아맞히세요.', learn: ['나무는 <b>가볍고</b>, 금속은 <b>무겁고 전기가 통하고</b>, 플라스틱은 <b>데우면 휘어요</b>.', '겉에 칠을 하면 비슷해 보여도 재료의 특징은 바뀌지 않아요.'] },
  { key: 'use', name: '② 어디에 뭘 쓸까', text: '부분마다 알맞은 재료를 골라 물건을 완성하세요.', learn: ['같은 물건이라도 <b>하는 일이 다르면 재료도 달라요</b>.', '재료를 고를 때는 튼튼한지, 뜨거워지는지, 전기가 통하는지, 물에 약한지 따져 봐요.'] },
  { key: 'make', name: '③ 자르고 휘기', text: '나무를 자르고 플라스틱을 휘어 휴대폰 거치대를 만드세요.', learn: ['나무는 <b>톱으로 자르고 사포로 다듬어요</b>. 톱은 당길 때 잘려요.', '플라스틱은 <b>데우면 말랑해지고 식으면 굳어서</b> 원하는 모양으로 휠 수 있어요.'] },
  { key: 'new', name: '④ 신소재 해결사', text: '신소재를 시험해 보고 다섯 가지 부탁을 해결하세요.', learn: ['지금까지의 재료에 없던 <b>새로운 특징을 가진 재료</b>를 신소재라고 해요.', '신소재도 좋은 점이 저마다 달라서, 쓸 곳에 맞게 골라야 해요.'] }
];
const RANK = [[0, '🔰 새내기 제작자'], [4, '🔨 손끝 야무진 제작자'], [8, '🧰 솜씨 좋은 제작자'], [12, '🏆 재료 박사']], stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const STEP = { wear: '갖춰 입기', saw: '톱질하기', sand: '사포질하기', heat: '데우기', bend: '휘기' }, ORDER = Object.keys(STEP), KEYS = Object.keys(NEW), sw = {}, chipOf = k => (sw[k] = sw[k] || swatch(k));
const ctl = $('ctl'), run = $('run'), phase = $('phase'), seen = {}, book = {};
const TALL = { guess: 720, use: 600, make: 510, new: 720 }; // 세로 화면에서 판 말고 다른 것이 차지하는 높이
let S = null, T = 0, store = null;
const page = makePage({ prefix: 'mat', missions: MISSIONS, aspect: .72, single: w => (w > 480 ? clamp((innerHeight - (S ? TALL[S.k] : 600)) / w, .44, .72) : .78), enter: k => open(k), reset: k => { seen[k] = 0; open(k); }, draw });
store = page.store;
const { say, solve, cv } = page, tip = m => say('💡 ' + m), word = (k, t) => TEST[t].r[k];

/* ---------- 안내 창 ---------- */
function pic(f, zoom = .84, cx = 350, cy = 252) { const c = document.createElement('canvas'); c.width = 600; c.height = 380; const g = c.getContext('2d'); begin(g, 600, 380); g.setTransform(zoom, 0, 0, zoom, 300 - cx * zoom, 190 - cy * zoom); tiny(14, () => f(g)); return `<img src="${c.toDataURL('image/jpeg', .86)}" alt="">`; }
const pg = (i, test, t, tag) => g => drawGuess(g, { ps: GUESS[i].set.map(s => ({ k: s.replace('2', ''), look: GUESS[i].known ? s : GUESS[i].look[s], seen: {} })), run: test ? { test, at: GUESS[i].set.map((_, j) => j), t } : null, word, sel: -1, tag });
const pu = (i, put, t) => g => DRAW[USE[i].id](g, { put, t, bad: {}, T: 1.3 }), pm = o => g => drawMake(g, { ...FRESH(), T: 1.3, ...o }), WORN = { goggle: 1, apron: 1, glove: 1 };
const TALK = {
  guess: [
    [{ tag: '지금 작업대에는', t: '막대가 세 개 있어요', p: '나무, 금속, 플라스틱으로 만들었어요.', a: () => pic(pg(0, '', 0, i => ({ name: Object.values(MAT)[i] })), .84, 350, 320) }, { t: '네 가지로 시험해 보세요', p: '두드리고, 물에 넣고, 전기를 잇고, 데우면 재료 수첩이 채워져요.', a: () => pic(pg(0, 'tap', .5), .84, 350, 280) }],
    [{ t: '재료 수첩을 다 채웠어요', p: '재료마다 결과가 달랐어요.', a: () => pic(pg(0, 'volt', 2), .84, 350, 250) }, { t: '칠한 조각을 알아맞히세요', p: '색이 같아서 눈으로는 몰라요. 조각을 골라 시험하고 수첩과 견주어 보세요.', a: () => pic(pg(1, '', 0, i => ({ head: LETTER[i], name: '?' })), .84, 350, 320) }],
    [{ t: '세 조각을 모두 맞혔어요', p: '겉모습 말고 특징으로 알아냈어요.', a: () => pic(pg(1, 'water', 2), .84, 350, 270) }, { t: '이번에는 겉모습이 속여요', p: '나무 무늬와 은빛 칠에 속지 마세요. 도구는 한 번씩만 쓸 수 있어요.', a: () => pic(pg(2, '', 0, i => ({ head: LETTER[i], name: '?' })), .84, 350, 330) }]],
  use: [
    [{ tag: '지금 이 프라이팬은', t: '재료가 비어 있어요', p: '모양만 정하고 재료는 아직 안 골랐어요.', a: () => pic(pu(0, {}, -1), 1, 390, 300) }, { t: '부분마다 재료를 고르세요', p: '어떤 일을 하는 부분인지 읽고 고른 다음, 써 보면 돼요.', a: () => pic(g => { room(g); ['wood', 'metal', 'plastic'].forEach((k, i) => { skin(g, box(80 + i * 200, 200, 140, 90, 12), k, [80 + i * 200, 200, 140, 90], 4); tx(g, MAT[k], 150 + i * 200, 330, 30); }); }, .9, 350, 260) }],
    [{ t: '프라이팬을 완성했어요', p: '달걀은 익고 손은 안 뜨거워요.', a: () => pic(pu(0, { ...won }, 2.6), 1, 390, 280) }, { t: '이번에는 전선이에요', p: '속과 겉이 하는 일이 서로 달라요.', a: () => pic(pu(1, {}, -1), .84, 350, 270) }],
    [{ t: '전선을 완성했어요', p: '불이 켜지고 만져도 안전해요.', a: () => pic(pu(1, { ...won }, 2.6), .84, 350, 270) }, { t: '버스 정류장을 지으세요', p: '비바람, 햇빛, 추위를 모두 생각해야 해요.', a: () => pic(pu(2, {}, -1), .84, 350, 270) }]],
  make: {
    wear: [{ tag: '오늘 만들 물건은', t: '휴대폰 거치대예요', p: '나무 받침에 휜 플라스틱을 붙여요.', a: () => pic(pm({ step: 'done', a: 2 }), 1, 350, 250) }, { t: '먼저 갖춰 입으세요', p: '작업할 때 몸을 지켜 주는 것만 고르세요.', a: () => pic(pm({ step: 'wear' }), .84, 350, 270) }],
    saw: [{ t: '안전하게 갖춰 입었어요', p: '눈과 옷과 손을 지킬 수 있어요.', a: () => pic(pm({ step: 'wear', wear: WORN }), 1.05, 350, 230) }, { t: '나무를 톱으로 자르세요', p: '톱을 잡고 아래로 천천히 당겨요. 너무 빠르면 톱이 튀어요.', a: () => pic(pm({ step: 'saw', cut: .3 }), .84, 350, 270) }],
    sand: [{ t: '선을 따라 잘랐어요', p: '그런데 자른 면이 까칠까칠해요.', a: () => pic(pm({ step: 'saw', cut: 1, off: 50, moved: 1 }), .84, 350, 270) }, { t: '사포로 문지르세요', p: '까칠한 곳을 위아래로 문질러 매끈하게 해요.', a: () => pic(pm({ step: 'sand', rough: [0, .4, 1, 1, 1], pad: [470, 190] }), 1, 400, 260) }],
    heat: [{ t: '나무 받침이 매끈해졌어요', p: '이제 플라스틱을 휠 차례예요.', a: () => pic(pm({ step: 'sand', rough: [0, 0, 0, 0, 0], pad: [560, 330] }), 1, 400, 260) }, { t: '꾹 눌러서 데우세요', p: '말랑해지면 손을 떼요. 너무 오래 데우면 타요.', a: () => pic(pm({ step: 'heat', hot: .3, on: true }), .84, 350, 240) }],
    bend: [{ t: '플라스틱이 말랑해졌어요', p: '식기 전에 모양을 잡아야 해요.', a: () => pic(pm({ step: 'heat', hot: .68 }), 1.1, 400, 270) }, { t: '초록 선까지 휘세요', p: '끝을 잡아 올리고, 식을 때까지 놓지 마세요.', a: () => pic(pm({ step: 'bend', hot: .6, ang: 30 }), .9, 380, 270) }]
  },
  new: [
    [{ tag: '새로 나온 재료', t: '신소재 다섯 가지예요', p: '전에는 없던 특징이 하나씩 있어요.', a: () => pic(shelf, .84, 350, 280) }, { t: '하나씩 시험해 보세요', p: '어떤 특징이 있는지 알아내면 카드에 적혀요.', a: () => pic(g => TRY.sma(g, .9, 1.3), 1, 350, 230) }],
    [{ t: '특징을 모두 알아냈어요', p: '알아낸 특징은 카드에 적어 두었어요.', a: () => pic(g => TRY.bio(g, 1.5, 1.3), .84, 350, 270) }, { t: '부탁을 해결해 주세요', p: '다섯 사람의 부탁을 읽고 알맞은 신소재를 고르세요.', a: () => pic(g => ASK.glass(g, { m: null, t: -1, ok: false, T: 1.3 }), 1.1, 350, 270) }]]
};
let won = {}; // 방금 완성한 물건에 쓴 재료
const talk = (k, i) => { const [a, b] = TALK[k][i]; return { did: { ...a, art: a.a() }, next: { ...b, art: b.a() } }; };
const here = () => (S.k === 'make' ? (S.step === 'done' ? 'bend' : S.step) : S.k === 'new' ? +S.ask : S.i);
$('ask').addEventListener('click', () => S && guide(talk(S.k, here())));

/* ---------- 다시 보기: S.re = 마지막으로 본 장면, S.play = 지금 다시 보는 장면(기록은 바뀌지 않고 조금 천천히) ---------- */
const SLOW = .6, replay = $('replay');
const canPlay = () => S && S.re && !S.run && !S.play && !(S.k === 'use' && S.t >= 0 && S.stage === 'edit') && !(S.k === 'new' && S.t >= 0 && !S.end);
const watch = re => { S.play = { ...re, t: 0 }; view(); }, stopPlay = () => { if (S) S.play = null; };
replay.addEventListener('click', () => canPlay() && !guiding() && watch(S.re));

/* ---------- 열기와 마치기 ---------- */
const FRESH = () => ({ step: 'wear', wear: {}, life: 100, cut: 0, saw: SAW.top, off: 0, jolt: 0, moved: 0, dust: [], rough: [1, 1, 1, 1, 1], pad: [570, 330], hot: 0, on: false, burn: 0, ang: 0, hold: 0, a: 0 });
function open(k) {
  S = { k, i: 0, star: [], stage: 'edit' }; say('');
  if (k === 'make') Object.assign(S, FRESH()); else if (k === 'new') Object.assign(S, { ask: false, seen: {}, run: null, m: null, t: -1, no: {}, miss: 0 }); else round(0);
  drag = null; look(); rank(); view(); if (!seen[k]) guideWhenFree(() => talk(k, here()), () => S && S.k === k && !S.i && !seen[k] && (seen[k] = 1));
}
function round(i) {
  const q = (S.k === 'guess' ? GUESS : USE)[i]; S = { k: S.k, star: S.star, i, q, stage: 'edit' }; say('');
  if (S.k === 'guess') Object.assign(S, { ps: pieces(q), sel: q.known ? -1 : 0, run: null, n: 0, used: {}, miss: 0 }); else Object.assign(S, { put: {}, t: -1, bad: {}, tries: 0 });
  if (q.known) for (const t in book) delete book[t]; rank(); view();
}
const look = () => { cv.classList.toggle('swipe', S.k === 'make' && S.step !== 'wear' && S.step !== 'done'); $('work').classList.toggle('up', S.k === 'guess'); };
function finish(star, msg, all, mine) {
  S.stage = 'ok'; S.star[S.i] = star; const end = S.i === 2;
  if (!end) say(`${msg} ${star ? '⭐ 별을 받았어요!' : ''}`, 'ok'); else win(Math.max(1, S.star.filter(Boolean).length), all, mine);
  view();
}
function win(n, all, mine) { S.stage = 'ok'; S.last = true; solve(`${all} 🎉 ${stars(n)}`, mine); const s = store.get('star', {}); if (n > (s[S.k] || 0)) { s[S.k] = n; store.set('star', s); } rank(true); }
function rank(pop) {
  const s = store.get('star', {}), all = MISSIONS.reduce((t, m) => t + (s[m.key] || 0), 0), r = RANK.filter(([n]) => all >= n).pop(), up = RANK.find(([n]) => n > all), el = $('rank');
  el.innerHTML = `<b>${r[1]}</b><span class="st">${stars(s[S.k] || 0)}</span><small>${up ? `별 ${all}/12 · 승급까지 ${up[0] - all}개` : '별 12/12'}</small>`;
  el.classList.remove('pop'); if (pop) { void el.offsetWidth; el.classList.add('pop'); }
}

/* ---------- 오른쪽 칸 ---------- */
const tabs = names => `<div class="ct-town">${names.map((n, i) => `<span class="${i === S.i ? 'on' : ''}">${S.star[i] != null ? (S.star[i] ? '⭐' : '✓') : ''} ${n}</span>`).join('')}</div>`;
const again = () => (S.stage === 'ok' && !S.last && !S.star[S.i] ? '<div class="ct-btns"><button class="btn sm" data-do="again">⭐ 별 받으러 다시 하기</button></div>' : '');
const three = (f, on, dis, cls = '') => `<div class="mt-three ${cls}">${Object.entries(MAT).map(([k, n]) => `<button data-do="${f} ${k}" class="${on === k ? 'on' : ''}"${dis ? ' disabled' : ''}><img src="${chipOf(k)}" alt="">${n}</button>`).join('')}</div>`;
const VIEW = {
  guess() {
    const q = S.q, e = S.stage === 'edit', busy = !!S.run, p = S.ps[S.sel], full = S.ps.every(x => x.pick), ks = Object.keys(MAT);
    const rows = Object.entries(TEST).map(([t, o]) => { const hit = p && p.seen[t], old = q.known ? book[t] : hit, off = busy || (!old && (!e || (S.i === 2 && S.used[t]))); return `<tr class="${(busy && S.run.test === t) || (S.play && S.play.test === t) ? 'now' : ''}"><th><button data-do="${old ? 're' : 'test'} ${t}"${old ? ' class="old" title="다시 보기"' : ''}${off ? ' disabled' : ''}><i>${o.e}</i>${o.name}${old ? '<s>↻</s>' : ''}</button></th>${ks.map(k => `<td class="${hit && word(p.k, t) === o.r[k] ? 'hit' : ''}">${book[t] ? o.r[k] : ''}</td>`).join('')}</tr>`; }).join('');
    return { chip: q.known ? `수첩 ${Object.keys(book).length} / 4` : `시험 ${S.n}번`, run: !q.known && e ? '정답 확인' : '', off: !full || busy,
      ctl: tabs(GUESS.map(g => g.name)) + `<table class="mt-book"><tr><th>재료 수첩</th>${ks.map(k => `<td>${MAT[k]}</td>`).join('')}</tr>${rows}</table>` + (q.known || !e ? '' : `<p class="mt-q">${q.mix}${S.i === 2 ? ' 도구는 한 번씩만 써요.' : ''}</p><div class="mt-ps">${S.ps.map((x, i) => `<button data-do="sel ${i}" class="${i === S.sel ? 'on' : ''}">${LETTER[i]}<small>${x.pick ? MAT[x.pick] : '?'}</small></button>`).join('')}</div>` + three('pick', p.pick, busy) + `<p class="mt-s">⭐ 시험 ${q.max}번 안에 한 번에 맞히기</p>`) };
  },
  use() {
    const q = S.q, e = S.stage === 'edit', go = S.t >= 0 && e, full = q.parts.every(p => S.put[p.k]);
    return { chip: q.name, run: e ? (go ? '써 보는 중' : '써 보기 ▶') : '', off: !full || go,
      ctl: tabs(USE.map(u => u.name)) + q.parts.map(p => `<div class="mt-part${S.bad[p.k] ? ' bad' : ''}"><p><b>${p.name}</b> ${p.need}</p>${three('put ' + p.k, S.put[p.k], !e || go)}${S.bad[p.k] ? `<small>${S.bad[p.k]}</small>` : ''}</div>`).join('') + (e ? '<p class="mt-s">⭐ 한 번에 완성하기</p>' : '') };
  },
  make() {
    const q = Math.max(0, S.life), n = starOf(q), e = S.stage === 'edit', now = ORDER.indexOf(S.step), seg = [[1, 50], [2, 30], [3, 20]].map(([k, w]) => `<u style="flex:${w}" class="${k === n ? 'on' : k > n ? 'off' : ''}"><s>${'★'.repeat(k)}</s></u>`).join('');
    return { chip: STEP[S.step] || '완성', run: S.step === 'wear' ? '다 입었어요 ▶' : '', off: false,
      ctl: `<div class="bio-life${S.hit > 0 ? ' hit' : ''}" style="--c:${toneOf(q)}"><span>완성도</span><b>${q}%</b><div class="bl"><i style="width:${q}%"></i>${seg}</div></div><ol class="bio-step">${ORDER.map((k, i) => `<li class="${!e || i < now ? 'ok' : i === now ? 'on' : ''}">${STEP[k]}</li>`).join('')}</ol>` + (S.step === 'wear' ? `<div class="mt-wear">${Object.entries(WEAR).map(([k, o]) => `<button data-do="wear ${k}" class="${S.wear[k] ? 'on' : ''}">${o.name}</button>`).join('')}</div>` : e ? `<p class="mt-how">${HOW[S.step]}</p>` : '') };
  },
  new() {
    const o = SMART[S.i], e = S.stage === 'edit', busy = !!S.run || (S.t >= 0 && !S.end);
    return { chip: S.ask ? `부탁 ${S.i + 1} / 5` : `시험 ${Object.keys(S.seen).length} / 5`, run: S.end && !S.last ? '다음 부탁 ▶' : '', off: false,
      ctl: S.last ? `<ul class="mt-sum">${SMART.map((q, i) => `<li><img src="${chipOf(q.ans)}" alt="">${q.name}<b>${NEW[q.ans].name}</b><i>${S.star[i] ? '⭐' : '✓'}</i></li>`).join('')}</ul>` : (S.ask ? `<div class="mt-ask"><b>${o.name}</b><span>${[0, 1, 2, 3, 4].map(i => (S.star[i] != null ? (S.star[i] ? '⭐' : '✓') : '·')).join(' ')}</span><p>${o.ask}</p></div>` : '') + `<div class="mt-new">${KEYS.map(k => `<button data-do="${S.ask ? 'give' : S.seen[k] ? 're' : 'try'} ${k}" class="${S.no[k] ? 'no' : ''}${(S.ask ? S.m === k && !S.no[k] : (S.run || S.play || {}).k === k) ? ' on' : ''}"${busy || !e || S.end || S.no[k] ? ' disabled' : ''}><img src="${chipOf(k)}" alt=""><b>${NEW[k].name}<small>${S.seen[k] ? NEW[k].find : '눌러서 시험하기'}</small></b>${S.seen[k] && !S.ask ? '<s>↻</s>' : ''}</button>`).join('')}</div>${S.ask && e ? '<p class="mt-s">⭐ 한 번에 맞힌 부탁이 많을수록 별을 많이 받아요</p>' : ''}` };
  }
};
const HOW = { saw: '톱을 잡고 <b>아래로 천천히</b> 당기세요. 올릴 때는 잘리지 않아요.', sand: '사포로 까칠한 곳을 <b>위아래로</b> 문지르세요.', heat: '판을 <b>꾹 누르고</b> 있다가 초록 칸에서 손을 떼세요.', bend: '끝을 잡아 <b>초록 선</b>까지 올리고 식을 때까지 기다리세요.' };
let html = '';
function view() {
  const v = VIEW[S.k](), ok = S.stage === 'ok', h = v.ctl + again();
  if (h !== html) { html = h; ctl.innerHTML = h; }
  phase.textContent = S.play ? '다시 보는 중' : v.chip; replay.hidden = !canPlay(); $('work').classList.toggle('replaying', !!S.play); const text = ok ? (S.last ? '↻ 다시 하기' : S.k === 'guess' ? '다음 조각 ▶' : '다음 물건 ▶') : v.run; run.hidden = !text; run.textContent = text || ''; run.disabled = !ok && !!v.off; page.later();
}
ctl.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const [f, x, y] = b.dataset.do.split(' '); stopPlay(); ACT[f](x, y); });
const ACT = {
  again() { round(S.i); },
  re(x) { watch(S.k === 'new' ? { f: 'try', k: x } : { test: x, at: S.q.known ? [0, 1, 2] : [S.sel] }); },
  test(t) { say(''); S.n++; S.used[t] = 1; S.run = { test: t, at: S.q.known ? [0, 1, 2] : [S.sel], t: 0 }; view(); },
  sel(i) { if (S.run) return; S.sel = +i; view(); },
  pick(k) { say(''); S.ps[S.sel].pick = k; const n = S.ps.findIndex(p => !p.pick); if (n >= 0 && S.ps[S.sel].seen && !S.miss) S.sel = n; view(); },
  put(p, k) { say(''); S.put[p] = k; delete S.bad[p]; view(); },
  wear(k) { say(''); S.wear[k] = S.wear[k] ? 0 : 1; view(); },
  try(k) { say(''); S.run = { k, t: 0 }; view(); },
  give(k) { say(''); S.m = k; S.t = 0; S.end = false; view(); }
};
run.addEventListener('click', () => {
  stopPlay();
  if (S.stage === 'ok') { if (S.last) return open(S.k); const i = S.i + 1, k = S.k; round(i); return guide(talk(k, i)); }
  if (S.k === 'guess') {
    const bad = S.ps.filter(p => p.pick !== p.k); if (bad.length) { S.miss++; bad.forEach(p => { p.pick = ''; }); S.sel = S.ps.indexOf(bad[0]); tip(`${bad.length}개가 틀렸어요. 시험 결과를 수첩과 견주어 보세요.`); return view(); }
    S.ps.forEach(p => { p.show = true; }); return finish(!S.miss && S.n <= S.q.max, '모두 맞혔어요!', '조각의 정체를 모두 밝혔어요!', '겉모습에 속지 않고 조각 일곱 개를 알아맞혔어요.');
  }
  if (S.k === 'use') { S.tries++; S.t = 0; S.bad = {}; say(''); return view(); }
  if (S.k === 'make') return dress();
  if (S.k === 'new') { S.i++; Object.assign(S, { m: null, t: -1, no: {}, miss: 0, end: false, re: null }); say(''); view(); }
});

/* ---------- ③ 만들기 ---------- */
function hurt(n, msg) { S.life = Math.max(10, S.life - n); S.hit = .4; tip(`${msg} <b>완성도 -${n}%</b>`); view(); }
function dress() {
  const bad = Object.keys(S.wear).find(k => S.wear[k] && !WEAR[k].ok), lack = Object.keys(WEAR).filter(k => WEAR[k].ok && !S.wear[k]);
  if (bad) { S.wear[bad] = 0; return hurt(5, WEAR[bad].no); }
  if (lack.length) return hurt(5, `아직 부족해요. ${{ goggle: '톱밥이 눈에 튈 수 있어요.', apron: '옷이 더러워지고 걸릴 수 있어요.', glove: '손을 다칠 수 있어요.' }[lack[0]]}`);
  step('saw');
}
function step(k) { S.step = k; drag = null; look(); say(''); view(); guide(talk('make', k)); }
const dusty = (x, y) => { for (let i = 0; i < 2; i++) S.dust.push({ x: x + Math.random() * 26 - 13, y: y + Math.random() * 16, vx: Math.random() * 60 - 30, vy: 20 + Math.random() * 50, t: 0 }); if (S.dust.length > 60) S.dust.splice(0, 20); };
const spot = e => { const b = cv.getBoundingClientRect(), k = Math.min(b.width / W, b.height / H); return [(e.clientX - b.left - (b.width - W * k) / 2) / k, (e.clientY - b.top - (b.height - H * k) / 2) / k]; };
let drag = null;
cv.addEventListener('pointerdown', e => {
  if (!S || guiding() || S.stage !== 'edit') return; const [x, y] = spot(e);
  if (S.k === 'guess' && !S.q.known && !S.run) { const i = Math.floor(x / (W / S.ps.length)); if (S.ps[i]) { stopPlay(); S.sel = i; view(); } return; }
  if (S.k !== 'make' || !cv.classList.contains('swipe')) return;
  e.preventDefault(); cv.setPointerCapture(e.pointerId); drag = { x, y, at: e.timeStamp, v: 0 }; say('');
  if (S.step === 'heat' && !(S.burn > 0)) S.on = true;
});
cv.addEventListener('pointermove', e => {
  if (!drag || !S || S.k !== 'make') return; const [x, y] = spot(e), dx = x - drag.x, dy = y - drag.y, dt = Math.max(4, e.timeStamp - drag.at) / 1000;
  if (S.step === 'saw' && S.cut < 1) {
    const to = clamp(S.saw + dy, SAW.top, SAW.low), mv = to - S.saw; S.saw = to; drag.v = drag.v * .6 + Math.abs(mv) / dt * .4;
    if (mv > 0 && !(S.jolt > 0)) { if (drag.v > SAW.fast) { S.jolt = .5; drag.v = 0; hurt(5, '톱이 튀었어요! 천천히 당기세요.'); } else { S.moved = 1; S.cut = Math.min(1, S.cut + mv / (SAW.low - SAW.top) * SAW.cut); if (Math.random() < .5) dusty(SAW.x, SAW.y0 + (SAW.y1 - SAW.y0) * S.cut); } }
  }
  if (S.step === 'sand') { S.pad = [clamp(x, 400, 600), clamp(y, 110, 390)]; if (Math.abs(S.pad[0] - 455) < 62) { const m = Math.hypot(dx, dy); S.rough = S.rough.map((r, i) => (r && Math.abs(S.pad[1] - 147 - i * 54) < 50 ? (r - m / 620 < .06 ? 0 : r - m / 620) : r)); if (m > 4 && S.rough.some(Boolean)) dusty(456, S.pad[1]); } }
  Object.assign(drag, { x, y, at: e.timeStamp });
});
const drop = () => {
  if (S && S.k === 'make' && S.step === 'heat' && S.on) { S.on = false; if (S.hot > HEAT.hi) scorch(); else if (S.hot >= HEAT.lo) { drag = null; return step('bend'); } else tip('아직 딱딱해요. 조금 더 데우세요.'); }
  if (S && S.k === 'make' && S.step === 'bend' && drag && S.ang > 12) tip('식기 전에 놓으면 다시 펴져요. 끝을 잡고 기다리세요.');
  drag = null;
};
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
function scorch() { S.on = false; S.burn = 1.8; hurt(15, '너무 오래 데워서 탔어요. 새 판으로 다시 해요.'); }
function work(dt) {
  S.hit = Math.max(0, (S.hit || 0) - dt); S.jolt = Math.max(0, S.jolt - dt); S.dust = S.dust.filter(d => { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; return d.t < 1.4; });
  if (S.step === 'saw' && S.cut >= 1) { S.off += dt * 70; if (S.off > 62) step('sand'); }
  if (S.step === 'sand' && S.rough.every(r => !r)) { S.wait = (S.wait || 0) + dt; if (S.wait > .7) { S.wait = 0; step('heat'); } }
  if (S.step === 'heat') { if (S.burn > 0) { S.burn -= dt; if (S.burn <= 0) { S.burn = 0; S.hot = 0; } } else if (S.on) { S.hot += dt / HEAT.sec; if (S.hot >= 1) { S.hot = 1; scorch(); } } else S.hot = Math.max(0, S.hot - dt * .05); }
  if (S.step === 'bend') {
    if (drag) { const a = clamp(Math.atan2(330 - drag.y, drag.x - 372) * 180 / Math.PI, -5, 110), aim = Math.abs(a - BEND) < 9 ? BEND : clamp(a, 0, 100); S.ang += clamp(aim - S.ang, -170 * dt, 170 * dt); if (Math.abs(S.ang - BEND) < 1.5 && aim === BEND) S.hold += dt / 1.5; else S.hold = 0; if (S.hold >= 1) { S.step = 'done'; S.a = 0; drag = null; look(); view(); } }
    else { S.hold = 0; S.ang = Math.max(0, S.ang - 60 * dt); }
    S.hot = Math.max(.25, .7 - S.hold * .5);
  }
  if (S.step === 'done') { S.a += dt; if (S.a > 1 && S.stage === 'edit') { win(starOf(S.life), '휴대폰 거치대를 완성했어요!', `완성도 ${S.life}%로 휴대폰 거치대를 만들었어요.`); view(); } }
}

/* ---------- 그리기 ---------- */
function shelf(g) {
  room(g); KEYS.forEach((k, i) => { const x = 82 + i * 134, on = S && S.k === 'new' && S.seen[k]; skin(g, box(x - 48, 262, 96, 110, 10), k, [x - 48, 262, 96, 110], 3.5); const n = NEW[k].name.split(' '); (n.length > 2 ? [n.slice(0, 2).join(' '), n[2]] : n).forEach((w, j) => tx(g, w, x, 420 + j * 26, 19, '#fff')); if (on) pill(g, '✓', x, 238, '#16a34a', 19); });
}
const VER = { tap: '#bf5029', water: '#1d6fb8', volt: '#a16207', heat: '#c2410c' };
const ticked = (dt, end) => { S.play.t += dt * SLOW; if (S.play.t < end) return false; S.play = null; return true; };
const SHOW = {

  guess(g, dt) {
    if (S.run) { S.run.t += dt; if (S.run.t >= DUR) { const t = S.run.test; S.re = { test: t, at: S.run.at }; S.run.at.forEach(i => { S.ps[i].seen[t] = 1; }); S.run = null; if (S.q.known) { book[t] = 1; if (Object.keys(book).length === 4) finish(true, '재료 수첩을 다 채웠어요!'); } view(); } }
    if (S.play && ticked(dt, DUR)) view();
    const known = S.q.known, n = S.ps.length, r = S.play || S.run; drawGuess(g, { ps: S.ps, run: r, sel: known ? -1 : S.sel, word, tag: i => (known ? { name: MAT[S.ps[i].k] } : { head: LETTER[i], name: S.ps[i].pick ? MAT[S.ps[i].pick] : '?', pick: S.ps[i].pick, ok: S.ps[i].show }) });
    if (!known) S.ps.forEach((p, i) => { if (r && r.at.includes(i)) return; Object.keys(p.seen).forEach((t, j) => pill(g, word(p.k, t), W / n * (i + .5), 292 - j * Math.max(44, zz(g, 19) * 1.95), VER[t], 19)
); });
  },
  use(g, dt) {
    if (S.play && ticked(dt * .85, USE_DUR)) view(); if (S.play) return DRAW[S.q.id](g, { put: S.play.put, t: S.play.t, bad: {}, T });
    if (S.t >= 0 && S.stage === 'edit') { S.t += dt * .85; if (S.t >= USE_DUR) { S.re = { put: { ...S.put } }; const bad = S.q.parts.filter(p => !p.ok.includes(S.put[p.k])); if (bad.length) { S.t = -1; bad.forEach(p => { S.bad[p.k] = p.no[S.put[p.k]]; }); tip(bad.length > 1 ? `${['', '', '두', '세'][bad.length]} 군데를 바꿔야 해요. 빨간 글을 읽어 보세요.` : '한 군데만 바꾸면 돼요. 빨간 글을 읽어 보세요.'); view(); } else { won = { ...S.put }; finish(S.tries === 1, S.q.done, S.q.done, '프라이팬, 전선, 버스 정류장에 알맞은 재료를 골랐어요.'); } } }
    DRAW[S.q.id](g, { put: S.put, t: S.t, bad: S.bad, T });
  },
  make(g, dt) { work(dt); const p = S.step === 'saw' ? S.cut : S.step === 'sand' ? 1 - S.rough.reduce((a, b) => a + b) / 5 : null, c = (STEP[S.step] || '완성') + (p == null ? '' : ` ${Math.round(p * 100)}%`); if (phase.textContent !== c) phase.textContent = c; drawMake(g, { ...S, T }); },
  new(g, dt) {
    if (S.play && ticked(dt, S.play.f === 'try' ? TRY_DUR + .5 : ASK_DUR)) view();
    if (S.play) { const { f, k, t } = S.play, o = SMART[S.i]; return f === 'try' ? TRY[k](g, Math.min(t, TRY_DUR), T) : ASK[o.id](g, { m: k, t, ok: k === o.ans, T }); }
    if (S.run) { S.run.t += dt; const { k, t } = S.run; TRY[k](g, Math.min(t, TRY_DUR), T); if (t >= TRY_DUR + .5) { S.run = null; S.seen[k] = 1; S.re = { f: 'try', k }; if (KEYS.every(q => S.seen[q])) { S.ask = true; guide(talk('new', 1)); } view(); } return; }
    if (!S.ask) return shelf(g); const o = SMART[S.i], ok = S.m === o.ans;
    if (S.t >= 0 && !S.end) { S.t += dt; if (S.t >= ASK_DUR) { S.re = { f: 'give', k: S.m }; if (ok) { S.end = true; S.star[S.i] = !S.miss; if (S.i === 4) { const n = S.star.filter(Boolean).length; win(n === 5 ? 3 : n >= 3 ? 2 : 1, '다섯 가지 부탁을 모두 해결했어요!', `부탁 다섯 가지 가운데 ${n}가지를 한 번에 해결했어요.`); } else say(o.yes + (S.star[S.i] ? ' ⭐' : ''), 'ok'); } else { S.miss++; S.no[S.m] = 1; S.t = ASK_DUR; tip(o.no); S.m2 = S.m; S.m = null; S.t = -1; } view(); } }
    ASK[o.id](g, { m: S.m, t: S.end ? 9 : S.t, ok, T });
  }
};
function draw(dt) { if (!S) return; const d = guiding() ? 0 : dt; T += d; const g = cv.getContext('2d'); if (!cv.width) return; begin(g, cv.width, cv.height); SHOW[S.k](g, d); }
page.start();
