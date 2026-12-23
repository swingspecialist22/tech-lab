/* 기술 실습실 · 지진에 견디는 건물 › 계산
   건물을 '층마다 무게 하나 + 층과 층 사이 스프링'으로 단순하게 본 모형(전단 건물 모형).
   - 스프링은 버티는 힘(fy)을 넘으면 늘어난 채 돌아오지 않고, 많이 찌그러질수록 약해진다.
   - 위층 무게가 기운 쪽으로 더 미는 효과(P-Δ)도 넣어서, 약한 층은 스스로 무너진다.
   - 무게는 한 층을 1로 놓은 값이라 힘의 단위는 m/s²와 같다.
   - 같은 지진은 늘 똑같은 흔들림이라 방법끼리 견줄 수 있다. */
export const G = 9.8, HS = 3, DT = 0.001;

/* 층 사이가 옆으로 밀린 정도(층 높이에 대한 비율) → 피해 단계 */
export const LIMIT = [0.005, 0.012, 0.022];
export const DMG = ['멀쩡해요', '금이 갔어요', '크게 부서졌어요', '무너졌어요'];
export const ISO_GAP = 0.4;            // 면진 받침이 움직일 수 있는 거리(m)

/* 아무것도 더하지 않은 n층 건물은 한 번 흔들리는 데 0.1×n초 */
const w0 = n => (2 * Math.PI / (0.1 * n)) / (2 * Math.sin(Math.PI / (2 * (2 * n + 1))));

/* d = { n, wall:[층마다 벽 0~], brace:[층마다 가새 개수], damper:[층마다 0/1], iso, cy, linear, zeta }
   벽·가새 하나는 기둥만 있는 층의 강하기와 버티는 힘을 1만큼 늘린다. */
export function newBuilding(d) {
  const n = d.n, k0 = w0(n) ** 2;
  const at = (a, i) => (a && a[i]) || 0;
  const cy = d.cy != null ? d.cy : 0.16;
  const b = {
    n, iso: !!d.iso, linear: !!d.linear,
    k: new Float64Array(n + 1), fy: new Float64Array(n + 1), c: new Float64Array(n + 1), pd: new Float64Array(n + 1),
    u: new Float64Array(n + 1), v: new Float64Array(n + 1), p: new Float64Array(n + 1), F: new Float64Array(n + 2),
    a: new Float64Array(n + 1), aMax: new Float64Array(n + 1),
    dMax: new Float64Array(n + 1), dmg: new Uint8Array(n + 1),
    down: 0, downT: 0, topMax: 0, isoMax: 0, hit: false, t: 0
  };
  for (let i = 1; i <= n; i++) {
    const above = n - i + 1, s = 1 + at(d.wall, i - 1) + at(d.brace, i - 1) * BRACE;
    b.k[i] = k0 * s;
    b.fy[i] = cy * G * n * (0.35 + 0.65 * above / n) * s;
    b.pd[i] = above * G / HS;
  }
  // 면진: 건물 전체가 한 번 흔들리는 데 약 2.6초가 되도록 부드러운 고무 받침
  b.mb = 1;
  const M = n + b.mb, wi = 2 * Math.PI / ISO_T;
  b.kb = M * wi * wi; b.cb = 2 * 0.18 * wi * M;
  b.T = period(b);
  const z = d.zeta || 0.04, w1 = 2 * Math.PI / (b.iso ? period({ ...b, iso: false }) : b.T);
  for (let i = 1; i <= n; i++) b.c[i] = 2 * z * b.k[i] / w1 + (at(d.damper, i - 1) ? DAMPER * k0 * 0.1 * n : 0);
  return b;
}
export const BRACE = 1, ISO_T = 2.6, DAMPER = 0.075;

/* 가장 느린 흔들림의 주기(초) */
export function period(b) {
  const n = b.n, u = new Float64Array(n + 1).fill(1);
  let w2 = 1;
  for (let it = 0; it < 60; it++) {
    const f = Array.from(u, (x, i) => x * (i ? 1 : b.iso ? b.mb : 0));
    let s = f.reduce((a, x) => a + x, 0), x = b.iso ? s / b.kb : 0;
    const y = new Float64Array(n + 1); y[0] = x; s -= f[0];
    for (let i = 1; i <= n; i++) { x += s / b.k[i]; y[i] = x; s -= f[i]; }
    w2 = u[n] / y[n];
    for (let i = 0; i <= n; i++) u[i] = y[i] / y[n];
  }
  return 2 * Math.PI / Math.sqrt(w2);
}

