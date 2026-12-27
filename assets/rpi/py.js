/* 기술 실습실 · 파이썬 실행기
   수업에 쓰는 파이썬(들여쓰기, if·while·for, def, 리스트, f글자 등)을 화면에서 한 줄씩 돌린다.
   sleep·pause·버튼 기다리기는 화면을 멈추지 않고 기다리고, 버튼 콜백·깜빡이기는 따로(스레드처럼) 돈다.
   오류는 파이썬 오류 이름에 한국어 설명을 붙여 알려 준다. */

export class PyError extends Error {
  constructor(type, msg, line) { super(msg); this.type = type; this.line = line; }
}
let LINE = 0;
export const E = (type, msg) => new PyError(type, msg, LINE);

/* ---------- 값 ---------- */
export class Fl { constructor(v) { this.v = v; } }            // 실수(float). 정수는 그냥 숫자
export class BF {                                             // 내장 함수·메서드
  constructor(name, fn, gen = false) { this.name = name; this.fn = fn; this.gen = gen; }
}
export class Mod { constructor(name, attrs) { this.name = name; this.attrs = new Map(Object.entries(attrs)); } }
export class PyFunc { constructor(code, defaults, closure) { this.code = code; this.defaults = defaults; this.closure = closure; this.name = code.name; } }
export class ExcClass { constructor(name) { this.name = name; } }
export class ExcInst { constructor(type, msg) { this.type = type; this.msg = msg; } }
class TypeRef { constructor(name, ctor) { this.name = name; this.ctor = ctor; } }
export class Range {
  constructor(s, e, st) { this.s = s; this.e = e; this.st = st; this.len = Math.max(0, Math.ceil((e - s) / st)); }
  at(i) { return this.s + this.st * i; }
}
export class PyDict {
  constructor() { this.m = new Map(); }
  static key(k) {
    if (typeof k === 'string') return 's' + k;
    if (typeof k === 'number' || typeof k === 'boolean') return 'n' + Number(k);
    if (k instanceof Fl) return 'n' + k.v;
    if (k === null) return 'N';
    if (Array.isArray(k) && Object.isFrozen(k)) return 't' + k.map(PyDict.key).join('\u0001');
    if (Array.isArray(k)) throw E('TypeError', '리스트는 딕셔너리의 키로 쓸 수 없어요. 튜플이나 글자를 쓰세요.');
    if (!k.__id) Object.defineProperty(k, '__id', { value: 'o' + (++PyDict.n) });
    return k.__id;
  }
  get(k) { const e = this.m.get(PyDict.key(k)); return e ? e[1] : undefined; }
  set(k, v) { this.m.set(PyDict.key(k), [k, v]); }
  has(k) { return this.m.has(PyDict.key(k)); }
  del(k) { return this.m.delete(PyDict.key(k)); }
  keys() { return [...this.m.values()].map(e => e[0]); }
}
PyDict.n = 0;

export const isInt = x => typeof x === 'number' || typeof x === 'boolean';
export const isNum = x => isInt(x) || x instanceof Fl;
export const nv = x => (typeof x === 'number' ? x : x instanceof Fl ? x.v : x === true ? 1 : x === false ? 0 : NaN);
const mk = (v, fl) => (fl ? new Fl(v) : v);
export const tuple = a => Object.freeze(a);
export const isTuple = x => Array.isArray(x) && Object.isFrozen(x);

export function typeName(x) {
  if (x === null || x === undefined) return 'NoneType';
  if (typeof x === 'boolean') return 'bool';
  if (typeof x === 'number') return 'int';
  if (x instanceof Fl) return 'float';
  if (typeof x === 'string') return 'str';
  if (Array.isArray(x)) return Object.isFrozen(x) ? 'tuple' : 'list';
  if (x instanceof PyDict) return 'dict';
  if (x instanceof Range) return 'range';
  if (x instanceof PyFunc) return 'function';
  if (x instanceof BF) return 'builtin_function';
  if (x instanceof Mod) return 'module';
  if (x instanceof ExcInst) return x.type;
  if (x instanceof ExcClass || x instanceof TypeRef) return 'type';
  if (x && x.pyType) return x.pyType;
  return 'object';
}
const KO_T = { int: '정수', float: '실수', str: '글자', bool: '참거짓', NoneType: 'None', list: '리스트', tuple: '튜플', dict: '딕셔너리', function: '함수', module: '모듈' };
export const tk = x => { const t = typeName(x); return KO_T[t] ? `${KO_T[t]}(${t})` : t; };
// 받침에 따라 조사 고르기 (괄호 속 영어는 빼고 봄)
export function josa(w, a, b) {
  const s = String(w).replace(/\([^)]*\)$/, ''), c = s[s.length - 1] || '', code = c.charCodeAt(0);
  let has;
  if (code >= 0xAC00 && code <= 0xD7A3) has = (code - 0xAC00) % 28 !== 0;
  else if (/\d/.test(c)) has = '013678'.includes(c);
  else has = /[lmnLMN]/.test(c);
  return w + (has ? a : b);
}

function quote(s) {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  return q + s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(q === "'" ? /'/g : /"/g, '\\' + q) + q;
}
function flStr(v) {
  if (Number.isNaN(v)) return 'nan';
  if (!Number.isFinite(v)) return v > 0 ? 'inf' : '-inf';
  if (Number.isInteger(v) && Math.abs(v) < 1e16) return v.toFixed(1);
  let s = String(v);
  if (Math.abs(v) >= 1e16 && !s.includes('e')) s = v.toExponential();
  return s.replace(/e([+-])(\d)$/, 'e$10$2');
}
export function repr(x) { return typeof x === 'string' ? quote(x) : str(x, true); }
export function str(x, inner) {
  if (x === null || x === undefined) return 'None';
  if (x === true) return 'True';
  if (x === false) return 'False';
  if (typeof x === 'number') return String(x);
  if (x instanceof Fl) return flStr(x.v);
  if (typeof x === 'string') return inner ? quote(x) : x;
  if (Array.isArray(x)) {
    const s = x.map(repr).join(', ');
    return Object.isFrozen(x) ? (x.length === 1 ? `(${s},)` : `(${s})`) : `[${s}]`;
  }
  if (x instanceof PyDict) return '{' + [...x.m.values()].map(([k, v]) => repr(k) + ': ' + repr(v)).join(', ') + '}';
  if (x instanceof Range) return `range(${x.s}, ${x.e}${x.st !== 1 ? ', ' + x.st : ''})`;
  if (x instanceof PyFunc) return `<function ${x.name}>`;
  if (x instanceof BF) return `<built-in function ${x.name}>`;
  if (x instanceof Mod) return `<module '${x.name}'>`;
  if (x instanceof ExcInst) return inner ? `${x.type}(${quote(x.msg)})` : x.msg;
  if (x instanceof ExcClass || x instanceof TypeRef) return `<class '${x.name}'>`;
  if (x && x.repr) return x.repr();
  return String(x);
}

export function truthy(x) {
  if (x === null || x === undefined || x === false) return false;
  if (x === true) return true;
  if (typeof x === 'number') return x !== 0;
  if (x instanceof Fl) return x.v !== 0;
  if (typeof x === 'string' || Array.isArray(x)) return x.length > 0;
  if (x instanceof PyDict) return x.m.size > 0;
  if (x instanceof Range) return x.len > 0;
  return true;
}
export function num(x, what) {
  if (isNum(x)) return nv(x);
  throw E('TypeError', `${what}에는 숫자를 넣어요. ${repr(x)}${typeof x === 'string' ? ' 같은 글자는 int()나 float()로 바꿔 주세요.' : '는 쓸 수 없어요.'}`);
}
export function len(o) {
  if (typeof o === 'string' || Array.isArray(o)) return o.length;
  if (o instanceof PyDict) return o.m.size;
  if (o instanceof Range) return o.len;
  throw E('TypeError', `${josa(tk(o), '에는', '에는')} len()을 쓸 수 없어요.`);
}

/* ---------- 계산 ---------- */
function rep(seq, n) {
  if (n <= 0) return typeof seq === 'string' ? '' : (Object.isFrozen(seq) ? tuple([]) : []);
  if (typeof seq === 'string') return seq.repeat(n);
  const out = [];
  for (let i = 0; i < n; i++) out.push(...seq);
  return Object.isFrozen(seq) ? tuple(out) : out;
}
export function binop(op, a, b, inplace) {
  if (isNum(a) && isNum(b)) {
    const fl = a instanceof Fl || b instanceof Fl, x = nv(a), y = nv(b);
    switch (op) {
      case '+': return mk(x + y, fl);
      case '-': return mk(x - y, fl);
      case '*': return mk(x * y, fl);
      case '/': if (y === 0) throw E('ZeroDivisionError', '0으로 나눌 수 없어요.'); return new Fl(x / y);
      case '//': if (y === 0) throw E('ZeroDivisionError', '0으로 나눌 수 없어요.'); return mk(Math.floor(x / y), fl);
      case '%': if (y === 0) throw E('ZeroDivisionError', '0으로 나눈 나머지는 구할 수 없어요.'); return mk(x - y * Math.floor(x / y), fl);
      case '**': if (x === 0 && y < 0) throw E('ZeroDivisionError', '0을 음수 제곱할 수 없어요.'); return mk(Math.pow(x, y), fl || y < 0);
    }
  }
  if (op === '+') {
    if (typeof a === 'string' && typeof b === 'string') return a + b;
    if (Array.isArray(a) && !Object.isFrozen(a) && inplace) { a.push(...toArr(b)); return a; }
    if (Array.isArray(a) && Array.isArray(b) && Object.isFrozen(a) === Object.isFrozen(b)) { const r = a.concat(b); return Object.isFrozen(a) ? tuple(r) : r; }
    if ((typeof a === 'string' && isNum(b)) || (isNum(a) && typeof b === 'string'))
      throw E('TypeError', '글자와 숫자는 +로 이을 수 없어요. str(숫자)로 바꾸거나 f"온도: {t}"처럼 써 주세요.');
  }
  if (op === '*') {
    const seq = v => typeof v === 'string' || Array.isArray(v);
    if (seq(a) && isInt(b)) return rep(a, nv(b));
    if (isInt(a) && seq(b)) return rep(b, nv(a));
  }
  if (op === '%' && typeof a === 'string') return pctFormat(a, b);
  if (op === '-' && Array.isArray(a)) throw E('TypeError', '리스트끼리는 - 계산을 할 수 없어요. remove()로 값을 빼 보세요.');
  throw E('TypeError', `${josa(tk(a), '과', '와')} ${josa(tk(b), '은', '는')} ${op} 계산을 할 수 없어요.`);
}
export function eq(a, b) {
  if (a === b) return true;
  if (isNum(a) && isNum(b)) return nv(a) === nv(b);
  if (Array.isArray(a) && Array.isArray(b)) return Object.isFrozen(a) === Object.isFrozen(b) && a.length === b.length && a.every((v, i) => eq(v, b[i]));
  if (a instanceof PyDict && b instanceof PyDict) return a.m.size === b.m.size && a.keys().every(k => b.has(k) && eq(a.get(k), b.get(k)));
  if (a instanceof Range && b instanceof Range) return a.len === b.len && (a.len === 0 || (a.s === b.s && a.st === b.st));
  return false;
}
function order(a, b) {
  if (isNum(a) && isNum(b)) { const x = nv(a), y = nv(b); return x < y ? -1 : x > y ? 1 : 0; }
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (!eq(a[i], b[i])) return order(a[i], b[i]);
    return a.length - b.length;
  }
  throw E('TypeError', `${josa(tk(a), '과', '와')} ${josa(tk(b), '은', '는')} 크기를 비교할 수 없어요.`);
}
function contains(c, x) {
  if (typeof c === 'string') {
    if (typeof x !== 'string') throw E('TypeError', `글자 안에서는 글자만 찾을 수 있어요. ${repr(x)}는 글자가 아니에요.`);
    return c.includes(x);
  }
  if (Array.isArray(c)) return c.some(v => eq(v, x));
  if (c instanceof PyDict) return c.has(x);
  if (c instanceof Range) { if (!isNum(x)) return false; const v = nv(x), i = (v - c.s) / c.st; return Number.isInteger(i) && i >= 0 && i < c.len; }
  throw E('TypeError', `${josa(tk(c), '에는', '에는')} in을 쓸 수 없어요.`);
}
export function compare(op, a, b) {
  switch (op) {
    case '==': return eq(a, b);
    case '!=': return !eq(a, b);
    case 'in': return contains(b, a);
    case 'not in': return !contains(b, a);
    case 'is': return a === b || (a == null && b == null);
    case 'is not': return !(a === b || (a == null && b == null));
  }
  const c = order(a, b);
  return op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
}

