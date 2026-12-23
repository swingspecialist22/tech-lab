/* 기술 실습실 · 태양광 패널 실험
   우리나라(북위 36.5도)의 맑은 날 해 위치를 계산해, 패널의 방향·기울기에 따라 하루 발전량을 잰다. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import * as track from './track/track.js';

/* ---------- 해와 발전량 ---------- */
const D2R = Math.PI / 180, LAT = 36.5 * D2R;
const SEASONS = {
  summer: { n: '여름', dec: 23.44 },
  equinox: { n: '봄·가을', dec: 0 },
  winter: { n: '겨울', dec: -23.44 }
};
const DIRN = { 90: '동', 135: '남동', 180: '남', 225: '남서', 270: '서', 0: '북' };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// 동(e)·북(n)·위(u) 방향 단위 벡터. hr는 해가 가장 높은 때를 12시로 본 시각
function sunVec(season, hr) {
  const d = SEASONS[season].dec * D2R, w = (hr - 12) * 15 * D2R;
  return {
    e: -Math.cos(d) * Math.sin(w),
    n: Math.sin(d) * Math.cos(LAT) - Math.cos(d) * Math.sin(LAT) * Math.cos(w),
    u: Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(w)
  };
}
function dayRange(season) {
  const c = -Math.tan(LAT) * Math.tan(SEASONS[season].dec * D2R);
  const h = Math.acos(clamp(c, -1, 1)) / D2R / 15;
  return [12 - h, 12 + h];
}
function normalOf(tilt, az) {
  const b = tilt * D2R, a = az * D2R;
  return { e: Math.sin(b) * Math.sin(a), n: Math.sin(b) * Math.cos(a), u: Math.cos(b) };
}
const PMAX = 0.7 * 1.12;
// 패널이 받는 햇빛의 세기(0~1). 해가 낮으면 공기층을 길게 지나 약해진다.
function power(season, hr, tilt, az) {
  const s = sunVec(season, hr);
  if (s.u <= 0.002) return 0;
  const n = normalOf(tilt, az);
  const cosI = Math.max(0, n.e * s.e + n.n * s.n + n.u * s.u);
  const dni = Math.pow(0.7, Math.pow(1 / Math.max(s.u, 0.02), 0.678));
  const diffuse = 0.12 * dni * (1 + Math.cos(tilt * D2R)) / 2 * Math.min(1, s.u * 3);
  return (dni * cosI + diffuse) / PMAX;
}
// 1kW 패널이 맑은 날 하루 동안 만드는 전기(kWh)
function daily(season, tilt, az) {
  let sum = 0;
  for (let h = 4; h < 20; h += 0.05) sum += power(season, h + 0.025, tilt, az) * 0.05;
  return sum;
}
// 계절마다 가장 좋은 기울기(OPT)와, 그 값의 99% 이상을 내는 5° 단위 범위(BAND)
const OPT = {}, OPTV = {}, BAND = {};
for (const s of Object.keys(SEASONS)) {
  let best = 0, bt = 0;
  for (let t = 0; t <= 90; t++) { const v = daily(s, t, 180); if (v > best) { best = v; bt = t; } }
  OPT[s] = bt; OPTV[s] = best;
  const ok = [];
  for (let t = 0; t <= 90; t += 5) if (daily(s, t, 180) >= best * .99) ok.push(t);
  BAND[s] = [ok[0], ok[ok.length - 1]];
}

