/* 기술 실습실 · 수송 › 드론 코딩 (계산만, 화면 없음)
   좌표는 drone-sim.js와 같다(앞 -z, 오른쪽 +x, 1 = 1 m). s.y는 다리 끝의 높이(땅 = 0).
   명령 하나를 끝까지 하고 다음 명령을 받는다. 같은 코드면 결과가 늘 같다(③의 상자 자리만 실행할 때마다 바뀜). */
import { G, clamp, fresh } from './drone-sim.js';

export const UP0 = .8, RAD = .3, LOW = .2, HIGH = 5, SPRAY = 1.6;
const ACC = 2.2, rad = d => d * Math.PI / 180;

/* 연습장. boxes: 담과 상자(kind), pads: 착륙장, hoops: 고리(nx면 옆으로 지나감), cells: 논 */
const FAR = [1.9, 2.3, 2.9, 3.1, 4.1, 4.7]; // ③ 상자까지 거리
export const table = e => ({ x0: -.7, x1: .7, z0: -e - 1.2, z1: -e, h: .5, kind: 'table' });
export const COURSES = {
  seq: { area: [-5, 6, -7, 2], view: [.9, -2.3, 9.4], pads: [{ x: 2, z: -4, r: .6 }], boxes: [{ x0: -4, x1: 5.4, z0: -2.6, z1: -2.4, h: 1.2, kind: 'wall' }], hoops: [], cells: [] },
  loop: { area: [-4, 7, -7, 3], view: [1.5, -1.4, 8.2], pads: [], boxes: [], cells: [], hoops: [{ x: 0, z: -1.5 }, { x: 1.5, z: -3, nx: 1 }, { x: 3, z: -1.5 }, { x: 1.5, z: 0, nx: 1 }] },
  sense: { area: [-4, 4, -6.6, 2], view: [0, -2.4, 8.4], pads: [], boxes: [table(2.9)], hoops: [], cells: [] },
  farm: { area: [-3, 7, -7, 3], view: [1.6, -1.9, 8.2], pads: [], boxes: [], hoops: [], cells: [0, 1, 2, 3].flatMap(x => [-1, -2, -3, -4].map(z => ({ x, z }))) },
  free: { area: [-6, 7, -8, 4], view: [.4, -1.8, 9.6], pads: [], boxes: [{ x0: -4.6, x1: -3.4, z0: -3.6, z1: -2.4, h: .5, kind: 'table' }], cells: [], hoops: [{ x: 4, z: -3 }] }
};
export function course(key, seed = Math.random()) {
  const c = COURSES[key];
  return key === 'sense' ? Object.assign({}, c, { boxes: [table(FAR[Math.floor(seed * FAR.length) % FAR.length])] }) : c;
}
export const surface = (c, x, z) => c.boxes.reduce((h, b) => (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 ? Math.max(h, b.h) : h), 0);

/* 빨라졌다가 같은 빠르기로 가다가 느려져 멈춘다. at(t) = [간 거리, 빠르기, 가속도] */
export function ride(D, V, A) {
  const ta = Math.min(V / A, Math.sqrt(D / A)), v = A * ta, tc = v ? D / v - ta : 0, T = 2 * ta + tc;
  return { T, at: t => (t >= T ? [D, 0, 0] : t < ta ? [A * t * t / 2, A * t, A] : t < ta + tc ? [v * ta / 2 + v * (t - ta), v, 0] : [D - A * (T - t) ** 2 / 2, A * (T - t), -A]) };
}

