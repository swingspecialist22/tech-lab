/* 기술 실습실 · 건설 › 탄소 제로 도시 만들기 (화면)
   ① 버스 길 ② 바람길 ③ 빗물 ④ 탄소 제로. 지도와 계산 data.js, 그림 art.js, 안내 창 guide.js, 미션 틀 construct/page.js, 모양은 .ct-
   ①②③은 동네 세 곳을 차례로 풀고, 별 기준을 지킨 동네 수만큼 별을 받는다. 저장: star(게임마다 가장 많이 받은 별) */
import { $, makePage } from '../construct/page.js';
import { guide, guiding, guideWhenFree } from '../guide.js';
import { BUS, WIND, RAIN, ZERO, TOOL, CARBON, PEOPLE, isRoad, near, riders, sum, hot, tall, flow, cut, carbon, rc } from './data.js';
import { W, H, P, TALL, begin, cellAt, bodyAt, drawBus, drawWind, drawRain, drawZero, heights, pill } from './art.js';

const MISSIONS = [
  { key: 'bus', name: '① 버스 길 내기', text: '많은 사람이 탈 수 있게 버스 길을 그으세요.', learn: ['버스 한 대에 여럿이 타면 <b>자동차가 줄고</b> 탄소도 줄어요.', '브라질 <b>쿠리치바</b>는 버스가 편해서 열 명 가운데 아홉 명쯤이 대중교통을 타요.'] },
  { key: 'wind', name: '② 바람길 열기', text: '건물을 옮겨 산바람이 모든 집에 닿게 하세요.', learn: ['도시를 식히려고 비워 둔 바람의 길을 <b>바람길</b>이라고 해요.', '독일 <b>프라이부르크</b>는 바람길과 작은 물길로 도시를 시원하게 해요.'] },
  { key: 'rain', name: '③ 빗물 잡기', text: '물길을 보고 빗물 정원을 놓아 집을 지키세요.', learn: ['아스팔트에는 물이 스며들지 못해서 비가 오면 물이 한곳에 몰려요.', '영국 <b>베드제드</b>는 빗물을 모아 깨끗하게 한 뒤 다시 써요.'] },
  { key: 'zero', name: '④ 탄소 제로 도시', text: '코인을 아껴 쓰며 탄소 구름을 0으로 만드세요.', learn: ['나오는 탄소를 먼저 줄이고, 남은 탄소는 <b>숲</b>이 흡수하게 해요.', '환경을 지키면서 오래오래 살 수 있는 도시를 <b>지속가능한 도시</b>라고 해요.'] }
];
const RANK = [[0, '🌱 새내기 설계사'], [4, '🚌 믿음직한 설계사'], [8, '🌳 솜씨 좋은 설계사'], [12, '🏆 탄소 제로 설계사']], stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const ctl = $('ctl'), run = $('run'), phase = $('phase'), LIST = { bus: BUS, wind: WIND, rain: RAIN, zero: [ZERO] }, OY = { bus: 78, wind: 82, rain: 104, zero: 82 }, SKY = { bus: ['#e6f3fb', '#f4f7ee'], wind: ['#e3f2fb', '#f6f4e6'], rain: ['#cfdde8', '#e9efe6'] };
let S = null, T = 0, fx = [], store = null, won = null; const seen = {};
const page = makePage({ prefix: 'city', missions: MISSIONS, aspect: .75, single: w => (w > 480 ? .75 : .94), enter: k => open(k), reset: k => { seen[k] = 0; open(k); }, draw });
store = page.store;
const { say, solve, cv } = page, tip = m => say('💡 ' + m), last = () => S.i === LIST[S.k].length - 1;

