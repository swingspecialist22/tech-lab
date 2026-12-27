/* 기술 실습실 · 라즈베리파이 GPIO 라이브러리 (gpiozero, RPi.GPIO 중 수업에 쓰는 부분)
   부품을 만들면 회로판의 핀 상태(hw)를 바꾸고, 버튼 콜백·깜빡이기는 실행기의 따로 도는 차례(rt.spawn)로 돌린다. */
import { BF, Fl, Mod, E, P, num, nv, isNum, isInt, truthy, repr, wantsArg, josa } from './py.js';
import { bcmOfPhys, PI_PINS } from './board.js';

export const ZERO_OK = ['LED', 'PWMLED', 'Button', 'Buzzer', 'TonalBuzzer', 'Servo', 'AngularServo'];
// 회로판에 센서가 있는 실습(파이썬으로 부품 제어)에서만 씀
const ZERO_SENSE = ['DistanceSensor', 'MotionSensor'];
const ZERO_OTHER = ['MotionSensor', 'LightSensor', 'DistanceSensor', 'LineSensor', 'RGBLED', 'Motor', 'Robot', 'PhaseEnableMotor', 'TrafficLights',
  'LEDBoard', 'LEDBarGraph', 'MCP3008', 'MCP3004', 'DigitalInputDevice', 'DigitalOutputDevice', 'OutputDevice', 'InputDevice', 'PWMOutputDevice', 'CPUTemperature', 'TimeOfDay'];
// 이름을 import 없이 썼을 때 알려 줄 말
export function importHint(name, sense) {
  if (ZERO_OK.includes(name) || (sense && ZERO_SENSE.includes(name))) return `${josa(name, '을', '를')} 쓰려면 맨 위에 from gpiozero import ${name} 줄을 먼저 써 주세요.`;
  if (sense && (name === 'board' || name === 'adafruit_dht')) return `쓰기 전에 import ${name}를 먼저 써 주세요.`;
  const eye = sense && { sensor: 'DistanceSensor(echo=24, trigger=23)', pir: 'MotionSensor(4)', dht: 'adafruit_dht.DHT11(board.D4)' }[name];
  if (eye) return `쓰기 전에 ${name} = ${eye}처럼 센서를 먼저 만들어 주세요.`;
  const dev = { led: 'LED(17)', button: 'Button(2)', btn: 'Button(2)', buzzer: 'Buzzer(18)', bz: 'TonalBuzzer(18)', servo: 'AngularServo(18)', red: 'LED(22)', yellow: 'LED(27)', green: 'LED(17)' }[name];
  if (dev) return `쓰기 전에 ${name} = ${dev}처럼 부품을 먼저 만들어 주세요.`;
  return '';
}
export function whyMissing(mod, name, sense) {
  if (mod === 'gpiozero' && ZERO_OTHER.includes(name)) return `이 실습에서는 ${name}를 쓸 수 없어요. 쓸 수 있는 것: ${[...ZERO_OK, ...(sense ? ZERO_SENSE : [])].join(', ')}`;
  return '';
}
const label = n => { const p = PI_PINS.find(q => q.phys === n); return p ? p.label : ''; };

