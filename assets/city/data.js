/* 기술 실습실 · 건설 › 탄소 제로 도시 만들기 (지도와 규칙, 화면 없이도 계산됨)
   교과서 ② 151쪽 지속가능한 도시: 쿠리치바의 버스, 프라이부르크의 바람길, 베드제드의 빗물 재사용. star, moves, tries: 별을 받는 기준. 숫자는 게임용으로 정한 값 */
export const N = 7, DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const id = (r, c) => r * N + c, rc = i => [Math.floor(i / N), i % N], inside = (r, c) => r >= 0 && c >= 0 && r < N && c < N;
const cells = m => m.join('').split('');

/* ---------- ① 버스 길: 건물은 짝수 줄과 칸, 나머지는 길. ~ 강, T 역, g 공원 ---------- */
export const PEOPLE = { h: 10, a: 30, A: 50, s: 40, m: 30 };
export const BUS = [
  { len: 9, need: 180, star: 210, at: [1, 0], map: ['T.h.h.h', '.......', 's.a.g.g', '.......', 'a.a.m.g', '.......', 'A.A.h.h'] },
  { len: 12, need: 200, star: 230, at: [1, 0], map: ['T.a~h.m', '.......', 'g.a~g.h', '...~...', 'h.h~a.A', '.......', 'g.s~A.a'] },
  { len: 14, need: 230, star: 270, at: [5, 6], map: ['h.A.h.g', '.......', 'a.s.a.g', '~.~~~.~', 'a.m.A.h', '.......', 'a.h.g.T'] }
].map(b => ({ ...b, map: cells(b.map), at: id(...b.at) }));
export const isRoad = (m, i) => m[i] === '.';
export const near = i => { const [r, c] = rc(i); return DIR.map(([a, b]) => [r + a, c + b]).filter(([a, b]) => inside(a, b)).map(([a, b]) => id(a, b)); };
export const riders = (m, path) => { const s = new Set(); path.forEach(i => near(i).forEach(j => { if (PEOPLE[m[j]]) s.add(j); })); return s; };
export const sum = (m, set) => [...set].reduce((t, i) => t + PEOPLE[m[i]], 0);

/* ---------- ② 바람길: 바람은 산(칸 0쪽)에서 줄을 따라 분다. A 아파트, X 병원(못 옮김), h 집, t 나무 ---------- */
export const WIND = [
  { moves: 2, map: ['.h.h..t', 'A..h..h', '.h...h.', '...h..A', 'h.Ah..h', '.h..h..', 't..h..h'] },
  { moves: 3, map: ['A.h..h.', '.h..h.t', '.Ah.h..', 'h...h.h', '..h...A', 'A.h.h.h', 'h..h..t'] },
  { moves: 3, map: ['.h..h.A', 'X.h....', '.A.h.h.', 'h..h.t.', '.X....h', 'h..h.hA', '.h...hA'] }
].map(w => ({ ...w, map: cells(w.map) }));
export const tall = k => k === 'A' || k === 'X';
export const hot = m => { const s = []; for (let r = 0; r < N; r++) { let shut = false; for (let c = 0; c < N; c++) { const k = m[id(r, c)]; if (k === 'h' && shut) s.push(id(r, c)); if (tall(k)) shut = true; } } return s; };

