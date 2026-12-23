/* 기술 실습실 · 완수를 기록하는 활동 목록.
   id와 미션 이름은 각 실습이 done(id, 미션)으로 보내는 값과 같아야 한다. 새 활동은 여기에 한 줄 추가한다. */
export const ACTS = [
  { unit: '건설', id: 'quake', href: 'construct/quake.html', name: '지진에 견디는 건물', mis: [['sway', '높이와 흔들림'], ['weak', '약한 층'], ['three', '세 가지 방법'], ['design', '설계 도전']] },
  { unit: '건설', id: 'order', href: 'construct/order.html', name: '건물 짓는 순서', mis: [['order', '순서 맞추기'], ['wait', '콘크리트 굳히기'], ['plan', '공사 기간 줄이기']] },
  { unit: '건설', id: 'road', href: 'construct/road.html', name: '산 넘어 도로 내기', mis: [['slope', '길 잇기'], ['soil', '흙 맞추기'], ['cost', '터널과 다리']] }
];
export const UNITS = [...new Set(ACTS.map(a => a.unit))];
export const known = id => ACTS.some(a => a.mis.some(m => a.id + '.' + m[0] === id));
