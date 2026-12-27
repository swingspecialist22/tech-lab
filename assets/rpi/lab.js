/* 기술 실습실 · 라즈베리파이 실습 (브레드보드 배선 + 파이썬 코드)
   회로판·회로 계산은 아두이노 실습 것을 함께 쓰고, 보드는 라즈베리파이 40핀, 코드는 파이썬(gpiozero·RPi.GPIO). */
import { PI, piBoardSVG, pinInfo, physOf } from './board.js';
import { solve, KINDS } from '../ardu/circuit.js';
import { createView } from '../ardu/view.js';
import { fitBoard } from '../ardu/fit.js';
import { createPython, josa } from './py.js';
import { makeGpio, importHint, whyMissing } from './gpio.js';
import { MISSIONS } from './missions.js';
import * as track from '../track/track.js';
import { pyEditor } from './editor.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const store = {
  get(k, d) { try { const v = track.box().getItem('rpi-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { track.box().setItem('rpi-' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } }
};

let mi = store.get('m', 0);
if (!(mi >= 0 && mi < MISSIONS.length)) mi = 0;
const solved = track.joined() ? track.solvedOf('rpi') : store.get('solved', {});
const ckt = { parts: [], wires: [] };

/* ---------- 핀과 회로 ---------- */
const pins = Array.from({ length: PI.n }, () => ({}));
const servos = {};
let res = null, dirty = true, viewDirty = true;
const notes = new Map();
const eyes = [];                       // 코드가 만든 초음파 센서 [{ t, e }]
let echo = null, lastClock = 0;        // 돌아오는 소리 { p, step, t0, w, hold, at }
function resetPins() {
  pins.forEach(p => Object.assign(p, { mode: 'INPUT', out: 0, duty: null, tone: 0, toneDuty: null, slow: null }));
  Object.keys(servos).forEach(k => delete servos[k]);
  eyes.length = 0; echo = null;
  dirty = true;
}
resetPins();
function note(key, text) { if (!notes.has(key)) { notes.set(key, text); showWarn(); } }
function ensure() {
  if (!dirty) return res;
  dirty = false;
  res = solve(ckt, pins, servos, PI);
  if (!res.short) {
    // 저항 없이 이은 LED: 바로 타지는 않으니 켜 둔 채 💥 표시와 경고만(회로를 고치면 사라짐)
    ckt.parts.forEach(p => {
      const l = p.type === 'led' && res.leds[p.id];
      if (!l || l.peak <= 0.016) return;
      p.over = true;
      note('over', `LED에 전류가 너무 많이 흘러요(약 ${Math.round(l.peak * 1000)}mA). 라즈베리파이 핀은 16mA쯤까지만 버텨요. 330Ω 저항을 함께 이어 주세요.`);
    });
  }
  viewDirty = true;
  return res;
}


/* ---------- 센서 ----------
   초음파: 소리가 1cm를 갔다 오는 시간은 0.06ms쯤이라 화면 속 실행기로는 잴 수 없음.
   그래서 RPi.GPIO로 시간을 직접 재는 코드에서는, Trig가 꺼진 뒤 Echo를 읽을 때마다 시계(time.time)를 돌아온 시간만큼 옮겨 줌. */
const senseOf = p => (res && !res.short && res.sense && res.sense[p.id]) || null;
const sonicAt = (t, e) => { ensure(); return ckt.parts.find(p => { const s = p.type === 'sonic' && senseOf(p); return s && s.power && s.pin[1] === t && s.pin[2] === e; }); };
function clock(real) {
  if (echo && echo.step && (echo.step < 4 ? real - echo.at < 100 : real < echo.hold)) lastClock = Math.max(lastClock, echo.t0 + (echo.step > 2 ? echo.w : 0));
  else lastClock = Math.max(lastClock, real);
  return lastClock;
}
function fireTrig(n) {
  if (!ckt.parts.some(p => p.type === 'sonic')) return;
  ensure();
  const p = ckt.parts.find(q => { const s = q.type === 'sonic' && senseOf(q); return s && s.power && s.pin[1] === n; });
  if (!p) return;
  const now = performance.now();
  p.ping = now;
  echo = { p, step: 0, t0: clock(now), w: 2 * (p.dist ?? 50) / 34300 * 1000, at: now };
}
// 쉬는 중 0 → 소리가 돌아오는 동안 1 → 0
function readEcho(n) {
  const s = echo && echo.step < 4 && senseOf(echo.p);
  if (!s || s.pin[2] !== n) return null;
  echo.at = performance.now(); echo.step++;
  if (echo.step === 4) echo.hold = echo.at + 3;
  return echo.step === 2 || echo.step === 3 ? 1 : 0;
}
// 코드에서 쓴 핀과 센서 다리가 맞지 않을 때 알려 줄 말
function eyeWhy({ t, e }) {
  if (sonicAt(t, e)) return '';
  const list = ckt.parts.filter(p => p.type === 'sonic');
  if (!list.length) return '브레드보드에 초음파 센서를 놓고 이어 주세요.';
  if (sonicAt(e, t)) return `Trig와 Echo가 서로 바뀌었어요. Trig는 GPIO${t}, Echo는 GPIO${e}에 이어 주세요.`;
  const s = senseOf(list[0]);
  if (!s || !s.power) return '';
  return s.pin[1] !== t ? `코드에서 trigger는 ${t}예요. 센서의 Trig를 GPIO${t} 핀에 이어 주세요.` : `코드에서 echo는 ${e}예요. 센서의 Echo를 GPIO${e} 핀에 이어 주세요.`;
}
const POWER = { sonic: '3.3V(1번 핀)', pir: '5V(2번 핀)', dht: '3.3V(1번 핀)' };

const hw = {
  mode(n, m) { const p = pins[n]; if (p.mode !== m) { p.mode = m; dirty = true; } },
  write(n, v) {
    const p = pins[n];
    v = v ? 1 : 0;
    if (!v && p.mode === 'OUTPUT' && p.out === 1) fireTrig(n);
    if (p.mode !== 'OUTPUT' || p.out !== v || p.duty != null || p.tone || p.slow) { Object.assign(p, { mode: 'OUTPUT', out: v, duty: null, tone: 0, slow: null }); dirty = true; }
  },
  pwm(n, d) {
    const p = pins[n];
    Object.assign(p, { mode: 'OUTPUT', tone: 0, slow: null });
    if (d <= 0.001) { p.out = 0; p.duty = null; } else if (d >= 0.999) { p.out = 1; p.duty = null; } else p.duty = d;
    dirty = true;
  },
  // RPi.GPIO의 PWM: 느리면 눈에 보이게 깜빡이고, 빠르면 밝기·소리
  pwmRaw(n, f, dc) {
    const p = pins[n];
    Object.assign(p, { mode: 'OUTPUT', duty: null, tone: 0, slow: null, out: 0 });
    if (dc >= 100) p.out = 1;
    else if (dc > 0) {
      if (f < 25) p.slow = { f, dc: dc / 100, t0: performance.now() };
      else { p.duty = dc / 100; p.tone = f; p.toneDuty = dc / 100; }
    }
    dirty = true;
  },
  tone(n, f) { const p = pins[n]; Object.assign(p, { mode: 'OUTPUT', duty: null, slow: null, out: 0, tone: f || 0, toneDuty: 0.5 }); dirty = true; },
  read(n) {
    const p = pins[n];
    if (p.mode === 'OUTPUT') return (p.duty != null ? p.duty >= .5 : p.out) ? 1 : 0;
    const r = ensure();
    if (r.short) return 0;
    const e = readEcho(n);
    if (e != null) return e;
    if (r.float[n]) {
      note('fl' + n, `GPIO${n} 핀이 어디에도 이어지지 않아 값이 제멋대로 바뀌어요. 버튼이나 센서를 이었는지, 풀업 저항(pull_up)을 썼는지 확인하세요.`);
      return Math.random() < .5 ? 1 : 0;
    }
    return r.pinV[n] > 1.65 ? 1 : 0;
  },
  servo(n, a) { if (a == null) delete servos[n]; else servos[n] = a; dirty = true; },
  release(n) { Object.assign(pins[n], { mode: 'INPUT', out: 0, duty: null, tone: 0, toneDuty: null, slow: null }); delete servos[n]; dirty = true; },
  sonicOpen(t, e) { eyes.push({ t, e }); },
  sonicClose(t, e) { const i = eyes.findIndex(x => x.t === t && x.e === e); if (i >= 0) eyes.splice(i, 1); },
  sonic(t, e) { const p = sonicAt(t, e); if (!p) return null; p.ping = performance.now(); return p.dist ?? 50; },
  dht(n) { ensure(); const p = ckt.parts.find(q => { const s = q.type === 'dht' && senseOf(q); return s && s.power && s.pin[1] === n; }); return p ? { t: p.temp ?? 24, h: p.hum ?? 45 } : null; }
};

/* ---------- 파이썬 실행기 ---------- */
let gp = null, out = '', outDirty = true;
const hints = [];
const py = createPython({
  print(t) { out += t; if (out.length > 8000) out = out.slice(-6000); outDirty = true; },
  warn(m) { hints.push(m); showHints(); },
  poll() { if (gp) gp.poll(); },
  clock,
  importHint: n => importHint(n, true), whyMissing: (m, n) => whyMissing(m, n, true)
});
function showHints() {
  const el = $('hint');
  el.hidden = !hints.length;
  el.innerHTML = hints.slice(-3).map(h => '💡 ' + esc(h)).join('<br>');
}

/* ---------- 진짜 보드 안내: 라즈베리파이 4·5 고르기 ---------- */
let board = store.get('board', '5') === '4' ? '4' : '5';
function showBoard() {
  $('realPi').dataset.board = board;
  document.querySelectorAll('#piPick button').forEach(b => b.classList.toggle('on', b.dataset.b === board));
}
document.querySelectorAll('#piPick button').forEach(b => b.addEventListener('click', () => {
  board = b.dataset.b; store.set('board', board); showBoard();
}));
showBoard();

/* ---------- 경고 ---------- */
let running = false;
function pinHint() {
  if (!gp) return '';
  const wired = new Set();
  ckt.wires.forEach(w => [w.a, w.b].forEach(id => { if (/^G\d+$/.test(id)) wired.add(+id.slice(1)); }));
  const mine = gp.pins();
  for (const n of mine) {
    if (wired.has(n)) continue;
    const m = [...wired].find(x => !mine.includes(x) && physOf(x) === n);
    if (m != null) return `코드는 ${josa('GPIO' + n, '을', '를')} 쓰는데, 회로는 실제 ${n}번 핀(GPIO${m})에 이어져 있어요. 코드에는 핀 순서가 아니라 GPIO 번호 ${josa(String(m), '을', '를')} 써요.`;
    return `코드에서 쓰는 GPIO${n}에 아무것도 이어져 있지 않아요. 보드에서 ${pinInfo('G' + n)} 자리를 확인하세요.`;
  }
  return '';
}
function circuitWarn() {
  if (!res) return '';
  if (res.short) return res.short;
  for (let n = 0; n < PI.n; n++) {
    if (pins[n].mode !== 'OUTPUT' && !res.float[n] && res.pinV[n] > 3.6)
      return `GPIO${n} 핀에 5V가 들어가요! 라즈베리파이 핀은 3.3V까지만 버텨서 망가질 수 있어요. 5V 대신 3.3V 핀을 쓰세요.`;
  }
  for (const p of ckt.parts) {
    const s = p.type === 'sonic' && senseOf(p);
    if (s && s.power && s.v > 4 && s.pin[2] != null) return '초음파 센서를 5V에 이으면 Echo에서도 5V가 나와 라즈베리파이 핀이 망가질 수 있어요. VCC를 3.3V(1번 핀)에 이어 주세요.';
  }
  if (running && res.loose && res.loose.length) {
    const r = res.loose[0], minus = r[1] === '-', to = minus ? 'GND' : '3.3V';
    return `${r[0] === 'T' ? '위쪽' : '아래쪽'} ${minus ? '−' : '+'} 줄이 라즈베리파이 ${to}에 이어져 있지 않아요. 그 줄에서 ${to} 핀으로 전선을 하나 이어 주세요.`;
  }
  for (const p of ckt.parts) {
    if (p.type === 'led' && res.leds[p.id] && res.leds[p.id].rev) return 'LED 방향이 반대예요. 긴 다리(+)가 GPIO 핀 쪽으로 가야 해요.';
    if (!running) continue;
    const s = res.servo[p.id];
    if (p.type === 'servo' && s && s.pin != null && !s.power) return '서보 갈색 선은 GND, 빨간 선은 5V에 이어야 움직여요.';
    if (p.type === 'servo' && s && s.pin == null && Object.keys(servos).length) return '서보 주황 선(신호)을 코드에서 쓴 GPIO 핀에 이어 주세요.';
    const e = KINDS[p.type].sensor && senseOf(p);
    if (e && !e.power) return `${KINDS[p.type].name}가 꺼져 있어요. VCC는 ${POWER[p.type]}, GND는 GND에 이어 주세요.`;
  }
  if (!running) return '';
  for (const x of eyes) { const w = eyeWhy(x); if (w) return w; }
  return pinHint();
}
let warnHidden = '';
function showWarn() {
  const w = circuitWarn() || [...notes.values()].pop() || '', el = $('warn');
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

/* ---------- 회로판 ---------- */
const PAL = [['led', 'LED'], ['res', '저항'], ['btn', '버튼'], ['buz', '부저'], ['servo', '서보'],
  ['sonic', '초음파'], ['pir', '움직임'], ['dht', '온습도']];
const DEF = { led: { color: 'red' }, res: { ohms: 330 }, servo: { angle: 90 }, sonic: { dist: 50 }, dht: { temp: 24, hum: 45 } };
let tool = null;
const view = createView($('ckt'), ckt, {
  onChange() { dirty = true; saveCkt(); buildInputs(); commit(); },
  onSelect(s) { renderSel(s); },
  onTool() { tool = null; renderPal(); },
  onLive() { dirty = true; },
  onHover(id) { $('ptip').textContent = id ? pinInfo(id) : ''; },
  msg(t) { $('cmsg').textContent = t; }
}, { board: piBoardSVG(), label: '라즈베리파이와 브레드보드', ledRGB: '74,222,128', ledOff: '#24452e', dcBuzz: true });
function renderPal() {
  $('pal').innerHTML = '<span class="pal-l">부품</span>' + PAL.map(([k, n]) => `${k === 'sonic' ? '<span class="pal-l">센서</span>' : ''}<button class="chip${tool === k ? ' on' : ''}" data-k="${k}" aria-label="${KINDS[k].name}">${n}</button>`).join('');
}
$('pal').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const k = b.dataset.k;
  if (tool === k) { tool = null; view.setTool(null); $('cmsg').textContent = ''; }
  else { tool = k; view.setTool(Object.assign({ type: k }, DEF[k] || {})); $('cmsg').textContent = `브레드보드에서 ${josa(KINDS[k].name, '을', '를')} 놓을 구멍을 누르세요.`; }
  renderPal();
});
const partOf = id => ckt.parts.find(p => p.id === id);
function renderSel(s) {
  const bar = $('selbar');
  const p = s && s.kind === 'part' ? partOf(s.id) : null;
  if (!s || (s.kind === 'part' && !p)) { bar.hidden = true; return; }
  bar.hidden = false;
  const seg = (attr, list, cur) => '<div class="seg sm">' + list.map(([v, n]) => `<button class="${String(v) === String(cur) ? 'on' : ''}" data-${attr}="${v}">${n}</button>`).join('') + '</div>';
  let h = `<b>${s.kind === 'wire' ? '전선' : KINDS[p.type].name}</b>`;
  if (s.kind === 'wire') h += '<small>끝을 끌면 옮길 수 있어요</small>';
  if (p && p.type === 'led') h += seg('color', [['red', '빨강'], ['yellow', '노랑'], ['green', '초록']], p.color);
  if (p && p.type === 'res') h += seg('ohms', [[220, '220Ω'], [330, '330Ω'], [1000, '1kΩ'], [10000, '10kΩ']], p.ohms);
  if (p && KINDS[p.type].sensor) { const t = KINDS[p.type].tags; h += `<small>왼쪽부터 ${(p.flip ? [...t].reverse() : t).join(' · ')}</small>`; }
  if (p && (['led', 'buz', 'servo'].includes(p.type) || KINDS[p.type].sensor)) h += '<button class="btn sm" data-a="flip">뒤집기</button>';
  bar.innerHTML = h + '<span class="spacer"></span><button class="btn sm" data-a="del" title="지우기 (Delete)">지우기</button>';
}
function delSel() {
  const s = view.sel; if (!s) return;
  if (s.kind === 'wire') ckt.wires = ckt.wires.filter(w => w.id !== s.id);
  else ckt.parts = ckt.parts.filter(p => p.id !== s.id);
  view.select(null);
  dirty = true; saveCkt(); buildInputs(); commit();
}
$('selbar').addEventListener('click', e => {
  const b = e.target.closest('button'), s = view.sel;
  if (!b || !s) return;
  if (b.dataset.a === 'del') { delSel(); return; }
  const p = partOf(s.id); if (!p) return;
  if (b.dataset.color) p.color = b.dataset.color;
  if (b.dataset.ohms) p.ohms = +b.dataset.ohms;
  if (b.dataset.a === 'flip') p.flip = !p.flip;
  view.render(); renderSel(s);
  dirty = true; saveCkt(); buildInputs(); commit();
});
const UNIT = { dist: 'cm', temp: '℃', hum: '%' };
function buildInputs() {
  const list = ckt.parts.filter(p => p.type === 'btn' || KINDS[p.type].sensor), cnt = {};
  const bar = (p, k, name, lo, hi, d) => `<span>${name}</span><input type="range" min="${lo}" max="${hi}" value="${p[k] ?? d}" data-id="${p.id}" data-k="${k}" class="grow" aria-label="${name}"><span class="num">${p[k] ?? d}${UNIT[k]}</span>`;
  $('inputs').innerHTML = list.map(p => {
    const n = list.filter(q => q.type === p.type).length > 1 ? ' ' + (cnt[p.type] = (cnt[p.type] || 0) + 1) : '';
    if (p.type === 'btn') return `<div class="inp"><span>버튼${n}</span><button class="btn sm hold" data-id="${p.id}">누르고 있기</button></div>`;
    if (p.type === 'pir') return `<div class="inp"><span>움직임${n}</span><button class="btn sm" data-walk="${p.id}">🚶 사람 지나가기</button></div>`;
    if (p.type === 'sonic') return `<div class="inp">${bar(p, 'dist', '물체 거리' + n, 3, 100, 50)}</div>`;
    return `<div class="inp two">${bar(p, 'temp', '온도' + n, 0, 50, 24)}${bar(p, 'hum', '습도', 20, 90, 45)}</div>`;
  }).join('');
}
const press = (e, v) => {
  const b = e.target.closest('.hold'); if (!b) return;
  const p = partOf(b.dataset.id); if (!p || p.pressed === v) return;
  p.pressed = v; b.classList.toggle('on', v); dirty = true;
  if (v) try { b.setPointerCapture(e.pointerId); } catch (er) { /* 합성 이벤트 */ }
};
$('inputs').addEventListener('click', e => {
  const b = e.target.closest('[data-walk]'), p = b && partOf(b.dataset.walk); if (!p) return;
  p.moving = performance.now() + 3000; dirty = true;   // 진짜 센서도 움직임을 느끼면 몇 초 동안 신호를 냄
});
$('inputs').addEventListener('input', e => {
  const p = partOf(e.target.dataset.id), k = e.target.dataset.k; if (!p || !k) return;
  p[k] = +e.target.value; e.target.nextElementSibling.textContent = p[k] + UNIT[k]; viewDirty = true;
});
$('inputs').addEventListener('pointerdown', e => press(e, true));
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => $('inputs').addEventListener(t, e => press(e, false)));
const LIVE = { pressed: undefined, over: undefined, moving: undefined, ping: undefined, using: undefined };   // 저장하지 않는 것
function saveCkt() {
  ckt.parts.forEach(p => { p.over = false; }); notes.delete('over');
  store.set('ckt-' + MISSIONS[mi].key, { parts: ckt.parts.map(p => Object.assign({}, p, LIVE)), wires: ckt.wires });
}
let zoom = 1;
$('zin').addEventListener('click', () => { zoom = Math.min(2.2, zoom + .4); view.setZoom(zoom); });
$('zout').addEventListener('click', () => { zoom = Math.max(1, zoom - .4); view.setZoom(zoom); });
fitBoard(view, $('ckt'));
$('clearCkt').addEventListener('click', () => {
  if (!ckt.parts.length && !ckt.wires.length) return;
  if (!confirm('회로를 모두 지울까요?')) return;
  ckt.parts = []; ckt.wires = [];
  view.select(null); dirty = true; saveCkt(); buildInputs(); commit();
});