/* 한 걸음(DT초). ag = 땅의 가속도(m/s²). u는 땅에서 본 각 층의 움직임(m), u[0]은 면진 받침 위 */
export function step(b, ag) {
  const { n, u, v, k, fy, c, p, F, a, dMax, dmg, pd } = b;
  b.t += DT;
  if (b.down) {               // 무너진 뒤: 남은 흔들림만 잦아든다
    b.downT += DT;
    for (let i = 0; i <= n; i++) { v[i] *= 0.996; u[i] += v[i] * DT * 0.3; a[i] = 0; }
    return;
  }
  for (let i = 1; i <= n; i++) {
    const d = u[i] - u[i - 1], dv = v[i] - v[i - 1];
    let f = k[i] * (d - p[i]);
    if (!b.linear) {
      const r = Math.abs(d) / HS;
      if (r > dMax[i]) {
        dMax[i] = r;
        dmg[i] = r > LIMIT[2] ? 3 : r > LIMIT[1] ? 2 : r > LIMIT[0] ? 1 : 0;
        if (dmg[i] === 3) { b.down = i; b.dir = Math.sign(d); }
      }
      const w = Math.min(1, Math.max(0, (dMax[i] - LIMIT[0]) / (LIMIT[2] - LIMIT[0])));
      const lim = fy[i] * (1 - 0.5 * w);
      if (f > lim) { p[i] += (f - lim) / k[i]; f = lim; } else if (f < -lim) { p[i] += (f + lim) / k[i]; f = -lim; }
      f += 0.02 * k[i] * d - pd[i] * d;
    }
    F[i] = f + c[i] * dv;
  }
  F[n + 1] = 0;
  if (b.iso) {
    let fb = b.kb * u[0] + b.cb * v[0];
    const over = Math.abs(u[0]) - ISO_GAP;
    if (over > 0) { fb += Math.sign(u[0]) * over * b.kb * 60; b.hit = true; }
    a[0] = (F[1] - fb) / b.mb - ag;
    v[0] += a[0] * DT; u[0] += v[0] * DT;
    b.isoMax = Math.max(b.isoMax, Math.abs(u[0]));
  }
  for (let i = 1; i <= n; i++) {
    a[i] = F[i + 1] - F[i] - ag;
    v[i] += a[i] * DT; u[i] += v[i] * DT;
  }
  b.topMax = Math.max(b.topMax, Math.abs(u[n]));
}
export const worst = b => { let w = 1; for (let i = 1; i <= b.n; i++) if (b.dMax[i] > b.dMax[w]) w = i; return w; };
export const worstDmg = b => b.dmg.reduce((m, x) => Math.max(m, x), 0);

/* ---------- 지진 ---------- */
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* 난이도: 미션은 모두 세기 1.3(강하게)으로 맞춤. T: 섞인 흔들림의 한 번 왕복 시간(초) 범위, pga: 가장 센 순간 땅의 가속도(중력의 배수) */
export const QUAKES = {
  fast: { name: '빠른 지진', sub: '짧고 빠르게', T: [0.15, 0.5], pga: 0.5, dur: 8, rise: 0.8, hold: 3, seed: 11, n: 26 },
  mid: { name: '보통 지진', sub: '여러 빠르기가 섞임', T: [0.25, 1.3], pga: 0.36, dur: 12, rise: 1.5, hold: 5.5, seed: 5, n: 40 },
  slow: { name: '느린 지진', sub: '길고 느리게', T: [1.6, 2.4], pga: 0.14, dur: 17, rise: 3.5, hold: 8, seed: 8, n: 16 }
};
const cache = new Map();
export function makeQuake(kind, power = 1) {
  const key = kind + power;
  if (cache.has(key)) return cache.get(key);
  const q = QUAKES[kind], r = rng(q.seed), N = Math.round(q.dur / DT) + 1;
  const comp = [];
  for (let i = 0; i < q.n; i++) {
    const T = q.T[0] * (q.T[1] / q.T[0]) ** ((i + r()) / q.n), w = 2 * Math.PI / T;
    comp.push([w, r() * 2 * Math.PI, 1 / (w * w)]);
  }
  const s = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); };
  const env = t => s(t / q.rise) * (1 - s((t - q.rise - q.hold) / (q.dur - q.rise - q.hold)));
  const X = t => { let y = 0; for (const [w, ph, A] of comp) y += A * Math.sin(w * t + ph); return y * env(t); };
  const xg = new Float64Array(N + 2), ag = new Float64Array(N);
  for (let i = 0; i < N + 2; i++) xg[i] = X((i - 1) * DT);
  let top = 0;
  for (let i = 0; i < N; i++) { ag[i] = (xg[i + 2] - 2 * xg[i + 1] + xg[i]) / (DT * DT); top = Math.max(top, Math.abs(ag[i])); }
  const f = q.pga * power * G / top;
  for (let i = 0; i < N; i++) ag[i] *= f;
  const x = new Float64Array(N);
  for (let i = 0; i < N; i++) x[i] = xg[i + 1] * f;
  const out = { kind, name: q.name, dur: q.dur, N, ag, xg: x };
  cache.set(key, out);
  return out;
}

/* 방 안 물건: 바닥이 이보다 세게 흔들리면 넘어진다(m/s²) */
export const TIP = [4.0, 5.2];        // 잘 넘어지는 것, 덜 넘어지는 것
/* 층 바닥의 흔들림(가속도)을 잔떨림을 빼고 잰다 */
export function floorMeter(b) {
  const lp = new Float64Array(b.n + 1), max = new Float64Array(b.n + 1), al = DT / (0.03 + DT);
  return {
    now: lp, max,
    tick(ag) {
      for (let i = 0; i < b.n; i++) {     // i층 위의 바닥 = (i+1)층 방의 바닥
        const abs = i === 0 && !b.iso ? ag : b.a[i] + ag;
        lp[i] += (abs - lp[i]) * al;
        if (Math.abs(lp[i]) > max[i]) max[i] = Math.abs(lp[i]);
      }
    }
  };
}

/* 화면 없이 끝까지 돌려 보기(난이도 맞추기·검사용) */
export function simulate(d, kind, power = 1) {
  const b = newBuilding(d), q = makeQuake(kind, power), m = floorMeter(b);
  for (let i = 0; i < q.N; i++) { step(b, q.ag[i]); m.tick(q.ag[i]); if (b.down) break; }
  return { b, T: b.T, dmg: worstDmg(b), at: worst(b), drift: b.dMax[worst(b)], top: b.topMax, iso: b.isoMax, hit: b.hit, floor: Math.max(...m.max.slice(0, b.n)), down: b.down, floors: m.max };
}