/* ---------- 안내 창 ---------- */
function pic(k, s, zoom, cx, cy) { // 도시의 한 부분을 크게 그린 그림
  const c = document.createElement('canvas'); c.width = 600; c.height = 380; const g = c.getContext('2d'); begin(g, 600, 380, OY[k], SKY[k] || SKY.bus);
  g.setTransform(zoom, 0, 0, zoom, 300 - cx * zoom, 190 - cy * zoom); ({ bus: drawBus, wind: drawWind, rain: drawRain, zero: drawZero })[k](g, { t: 1.3, label: false, ...s }); return `<img src="${c.toDataURL('image/jpeg', .86)}" alt="">`;
}
const NOW = '지금 이 도시는', bare = { line: {}, at: {} }, ALL = carbon(bare).out;
const ART = {
  bus: i => { const b = BUS[i], p = i ? [b.at] : [7, 8, 9, 10]; return [i && won ? pic('bus', { m: won.m, path: won.path, on: riders(won.m, won.path), go: 3 }, .84, 350, 235) : pic('bus', { m: b.map, path: [b.at], on: new Set() }, 1.15, 350, 235), pic('bus', { m: b.map, path: p, on: riders(b.map, i ? [] : p), next: i ? near(b.at).filter(j => isRoad(b.map, j)) : null }, i ? .84 : 1.7, 350, i ? 235 : 165)]; },
  wind: i => [pic('wind', { m: i && won ? won.m : WIND[0].map, sel: -1 }, i ? .84 : 1, i ? 350 : 330, i ? 235 : 215), pic('wind', { m: WIND[i].map, sel: i ? -1 : WIND[0].map.indexOf('A') }, i ? .84 : 1.35, i ? 350 : 250, i ? 235 : 200)],
  rain: i => { const q = RAIN[0], n = RAIN[i]; return [i && won ? pic('rain', { ...won, show: 1 }, .84, 350, 250) : pic('rain', { q, put: {}, res: flow(q), show: 1, over: true, rain: 1 }, 1.05, 350, 280), pic('rain', { q: n, put: {}, res: flow(n), show: 0, rain: 1 }, .84, 350, 250)]; },
  zero: () => [pic('zero', { put: bare, label: true }, 1.2, 350, 215), pic('zero', { put: { line: { r1: 1, r3: 1, c3: 1, r5: 1, c1: 1, c5: 1 }, at: {} }, label: false }, 1.2, 350, 235)]
};
const TALK = {
  bus: [
    [{ tag: NOW, t: '자동차가 너무 많아요', p: '한 사람씩 자동차를 타서 탄소가 많이 나와요.' }, { t: '버스 길을 그으세요', p: '초록 버스에서 시작해 길을 따라 끌어요. 길 옆 건물 사람들이 버스를 타요.' }],
    [{ t: '첫 버스가 달려요', p: '버스를 탄 만큼 자동차가 줄었어요.' }, { t: '이번에는 강이 있어요', p: '길이 이어진 곳으로만 강을 건널 수 있어요.' }],
    [{ t: '강 건너까지 이었어요', p: '강 건너 사람들도 버스를 타요.' }, { t: '버스 길이 가장 길어요', p: '이번에는 역이 앞쪽에 있어요. 사람이 많은 건물을 먼저 찾아보세요.' }]],
  wind: [
    [{ tag: NOW, t: '집이 너무 더워요', p: '높은 건물이 시원한 산바람을 막고 있어요.' }, { t: '바람길을 열어 주세요', p: '아파트나 집을 누른 다음, 옮길 빈 땅을 눌러요.' }],
    [{ t: '바람길이 열렸어요', p: '산바람이 집집마다 닿아요.' }, { t: '아파트가 많은 동네예요', p: '높은 건물 뒤로는 바람이 못 가요. 어디에 두면 좋을까요?' }],
    [{ t: '여기도 시원해졌어요', p: '바람이 줄마다 지나가요.' }, { t: '병원은 옮길 수 없어요', p: '병원은 그대로 두고 다른 건물을 옮겨 보세요.' }]],
  rain: [
    [{ tag: NOW, t: '비가 오면 집이 잠겨요', p: '아스팔트에는 빗물이 스며들지 않아요.' }, { t: '먼저 비를 내려 보세요', p: '물이 어디로 흐르는지 보고, 빗물 정원을 놓을 곳을 정해요.' }],
    [{ t: '빗물 정원이 집을 지켰어요', p: '흙과 풀이 빗물을 머금었어요.' }, { t: '이번에는 큰비가 와요', p: '빗물 정원 2개로 집을 모두 지키세요.' }],
    [{ t: '큰비도 막았어요', p: '물길 두 곳에서 물을 줄였어요.' }, { t: '연못에 물도 모아요', p: '집을 지키면서 연못에 물을 12통 이상 모으세요. 모은 물은 다시 써요.' }]],
  zero: [[{ tag: NOW, t: '탄소 구름이 가득해요', p: '건물과 자동차에서 구름이 나와요.' }, { t: '구름을 0으로 만드세요', p: '도구를 고르고 도시를 눌러요. 다시 누르면 취소돼요.' }]]
};
const talk = (k, i) => { const [did, next] = TALK[k][i], [a, b] = ART[k](i); return { did: { ...did, art: a }, next: { ...next, art: b } }; };
$('ask').addEventListener('click', () => S && guide(talk(S.k, S.i)));

