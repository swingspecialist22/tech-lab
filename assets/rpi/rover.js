/* 기술 실습실 · AI 자율주행 로봇
   라즈베리파이(파이썬, 판단)와 아두이노(C, 바퀴·초음파 센서)를 USB로 이어 함께 돌린다.
   - 파이썬 serial.Serial(...)로 포트를 열면 진짜처럼 아두이노가 다시 켜지고(약 1.6초), 그동안 보낸 글자는 사라진다.
   - 라즈베리파이 write() → 아두이노 Serial.read(), 아두이노 Serial.println() → 라즈베리파이 readline()
   - 두 보드 사이를 오가는 글자는 USB 줄 위 말풍선과 '셸 · 통신 기록'에 보인다. */
import { Runner, PWM, CodeError } from '../ardu/interp.js';
import { makeEditor } from '../ardu/editor.js';
import { newBot, step, wheelSpeed } from '../ardu/robot-sim.js';
import { createPython, BF, Mod, E, P, num } from './py.js';
import { pyEditor } from './editor.js';
import { makeTeacher, makeCamera } from './teach.js';
import { W, H, makeField, blocked, sonar, signAhead, frontPoint, drawRover, VIEW } from './rover-sim.js';
import { MISSIONS, PROMISE, CARD_NAMES } from './rover-missions.js';
import * as track from '../track/track.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const store = {
  get(k, d) { try { const v = track.box().getItem('rover-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { track.box().setItem('rover-' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } }
};
let mi = store.get('m', 0);
if (!(mi >= 0 && mi < MISSIONS.length)) mi = 0;
const solved = track.joined() ? track.solvedOf('rover') : store.get('solved', {});
const M = () => MISSIONS[mi];

/* ---------- 알림 ---------- */
const notes = new Map();
const note = (k, t) => { if (!notes.has(k)) notes.set(k, t); };
let warnHidden = '';

/* ---------- 바닥판과 로봇 ---------- */
let field = null, bot = null, trail = [], bumped = false, simT = performance.now(), pose0 = null, still = 0;
function loadField() { field = makeField(M().world, M().randomWall ? { wallX: 560 + Math.round(Math.random() * 26) * 10 } : {}); }
function resetBot() { bot = newBot(field.def.start); trail = []; bumped = false; still = 0; simT = performance.now(); pose0 = { x: bot.x, y: bot.y }; }

/* ---------- 아두이노 핀: 바퀴(왼쪽 5·4, 오른쪽 6·7), 초음파(Trig 9, Echo 10) ---------- */
const pins = Array.from({ length: 20 }, () => ({}));
function resetPins() { pins.forEach(p => Object.assign(p, { mode: 'INPUT', out: 0, duty: null })); }
resetPins();
const ROLE = { 4: 1, 5: 1, 6: 1, 7: 1, 9: 1, 10: 1 };
const PNAME = n => (n < 14 ? n + '번' : 'A' + (n - 14));
const pwmOf = n => (pins[n].duty != null ? pins[n].duty * 255 : pins[n].out ? 255 : 0);
const dirOf = n => (pins[n].out ? 1 : -1);
function targets() {
  if (ard.state !== 'run') return [0, 0];
  return [wheelSpeed(pwmOf(5), dirOf(4)), wheelSpeed(pwmOf(6), dirOf(7))];
}
const STEP = 0.002;
function advance() {
  const now = performance.now();
  if (now - simT > 250) simT = now - 250;
  const [tL, tR] = targets();
  while (now - simT >= STEP * 1000) {
    const px = bot.x, py_ = bot.y;
    step(bot, tL, tR, STEP);
    simT += STEP * 1000;
    // 벽에는 들어가지 못해요(제자리에서 도는 것은 돼요)
    if (blocked(field, bot.x, bot.y)) {
      bot.x = px; bot.y = py_;
      if (!bumped && Math.abs(bot.vL + bot.vR) > 40) { bumped = true; note('bump', '로봇이 벽에 부딪혔어요.'); }
    }
  }
}

/* ---------- 두 보드 사이 USB ---------- */
const BOOT_MS = 1600;
// 아두이노: state off/boot/run, rx = 라즈베리파이가 보내 아직 안 꺼낸 글자
const ard = { state: 'off', bootUntil: 0, begun: false, baud: 0, rx: '', line: '', trig: -1e9, beam: null, rxFlash: -1e9, txFlash: -1e9 };
// 라즈베리파이 쪽 포트: rx = 아두이노가 보내 아직 안 읽은 글자
const link = { open: false, baud: 9600, timeout: null, rx: '', wait: 0 };
let piFlash = -1e9;
const garble = s => s.replace(/[^\r\n]/g, () => '?ÿ¿þ'[Math.floor(Math.random() * 4)]);
function baudOk() {
  if (!ard.begun || ard.baud === link.baud) return true;
  note('baud', `두 보드의 통신 속도가 달라서 글자가 깨져요. 라즈베리파이 ${link.baud}, 아두이노 ${ard.baud}. 둘 다 9600으로 맞춰 주세요.`);
  return false;
}
const shown = s => s.replace(/\r/g, '').replace(/\n/g, '↵');
// 라즈베리파이 → 아두이노
function piWrite(data) {
  piFlash = performance.now();
  if (ard.state === 'boot') {
    logPush('tx', shown(data), '사라짐'); bubble('tx', shown(data), true);
    note('boot', '아두이노가 다시 켜지는 동안 보낸 글자는 사라져요. 포트를 연 다음 sleep(2)로 기다려 주세요.');
    return;
  }
  if (ard.state !== 'run') return;
  const d = baudOk() ? data : garble(data);
  ard.rx = (ard.rx + d).slice(0, 64);           // 아두이노가 받아 두는 칸은 64글자
  ard.rxFlash = performance.now();
  logPush('tx', shown(d)); bubble('tx', shown(d));
}
// 아두이노 → 라즈베리파이 (println의 줄바꿈은 진짜처럼 \r\n)
function ardSend(t) {
  if (ard.state !== 'run') return;
  if (!ard.begun) { note('begin', 'setup()에 Serial.begin(9600);을 넣어야 글자를 주고받을 수 있어요.'); return; }
  if (!link.open) return;                       // 라즈베리파이가 포트를 안 열었으면 받는 쪽이 없어요
  const d = baudOk() ? t : garble(t);
  ard.txFlash = performance.now();
  link.rx += d.replace(/\r?\n/g, '\r\n');
  if (link.rx.length > 4000) link.rx = link.rx.slice(-4000);
  ard.line += d;
  let i;
  while ((i = ard.line.indexOf('\n')) >= 0) {
    const ln = ard.line.slice(0, i).replace(/\r$/, '');
    ard.line = ard.line.slice(i + 1);
    logPush('rx', ln); bubble('rx', ln);
  }
  if (ard.line.length > 80) { logPush('rx', ard.line); bubble('rx', ard.line); ard.line = ''; }
}
function needBegin() {
  if (ard.begun) return true;
  note('begin', 'setup()에 Serial.begin(9600);을 넣어야 글자를 주고받을 수 있어요.');
  return false;
}
const hw = {
  pinMode(n, m) {
    if (!['INPUT', 'OUTPUT', 'INPUT_PULLUP'].includes(m)) throw new CodeError(null, 'pinMode에는 INPUT, OUTPUT, INPUT_PULLUP 중 하나를 써요.');
    pins[n].mode = m;
  },
  dwrite(n, v) {
    advance();
    if (!ROLE[n]) note('nc' + n, `${PNAME(n)} 핀에는 아무것도 이어져 있지 않아요. 바퀴는 5·4번과 6·7번, 초음파 센서는 9·10번이에요.`);
    pins[n].out = v; pins[n].duty = null;
    if (n === 9 && v) ard.trig = performance.now();
  },
  dread(n) { advance(); return pins[n].mode === 'OUTPUT' ? pins[n].out : 0; },
  aread(n) {
    advance();
    note('na' + n, `${PNAME(n)} 핀에는 아무것도 이어져 있지 않아요. 초음파 센서는 pulseIn(10, HIGH)으로 읽어요.`);
    return Math.floor(Math.random() * 30);
  },
  awrite(n, v) {
    advance();
    const p = pins[n];
    p.mode = 'OUTPUT';
    if (n === 4 || n === 7) note('dir' + n, `${PNAME(n)} 핀은 방향 핀이에요. digitalWrite로 HIGH(앞)나 LOW(뒤)를 정하고, 속도는 5·6번에 analogWrite로 정해요.`);
    else if (!PWM.includes(n)) note('pwm' + n, `${PNAME(n)} 핀은 analogWrite를 쓸 수 없어요. 바퀴 속도는 5번과 6번이에요.`);
    if (PWM.includes(n)) p.duty = v / 255;
    else { p.duty = null; p.out = v >= 128 ? 1 : 0; }
  },
  // 초음파: 9번(Trig)을 잠깐 켠 다음 10번(Echo)에서 소리가 갔다 온 시간(마이크로초)을 재요
  pulseIn(n) {
    advance();
    if (n !== 10) { note('echo' + n, `${PNAME(n)} 핀에는 초음파 센서가 없어요. Echo는 10번이에요.`); return 0; }
    if (performance.now() - ard.trig > 60) { note('trig', 'pulseIn 바로 전에 9번(Trig) 핀을 HIGH로 잠깐 켜야 소리가 나가요.'); return 0; }
    ard.trig = -1e9;
    const s = sonar(field, bot);
    if (!isFinite(s.mm)) return 0;
    const cm = Math.max(2, s.mm / 10 + (Math.random() - 0.5) * 0.6);
    ard.beam = { cm, t: performance.now() };
    return Math.round(cm * 58);
  },
  tone() { note('tone', '이 로봇에는 부저가 없어요.'); },
  noTone() {},
  servo() { note('servo', '이 로봇에는 서보 모터가 없어요.'); },
  serialBegin(b) { ard.begun = true; ard.baud = b; },
  rx: {
    available: () => (needBegin() ? ard.rx.length : 0),
    read() { if (!needBegin() || !ard.rx) return -1; const c = ard.rx.charCodeAt(0); ard.rx = ard.rx.slice(1); return c; },
    peek: () => (ard.rx ? ard.rx.charCodeAt(0) : -1),
    until(code) {
      const i = code < 0 ? -1 : ard.rx.indexOf(String.fromCharCode(code));
      const s = i < 0 ? ard.rx : ard.rx.slice(0, i);
      ard.rx = i < 0 ? '' : ard.rx.slice(i + 1);
      return s;
    },
    parseInt() {
      const m = ard.rx.match(/^\D*?(-?\d+)/);
      if (!m) { ard.rx = ''; return 0; }
      ard.rx = ard.rx.slice(m[0].length);
      return parseInt(m[1], 10);
    }
  },
  print: t => ardSend(t)
};
const runner = new Runner(hw);
function startArduino() {
  ard.state = 'run'; ard.begun = false; ard.baud = 0; ard.rx = ''; ard.line = '';
  resetPins();
  const g = runGen;
  runner.start(edAr.value).catch(e => { if (g === runGen) failAr(e); });
}
// 포트를 열면 아두이노가 처음부터 다시 켜져요
function rebootArduino() {
  runner.stop();
  resetPins();
  Object.assign(ard, { state: 'boot', bootUntil: performance.now() + BOOT_MS, begun: false, rx: '', line: '' });
  logPush('sys', '포트를 열어서 아두이노가 다시 켜져요');
  const g = runGen;
  setTimeout(() => { if (g === runGen && running && ard.state === 'boot' && performance.now() >= ard.bootUntil - 5) startArduino(); }, BOOT_MS);
}

/* ---------- 파이썬: serial 모듈 ---------- */
function makeSer(port) {
  const need = () => { if (!link.open) throw E('SerialException', '포트가 닫혀 있어요. serial.Serial(...)로 다시 열어 주세요.'); };
  const take = n => { const s = link.rx.slice(0, n); link.rx = link.rx.slice(n); return s; };
  const hasLine = () => link.rx.includes('\n');
  return {
    pyType: 'Serial',
    hint: 'write(b"F"), readline(), read(), in_waiting, reset_input_buffer(), close()를 써요.',
    pyGet(name) {
      switch (name) {
        case 'write': return new BF('write', (a, k) => {
          const o = P('write', a, k, ['data']);
          need();
          if (typeof o.data !== 'string') throw E('TypeError', 'write()에는 b"F"처럼 글자를 넣어요.');
          if (o.data) piWrite(o.data);
          return o.data.length;
        });
        case 'readline': return new BF('readline', function* (a, k) {
          P('readline', a, k, []);
          need();
          if (!hasLine()) {
            link.wait = performance.now();
            const ok = yield { until: () => hasLine() || !link.open, timeout: link.timeout };
            link.wait = 0;
            if (!ok || !hasLine()) return take(link.rx.length);     // 기다리다 끝나면 받은 만큼만
          }
          return take(link.rx.indexOf('\n') + 1);
        }, true);
        case 'read': return new BF('read', function* (a, k) {
          const o = P('read', a, k, ['size'], { size: 1 }), n = Math.max(0, num(o.size, 'read()'));
          need();
          if (link.rx.length < n) {
            link.wait = performance.now();
            yield { until: () => link.rx.length >= n || !link.open, timeout: link.timeout };
            link.wait = 0;
          }
          return take(n);
        }, true);
        case 'in_waiting': return link.rx.length;
        case 'inWaiting': return new BF('inWaiting', () => link.rx.length);
        case 'reset_input_buffer': case 'flushInput': return new BF(name, () => { link.rx = ''; return null; });
        case 'reset_output_buffer': case 'flushOutput': case 'flush': return new BF(name, () => null);
        case 'close': return new BF('close', () => { if (link.open) logPush('sys', '포트를 닫았어요'); link.open = false; link.rx = ''; return null; });
        case 'is_open': return link.open;
        case 'port': return port;
        case 'baudrate': return link.baud;
        case 'timeout': return link.timeoutRaw;
      }
      return undefined;
    },
    pyNames: () => ['write', 'readline', 'read', 'in_waiting', 'reset_input_buffer', 'close', 'is_open', 'port', 'baudrate', 'timeout'],
    repr: () => `Serial<open=${link.open ? 'True' : 'False'}>(port='${port}', baudrate=${link.baud})`
  };
}
const SERIAL_MOD = new Mod('serial', {
  Serial: new BF('Serial', (a, k) => {
    const o = P('Serial', a, k, ['port', 'baudrate', 'timeout'], { port: null, baudrate: 9600, timeout: null });
    if (o.port == null) throw E('SerialException', '포트 이름을 넣어 주세요. 예: serial.Serial("/dev/ttyACM0", 9600)');
    if (typeof o.port !== 'string') throw E('TypeError', '포트 이름은 "/dev/ttyACM0"처럼 글자로 써요.');
    if (!/^(\/dev\/tty(ACM|USB)\d|COM\d+)$/.test(o.port)) throw E('SerialException', `${o.port} 포트를 찾지 못했어요. 아두이노 우노는 보통 "/dev/ttyACM0"이에요.`);
    Object.assign(link, { open: true, baud: num(o.baudrate, 'baudrate'), timeout: o.timeout == null ? null : num(o.timeout, 'timeout'), timeoutRaw: o.timeout, rx: '', wait: 0 });
    rebootArduino();
    return makeSer(o.port);
  })
});

/* ---------- 파이썬: ai 모듈(camera) ---------- */
const T = makeTeacher({ store, key: 'ai-names', names: CARD_NAMES });
let camUsed = -1e9;
function camSee() {
  camUsed = performance.now();
  const c = M().cam;
  if (c === 'field') { const s = signAhead(field, bot); return s ? s.name : null; }
  if (c === 'webcam') return T.see(m => py.warn(m));
  py.warn('이 미션의 로봇은 카메라를 쓰지 않아요. ③·④ 미션에서 써요.');
  return null;
}
const camera = makeCamera({
  see: camSee,
  conf() {
    const c = M().cam;
    if (c === 'field') return signAhead(field, bot) ? 0.96 : 0;
    if (c === 'webcam') { camSee(); return T.ready && T.source() && T.trained() >= 2 ? T.ai.conf : 0; }
    return 0;
  },
  names: () => (M().cam === 'field' ? ['왼쪽', '오른쪽', '도착'] : T.classes.map(c => c.name))
});
const AI_MOD = new Mod('ai', { camera });

const hints = [];
function showHints() {
  const el = $('hint');
  el.hidden = !hints.length;
  el.innerHTML = hints.slice(-3).map(h => '💡 ' + esc(h)).join('<br>');
}
const py = createPython({
  print: t => logPi(t),
  warn(m) { hints.push(m); showHints(); },
  importHint: n => (n === 'serial' ? '쓰기 전에 import serial을 먼저 써 주세요.'
    : n === 'camera' ? '쓰기 전에 from ai import camera를 먼저 써 주세요.'
      : n === 'arduino' ? '먼저 arduino = serial.Serial("/dev/ttyACM0", 9600)로 포트를 열어요.' : '')
});

/* ---------- 셸 · 통신 기록 ---------- */
const log = [];
let logDirty = true;
function trimLog() { if (log.length > 300) log.splice(0, log.length - 300); logDirty = true; }
function logPush(k, text, extra) {
  const last = log[log.length - 1];
  if (last && last.k === k && last.text === text && !last.extra && !extra && k !== 'pi') { last.n++; logDirty = true; return; }
  log.push({ k, text, n: 1, extra });
  trimLog();
}
function logPi(t) {
  const parts = t.split('\n');
  parts.forEach((s, i) => {
    const last = log[log.length - 1];
    if (last && last.k === 'pi' && last.open) last.text += s;
    else if (s || i < parts.length - 1) log.push({ k: 'pi', text: s, n: 1, open: true });
    if (i < parts.length - 1) { const l = log[log.length - 1]; if (l && l.k === 'pi') l.open = false; }
  });
  trimLog();
}
function renderLog() {
  const el = $('out');
  el.innerHTML = log.map(e => {
    const n = e.n > 1 ? ` <i class="n">×${e.n}</i>` : '';
    if (e.k === 'pi') return esc(e.text);
    if (e.k === 'tx') return `<span class="tx">🍓→🔌 ${esc(e.text)}</span>${e.extra ? ` <span class="lost">${e.extra}</span>` : ''}${n}`;
    if (e.k === 'rx') return `<span class="rx">🔌→🍓 ${esc(e.text)}</span>${n}`;
    return `<span class="sys">— ${esc(e.text)} —</span>`;
  }).join('\n');
  el.scrollTop = el.scrollHeight;
}
$('clearOut').addEventListener('click', () => { log.length = 0; logDirty = true; });

/* USB 줄 위 말풍선 */
const bubbles = [];
function bubble(dir, text, lost) {
  const el = document.createElement('span');
  el.className = 'bub ' + dir + (lost ? ' lost' : '');
  el.textContent = text.length > 7 ? text.slice(0, 6) + '…' : text || '↵';
  $('usb').append(el);
  bubbles.push({ el, dir, t0: performance.now() });
  const same = bubbles.filter(b => b.dir === dir);
  if (same.length > 5) { const o = same[0]; o.el.remove(); bubbles.splice(bubbles.indexOf(o), 1); }
}
function moveBubbles(now) {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i], p = (now - b.t0) / 700;
    if (p >= 1) { b.el.remove(); bubbles.splice(i, 1); continue; }
    b.el.style.left = ((b.dir === 'tx' ? p : 1 - p) * 100).toFixed(1) + '%';
    if (b.el.classList.contains('lost')) b.el.style.opacity = p < 0.45 ? 1 : Math.max(0, 1 - (p - 0.45) * 3).toFixed(2);
  }
}

