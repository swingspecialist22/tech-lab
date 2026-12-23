/* 기술 실습실 · 건설 › 산 넘어 도로 내기 (지형, 흙의 양, 공사비 계산)
   도로는 100 m마다 있는 11개 점의 높이로 정한다. 점 사이는 곧은 길이라 기울기(%) = 두 점의 높이 차(m).
   흙의 양은 만 ㎥, 돈은 억 원 (흙 1 ㎥에 1만 원이면 1만 ㎥ = 1억 원) */
export const N = 10, SEG = 100, LEN = N * SEG, MAXG = 8, TOP = 125, LOW = 2;
const DX = 10, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const COST = { dig: 1, place: .5, dump: 1, buy: 1, tunnel: 20, bridge: 12, pier: .1 };
export const ROADW = 12; // 도로 너비 m
export const COVER = 10; // 터널 위에 남아야 하는 흙 두께 m

/* 앞에서 본 넓이(㎡): 깎은 옆면은 1:1, 쌓은 옆면은 1:1.5로 비스듬하다 */
export const cutArea = d => ROADW * d + d * d, fillArea = d => ROADW * d + 1.5 * d * d;

function makeTerrain(pts, river, bump = 1.4) { // 점 사이를 부드럽게 잇기
  const h = [];
  for (let x = 0; x <= LEN; x += DX) {
    let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
    const [x0, a] = pts[i], [x1, b] = pts[i + 1], t = clamp((x - x0) / (x1 - x0), 0, 1);
    h.push(a + (b - a) * (1 - Math.cos(Math.PI * t)) / 2 + (x && x < LEN ? Math.sin(x * .047) * bump : 0));
  }
  return { h, river };
}
export function ground(t, x) { const u = clamp(x, 0, LEN) / DX, i = Math.min(t.h.length - 2, Math.floor(u)); return t.h[i] + (t.h[i + 1] - t.h[i]) * (u - i); }
export function roadAt(r, x) { const u = clamp(x, 0, LEN) / SEG, i = Math.min(N - 1, Math.floor(u)); return r[i] + (r[i + 1] - r[i]) * (u - i); }
export const natural = t => Array.from({ length: N + 1 }, (_, i) => clamp(Math.round(ground(t, i * SEG)), LOW, TOP));

export const TERRAIN = {
  slope: makeTerrain([[0, 24], [110, 27], [290, 62], [380, 64], [600, 14], [760, 10], [900, 30], [1000, 34]], null),
  soil: makeTerrain([[0, 40], [160, 74], [260, 78], [440, 22], [560, 16], [720, 58], [820, 62], [1000, 30]], null),
  cost: makeTerrain([[0, 34], [90, 38], [280, 112], [350, 114], [560, 10], [640, 8], [800, 52], [880, 50], [1000, 36]], [605, 665])
};
/* 번호가 같으면 어느 기기에서나 같은 산 */
export function numbered(n) {
  let a = n * 7919 + 101; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; r(); r();
  const up = r() < .5, pts = [[0, 26 + r() * 22]]; let low = null;
  [150, 325, 500, 675, 850].forEach((x, i) => { const hi = (i % 2 === 0) === up, p = [x + (r() - .5) * 60, hi ? 58 + r() * 60 : 6 + r() * 22]; pts.push(p); if (!hi && (!low || p[1] < low[1])) low = p; });
  pts.push([LEN, 26 + r() * 22]);
  const i = clamp(Math.floor(low[0] / SEG), 0, N - 1), c = clamp(low[0], i * SEG + 32, i * SEG + 68);
  const t = makeTerrain(pts, r() < .75 ? [c - 28, c + 28] : null);
  return t.river && !cheapest(t) ? { ...t, river: null } : t; // 다리를 놓을 수 없는 모양이면 강을 없앤다
}

