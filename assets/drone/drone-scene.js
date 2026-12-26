/* 기술 실습실 · 수송 › 드론 띄우기 (3D 그림)
   좌표는 drone-sim.js와 같다(앞 -z, 오른쪽 +x, 1 = 1 m). 파랑은 시계 방향, 주황은 반시계 방향 프로펠러. */
import * as THREE from 'three';
import { DIAG, HOVER, LEG, WORLD, surface, clamp } from './drone-sim.js';

export const CW = '#2f6fdf', CCW = '#e07a10';
export const FONT = 'Pretendard, "Malgun Gothic", sans-serif', V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lam = (color, o) => new THREE.MeshLambertMaterial(Object.assign({ color }, o));
export const flat = (color, opacity = 1, o) => new THREE.MeshBasicMaterial(Object.assign({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide, depthWrite: opacity === 1 }, o));
export const mesh = (g, m, x = 0, y = 0, z = 0, cast = false) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = cast; return k; };

export function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function sign(text, color, w = 1) {
  const t = tex(320, 128, g => {
    g.fillStyle = color; g.beginPath(); g.roundRect(16, 20, 288, 88, 44); g.fill();
    g.fillStyle = '#fff'; g.font = `700 54px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 160, 67);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(w, w * .4, 1); s.renderOrder = 9; return s;
}
/* 둥근 화살표: 위에서 볼 때 시계 방향. from에서 span만큼 */
export function curved(r0, r1, span, head) {
  const s = new THREE.Shape(), a0 = Math.PI / 2, a1 = a0 - span, m = (r0 + r1) / 2, p = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
  s.moveTo(...p(r1, a0)); s.absarc(0, 0, r1, a0, a1, true);
  s.lineTo(...p(m + head, a1)); s.lineTo(...p(m, a1 - head * 1.5 / m)); s.lineTo(...p(m - head, a1)); s.lineTo(...p(r0, a1));
  s.absarc(0, 0, r0, a1, a0, false); s.closePath();
  const g = new THREE.ShapeGeometry(s, 40); g.rotateX(-Math.PI / 2); return g;
}

export class Scene3 {
  constructor(cv) {
    this.cv = cv;
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    r.setPixelRatio(1); r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const sc = this.sc = new THREE.Scene(); sc.fog = new THREE.Fog(0xdcebf7, 45, 120);
    this.cam = new THREE.PerspectiveCamera(42, 1.6, .05, 260); this.at = V(0, 1, 0); this.from = V(0, 3, 4.4); this.snap = true;
    this.az = 0; this.el = .36; this.t = 0;
    sc.add(new THREE.HemisphereLight(0xf2f8ff, 0x9db588, 1.55));
    const sun = this.sun = new THREE.DirectionalLight(0xfff4de, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006;
    sc.add(sun, sun.target);
    this.ground(); this.town(); this.build(); this.marks();
  }

  ground() {
    const g = mesh(new THREE.CircleGeometry(150, 64), lam(0xbfdca0)); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; this.sc.add(g);
    // 가까이에서만 보이는 1 m 모눈
    const p = []; for (let i = -4; i <= 4; i++) p.push(i, .012, -4, i, .012, 4, -4, .012, i, 4, .012, i);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    this.grid = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); this.sc.add(this.grid);
    this.sc.add(this.pad(WORLD.start, 'H', '#a3aeb8'));
  }
  pad(p, ch, color) {
    const t = tex(256, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.lineWidth = 14; g.strokeStyle = color; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = color; g.font = `700 ${ch.length > 1 ? 82 : 140}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 128, 138); });
    const m = mesh(new THREE.CircleGeometry(p.r, 48), new THREE.MeshLambertMaterial({ map: t })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + .02, p.z); m.receiveShadow = true; return m;
  }

  town() {
    const G = this.world = new THREE.Group(); this.sc.add(G);
    const col = [[0xf3e4cf, 0xb8674a], [0xe3ebf2, 0x7b93a8], [0xf0ead8, 0x8a9a6b]];
    WORLD.boxes.forEach((b, i) => {
      const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, side = (len) => {
        const t = tex(512, 256, (g, W, H) => {
          g.fillStyle = '#' + col[i][0].toString(16).padStart(6, '0'); g.fillRect(0, 0, W, H); const nx = Math.max(2, Math.round(len / 2.2)), ny = Math.max(1, Math.round(b.h / 2));
          for (let a = 0; a < nx; a++) for (let c = 0; c < ny; c++) { const x = (a + .22) * W / nx, y = (c + .25) * H / ny; g.fillStyle = '#8fb6d3'; g.fillRect(x, y, W / nx * .56, H / ny * .5); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x, y, W / nx * .56, H / ny * .16); }
        }); return new THREE.MeshLambertMaterial({ map: t });
      };
      const sx = side(d), sz = side(w), top = lam(0xd9d6cc), m = mesh(new THREE.BoxGeometry(w, b.h, d), [sx, sx, top, top, sz, sz], cx, b.h / 2, cz, true); m.receiveShadow = true; G.add(m);
      const rim = lam(col[i][1]); // 옥상 테두리
      [[w + .2, .18, cx, b.z0], [w + .2, .18, cx, b.z1], [.18, d + .2, b.x0, cz], [.18, d + .2, b.x1, cz]].forEach(([a, c, x, z]) => G.add(mesh(new THREE.BoxGeometry(a, .28, c), rim, x, b.h + .02, z)));
    });
    const leaf = new THREE.ConeGeometry(1, 1, 12), leafM = lam(0x5f9f4c), trunk = new THREE.CylinderGeometry(.12, .16, 1, 8), trunkM = lam(0x8a6a48);
    for (const q of WORLD.trees) { const a = mesh(leaf, leafM, q.x, q.h * .58, q.z, true); a.scale.set(q.r, q.h * .84, q.r); const k = mesh(trunk, trunkM, q.x, q.h * .1, q.z, true); k.scale.y = q.h * .22; G.add(a, k); }
    // 배달할 곳
    this.goal = new THREE.Group(); this.goal.add(this.pad(WORLD.goal, '배달', '#bf5029'));
    const beam = this.beam = mesh(new THREE.CylinderGeometry(WORLD.goal.r, WORLD.goal.r, 9, 40, 1, true), flat(0xf2762e, .16), WORLD.goal.x, WORLD.goal.y + 4.5, WORLD.goal.z); this.goal.add(beam);
    const s = sign('배달할 곳', '#bf5029', 4.4); s.position.set(WORLD.goal.x, WORLD.goal.y + 10, WORLD.goal.z); this.goal.add(s); this.sc.add(this.goal);
  }

  build() {
    const D = this.drone = new THREE.Group(); D.rotation.order = 'YXZ'; this.sc.add(D);
    const dark = lam(0x3c4149), shell = lam(0xf4f3ef), A = .33;
    const cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 20);
    const body = mesh(new THREE.SphereGeometry(.17, 28, 18), shell, 0, 0, 0, true); body.scale.set(.95, .42, 1.35);
    const belly = mesh(new THREE.BoxGeometry(.2, .07, .3), dark, 0, -.045, 0, true); D.add(body, belly);
    const nose = mesh(new THREE.SphereGeometry(.05, 16, 12), lam(0x1f2328), 0, -.01, -.225); D.add(nose, mesh(new THREE.SphereGeometry(.024, 12, 8), flat(0x9ed0ff), 0, -.005, -.268));
    for (const x of [-.06, .06]) D.add(mesh(new THREE.SphereGeometry(.016, 8, 8), flat(0xff3b30), x, .01, .222));
    // 등에 그린 앞쪽 화살표
    const arr = new THREE.Shape(); [[0, .13], [.075, .03], [.03, .03], [.03, -.1], [-.03, -.1], [-.03, .03], [-.075, .03]].forEach(([x, y], i) => i ? arr.lineTo(x, y) : arr.moveTo(x, y));
    const ag = new THREE.ShapeGeometry(arr); ag.rotateX(-Math.PI / 2); D.add(mesh(ag, flat(0xbf5029), 0, .076, -.1));
    for (const x of [-.13, .13]) { const leg = mesh(cyl(.011, .34), dark, x, -.158, 0, true); leg.rotation.x = Math.PI / 2; D.add(leg); for (const z of [-.09, .09]) { const s = mesh(cyl(.009, .12), dark, x * .9, -.105, z); s.rotation.z = x > 0 ? .25 : -.25; D.add(s); } }
    this.props = []; const blade = new THREE.BoxGeometry(.42, .007, .036), ring = curved(.245, .275, 4.6, .036), disc = new THREE.CircleGeometry(.215, 40); disc.rotateX(-Math.PI / 2);
    [[-A, -A], [A, -A], [-A, A], [A, A]].forEach(([x, z], i) => {
      const arm = mesh(cyl(.02, Math.hypot(x, z)), dark, x / 2, 0, z / 2, true); arm.rotation.set(Math.PI / 2, 0, 0); arm.rotation.order = 'YXZ'; arm.rotation.y = Math.atan2(x, z); D.add(arm);
      const P = new THREE.Group(); P.position.set(x, .02, z); D.add(P);
      P.add(mesh(cyl(.036, .075), dark, 0, .02, 0, true));
      const hub = new THREE.Group(); hub.position.y = .066; const mat = lam(0xffffff), dm = flat(0xffffff, .2), rm = flat(0xffffff, .95);
      hub.add(mesh(blade, mat, 0, 0, 0, true), mesh(cyl(.02, .02), mat)); P.add(hub);
      const dk = mesh(disc, dm, 0, .062, 0), rg = mesh(ring, rm, 0, .07, 0); P.add(dk, rg);
      const hit = mesh(new THREE.CylinderGeometry(.29, .29, .16, 16), flat(0, 0), 0, .06, 0); hit.userData.i = i; hit.material.colorWrite = false; P.add(hit);
      const up = new THREE.Group(); up.position.y = .1; const am = flat(0x16a34a, .72), rod = mesh(cyl(.02, 1), am), cone = mesh(new THREE.ConeGeometry(.055, .12, 20), am); up.add(rod, cone); P.add(up);
      this.props.push({ hub, mat, dm, rm, ring: rg, hit, up, rod, cone, d: 0 });
    });
    // 짐과 배터리
    this.box = new THREE.Group(); this.box.add(mesh(new THREE.BoxGeometry(.24, .17, .24), lam(0xd3a46d), 0, 0, 0, true), mesh(new THREE.BoxGeometry(.05, .174, .244), lam(0xefdcbd))); this.box.position.y = -.17; D.add(this.box);
    this.packs = []; const pg = new THREE.BoxGeometry(.115, .035, .16), pm = lam(0x2f9e5b), pl = lam(0x24303a);
    for (let i = 0; i < 10; i++) { const k = new THREE.Group(); k.add(mesh(pg, i % 4 < 2 ? pm : pl, 0, 0, 0, true)); k.position.set(i % 2 ? .06 : -.06, .092 + Math.floor(i / 2) * .037, .1); k.visible = false; D.add(k); this.packs.push(k); }
    this.dirs(DIAG);
    // 바로 아래 그림자 자리: 높이를 가늠하게 한다
    this.spot = mesh(new THREE.RingGeometry(.34, .42, 40), flat(0x1f1e1d, .45)); this.spot.rotation.x = -Math.PI / 2; this.sc.add(this.spot);
    // 배달할 곳을 가리키는 화살
    this.guide = new THREE.Group(); const gm = flat(0xbf5029, .95, { depthTest: false }), gs = new THREE.Shape(); [[0, .34], [.2, .04], [.075, .04], [.075, -.26], [-.075, -.26], [-.075, .04], [-.2, .04]].forEach(([x, y], i) => i ? gs.lineTo(x, y) : gs.moveTo(x, y)); const gg = new THREE.ShapeGeometry(gs); gg.rotateX(-Math.PI / 2); const gk = mesh(gg, gm); gk.renderOrder = 8; this.guide.add(gk); this.sc.add(this.guide);
  }
  dirs(d) { this.d = d; this.props.forEach((p, i) => { if (p.d === d[i]) return; p.d = d[i]; const c = d[i] > 0 ? CW : CCW; p.mat.color.set(c); p.dm.color.set(c); p.rm.color.set(c); p.ring.scale.x = d[i]; }); }
  load(box, n) { this.box.visible = box; this.packs.forEach((k, i) => { k.visible = i < n; k.position.x = i === n - 1 && n % 2 ? 0 : i % 2 ? .06 : -.06; }); }

  marks() { // 움직임 목표: 고리와 둥근 화살표
    this.hoop = new THREE.Group(); const m = flat(0xbf5029, .85); this.hoop.add(mesh(new THREE.TorusGeometry(.62, .022, 10, 56), m), mesh(new THREE.CircleGeometry(.6, 48), flat(0xf2762e, .1)));
    this.arc = mesh(curved(.84, .92, 1.75, .1), m); this.sc.add(this.hoop, this.arc);
    this.front = sign('앞', '#52606d', .85); this.front.position.set(0, .2, -2.7); this.sc.add(this.front); this.goalMark('');
  }
  goalMark(g) {
    this.hoop.visible = g === 'up' || g === 'fwd' || g === 'right'; this.arc.visible = g === 'turn'; this.hoop.rotation.set(0, 0, 0);
    if (g === 'up') { this.hoop.position.set(0, HOVER + 1.35, 0); this.hoop.rotation.x = Math.PI / 2; }
    if (g === 'fwd') this.hoop.position.set(0, HOVER, -2.1);
    if (g === 'right') { this.hoop.position.set(2.1, HOVER, 0); this.hoop.rotation.y = Math.PI / 2; }
    this.arc.position.set(0, HOVER + .02, 0);
  }

  /* 화면 좌표의 프로펠러 번호 */
  pick(e) {
    const b = this.cv.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam);
    const h = rc.intersectObjects(this.props.map(p => p.hit)); return h.length ? h[0].object.userData.i : -1;
  }

  spinProps(s, dt, arrows) {
    this.props.forEach((p, i) => {
      const f = s.f[i], on = s.spin > .02; p.a = (p.a || 0) - p.d * dt * (on ? 9 + 16 * Math.max(0, f) : 0) * Math.min(1, s.spin * 1.2); p.hub.rotation.y = p.a;
      p.dm.opacity = .1 + .22 * Math.min(1, s.spin); p.ring.rotation.y = on ? -p.d * this.t * 1.6 : 0;
      p.up.visible = !!arrows && s.spin > .9 && f > .1; if (p.up.visible) { const L = .4 * f ** 2.4; p.rod.scale.y = L; p.rod.position.y = L / 2; p.cone.position.y = L + .05; }
    });
  }

  /* o: { fly 뒤따라가는 화면, arrows 미는 힘 화살표, goal 배달할 곳, blur 도는 원 } */
  draw(s, dt, o) {
    const w = this.cv.width, h = this.cv.height; if (!w || !h) return; this.t += dt;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    const D = this.drone; D.position.set(s.x, s.y, s.z); D.rotation.set(-s.pit, -s.yaw, -s.rol);
    this.spinProps(s, dt, o.arrows);
    const g = surface(s.x, s.z), H = s.y - g - LEG; this.spot.visible = !!o.fly && H > .1; this.spot.position.set(s.x, g + .035, s.z); this.spot.scale.setScalar(1 + clamp(H, 0, 8) * .07);
    this.beam.material.opacity = Math.hypot(s.x - WORLD.goal.x, s.z - WORLD.goal.z) < 3.4 ? .05 : .17;
    this.goal.visible = !!o.goal; this.grid.visible = !o.fly; this.front.visible = !o.fly;
    this.guide.visible = !!o.goal && !!o.fly && Math.hypot(s.x - WORLD.goal.x, s.z - WORLD.goal.z) > 4;
    if (this.guide.visible) { this.guide.position.set(s.x, s.y + .62, s.z); this.guide.rotation.y = Math.atan2(-(WORLD.goal.x - s.x), -(WORLD.goal.z - s.z)); }
    // 보는 자리
    let to, eye;
    if (o.fly) {
      const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), back = 3.7; eye = V(s.x - sy * back, s.y + 1.45, s.z + cy * back); eye.y = Math.max(eye.y, surface(eye.x, eye.z, .5) + .9); to = V(s.x + sy * 1.6, s.y + .1, s.z - cy * 1.6);
    } else {
      const k = Math.max(1, 1.5 / this.cam.aspect), dist = (this.zoom = this.snap || !this.zoom ? o.far : this.zoom + (o.far - this.zoom) * (1 - Math.exp(-dt * 3))) * k, hx = s.x * .55, hz = s.z * .55, hy = .2 + s.y * .82;
      to = V(hx, hy, hz); eye = V(hx + Math.sin(this.az) * Math.cos(this.el) * dist, hy + Math.sin(this.el) * dist, hz + Math.cos(this.az) * Math.cos(this.el) * dist);
    }
    const e = this.snap ? 1 : 1 - Math.exp(-dt * (o.fly ? 5 : 6)); this.snap = false; this.from.lerp(eye, e); this.at.lerp(to, e); this.cam.position.copy(this.from); this.cam.lookAt(this.at);
    const R = o.fly ? 22 : 5, S = this.sun; if (this.R !== R) { this.R = R; Object.assign(S.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 90 }); S.shadow.camera.updateProjectionMatrix(); }
    const cx = o.fly ? s.x : 0, cz = o.fly ? s.z - 6 : 0; S.position.set(cx + 13, 26, cz + 17); S.target.position.set(cx, 0, cz);
    this.r.render(this.sc, this.cam);
  }
}