/* ---------- 코드 칸 ---------- */
const codePi = $('codePi');
const edPi = pyEditor(codePi, $('gutPi'), $('errPi'), v => store.set('pi-' + M().key, v));
const edAr = makeEditor({ code: $('codeAr'), gutter: $('gutAr'), err: $('errAr'), onSave: v => store.set('ar-' + M().key, v) });
let tab = 'pi';
function setTab(t) {
  if (t === 'ai' && M().cam !== 'webcam') t = 'pi';
  tab = t;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  $('paneCode').hidden = t === 'ai'; $('paneAi').hidden = t !== 'ai';
  $('boxPi').hidden = t !== 'pi'; $('boxAr').hidden = t !== 'ar';
  $('langTxt').textContent = t === 'pi' ? '파이썬' : t === 'ar' ? 'C 언어' : '';
  $('resetCode').hidden = t === 'ai';
  if (t === 'ai') T.load();
  fitLater();
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.t !== tab) setTab(b.dataset.t); });
$('resetCode').addEventListener('click', () => {
  if (tab === 'pi') {
    if (codePi.value !== M().pi && !confirm('라즈베리파이 코드를 처음으로 되돌릴까요? 지금 코드는 지워져요.')) return;
    codePi.value = M().pi; edPi.flush(); edPi.gutter(); edPi.showErr(null);
  } else {
    if (edAr.value !== M().ar && !confirm('아두이노 코드를 처음으로 되돌릴까요? 지금 코드는 지워져요.')) return;
    edAr.set(M().ar); edAr.save(); edAr.showErr(null);
  }
});