/* ---------- 미션 ---------- */
const MISSIONS = [
  { vary: 'az', season: 'equinox', tilt: 30, az: 90, text: '패널이 어느 쪽을 봐야 하루 동안 전기를 가장 많이 만들까요?' },
  { vary: 'tilt', season: 'equinox', az: 180, tilt: 0, text: '봄·가을에 전기를 가장 많이 만드는 기울기를 찾아보세요.' },
  { vary: 'tilt', season: 'summer', az: 180, tilt: 0, text: '여름에는 몇 도로 기울여야 가장 많이 만들까요?' },
  { vary: 'tilt', season: 'winter', az: 180, tilt: 0, text: '겨울에는 몇 도로 기울여야 가장 많이 만들까요?' },
  { vary: 'all', text: '계절, 방향, 기울기를 마음대로 바꿔 재 보세요.' }
];
const st = { m: 0, season: 'equinox', az: 90, tilt: 30, hour: 12, normal: false };
const recs = MISSIONS.map(() => []);
const KEYS = ['dir', 'spring', 'summer', 'winter'], solved = {}; // KEYS: 선생님께 기록하는 미션 이름(track/acts.js와 같게)
if (track.joined()) { const s = track.solvedOf('solar'); KEYS.forEach((k, i) => { if (s[k]) solved[i] = true; }); }
let measuring = null, playing = false;

/* ---------- 3D 장면 ---------- */
const el = document.getElementById('v3d');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
el.insertBefore(renderer.domElement, el.firstChild);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
const CAM_DIR = new THREE.Vector3(.78, .4, .62).normalize(), FIT_R = 6.6;
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 2.4, 0);
camera.position.copy(controls.target).addScaledVector(CAM_DIR, 24);
controls.enablePan = false;
controls.minDistance = 10; controls.maxDistance = 40;
controls.maxPolarAngle = Math.PI * 0.48;
controls.update();
controls.addEventListener('change', () => requestRender());

const hemi = new THREE.HemisphereLight(0xeaf4ff, 0x9aa49a, 1.25);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
Object.assign(sunLight.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 40 });
scene.add(sunLight, sunLight.target);

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function labelSprite(text, opts = {}) {
  const tex = canvasTex(256, 128, g => {
    if (opts.bg) {
      g.fillStyle = opts.bg; g.beginPath(); g.roundRect(28, 14, 200, 100, 50); g.fill();
    }
    g.fillStyle = opts.color || '#1d2433';
    g.font = '800 ' + (opts.size || 64) + 'px Pretendard, "Malgun Gothic", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 128, 68);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: opts.depthTest !== false, transparent: true }));
  sp.scale.set(opts.scale || 1.3, (opts.scale || 1.3) / 2, 1);
  return sp;
}

// 땅과 방위
const ground = new THREE.Mesh(new THREE.CircleGeometry(6.6, 72), new THREE.MeshLambertMaterial({ color: 0xcfe6b0 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);
const rim = new THREE.Mesh(new THREE.RingGeometry(6.6, 6.8, 72), new THREE.MeshBasicMaterial({ color: 0x9fbf86 }));
rim.rotation.x = -Math.PI / 2; rim.position.y = 0.002;
scene.add(rim);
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
const V = (x, y, z) => new THREE.Vector3(x, y, z);
scene.add(line([V(0, .01, -6.4), V(0, .01, 6.4)], lmat(0x8fae78, 1.5, { dashed: true, dashSize: .3, gapSize: .2 })));
scene.add(line([V(-6.4, .01, 0), V(6.4, .01, 0)], lmat(0x8fae78, 1.5, { dashed: true, dashSize: .3, gapSize: .2 })));
[['북', 0, -6.6], ['남', 0, 6.6], ['동', 6.6, 0], ['서', -6.6, 0]].forEach(([t, x, z]) => {
  const s = labelSprite(t, { bg: '#ffffff', size: 70, scale: 1.7 });
  s.position.set(x, 0.5, z);
  scene.add(s);
});

// 세 좌표: x=동, y=위, z=남
const toW = (v, r = 1) => V(v.e * r, v.u * r, -v.n * r);

// 해
const R = 9;
const sun = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
const halo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: canvasTex(128, 128, g => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,214,90,.9)'); gr.addColorStop(1, 'rgba(255,214,90,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }), transparent: true, depthWrite: false
}));
halo.scale.set(2.6, 2.6, 1);
sun.add(halo);
scene.add(sun);
let pathLine = null, pathDots = null;
const pathMat = lmat(0xf59e0b, 2, { dashed: true, dashSize: .35, gapSize: .22 });
const dotGeo = new THREE.SphereGeometry(.08, 10, 8), dotMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
function drawPath() {
  if (pathLine) { scene.remove(pathLine); pathLine.geometry.dispose(); }
  if (pathDots) { scene.remove(pathDots); }
  const [a, b] = dayRange(st.season), pts = [];
  for (let h = a; h <= b + 1e-6; h += (b - a) / 80) pts.push(toW(sunVec(st.season, h), R));
  pathLine = line(pts, pathMat);
  scene.add(pathLine);
  pathDots = new THREE.Group();
  for (let h = Math.ceil(a); h <= b; h++) {
    const d = new THREE.Mesh(dotGeo, dotMat);
    d.position.copy(toW(sunVec(st.season, h), R));
    pathDots.add(d);
  }
  scene.add(pathDots);
}

