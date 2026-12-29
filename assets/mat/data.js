/* 기술 실습실 · 재료 › 재료 공방 (내용과 규칙)
   근거: 교육과정 9기가03-07 재료의 종류와 특성, 목적에 맞는 재료 고르기, 안전한 가공 / 신소재의 종류와 활용
   말은 쉽게: 밀도·전도성·열가소성 같은 용어 대신 뜬다, 전기가 통한다, 데우면 휜다 */
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const MAT = { wood: '나무', metal: '금속', plastic: '플라스틱' };

/* ---------- ① 정체를 밝혀라: 진짜 재료를 시험해 수첩을 채우고, 그 수첩으로 칠한 조각을 알아맞힌다 ---------- */
export const TEST = {
  tap: { e: '🔨', name: '두드리기', r: { wood: '통통', metal: '땡~', plastic: '탁탁' } },
  water: { e: '💧', name: '물에 넣기', r: { wood: '반쯤 뜸', metal: '가라앉음', plastic: '잠겨서 뜸' } },
  volt: { e: '💡', name: '전기 잇기', r: { wood: '안 켜짐', metal: '켜짐', plastic: '안 켜짐' } },
  heat: { e: '🔥', name: '데우기', r: { wood: '그대로', metal: '뜨거워짐', plastic: '휘어짐' } }
};
export const GUESS = [
  { name: '수첩 채우기', known: true, set: ['wood', 'metal', 'plastic'] },
  { name: '칠한 조각', set: ['wood', 'metal', 'plastic'], look: { wood: 'gray', metal: 'gray', plastic: 'gray' }, max: 2, mix: '나무, 금속, 플라스틱이 하나씩 있어요.' },
  { name: '속이는 조각', set: ['wood', 'metal', 'plastic', 'plastic2'], look: { wood: 'red', metal: 'sheet', plastic: 'silver', plastic2: 'sheet' }, max: 3, mix: '나무 1개, 금속 1개, 플라스틱 2개예요.' }
];
export const pieces = q => (q.known ? q.set : shuffle(q.set)).map(s => ({ k: s.replace('2', ''), look: q.known ? s : q.look[s], seen: {}, pick: '' }));
export const LETTER = ['가', '나', '다', '라'];

/* ---------- ② 어디에 뭘 쓸까: ok = 써도 되는 재료, no = 안 되는 까닭 ---------- */
export const USE = [
  { id: 'pan', name: '프라이팬', done: '달걀이 잘 익고 손도 안 뜨거워요!', parts: [
    { k: 'body', name: '바닥', need: '불 위에서 열을 잘 전해야 해요', ok: ['metal'], no: { wood: '바닥이 타 버렸어요. 나무는 불에 타요.', plastic: '바닥이 녹았어요. 플라스틱은 뜨거우면 흐물흐물해져요.' } },
    { k: 'grip', name: '손잡이', need: '잡아도 뜨겁지 않아야 해요', ok: ['wood', 'plastic'], no: { metal: '손잡이가 뜨거워요! 금속은 열을 잘 전해요.' } }] },
  { id: 'wire', name: '전선', done: '전구가 켜지고 만져도 안전해요!', parts: [
    { k: 'core', name: '속', need: '전기가 지나가야 해요', ok: ['metal'], no: { wood: '전구가 안 켜져요. 나무로는 전기가 지나가지 못해요.', plastic: '전구가 안 켜져요. 플라스틱으로는 전기가 지나가지 못해요.' } },
    { k: 'skin', name: '겉', need: '전기를 막고 잘 휘어야 해요', ok: ['plastic'], no: { metal: '찌릿! 겉으로도 전기가 흘러서 위험해요.', wood: '전선을 휘었더니 부러졌어요. 나무는 잘 휘지 않아요.' } }] },
  { id: 'stop', name: '버스 정류장', done: '비바람도 추위도 끄떡없는 정류장이에요!', parts: [
    { k: 'roof', name: '지붕', need: '비를 막고 햇빛은 들어와야 해요', ok: ['plastic'], no: { metal: '지붕 아래가 어두워요. 금속은 햇빛을 막아요.', wood: '지붕 아래가 어두워요. 나무는 햇빛을 막아요.' } },
    { k: 'post', name: '기둥', need: '센 바람과 비를 버텨야 해요', ok: ['metal'], no: { wood: '비를 맞은 기둥 아래가 썩었어요.', plastic: '바람에 기둥이 휘었어요. 더 튼튼해야 해요.' } },
    { k: 'seat', name: '의자', need: '겨울에 앉아도 차갑지 않아야 해요', ok: ['wood', 'plastic'], no: { metal: '의자가 얼음장 같아요. 금속은 금방 차가워져요.' } }] }
];