/* ---------- 실행 ---------- */
let running = false, runGen = 0, piRun = false, piDone = false, lastHint = '';
function syncRunUi() {
  $('run').textContent = running ? '↻ 다시 실행' : '▶ 실행';
  $('stop').disabled = !running;
  $('work').classList.toggle('running', running);
}
function say(html, cls) {
  const g = $('goal');
  g.className = 'goal-msg' + (cls ? ' ' + cls : '') + (html ? '' : ' off');
  g.innerHTML = html ? (cls === 'ok' ? html : '💡 ' + html) : '';
}
$('goal').addEventListener('click', () => $('goal').classList.add('off'));
function clearRun() {
  notes.clear(); warnHidden = ''; lastHint = '';
  hints.length = 0; showHints();
  edPi.showErr(null); edAr.showErr(null); say('');
}
async function run() {
  halt();
  const gen = ++runGen;
  edPi.flush(); edAr.save();
  clearRun();
  log.length = 0; logDirty = true;
  if (M().randomWall) loadField();
  resetBot();
  running = true; piRun = true; piDone = false; syncRunUi();
  if (M().cam === 'webcam') T.load();
  startArduino();                       // 전원이 들어오면 아두이노가 먼저 돌아요
  let err = null;
  try { await py.start(codePi.value, { serial: SERIAL_MOD, ai: AI_MOD }); } catch (e) { err = e; }
  if (gen !== runGen) return;
  piRun = false;
  if (err) { failPi(err); return; }
  piDone = true;
  logPush('sys', '파이썬 프로그램이 끝났어요');
  if (!link.open) note('open', '파이썬 코드가 포트를 열지 않았어요. arduino = serial.Serial("/dev/ttyACM0", 9600)로 열어요.');
}
function failPi(e) { halt(); setTab('pi'); edPi.showErr(e); }
function failAr(e) { halt(); setTab('ar'); edAr.showErr(e instanceof CodeError ? e : new CodeError(null, String((e && e.message) || e))); }
function halt() {
  py.stop(); runner.stop(); runGen++;
  running = false; piRun = false;
  Object.assign(link, { open: false, rx: '', wait: 0 });
  Object.assign(ard, { state: 'off', rx: '', line: '', beam: null });
  resetPins(); syncRunUi();
}
$('run').addEventListener('click', run);
$('stop').addEventListener('click', halt);