// 패널
const POLE_H = 1.5;
const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, POLE_H, 12), new THREE.MeshLambertMaterial({ color: 0x8b95a5 }));
pole.position.y = POLE_H / 2; pole.castShadow = true;
scene.add(pole);
const base = new THREE.Mesh(new THREE.CylinderGeometry(.35, .4, .12, 20), new THREE.MeshLambertMaterial({ color: 0x9aa3b0 }));
base.position.y = .06;
scene.add(base);
const azG = new THREE.Group(); azG.position.y = POLE_H; scene.add(azG);
const tiltG = new THREE.Group(); azG.add(tiltG);
const faceTex = canvasTex(480, 320, g => {
  g.fillStyle = '#cbd5e1'; g.fillRect(0, 0, 480, 320);
  g.fillStyle = '#1e3a8a'; g.fillRect(10, 10, 460, 300);
  g.strokeStyle = '#7fa6e8'; g.lineWidth = 3;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(10 + i * 460 / 6, 10); g.lineTo(10 + i * 460 / 6, 310); g.stroke(); }
  for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(10, 10 + j * 75); g.lineTo(470, 10 + j * 75); g.stroke(); }
});
const faceMat = new THREE.MeshLambertMaterial({ map: faceTex, emissive: 0xffc83d, emissiveIntensity: 0 });
const sideMat = new THREE.MeshLambertMaterial({ color: 0xb8c2cf });
const backMat = new THREE.MeshLambertMaterial({ color: 0x9aa4b2 });
const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, .07, 1.7), [sideMat, sideMat, faceMat, backMat, sideMat, sideMat]);
panel.castShadow = true;
tiltG.add(panel);
const normalArrow = new THREE.ArrowHelper(V(0, 1, 0), V(0, .04, 0), 1.9, 0x2563eb, .32, .2);
normalArrow.visible = false;
tiltG.add(normalArrow);
// 기울기 표시(패널 옆)
const angG = new THREE.Group(); azG.add(angG);
let angArc = null;
const angRef = line([V(1.42, 0, 0), V(1.42, 0, -1.3)], lmat(0x5d6677, 1.6, { dashed: true, dashSize: .12, gapSize: .08 }));
angG.add(angRef);
const angArcMat = lmat(0x3457d5, 2.4);
const angCanvas = document.createElement('canvas');
angCanvas.width = 256; angCanvas.height = 128;
const angTex = new THREE.CanvasTexture(angCanvas);
angTex.colorSpace = THREE.SRGBColorSpace;
const angLabel = new THREE.Sprite(new THREE.SpriteMaterial({ map: angTex, depthTest: false, transparent: true }));
angLabel.scale.set(1.4, .7, 1);
angLabel.renderOrder = 10;
angG.add(angLabel);
let angText = '';
function setAngText(t) {
  if (t === angText) return;
  angText = t;
  const g = angCanvas.getContext('2d');
  g.clearRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.roundRect(48, 22, 160, 88, 44); g.fill();
  g.fillStyle = '#3457d5'; g.font = '800 66px Pretendard, "Malgun Gothic", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 68);
  angTex.needsUpdate = true;
}
// 햇빛
const rayMat = lmat(0xfacc15, 2.6, { opacity: .85 });
const rays = new THREE.Group(); scene.add(rays);