/* ---------- ③ 빗물: 물은 이웃한 칸 가운데 가장 낮은 곳으로 흐른다. h 집, r 아스팔트, . 풀밭(놓을 수 있음) ---------- */
const HIGH = [
  [7.4, 7.1, 7.3, 7.3, 7.3, 7.3, 8.7, 7.4, 6.9, 5.9, 5.7, 7.2, 6.9, 7.2, 5.8, 5.6, 5.7, 5.5, 4.8, 6.4, 6.5, 5.2, 4.9, 5.7, 5.5, 4.7, 5.2, 5.4, 4.6, 4.7, 3.8, 4.1, 4.2, 4.1, 3.8, 2.7, 2.9, 3.6, 4, 4, 4, 2.3, 1.4, 0.8, 2.8, 3, 1.6, 1.7, 2],
  [9.1, 6.8, 7.5, 8.8, 8.3, 8.1, 8, 6.6, 6.3, 6.8, 7.8, 8.1, 5.8, 7.7, 6.7, 5.1, 5.5, 4.9, 4.7, 4.8, 5.8, 4.8, 4.8, 4.7, 4.7, 4.4, 5.7, 5.9, 3.4, 4.6, 4, 4.8, 4.2, 4.1, 3.6, 3.2, 2.2, 3.1, 2, 3.8, 3.1, 2.9, 2.6, 1.4, 0.5, 0.5, 1.8, 2.3, 1.7],
  [7.4, 7.6, 8, 7.8, 8, 8.6, 8.5, 7.2, 7.8, 7.6, 7.3, 7.8, 7.1, 6.2, 6.4, 7.2, 5, 6.4, 5.1, 7, 5.2, 6.1, 5.6, 4, 4.4, 3.6, 6.1, 4.8, 3.4, 4.6, 3.8, 4.9, 2.7, 2.9, 3.2, 3.2, 3.2, 3.5, 3.6, 2.4, 3.8, 4, 2.6, 3, 1.1, 1.1, 0.6, 2.1, 2.7]
];
export const RAIN = [
  { fall: 1, garden: 1, pond: 0, tries: 2, map: ['.rrr...', '.....r.', '.......', '.rr..h.', 'hrh..hr', '...h.rh', 'h..h...'] },
  { fall: 2, garden: 2, pond: 0, tries: 3, map: ['....r..', '......r', '...r...', '..hh.r.', 'hhh..hh', '..r....', '.......'] },
  { fall: 2, garden: 2, pond: 1, keep: 12, tries: 4, map: ['...r..r', 'r......', '.r..r..', 'h.hr.h.', '.rrh.h.', '.h.r...', '.h.....'] }
].map((w, i) => ({ ...w, map: cells(w.map), high: HIGH[i] }));
export const SOAK = 12, SAFE = 9; // 빗물 정원 하나가 머금는 물, 집이 견디는 물
export const down = (h, i) => { let b = -1; for (const j of near(i)) if (h[j] < h[i] && (b < 0 || h[j] < h[b])) b = j; return b; };
/* put: { 칸: 'garden' | 'pond' } → 칸마다 지나가는 물, 잠긴 집, 연못에 모인 물 */
export function flow(q, put = {}) {
  const f = Array(N * N).fill(0), came = Array(N * N).fill(0), order = q.high.map((h, i) => i).sort((a, b) => q.high[b] - q.high[a]); let kept = 0;
  for (const i of order) {
    came[i] = f[i]; f[i] += q.fall * (q.map[i] === '.' ? 1 : 2);
    if (put[i] === 'garden') f[i] = Math.max(0, f[i] - SOAK); if (put[i] === 'pond') { kept += f[i]; f[i] = 0; }
    const j = down(q.high, i); if (j >= 0) f[j] += f[i];
  }
  return { f, came, kept, wet: q.map.map((k, i) => (k === 'h' && came[i] > SAFE ? i : -1)).filter(i => i >= 0) };
}

/* ---------- ④ 탄소 제로: 건물과 길에서 탄소 구름이 나온다. e 빈 땅, f 공장 ---------- */
export const CARBON = { h: 1, a: 2, A: 3, s: 3, m: 3, f: 5 };
export const ZERO = { coin: 34, map: cells(['h.a.e.A', '.......', 'a.f.g.h', '.......', 'e.g.m.a', '.......', 's.h.e.g']), line: { r1: 5, r3: 2, r5: 3, c1: 1, c3: 4, c5: 1 } };
export const TOOL = {
  bus: { e: '🚌', name: '버스 길', cost: 3, text: '길 한 줄의 자동차 구름을 모두 없애요' },
  solar: { e: '☀️', name: '태양광 지붕', cost: 2, text: '지붕이 넓은 공장, 학교, 시장은 3개, 나머지는 1개' },
  vent: { e: '🏠', name: '새는 열 막기', cost: 1, text: '집 1개, 아파트 2개, 큰 아파트 3개' },
  reuse: { e: '♻️', name: '재활용 센터', cost: 4, text: '빈 땅에 지어 둘레 건물마다 1개' },
  tree: { e: '🌳', name: '숲', cost: 2, text: '빈 땅에 심어 3개를 흡수해요' }
};
const WIDE = 'smf', HOME = { h: 1, a: 2, A: 3 };
export const cut = (k, t) => (t === 'solar' ? (WIDE.includes(k) ? 3 : 1) : HOME[k] || 0);
export const around = i => { const [r, c] = rc(i), s = []; for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) if ((a || b) && inside(r + a, c + b)) s.push(id(r + a, c + b)); return s; };
/* put: { line: { r1: 1 }, at: { 칸: { solar, vent } | 'reuse' | 'tree' } } → 남은 구름과 쓴 코인 */
export function carbon(put) {
  const m = ZERO.map, left = {}, line = {}; let cost = 0, soak = 0;
  m.forEach((k, i) => { if (CARBON[k]) left[i] = CARBON[k]; });
  for (const [k, v] of Object.entries(ZERO.line)) { line[k] = put.line[k] ? 0 : v; if (put.line[k]) cost += TOOL.bus.cost; }
  for (const [i, v] of Object.entries(put.at)) {
    if (v === 'tree') { soak += 3; cost += TOOL.tree.cost; } else if (v === 'reuse') { cost += TOOL.reuse.cost; around(+i).forEach(j => { if (left[j] != null) left[j] -= 1; }); }
    else for (const t of ['solar', 'vent']) if (v[t]) { left[i] -= cut(m[i], t); cost += TOOL[t].cost; }
  }
  for (const i in left) left[i] = Math.max(0, left[i]);
  const add = o => Object.values(o).reduce((a, b) => a + b, 0), out = add(left) + add(line);
  return { left, line, out, soak, now: Math.max(0, out - soak), cost };
}
