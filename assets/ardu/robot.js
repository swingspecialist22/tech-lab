/* 기술 실습실 · 라인 트레이서 로봇
   로봇 만들기(센서 달기 · 전선 잇기 · 시험 주행)와 코드로 달리기(미션). 만든 로봇은 전선을 다 이으면 코드 탭에서도 그대로 달려요. */
import { Runner, PWM, CodeError } from './interp.js';
import { W, H, LINE, BOT, MAPS, makeWorld, newBot, step, wheelSpeed, readSensor, drawBot } from './robot-sim.js';
import { MISSIONS, FREE_MAPS, TEST_MAPS, TEST_CODE } from './robot-missions.js';
import * as track from '../track/track.js';
import { DEFAULT_WIRES, TERMS, check, mapOf, codeRows, matchesCode, checklist, svgOf } from './robot-build.js';
import { makeEditor } from './editor.js';

const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = track.box().getItem('robot-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { track.box().setItem('robot-' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } }
};

let tab = store.get('tab', 'build');
if (tab !== 'build' && tab !== 'code') tab = 'build';
let bstep = store.get('bstep', 0);
if (![0, 1, 2].includes(bstep)) bstep = 0;
let mi = store.get('m', 0);
if (!(mi >= 0 && mi < MISSIONS.length)) mi = 0;
const solved = track.joined() ? track.solvedOf('robot') : store.get('solved', {}), best = store.get('best', {});
let freeMap = store.get('map', 'oval');
if (!MAPS[freeMap]) freeMap = 'oval';
let testMap = store.get('tmap', 'oval');
if (!TEST_MAPS.includes(testMap)) testMap = 'oval';
let trials = store.get('trials', []);
if (!Array.isArray(trials)) trials = [];

/* ---------- 내 로봇: 센서 자리와 배선 ---------- */
const STD_GEO = { gap: 26, fwd: 44 };
const even = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v / 2) * 2)) : d);
const build = (() => {
  const b = store.get('build', {}) || {}, used = new Set(), wires = [];
  (Array.isArray(b.wires) ? b.wires : []).forEach(w => {
    if (!Array.isArray(w) || !TERMS[w[0]] || !TERMS[w[1]] || w[0] === w[1] || check(w[0], w[1])) return;
    if (used.has(w[0]) || used.has(w[1])) return;      // 단자 하나에 전선 하나
    used.add(w[0]); used.add(w[1]); wires.push([w[0], w[1]]);
  });
  return { gap: even(b.gap, 10, 100, STD_GEO.gap), fwd: even(b.fwd, 10, 80, STD_GEO.fwd), wires };
})();
const saveBuild = () => store.set('build', build);
const STD_MAP = mapOf(DEFAULT_WIRES);
let myMap = mapOf(build.wires), wiring = STD_MAP, mine = false;
// 만들기 탭에서는 늘 내 로봇, 코드 탭에서는 전선을 다 이었을 때만 내 로봇(아니면 기본 로봇)
function applyBot() {
  myMap = mapOf(build.wires);
  mine = tab === 'build' || myMap.complete;
  const geo = mine ? build : STD_GEO;
  BOT.sy = geo.gap / 2; BOT.sx = geo.fwd;
  wiring = mine ? myMap : STD_MAP;
  showPins();
}
const pn = n => (n == null ? '–' : n + '번');
function showPins() {
  const L = wiring.wheel.L || {}, R = wiring.wheel.R || {};
  $('pL').textContent = pn(wiring.sens.L); $('pR').textContent = pn(wiring.sens.R);
  $('pmL').textContent = `${L.spd ?? '–'}·${L.dir ?? '–'}번`; $('pmR').textContent = `${R.spd ?? '–'}·${R.dir ?? '–'}번`;
  const geo = mine && (build.gap !== STD_GEO.gap || build.fwd !== STD_GEO.fwd) ? `<br>센서 간격 ${build.gap}mm, 바퀴에서 센서까지 ${build.fwd}mm` : '';
  $('wiringTxt').innerHTML = `<b>${mine ? '내 로봇' : '기본 로봇'}</b> 연결: 왼쪽 바퀴 ${pn(L.spd)}(속도)·${pn(L.dir)}(방향), 오른쪽 바퀴 ${pn(R.spd)}(속도)·${pn(R.dir)}(방향), 센서 왼쪽 ${pn(wiring.sens.L)}(A0)·오른쪽 ${pn(wiring.sens.R)}(A1)${geo}`
    + (mine ? '' : '<br>‘로봇 만들기’에서 전선을 다 이으면 내 로봇으로 달려요.');
}

/* ---------- 길판과 로봇 ---------- */
let world = null, bot = null, trail = [], fell = false, simT = performance.now();
const mapKey = () => (tab === 'build' ? testMap : MISSIONS[mi].map || freeMap);
function loadWorld(opt) { world = makeWorld(mapKey(), opt); }
function resetBot() { bot = newBot(world.map.start); trail = []; fell = false; simT = performance.now(); }
// 지금 왼쪽에 보이는 것: 센서 그림, 배선판, 길판
const view = () => (tab === 'code' ? 'trk' : ['sense', 'wire', 'trk'][bstep]);