function lmResize(w, h) { lineMats.forEach(m => m.resolution.set(w, h)); }
let rq = 0;
function requestRender() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; renderer.render(scene, camera); }); }
function resize() {
  const w = el.clientWidth, h = el.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  // 하늘 길과 땅이 다 들어오도록 거리 맞추기(방향은 그대로)
  const vf = camera.fov * D2R / 2, hf = Math.atan(Math.tan(vf) * camera.aspect);
  const dist = FIT_R / Math.sin(Math.min(vf, hf));
  const dir = camera.position.clone().sub(controls.target).normalize();
  camera.position.copy(controls.target).addScaledVector(dir, clamp(dist, controls.minDistance, controls.maxDistance));
  controls.update();
  lmResize(w, h);
  requestRender();
}
new ResizeObserver(resize).observe(el);

const SKY = { night: new THREE.Color(0x1f2a44), dawn: new THREE.Color(0xf9d9b0), day: new THREE.Color(0xd6ebfb) };
function updateScene() {
  // 패널 자세
  azG.rotation.y = (180 - st.az) * D2R;
  tiltG.rotation.x = st.tilt * D2R;
  normalArrow.visible = st.normal;
  if (angArc) { angG.remove(angArc); angArc.geometry.dispose(); }
  const pts = [];
  for (let i = 0; i <= 24; i++) { const t = st.tilt * D2R * i / 24; pts.push(V(1.42, .9 * Math.sin(t), -.9 * Math.cos(t))); }
  angArc = line(pts, angArcMat);
  angG.add(angArc);
  const mid = st.tilt * D2R / 2;
  angLabel.position.set(1.75, 1.35 * Math.sin(mid) + .15, -1.35 * Math.cos(mid));
  setAngText(st.tilt + '°');
  angArc.visible = angRef.visible = angLabel.visible = st.tilt > 0;

  // 해
  const s = sunVec(st.season, st.hour);
  const sp = toW(s, R);
  sun.position.copy(sp);
  sun.visible = s.u > -0.02;
  sunLight.position.copy(toW(s, 20));
  sunLight.intensity = 2.2 * clamp(s.u * 4, 0, 1);
  const k = clamp(s.u / .3, 0, 1), kn = clamp((s.u + .1) / .1, 0, 1);
  scene.background = SKY.night.clone().lerp(SKY.dawn, kn).lerp(SKY.day, k);
  hemi.intensity = .35 + .9 * kn;

  // 햇빛 줄기: 패널 위 세 점으로 나란히
  rays.children.forEach(c => c.geometry.dispose());
  rays.clear();
  if (s.u > 0.01) {
    const dir = toW(s).normalize();
    tiltG.updateMatrixWorld(true);
    [[-.8, -.45], [0, 0], [.8, .45]].forEach(([x, z]) => {
      const p = V(x, .05, z).applyMatrix4(tiltG.matrixWorld);
      rays.add(line([p.clone().addScaledVector(dir, 7.5), p], rayMat));
    });
  }
  // 받는 빛만큼 패널이 빛남
  const p = power(st.season, st.hour, st.tilt, st.az);
  faceMat.emissiveIntensity = .5 * p;
  document.getElementById('meter').style.width = Math.round(p * 100) + '%';
  document.getElementById('nowV').textContent = Math.round(p * 100) + '%';
  requestRender();
}