/* ---------- 칸 꺼내기·하나씩 꺼내기 ---------- */
function index(o, k) {
  if (!isInt(k)) throw E('TypeError', `칸 번호는 정수로 써요. ${repr(k)}는 쓸 수 없어요.${k instanceof Fl ? ' int()로 바꿔 주세요.' : ''}`);
  const n = len(o);
  let i = nv(k);
  if (i < 0) i += n;
  if (i < 0 || i >= n) throw E('IndexError', n ? `${nv(k)}번 칸은 없어요. 0부터 ${n - 1}까지 쓸 수 있어요.` : '비어 있어서 꺼낼 칸이 없어요.');
  return i;
}
function sliceIdx(n, lo, hi, st) {
  st = st == null ? 1 : num(st, '슬라이스 간격');
  if (st === 0) throw E('ValueError', '슬라이스 간격은 0이 될 수 없어요.');
  const norm = (v, d) => {
    if (v == null) return d;
    v = num(v, '슬라이스');
    if (v < 0) v += n;
    return st > 0 ? Math.min(Math.max(v, 0), n) : Math.min(Math.max(v, -1), n - 1);
  };
  const a = norm(lo, st > 0 ? 0 : n - 1), b = norm(hi, st > 0 ? n : -1), out = [];
  if (st > 0) for (let i = a; i < b; i += st) out.push(i);
  else for (let i = a; i > b; i += st) out.push(i);
  return out;
}
export function getitem(o, k) {
  if (typeof o === 'string') return o[index(o, k)];
  if (Array.isArray(o)) return o[index(o, k)];
  if (o instanceof Range) return o.at(index(o, k));
  if (o instanceof PyDict) { const v = o.get(k); if (v === undefined) throw E('KeyError', `딕셔너리에 없는 키예요: ${repr(k)}`); return v; }
  throw E('TypeError', `${josa(tk(o), '에는', '에는')} [ ]를 쓸 수 없어요.`);
}
function getslice(o, lo, hi, st) {
  if (typeof o === 'string') return sliceIdx(o.length, lo, hi, st).map(i => o[i]).join('');
  if (Array.isArray(o)) { const r = sliceIdx(o.length, lo, hi, st).map(i => o[i]); return Object.isFrozen(o) ? tuple(r) : r; }
  if (o instanceof Range) return sliceIdx(o.len, lo, hi, st).map(i => o.at(i));
  throw E('TypeError', `${josa(tk(o), '에는', '에는')} [ : ]를 쓸 수 없어요.`);
}
export function setitem(o, k, v) {
  if (Array.isArray(o) && !Object.isFrozen(o)) { o[index(o, k)] = v; return; }
  if (o instanceof PyDict) { o.set(k, v); return; }
  if (typeof o === 'string') throw E('TypeError', '글자(str)는 한 칸씩 바꿀 수 없어요. 새 글자를 만들어 넣어 주세요.');
  if (isTuple(o)) throw E('TypeError', '튜플은 바꿀 수 없어요. 바꾸려면 [ ]로 만든 리스트를 쓰세요.');
  throw E('TypeError', `${josa(tk(o), '에는', '에는')} [ ]로 값을 넣을 수 없어요.`);
}
export function iter(x) {
  if (Array.isArray(x)) { let i = 0; return { next: () => (i < x.length ? { value: x[i++] } : { done: true }) }; }
  if (typeof x === 'string') { const a = [...x]; let i = 0; return { next: () => (i < a.length ? { value: a[i++] } : { done: true }) }; }
  if (x instanceof Range) { let i = 0; return { next: () => (i < x.len ? { value: x.at(i++) } : { done: true }) }; }
  if (x instanceof PyDict) return iter(x.keys());
  if (isNum(x)) throw E('TypeError', `숫자는 for로 하나씩 꺼낼 수 없어요. range(${str(x)})처럼 써 주세요.`);
  throw E('TypeError', `${josa(tk(x), '은', '는')} 하나씩 꺼낼 수 없어요.`);
}
export function toArr(x) { const it = iter(x), a = []; for (;;) { const n = it.next(); if (n.done) return a; a.push(n.value); } }

/* ---------- 서식 ---------- */
export function fmtSpec(v, spec) {
  if (!spec) return str(v);
  const m = /^(?:(.)?([<>^]))?([+\- ])?(0)?(\d+)?([,_])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/.exec(spec);
  if (!m) throw E('ValueError', `알 수 없는 서식이에요: ${spec}`);
  const [, fill, align, sign, zero, width, comma, prec, type] = m;
  let s;
  if ((type && 'eEfF%gGd'.includes(type)) || (prec != null && isNum(v))) {
    if (!isNum(v)) throw E('ValueError', `숫자가 아닌 값에는 숫자 서식(:${spec})을 쓸 수 없어요.`);
    let x = nv(v);
    if (type === '%') x *= 100;
    if (type === 'd') { if (v instanceof Fl) throw E('ValueError', '실수에는 :d 서식을 쓸 수 없어요. :.0f를 써 보세요.'); s = String(Math.trunc(x)); }
    else if (type === 'e' || type === 'E') s = x.toExponential(prec == null ? 6 : +prec).replace(/e([+-])(\d)$/, 'e$10$2');
    else if (!type || type === 'g' || type === 'G') s = String(Number(x.toPrecision(Math.max(1, prec == null ? 6 : +prec))));
    else s = x.toFixed(prec == null ? 6 : +prec);
    if (type === '%') s += '%';
    if (comma) s = s.replace(/^(-?\d+)/, d => d.replace(/\B(?=(\d{3})+(?!\d))/g, comma));
    if (sign === '+' && x >= 0) s = '+' + s;
    else if (sign === ' ' && x >= 0) s = ' ' + s;
  } else s = str(v);
  if (width && s.length < +width) {
    const pad = +width - s.length;
    if (zero && !align && isNum(v)) { const sg = /^[+-]/.test(s); s = sg ? s[0] + '0'.repeat(pad) + s.slice(1) : '0'.repeat(pad) + s; }
    else {
      const f = fill || ' ', al = align || (isNum(v) ? '>' : '<');
      s = al === '<' ? s + f.repeat(pad) : al === '>' ? f.repeat(pad) + s : f.repeat(pad >> 1) + s + f.repeat(pad - (pad >> 1));
    }
  }
  return s;
}
function pyFormat(s, args, kw) {
  let auto = 0;
  return s.replace(/\{\{|\}\}|\{([^{}]*)\}/g, (m, inner) => {
    if (m === '{{') return '{';
    if (m === '}}') return '}';
    const ci = inner.indexOf(':');
    let field = ci < 0 ? inner : inner.slice(0, ci), conv = '';
    const spec = ci < 0 ? '' : inner.slice(ci + 1), bang = field.indexOf('!');
    if (bang >= 0) { conv = field.slice(bang + 1); field = field.slice(0, bang); }
    let v;
    if (field === '') v = args[auto++];
    else if (/^\d+$/.test(field)) v = args[+field];
    else { const kv = kw.find(x => x[0] === field); v = kv ? kv[1] : undefined; }
    if (v === undefined) throw E('IndexError', 'format()에 넣은 값이 { } 수보다 적어요.');
    return fmtSpec(conv === 'r' ? repr(v) : v, spec);
  });
}
function pctFormat(s, b) {
  const vals = isTuple(b) ? b : [b];
  let i = 0;
  const out = s.replace(/%([-+ 0]*)(\d+)?(?:\.(\d+))?([sdifr%])/g, (m, fl, w, p, t) => {
    if (t === '%') return '%';
    if (i >= vals.length) throw E('TypeError', '% 서식에 넣을 값이 모자라요.');
    const v = vals[i++], left = fl.includes('-') ? '<' : '';
    if (t === 's' || t === 'r') return fmtSpec(t === 'r' ? repr(v) : str(v), (left || '>') + (w || ''));
    const x = num(v, '% 서식');
    if (t === 'f') return fmtSpec(new Fl(x), left + (fl.includes('+') ? '+' : '') + (fl.includes('0') && !left ? '0' : '') + (w || '') + '.' + (p == null ? 6 : p) + 'f');
    return fmtSpec(Math.trunc(x), left + (fl.includes('+') ? '+' : '') + (fl.includes('0') && !left ? '0' : '') + (w || '') + 'd');
  });
  if (i < vals.length) throw E('TypeError', '% 서식에 넣을 값이 너무 많아요.');
  return out;
}

