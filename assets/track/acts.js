/* 기술 실습실 · 완수를 기록하는 활동 목록.
   id와 미션 이름은 각 실습이 done(id, 미션)으로 보내는 값과 같아야 한다. 새 활동은 여기에 한 줄 추가한다. */
export const ACTS = [
  { unit: '발명', id: 'std', href: 'invent/standard.html', name: '표준이 사라진 날', mis: [['plug', '충전선 대소동'], ['box', '제각각 컨테이너'], ['fit', '책상과 신호등'], ['sign', '그림 문자']] },
  { unit: '발명', id: 'scamper', href: 'invent/scamper.html', name: '스캠퍼 발명 공방', mis: [['change', '바꿔 보기'], ['guess', '무엇을 했을까'], ['three', '세 가지로 해결하기'], ['pick', '하나 고르기']] },
  { unit: '발명', id: 'rope', href: 'invent/rope.html', name: '줄 없는 줄넘기 만들기', mis: [['find', '불편 찾기'], ['build', '조립하기'], ['tune', '돌려 보고 고치기'], ['rate', '평가하기']] },
  { unit: '발명', id: 'patent', href: 'invent/patent.html', name: '특허 받기', mis: [['exam', '심사관 되기'], ['search', '먼저 찾아보기'], ['doc', '설명서 만들기'], ['path', '등록까지 가기']] },
  { unit: '재료', id: 'mat', href: 'material/lab.html', name: '재료 공방', mis: [['guess', '정체를 밝혀라'], ['use', '어디에 뭘 쓸까'], ['make', '자르고 휘기'], ['new', '신소재 해결사']] },
  { unit: '건설', id: 'quake', href: 'construct/quake.html', name: '지진에 견디는 건물', mis: [['sway', '높이와 흔들림'], ['weak', '약한 층'], ['three', '세 가지 방법'], ['design', '설계 도전']] },
  { unit: '건설', id: 'order', href: 'construct/order.html', name: '건물 짓는 순서', mis: [['order', '순서 맞추기'], ['wait', '콘크리트 굳히기'], ['plan', '공사 기간 줄이기']] },
  { unit: '건설', id: 'road', href: 'construct/road.html', name: '산 넘어 도로 내기', mis: [['slope', '길 잇기'], ['soil', '흙 맞추기'], ['cost', '터널과 다리']] },
  { unit: '건설', id: 'city', href: 'construct/city.html', name: '탄소 제로 도시 만들기', mis: [['bus', '버스 길 내기'], ['wind', '바람길 열기'], ['rain', '빗물 잡기'], ['zero', '탄소 제로 도시']] },
  { unit: '건설', id: 'sea', href: 'construct/sea.html', name: '해저 터널 뚫기', mis: [['probe', '바다 밑 살피기'], ['drill', '굴착기 몰기'], ['meet', '가운데서 만나기'], ['safe', '대피 훈련']] },
  { unit: '건설', id: 'era', href: 'construct/time.html', name: '시간 여행 건축가', mis: [['arch', '로마의 물길'], ['wood', '신라의 나무 탑'], ['gothic', '중세의 높은 성당'], ['lean', '기울어진 빌딩']] },
  { unit: '에너지', id: 'town', href: 'energy/town.html', name: '우리 마을 전기 만들기', mis: [['s1', '1단계 맑은 날'], ['s2', '2단계 흐린 날까지'], ['s3', '3단계 바람 없는 날까지']] },
  { unit: '에너지', id: 'solar', href: 'energy/solar.html', name: '태양광 패널 실험', mis: [['dir', '방향 찾기'], ['spring', '봄·가을 각도'], ['summer', '여름 각도'], ['winter', '겨울 각도']] },
  { unit: '에너지', id: 'wind', href: 'energy/wind.html', name: '풍력 발전기 실험', mis: [['wind', '바람 세기'], ['len', '날개 길이'], ['pitch', '날개 각도'], ['h', '탑 높이']] },
  { unit: '수송', id: 'drone', href: 'transport/drone.html', name: '드론 띄우기', mis: [['spin', '프로펠러 방향'], ['move', '세기로 움직이기'], ['power', '배터리와 무게'], ['deliver', '배달하기']] },
  { unit: '수송', id: 'dmake', href: 'transport/make.html', name: '드론 만들기', mis: [['design', '설계하기'], ['wire', '연결하기'], ['balance', '균형 잡기'], ['damp', '흔들림 줄이기'], ['fly', '첫 비행']] },
  { unit: '수송', id: 'dcode', href: 'transport/code.html', name: '드론 코딩', mis: [['seq', '순서대로'], ['loop', '반복하기'], ['sense', '센서로 찾기'], ['farm', '논에 비료 주기']] },
  { unit: '수송', id: 'taxi', href: 'transport/taxi.html', name: '자율주행 택시 회사', mis: [['eye', '센서 달기'], ['rule', '판단 규칙'], ['stop', '부드럽게 멈추기'], ['ride', '택시 보내기']] },
  { unit: '수송', id: 'tcode', href: 'transport/taxi-code.html', name: '자율주행 택시 코딩', mis: [['look', '앞을 보고 멈추기'], ['light', '신호등 지키기'], ['first', '무엇이 먼저일까'], ['work', '택시 영업하기']] },
  { unit: '생명기술', id: 'bio', href: 'bio/lab.html', name: '생명공학 연구소', mis: [['clone', '핵이식'], ['recomb', '유전자 재조합'], ['crispr', '유전자 가위'], ['quest', '연구 의뢰']] },
  { unit: '생명기술', id: 'med', href: 'bio/hospital.html', name: '미래 병원', mis: [['arm', '수술 로봇'], ['pill', '캡슐 로봇'], ['hand', '로봇 손'], ['ai', 'AI 의사 도우미']] },
  { unit: '정보통신', id: 'aide', href: 'ict/ai-detective.html', name: 'AI 탐정 사무소', mis: [['teach', 'AI 가르치기'], ['why', '왜 틀렸을까'], ['real', '진짜일까 가짜일까'], ['guard', '지켜야 할 정보']] },
  { unit: '아두이노', id: 'ardu', href: 'arduino/lab.html', name: '아두이노 실습', mis: [['blink', 'LED 깜빡이기'], ['traffic', '신호등'], ['button', '버튼'], ['pot', '가변저항'], ['light', '자동 가로등'], ['buzzer', '부저'], ['servo', '서보 모터']] },
  { unit: '아두이노', id: 'robot', href: 'arduino/robot.html', name: '라인 트레이서 로봇', mis: [['go', '앞으로 가서 멈추기'], ['stop', '정지선에서 멈추기'], ['oval', '선 따라 한 바퀴'], ['curvy', '구불구불 길'], ['stopbar', '정지선 지키기']] },
  { unit: '아두이노', id: 'farm', href: 'arduino/farm.html', name: '스마트팜', mis: [['water', '물 주기'], ['fan', '더우면 환풍기'], ['light', '흐린 날 조명'], ['all', '스마트팜 완성']] },
  { unit: '라즈베리파이', id: 'rpi', href: 'rpi/lab.html', name: '파이썬으로 부품 제어', mis: [['blink', 'LED 깜빡이기'], ['button', '버튼'], ['traffic', '신호등'], ['dim', 'LED 밝기'], ['bell', '초인종'], ['melody', '도레미'], ['servo', '서보 모터'], ['dist', '거리 재기'], ['park', '후방 감지기'], ['porch', '자동 현관등'], ['window', '온실 창문']] },
  { unit: '라즈베리파이', id: 'rover', href: 'rpi/rover.html', name: 'AI 자율주행 로봇', mis: [['send', '명령 보내기'], ['sense', '거리 받기'], ['card', 'AI 카드 조종'], ['auto', '자율주행']] },
  { unit: '융합 기술', id: 'mars', href: 'fusion/mars.html', name: '화성 기지 살아남기', mis: [['rover', '탐사차 보내기'], ['site', '기지 자리 찾기'], ['loop', '돌려 쓰기 잇기'], ['storm', '먼지 폭풍 버티기']] }
];
export const UNITS = [...new Set(ACTS.map(a => a.unit))];
export const known = id => ACTS.some(a => a.mis.some(m => a.id + '.' + m[0] === id));
