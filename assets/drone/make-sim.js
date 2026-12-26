/* 기술 실습실 · 수송 › 드론 만들기 (계산만, 화면 없음)
   ① 부품을 골랐을 때의 무게, 드는 힘, 떠 있는 시간, 값  ③④ 한 축만 기우는 시험대  ⑤ 첫 비행
   학생의 아두이노 코드는 가짜 시계로 돌린다(sketch). 화면이 느려도 같은 코드면 결과가 늘 같다.
   방향은 drone-sim.js와 같다: 오른쪽으로 기울면 좌우 +, 앞으로 기울면 앞뒤 +. 모터 차례: 왼쪽 앞, 오른쪽 앞, 왼쪽 뒤, 오른쪽 뒤 */
import { compile, buildApi, runtimeError } from '../ardu/interp.js';
import { G, LEG, clamp } from './drone-sim.js';

/* ---------- ① 설계 ---------- */
export const FRAMES = [{ name: '작은 몸체', w: 110, won: 1.5, arm: .19 }, { name: '중간 몸체', w: 250, won: 3, arm: .31 }, { name: '큰 몸체', w: 430, won: 5, arm: .46 }];
export const MOTORS = [{ name: '작은 모터', w: 112, won: 4, watt: 60, r: .026 }, { name: '중간 모터', w: 220, won: 6, watt: 130, r: .036 }, { name: '큰 모터', w: 380, won: 10, watt: 260, r: .048 }];
export const PROPS = [{ name: '13 cm', w: 16, won: .5, d: .13 }, { name: '25 cm', w: 48, won: 1, d: .25 }, { name: '40 cm', w: 100, won: 2.5, d: .40 }];
export const PACK = { w: 180, won: 2.5, wh: 22 }, BOARDS = { w: 230, won: 7 }, MAXP = 4; // 배터리 한 개, 두 보드와 센서·변속기·전선
export const NEED = { lift: 2, min: 15, won: 20 };
export const propR = d => d / .25 * .21; // 그림에서의 프로펠러 반지름
const EFF = .5, RHO = 1.225, air = d => 2 * RHO * Math.PI * d * d / 4;
export const BASIC = { f: 1, m: 0, p: 1, n: 1 }, FIRST = { f: 0, m: 0, p: 0, n: 1 };
export function spec(c) {
  const F = FRAMES[c.f], M = MOTORS[c.m], P = PROPS[c.p];
  const g = F.w + M.w + P.w + PACK.w * c.n + BOARDS.w, won = F.won + M.won + P.won + PACK.won * c.n + BOARDS.won, N = g / 1000 * G, A = air(P.d);
  const max = 4 * Math.cbrt(A) * Math.pow(EFF * M.watt, 2 / 3), hover = 4 * Math.pow(N / 4, 1.5) / Math.sqrt(A) / EFF + 12; // 12 W: 보드와 센서가 쓰는 전기
  return { g, won, lift: max / N, min: c.n * PACK.wh / hover * 60, clash: propR(P.d) * 2 > F.arm * 2 };
}
export const good = s => !s.clash && s.lift >= NEED.lift && s.min >= NEED.min && s.won <= NEED.won;

/* ---------- 가짜 시계로 도는 아두이노 ---------- */
const HALT = { halt: true };
export function sketch(src, hw, extra) {
  const fn = compile(src, Object.keys(extra)); // 문법 오류는 여기서 바로 난다
  let now = 0, wake = 0, go = null, paused = null, dead = false, spent = 0;
  const S = { err: null };
  const rest = () => { const p = paused; paused = null; if (p) p(); };
  const wait = ms => new Promise((res, rej) => { wake = now + Math.max(.05, ms); go = () => (dead ? rej(HALT) : res()); rest(); });
  const tick = (c = .02) => { spent += c; if (spent < 1) return null; const w = spent; spent = 0; return wait(w); };
  const ctl = { now: () => now, delay: ms => wait(Number(ms) || 0), tick: () => tick() };
  S.due = t => !!go && wake <= t && !S.err;
  /* 시각 t(ms)까지 돌리고, 코드가 다음 delay에 닿으면 돌아온다 */
  S.run = async t => { now = t; while (S.due(t)) { const g = go, p = new Promise(r => { paused = r; }); go = null; g(); await p; } };
  S.stop = () => { dead = true; if (go) { const g = go; go = null; g(); } };
  S.start = () => new Promise(r => {
    paused = r;
    (async () => {
      try { const p = await fn(Object.assign(buildApi(hw, ctl), extra)); await p.setup(); for (;;) { await p.loop(); await tick(1); } } catch (e) { if (e !== HALT) S.err = runtimeError(e); rest(); }
    })();
  });
  return S;
}