/* ---------- 핀: 배선을 따라 센서와 모터 드라이버에 이어져요 ---------- */
const pins = Array.from({ length: 20 }, () => ({}));
function resetPins() { pins.forEach(p => Object.assign(p, { mode: 'INPUT', out: 0, duty: null })); }
resetPins();
const pwmOf = n => (n == null ? 0 : pins[n].duty != null ? pins[n].duty * 255 : pins[n].out ? 255 : 0);
const dirOf = n => (pins[n].out ? 1 : -1);
const wheelT = ch => (!ch || ch.spd == null || ch.dir == null ? 0 : wheelSpeed(pwmOf(ch.spd), dirOf(ch.dir)));
function targets() {
  if (fell || !wiring.power) return [0, 0];
  return [wheelT(wiring.wheel.L), wheelT(wiring.wheel.R)];
}
const STEP = 0.002;
function advance() {
  const now = performance.now();
  if (now - simT > 250) simT = now - 250;
  const [tL, tR] = targets();
  while (now - simT >= STEP * 1000) {
    step(bot, fell ? 0 : tL, fell ? 0 : tR, STEP);
    simT += STEP * 1000;
    if (!fell && (bot.x < 26 || bot.x > W - 26 || bot.y < 26 || bot.y > H - 26)) {
      fell = true; bot.vL = bot.vR = 0;
      bot.x = Math.min(W - 26, Math.max(26, bot.x)); bot.y = Math.min(H - 26, Math.max(26, bot.y));
    }
  }
}

/* ---------- 알림 ---------- */
const notes = new Map();
const note = (k, t) => { if (!notes.has(k)) notes.set(k, t); };
let warnHidden = '';
function warnText() {
  if (fell) return (world.pts ? '로봇이 선을 놓쳐 길판 끝에 닿았어요.' : '로봇이 길판 끝에 닿아 멈췄어요.') + ' ‘처음 자리로’를 누르세요.';
  if (lostT > 1.2) return '로봇이 선을 놓쳤어요. 센서에 선이 걸렸을 때 어느 쪽으로 돌아야 할지 살펴보세요.';
  return [...notes.values()].pop() || '';
}
function showWarn() {
  // 시험 주행은 끝나면 결과 글이 까닭을 말해 주니, 빨간 알림은 달리는 동안만
  const w = view() === 'trk' && (running || (fell && tab === 'code')) ? warnText() : '', el = $('warn');
  if (w !== el.dataset.w) {
    el.dataset.w = w; el.textContent = '';
    if (w) {
      const t = document.createElement('span'), x = document.createElement('b');
      t.textContent = '⚠️ ' + w; x.className = 'x'; x.textContent = '✕';
      el.append(t, x);
    }
  }
  el.classList.toggle('off', !w || w === warnHidden);
}
$('warn').addEventListener('click', () => { warnHidden = $('warn').dataset.w || ''; showWarn(); });

/* ---------- 코드가 부르는 하드웨어 ---------- */
const PNAME = n => (n < 14 ? n + '번' : 'A' + (n - 14));
const roleOf = n => wiring.role[n];        // SL, SR(센서) / EA, EB(속도) / IA, IB(방향)
const sensWhere = () => (wiring.sens.L == null && wiring.sens.R == null ? '센서가 아두이노에 이어져 있지 않아요.' : `센서는 ${pn(wiring.sens.L)}(왼쪽)과 ${pn(wiring.sens.R)}(오른쪽)이에요.`);
let serial = '', serialDirty = true;
const hw = {
  pinMode(n, m) {
    if (!['INPUT', 'OUTPUT', 'INPUT_PULLUP'].includes(m)) throw new CodeError(null, 'pinMode에는 INPUT, OUTPUT, INPUT_PULLUP 중 하나를 써요.');
    pins[n].mode = m;
  },
  dwrite(n, v) {
    advance();
    const p = pins[n], r = roleOf(n);
    if (p.mode !== 'OUTPUT' && (n === 13 || (r && r[0] !== 'S'))) note('pm' + n, `${PNAME(n)} 핀에 pinMode(${n}, OUTPUT)을 빠뜨린 것 같아요.`);
    p.out = v; p.duty = null;
  },
  dread(n) {
    advance();
    if (n === wiring.sens.L) return readSensor(world, bot, 0).d;
    if (n === wiring.sens.R) return readSensor(world, bot, 1).d;
    if (pins[n].mode === 'OUTPUT') return pins[n].out;
    note('nc' + n, `${PNAME(n)} 핀에는 센서가 이어져 있지 않아요. ${sensWhere()}`);
    return 0;
  },
  aread(n) {
    advance();
    if (n === 14 || n === 15) return readSensor(world, bot, n - 14).a;
    note('na' + n, `${PNAME(n)} 핀에는 아무것도 이어져 있지 않아요. 센서는 A0(왼쪽)과 A1(오른쪽)이에요.`);
    return Math.floor(Math.random() * 40);
  },
  awrite(n, v) {
    advance();
    const p = pins[n], r = roleOf(n);
    p.mode = 'OUTPUT';
    if (r === 'IA' || r === 'IB') note('dir' + n, `${PNAME(n)} 핀은 방향 핀이에요. digitalWrite로 HIGH(앞)나 LOW(뒤)를 정하고, 속도는 속도 핀에 analogWrite로 정해요.`);
    else if (!PWM.includes(n)) note('pwm' + n, `${PNAME(n)} 핀은 analogWrite를 쓸 수 없어요. ~ 표시가 있는 핀(3, 5, 6, 9, 10, 11)을 쓰세요.`);
    if (PWM.includes(n)) p.duty = v / 255;
    else { p.duty = null; p.out = v >= 128 ? 1 : 0; }
  },
  tone() { note('tone', '이 로봇에는 부저가 없어요.'); },
  noTone() {},
  servo() { note('servo', '이 로봇에는 서보 모터가 없어요.'); },
  print(t) {
    serial += t;
    if (serial.length > 6000) serial = serial.slice(-4000);
    serialDirty = true;
  }
};