/* ---------- 되돌리기 (Ctrl+Z / Ctrl+Y) ---------- */
let undoS = [], redoS = [], last = null;
const snap = () => JSON.stringify({ parts: ckt.parts.map(p => Object.assign({}, p, LIVE)), wires: ckt.wires });
function commit() {
  const s = snap(); if (s === last) return;
  if (last != null) { undoS.push(last); if (undoS.length > 100) undoS.shift(); }
  redoS = []; last = s;
}
function restore(s) {
  const o = JSON.parse(s), now = new Map(ckt.parts.map(p => [p.id, p]));
  o.parts.forEach(p => { const q = now.get(p.id); if (q) ['angle', 'dist', 'temp', 'hum'].forEach(k => { if (q[k] !== undefined) p[k] = q[k]; }); });
  ckt.parts = o.parts; ckt.wires = o.wires; last = s;
  view.select(null); dirty = true; saveCkt(); buildInputs();
}
function undo() {
  if (!undoS.length) { $('cmsg').textContent = '되돌릴 것이 없어요.'; return; }
  redoS.push(last); restore(undoS.pop()); $('cmsg').textContent = '되돌렸어요. 다시 하려면 Ctrl+Y';
}
function redo() {
  if (!redoS.length) return;
  undoS.push(last); restore(redoS.pop()); $('cmsg').textContent = '다시 했어요.';
}
function resetHistory() { undoS = []; redoS = []; last = snap(); }

