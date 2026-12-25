/* 기술 실습실 · 수송 › 드론 띄우기 (계산만, 화면 없음)
   앞은 -z, 오른쪽은 +x, 위는 +y. 방향(yaw)은 위에서 볼 때 시계 방향이 +.
   프로펠러 차례: 왼쪽 앞, 오른쪽 앞, 왼쪽 뒤, 오른쪽 뒤. 도는 방향은 위에서 볼 때 시계 1, 반시계 -1.
   프로펠러가 돌면 몸통은 반대쪽으로 돌려는 힘을 받는다(반작용). 같은 설정이면 결과가 늘 같다. */
export const G = 9.81, DT = 1 / 120, LEG = .17, HOVER = 1.4;
export const SPOT = ['왼쪽 앞', '오른쪽 앞', '왼쪽 뒤', '오른쪽 뒤'];
export const DIAG = [1, -1, -1, 1];
const PF = [-1, -1, 1, 1], PR = [1, -1, 1, -1]; // 뒤가 세면 앞으로, 왼쪽이 세면 오른쪽으로 기운다
const WN = 7, RMAX = 7, TAU = .9, TILT = .3;    // 몸통이 기우는 빠르기, 도는 빠르기의 끝값, 뜸 들이는 시간, 가장 크게 기우는 각
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const deg = r => r * 180 / Math.PI, sum = (a, k) => a.reduce((t, v, i) => t + v * k[i], 0);

export const fresh = o => Object.assign({ x: 0, y: LEG, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, r: 0, pit: 0, rol: 0, dp: 0, dr: 0, spin: 0, f: [0, 0, 0, 0] }, o);

/* 한 걸음. c: { pit, rol 기울이려는 각, ay 위로 내려는 가속도, yaw 돌리려는 빠르기(없으면 그대로 둠), lv 프로펠러 세기 -1·0·1, dirs, drag, wx, wz } */
export function step(s, c, dt) {
  const d = c.dirs || DIAG, drag = c.drag == null ? .5 : c.drag, sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
  const pdd = WN * WN * (clamp(c.pit || 0, -TILT, TILT) - s.pit) - 1.7 * WN * s.dp, rdd = WN * WN * (clamp(c.rol || 0, -TILT, TILT) - s.rol) - 1.7 * WN * s.dr;
  s.dp += pdd * dt; s.pit += s.dp * dt; s.dr += rdd * dt; s.rol += s.dr * dt;
  const vf = s.vx * sy - s.vz * cy, vr = s.vx * cy + s.vz * sy;
  if (c.lv) s.f = c.lv.map(l => 1 + .25 * l);
  else {
    const lift = (1 + (c.ay || 0) / G) / (Math.cos(s.pit) * Math.cos(s.rol));
    const P = clamp(.006 * pdd + .12 * vf, -.3, .3), R = clamp(.006 * rdd + .12 * vr, -.3, .3), Y = c.yaw == null ? 0 : clamp(c.yaw / RMAX + (c.yaw - s.r) * .35, -.35, .35);
    s.f = d.map((di, i) => lift * (1 + PF[i] * P + PR[i] * R - di * Y));
  }
  s.r += (-sum(s.f, d) / 4 * RMAX - s.r) / TAU * dt; s.yaw += s.r * dt; // 반작용으로 몸통이 돈다
  const af = G * Math.tan(s.pit), ar = G * Math.tan(s.rol);
  s.vx += (af * sy + ar * cy - drag * (s.vx - (c.wx || 0))) * dt; s.vz += (-af * cy + ar * sy - drag * (s.vz - (c.wz || 0))) * dt; s.vy += (c.ay || 0) * dt;
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
  return s;
}
/* 바라는 가로 방향 가속도를 몸통이 기울 각으로 바꾼다(제 속도 때문에 생기는 공기 저항만 메운다) */
function lean(s, ax, az, drag) {
  const x = ax + drag * s.vx, z = az + drag * s.vz, sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
  return { pit: Math.atan((x * sy - z * cy) / G), rol: Math.atan((x * cy + z * sy) / G), drag };
}
const upTo = (s, y) => clamp(9 * (y - s.y) - 5 * s.vy, -3.5, 3.5);
/* 정한 자리에 머무르기 */
const stay = (s, p, drag = .5) => Object.assign(lean(s, 4 * (p.x - s.x) - 3.6 * s.vx, 4 * (p.z - s.z) - 3.6 * s.vz, drag), { ay: upTo(s, p.y) });
const settle = (s, floor = LEG) => { if (s.y < floor) { s.y = floor; if (s.vy < 0) s.vy = 0; } };