/* ---------- 매개변수 정리 (내장 함수용) ---------- */
export function P(fname, args, kw, names, defs = {}) {
  const o = {};
  if (args.length > names.length) throw E('TypeError', `${fname}()에는 값을 ${names.length}개까지 넣을 수 있어요. ${args.length}개를 넣었어요.`);
  args.forEach((v, i) => { o[names[i]] = v; });
  for (const [k, v] of kw) {
    if (!names.includes(k)) throw E('TypeError', `${fname}()에서 쓸 수 없는 이름이에요: ${k}=`);
    if (k in o) throw E('TypeError', `${fname}()에 ${k} 값을 두 번 넣었어요.`);
    o[k] = v;
  }
  names.forEach(n => {
    if (n in o) return;
    if (n in defs) o[n] = defs[n];
    else throw E('TypeError', `${fname}()에 ${n} 값을 넣어 주세요.`);
  });
  return o;
}
// 비슷한 이름 찾기(오타 도움말)
export function near(name, list) {
  const low = name.toLowerCase();
  let best = null, bd = 3;
  for (const c of list) {
    if (c.toLowerCase() === low) return c;
    if (Math.abs(c.length - name.length) > 2 || name.length < 3) continue;
    const d = lev(low, c.toLowerCase());
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/* ---------- 글자를 낱말로 ---------- */
const KW = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
const OPS = ['**=', '//=', '>>=', '<<=', '!=', '==', '<=', '>=', '**', '//', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '->', '<<', '>>',
  '+', '-', '*', '/', '%', '<', '>', '=', '(', ')', '[', ']', '{', '}', ',', ':', '.', ';', '@', '&', '|', '^', '~'];
const PAIR = { '(': ')', '[': ']', '{': '}' };
const ESC = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', 0: '\0', a: '\x07', b: '\b', f: '\f', v: '\v', '\n': '' };
const ID0 = /[\p{L}_]/u, ID1 = /[\p{L}\p{N}_]/u;

export function tokenize(src, line0 = 1) {
  src = src.replace(/\r\n?/g, '\n');
  const toks = [], indents = [0], open = [], N = src.length;
  let pos = 0, line = line0, bol = true;
  const fail = (msg, ln = line) => { throw new PyError('SyntaxError', msg, ln); };
  const push = (t, v) => toks.push({ t, v, line });
  function readStr(pre) {
    const q = src[pos], tri = src.startsWith(q + q + q, pos), raw = pre.includes('r'), l0 = line;
    pos += tri ? 3 : 1;
    let s = '';
    for (;;) {
      if (pos >= N) fail(tri ? `${q}${q}${q}로 연 글자를 닫지 않았어요.` : `따옴표(${q})를 닫지 않았어요.`, l0);
      const ch = src[pos];
      if (tri ? src.startsWith(q + q + q, pos) : ch === q) { pos += tri ? 3 : 1; break; }
      if (ch === '\n') { if (!tri) fail(`따옴표(${q})를 닫지 않았어요. 글자는 같은 줄에서 닫아 주세요.`, l0); line++; }
      if (ch === '\\' && pos + 1 < N) {
        const e = src[pos + 1];
        if (e === '\n') line++;
        if (raw) { s += ch + e; pos += 2; continue; }
        if (e === 'u' && /^[\da-fA-F]{4}$/.test(src.substr(pos + 2, 4))) { s += String.fromCharCode(parseInt(src.substr(pos + 2, 4), 16)); pos += 6; continue; }
        s += e in ESC ? ESC[e] : '\\' + e; pos += 2; continue;
      }
      s += ch; pos++;
    }
    const k = { t: pre.includes('f') ? 'fstr' : 'str', v: s, line: l0 };
    toks.push(k);
  }
  while (pos < N) {
    if (bol && !open.length) {
      let col = 0, p = pos;
      while (p < N && (src[p] === ' ' || src[p] === '\t')) { col = src[p] === '\t' ? col - (col % 4) + 4 : col + 1; p++; }
      if (p >= N || src[p] === '\n' || src[p] === '#') {        // 빈 줄·주석만 있는 줄
        while (p < N && src[p] !== '\n') p++;
        pos = p + 1; line++;
        continue;
      }
      pos = p; bol = false;
      const top = indents[indents.length - 1];
      if (col > top) { indents.push(col); push('indent'); }
      else if (col < top) {
        while (indents[indents.length - 1] > col) { indents.pop(); push('dedent'); }
        if (indents[indents.length - 1] !== col) throw new PyError('IndentationError', '들여쓰기 칸 수가 위 줄들과 맞지 않아요. 같은 묶음의 줄은 칸 수를 똑같이 맞춰 주세요.', line);
      }
      continue;
    }
    const c = src[pos];
    if (c === '\n') { if (!open.length) { push('nl'); bol = true; } pos++; line++; continue; }
    if (c === ' ' || c === '\t') { pos++; continue; }
    if (c === '#') { while (pos < N && src[pos] !== '\n') pos++; continue; }
    if (c === '\\' && src[pos + 1] === '\n') { pos += 2; line++; continue; }
    const sm = /^([rRfFbBuU]{0,2})(['"])/.exec(src.substr(pos, 3));
    if (sm && /^[rRfFbBuU]*$/.test(sm[1])) { pos += sm[1].length; readStr(sm[1].toLowerCase()); continue; }
    if (ID0.test(c)) {
      let p = pos + 1;
      while (p < N && ID1.test(src[p])) p++;
      const w = src.slice(pos, p);
      pos = p;
      push(KW.has(w) ? 'kw' : 'name', w);
      continue;
    }
    if (/\d/.test(c) || (c === '.' && /\d/.test(src[pos + 1] || ''))) {
      const m = /^(?:0[xX][\da-fA-F_]+|0[bB][01_]+|\d[\d_]*\.?[\d_]*(?:[eE][+-]?\d+)?|\.\d[\d_]*(?:[eE][+-]?\d+)?)/.exec(src.slice(pos, pos + 64));
      const t = m[0].replace(/_/g, '');
      pos += m[0].length;
      if (pos < N && ID1.test(src[pos])) fail(`숫자 바로 뒤에 글자가 붙어 있어요: ${m[0]}${src[pos]}. 곱하기는 3 * x처럼 *를 써요.`);
      const hex = /^0[xX]/.test(t), bin = /^0[bB]/.test(t), fl = !hex && !bin && /[.eE]/.test(t);
      const v = hex ? parseInt(t.slice(2), 16) : bin ? parseInt(t.slice(2), 2) : Number(t);
      push('num', fl ? new Fl(v) : v);
      continue;
    }
    let op = null;
    for (const o of OPS) if (src.startsWith(o, pos)) { op = o; break; }
    if (op) {
      if (PAIR[op]) open.push([op, line]);
      else if (')]}'.includes(op)) {
        const o = open.pop();
        if (!o) fail(`닫는 괄호 ${op}가 짝 없이 있어요.`);
        if (PAIR[o[0]] !== op) fail(`${o[1]}번째 줄의 괄호 ${o[0]}와 짝이 맞지 않는 ${op}가 있어요.`);
      }
      push('op', op); pos += op.length;
      continue;
    }
    if (c === '!') fail('파이썬에서는 ! 대신 not을 써요.');
    if ('“”‘’'.includes(c)) fail('한글 입력용 따옴표(“ ” ‘ ’)예요. 키보드의 " 나 \' 로 바꿔 주세요.');
    if (/[\uFF01-\uFF5E\u3000-\u303F]/.test(c)) fail(`'${c}'는 한글 입력 상태에서 친 기호 같아요. 영어 입력으로 바꿔 다시 쳐 주세요.`);
    fail(`'${c}'는 파이썬 코드에 쓸 수 없는 글자예요.`);
  }
  if (open.length) { const o = open[open.length - 1]; fail(`${o[1]}번째 줄의 괄호 ${o[0]}를 ${PAIR[o[0]]}로 닫지 않았어요.`, o[1]); }
  if (toks.length && toks[toks.length - 1].t !== 'nl') push('nl');
  while (indents.length > 1) { indents.pop(); push('dedent'); }
  push('eof');
  return toks;
}

/* ---------- 낱말을 나무 모양으로 ---------- */
const tokText = k => (k.t === 'str' || k.t === 'fstr' ? quote(k.v) : k.t === 'num' ? str(k.v) : k.t === 'nl' ? '줄 끝' : k.t === 'eof' ? '코드 끝' : k.v);
const C_TYPES = ['void', 'int', 'float', 'double', 'char', 'long', 'bool', 'boolean', 'String', 'const'];

function collect(t, set) {
  if (t.t === 'name') set.add(t.id);
  else if (t.t === 'tuple' || t.t === 'list') t.items.forEach(x => collect(x, set));
}
// 함수 안에서 값을 넣는 이름 = 함수 안 변수 (global로 밝힌 것은 빼고)
function scope(body, params) {
  const loc = new Set(params), glob = new Set();
  const walk = ss => ss.forEach(s => {
    switch (s.t) {
      case 'assign': s.targets.forEach(t => collect(t, loc)); break;
      case 'aug': collect(s.target, loc); break;
      case 'for': collect(s.target, loc); walk(s.body); if (s.orelse) walk(s.orelse); break;
      case 'def': loc.add(s.name); break;
      case 'import': s.names.forEach(([m, as]) => loc.add(as || m.split('.')[0])); break;
      case 'from': if (s.names !== '*') s.names.forEach(([n, as]) => loc.add(as || n)); break;
      case 'global': s.names.forEach(n => glob.add(n)); break;
      case 'if': s.branches.forEach(b => walk(b[1])); if (s.orelse) walk(s.orelse); break;
      case 'while': walk(s.body); if (s.orelse) walk(s.orelse); break;
      case 'try': walk(s.body); s.handlers.forEach(h => { if (h.name) loc.add(h.name); walk(h.body); }); if (s.orelse) walk(s.orelse); if (s.fin) walk(s.fin); break;
      case 'del': s.targets.forEach(t => collect(t, loc)); break;
    }
  });
  walk(body);
  glob.forEach(n => loc.delete(n));
  return { locals: loc, globals: glob };
}

class Parser {
  constructor(toks) { this.t = toks; this.i = 0; this.loops = 0; this.funcs = 0; }
  get k() { return this.t[this.i]; }
  la(n) { return this.t[Math.min(this.i + n, this.t.length - 1)]; }
  next() { return this.t[this.i++]; }
  isOp(v) { const k = this.k; return k.t === 'op' && k.v === v; }
  isKw(v) { const k = this.k; return k.t === 'kw' && k.v === v; }
  eatOp(v) { return this.isOp(v) ? this.next() : null; }
  eatKw(v) { return this.isKw(v) ? this.next() : null; }
  fail(msg, tok = this.k, type = 'SyntaxError') {
    let line = tok.line;
    if (tok.t === 'eof' && this.i > 0) line = this.t[this.i - 1].line;
    throw new PyError(type, msg, line);
  }
  name(what) {
    const k = this.k;
    if (k.t !== 'name') this.fail(k.t === 'kw' ? `${k.v}는 파이썬이 쓰는 낱말이라 ${what}으로 쓸 수 없어요.` : `여기에는 ${what}이 와야 해요.`);
    return this.next().v;
  }
  file() {
    const body = [];
    while (this.k.t !== 'eof') {
      if (this.k.t === 'nl') { this.next(); continue; }
      body.push(...this.stmt());
    }
    return body;
  }
  stmt() {
    const k = this.k;
    if (k.t === 'indent') this.fail('여기는 들여 쓰면 안 돼요. 줄 앞의 빈칸을 위 줄과 맞춰 주세요.', k, 'IndentationError');
    if (k.t === 'kw') {
      switch (k.v) {
        case 'if': return [this.ifS()];
        case 'while': return [this.whileS()];
        case 'for': return [this.forS()];
        case 'def': return [this.defS()];
        case 'try': return [this.tryS()];
        case 'class': this.fail('class는 이 실습에서 쓰지 않아요.'); break;
        case 'with': this.fail('with는 이 실습에서 쓰지 않아요.'); break;
        case 'elif': case 'else': this.fail(`${k.v} 위에 짝이 되는 if가 없어요. if와 들여쓰기 칸 수가 같은지 확인하세요.`); break;
        case 'except': case 'finally': this.fail(`${k.v} 위에 짝이 되는 try가 없어요.`); break;
      }
    }
    return this.simple();
  }
  simple() {
    const out = [this.small()];
    while (this.eatOp(';')) { if (this.k.t === 'nl' || this.k.t === 'eof') break; out.push(this.small()); }
    if (this.k.t === 'nl') this.next();
    else if (this.k.t !== 'eof') this.junk(out[out.length - 1]);
    return out;
  }
  junk(last) {
    const k = this.k, e = last && last.t === 'expr' ? last.e : null;
    if (e && e.t === 'name' && e.id === 'print') this.fail('print는 괄호와 함께 써요. 예: print("안녕")');
    if (e && e.t === 'name' && C_TYPES.includes(e.id) && k.t === 'name') this.fail(`파이썬에서는 ${e.id} 같은 자료형을 앞에 쓰지 않아요. 변수는 x = 1, 함수는 def 이름():처럼 만들어요.`);
    if (k.t === 'op' && k.v === '{') this.fail('파이썬은 { } 대신 :(콜론)과 들여쓰기로 묶어요.');
    if (k.t === 'op' && k.v === '&') this.fail('그리고(&&)는 and를 써요.');
    if (k.t === 'op' && k.v === '|') this.fail('또는(||)은 or를 써요.');
    if (k.t === 'op' && k.v === ':') this.fail(':(콜론)은 if, for, while, def 줄 끝에 써요.');
    if (k.t === 'name' || k.t === 'num' || k.t === 'str' || k.t === 'fstr') this.fail(`${tokText(k)} 앞에 쉼표(,)나 연산 기호가 빠졌거나, 줄을 나눠야 할 것 같아요.`);
    this.fail(`${tokText(k)} 부분을 이해할 수 없어요.`);
  }
  endOfStmt() { const k = this.k; return k.t === 'nl' || k.t === 'eof' || (k.t === 'op' && k.v === ';'); }
  dotted() { let n = this.name('모듈 이름'); while (this.eatOp('.')) n += '.' + this.name('모듈 이름'); return n; }
  small() {
    const k = this.k, line = k.line;
    if (k.t === 'op' && k.v === '//') this.fail('파이썬의 주석은 // 대신 #으로 시작해요.');
    if (k.t === 'kw') {
      switch (k.v) {
        case 'pass': this.next(); return { t: 'pass', line };
        case 'break': case 'continue':
          this.next();
          if (!this.loops) this.fail(`${k.v}는 반복문(while, for) 안에서만 쓸 수 있어요.`, k);
          return { t: k.v, line };
        case 'return': {
          this.next();
          if (!this.funcs) this.fail('return은 함수(def) 안에서만 쓸 수 있어요.', k);
          return { t: 'return', v: this.endOfStmt() ? null : this.testList(), line };
        }
        case 'global': {
          this.next();
          const names = [this.name('변수 이름')];
          while (this.eatOp(',')) names.push(this.name('변수 이름'));
          return { t: 'global', names, line };
        }
        case 'nonlocal': this.fail('nonlocal은 이 실습에서 쓰지 않아요.'); break;
        case 'import': {
          this.next();
          const names = [];
          do { const m = this.dotted(); names.push([m, this.eatKw('as') ? this.name('별명') : null]); } while (this.eatOp(','));
          return { t: 'import', names, line };
        }
        case 'from': {
          this.next();
          const mod = this.dotted();
          if (!this.eatKw('import')) this.fail('from 모듈 import 이름 꼴로 써요. 예: from time import sleep');
          let names;
          if (this.eatOp('*')) names = '*';
          else {
            const par = this.eatOp('(');
            names = [];
            do {
              if (par && this.isOp(')')) break;
              const n = this.name('가져올 이름');
              names.push([n, this.eatKw('as') ? this.name('별명') : null]);
            } while (this.eatOp(','));
            if (par && !this.eatOp(')')) this.fail('괄호 )를 닫아 주세요.');
          }
          return { t: 'from', mod, names, line };
        }
        case 'raise': this.next(); return { t: 'raise', e: this.endOfStmt() ? null : this.test(), line };
        case 'del': {
          this.next();
          const targets = [this.atomExpr()];
          while (this.eatOp(',')) targets.push(this.atomExpr());
          return { t: 'del', targets, line };
        }
        case 'assert': { this.next(); const c = this.test(); return { t: 'assert', c, m: this.eatOp(',') ? this.test() : null, line }; }
      }
    }
    const e = this.testList();
    const kk = this.k;
    if (kk.t === 'op' && ['+=', '-=', '*=', '/=', '//=', '%=', '**='].includes(kk.v)) {
      this.next();
      this.checkTarget(e, true);
      return { t: 'aug', op: kk.v.slice(0, -1), target: e, v: this.testList(), line };
    }
    if (this.isOp('=')) {
      const targets = [e];
      while (this.eatOp('=')) targets.push(this.testList());
      const v = targets.pop();
      targets.forEach(t => this.checkTarget(t));
      return { t: 'assign', targets, v, line };
    }
    return { t: 'expr', e, line };
  }
  checkTarget(t, aug) {
    if (t.t === 'name' || t.t === 'attr' || t.t === 'idx') return;
    if (!aug && (t.t === 'tuple' || t.t === 'list')) { t.items.forEach(x => this.checkTarget(x)); return; }
    if (t.t === 'call') this.fail('함수를 부른 결과( )에는 값을 넣을 수 없어요. = 왼쪽에는 변수 이름을 써요.', t);
    if (t.t === 'cmp') this.fail('같은지 비교할 때는 = 대신 ==를 써요.', t);
    this.fail('= 왼쪽에는 값을 넣을 변수 이름이 와야 해요.', t);
  }
  block() {
    if (!this.eatOp(':')) {
      if (this.isOp('=')) this.fail('같은지 비교할 때는 = 대신 ==를 써요.');
      if (this.k.t === 'nl' || this.k.t === 'eof') this.fail('줄 끝에 :(콜론)을 빠뜨렸어요.', this.t[this.i - 1]);
      this.fail(`${tokText(this.k)} 부분을 이해할 수 없어요. 줄 끝에 :(콜론)이 있는지도 확인하세요.`);
    }
    if (this.k.t === 'nl') {
      this.next();
      if (this.k.t !== 'indent') this.fail(':(콜론) 다음 줄은 들여 써야 해요. 줄 앞에 빈칸 4칸을 넣어 주세요.', this.k, 'IndentationError');
      this.next();
      const body = [];
      while (this.k.t !== 'dedent' && this.k.t !== 'eof') {
        if (this.k.t === 'nl') { this.next(); continue; }
        body.push(...this.stmt());
      }
      if (this.k.t === 'dedent') this.next();
      return body;
    }
    if (this.k.t === 'eof') this.fail(':(콜론) 다음에 할 일을 써 주세요.');
    return this.simple();
  }
  ifS() {
    const line = this.next().line, branches = [[this.test(), this.block()]];
    let orelse = null;
    for (;;) {
      if (this.isKw('elif')) { this.next(); branches.push([this.test(), this.block()]); continue; }
      if (this.isKw('else')) {
        this.next();
        if (this.isKw('if')) this.fail('파이썬에서는 else if 대신 elif를 써요.');
        orelse = this.block();
      }
      break;
    }
    return { t: 'if', line, branches, orelse };
  }
  loopBody() { this.loops++; const b = this.block(); this.loops--; return b; }
  whileS() {
    const line = this.next().line, c = this.test(), body = this.loopBody();
    return { t: 'while', line, c, body, orelse: this.eatKw('else') ? this.block() : null };
  }
  targetList() {
    const a = [this.atomExpr()];
    while (this.eatOp(',')) { if (this.isKw('in')) break; a.push(this.atomExpr()); }
    const t = a.length === 1 ? a[0] : { t: 'tuple', items: a, line: a[0].line };
    this.checkTarget(t);
    return t;
  }
  forS() {
    const line = this.next().line, target = this.targetList();
    if (!this.eatKw('in')) this.fail('for 변수 in 범위: 꼴로 써요. 예: for i in range(5):');
    const it = this.testList(), body = this.loopBody();
    return { t: 'for', line, target, it, body, orelse: this.eatKw('else') ? this.block() : null };
  }
  params(end) {
    const ps = [];
    while (!this.isOp(end)) {
      if (this.isOp('*') || this.isOp('**')) this.fail('*args 같은 꼴은 이 실습에서 쓰지 않아요.');
      const p = { name: this.name('매개변수 이름') };
      if (end === ')' && this.eatOp(':')) this.test();          // 자료형 힌트는 건너뜀
      if (this.eatOp('=')) p.def = this.test();
      else if (ps.some(q => q.def)) this.fail('기본값이 있는 매개변수 뒤에는 기본값 없는 매개변수를 쓸 수 없어요.');
      ps.push(p);
      if (!this.eatOp(',')) break;
    }
    return ps;
  }
  defS() {
    const line = this.next().line, name = this.name('함수 이름');
    if (!this.eatOp('(')) this.fail('함수 이름 뒤에 ( )를 써요. 예: def blink():');
    const params = this.params(')');
    if (!this.eatOp(')')) this.fail('괄호 )를 닫아 주세요.');
    if (this.eatOp('->')) this.test();
    const sl = this.loops;
    this.loops = 0; this.funcs++;
    const body = this.block();
    this.funcs--; this.loops = sl;
    const sc = scope(body, params.map(p => p.name));
    return { t: 'def', line, name, params, body, locals: sc.locals, globals: sc.globals };
  }
  tryS() {
    const line = this.next().line, body = this.block(), handlers = [];
    while (this.isKw('except')) {
      const hl = this.next().line;
      let type = null, name = null;
      if (!this.isOp(':')) {
        type = this.test();
        if (this.eatKw('as')) name = this.name('오류 이름');
        else if (this.isOp(',')) this.fail('except A, B: 대신 except (A, B):처럼 괄호로 묶어요.');
      }
      handlers.push({ type, name, body: this.block(), line: hl });
    }
    const orelse = handlers.length && this.eatKw('else') ? this.block() : null;
    const fin = this.eatKw('finally') ? this.block() : null;
    if (!handlers.length && !fin) this.fail('try 다음에는 except나 finally가 있어야 해요.');
    return { t: 'try', line, body, handlers, orelse, fin };
  }

  /* 식 */
  startsExpr() {
    const k = this.k;
    if (k.t === 'name' || k.t === 'num' || k.t === 'str' || k.t === 'fstr') return true;
    if (k.t === 'kw') return ['not', 'lambda', 'True', 'False', 'None'].includes(k.v);
    return k.t === 'op' && ['(', '[', '{', '-', '+', '~'].includes(k.v);
  }
  testList() {
    const line = this.k.line, a = this.test();
    if (!this.isOp(',')) return a;
    const items = [a];
    while (this.eatOp(',')) { if (!this.startsExpr()) break; items.push(this.test()); }
    return { t: 'tuple', items, line };
  }
  test() {
    if (this.isKw('lambda')) {
      const line = this.next().line, params = this.params(':');
      if (!this.eatOp(':')) this.fail('lambda 매개변수: 식 꼴로 써요.');
      const body = this.test();
      return { t: 'lambda', line, params, body, name: '<lambda>', lambda: true, locals: new Set(params.map(p => p.name)), globals: new Set() };
    }
    const a = this.orT();
    if (this.isKw('if')) {
      const line = this.next().line, c = this.orT();
      if (!this.eatKw('else')) this.fail('값1 if 조건 else 값2 꼴로 써요. else가 빠졌어요.');
      return { t: 'ifx', c, a, b: this.test(), line };
    }
    return a;
  }
  orT() { let a = this.andT(); while (this.isKw('or')) { const line = this.next().line; a = { t: 'or', a, b: this.andT(), line }; } return a; }
  andT() { let a = this.notT(); while (this.isKw('and')) { const line = this.next().line; a = { t: 'and', a, b: this.notT(), line }; } return a; }
  notT() { if (this.isKw('not')) { const line = this.next().line; return { t: 'not', a: this.notT(), line }; } return this.comp(); }
  comp() {
    const first = this.arith(), ops = [], items = [first];
    for (;;) {
      const k = this.k;
      let op = null;
      if (k.t === 'op' && ['<', '>', '==', '>=', '<=', '!='].includes(k.v)) { this.next(); op = k.v; }
      else if (this.isKw('in')) { this.next(); op = 'in'; }
      else if (this.isKw('not') && this.la(1).t === 'kw' && this.la(1).v === 'in') { this.next(); this.next(); op = 'not in'; }
      else if (this.isKw('is')) { this.next(); op = this.eatKw('not') ? 'is not' : 'is'; }
      else break;
      ops.push(op);
      items.push(this.arith());
    }
    return ops.length ? { t: 'cmp', ops, items, line: first.line } : first;
  }
  arith() {
    let a = this.term();
    while (this.k.t === 'op' && (this.k.v === '+' || this.k.v === '-')) { const k = this.next(); a = { t: 'bin', op: k.v, a, b: this.term(), line: k.line }; }
    return a;
  }
  term() {
    let a = this.factor();
    while (this.k.t === 'op' && ['*', '/', '//', '%'].includes(this.k.v)) { const k = this.next(); a = { t: 'bin', op: k.v, a, b: this.factor(), line: k.line }; }
    return a;
  }
  factor() {
    const k = this.k;
    if (k.t === 'op' && (k.v === '-' || k.v === '+' || k.v === '~')) {
      this.next();
      const a = this.factor();
      if (a.t === 'num' && k.v === '-') return { t: 'num', v: a.v instanceof Fl ? new Fl(-a.v.v) : -a.v, line: k.line };
      return { t: 'un', op: k.v, a, line: k.line };
    }
    const a = this.atomExpr();
    if (this.isOp('**')) { const kk = this.next(); return { t: 'bin', op: '**', a, b: this.factor(), line: kk.line }; }
    return a;
  }
  atomExpr() {
    let a = this.atom();
    for (;;) {
      const k = this.k;
      if (k.t !== 'op') break;
      if (k.v === '(') { this.next(); const c = this.callArgs(k.line); a = { t: 'call', f: a, args: c.args, kw: c.kw, line: k.line }; continue; }
      if (k.v === '[') { this.next(); const i = this.subscript(); this.close(']', k.line); a = { t: 'idx', o: a, i, line: k.line }; continue; }
      if (k.v === '.') {
        this.next();
        const nk = this.k;
        if (nk.t !== 'name' && nk.t !== 'kw') this.fail('점(.) 뒤에는 이름이 와야 해요.');
        this.next();
        a = { t: 'attr', o: a, name: nk.v, line: k.line };
        continue;
      }
      break;
    }
    return a;
  }
  callArgs(openLine) {
    const args = [], kw = [];
    while (!this.isOp(')')) {
      if (this.k.t === 'name' && this.la(1).t === 'op' && this.la(1).v === '=') {
        const n = this.next().v;
        this.next();
        kw.push([n, this.test()]);
      } else {
        if (this.isOp('*') || this.isOp('**')) this.fail('*를 붙여 넘기는 꼴은 이 실습에서 쓰지 않아요.');
        if (kw.length) this.fail('이름=값 다음에는 그냥 값을 쓸 수 없어요.');
        let e = this.test();
        if (this.isKw('for')) e = this.comprehension(e, e.line);
        args.push(e);
      }
      if (!this.eatOp(',')) break;
    }
    this.close(')', openLine);
    return { args, kw };
  }
  close(c, line) {
    if (this.eatOp(c)) return;
    if (this.isOp('=')) this.fail('같은지 비교할 때는 = 대신 ==를 써요.');
    this.fail(`${line}번째 줄에서 연 괄호를 ${c}로 닫지 않았거나, 쉼표(,)가 빠졌어요.`, { line });
  }
  subscript() {
    const line = this.k.line;
    let lo = null, hi = null, st = null;
    if (!this.isOp(':')) { lo = this.test(); if (!this.isOp(':')) return lo; }
    this.next();
    if (!this.isOp(']') && !this.isOp(':')) hi = this.test();
    if (this.eatOp(':') && !this.isOp(']')) st = this.test();
    return { t: 'slice', lo, hi, st, line };
  }
  comprehension(e, line) {
    const gens = [];
    while (this.eatKw('for')) {
      const target = this.targetList();
      if (!this.eatKw('in')) this.fail('for 변수 in 범위 꼴로 써요.');
      const it = this.orT(), conds = [];
      while (this.isKw('if')) { this.next(); conds.push(this.orT()); }
      gens.push({ target, it, conds });
    }
    const names = new Set();
    gens.forEach(g => collect(g.target, names));
    return { t: 'lcomp', e, gens, line, scope: { name: '<listcomp>', locals: names, globals: new Set() } };
  }
  atom() {
    const k = this.k, line = k.line;
    switch (k.t) {
      case 'name': this.next(); return { t: 'name', id: k.v, line };
      case 'num': this.next(); return { t: 'num', v: k.v, line };
      case 'str': case 'fstr': {
        const parts = [];
        let f = false;
        while (this.k.t === 'str' || this.k.t === 'fstr') {
          const s = this.next();
          if (s.t === 'fstr') { f = true; parts.push(...this.fparts(s.v, s.line)); } else parts.push(s.v);
        }
        return f ? { t: 'fstr', parts, line } : { t: 'str', v: parts.join(''), line };
      }
      case 'kw':
        if (k.v === 'True' || k.v === 'False' || k.v === 'None') { this.next(); return { t: 'const', v: k.v === 'True' ? true : k.v === 'False' ? false : null, line }; }
        break;
      case 'op':
        if (k.v === '(') {
          this.next();
          if (this.eatOp(')')) return { t: 'tuple', items: [], line };
          const a = this.test();
          if (this.isKw('for')) { const c = this.comprehension(a, line); this.close(')', line); return c; }
          if (this.isOp(',')) {
            const items = [a];
            while (this.eatOp(',')) { if (this.isOp(')')) break; items.push(this.test()); }
            this.close(')', line);
            return { t: 'tuple', items, line };
          }
          this.close(')', line);
          return a;
        }
        if (k.v === '[') {
          this.next();
          if (this.eatOp(']')) return { t: 'list', items: [], line };
          const a = this.test();
          if (this.isKw('for')) { const c = this.comprehension(a, line); this.close(']', line); return c; }
          const items = [a];
          while (this.eatOp(',')) { if (this.isOp(']')) break; items.push(this.test()); }
          this.close(']', line);
          return { t: 'list', items, line };
        }
        if (k.v === '{') {
          this.next();
          const keys = [], vals = [];
          while (!this.isOp('}')) {
            keys.push(this.test());
            if (!this.eatOp(':')) this.fail('딕셔너리는 {키: 값} 꼴로 써요.');
            vals.push(this.test());
            if (!this.eatOp(',')) break;
          }
          this.close('}', line);
          return { t: 'dict', keys, vals, line };
        }
    }
    const p1 = this.t[this.i - 1], p2 = this.t[this.i - 2];
    if (p1 && p2 && p1.t === 'op' && p2.t === 'op' && p1.v === p2.v && (p1.v === '+' || p1.v === '-')) this.fail(`파이썬에는 ${p1.v}${p1.v}가 없어요. x ${p1.v}= 1처럼 써요.`);
    if (k.t === 'nl' || k.t === 'eof' || k.t === 'indent' || k.t === 'dedent') this.fail('식이 덜 끝났어요. 이 줄의 끝을 확인하세요.', p1 || k);
    if (k.t === 'kw') this.fail(`${k.v}는 이 자리에 쓸 수 없어요.`);
    this.fail(`${tokText(k)} 앞에 값이 있어야 해요.`);
  }
  fparts(s, line) {
    const parts = [];
    let lit = '', i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '{') {
        if (s[i + 1] === '{') { lit += '{'; i += 2; continue; }
        let d = 0, j = i + 1, q = null;
        for (; j < s.length; j++) {
          const ch = s[j];
          if (q) { if (ch === q) q = null; continue; }
          if (ch === '"' || ch === "'") q = ch;
          else if ('([{'.includes(ch)) d++;
          else if (')]}'.includes(ch)) { if (ch === '}' && d === 0) break; d--; }
        }
        if (j >= s.length) this.fail('f글자의 {를 }로 닫지 않았어요.', { line });
        let inner = s.slice(i + 1, j), spec = '', conv = '';
        for (let k = 0, d2 = 0, q2 = null; k < inner.length; k++) {
          const ch = inner[k];
          if (q2) { if (ch === q2) q2 = null; continue; }
          if (ch === '"' || ch === "'") q2 = ch;
          else if ('([{'.includes(ch)) d2++;
          else if (')]}'.includes(ch)) d2--;
          else if (d2 === 0 && ch === '!' && inner[k + 1] !== '=') { conv = inner[k + 1]; spec = inner.slice(k + 2).replace(/^:/, ''); inner = inner.slice(0, k); break; }
          else if (d2 === 0 && ch === ':') { spec = inner.slice(k + 1); inner = inner.slice(0, k); break; }
        }
        if (/[^=!<>]=\s*$/.test(inner)) { lit += inner; inner = inner.replace(/=\s*$/, ''); if (!conv && !spec) conv = 'r'; }
        if (lit) { parts.push(lit); lit = ''; }
        if (!inner.trim()) this.fail('f글자의 { } 안이 비어 있어요.', { line });
        const sub = new Parser(tokenize(inner.trim(), line));
        const e = sub.test();
        if (sub.k.t === 'nl') sub.next();
        if (sub.k.t !== 'eof') sub.fail('f글자의 { } 안을 이해할 수 없어요.');
        parts.push({ e, spec, conv });
        i = j + 1;
        continue;
      }
      if (c === '}') {
        if (s[i + 1] === '}') { lit += '}'; i += 2; continue; }
        this.fail('f글자에 짝 없는 }가 있어요. }를 글자로 쓰려면 }}처럼 두 번 써요.', { line });
      }
      lit += c; i++;
    }
    if (lit) parts.push(lit);
    return parts;
  }
}
export function parse(src) { return new Parser(tokenize(src)).file(); }

/* ---------- 실행기 ---------- */
const TICK = { tick: 1 }, BRK = { brk: 1 }, CNT = { cnt: 1 };
const EXC = ['BaseException', 'Exception', 'ValueError', 'TypeError', 'ZeroDivisionError', 'IndexError', 'KeyError', 'NameError', 'KeyboardInterrupt',
  'RuntimeError', 'AttributeError', 'ImportError', 'ModuleNotFoundError', 'OSError', 'ArithmeticError', 'LookupError', 'AssertionError', 'RecursionError', 'SystemExit'];
const SUPER = { ZeroDivisionError: 'ArithmeticError', IndexError: 'LookupError', KeyError: 'LookupError', ModuleNotFoundError: 'ImportError' };
const MOD_HINT = { sleep: 'from time import sleep', pause: 'from signal import pause', GPIO: 'import RPi.GPIO as GPIO', time: 'import time', random: 'import random', math: 'import math' };
const ARDU = {
  delay: '파이썬에서는 delay 대신 sleep(초)을 써요. 1초는 sleep(1), 0.5초는 sleep(0.5)예요.',
  digitalWrite: '파이썬(gpiozero)에서는 led.on(), led.off()처럼 써요.',
  digitalRead: '파이썬(gpiozero)에서는 button.is_pressed처럼 써요.',
  pinMode: '파이썬(gpiozero)에서는 led = LED(17)처럼 부품을 만들면 핀이 정해져요.',
  Serial: '파이썬에서는 print()로 값을 보여 줘요.',
  millis: '파이썬에서는 time.time()으로 지금 시각(초)을 알아요.'
};

export function createPython(env) {
  let G = null, top = null, threads = [], main = null, running = false, timer = 0, finish = null, steps = 0, depth = 0, gen = 0, extra = {};
  const warned = new Set();
  const warn = msg => { if (warned.has(msg)) return; warned.add(msg); if (env.warn) env.warn(msg); };

  /* 이름 찾기·넣기 */
  function lookup(name, f) {
    for (let fr = f; fr && fr.fn; fr = fr.parent) {
      if (fr.fn.locals.has(name)) {
        if (fr.vars.has(name)) return fr.vars.get(name);
        if (G.has(name)) throw E('UnboundLocalError', `함수 안에서 바깥 변수 ${name}의 값을 바꾸려면, 함수 첫 줄에 global ${name} 한 줄을 넣어 주세요.`);
        throw E('UnboundLocalError', `변수 ${name}에 값을 넣기 전에 썼어요.`);
      }
      if (fr.fn.globals.has(name)) break;
    }
    if (G.has(name)) return G.get(name);
    if (BUILTINS.has(name)) return BUILTINS.get(name);
    throw nameErr(name, f);
  }
  function nameErr(name) {
    let hint = '';
    if (['true', 'false', 'none'].includes(name.toLowerCase())) hint = ` 파이썬에서는 ${name[0].toUpperCase() + name.slice(1).toLowerCase()}처럼 첫 글자를 대문자로 써요.`;
    else if (ARDU[name]) hint = ' ' + ARDU[name];
    else if (MOD_HINT[name]) hint = ` 쓰기 전에 ${MOD_HINT[name]}을 먼저 써 주세요.`;
    else if (env.importHint && env.importHint(name)) hint = ' ' + env.importHint(name);
    else {
      // 짧은 이름(led 등)이 내장 함수(len)와 헷갈리지 않게, 내장 함수는 4글자 이상일 때만 권함
      const cand = near(name, [...G.keys()].filter(k => !k.startsWith('_'))) || (name.length >= 4 ? near(name, [...BUILTINS.keys()]) : null);
      if (cand) hint = ` ${josa(cand, '을', '를')} 쓰려던 건가요?`;
      else hint = ' 철자를 확인하고, 쓰기 전에 만들었는지(= 로 값 넣기, import) 확인하세요.';
    }
    return E('NameError', `찾을 수 없는 이름이에요: ${name}.${hint}`);
  }
  function setVar(f, name, v) {
    if (f.fn && !f.fn.globals.has(name)) f.vars.set(name, v);
    else G.set(name, v);
  }

  /* 점(.)으로 꺼내기·넣기 */
  function getattr(o, name) {
    if (o instanceof Mod) {
      if (o.attrs.has(name)) return o.attrs.get(name);
      const c = near(name, [...o.attrs.keys()]);
      throw E('AttributeError', `${o.name} 모듈에 없는 이름이에요: ${name}.${c ? ` ${josa(c, '을', '를')} 쓰려던 건가요?` : ''}`);
    }
    if (o && o.pyType && o.pyGet) {
      const v = o.pyGet(name);
      if (v !== undefined) return v;
      const c = o.pyNames ? near(name, o.pyNames()) : null;
      throw E('AttributeError', `${o.pyType}에 없는 이름이에요: ${name}.${c ? ` ${josa(c, '을', '를')} 쓰려던 건가요?` : o.hint ? ' ' + o.hint : ''}`);
    }
    const tbl = typeof o === 'string' ? STR_M : Array.isArray(o) ? (Object.isFrozen(o) ? TUP_M : LIST_M) : o instanceof PyDict ? DICT_M : null;
    if (tbl && tbl[name]) return new BF(name, (a, k) => tbl[name](o, a, k));
    if (o instanceof ExcInst && name === 'args') return tuple([o.msg]);
    if (o === null) throw E('AttributeError', `None에는 ${josa(name, '이', '가')} 없어요. 값을 넣지 않은 변수이거나, 값을 돌려주지 않는 함수의 결과예요.`);
    throw E('AttributeError', `${tk(o)}에는 ${josa(name, '이', '가')} 없어요.`);
  }
  function setattr(o, name, v) {
    if (o instanceof Mod) { o.attrs.set(name, v); return; }
    if (o && o.pyType && o.pySet) {
      if (o.pySet(name, v)) return;
      const c = o.pyNames ? near(name, o.pyNames()) : null;
      throw E('AttributeError', `${o.pyType}에는 ${josa(name, '을', '를')} 넣을 수 없어요.${c ? ` ${josa(c, '을', '를')} 쓰려던 건가요?` : ''}`);
    }
    throw E('AttributeError', `${josa(tk(o), '에는', '에는')} 점(.)으로 값을 넣을 수 없어요.`);
  }

  /* 부르기 */
  function bind(fn, args, kw) {
    const P_ = fn.code.params, fr = { vars: new Map(), fn: fn.code, parent: fn.closure };
    if (args.length > P_.length) throw E('TypeError', `${fn.name}() 함수는 값을 ${P_.length}개까지 받는데 ${args.length}개를 넣었어요.`);
    P_.forEach((p, i) => { if (i < args.length) fr.vars.set(p.name, args[i]); });
    for (const [k, v] of kw) {
      if (!P_.some(p => p.name === k)) throw E('TypeError', `${fn.name}() 함수에 없는 매개변수예요: ${k}`);
      if (fr.vars.has(k)) throw E('TypeError', `${fn.name}() 함수에 ${k} 값을 두 번 넣었어요.`);
      fr.vars.set(k, v);
    }
    P_.forEach((p, i) => {
      if (fr.vars.has(p.name)) return;
      if (fn.defaults[i] !== undefined) fr.vars.set(p.name, fn.defaults[i]);
      else throw E('TypeError', `${fn.name}() 함수에 ${p.name} 값을 넣어 주세요. 매개변수가 ${P_.length}개예요.`);
    });
    return fr;
  }
  function* callFunc(fn, args, kw) {
    if (depth > 120) throw E('RecursionError', '함수가 자기 자신을 너무 여러 번 불렀어요. 멈추는 조건이 있는지 확인하세요.');
    const fr = bind(fn, args, kw), saved = LINE;
    depth++;
    try {
      if (fn.code.lambda) return yield* ev(fn.code.body, fr);
      const r = yield* execBlock(fn.code.body, fr);
      return r && r.ret !== undefined ? r.ret : null;
    } finally { depth--; LINE = saved; }
  }
  function* call(fn, args, kw, node) {
    if (fn instanceof PyFunc) return yield* callFunc(fn, args, kw);
    if (fn instanceof BF) { const r = fn.fn(args, kw || []); return fn.gen ? yield* r : r; }
    if (fn instanceof ExcClass) return new ExcInst(fn.name, args.length ? str(args[0]) : '');
    if (fn instanceof TypeRef) return yield* call(fn.ctor, args, kw);
    let hint = '';
    if (node && node.f && node.f.t === 'attr' && (isNum(fn) || typeof fn === 'boolean' || fn === null)) hint = ` ${node.f.name} 뒤에는 ( )를 붙이지 않아요.`;
    throw E('TypeError', `${josa(tk(fn), '은', '는')} ( )를 붙여 부를 수 없어요.${hint}`);
  }
  const callable = v => v instanceof PyFunc || v instanceof BF || v instanceof ExcClass || v instanceof TypeRef;

  /* 식 계산 */
  function* ev(n, f) {
    switch (n.t) {
      case 'num': case 'str': case 'const': return n.v;
      case 'name': return lookup(n.id, f);
      case 'fstr': {
        let s = '';
        for (const p of n.parts) {
          if (typeof p === 'string') { s += p; continue; }
          const v = yield* ev(p.e, f);
          s += fmtSpec(p.conv === 'r' ? repr(v) : p.conv === 's' ? str(v) : v, p.spec);
        }
        return s;
      }
      case 'list': case 'tuple': {
        const a = [];
        for (const x of n.items) a.push(yield* ev(x, f));
        return n.t === 'tuple' ? tuple(a) : a;
      }
      case 'dict': {
        const d = new PyDict();
        for (let i = 0; i < n.keys.length; i++) { const k = yield* ev(n.keys[i], f); d.set(k, yield* ev(n.vals[i], f)); }
        return d;
      }
      case 'bin': { const a = yield* ev(n.a, f), b = yield* ev(n.b, f); return binop(n.op, a, b); }
      case 'un': {
        const a = yield* ev(n.a, f);
        if (!isNum(a)) throw E('TypeError', `${josa(tk(a), '에는', '에는')} ${n.op} 기호를 쓸 수 없어요.`);
        return n.op === '-' ? mk(-nv(a), a instanceof Fl) : n.op === '~' ? ~nv(a) : (typeof a === 'boolean' ? +a : a);
      }
      case 'not': return !truthy(yield* ev(n.a, f));
      case 'and': { const a = yield* ev(n.a, f); return truthy(a) ? yield* ev(n.b, f) : a; }
      case 'or': { const a = yield* ev(n.a, f); return truthy(a) ? a : yield* ev(n.b, f); }
      case 'cmp': {
        let a = yield* ev(n.items[0], f);
        for (let i = 0; i < n.ops.length; i++) {
          const b = yield* ev(n.items[i + 1], f);
          if (!compare(n.ops[i], a, b)) return false;
          a = b;
        }
        return true;
      }
      case 'ifx': return truthy(yield* ev(n.c, f)) ? yield* ev(n.a, f) : yield* ev(n.b, f);
      case 'call': {
        const fn = yield* ev(n.f, f), args = [], kw = [];
        for (const a of n.args) args.push(yield* ev(a, f));
        for (const [k, v] of n.kw) kw.push([k, yield* ev(v, f)]);
        return yield* call(fn, args, kw, n);
      }
      case 'attr': return getattr(yield* ev(n.o, f), n.name);
      case 'idx': {
        const o = yield* ev(n.o, f);
        if (n.i.t === 'slice') {
          const lo = n.i.lo ? yield* ev(n.i.lo, f) : null, hi = n.i.hi ? yield* ev(n.i.hi, f) : null, st = n.i.st ? yield* ev(n.i.st, f) : null;
          return getslice(o, lo, hi, st);
        }
        return getitem(o, yield* ev(n.i, f));
      }
      case 'lambda': {
        const defs = [];
        for (const p of n.params) defs.push(p.def ? yield* ev(p.def, f) : undefined);
        return new PyFunc(n, defs, f);
      }
      case 'lcomp': {
        const fr = { vars: new Map(), fn: n.scope, parent: f }, out = [];
        yield* comp(n, 0, fr, out, f);
        return out;
      }
    }
    throw E('SyntaxError', '이해할 수 없는 식이에요.');
  }
  function* comp(n, gi, fr, out, outer) {
    if (gi === n.gens.length) { out.push(yield* ev(n.e, fr)); return; }
    const g = n.gens[gi], it = iter(yield* ev(g.it, gi === 0 ? outer : fr));
    for (;;) {
      const x = it.next();
      if (x.done) return;
      yield* assign(g.target, x.value, fr);
      let ok = true;
      for (const c of g.conds) if (!truthy(yield* ev(c, fr))) { ok = false; break; }
      if (ok) yield* comp(n, gi + 1, fr, out, outer);
      if (++steps % 300 === 0) yield TICK;
    }
  }
  function* assign(t, v, f) {
    switch (t.t) {
      case 'name': setVar(f, t.id, v); return;
      case 'attr': setattr(yield* ev(t.o, f), t.name, v); return;
      case 'idx': {
        const o = yield* ev(t.o, f);
        if (t.i.t === 'slice') {
          if (!Array.isArray(o) || Object.isFrozen(o)) throw E('TypeError', '[ : ]로 값을 넣는 것은 리스트에만 할 수 있어요.');
          const lo = t.i.lo ? yield* ev(t.i.lo, f) : null, hi = t.i.hi ? yield* ev(t.i.hi, f) : null;
          const idx = sliceIdx(o.length, lo, hi, null), a = idx.length ? idx[0] : (lo == null ? 0 : Math.min(Math.max(nv(lo) < 0 ? nv(lo) + o.length : nv(lo), 0), o.length));
          o.splice(a, idx.length, ...toArr(v));
          return;
        }
        setitem(o, yield* ev(t.i, f), v);
        return;
      }
      case 'tuple': case 'list': {
        const items = toArr(v);
        if (items.length !== t.items.length) throw E('ValueError', `값 ${items.length}개를 변수 ${t.items.length}개에 나눠 넣을 수 없어요.`);
        for (let i = 0; i < items.length; i++) yield* assign(t.items[i], items[i], f);
        return;
      }
    }
  }
  const exprText = n => (n.t === 'name' ? n.id : n.t === 'attr' ? exprText(n.o) + '.' + n.name : '함수');

  /* 문장 실행 */
  function* execBlock(ss, f) {
    for (let i = 0; i < ss.length; i++) { const r = yield* exec(ss[i], f); if (r) return r; }
  }
  function* exec(s, f) {
    LINE = s.line;
    if (++steps % 300 === 0) yield TICK;
    switch (s.t) {
      case 'expr': {
        const v = yield* ev(s.e, f);
        if (s.e.t !== 'call' && callable(v)) warn(`${s.line}번째 줄: ${exprText(s.e)} 뒤에 ( )를 붙여야 실행돼요.`);
        if (s.e.t === 'cmp' && s.e.ops[0] === '==') warn(`${s.line}번째 줄: 값을 넣으려면 == 대신 =를 써요. ==는 같은지 비교만 해요.`);
        return;
      }
      case 'assign': {
        const v = yield* ev(s.v, f);
        for (const t of s.targets) yield* assign(t, v, f);
        return;
      }
      case 'aug': {
        const t = s.target;
        if (t.t === 'name') { const cur = lookup(t.id, f); setVar(f, t.id, binop(s.op, cur, yield* ev(s.v, f), true)); return; }
        if (t.t === 'attr') { const o = yield* ev(t.o, f), cur = getattr(o, t.name); setattr(o, t.name, binop(s.op, cur, yield* ev(s.v, f), true)); return; }
        const o = yield* ev(t.o, f), k = yield* ev(t.i, f), cur = getitem(o, k);
        setitem(o, k, binop(s.op, cur, yield* ev(s.v, f), true));
        return;
      }
      case 'if':
        for (const [c, body] of s.branches) if (truthy(yield* ev(c, f))) return yield* execBlock(body, f);
        if (s.orelse) return yield* execBlock(s.orelse, f);
        return;
      case 'while':
        for (;;) {
          LINE = s.line;
          if (!truthy(yield* ev(s.c, f))) break;
          const r = yield* execBlock(s.body, f);
          if (r === BRK) return;
          if (r === CNT) continue;
          if (r) return r;
        }
        if (s.orelse) return yield* execBlock(s.orelse, f);
        return;
      case 'for': {
        const it = iter(yield* ev(s.it, f));
        for (;;) {
          const x = it.next();
          if (x.done) break;
          LINE = s.line;
          yield* assign(s.target, x.value, f);
          const r = yield* execBlock(s.body, f);
          if (r === BRK) return;
          if (r === CNT) continue;
          if (r) return r;
        }
        if (s.orelse) return yield* execBlock(s.orelse, f);
        return;
      }
      case 'def': {
        const defs = [];
        for (const p of s.params) defs.push(p.def ? yield* ev(p.def, f) : undefined);
        setVar(f, s.name, new PyFunc(s, defs, f));
        return;
      }
      case 'return': return { ret: s.v ? yield* ev(s.v, f) : null };
      case 'break': return BRK;
      case 'continue': return CNT;
      case 'pass': case 'global': return;
      case 'import':
        for (const [m, as] of s.names) {
          const mod = importMod(m);
          if (as) setVar(f, as, mod);
          else { const head = m.split('.')[0]; setVar(f, head, m.includes('.') ? importMod(head) : mod); }
        }
        return;
      case 'from': {
        const mod = importMod(s.mod);
        if (s.names === '*') { mod.attrs.forEach((v, k) => { if (!k.startsWith('_')) setVar(f, k, v); }); return; }
        for (const [n, as] of s.names) {
          if (!mod.attrs.has(n)) {
            const why = env.whyMissing && env.whyMissing(s.mod, n);
            const c = near(n, [...mod.attrs.keys()]);
            throw E('ImportError', why || `${s.mod}에 없는 이름이에요: ${n}.${c ? ` ${josa(c, '을', '를')} 쓰려던 건가요?` : ''}`);
          }
          setVar(f, as || n, mod.attrs.get(n));
        }
        return;
      }
      case 'try': {
        let r, pending = null;
        try {
          r = yield* execBlock(s.body, f);
          if (!r && s.orelse) r = yield* execBlock(s.orelse, f);
        } catch (e) {
          if (!(e instanceof PyError) || e.type === 'SyntaxError') throw e;
          let h = null;
          for (const hd of s.handlers) if (!hd.type || excMatch(e, yield* ev(hd.type, f))) { h = hd; break; }
          if (!h) pending = e;
          else {
            const prev = f.exc;
            f.exc = e;
            try {
              if (h.name) setVar(f, h.name, new ExcInst(e.type, e.message));
              r = yield* execBlock(h.body, f);
            } catch (e2) {
              if (!(e2 instanceof PyError) || !s.fin) throw e2;
              pending = e2;
            } finally { f.exc = prev; }
          }
        }
        if (s.fin) { const r2 = yield* execBlock(s.fin, f); if (r2) return r2; }
        if (pending) throw pending;
        return r;
      }
      case 'raise': {
        if (!s.e) { if (f.exc) throw f.exc; throw E('RuntimeError', '다시 던질 오류가 없어요. raise 뒤에 오류를 써 주세요.'); }
        const v = yield* ev(s.e, f);
        if (v instanceof ExcInst) throw E(v.type, v.msg);
        if (v instanceof ExcClass) throw E(v.name, '');
        throw E('TypeError', 'raise 뒤에는 오류(예: ValueError("설명"))를 써요.');
      }
      case 'del':
        for (const t of s.targets) {
          if (t.t === 'name') {
            if (f.fn && f.vars.has(t.id)) f.vars.delete(t.id);
            else if (G.has(t.id)) G.delete(t.id);
            else throw nameErr(t.id);
          } else if (t.t === 'idx') {
            const o = yield* ev(t.o, f), k = yield* ev(t.i, f);
            if (o instanceof PyDict) { if (!o.del(k)) throw E('KeyError', `딕셔너리에 없는 키예요: ${repr(k)}`); }
            else if (Array.isArray(o) && !Object.isFrozen(o)) o.splice(index(o, k), 1);
            else throw E('TypeError', `${josa(tk(o), '에서는', '에서는')} del로 지울 수 없어요.`);
          } else throw E('SyntaxError', 'del 뒤에는 변수나 리스트[칸]을 써요.');
        }
        return;
      case 'assert':
        if (!truthy(yield* ev(s.c, f))) throw E('AssertionError', s.m ? str(yield* ev(s.m, f)) : '조건이 맞지 않아요.');
        return;
    }
  }
  function excMatch(e, c) {
    if (Array.isArray(c)) return c.some(x => excMatch(e, x));
    if (!(c instanceof ExcClass)) throw E('TypeError', 'except 다음에는 오류 이름(예: ValueError)을 써요.');
    if (c.name === 'BaseException') return true;
    if (c.name === 'Exception') return !['KeyboardInterrupt', 'SystemExit'].includes(e.type);
    return c.name === e.type || SUPER[e.type] === c.name;
  }

  /* 모듈 */
  function importMod(name) {
    const m = extra[name] || CORE[name];
    if (m) return m;
    const ok = [...Object.keys(extra), ...Object.keys(CORE)].filter(k => !k.includes('.') || k === 'RPi.GPIO');
    const c = near(name, ok);
    throw E('ModuleNotFoundError', `이 실습에서는 ${name} 모듈을 쓸 수 없어요.${c ? ` ${josa(c, '을', '를')} 쓰려던 건가요?` : ` 쓸 수 있는 모듈: ${ok.join(', ')}`}`);
  }
  const sleepFn = new BF('sleep', function* (a, k) {
    const o = P('sleep', a, k, ['secs']), s = num(o.secs, 'sleep()');
    if (s < 0) throw E('ValueError', 'sleep()에는 0 이상의 초를 넣어요.');
    if (s >= 60) warn(`${LINE}번째 줄: sleep(${str(o.secs)})은 ${s}초(약 ${Math.round(s / 60)}분)를 기다려요. 파이썬은 초 단위라서 1초는 sleep(1), 0.5초는 sleep(0.5)예요.`);
    yield { sleep: s };
    return null;
  }, true);
  const pauseFn = new BF('pause', function* () { yield { pause: true }; return null; }, true);
  const t0 = Date.now();
  const clock = () => (env.clock ? env.clock(performance.now()) : performance.now());   // 초음파처럼 아주 짧은 시간을 재는 실습은 시계를 바꿔 끼움
  const CORE = {
    time: new Mod('time', {
      sleep: sleepFn,
      time: new BF('time', () => new Fl((performance.timeOrigin + clock()) / 1000)),
      monotonic: new BF('monotonic', () => new Fl(clock() / 1000)),
      perf_counter: new BF('perf_counter', () => new Fl(clock() / 1000))
    }),
    signal: new Mod('signal', { pause: pauseFn }),
    random: new Mod('random', {
      random: new BF('random', () => new Fl(Math.random())),
      randint: new BF('randint', (a, k) => {
        const o = P('randint', a, k, ['a', 'b']);
        if (!isInt(o.a) || !isInt(o.b)) throw E('TypeError', 'randint()에는 정수 두 개를 넣어요. 예: randint(1, 6)');
        const lo = nv(o.a), hi = nv(o.b);
        if (lo > hi) throw E('ValueError', 'randint(a, b)에서 a가 b보다 크면 안 돼요.');
        return lo + Math.floor(Math.random() * (hi - lo + 1));
      }),
      uniform: new BF('uniform', (a, k) => { const o = P('uniform', a, k, ['a', 'b']), x = num(o.a, 'uniform()'), y = num(o.b, 'uniform()'); return new Fl(x + Math.random() * (y - x)); }),
      choice: new BF('choice', (a, k) => { const o = P('choice', a, k, ['seq']), n = len(o.seq); if (!n) throw E('IndexError', '빈 리스트에서는 고를 수 없어요.'); return getitem(o.seq, Math.floor(Math.random() * n)); }),
      randrange: new BF('randrange', a => { const r = BUILTINS.get('range').fn(a, []); if (!r.len) throw E('ValueError', 'randrange()의 범위가 비어 있어요.'); return r.at(Math.floor(Math.random() * r.len)); }),
      shuffle: new BF('shuffle', (a, k) => { const o = P('shuffle', a, k, ['x']); if (!Array.isArray(o.x) || Object.isFrozen(o.x)) throw E('TypeError', 'shuffle()에는 리스트를 넣어요.'); for (let i = o.x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o.x[i], o.x[j]] = [o.x[j], o.x[i]]; } return null; })
    }),
    math: new Mod('math', {
      pi: new Fl(Math.PI), e: new Fl(Math.E),
      sqrt: new BF('sqrt', (a, k) => { const x = num(P('sqrt', a, k, ['x']).x, 'sqrt()'); if (x < 0) throw E('ValueError', '음수의 제곱근은 구할 수 없어요.'); return new Fl(Math.sqrt(x)); }),
      floor: new BF('floor', (a, k) => Math.floor(num(P('floor', a, k, ['x']).x, 'floor()'))),
      ceil: new BF('ceil', (a, k) => Math.ceil(num(P('ceil', a, k, ['x']).x, 'ceil()'))),
      fabs: new BF('fabs', (a, k) => new Fl(Math.abs(num(P('fabs', a, k, ['x']).x, 'fabs()')))),
      sin: new BF('sin', (a, k) => new Fl(Math.sin(num(P('sin', a, k, ['x']).x, 'sin()')))),
      cos: new BF('cos', (a, k) => new Fl(Math.cos(num(P('cos', a, k, ['x']).x, 'cos()')))),
      tan: new BF('tan', (a, k) => new Fl(Math.tan(num(P('tan', a, k, ['x']).x, 'tan()')))),
      radians: new BF('radians', (a, k) => new Fl(num(P('radians', a, k, ['x']).x, 'radians()') * Math.PI / 180)),
      degrees: new BF('degrees', (a, k) => new Fl(num(P('degrees', a, k, ['x']).x, 'degrees()') * 180 / Math.PI)),
      pow: new BF('pow', (a, k) => { const o = P('pow', a, k, ['x', 'y']); return new Fl(Math.pow(num(o.x, 'pow()'), num(o.y, 'pow()'))); }),
      log: new BF('log', (a, k) => { const o = P('log', a, k, ['x', 'base'], { base: null }), x = num(o.x, 'log()'); if (x <= 0) throw E('ValueError', '0 이하의 수에는 log를 쓸 수 없어요.'); return new Fl(o.base == null ? Math.log(x) : Math.log(x) / Math.log(num(o.base, 'log()'))); })
    }),
    sys: new Mod('sys', { exit: new BF('exit', () => { throw E('SystemExit', ''); }) })
  };
  void t0;

  /* 내장 함수 */
  const BUILTINS = new Map();
  const def = (name, fn, g) => BUILTINS.set(name, new BF(name, fn, g));
  def('print', (a, k) => {
    const o = P('print', [], k, ['sep', 'end', 'flush', 'file'], { sep: ' ', end: '\n', flush: false, file: null });
    env.print(a.map(x => str(x)).join(o.sep == null ? ' ' : str(o.sep)) + (o.end == null ? '\n' : str(o.end)));
    return null;
  });
  def('range', a => {
    if (!a.length || a.length > 3) throw E('TypeError', 'range()에는 값을 1~3개 넣어요. 예: range(5), range(1, 10, 2)');
    a.forEach(v => { if (!isInt(v)) throw E('TypeError', `range()에는 정수만 넣어요. ${repr(v)}는 쓸 수 없어요.${v instanceof Fl ? ' int()로 바꿔 주세요.' : ''}`); });
    const [s, e, st] = a.length === 1 ? [0, nv(a[0]), 1] : [nv(a[0]), nv(a[1]), a.length > 2 ? nv(a[2]) : 1];
    if (st === 0) throw E('ValueError', 'range()의 간격은 0이 될 수 없어요.');
    return new Range(s, e, st);
  });
  def('len', (a, k) => len(P('len', a, k, ['obj']).obj));
  def('int', (a, k) => {
    const o = P('int', a, k, ['x', 'base'], { x: 0, base: 10 }), x = o.x;
    if (typeof x === 'string') {
      const t = x.trim().replace(/_/g, ''), base = nv(o.base);
      const ok = base === 10 ? /^[+-]?\d+$/.test(t) : base === 16 ? /^[+-]?(0x)?[\da-f]+$/i.test(t) : base === 2 ? /^[+-]?(0b)?[01]+$/i.test(t) : /^[+-]?[\da-z]+$/i.test(t);
      if (!ok) throw E('ValueError', `정수로 바꿀 수 없는 글자예요: ${repr(x)}.${/^[+-]?\d*\.\d+$/.test(t) ? ' 소수점이 있는 글자는 float()로 바꿔요.' : ''}`);
      return parseInt(t.replace(/^([+-]?)0[xb]/i, '$1'), base);
    }
    if (isNum(x)) { const v = nv(x); if (!Number.isFinite(v)) throw E('ValueError', '끝없이 큰 수는 정수로 바꿀 수 없어요.'); return Math.trunc(v); }
    throw E('TypeError', `${josa(tk(x), '은', '는')} 정수로 바꿀 수 없어요.`);
  });
  def('float', (a, k) => {
    const x = P('float', a, k, ['x'], { x: 0 }).x;
    if (typeof x === 'string') {
      const t = x.trim().toLowerCase();
      if (/^[+-]?(inf|infinity)$/.test(t)) return new Fl(t[0] === '-' ? -Infinity : Infinity);
      if (t === 'nan') return new Fl(NaN);
      if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(t)) throw E('ValueError', `실수로 바꿀 수 없는 글자예요: ${repr(x)}`);
      return new Fl(Number(t));
    }
    if (isNum(x)) return new Fl(nv(x));
    throw E('TypeError', `${josa(tk(x), '은', '는')} 실수로 바꿀 수 없어요.`);
  });
  def('str', (a, k) => { const o = P('str', a, k, ['x'], { x: '' }); return str(o.x); });
  def('bool', (a, k) => truthy(P('bool', a, k, ['x'], { x: false }).x));
  def('abs', (a, k) => { const x = P('abs', a, k, ['x']).x; return mk(Math.abs(num(x, 'abs()')), x instanceof Fl); });
  const minmax = (name, sgn) => (a, k) => {
    const o = P(name, [], k, ['key', 'default'], { key: null, default: undefined });
    if (o.key) throw E('TypeError', `${name}(key=...)는 이 실습에서 쓰지 않아요.`);
    const items = a.length === 1 ? toArr(a[0]) : a;
    if (!items.length) { if (o.default !== undefined) return o.default; throw E('ValueError', `빈 리스트에서는 ${name}()을 구할 수 없어요.`); }
    return items.reduce((m, v) => (order(v, m) * sgn > 0 ? v : m));
  };
  def('min', minmax('min', -1));
  def('max', minmax('max', 1));
  def('sum', (a, k) => {
    const o = P('sum', a, k, ['iterable', 'start'], { start: 0 });
    let s = o.start;
    for (const v of toArr(o.iterable)) s = binop('+', s, v);
    return s;
  });
  def('round', (a, k) => {
    const o = P('round', a, k, ['number', 'ndigits'], { ndigits: null }), x = num(o.number, 'round()');
    if (o.ndigits == null) {
      const r = Math.round(x);
      return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;   // 파이썬처럼 .5는 짝수 쪽으로
    }
    const p = Math.pow(10, nv(o.ndigits)), v = Math.round(x * p) / p;
    return o.number instanceof Fl ? new Fl(v) : Math.round(v);
  });
  def('list', (a, k) => { const o = P('list', a, k, ['iterable'], { iterable: [] }); return toArr(o.iterable); });
  def('tuple', (a, k) => { const o = P('tuple', a, k, ['iterable'], { iterable: [] }); return tuple(toArr(o.iterable)); });
  def('dict', (a, k) => {
    const d = new PyDict();
    if (a.length) {
      if (a[0] instanceof PyDict) a[0].keys().forEach(x => d.set(x, a[0].get(x)));
      else toArr(a[0]).forEach(p => { const kv = toArr(p); if (kv.length !== 2) throw E('ValueError', 'dict()에는 (키, 값) 짝을 넣어요.'); d.set(kv[0], kv[1]); });
    }
    k.forEach(([x, v]) => d.set(x, v));
    return d;
  });
  def('sorted', (a, k) => {
    const o = P('sorted', a, k, ['iterable', 'reverse', 'key'], { reverse: false, key: null });
    if (o.key) throw E('TypeError', 'sorted(key=...)는 이 실습에서 쓰지 않아요.');
    const r = toArr(o.iterable).sort(order);
    return truthy(o.reverse) ? r.reverse() : r;
  });
  def('reversed', (a, k) => toArr(P('reversed', a, k, ['seq']).seq).reverse());
  def('enumerate', (a, k) => { const o = P('enumerate', a, k, ['iterable', 'start'], { start: 0 }), s = nv(o.start); return toArr(o.iterable).map((v, i) => tuple([s + i, v])); });
  def('zip', a => { const ls = a.map(toArr), n = ls.length ? Math.min(...ls.map(l => l.length)) : 0; return Array.from({ length: n }, (_, i) => tuple(ls.map(l => l[i]))); });
  def('any', (a, k) => toArr(P('any', a, k, ['iterable']).iterable).some(truthy));
  def('all', (a, k) => toArr(P('all', a, k, ['iterable']).iterable).every(truthy));
  def('chr', (a, k) => String.fromCodePoint(num(P('chr', a, k, ['i']).i, 'chr()')));
  def('ord', (a, k) => { const c = P('ord', a, k, ['c']).c; if (typeof c !== 'string' || [...c].length !== 1) throw E('TypeError', 'ord()에는 글자 하나를 넣어요.'); return c.codePointAt(0); });
  def('divmod', (a, k) => { const o = P('divmod', a, k, ['a', 'b']); return tuple([binop('//', o.a, o.b), binop('%', o.a, o.b)]); });
  def('pow', (a, k) => { const o = P('pow', a, k, ['base', 'exp']); return binop('**', o.base, o.exp); });
  def('type', (a, k) => { const x = P('type', a, k, ['obj']).obj, n = typeName(x); return new TypeRef(n, BUILTINS.get(n) || BUILTINS.get('str')); });
  def('isinstance', (a, k) => {
    const o = P('isinstance', a, k, ['obj', 'cls']), t = typeName(o.obj);
    const one = c => (c instanceof BF ? c.name === t || (c.name === 'int' && t === 'bool') || (c.name === 'float' && false) : c instanceof ExcClass ? o.obj instanceof ExcInst && (c.name === 'Exception' || c.name === t) : c && c.pyClass ? c.pyClass === t : false);
    return isTuple(o.cls) ? o.cls.some(one) : one(o.cls);
  });
  def('input', () => { throw E('RuntimeError', 'input()은 이 실습에서 쓰지 않아요. 값을 코드에 바로 써 주세요. 예: name = "민수"'); });
  def('exit', () => { throw E('SystemExit', ''); });
  def('quit', () => { throw E('SystemExit', ''); });
  def('help', () => { env.print('도움말: 위 미션의 처음 코드를 참고하세요.\n'); return null; });
  EXC.forEach(n => BUILTINS.set(n, new ExcClass(n)));
  BUILTINS.set('UnboundLocalError', new ExcClass('UnboundLocalError'));

  /* 차례 돌리기(스레드처럼) */
  function addThread(g, isMain) {
    const th = { g, wake: 0, until: null, deadline: 0, paused: false, alive: true, resume: undefined, main: isMain };
    threads.push(th);
    return th;
  }
  function* callGen(fn, args) { yield* call(fn, args, []); }
  function ready(th, now) {
    if (th.paused) return false;
    if (th.until) {
      if (th.until()) { th.resume = true; th.until = null; return true; }
      if (th.deadline && now >= th.deadline) { th.resume = false; th.until = null; return true; }
      return false;
    }
    return now >= th.wake;
  }
  function toErr(e) {
    if (e instanceof PyError) return e;
    if (e instanceof RangeError) return new PyError('RecursionError', '함수를 너무 깊이 불렀어요.', LINE);
    console.error(e);
    return new PyError('Error', '실행기 안에서 문제가 생겼어요: ' + (e && e.message), LINE);
  }
  function runThread(th) {
    for (;;) {
      let r;
      try { r = th.g.next(th.resume); }
      catch (e) {
        th.alive = false;
        if (e instanceof PyError && e.type === 'SystemExit') { end(null); return; }
        end(toErr(e));
        return;
      }
      th.resume = undefined;
      if (r.done) { th.alive = false; return; }
      const v = r.value;
      if (v === TICK) return;
      if (v.sleep != null) { th.wake = performance.now() + v.sleep * 1000; return; }
      if (v.until) { th.until = v.until; th.deadline = v.timeout != null ? performance.now() + v.timeout * 1000 : 0; return; }
      if (v.pause) { th.paused = true; return; }
    }
  }
  function tick() {
    timer = 0;
    if (!running) return;
    const my = gen, t0 = performance.now();
    try { if (env.poll) env.poll(); } catch (e) { end(toErr(e)); return; }
    let ran = true;
    while (ran && performance.now() - t0 < 12) {
      ran = false;
      for (const th of threads) {
        if (!th.alive || !ready(th, performance.now())) continue;
        ran = true;
        runThread(th);
        if (gen !== my || !running) return;
      }
      threads = threads.filter(t => t.alive);
    }
    if (!main.alive) { end(null); return; }
    const now = performance.now();
    let d = 30;
    for (const th of threads) {
      if (th.paused) continue;
      d = Math.min(d, th.until ? 15 : Math.max(0, th.wake - now));
    }
    timer = setTimeout(tick, d);
  }
  function end(err) {
    if (!running) return;
    running = false;
    clearTimeout(timer); timer = 0;
    threads = [];
    const f = finish;
    finish = null;
    if (f) err ? f.rej(err) : f.res();
  }

  const api = {
    start(src, mods) {
      api.stop();
      let prog;
      try { prog = parse(src); } catch (e) { return Promise.reject(toErr(e)); }
      gen++; steps = 0; depth = 0; LINE = 0; warned.clear();
      G = new Map([['__name__', '__main__']]);
      top = { vars: G, fn: null, parent: null };
      extra = mods || {};
      threads = [];
      running = true;
      main = addThread(execBlock(prog, top), true);
      return new Promise((res, rej) => { finish = { res, rej }; timer = setTimeout(tick, 0); });
    },
    // 멈춤: Ctrl+C처럼 KeyboardInterrupt를 던져 except·finally(정리 코드)를 잠깐 돌린 뒤 끝냄
    stop() {
      if (!running) return;
      if (main && main.alive) {
        const t0 = performance.now();
        let n = 0;
        try {
          let r = main.g.throw(new PyError('KeyboardInterrupt', '', LINE));
          while (!r.done && n++ < 5000 && performance.now() - t0 < 60) r = main.g.next();
        } catch (e) { /* 잡지 않은 KeyboardInterrupt: 그냥 끝 */ }
      }
      end(null);
    },
    get running() { return running; },
    // 부품 쪽에서 쓰는 것
    spawn(fn, args = []) { return running ? addThread(callGen(fn, args), false) : null; },
    spawnJs(g) { return running ? addThread(g, false) : null; },
    kill(th) { if (th) th.alive = false; },
    warn,
    get line() { return LINE; }
  };
  return api;
}