export function flyer(c) {
  const s = fresh({ y: 0 }), under = () => surface(c, s.x, s.z);
  const F = {
    s, c, fly: false, dead: '', cmd: null, dist: 0, n: 0, trail: [], hoops: new Set(), cells: new Set(), spray: false, speed: 1, landed: null, busy: () => !!F.cmd,
    tof: () => Math.round((s.y - under()) * 100), height: () => Math.round(s.y * 100),

    /* 명령 시작. 돌려주는 것: { done } 또는 { error } */
    go(kind, v = 0) {
      const p = { x: s.x, y: s.y, z: s.z, yaw: s.yaw }, k = { kind, v, t: 0, p, done: false };
      if (kind === 'takeoff') k.r = ride(UP0, .9, ACC);
      else if (kind === 'land') k.r = ride(s.y - under(), .7, 1.6);
      else if (kind === 'cw' || kind === 'ccw') { k.r = ride(rad(v), 2, 5); k.sign = kind === 'cw' ? 1 : -1; }
      else if (kind.startsWith('flip')) k.r = { T: .75 };
      else {
        const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw); let d = v / 100;
        const [f, r, u] = { forward: [1, 0, 0], back: [-1, 0, 0], right: [0, 1, 0], left: [0, -1, 0], up: [0, 0, 1], down: [0, 0, -1] }[kind];
        if (u > 0) { const m = HIGH - s.y; if (d > m) { d = Math.max(0, m); k.note = 'high'; } }
        if (u < 0) { const m = s.y - under() - LOW; if (d > m + 1e-6) { d = Math.max(0, m); k.note = 'low'; } }
        k.dir = [f * sy + r * cy, u, -f * cy + r * sy]; k.f = f; k.r0 = r; k.u = u;
        const x = s.x + k.dir[0] * d, z = s.z + k.dir[2] * d, [x0, x1, z0, z1] = c.area;
        if (x < x0 - 1e-6 || x > x1 + 1e-6 || z < z0 - 1e-6 || z > z1 + 1e-6) return { error: 'out' };
        k.r = ride(d, F.speed, ACC);
      }
      F.n++; F.landed = null; return (F.cmd = k);
    },

    step(dt) {
      if (F.dead) { fall(dt); return; }
      const k = F.cmd; let tp = 0, tr = 0, ay = 0;
      if (k) {
        k.t += dt;
        if (k.kind === 'takeoff') {
          if (k.t < .7) { s.spin = Math.min(1, k.t / .6); s.f = [0, 0, 0, 0].fill(s.spin * .8); return; }
          F.fly = true; s.spin = 1; const [d, , a] = k.r.at(k.t - .7); s.y = k.p.y + d; ay = a; end(k, k.r.T + .95);
        } else if (k.kind === 'land') {
          const [d, , a] = k.r.at(k.t); s.y = k.p.y - d; ay = -a;
          if (k.t >= k.r.T) { F.fly = false; F.spray = false; s.spin = Math.max(0, 1 - (k.t - k.r.T) / .6); if (!F.landed) F.landed = { x: s.x, z: s.z, h: under() }; }
          else edge();
          end(k, k.r.T + .7);
        } else if (k.sign) {
          const [d, v] = k.r.at(k.t); s.yaw = k.p.yaw + k.sign * d; s.r = k.sign * v; end(k, k.r.T + .15);
        } else if (k.r.at) {
          const [d, v, a] = k.r.at(k.t), was = { x: s.x, y: s.y, z: s.z };
          s.x = k.p.x + k.dir[0] * d; s.y = k.p.y + k.dir[1] * d; s.z = k.p.z + k.dir[2] * d;
          const lean = Math.atan((a + .5 * v) / G); tp = k.f * lean; tr = k.r0 * lean; ay = k.u * a;
          F.dist += Math.hypot(s.x - was.x, s.y - was.y, s.z - was.z); gate(was); edge(); end(k, k.r.T + .15);
        } else { // 뒤집기
          const q = clamp(k.t / k.r.T, 0, 1), a = q * q * (3 - 2 * q) * 2 * Math.PI, w = { flip_forward: ['pit', 1], flip_back: ['pit', -1], flip_right: ['rol', 1], flip_left: ['rol', -1] }[k.kind];
          s.y = k.p.y + Math.sin(q * Math.PI) * .45; s[w[0]] = a * w[1]; if (q >= 1) { s.pit = s.rol = 0; s.y = k.p.y; } end(k, k.r.T + .3); return;
        }
      }
      if (F.dead) return;
      const e = 1 - Math.exp(-dt * 10); s.pit += (tp - s.pit) * e; s.rol += (tr - s.rol) * e;
      s.f = [0, 0, 0, 0].fill(s.spin * (F.fly ? 1 + ay / G : .8));
      const l = F.trail[F.trail.length - 1]; if (F.fly && (!l || Math.hypot(l.x - s.x, l.y - s.y, l.z - s.z) > .11)) F.trail.push({ x: s.x, y: s.y, z: s.z });
      F.spray = false;
      if (F.fly && s.y > .25 && s.y <= SPRAY) c.cells.forEach((q, i) => { if (Math.abs(q.x - s.x) < .5 && Math.abs(q.z - s.z) < .5) { F.cells.add(i); F.spray = true; } });
    },
    inField: () => c.cells.some(q => Math.abs(q.x - s.x) <= .5 && Math.abs(q.z - s.z) <= .5)
  };
  const end = (k, T) => { if (k.t >= T) { k.done = true; F.cmd = null; } };
  function gate(w) { // 고리를 지나갔는지
    c.hoops.forEach((h, i) => {
      const a = h.nx ? w.x - h.x : w.z - h.z, b = h.nx ? s.x - h.x : s.z - h.z;
      if (a !== b && a * b <= 0 && Math.hypot(h.nx ? s.z - h.z : s.x - h.x, s.y - UP0) < .42) F.hoops.add(i);
    });
  }
  function edge() { // 담과 상자에 부딪힘
    for (const b of c.boxes) if (s.y < b.h - .02 && s.x > b.x0 - RAD && s.x < b.x1 + RAD && s.z > b.z0 - RAD && s.z < b.z1 + RAD) { F.dead = b.kind; F.fly = F.spray = false; F.cmd = null; s.vy = 0; return; }
  }
  function fall(dt) {
    s.spin = Math.max(0, s.spin - dt * 1.6); s.f = s.f.map(f => f * .95);
    if (s.y > .06) { s.vy -= G * dt; s.y = Math.max(.06, s.y + s.vy * dt); s.rol = Math.min(.5, s.rol + dt * 1.6); s.pit = Math.max(-.25, s.pit - dt); }
  }
  return F;
}
