/* 기술 실습실 · 풍력 발전기 실험
   만드는 전기 = ½ × 공기 밀도 × 날개가 지나는 원의 넓이 × (날개 높이 바람)³ × 효율
   땅 근처(10 m) 바람은 높이 올라갈수록 세진다(지수 0.2). 효율은 날개 각도 20°에서 가장 크다. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import * as track from './track/track.js';

const D2R = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const $ = id => document.getElementById(id);

/* ---------- 계산 ---------- */
const RHO = 1.225, CP = 0.45, SHEAR = 0.2, CUT_IN = 3, HOME_KW = 0.4;
const rawEff = t => (t <= 0 || t >= 90) ? 0 : Math.pow(Math.sin(t * D2R), .7) * Math.pow(Math.cos(t * D2R), 5.28);
let EMAX = 0, OPT_PITCH = 0;
for (let t = 0; t <= 90; t += .5) { const e = rawEff(t); if (e > EMAX) { EMAX = e; OPT_PITCH = t; } }
const hubWind = (w, h) => w * Math.pow(h / 10, SHEAR);
function calc(c) {
  const vh = hubWind(c.wind, c.h), e = rawEff(c.pitch) / EMAX;
  const r = { vh, P: 0, omega: 0, stop: '' };
  if (c.len + 5 > c.h) r.stop = 'ground';
  else if (vh < CUT_IN) r.stop = 'weak';
  else if (e < .01) r.stop = c.pitch < 45 ? 'flat' : 'edge';
  if (r.stop) return r;
  r.P = .5 * RHO * Math.PI * c.len * c.len * vh ** 3 * CP * e / 1000;
  r.omega = 6.5 * Math.pow(e, .6) * vh / c.len;
  return r;
}
const STOP_MSG = {
  ground: '날개가 땅에 닿아요. 탑을 더 높이세요.',
  weak: '바람이 약해서 날개가 돌지 않아요.',
  flat: '날개가 바람을 막기만 해서 돌지 않아요.',
  edge: '바람이 날개 사이로 빠져나가서 돌지 않아요.'
};
const fmtP = p => p < .05 ? '0' : p < 100 ? p.toFixed(1) : Math.round(p).toLocaleString('ko-KR');
function fmtHomes(p) {
  const n = p / HOME_KW, k = n >= 1000 ? 100 : n >= 100 ? 10 : 1;
  return Math.max(1, Math.round(n / k) * k).toLocaleString('ko-KR');
}

