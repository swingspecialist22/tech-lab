/* 기술 실습실 · 생명기술 › 미래 병원 (화면)
   ① 수술 로봇 surgery.js ② 캡슐 로봇 capsule.js ③ 로봇 손 hand.js ④ AI 의사 도우미 scan.js. 함께 쓰는 것 kit.js, 안내 창 guide.js, 미션 틀 construct/page.js, 모양은 .md-
   게임마다 세 판이고 판마다 별 하나. 저장: star(게임마다 가장 많이 받은 별) */
import { $, clamp, makePage } from '../construct/page.js';
import { guide, guiding, guideWhenFree } from '../guide.js';
import { W, H, begin, tiny, kid, line, box, fill, dot, tx } from './kit.js';
import * as surgery from './surgery.js';
import * as capsule from './capsule.js';
import * as hand from './hand.js';
import * as scan from './scan.js';

const GAME = { arm: surgery, pill: capsule, hand, ai: scan };
const MISSIONS = [
  { key: 'arm', name: '① 수술 로봇', text: '떨리는 손과 로봇 팔로 과일 껍질을 꿰매 보세요.', learn: ['수술 로봇은 의사의 손을 <b>작게 줄여서</b> 따라 하고 <b>떨림을 막아 줘요</b>.', '로봇이 혼자 수술하는 것이 아니라 <b>의사가 조종해요</b>.'] },
  { key: 'pill', name: '② 캡슐 로봇', text: '자석으로 알약 카메라를 움직여 아픈 곳을 찍으세요.', learn: ['알약처럼 <b>삼키는 카메라</b>로 배를 열지 않고 몸속을 볼 수 있어요.', '자석을 옮겨 캡슐을 움직이고, 찍은 사진은 의사가 살펴봐요.'] },
  { key: 'hand', name: '③ 로봇 손', text: '팔 근육의 신호로 로봇 손을 움직여 하루를 보내세요.', learn: ['근육에 힘을 주면 나오는 <b>약한 전기 신호</b>를 읽어 로봇 손을 움직여요.', '손끝 센서가 <b>미끄러짐과 누르는 힘</b>을 알려 줘서 알맞게 잡을 수 있어요.'] },
  { key: 'ai', name: '④ AI 의사 도우미', text: '가슴 사진에서 하얀 점을 찾고 AI와 비교해 보세요.', learn: ['AI는 사진에서 <b>이상해 보이는 곳을 찾아</b> 의사에게 알려 줘요.', 'AI도 틀릴 때가 있어서 <b>마지막 판단은 의사가</b> 해요.'] }
];
const RANK = [[0, '🔰 견습 의료 기술자'], [4, '🩺 의료 기술자'], [8, '🤖 의료 로봇 전문가'], [12, '🏥 미래 병원장']], stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const TALL = { arm: 660, pill: 640, hand: 650, ai: 630 }; // 세로 화면에서 판 말고 다른 것이 차지하는 높이
const ctl = $('ctl'), run = $('run'), phase = $('phase'), seen = {};
let S = null, T = 0, store = null, G = null;
const page = makePage({ prefix: 'med', missions: MISSIONS, aspect: .72, single: w => (w > 480 ? clamp((innerHeight - (S ? TALL[S.k] + (S.i && /arm|hand/.test(S.k) ? 42 : 0) : 620)) / w, .44, .72) : .78), enter: k => open(k), reset: k => { seen[k] = 0; open(k); }, draw });
store = page.store;
const { say, solve, cv } = page;

