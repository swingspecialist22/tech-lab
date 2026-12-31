/* 기술 실습실 · 발명 › 표준이 사라진 날 (화면)
   ① 충전선 대소동 plug.js ② 제각각 컨테이너 box.js ③ 책상과 신호등 fit.js ④ 그림 문자 sign.js. 함께 쓰는 그림 art.js, 세 판짜리 틀 construct/rounds.js, 모양은 .md- .se- 를 함께 씀
   게임마다 세 판이고 판마다 별 하나. 저장: star(게임마다 가장 많이 받은 별). 근거: 교과서 ① 136~139쪽 */
import { makeRounds, pic } from '../construct/rounds.js';
import { chaos, goblin, dummy, room } from './art.js';
import * as plug from './plug.js';
import * as box from './box.js';
import * as fit from './fit.js';
import * as pict from './sign.js';

const games = { plug, box, fit, sign: pict };
const missions = [
  { key: 'plug', name: '① 충전선 대소동', text: '서로 맞지 않는 충전선과 전구를 바로잡으세요.', learn: ['여러 사람이 편하게 쓰려고 크기와 모양, 방법을 하나로 정한 것이 <b>표준</b>이에요. 우리나라에는 <b>한국 산업 표준(KS)</b>이 있어요.', '다른 회사 물건끼리도 서로 맞는 것을 <b>호환</b>된다고 해요. 충전선과 건전지, 전구가 그래요.'] },
  { key: 'box', name: '② 제각각 컨테이너', text: '크기가 제각각인 상자를 빠르게 옮길 방법을 찾으세요.', learn: ['컨테이너 크기를 <b>하나로 정하면</b> 배, 기차, 트럭, 크레인을 모두 거기에 맞춰 만들 수 있어요.', '짐을 다시 풀지 않고 그대로 옮기니 시간과 <b>돈이 크게 줄어요</b>.'] },
  { key: 'fit', name: '③ 책상과 신호등', text: '책상과 의자, 신호등을 모두에게 맞게 정하세요.', learn: ['교실의 책상과 의자는 키에 맞춰 <b>호수</b>가 정해져 있어요. 그래서 바른 자세로 앉을 수 있어요.', '신호등은 색의 뜻도, 초록불이 켜지는 시간도 정해져 있어 <b>누구나 안전하게</b> 건너요.'] },
  { key: 'sign', name: '④ 그림 문자', text: '글을 몰라도 알아볼 수 있는 안내 그림을 되살리세요.', learn: ['글 대신 뜻을 나타내는 그림을 <b>그림 문자(픽토그램)</b>라고 해요.', '<b>금지는 빨간 동그라미, 경고는 노란 세모, 비상구 같은 안전 안내는 초록 네모</b>로 정해 두면 나라가 달라도 뜻이 통해요.'] }
];
/* 안내 창 그림 */
const see = (G, i, f, z = .84) => () => pic(G.still(i, f), z);
const town = (f, z = .84, x = 350, y = 262) => () => pic(f, z, x, y);
const wired = s => { for (let r = 0; r < 3; r++) { const a = s.pcs.find(p => p.a === s.w[r] && s.pcs.some(q => q.a === p.b && q.b === s.d[r])); a.at = r * 2; s.pcs.find(p => p.a === a.b && p.b === s.d[r]).at = r * 2 + 1; } s.end = [3, 3, 3]; s.go = { t: 2.4, ok: true }; };
const load = s => { s.q = Array(9).fill([2, 2]); s.n = 9; s.put = [{ x: 0, w: 3, h: 2, r: 0, c: '#e0573a' }, { x: 5, w: 3, h: 2, r: 0, c: '#2f7fd1' }, { x: 2, w: 4, h: 1, r: 2, c: '#3a9a5c' }, { x: 6, w: 2, h: 2, r: 2, c: '#9a55c0' }]; s.top = [2, 2, 3, 3, 3, 3, 4, 4]; s.go = { t: 1, ok: 1 }; };
const talk = {
  plug: [
    [{ tag: '어느 날 아침', t: '도깨비가 표준을 가져갔어요', p: '마을의 물건이 모두 제각각이 되어 서로 맞지 않아요.', a: town(g => { chaos(g, 1); goblin(g, 372, 430, 1.75, 1.2, { up: 1 }); }) }, { t: '기기 세 대를 켜 주세요', p: '충전선 끝의 모양이 모두 달라요. 모양이 맞는 것끼리 이어 보세요.', a: see(plug, 0) }],
    [{ t: '켜기는 했지만 번거로워요', p: '기기 세 대를 켜는 데 물건이 여섯 개나 들었어요.', a: see(plug, 0, wired) }, { t: '충전선 모양을 하나로 정하세요', p: '네 가지를 시험해 보고, 모두가 쓰기 좋은 것을 고르세요.', a: see(plug, 1) }],
    [{ t: '이제 선 하나로 다 돼요', p: '모양을 하나로 정하니 서로 빌려 쓸 수도 있어요.', a: see(plug, 1, s => { s.sel = s.c.findIndex(c => c.thin && c.flip && c.hard); s.go = { t: 1.9, ok: 1 }; }) }, { t: '전구도 딱 맞아야 해요', p: '여러 회사가 만든 전구예요. 정한 크기에 맞는지 검사하세요.', a: see(plug, 2) }]],
  box: [
    [{ tag: '두 번째 소동', t: '항구의 상자가 제각각이에요', p: '도깨비 방망이에 맞아 길이와 높이가 모두 달라졌어요.', a: town(g => { chaos(g, 1); goblin(g, 330, 430, 1.55, 1.2, { up: 1 }); }, 1, 420, 300) }, { t: '배에 모두 실어 주세요', p: '상자가 하나씩 내려와요. 빨간 선을 넘지 않게 자리를 고르세요.', a: see(box, 0) }],
    [{ t: '싣는 데 오래 걸렸어요', p: '크기가 다르니 하나하나 자리를 맞춰야 하고 빈틈도 남아요.', a: see(box, 0, load) }, { t: '알맞은 길이를 하나 정하세요', p: '트럭, 기차, 배에 모두 빈틈없이 실려야 해요.', a: see(box, 1) }],
    [{ t: '어디에나 딱 맞아요', p: '배에서 기차로, 기차에서 트럭으로 그대로 옮길 수 있어요.', a: see(box, 1, s => { s.v[0] = [8, 16, 24]; s.len = 8; s.go = { t: 3, n: [1, 2, 3], left: [0, 0, 0], all: 6, ok: 1 }; }) }, { t: '크레인으로 옮겨 주세요', p: '트럭이 갈 도시의 컨테이너를 찾아 보내세요. 적게 옮겨 놓을수록 좋아요.', a: see(box, 2) }]],
  fit: [
    [{ tag: '세 번째 소동', t: '책상과 의자가 안 맞아요', p: '키에 맞는 호수를 적은 표까지 사라졌어요.', a: see(fit, 0, s => { s.kid[0] = 150; s.c = 26; s.d = 46; s.go = { t: .2, bad: ['back', ''] }; }) }, { t: '친구를 편하게 앉혀 주세요', p: '의자와 책상의 높이를 바꿔 바른 자세로 만들어 주세요.', a: see(fit, 0) }],
    [{ t: '모두 바르게 앉았어요', p: '키마다 표준 호수가 있으면 금방 고를 수 있어요.', a: see(fit, 0, s => { s.j = 2; s.no = 5; s.kid[2] = 165; s.c = 42; s.d = 70; s.go = { t: 1, ok: 1 }; }) }, { t: '초록불 시간을 정하세요', p: '모두 안전하게 건널 만큼, 하지만 너무 길지 않게 켜야 해요.', a: see(fit, 1, s => { s.len[0] = 15; }) }],
    [{ t: '모두 안전하게 건넜어요', p: '길이가 다른 횡단보도도 같은 방법으로 시간을 정해요.', a: see(fit, 1, s => { s.len[0] = 15; s.sec = 22; s.go = { t: 3, clock: 24, ok: 1 }; }) }, { t: '신호등 색의 뜻이 바뀌었어요', p: '마을마다 색의 뜻이 달라요. 잘 외워 두고 운전해 보세요.', a: see(fit, 2) }]],
  sign: [
    [{ tag: '마지막 소동', t: '안내 그림이 모두 사라졌어요', p: '우리글을 모르는 손님들이 길을 못 찾고 있어요.', a: town(g => { room(g); [[150, '#4b86c9'], [350, '#4f9a6b'], [550, '#ef5b7b']].forEach(([x, c]) => { g.setLineDash([10, 8]); g.strokeStyle = '#8b98a5'; g.lineWidth = 4; g.strokeRect(x - 52, 60, 104, 104); g.setLineDash([]); dummy(g, x, 430, 1.7, { c, fly: .0001 }); g.fillStyle = '#8b98a5'; g.font = '700 54px Pretendard, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, 114); }); }) }, { t: '알맞은 그림을 달아 주세요', p: '장소를 보고, 그림만으로 뜻이 통하는 것을 고르세요.', a: see(pict, 0) }],
    [{ t: '그림만 보고 길을 찾아요', p: '글이 달라도 그림은 모두에게 같은 뜻이에요.', a: see(pict, 0, s => { s.on = [1, 1, 1, 1, 1, 1]; s.go = { t: 0 }; }) }, { t: '사람이 쓰러졌어요', p: '그림을 따라 심장 제세동기를 서둘러 찾아오세요.', a: see(pict, 1) }],
    [{ t: '제때 가져왔어요', p: '급할 때는 글보다 그림이 빨라요.', a: see(pict, 1, s => { s.on = 1; s.go = { t: 1.7 }; }) }, { t: '학교에 달 그림을 만드세요', p: '판의 색과 모양, 그림을 골라 누구나 알아보게 만드세요.', a: see(pict, 2) }]]
};
makeRounds({ prefix: 'std', missions, games, talk, tall: { plug: 690, box: 690, fit: 700, sign: 720 }, msg: { plug: ['low', 'up', 'low'], box: ['low', 'low', 'up'], fit: ['up', 'low', 'low'], sign: ['low', 'up', 'up'] }, ranks: [[0, '🔰 표준 새내기'], [4, '🔌 맞춤 해결사'], [8, '📏 표준 지킴이'], [12, '🏅 표준 박사']] });
