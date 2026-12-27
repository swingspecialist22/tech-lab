/* 기술 실습실 · 아두이노 회로 (자리·부품·전기 계산)
   브레드보드 구멍과 아두이노 핀을 이은 묶음(넷)을 만들고, 저항·LED 회로를 간단한 마디 해석으로 푼다. */

/* ---------- 자리 ---------- */
export const P = 20, NC = 24;
export const ROWS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
export const RAILS = ['T+', 'T-', 'B-', 'B+'];
export const BB = { x: 10, y: 10, w: 540, h: 370 };
const ROW_Y = { 'T+': 32, 'T-': 52, a: 90, b: 110, c: 130, d: 150, e: 170, f: 220, g: 240, h: 260, i: 280, j: 300, 'B-': 338, 'B+': 358 };
export const colX = c => BB.x + 40 + (c - 1) * P;
export const rowY = r => ROW_Y[r];
export const AR = { x: 10, y: 395, w: 540, h: 170 };

// 아두이노 핀: 위쪽 디지털 줄, 아래쪽 전원·아날로그 줄
const DIG = [['SCL', 'SCL'], ['SDA', 'SDA'], ['AREF', 'AREF'], ['GND1', 'GND'], ['D13', '13'], ['D12', '12'], ['D11', '~11'], ['D10', '~10'],
  ['D9', '~9'], ['D8', '8'], null, ['D7', '7'], ['D6', '~6'], ['D5', '~5'], ['D4', '4'], ['D3', '~3'], ['D2', '2'], ['D1', 'TX 1'], ['D0', 'RX 0']];
const PWR = [['IOREF', 'IOREF'], ['RESET', 'RESET'], ['3V3', '3.3V'], ['5V', '5V'], ['GND2', 'GND'], ['GND3', 'GND'], ['VIN', 'Vin'], null,
  ['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4'], ['A5', 'A5']];
export const PINS = [];
(function () {
  let x = AR.x + 150;
  DIG.forEach(p => { if (!p) { x += 10; return; } PINS.push({ id: p[0], label: p[1], x, y: AR.y + 16, top: true }); x += P; });
  x = AR.x + 190;
  PWR.forEach(p => { if (!p) { x += 10; return; } PINS.push({ id: p[0], label: p[1], x, y: AR.y + AR.h - 16, top: false }); x += P; });
})();
const PIN_AT = Object.fromEntries(PINS.map(p => [p.id, p]));
export const pinNode = n => (n < 14 ? 'D' + n : 'A' + (n - 14));
export const pinName = n => (n < 14 ? n + '번' : 'A' + (n - 14));
// 다른 보드(라즈베리파이)를 쓰는 화면은 회로판을 만들기 전에 핀 목록을 바꿔 끼움
export function usePins(list) {
  PINS.length = 0; PINS.push(...list);
  Object.keys(PIN_AT).forEach(k => delete PIN_AT[k]);
  list.forEach(p => { PIN_AT[p.id] = p; });
}
// 보드마다 다른 것: 핀 수, 핀 이름, HIGH 전압, 전원 핀, 서로 이어진 핀, 풀업 저항, LED가 다 밝아지는 전류
export const UNO = {
  n: 20, node: pinNode, name: pinName, high: 5, pullTo: '5V', pullG: 1 / 35000, full: 0.012,
  src: [['5V', 5, '5V'], ['IOREF', 5, '5V'], ['VIN', 5, '5V'], ['3V3', 3.3, '3.3V'], ['GND1', 0, 'GND']],
  join: [['GND1', 'GND2'], ['GND1', 'GND3'], ['SDA', 'A4'], ['SCL', 'A5']]
};