/* ---------- 함께 쓰는 몸통 ---------- */
export const DT = 1 / 500, TOP = 35;
const TAU = .08, DRAG = 3, PUSH = 8, LAG = 10; // 모터가 따라오는 시간, 공기 저항, 세기 1이 몸통을 돌리는 힘(°/s²), 센서가 늦는 만큼(걸음)
const noise = n => { const x = Math.sin(n * 12.9898) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
/* 한 축의 기울기를 재는 센서: 조금 늦고, 빠르기 값은 조금 떨린다 */
function sensor() {
  const q = []; let n = 0;
  return { put(a, w) { q.push([a, w]); if (q.length > LAG) q.shift(); n++; }, angle: () => (q.length ? Math.round(q[0][0] * 10) / 10 : 0), speed: () => (q.length ? Math.round((q[0][1] + 2.5 * noise(n)) * 10) / 10 : 0) };
}
/* 돌린 기록으로 까닭을 가른다: diff(고친 쪽의 차)와 기울기가 같은 쪽이면 맞게 고친 것 */
function judge() {
  let same = 0, big = 0, cross = 0, sign = 0;
  return {
    add(a, diff) { same += a * diff; big = Math.max(big, Math.abs(diff)); const s = Math.abs(a) > 1.5 ? Math.sign(a) : 0; if (s && s !== sign) { if (sign) cross++; sign = s; } },
    why: () => (big < 1 ? 'flat' : same < 0 ? 'reverse' : cross > 2 ? 'shake' : 'weak'), get cross() { return cross; }
  };
}

/* ---------- ③④ 시험대: 좌우로만 기운다. 가만두면 쓰러진다 ---------- */
const SAG = 12, HOLD = .5;
export function stand({ time, from = 8, pushes = [] }) {
  const m = [0, 0, 0, 0], sen = sensor(), J = judge(), left = pushes.slice();
  const T = { a: from, w: 0, t: 0, m, sen: [sen, sen], fell: false, done: false, log: [], hits: [], hit: 0, why: J.why, cross: () => J.cross, time };
  T.step = pwm => {
    if (T.done) return;
    T.t += DT; for (let i = 0; i < 4; i++) m[i] += (pwm[i] - m[i]) * DT / TAU;
    if (T.t >= HOLD) {
      const diff = (m[1] + m[3] - m[0] - m[2]) / 4; J.add(T.a, diff);
      if (left.length && T.t >= left[0][0]) { const p = left.shift(); T.w += p[1]; T.hit = p[1]; T.hits.push({ t: T.t, last: T.t }); }
      T.w += (SAG * T.a - DRAG * T.w - PUSH * diff) * DT; T.a += T.w * DT;
      const h = T.hits[T.hits.length - 1]; if (h) { if (Math.abs(T.a) > 3) h.last = T.t; h.stop = h.last - h.t; }
      if (Math.abs(T.a) >= TOP) { T.a = Math.sign(T.a) * TOP; T.w = 0; T.fell = T.done = true; }
    }
    sen.put(T.a, T.w); if (T.log.length * .02 <= T.t) T.log.push(T.a);
    if (T.t >= time) T.done = true;
  };
  /* 마지막 sec초 동안 가장 크게 기운 각 */
  T.late = sec => Math.max(...T.log.slice(-Math.round(sec / .02)).map(Math.abs));
  return T;
}

/* ---------- ⑤ 첫 비행: 좌우와 앞뒤로 기울고, 떠올라 흘러간다 ---------- */
export const FAR = 3;
const FIX = [4, -3], GUST = [[3.2, 75, 0], [5.2, 0, -75], [7.2, -60, 60]], LAND = 9.4; // 배터리가 조금 치우쳐 있다, 바람: [언제, 좌우, 앞뒤]
export function flight(lift) {
  const uh = 255 / clamp(lift, 1.2, 6), m = [0, 0, 0, 0], sen = [sensor(), sensor()], J = [judge(), judge()], left = GUST.slice();
  const T = { t: 0, x: 0, y: LEG, z: 0, vx: 0, vy: 0, vz: 0, a: [0, 0], w: [0, 0], m, sen, up: false, end: '', axis: 0, done: false, log: [], log2: [], gust: null, best: 0 };
  T.why = () => J[T.axis].why();
  /* 높이를 지키는 세기(미리 만들어 둔 명령). 끝날 때가 되면 천천히 내려온다 */
  T.hold = cm => {
    const dt = T.t - (T.at == null ? T.t : T.at), g = T.goal == null ? LEG : T.goal; T.at = T.t;
    T.goal = T.t > LAND ? Math.max(LEG - .05, g - .5 * dt) : Math.min(clamp(Number(cm) || 0, 0, 300) / 100 + LEG, g + .9 * dt);
    const ay = clamp(14 * (T.goal - T.y) - 6 * T.vy, -4, 4);
    return uh * (1 + ay / G) / Math.max(.5, Math.cos(T.a[0] * Math.PI / 180) * Math.cos(T.a[1] * Math.PI / 180));
  };
  T.step = pwm => {
    if (T.done) return;
    T.t += DT; for (let i = 0; i < 4; i++) m[i] += ((T.end ? 0 : pwm[i]) - m[i]) * DT / TAU;
    const up = (m[0] + m[1] + m[2] + m[3]) / 4 / uh, R = T.a.map(v => v * Math.PI / 180);
    if (!T.up && up > 1.005) T.up = true;
    if (T.up) {
      const diff = [(m[1] + m[3] - m[0] - m[2]) / 4, (m[0] + m[1] - m[2] - m[3]) / 4], air = T.y > LEG + .04;
      if (air && !T.end) {
        if (left.length && T.t >= left[0][0]) { const g = left.shift(); T.w[0] += g[1]; T.w[1] += g[2]; T.vx += g[1] / 150; T.vz -= g[2] / 150; T.gust = { t: T.t, x: g[1], z: -g[2] }; }
        for (const i of [0, 1]) { J[i].add(T.a[i], diff[i]); T.w[i] += (3 * T.a[i] + FIX[i] - DRAG * T.w[i] - PUSH * diff[i]) * DT; T.a[i] += T.w[i] * DT; }
      } else if (T.end) for (const i of [0, 1]) T.a[i] += T.w[i] * DT;
      T.vx += (G * up * Math.sin(R[0]) - .8 * T.vx) * DT; T.vz += (-G * up * Math.sin(R[1]) - .8 * T.vz) * DT;
      T.vy += (G * (up * Math.cos(R[0]) * Math.cos(R[1]) - 1) - .3 * T.vy) * DT;
      T.x += T.vx * DT; T.z += T.vz * DT; T.y += T.vy * DT; T.best = Math.max(T.best, T.y - LEG);
      if (T.y <= LEG) {
        T.y = LEG;
        if (T.end) { T.vx = T.vz = T.vy = 0; T.w = [0, 0]; T.done = true; }
        else if (T.t > LAND && Math.abs(T.a[0]) + Math.abs(T.a[1]) < 25) { T.vx = T.vz = T.vy = 0; T.a = [0, 0]; T.w = [0, 0]; T.end = 'ok'; T.done = true; }
        else if (T.best > .1 && T.vy < -1) { T.end = 'drop'; T.done = true; }
        else { T.vy = Math.max(0, T.vy); T.vx = T.vz = 0; if (T.best < .1) { T.a = [0, 0]; T.w = [0, 0]; } }
      }
      if (!T.end) {
        for (const i of [0, 1]) if (Math.abs(T.a[i]) > 60) { T.end = 'flip'; T.axis = i; }
        if (Math.hypot(T.x, T.z) > FAR) { T.end = 'away'; T.axis = Math.abs(T.x) > Math.abs(T.z) ? 0 : 1; }
        if (T.y > 3.5) { T.end = 'high'; T.done = true; }
      }
    }
    for (const i of [0, 1]) sen[i].put(T.a[i], T.w[i]);
    if (T.log.length * .02 <= T.t) { T.log.push(T.a[0]); T.log2.push(T.a[1]); }
    if (T.t > 14) { T.end = T.end || (T.up ? 'stay' : 'ground'); T.done = true; }
  };
  return T;
}

/* ---------- 학생 코드와 몸통 잇기 ---------- */
export const PIN = [3, 5, 6, 9], BASE = 120; // 왼쪽 앞, 오른쪽 앞, 왼쪽 뒤, 오른쪽 뒤
const kid = msg => { const e = new RangeError(msg); e.kid = true; return e; };
export function pilot(src, T, say = {}) {
  const pwm = [0, 0, 0, 0], P = { T, pwm, sensor: false, wrote: false, stray: null }; let on = false;
  const put = (p, v) => { const i = PIN.indexOf(p); if (i < 0) P.stray = p; else { pwm[i] = v; P.wrote = true; } };
  const ax = (n, a) => { if (a !== 0 && a !== 1) throw kid(`${n}()의 괄호 안에는 LR(좌우)이나 FB(앞뒤)를 넣어요.`); if (!on) throw kid('기울기 센서를 아직 켜지 않았어요. setup() 안에 startSensor();를 써요.'); return T.sen[a]; };
  const hw = { pinMode() {}, dwrite: (p, v) => put(p, v ? 255 : 0), awrite: put, dread: () => 0, aread: () => 0, tone() {}, noTone() {}, servo() {}, print: t => { if (say.print) say.print(t); } };
  const sk = sketch(src, hw, {
    LR: 0, FB: 1, startSensor: () => { on = P.sensor = true; },
    readAngle: a => ax('readAngle', a).angle(), readSpeed: a => ax('readSpeed', a).speed(),
    holdHeight: cm => (T.hold ? T.hold(cm) : BASE),
    balance: f => { if (T.hold) throw kid('첫 비행에서는 balance()를 쓰지 않고, 네 모터의 세기를 직접 정해요.'); const v = Number(f) || 0; [-1, 1, -1, 1].forEach((k, i) => { pwm[i] = clamp(Math.trunc(BASE + k * v), 0, 255); }); P.wrote = true; }
  });
  P.start = () => sk.start(); P.stop = () => sk.stop();
  Object.defineProperty(P, 'err', { get: () => sk.err });
  /* dt초 동안 진행 */
  P.step = async dt => { let left = dt; while (left > 1e-9 && !T.done && !sk.err) { left -= DT; if (sk.due(T.t * 1000)) await sk.run(T.t * 1000); T.step(pwm); } };
  return P;
}