/* ---------- 바닥판 그리기 ---------- */
const cv = $('field'), g = cv.getContext('2d');
function fitCanvas() {
  const w = cv.clientWidth, dpr = window.devicePixelRatio || 1;
  if (!w) return;
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * H / W * dpr);
}
new ResizeObserver(fitCanvas).observe(cv);
function draw(now, son) {
  if (!cv.width) fitCanvas();
  const k = cv.width / W, c = M().cam;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(field.canvas, 0, 0, cv.width, cv.height);
  g.setTransform(k, 0, 0, k, 0, 0);
  if (trail.length > 1) {
    g.strokeStyle = 'rgba(47,127,214,.45)'; g.lineWidth = 3; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); trail.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
  }
  // ④ 로봇 카메라가 보는 곳과 읽은 표지판
  if (c === 'field') {
    const p = frontPoint(bot), r = VIEW.mm, da = VIEW.deg * Math.PI / 180, on = now - camUsed < 400;
    g.beginPath(); g.moveTo(p.x, p.y); g.arc(p.x, p.y, r, bot.a - da, bot.a + da); g.closePath();
    g.fillStyle = on ? 'rgba(250,204,21,.16)' : 'rgba(250,204,21,.07)'; g.fill();
    const s = signAhead(field, bot);
    if (s) { g.strokeStyle = '#f59e0b'; g.lineWidth = 3; g.beginPath(); g.roundRect ? g.roundRect(s.cx - 50, s.cy - 22, 100, 44, 10) : g.rect(s.cx - 50, s.cy - 22, 100, 44); g.stroke(); }
  }
  // 초음파: 아두이노가 방금 잰 거리
  if (ard.beam && now - ard.beam.t < 300) {
    g.strokeStyle = 'rgba(37,99,235,.55)'; g.lineWidth = 2; g.setLineDash([7, 6]);
    g.beginPath(); g.moveTo(son.from.x, son.from.y); g.lineTo(son.hit.x, son.hit.y); g.stroke(); g.setLineDash([]);
    [14, 24].forEach(rad => { g.beginPath(); g.arc(son.from.x, son.from.y, rad, bot.a - 0.5, bot.a + 0.5); g.stroke(); });
    const t = Math.round(ard.beam.cm) + 'cm', mx = (son.from.x + son.hit.x) / 2, my = (son.from.y + son.hit.y) / 2;
    g.font = '800 17px Pretendard, sans-serif'; g.textAlign = 'center';
    const tw = g.measureText(t).width + 14;
    g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(mx - tw / 2, my - 26, tw, 22);
    g.fillStyle = '#1d4ed8'; g.fillText(t, mx, my - 9);
  }
  drawRover(g, bot, {
    rxA: now - ard.rxFlash < 120, txA: now - ard.txFlash < 120,
    link: now - Math.max(ard.rxFlash, ard.txFlash, piFlash) < 150, cam: !!c && now - camUsed < 300
  });
  // ③ 내 카메라 화면을 작게(로봇이 못 가는 오른쪽 아래 칸)
  if (c === 'webcam') {
    const src = T.source(), x = W - 222, y = H - 172, w = 200, h = 150;
    g.fillStyle = '#0f172a'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
    if (src) {
      const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight, s = Math.min(sw / 4, sh / 3);
      g.save();
      if (src.classList.contains('mirror')) { g.translate(x + w, y); g.scale(-1, 1); g.drawImage(src, (sw - s * 4) / 2, (sh - s * 3) / 2, s * 4, s * 3, 0, 0, w, h); }
      else g.drawImage(src, (sw - s * 4) / 2, (sh - s * 3) / 2, s * 4, s * 3, x, y, w, h);
      g.restore();
    }
    g.fillStyle = 'rgba(15,23,42,.8)'; g.fillRect(x, y + h - 28, w, 28);
    g.fillStyle = '#fff'; g.font = '800 15px Pretendard, sans-serif'; g.textAlign = 'center';
    g.fillText(src ? 'AI: ' + T.text() : 'AI 가르치기에서 카메라를 켜요', x + w / 2, y + h - 9);
  }
}