/* ① 시험 비행: 떠오르기 → 떠 있기 → 앞으로, 뒤로, 오른쪽으로, 왼쪽으로 → 내려오기. 떠 있을 때 돌면 움직이지 않고 내려온다 */
export function testFlight(dirs) {
  const s = fresh(), log = { hover: 0, move: 0, side: 0 }, A = 1.6;
  let t = 0, bad = false, y0 = 0, end = 0;
  const plan = [[4.6, '떠 있기', 0, 0], [6.4, '앞으로', 0, -A], [8, '뒤로', 0, 0], [9.8, '오른쪽으로', A, 0], [11.4, '왼쪽으로', 0, 0]];
  return {
    s, log, get t() { return t; }, phase: '시동', done: false,
    step(dt) {
      t += dt;
      if (t < .8) { s.spin = t / .8; s.f = [0, 0, 0, 0].fill(s.spin * .8); return; }
      s.spin = 1;
      const land = bad ? t > 6.2 : t > 11.4;
      if (!land) {
        const p = bad ? plan[0] : plan.find(q => t < q[0]) || plan[4];
        this.phase = t < 2.6 ? '떠오르기' : p[1];
        step(s, Object.assign(stay(s, { x: p[2], y: HOVER, z: p[3] }), { dirs }), dt); settle(s);
        if (t < 4.6) { log.hover = Math.max(log.hover, Math.abs(deg(s.yaw))); y0 = s.yaw; if (Math.abs(deg(s.yaw)) > 1) log.side = Math.sign(s.yaw); }
        else { if (log.hover > 5) bad = true; else { const m = deg(s.yaw - y0); if (Math.abs(m) > log.move) { log.move = Math.abs(m); log.side = Math.sign(m); } } }
        return;
      }
      this.phase = '내려오기';
      if (s.y > LEG + .004 && !end) { step(s, Object.assign(stay(s, { x: 0, y: HOVER, z: 0 }), { dirs, ay: clamp(4 * (-.85 - s.vy), -3, 3) }), dt); settle(s); if (s.y > LEG + .004) return; }
      end += dt; s.spin = Math.max(0, 1 - end / .7); s.r = s.vx = s.vz = s.vy = s.dp = s.dr = 0; s.pit *= .8; s.rol *= .8; s.f = s.f.map(() => s.spin * .8);
      if (end > .75) this.done = true;
    }
  };
}

/* ② 세기를 정해 1.6초 움직이기 → 멈춤(재기) → 제자리로 */
export const GOALS = {
  up: { name: '위로', ask: '똑바로 위로 올라가게' }, fwd: { name: '앞으로', ask: '높이는 그대로, 앞으로 가게' },
  right: { name: '오른쪽으로', ask: '높이는 그대로, 오른쪽으로 가게' }, turn: { name: '돌기', ask: '제자리에서 오른쪽(시계 방향)으로 돌게' }
};
export const effect = lv => ({ f: sum(lv, PF), r: sum(lv, PR), u: lv.reduce((a, b) => a + b, 0), t: -sum(lv, DIAG) });
export function reached(goal, lv) {
  const e = effect(lv);
  return goal === 'up' ? e.u > 0 && !e.f && !e.r && !e.t : goal === 'fwd' ? e.f > 0 && !e.r && !e.u && !e.t : goal === 'right' ? e.r > 0 && !e.f && !e.u && !e.t : e.t > 0 && !e.f && !e.r && !e.u;
}
export function moveFlight(lv) {
  const s = fresh({ y: HOVER, spin: 1, f: [1, 1, 1, 1] }), e = effect(lv), home = { x: 0, y: HOVER, z: 0 };
  let t = 0, stop = null;
  return {
    s, done: false, measured: null, get t() { return t; },
    step(dt) {
      t += dt;
      if (t < 1.6) step(s, { lv, pit: .0625 * e.f, rol: .0625 * e.r, ay: .22 * e.u, drag: 1.2 }, dt);
      else if (t < 3) {
        if (!stop) stop = { x: s.x + s.vx * .25, y: s.y + s.vy * .2, z: s.z + s.vz * .25 };
        step(s, Object.assign(stay(s, stop), { yaw: 0 }), dt);
        if (t > 2.6 && !this.measured) this.measured = { fwd: -s.z, right: s.x, up: s.y - HOVER, turn: deg(s.yaw) };
      } else {
        step(s, Object.assign(stay(s, home), { yaw: clamp(-3 * s.yaw, -2.4, 2.4) }), dt);
        if (t > 4.9) { Object.assign(s, fresh({ y: HOVER, spin: 1, f: [1, 1, 1, 1] })); this.done = true; }
      }
      settle(s, LEG + .05);
    }
  };
}

/* ③ 배터리 개수와 떠 있는 시간. 전기는 무게의 1.5제곱에 비례해 쓰고, 무거울수록 모터의 효율이 떨어진다 */
export const BODY = .9, BOX = .5, PACK = .25, PACK_WH = 30.2, MAXN = 10;
export const weight = n => BODY + BOX + PACK * n;
export const power = w => 100 * Math.pow(w, 1.5) * (1 + (w / 4.2) ** 2);
export const minutes = n => n * PACK_WH / power(weight(n)) * 60;
export const BEST = Array.from({ length: MAXN }, (_, i) => i + 1).reduce((a, n) => (minutes(n) > minutes(a) ? n : a), 1);