export function nodePos(id) {
  if (PIN_AT[id]) return PIN_AT[id];
  const m = /^(T\+|T-|B-|B\+|[a-j])(\d+)$/.exec(id);
  if (!m) return null;
  return { x: colX(+m[2]), y: rowY(m[1]) };
}
export function allHoles() {
  const out = [];
  for (let c = 1; c <= NC; c++) {
    RAILS.forEach(r => out.push(r + c));
    ROWS.forEach(r => out.push(r + c));
  }
  return out;
}

/* ---------- 부품 ---------- */
// legs: [열 차이, 행 차이]. 첫 다리가 기준(LED·부저는 +, 서보는 GND).
export const KINDS = {
  led: { name: 'LED', legs: [[0, 0], [1, 0]], tags: ['+', '−'] },
  res: { name: '저항', legs: [[0, 0], [3, 0]] },
  btn: { name: '버튼', legs: [[0, 0], [2, 0], [0, 1], [2, 1]] },
  pot: { name: '가변저항', legs: [[0, 0], [1, 0], [2, 0]] },
  ldr: { name: '조도 센서', legs: [[0, 0], [2, 0]] },
  buz: { name: '부저', legs: [[0, 0], [2, 0]], tags: ['+', '−'] },
  servo: { name: '서보 모터', legs: [[0, 0], [1, 0], [2, 0]], tags: ['GND', '5V', '신호'] },
  // 센서: 전원 다리, 신호 다리, GND
  sonic: { name: '초음파 센서', legs: [[0, 0], [1, 0], [2, 0], [3, 0]], tags: ['VCC', 'Trig', 'Echo', 'GND'], sensor: true },
  pir: { name: '움직임 센서', legs: [[0, 0], [1, 0], [2, 0]], tags: ['VCC', 'OUT', 'GND'], sensor: true },
  dht: { name: '온습도 센서', legs: [[0, 0], [1, 0], [2, 0]], tags: ['VCC', 'DATA', 'GND'], sensor: true }
};
export const LED_VF = { red: 1.8, yellow: 2.0, green: 2.1 };
// 센서가 신호 다리(sig)로 내보내는 전압. min: 켜지는 데 필요한 전압, ohm: 신호가 나오는 세기
const SENSE = {
  sonic: { min: 3, sig: 2, ohm: 1000, out: () => 0 },                       // Echo는 쉴 때 0V(잰 거리는 코드 쪽에서 계산)
  pir: { min: 4.5, sig: 1, ohm: 1000, out: p => (p.moving ? 3.3 : 0) },     // 움직임이 있으면 3.3V
  dht: { min: 3, sig: 1, ohm: 10000, out: (p, v) => v }                     // 신호선은 쉴 때 전원 전압으로 올라가 있음
};

// 부품 다리가 꽂힌 구멍(뒤집으면 순서가 바뀜). 판 밖이면 null
export function legNodes(p) {
  const K = KINDS[p.type], ri = ROWS.indexOf(p.row);
  const span = Math.max(...K.legs.map(l => l[0]));
  const out = [];
  for (const [dc, dr] of K.legs) {
    const c = p.col + (p.flip ? span - dc : dc), r = ROWS[ri + dr];
    if (c < 1 || c > NC || !r) return null;
    out.push(r + c);
  }
  return out;
}

/* ---------- 묶음(넷) ---------- */
function makeUF() {
  const par = new Map();
  const find = a => { if (!par.has(a)) par.set(a, a); let r = a; while (par.get(r) !== r) r = par.get(r); while (par.get(a) !== r) { const n = par.get(a); par.set(a, r); a = n; } return r; };
  return { find, union: (a, b) => { const x = find(a), y = find(b); if (x !== y) par.set(x, y); } };
}
function baseUnion(uf, B) {
  for (let c = 1; c <= NC; c++) {
    for (let k = 1; k < 5; k++) { uf.union('a' + c, ROWS[k] + c); uf.union('f' + c, ROWS[k + 5] + c); }
    if (c > 1) RAILS.forEach(r => uf.union(r + c, r + 1));
  }
  B.join.forEach(([a, b]) => uf.union(a, b));
}

