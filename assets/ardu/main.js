/* 기술 실습실 · 아두이노 실습 (화면 잇기: 미션, 부품 상자, 코드, 실행, 시리얼 모니터) */
import { Runner, PWM, CodeError } from './interp.js';
import { solve, pinName, KINDS } from './circuit.js';
import { createView } from './view.js';
import { fitBoard } from './fit.js';
import { MISSIONS } from './missions.js';
import * as track from '../track/track.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// 저항을·버튼을 / LED를·부저를 (받침이 있으면 을)
const eul = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? '을' : '를'); };
const store = {
  get(k, d) { try { const v = track.box().getItem('ardu-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { track.box().setItem('ardu-' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } }
};

let mi = store.get('m', 0);
if (!(mi >= 0 && mi < MISSIONS.length)) mi = 0;
const solved = track.joined() ? track.solvedOf('ardu') : store.get('solved', {});
const ckt = { parts: [], wires: [] };

/* ---------- 핀과 회로 ---------- */
const pins = Array.from({ length: 20 }, () => ({}));
const servos = {};
let res = null, dirty = true, viewDirty = true;
const notes = new Map();
function resetPins() {
  pins.forEach(p => Object.assign(p, { mode: 'INPUT', out: 0, duty: null, tone: 0 }));
  Object.keys(servos).forEach(k => delete servos[k]);
  dirty = true;
}
resetPins();
function note(key, text) { if (!notes.has(key)) { notes.set(key, text); showWarn(); } }
function ensure() {
  if (!dirty) return res;
  dirty = false;
  res = solve(ckt, pins, servos);
  if (!res.short) {
    // 저항 없이 이은 LED: 바로 타지는 않으니 켜 둔 채 💥 표시와 경고만 남김(회로를 고치면 사라짐)
    ckt.parts.forEach(p => {
      const l = p.type === 'led' && res.leds[p.id];
      if (!l || l.peak <= 0.025) return;
      p.over = true;
      note('over', `LED에 전류가 너무 많이 흘러요(약 ${Math.round(l.peak * 100) * 10}mA). 오래 켜 두면 LED와 핀이 상해요. 220Ω 저항을 함께 이어 주세요.`);
    });
  }
  viewDirty = true;
  return res;
}

const hw = {
  pinMode(n, m) {
    if (!['INPUT', 'OUTPUT', 'INPUT_PULLUP'].includes(m)) throw new CodeError(null, 'pinMode에는 INPUT, OUTPUT, INPUT_PULLUP 중 하나를 써요.');
    pins[n].mode = m; dirty = true;
  },
  dwrite(n, v) {
    const p = pins[n];
    if (p.mode !== 'OUTPUT') {
      note('pm' + n, `${pinName(n)} 핀에 pinMode(${n < 14 ? n : 'A' + (n - 14)}, OUTPUT)을 빠뜨린 것 같아요.`);
      p.mode = v ? 'INPUT_PULLUP' : 'INPUT';
    }
    p.out = v; p.duty = null; dirty = true;
  },
  dread(n) {
    const p = pins[n];
    if (p.mode === 'OUTPUT') return p.out;
    const r = ensure();
    if (r.short) return 0;
    if (r.float[n]) {
      note('fl' + n, `${pinName(n)} 핀이 어디에도 이어지지 않아 값이 제멋대로 바뀌어요. 10kΩ 저항으로 GND에 잇거나 INPUT_PULLUP을 쓰세요.`);
      return Math.random() < .5 ? 1 : 0;
    }
    return r.pinV[n] > 2.5 ? 1 : 0;
  },
  aread(n) {
    const r = ensure();
    if (r.short) return 0;
    if (r.float[n]) { note('fa' + n, `${pinName(n)} 핀이 어디에도 이어지지 않아 값이 제멋대로 나와요.`); return 200 + Math.floor(Math.random() * 400); }
    return Math.round(clamp(r.pinV[n], 0, 5) / 5 * 1023);
  },
  awrite(n, v) {
    const p = pins[n];
    p.mode = 'OUTPUT';
    if (!PWM.includes(n)) {
      note('pwm' + n, `${pinName(n)} 핀은 analogWrite로 밝기를 조절할 수 없어요. ~ 표시가 있는 3, 5, 6, 9, 10, 11번 핀을 쓰세요.`);
      p.duty = null; p.out = v >= 128 ? 1 : 0;
    } else p.duty = v / 255;
    dirty = true;
  },
  tone(n, f, d) {
    const p = pins[n], g = runGen;
    p.mode = 'OUTPUT'; p.tone = f; dirty = true;
    if (d) setTimeout(() => { if (runGen === g && p.tone === f) { p.tone = 0; dirty = true; } }, d);
  },
  noTone(n) { pins[n].tone = 0; dirty = true; },
  servo(n, a) { if (a == null) delete servos[n]; else servos[n] = a; dirty = true; },
  print(t) {
    serial += t;
    if (serial.length > 6000) serial = serial.slice(-4000);
    serialDirty = true;
  }
};

/* ---------- 경고 ---------- */
let running = false;
function circuitWarn() {
  if (!res) return '';
  if (res.short) return res.short;
  if (running && res.loose && res.loose.length) {
    const r = res.loose[0], minus = r[1] === '-', to = minus ? 'GND' : '5V';
    return `${r[0] === 'T' ? '위쪽' : '아래쪽'} ${minus ? '−' : '+'} 줄이 아두이노 ${to}에 이어져 있지 않아요. 그 줄에서 ${to} 핀으로 전선을 하나 이어 주세요.`;
  }
  for (const p of ckt.parts) {
    if (p.type === 'led' && res.leds[p.id] && res.leds[p.id].rev) return 'LED 방향이 반대예요. 긴 다리(+)가 핀이나 5V 쪽으로 가야 해요.';
    if (!running) continue;
    const s = res.servo[p.id];
    if (p.type === 'servo' && s && s.pin != null && !s.power) return '서보 갈색 선은 GND, 빨간 선은 5V에 이어야 움직여요.';
    if (p.type === 'servo' && s && s.pin == null && Object.keys(servos).length) return '서보 주황 선(신호)을 attach한 핀에 이어 주세요.';
    if (p.type === 'buz' && res.buz[p.id] && res.buz[p.id].dc) return '부저는 digitalWrite가 아니라 tone()으로 소리를 내요.';
  }
  return '';
}
// 경고는 회로판 위에 띄움. 누르면 닫히고, 다른 경고가 생기거나 다시 실행하면 또 나옴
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
const PAL = [['led', 'LED'], ['res', '저항'], ['btn', '버튼'], ['pot', '가변저항'], ['ldr', '조도 센서'], ['buz', '부저'], ['servo', '서보 모터']];
const DEF = { led: { color: 'red' }, res: { ohms: 220 }, pot: { val: .5 }, ldr: { light: .6 }, servo: { angle: 90 } };
let tool = null;
const view = createView($('ckt'), ckt, {
  onChange() { dirty = true; saveCkt(); buildInputs(); commit(); },
  onSelect(s) { renderSel(s); },
  onTool() { tool = null; renderPal(); },
  onLive() { dirty = true; },
  msg(t) { $('cmsg').textContent = t; }
});
function renderPal() {
  $('pal').innerHTML = '<span class="pal-l">부품</span>' + PAL.map(([k, n]) => `<button class="chip${tool === k ? ' on' : ''}" data-k="${k}">${n}</button>`).join('');
}
$('pal').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const k = b.dataset.k;
  if (tool === k) { tool = null; view.setTool(null); $('cmsg').textContent = ''; }
  else { tool = k; view.setTool(Object.assign({ type: k }, DEF[k] || {})); $('cmsg').textContent = `브레드보드에서 ${eul(KINDS[k].name)} 놓을 구멍을 누르세요.`; }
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
  if (p && p.type === 'res') h += seg('ohms', [[220, '220Ω'], [1000, '1kΩ'], [10000, '10kΩ']], p.ohms);
  if (p && ['led', 'buz', 'servo', 'pot'].includes(p.type)) h += '<button class="btn sm" data-a="flip">뒤집기</button>';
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
function buildInputs() {
  const list = ckt.parts.filter(p => ['btn', 'pot', 'ldr'].includes(p.type)), cnt = {};
  $('inputs').innerHTML = list.map(p => {
    const same = list.filter(q => q.type === p.type).length, n = (cnt[p.type] = (cnt[p.type] || 0) + 1);
    const nm = KINDS[p.type].name + (same > 1 ? ' ' + n : '');
    if (p.type === 'btn') return `<div class="inp"><span>${nm}</span><button class="btn sm hold" data-id="${p.id}">누르고 있기</button></div>`;
    if (p.type === 'pot') return `<div class="inp"><span>${nm}</span><input type="range" min="0" max="100" value="${Math.round((p.val ?? .5) * 100)}" data-id="${p.id}" class="grow" aria-label="${nm} 돌리기"></div>`;
    return `<div class="inp"><span>${nm}</span><span class="dim">🌙</span><input type="range" min="0" max="100" value="${Math.round((p.light ?? .6) * 100)}" data-id="${p.id}" class="grow" aria-label="${nm} 밝기"><span>☀️</span></div>`;
  }).join('');
}
$('inputs').addEventListener('input', e => {
  const p = partOf(e.target.dataset.id); if (!p) return;
  if (p.type === 'pot') p.val = e.target.value / 100; else p.light = e.target.value / 100;
  dirty = true; view.render();
});
$('inputs').addEventListener('change', () => saveCkt());
const press = (e, v) => {
  const b = e.target.closest('.hold'); if (!b) return;
  const p = partOf(b.dataset.id); if (!p || p.pressed === v) return;
  p.pressed = v; b.classList.toggle('on', v); dirty = true;
  if (v) try { b.setPointerCapture(e.pointerId); } catch (er) { /* 합성 이벤트 */ }
};
$('inputs').addEventListener('pointerdown', e => press(e, true));
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => $('inputs').addEventListener(t, e => press(e, false)));
function saveCkt() {
  // 회로가 바뀌면 💥 표시를 지우고 다시 따짐(아직 전류가 많으면 바로 다시 뜸)
  ckt.parts.forEach(p => { p.over = false; }); notes.delete('over');
  store.set('ckt-' + MISSIONS[mi].key, { parts: ckt.parts.map(p => Object.assign({}, p, { pressed: undefined, over: undefined })), wires: ckt.wires });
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

/* ---------- 되돌리기 (Ctrl+Z / Ctrl+Y). 가변저항·조도 막대는 조작이라 기록하지 않음 ---------- */
let undoS = [], redoS = [], last = null;
const KEEP = ['val', 'light', 'angle'];
const snap = () => JSON.stringify({ parts: ckt.parts.map(p => Object.assign({}, p, { pressed: undefined, over: undefined })), wires: ckt.wires });
function commit() {
  const s = snap(); if (s === last) return;
  if (last != null) { undoS.push(last); if (undoS.length > 100) undoS.shift(); }
  redoS = []; last = s;
}
function restore(s) {
  const o = JSON.parse(s), now = new Map(ckt.parts.map(p => [p.id, p]));
  o.parts.forEach(p => { const q = now.get(p.id); if (q) KEEP.forEach(k => { if (q[k] !== undefined) p[k] = q[k]; }); });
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

/* ---------- 단축키 (코드 칸에서 글을 쓸 때는 쓰지 않음) ---------- */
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

/* ---------- 코드 ---------- */
const code = $('code');
code.setAttribute('wrap', 'off');
let errLine = null, saveT = 0;
function gutter() {
  const n = code.value.split('\n').length;
  $('gutter').innerHTML = Array.from({ length: n }, (_, i) => i + 1 === errLine ? `<b>${i + 1}</b>` : i + 1).join('\n');
  $('gutter').scrollTop = code.scrollTop;
}
function saveCode() { clearTimeout(saveT); store.set('code-' + MISSIONS[mi].key, code.value); }
code.addEventListener('input', () => { gutter(); clearTimeout(saveT); saveT = setTimeout(saveCode, 500); });
code.addEventListener('scroll', () => { $('gutter').scrollTop = code.scrollTop; });
code.addEventListener('keydown', e => {
  if (e.isComposing) return;
  const ins = t => { if (!document.execCommand('insertText', false, t)) { code.setRangeText(t, code.selectionStart, code.selectionEnd, 'end'); code.dispatchEvent(new Event('input')); } };
  if (e.key === 'Tab') { e.preventDefault(); ins('  '); }
  else if (e.key === 'Enter') {
    const line = code.value.slice(0, code.selectionStart).split('\n').pop();
    e.preventDefault();
    ins('\n' + line.match(/^\s*/)[0] + (/\{\s*$/.test(line) ? '  ' : ''));
  }
});
function showErr(e) {
  const el = $('err');
  if (!e) { el.hidden = true; errLine = null; gutter(); return; }
  errLine = e.line || null;
  el.hidden = false;
  el.textContent = (errLine ? `${errLine}번째 줄: ` : '') + e.message;
  gutter();
  if (errLine) code.scrollTop = Math.max(0, (errLine - 3) * parseFloat(getComputedStyle(code).lineHeight));
}
$('resetCode').addEventListener('click', () => {
  if (code.value !== MISSIONS[mi].code && !confirm('처음 코드로 되돌릴까요? 지금 코드는 지워져요.')) return;
  code.value = MISSIONS[mi].code; saveCode(); showErr(null);
});

/* ---------- 실행 ---------- */
const runner = new Runner(hw);
let runGen = 0, checker = null, t0 = 0, serial = '', serialDirty = true;
function syncRunUi() {
  $('run').textContent = running ? '↻ 다시 실행' : '▶ 실행';
  $('stop').disabled = !running;
  document.querySelector('.work.ardu').classList.toggle('running', running);
}
async function run() {
  halt();
  const gen = ++runGen;
  notes.clear(); warnHidden = ''; ckt.parts.forEach(p => { p.over = false; });
  serial = ''; serialDirty = true;
  showErr(null); say('');
  running = true; view.setRunning(true); syncRunUi();
  startAudio();
  const M = MISSIONS[mi];
  checker = M.check && !solved[M.key + '@run'] ? M.check() : null;
  t0 = performance.now();
  view.render();
  try { await runner.start(code.value); } catch (e) { if (gen === runGen) showErr(e instanceof CodeError ? e : new CodeError(null, String(e && e.message || e))); }
  if (gen === runGen) halt();
}
function halt() {
  runner.stop();
  runGen++;
  running = false; view.setRunning(false); checker = null;
  resetPins(); syncRunUi();
}
$('run').addEventListener('click', run);
$('stop').addEventListener('click', halt);
$('clearSerial').addEventListener('click', () => { serial = ''; serialDirty = true; });
// 아래 글상자와 함께, 성공은 회로판 위에도 띄워요
function say(html, cls) {
  const m = $('msg'), g = $('goal');
  m.className = 'msg' + (cls ? ' ' + cls : ''); m.innerHTML = html || '';
  g.innerHTML = cls === 'ok' ? html : '';
  g.classList.toggle('ok', cls === 'ok'); g.classList.toggle('off', cls !== 'ok');
}
$('goal').addEventListener('click', () => $('goal').classList.add('off'));

// 소리
let ac = null, osc = null;
function startAudio() {
  if (!$('sound').checked) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { ac = null; }
}
$('sound').addEventListener('change', () => { if ($('sound').checked) startAudio(); });
function audio() {
  let f = 0;
  if (running && res && !res.short && $('sound').checked) { const b = Object.values(res.buz || {}).find(x => x.freq); if (b) f = clamp(b.freq, 31, 12000); }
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

function frame(t) {
  requestAnimationFrame(frame);
  ensure();
  if (viewDirty) {
    viewDirty = false;
    const p13 = pins[13];
    const l = p13.mode === 'OUTPUT' ? (p13.duty != null ? p13.duty : p13.out) : 0;
    view.live(res.short ? null : res, l);
    showWarn();
  }
  if (serialDirty) {
    serialDirty = false;
    const el = $('serial');
    el.textContent = serial;
    el.scrollTop = el.scrollHeight;
  }
  audio();
  // LED에 전류가 너무 많은 동안은 성공으로 치지 않음(저항을 이어야 인정)
  if (running && checker && !ckt.parts.some(p => p.over) && checker({ t: t - t0, parts: ckt.parts, res: res.short ? null : res })) {
    checker = null;
    const M = MISSIONS[mi];
    solved[M.key] = true; if (!track.joined()) store.set('solved', solved);
    track.done('ardu', M.key); // 수업에 들어와 있으면 선생님께 기록
    renderMis(); say(M.ok, 'ok');
  }
}

/* ---------- 미션 ---------- */
function renderMis() {
  $('mis').innerHTML = MISSIONS.map((M, i) => `<button class="${i === mi ? 'on' : ''}" data-i="${i}">${M.name}${solved[M.key] ? ' ✓' : ''}</button>`).join('');
}
$('mis').addEventListener('click', e => { const b = e.target.closest('button'); if (b && +b.dataset.i !== mi) setMission(+b.dataset.i); });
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
  notes.clear(); warnHidden = ''; serial = ''; serialDirty = true;
  dirty = true; buildInputs(); renderMis(); resetHistory();
}

setMission(mi);
requestAnimationFrame(frame);