/* ---------- 코드 칸 ---------- */
const editor = makeEditor({ code: $('code'), gutter: $('gutter'), err: $('err'), onSave: v => store.set('code-' + MISSIONS[mi].key, v) });
$('resetCode').addEventListener('click', () => {
  const M = MISSIONS[mi];
  if (editor.value !== M.code && !confirm('처음 코드로 되돌릴까요? 지금 코드는 지워져요.')) return;
  editor.set(M.code); editor.save(); editor.showErr(null);
});

/* ---------- 실행 ---------- */
const runner = new Runner(hw);
let running = false, runGen = 0, checker = null, testing = null, t0 = 0, tEnd = 0, still = 0, lostT = 0, pose0 = null, lastHint = '';
function syncRunUi() {
  $('run').textContent = running ? '↻ 다시 실행' : '▶ 실행';
  $('stop').disabled = !running;
  $('trun').textContent = running ? '↻ 다시 달리기' : '▶ 시험 주행';
  $('tstop').disabled = !running;
  document.querySelector('.work.ardu').classList.toggle('running', running);
  $('drag').hidden = running;
}
// 아래 글상자와 함께, 그림 위에도 띄워요(성공은 초록, 도움말은 💡)
function say(html, cls) {
  const m = tab === 'build' ? $('bmsg') : $('msg'), g = $('goal');
  m.className = 'msg' + (cls ? ' ' + cls : ''); m.innerHTML = html || '';
  g.className = 'goal-msg' + (cls ? ' ' + cls : '') + (html ? '' : ' off');
  g.innerHTML = html ? (cls === 'ok' ? html : '💡 ' + html) : '';
}
$('goal').addEventListener('click', () => $('goal').classList.add('off'));
function clearRun() {
  notes.clear(); warnHidden = ''; lastHint = '';
  serial = ''; serialDirty = true;
  editor.showErr(null); say('');
}
function begin(chk) {
  pose0 = { x: bot.x, y: bot.y };
  running = true; syncRunUi();
  checker = chk;
  t0 = performance.now(); still = 0; lostT = 0;
}
async function run() {
  halt();
  const gen = ++runGen, M = MISSIONS[mi];
  clearRun();
  if (M.map === 'stop') loadWorld({ bandX: 430 + Math.round(Math.random() * 290) });
  if (M.map || fell) resetBot(); else { trail = []; simT = performance.now(); }
  begin(M.check ? M.check(world) : null);
  try { await runner.start(editor.value); } catch (e) { if (gen === runGen) editor.showErr(e instanceof CodeError ? e : new CodeError(null, String(e && e.message || e))); }
  if (gen === runGen) halt();
}
function halt() {
  if (running) tEnd = performance.now();
  runner.stop(); runGen++;
  running = false; checker = null; testing = null; lostT = 0;
  resetPins(); syncRunUi();
}
$('run').addEventListener('click', run);
$('stop').addEventListener('click', halt);
$('clearSerial').addEventListener('click', () => { serial = ''; serialDirty = true; });
$('home').addEventListener('click', () => { halt(); resetBot(); });
$('rotL').addEventListener('click', () => { if (!running) { bot.a -= Math.PI / 12; trail = []; } });
$('rotR').addEventListener('click', () => { if (!running) { bot.a += Math.PI / 12; trail = []; } });

