/* 기술 실습실 · 수송 › 드론 코딩 (3D 연습장)
   드론 모형은 drone-scene.js의 것을 그대로 쓰고, 땅과 연습장만 새로 그린다. */
import * as THREE from 'three';
import { Scene3, FONT, V, lam, flat, mesh, tex, sign } from './drone-scene.js';
import { LEG, clamp } from './drone-sim.js';
import { UP0, surface } from './code-sim.js';

const K = .62, BODY = LEG * K, HOT = 0xbf5029, OK = 0x16a34a, DOTS = 1400;
const label = (text, color = '#6d6a60') => { const m = mesh(new THREE.PlaneGeometry(.84, .42), new THREE.MeshBasicMaterial({ map: tex(160, 80, g => { g.fillStyle = color; g.font = `700 44px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 80, 42); }), transparent: true })); m.rotation.x = -Math.PI / 2; return m; };

export class CodeScene extends Scene3 {
  ground() {
    const g = mesh(new THREE.CircleGeometry(150, 64), lam(0xbfdca0)); g.rotation.x = -Math.PI / 2; g.position.y = -.03; g.receiveShadow = true; this.sc.add(g);
  }
  town() { this.stage = new THREE.Group(); this.sc.add(this.stage); }
  marks() {
    this.guide.visible = this.spot.visible = false; this.drone.scale.setScalar(K); this.load(false, 1);
    const dg = new THREE.SphereGeometry(.028, 8, 6); this.dots = new THREE.InstancedMesh(dg, flat(HOT, .9), DOTS); this.dots.count = 0; this.dots.frustumCulled = false; this.sc.add(this.dots);
    this.rain = mesh(new THREE.ConeGeometry(.42, 1, 24, 1, true), flat(0xffffff, .38)); this.rain.visible = false; this.sc.add(this.rain);
    this.az = .24; this.el = .92;
  }

  /* 미션의 연습장 만들기 */
  course(c) {
    this.stage.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    this.stage.clear(); this.c = c; this.hoops = []; this.cells = []; this.last = 0; this.dots.count = 0;
    const S = this.stage, [x0, x1, z0, z1] = c.area, w = x1 - x0, d = z1 - z0, add = (...m) => m.forEach(k => S.add(k));
    const fl = mesh(new THREE.PlaneGeometry(w, d), lam(0xefece2), (x0 + x1) / 2, 0, (z0 + z1) / 2); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; add(fl);
    const p = []; for (let x = Math.ceil(x0); x <= x1; x++) p.push(x, .012, z0, x, .012, z1); for (let z = Math.ceil(z0); z <= z1; z++) p.push(x0, .012, z, x1, .012, z);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xc9c5b6 })));
    for (let i = 1; i <= Math.min(5, Math.floor(-z0) - 1); i++) { const m = label(i + ' m'); m.position.set(-.66, .02, -i); add(m); } // 출발한 자리에서 앞으로 몇 m
    add(this.pad({ x: 0, y: 0, z: 0, r: .5 }, 'H', '#a3aeb8'));
    for (const q of c.pads) add(this.pad({ x: q.x, y: .005, z: q.z, r: q.r }, '착륙', '#bf5029'));
    for (const b of c.boxes) {
      const bw = b.x1 - b.x0, bd = b.z1 - b.z0, m = mesh(new THREE.BoxGeometry(bw, b.h, bd), lam(b.kind === 'wall' ? 0xc98a62 : 0xd9b27c), (b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2, true); m.receiveShadow = true; add(m);
      if (b.kind === 'wall') { add(mesh(new THREE.BoxGeometry(bw + .1, .08, bd + .12), lam(0x9c5f3d), m.position.x, b.h, m.position.z, true)); const s = sign(`${Math.round(b.h * 100)} cm`, '#7a4a2f', .95); s.position.set(b.x1 - .5, b.h + .35, b.z1); add(s); }
      else { add(this.pad({ x: m.position.x, y: b.h, z: m.position.z, r: .5 }, '착륙', '#bf5029')); const s = sign(`${Math.round(b.h * 100)} cm`, '#7a5a2f', .8); s.position.set(b.x1 + .5, b.h * .6, b.z1); add(s); }
    }
    for (const h of c.hoops) { const g = new THREE.Group(), m = flat(HOT, .95); g.add(mesh(new THREE.TorusGeometry(.5, .028, 10, 48), m, 0, 0, 0, true), mesh(new THREE.CylinderGeometry(.018, .018, UP0 + BODY - .5, 10), lam(0x8a877c), 0, -(UP0 + BODY + .5) / 2, 0)); g.position.set(h.x, UP0 + BODY, h.z); if (h.nx) g.rotation.y = Math.PI / 2; add(g); this.hoops.push(m); }
    const sprout = c.cells.length && (g => { for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { const x = 14 + a * 20, y = 18 + b * 19; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y - 9); g.moveTo(x, y); g.lineTo(x, y - 11); g.moveTo(x, y); g.lineTo(x + 4, y - 9); g.stroke(); } });
    if (sprout) this.look = [['#b9a98a', '#8c9a55'], ['#6fae4e', '#2f7d32']].map(([bg, ln]) => tex(128, 128, g => { g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.strokeStyle = ln; g.lineWidth = 2.5; sprout(g); }));
    for (const q of c.cells) { const m = mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshLambertMaterial({ map: this.look[0] }), q.x, .02, q.z); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; add(m); this.cells.push(m); }
    this.snap = true;
  }
  clear() { this.last = 0; this.dots.count = 0; }

  /* F: code-sim.js의 flyer */
  draw(F, dt, top) {
    const w = this.cv.width, h = this.cv.height, s = F.s, c = this.c; if (!w || !h || !c) return; this.t += dt;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    const D = this.drone, bob = F.fly && !F.cmd ? Math.sin(this.t * 2.4) * .012 : 0; D.position.set(s.x, s.y + BODY + bob, s.z); D.rotation.set(-s.pit, -s.yaw, -s.rol);
    this.spinProps(s, dt, false);
    const g = surface(c, s.x, s.z); this.spot.visible = F.fly; this.spot.position.set(s.x, g + .03, s.z); this.spot.scale.setScalar(.8);
    // 지나온 길
    const M = this.mx || (this.mx = new THREE.Matrix4()); for (; this.last < F.trail.length && this.last < DOTS; this.last++) { const q = F.trail[this.last]; M.makeTranslation(q.x, q.y + BODY, q.z); this.dots.setMatrixAt(this.last, M); this.dots.instanceMatrix.needsUpdate = true; } this.dots.count = this.last;
    this.hoops.forEach((m, i) => m.color.set(F.hoops.has(i) ? OK : HOT));
    if (this.cells.length) this.cells.forEach((m, i) => { const t = this.look[F.cells.has(i) ? 1 : 0]; if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; } });
    this.rain.visible = F.spray; if (F.spray) { const L = Math.max(.1, s.y); this.rain.scale.set(1, L, 1); this.rain.position.set(s.x, L / 2 + .02, s.z); }
    // 보는 자리: 연습장 전체
    const [cx, cz, far] = c.view, el = top ? 1.45 : this.el, az = top ? 0 : this.az, dist = far * Math.max(1, 1.42 / this.cam.aspect) * (top ? 1.06 : 1), to = V(cx, top ? 0 : .35, cz), eye = V(cx + Math.sin(az) * Math.cos(el) * dist, to.y + Math.sin(el) * dist, cz + Math.cos(az) * Math.cos(el) * dist);
    const e = this.snap ? 1 : 1 - Math.exp(-dt * 7); this.snap = false; this.from.lerp(eye, e); this.at.lerp(to, e); this.cam.position.copy(this.from); this.cam.lookAt(this.at);
    if (this.R !== 9) { this.R = 9; const C = this.sun.shadow.camera; Object.assign(C, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 }); C.updateProjectionMatrix(); }
    this.sun.position.set(cx + 6, 18, cz + 7); this.sun.target.position.set(cx, 0, cz);
    this.r.render(this.sc, this.cam);
  }
  turn(dx, dy) { this.az -= dx * .007; this.el = clamp(this.el + dy * .006, .18, 1.45); }
}