/* 한 구간(100 m)의 흙과 할 수 있는 공사 */
function measure(t, h0, h1, i) {
  let cut = 0, fill = 0, min = 1e9, max = -1e9, sum = 0;
  for (let k = 0; k < 10; k++) { const u = (k + .5) / 10, d = h0 + (h1 - h0) * u - (t.h[i * 10 + k] + t.h[i * 10 + k + 1]) / 2; if (d < 0) cut += cutArea(-d); else fill += fillArea(d); min = Math.min(min, d); max = Math.max(max, d); sum += d; }
  return { cut: cut * DX / 1e4, fill: fill * DX / 1e4, min, max, mean: sum / 10 };
}
const riverIn = (t, i) => !!t.river && t.river[0] < (i + 1) * SEG && t.river[1] > i * SEG;
const canTunnel = m => m.max <= -COVER, canBridge = m => m.min >= 0 && m.mean >= 4;
const bridgeCost = m => COST.bridge + COST.pier * m.mean;

/* want[i]: 터널이나 다리로 하고 싶다고 고른 구간. 할 수 없는 모양이면 깎기·쌓기로 계산한다 */
export function calc(t, r, want = []) {
  const segs = [];
  for (let i = 0; i < N; i++) {
    const m = measure(t, r[i], r[i + 1], i), s = { i, g: r[i + 1] - r[i], ...m, canT: canTunnel(m), canB: canBridge(m), river: riverIn(t, i) };
    s.kind = want[i] && s.canT ? 'tunnel' : want[i] && s.canB ? 'bridge' : m.cut > m.fill ? 'cut' : 'fill'; s.earth = s.kind === 'cut' || s.kind === 'fill';
    s.cost = s.kind === 'tunnel' ? COST.tunnel : s.kind === 'bridge' ? bridgeCost(m) : 0; segs.push(s);
  }
  const E = segs.filter(s => s.earth), sum = (a, f) => a.reduce((x, s) => x + f(s), 0);
  const C = sum(E, s => s.cut), F = sum(E, s => s.fill), left = C - F, extra = Math.abs(left) * (left > 0 ? COST.dump : COST.buy);
  for (const s of E) s.cost = s.cut * COST.dig + s.fill * COST.place + (left > 0 ? extra * s.cut / C : F ? extra * s.fill / F : 0);
  const of = k => segs.filter(s => s.kind === k), tunnel = sum(of('tunnel'), s => s.cost), bridge = sum(of('bridge'), s => s.cost), earth = C * COST.dig + F * COST.place;
  return { segs, C, F, left, extra, earth, tunnel, bridge, nT: of('tunnel').length, nB: of('bridge').length, total: earth + extra + tunnel + bridge, steep: Math.max(...segs.map(s => Math.abs(s.g))), blocked: segs.find(s => s.river && s.earth) || null };
}

/* 싼 길 찾기: 현장 흙의 값(p)을 바꿔 가며 가장 싼 높이를 차례로 고른다. 겨루기의 기준값 */
export function cheapest(t) {
  const H = TOP + 1, a = natural(t), M = [];
  for (let i = 0; i < N; i++) { M.push([]); for (let h = LOW; h < H; h++) { M[i][h] = []; for (let d = -MAXG; d <= MAXG; d++) M[i][h][d + MAXG] = h + d >= LOW && h + d < H ? measure(t, h, h + d, i) : null; } }
  let best = null;
  for (const p of [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1]) {
    let dp = new Array(H).fill(Infinity); dp[a[0]] = 0; const from = [];
    for (let i = 0; i < N; i++) {
      const nx = new Array(H).fill(Infinity), fr = [];
      for (let h = LOW; h < H; h++) if (dp[h] < Infinity) for (let d = -MAXG; d <= MAXG; d++) {
        const m = M[i][h][d + MAXG]; if (!m) continue; const e = m.cut * (COST.dig - p) + m.fill * (COST.place + p);
        const alt = canTunnel(m) ? COST.tunnel : canBridge(m) ? bridgeCost(m) : Infinity, blocked = riverIn(t, i);
        const w = alt < e || blocked, c = w ? alt : e; if (dp[h] + c < nx[h + d]) { nx[h + d] = dp[h] + c; fr[h + d] = [h, w]; }
      }
      dp = nx; from.push(fr);
    }
    if (dp[a[N]] === Infinity) continue;
    const r = [], want = []; let h = a[N]; r[N] = h; for (let i = N - 1; i >= 0; i--) { want[i] = from[i][h][1] ? 1 : 0; h = from[i][h][0]; r[i] = h; }
    const c = calc(t, r, want); if (!c.blocked && (!best || c.total < best.total)) best = { total: c.total, r, want, C: c.C, F: c.F };
  }
  return best;
}
