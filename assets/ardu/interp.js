/* 기술 실습실 · 아두이노 코드 실행기
   수업에 쓰는 아두이노 C 문법을 자바스크립트로 바꿔 돌린다. 줄 번호는 원래 코드와 같게 유지한다. */

export class CodeError extends Error {
  constructor(line, msg) { super(msg); this.line = line; }
}
const STOP = { stop: true };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const PWM = [3, 5, 6, 9, 10, 11];

const TYPES = ['unsigned\\s+long', 'unsigned\\s+int', 'unsigned\\s+char', 'long\\s+long', 'long', 'int', 'float', 'double',
  'bool', 'boolean', 'byte', 'char', 'word', 'short', 'String', 'uint8_t', 'uint16_t', 'int16_t', 'uint32_t', 'int32_t'];
const T = TYPES.join('|');
const INTISH = /^(unsigned\s+long|unsigned\s+int|unsigned\s+char|long\s+long|long|int|byte|word|short|u?int(8|16|32)_t)$/;

/* ---------- 주석·글자 가리기 ---------- */
function mask(src) {
  const strs = [];
  let out = '', i = 0, line = 1;
  while (i < src.length) {
    const c = src[i], d = src[i + 1];
    if (c === '\n') line++;
    if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') { out += ' '; i++; } continue; }
    if (c === '/' && d === '*') {
      const e = src.indexOf('*/', i + 2), end = e < 0 ? src.length : e + 2;
      for (; i < end; i++) { out += src[i] === '\n' ? '\n' : ' '; if (src[i] === '\n') line++; }
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') { if (src[j] === '\\') j++; j++; }
      if (src[j] !== c) throw new CodeError(line, c === '"' ? '큰따옴표(")를 닫지 않았어요.' : "작은따옴표(')를 닫지 않았어요.");
      strs.push(src.slice(i, j + 1));
      out += '\u0001' + (strs.length - 1) + '\u0002';
      i = j + 1;
      continue;
    }
    out += c; i++;
  }
  return { m: out, strs };
}