/* ---------- 시험 주행: 길을 8조각으로 나눠 차례로 지나면 완주 ---------- */
async function runTest() {
  halt();
  const gen = ++runGen;
  clearRun();
  resetBot();
  if (!wiring.power) note('pow', '배터리가 이어져 있지 않아 모터가 돌지 않아요.');
  else if (!wiring.wheel.L || !wiring.wheel.R) note('mot', `${!wiring.wheel.L ? '왼쪽' : '오른쪽'} 모터가 모터 드라이버에 이어져 있지 않아요.`);
  begin(null);
  testing = { cps: [1, 2, 3, 4, 5, 6, 7, 8].map(i => world.at(i / 8)), i: 0, lastT: 0, off: 0, ot: 0 };
  try { await runner.start(TEST_CODE); } catch (e) { if (gen === runGen) say(String(e && e.message || e)); }
  if (gen === runGen) halt();
}
function watchTest(t, dt) {
  const T = testing;
  T.off += world.lineDist(bot.x, bot.y) * dt; T.ot += dt;
  while (T.i < T.cps.length && Math.hypot(bot.x - T.cps[T.i].x, bot.y - T.cps[T.i].y) < 55) { T.i++; T.lastT = t; }
  if (T.i >= T.cps.length) endTest(true, t);
  else if (fell) endTest(false, t, '로봇이 선을 놓쳐 길판 끝에 닿았어요.', '선 놓침');
  else if (lostT > 1.5) endTest(false, t, '로봇이 선을 놓쳤어요.', '선 놓침');
  else if (t > 3 && Math.hypot(bot.x - pose0.x, bot.y - pose0.y) < 12) {
    const spun = Math.abs(bot.dL) + Math.abs(bot.dR) > 60;     // 바퀴는 굴렀는데 제자리: 맴돌기
    endTest(false, t, spun ? '로봇이 제자리에서 맴돌아요.' : '로봇이 움직이지 않아요.', spun ? '맴돎' : '안 움직임');
  }
  else if (t - T.lastT > 7) endTest(false, t, '로봇이 앞으로 나아가지 못해요.', '못 나아감');
}
function diagnose() {
  const m = myMap;
  if (!m.power) return '배터리를 모터 드라이버의 +, −에 이어야 모터가 돌아요.';
  const miss = [['L', '왼쪽'], ['R', '오른쪽']].filter(([k]) => !m.wheel[k]).map(x => x[1]);
  if (miss.length) return `${miss.join('·')} 모터를 모터 드라이버에 이어 주세요.`;
  const bad = codeRows(m).find(r => r.got !== r.want);
  if (bad) return bad.got == null ? `${bad.name} 핀이 아직 이어지지 않았어요.` : `코드는 ${bad.name} 핀을 ${bad.want}번으로 쓰는데, 배선은 ${bad.got}번이에요.`;
  if (build.gap <= LINE) return `센서 간격이 선 굵기(${LINE}mm)보다 좁아, 두 센서가 함께 선 위에 올라가요.`;
  if (build.fwd >= 60) return '센서가 바퀴에서 멀면, 조금만 돌아도 센서가 크게 움직여요.';
  return '센서 간격이나 위치를 바꿔 다시 달려 보세요.';
}
function endTest(ok, t, why, short) {
  const T = testing, off = Math.round(T.ot ? T.off / T.ot : 0);
  halt();
  const wired = myMap.power && myMap.complete && matchesCode(myMap);
  trials.unshift({ map: testMap, gap: build.gap, fwd: build.fwd, ok, t: Math.round(t * 10) / 10, off, why: ok ? '' : wired ? short : '배선 확인' });
  if (trials.length > 8) trials.length = 8;
  store.set('trials', trials);
  renderTrials();
  if (ok) say(`완주! ${t.toFixed(1)}초 · 선에서 평균 ${off}mm 벗어났어요. 🎉<br><span class="sub">센서 자리를 바꿔 다시 달려 보고 기록을 견줘 보세요.</span>`, 'ok');
  else say(`${why} ${diagnose()}`);
}
$('trun').addEventListener('click', runTest);
$('tstop').addEventListener('click', halt);
function renderTrials() {
  $('trials').innerHTML = trials.length ? `<table class="ptab"><thead><tr><th>길</th><th>간격</th><th>바퀴~센서</th><th>결과</th></tr></thead><tbody>${
    trials.map(r => `<tr class="${r.ok ? 'ok' : 'bad'}"><td>${MAPS[r.map] ? MAPS[r.map].name : ''}</td><td>${r.gap}mm</td><td>${r.fwd}mm</td><td>${r.ok ? `✓ ${r.t}초 · ${r.off}mm` : '✗ ' + r.why}</td></tr>`).join('')
  }</tbody></table><div class="row tr-foot"><span class="hint">완주: 걸린 시간 · 선에서 벗어난 평균 거리</span><span class="spacer"></span><button class="btn sm" id="clearTrials">기록 지우기</button></div>` : '';
}
$('trials').addEventListener('click', e => { if (e.target.id === 'clearTrials') { trials = []; store.set('trials', trials); renderTrials(); } });
function renderTestInfo() {
  const wired = myMap.complete && matchesCode(myMap);
  $('testInfo').innerHTML = `내 로봇: 센서 간격 <b>${build.gap}mm</b>, 바퀴에서 센서까지 <b>${build.fwd}mm</b>, 배선 ${wired ? '<b class="okc">✓</b>' : myMap.complete ? '<b class="badc">코드와 다른 핀이 있어요</b>' : '<b class="badc">덜 이었어요</b>'}`;
}