/* ---------- 조작 ---------- */
const $ = id => document.getElementById(id);
const fmtHour = h => {
  const hh = Math.floor(h + 1e-6), mm = Math.round((h - hh) * 60);
  return hh + '시' + (mm ? ' ' + mm + '분' : '');
};
function syncControls() {
  const M = MISSIONS[st.m], lock = k => M.vary !== 'all' && M.vary !== k;
  $('season').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.s === st.season); b.disabled = lock('season') || !!measuring; });
  $('dir').querySelectorAll('button').forEach(b => { b.classList.toggle('on', +b.dataset.a === st.az); b.disabled = lock('az') || !!measuring; });
  $('tilt').value = st.tilt; $('tilt').disabled = lock('tilt') || !!measuring;
  $('tiltV').textContent = st.tilt + '°';
  $('hour').value = st.hour; $('hourV').textContent = fmtHour(st.hour);
  $('measure').disabled = !!measuring;
  $('check').hidden = M.vary === 'all';
  $('check').disabled = !!measuring;
  $('mis').querySelectorAll('button').forEach((b, i) => {
    b.classList.toggle('on', i === st.m);
    b.textContent = b.textContent.replace(/ ✓$/, '') + (solved[i] ? ' ✓' : '');
  });
}
function setMission(i) {
  stopAll();
  st.m = i;
  const M = MISSIONS[i];
  if (M.vary !== 'all') { st.season = M.season; st.az = M.az; st.tilt = M.tilt; }
  st.hour = 12;
  $('mission').textContent = M.text;
  say('');
  drawPath(); syncControls(); updateScene(); drawChart(); drawTable();
}
$('mis').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMission(+b.dataset.m); });
$('season').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  st.season = b.dataset.s; drawPath(); syncControls(); updateScene(); drawChart();
});
$('dir').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  st.az = +b.dataset.a; syncControls(); updateScene(); drawChart();
});
$('tilt').addEventListener('input', e => { st.tilt = +e.target.value; syncControls(); updateScene(); drawChart(); });
$('hour').addEventListener('input', e => { st.hour = +e.target.value; $('hourV').textContent = fmtHour(st.hour); updateScene(); drawChart(); });
$('optNormal').addEventListener('change', e => { st.normal = e.target.checked; updateScene(); });

// 시간 흐르기
let last = 0;
function playLoop(t) {
  if (!playing) return;
  const dt = last ? (t - last) / 1000 : 0; last = t;
  const [a, b] = dayRange(st.season);
  st.hour += dt * 2.2;
  if (st.hour > b + .3 || st.hour < a - .3) st.hour = a - .3;
  st.hour = clamp(st.hour, 4, 20);
  $('hour').value = st.hour; $('hourV').textContent = fmtHour(st.hour);
  updateScene(); drawChart();
  requestAnimationFrame(playLoop);
}
$('play').addEventListener('click', () => {
  if (measuring) return;
  playing = !playing; last = 0;
  $('play').textContent = playing ? '❚❚' : '▶';
  if (playing) requestAnimationFrame(playLoop);
});
function stopAll() {
  playing = false; $('play').textContent = '▶';
  measuring = null;
}

/* ---------- 하루 재 보기 ---------- */
$('measure').addEventListener('click', () => {
  if (measuring) return;
  const list = recs[st.m];
  const same = list.findIndex(r => r.season === st.season && r.az === st.az && r.tilt === st.tilt);
  if (same >= 0) { say('이미 잰 조건이에요. 표의 ' + (same + 1) + '번을 보세요.', 'bad'); flashRow(same); return; }
  playing = false; $('play').textContent = '▶';
  const [a, b] = dayRange(st.season);
  measuring = { a, b, t0: 0, season: st.season, az: st.az, tilt: st.tilt };
  say('');
  syncControls();
  requestAnimationFrame(measureLoop);
});
const MEASURE_MS = 2600;
function measureLoop(t) {
  const M = measuring; if (!M) return;
  if (!M.t0) M.t0 = t;
  const k = clamp((t - M.t0) / MEASURE_MS, 0, 1);
  st.hour = M.a + (M.b - M.a) * k;
  M.upto = st.hour;
  $('hour').value = st.hour; $('hourV').textContent = fmtHour(st.hour);
  updateScene(); drawChart();
  if (k < 1) { requestAnimationFrame(measureLoop); return; }
  const v = daily(M.season, M.tilt, M.az);
  recs[st.m].push({ season: M.season, az: M.az, tilt: M.tilt, v });
  measuring = null;
  st.hour = 12;
  syncControls(); updateScene(); drawChart(); drawTable();
  say('하루 동안 <b>' + v.toFixed(2) + ' kWh</b>를 만들었어요.');
}