/* ---------- 동네 열기와 마치기 ---------- */
function open(k) { S = { k, i: 0, star: [], sum: 0 }; round(0); if (!seen[k]) guideWhenFree(() => talk(k, 0), () => S && S.k === k && !S.i && !seen[k] && (seen[k] = 1)); }
function round(i) {
  const q = LIST[S.k][i]; S = { k: S.k, star: S.star, i, q, stage: 'edit', a: 0 }; fx = []; say('');
  if (S.k === 'bus') S.path = [q.at];
  if (S.k === 'wind') Object.assign(S, { m: q.map.slice(), hist: [], sel: -1, drop: -1, dt: 9 });
  if (S.k === 'rain') Object.assign(S, { put: {}, tool: 'garden', n: 0, res: flow(q), show: 0, over: false, high: heights(q) });
  if (S.k === 'zero') Object.assign(S, { put: { line: {}, at: {} }, tool: 'bus' });
  cv.classList.toggle('swipe', S.k === 'bus'); rank(); view(); // 버스 길만 끌어서 긋는다
}
function next() { const { k, i } = S; round(i + 1); guide(talk(k, i + 1)); }
function finish(star, msg, all, mine) { // star: 이 동네에서 별을 받는지
  S.stage = 'ok'; S.star[S.i] = star;
  won = { bus: () => ({ m: S.q.map, path: S.path.slice() }), wind: () => ({ m: S.m.slice() }), rain: () => ({ q: S.q, put: { ...S.put }, res: S.res }), zero: () => null }[S.k](); // 다음 안내 창에 보여 줄 방금 만든 동네
  if (!last()) say(`${msg} ${star ? '⭐ 별을 받았어요!' : ''}`, 'ok');
  else { const n = S.k === 'zero' ? star : Math.max(1, S.star.filter(Boolean).length); solve(`${all} 🎉 ${stars(n)}`, mine); award(S.k, n); }
  view();
}
function award(k, n) { const s = store.get('star', {}); if (n > (s[k] || 0)) { s[k] = n; store.set('star', s); } rank(true); }
function rank(pop) {
  const s = store.get('star', {}), all = MISSIONS.reduce((t, m) => t + (s[m.key] || 0), 0), r = RANK.filter(([n]) => all >= n).pop(), up = RANK.find(([n]) => n > all), el = $('rank');
  el.innerHTML = `<b>${r[1]}</b><span class="st">${stars(s[S.k] || 0)}</span><small>${up ? `별 ${all}/12 · 승급까지 ${up[0] - all}개` : '별 12/12'}</small>`;
  el.classList.remove('pop'); if (pop) { void el.offsetWidth; el.classList.add('pop'); }
}