/* ---------- 미션 ---------- */
const LABEL = { wind: '바람 세기', len: '날개 길이', pitch: '날개 각도', h: '탑 높이' };
const UNIT = { wind: ' m/s', len: ' m', pitch: '°', h: ' m' };
const OPTS = {
  wind: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], len: [10, 20, 30, 40],
  pitch: Array.from({ length: 19 }, (_, i) => i * 5), h: [40, 60, 80, 100, 120]
};
const MISSIONS = [
  { vary: 'wind', wind: 3, len: 30, pitch: 20, h: 80, q: 'pair', choices: ['2배', '4배', '8배'], ans: 2, ex: '3 m/s와 6 m/s',
    text: '바람이 2배로 세지면 전기는 몇 배가 될까요?',
    ok: '정답! 바람이 2배 세지면 전기는 8배가 돼요. 🎉<br><span class="sub">같은 시간에 날개를 지나는 공기가 2배, 그 공기의 운동 에너지가 2×2=4배라서 모두 8배예요.</span>' },
  { vary: 'len', wind: 6, len: 10, pitch: 20, h: 80, q: 'pair', choices: ['2배', '4배', '8배'], ans: 1, ex: '10 m와 20 m',
    text: '날개 길이가 2배가 되면 전기는 몇 배가 될까요?',
    ok: '정답! 날개가 2배 길어지면 전기는 4배가 돼요. 🎉<br><span class="sub">날개가 지나는 원의 넓이가 2×2=4배가 되어 바람을 4배 많이 받거든요.</span>' },
  { vary: 'pitch', wind: 6, len: 30, pitch: 0, h: 80, q: 'best',
    text: '날개 각도를 몇 도로 해야 전기를 가장 많이 만들까요?',
    ok: '정답! 날개 각도가 20°쯤일 때 가장 많이 만들어요. 🎉<br><span class="sub">0°에 가까우면 바람을 막기만 하고, 90°에 가까우면 바람이 그냥 빠져나가요. 비스듬해야 바람이 날개를 옆으로 밀어 돌려요.</span>' },
  { vary: 'h', wind: 5, len: 30, pitch: 20, h: 40, q: 'why', choices: ['바람이 더 세서', '공기가 더 많아서', '날개가 가벼워져서'], ans: 0,
    text: '탑을 높이면 전기가 어떻게 될까요? 재 보고 까닭을 골라 보세요.',
    wrong: ['', '높은 곳은 오히려 공기가 조금 더 적어요. 표의 날개 높이 바람을 보세요.', '날개 무게는 그대로예요. 표의 날개 높이 바람을 보세요.'],
    ok: '정답! 높이 올라갈수록 바람이 세져요. 🎉<br><span class="sub">땅 가까이는 나무와 건물이 바람을 막아 약해요. 그래서 풍력 발전기는 높게 세우고, 막는 것이 없는 바다 위에도 지어요.</span>' },
  { vary: 'all', text: '바람, 날개, 높이를 마음대로 바꿔 재 보세요.' }
];
// 미션마다 나올 수 있는 가장 큰 값(계기판·그래프 눈금용)과 5° 단위 가장 좋은 각도의 값
const MAXP = MISSIONS.map(M => {
  if (M.vary === 'all') return calc({ wind: 10, len: 40, pitch: OPT_PITCH, h: 120 }).P;
  return Math.max(...OPTS[M.vary].map(v => calc(Object.assign({}, M, { [M.vary]: v })).P));
});
const st = { m: 0, wind: 3, len: 30, pitch: 20, h: 80, disc: false };
const recs = MISSIONS.map(() => []);
const KEYS = ['wind', 'len', 'pitch', 'h'], solved = {}; // KEYS: 선생님께 기록하는 미션 이름(track/acts.js와 같게)
if (track.joined()) { const s = track.solvedOf('wind'); KEYS.forEach((k, i) => { if (s[k]) solved[i] = true; }); }

/* ---------- 3D 장면 (1 = 10 m, 바람은 +x 쪽으로) ---------- */
const el = $('v3d');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
el.insertBefore(renderer.domElement, el.firstChild);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xe4f0f9, 42, 85);
const camera = new THREE.PerspectiveCamera(40, 1, .1, 300);
const CAM_DIR = new THREE.Vector3(-.62, .2, .74).normalize(), FIT_H = 9.4, FIT_W = 5.6;
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 8.2, 0);
camera.position.copy(controls.target).addScaledVector(CAM_DIR, 28);
controls.enablePan = false;
controls.minDistance = 12; controls.maxDistance = 60;
controls.maxPolarAngle = Math.PI * .49;
controls.update();

scene.add(new THREE.HemisphereLight(0xeef6ff, 0x8ea47e, 1.35));
const sunL = new THREE.DirectionalLight(0xfff5e0, 2.1);
sunL.position.set(-9, 22, 14);
sunL.castShadow = true;
sunL.shadow.mapSize.set(1024, 1024);
sunL.shadow.bias = -.0005;
Object.assign(sunL.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 });
scene.add(sunL);

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lineMats = [];
function lmat(color, width, o = {}) {
  const m = new LineMaterial(Object.assign({ color, linewidth: width, transparent: true }, o));
  lineMats.push(m);
  return m;
}
function line(pts, mat) {
  const g = new LineGeometry();
  g.setPositions(pts.flatMap(p => [p.x, p.y, p.z]));
  const l = new Line2(g, mat);
  l.computeLineDistances();
  return l;
}
function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// 글자가 바뀌는 이름표
function makeLabel(color) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set(3, 1.5, 1);
  sp.renderOrder = 10;
  let cur = '';
  sp.userData.set = t => {
    if (t === cur) return;
    cur = t;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.roundRect(22, 24, 212, 80, 40); g.fill();
    g.fillStyle = color; g.font = '800 56px Pretendard, "Malgun Gothic", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 66);
    tex.needsUpdate = true;
  };
  return sp;
}