/* ---------- 계산 ---------- */
function gauss(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    const d = A[i][i] || 1e-18;
    for (let k = i + 1; k < n; k++) {
      const f = A[k][i] / d;
      if (!f) continue;
      for (let j = i; j < n; j++) A[k][j] -= f * A[i][j];
      b[k] -= f * b[i];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / (A[i][i] || 1e-18);
  }
  return x;
}

/* pins[n] = { mode, out, duty(0~1, 아날로그 출력), tone(Hz) }, servos[n] = 각도
   반환: 합선, LED 밝기, 부저, 서보, 핀 전압 */
export function solve(ckt, pins, servos, B = UNO) {
  const pinNode = B.node, pinName = B.name;
  const uf = makeUF();
  baseUnion(uf, B);
  ckt.wires.forEach(w => uf.union(w.a, w.b));
  const items = [];
  ckt.parts.forEach(p => {
    const L = legNodes(p);
    if (!L) return;
    const n = L.map(uf.find);
    items.push({ p, L, n });
  });
  // 버튼은 다리 짝이 늘 이어져 있고, 누르면 양쪽이 이어짐
  items.filter(it => it.p.type === 'btn').forEach(it => {
    uf.union(it.L[0], it.L[2]); uf.union(it.L[1], it.L[3]);
    if (it.p.pressed) uf.union(it.L[0], it.L[1]);
  });
  items.forEach(it => { it.n = it.L.map(uf.find); });
  const net = id => uf.find(id);

  // 전압이 정해진 곳
  const srcs = new Map();
  const addSrc = (id, v, what, pwm) => { const k = net(id); if (!srcs.has(k)) srcs.set(k, []); srcs.get(k).push({ v, what, pwm }); };
  B.src.forEach(([id, v, what]) => addSrc(id, v, what));
  const pwmPins = [];
  for (let n = 0; n < B.n; n++) {
    const s = pins[n];
    if (!s || s.mode !== 'OUTPUT') continue;
    const swing = s.tone ? (s.toneDuty ?? 0.5) : s.duty != null && s.duty > 0 && s.duty < 1 ? s.duty : null;
    if (swing != null) { pwmPins.push({ n, d: swing, tone: s.tone || 0 }); addSrc(pinNode(n), null, pinName(n) + ' 핀', n); }
    else addSrc(pinNode(n), (s.duty != null ? s.duty >= 1 : s.out) ? B.high : 0, pinName(n) + ' 핀(' + ((s.duty != null ? s.duty >= 1 : s.out) ? 'HIGH' : 'LOW') + ')');
  }
  // 합선: 한 묶음에 다른 전압이 둘 이상
  for (const list of srcs.values()) {
    const vs = new Set(list.map(s => s.v === null ? 'pwm' : s.v));
    if (vs.size > 1) {
      const names = [...new Set(list.map(s => s.what))];
      return { short: '합선됐어요! 바로 이어지면 안 되는 곳: ' + names.slice(0, 3).join(', ') };
    }
  }

  // 센서: VCC와 GND가 맞으면 켜지고, 신호 다리로 약하게 전압을 내보냄
  const sense = {}, drive = [];
  items.forEach(it => {
    const S = SENSE[it.p.type]; if (!S) return;
    const at = k => (srcs.has(k) ? srcs.get(k)[0].v : null), gpio = k => { for (let n = 0; n < B.n; n++) if (net(pinNode(n)) === k) return n; return null; };
    const v = at(it.n[0]), power = v != null && v >= S.min && at(it.n[it.n.length - 1]) === 0;
    sense[it.p.id] = { power, v, pin: it.n.map(gpio) };
    if (power) drive.push({ k: '~' + it.p.id, v: S.out(it.p, v), to: it.n[S.sig], g: 1 / S.ohm });
  });
  drive.forEach(d => srcs.set(d.k, [{ v: d.v, what: '센서' }]));

  // 전기가 흐르는 부품
  const els = [];
  items.forEach(it => {
    const t = it.p.type, n = it.n;
    if (t === 'res') els.push({ a: n[0], b: n[1], g: 1 / Math.max(1, it.p.ohms || 220) });
    else if (t === 'pot') {
      const v = it.p.val ?? 0.5;
      els.push({ a: n[0], b: n[1], g: 1 / Math.max(1, 10000 * v) }, { a: n[1], b: n[2], g: 1 / Math.max(1, 10000 * (1 - v)) });
    } else if (t === 'ldr') els.push({ a: n[0], b: n[1], g: 1 / Math.pow(10, 5 - 2 * (it.p.light ?? 0.6)) });
    else if (t === 'buz') els.push({ a: n[0], b: n[1], g: 1 / 2000 });
    // LED 자체 저항 + 아두이노 핀 속 저항을 합쳐 약 30Ω: 저항 없이 핀에 이으면 100mA쯤
    else if (t === 'led') els.push({ a: n[0], b: n[1], g: 1 / 30, vf: LED_VF[it.p.color] || 2, led: it, on: false });
  });
  drive.forEach(d => els.push({ a: d.k, b: d.to, g: d.g }));
  for (let n = 0; n < B.n; n++) {
    const m = pins[n] && pins[n].mode;
    if (m === 'INPUT_PULLUP') els.push({ a: net(pinNode(n)), b: net(B.pullTo), g: B.pullG });
    else if (m === 'INPUT_PULLDOWN') els.push({ a: net(pinNode(n)), b: net(B.src.find(s => s[1] === 0)[0]), g: B.pullG });
  }

  // 모든 묶음
  const nets = new Set(srcs.keys());
  els.forEach(e => { nets.add(e.a); nets.add(e.b); });
  for (let n = 0; n < B.n; n++) nets.add(net(pinNode(n)));
  items.forEach(it => it.n.forEach(k => nets.add(k)));

  function phase(high) {
    const fixed = new Map();
    for (const [k, list] of srcs) fixed.set(k, list[0].v === null ? (high ? B.high : 0) : list[0].v);
    const U = [...nets].filter(k => !fixed.has(k)), idx = new Map(U.map((k, i) => [k, i]));
    const leds = els.filter(e => e.vf);
    leds.forEach(e => { e.on = false; });
    let V = new Map();
    for (let iter = 0; iter < 30; iter++) {
      const n = U.length, A = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(1e-12 * 0);
      for (let i = 0; i < n; i++) A[i][i] = 1e-9;
      const stamp = (p, q, g, cur) => {
        const ip = idx.get(p), iq = idx.get(q);
        if (ip != null) { A[ip][ip] += g; b[ip] += cur; if (iq != null) A[ip][iq] -= g; else b[ip] += g * fixed.get(q); }
        if (iq != null) { A[iq][iq] += g; b[iq] -= cur; if (ip != null) A[iq][ip] -= g; else b[iq] += g * fixed.get(p); }
      };
      els.forEach(e => { if (e.vf && !e.on) return; stamp(e.a, e.b, e.g, e.vf ? e.g * e.vf : 0); });
      const x = n ? gauss(A, b) : [];
      V = new Map(fixed);
      U.forEach((k, i) => V.set(k, x[i]));
      let changed = false;
      leds.forEach(e => {
        const vd = V.get(e.a) - V.get(e.b);
        if (!e.on && vd > e.vf + 1e-3) { e.on = true; changed = true; }
        else if (e.on && e.g * (vd - e.vf) < -1e-6) { e.on = false; changed = true; }
      });
      if (!changed) break;
    }
    // 어느 전원과도 이어지지 않은 묶음(떠 있음)
    const reach = new Set(fixed.keys()), q = [...fixed.keys()];
    const adj = new Map();
    els.forEach(e => { if (e.vf && !e.on) return; [[e.a, e.b], [e.b, e.a]].forEach(([u, v]) => { if (!adj.has(u)) adj.set(u, []); adj.get(u).push(v); }); });
    while (q.length) { const u = q.pop(); (adj.get(u) || []).forEach(v => { if (!reach.has(v)) { reach.add(v); q.push(v); } }); }
    const cur = new Map(leds.map(e => [e.led.p.id, e.on ? e.g * (V.get(e.a) - V.get(e.b) - e.vf) : 0]));
    const rev = new Map(leds.map(e => [e.led.p.id, !e.on && V.get(e.b) - V.get(e.a) > 1.5 && reach.has(e.a) && reach.has(e.b)]));
    return { V, reach, cur, rev };
  }
  const H = phase(true), Lo = pwmPins.length ? phase(false) : H;

  // 아날로그 출력·소리 핀이 닿는 부품 찾기(고정 전압 묶음에서는 더 퍼지지 않음)
  const adjAll = new Map();
  els.forEach(e => [[e.a, e.b], [e.b, e.a]].forEach(([u, v]) => { if (!adjAll.has(u)) adjAll.set(u, []); adjAll.get(u).push(v); }));
  const pwmNet = new Map(pwmPins.map(p => [net(pinNode(p.n)), p]));
  function feeders(starts) {
    const seen = new Set(starts), q = [...starts], found = [];
    while (q.length) {
      const u = q.pop();
      if (pwmNet.has(u)) found.push(pwmNet.get(u));
      if (srcs.has(u)) continue;
      (adjAll.get(u) || []).forEach(v => { if (!seen.has(v)) { seen.add(v); q.push(v); } });
    }
    return found;
  }

  const res = { leds: {}, buz: {}, servo: {}, sense, pinV: [], float: [] };
  items.forEach(it => {
    const id = it.p.id;
    if (it.p.type === 'led') {
      const f = pwmPins.length ? feeders(it.n) : [];
      const d = f.length ? Math.max(...f.map(x => x.d)) : 1;
      const iH = H.cur.get(id) || 0, iL = Lo.cur.get(id) || 0;
      const I = f.length ? d * iH + (1 - d) * iL : iH;
      res.leds[id] = { I, peak: Math.max(iH, iL), bright: Math.min(1, Math.max(0, I / B.full)), rev: !!(H.rev.get(id) && Lo.rev.get(id)) };
    } else if (it.p.type === 'buz') {
      const vd = Math.abs(H.V.get(it.n[0]) - H.V.get(it.n[1]));
      const f = feeders(it.n).filter(x => x.tone);
      res.buz[id] = { freq: vd > 2 && f.length ? f[0].tone : 0, dc: vd > 2 && !f.length };
    } else if (it.p.type === 'servo') {
      const [g, v, s] = it.n;
      const power = H.V.get(g) === 0 && srcs.has(g) && srcs.has(v) && H.V.get(v) >= 4.5;
      let pin = null;
      for (const k of Object.keys(servos)) if (servos[k] != null && net(pinNode(+k)) === s) pin = +k;
      res.servo[id] = { power, pin, angle: pin != null ? servos[pin] : null };
    }
  });
  for (let n = 0; n < B.n; n++) {
    const k = net(pinNode(n));
    res.pinV[n] = H.V.get(k) ?? 0;
    res.float[n] = !H.reach.has(k);
  }
  res.net = net;
  // 무언가 꽂혀 있는데 아두이노 핀 어디와도 이어지지 않은 옆줄(+, −)
  const pinNets = new Set(PINS.map(p => net(p.id))), used = new Set();
  ckt.wires.forEach(w => { used.add(w.a); used.add(w.b); });
  items.forEach(it => it.L.forEach(id => used.add(id)));
  res.loose = RAILS.filter(r => !pinNets.has(net(r + '1')) && Array.from({ length: NC }, (_, i) => r + (i + 1)).some(id => used.has(id)));
  return res;
}
