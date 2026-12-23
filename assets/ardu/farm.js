/* 기술 실습실 · 스마트팜 (화면 잇기: 탭, 코드 미션, 키우기 게임, 계기판) */
import { Runner, PWM, CodeError } from './interp.js';
import { SPRING, WEATHER, HEADS, newFarm, step, status, result } from './farm-sim.js';
import { FW, FH, drawFarm, drawChart } from './farm-draw.js';
import { MISSIONS, FREE_WX } from './farm-missions.js';
import * as track from '../track/track.js';
import { makeEditor } from './editor.js';

const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = track.box().getItem('farm-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { track.box().setItem('farm-' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } }
};
const won = n => n.toLocaleString('ko-KR') + '원';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let tab = store.get('tab', 'code') === 'game' ? 'game' : 'code';
let mi = store.get('m', 0);
if (!(mi >= 0 && mi < MISSIONS.length)) mi = 0;
const solved = track.joined() ? track.solvedOf('farm') : store.get('solved', {});
let wx = store.get('wx', 'S');
if (!FREE_WX[wx]) wx = 'S';
let fast = !!store.get('fast', false);
const rules = Object.assign({ pump: true, pumpV: 40, fan: true, fanV: 26, led: false, ledV: 40, ledDay: true }, store.get('rules', {}));
let best = store.get('best', null);

/* ---------- 온실 ---------- */
let farm = null, running = false, simT = performance.now(), lastHint = '';
// 1초에 흐르는 시간(h). 코드는 실제 시간으로 센서를 읽으니, 코드 탭은 빠르게 돌리지 않아요(빨라지면 사이사이 온도가 훌쩍 뛰어요)
const rate = () => (tab === 'game' ? (fast ? 48 : 12) : 1);
function fresh() {
  if (tab === 'game') farm = newFarm({ days: SPRING, m: 55 });
  else {
    const M = MISSIONS[mi];
    farm = newFarm(Object.assign({ days: M.free ? FREE_WX[wx].days : M.days }, M.start || {}));
  }
  simT = performance.now(); dayK = -1; chartKey = '';
}
const DT = .02;
function advance() {
  const now = performance.now();
  if (!running) { simT = now; return; }
  if (now - simT > 250) simT = now - 250;
  const r = rate();
  let n = Math.floor((now - simT) / 1000 * r / DT);
  simT += n * DT / r * 1000;
  while (n-- > 0 && running) {
    if (tab === 'game') applyRules();
    step(farm, DT);
    judge();
  }
}

/* ---------- 핀: 펌프 7, 환풍기 8, 조명 9(~), 센서 A0·A1·A2 ---------- */
const pins = Array.from({ length: 20 }, () => ({}));
function devices() {
  if (tab !== 'code' || !farm) return;
  farm.pump = pins[7].out ? 1 : 0;
  farm.fan = pins[8].out ? 1 : 0;
  farm.led = pins[9].duty != null ? pins[9].duty : pins[9].out ? 1 : 0;
}
function resetPins() { pins.forEach(p => Object.assign(p, { mode: 'INPUT', out: 0, duty: null })); devices(); }
resetPins();

