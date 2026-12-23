/* 기술 실습실 · 건설 › 건물 짓는 순서 (내용과 계산)
   STAGES: ① 공사 8단계  concrete(): ② 콘크리트 굳기  TASKS·checkPlan(): ③ 공정표 */

/* ---------- ① 공사 8단계 (앞 단계가 끝나야 다음을 할 수 있다) ---------- */
export const STAGES = [
  { k: 'start', name: '착공', sub: '공사를 시작한다고 알려요' },
  { k: 'temp', name: '가설 공사', sub: '울타리와 임시 시설을 세워요', no: '아직 공사를 시작한다고 알리지 않았어요.' },
  { k: 'dig', name: '토공사', sub: '땅을 파고 흙을 옮겨요', no: '울타리가 없어서 지나가던 사람이 구덩이에 빠질 수 있어요.' },
  { k: 'found', name: '기초 공사', sub: '건물을 받칠 바닥을 만들어요', no: '기초는 땅속에 들어가요. 들어갈 자리가 아직 없어요.' },
  { k: 'frame', name: '골조 공사', sub: '기둥, 벽, 지붕을 세워요', no: '받쳐 줄 것이 없어서 건물이 기울어요.' },
  { k: 'pipe', name: '설비 공사', sub: '전선과 물관을 넣어요', no: '전선과 물관이 지나갈 벽이 아직 없어요.' },
  { k: 'finish', name: '마감 공사', sub: '창문, 단열재, 벽지를 붙여요', no: '벽지부터 바르면 전선을 넣을 때 다시 뜯어야 해요.', no2: '창문을 달고 벽지를 바를 벽이 아직 없어요.' },
  { k: 'done', name: '준공', sub: '검사를 받고 공사를 마쳐요', no: '아직 덜 지어서 검사를 통과할 수 없어요.' }
];

/* ---------- ② 콘크리트 굳기 ----------
   시간에 따른 세기 t/(4+0.85t)(ACI 식, 20℃에서 28일이면 1), 온도 영향은 적산온도 (온도+10)/30.
   바닥 밑 거푸집은 설계 세기의 2/3 또는 14MPa가 되어야 뗀다. 여기서는 24MPa 콘크리트에 14MPa. */
export const SEASON = { summer: { name: '여름', temp: 30 }, winter: { name: '겨울', temp: 5 } };
export const NEED = 14 / 24;
export const strength = (day, temp) => { const t = day * (temp + 10) / 30; return t / (4 + .85 * t); };
export const concrete = (day, season) => { // 0 버팀, 1 금이 가고 처짐, 2 무너짐
  const s = strength(day, SEASON[season].temp);
  return { s, r: s >= NEED ? 0 : s >= .36 ? 1 : 2 };
};
export const firstOK = season => { let d = 1; while (concrete(d, season).r) d++; return d; };

/* ---------- ③ 공정표 ---------- */
export const TASKS = [
  { k: 'temp', name: '울타리 치기', w: 1, c: '#64748b', pre: {} },
  { k: 'dig', name: '땅 파기', w: 2, c: '#a16207', pre: { temp: '울타리가 없는데 땅을 파고 있어요. 지나가던 사람이 다칠 수 있어요.' } },
  { k: 'found', name: '기초 만들기', w: 3, c: '#a16207', pre: { dig: '땅을 다 파지 않아서 기초를 놓을 자리가 없어요.' } },
  { k: 'frame', name: '뼈대 세우기', w: 8, c: '#475569', pre: { found: '기초가 덜 됐는데 뼈대를 세우고 있어요. 건물이 기울어요.' } },
  { k: 'pipe', name: '전선·물관 넣기', w: 3, c: '#2563eb', pre: { frame: '벽이 덜 섰는데 전선과 물관을 넣으려고 해요.' } },
  { k: 'window', name: '창문 달기', w: 2, c: '#0d9488', pre: { frame: '벽이 덜 서서 창문을 끼울 곳이 없어요.' } },
  { k: 'roof', name: '지붕 방수하기', w: 2, c: '#0d9488', pre: { frame: '지붕이 아직 없는데 방수를 하려고 해요.' } },
  { k: 'insul', name: '단열재 붙이기', w: 2, c: '#0d9488', pre: { pipe: '단열재로 덮으면 전선과 물관을 넣을 수 없어요.', window: '창문이 없어서 비가 들이쳐요. 단열재가 젖어요.', roof: '지붕에서 비가 새요. 단열재가 젖어요.' } },
  { k: 'paper', name: '벽지·바닥 깔기', w: 3, c: '#0d9488', pre: { insul: '벽지를 먼저 바르면 단열재를 넣을 때 뜯어야 해요.' } },
  { k: 'paint', name: '바깥벽 칠하기', w: 2, c: '#0d9488', pre: { window: '창문을 달다가 새로 칠한 벽이 긁혀요.' } },
  { k: 'yard', name: '마당 꾸미기', w: 2, c: '#0d9488', pre: { paint: '바깥벽을 칠하는 발판이 아직 마당에 있어요.' } },
  { k: 'check', name: '준공 검사', w: 1, c: '#7c3aed', pre: { paper: '벽지와 바닥이 아직 안 끝나서 검사를 받을 수 없어요.', yard: '마당이 아직 안 끝나서 검사를 받을 수 없어요.' } }
];
export const SERIAL = TASKS.reduce((a, t) => a + t.w, 0);
export const serialPlan = () => { let s = 0; return Object.fromEntries(TASKS.map(t => { const v = s; s += t.w; return [t.k, v]; })); };
const T = Object.fromEntries(TASKS.map(t => [t.k, t]));
export const endOf = plan => Math.max(...TASKS.map(t => plan[t.k] + t.w));
/* 가장 빨리 할 수 있는 계획과 주공정(늦어지면 전체가 늦어지는 일) */
export const best = (() => {
  const s = {}; for (const t of TASKS) s[t.k] = Math.max(0, ...Object.keys(t.pre).map(p => s[p] + T[p].w));
  const end = endOf(s), late = {};
  for (const t of [...TASKS].reverse()) late[t.k] = Math.min(end, ...TASKS.filter(x => t.pre && x.pre[t.k] != null).map(x => late[x.k] - x.w));
  return { plan: s, end, critical: TASKS.filter(t => late[t.k] - t.w === s[t.k]).map(t => t.k) };
})();
/* 가장 먼저 부딪히는 문제: { at: 주, k, p, why } 또는 null */
export function checkPlan(plan) {
  let bad = null;
  for (const t of TASKS) for (const [p, why] of Object.entries(t.pre)) if (plan[t.k] < plan[p] + T[p].w && (!bad || plan[t.k] < bad.at)) bad = { at: plan[t.k], k: t.k, p, why };
  return bad;
}