$('clearRec').addEventListener('click', () => {
  if (measuring) return;
  recs[st.m].length = 0; drawChart(); drawTable(); say('');
});

/* ---------- 그래프·기록표 ---------- */
function curve(season, tilt, az, upto) {
  const pts = [];
  for (let h = 4; h <= 20 + 1e-6; h += 0.1) { if (upto != null && h > upto) break; pts.push([h, power(season, h, tilt, az)]); }
  return pts;
}
function bestIdx(list) { let b = -1; list.forEach((r, i) => { if (b < 0 || r.v > list[b].v) b = i; }); return b; }
function drawChart() {
  // 칸 너비 그대로 그려 글자 크기를 일정하게
  const CW = clamp(Math.round($('chart').clientWidth) || 600, 280, 720), CH = 170, ml = 38, mr = 12, mt = 12, mb = 24;
  const X = h => ml + (h - 4) / 16 * (CW - ml - mr), Y = v => mt + (1 - v) * (CH - mt - mb);
  let s = '';
  [0, .25, .5, .75, 1].forEach(v => {
    s += `<path d="M${ml} ${Y(v)}H${CW - mr}" stroke="#eef1f5"/><text x="${ml - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#8b93a3">${v * 100}%</text>`;
  });
  [6, 9, 12, 15, 18].forEach(h => { s += `<text x="${X(h)}" y="${CH - 6}" text-anchor="middle" font-size="11" fill="#8b93a3">${h}시</text>`; });
  const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
  const area = pts => pts.length ? path(pts) + `L${X(pts[pts.length - 1][0]).toFixed(1)} ${Y(0)}L${X(pts[0][0]).toFixed(1)} ${Y(0)}Z` : '';
  const list = recs[st.m], bi = bestIdx(list);
  list.forEach((r, i) => {
    if (i === bi) return;
    s += `<path d="${path(curve(r.season, r.tilt, r.az))}" fill="none" stroke="#c5ccd8" stroke-width="1.6"/>`;
  });
  if (bi >= 0) {
    const r = list[bi];
    s += `<path d="${path(curve(r.season, r.tilt, r.az))}" fill="none" stroke="#3457d5" stroke-width="2.2"/>`;
  }
  if (measuring) {
    const pts = curve(measuring.season, measuring.tilt, measuring.az, measuring.upto);
    s += `<path d="${area(pts)}" fill="#f4b400" opacity=".25"/><path d="${path(pts)}" fill="none" stroke="#e39b00" stroke-width="2.6"/>`;
  } else {
    // 지금 조건의 이 시각 값만 점으로
    const p = power(st.season, st.hour, st.tilt, st.az);
    s += `<path d="M${X(st.hour)} ${mt}V${Y(0)}" stroke="#1d2433" stroke-width="1" stroke-dasharray="3 3" opacity=".5"/>` +
      `<circle cx="${X(st.hour)}" cy="${Y(p)}" r="5" fill="#e39b00" stroke="#fff" stroke-width="2"/>`;
  }
  $('chart').innerHTML = `<svg viewBox="0 0 ${CW} ${CH}" role="img" aria-label="시각별 발전 그래프">${s}</svg>`;
}
function drawTable() {
  const list = recs[st.m];
  if (!list.length) { $('rec').innerHTML = '<caption>아직 잰 기록이 없어요. 조건을 정하고 <b>하루 재 보기</b>를 눌러 보세요.</caption>'; return; }
  const bi = bestIdx(list), max = list[bi].v;
  $('rec').innerHTML = '<thead><tr><th>#</th><th>계절</th><th>방향</th><th>기울기</th><th>하루 발전량</th></tr></thead><tbody>' +
    list.map((r, i) => `<tr${i === bi ? ' class="best"' : ''}><td>${i + 1}</td><td>${SEASONS[r.season].n}</td><td>${DIRN[r.az]}</td><td>${r.tilt}°</td>` +
      `<td><span class="bar"><i style="width:${(r.v / max * 100).toFixed(1)}%"></i></span>${r.v.toFixed(2)} kWh${i === bi ? ' ⭐' : ''}</td></tr>`).join('') +
    '</tbody>';
}
function flashRow(i) {
  const tr = $('rec').querySelectorAll('tbody tr')[i];
  if (tr) { tr.classList.remove('flash'); void tr.offsetWidth; tr.classList.add('flash'); }
}

