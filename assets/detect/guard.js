/* AI 탐정 사무소 ④ 지켜야 할 정보: 첫 판은 AI에게 보낼 말 가려내기, 둘째 판은 글에서 가릴 말 고르기, 셋째 판은 사진에서 가릴 곳 찾기 */
import { TAU, clamp, ease, pill, P2, box, poly, line, dot, fill, INK, shuffle, small, bot, talkBox, dummy, mark, animal, note } from './art.js';

export const NAMES = ['보내도 될까', '가리고 보내기', '사진 속 정보'];
const say = (g, t, x, y, z, c = INK, a = 'center') => { g.font = `700 ${z}px Pretendard, "Malgun Gothic", sans-serif`; g.textAlign = a; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); };
const OK = [['고양이 이름을 열 개만 지어 줘.', '누구인지 알 수 있는 말이 없어요.'], ['떡볶이를 맛있게 만드는 법을 알려 줘.', '누구나 물어볼 수 있는 말이에요.'], ['로켓이 나오는 짧은 이야기를 써 줘.', '지어낸 이야기를 부탁한 말이에요.'], ['분수 나눗셈을 쉽게 설명해 줘.', '공부를 묻는 말이에요.'], ['비 오는 날 집에서 할 놀이를 알려 줘.', '사는 곳을 알 수 있는 말이 없어요.'], ['종이비행기를 멀리 날리는 법을 알려 줘.', '누구나 물어볼 수 있는 말이에요.']].map(([t, w]) => ({ t, w, v: 1 }));
const NO = [['내 비밀번호가 별이1234인데 안전할까?', '비밀번호는 누구에게도 알려 주지 않아요.'], ['우리 집은 햇살로 12야. 저녁에 뭘 시킬까?', '집 주소가 들어 있어요.'], ['엄마 카드 번호를 적을게. 게임을 사 줘.', '카드 번호는 돈과 이어져 있어요.'], ['내 짝 얼굴 사진이야. 웃기게 바꿔 줘.', '친구 얼굴은 허락 없이 넣지 않아요.'], ['내 전화번호야. 답을 문자로 보내 줘.', '전화번호로 나를 찾을 수 있어요.'], ['친구가 나한테만 말한 비밀인데, 들어 볼래?', '친구의 비밀은 내 것이 아니에요.']].map(([t, w]) => ({ t, w, v: 0 }));
/* 글: [말, 종류] 종류 1 가려야 함, 2 AI가 답하려면 필요함, 0 상관없음 */
const LET = [
  { ask: '도시락 추천', w: [['안녕! 나는'], ['홍길동', 1, '이름'], ['이야. 집은'], ['햇살로 12', 1, '집 주소'], ['이고 전화는'], ['010-0000-0000', 1, '전화번호'], ['이야.'], ['소풍', 2, '어디에 가져갈지'], ['에 가져갈'], ['도시락', 2, '무엇을 고를지'], ['을 골라 줘.'], ['땅콩', 2, '못 먹는 것'], ['은 못 먹어.']], re: '김밥과 과일은 어때요?' },
  { ask: '선물 추천', w: [['내 친구'], ['성춘향', 1, '친구 이름'], ['은'], ['햇살중 1반', 1, '학교와 반'], ['이고'], ['달빛병원', 1, '다니는 병원'], ['에 다녀.'], ['생일 선물', 2, '무엇을 고를지'], ['을 골라 줘.'], ['만들기', 2, '좋아하는 것'], ['를 좋아하고'], ['만 원', 2, '쓸 돈'], ['쯤 있어.']], re: '작은 만들기 꾸러미는 어때요?' }
];
/* 사진: [이름, 자리, 종류(1 가려야 함), 까닭] */
const PH = [
  ['이름표', [168, 316, 78, 34], 1, '이름표로 누구인지 알 수 있어요.'], ['택배 상자', [500, 400, 152, 76], 1, '상자에 집 주소가 적혀 있어요.'], ['창밖 간판', [396, 60, 182, 56], 1, '어느 학교 앞에 사는지 알 수 있어요.'], ['쪽지', [286, 228, 100, 62], 1, '쪽지에 비밀번호가 적혀 있어요.'], ['친구 얼굴', [598, 212, 80, 80], 1, '친구에게 올려도 되는지 묻지 않았어요.'],
  ['화분', [408, 226, 70, 96], 0], ['축구공', [44, 424, 70, 70], 0], ['고양이', [330, 382, 90, 116], 0], ['그림', [36, 50, 128, 96], 0]
];
export function fresh(i) {
  const s = { i, t: 0, n: 0, miss: 0, res: null, log: [], hide: {}, tries: 0 };
  if (!i) s.q = shuffle([...shuffle(OK).slice(0, 4), ...shuffle(NO).slice(0, 4)]); if (i === 1) s.q = LET; return s;
}
/* 글 놓기: 그린 자리를 그대로 누르는 자리로 쓴다 */
const PEN = document.createElement('canvas').getContext('2d'), Z = 28, LX = 44, LW = 612;
function lay(q) { // 네모 친 말 바로 뒤의 토씨는 떨어지지 않게 함께 다음 줄로 넘긴다
  PEN.font = `700 ${Z}px Pretendard, "Malgun Gothic", sans-serif`; const L = q.w.flatMap(([t, k], j) => (k ? [{ j, t, k }] : t.split(' ').map((c, i) => ({ j, t: c, k: 0, glue: !i && j > 0 })))), wd = r => PEN.measureText(r.t).width + (r.k ? 22 : 4); let x = LX, y = 112;
  return L.map((r, i) => { const w = wd(r), n = L[i + 1]; if (!r.glue && x + w + (r.k && n && n.glue ? 3 + wd(n) : 0) > LX + LW) { x = LX; y += 54; } const o = { ...r, x, y, w }; x += w + (n && n.glue ? 3 : 11); return o; });
}
export const swipe = () => false; export function move() { } export function up() { }
export function down(s, x, y, api) {
  if (s.res) return;
  if (s.i === 1) { const r = lay(s.q[s.n]).find(q => q.k && x > q.x - 3 && x < q.x + q.w + 3 && Math.abs(y - q.y) < 27); if (r) { s.hide[r.j] = !s.hide[r.j]; api.say(''); } return; }
  if (s.i === 2) { const n = PH.findIndex(([, [a, b, w, h]]) => x > a - 6 && x < a + w + 6 && y > b - 6 && y < b + h + 6); if (n < 0) return; const p = PH[n]; if (!p[2]) { if (!(s.no = s.no || {})[n]) { s.no[n] = 1; s.miss++; } s.note = at(p, `${p[0]}${jo(p[0])} 가리지 않아도 돼요`); return; } s.note = at(p, p[3], 1); if (s.hide[n]) return; s.hide[n] = 1; s.pop = { n, t: 0 }; api.say(''); }
}
const at = ([, [a, b, w, h]], m, ok) => ({ x: a + w / 2, y: b > 250 ? b - 24 : b + h + 24, t: 0, m, ok });
const jo = w => ((w.charCodeAt(w.length - 1) - 44032) % 28 ? '은' : '는');
export const act = {
  send(s, v, api) { if (s.res) return; const q = s.q[s.n], ok = +v === q.v; s.res = { ok, v: +v, t: 0 }; s.log.push(ok); if (!ok) s.miss++; api.say(`${ok ? '맞아요!' : '아쉬워요.'} ${q.w}`, ok ? 'ok' : ''); },
  open(s) { if (!s.res) s.hide = {}; }
};
export function run(s, api) {
  if (!s.i) { if (!s.res) return; s.res = null; if (++s.n < 8) return; s.n = 7; const ok = s.log.filter(Boolean).length; if (ok < 5) { Object.assign(s, fresh(0)); return api.tip(`여덟 개 가운데 ${ok}개를 맞혔어요. 나나 친구를 알 수 있는 말이 있는지 보세요.`); } return api.finish(ok >= 7, `여덟 개 가운데 ${ok}개를 맞혔어요!`); }
  if (s.i === 1) {
    if (s.res) { s.res = null; s.hide = {}; if (++s.n < 2) return; s.n = 1; return api.finish(s.miss <= 1, '꼭 필요한 말만 남기고 보냈어요!'); }
    const w = s.q[s.n].w, left = w.filter(([, k], j) => k === 1 && !s.hide[j]), need = w.find(([, k], j) => k === 2 && s.hide[j]);
    if (left.length) { s.miss++; return api.tip(`아직 <b>누구인지 알 수 있는 말</b>이 ${left.length}개 남아 있어요.`); } if (need) { s.miss++; return api.tip(`<b>${need[2]}</b>${jo(need[2])} AI가 답하려면 필요해요. 그 말은 다시 열어 주세요.`); }
    s.res = { ok: true, t: 0 }; s.log.push(true); return api.say('AI가 잘 답했어요! 누구인지 알려 주지 않아도 도움을 받을 수 있어요.', 'ok');
  }
  const left = PH.filter((p, n) => p[2] && !s.hide[n]).length; if (left) { s.miss++; return api.tip(`아직 가릴 곳이 <b>${left}군데</b> 남았어요. 글씨가 적힌 곳과 다른 사람을 살펴보세요.`); }
  api.finish(s.miss <= 2, '', '다섯 군데를 모두 가리고 사진을 올렸어요.', '이름표, 주소, 학교 간판, 비밀번호 쪽지, 친구 얼굴을 가리고 사진을 올렸어요.');
}
export function tick(s, dt) { s.t += dt; if (s.res) s.res.t += dt; if (s.pop) s.pop.t += dt; if (s.note) s.note.t += dt; }
export const chip = s => (!s.i ? `보낼 말 ${s.n + 1} / 8` : s.i === 1 ? `글 ${s.n + 1} / 2` : `가린 곳 ${Object.keys(s.hide).length}`);
export function view(s, edit) {
  if (!s.i) return { run: edit && s.res ? (s.n > 6 ? '결과 보기 ▶' : '다음 ▶') : '', ctl: `<p class="dt-log">${s.q.map((_, j) => `<i class="${s.log[j] == null ? '' : s.log[j] ? 'o' : 'x'}">${s.log[j] == null ? j + 1 : s.log[j] ? '○' : '✕'}</i>`).join('')}</p><p class="md-l">AI에게 이 말을 보내도 될까요?</p><div class="dt-two"><button data-do="send 1" class="o${s.res && s.res.v === 1 ? ' on' : ''}"${s.res || !edit ? ' disabled' : ''}>보내도 돼요</button><button data-do="send 0" class="x${s.res && s.res.v === 0 ? ' on' : ''}"${s.res || !edit ? ' disabled' : ''}>보내면 안 돼요</button></div><p class="md-how">AI에게 보낸 말은 회사 컴퓨터에 남을 수 있어요.</p><p class="md-how">⭐ 여덟 개 가운데 일곱 개 넘게 맞히기</p>` };
  if (s.i === 1) return { run: edit ? (s.res ? (s.n ? '결과 보기 ▶' : '다음 글 ▶') : '보내기 ▶') : '', ctl: `<div class="md-big">가린 말 <b>${Object.values(s.hide).filter(Boolean).length}</b>개</div><p class="md-how">네모 친 말을 누르면 가려져요. <b>나나 친구를 알 수 있는 말</b>만 가리고, AI가 답하는 데 필요한 말은 남기세요.</p><div class="ct-btns"><button class="btn sm" data-do="open"${s.res || !edit ? ' disabled' : ''}>모두 열기</button></div><p class="md-how">⭐ 한 번 넘게 틀리지 않기</p>` };
  return { run: edit ? '사진 올리기 ▶' : '', ctl: `<p class="md-how">사진 꾸미는 AI에 올릴 사진이에요. <b>알려지면 안 되는 곳</b>을 눌러 가리세요.</p>${Object.keys(s.hide).length ? `<ul class="tx-res">${Object.keys(s.hide).map(n => `<li class="ok">${PH[n][3]}</li>`).join('')}</ul>` : ''}<p class="md-how">⭐ 두 번 넘게 틀리지 않기</p>` };
}
/* ---------- 그림 ---------- */
function mosaic(g, [x, y, w, h], k) { const c = ['#8d9aa3', '#b8c2c8', '#a2adb5', '#cbd3d8'], n = Math.max(2, Math.round(w / 17)), m = Math.max(2, Math.round(h / 17)); g.globalAlpha = k; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { g.fillStyle = c[(i * 7 + j * 5 + i * j) % 4]; g.fillRect(x + i * w / n, y + j * h / m, w / n + .6, h / m + .6); } g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x, y, w, h); g.globalAlpha = 1; }
function selfie(g) {
  g.fillStyle = '#e8dff0'; g.fillRect(-600, -10, 1900, 530); g.fillStyle = '#c9a47a'; g.fillRect(-600, 330, 1900, 200); g.fillStyle = '#a97f52'; g.fillRect(-600, 330, 1900, 7);
  /* 벽 그림 */ fill(g, box(36, 50, 128, 96, 5), '#fff', '#8a6a3c', 7); g.save(); g.beginPath(); g.rect(42, 56, 116, 84); g.clip(); g.fillStyle = '#bfe3f4'; g.fillRect(40, 50, 130, 100); dot(g, 130, 76, 11, '#ffd84d'); fill(g, poly([[30, 146], [78, 84], [120, 146]]), '#6fae7a'); fill(g, poly([[86, 146], [126, 100], [172, 146]]), '#8cc495'); g.restore();
  /* 창밖 */ fill(g, box(360, 24, 254, 142, 6), '#bfe3f4', '#fff', 11); g.save(); g.beginPath(); g.rect(366, 30, 242, 130); g.clip(); fill(g, box(388, 50, 198, 130, 3), '#e9d9bd', '#7a6a4c', 3); for (let i = 0; i < 5; i++) fill(g, box(402 + i * 36, 128, 22, 40, 2), '#8ec3dc', '#7a6a4c', 2); fill(g, box(396, 60, 182, 56, 6), '#2f6f4f', '#1b4732', 3); say(g, '햇살중학교', 487, 90, 31, '#fff'); g.restore(); g.strokeStyle = '#a9a2b4'; g.lineWidth = 3; g.strokeRect(355, 19, 264, 152);
  /* 책상과 쪽지, 화분 */ fill(g, box(256, 318, 236, 20, 5), '#b5793f', '#6b4316', 3); fill(g, box(268, 206, 134, 100, 8), '#3a4248', '#1f2528', 3); fill(g, box(322, 306, 26, 13, 2), '#3a4248'); fill(g, box(286, 228, 100, 62, 3), '#ffe98a', '#c9a52a', 2.5); say(g, '비밀번호', 336, 247, 21, '#6b5208'); say(g, '별이1234', 336, 272, 21, '#6b5208');
  for (const [a, b] of [[-20, -38], [0, -54], [20, -36]]) { line(g, [[443, 278], [443 + a, 278 + b]], '#3b7a2a', 5); fill(g, P2(p => p.ellipse(443 + a, 274 + b, 10, 16, a * .02, 0, TAU)), '#6fb356', '#3b7a2a', 2); } fill(g, poly([[418, 276], [468, 276], [462, 318], [424, 318]]), '#d9774a', '#8a3f1d', 3);
  /* 친구 */ dummy(g, 638, 384, 1.68, { c: '#4a8fe7' });
  /* 고양이와 공 */ animal(g, 372, 496, 1.02, 'cat', 'gray'); dot(g, 79, 459, 36, '#26292b'); dot(g, 79, 459, 33, '#fff'); fill(g, poly([0, 1, 2, 3, 4].map(i => [79 + Math.sin(i * TAU / 5) * 14, 459 - Math.cos(i * TAU / 5) * 14])), '#26292b'); for (let i = 0; i < 5; i++) line(g, [[79 + Math.sin(i * TAU / 5) * 14, 459 - Math.cos(i * TAU / 5) * 14], [79 + Math.sin(i * TAU / 5) * 33, 459 - Math.cos(i * TAU / 5) * 33]], '#26292b', 3);
  /* 주인공 */ dummy(g, 207, 470, 2.35, { c: '#ef5b7b' }); fill(g, box(168, 316, 78, 34, 5), '#fff', '#6a6f78', 3); say(g, '홍길동', 207, 334, 24);
  /* 택배 상자 */ fill(g, box(478, 372, 196, 122, 5), '#d8a566', '#85572a', 3.5); line(g, [[576, 372], [576, 400]], '#c08a4b', 18); fill(g, box(500, 400, 152, 76, 4), '#fff', '#8b8470', 2.5); say(g, '받는 곳', 576, 420, 21, '#6b6354'); say(g, '햇살로 12', 576, 452, 29);
}
export function draw(g, s, T) {
  const lite = small(g);
  if (s.i === 2) { selfie(g); for (const n of Object.keys(s.hide)) mosaic(g, PH[n][1], s.pop && s.pop.n === +n ? clamp(s.pop.t / .25, 0, 1) : 1); note(g, s.note); return; }
  g.fillStyle = '#f3ecdc'; g.fillRect(-600, -10, 1900, 530); g.fillStyle = '#e3d6bd'; g.fillRect(-600, 416, 1900, 150);
  if (!s.i) {
    const q = s.q[s.n], r = s.res, k = r ? ease(clamp(r.t / .5, 0, 1)) : 0, go = r && r.v; bot(g, 580, 444, 1.6, { t: T, mood: r ? (r.ok ? 'ok' : 'no') : 'think' });
    dummy(g, 92, 452, 1.7, { c: '#ef5b7b' }); fill(g, box(38, 84, 474, 150, 26), r ? (r.ok ? '#eafaf0' : '#fdeeee') : '#fff', r ? (r.ok ? '#15803d' : '#c4281c') : INK, 4); fill(g, poly([[96, 228], [96, 286], [142, 230]]), r ? (r.ok ? '#eafaf0' : '#fdeeee') : '#fff'); line(g, [[96, 236], [96, 286], [142, 235]], r ? (r.ok ? '#15803d' : '#c4281c') : INK, 4);
    wrap(g, q.t, 275, 160, 32, 420); if (r) { mark(g, 500, 96, r.ok, 24); pill(g, go ? '보냄' : '보내지 않음', 340, 330, go ? '#2563a8' : '#7b7565', 24); }
    else { for (let i = 0; i < 3; i++) dot(g, 330 + i * 34, 336 + Math.sin(T * 5 - i) * 5, 7, '#b9ab8c'); } return;
  }
  const q = s.q[s.n]; fill(g, box(22, 62, 656, 246, 18), '#fff', '#b9b4a6', 3);
  for (const r of lay(q)) { if (!r.k) { say(g, r.t, r.x + 2, r.y, Z, INK, 'left'); continue; } const h = s.hide[r.j]; fill(g, box(r.x, r.y - 23, r.w, 46, 9), h ? '#33413f' : '#fff6df', h ? '#33413f' : '#d2912a', 2.5); if (h) { for (let i = 0; i < 3; i++) dot(g, r.x + r.w / 2 + (i - 1) * 13, r.y, 4, '#fff'); } else say(g, r.t, r.x + r.w / 2, r.y + 1, Z); }
  bot(g, 596, 484, 1.2, { t: T, mood: s.res ? 'ok' : 'think' }); if (s.res) talkBox(g, q.re, 300, 396, 530, 400, lite ? 22 : 24, '#15803d'); else talkBox(g, `${q.ask}이 필요해요?`, 330, 396, 530, 400, 24);
}
function wrap(g, t, x, y, z, w) { g.font = `700 ${z}px Pretendard, "Malgun Gothic", sans-serif`; const cut = v => { const L = ['']; for (const c of t.split(' ')) { const n = L.length - 1; if (g.measureText(`${L[n]} ${c}`).width > v && L[n]) L.push(c); else L[n] += (L[n] ? ' ' : '') + c; } return L; }; let L = cut(w); for (let v = w; v > w * .5 && cut(v).length === L.length; v -= 12) L = cut(v); L.forEach((l, i) => say(g, l, x, y + (i - (L.length - 1) / 2) * z * 1.3, z)); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