// 땅, 나무, 집(크기 비교용, 높이 약 10 m)
const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 64), new THREE.MeshLambertMaterial({ color: 0xc4dfa3 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);
const treeGeo = new THREE.ConeGeometry(.5, 1.3, 10); treeGeo.translate(0, .95, 0);
const trunkGeo = new THREE.CylinderGeometry(.08, .1, .32, 6); trunkGeo.translate(0, .16, 0);
const treeMat = new THREE.MeshLambertMaterial({ color: 0x5c9a48 }), trunkMat = new THREE.MeshLambertMaterial({ color: 0x8a6a48 });
[[-7, -6, 1], [-9.5, -2, .9], [-5, -10, 1.1], [4, -7, 1], [7.5, -3.5, .85], [10, -8, 1.15], [6.5, 5, 1], [11, 1.5, .9],
  [-3.5, 7.5, .95], [-11, 4.5, 1.05], [13, -3, 1], [2.5, 10, .9], [-14, -7, 1.1], [-8, 11, 1], [15, 6, 1], [-2, -13, 1]].forEach(([x, z, s]) => {
  const t = new THREE.Group();
  const c = new THREE.Mesh(treeGeo, treeMat), k = new THREE.Mesh(trunkGeo, trunkMat);
  c.castShadow = k.castShadow = true;
  t.add(c, k); t.position.set(x, 0, z); t.scale.setScalar(s);
  scene.add(t);
});
const house = new THREE.Group();
const hBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, .62, .9), new THREE.MeshLambertMaterial({ color: 0xf2e6cc }));
hBody.position.y = .31;
const hRoof = new THREE.Mesh(new THREE.ConeGeometry(.8, .42, 4), new THREE.MeshLambertMaterial({ color: 0xc25b3f }));
hRoof.rotation.y = Math.PI / 4; hRoof.position.y = .83;
hBody.castShadow = hRoof.castShadow = true;
house.add(hBody, hRoof);
house.position.set(3.4, 0, 3.6); house.rotation.y = .4;
scene.add(house);
// 바람 방향 표시(땅 위)
const windSign = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.5), new THREE.MeshBasicMaterial({
  map: canvasTex(512, 160, g => {
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.beginPath(); g.moveTo(190, 62); g.lineTo(420, 62); g.lineTo(420, 34); g.lineTo(500, 80); g.lineTo(420, 126); g.lineTo(420, 98); g.lineTo(190, 98); g.closePath(); g.fill();
    g.fillStyle = '#2f5f9e'; g.font = '800 70px Pretendard, "Malgun Gothic", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('바람', 92, 84);
  }), transparent: true, depthWrite: false
}));
windSign.rotation.x = -Math.PI / 2; windSign.position.set(-7, .03, -3); windSign.scale.setScalar(1.15);
scene.add(windSign);

// 발전기
const white = new THREE.MeshLambertMaterial({ color: 0xf4f6f9 });
const grey = new THREE.MeshLambertMaterial({ color: 0xd5dbe3 });
const towerGeo = new THREE.CylinderGeometry(.11, .22, 1, 24); towerGeo.translate(0, .5, 0);
const tower = new THREE.Mesh(towerGeo, white); tower.castShadow = true;
const foot = new THREE.Mesh(new THREE.CylinderGeometry(.5, .56, .1, 24), grey); foot.position.y = .05; foot.receiveShadow = true;
scene.add(tower, foot);
const top = new THREE.Group(); scene.add(top);
const nacelle = new THREE.Mesh(new THREE.BoxGeometry(1, .36, .38), white); nacelle.position.x = .22; nacelle.castShadow = true;
const HUB_X = -.42;
const rotor = new THREE.Group(); rotor.position.x = HUB_X;
const hub = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), white);
const nose = new THREE.Mesh(new THREE.ConeGeometry(.2, .36, 20), white); nose.rotation.z = Math.PI / 2; nose.position.x = -.18;
rotor.add(hub, nose);
const bladeGeo = new THREE.BoxGeometry(.05, 1, .32);
bladeGeo.translate(0, .5, 0);
{
  const p = bladeGeo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > .5) { p.setZ(i, p.getZ(i) * .36); p.setX(i, p.getX(i) * .6); }
  bladeGeo.computeVertexNormals();
}
const bladeMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
const blades = [];
for (let k = 0; k < 3; k++) {
  const pv = new THREE.Group(); pv.rotation.x = k * Math.PI * 2 / 3;
  const b = new THREE.Mesh(bladeGeo, bladeMat); b.position.y = .14; b.castShadow = true;
  pv.add(b); rotor.add(pv); blades.push(b);
}
top.add(nacelle, rotor);