/* ---------- ① 센서 달기 ---------- */
const sc = $('senseCv'), sg = sc.getContext('2d');
const SV = { w: 230, h: 143.75, ox: 84, oy: 70 };   // 그림 단위(mm), 바퀴 축 가운데 자리
let senseDirty = true, sdrag = false;
function fitCv(c) {
  const w = c.clientWidth, dpr = window.devicePixelRatio || 1;
  if (!w) return false;
  const W2 = Math.round(w * dpr), H2 = Math.round(w * 5 / 8 * dpr);
  if (c.width !== W2 || c.height !== H2) { c.width = W2; c.height = H2; }
  return true;
}
new ResizeObserver(() => { senseDirty = true; }).observe(sc);
function arrowLine(g, x0, y0, x1, y1) {
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  [[x0, y0, a + Math.PI], [x1, y1, a]].forEach(([x, y, b]) => {
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5 * Math.cos(b - .45), y - 5 * Math.sin(b - .45));
    g.moveTo(x, y); g.lineTo(x - 5 * Math.cos(b + .45), y - 5 * Math.sin(b + .45)); g.stroke();
  });
}
function drawSense() {
  if (!fitCv(sc)) return;
  senseDirty = false;
  const k = sc.width / SV.w;
  sg.setTransform(1, 0, 0, 1, 0, 0); sg.fillStyle = '#fff'; sg.fillRect(0, 0, sc.width, sc.height);
  sg.setTransform(k, 0, 0, k, 0, 0);
  sg.strokeStyle = '#eef1f5'; sg.lineWidth = .6; sg.beginPath();
  for (let x = 10; x < SV.w; x += 10) { sg.moveTo(x, 0); sg.lineTo(x, SV.h); }
  for (let y = SV.oy % 10; y < SV.h; y += 10) { sg.moveTo(0, y); sg.lineTo(SV.w, y); }
  sg.stroke();
  sg.fillStyle = '#16181c'; sg.fillRect(0, SV.oy - LINE / 2, SV.w, LINE);
  const on = BOT.sy <= LINE / 2;     // 센서가 검은 선 위에 있나요?
  drawBot(sg, { x: SV.ox, y: SV.oy, a: 0, dL: 0, dR: 0 }, { sens: [on, on] });
  // 치수: 센서 간격
  const sx = SV.ox + BOT.sx, hy = Math.max(24, BOT.sy + 11);
  sg.strokeStyle = '#dc2626'; sg.fillStyle = '#dc2626'; sg.lineWidth = 1.2;
  const dx = Math.max(sx, SV.ox + 52) + 14;      // 몸체 밖에 표시
  sg.beginPath(); sg.moveTo(sx + 5, SV.oy - BOT.sy); sg.lineTo(dx + 4, SV.oy - BOT.sy); sg.moveTo(sx + 5, SV.oy + BOT.sy); sg.lineTo(dx + 4, SV.oy + BOT.sy); sg.stroke();
  if (BOT.sy > 6) arrowLine(sg, dx, SV.oy - BOT.sy, dx, SV.oy + BOT.sy);
  sg.font = '700 8px Pretendard, sans-serif'; sg.textBaseline = 'middle';
  const gl = `간격 ${build.gap}mm`;
  if (dx + 7 + sg.measureText(gl).width < SV.w - 2) { sg.textAlign = 'left'; sg.fillText(gl, dx + 7, SV.oy); }
  else { sg.textAlign = 'center'; sg.fillText(gl, sx, Math.max(6, SV.oy - hy - 7)); }
  // 치수: 바퀴 축에서 센서까지
  const ay = Math.min(SV.oy + Math.max(hy, 39) + 9, SV.h - 13);
  sg.strokeStyle = '#2563eb'; sg.fillStyle = '#2563eb';
  sg.setLineDash([3, 3]); sg.beginPath(); sg.moveTo(SV.ox, SV.oy - 46); sg.lineTo(SV.ox, ay + 4); sg.moveTo(sx, SV.oy + hy); sg.lineTo(sx, ay + 4); sg.stroke(); sg.setLineDash([]);
  arrowLine(sg, SV.ox, ay, sx, ay);
  sg.textAlign = 'center'; sg.fillText(`${build.fwd}mm`, (SV.ox + sx) / 2, ay + 9);
  sg.textAlign = 'right'; sg.fillText('바퀴 축', SV.ox - 4, SV.oy - 46);
  sg.fillStyle = '#9aa3b2'; sg.textAlign = 'left'; sg.fillText(`선 ${LINE}mm`, 4, SV.oy - LINE / 2 - 6);
}
function senseUi() {
  $('vGap').value = build.gap; $('vFwd').value = build.fwd;
  $('tGap').textContent = build.gap + 'mm'; $('tFwd').textContent = build.fwd + 'mm';
  const g = build.gap, f = build.fwd;
  $('hGap').textContent = g <= LINE ? `선(${LINE}mm)보다 좁아요. 두 센서가 함께 선 위에 올라가요.` : g <= 40 ? '선을 사이에 두고 양옆에 있어요.' : '넓어요. 선에서 멀리 벗어나야 알아채요.';
  $('hFwd').textContent = f < 26 ? '바퀴 가까이 있어요. 길을 늦게 보고, 돌아도 센서가 조금만 움직여요.' : f <= 50 ? '바퀴보다 조금 앞에서 길을 봐요.' : '바퀴에서 멀어요. 길을 미리 보지만, 조금만 돌아도 센서가 크게 움직여요.';
  senseDirty = true;
}
function setGeo(gap, fwd) {
  build.gap = even(gap, 10, 100, build.gap); build.fwd = even(fwd, 10, 80, build.fwd);
  applyBot(); senseUi(); renderTestInfo();
}
$('vGap').addEventListener('input', () => setGeo(+$('vGap').value, build.fwd));
$('vFwd').addEventListener('input', () => setGeo(build.gap, +$('vFwd').value));
['vGap', 'vFwd'].forEach(id => $(id).addEventListener('change', saveBuild));
$('resetSense').addEventListener('click', () => { setGeo(STD_GEO.gap, STD_GEO.fwd); saveBuild(); });
$('toWire').addEventListener('click', () => setStep(1));
// 그림의 센서를 끌어 옮기기
const toSense = e => { const r = sc.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * SV.w, y: (e.clientY - r.top) / r.height * SV.h }; };
const onSensor = p => Math.abs(p.x - SV.ox - BOT.sx) <= 14 && Math.abs(Math.abs(p.y - SV.oy) - BOT.sy) <= 14;
sc.addEventListener('pointerdown', e => {
  if (!onSensor(toSense(e))) return;
  sdrag = true;
  try { sc.setPointerCapture(e.pointerId); } catch (er) { /* 합성 이벤트 */ }
  e.preventDefault();
});
sc.addEventListener('pointermove', e => {
  const p = toSense(e);
  if (!sdrag) { if (e.pointerType === 'mouse') sc.style.cursor = onSensor(p) ? 'grab' : ''; return; }
  setGeo(Math.abs(p.y - SV.oy) * 2, p.x - SV.ox);
});
['pointerup', 'pointercancel'].forEach(t => sc.addEventListener(t, () => { if (sdrag) { sdrag = false; saveBuild(); } }));
sc.addEventListener('touchstart', e => { if (sdrag) e.preventDefault(); }, { passive: false });

