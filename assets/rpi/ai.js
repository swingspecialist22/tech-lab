/* 기술 실습실 · AI 카메라 프로젝트
   ① 카메라로 물건마다 사진을 찍어 AI에게 가르치고(MobileNet 특징 + 가장 닮은 사진 찾기),
   ② 파이썬 코드(camera.see())로 AI가 알아본 이름을 받아 분리수거 로봇(서보·LED·부저)을 움직인다.
   사진은 이 기기 안에서만 쓰고 어디에도 보내지 않는다. */
import { createPython, Mod } from './py.js';
import { makeGpio, importHint, whyMissing } from './gpio.js';
import { pyEditor } from './editor.js';
import { makeTeacher, makeCamera } from './teach.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const store = {
  get(k, d) { try { const v = localStorage.getItem('rpi-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('rpi-' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } }
};

/* ---------- AI 가르치기 (teach.js) ---------- */
const T = makeTeacher({ store, key: 'ai-names', names: ['없음', '캔', '페트병', '종이'] });

/* ---------- 로봇 (부품은 이미 이어져 있음) ---------- */
const ROBOT = { 22: '빨강 LED', 27: '노랑 LED', 17: '초록 LED', 18: '서보 모터', 23: '부저' };
const pins = {}, servos = {};
const pin = n => pins[n] || (pins[n] = { mode: 'INPUT', out: 0, duty: null, tone: 0, slow: null });
const notes = new Map();
function note(k, t) { if (!notes.has(k)) notes.set(k, t); }
const hw = {
  mode(n, m) {
    pin(n).mode = m;
    if (!ROBOT[n]) note('p' + n, `GPIO${n}에는 이어진 부품이 없어요. 이 로봇은 LED 22·27·17, 서보 18, 부저 23을 써요.`);
  },
  write(n, v) { Object.assign(pin(n), { mode: 'OUTPUT', out: v ? 1 : 0, duty: null, tone: 0, slow: null }); },
  pwm(n, d) { Object.assign(pin(n), { mode: 'OUTPUT', duty: d, out: d >= 0.999 ? 1 : 0, tone: 0, slow: null }); },
  pwmRaw(n, f, dc) {
    const p = Object.assign(pin(n), { mode: 'OUTPUT', duty: null, tone: 0, slow: null, out: dc >= 100 ? 1 : 0 });
    if (dc > 0 && dc < 100) { if (f < 25) p.slow = { f, dc: dc / 100, t0: performance.now() }; else { p.duty = dc / 100; p.tone = f; } }
  },
  tone(n, f) { Object.assign(pin(n), { mode: 'OUTPUT', duty: null, slow: null, out: 0, tone: f || 0 }); },
  read(n) { const p = pin(n); return p.mode === 'OUTPUT' ? (p.duty != null ? +(p.duty >= 0.5) : p.out) : p.mode === 'INPUT_PULLUP' ? 1 : 0; },
  servo(n, a) { if (a == null) delete servos[n]; else servos[n] = a; },
  release(n) { delete pins[n]; delete servos[n]; }
};
const level = (p, t) => (!p || p.mode !== 'OUTPUT' ? 0 : p.slow ? (((t - p.slow.t0) / 1000 * p.slow.f) % 1 < p.slow.dc ? 1 : 0) : p.tone ? 0.5 : p.duty != null ? p.duty : p.out);

function robotSVG() {
  const bin = (x, a, label) => `<g class="bin" id="bin${a}" transform="translate(${x} 218)">
      <path d="M-56 0 L56 0 L47 50 L-47 50 Z"/><text y="32" text-anchor="middle">${label}</text><text class="deg" y="68" text-anchor="middle">${a}°</text></g>`;
  const led = (x, c, n) => `<g class="rled" id="led${n}" transform="translate(${x} 34)"><circle class="glow" r="20" fill="${c}"/><circle class="body" r="12" fill="${c}"/><text y="33" text-anchor="middle">GPIO${n}</text></g>`;
  return `
  <rect x="2" y="2" width="556" height="296" rx="14" class="bg"/>
  <g class="belt"><rect x="20" y="96" width="210" height="16" rx="8"/>${[36, 76, 116, 156, 196].map(x => `<circle cx="${x}" cy="104" r="5"/>`).join('')}</g>
  <g class="cam" transform="translate(96 22)"><rect x="-26" y="0" width="52" height="34" rx="8"/><circle cx="0" cy="17" r="10"/><circle cx="0" cy="17" r="5" class="lens"/><path d="M-14 34 L-46 92 L46 92 L14 34" class="cone"/></g>
  <g class="badge" transform="translate(138 30)"><rect x="0" y="-18" width="196" height="36" rx="18"/><text id="botSee" x="16" y="7">AI: -</text></g>
  ${bin(90, -60, '왼쪽 통')}${bin(280, 0, '가운데 통')}${bin(470, 60, '오른쪽 통')}
  <g transform="translate(280 110)"><g id="arm"><rect x="-6" y="0" width="12" height="96" rx="6" class="arm"/><circle cy="96" r="7" class="arm"/></g>
    <rect x="-22" y="-16" width="44" height="28" rx="6" class="servo"/><circle r="6" class="hub"/></g>
  <text x="308" y="102" class="lbl">서보 GPIO18</text>
  ${led(392, '#ef4444', 22)}${led(450, '#facc15', 27)}${led(508, '#22c55e', 17)}
  <g class="buz" id="buz" transform="translate(470 128)"><circle r="16"/><circle r="4" class="hole"/><path class="w" d="M22 -10 Q30 0 22 10 M29 -16 Q41 0 29 16"/><text y="36" text-anchor="middle">부저 GPIO23</text></g>`;
}

/* ---------- 파이썬 ---------- */
const code = $('code');
const STARTER = `# AI가 알아본 물건을 알맞은 통으로 보내요.
from ai import camera
from gpiozero import LED, AngularServo
from time import sleep

green = LED(17)
servo = AngularServo(18, min_angle=-90, max_angle=90)

while True:
    name = camera.see()      # AI가 알아본 이름
    if name == "캔":
        servo.angle = -60    # 왼쪽 통
        green.on()
    elif name == "페트병":
        servo.angle = 0      # 가운데 통
        green.on()
    # "종이"는 오른쪽 통(60)으로 보내 보세요.
    else:
        green.off()
    sleep(0.3)
`;
const ed = pyEditor(code, $('gutter'), $('err'), v => store.set('ai-code', v));
code.value = store.get('ai-code', STARTER);
ed.gutter();
$('resetCode').addEventListener('click', () => {
  if (code.value !== STARTER && !confirm('처음 코드로 되돌릴까요? 지금 코드는 지워져요.')) return;
  code.value = STARTER; ed.flush(); ed.showErr(null);
});

let out = '', outDirty = true, gp = null, running = false, runGen = 0;
const hints = [];
const py = createPython({
  print(t) { out += t; if (out.length > 8000) out = out.slice(-6000); outDirty = true; },
  warn(m) { hints.push(m); showHints(); },
  poll() { if (gp) gp.poll(); },
  importHint, whyMissing
});
function showHints() {
  const el = $('hint');
  el.hidden = !hints.length;
  el.innerHTML = hints.slice(-3).map(h => '💡 ' + esc(h)).join('<br>');
}
// 파이썬에서 쓰는 camera
const seeAi = () => T.see(m => py.warn(m));
const camera = makeCamera({
  see: seeAi,
  conf: () => { seeAi(); return T.ready && T.source() && T.trained() >= 2 ? T.ai.conf : 0; },
  names: () => T.classes.map(c => c.name)
});
const AI_MOD = new Mod('ai', { camera });

function syncRunUi() {
  $('run').textContent = running ? '↻ 다시 실행' : '▶ 실행';
  $('stop').disabled = !running;
  document.querySelector('.work.ai').classList.toggle('running', running);
}
async function run() {
  halt();
  const g = ++runGen;
  notes.clear(); out = ''; outDirty = true; hints.length = 0; showHints(); ed.showErr(null);
  running = true; syncRunUi(); startAudio();
  gp = makeGpio(py, hw);
  let err = null;
  try { await py.start(code.value, Object.assign({ ai: AI_MOD }, gp.mods)); } catch (e) { err = e; }
  if (g !== runGen) return;
  if (err) ed.showErr(err);
  else {
    out += (out && !out.endsWith('\n') ? '\n' : '') + '— 프로그램이 끝났어요 —\n'; outDirty = true;
    if (gp.callbacks) note('pause', '프로그램이 바로 끝났어요. 맨 끝에 pause()를 써서 기다리게 해 주세요.');
  }
  halt();
}
function halt() {
  py.stop(); runGen++; running = false;
  Object.keys(pins).forEach(k => delete pins[k]);
  Object.keys(servos).forEach(k => delete servos[k]);
  syncRunUi();
}
$('run').addEventListener('click', run);
$('stop').addEventListener('click', halt);
$('clearOut').addEventListener('click', () => { out = ''; outDirty = true; });

// 소리
let ac = null, osc = null;
function startAudio() {
  if (!$('sound').checked) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { ac = null; }
}
$('sound').addEventListener('change', () => { if ($('sound').checked) startAudio(); });
function audio(f) {
  if (!ac) return;
  if (f && $('sound').checked) {
    if (!osc) { osc = ac.createOscillator(); const g = ac.createGain(); osc.type = 'square'; g.gain.value = 0.035; osc.connect(g).connect(ac.destination); osc.start(); }
    osc.frequency.setValueAtTime(Math.min(12000, Math.max(31, f)), ac.currentTime);
  } else if (osc) { osc.stop(); osc.disconnect(); osc = null; }
}

/* ---------- 화면 ---------- */
$('robot').innerHTML = robotSVG();
let armRot = 0;
let warnHidden = '';
$('warn').addEventListener('click', () => { warnHidden = $('warn').dataset.w || ''; $('warn').classList.add('off'); });
function frame(t) {
  requestAnimationFrame(frame);
  // 찍기·알아보기
  T.tick(t);
  $('botSee').textContent = 'AI: ' + T.text();
  // 부품
  [22, 27, 17].forEach(n => {
    const b = level(pins[n], t), g = $('led' + n);
    g.querySelector('.glow').setAttribute('opacity', (b * 0.55).toFixed(2));
    g.querySelector('.body').setAttribute('fill-opacity', (0.3 + 0.7 * b).toFixed(2));
    if (servos[n] != null) note('m' + n, `GPIO${n}에는 ${ROBOT[n]}가 이어져 있어요. LED(${n})로 만들어요.`);
  });
  const p18 = pins[18];
  if (p18 && p18.mode === 'OUTPUT' && servos[18] == null && (p18.out || p18.duty || p18.tone)) note('m18', 'GPIO18에는 서보 모터가 이어져 있어요. AngularServo(18)로 만들어요.');
  const target = servos[18] != null ? servos[18] - 90 : armRot;
  armRot += (target - armRot) * 0.25;
  $('arm').setAttribute('transform', `rotate(${(-armRot).toFixed(1)})`);
  [-60, 0, 60].forEach(a => $('bin' + a).classList.toggle('on', servos[18] != null && Math.abs(armRot - a) < 12));
  const bz = pins[23], f = running && bz && bz.mode === 'OUTPUT' ? (bz.tone || (level(bz, t) > 0 ? 2000 : 0)) : 0;
  $('buz').classList.toggle('on', !!f);
  audio(f);
  // 알림
  const w = [...notes.values()].pop() || '', el = $('warn');
  if (w !== el.dataset.w) { el.dataset.w = w; el.innerHTML = w ? `<span>⚠️ ${esc(w)}</span><b class="x">✕</b>` : ''; }
  el.classList.toggle('off', !w || w === warnHidden);
  if (outDirty) { outDirty = false; const o = $('out'); o.textContent = out; o.scrollTop = o.scrollHeight; }
}

syncRunUi();
requestAnimationFrame(frame);
T.load();