document.addEventListener('keydown', e => {
  const t = e.target;
  if (t instanceof Element && t.matches('textarea, select, [contenteditable="true"], input:not([type=range]):not([type=checkbox])')) return;
  const k = e.key, mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && !e.altKey && k.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if (mod || e.altKey) return;
  if ((k === 'Delete' || k === 'Backspace') && view.sel) { e.preventDefault(); delSel(); return; }
  if (k === 'Escape' && view.escape()) e.preventDefault();
});

/* ---------- 코드 (파이썬: 들여쓰기 4칸) ---------- */
const code = $('code');
const ed = pyEditor(code, $('gutter'), $('err'), v => store.set('code-' + MISSIONS[mi].key, v));
const saveCode = ed.flush, showErr = ed.showErr;
$('resetCode').addEventListener('click', () => {
  if (code.value !== MISSIONS[mi].code && !confirm('처음 코드로 되돌릴까요? 지금 코드는 지워져요.')) return;
  code.value = MISSIONS[mi].code; saveCode(); showErr(null);
});

/* ---------- 실행 ---------- */
let runGen = 0, checker = null, t0 = 0;
function syncRunUi() {
  $('run').textContent = running ? '↻ 다시 실행' : '▶ 실행';
  $('stop').disabled = !running;
  document.querySelector('.work.ardu').classList.toggle('running', running);
}
async function run() {
  halt();
  const g = ++runGen;
  notes.clear(); warnHidden = ''; ckt.parts.forEach(p => { p.over = false; });
  out = ''; outDirty = true; hints.length = 0; showHints();
  if (board === '5' && /^[ \t]*(import|from)[ \t]+RPi\b/m.test(code.value)) {
    hints.push('진짜 라즈베리파이 5에서는 RPi.GPIO 코드가 안 돌 수 있어요. gpiozero 방식(LED, Button…)으로 쓰면 4와 5 모두 돼요.'); showHints();
  }
  showErr(null); say('');
  running = true; view.setRunning(true); syncRunUi();
  startAudio();
  const M = MISSIONS[mi];
  checker = M.check ? M.check() : null;
  t0 = performance.now();
  view.render();
  gp = makeGpio(py, hw);
  let err = null;
  try { await py.start(code.value, gp.mods); } catch (e) { err = e; }
  if (g !== runGen) return;
  if (err) showErr(err);
  else {
    out += (out && !out.endsWith('\n') ? '\n' : '') + '— 프로그램이 끝났어요 —\n'; outDirty = true;
    if (gp.callbacks) note('pause', '프로그램이 바로 끝나서 버튼을 눌러도 반응하지 않아요. 맨 끝에 pause()를 써서 프로그램이 기다리게 해 주세요.');
  }
  halt(true);
}
function halt(keepNotes) {
  py.stop();
  runGen++;
  running = false; view.setRunning(false); checker = null;
  resetPins(); syncRunUi();
  if (!keepNotes) gp = null;
}
$('run').addEventListener('click', run);
$('stop').addEventListener('click', () => halt());
$('clearOut').addEventListener('click', () => { out = ''; outDirty = true; });
function say(html, cls) {
  const m = $('msg'), g = $('goal');
  m.className = 'msg' + (cls ? ' ' + cls : ''); m.innerHTML = html || '';
  g.innerHTML = cls === 'ok' ? html : '';
  g.classList.toggle('ok', cls === 'ok'); g.classList.toggle('off', cls !== 'ok');
}
$('goal').addEventListener('click', () => $('goal').classList.add('off'));