// 날개가 지나는 원
const discG = new THREE.Group(); discG.position.x = HUB_X - .04; top.add(discG);
const discS = new THREE.Group(); discG.add(discS);
const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ color: 0x3457d5, transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false }));
disc.rotation.y = Math.PI / 2;
const rimPts = [];
for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2; rimPts.push(V(0, Math.cos(a), Math.sin(a))); }
const RAD_A = 35 * D2R;
discS.add(disc, line(rimPts, lmat(0x3457d5, 2)), line([V(0, 0, 0), V(0, Math.cos(RAD_A), Math.sin(RAD_A))], lmat(0x3457d5, 2)));
const radLabel = makeLabel('#3457d5'); discG.add(radLabel);

// 높이 치수
const dimG = new THREE.Group(); dimG.position.set(.7, 0, 1.7); scene.add(dimG);
const dimMat = lmat(0x334155, 1.6);
const hLabel = makeLabel('#1d2433'); dimG.add(hLabel);
let dimLine = null;

// 바람 알갱이: 높을수록 빠르고, 도는 날개 뒤에서는 느려진다
const NP = 240, BX = 15, BY = 17, BZ = 8, VIS = .32;
const parts = [];
const pPos = new Float32Array(NP * 6);
function spawn(p, anywhere) {
  p.x = anywhere ? -BX + Math.random() * 2 * BX : -BX - Math.random() * 3;
  p.y = .3 + Math.random() * (BY - .3);
  p.z = -BZ + Math.random() * 2 * BZ;
}
for (let i = 0; i < NP; i++) { const p = {}; spawn(p, true); parts.push(p); }
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const pLines = new THREE.LineSegments(pGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 }));
pLines.frustumCulled = false;
scene.add(pLines);
function moveParticles(dt) {
  const H = st.h / 10, R = st.len / 10, wake = tgt.P > 0;
  for (let i = 0; i < NP; i++) {
    const p = parts[i];
    let v = st.wind * Math.pow(Math.max(p.y * 10, 3) / 10, SHEAR) * VIS;
    if (wake && p.x > HUB_X && p.x < HUB_X + 14 && (p.y - H) ** 2 + p.z * p.z < R * R) v *= .6;
    p.x += v * dt;
    if (p.x > BX) spawn(p, false);
    const L = clamp(v * .35, .35, 1.8), j = i * 6;
    pPos[j] = p.x - L; pPos[j + 1] = p.y; pPos[j + 2] = p.z;
    pPos[j + 3] = p.x; pPos[j + 4] = p.y; pPos[j + 5] = p.z;
  }
  pGeo.attributes.position.needsUpdate = true;
}

function updateTurbine() {
  const H = st.h / 10, R = st.len / 10;
  tower.scale.y = H - .17;
  top.position.y = H;
  blades.forEach(b => {
    b.scale.set(1, R - .14, clamp(.45 + R * .15, .6, 1.05));
    b.rotation.y = -st.pitch * D2R;
  });
  discG.visible = st.disc;
  discS.scale.setScalar(R);
  radLabel.position.set(0, (R + .7) * Math.cos(RAD_A), (R + .7) * Math.sin(RAD_A));
  radLabel.userData.set(st.len + ' m');
  if (dimLine) { dimG.remove(dimLine); dimLine.geometry.dispose(); }
  const t = .25;
  dimLine = line([V(-t, 0, 0), V(t, 0, 0), V(0, 0, 0), V(0, H, 0), V(-t, H, 0), V(t, H, 0)], dimMat);
  dimG.add(dimLine);
  hLabel.position.set(0, H / 2, 0);
  hLabel.userData.set(st.h + ' m');
}