/* ④ 배달: 건물 옥상과 땅, 나무가 있는 곳 */
export const WORLD = {
  start: { x: 0, z: 0, y: 0, r: 1.3 }, goal: { x: 9, z: -27, y: 4, r: 1.7 },
  boxes: [{ x0: -10, x1: 5, z0: -17, z1: -10, h: 6 }, { x0: 4, x1: 15, z0: -32, z1: -22, h: 4 }, { x0: -16, x1: -8, z0: -34, z1: -25, h: 8 }],
  trees: [[-6.2, -6.4, 1], [7, -6, 1.1], [11.5, -13, 1.25], [-13, -4, 1.1], [14, -4, .9], [-3, -24, 1.1], [20, -20, 1.2], [18.5, -11, 1], [-19, -14, 1.2], [8, 6, 1], [-8, 7, 1.1], [-2, -38, 1.2], [12, -38, 1.1]].map(([x, z, k]) => ({ x, z, r: 1.15 * k, h: 3.6 * k }))
};
const R = .4;
export function surface(x, z, m = 0) { let h = 0; for (const b of WORLD.boxes) if (x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m) h = Math.max(h, b.h); return h; }
const near = (s, p) => Math.hypot(s.x - p.x, s.z - p.z);
export const place = s => near(s, WORLD.goal) < WORLD.goal.r && s.y > 3 ? 'goal' : near(s, WORLD.start) < WORLD.start.r && s.y < 1 ? 'start' : s.y > 1 ? 'roof' : 'ground';
export const SOFT = 1.3, LIMIT = 90;

/* 조종기로 날기. stick: { up, turn, fwd, side } 각각 -1~1. step은 { land: 자리, vy } · { crash: 'wall'|'tree'|'hard' } · { empty } 가운데 일어난 일을 돌려준다 */
export function freeFlight(o = {}) {
  const s = fresh(), k = o.box ? 2 : 2.6; let t = 0, air = false;
  const F = {
    s, bat: 1, get t() { return t; }, get air() { return air; }, box: !!o.box, wind: o.wind || 0, dead: false,
    speed: () => Math.hypot(s.vx, s.vz, s.vy),
    step(st, dt) {
      if (F.cut) { s.spin = Math.max(0, s.spin - dt * 1.2); s.f = s.f.map(() => s.spin * .8); return null; } // 다 날고 나면 시동을 끈다
      if (F.dead) { s.spin = Math.max(0, s.spin - dt * 1.4); s.f = s.f.map(f => f * .96); const g = surface(s.x, s.z) + LEG - .06; if (s.y > g) { s.vy -= G * dt; s.y = Math.max(g, s.y + s.vy * dt); s.x += s.vx * dt; s.z += s.vz * dt; s.rol += s.dr * dt; } return null; }
      const low = o.limit && F.bat <= 0, up = low ? -.45 : st.up;
      if (!air) {
        s.spin = Math.min(1, s.spin + dt * 1.6); s.f = [0, 0, 0, 0].fill(s.spin * .8);
        if (low) return { empty: true };
        if (s.spin < 1 || up < .15) return null;
        air = true;
      }
      t += dt; if (o.limit) F.bat = Math.max(0, 1 - t / o.limit);
      const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), vf = st.fwd * 4.5, vs = st.side * 4.5;
      let ax = k * (vf * sy + vs * cy - s.vx), az = k * (-vf * cy + vs * sy - s.vz); const a = Math.hypot(ax, az); if (a > 3.2) { ax *= 3.2 / a; az *= 3.2 / a; }
      const far = Math.max(Math.abs(s.x) - 28, -s.z - 42, s.z - 14, 0); if (far) { ax -= Math.sign(s.x) * (Math.abs(s.x) > 28 ? 6 * far : 0); az += s.z < -42 ? 6 * far : s.z > 14 ? -6 * far : 0; }
      const gust = F.wind * (1 + .35 * Math.sin(t * .9) + .2 * Math.sin(t * 2.3));
      const top = s.y > 18 ? Math.min(0, up) : up;
      step(s, Object.assign(lean(s, ax, az, .5), { ay: clamp(3 * (top * 2 - s.vy), -4.5, 4.5), yaw: st.turn * 1.5, wx: gust, wz: gust * .35 }), dt);
      for (const q of WORLD.trees) { const d = near(s, q); if (s.y < q.h && d < q.r * clamp(1.15 - s.y / q.h, .1, 1) + R) return hit('tree'); }
      const g = surface(s.x, s.z, R * .6);
      if (s.y < g + LEG) {
        if (s.y < g + LEG - .3) return hit('wall');
        const vy = -s.vy, vh = Math.hypot(s.vx, s.vz); s.y = g + LEG;
        if (vy > SOFT || vh > 2.2) return hit('hard');
        s.vx = s.vy = s.vz = s.r = s.dp = s.dr = s.pit = s.rol = 0; air = false;
        return { land: place(s), vy };
      }
      return null;
    }
  };
  function hit(w) { F.dead = true; if (w !== 'hard') { s.vx *= -.35; s.vz *= -.35; s.dr = 2.2; s.vy = Math.min(0, s.vy); } else { s.vx = s.vz = s.dr = 0; s.rol = .22; } return { crash: w }; }
  return F;
}