/* ---------- 안내 창 ---------- */
function pic(f, zoom = .84, cx = 350, cy = 252) { const c = document.createElement('canvas'); c.width = 600; c.height = 380; const g = c.getContext('2d'); begin(g, 600, 380); g.setTransform(zoom, 0, 0, zoom, 300 - cx * zoom, 190 - cy * zoom); tiny(16, () => f(g)); return `<img src="${c.toDataURL('image/jpeg', .86)}" alt="">`; }
const cut = (i, o) => g => surgery.draw(g, surgery.demo(i, o), 1.3);
const wavy = k => Array.from({ length: 60 }, (_, i) => [i * 2 - 60 + Math.sin(i * .2) * 14 + Math.sin(i * 2.4) * 9 * k, Math.cos(i * .16) * 20 + Math.cos(i * 2.9) * 9 * k, (i * 2 - 60 + Math.sin(i * .2) * 14) / 3, Math.cos(i * .16) * 7]);
const cap = (i, o, p) => g => { const s = capsule.fresh(i); Object.assign(s, { hold: true }, o); if (p) p(s); capsule.draw(g, s, 1.3); };
const mus = (k, o = {}) => g => { const s = hand.fresh(0), m = hand.MOVE[k]; Object.assign(s, { play: { k, t: 1 }, last: k, c: 1, sig: Array.from({ length: 150 }, (_, i) => { const on = i % 74 < 48 ? 1 : .05; return [m[1] * on, m[2] * on, (i * 37 % 100) / 100, (i * 61 % 100) / 100]; }) }, o); hand.draw(g, s); };
const grip = (i, o) => g => { const s = hand.fresh(i); Object.assign(s, o); hand.draw(g, s); };
const ray = (i, kind, o = {}) => g => { const s = scan.fresh(i); s.ps[0] = scan.photo(kind); const p = s.ps[0]; Object.assign(s, { mark: o.mark ? p.spot || p.cross : null, fb: o.fb ? { ok: true, t: 0 } : null }); scan.draw(g, s); };
const ward = g => scan.draw(g, scan.fresh(2)); // 기준은 처음 값 그대로(답을 보여 주지 않게)
const bed = g => { g.fillStyle = '#dcebea'; g.fillRect(-600, 0, 1900, 504); g.fillStyle = '#8fb7c4'; g.fillRect(-600, 440, 1900, 90); kid(g, 200, 446, 1.35, { mood: 'so', arms: [[-10, -104], [10, -104]] }); fill(g, box(400, 196, 190, 96, 48), '#f8fafb', '#3f5563', 6); g.save(); g.clip(box(400, 196, 190, 96, 48)); g.fillStyle = '#3b82c4'; g.fillRect(390, 190, 104, 110); g.restore(); g.strokeStyle = '#3f5563'; g.lineWidth = 6; g.stroke(box(400, 196, 190, 96, 48)); dot(g, 546, 244, 25, '#1f2d38'); dot(g, 553, 237, 8, '#fff'); tx(g, '카메라', 546, 326, 22); line(g, [[372, 244], [270, 214]], '#94a3b8', 6); line(g, [[288, 206], [268, 213], [282, 229]], '#94a3b8', 6); };
const TALK = {
  arm: [
    [{ tag: '지금 수술대에는', t: '껍질이 찢어진 포도가 있어요', p: '크게 확대해서 보고 있어요.', a: () => pic(cut(0, { p: [900, 900], tip: [900, 900] }), .9, 350, 262) }, { t: '손으로 꿰매 보세요', p: '바늘을 끌어 반짝이는 점에 잠깐 멈추면 한 땀이 돼요. 손이 떨려서 쉽지 않아요.', a: () => pic(cut(0, { done: 2, hold: true, p: [300, 240], tip: [300, 240] }), 1, 380, 280) }],
    [{ t: '손으로는 어려웠어요', p: '손이 조금만 떨려도 바늘은 크게 흔들려요.', a: () => pic(cut(0, { done: 2, hold: true, p: [306, 214], tip: [306, 214], juice: [{ x: 260, y: 200, t: .6 }, { x: 330, y: 330, t: 1 }] }), 1, 360, 270) }, { t: '로봇 팔을 맞춰 보세요', p: '움직임을 얼마나 줄일지, 떨림을 막을지 고르고 수술을 시작해요.', a: () => pic(cut(1, { done: 4, hold: true, p: [370, 226], tip: [370, 226], trace: wavy(1) }), .84, 350, 270) }],
    [{ t: '포도를 꿰맸어요', p: '로봇이 손을 작게 따라 하고 떨림을 막아 줬어요.', a: () => pic(cut(1, { done: 8, p: [560, 170], tip: [560, 170], trace: wavy(1) }), .84, 350, 262) }, { t: '더 작은 블루베리예요', p: '더 크게 확대해서 조금만 움직여도 멀리 가요. 설정을 다시 맞춰 보세요.', a: () => pic(cut(2, { p: [250, 200], tip: [250, 200] }), .84, 350, 262) }]],
  pill: [
    [{ tag: '배가 아픈 환자가', t: '알약 카메라를 삼켰어요', p: '알약 속에 작은 카메라와 빛이 들어 있어요.', a: () => pic(bed, .84, 350, 250) }, { t: '자석으로 캡슐을 움직이세요', p: '자석을 배에 가까이 대면 떠오르고, 멀리 떼면 가라앉아요. ? 자리를 모두 찍어 보세요.', a: () => pic(cap(0, { m: [330, 100], p: [330, 250] }), .84, 370, 250) }],
    [{ t: '캡슐을 잘 움직였어요', p: '아픈 곳을 찍고 출구까지 갔어요.', a: () => pic(cap(0, { m: [600, 78], p: [612, 292] }, s => s.items.forEach(o => { o.got = true; })), .84, 400, 250) }, { t: '이제 표시가 없어요', p: '빛을 비춰 가며 찾으세요. 물방울이나 밥알은 아픈 곳이 아니에요.', a: () => pic(cap(1, { m: [250, 70], p: [250, 320] }), .84, 370, 260) }],
    [{ t: '숨은 곳을 모두 찾았어요', p: '아픈 곳만 골라서 찍었어요.', a: () => pic(cap(1, { m: [600, 78], p: [600, 292] }, s => s.items.forEach(o => { o.got = true; })), .84, 370, 260) }, { t: '위가 꿈틀거려요', p: '위가 움직이면서 캡슐을 밀어요. 밀려도 자석으로 다시 데려오세요.', a: () => pic(cap(2, { m: [420, 80], p: [400, 330], t: 1.5 }), .84, 370, 260) }]],
  hand: [
    [{ tag: '손을 잃은 사람도', t: '팔 근육은 남아 있어요', p: '손을 움직이려고 하면 팔 근육에서 약한 전기 신호가 나와요.', a: () => pic(mus('open', { play: null, last: 'open', c: 0 }), .9, 330, 250) }, { t: '신호를 하나씩 살펴보세요', p: '손동작마다 안쪽 근육과 바깥쪽 근육의 신호가 달라요.', a: () => pic(mus('fist'), .84, 350, 262) }],
    [{ t: '신호를 모두 알아들었어요', p: '로봇 손이 생각한 대로 움직여요.', a: () => pic(mus('pinch'), .84, 350, 262) }, { t: '이번에는 힘을 맞추세요', p: '단추를 꾹 누르면 힘이 세져요. 초록 칸에 머물러야 들 수 있어요.', a: () => pic(grip(1, { f: 45, good: .8 }), .84, 380, 262) }],
    [{ t: '힘을 잘 맞췄어요', p: '달걀은 살살, 아령은 세게 쥐었어요.', a: () => pic(grip(1, { j: 1, f: 26, st: 'end' }), .84, 380, 252) }, { t: '하루를 함께 보내세요', p: '손동작을 먼저 고르고 힘을 맞춰요. 초록 칸이 없으니 손끝 센서를 보세요.', a: () => pic(grip(2, {}), .84, 380, 262) }]],
  quiz: [{ t: '신호 수첩을 채웠어요', p: '손동작마다 신호가 달랐어요.', a: () => pic(mus('open'), .84, 350, 262) }, { t: '이제 신호만 보고 맞히세요', p: '어느 쪽 근육이 더 큰지 보고, 어떤 손동작인지 고르면 돼요.', a: () => pic(mus('fist', { play: null, quiz: ['fist'], q: 0, c: 0 }), .84, 350, 262) }],
  ai: [
    [{ tag: '오늘 할 일은', t: '가슴 사진 여섯 장 보기예요', p: '진짜 환자 사진이 아니라 그림이에요.', a: () => pic(ray(0, 'clean'), .84, 350, 252) }, { t: '하얀 동그란 점을 찾으세요', p: '한 장에 15초예요. 눌러서 돋보기로 확인하고, 없으면 없다고 하세요.', a: () => pic(ray(0, 'hit', { mark: 1 }), .84, 350, 252) }],
    [{ t: '혼자서 사진을 다 봤어요', p: '흐린 점은 놓치기 쉬워요.', a: () => pic(ray(0, 'hit', { mark: 1, fb: 1 }), .84, 350, 252) }, { t: 'AI가 도와줘요', p: '이상해 보이는 곳에 노란 상자를 그려요. AI도 틀릴 수 있으니 돋보기로 꼭 확인하세요.', a: () => pic(ray(1, 'hit'), .84, 350, 252) }],
    [{ t: 'AI와 함께 사진을 봤어요', p: 'AI가 놓치거나 잘못 짚은 사진도 있었어요.', a: () => pic(ray(1, 'false', { mark: 1 }), .84, 350, 252) }, { t: 'AI 알림 기준을 정하세요', p: '기준이 높으면 놓치고, 낮으면 알림이 너무 많아요. 알맞은 점수를 찾아보세요.', a: () => pic(ward, .84, 350, 270) }]]
};
const talk = p => { const [a, b] = p; return { did: { ...a, art: a.a() }, next: { ...b, art: b.a() } }; };
const here = () => (S.k === 'hand' && S.g.quiz ? TALK.quiz : TALK[S.k][S.i]);
$('ask').addEventListener('click', () => S && guide(talk(here())));