// 콜백 함수가 값을 받는지(gpiozero는 받는 함수에만 부품을 넘김)
export const wantsArg = fn => fn instanceof PyFunc && fn.code.params.filter((p, i) => fn.defaults[i] === undefined).length >= 1;

/* ---------- 글자·리스트·딕셔너리 메서드 ---------- */
const strArg = (v, what) => { if (typeof v !== 'string') throw E('TypeError', `${what}에는 글자를 넣어요.`); return v; };
const STR_M = {
  // 이 실습에서는 b"F" 같은 바이트도 글자로 다뤄요. 진짜 파이썬 코드와 같게 쓸 수 있도록 encode·decode는 그대로 돌려줘요
  encode: s => s,
  decode: s => s,
  upper: s => s.toUpperCase(),
  lower: s => s.toLowerCase(),
  strip: (s, a) => (a.length && a[0] != null ? trimChars(s, strArg(a[0], 'strip()'), 3) : s.trim()),
  lstrip: (s, a) => (a.length && a[0] != null ? trimChars(s, strArg(a[0], 'lstrip()'), 1) : s.replace(/^\s+/, '')),
  rstrip: (s, a) => (a.length && a[0] != null ? trimChars(s, strArg(a[0], 'rstrip()'), 2) : s.replace(/\s+$/, '')),
  split: (s, a, k) => {
    const o = P('split', a, k, ['sep', 'maxsplit'], { sep: null, maxsplit: -1 }), max = nv(o.maxsplit);
    let parts;
    if (o.sep == null) parts = s.trim() ? s.trim().split(/\s+/) : [];
    else { if (strArg(o.sep, 'split()') === '') throw E('ValueError', 'split()에 빈 글자는 넣을 수 없어요.'); parts = s.split(o.sep); }
    if (max >= 0 && parts.length > max + 1) { const sep = o.sep == null ? ' ' : o.sep; parts = [...parts.slice(0, max), parts.slice(max).join(sep)]; }
    return parts;
  },
  join: (s, a) => toArr(P('join', a, [], ['iterable']).iterable).map(v => { if (typeof v !== 'string') throw E('TypeError', `join()에는 글자만 들어 있는 리스트를 넣어요. ${repr(v)}는 글자가 아니에요.`); return v; }).join(s),
  replace: (s, a, k) => { const o = P('replace', a, k, ['old', 'new', 'count'], { count: -1 }); strArg(o.old, 'replace()'); strArg(o.new, 'replace()'); let n = nv(o.count), out = s; if (n < 0) return s.split(o.old).join(o.new); while (n-- > 0 && out.includes(o.old)) out = out.replace(o.old, o.new); return out; },
  startswith: (s, a) => s.startsWith(strArg(a[0], 'startswith()')),
  endswith: (s, a) => s.endsWith(strArg(a[0], 'endswith()')),
  find: (s, a) => s.indexOf(strArg(a[0], 'find()')),
  index: (s, a) => { const i = s.indexOf(strArg(a[0], 'index()')); if (i < 0) throw E('ValueError', `글자 안에 없어요: ${repr(a[0])}`); return i; },
  count: (s, a) => { const t = strArg(a[0], 'count()'); return t ? s.split(t).length - 1 : s.length + 1; },
  format: (s, a, k) => pyFormat(s, a, k),
  isdigit: s => s.length > 0 && /^\d+$/.test(s),
  isalpha: s => s.length > 0 && /^\p{L}+$/u.test(s),
  isspace: s => s.length > 0 && /^\s+$/.test(s),
  title: s => s.replace(/\p{L}+/gu, w => w[0].toUpperCase() + w.slice(1).toLowerCase()),
  capitalize: s => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : s),
  zfill: (s, a) => { const w = num(a[0], 'zfill()'), sg = /^[+-]/.test(s) ? s[0] : ''; const b = sg ? s.slice(1) : s; return sg + b.padStart(w - sg.length, '0'); },
  center: (s, a) => fmtSpec(s, (a[1] != null ? str(a[1]) : ' ') + '^' + num(a[0], 'center()')),
  ljust: (s, a) => s.padEnd(num(a[0], 'ljust()'), a[1] != null ? str(a[1]) : ' '),
  rjust: (s, a) => s.padStart(num(a[0], 'rjust()'), a[1] != null ? str(a[1]) : ' ')
};
function trimChars(s, cs, side) {
  let a = 0, b = s.length;
  if (side & 1) while (a < b && cs.includes(s[a])) a++;
  if (side & 2) while (b > a && cs.includes(s[b - 1])) b--;
  return s.slice(a, b);
}
const LIST_M = {
  append: (l, a, k) => { l.push(P('append', a, k, ['x']).x); return null; },
  extend: (l, a, k) => { l.push(...toArr(P('extend', a, k, ['iterable']).iterable)); return null; },
  insert: (l, a, k) => { const o = P('insert', a, k, ['i', 'x']); let i = num(o.i, 'insert()'); if (i < 0) i = Math.max(0, i + l.length); l.splice(Math.min(i, l.length), 0, o.x); return null; },
  pop: (l, a, k) => { const o = P('pop', a, k, ['i'], { i: -1 }); if (!l.length) throw E('IndexError', '빈 리스트에서는 pop()으로 꺼낼 수 없어요.'); return l.splice(index(l, o.i), 1)[0]; },
  remove: (l, a, k) => { const x = P('remove', a, k, ['x']).x, i = l.findIndex(v => eq(v, x)); if (i < 0) throw E('ValueError', `리스트에 없는 값이에요: ${repr(x)}`); l.splice(i, 1); return null; },
  index: (l, a) => { const i = l.findIndex(v => eq(v, a[0])); if (i < 0) throw E('ValueError', `리스트에 없는 값이에요: ${repr(a[0])}`); return i; },
  count: (l, a) => l.filter(v => eq(v, a[0])).length,
  sort: (l, a, k) => { const o = P('sort', a, k, ['reverse', 'key'], { reverse: false, key: null }); if (o.key) throw E('TypeError', 'sort(key=...)는 이 실습에서 쓰지 않아요.'); l.sort(order); if (truthy(o.reverse)) l.reverse(); return null; },
  reverse: l => { l.reverse(); return null; },
  clear: l => { l.length = 0; return null; },
  copy: l => l.slice()
};
const TUP_M = { index: LIST_M.index, count: LIST_M.count };
const DICT_M = {
  get: (d, a, k) => { const o = P('get', a, k, ['key', 'default'], { default: null }), v = d.get(o.key); return v === undefined ? o.default : v; },
  keys: d => d.keys(),
  values: d => d.keys().map(x => d.get(x)),
  items: d => d.keys().map(x => tuple([x, d.get(x)])),
  pop: (d, a, k) => { const o = P('pop', a, k, ['key', 'default'], { default: undefined }), v = d.get(o.key); if (v === undefined) { if (o.default !== undefined) return o.default; throw E('KeyError', `딕셔너리에 없는 키예요: ${repr(o.key)}`); } d.del(o.key); return v; },
  update: (d, a, k) => { if (a[0] instanceof PyDict) a[0].keys().forEach(x => d.set(x, a[0].get(x))); k.forEach(([x, v]) => d.set(x, v)); return null; },
  setdefault: (d, a) => { const v = d.get(a[0]); if (v !== undefined) return v; d.set(a[0], a.length > 1 ? a[1] : null); return a.length > 1 ? a[1] : null; },
  clear: d => { d.m.clear(); return null; },
  copy: d => { const n = new PyDict(); d.keys().forEach(x => n.set(x, d.get(x))); return n; }
};
