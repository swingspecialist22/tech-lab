/* 기술 실습실 · 수송 › 드론 만들기 (3D 그림): 조립대, 좌우로만 기우는 시험대, 첫 비행 마당 */
import * as THREE from 'three';
import { Scene3, FONT, V, lam, flat, mesh, tex, sign } from './drone-scene.js';
import { LEG, clamp } from './drone-sim.js';
import { useDrone } from './my-drone.js';

const AXLE = .92, RAD = Math.PI / 180;
export class MakeScene extends Scene3 {
  ground() {
    const g = mesh(new THREE.CircleGeometry(150, 64), lam(0xbfdca0)); g.rotation.x = -Math.PI / 2; g.position.y = -.03; g.receiveShadow = true; this.sc.add(g);
    const fl = mesh(new THREE.CircleGeometry(4.6, 64), lam(0xefece2)); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; this.sc.add(fl);
    const p = []; for (let i = -4; i <= 4; i++) { const h = Math.sqrt(4.5 * 4.5 - i * i); p.push(i, .012, -h, i, .012, h, -h, .012, i, h, .012, i); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.sc.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xcdc9ba })));
    this.home = this.pad({ x: 0, y: 0, z: 0, r: .62 }, 'H', '#a3aeb8'); this.sc.add(this.home);
  }
  town() { // 시험대: 앞뒤 기둥에 걸친 막대, 뒤쪽에 각도판
    const T = this.rig = new THREE.Group(), wood = lam(0xc79a6b), steel = lam(0x7b8490); this.sc.add(T);
    for (const z of [-.62, .62]) { T.add(mesh(new THREE.BoxGeometry(.07, AXLE, .07), wood, 0, AXLE / 2, z, true), mesh(new THREE.BoxGeometry(.6, .06, .12), wood, 0, .03, z, true)); }
    const rod = mesh(new THREE.CylinderGeometry(.016, .016, 1.34, 14), steel, 0, AXLE, 0, true); rod.rotation.x = Math.PI / 2; T.add(rod);
    const t = tex(512, 512, g => {
      g.translate(256, 256); g.fillStyle = 'rgba(255,255,255,.93)'; g.beginPath(); g.arc(0, 0, 250, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = '#b9b5a7'; g.lineWidth = 4; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(22,163,74,.16)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 248, -Math.PI / 2 - 10 * RAD, -Math.PI / 2 + 10 * RAD); g.fill();
      for (let a = -60; a <= 60; a += 10) { const s = Math.sin(a * RAD), c = -Math.cos(a * RAD), L = a % 30 ? 226 : 214; g.strokeStyle = a ? '#8a877c' : '#16a34a'; g.lineWidth = a ? 3 : 6; g.beginPath(); g.moveTo(s * 248, c * 248); g.lineTo(s * L, c * L); g.stroke(); if (!(a % 30)) { g.fillStyle = '#4b4a45'; g.font = `700 34px ${FONT}`; g.fillText(Math.abs(a) + '°', s * 184, c * 184); } }
    });
    const dial = this.dial = mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: t, transparent: true }), 0, AXLE, -.68); T.add(dial);
    this.needle = new THREE.Group(); this.needle.add(mesh(new THREE.BoxGeometry(.018, .66, .01), flat(0xbf5029), 0, .33, 0)); this.needle.position.set(0, AXLE, -.66); T.add(this.needle);
  }
  marks() {
    this.guide.visible = this.spot.visible = this.box.visible = false; this.packs.forEach(k => { k.visible = false; });
    this.hand = sign('툭!', '#bf5029', .5); this.wind = sign('바람', '#2f6fdf', .8); this.sc.add(this.hand, this.wind); this.hand.visible = this.wind.visible = false;
    this.front = sign('앞', '#52606d', .6); this.sc.add(this.front); this.az = .5; this.el = .5;
  }
  parts(c) { useDrone(this, c); this.size = [.74, 1, 1.3][c.f]; }

  /* s: { mode 'build'·'stand'·'fly', x, y, z, pit, rol(라디안), spin, f[4], clash, hit(-1·1), gust{x,z} } */
  draw(s, dt) {
    const w = this.cv.width, h = this.cv.height; if (!w || !h) return; this.t += dt;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    const st = s.mode === 'stand', fly = s.mode === 'fly', D = this.drone; if (this.mode !== s.mode) { this.mode = s.mode; this.snap = true; this.az = st ? 0 : fly ? .35 : .5; this.el = st ? .2 : fly ? .34 : .5; }
    this.rig.visible = st; this.home.visible = !st; this.front.visible = !st; this.front.position.set(0, .16, -1.25 * this.size); 
    if (st) { D.position.set(Math.sin(s.rol) * .03, AXLE + .03, 0); this.needle.rotation.z = -s.rol; } else D.position.set(s.x, s.y, s.z);
    D.rotation.set(-s.pit, 0, -s.rol);
    this.spinProps(s, dt, st || fly);
    if (s.clash) this.props.forEach(p => { const on = Math.sin(this.t * 9) > -.2; p.dm.color.set(on ? 0xdc2626 : 0xfca5a5); p.dm.opacity = .5; p.red = true; }); else this.props.forEach(p => { if (p.red) { p.red = false; p.dm.color.copy(p.rm.color); } });
    this.hand.visible = !!s.hit; if (s.hit) this.hand.position.set(-Math.sign(s.hit) * .52, AXLE + .42, .1);
    this.wind.visible = !!s.gust; if (s.gust) { const L = Math.hypot(s.gust.x, s.gust.z) || 1, k = 1.1 - s.gust.k * .7; this.wind.position.set(s.x - s.gust.x / L * k, s.y + .35, s.z - s.gust.z / L * k); }
    this.spot.visible = fly && s.y > LEG + .06; this.spot.position.set(s.x, .03, s.z); this.spot.scale.setScalar(.8);
    // 보는 자리
    const far = st ? 3.35 : fly ? 3.9 : 2.15 * this.size, k = Math.max(1, 1.42 / this.cam.aspect), dist = far * k;
    const to = st ? V(0, AXLE - .16, 0) : fly ? V(s.x * .5, .45 + Math.min(s.y, 1.6) * .35, s.z * .5) : V(0, Math.max(.12, s.y * .8), 0), eye = V(to.x + Math.sin(this.az) * Math.cos(this.el) * dist, to.y + Math.sin(this.el) * dist, to.z + Math.cos(this.az) * Math.cos(this.el) * dist);
    const e = this.snap ? 1 : 1 - Math.exp(-dt * 7); this.snap = false; this.from.lerp(eye, e); this.at.lerp(to, e); this.cam.position.copy(this.from); this.cam.lookAt(this.at);
    if (this.R !== 5) { this.R = 5; const C = this.sun.shadow.camera; Object.assign(C, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 40 }); C.updateProjectionMatrix(); }
    this.sun.position.set(4, 12, 6); this.r.render(this.sc, this.cam);
  }
  turn(dx, dy) { this.az -= dx * .008; this.el = clamp(this.el + dy * .006, .05, 1.4); }
}