function resize() {
  const w = el.clientWidth, h = el.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  // 가장 높은 발전기와 바람이 다 들어오도록 거리 맞추기(방향은 그대로)
  const vf = camera.fov * D2R / 2, hf = Math.atan(Math.tan(vf) * camera.aspect);
  const dist = Math.max(FIT_H / Math.tan(vf), FIT_W / Math.tan(hf)) + 2;
  const dir = camera.position.clone().sub(controls.target).normalize();
  camera.position.copy(controls.target).addScaledVector(dir, clamp(dist, controls.minDistance, controls.maxDistance));
  controls.update();
  lineMats.forEach(m => m.resolution.set(w, h));
}
new ResizeObserver(resize).observe(el);

/* ---------- 움직임 ---------- */
let tgt = calc(st), curP = 0, curW = 0, spin = 0, settleAt = 0, waitRec = false, lastT = 0, lastNow = '';
function showNow() {
  const txt = fmtP(curP) + ' kW', w = clamp(curP / MAXP[st.m] * 100, 0, 100).toFixed(1);
  if (txt + w === lastNow) return;
  lastNow = txt + w;
  $('nowV').textContent = txt;
  $('meter').style.width = w + '%';
}
renderer.setAnimationLoop(t => {
  const dt = lastT ? Math.min((t - lastT) / 1000, .25) : 0;
  lastT = t;
  const k = 1 - Math.exp(-dt / .4);
  curW += (tgt.omega - curW) * k;
  curP += (tgt.P - curP) * k;
  if (Math.abs(curP - tgt.P) < tgt.P * .002 + .01) curP = tgt.P;
  spin += curW * dt;
  rotor.rotation.x = spin;
  moveParticles(dt);
  showNow();
  if (waitRec && performance.now() >= settleAt) { waitRec = false; syncRecBtn(); }
  renderer.render(scene, camera);
});