/* ---------- ③ 자르고 휘기: 휴대폰 거치대. 완성도 100%에서 실수할 때마다 줄어든다 ---------- */
export const WEAR = { goggle: { name: '보안경', ok: true }, apron: { name: '앞치마', ok: true }, glove: { name: '장갑', ok: true }, scarf: { name: '목도리', no: '목도리가 톱에 걸릴 수 있어요.' }, phone: { name: '헤드폰', no: '헤드폰을 쓰면 위험한 소리를 못 들어요.' }, slip: { name: '슬리퍼', no: '슬리퍼를 신으면 떨어진 물건에 발을 다쳐요.' } };
export const SAW = { x: 350, y0: 150, y1: 350, top: 235, low: 365, fast: 1050, cut: .18 }; // 연필 선 x, 판의 위아래, 톱이 움직이는 위아래, 너무 빠른 속도, 한 번 당길 때 잘리는 비율
export const HEAT = { lo: .56, hi: .76, sec: 5.4 }; // 말랑해지는 구간(0~1)과 끝까지 데우는 데 걸리는 시간
export const BEND = 70;
export const starOf = q => (q >= 80 ? 3 : q >= 50 ? 2 : 1), toneOf = q => ['#dc2626', '#c2570c', '#15803d'][starOf(q) - 1];

/* ---------- ④ 신소재 해결사 ---------- */
export const NEW = {
  sma: { name: '형상 기억 합금', find: '휘어도 데우면 원래 모양으로 돌아와요' },
  cfrp: { name: '탄소 섬유', find: '쇠보다 훨씬 가벼운데 튼튼해요' },
  cera: { name: '파인 세라믹', find: '아주 뜨거운 불에도 그대로예요' },
  bio: { name: '생분해 플라스틱', find: '땅에 묻으면 썩어서 없어져요' },
  aramid: { name: '아라미드 섬유', find: '방탄복을 만드는 실이에요. 칼에도 잘 안 잘려요' }
};
export const SMART = [
  { id: 'glass', ans: 'sma', name: '밟힌 안경', ask: '안경을 자꾸 밟아서 휘어져요. 다시 펴지는 안경을 만들어 주세요.', no: '밟았더니 휘어진 채로 있어요. 원래 모양으로 돌아오는 재료가 필요해요.', yes: '따뜻한 물에 넣었더니 다시 펴졌어요!' },
  { id: 'bike', ans: 'cfrp', name: '무거운 자전거', ask: '자전거가 무거워서 언덕을 못 올라가요. 튼튼하면서 가볍게 만들어 주세요.', no: '아직도 언덕을 못 올라가요. 가볍고 튼튼한 재료가 필요해요.', yes: '가벼워진 자전거로 언덕을 쑥쑥 올라가요!' },
  { id: 'ship', ans: 'cera', name: '돌아오는 우주선', ask: '우주선이 지구로 돌아올 때 바닥이 불타듯 뜨거워져요. 바닥을 지켜 주세요.', no: '바닥이 타 버렸어요. 아주 뜨거워도 견디는 재료가 필요해요.', yes: '불길 속에서도 바닥이 멀쩡해요!' },
  { id: 'farm', ans: 'bio', name: '밭에 남은 비닐', ask: '밭에 덮은 비닐이 땅속에 쓰레기로 남아요. 치우지 않아도 되는 비닐을 만들어 주세요.', no: '몇 달이 지나도 땅속에 그대로 있어요. 썩어서 없어지는 재료가 필요해요.', yes: '비닐은 사라지고 새싹이 잘 자라요!' },
  { id: 'hand', ans: 'aramid', name: '유리를 치우는 장갑', ask: '깨진 유리를 치우다가 장갑이 찢어져요. 찢어지지 않는 장갑을 만들어 주세요.', no: '일하기 어렵거나 손을 지키지 못해요. 잘 안 잘리는 천이 필요해요.', yes: '날카로운 유리를 잡아도 장갑이 멀쩡해요!' }
];
