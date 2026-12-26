/* 기술 실습실 · 수송 › 내가 설계한 드론 모형 (드론 만들기와 드론 코딩에서 함께 쓴다)
   고른 몸체·모터·프로펠러·배터리 개수에 따라 모양이 바뀐다. 초록 판은 라즈베리파이, 청록 판은 아두이노 */
import * as THREE from 'three';
import { lam, flat, mesh, tex, curved, FONT } from './drone-scene.js';
import { DIAG } from './drone-sim.js';
import { FRAMES, MOTORS, PROPS, MAXP, propR, BASIC } from './make-sim.js';
import { makeStore } from '../construct/page.js';

const cyl = (r, h, n = 20) => new THREE.CylinderGeometry(r, r, h, n);
const chip = (w, d, color, name) => { // 이름이 적힌 보드
  const t = tex(256, Math.round(256 * d / w), (g, W, H) => { g.fillStyle = color; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(W * .08, H * .58, W * .84, H * .16); g.fillStyle = '#1f2328'; g.fillRect(W * .1, H * .78, W * .8, H * .14); g.fillStyle = '#fff'; g.font = `700 ${Math.round(W * .17)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, W / 2, H * .32); });
  const s = lam(color); return mesh(new THREE.BoxGeometry(w, .014, d), [s, s, new THREE.MeshLambertMaterial({ map: t }), s, s, s], 0, 0, 0, true);
};

export function makeDrone(c = BASIC) {
  const F = FRAMES[c.f], M = MOTORS[c.m], A = F.arm, R = propR(PROPS[c.p].d), D = new THREE.Group(), dark = lam(0x3c4149), plate = lam(0x2b2f36), bw = [.17, .2, .25][c.f];
  D.rotation.order = 'YXZ';
  D.add(mesh(new THREE.BoxGeometry(bw, .016, bw * 1.5), plate, 0, 0, 0, true)); // 몸체 판
  const ard = chip(bw * .86, bw * .62, '#177f8d', '아두이노'), pi = chip(bw * .86, bw * .62, '#2f8f46', '라즈베리'); ard.position.set(0, .045, bw * .34); pi.position.set(0, .045, -bw * .34); D.add(ard, pi);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) D.add(mesh(cyl(.006, .04, 8), lam(0xd9b54a), x * bw * .36, .022, z * bw * .6));
  const cam = mesh(new THREE.BoxGeometry(.05, .04, .03), lam(0x1f2328), 0, .01, -bw * .75 - .02); D.add(cam, mesh(cyl(.013, .02), flat(0x9ed0ff), 0, .01, -bw * .75 - .04)); D.children[D.children.length - 1].rotation.x = Math.PI / 2;
  const arr = new THREE.Shape(); [[0, .06], [.04, 0], [-.04, 0]].forEach(([x, y], i) => (i ? arr.lineTo(x, y) : arr.moveTo(x, y))); const ag = new THREE.ShapeGeometry(arr); ag.rotateX(-Math.PI / 2); D.add(mesh(ag, flat(0xbf5029), 0, .03, -bw * .72));
  // 배터리: 몸체 아래에 두 개씩
  for (let i = 0; i < c.n; i++) { const k = new THREE.Group(), y = -.034 - Math.floor(i / 2) * .046, one = i === c.n - 1 && c.n % 2; k.add(mesh(new THREE.BoxGeometry(.075, .04, .17), lam(0x2563a8), 0, 0, 0, true), mesh(new THREE.BoxGeometry(.077, .012, .172), lam(0xf4d35e))); k.position.set(one ? 0 : i % 2 ? .04 : -.04, y, 0); D.add(k); }
  const drop = .17, lx = bw * .5 + .03;
  for (const x of [-lx, lx]) { const leg = mesh(cyl(.009, .3), dark, x, -drop + .009, 0, true); leg.rotation.x = Math.PI / 2; D.add(leg); for (const z of [-.08, .08]) { const s = mesh(cyl(.007, drop), dark, x - Math.sign(x) * .015, -drop / 2, z); s.rotation.z = Math.sign(x) * .18; D.add(s); } }
  // 팔, 모터, 프로펠러 (drone-scene.js의 spinProps가 돌린다)
  const blade = new THREE.BoxGeometry(R * 2, .007, .02 + R * .08), ring = curved(R + .02, R + .044, 4.6, .03), disc = new THREE.CircleGeometry(R, 40); disc.rotateX(-Math.PI / 2);
  const props = [[-A, -A], [A, -A], [-A, A], [A, A]].map(([x, z], i) => {
    const arm = mesh(cyl(.012 + c.f * .004, Math.hypot(x, z)), dark, x / 2, 0, z / 2, true); arm.rotation.order = 'YXZ'; arm.rotation.set(Math.PI / 2, Math.atan2(x, z), 0); D.add(arm);
    const P = new THREE.Group(); P.position.set(x, .012, z); D.add(P); P.add(mesh(cyl(M.r, .045 + M.r * .6), lam(0x8d939c), 0, .02, 0, true), mesh(cyl(M.r * 1.02, .012), dark, 0, .02, 0));
    const hub = new THREE.Group(), mat = lam(0xffffff), dm = flat(0xffffff, .2), rm = flat(0xffffff, .95); hub.position.y = .062 + M.r * .3; hub.add(mesh(blade, mat, 0, 0, 0, true), mesh(cyl(.014, .02), mat)); P.add(hub);
    const dk = mesh(disc, dm, 0, hub.position.y - .004, 0), rg = mesh(ring, rm, 0, hub.position.y + .004, 0); P.add(dk, rg);
    const up = new THREE.Group(), am = flat(0x16a34a, .72), rod = mesh(cyl(.016, 1), am), cone = mesh(new THREE.ConeGeometry(.045, .1, 20), am); up.position.y = hub.position.y + .03; up.add(rod, cone); P.add(up);
    return { hub, mat, dm, rm, ring: rg, up, rod, cone, d: 0 };
  });
  return { group: D, props };
}
/* 장면의 드론을 바꿔 끼운다 */
export function useDrone(scene, c) {
  const m = makeDrone(c); m.group.scale.copy(scene.drone.scale); m.group.position.copy(scene.drone.position);
  scene.sc.remove(scene.drone); scene.drone.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  scene.drone = m.group; scene.props = m.props; scene.sc.add(m.group); scene.dirs(DIAG);
}
/* 드론 만들기 ①에서 저장한 설계. 없으면 null */
export function myDesign() { const c = makeStore('dmake').get('mine', null); return c && FRAMES[c.f] && MOTORS[c.m] && PROPS[c.p] && c.n >= 1 && c.n <= MAXP ? c : null; }