// 소리: 음 높이를 정한 소리는 그 높이로, 그냥 켠 부저는 삐 소리
let ac = null, osc = null;
function startAudio() {
  if (!$('sound').checked) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { ac = null; }
}
$('sound').addEventListener('change', () => { if ($('sound').checked) startAudio(); });
function audio() {
  let f = 0;
  if (running && res && !res.short && $('sound').checked) {
    const bs = Object.values(res.buz || {}), b = bs.find(x => x.freq);
    f = b ? Math.min(12000, Math.max(31, b.freq)) : bs.some(x => x.dc) ? 2000 : 0;
  }
  if (!ac) return;
  if (f) {
    if (!osc) {
      osc = ac.createOscillator(); const g = ac.createGain();
      osc.type = 'square'; g.gain.value = 0.035;
      osc.connect(g).connect(ac.destination); osc.start();
    }
    osc.frequency.setValueAtTime(f, ac.currentTime);
  } else if (osc) { osc.stop(); osc.disconnect(); osc = null; }
}

let actOn = 0;
function frame(t) {
  requestAnimationFrame(frame);
  // RPi.GPIO의 느린 PWM: 눈에 보이게 켜고 끄기
  pins.forEach(p => {
    if (!p.slow) return;
    const v = (((t - p.slow.t0) / 1000) * p.slow.f) % 1 < p.slow.dc ? 1 : 0;
    if (v !== p.out) { p.out = v; dirty = true; }
  });
  const now = performance.now();
  ckt.parts.forEach(p => {
    if (p.type === 'pir' && p.moving && now > p.moving) { p.moving = 0; dirty = true; }
    if (p.type !== 'sonic') return;
    const s = senseOf(p), u = !!(running && s && s.power && (eyes.some(x => x.t === s.pin[1] && x.e === s.pin[2]) || now - (p.ping || -1e9) < 700));
    if (u !== !!p.using) { p.using = u; viewDirty = true; }
  });
  ensure();
  const act = running && Math.sin(t / 60) + Math.sin(t / 23) > 0.9 ? 1 : 0;
  if (act !== actOn) { actOn = act; viewDirty = true; }
  if (viewDirty) {
    viewDirty = false;
    view.live(res.short ? null : res, actOn);
    showWarn();
  }
  if (outDirty) {
    outDirty = false;
    const el = $('out');
    el.textContent = out;
    el.scrollTop = el.scrollHeight;
  }
  audio();
  if (running && checker && !ckt.parts.some(p => p.over) && checker({ t: t - t0, now, parts: ckt.parts, res: res.short ? null : res, get last() { return out.trimEnd().split('\n').pop(); } })) {
    checker = null;
    const M = MISSIONS[mi];
    solved[M.key] = true; if (!track.joined()) store.set('solved', solved);
    track.done('rpi', M.key); // 수업에 들어와 있으면 선생님께 기록
    renderMis(); say(M.ok, 'ok');
  }
}