/* ---------- 확인하기 ---------- */
function say(html, cls) { const m = $('msg'); m.className = 'msg' + (cls ? ' ' + cls : ''); m.innerHTML = html || ''; }
$('check').addEventListener('click', () => {
  const M = MISSIONS[st.m], list = recs[st.m];
  if (M.vary === 'az') {
    const dirs = new Set(list.map(r => r.az));
    if (dirs.size < 3) { say('방향을 바꿔 가며 세 번 이상 재 보세요.', 'bad'); return; }
    if (!dirs.has(180)) { say('아직 재 보지 않은 방향도 재 보세요.', 'bad'); return; }
    solved[st.m] = true; track.done('solar', KEYS[st.m]); syncControls();
    say('정답! 남쪽을 볼 때 가장 많이 만들어요. 🎉<br><span class="sub">우리나라에서는 해가 남쪽 하늘을 지나가거든요.</span>', 'ok');
    return;
  }
  const tilts = [...new Set(list.map(r => r.tilt))].sort((a, b) => a - b);
  if (tilts.length < 3) { say('기울기를 바꿔 가며 세 번 이상 재 보세요.', 'bad'); return; }
  const br = list[bestIdx(list)], best = br.tilt, opt = OPT[M.season];
  const lower = tilts.filter(t => t < best).pop(), upper = tilts.find(t => t > best);
  if (br.v < OPTV[M.season] * .99) {
    if (opt > best) say(upper != null ? `${best}°와 ${upper}° 사이도 재 보세요.` : `${best}°보다 더 세워서도 재 보세요.`, 'bad');
    else say(lower != null ? `${lower}°와 ${best}° 사이도 재 보세요.` : `${best}°보다 더 눕혀서도 재 보세요.`, 'bad');
    return;
  }
  if (upper == null && best < 90) { say(`${best}°보다 더 세운 것도 재 봐야 가장 큰지 알 수 있어요.`, 'bad'); return; }
  if (lower == null && best > 0) { say(`${best}°보다 더 눕힌 것도 재 봐야 가장 큰지 알 수 있어요.`, 'bad'); return; }
  solved[st.m] = true; track.done('solar', KEYS[st.m]); syncControls();
  const why = {
    equinox: '1년 내내 그대로 둔다면 이 정도 각도가 알맞아요.',
    summer: '해가 높이 뜨는 여름에는 패널을 눕혀야 햇빛을 정면으로 받아요.',
    winter: '해가 낮게 뜨는 겨울에는 패널을 세워야 햇빛을 정면으로 받아요.'
  }[M.season];
  const [lo, hi] = BAND[M.season];
  say(`정답! ${SEASONS[M.season].n}에는 ${lo}~${hi}°쯤일 때 가장 많이 만들어요. 🎉<br><span class="sub">${why}</span>`, 'ok');
});

setMission(0);
resize();
let chartW = 0;
new ResizeObserver(() => { const w = $('chart').clientWidth; if (w && w !== chartW) { chartW = w; drawChart(); } }).observe($('chart'));