/* ---------- 계기판·상태 ---------- */
const last = {};
const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function dash(now) {
  [[bot.vL, 5, 4, 'L'], [bot.vR, 6, 7, 'R']].forEach(([v, sp, dr, k]) => {
    const f = Math.min(1, Math.abs(v) / 220), bar = $('m' + k);
    bar.style.width = (f * 50).toFixed(1) + '%';
    bar.style.left = v >= 0 ? '50%' : (50 - f * 50).toFixed(1) + '%';
    bar.classList.toggle('back', v < 0);
    const pw = Math.round(pwmOf(sp));
    put('w' + k, pw === 0 || ard.state !== 'run' ? '멈춤' : (dirOf(dr) > 0 ? '앞 ' : '뒤 ') + pw);
  });
  put('dist', ard.beam && now - ard.beam.t < 600 ? Math.round(ard.beam.cm) + 'cm' : '-');
  const c = M().cam;
  put('seeTxt', c === 'webcam' ? T.text() : c === 'field' ? ((signAhead(field, bot) || {}).name || '없음') : '-');
  put('piSt', piRun ? '실행 중' : piDone && running ? '프로그램 끝남' : '멈춤');
  put('arSt', ard.state === 'boot' ? '다시 켜지는 중…' : ard.state === 'run' ? '실행 중' : '멈춤');
  $('piLed').className = 'led' + (piRun ? ' on' : '');
  $('arLed').className = 'led' + (ard.state === 'run' ? ' on' : ard.state === 'boot' ? ' boot' : '');
}
function showWarn() {
  const w = running ? [...notes.values()].pop() || '' : '', el = $('warn');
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

/* ---------- 매 화면 ---------- */
let prevT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, (now - prevT) / 1000); prevT = now;
  if (ard.state === 'boot' && now >= ard.bootUntil && running) startArduino();
  if (M().cam === 'webcam') T.tick(now);
  advance();
  const son = sonar(field, bot);
  const lp = trail[trail.length - 1];
  if (!lp || Math.hypot(lp.x - bot.x, lp.y - bot.y) > 3) { trail.push({ x: bot.x, y: bot.y }); if (trail.length > 2000) trail.shift(); }
  still = Math.abs(bot.vL) < 3 && Math.abs(bot.vR) < 3 ? still + dt : 0;
  // readline()이 오래 기다리면 까닭을 알려 줘요
  if (link.wait && now - link.wait > 3000 && !link.rx) {
    py.warn(link.timeout == null ? 'readline()이 아두이노가 보낼 줄을 기다리고 있어요. 아두이노 코드가 Serial.println으로 보내는지 확인하세요.'
      : '아두이노가 아무것도 보내지 않아요. 아두이노 코드가 Serial.println으로 보내는지 확인하세요.');
  }
  draw(now, son);
  dash(now);
  moveBubbles(now);
  showWarn();
  if (logDirty && tab !== 'ai') { logDirty = false; renderLog(); }
  if (running) {
    const b = field.goal, s = {
      still, bumped, piDone,
      moved: Math.hypot(bot.x - pose0.x, bot.y - pose0.y),
      inGoal: !!b && bot.x > b.x0 && bot.x < b.x1 && bot.y > b.y0 && bot.y < b.y1,
      cm: son.mm / 10
    };
    const r = M().check(s);
    if (r && r.ok) {
      solved[M().key] = true; if (!track.joined()) store.set('solved', solved);
      track.done('rover', M().key); // 수업에 들어와 있으면 선생님께 기록
      halt(); renderMis(); say(M().ok, 'ok');
    } else if (r && r.hint && r.hint !== lastHint) { lastHint = r.hint; say(r.hint); }
  }
}