/* ---------- ② 전선 잇기 ---------- */
let pending = null;
function renderWires() {
  $('wireSvg').innerHTML = svgOf(build.wires, pending);
  $('clist').innerHTML = checklist(build.wires).map(([t, n, all]) => `<div class="${n === all ? 'done' : ''}"><i>${n === all ? '✓' : n + '/' + all}</i>${t}</div>`).join('');
  $('ptab').innerHTML = codeRows(myMap).map(r => {
    const st = r.got == null ? '' : r.got === r.want ? 'ok' : 'bad';
    return `<tr class="${st}"><td>${r.name}</td><td>${r.want}번</td><td>${r.got == null ? '–' : r.got + '번'}</td><td>${st === 'ok' ? '✓' : st === 'bad' ? '✗' : ''}</td></tr>`;
  }).join('');
}
const usedT = id => build.wires.some(w => w.includes(id));
// 배선판 메시지는 오른쪽 글상자에(그림 위에 띄우면 위쪽 센서 단자를 가려요)
function wmsg(html, cls) { const m = $('wmsg'); m.className = 'wmsg' + (cls ? ' ' + cls : ''); m.innerHTML = html || ''; }
let flashT = 0;
function flash(ids) {
  clearTimeout(flashT);
  ids.forEach(id => { const el = $('wireSvg').querySelector(`[data-t="${id}"]`); if (el) el.classList.add('bad'); });
  flashT = setTimeout(() => $('wireSvg').querySelectorAll('.term.bad').forEach(el => el.classList.remove('bad')), 1500);
}
function wireStatus() {
  if (!myMap.complete) wmsg('');
  else if (matchesCode(myMap)) wmsg('배선 완성! 이제 시험 주행으로 달려 봐요. 🎉', 'ok');
  else wmsg('전선을 다 이었어요. 그런데 코드가 쓰는 핀과 다른 곳(✗)이 있어요.', 'bad');
}
function tapTerm(id) {
  if (pending === id) { pending = null; renderWires(); wireStatus(); return; }
  if (usedT(id)) { renderWires(); flash([id]); wmsg('이 단자에는 이미 전선이 있어요. 전선을 눌러 빼고 다시 이어요.', 'bad'); return; }
  if (!pending) { pending = id; renderWires(); wmsg('이을 단자를 하나 더 누르세요.'); return; }
  const why = check(pending, id), a = pending;
  pending = null;
  if (why) { renderWires(); flash([a, id]); wmsg('⚠️ ' + why, 'bad'); return; }
  build.wires.push([a, id]);
  wiresChanged();
}
function wiresChanged() {
  saveBuild(); applyBot(); renderWires(); renderTestInfo(); wireStatus();
}
$('wireSvg').addEventListener('click', e => {
  const t = e.target.closest('.term'), wg = e.target.closest('.wg');
  if (t) tapTerm(t.dataset.t);
  else if (wg) { build.wires.splice(+wg.dataset.w, 1); pending = null; wiresChanged(); }
  else if (pending) { pending = null; renderWires(); wireStatus(); }
});
$('clearWires').addEventListener('click', () => {
  if (build.wires.length && !confirm('전선을 모두 뺄까요?')) return;
  build.wires = []; pending = null; wiresChanged();
});
$('autoWires').addEventListener('click', () => {
  if (build.wires.length && !confirm('지금 배선을 지우고 정답 배선으로 바꿀까요?')) return;
  build.wires = DEFAULT_WIRES.map(w => w.slice()); pending = null; wiresChanged();
});
$('toTest').addEventListener('click', () => setStep(2));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && pending) { pending = null; renderWires(); wireStatus(); } });