/* ---------- 오른쪽 칸 ---------- */
const towns = () => `<div class="ct-town">${LIST[S.k].map((q, i) => `<span class="${i === S.i ? 'on' : ''}">${S.star[i] != null ? (S.star[i] ? '⭐' : '✓') : ''} ${i + 1}번 동네</span>`).join('')}</div>`;
const row = (name, val, sub = '') => `<div class="ct-row"><span>${name}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
const gauge = (v, need, max) => `<div class="ct-bar${v >= need ? ' ok' : ''}"><i style="width:${Math.min(100, v / max * 100)}%"></i><u style="left:${need / max * 100}%"></u></div>`;
const btn = (act, text, off) => `<button class="btn sm" data-do="${act}"${off ? ' disabled' : ''}>${text}</button>`;
const again = () => (S.stage === 'ok' && !S.star[S.i] ? `<div class="ct-btns">${btn('again', '⭐ 별 받으러 다시 하기')}</div>` : '');
const VIEW = {
  bus() {
    const q = S.q, n = sum(q.map, riders(q.map, S.path)), e = S.stage === 'edit';
    return { chip: `버스에 탄 사람 ${n}명`, hot: false, run: e ? '🚌 버스 출발' : S.stage === 'run' ? '달리는 중' : '', off: !e || n < q.need,
      ctl: row('버스에 탄 사람', n + '명', `목표 ${q.need}명, 별 ${q.star}명`) + gauge(n, q.need, q.star) + row('버스 길', `${S.path.length} / ${q.len}칸`) + (e ? `<div class="ct-btns">${btn('back', '↶ 한 칸 지우기', S.path.length < 2)}${btn('clear', '모두 지우기', S.path.length < 2)}</div>` : '') };
  },
  wind() {
    const n = hot(S.m).length, all = hot(S.q.map).length, e = S.stage === 'edit';
    return { chip: n ? `더운 집 ${n}채` : '모두 시원해요', hot: n > 0,
      ctl: row('더운 집', n + '채', '모두 식히면 통과') + gauge(all - n, all, all) + row('건물 옮기기', S.hist.length + '번', `${S.q.moves}번 안에 하면 별`) + (e ? `<div class="ct-btns">${btn('undo', '↶ 되돌리기', !S.hist.length)}</div>` : '') };
  },
  rain() {
    const q = S.q, e = S.stage === 'edit', cnt = k => Object.values(S.put).filter(v => v === k).length, item = (k, em, name, text) => `<button data-do="tool ${k}" class="${S.tool === k ? 'on' : ''}"${e ? '' : ' disabled'}><i>${em}</i><b>${name}<small>${text}</small></b><em>${q[k] - cnt(k)}개</em></button>`;
    return { chip: S.stage === 'run' ? '비가 내려요' : S.over ? (S.res.wet.length ? `잠긴 집 ${S.res.wet.length}채` : '모두 안전해요') : '비 오기 전', hot: S.over && S.res.wet.length > 0, run: e ? '🌧️ 비 내리기' : S.stage === 'run' ? '비가 내리는 중' : '', off: !e,
      ctl: (S.stage === 'ok' ? '' : `<div class="ct-tool">${item('garden', '🌷', '빗물 정원', '흐르는 물을 머금어 줄여요')}${q.pond ? item('pond', '💧', '연못', '흘러온 물을 모두 모아요') : ''}</div>`) + row('비 내린 횟수', S.n + '번', `${q.tries}번 안에 지키면 별`) + (q.keep ? row('모은 물', (S.over ? S.res.kept : 0) + '통', `목표 ${q.keep}통`) : '') };
  },
  zero() {
    const c = carbon(S.put), e = S.stage === 'edit';
    return { chip: c.now ? `남은 탄소 구름 ${c.now}개` : '탄소 제로!', hot: c.now > 0, run: e ? '🏙️ 도시 완성' : '', off: c.now > 0,
      ctl: (e ? `<div class="ct-tool five">${Object.entries(TOOL).map(([k, o]) => `<button data-do="tool ${k}" class="${S.tool === k ? 'on' : ''}"${e ? '' : ' disabled'}><i>${o.e}</i><b>${o.name}<small>${o.text}</small></b><em>🪙${o.cost}</em></button>`).join('')}</div>` : row('줄인 구름', ALL - c.out + '개') + row('숲이 흡수한 구름', c.out + '개')) + `<p class="ct-hint">${e ? TOOL[S.tool].text : ''}</p><div class="ct-coin"><span>남은 코인 <b>🪙 ${ZERO.coin - c.cost}</b></span><small>6개 이상 남기면 별 3개</small></div>` };
  }
};
let html = '';
function view() {
  const v = VIEW[S.k](), ok = S.stage === 'ok', h = (S.k === 'zero' ? '' : towns()) + v.ctl + (S.k === 'zero' ? '' : again());
  if (h !== html) { html = h; ctl.innerHTML = h; }
  phase.textContent = v.chip; phase.classList.toggle('hot', !!v.hot);
  const text = ok ? (last() ? '↻ 다시 하기' : '다음 동네 ▶') : v.run; run.hidden = !text; run.textContent = text || ''; run.disabled = !ok && !!v.off; page.later();
}
ctl.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const [f, x] = b.dataset.do.split(' '); ACT[f](x); });
const ACT = {
  back() { S.path.pop(); say(''); view(); }, clear() { S.path.length = 1; say(''); view(); }, again() { round(S.i); }, tool(k) { S.tool = k; say(''); view(); },
  undo() { S.m = S.hist.pop(); S.sel = -1; S.drop = -1; say(''); view(); }
};
run.addEventListener('click', () => {
  if (S.stage === 'ok') return last() ? open(S.k) : next();
  if (S.k === 'bus') { S.stage = 'run'; S.a = 0; say(''); }
  if (S.k === 'rain') { S.stage = 'run'; S.a = 0; S.n++; S.res = flow(S.q, S.put); S.over = false; S.show = 0; say(''); }
  if (S.k === 'zero') { const c = carbon(S.put), left = ZERO.coin - c.cost; return finish(left >= 6 ? 3 : left >= 3 ? 2 : 1, '', '탄소 제로 도시를 만들었어요!', `코인 ${c.cost}개로 탄소 구름을 0으로 만들었어요.`); }
  view();
});

/* ---------- 판 누르기 ---------- */
const spot = e => { const b = cv.getBoundingClientRect(), k = Math.min(b.width / W, b.height / H); return [(e.clientX - b.left - (b.width - W * k) / 2) / k, (e.clientY - b.top - (b.height - H * k) / 2) / k]; };
const pop = (text, i, z = 60, bg = '#16a34a') => { const [r, c] = rc(i), [x, y] = P(r + .5, c + .5, z); fx.push({ x, y, text, bg, t: 0 }); };
let drag = null;
function step(i) { // 버스 길을 한 칸 잇거나 되돌아간다
  const p = S.path, at = p.indexOf(i); if (i < 0 || !isRoad(S.q.map, i)) return;
  if (at >= 0) { if (at < p.length - 1 && (drag.back || at === p.length - 2)) { p.length = at + 1; view(); } return; }
  if (!near(p[p.length - 1]).includes(i)) return; if (p.length >= S.q.len) { if (!drag.full) tip(`버스 길은 ${S.q.len}칸까지예요. 지우고 다시 그어도 돼요.`); drag.full = 1; return; }
  const was = riders(S.q.map, p); p.push(i); riders(S.q.map, p).forEach(j => { if (!was.has(j)) pop(`+${PEOPLE[S.q.map[j]]}명`, j, TALL[S.q.map[j]] + 32); }); view();
}
function roadAt(x, y) { let b = -1, d = 30; S.q.map.forEach((k, i) => { if (k !== '.') return; const [r, c] = rc(i), [a, q] = P(r + .5, c + .5), z = Math.hypot(x - a, (y - q) * 1.6); if (z < d) { d = z; b = i; } }); return b; } // 가장 가까운 길
cv.addEventListener('pointerdown', e => {
  if (!S || S.stage !== 'edit' || guiding()) return; const [x, y] = spot(e);
  if (S.k === 'bus') { e.preventDefault(); drag = { x, y, back: true }; cv.setPointerCapture(e.pointerId); say(''); const i = roadAt(x, y); step(i); drag.back = false; if (i >= 0 && !S.path.includes(i)) tip('초록 길 끝에서 이어서 그어요.'); }
});
cv.addEventListener('pointermove', e => {
  if (!drag || !S || S.k !== 'bus' || S.stage !== 'edit') return; const [x, y] = spot(e), n = Math.max(1, Math.ceil(Math.hypot(x - drag.x, y - drag.y) / 7));
  for (let q = 1; q <= n; q++) step(roadAt(drag.x + (x - drag.x) * q / n, drag.y + (y - drag.y) * q / n)); drag.x = x; drag.y = y;
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { drag = null; });
cv.addEventListener('click', e => { if (!S || S.stage !== 'edit' || guiding()) return; const [x, y] = spot(e); if (S.k === 'wind') tapWind(x, y); if (S.k === 'rain') tapRain(x, y); if (S.k === 'zero') tapZero(x, y); });
function tapWind(x, y) {
  const b = bodyAt(x, y, S.m, { ...TALL, t: 26 }), i = b >= 0 ? b : cellAt(x, y); if (i < 0) return; const k = S.m[i];
  if (k === 'X') return tip('병원은 옮길 수 없어요.'); if (k === 't') return tip('나무는 그대로 두어요.');
  if (k !== '.') { S.sel = S.sel === i ? -1 : i; say(S.sel < 0 ? '' : '옮길 빈 땅을 누르세요.'); return view(); }
  if (S.sel < 0) return tip('먼저 옮길 건물을 누르세요.');
  S.hist.push(S.m.slice()); const was = hot(S.m); S.m[i] = S.m[S.sel]; S.m[S.sel] = '.'; S.sel = -1; S.drop = i; S.dt = 0; say(''); const now = hot(S.m); was.filter(j => !now.includes(j) && S.m[j] === 'h').forEach(j => pop('시원해요', j, 46, '#2f7fb8'));
  if (!now.length) return finish(S.hist.length <= S.q.moves, '바람이 모든 집에 닿아요!', '세 동네에 바람길을 열었어요!', '건물을 옮겨 세 동네의 집을 모두 시원하게 했어요.');
  if (now.length > was.length) tip('더운 집이 늘었어요. 되돌려도 돼요.'); view();
}
function tapRain(x, y) {
  const i = cellAt(x, y, S.high); if (i < 0) return; const k = S.q.map[i];
  if (S.put[i]) { delete S.put[i]; say(''); return view(); }
  if (k === 'h') return tip('집에는 놓을 수 없어요. 집으로 가는 물길에 놓아요.'); if (k === 'r') return tip('아스팔트 말고 풀밭에 놓아요.');
  if (Object.values(S.put).filter(v => v === S.tool).length >= S.q[S.tool]) return tip('다 썼어요. 놓은 것을 누르면 다시 가져와요.');
  S.put[i] = S.tool; if (S.q.pond && !Object.values(S.put).includes('pond') && Object.keys(S.put).length >= S.q.garden) S.tool = 'pond'; say(''); view();
}
function tapZero(x, y) {
  const m = ZERO.map, t = S.tool, land = t === 'tree' || t === 'reuse', b = t === 'bus' || land ? -1 : bodyAt(x, y, m, TALL), i = b >= 0 ? b : cellAt(x, y); if (i < 0) return; const was = carbon(S.put), put = JSON.parse(JSON.stringify(S.put)); let off = false;
  if (t === 'bus') {
    const [r, c] = rc(i), L = [r % 2 ? 'r' + r : '', c % 2 ? 'c' + c : ''].filter(Boolean).sort((a, z) => ZERO.line[z] - ZERO.line[a]); if (!L.length) return tip('버스 길은 도로를 눌러요.');
    const q = L.find(v => !put.line[v]); if (q) put.line[q] = 1; else { delete put.line[L[0]]; off = true; }
  } else if (land) { if (m[i] !== 'e') return tip(t === 'reuse' ? '재활용 센터는 빈 땅에 놓아요.' : '숲은 빈 땅에 놓아요.'); if (put.at[i] === t) { delete put.at[i]; off = true; } else put.at[i] = t; }
  else { if (!cut(m[i], t) || !CARBON[m[i]]) return tip(t === 'vent' ? '집과 아파트를 누르세요.' : '건물을 누르세요.'); const o = { ...(put.at[i] || {}) }; if (o[t]) { delete o[t]; off = true; } else { if (!was.left[i]) return tip('이 건물은 이미 구름이 없어요.'); o[t] = 1; } if (Object.keys(o).length) put.at[i] = o; else delete put.at[i]; }
  const now = carbon(put); if (now.cost > ZERO.coin) return tip('코인이 모자라요. 놓은 것을 다시 누르면 돌려받아요.');
  S.put = put; say(''); const d = (was.out - was.soak) - (now.out - now.soak); if (!off) pop(d ? `구름 ${-d}` : '그대로예요', i, land ? 34 : t === 'bus' ? 26 : (TALL[m[i]] || 0) + 40, d ? '#16a34a' : '#8a6d1f'); if (!now.now && was.now) say('탄소 구름이 0이에요! 도시를 완성하세요.', 'ok'); view();
}

/* ---------- 움직임 ---------- */
let grey = 1;
function draw(dt) {
  if (!S) return; if (!guiding()) T += dt; const g = cv.getContext('2d'), w = cv.width, h = cv.height, live = guiding() ? 0 : dt; if (!w || !h) return;
  if (S.stage === 'run' && S.k === 'bus') { S.a += live * 4.5; if (S.a >= S.path.length - 1 + 1.2) { const n = sum(S.q.map, riders(S.q.map, S.path)); S.got = n; S.star[S.i] = n >= S.q.star; tot[S.i] = n; finish(n >= S.q.star, `${n}명이 버스를 탔어요!`, '세 동네에 버스 길을 냈어요!', `세 동네에서 ${tot.reduce((a, b) => a + b, 0)}명이 버스를 타게 했어요.`); } }
  if (S.stage === 'run' && S.k === 'rain') { S.a += live; S.show = Math.min(1, S.a / 3); if (S.a > 3.3) rained(); }
  let sky = SKY[S.k]; if (S.k === 'zero') { const c = carbon(S.put).now / ALL; grey += (c - grey) * Math.min(1, dt * 3); const mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * grey)).join()})`; sky = [mix([196, 228, 250], [205, 201, 194]), mix([240, 248, 232], [232, 228, 218])]; }
  begin(g, w, h, OY[S.k], sky);
  if (S.k === 'bus') { const e = S.stage === 'edit', go = S.stage === 'ok' ? S.path.length - 1 : S.a, end = S.path[S.path.length - 1]; drawBus(g, { m: S.q.map, path: S.path, on: riders(S.q.map, S.stage === 'run' ? S.path.slice(0, Math.floor(go) + 1) : S.path), t: T, go: e ? 0 : go, next: e && S.path.length < S.q.len ? near(end).filter(j => isRoad(S.q.map, j) && !S.path.includes(j)) : null }); }
  if (S.k === 'wind') { S.dt += dt; drawWind(g, { m: S.m, t: T, sel: S.sel, drop: S.drop, dt: S.dt }); }
  if (S.k === 'rain') drawRain(g, { q: S.q, put: S.put, res: S.res, show: S.show, over: S.over, rain: S.stage === 'run' ? 1 : 0, pick: S.stage === 'edit', t: T });
  if (S.k === 'zero') { const t = S.tool, m = ZERO.map; drawZero(g, { put: S.put, t: T, done: S.stage === 'ok', tool: S.stage === 'edit' ? t : '', can: S.stage !== 'edit' || t === 'bus' ? null : t === 'tree' || t === 'reuse' ? i => m[i] === 'e' && !S.put.at[i] : i => !!CARBON[m[i]] && !!cut(m[i], t) && !((S.put.at[i] || {})[t]) }); }
  fx = fx.filter(f => (f.t += dt) < 1.3); for (const f of fx) { g.globalAlpha = Math.min(1, (1.3 - f.t) * 3); pill(g, f.text, f.x, f.y - f.t * 22, f.bg, '#fff', 1.08); g.globalAlpha = 1; }
}
const tot = [0, 0, 0];
function rained() {
  const q = S.q, r = S.res; S.over = true; S.show = 1; S.stage = 'edit'; const ok = !r.wet.length && r.kept >= (q.keep || 0);
  if (ok) return finish(S.n <= q.tries, q.keep ? `집을 지키고 물을 ${r.kept}통 모았어요!` : '집을 모두 지켰어요!', '세 번의 비를 모두 이겨 냈어요!', `빗물 정원으로 집을 지키고 물을 ${r.kept}통 모았어요.`);
  if (r.wet.length) tip(Object.keys(S.put).length ? `아직 ${r.wet.length}채가 잠겨요. 빨간 물길을 다시 살펴보세요.` : '빨간 물길이 집을 잠기게 해요. 그 위 풀밭에 빗물 정원을 놓아요.');
  else tip(`집은 안전해요. 연못에 물이 ${r.kept}통 모였어요. ${q.keep}통이 필요해요.`); view();
}
page.start();