/* ---------- 열기와 마치기 ---------- */
const api = { say, tip: m => say('💡 ' + m), view: () => view(), guide: k => guide(talk(TALK[k])), finish };
function open(k) {
  G = GAME[k]; S = { k, star: [], mem: {} }; round(0);
  if (!seen[k]) guideWhenFree(() => talk(here()), () => S && S.k === k && !S.i && !seen[k] && (seen[k] = 1));
}
function round(i) { S = { k: S.k, star: S.star, mem: S.mem, i, stage: 'edit', g: G.fresh(i, S.mem) }; grab = null; say(''); look(); rank(); view(); }
const look = () => { cv.classList.toggle('swipe', G.swipe(S.g)); $('work').classList.toggle('up', S.k === 'arm' || S.k === 'ai'); $('work').classList.toggle('low', S.k === 'pill'); };
function finish(star, msg, all, mine) {
  S.stage = 'ok'; S.star[S.i] = !!star; grab = null;
  if (S.i < 2) say(`${msg} ${star ? '⭐ 별을 받았어요!' : ''}`, 'ok');
  else { const n = Math.max(1, S.star.filter(Boolean).length); S.last = true; solve(`${all} 🎉 ${stars(n)}`, mine); const s = store.get('star', {}); if (n > (s[S.k] || 0)) { s[S.k] = n; store.set('star', s); } rank(true); }
  view();
}
function rank(pop) {
  const s = store.get('star', {}), all = MISSIONS.reduce((t, m) => t + (s[m.key] || 0), 0), r = RANK.filter(([n]) => all >= n).pop(), up = RANK.find(([n]) => n > all), el = $('rank');
  el.innerHTML = `<b>${r[1]}</b><span class="st">${stars(s[S.k] || 0)}</span><small>${up ? `별 ${all}/12 · 승급까지 ${up[0] - all}개` : '별 12/12'}</small>`;
  el.classList.remove('pop'); if (pop) { void el.offsetWidth; el.classList.add('pop'); }
}