/* ---------- 길판 그리기 ---------- */
const cv = $('trk'), g = cv.getContext('2d');
function fit() {
  const w = cv.clientWidth, dpr = window.devicePixelRatio || 1;
  if (!w) return;
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * H / W * dpr);
}
new ResizeObserver(fit).observe(cv);
function draw(sens) {
  if (!cv.width) fit();
  const k = cv.width / W;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(world.canvas, 0, 0, cv.width, cv.height);
  g.setTransform(k, 0, 0, k, 0, 0);
  if (trail.length > 1) {
    g.strokeStyle = 'rgba(47,127,214,.55)'; g.lineWidth = 3; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); trail.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
  }
  const p13 = pins[13];
  drawBot(g, bot, { sens: sens.map(s => s.d), led13: p13.mode === 'OUTPUT' && (p13.duty != null ? p13.duty > 0 : p13.out) });
}

// 멈춘 동안 로봇 끌어 옮기기
let drag = null;
const toWorld = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
cv.addEventListener('pointerdown', e => {
  if (running) return;
  const p = toWorld(e);
  if (Math.hypot(p.x - bot.x, p.y - bot.y) > 55) return;
  drag = { dx: bot.x - p.x, dy: bot.y - p.y };
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* 합성 이벤트 */ }
  e.preventDefault();
});
cv.addEventListener('touchstart', e => { if (drag) e.preventDefault(); }, { passive: false });
cv.addEventListener('pointermove', e => {
  if (!drag) { if (!running && e.pointerType === 'mouse') { const p = toWorld(e); cv.style.cursor = Math.hypot(p.x - bot.x, p.y - bot.y) <= 55 ? 'grab' : ''; } return; }
  const p = toWorld(e);
  bot.x = Math.min(W - 30, Math.max(30, p.x + drag.dx)); bot.y = Math.min(H - 30, Math.max(30, p.y + drag.dy));
  bot.vL = bot.vR = 0; trail = []; fell = false;
});
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { drag = null; }));

/* ---------- 계기판 ---------- */
const last = {};
const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function dash(sens) {
  sens.forEach((s, i) => {
    const k = i ? 'R' : 'L';
    $('d' + k).classList.toggle('on', !!s.d);
    put('v' + k, s.d ? '1 검은색' : '0 흰색');
    put('a' + k, `A${i} = ${s.a}`);
  });
  [[bot.vL, wiring.wheel.L, 'L'], [bot.vR, wiring.wheel.R, 'R']].forEach(([v, ch, k]) => {
    const f = Math.min(1, Math.abs(v) / 220), bar = $('m' + k);
    bar.style.width = (f * 50).toFixed(1) + '%';
    bar.style.left = v >= 0 ? '50%' : (50 - f * 50).toFixed(1) + '%';
    bar.classList.toggle('back', v < 0);
    const pw = ch && wiring.power ? Math.round(pwmOf(ch.spd)) : 0;
    put('w' + k, pw === 0 || !running ? '멈춤' : (ch.dir != null && dirOf(ch.dir) > 0 ? '앞 ' : '뒤 ') + pw);
  });
  const t = ((running ? performance.now() : tEnd || t0) - t0) / 1000;
  put('clock', t0 ? `⏱ ${t.toFixed(1)}초` : '⏱ 0.0초');
}

/* ---------- 매 화면 ---------- */
let prevT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.25, (now - prevT) / 1000); prevT = now;
  const v = view();
  showWarn();
  if (v === 'sense') { if (senseDirty) drawSense(); return; }
  if (v === 'wire') return;
  advance();
  const sens = [readSensor(world, bot, 0), readSensor(world, bot, 1)];
  const lp = trail[trail.length - 1];
  if (!lp || Math.hypot(lp.x - bot.x, lp.y - bot.y) > 3) { trail.push({ x: bot.x, y: bot.y }); if (trail.length > 1500) trail.shift(); }
  still = Math.abs(bot.vL) < 3 && Math.abs(bot.vR) < 3 ? still + dt : 0;
  if (running && world.pts && !fell && (testing || checker || (tab === 'code' && !MISSIONS[mi].check))) {
    const d = world.lineDist((sens[0].x + sens[1].x) / 2, (sens[0].y + sens[1].y) / 2);
    lostT = d > 70 ? lostT + dt : d < 45 ? 0 : lostT;
  }
  draw(sens);
  dash(sens);
  if (serialDirty) { serialDirty = false; const el = $('serial'); el.textContent = serial; el.scrollTop = el.scrollHeight; }
  if (running && testing) watchTest((now - t0) / 1000, dt);
  else if (running && checker) {
    const s = { t: (now - t0) / 1000, x: bot.x, y: bot.y, a: bot.a, still, moved: Math.hypot(bot.x - pose0.x, bot.y - pose0.y), sens };
    const r = checker(s);
    if (r && r.ok) {
      checker = null;
      const M = MISSIONS[mi];
      solved[M.key] = true; if (!track.joined()) store.set('solved', solved);
      track.done('robot', M.key); // 수업에 들어와 있으면 선생님께 기록
      let extra = '';
      if (M.timed) {
        const b = best[M.key];
        if (!b || s.t < b) { best[M.key] = s.t; store.set('best', best); }
        extra = `<br><span class="sub">기록 ${s.t.toFixed(1)}초 · 최고 기록 ${best[M.key].toFixed(1)}초</span>`;
        showBest();
      }
      halt();                // 성공하면 멈춰요(시계도 멈추고, 길판 끝으로 달려가지 않게)
      renderMis(); say(M.ok + extra, 'ok');
    } else if (r && r.hint && r.hint !== lastHint) { lastHint = r.hint; say(r.hint); }
    else if (!r && MISSIONS[mi].lost && (fell || lostT > 1.2) && lastHint !== MISSIONS[mi].lost) { lastHint = MISSIONS[mi].lost; say(lastHint); }
  }
}

