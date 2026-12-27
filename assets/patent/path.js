/* 기술 실습실 · 발명 › 특허 받기: ④ 등록까지 가기 규칙
   달마다 시간이 흐르고, 옆 회사도 같은 발명을 준비한다. 기간은 특허법: 공개 1년 6개월, 심사 청구 3년, 등록료 3개월(늦으면 6개월 안에 더 내고), 권리는 출원일부터 20년 */
import { shuffle } from './exam.js';
export const DO = {
  search: ['🔍', '비슷한 발명 찾아보기', '2달'], docs: ['📐', '설명과 도면 만들기', '2달'], file: ['📮', '출원하기', ''], exam: ['🙋', '심사해 달라고 하기', ''],
  pay: ['💳', '등록료 내기', ''], show: ['📱', '영상 올려 자랑하기', ''], sell: ['🛒', '시장에 팔기', '1달'], wait: ['⏳', '기다리기', '']
};
const NOTE = [
  { t: '“컵 달린 우산은 이미 있어요. 무엇이 새로운가요?”', ok: '컵이 저절로 내려오는 점이 새롭다고 설명한다' },
  { t: '“누구나 쉽게 떠올릴 수 있는 것 같아요.”', ok: '컵이 저절로 내려와서 무엇이 좋아졌는지 설명한다' },
  { t: '“컵이 어떻게 내려오는지 설명서만 보고는 모르겠어요.”', ok: '처음 낸 도면에 맞게 설명을 더 알기 쉽게 고친다' }
];
const ADD = '처음 서류에 없던 새 기능을 덧붙인다', SKIP = '맞는 말이니 답하지 않고 둔다';
export const date = m => `${2027 + Math.floor((2 + m) / 12)}년 ${(2 + m) % 12 + 1}월`;
export function newGame() {
  const n = NOTE[Math.floor(Math.random() * NOTE.length)];
  return { stage: 'prep', m: 0, rival: 7, slips: 0, searched: false, docs: false, shown: null, filed: null, req: null, pub: false, late: 0, log: [], acts: shuffle(Object.keys(DO)), note: { t: n.t, o: shuffle([['ok', n.ok], ['add', ADD], ['skip', SKIP]]) },
    ev: { e: '💡', t: '끝에 컵을 달아 빗물을 받는 우산을 생각해 냈어요!', s: '옆 회사도 비슷한 우산을 만들고 있대요. 무엇부터 할까요?' } };
}
export function act(G, id) {
  const ev = (e, t, s, bad) => { G.ev = { e, t, s: s || '', bad: !!bad }; }, slip = (t, s) => { G.slips++; ev('🤔', t, s, true); }, log = (e, t) => G.log.push([G.m, e, t]);
  const fail = (e, t, s) => { ev(e, t, s, true); G.stage = 'fail'; };
  const show = t => { if (G.shown != null) return slip('이미 모두에게 알렸어요.'); G.shown = G.m; G.rival -= 2; G.slips += 2; log('📱', '알림'); ev('📱', t, '출원하기 전에 알려져서 새로운 발명이 아니게 될 뻔해요. 옆 회사도 보고 서두르기 시작했어요.', true); };
  const publish = () => { G.pub = true; log('📢', '공개'); };

  if (G.stage === 'prep') {
    if (id === 'search') { if (G.searched) return slip('이미 찾아봤어요.'); G.searched = true; G.m += 2; log('🔍', '찾아보기'); if (G.docs) { G.m++; G.slips++; ev('🔍', '컵 달린 우산은 이미 있었어요. 컵이 저절로 내려오게 바꾸고 서류도 고쳤어요.', '서류를 다시 쓰느라 한 달이 더 걸렸어요.', true); } else ev('🔍', '컵 달린 우산은 이미 있었어요. 그래서 컵이 저절로 내려오게 바꿨어요.', '이제 내 발명만의 새로운 점이 생겼어요.'); }
    if (id === 'docs') { if (G.docs) return slip('서류는 이미 만들었어요.'); G.docs = true; G.m += 2; log('📐', '서류'); ev('📐', '도면과 발명 설명서를 다 만들었어요.', '서류는 아직 내 책상 위에 있어요.'); }
    if (id === 'file') { if (!G.docs) return slip('낼 서류가 아직 없어요.'); G.filed = G.m; G.stage = 'filed'; log('📮', '출원'); ev('📮', '출원 번호를 받았어요. 옆 회사보다 빨랐어요!', G.shown != null ? '먼저 알린 사실도 함께 적어 냈어요. 알린 지 1년 안이라 다행이에요.' : '이제 내 서류는 어떻게 될까요?'); return; }
    if (id === 'exam') return slip('아직 출원하지 않았어요.', '심사할 서류가 없어요.');
    if (id === 'pay') return slip('등록 결정이 나지 않았어요.', '지금은 낼 돈이 없어요.');
    if (id === 'show') show('영상이 인기를 끌었어요!');
    if (id === 'sell') { if (G.shown == null) G.m++; show('우산이 잘 팔려요!'); }
    if (id === 'wait') { G.m++; slip('한 달이 그냥 지나갔어요.', '옆 회사는 쉬지 않고 준비하고 있어요.'); }
    if (G.m > G.rival) { log('🏭', '옆 회사 출원'); fail('🏭', '옆 회사가 먼저 출원했어요.', '같은 발명이면 먼저 출원한 쪽이 특허를 받아요.'); }
    return;
  }
  if (G.stage === 'filed') {
    if (id === 'exam') { if (G.req != null) return slip('심사해 달라고 이미 말했어요.'); G.req = G.m; log('🙋', '심사 신청'); return ev('🙋', '심사를 기다리는 줄에 섰어요.', '앞에 발명이 많아서 시간이 걸려요.'); }
    if (id === 'show' || id === 'sell') return ev(id === 'show' ? '📱' : '🛒', id === 'show' ? '영상을 올렸어요.' : '우산을 팔기 시작했어요.', '이미 출원했으니 알려도 괜찮아요. ‘특허 출원 중’이라고 쓸 수 있어요.');
    if (id === 'file') return slip('출원은 이미 했어요.'); if (id === 'pay') return slip('등록 결정이 나지 않았어요.', '아직 심사 결과가 없어요.');
    if (id !== 'wait') return slip('서류는 이미 냈어요.', '지금 할 일은 따로 있어요.');
    if (G.req == null) {
      G.m += 6; const age = G.m - G.filed; if (age >= 36) return fail('🗑️', '3년 안에 심사해 달라고 하지 않았어요.', '출원을 거두어들인 것이 되어 특허를 받을 수 없어요.');
      if (age === 18) { G.slips++; publish(); return ev('📢', '1년 6개월이 지나 발명 내용이 모두에게 공개됐어요.', '그런데 심사는 시작되지 않았어요.', true); }
      return slip(age === 30 ? '벌써 2년 반이 지났어요. 여섯 달밖에 안 남았어요!' : '여섯 달 동안 아무 일도 없었어요.', '심사관은 아직 내 서류를 보지 않는대요. 왜일까요?');
    }
    if (!G.pub) { G.m = Math.max(G.m, G.filed + 18); publish(); return ev('📢', '1년 6개월이 지나 발명 내용이 모두에게 공개됐어요.', '이제 누구나 읽을 수 있어요. 심사는 아직 끝나지 않았어요.'); }
    G.m = Math.max(G.m + 2, G.req + 20);
    if (!G.searched) { log('❌', '거절'); return fail('❌', '심사관이 컵 달린 우산을 찾아냈어요.', '이미 있던 발명이라 거절됐어요. 출원하기 전에 찾아봤다면 고칠 수 있었어요.'); }
    G.stage = 'note'; log('✉️', '거절 이유'); return ev('✉️', '심사관이 편지를 보냈어요. ' + G.note.t, '이대로면 거절돼요. 어떻게 답할까요?');
  }
  if (G.stage === 'note') {
    if (id === 'add') return slip('처음 서류에 없던 내용은 나중에 넣을 수 없어요.', '심사관의 편지: ' + G.note.t);
    if (id === 'skip') { log('❌', '거절'); return fail('❌', '정해진 날까지 답하지 않아 거절됐어요.', '거절 이유를 받아도 고치거나 설명할 기회가 있어요.'); }
    G.m += 3; G.stage = 'grant'; log('✅', '등록 결정'); return ev('✅', '심사관이 다시 살펴보고 등록 결정을 내렸어요!', '아직 특허권이 생긴 것은 아니에요.');
  }
  if (G.stage === 'grant') {
    if (id === 'pay') { G.stage = 'done'; log('💳', '등록'); return ev('🏅', '특허권을 받았어요!', ''); }
    if (id !== 'wait') return slip('지금 할 일은 따로 있어요.', '등록 결정을 받고 석 달 안에 할 일이 있어요.');
    G.m += 3; G.late++; if (G.late > 2) { return fail('🗑️', '끝내 등록료를 내지 않았어요.', '특허를 포기한 것이 됐어요.'); }
    return slip('석 달이 그냥 지나갔어요.', G.late === 1 ? '기한이 지나서 이제 돈을 더 내야 해요.' : '석 달 뒤면 특허를 포기한 것이 돼요.');
  }
}