/* ---------- 오른쪽 칸 ---------- */
let html = '';
function view() {
  if (!S || !S.g) return; const edit = S.stage === 'edit', v = G.view(S.g, edit), ok = !edit;
  const h = `<div class="ct-town">${G.NAMES.map((n, i) => `<span class="${i === S.i ? 'on' : ''}">${S.star[i] != null ? (S.star[i] ? '⭐' : '✓') : ''} ${n}</span>`).join('')}</div>` + v.ctl + (ok && !S.last && !S.star[S.i] ? '<div class="ct-btns"><button class="btn sm" data-do="again">⭐ 별 받으러 다시 하기</button></div>' : '');
  if (h !== html) { html = h; ctl.innerHTML = h; }
  const text = ok ? (S.last ? '↻ 다시 하기' : '다음 판 ▶') : v.run; run.hidden = !text; run.textContent = text || ''; run.disabled = !ok && !!v.off; chip(); page.later();
}
const chip = () => { const c = S.stage === 'ok' ? '완료' : G.chip(S.g); if (phase.textContent !== c) phase.textContent = c; };
ctl.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const [f, x] = b.dataset.do.split(' '); if (f === 'again') return round(S.i); G.act[f](S.g, x, api); view(); });
ctl.addEventListener('input', e => { if (e.target.id === 'cut') { scan.slide(S.g, e.target.value); $('cutV').textContent = e.target.value + '점'; } });
ctl.addEventListener('change', e => { if (e.target.id === 'cut') view(); });
run.addEventListener('click', () => { if (S.stage === 'ok') { if (S.last) return open(S.k); round(S.i + 1); return guide(talk(here())); } G.run(S.g, api); });
/* 꾹 누르기 단추: 손을 어디서 떼든 풀린다 */
ctl.addEventListener('pointerdown', e => { if (e.target.closest('#hold')) { e.preventDefault(); G.down(S.g); } });
ctl.addEventListener('contextmenu', e => { if (e.target.closest('#hold')) e.preventDefault(); });
const free = () => { if (grab) grab = null; if (S && S.g) G.up(S.g); };
['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, free));

/* ---------- 판에서 끌고 누르기 ---------- */
let grab = null;
const spot = e => { const b = cv.getBoundingClientRect(), k = Math.min(b.width / W, b.height / H); return [(e.clientX - b.left - (b.width - W * k) / 2) / k, (e.clientY - b.top - (b.height - H * k) / 2) / k]; };
cv.addEventListener('pointerdown', e => { if (!S || guiding() || S.stage !== 'edit') return; const p = spot(e); if (G.swipe(S.g)) { e.preventDefault(); cv.setPointerCapture(e.pointerId); grab = p; } G.down(S.g, ...p); if (S.k === 'ai') { say(''); view(); } });
cv.addEventListener('pointermove', e => { if (!grab || !S || guiding()) return; const p = spot(e); G.move(S.g, p[0] - grab[0], p[1] - grab[1]); grab = p; });
/* 자판: 화살표로 바늘·자석 옮기기, 스페이스로 찍기·힘 주기 */
const ARROW = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, -9], ArrowDown: [0, 9] };
addEventListener('keydown', e => {
  if (!S || guiding() || S.stage !== 'edit' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const a = ARROW[e.key];
  if (a && (S.k === 'arm' || S.k === 'pill')) { e.preventDefault(); G.down(S.g); G.move(S.g, ...a); }
  if (e.code === 'Space' && !/^(BUTTON|SUMMARY|A)$/.test(e.target.tagName)) { if (S.k === 'pill') { e.preventDefault(); if (!e.repeat) G.run(S.g, api); } if (S.k === 'hand' && S.i) { e.preventDefault(); G.down(S.g); } }
});
addEventListener('keyup', e => { if (ARROW[e.key] || e.code === 'Space') free(); });

function draw(dt) { if (!S || !S.g || !cv.width) return; const d = guiding() ? 0 : dt; T += d; if (d) G.tick(S.g, d, api); if (S.stage === 'edit') chip(); const g = cv.getContext('2d'); begin(g, cv.width, cv.height); G.draw(g, S.g, T); }
page.start();