/* ---------- 조작 ---------- */
function syncRecBtn() { $('recBtn').disabled = tgt.stop === 'ground' || performance.now() < settleAt; }
function syncControls() {
  const M = MISSIONS[st.m], lock = k => M.vary !== 'all' && M.vary !== k;
  $('wind').value = st.wind; $('wind').disabled = lock('wind');
  $('windV').textContent = st.wind + ' m/s';
  $('len').querySelectorAll('button').forEach(b => { b.classList.toggle('on', +b.dataset.v === st.len); b.disabled = lock('len'); });
  $('pitch').value = st.pitch; $('pitch').disabled = lock('pitch');
  $('pitchV').textContent = st.pitch + '°';
  drawPitchIcon(st.pitch);
  $('hgt').querySelectorAll('button').forEach(b => { b.classList.toggle('on', +b.dataset.v === st.h); b.disabled = lock('h'); });
  $('mis').querySelectorAll('button').forEach((b, i) => {
    b.classList.toggle('on', i === st.m);
    b.textContent = b.textContent.replace(/ ✓$/, '') + (solved[i] ? ' ✓' : '');
  });
  syncRecBtn();
}
// 날개 단면: 점선은 날개가 도는 면, 왼쪽에서 바람이 온다
function drawPitchIcon(t) {
  const r = t * D2R, cx = 36, cy = 24, L = 15, ar = 10;
  const p = (d, s) => (cx + s * d * Math.sin(r)).toFixed(1) + ' ' + (cy - s * d * Math.cos(r)).toFixed(1);
  $('pitchIco').innerHTML =
    `<path d="M${cx} 3V45" stroke="#9aa3b2" stroke-width="1.3" stroke-dasharray="3 2.5"/>` +
    [12, 24, 36].map(y => `<path d="M3 ${y}H15M11 ${y - 3}L15 ${y}L11 ${y + 3}" fill="none" stroke="#56a0dc" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`).join('') +
    (t > 0 ? `<path d="M${cx} ${cy - ar}A${ar} ${ar} 0 0 1 ${p(ar, 1)}" fill="none" stroke="#f08a00" stroke-width="1.8"/>` : '') +
    `<path d="M${p(L, 1)}L${p(L, -1)}" stroke="#3457d5" stroke-width="5" stroke-linecap="round"/>`;
}
function showSub() {
  const M = MISSIONS[st.m];
  let s = tgt.stop ? (tgt.stop === 'ground' ? `<span class="warn">${STOP_MSG.ground}</span>` : STOP_MSG[tgt.stop])
    : `1분에 <b>${Math.round(tgt.omega * 60 / (2 * Math.PI))}</b>바퀴 돌아요`;
  if (M.vary === 'h' || M.vary === 'all') s += ` · 날개 높이 바람 <b>${tgt.vh.toFixed(1)} m/s</b>`;
  $('nowSub').innerHTML = s;
}
function changed() {
  tgt = calc(st);
  settleAt = performance.now() + 800; waitRec = true;
  syncControls(); updateTurbine(); showSub(); drawChart();
}
function setMission(i) {
  st.m = i;
  const M = MISSIONS[i];
  if (M.vary !== 'all') Object.assign(st, { wind: M.wind, len: M.len, pitch: M.pitch, h: M.h });
  st.disc = i === 1; $('optDisc').checked = st.disc;
  $('mission').textContent = M.text;
  lastNow = '';
  say(''); renderAns(); changed(); drawTable();
}
$('mis').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMission(+b.dataset.m); });
$('wind').addEventListener('input', e => { st.wind = +e.target.value; changed(); });
$('pitch').addEventListener('input', e => { st.pitch = +e.target.value; changed(); });
$('len').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; st.len = +b.dataset.v; changed(); });
$('hgt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; st.h = +b.dataset.v; changed(); });
$('optDisc').addEventListener('change', e => { st.disc = e.target.checked; updateTurbine(); });

/* ---------- 기록 ---------- */
$('recBtn').addEventListener('click', () => {
  if ($('recBtn').disabled) return;
  const list = recs[st.m];
  const same = list.findIndex(r => r.wind === st.wind && r.len === st.len && r.pitch === st.pitch && r.h === st.h);
  if (same >= 0) { say('이미 잰 조건이에요. 표의 ' + (same + 1) + '번을 보세요.', 'bad'); flashRow(same); return; }
  list.push({ wind: st.wind, len: st.len, pitch: st.pitch, h: st.h, vh: tgt.vh, P: tgt.P });
  drawTable(); drawChart();
  if (tgt.P > 0) say(`<b>${fmtP(tgt.P)} kW</b>를 만들어요. 집 약 ${fmtHomes(tgt.P)}채가 쓰는 만큼이에요.`);
  else say(STOP_MSG[tgt.stop], 'bad');
  const rw = $('recT').closest('.rec-wrap'); rw.scrollTop = rw.scrollHeight;
});
$('clearRec').addEventListener('click', () => { recs[st.m].length = 0; drawChart(); drawTable(); say(''); });

/* ---------- 그래프·기록표 ---------- */
const AX = {
  wind: { max: 10, ticks: [0, 2, 4, 6, 8, 10] },
  len: { max: 40, ticks: [0, 10, 20, 30, 40] },
  pitch: { max: 90, ticks: [0, 15, 30, 45, 60, 75, 90] },
  h: { max: 120, ticks: [0, 20, 40, 60, 80, 100, 120] }
};
function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}
function bestIdx(list) { let b = -1; list.forEach((r, i) => { if (b < 0 || r.P > list[b].P) b = i; }); return b; }
function drawChart() {
  const M = MISSIONS[st.m], key = M.vary === 'all' ? 'wind' : M.vary, ax = AX[key];
  // 칸 너비 그대로 그려 글자 크기를 일정하게
  const CW = clamp(Math.round($('chart').clientWidth) || 360, 280, 720), CH = 150, ml = 42, mr = 16, mt = 18, mb = 22;
  const step = niceStep(MAXP[st.m] / 4), topV = Math.ceil(MAXP[st.m] / step - 1e-9) * step;
  const X = v => ml + v / ax.max * (CW - ml - mr), Y = p => mt + (1 - p / topV) * (CH - mt - mb);
  let s = `<text x="${ml + 6}" y="10" font-size="11" fill="#8b93a3">kW</text>`;
  for (let p = 0; p <= topV + 1e-9; p += step) {
    s += `<path d="M${ml} ${Y(p).toFixed(1)}H${CW - mr}" stroke="#eef1f5"/><text x="${ml - 8}" y="${(Y(p) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#8b93a3">${p.toLocaleString('ko-KR')}</text>`;
  }
  ax.ticks.forEach((v, i) => {
    const u = key === 'pitch' || i === ax.ticks.length - 1 ? UNIT[key].trim() : '';
    s += `<text x="${X(v).toFixed(1)}" y="${CH - 6}" text-anchor="middle" font-size="11" fill="#8b93a3">${v}${u && key !== 'pitch' ? ' ' : ''}${u}</text>`;
  });
  const list = recs[st.m], bi = bestIdx(list);
  if (M.vary !== 'all' && list.length > 1) {
    const pts = list.map(r => [r[key], r.P]).sort((a, b) => a[0] - b[0]);
    s += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="#a9b8ea" stroke-width="2"/>`;
  }
  list.forEach((r, i) => {
    const b = i === bi && r.P > 0;
    s += `<circle cx="${X(r[key]).toFixed(1)}" cy="${Y(r.P).toFixed(1)}" r="${b ? 6 : 4.5}" fill="${b ? '#3457d5' : '#7d93dc'}" stroke="#fff" stroke-width="1.5"/>`;
  });
  // 지금 조건
  const cx = X(st[key]).toFixed(1);
  s += `<path d="M${cx} ${mt}V${Y(0)}" stroke="#1d2433" stroke-width="1" stroke-dasharray="3 3" opacity=".4"/>` +
    `<circle cx="${cx}" cy="${Y(tgt.P).toFixed(1)}" r="6" fill="none" stroke="#e39b00" stroke-width="2.4"/>`;
  $('chart').innerHTML = `<svg viewBox="0 0 ${CW} ${CH}" role="img" aria-label="${LABEL[key]}에 따른 전기 그래프">${s}</svg>`;
}
const COLS = {
  wind: [['바람 세기', r => r.wind + ' m/s']],
  len: [['날개 길이', r => r.len + ' m']],
  pitch: [['날개 각도', r => r.pitch + '°']],
  h: [['탑 높이', r => r.h + ' m'], ['날개 높이 바람', r => r.vh.toFixed(1) + ' m/s']],
  all: [['바람', r => r.wind + ' m/s'], ['날개', r => r.len + ' m'], ['각도', r => r.pitch + '°'], ['높이', r => r.h + ' m']]
};
function drawTable() {
  const M = MISSIONS[st.m], list = recs[st.m], T = $('recT');
  if (!list.length) { T.innerHTML = '<caption>아직 잰 기록이 없어요. 조건을 정하고 <b>기록하기</b>를 눌러 보세요.</caption>'; return; }
  const cols = COLS[M.vary], bi = bestIdx(list), max = list[bi].P || 1;
  T.innerHTML = '<thead><tr><th>#</th>' + cols.map(c => `<th>${c[0]}</th>`).join('') + '<th>만든 전기</th></tr></thead><tbody>' +
    list.map((r, i) => {
      const b = i === bi && r.P > 0;
      return `<tr${b ? ' class="best"' : ''}><td>${i + 1}</td>` + cols.map(c => `<td>${c[1](r)}</td>`).join('') +
        `<td><span class="bar"><i style="width:${(r.P / max * 100).toFixed(1)}%"></i></span>` +
        (r.P > 0 ? fmtP(r.P) + ' kW' : '<span class="mute">안 돌아요</span>') + (b ? ' ⭐' : '') + '</td></tr>';
    }).join('') + '</tbody>';
}
function flashRow(i) {
  const tr = $('recT').querySelectorAll('tbody tr')[i];
  if (tr) { tr.classList.remove('flash'); void tr.offsetWidth; tr.classList.add('flash'); tr.scrollIntoView({ block: 'nearest' }); }
}

/* ---------- 답하기 ---------- */
function say(html, cls) { const m = $('msg'); m.className = 'msg' + (cls ? ' ' + cls : ''); m.innerHTML = html || ''; }
function renderAns() {
  const M = MISSIONS[st.m], a = $('ans');
  a.hidden = M.vary === 'all';
  if (M.q === 'best') a.innerHTML = '<button class="btn" data-c="check">확인하기</button>';
  else if (M.choices) {
    a.innerHTML = '<span class="ans-l">답</span>' + M.choices.map((c, i) =>
      `<button class="btn${solved[st.m] && i === M.ans ? ' right' : ''}" data-c="${i}">${c}</button>`).join('');
  }
}
function solve() {
  solved[st.m] = true; track.done('wind', KEYS[st.m]);
  syncControls(); renderAns();
  say(MISSIONS[st.m].ok, 'ok');
}
function shake(b) { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); }
// 조건 하나가 꼭 2배인 두 기록(작은 쪽이 돌았을 때만)
function findPair(list, key) {
  let zero = null;
  for (const a of list) for (const b of list) {
    if (b[key] !== a[key] * 2) continue;
    if (a.P > 0) return { a, b };
    zero = zero || a;
  }
  return zero ? { zero } : null;
}
$('ans').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const M = MISSIONS[st.m], list = recs[st.m];
  if (b.dataset.c === 'check') { checkBest(); return; }
  const c = +b.dataset.c;
  if (M.q === 'pair') {
    const key = M.vary, u = UNIT[key], pr = findPair(list, key);
    if (!pr || pr.zero) {
      if (list.length < 2) say(`${LABEL[key]}를 바꿔 가며 두 번 이상 재 보세요.`, 'bad');
      else if (pr && pr.zero) say(`${pr.zero[key]}${u}에서는 날개가 돌지 않았어요. 더 센 바람으로 재 보세요.`, 'bad');
      else say(`${LABEL[key]}가 꼭 2배인 두 기록이 필요해요. (예: ${M.ex})`, 'bad');
      return;
    }
    if (c !== M.ans) {
      shake(b);
      say(`${pr.a[key]}${u}일 때 ${fmtP(pr.a.P)} kW, ${pr.b[key]}${u}일 때 ${fmtP(pr.b.P)} kW예요. ${fmtP(pr.b.P)} ÷ ${fmtP(pr.a.P)}, 몇 배일까요?`, 'bad');
      return;
    }
    solve();
    return;
  }
  if (M.q === 'why') {
    if (new Set(list.map(r => r.h)).size < 3) { say('탑 높이를 바꿔 가며 세 번 이상 재 보세요.', 'bad'); return; }
    if (c !== M.ans) { shake(b); say(M.wrong[c], 'bad'); return; }
    solve();
  }
});
function checkBest() {
  const M = MISSIONS[st.m], list = recs[st.m];
  const angs = [...new Set(list.map(r => r.pitch))].sort((a, b) => a - b);
  if (angs.length < 3) { say('각도를 바꿔 가며 세 번 이상 재 보세요.', 'bad'); return; }
  const br = list[bestIdx(list)], best = br.pitch;
  if (!(br.P > 0)) { say('아직 날개가 돈 기록이 없어요. 다른 각도로 재 보세요.', 'bad'); return; }
  const lower = angs.filter(t => t < best).pop(), upper = angs.find(t => t > best);
  const top5 = Math.max(...OPTS.pitch.map(p => calc(Object.assign({}, M, { pitch: p })).P));
  if (br.P < top5 * .99) {
    if (OPT_PITCH > best) say(upper != null ? `${best}°와 ${upper}° 사이도 재 보세요.` : `${best}°보다 큰 각도도 재 보세요.`, 'bad');
    else say(lower != null ? `${lower}°와 ${best}° 사이도 재 보세요.` : `${best}°보다 작은 각도도 재 보세요.`, 'bad');
    return;
  }
  if (upper == null) { say(`${best}°보다 큰 각도도 재 봐야 가장 큰지 알 수 있어요.`, 'bad'); return; }
  if (lower == null) { say(`${best}°보다 작은 각도도 재 봐야 가장 큰지 알 수 있어요.`, 'bad'); return; }
  solve();
}

setMission(0);
resize();
let chartW = 0;
new ResizeObserver(() => { const w = $('chart').clientWidth; if (w && w !== chartW) { chartW = w; drawChart(); } }).observe($('chart'));
