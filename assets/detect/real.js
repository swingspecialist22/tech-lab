/* AI 탐정 사무소 ③ 진짜일까 가짜일까: 첫 판은 한 그림에서 어색한 곳 넷, 둘째 판은 세 장 가운데 AI 그림 고르기, 셋째 판은 어색한 곳이 없는 소식을 확인하고 믿을지 정하기 */
import { TAU, clamp, ease, tx, pill, P2, box, poly, line, dot, fill, INK, shuffle, pickOne, small, animal, bird, bot, talkBox, photo, dummy, mark, note } from './art.js';

export const NAMES = ['어색한 곳 찾기', 'AI 그림 고르기', '소문 확인하기'];
const say = (g, t, x, y, z, c = INK) => { g.font = `700 ${z}px Pretendard, "Malgun Gothic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); };
/* 뭉개진 글자: 획은 있는데 읽을 수 없다 */
function mush(g, x, y, h, n, c) { for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * h * 1.06, q = h / 2; line(g, [[X - q * .8, y - q * .7], [X + q * .5, y - q * .8 + i * 3], [X + q * .3, y - q * .1]], c, h * .13); line(g, [[X - q * .7, y + q * .1], [X + q * .85, y + q * .22 - i * 4]], c, h * .13); line(g, [[X - q * .2 + i * 3, y - q * .5], [X - q * .4, y + q * .9]], c, h * .13); g.beginPath(); g.ellipse(X + q * .35, y + q * .62, q * .34, q * .22, i, 0, TAU); g.stroke(); } }

/* ---------- 그림 두 장. o: 어색하게 그릴 것 ---------- */
function room(g, o = {}) {
  g.fillStyle = '#dbe7e6'; g.fillRect(-600, -200, 1900, 900); g.fillStyle = '#c9d9d8'; for (let i = -8; i < 20; i++) g.fillRect(i * 70, -200, 3, 580); g.fillStyle = '#c79f72'; g.fillRect(-600, 380, 1900, 400); g.fillStyle = '#a97f52'; g.fillRect(-600, 380, 1900, 8);
  /* 시계 */ dot(g, 128, 142, 71, '#7a5a34'); dot(g, 128, 142, 61, '#fffdf6'); (o.clock ? ['12', '7', '2', '21'] : ['12', '3', '6', '9']).forEach((t, i) => say(g, t, 128 + Math.sin(i * TAU / 4) * 42, 143 - Math.cos(i * TAU / 4) * 43, 26)); line(g, [[128, 142], [128, 114]], INK, 6); line(g, [[128, 142], [149, 154]], INK, 6); dot(g, 128, 142, 6, '#c23b3b');
  /* 달력 */ fill(g, box(262, 38, 150, 150, 8), '#fff', '#7d8a8c', 3); fill(g, box(262, 38, 150, 46, 8), '#d9534a', '#7d8a8c', 3); if (o.cal) mush(g, 337, 61, 30, 3, '#fff'); else say(g, '5월', 337, 62, 32, '#fff'); for (let i = 0; i < 20; i++) fill(g, box(274 + i % 5 * 27, 96 + Math.floor(i / 5) * 22, 18, 14, 3), i === 8 ? '#f6b73c' : '#d8dfdf');
  /* 고무장갑 */ line(g, [[560, 22], [560, 46]], '#7d8a8c', 5); { const n = o.glove ? 5 : 4, Y = 92; fill(g, box(534, 40, 52, 44, 8), '#e9a21c', '#8a5b06', 3); const F = []; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (o.glove ? .3 : .33); F.push([[560 + Math.sin(a) * 26, Y + 34], [560 + Math.sin(a) * 84, Y + 24 + Math.cos(a) * 68]]); } const th = [[582, Y + 8], [622, Y + 28]]; for (const f of [...F, th]) line(g, f, '#8a5b06', 24); fill(g, box(528, Y - 14, 64, 62, 20), '#f6b73c', '#8a5b06', 3); for (const f of [...F, th]) line(g, f, '#f6b73c', 18); }
  /* 탁자 */ line(g, [[92, 318], [92, 452]], '#6b4316', 17); line(g, [[356, 318], [356, o.table ? 376 : 452]], '#6b4316', 17); fill(g, box(56, 298, 336, 24, 6), '#b5793f', '#6b4316', 3);
  /* 컵 */ { const X = o.cup ? 216 : 188; g.strokeStyle = '#1f5f94'; g.lineWidth = 11; g.beginPath(); g.arc(X, 262 - (o.cup ? 6 : 0), 17, -1.5, 1.5); g.stroke(); fill(g, P2(p => { p.moveTo(122, 226); p.lineTo(190, 226); p.lineTo(184, 298); p.lineTo(128, 298); p.closePath(); }), '#4a9ad8', '#1f5f94', 3); fill(g, P2(p => p.ellipse(156, 226, 34, 8, 0, 0, TAU)), '#dff0fb', '#1f5f94', 3); }
  /* 화분 */ for (const [a, b] of [[-24, -52], [0, -70], [24, -50]]) { line(g, [[310, 264], [310 + a, 264 + b]], '#3b7a2a', 5); fill(g, P2(p => p.ellipse(310 + a, 260 + b, 12, 20, a * .02, 0, TAU)), '#6fb356', '#3b7a2a', 2); } fill(g, poly([[282, 256], [338, 256], [330, 298], [290, 298]]), '#d9774a', '#8a3f1d', 3);
  /* 고양이 */ if (o.cat) for (const [w, c] of [[23, COLD], [16, COLA]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(520, 442); g.bezierCurveTo(460, 452, 458, 398, 480, 372); g.stroke(); } animal(g, 548, 462, 1.5, 'cat', 'yellow');
}
const COLA = '#f2b54a', COLD = '#9a6414';
function street(g, o = {}) {
  g.fillStyle = '#bfe3f4'; g.fillRect(-600, -200, 1900, 900); dot(g, 74, 106, 54, 'rgba(255,240,170,.55)'); dot(g, 74, 106, 35, '#ffd84d'); g.fillStyle = '#a9d294'; g.fillRect(-600, 300, 1900, 400); g.fillStyle = '#d8d2c4'; g.fillRect(-600, 330, 1900, 60); g.fillStyle = '#7f878b'; g.fillRect(-600, 390, 1900, 300); for (let i = -4; i < 12; i++) fill(g, box(i * 90, 478, 48, 8, 2), '#fff');
  /* 나무와 그림자 */ g.fillStyle = 'rgba(40,60,40,.42)'; g.beginPath(); g.ellipse(o.shade ? 132 : 300, 333, 92, 15, 0, 0, TAU); g.fill(); line(g, [[214, 330], [214, 220]], '#7a5128', 24); for (const [a, b, r] of [[214, 170, 62], [172, 204, 40], [256, 204, 40]]) dot(g, a, b, r, '#5aa469'); dot(g, 196, 150, 28, '#7cc189');
  /* 빵집 */ fill(g, box(430, 92, 236, 240, 6), '#f3dcb8', '#8a6a3c', 3); fill(g, box(452, 212, 92, 74, 6), '#bfe9f5', '#8a6a3c', 4); fill(g, box(572, 206, 66, 126, 5), '#a8703f', '#5f3a18', 3); dot(g, 626, 272, 5, '#ffd84d'); for (const x of [474, 500, 524]) fill(g, P2(p => p.ellipse(x, 272, 12, 9, 0, 0, TAU)), '#d68c3c', '#8a5418', 2); fill(g, box(418, 106, 260, 64, 10), '#c2453a', '#7c221a', 4); if (o.sign) mush(g, 548, 138, 42, 4, '#fff'); else say(g, '햇살 빵집', 548, 140, 42, '#fff');
  /* 자동차 */ { fill(g, P2(p => { p.moveTo(36, 440); p.lineTo(38, 408); p.quadraticCurveTo(40, 396, 64, 394); p.lineTo(90, 366); p.quadraticCurveTo(96, 360, 108, 360); p.lineTo(172, 360); p.quadraticCurveTo(182, 360, 190, 368); p.lineTo(212, 394); p.quadraticCurveTo(244, 398, 244, 418); p.lineTo(244, 440); p.closePath(); }), '#4a7fd0', '#234a86', 3); fill(g, poly([[78, 394], [100, 370], [134, 370], [134, 394]]), '#dff0fb', '#234a86', 2); fill(g, poly([[144, 394], [144, 370], [174, 370], [196, 394]]), '#dff0fb', '#234a86', 2); for (const x of o.car ? [82, 140, 198] : [82, 198]) { dot(g, x, 440, 23, '#26292b'); dot(g, x, 440, 10, '#c9d0d3'); } }
  /* 우산 든 인형 */ { const X = 392; dummy(g, X, 462, 1.05, { c: '#ef5b7b' }); if (o.umb) { line(g, [[X + 28, 396], [X + 28, 338]], '#5b4a36', 6); line(g, [[X + 4, 318], [X + 4, 290]], '#5b4a36', 6); } else line(g, [[X + 28, 396], [X + 28, 286]], '#5b4a36', 6); const U = o.umb ? X + 4 : X + 28; fill(g, P2(p => { p.moveTo(U - 74, 318); p.quadraticCurveTo(U - 66, 258, U, 254); p.quadraticCurveTo(U + 66, 258, U + 74, 318); for (let i = 0; i < 4; i++) p.quadraticCurveTo(U + 74 - i * 37 - 18, 302, U + 37 - i * 37, 318); p.closePath(); }), '#f6c945', '#96700c', 3); }
  /* 오리 */ if (o.duck) { line(g, [[628, 432], [628, 466]], '#e0801c', 7); line(g, [[618, 468], [636, 468]], '#e0801c', 8); } bird(g, 588, 470, 1.35, 'duck');
}
const SC = [room, street];
/* 어색할 수 있는 것: [열쇠, 그림, 이름, 가운데와 크기, 어색한 자리, 까닭] */
const IT = [
  ['clock', 0, '시계', [128, 142, 78, 78], '시계 숫자가 뒤죽박죽이에요.'], ['cal', 0, '달력', [337, 112, 80, 80], '달력 글자를 읽을 수 없어요.'], ['glove', 0, '고무장갑', [566, 120, 74, 100], '장갑 손가락이 여섯 개예요.'], ['table', 0, '탁자', [340, 386, 50, 78], '탁자 다리 하나가 공중에 떠 있어요.'], ['cup', 0, '컵', [178, 258, 72, 50], '컵 손잡이가 떨어져 있어요.'], ['cat', 0, '고양이', [548, 390, 100, 86], '고양이 꼬리가 두 개예요.'],
  ['shade', 1, '나무 그림자', [214, 306, 176, 48], '그림자가 해 쪽으로 생겼어요.'], ['sign', 1, '간판', [548, 138, 134, 40], '간판 글자를 읽을 수 없어요.'], ['car', 1, '자동차', [140, 410, 112, 60], '자동차 옆면에 바퀴가 셋이에요.'], ['umb', 1, '우산', [410, 312, 80, 66], '우산대가 어긋나 있어요.'], ['duck', 1, '오리', [592, 410, 80, 80], '오리 다리가 세 개예요.']
].map(([k, s, name, at, why]) => ({ k, s, name, at, why }));
const VIEW = { clock: [128, 142, .92], cal: [337, 116, .86], glove: [566, 122, .76], table: [226, 350, .52], cup: [186, 258, 1.05], cat: [548, 388, .86], shade: [190, 208, .5], sign: [548, 180, .7], car: [140, 402, .82], umb: [400, 352, .68], duck: [592, 404, .98] };
const shot = (it, odd) => g => { const [x, y, z] = VIEW[it.k]; g.translate(100, 80); g.scale(z, z); g.translate(-x, -y); SC[it.s](g, odd ? { [it.k]: 1 } : {}); };
const inside = ([a, b, w, h], x, y) => ((x - a) / w) ** 2 + ((y - b) / h) ** 2 < 1.15;

/* ---------- 셋째 판: 어색한 곳이 없는 소식 ---------- */
const sky = (g, a, b) => { g.fillStyle = a; g.fillRect(-60, -60, 320, 300); g.fillStyle = b; g.fillRect(-60, 104, 320, 200); };
const POST = [
  { t: '우리 동네 냇가에 분홍 악어가 나타났어요!', real: 0, chk: ['어제 새로 만든 이름 없는 계정', '시청 알림과 뉴스 어디에도 없음', '아무 표시도 없음'], why: '올린 사람도 모르고 다른 곳에는 없는 소식이에요.', f(g) { sky(g, '#cfe8f3', '#58b3d8'); g.fillStyle = '#9fd08a'; g.fillRect(-60, 84, 320, 24); fill(g, P2(p => { p.moveTo(10, 124); p.quadraticCurveTo(50, 100, 100, 106); p.lineTo(186, 112); p.quadraticCurveTo(196, 118, 186, 124); p.lineTo(110, 130); p.quadraticCurveTo(60, 138, 10, 124); }), '#f48fb1', '#a83a62', 3); for (let i = 0; i < 6; i++) fill(g, poly([[34 + i * 12, 113 - i], [40 + i * 12, 101 - i], [46 + i * 12, 111 - i]]), '#e06a94', '#a83a62', 1.5); dot(g, 118, 103, 8, '#f48fb1'); dot(g, 119, 102, 4, '#26222a'); for (let i = 0; i < 7; i++) line(g, [[128 + i * 8, 118], [132 + i * 8, 123]], '#fff', 3); } },
  { t: '내일 비가 많이 와서 체험 학습을 다음 주로 미뤄요.', real: 1, chk: ['우리 학교 누리집', '담임 선생님 문자도 같은 내용', '아무 표시도 없음'], why: '학교가 직접 알렸고 문자 내용도 같아요.', f(g) { sky(g, '#9fb2bd', '#8fa58a'); fill(g, box(30, 46, 140, 74, 4), '#e9d9bd', '#7a6a4c', 3); fill(g, box(82, 26, 36, 94, 4), '#dcc7a2', '#7a6a4c', 3); dot(g, 100, 44, 9, '#fff'); for (let i = 0; i < 8; i++) if (i % 4 < 4) fill(g, box([38, 58, 124, 146][i % 4], 58 + (i > 3 ? 28 : 0), 14, 16, 2), '#8ec3dc', '#7a6a4c', 1.6); fill(g, box(91, 94, 18, 26, 2), '#8a5b34'); for (let i = 0; i < 26; i++) line(g, [[(i * 47) % 210, (i * 31) % 150], [(i * 47) % 210 - 6, (i * 31) % 150 + 15]], 'rgba(235,245,255,.85)', 2); } },
  { t: '달에 토끼 모양 호텔이 문을 열었어요!', real: 0, chk: ['그림 만들기 모임', '우주 소식에는 없음', '구석에 작게 “AI로 만듦”'], why: 'AI로 만들었다는 표시가 있어요. 재미로 만든 그림이에요.', f(g) { sky(g, '#1d2740', '#cfcfd2'); for (let i = 0; i < 20; i++) dot(g, (i * 57) % 200, (i * 37) % 92, 1.4, '#fff'); for (const [x, r] of [[20, 11], [170, 14]]) dot(g, x, 132, r, '#b2b2b8'); dot(g, 166, 30, 13, '#5b9be0'); for (const q of [-1, 1]) fill(g, box(100 + q * 17 - 9, 18, 18, 46, 9), '#fff', '#8d8f9c', 2.5); fill(g, box(66, 54, 68, 70, 26), '#fff', '#8d8f9c', 3); for (const q of [-1, 1]) dot(g, 100 + q * 14, 80, 5, '#e0567c'); fill(g, box(90, 98, 20, 26, 8), '#f6c945', '#8d8f9c', 2); } },
  { t: '시립 동물원에서 아기 판다가 태어났어요.', real: 1, chk: ['시립 동물원 누리집', '뉴스 세 곳에 같은 소식', '아무 표시도 없음'], why: '동물원이 직접 알렸고 뉴스 여러 곳에도 나왔어요.', f(g) { sky(g, '#d8ecd0', '#a9cf8f'); for (const x of [16, 40, 170, 190]) line(g, [[x, -10], [x, 120]], '#6fae4e', 8); fill(g, P2(p => p.ellipse(100, 116, 44, 34, 0, 0, TAU)), '#fff', '#55505a', 2.5); for (const q of [-1, 1]) { fill(g, P2(p => p.ellipse(100 + q * 34, 120, 13, 24, q * -.4, 0, TAU)), '#37343c'); dot(g, 100 + q * 27, 38, 13, '#37343c'); } fill(g, P2(p => p.ellipse(100, 62, 40, 34, 0, 0, TAU)), '#fff', '#55505a', 2.5); for (const q of [-1, 1]) { fill(g, P2(p => p.ellipse(100 + q * 16, 62, 9, 12, q * .5, 0, TAU)), '#37343c'); dot(g, 100 + q * 15, 61, 3.4, '#fff'); } dot(g, 100, 74, 5, '#37343c'); } },
  { t: '이번 주부터 급식을 로봇 요리사가 만든대요!', real: 0, chk: ['‘우리학교공식99’라는 계정', '진짜 학교 누리집에는 없음', '아무 표시도 없음'], why: '이름만 학교처럼 지은 계정이에요. 진짜 학교 누리집에는 없어요.', f(g) { sky(g, '#f1e7d4', '#cfc6b6'); fill(g, box(10, 104, 180, 60, 4), '#b9c4c9', '#5b6a70', 3); bot(g, 78, 124, .7, { t: .3, hat: 0 }); fill(g, P2(p => { p.moveTo(60, 38); p.bezierCurveTo(42, 28, 58, 14, 70, 22); p.bezierCurveTo(74, 14, 86, 14, 88, 22); p.bezierCurveTo(100, 14, 114, 28, 96, 38); p.lineTo(96, 48); p.lineTo(60, 48); p.closePath(); }), '#fff', '#8d8f9c', 2.5); fill(g, box(130, 92, 50, 22, 5), '#4a5559', '#23292c', 2.5); fill(g, P2(p => p.ellipse(155, 92, 25, 6, 0, 0, TAU)), '#f0a24a'); } },
  { t: '하늘을 나는 강아지를 찍었어요!', real: 0, chk: ['반려동물 사진 모임', '다른 사람이 찍은 사진은 없음', '맨 아래에 “AI 그림”'], why: '맨 아래에 AI 그림이라고 적혀 있어요.', f(g) { sky(g, '#a9d8f0', '#a9d8f0'); for (const [x, y, s] of [[30, 34, 1], [168, 118, 1.2], [26, 132, .9]]) for (const q of [-1, 0, 1]) dot(g, x + q * 14 * s, y - (q ? 0 : 6), 13 * s, '#fff'); fill(g, poly([[88, 72], [30, 88], [44, 122], [96, 104]]), '#e2443a', '#8c1f18', 2.5); animal(g, 112, 136, 1.05, 'dog', 'brown', { r: .22 }); } }
], ASK = ['누가 올렸나', '다른 곳에도 나왔나', 'AI 표시가 있나'];

export function fresh(i) {
  const s = { i, t: 0, miss: 0, n: 0, ok: 0, wait: 0, res: null };
  if (!i) { s.sc = Math.random() < .5 ? 0 : 1; s.odd = shuffle(IT.filter(q => q.s === s.sc)).slice(0, 4); s.got = []; }
  if (i === 1) { const L = shuffle(IT), none = pickOne([1, 2, 3]); s.odd = L.slice(0, 5); s.q = []; for (let j = 0; j < 5; j++) { const o = j === none ? null : s.odd[j], rest = shuffle(IT.filter(q => q !== o)).slice(0, o ? 2 : 3); s.q.push(shuffle([...(o ? [{ it: o, odd: 1 }] : []), ...rest.map(it => ({ it, odd: 0 }))])); } s.log = []; }
  if (i === 2) { const R = POST.filter(p => p.real), F = shuffle(POST.filter(p => !p.real)); s.q = shuffle([...R, ...F.slice(0, 2)]); s.see = {}; s.log = []; }
  return s;
}
const slots = [[122, 214], [350, 214], [578, 214]];
export const swipe = () => false; export function move() { } export function up() { }
const answer = (s, ok, api, why) => { s.res = { ok, why, t: 0 }; s.log.push(ok); if (!ok) s.miss++; api.say(`${ok ? '맞아요!' : '아쉬워요.'} ${why}`, ok ? 'ok' : ''); };
export function down(s, x, y, api) {
  if (!s.i) {
    const it = s.odd.find(q => !s.got.includes(q) && inside(q.at, x, y)); if (it) { s.got.push(it); s.pop = { it, t: 0 }; s.note = { x: it.at[0], y: it.at[1] + (it.at[1] > 250 ? -it.at[3] - 24 : it.at[3] + 24), t: 0, m: it.why, ok: 1 }; if (s.got.length === 4) s.wait = 1.3; return; }
    const old = s.got.find(q => inside(q.at, x, y)); if (old) return; const fine = IT.find(q => q.s === s.sc && inside(q.at, x, y)); if (fine) { s.miss++; s.note = { x: fine.at[0], y: fine.at[1], t: 0, m: `${fine.name}${josa(fine.name)} 괜찮아 보여요` }; } return;
  }
  if (s.i === 1 && !s.res) { const n = slots.findIndex(([a, b]) => Math.abs(x - a) < 112 && Math.abs(y - b) < 96); if (n < 0) return; s.pick = n; const q = s.q[s.n], o = q.find(p => p.odd); answer(s, !!q[n].odd, api, o ? o.it.why : '세 장 모두 어색한 곳이 없었어요.'); }
}
const josa = w => ((w.charCodeAt(w.length - 1) - 44032) % 28 ? '은' : '는');
export const act = {
  none(s, _, api) { if (s.res) return; s.pick = -1; const o = s.q[s.n].find(p => p.odd); answer(s, !o, api, o ? o.it.why : '세 장 모두 어색한 곳이 없어요.'); },
  see(s, n, api) { if (s.res) return; s.see[n] = 1; api.say(''); },
  judge(s, v, api) { if (s.res || Object.keys(s.see).length < 2) return; const p = s.q[s.n]; s.pick = +v; answer(s, +v === p.real, api, p.why); s.see = { 0: 1, 1: 1, 2: 1 }; }
};
export function run(s, api) {
  if (!s.res) return; const N = s.q.length; s.res = null; s.n++; s.pick = null; s.see = {}; if (s.n < N) return; s.n = N - 1; const ok = s.log.filter(Boolean).length, k = ok >= N - 1;
  if (ok < Math.ceil(N / 2)) { const f = fresh(s.i); Object.assign(s, f); return api.tip(`${N}개 가운데 ${ok}개를 맞혔어요. 천천히 다시 살펴보세요.`); }
  if (s.i === 1) api.finish(k, `다섯 번 가운데 ${ok}번 맞혔어요!`); else api.finish(k, `소식 네 개 가운데 ${ok}개를 맞혔어요!`, `소식 네 개 가운데 ${ok}개를 바르게 가려냈어요.`, `소식마다 올린 사람과 다른 곳을 확인해 ${ok}개를 가려냈어요.`);
}
export function tick(s, dt, api) { s.t += dt; if (s.pop) s.pop.t += dt; if (s.note) s.note.t += dt; if (s.res) s.res.t += dt; if (s.wait > 0 && (s.wait -= dt) <= 0) api.finish(s.miss <= 2, '어색한 곳 네 군데를 모두 찾았어요!'); }
export const chip = s => (!s.i ? `찾은 곳 ${s.got.length} / 4` : `${s.i === 1 ? '문제' : '소식'} ${Math.min(s.n + 1, s.q.length)} / ${s.q.length}`);
const marks = s => `<p class="dt-log">${s.q.map((_, j) => `<i class="${s.log[j] == null ? '' : s.log[j] ? 'o' : 'x'}">${s.log[j] == null ? j + 1 : s.log[j] ? '○' : '✕'}</i>`).join('')}</p>`;
export function view(s, edit) {
  if (!s.i) return { run: '', ctl: `<p class="md-how">AI가 그린 그림이에요. <b>어색한 곳 네 군데</b>를 찾아 누르세요.</p>${s.got.length ? `<ul class="tx-res">${s.got.map(q => `<li class="ok">${q.why}</li>`).join('')}</ul>` : ''}<p class="md-how">⭐ 엉뚱한 곳을 두 번 넘게 누르지 않기</p>` };
  const last = s.n >= s.q.length - 1, run = edit && s.res ? (last ? '결과 보기 ▶' : '다음 ▶') : '';
  if (s.i === 1) return { run, ctl: `${marks(s)}<p class="md-how">세 장 가운데 <b>AI가 만든 그림</b>을 누르세요. 한 장도 없을 때도 있어요.</p><div class="ct-btns"><button class="btn" data-do="none"${s.res || !edit ? ' disabled' : ''}>셋 다 괜찮아요</button></div><p class="md-how">⭐ 다섯 번 가운데 네 번 넘게 맞히기</p>` };
  const p = s.q[s.n], few = Object.keys(s.see).length < 2;
  return { run, ctl: `${marks(s)}<div class="dt-chk">${ASK.map((a, j) => `<button data-do="see ${j}"${s.see[j] || s.res || !edit ? ' disabled' : ''}><b>${a}</b><span>${s.see[j] ? p.chk[j] : '눌러서 확인'}</span></button>`).join('')}</div><div class="dt-two"><button data-do="judge 1" class="o${s.res && s.pick === 1 ? ' on' : ''}"${few || s.res || !edit ? ' disabled' : ''}>믿어도 돼요</button><button data-do="judge 0" class="x${s.res && s.pick === 0 ? ' on' : ''}"${few || s.res || !edit ? ' disabled' : ''}>퍼뜨리지 않아요</button></div><p class="md-how">${few ? '두 가지 넘게 확인하면 정할 수 있어요.' : '⭐ 네 개 가운데 세 개 넘게 맞히기'}</p>` };
}
/* ---------- 그림 ---------- */
const ring = (g, [x, y, w, h], k = 1, c = '#e02b20') => { g.strokeStyle = '#fff'; g.lineWidth = 11; g.beginPath(); g.ellipse(x, y, w, h, 0, -1.6, -1.6 + TAU * k); g.stroke(); g.strokeStyle = c; g.lineWidth = 6; g.stroke(); };
export function draw(g, s, T) {
  const lite = small(g);
  if (!s.i) { SC[s.sc](g, Object.fromEntries(s.odd.map(q => [q.k, 1]))); for (const q of s.got) ring(g, q.at, s.pop && s.pop.it === q ? ease(clamp(s.pop.t / .4, 0, 1)) : 1); note(g, s.note); return; }
  g.fillStyle = '#f3ecdc'; g.fillRect(-600, -10, 1900, 530); g.fillStyle = '#e3d6bd'; g.fillRect(-600, 400, 1900, 150);
  if (s.i === 1) {
    s.q[s.n].forEach((p, j) => { const [x, y] = slots[j], r = s.res; photo(g, x, y, 220, 188, shot(p.it, p.odd), { on: r && s.pick === j }); if (r && p.odd) { const [a, b, z] = VIEW[p.it.k], k = 200 / 200, [c, d, w, h] = p.it.at; g.save(); g.beginPath(); g.rect(x - 108, y - 92, 216, 184); g.clip(); const m = Math.max(200 / 200, 168 / 160); ring(g, [x + (c - a) * z * m, y + (d - b) * z * m, Math.min(100, w * z * m), Math.min(84, h * z * m)], ease(clamp(r.t / .4, 0, 1))); g.restore(); pill(g, lite ? 'AI' : 'AI가 만든 그림', x, y + 104, '#e02b20', 18, '#fff', 1); } else if (r) mark(g, x + 92, y - 78, true, 14); });
    bot(g, 350, 488, 1.06, { t: T, mood: s.res ? (s.res.ok ? 'ok' : 'no') : 'think' }); if (!lite) tx(g, '어느 그림이 AI 그림일까요?', 350, 66, 26, '#5b4a2e'); return;
  }
  const p = s.q[s.n]; fill(g, box(26, 18, 440, 404, 16), '#fff', '#b9b4a6', 3); dot(g, 226, 46, 17, '#c9d3d8'); dot(g, 226, 42, 6, '#8c9aa1'); fill(g, P2(q => q.ellipse(226, 56, 10, 6, 0, 0, TAU)), '#8c9aa1'); tx(g, s.see[0] ? '올린 사람 확인함' : '누군가 올린 소식', 252, 47, 19, '#5b6a70', { a: 'left' });
  photo(g, 246, 214, 412, 278, p.f); wrap(g, p.t, 246, 388, lite ? 23 : 21, 412); if (s.see[2] && /AI/.test(p.chk[2])) { pill(g, lite ? 'AI' : p.chk[2].match(/“(.+)”/)[1], 392, 334, 'rgba(30,40,46,.8)', 15); }
  bot(g, 586, 404, 1.5, { t: T, mood: s.res ? (s.res.ok ? 'ok' : 'no') : 'think' }); if (s.res) { g.save(); g.translate(246, 196); const k = 1.5 - .5 * ease(clamp(s.res.t / .25, 0, 1)); g.scale(k, k); const c = p.real ? '#15803d' : '#c4281c'; fill(g, box(-150, -36, 300, 72, 12), 'rgba(255,255,255,.93)', c, 6); say(g, p.real ? '믿을 만한 소식' : '퍼뜨리면 안 돼요', 0, 2, 36, c); g.restore(); } else talkBox(g, '진짜일까요?', 578, 96, 584, 180, 22);
  ASK.forEach((a, j) => { const x = 128 + j * 222, on = s.see[j]; fill(g, box(x - 104, 440, 208, 48, 12), on ? '#dcf5e4' : 'rgba(255,255,255,.7)', on ? '#2f8f55' : '#b9b4a6', 2.5); tx(g, lite ? ['올린 이', '다른 곳', 'AI 표시'][j] : a, x + (on ? 10 : 0), 465, 19, on ? '#15603a' : '#8b8470'); if (on) mark(g, x - 88, 464, true, 10); });
}
function wrap(g, t, x, y, z, w) { g.font = `700 ${z}px Pretendard, "Malgun Gothic", sans-serif`; const L = ['']; for (const c of t.split(' ')) { const n = L.length - 1; if (g.measureText(`${L[n]} ${c}`).width > w && L[n]) L.push(c); else L[n] += (L[n] ? ' ' : '') + c; } L.forEach((l, i) => say(g, l, x, y + (i - (L.length - 1) / 2) * z * 1.25, z)); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