/* ---------- 미션 ---------- */
let grp = 0;          // 0 기본, 1 센서 (자유 실습은 둘 다에 보임)
function renderMis() {
  if (!MISSIONS[mi].both) grp = MISSIONS[mi].sense ? 1 : 0;
  document.querySelectorAll('#grp button').forEach(b => b.classList.toggle('on', +b.dataset.g === grp));
  $('mis').innerHTML = MISSIONS.map((M, i) => (M.both || !!M.sense === !!grp ? `<button class="${i === mi ? 'on' : ''}" data-i="${i}">${M.name}${solved[M.key] ? ' ✓' : ''}</button>` : '')).join('');
}
$('mis').addEventListener('click', e => { const b = e.target.closest('button'); if (b && +b.dataset.i !== mi) setMission(+b.dataset.i); });
$('grp').addEventListener('click', e => {
  const b = e.target.closest('button'), g = b ? +b.dataset.g : grp; if (g === grp) return;
  grp = g;
  const list = MISSIONS.map((M, i) => i).filter(i => !MISSIONS[i].both && !!MISSIONS[i].sense === !!g);
  setMission(list.find(i => !solved[MISSIONS[i].key]) ?? list[0]);   // 아직 안 푼 첫 미션부터
});
let loaded = false;
function setMission(i) {
  halt();
  if (loaded) saveCode();
  loaded = true;
  mi = i; store.set('m', i);
  const M = MISSIONS[i];
  $('mission').textContent = M.text;
  $('wiring').textContent = M.wiring ? '연결: ' + M.wiring : '';
  $('wiring').hidden = !M.wiring;
  const saved = store.get('ckt-' + M.key, null);
  ckt.parts = saved && Array.isArray(saved.parts) ? saved.parts : [];
  ckt.wires = saved && Array.isArray(saved.wires) ? saved.wires : [];
  tool = null; view.setTool(null); renderPal();
  code.value = store.get('code-' + M.key, M.code);
  showErr(null); say(''); $('cmsg').textContent = '';
  notes.clear(); warnHidden = ''; out = ''; outDirty = true; hints.length = 0; showHints();
  dirty = true; buildInputs(); renderMis(); resetHistory();
}

setMission(mi);
requestAnimationFrame(frame);