/* ---------- 탭, 단계, 미션 ---------- */
function layout() {
  const v = view(), b = tab === 'build';
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === tab));
  document.querySelectorAll('#bsteps button').forEach(x => x.classList.toggle('on', +x.dataset.s === bstep));
  $('bsteps').hidden = !b; $('mis').hidden = b;
  $('trk').hidden = v !== 'trk'; $('senseCv').hidden = v !== 'sense';
  $('wireSvg').toggleAttribute('hidden', v !== 'wire');     // svg에는 .hidden이 없어요
  $('trkBar').hidden = $('rdash').hidden = v !== 'trk';
  $('bSense').hidden = !(b && bstep === 0); $('bWire').hidden = !(b && bstep === 1); $('bTest').hidden = !(b && bstep === 2);
  $('codeSide').hidden = b;
  $('best').hidden = b;
  renderMaps();
}
function setTab(t) {
  halt();
  if (tab === 'code' && t !== 'code') editor.save();
  tab = t; store.set('tab', t);
  pending = null;
  applyBot(); loadWorld(); resetBot();
  notes.clear(); t0 = 0; tEnd = 0; say('');
  layout(); renderWires(); wireStatus(); senseUi(); renderTestInfo();
}
function setStep(s) {
  halt();
  bstep = s; store.set('bstep', s);
  pending = null;
  notes.clear(); t0 = 0; tEnd = 0; say('');
  if (s === 2) resetBot();
  layout(); renderWires(); wireStatus(); senseUi(); renderTestInfo();
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.t !== tab) setTab(b.dataset.t); });
$('bsteps').addEventListener('click', e => { const b = e.target.closest('button'); if (b && +b.dataset.s !== bstep) setStep(+b.dataset.s); });

function renderMis() {
  $('mis').innerHTML = MISSIONS.map((M, i) => `<button class="${i === mi ? 'on' : ''}" data-i="${i}">${M.name}${solved[M.key] ? ' ✓' : ''}</button>`).join('');
}
$('mis').addEventListener('click', e => { const b = e.target.closest('button'); if (b && +b.dataset.i !== mi) setMission(+b.dataset.i); });
function renderMaps() {
  const b = tab === 'build';
  const list = b ? (bstep === 2 ? TEST_MAPS : null) : (!MISSIONS[mi].map ? FREE_MAPS : null), cur = b ? testMap : freeMap;
  $('maps').hidden = !list;
  if (list) $('maps').innerHTML = '<span class="pal-l">길</span>' + list.map(k => `<button class="chip${k === cur ? ' on' : ''}" data-k="${k}">${MAPS[k].name}</button>`).join('');
}
$('maps').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const k = b.dataset.k;
  if (tab === 'build') { if (k === testMap) return; testMap = k; store.set('tmap', k); }
  else { if (k === freeMap) return; freeMap = k; store.set('map', k); }
  halt(); say(''); loadWorld(); resetBot(); renderMaps();
});
function showBest() {
  const M = MISSIONS[mi], b = best[M.key];
  $('best').textContent = M.timed && b ? `최고 기록 ${b.toFixed(1)}초` : '';
}
let loaded = false;
function setMission(i) {
  halt();
  if (loaded) editor.save();
  loaded = true;
  mi = i; store.set('m', i);
  const M = MISSIONS[i];
  $('mission').textContent = M.text;
  editor.set(store.get('code-' + M.key, M.code));
  editor.showErr(null); say('');
  notes.clear(); warnHidden = ''; serial = ''; serialDirty = true; t0 = 0; tEnd = 0;
  loadWorld(); resetBot();
  renderMis(); renderMaps(); showBest();
}

$('testCode').textContent = TEST_CODE;
applyBot();
setMission(mi);
setTab(tab);
setStep(bstep);
renderTrials();
requestAnimationFrame(frame);