/* ---------- 미션 ---------- */
function renderMis() {
  $('mis').innerHTML = MISSIONS.map((m, i) => `<button class="${i === mi ? 'on' : ''}" data-i="${i}">${m.name}${solved[m.key] ? ' ✓' : ''}</button>`).join('');
}
$('mis').addEventListener('click', e => { const b = e.target.closest('button'); if (b && +b.dataset.i !== mi) setMission(+b.dataset.i); });
let loaded = false;
function setMission(i) {
  halt();
  if (loaded) { edPi.flush(); edAr.save(); }
  loaded = true;
  mi = i; store.set('m', i);
  const m = M();
  $('mission').textContent = m.text;
  $('promise').innerHTML = PROMISE + (m.ar.includes('distance()') ? ' · 아두이노는 0.1초마다 거리(cm)를 한 줄로 보내요' : '');
  codePi.value = store.get('pi-' + m.key, m.pi); edPi.gutter(); edPi.showErr(null);
  edAr.set(store.get('ar-' + m.key, m.ar)); edAr.showErr(null);
  clearRun(); log.length = 0; logDirty = true;
  loadField(); resetBot();
  renderMis();
  $('tabs').querySelector('[data-t="ai"]').hidden = m.cam !== 'webcam';
  if (m.cam !== 'webcam' && T.camOn) T.off();
  setTab(m.cam === 'webcam' && T.trained() < 2 ? 'ai' : tab);
}