/* ---------- 흔한 실수 미리 찾기 ---------- */
function check(m) {
  const st = [], pair = { ')': '(', ']': '[', '}': '{' };
  let line = 1;
  for (const ch of m) {
    if (ch === '\n') line++;
    else if ('([{'.includes(ch)) st.push({ ch, line });
    else if (')]}'.includes(ch)) {
      const top = st.pop();
      if (!top) throw new CodeError(line, `닫는 괄호 ${ch}의 짝이 없어요.`);
      if (top.ch !== pair[ch]) throw new CodeError(line, `${top.line}번째 줄의 여는 괄호 ${top.ch}와 짝이 맞지 않아요.`);
    }
  }
  if (st.length) { const t = st[st.length - 1]; throw new CodeError(t.line, `여는 괄호 ${t.ch}를 닫지 않았어요.`); }

  const lines = m.split('\n');
  let depth = 0;
  for (let k = 0; k < lines.length; k++) {
    const raw = lines[k], t = raw.trim(), d0 = depth;
    for (const ch of raw) { if (ch === '(' || ch === '[') depth++; else if (ch === ')' || ch === ']') depth--; }
    if (!t || t[0] === '#' || depth > 0 || d0 > 0) continue;
    if (/[;{}:,]$/.test(t)) continue;
    if (/^(if|else|for|while|switch|do)\b/.test(t) || /^}\s*(else|while)\b/.test(t)) continue;
    if (!/([)\]\w\u0002]|\+\+|--)$/.test(t)) continue;
    let n = k + 1;
    while (n < lines.length && !lines[n].trim()) n++;
    const nt = n < lines.length ? lines[n].trim() : '';
    if (/^[{.+\-*/%&|?:=<>^]/.test(nt) && !/^(\+\+|--)/.test(nt)) continue;
    throw new CodeError(k + 1, '줄 끝에 세미콜론(;)이 빠졌어요.');
  }
  if (!/\bvoid\s+setup\s*\(/.test(m)) throw new CodeError(null, 'void setup() 함수가 없어요.');
  if (!/\bvoid\s+loop\s*\(/.test(m)) throw new CodeError(null, 'void loop() 함수가 없어요.');
}

/* ---------- 자바스크립트로 바꾸기 ---------- */
const nlOf = s => (s.match(/\n/g) || []).length;
const keepNL = (orig, out) => out + '\n'.repeat(Math.max(0, nlOf(orig) - nlOf(out)));
function splitTop(s) {
  const out = []; let d = 0, cur = '';
  for (const ch of s) {
    if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--;
    if (ch === ',' && d === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out;
}
function addTicks(c) {
  let out = '', i = 0, mt;
  const re = /\b(for|while)\s*\(|\bdo\s*\{/g;
  while ((mt = re.exec(c))) {
    if (mt.index < i) continue;
    if (mt[0].startsWith('do')) { out += c.slice(i, re.lastIndex) + ' await __tick();'; i = re.lastIndex; continue; }
    let j = re.lastIndex, d = 1;
    while (j < c.length && d) { if (c[j] === '(') d++; else if (c[j] === ')') d--; j++; }
    let k = j;
    while (k < c.length && /\s/.test(c[k])) k++;
    if (c[k] === '{') { out += c.slice(i, k + 1) + ' await __tick();'; i = k + 1; }
    else if (c[k] === ';') {
      if (mt[1] === 'while' && c.slice(0, mt.index).trimEnd().endsWith('}')) continue; // do { } while (...);
      out += c.slice(i, k) + '{ await __tick(); }'; i = k + 1;
    } else if (!/^(if|for|while|do|switch)\b/.test(c.slice(k, k + 6))) {
      let e = k, dd = 0;
      while (e < c.length && !(c[e] === ';' && dd === 0)) { if ('([{'.includes(c[e])) dd++; else if (')]}'.includes(c[e])) dd--; e++; }
      out += c.slice(i, k) + '{ await __tick(); ' + c.slice(k, e + 1) + ' }'; i = e + 1;
    }
    re.lastIndex = Math.max(re.lastIndex, i);
  }
  return out + c.slice(i);
}
function transpile(m, strs) {
  let c = m;
  const fns = new Set(), ints = new Set(), chars = new Set();
  c = c.replace(/^[ \t]*#[ \t]*include[^\n]*/gm, '');
  c = c.replace(/^[ \t]*#[ \t]*define[ \t]+(\w+)[ \t]+([^\n]*?)[ \t]*$/gm, 'const $1 = $2;');
  // 함수 정의 (int 함수는 돌려주는 값의 소수점을 버리도록 \u0004 표시)
  c = c.replace(new RegExp(`(^|[;{}\\n])(\\s*)(?:static\\s+|inline\\s+)*(${T}|void)\\s+(\\w+)\\s*\\(([^()]*)\\)(\\s*)\\{`, 'g'),
    (mm, pre, sp, type, name, params, sp2) => {
      fns.add(name);
      const mark = INTISH.test(type.replace(/\s+/g, ' ')) ? '\u0004' : '';
      const p = params.trim();
      const ps = !p || p === 'void' ? '' : splitTop(p).map(x => {
        const q = x.trim(), r = q.match(/(\w+)\s*(\[\s*\])?$/);
        if (!r) return q;
        if (INTISH.test(q.slice(0, r.index).trim().replace(/^const\s+/, ''))) ints.add(r[1]);
        return r[1];
      }).join(', ');
      return keepNL(params, `${pre}${sp}async function ${name}(${ps})${sp2}{${mark}`);
    });
  // 함수 미리 알림(원형)은 지움
  c = c.replace(new RegExp(`(^|[;{}\\n])(\\s*)(?:${T}|void)\\s+\\w+\\s*\\([^()]*\\)\\s*;`, 'g'), mm => keepNL(mm, mm[0] === ';' || mm[0] === '{' || mm[0] === '}' ? mm[0] : ''));
  c = c.replace(/\bServo\s+(\w+)\s*;/g, 'let $1 = __Servo();');
  // 형 바꾸기 (int)x, (float)x
  c = c.replace(new RegExp(`\\(\\s*(${T})\\s*\\)\\s*\\(`, 'g'), (mm, t) => /float|double/.test(t) ? '(' : '__int(');
  c = c.replace(new RegExp(`\\(\\s*(${T})\\s*\\)\\s*(\\w+(?:\\.\\w+)*(?:\\[[^\\]]*\\])?)`, 'g'), (mm, t, v) => /float|double/.test(t) ? v : `__int(${v})`);
  // 배열
  c = c.replace(new RegExp(`(?:\\b(?:const|static|volatile)\\s+)*\\b(${T})\\s+(\\w+)\\s*\\[\\s*(\\w*)\\s*\\]\\s*(?:=\\s*\\{([^}]*)\\})?\\s*;`, 'g'),
    (mm, t, name, n, init) => keepNL(mm, init != null ? `let ${name} = [${init}];` : `let ${name} = new Array(${n || 0}).fill(0);`));
  // 변수
  c = c.replace(new RegExp(`(?:\\b(?:const|static|volatile)\\s+)*\\b(${T})\\s+([A-Za-z_]\\w*\\s*(?:[=,][^;]*)?);`, 'g'), (mm, t, body) => {
    const isInt = INTISH.test(t), zero = /String/.test(t) ? '""' : /bool/.test(t) ? 'false' : '0';
    const parts = splitTop(body).map(x => {
      const eq = x.indexOf('='), name = (eq < 0 ? x : x.slice(0, eq)).trim();
      if (isInt) ints.add(name);
      if (t === 'char') chars.add(name);
      if (eq < 0) return `${name} = ${zero}`;
      const init = x.slice(eq + 1);
      return `${name} =${isInt ? ` __int(${init.trim()})` + '\n'.repeat(nlOf(init)) : init}`;
    });
    return keepNL(mm, `let ${parts.join(',')};`);
  });
  // 정수 변수에 넣을 때 소수점 버리기
  if (ints.size) {
    c = c.replace(new RegExp(`(^|[;{}\\n(]\\s*)\\b(${[...ints].join('|')})\\s*([-+*/%])?=(?!=)([^;]+);`, 'g'),
      (mm, pre, name, op, expr) => `${pre}${name} = __int(${op ? `${name} ${op} (${expr.trim()})` : expr.trim()})${'\n'.repeat(nlOf(expr))};`);
  }
  c = c.replace(/\bdelay\s*\(/g, 'await __delay(').replace(/\bdelayMicroseconds\s*\(/g, 'await __delayUs(');
  if (fns.size) {
    c = c.replace(new RegExp(`(^|[^.\\w])(${[...fns].join('|')})\\s*\\(`, 'g'), (mm, pre, name, off, s) =>
      /function\s*$/.test(s.slice(Math.max(0, off - 12), off + pre.length)) ? mm : `${pre}await ${name}(`);
  }
  // int 함수: return 값의 소수점 버리기
  for (let at = c.indexOf('\u0004'); at >= 0; at = c.indexOf('\u0004')) {
    let e = at + 1, d = 1;
    while (e < c.length && d) { if (c[e] === '{') d++; else if (c[e] === '}') d--; e++; }
    c = c.slice(0, at) + c.slice(at + 1, e).replace(/\breturn(\s+)([^;]+);/g, 'return$1__int($2);') + c.slice(e);
  }
  // 글자 하나('F')는 숫자(글자 번호)로 써요. print('A')와 char 변수 print(c)는 글자로 보여요
  c = c.replace(/\b(print|println|write)(\s*\(\s*)\u0001(\d+)\u0002(?=\s*[,)])/g, (mm, f, a, i) => (strs[+i][0] === "'" ? `${f}${a}\u0003${i}\u0002` : mm));
  if (chars.size) c = c.replace(new RegExp(`\\b(print|println)(\\s*\\(\\s*)(${[...chars].join('|')})(?=\\s*[,)])`, 'g'), '$1$2__chr($3)');
  c = addTicks(c);
  return c.replace(/\u0003(\d+)\u0002/g, (mm, i) => strs[+i])
    .replace(/\u0001(\d+)\u0002/g, (mm, i) => (strs[+i][0] === "'" ? String(charCode(strs[+i])) : strs[+i]));
}
const CH_ESC = { n: 10, t: 9, r: 13, 0: 0, a: 7, b: 8, f: 12, v: 11 };
function charCode(lit) {
  const s = lit.slice(1, -1);
  if (!s) return 0;
  if (s[0] === '\\' && s.length > 1) return s[1] in CH_ESC ? CH_ESC[s[1]] : s.charCodeAt(1);
  return s.charCodeAt(0);
}

/* ---------- 오류를 쉬운 말로 ---------- */
const KNOWN = ['pinMode', 'digitalWrite', 'digitalRead', 'analogRead', 'analogWrite', 'delay', 'millis', 'tone', 'noTone',
  'map', 'constrain', 'random', 'Serial', 'println', 'print', 'begin', 'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP',
  'Servo', 'attach', 'write', 'setup', 'loop', 'LED_BUILTIN', 'available', 'read', 'pulseIn', 'readStringUntil', 'readAngle', 'readSpeed', 'startSensor', 'holdHeight', 'balance'];
function suggest(name) {
  const k = KNOWN.find(x => x.toLowerCase() === String(name).toLowerCase() && x !== name);
  return k ? ` 혹시 ${k} 아닌가요? 대문자·소문자를 확인하세요.` : ' 변수를 만들었는지, 철자가 맞는지 확인하세요.';
}
let OFF = null;
function lineOff() {
  if (OFF !== null) return OFF;
  try { new Function('x', 'throw new Error("t")')(); } catch (e) {
    const r = /<anonymous>:(\d+)/.exec(e.stack || '');
    OFF = r ? +r[1] - 1 : (e.line ? e.line - 1 : 2);
  }
  return OFF;
}
export function runtimeError(e) {
  if (e instanceof CodeError) return e;
  const r = /<anonymous>:(\d+):\d+/.exec(e.stack || '');
  const line = r ? +r[1] - lineOff() : null;
  const msg = String(e.message || e);
  let m;
  if ((m = /^(\w+) is not defined/.exec(msg))) return new CodeError(line, `모르는 이름이에요: ${m[1]}.` + suggest(m[1]));
  if ((m = /([\w.]+) is not a function/.exec(msg))) return new CodeError(line, `쓸 수 없는 명령이에요: ${m[1]}.` + suggest(m[1].split('.').pop()));
  if (/before initialization/.test(msg)) return new CodeError(line, '변수를 만들기 전에 썼어요.');
  if (/constant variable/.test(msg)) return new CodeError(line, 'const로 만든 값은 바꿀 수 없어요.');
  if (/call stack/.test(msg)) return new CodeError(line, '함수가 자기 자신을 끝없이 불러요.');
  if (e instanceof RangeError || e.kid) return new CodeError(line, msg);
  return new CodeError(line, '실행하다 멈췄어요: ' + msg);
}
function syntaxError(e, m) {
  const r = /Unexpected identifier '?(\w+)'?/.exec(e.message) || /Unexpected token '?(\w+)'?/.exec(e.message);
  if (r) {
    const k = m.split('\n').findIndex(l => new RegExp(`\\b${r[1]}\\b`).test(l));
    return new CodeError(k >= 0 ? k + 1 : null, `이 근처에 문법 오류가 있어요: ${r[1]}`);
  }
  if (/end of input/.test(e.message)) return new CodeError(null, '코드가 중간에 끝났어요. 괄호를 확인하세요.');
  return new CodeError(null, '문법 오류가 있어요. (' + e.message + ')');
}

/* ---------- 명령 모음 ---------- */
function fmt(v, f) {
  if (typeof v === 'number') {
    if (f === 16) return Math.trunc(v).toString(16).toUpperCase();
    if (f === 2) return Math.trunc(v).toString(2);
    if (!Number.isInteger(v)) return v.toFixed(typeof f === 'number' && f < 10 ? f : 2);
  }
  if (typeof v === 'boolean') return v ? '1' : '0';
  return String(v);
}
function pinErr(msg) { const e = new RangeError(msg); e.kid = true; return e; }
/* ctl.now: 가짜 시계(ms)를 쓰는 실습에서만 준다 */
export function buildApi(hw, ctl) {
  const clock = ctl.now || (() => performance.now()), t0 = clock();
  const pin = p => {
    const n = Math.trunc(Number(p));
    if (!(n >= 0 && n <= 19)) throw pinErr(`${p}번 핀은 없어요. 0~13번, A0~A5를 쓰세요.`);
    return n;
  };
  return {
    HIGH: 1, LOW: 0, INPUT: 'INPUT', OUTPUT: 'OUTPUT', INPUT_PULLUP: 'INPUT_PULLUP', LED_BUILTIN: 13,
    A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19, PI: Math.PI, NULL: null, DEC: 10, HEX: 16, BIN: 2,
    pinMode: (p, m) => hw.pinMode(pin(p), m),
    digitalWrite: (p, v) => hw.dwrite(pin(p), v ? 1 : 0),
    digitalRead: p => hw.dread(pin(p)),
    analogRead: p => {
      let n = Math.trunc(Number(p));
      if (n >= 0 && n <= 5) n += 14;
      if (!(n >= 14 && n <= 19)) throw pinErr('analogRead는 A0~A5 핀만 읽을 수 있어요.');
      return hw.aread(n);
    },
    analogWrite: (p, v) => hw.awrite(pin(p), clamp(Math.trunc(Number(v) || 0), 0, 255)),
    tone: (p, f, d) => hw.tone(pin(p), Number(f) || 0, d),
    noTone: p => hw.noTone(pin(p)),
    millis: () => Math.floor(clock() - t0),
    micros: () => Math.floor((clock() - t0) * 1000),
    map: (x, a, b, c, d) => Math.trunc((x - a) * (d - c) / (b - a)) + c,
    constrain: (x, a, b) => clamp(x, a, b),
    min: Math.min, max: Math.max, abs: Math.abs, sq: x => x * x, sqrt: Math.sqrt, pow: Math.pow,
    random: (a, b) => b === undefined ? Math.floor(Math.random() * a) : a + Math.floor(Math.random() * (b - a)),
    randomSeed: () => {}, F: s => s,
    // 받기(available·read…)는 받는 쪽이 있는 실습(hw.rx)에서만 글자가 들어와요
    Serial: {
      begin: b => { if (hw.serialBegin) hw.serialBegin(Number(b) || 0); },
      available: () => (hw.rx ? hw.rx.available() : 0),
      read: () => (hw.rx ? hw.rx.read() : -1),
      peek: () => (hw.rx ? hw.rx.peek() : -1),
      readString: () => (hw.rx ? hw.rx.until(-1) : ''),
      readStringUntil: t => (hw.rx ? hw.rx.until(typeof t === 'string' ? t.charCodeAt(0) : Number(t)) : ''),
      parseInt: () => (hw.rx ? hw.rx.parseInt() : 0),
      setTimeout() {}, flush() {},
      print: (v, f) => hw.print(fmt(v, f)),
      println: (v = '', f) => hw.print(fmt(v, f) + '\n'),
      write: v => hw.print(typeof v === 'number' ? String.fromCharCode(v) : String(v))
    },
    pulseIn: (p, v) => (hw.pulseIn ? hw.pulseIn(pin(p), v) : 0),
    __chr: v => (typeof v === 'number' ? String.fromCharCode(v) : v),
    __int: v => { v = Number(v); return v < 0 ? Math.ceil(v) : Math.floor(v); },
    __delay: ms => ctl.delay(ms), __delayUs: us => ctl.delay(us / 1000), __tick: () => ctl.tick(),
    __Servo: () => {
      let p = null, ang = 90;
      return {
        attach(n) { p = pin(n); hw.servo(p, ang); },
        write(a) { ang = clamp(Math.trunc(Number(a) || 0), 0, 180); if (p != null) hw.servo(p, ang); },
        read: () => ang, attached: () => p != null,
        detach() { if (p != null) hw.servo(p, null); p = null; }
      };
    }
  };
}
const NAMES = Object.keys(buildApi({}, {}));
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

/* extra: 그 실습에만 있는 명령 이름들 */
export function compile(src, extra = []) {
  const { m, strs } = mask(src);
  check(m);
  const js = transpile(m, strs);
  try {
    return new AsyncFunction('__api', `"use strict";const {${[...NAMES, ...extra].join(',')}}=__api;{` + js +
      '\nreturn { setup: typeof setup === "function" ? setup : null, loop: typeof loop === "function" ? loop : null };}');
  } catch (e) { throw syntaxError(e, m); }
}

/* ---------- 실행 ---------- */
export class Runner {
  constructor(hw) { this.hw = hw; this.gen = 0; this.running = false; }
  async start(src) {
    const fn = compile(src);
    const gen = ++this.gen;
    this.running = true;
    let n = 0, lastYield = performance.now();
    const alive = () => { if (!this.running || this.gen !== gen) throw STOP; };
    const ctl = {
      tick: async () => {
        alive();
        if (++n % 400 === 0 || performance.now() - lastYield > 30) { await sleep(0); lastYield = performance.now(); alive(); }
      },
      delay: async ms => {
        alive();
        const end = performance.now() + Math.max(0, Number(ms) || 0);
        for (;;) { const left = end - performance.now(); if (left <= 0) break; await sleep(Math.min(left, 40)); alive(); }
        lastYield = performance.now();
      }
    };
    try {
      const prog = await fn(buildApi(this.hw, ctl));
      await prog.setup();
      for (;;) { await prog.loop(); await ctl.tick(); }
    } catch (e) {
      if (e === STOP) return;
      if (this.gen === gen) this.running = false;
      throw runtimeError(e);
    }
  }
  stop() { this.running = false; this.gen++; }
}