/* ---------- 알림 ---------- */
const notes = new Map();
const note = (k, t) => { if (!notes.has(k)) notes.set(k, t); };
let warnHidden = '';
function showWarn() {
  const w = running && tab === 'code' ? [...notes.values()].pop() || '' : '', el = $('warn');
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
// 아래 글상자와 함께 온실 위에도 띄워요(성공은 초록, 도움말은 💡)
function say(html, cls) {
  const m = $(tab === 'game' ? 'gmsg' : 'msg'), g = $('goal');
  m.className = 'msg' + (cls ? ' ' + cls : ''); m.innerHTML = html || '';
  g.className = 'goal-msg top' + (cls ? ' ' + cls : '') + (html ? '' : ' off');   // 위쪽(하늘)에 띄워 상추를 가리지 않게
  g.innerHTML = html ? (cls === 'ok' ? html : '💡 ' + html) : '';
}
$('goal').addEventListener('click', () => $('goal').classList.add('off'));

/* ---------- 코드가 부르는 하드웨어 ---------- */
let serial = '', serialDirty = true;
const noise = a => (Math.random() - .5) * 2 * a;
const hw = {
  pinMode(n, m) {
    if (!['INPUT', 'OUTPUT', 'INPUT_PULLUP'].includes(m)) throw new CodeError(null, 'pinMode에는 INPUT, OUTPUT, INPUT_PULLUP 중 하나를 써요.');
    pins[n].mode = m;
  },
  dwrite(n, v) {
    advance();
    const p = pins[n];
    if (p.mode !== 'OUTPUT' && [7, 8, 9].includes(n)) note('pm' + n, `${n}번 핀에 pinMode(${n}, OUTPUT)을 빠뜨린 것 같아요.`);
    p.out = v; p.duty = null; devices();
  },
  dread(n) {
    advance();
    if (pins[n].mode === 'OUTPUT') return pins[n].out;
    note('dr', '디지털 핀에는 센서가 이어져 있지 않아요. 센서는 analogRead(A0), analogRead(A1), analogRead(A2)로 읽어요.');
    return 0;
  },
  aread(n) {
    advance();
    if (n === 14) return Math.round(clamp(farm.m * 10.23 + noise(4), 0, 1023));
    if (n === 15) return Math.round(clamp(farm.T * 1023 / 500 + noise(1), 0, 1023));
    if (n === 16) return Math.round(clamp(farm.sun * 1023 + noise(4), 0, 1023));
    note('na' + n, `A${n - 14} 핀에는 아무것도 이어져 있지 않아요. 센서는 A0(흙 물기), A1(온도), A2(빛)예요.`);
    return Math.floor(Math.random() * 40);
  },
  awrite(n, v) {
    advance();
    const p = pins[n];
    p.mode = 'OUTPUT';
    if (PWM.includes(n)) p.duty = v / 255;
    else {
      note('pwm' + n, `${n}번 핀은 analogWrite를 쓸 수 없어요. 펌프(7번)와 환풍기(8번)는 digitalWrite로 켜고 꺼요.`);
      p.duty = null; p.out = v >= 128 ? 1 : 0;
    }
    devices();
  },
  tone() { note('tone', '이 온실에는 부저가 없어요.'); },
  noTone() {},
  servo() { note('servo', '이 온실에는 서보 모터가 없어요.'); },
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
let runGen = 0;
function syncRunUi() {
  $('run').textContent = running && tab === 'code' ? '↻ 다시 실행' : '▶ 실행';
  $('stop').disabled = !(running && tab === 'code');
  $('grow').textContent = running && tab === 'game' ? '↻ 처음부터' : '▶ 키우기 시작';
  $('gstop').disabled = !(running && tab === 'game');
  document.querySelector('.work.ardu').classList.toggle('running', running);
}
function begin() {
  halt();
  notes.clear(); warnHidden = ''; lastHint = '';
  say('');
  fresh();
  running = true; syncRunUi();
}
async function run() {
  begin();
  const gen = ++runGen;
  serial = ''; serialDirty = true;
  editor.showErr(null);
  try { await runner.start(editor.value); } catch (e) { if (gen === runGen) editor.showErr(e instanceof CodeError ? e : new CodeError(null, String(e && e.message || e))); }
  if (gen === runGen) halt();
}
function halt() {
  runner.stop(); runGen++;
  running = false;
  resetPins();
  if (farm) farm.pump = farm.fan = farm.led = 0;
  syncRunUi();
}
$('run').addEventListener('click', run);
$('stop').addEventListener('click', halt);
$('grow').addEventListener('click', begin);
$('gstop').addEventListener('click', halt);
$('clearSerial').addEventListener('click', () => { serial = ''; serialDirty = true; });

/* ---------- 성공·실패 ---------- */
function judge() {
  if (tab === 'game') {
    if (farm.dead || farm.t >= 6 + 24 * 30) { finishGame(); return; }
    const [st, cls] = status(farm);
    if (cls === 'bad' && farm.hp < 75 && lastHint !== st) { lastHint = st; say(`상추가 ${st}. 키우는 중에도 규칙을 바꿀 수 있어요.`); }
    return;
  }
  const M = MISSIONS[mi];
  if (farm.dead) { halt(); say('상추가 시들어 죽었어요. 흙 물기와 온도를 살펴보세요.'); return; }
  if (M.free) return;
  const why = M.fail(farm);
  if (why) { halt(); say(why); return; }
  if (farm.t >= 6 + 24 * M.len) {
    farm.ended = true; halt();
    solved[M.key] = true; if (!track.joined()) store.set('solved', solved);
    track.done('farm', M.key); // 수업에 들어와 있으면 선생님께 기록
    renderMis();
    say(typeof M.ok === 'function' ? M.ok(farm) : M.ok, 'ok');
  }
}
function finishGame() {
  if (!farm.dead) farm.ended = true;
  halt();
  if (farm.dead) { say(`상추가 ${farm.k + 1}일째에 모두 시들었어요. 규칙을 바꿔 다시 키워 보세요.`); return; }
  const r = result(farm), top = best == null || r.net > best;
  if (top) { best = r.net; store.set('best', best); showBest(); }
  say(`30일 끝! 상추 ${r.kg.toFixed(1)}kg을 ${won(r.sale)}에 팔았어요.${top ? ' 🏆 최고 기록!' : ''}<br><span class="sub">물값 ${won(r.wc)} · 전기값 ${won(r.ec)} → 남은 돈 <b>${won(r.net)}</b></span>`, 'ok');
}
function showBest() { $('gbest').textContent = best == null ? '' : `최고 기록 ${won(best)}`; }

/* ---------- 키우기 게임 규칙 ---------- */
function applyRules() {
  farm.pump = rules.pump && farm.m < rules.pumpV ? 1 : 0;
  farm.fan = rules.fan && farm.T > rules.fanV ? 1 : 0;
  farm.led = rules.led && farm.sun * 100 < rules.ledV && (!rules.ledDay || (farm.h >= 6 && farm.h < 20)) ? 1 : 0;
}
function renderRules() {
  [['Pump', 'pump', '%'], ['Fan', 'fan', '°C'], ['Led', 'led', '%']].forEach(([K, k, u]) => {
    $('r' + K).checked = rules[k];
    $('v' + K).value = rules[k + 'V']; $('v' + K).disabled = !rules[k];
    $('t' + K).textContent = rules[k + 'V'] + u;
    $('row' + K).classList.toggle('off', !rules[k]);
  });
  $('rDay').checked = rules.ledDay; $('rDay').disabled = !rules.led;
}
[['Pump', 'pump'], ['Fan', 'fan'], ['Led', 'led']].forEach(([K, k]) => {
  $('r' + K).addEventListener('change', e => { rules[k] = e.target.checked; store.set('rules', rules); renderRules(); });
  $('v' + K).addEventListener('input', e => { rules[k + 'V'] = +e.target.value; store.set('rules', rules); renderRules(); });
});
$('rDay').addEventListener('change', e => { rules.ledDay = e.target.checked; store.set('rules', rules); });

/* ---------- 그리기 ---------- */
const cv = $('farm'), g = cv.getContext('2d'), ch = $('chart'), cg = ch.getContext('2d');
function fit(c, h) {
  const w = c.clientWidth, dpr = window.devicePixelRatio || 1;
  if (!w) return false;
  const W2 = Math.round(w * dpr), H2 = Math.round((h ? h(w) : c.clientHeight) * dpr);
  if (c.width !== W2 || c.height !== H2) { c.width = W2; c.height = H2; return true; }
  return false;
}
let chartKey = '', dayK = -1;
const last = {};
const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function frame() {
  requestAnimationFrame(frame);
  advance();
  fit(cv, w => w * FH / FW);
  const k = cv.width / FW;
  g.setTransform(k, 0, 0, k, 0, 0);
  drawFarm(g, farm, { pins: tab === 'code' });
  // 그래프는 바뀔 때만
  const resized = fit(ch), key = farm.hist.length + ':' + tab + ':' + ch.width;
  if (resized || key !== chartKey) {
    chartKey = key;
    const dpr = window.devicePixelRatio || 1;
    cg.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawChart(cg, ch.width / dpr, ch.height / dpr, farm, tab === 'game' ? 720 : 48);
  }
  // 시계·날씨·계기판
  const hh = Math.floor(farm.h), mm = Math.floor((farm.h - hh) * 6) * 10;
  put('clock', farm.ended ? `${farm.k}일 끝` : `${farm.k + 1}일째 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`);
  const w = WEATHER[farm.days[(farm.ended ? farm.k - 1 : farm.k) % farm.days.length]] || WEATHER.S;
  put('wxNow', `${w.icon} ${w.name}`);
  if (dayK !== farm.k) { dayK = farm.k; renderDays(); }
  const code = tab === 'code';
  put('dM', Math.round(farm.m) + '%'); put('rM', code ? 'A0 ≈ ' + Math.round(farm.m * 10.23) : '');
  put('dT', farm.T.toFixed(1) + '°C'); put('rT', code ? 'A1 ≈ ' + Math.round(farm.T * 1023 / 500) : '');
  put('dS', Math.round(farm.sun * 100) + '%'); put('rS', code ? 'A2 ≈ ' + Math.round(farm.sun * 1023) : '');
  put('dG', Math.round(farm.g) + ' g');
  const [st, cls] = status(farm);
  put('dH', st); $('dH').className = 'st ' + cls;
  if (!code) {
    put('gKg', (HEADS * farm.g / 1000).toFixed(1) + ' kg');
    put('gW', Math.round(farm.water) + ' L');
    put('gE', farm.kwh.toFixed(1) + ' kWh');
  }
  showWarn();
  if (serialDirty) { serialDirty = false; const el = $('serial'); el.textContent = serial; el.scrollTop = el.scrollHeight; }
}
function renderDays() {
  const d = farm.days, el = $('days');
  el.hidden = d.length < 2;
  if (el.hidden) return;
  el.innerHTML = [...d].map((c, i) => `<i class="${i === farm.k ? 'now' : i < farm.k ? 'past' : ''}" title="${i + 1}일째 ${(WEATHER[c] || WEATHER.S).name}">${(WEATHER[c] || WEATHER.S).icon}</i>`).join('');
}

/* ---------- 탭·미션 ---------- */
function renderMis() {
  $('mis').innerHTML = MISSIONS.map((M, i) => `<button class="${i === mi ? 'on' : ''}" data-i="${i}">${M.name}${solved[M.key] ? ' ✓' : ''}</button>`).join('');
}
$('mis').addEventListener('click', e => { const b = e.target.closest('button'); if (b && +b.dataset.i !== mi) setMission(+b.dataset.i); });
function renderWx() {
  const show = tab === 'code' && MISSIONS[mi].free;
  $('wxs').hidden = !show;
  if (show) $('wxs').innerHTML = '<span class="pal-l">날씨</span>' + Object.entries(FREE_WX).map(([k, v]) => `<button class="chip${k === wx ? ' on' : ''}" data-k="${k}">${v.name}</button>`).join('');
}
$('wxs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.dataset.k === wx) return;
  halt(); wx = b.dataset.k; store.set('wx', wx); fresh(); renderWx(); renderDays(); say('');
});
let loaded = false;
function setMission(i) {
  halt();
  if (loaded) editor.save();
  loaded = true;
  mi = i; store.set('m', i);
  const M = MISSIONS[i];
  $('mission').textContent = M.text;
  editor.set(store.get('code-' + M.key, M.code));
  editor.showErr(null);
  notes.clear(); serial = ''; serialDirty = true;
  fresh(); say('');
  renderMis(); renderWx(); renderDays();
}
function setTab(t) {
  halt();
  tab = t; store.set('tab', t);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  $('misRow').hidden = t !== 'code';
  $('codeSide').hidden = t !== 'code';
  $('gameSide').hidden = t !== 'game';
  $('fast').hidden = t !== 'game';
  fresh(); say(''); renderWx(); renderDays(); syncRunUi();
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.t !== tab) setTab(b.dataset.t); });
function syncFast() { $('fast').classList.toggle('on', fast); $('fast').setAttribute('aria-pressed', String(fast)); }
$('fast').addEventListener('click', () => { advance(); fast = !fast; store.set('fast', fast); syncFast(); });

setMission(mi);
setTab(tab);
renderRules(); showBest(); syncFast();
requestAnimationFrame(frame);