/* ---------- 한 화면에 맞추기: 바닥판 크기는 화면 높이에, 코드 칸은 남은 높이에 ---------- */
const work = $('work'), left = work.children[0];
function fit() {
  work.style.gridTemplateColumns = '';
  $('edPi').style.height = $('edAr').style.height = '';
  if (getComputedStyle(work).gridTemplateColumns.trim().split(/\s+/).length < 2) return;
  const gap = parseFloat(getComputedStyle(work).columnGap) || 0, total = work.clientWidth - gap;
  for (let i = 0; i < 2; i++) {
    const c = cv.getBoundingClientRect(), p = left.getBoundingClientRect();
    const side = p.width - c.width, below = p.bottom - c.bottom;
    const h = Math.max(260, innerHeight - (c.top + scrollY) - below - 18);
    const w = Math.floor(Math.max(380, Math.min(total * 0.62, total - 440, h * W / H)));
    work.style.gridTemplateColumns = `${w + side}px minmax(0, 1fr)`;
  }
  const ed = tab === 'pi' ? $('edPi') : tab === 'ar' ? $('edAr') : null;
  if (ed) {
    const r = ed.getBoundingClientRect(), tail = $('out').getBoundingClientRect().bottom - r.bottom;
    const hh = Math.round(Math.min(480, Math.max(200, innerHeight - (r.top + scrollY) - tail - 26)));
    $('edPi').style.height = $('edAr').style.height = hh + 'px';
  }
}
let fitT = 0;
function fitLater() { clearTimeout(fitT); fitT = setTimeout(fit, 40); }
addEventListener('resize', fitLater);
let lastW = 0;
new ResizeObserver(() => { const w = document.querySelector('.main').clientWidth; if (w !== lastW) { lastW = w; fitLater(); } }).observe(document.querySelector('.main'));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLater);

setMission(mi);
syncRunUi();
fit();
requestAnimationFrame(frame);