export function makeGpio(rt, hw) {
  const used = new Map();          // GPIO 번호 → 부품
  const watch = [];                // 버튼처럼 바뀌는 순간을 살피는 것
  let callbacks = 0;

  function claim(n, dev) {
    const u = used.get(n);
    if (u) throw E('GPIOPinInUse', `GPIO${n} 핀은 이미 ${u.pyType ? josa(u.pyType, '이', '가') : 'GPIO.setup()이'} 쓰고 있어요. 한 핀에는 부품 하나만 만들어요.`);
    used.set(n, dev);
  }
  function pinArg(v, cls) {
    let n;
    if (typeof v === 'string') {
      const t = v.trim(), b = /^(?:BOARD|J8:)(\d+)$/i.exec(t), m = /^(?:GPIO|BCM)?(\d+)$/i.exec(t);
      if (b) { n = bcmOfPhys(+b[1]); if (n == null) throw E('PinInvalidPin', `실제 ${b[1]}번 핀은 ${label(+b[1]) || '없는 핀'}이라 쓸 수 없어요.`); }
      else if (m) n = +m[1];
      else throw E('PinInvalidPin', `핀 이름을 알 수 없어요: ${repr(v)}. ${cls}(17)처럼 GPIO 번호를 써 주세요.`);
    } else if (v === null || v === undefined) throw E('GPIOPinMissing', `${cls}()에 핀 번호를 넣어 주세요. 예: ${cls}(17)`);
    else if (isInt(v)) n = nv(v);
    else throw E('TypeError', `핀 번호는 정수로 써요. 예: ${cls}(17)`);
    if (n < 0 || n > 27) {
      const b = n >= 1 && n <= 40 ? bcmOfPhys(n) : null;
      throw E('PinInvalidPin', `${josa('GPIO' + n, '은', '는')} 없어요. GPIO 번호는 2~27을 써요.` +
        (b != null ? ` 실제 ${n}번 핀은 ${josa('GPIO' + b, '이에요', '예요')}. ${cls}(${b})처럼 써 주세요.` : n >= 1 && n <= 40 ? ` 실제 ${n}번 핀은 ${label(n)}이라 부품을 이을 수 없어요.` : ''));
    }
    return n;
  }
  const fire = (cb, dev) => { if (cb) rt.spawn(cb, wantsArg(cb) ? [dev] : []); };
  const setCb = (dev, key, name) => ({
    get() { return dev[key] || null; },
    set(v) {
      if (v === null) rt.warn(`${rt.line}번째 줄: ${name}에 None이 들어갔어요. led.on()처럼 ( )를 붙이면 그 자리에서 한 번 실행되고 None이 들어가요. ( ) 없이 led.on처럼 써 주세요.`);
      else if (!(v instanceof BF || (v && v.code))) throw E('BadEventHandler', `${name}에는 함수를 넣어요. 예: button.${name} = led.on`);
      if (v && !dev[key]) callbacks++;
      dev[key] = v;
    }
  });
  const timeArg = (v, what) => { const s = num(v, what); if (s < 0) throw E('ValueError', `${what}은 0 이상이어야 해요.`); return s; };

  class Dev {
    constructor(type, pin, hint) { this.pyType = type; this.pin = pin; this.hint = hint; this.m = {}; this.closed = false; this.bg = null; }
    pyGet(name) {
      const d = this.m[name];
      if (d === undefined) return undefined;
      if (typeof d === 'function') return new BF(name, (a, k) => { this.check(name); return d(a, k); });
      if (d.gen) return new BF(name, (a, k) => { this.check(name); return d.gen(a, k); }, true);
      return d.get ? d.get() : undefined;
    }
    pySet(name, v) { const d = this.m[name]; if (d && d.set) { this.check(name); d.set(v); return true; } return false; }
    pyNames() { return Object.keys(this.m); }
    check(name) { if (this.closed && name !== 'close') throw E('GPIODeviceClosed', `${this.pyType}는 이미 close()로 닫았어요.`); }
    stopBg() { if (this.bg) { rt.kill(this.bg); this.bg = null; } }
    close() { this.stopBg(); if (!this.closed) { this.closed = true; used.delete(this.pin); hw.release(this.pin); } return null; }
    repr() { return `<gpiozero.${this.pyType} object on pin GPIO${this.pin}${this.closed ? ', closed' : ''}>`; }
  }

  /* 켜고 끄는 부품: LED, Buzzer */
  function digitalOut(type, a, k, hint, extra) {
    const o = P(type, a, k, ['pin', 'active_high', 'initial_value', 'pin_factory'], { active_high: true, initial_value: false, pin_factory: null });
    const pin = pinArg(o.pin, type), d = new Dev(type, pin, hint), hi = truthy(o.active_high);
    claim(pin, d);
    let v = 0;
    const put = x => { v = x ? 1 : 0; hw.write(pin, hi ? v : 1 - v); };
    hw.mode(pin, 'OUTPUT'); put(truthy(o.initial_value));
    function* blinkGen(on, off, n) {
      for (let i = 0; n == null || i < n; i++) { put(1); yield { sleep: on }; put(0); yield { sleep: off }; }
    }
    const blinker = name => ({
      gen: function* (aa, kk) {
        const q = P(name, aa, kk, ['on_time', 'off_time', 'n', 'background'], { on_time: 1, off_time: 1, n: null, background: true });
        d.stopBg();
        const g = blinkGen(timeArg(q.on_time, 'on_time'), timeArg(q.off_time, 'off_time'), q.n == null ? null : nv(q.n));
        if (truthy(q.background)) { d.bg = rt.spawnJs(g); return null; }
        yield* g;
        return null;
      }
    });
    Object.assign(d.m, {
      on: () => { d.stopBg(); put(1); return null; },
      off: () => { d.stopBg(); put(0); return null; },
      toggle: () => { d.stopBg(); put(!v); return null; },
      [type === 'Buzzer' ? 'beep' : 'blink']: blinker(type === 'Buzzer' ? 'beep' : 'blink'),
      value: { get: () => v, set: x => { d.stopBg(); put(truthy(x)); } },
      [type === 'Buzzer' ? 'is_active' : 'is_lit']: { get: () => v === 1 },
      is_active: { get: () => v === 1 },
      pin: { get: () => `GPIO${pin}` },
      close: () => d.close()
    }, extra || {});
    return d;
  }

  /* 밝기 조절 LED */
  function pwmLed(a, k) {
    const o = P('PWMLED', a, k, ['pin', 'active_high', 'initial_value', 'frequency', 'pin_factory'], { active_high: true, initial_value: 0, frequency: 100, pin_factory: null });
    const pin = pinArg(o.pin, 'PWMLED'), d = new Dev('PWMLED', pin, 'PWMLED는 value(0~1), on(), off(), pulse(), blink()를 써요.'), hi = truthy(o.active_high);
    claim(pin, d);
    let v = 0;
    const put = x => { v = Math.min(1, Math.max(0, x)); hw.pwm(pin, hi ? v : 1 - v); };
    const val = x => { const n = num(x, 'value'); if (n < 0 || n > 1) throw E('OutputDeviceBadValue', `PWMLED의 value는 0(꺼짐)부터 1(가장 밝게) 사이로 넣어요. 지금 넣은 값: ${repr(x)}`); return n; };
    hw.mode(pin, 'OUTPUT'); put(val(o.initial_value));
    function* ramp(from, to, t) {
      if (t <= 0) { put(to); return; }
      const n = Math.max(1, Math.round(t * 25));
      for (let j = 1; j <= n; j++) { put(from + (to - from) * j / n); yield { sleep: t / n }; }
    }
    function* blinkGen(on, off, fin, fout, n) {
      for (let i = 0; n == null || i < n; i++) {
        yield* ramp(0, 1, fin); if (on) { put(1); yield { sleep: on }; }
        yield* ramp(1, 0, fout); if (off) { put(0); yield { sleep: off }; }
      }
    }
    const run = function* (g, bg) { d.stopBg(); if (truthy(bg)) { d.bg = rt.spawnJs(g); return null; } yield* g; return null; };
    Object.assign(d.m, {
      on: () => { d.stopBg(); put(1); return null; },
      off: () => { d.stopBg(); put(0); return null; },
      toggle: () => { d.stopBg(); put(1 - v); return null; },
      blink: { gen: (aa, kk) => { const q = P('blink', aa, kk, ['on_time', 'off_time', 'fade_in_time', 'fade_out_time', 'n', 'background'], { on_time: 1, off_time: 1, fade_in_time: 0, fade_out_time: 0, n: null, background: true }); return run(blinkGen(timeArg(q.on_time, 'on_time'), timeArg(q.off_time, 'off_time'), timeArg(q.fade_in_time, 'fade_in_time'), timeArg(q.fade_out_time, 'fade_out_time'), q.n == null ? null : nv(q.n)), q.background); } },
      pulse: { gen: (aa, kk) => { const q = P('pulse', aa, kk, ['fade_in_time', 'fade_out_time', 'n', 'background'], { fade_in_time: 1, fade_out_time: 1, n: null, background: true }); return run(blinkGen(0, 0, timeArg(q.fade_in_time, 'fade_in_time'), timeArg(q.fade_out_time, 'fade_out_time'), q.n == null ? null : nv(q.n)), q.background); } },
      value: { get: () => v, set: x => { d.stopBg(); put(val(x)); } },
      is_lit: { get: () => v > 0 },
      is_active: { get: () => v > 0 },
      pin: { get: () => `GPIO${pin}` },
      close: () => d.close()
    });
    return d;
  }

  /* 버튼 */
  function button(a, k) {
    const o = P('Button', a, k, ['pin', 'pull_up', 'active_state', 'bounce_time', 'hold_time', 'hold_repeat', 'pin_factory'],
      { pull_up: true, active_state: null, bounce_time: null, hold_time: 1, hold_repeat: false, pin_factory: null });
    const pin = pinArg(o.pin, 'Button'), d = new Dev('Button', pin, 'Button은 is_pressed, wait_for_press(), when_pressed, when_released를 써요.');
    claim(pin, d);
    let activeHigh;
    if (o.pull_up === null) {
      if (o.active_state === null) throw E('PinInvalidState', 'pull_up=None일 때는 active_state=True나 False도 함께 써요.');
      hw.mode(pin, 'INPUT'); activeHigh = truthy(o.active_state);
    } else { hw.mode(pin, truthy(o.pull_up) ? 'INPUT_PULLUP' : 'INPUT_PULLDOWN'); activeHigh = !truthy(o.pull_up); }
    const pressed = () => (hw.read(pin) === 1) === activeHigh;
    const holdT = num(o.hold_time, 'hold_time'), rep = truthy(o.hold_repeat);
    const w = { last: pressed(), since: 0, held: false };
    w.check = now => {
      if (d.closed) return;
      const p = pressed();
      if (p !== w.last) {
        w.last = p; w.since = now; w.held = false;
        fire(p ? d.wp : d.wr, d);
      } else if (p && d.wh && now - w.since >= holdT * 1000 && (!w.held || rep)) {
        w.held = true; w.since = now; fire(d.wh, d);
      }
    };
    watch.push(w);
    const waitGen = want => function* (aa, kk) {
      const q = P(want ? 'wait_for_press' : 'wait_for_release', aa, kk, ['timeout'], { timeout: null });
      if (pressed() === want) return true;
      return yield { until: () => pressed() === want, timeout: q.timeout == null ? null : num(q.timeout, 'timeout') };
    };
    Object.assign(d.m, {
      is_pressed: { get: () => pressed() },
      is_active: { get: () => pressed() },
      value: { get: () => (pressed() ? 1 : 0) },
      is_held: { get: () => pressed() && w.held },
      wait_for_press: { gen: waitGen(true) },
      wait_for_release: { gen: waitGen(false) },
      wait_for_active: { gen: waitGen(true) },
      wait_for_inactive: { gen: waitGen(false) },
      when_pressed: setCb(d, 'wp', 'when_pressed'),
      when_released: setCb(d, 'wr', 'when_released'),
      when_held: setCb(d, 'wh', 'when_held'),
      when_activated: setCb(d, 'wp', 'when_activated'),
      when_deactivated: setCb(d, 'wr', 'when_deactivated'),
      pull_up: { get: () => o.pull_up },
      pin: { get: () => `GPIO${pin}` },
      close: () => d.close()
    });
    return d;
  }

  /* 음 높이를 바꾸는 부저 */
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function hz(t) {
    if (isNum(t)) { const f = nv(t); if (f <= 0) throw E('ValueError', '음 높이(Hz)는 0보다 커야 해요.'); return f; }
    if (typeof t === 'string') {
      const m = /^([A-Ga-g])([#b♯♭]?)(-?\d)$/.exec(t.trim());
      if (!m) throw E('ValueError', `음 이름을 알 수 없어요: ${repr(t)}. "C4"(도), "D4"(레), "E4"(미)처럼 써요.`);
      const semi = NOTE[m[1].toUpperCase()] + (m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0);
      return 440 * Math.pow(2, ((+m[3] + 1) * 12 + semi - 69) / 12);
    }
    throw E('TypeError', '음은 "C4" 같은 음 이름이나 262 같은 Hz 숫자로 써요.');
  }
  const noteName = f => { const n = Math.round(12 * Math.log2(f / 440)) + 69, names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']; return names[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1); };
  function tonal(a, k) {
    const o = P('TonalBuzzer', a, k, ['pin', 'initial_value', 'mid_tone', 'octaves', 'pin_factory'], { initial_value: null, mid_tone: 'A4', octaves: 1, pin_factory: null });
    const pin = pinArg(o.pin, 'TonalBuzzer'), d = new Dev('TonalBuzzer', pin, 'TonalBuzzer는 play("C4"), stop()을 써요.');
    claim(pin, d);
    const mid = hz(o.mid_tone), oct = num(o.octaves, 'octaves'), lo = mid / Math.pow(2, oct), hiF = mid * Math.pow(2, oct);
    let f = 0;
    hw.mode(pin, 'OUTPUT');
    const play = t => {
      const x = hz(t);
      if (x < lo * 0.999 || x > hiF * 1.001) throw E('ValueError', `이 TonalBuzzer가 낼 수 있는 음은 ${noteName(lo)}(${Math.round(lo)}Hz)부터 ${noteName(hiF)}(${Math.round(hiF)}Hz)까지예요. 더 넓히려면 TonalBuzzer(${pin}, octaves=2)처럼 써요.`);
      f = x; hw.tone(pin, x);
    };
    if (o.initial_value != null) play(o.initial_value);
    Object.assign(d.m, {
      play: (aa, kk) => { play(P('play', aa, kk, ['tone']).tone); return null; },
      stop: () => { f = 0; hw.tone(pin, 0); return null; },
      is_active: { get: () => f > 0 },
      tone: { get: () => (f ? noteName(f) : null), set: t => { if (t === null) { f = 0; hw.tone(pin, 0); } else play(t); } },
      min_tone: { get: () => noteName(lo) },
      max_tone: { get: () => noteName(hiF) },
      pin: { get: () => `GPIO${pin}` },
      close: () => d.close()
    });
    return d;
  }

  /* 서보 모터 */
  function servo(type, a, k) {
    const ang = type === 'AngularServo';
    const names = ang ? ['pin', 'initial_angle', 'min_angle', 'max_angle', 'min_pulse_width', 'max_pulse_width', 'frame_width', 'pin_factory'] : ['pin', 'initial_value', 'min_pulse_width', 'max_pulse_width', 'frame_width', 'pin_factory'];
    const o = P(type, a, k, names, { initial_angle: 0, initial_value: 0, min_angle: -90, max_angle: 90, min_pulse_width: 1 / 1000, max_pulse_width: 2 / 1000, frame_width: 20 / 1000, pin_factory: null });
    const pin = pinArg(o.pin, type), d = new Dev(type, pin, ang ? 'AngularServo는 angle, min(), mid(), max()를 써요.' : 'Servo는 value(-1~1), min(), mid(), max()를 써요.');
    claim(pin, d);
    const amin = ang ? num(o.min_angle, 'min_angle') : -1, amax = ang ? num(o.max_angle, 'max_angle') : 1;
    let v = null;                     // -1 ~ 1, None이면 힘 뺌
    hw.mode(pin, 'OUTPUT');
    const put = x => { v = x; hw.servo(pin, x == null ? null : (x + 1) * 90); };
    const setVal = x => {
      if (x === null) { put(null); return; }
      const n = num(x, 'value');
      if (n < -1 || n > 1) throw E('OutputDeviceBadValue', `Servo의 value는 -1부터 1 사이로 넣어요. 지금 넣은 값: ${repr(x)}`);
      put(n);
    };
    const setAng = x => {
      if (x === null) { put(null); return; }
      const n = num(x, 'angle'), lo = Math.min(amin, amax), hi = Math.max(amin, amax);
      if (n < lo || n > hi) throw E('ValueError', `angle은 ${lo}부터 ${hi} 사이로 넣어요. 지금 넣은 값: ${repr(x)}`);
      put((n - amin) / (amax - amin) * 2 - 1);
    };
    if (ang) setAng(o.initial_angle); else setVal(o.initial_value);
    Object.assign(d.m, {
      min: () => { put(-1); return null; },
      mid: () => { put(0); return null; },
      max: () => { put(1); return null; },
      detach: () => { put(null); return null; },
      value: { get: () => v, set: setVal },
      is_active: { get: () => v != null },
      pin: { get: () => `GPIO${pin}` },
      close: () => d.close()
    });
    if (ang) d.m.angle = { get: () => (v == null ? null : amin + (v + 1) / 2 * (amax - amin)), set: setAng };
    return d;
  }

  /* 초음파 거리 센서: distance는 m 단위. 가까우면 in_range */
  function distance(a, k) {
    const o = P('DistanceSensor', a, k, ['echo', 'trigger', 'queue_len', 'max_distance', 'threshold_distance', 'partial', 'pin_factory'],
      { echo: null, trigger: null, queue_len: 9, max_distance: 1, threshold_distance: 0.3, partial: false, pin_factory: null });
    if (o.echo === null || o.trigger === null) throw E('GPIOPinMissing', 'DistanceSensor(echo=24, trigger=23)처럼 핀 두 개를 써 주세요.');
    const echo = pinArg(o.echo, 'DistanceSensor'), trig = pinArg(o.trigger, 'DistanceSensor');
    const d = new Dev('DistanceSensor', echo, 'DistanceSensor는 distance, when_in_range, when_out_of_range를 써요.');
    claim(echo, d); claim(trig, d);
    let max = num(o.max_distance, 'max_distance'), near = num(o.threshold_distance, 'threshold_distance');
    if (max <= 0) throw E('ValueError', 'max_distance는 0보다 커야 해요.');
    hw.mode(trig, 'OUTPUT'); hw.write(trig, 0); hw.mode(echo, 'INPUT');
    hw.sonicOpen(trig, echo);
    const dist = () => { const cm = hw.sonic(trig, echo); return cm == null ? max : Math.min(max, cm / 100); };
    const inR = () => dist() < near;
    const w = { last: inR() };
    w.check = () => { if (d.closed) return; const r = inR(); if (r !== w.last) { w.last = r; fire(r ? d.wi : d.wo, d); } };
    watch.push(w);
    const waitGen = want => function* (aa, kk) {
      const q = P(want ? 'wait_for_in_range' : 'wait_for_out_of_range', aa, kk, ['timeout'], { timeout: null });
      if (inR() === want) return true;
      return yield { until: () => inR() === want, timeout: q.timeout == null ? null : num(q.timeout, 'timeout') };
    };
    Object.assign(d.m, {
      distance: { get: () => new Fl(dist()) },
      value: { get: () => new Fl(dist() / max) },
      in_range: { get: () => inR() },
      max_distance: { get: () => new Fl(max), set: v => { max = num(v, 'max_distance'); } },
      threshold_distance: { get: () => new Fl(near), set: v => { near = num(v, 'threshold_distance'); } },
      wait_for_in_range: { gen: waitGen(true) },
      wait_for_out_of_range: { gen: waitGen(false) },
      when_in_range: setCb(d, 'wi', 'when_in_range'),
      when_out_of_range: setCb(d, 'wo', 'when_out_of_range'),
      echo: { get: () => `GPIO${echo}` },
      trigger: { get: () => `GPIO${trig}` },
      close: () => { if (!d.closed) { d.closed = true; [echo, trig].forEach(n => { used.delete(n); hw.release(n); }); hw.sonicClose(trig, echo); } return null; }
    });
    return d;
  }

  /* 움직임(인체 감지) 센서 */
  function motion(a, k) {
    const o = P('MotionSensor', a, k, ['pin', 'pull_up', 'active_state', 'queue_len', 'sample_rate', 'threshold', 'partial', 'pin_factory'],
      { pull_up: false, active_state: null, queue_len: 1, sample_rate: 10, threshold: 0.5, partial: false, pin_factory: null });
    const pin = pinArg(o.pin, 'MotionSensor'), d = new Dev('MotionSensor', pin, 'MotionSensor는 motion_detected, wait_for_motion(), when_motion, when_no_motion을 써요.');
    claim(pin, d);
    const up = o.pull_up !== null && truthy(o.pull_up);
    hw.mode(pin, o.pull_up === null ? 'INPUT' : up ? 'INPUT_PULLUP' : 'INPUT_PULLDOWN');
    const seen = () => (hw.read(pin) === 1) !== up;
    const w = { last: seen() };
    w.check = () => { if (d.closed) return; const m = seen(); if (m !== w.last) { w.last = m; fire(m ? d.wm : d.wn, d); } };
    watch.push(w);
    const waitGen = want => function* (aa, kk) {
      const q = P(want ? 'wait_for_motion' : 'wait_for_no_motion', aa, kk, ['timeout'], { timeout: null });
      if (seen() === want) return true;
      return yield { until: () => seen() === want, timeout: q.timeout == null ? null : num(q.timeout, 'timeout') };
    };
    Object.assign(d.m, {
      motion_detected: { get: () => seen() },
      is_active: { get: () => seen() },
      value: { get: () => (seen() ? 1 : 0) },
      wait_for_motion: { gen: waitGen(true) },
      wait_for_no_motion: { gen: waitGen(false) },
      wait_for_active: { gen: waitGen(true) },
      wait_for_inactive: { gen: waitGen(false) },
      when_motion: setCb(d, 'wm', 'when_motion'),
      when_no_motion: setCb(d, 'wn', 'when_no_motion'),
      when_activated: setCb(d, 'wm', 'when_activated'),
      when_deactivated: setCb(d, 'wn', 'when_deactivated'),
      pin: { get: () => `GPIO${pin}` },
      close: () => d.close()
    });
    return d;
  }

  /* 온습도 센서: gpiozero가 아니라 adafruit_dht 라이브러리. 핀은 board.D4처럼 씀 */
  function dht(type, a, k) {
    const o = P(type, a, k, ['pin', 'use_pulseio'], { use_pulseio: false }), pin = o.pin && o.pin.bcm;
    if (pin == null) throw E('TypeError', `핀은 board.D4처럼 써요. 예: dht = adafruit_dht.${type}(board.D4)`);
    const d = new Dev(type, pin, `${type}은 temperature(온도), humidity(습도)를 써요.`);
    claim(pin, d);
    const read = key => {
      const r = hw.dht(pin);
      if (!r) throw E('RuntimeError', `온습도 센서에서 값을 못 받았어요. DATA는 GPIO${pin}, VCC는 3.3V, GND는 GND에 이었는지 확인하세요.`);
      return type === 'DHT22' ? new Fl(r[key]) : r[key];
    };
    Object.assign(d.m, {
      temperature: { get: () => read('t') },
      humidity: { get: () => read('h') },
      measure: () => null,
      exit: () => d.close()
    });
    d.repr = () => `<adafruit_dht.${type} object>`;
    return d;
  }

  const zero = {
    LED: new BF('LED', (a, k) => digitalOut('LED', a, k, 'LED는 on(), off(), toggle(), blink(), is_lit를 써요.')),
    Buzzer: new BF('Buzzer', (a, k) => digitalOut('Buzzer', a, k, 'Buzzer는 on(), off(), beep()를 써요.')),
    PWMLED: new BF('PWMLED', pwmLed),
    Button: new BF('Button', button),
    TonalBuzzer: new BF('TonalBuzzer', tonal),
    Servo: new BF('Servo', (a, k) => servo('Servo', a, k)),
    AngularServo: new BF('AngularServo', (a, k) => servo('AngularServo', a, k))
  };
  const more = {};
  if (hw.sonic) {
    zero.DistanceSensor = new BF('DistanceSensor', distance);
    zero.MotionSensor = new BF('MotionSensor', motion);
    const D = {};
    for (let n = 2; n <= 27; n++) D['D' + n] = { pyType: 'Pin', bcm: n, pyGet: () => undefined, pyNames: () => [], repr: () => `D${n}` };
    more.board = new Mod('board', D);
    more.adafruit_dht = new Mod('adafruit_dht', Object.fromEntries(['DHT11', 'DHT22'].map(t => [t, new BF(t, (a, k) => dht(t, a, k))])));
    more.adafruit_dht.attrs.forEach(c => { c.pyClass = c.name; });
  }
  Object.values(zero).forEach(c => { c.pyClass = c.name; });

  /* ---------- RPi.GPIO ---------- */
  const C = { BCM: 11, BOARD: 10, OUT: 0, IN: 1, HIGH: 1, LOW: 0, PUD_UP: 22, PUD_DOWN: 21, PUD_OFF: 20, RISING: 31, FALLING: 32, BOTH: 33 };
  const S = { mode: null, setup: new Map(), events: new Map(), pwms: new Map() };
  const chan = (c, fname) => {
    if (S.mode == null) throw E('RuntimeError', `${fname}을 쓰기 전에 GPIO.setmode(GPIO.BCM)으로 핀 번호 방식을 정해 주세요.`);
    if (!isInt(c)) throw E('ValueError', '핀 번호는 정수로 써요.');
    const n = nv(c);
    if (S.mode === C.BOARD) {
      const b = bcmOfPhys(n);
      if (b == null) throw E('ValueError', n >= 1 && n <= 40 ? `BOARD 방식에서 ${n}번 핀은 ${label(n)}이라 쓸 수 없어요.` : 'BOARD 방식에서 핀 번호는 1~40이에요.');
      return b;
    }
    if (n < 0 || n > 27) {
      const b = n >= 1 && n <= 40 ? bcmOfPhys(n) : null;
      throw E('ValueError', `BCM 방식에서 GPIO 번호는 2~27이에요.${b != null ? ` 실제 ${n}번 핀은 ${josa('GPIO' + b, '이에요', '예요')}.` : ''}`);
    }
    return n;
  };
  const list = x => (Array.isArray(x) ? x : [x]);
  const pudMode = p => (p === C.PUD_UP ? 'INPUT_PULLUP' : p === C.PUD_DOWN ? 'INPUT_PULLDOWN' : 'INPUT');
  const edgeHit = (edge, a, b) => a !== b && (edge === C.BOTH || (edge === C.RISING && b === 1) || (edge === C.FALLING && b === 0));
  const GPIO = new Mod('RPi.GPIO', Object.assign({}, C, {
    VERSION: '0.7.1',
    setmode: new BF('setmode', (a, k) => {
      const m = P('setmode', a, k, ['mode']).mode;
      if (m !== C.BCM && m !== C.BOARD) throw E('ValueError', 'GPIO.setmode()에는 GPIO.BCM이나 GPIO.BOARD를 넣어요.');
      if (S.mode != null && S.mode !== m) throw E('ValueError', '핀 번호 방식은 한 번만 정해요. BCM과 BOARD를 섞어 쓸 수 없어요.');
      S.mode = m; return null;
    }),
    getmode: new BF('getmode', () => S.mode),
    setwarnings: new BF('setwarnings', () => null),
    setup: new BF('setup', (a, k) => {
      const o = P('setup', a, k, ['channel', 'direction', 'pull_up_down', 'initial'], { pull_up_down: C.PUD_OFF, initial: null });
      if (o.direction !== C.IN && o.direction !== C.OUT) throw E('ValueError', 'GPIO.setup()의 두 번째 값은 GPIO.OUT이나 GPIO.IN이에요.');
      list(o.channel).forEach(c => {
        const n = chan(c, 'GPIO.setup()'), u = used.get(n);
        if (u && u !== 'rpi') throw E('RuntimeError', `GPIO${n} 핀은 이미 ${josa(u.pyType, '이', '가')} 쓰고 있어요.`);
        used.set(n, 'rpi');
        S.setup.set(n, o.direction);
        if (o.direction === C.OUT) { hw.mode(n, 'OUTPUT'); hw.write(n, o.initial != null && truthy(o.initial) ? 1 : 0); }
        else hw.mode(n, pudMode(o.pull_up_down));
      });
      return null;
    }),
    output: new BF('output', (a, k) => {
      const o = P('output', a, k, ['channel', 'value']), chs = list(o.channel), vs = Array.isArray(o.value) ? o.value : chs.map(() => o.value);
      if (vs.length !== chs.length) throw E('RuntimeError', '핀 수와 값 수가 맞지 않아요.');
      chs.forEach((c, i) => {
        const n = chan(c, 'GPIO.output()');
        if (S.setup.get(n) !== C.OUT) throw E('RuntimeError', `GPIO.output()을 쓰기 전에 GPIO.setup(${nv(c)}, GPIO.OUT)으로 출력 핀이라고 정해 주세요.`);
        if (S.pwms.has(n)) S.pwms.get(n).stop();
        hw.write(n, truthy(vs[i]) ? 1 : 0);
      });
      return null;
    }),
    input: new BF('input', (a, k) => {
      const c = P('input', a, k, ['channel']).channel, n = chan(c, 'GPIO.input()');
      if (!S.setup.has(n)) throw E('RuntimeError', `GPIO.input()을 쓰기 전에 GPIO.setup(${nv(c)}, GPIO.IN)으로 입력 핀이라고 정해 주세요.`);
      return hw.read(n);
    }),
    cleanup: new BF('cleanup', (a, k) => {
      const c = P('cleanup', a, k, ['channel'], { channel: null }).channel;
      const chs = c == null ? [...S.setup.keys()] : list(c).map(x => chan(x, 'GPIO.cleanup()'));
      chs.forEach(n => {
        if (S.pwms.has(n)) S.pwms.get(n).stop();
        S.setup.delete(n); S.events.delete(n);
        if (used.get(n) === 'rpi') used.delete(n);
        hw.release(n);
      });
      if (c == null) S.mode = null;
      return null;
    }),
    PWM: new BF('PWM', (a, k) => {
      const o = P('PWM', a, k, ['channel', 'frequency']), n = chan(o.channel, 'GPIO.PWM()');
      if (S.setup.get(n) !== C.OUT) throw E('RuntimeError', `GPIO.PWM()을 쓰기 전에 GPIO.setup(${nv(o.channel)}, GPIO.OUT)을 먼저 써 주세요.`);
      if (S.pwms.has(n)) throw E('RuntimeError', '이 핀에는 이미 PWM을 만들었어요.');
      let freq = num(o.frequency, 'frequency'), dc = 0, on = false;
      if (freq <= 0) throw E('ValueError', 'PWM 주파수는 0보다 커야 해요.');
      const duty = x => { const v = num(x, '듀티비'); if (v < 0 || v > 100) throw E('ValueError', `듀티비는 0부터 100 사이예요. 지금 넣은 값: ${repr(x)}`); return v; };
      const p = {
        pyType: 'PWM', pin: n,
        stop: () => { on = false; hw.write(n, 0); return null; },
        pyGet(name) {
          const fns = {
            start: (aa, kk) => { dc = duty(P('start', aa, kk, ['dutycycle']).dutycycle); on = true; hw.pwmRaw(n, freq, dc); return null; },
            ChangeDutyCycle: (aa, kk) => { dc = duty(P('ChangeDutyCycle', aa, kk, ['dutycycle']).dutycycle); if (on) hw.pwmRaw(n, freq, dc); return null; },
            ChangeFrequency: (aa, kk) => { freq = num(P('ChangeFrequency', aa, kk, ['frequency']).frequency, 'frequency'); if (freq <= 0) throw E('ValueError', 'PWM 주파수는 0보다 커야 해요.'); if (on) hw.pwmRaw(n, freq, dc); return null; },
            stop: () => p.stop()
          };
          return fns[name] ? new BF(name, fns[name]) : undefined;
        },
        pyNames: () => ['start', 'ChangeDutyCycle', 'ChangeFrequency', 'stop'],
        repr: () => `<RPi.GPIO.PWM on GPIO${n}>`
      };
      S.pwms.set(n, p);
      return p;
    }),
    add_event_detect: new BF('add_event_detect', (a, k) => {
      const o = P('add_event_detect', a, k, ['channel', 'edge', 'callback', 'bouncetime'], { callback: null, bouncetime: null }), n = chan(o.channel, 'GPIO.add_event_detect()');
      if (S.setup.get(n) !== C.IN) throw E('RuntimeError', `add_event_detect를 쓰기 전에 GPIO.setup(${nv(o.channel)}, GPIO.IN)을 먼저 써 주세요.`);
      if (![C.RISING, C.FALLING, C.BOTH].includes(o.edge)) throw E('ValueError', '두 번째 값은 GPIO.RISING, GPIO.FALLING, GPIO.BOTH 중 하나예요.');
      S.events.set(n, { ch: o.channel, edge: o.edge, cbs: o.callback ? [o.callback] : [], last: hw.read(n), hit: false });
      if (o.callback) callbacks++;
      return null;
    }),
    add_event_callback: new BF('add_event_callback', (a, k) => {
      const o = P('add_event_callback', a, k, ['channel', 'callback']), ev = S.events.get(chan(o.channel, 'GPIO.add_event_callback()'));
      if (!ev) throw E('RuntimeError', 'add_event_callback 전에 add_event_detect를 먼저 써 주세요.');
      ev.cbs.push(o.callback); callbacks++;
      return null;
    }),
    remove_event_detect: new BF('remove_event_detect', (a, k) => { S.events.delete(chan(P('remove_event_detect', a, k, ['channel']).channel, 'GPIO.remove_event_detect()')); return null; }),
    event_detected: new BF('event_detected', (a, k) => { const ev = S.events.get(chan(P('event_detected', a, k, ['channel']).channel, 'GPIO.event_detected()')); if (!ev) return false; const h = ev.hit; ev.hit = false; return h; }),
    wait_for_edge: new BF('wait_for_edge', function* (a, k) {
      const o = P('wait_for_edge', a, k, ['channel', 'edge', 'bouncetime', 'timeout'], { bouncetime: null, timeout: null }), n = chan(o.channel, 'GPIO.wait_for_edge()');
      if (!S.setup.has(n)) throw E('RuntimeError', `wait_for_edge를 쓰기 전에 GPIO.setup(${nv(o.channel)}, GPIO.IN)을 먼저 써 주세요.`);
      let last = hw.read(n);
      const ok = yield { until: () => { const v = hw.read(n), h = edgeHit(o.edge, last, v); last = v; return h; }, timeout: o.timeout == null ? null : num(o.timeout, 'timeout') / 1000 };
      return ok ? o.channel : null;
    }, true)
  }));
  const RPi = new Mod('RPi', { GPIO });

  return {
    mods: { gpiozero: new Mod('gpiozero', zero), 'RPi.GPIO': GPIO, RPi, ...more },
    // 실행기가 차례마다 부름: 버튼·이벤트가 바뀐 순간을 찾아 콜백을 돌림
    poll() {
      const now = performance.now();
      watch.forEach(w => w.check(now));
      S.events.forEach((ev, n) => {
        const v = hw.read(n);
        if (edgeHit(ev.edge, ev.last, v)) { ev.hit = true; ev.cbs.forEach(cb => rt.spawn(cb, wantsArg(cb) ? [ev.ch] : [])); }
        ev.last = v;
      });
    },
    get callbacks() { return callbacks; },
    pins() { return [...used.keys()]; }
  };
}
