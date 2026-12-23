/* 기술 실습실 · 정투상도 공통 기능
   - 입체는 1×1×1 블록(쌓기나무)의 모임으로 나타냅니다.
   - 좌표: x = 왼쪽→오른쪽, y = 앞(정면)→뒤, z = 아래→위
   - 도면은 제3각법(평면도는 정면도 위, 우측면도는 정면도 오른쪽)으로 배치합니다. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export const VIEWS = ['front', 'top', 'right'];
export const VIEW = {
  front: { name: '정면도', short: '정면', color: '#2f6fdf', tint: '#bcd0f7' },
  top: { name: '평면도', short: '평면', color: '#d97a0f', tint: '#f7d6aa' },
  right: { name: '우측면도', short: '우측면', color: '#17935f', tint: '#b0e0ca' },
};
export const INK = '#1d2433';
const WOOD = '#ecdcbf';
const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

export const fontsReady = Promise.race([
  (document.fonts && document.fonts.load) ? document.fonts.load('800 40px Pretendard').catch(() => {}) : Promise.resolve(),
  new Promise(r => setTimeout(r, 1500)),
]);

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* =========================================================
   입체(블록 모음)
   ========================================================= */
export class Shape {
  constructor(W, D, H) { this.W = W; this.D = D; this.H = H; this.cells = new Set(); }
  static k(x, y, z) { return x + ',' + y + ',' + z; }
  /* layers[z] = 위에서 내려다본 줄들(첫 줄 = 맨 뒤, 마지막 줄 = 맨 앞), '#' = 블록 */
  static fromLayers(layers) {
    const H = layers.length, D = layers[0].length, W = layers[0][0].length;
    const s = new Shape(W, D, H);
    layers.forEach((rows, z) => rows.forEach((row, r) => {
      [...row].forEach((ch, x) => { if (ch === '#') s.add(x, D - 1 - r, z); });
    }));
    return s;
  }
  inside(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.W && y < this.D && z < this.H; }
  has(x, y, z) { return this.cells.has(Shape.k(x, y, z)); }
  add(x, y, z) { if (this.inside(x, y, z)) this.cells.add(Shape.k(x, y, z)); return this; }
  remove(x, y, z) { this.cells.delete(Shape.k(x, y, z)); return this; }
  get count() { return this.cells.size; }
  list() { return [...this.cells].map(c => c.split(',').map(Number)); }
  clone() { const s = new Shape(this.W, this.D, this.H); s.cells = new Set(this.cells); return s; }
  key() { return this.W + 'x' + this.D + 'x' + this.H + '|' + [...this.cells].sort().join(';'); }
  trimmed() {
    const L = this.list();
    if (!L.length) return this.clone();
    const mn = [0, 1, 2].map(i => Math.min(...L.map(p => p[i])));
    const mx = [0, 1, 2].map(i => Math.max(...L.map(p => p[i])));
    const s = new Shape(mx[0] - mn[0] + 1, mx[1] - mn[1] + 1, mx[2] - mn[2] + 1);
    for (const [x, y, z] of L) s.add(x - mn[0], y - mn[1], z - mn[2]);
    return s;
  }
  /* 위에서 볼 때 시계 반대 방향으로 90° 돌리기 */
  rotated() {
    const s = new Shape(this.D, this.W, this.H);
    for (const [x, y, z] of this.list()) s.add(this.D - 1 - y, x, z);
    return s;
  }
  /* 좌우 뒤집기 */
  mirrored() {
    const s = new Shape(this.W, this.D, this.H);
    for (const [x, y, z] of this.list()) s.add(this.W - 1 - x, y, z);
    return s;
  }
}

export const PRESETS = [
  { name: 'L자 블록', layers: [['###', '###'], ['#..', '#..']] },
  { name: '계단', layers: [['###', '###'], ['##.', '##.'], ['#..', '#..']] },
  { name: '홈 파인 블록', layers: [['###', '###', '###'], ['#.#', '#.#', '#.#']] },
  { name: '역T자 받침', layers: [['###', '###'], ['.#.', '.#.'], ['.#.', '.#.']] },
  { name: '모서리 따낸 블록', layers: [['###', '###', '###'], ['###', '###', '##.']] },
  { name: '뒤쪽 홈 블록', layers: [['###', '###', '###'], ['#.#', '###', '###']] },
  { name: '구멍 뚫린 블록', layers: [['###', '###'], ['#.#', '#.#'], ['###', '###']] },
  { name: 'ㄱ자 브래킷', layers: [['###', '###', '###'], ['###', '...', '...'], ['###', '...', '...']] },
  { name: '십자 받침', layers: [['.#.', '###', '.#.'], ['...', '.#.', '...']] },
  { name: '기둥 두 개', layers: [['###', '###'], ['#.#', '#.#'], ['#.#', '#.#']] },
  { name: '턱 있는 블록', layers: [['####', '####', '####'], ['####', '##..', '##..']] },
  { name: 'ㄷ자 블록', layers: [['###', '#.#', '#.#'], ['###', '#.#', '#.#']] },
];

/* 돌리고 뒤집은 모양 모두(겹치는 것 제외) */
export function variants(shape) {
  const out = [], seen = new Set();
  let s = shape.trimmed();
  for (let m = 0; m < 2; m++) {
    for (let r = 0; r < 4; r++) {
      const k = s.key();
      if (!seen.has(k)) { seen.add(k); out.push(s); }
      s = s.rotated();
    }
    s = s.mirrored();
  }
  return out;
}

export function isConnected(s) {
  const L = s.list();
  if (!L.length) return false;
  const seen = new Set([Shape.k(...L[0])]), st = [L[0]];
  while (st.length) {
    const [x, y, z] = st.pop();
    for (const [dx, dy, dz] of N6) {
      const n = [x + dx, y + dy, z + dz], k = Shape.k(...n);
      if (s.has(...n) && !seen.has(k)) { seen.add(k); st.push(n); }
    }
  }
  return seen.size === L.length;
}

/* =========================================================
   도면 계산
   선 이름: 'V:u:w' = x=u 위치의 세로 선(w→w+1), 'H:u:w' = y=w 위치의 가로 선(u→u+1)
   값: 'S' = 외형선(실선), 'D' = 숨은선(파선)
   ========================================================= */
export function viewSize(s, v) {
  if (v === 'front') return { cols: s.W, rows: s.H, depth: s.D };
  if (v === 'top') return { cols: s.W, rows: s.D, depth: s.H };
  return { cols: s.D, rows: s.H, depth: s.W };
}
function occ(s, v, u, w, k) {
  if (v === 'front') return s.has(u, k, w);            // 앞에서: 가로 x, 세로 z, 깊이 y
  if (v === 'top') return s.has(u, w, s.H - 1 - k);    // 위에서: 가로 x, 세로 y(아래가 앞), 깊이 = 위에서부터
  return s.has(s.W - 1 - k, u, w);                     // 오른쪽에서: 가로 y(왼쪽이 앞), 세로 z, 깊이 = 오른쪽부터
}
export function computeView(s, v) {
  const { cols, rows, depth } = viewSize(s, v);
  const col = [];
  for (let u = 0; u < cols; u++) {
    col[u] = [];
    for (let w = 0; w < rows; w++) {
      const a = [];
      for (let k = 0; k < depth; k++) a.push(occ(s, v, u, w, k));
      col[u][w] = a;
    }
  }
  const get = (u, w) => (u < 0 || w < 0 || u >= cols || w >= rows) ? null : col[u][w];
  const near = a => { if (!a) return Infinity; const i = a.indexOf(true); return i < 0 ? Infinity : i; };
  const kind = (A, B) => {
    const dA = near(A), dB = near(B);
    if (dA !== dB) return 'S';                 // 보이는 면의 깊이가 달라지는 곳 = 보이는 모서리
    if (dA === Infinity) return null;
    for (let k = dA + 1; k < depth; k++) if (A[k] !== B[k]) return 'D'; // 뒤에 가려진 모서리
    return null;
  };
  const lines = new Map();
  for (let u = 0; u <= cols; u++) for (let w = 0; w < rows; w++) { const t = kind(get(u - 1, w), get(u, w)); if (t) lines.set(`V:${u}:${w}`, t); }
  for (let w = 0; w <= rows; w++) for (let u = 0; u < cols; u++) { const t = kind(get(u, w - 1), get(u, w)); if (t) lines.set(`H:${u}:${w}`, t); }
  const filled = [];
  for (let u = 0; u < cols; u++) for (let w = 0; w < rows; w++) if (near(col[u][w]) < Infinity) filled.push([u, w]);
  return { view: v, cols, rows, lines, filled };
}

/* 한 칸짜리 선들을 이어 긴 선으로 */
export function mergeLines(lines) {
  const groups = new Map();
  for (const [k, t] of lines) {
    const [d, a, b] = k.split(':');
    const gk = d === 'V' ? `V|${a}|${t}` : `H|${b}|${t}`;
    if (!groups.has(gk)) groups.set(gk, []);
    groups.get(gk).push(d === 'V' ? +b : +a);
  }
  const out = [];
  for (const [gk, arr] of groups) {
    const [d, f, t] = gk.split('|'), F = +f;
    arr.sort((p, q) => p - q);
    const flush = (a, b) => out.push(d === 'V' ? { x1: F, y1: a, x2: F, y2: b + 1, t } : { x1: a, y1: F, x2: b + 1, y2: F, t });
    let s0 = arr[0], prev = arr[0];
    for (let i = 1; i < arr.length; i++) {
      if (arr[i] === prev + 1) { prev = arr[i]; continue; }
      flush(s0, prev); s0 = prev = arr[i];
    }
    flush(s0, prev);
  }
  return out;
}

export function hasHidden(view) { return [...view.lines.values()].includes('D'); }

/* 테두리만 있는 꽉 찬 사각형인가(문제로 내기엔 너무 쉬움) */
export function isPlainRect(view) {
  if (view.filled.length !== view.cols * view.rows) return false;
  for (const k of view.lines.keys()) {
    const [d, a, b] = k.split(':');
    if (d === 'V' ? (+a !== 0 && +a !== view.cols) : (+b !== 0 && +b !== view.rows)) return false;
  }
  return true;
}

export function signature(s) {
  return VIEWS.map(v => [...computeView(s, v).lines].map(([k, t]) => k + t).sort().join(',')).join('|');
}

export function grade(user, answer) {
  const extra = [], wrong = [], missing = [];
  for (const [k, t] of answer) {
    const u = user.get(k);
    if (!u) missing.push([k, t]);
    else if (u !== t) wrong.push([k, u]);
  }
  for (const [k, t] of user) if (!answer.has(k)) extra.push([k, t]);
  return { extra, wrong, missing, ok: !extra.length && !wrong.length && !missing.length };
}

/* 정답과 헷갈리기 쉬운 다른 입체 */
export function distractors(ans, n = 3) {
  const seen = new Set([signature(ans)]);
  const special = [], pool = [];
  const take = (s, list) => {
    if (!s.count || !isConnected(s)) return;
    const g = signature(s);
    if (seen.has(g)) return;
    seen.add(g); list.push(s);
  };
  take(ans.mirrored(), special);
  take(ans.rotated().rotated(), special);
  if (ans.W === ans.D) take(ans.rotated(), special);
  for (const [x, y, z] of ans.list()) take(ans.clone().remove(x, y, z), pool);
  for (let x = 0; x < ans.W; x++) for (let y = 0; y < ans.D; y++) for (let z = 0; z < ans.H; z++) {
    if (ans.has(x, y, z)) continue;
    if (!N6.some(([dx, dy, dz]) => ans.has(x + dx, y + dy, z + dz))) continue;
    take(ans.clone().add(x, y, z), pool);
  }
  shuffle(special); shuffle(pool);
  const out = special.slice(0, 1);
  for (const s of [...pool, ...special.slice(1)]) { if (out.length >= n) break; out.push(s); }
  return out;
}

/* =========================================================
   도면 그리기(SVG)
   ========================================================= */
const NS = 'http://www.w3.org/2000/svg';
export function mk(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

export function drawSegs(g, segs, r, opts = {}) {
  const c = r.cell, X = u => r.x + u * c, Y = w => r.y + (r.rows - w) * c;
  const sw = Math.max(1.8, Math.min(3.2, c * 0.065));
  for (const s of mergeLines(segs)) {
    if (s.t === 'D' && opts.hidden === false) continue;
    const dashed = s.t === 'D';
    mk('line', {
      x1: X(s.x1), y1: Y(s.y1), x2: X(s.x2), y2: Y(s.y2),
      stroke: opts.color || INK, 'stroke-width': dashed ? sw * 0.8 : sw,
      'stroke-dasharray': dashed ? `${(c * 0.2).toFixed(1)} ${(c * 0.13).toFixed(1)}` : null,
      'stroke-linecap': dashed ? 'butt' : 'round', opacity: opts.opacity,
    }, g);
  }
}

function gridLines(g, r, color = '#e6eaf0') {
  for (let u = 0; u <= r.cols; u++) mk('line', { x1: r.x + u * r.cell, y1: r.y, x2: r.x + u * r.cell, y2: r.y + r.h, stroke: color, 'stroke-width': 1 }, g);
  for (let w = 0; w <= r.rows; w++) mk('line', { x1: r.x, y1: r.y + w * r.cell, x2: r.x + r.w, y2: r.y + w * r.cell, stroke: color, 'stroke-width': 1 }, g);
}

/* 세 도면을 제3각법으로 배치해서 그리기 */
export function drawThreeViews(container, shape, opts = {}) {
  const o = Object.assign({ hidden: true, fill: true, grid: true, omit: null, highlight: null, onPick: null, maxCell: 54, minCell: 16 }, opts);
  container.replaceChildren();
  const { W, D, H } = shape;
  const V = {};
  for (const v of VIEWS) V[v] = computeView(shape, v);
  const avail = Math.max(240, container.clientWidth || 400);
  const pad = 14, LBL = 30;
  let c = (avail - pad * 2 - 44) / (W + D);
  c = Math.max(o.minCell, Math.min(o.maxCell, c));
  const gap = Math.max(LBL + 10, c * 0.9);
  const rects = {
    top: { x: pad, y: pad, cols: W, rows: D },
    front: { x: pad, y: pad + D * c + gap, cols: W, rows: H },
    right: { x: pad + W * c + gap, y: pad + D * c + gap, cols: D, rows: H },
  };
  for (const v of VIEWS) Object.assign(rects[v], { cell: c, w: rects[v].cols * c, h: rects[v].rows * c });
  const TW = pad * 2 + (W + D) * c + gap, TH = pad * 2 + (D + H) * c + gap + LBL;
  const svg = mk('svg', { viewBox: `0 0 ${TW} ${TH}`, width: TW, height: TH, class: 'views' }, container);

  for (const v of VIEWS) {
    const r = rects[v], g = mk('g', { class: 'view view-' + v }, svg);
    const omitted = Array.isArray(o.omit) ? o.omit.includes(v) : o.omit === v;
    if (o.onPick && !omitted) {
      g.style.cursor = 'pointer';
      g.addEventListener('click', () => o.onPick(v));
      mk('rect', { x: r.x - 8, y: r.y - 8, width: r.w + 16, height: r.h + LBL + 10, fill: 'transparent' }, g);
    }
    if (o.highlight === v) mk('rect', { x: r.x - 7, y: r.y - 7, width: r.w + 14, height: r.h + 14, rx: 8, fill: 'none', stroke: VIEW[v].color, 'stroke-width': 2.2 }, g);
    if (o.grid || omitted) gridLines(g, r);
    if (omitted) {
      mk('rect', { x: r.x, y: r.y, width: r.w, height: r.h, fill: 'none', stroke: VIEW[v].color, 'stroke-width': 1.5, 'stroke-dasharray': '5 4', opacity: 0.7 }, g);
    } else {
      if (o.fill) for (const [u, w] of V[v].filled) {
        mk('rect', { x: r.x + u * c, y: r.y + (r.rows - 1 - w) * c, width: c, height: c, fill: VIEW[v].tint, opacity: 0.6, 'shape-rendering': 'crispEdges' }, g);
      }
      drawSegs(g, V[v].lines, r, { hidden: o.hidden });
    }
    const t = mk('text', { x: r.x + r.w / 2, y: r.y + r.h + 23, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: VIEW[v].color }, g);
    t.textContent = VIEW[v].name + (omitted ? ' ?' : '');
  }
  return { svg, rects, cell: c, views: V };
}

/* 빈 도면 칸에 선을 그리는 도구 */
export class LineEditor {
  constructor(svg, r, st, answer) {
    this.svg = svg; this.r = r; this.st = st; this.answer = answer;
    const g = this.g = mk('g', { class: 'editor' }, svg);
    for (let u = 0; u <= r.cols; u++) for (let w = 0; w <= r.rows; w++) {
      mk('circle', { cx: r.x + u * r.cell, cy: r.y + (r.rows - w) * r.cell, r: Math.max(1.8, r.cell * 0.045), fill: '#aeb7c6' }, g);
    }
    this.linesG = mk('g', {}, g);
    this.prev = mk('line', { stroke: '#3457d5', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.45, visibility: 'hidden' }, g);
    const p = r.cell * 0.45;
    const hit = this.hit = mk('rect', { x: r.x - p, y: r.y - p, width: r.w + 2 * p, height: r.h + 2 * p, fill: 'transparent', style: 'cursor:crosshair;touch-action:none' }, g);
    hit.addEventListener('pointerdown', e => this.down(e));
    hit.addEventListener('pointermove', e => this.move(e));
    hit.addEventListener('pointerup', e => this.up(e));
    hit.addEventListener('pointercancel', () => { this.drag = null; this.prev.setAttribute('visibility', 'hidden'); });
    this.render();
  }
  toGrid(e) {
    const pt = this.svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(this.svg.getScreenCTM().inverse());
    return { u: (q.x - this.r.x) / this.r.cell, w: this.r.rows - (q.y - this.r.y) / this.r.cell };
  }
  snap(g) {
    return { u: Math.max(0, Math.min(this.r.cols, Math.round(g.u))), w: Math.max(0, Math.min(this.r.rows, Math.round(g.w))) };
  }
  down(e) {
    if (this.st.revealed) return;
    e.preventDefault();
    try { this.hit.setPointerCapture(e.pointerId); } catch (_) { /* 무시 */ }
    const g = this.toGrid(e), s = this.snap(g);
    this.drag = { raw: g, s, e: s, moved: false };
  }
  move(e) {
    const d = this.drag;
    if (!d) return;
    const g = this.toGrid(e), t = this.snap(g);
    if (Math.abs(t.u - d.s.u) >= Math.abs(t.w - d.s.w)) t.w = d.s.w; else t.u = d.s.u;
    d.e = t;
    if (Math.hypot(g.u - d.raw.u, g.w - d.raw.w) > 0.3) d.moved = true;
    const X = u => this.r.x + u * this.r.cell, Y = w => this.r.y + (this.r.rows - w) * this.r.cell;
    const show = d.moved && (t.u !== d.s.u || t.w !== d.s.w);
    this.prev.setAttribute('visibility', show ? 'visible' : 'hidden');
    if (show) {
      this.prev.setAttribute('x1', X(d.s.u)); this.prev.setAttribute('y1', Y(d.s.w));
      this.prev.setAttribute('x2', X(t.u)); this.prev.setAttribute('y2', Y(t.w));
      this.prev.setAttribute('stroke', this.st.tool === 'E' ? '#dc2626' : '#3457d5');
    }
  }
  up() {
    const d = this.drag;
    this.drag = null;
    this.prev.setAttribute('visibility', 'hidden');
    if (!d) return;
    const { cols, rows } = this.r;
    if (d.moved && (d.e.u !== d.s.u || d.e.w !== d.s.w)) {
      if (d.e.w === d.s.w) {
        const a = Math.min(d.s.u, d.e.u), b = Math.max(d.s.u, d.e.u);
        for (let u = a; u < b; u++) this.apply(`H:${u}:${d.s.w}`, true);
      } else {
        const a = Math.min(d.s.w, d.e.w), b = Math.max(d.s.w, d.e.w);
        for (let w = a; w < b; w++) this.apply(`V:${d.s.u}:${w}`, true);
      }
    } else {
      const fu = d.raw.u, fw = d.raw.w;
      const du = Math.abs(fu - Math.round(fu)), dw = Math.abs(fw - Math.round(fw));
      let key = null;
      if (dw <= du) {
        const w = Math.round(fw), u = Math.floor(fu);
        if (dw < 0.42 && u >= 0 && u < cols && w >= 0 && w <= rows) key = `H:${u}:${w}`;
      } else {
        const u = Math.round(fu), w = Math.floor(fw);
        if (du < 0.42 && w >= 0 && w < rows && u >= 0 && u <= cols) key = `V:${u}:${w}`;
      }
      if (!key) return;
      this.apply(key, false);
    }
    this.st.result = null;
    this.render();
    if (this.onChange) this.onChange();
  }
  apply(key, drag) {
    const segs = this.st.segs, t = this.st.tool;
    if (t === 'E') { segs.delete(key); return; }
    if (!drag && segs.get(key) === t) { segs.delete(key); return; }
    segs.set(key, t);
  }
  render() {
    const G = this.linesG, st = this.st;
    G.replaceChildren();
    if (st.revealed) {
      drawSegs(G, st.segs, this.r, { opacity: 0.3 });
      drawSegs(G, this.answer, this.r, { color: '#16a34a' });
      return;
    }
    drawSegs(G, st.segs, this.r);
    if (st.result) {
      drawSegs(G, new Map(st.result.extra), this.r, { color: '#dc2626' });
      drawSegs(G, new Map(st.result.wrong), this.r, { color: '#ea8a00' });
    }
  }
}

/* =========================================================
   3D 화면
   ========================================================= */
function faceQuad(x, y, z, dx, dy, dz) {
  if (dx) { const X = x + (dx > 0 ? 1 : 0); return [[X, y, z], [X, y + 1, z], [X, y + 1, z + 1], [X, y, z + 1]]; }
  if (dy) { const Y = y + (dy > 0 ? 1 : 0); return [[x, Y, z], [x + 1, Y, z], [x + 1, Y, z + 1], [x, Y, z + 1]]; }
  const Z = z + (dz > 0 ? 1 : 0);
  return [[x, y, Z], [x + 1, y, Z], [x + 1, y + 1, Z], [x, y + 1, Z]];
}

/* 실제 모서리만(같은 평면 위 블록 경계선은 빼고) */
function featureEdges(s) {
  const out = [], h = (x, y, z) => s.has(x, y, z) ? 1 : 0;
  const edge = (a, b, c, d) => {
    const n = a + b + c + d;
    if (n === 0 || n === 4) return false;
    if (n === 2 && ((a && b) || (c && d) || (a && c) || (b && d))) return false;
    return true;
  };
  const { W, D, H } = s;
  for (let x = 0; x < W; x++) for (let y = 0; y <= D; y++) for (let z = 0; z <= H; z++)
    if (edge(h(x, y - 1, z - 1), h(x, y, z - 1), h(x, y - 1, z), h(x, y, z))) out.push([x, y, z, x + 1, y, z]);
  for (let y = 0; y < D; y++) for (let x = 0; x <= W; x++) for (let z = 0; z <= H; z++)
    if (edge(h(x - 1, y, z - 1), h(x, y, z - 1), h(x - 1, y, z), h(x, y, z))) out.push([x, y, z, x, y + 1, z]);
  for (let z = 0; z < H; z++) for (let x = 0; x <= W; x++) for (let y = 0; y <= D; y++)
    if (edge(h(x - 1, y - 1, z), h(x, y - 1, z), h(x - 1, y, z), h(x, y, z))) out.push([x, y, z, x, y, z + 1]);
  return out;
}

/* 블록 하나하나의 테두리 */
function cubeEdges(s) {
  const set = new Map();
  for (const [x, y, z] of s.list()) for (const [dx, dy, dz] of N6) {
    if (s.has(x + dx, y + dy, z + dz)) continue;
    const q = faceQuad(x, y, z, dx, dy, dz);
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], k = [a.join(','), b.join(',')].sort().join('|');
      if (!set.has(k)) set.set(k, [...a, ...b]);
    }
  }
  return [...set.values()];
}

const texCache = {};
function arrowTexture(text, color) {
  const key = 'A' + text + color;
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(128, 16); g.lineTo(196, 96); g.lineTo(152, 96); g.lineTo(152, 146);
  g.lineTo(104, 146); g.lineTo(104, 96); g.lineTo(60, 96); g.closePath(); g.fill();
  g.font = '800 50px Pretendard, "Malgun Gothic", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 204);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (texCache[key] = t);
}
function labelTexture(text, color) {
  const key = 'L' + text + color;
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = color;
  g.font = '800 74px Pretendard, "Malgun Gothic", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (texCache[key] = t);
}

const CAM = {
  iso: [Math.PI / 4, Math.acos(1 / Math.sqrt(3))],
  front: [0, Math.PI / 2],
  top: [0, 1e-4],
  right: [Math.PI / 2, Math.PI / 2],
};
const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

export class Viewer3D {
  constructor(el, opts = {}) {
    this.o = Object.assign({ faceColors: true, cubeLines: false, arrows: true, ground: true, zoom: true }, opts);
    this.el = el; this.mats = [];
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setClearColor(0x000000, 0);
    el.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
    this.dist = 80;
    this.camera.position.set(0, 0, this.dist);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    c.enablePan = false; c.enableZoom = this.o.zoom;
    c.minZoom = 0.6; c.maxZoom = 3.5; c.rotateSpeed = 0.9;
    c.addEventListener('change', () => this.requestRender());
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.ray = new THREE.Raycaster();
    this.frameR = 3;
    this.w = el.clientWidth || 300; this.h = el.clientHeight || 300;
    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    this.applySph(...CAM.iso);
  }

  requestRender() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = 0; this.render(); });
  }
  render() { this.renderer.render(this.scene, this.camera); }
  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h);
    for (const m of this.mats) m.resolution.set(w, h);
    this.updateFrustum();
    this.render();
  }
  updateFrustum() {
    const a = this.w / this.h, R = this.frameR;
    let hh = R, hw = R * a;
    if (a < 1) { hw = R; hh = R / a; }
    const c = this.camera;
    c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh;
    c.updateProjectionMatrix();
  }
  lineMat(color, width, dashed = false) {
    const m = new LineMaterial({ color, linewidth: width, dashed, dashSize: 0.16, gapSize: 0.11, transparent: true });
    m.resolution.set(this.w, this.h);
    this.mats.push(m);
    return m;
  }
  segs(pts, mat) {
    if (!pts.length) return new THREE.Group();
    const g = new LineSegmentsGeometry();
    g.setPositions(pts);
    const l = new LineSegments2(g, mat);
    if (mat.dashed) l.computeLineDistances();
    return l;
  }
  clear() {
    this.root.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && !o.material.map) o.material.dispose();
    });
    this.root.clear();
    this.mats = [];
    this.mesh = null; this.ground = null;
  }

  setShape(shape) {
    this.shape = shape;
    this.clear();
    const { W, D, H } = shape;
    this.P = (x, y, z) => new THREE.Vector3(x - W / 2, z - H / 2, D / 2 - y);

    // 면
    const DIRS = [['front', 0, -1, 0], ['back', 0, 1, 0], ['right', 1, 0, 0], ['left', -1, 0, 0], ['top', 0, 0, 1], ['bottom', 0, 0, -1]];
    const SH = { top: 1, front: 0.95, right: 0.87, left: 0.82, back: 0.78, bottom: 0.72 };
    const pos = [], col = [];
    this.faceInfo = [];
    for (const [x, y, z] of shape.list()) {
      for (const [n, dx, dy, dz] of DIRS) {
        if (shape.has(x + dx, y + dy, z + dz)) continue;
        const v = faceQuad(x, y, z, dx, dy, dz).map(p => this.P(...p));
        for (const i of [0, 1, 2, 0, 2, 3]) pos.push(v[i].x, v[i].y, v[i].z);
        const base = new THREE.Color(this.o.faceColors && VIEW[n] ? VIEW[n].tint : WOOD).multiplyScalar(SH[n]);
        for (let i = 0; i < 6; i++) col.push(base.r, base.g, base.b);
        this.faceInfo.push({ x, y, z, dx, dy, dz });
      }
    }
    this.meshMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    if (pos.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      this.mesh = new THREE.Mesh(geo, this.meshMat);
      this.root.add(this.mesh);
    }

    // 모서리
    const toPts = E => {
      const pts = [];
      for (const e of E) { const a = this.P(e[0], e[1], e[2]), b = this.P(e[3], e[4], e[5]); pts.push(a.x, a.y, a.z, b.x, b.y, b.z); }
      return pts;
    };
    // 모서리 선은 다른 선들보다 나중에 그려야 가려지지 않음(renderOrder)
    if (this.o.cubeLines) {
      const cl = this.segs(toPts(cubeEdges(shape)), this.lineMat('#8c95a6', 1.2));
      cl.renderOrder = 4;
      this.root.add(cl);
    }
    this.edgeMat = this.lineMat(INK, 2.6);
    const el = this.segs(toPts(featureEdges(shape)), this.edgeMat);
    el.renderOrder = 5;
    this.root.add(el);

    if (this.o.ground) this.addGround();
    if (this.o.arrows) this.addArrows();
    this.frameR = this.o.frameR || (0.5 * Math.hypot(W, D, H) + (this.o.arrows ? 1.35 : 0.45));
    this.updateFrustum();
    this.requestRender();
  }

  addGround() {
    const { W, D, H } = this.shape, y = -H / 2;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: 0xe9edf3, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 3 }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = y - 0.004;
    this.root.add(plane);
    this.ground = plane;
    const pts = [];
    for (let i = 0; i <= W; i++) pts.push(i - W / 2, y - 0.002, -D / 2, i - W / 2, y - 0.002, D / 2);
    for (let j = 0; j <= D; j++) pts.push(-W / 2, y - 0.002, j - D / 2, W / 2, y - 0.002, j - D / 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.root.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc3cad6 })));
  }

  addArrows() {
    const { W, D, H } = this.shape, y = -H / 2 - 0.006;
    const put = (text, color, rotY, x, z) => {
      const m = new THREE.MeshBasicMaterial({ map: arrowTexture(text, color), transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), m);
      pl.rotation.x = -Math.PI / 2;
      const g = new THREE.Group();
      g.add(pl); g.rotation.y = rotY; g.position.set(x, y, z);
      this.root.add(g);
    };
    put('정면', VIEW.front.color, 0, 0, D / 2 + 1.0);
    put('우측면', VIEW.right.color, Math.PI / 2, W / 2 + 1.0, 0);
  }

  setObjectOpacity(a) {
    const t = a < 0.999;
    if (this.meshMat.transparent !== t) { this.meshMat.transparent = t; this.meshMat.needsUpdate = true; }
    this.meshMat.opacity = a;
    this.edgeMat.opacity = a;
    this.requestRender();
  }

  /* ----- 카메라 ----- */
  getSph() { return new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target)); }
  applySph(theta, phi) {
    const v = new THREE.Vector3().setFromSpherical(new THREE.Spherical(this.dist, phi, theta));
    this.camera.position.copy(this.controls.target).add(v);
    this.camera.lookAt(this.controls.target);
  }
  setTarget(x, y, z) {
    const off = this.camera.position.clone().sub(this.controls.target);
    this.controls.target.set(x, y, z);
    this.camera.position.copy(this.controls.target).add(off);
    this.camera.lookAt(this.controls.target);
  }
  setView(name, ms = 450) {
    const [az, pol] = CAM[name];
    cancelAnimationFrame(this._tw);
    if (!ms) { this.applySph(az, pol); this.controls.update(); this.render(); return; }
    const s = this.getSph(), t0 = s.theta, p0 = s.phi;
    let dt = az - t0;
    dt = ((dt + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const start = performance.now();
    const step = now => {
      const k = ease(Math.min(1, (now - start) / ms));
      this.applySph(t0 + dt * k, p0 + (pol - p0) * k);
      this.controls.update();
      this.render();
      if (k < 1) this._tw = requestAnimationFrame(step);
    };
    this._tw = requestAnimationFrame(step);
  }

  /* ----- 블록 쌓기 ----- */
  enableBuild(onEdit) {
    this.mode = 'add';
    this.onEdit = onEdit;
    const dom = this.renderer.domElement;
    let down = null;
    dom.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    dom.addEventListener('pointerup', e => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
      down = null;
      if (moved < 7 && dt < 600) this.tap(e);
    });
    dom.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) this.hover(e); });
    dom.addEventListener('pointerleave', () => this.setGhost(null));
  }
  pick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const targets = [this.mesh, this.ground].filter(Boolean);
    const hit = this.ray.intersectObjects(targets, false)[0];
    if (!hit) return null;
    if (hit.object === this.mesh) {
      const f = this.faceInfo[Math.floor(hit.faceIndex / 2)];
      return { cell: [f.x, f.y, f.z], add: [f.x + f.dx, f.y + f.dy, f.z + f.dz] };
    }
    const { W, D } = this.shape;
    const x = Math.floor(hit.point.x + W / 2), y = Math.floor(D / 2 - hit.point.z);
    if (x < 0 || y < 0 || x >= W || y >= D) return null;
    return { cell: null, add: [x, y, 0] };
  }
  canAdd(p) { return p && this.shape.inside(...p) && !this.shape.has(...p); }
  tap(e) {
    const p = this.pick(e);
    if (!p) return;
    if (this.mode === 'add') { if (this.canAdd(p.add)) this.onEdit('add', p.add); }
    else if (p.cell) this.onEdit('remove', p.cell);
    this.setGhost(null);
  }
  hover(e) {
    const p = this.pick(e);
    if (!p) return this.setGhost(null);
    if (this.mode === 'add') this.setGhost(this.canAdd(p.add) ? p.add : null, '#3457d5');
    else this.setGhost(p.cell, '#dc2626');
  }
  setGhost(pos, color) {
    if (!this.ghost) {
      this.ghost = new THREE.Mesh(new THREE.BoxGeometry(1.03, 1.03, 1.03), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.35, depthWrite: false }));
      this.ghost.visible = false;
      this.scene.add(this.ghost);
    }
    if (!pos) { if (this.ghost.visible) { this.ghost.visible = false; this.requestRender(); } return; }
    this.ghost.position.copy(this.P(pos[0] + 0.5, pos[1] + 0.5, pos[2] + 0.5));
    this.ghost.material.color.set(color);
    this.ghost.visible = true;
    this.requestRender();
  }
}

/* =========================================================
   유리 상자(투상면) — 펼치면 제3각법 배치가 됩니다
   ========================================================= */
export function addGlassBox(viewer, m = 0.8) {
  const s = viewer.shape, { W, D, H } = s;
  const xR = W / 2 + m, yT = H / 2 + m, zF = D / 2 + m;
  const fw = W + 2 * m, fh = H + 2 * m, td = D + 2 * m;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const grp = new THREE.Group();
  viewer.root.add(grp);
  const V = {};
  for (const v of VIEWS) V[v] = computeView(s, v);

  // 유리 면 위의 선은 얇은 띠(면)로 그림 — 굵은 선(LineSegments2)을 여러 개 쓰면 입체 모서리가 사라지는 문제가 있어서
  const ribbon = (pairs, normal, width, color, dash) => {
    const pos = [], n = normal.clone().normalize();
    for (const [a, b] of pairs) {
      const d = b.clone().sub(a), len = d.length();
      d.normalize();
      const side = new THREE.Vector3().crossVectors(d, n).multiplyScalar(width / 2);
      const pieces = [];
      if (dash) for (let s0 = 0; s0 < len - 0.01; s0 += dash[0] + dash[1]) pieces.push([s0, Math.min(len, s0 + dash[0])]);
      else pieces.push([-width / 2, len + width / 2]);
      for (const [s0, s1] of pieces) {
        const p0 = a.clone().addScaledVector(d, s0), p1 = a.clone().addScaledVector(d, s1);
        const q = [p0.clone().add(side), p0.clone().sub(side), p1.clone().sub(side), p1.clone().add(side)];
        for (const i of [0, 1, 2, 0, 2, 3]) pos.push(q[i].x, q[i].y, q[i].z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  };
  const drawing = (view, map, normal, parent) => {
    const so = [], da = [];
    for (const g of mergeLines(view.lines)) (g.t === 'S' ? so : da).push([map(g.x1, g.y1), map(g.x2, g.y2)]);
    if (so.length) parent.add(ribbon(so, normal, 0.042, INK));
    if (da.length) parent.add(ribbon(da, normal, 0.032, INK, [0.17, 0.11]));
  };
  const glass = color => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false });
  const outline = (pts, color, normal) => ribbon(pts.map((p, i) => [p, pts[(i + 1) % pts.length]]), normal, 0.025, color);
  const label = (text, color) => new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: labelTexture(text, color), transparent: true, depthWrite: false, side: THREE.DoubleSide }));

  // 정면 유리(고정)
  const front = new THREE.Group();
  grp.add(front);
  {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), glass(VIEW.front.color));
    p.position.z = zF; front.add(p);
    front.add(outline([v3(-fw / 2, -fh / 2, zF), v3(fw / 2, -fh / 2, zF), v3(fw / 2, fh / 2, zF), v3(-fw / 2, fh / 2, zF)], VIEW.front.color, v3(0, 0, 1)));
    drawing(V.front, (u, w) => v3(u - W / 2, w - H / 2, zF + 0.01), v3(0, 0, 1), front);
    const L = label('정면도', VIEW.front.color);
    L.position.set(0, -H / 2 - m / 2, zF + 0.012); front.add(L);
  }
  // 위 유리 — 정면 유리 윗변을 축으로 위로 펼쳐짐
  const top = new THREE.Group();
  top.position.set(0, yT, zF);
  grp.add(top);
  {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(fw, td), glass(VIEW.top.color));
    p.rotation.x = -Math.PI / 2; p.position.z = -td / 2; top.add(p);
    top.add(outline([v3(-fw / 2, 0, 0), v3(fw / 2, 0, 0), v3(fw / 2, 0, -td), v3(-fw / 2, 0, -td)], VIEW.top.color, v3(0, 1, 0)));
    drawing(V.top, (u, w) => v3(u - W / 2, 0.01, -(w + m)), v3(0, 1, 0), top);
    const L = label('평면도', VIEW.top.color);
    L.rotation.x = -Math.PI / 2; L.position.set(0, 0.012, -m / 2); top.add(L);
  }
  // 오른쪽 유리 — 정면 유리 오른변을 축으로 오른쪽으로 펼쳐짐
  const right = new THREE.Group();
  right.position.set(xR, 0, zF);
  grp.add(right);
  {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(td, fh), glass(VIEW.right.color));
    p.rotation.y = Math.PI / 2; p.position.z = -td / 2; right.add(p);
    right.add(outline([v3(0, -fh / 2, 0), v3(0, -fh / 2, -td), v3(0, fh / 2, -td), v3(0, fh / 2, 0)], VIEW.right.color, v3(1, 0, 0)));
    drawing(V.right, (u, w) => v3(0.01, w - H / 2, -(u + m)), v3(1, 0, 0), right);
    const L = label('우측면도', VIEW.right.color);
    L.rotation.y = Math.PI / 2; L.position.set(0.012, -H / 2 - m / 2, -td / 2); right.add(L);
  }
  // 나머지 상자 테두리(희미하게)
  const bx = fw / 2, by = fh / 2, bz = td / 2;
  const C = [[-bx, -by, -bz], [bx, -by, -bz], [bx, by, -bz], [-bx, by, -bz], [-bx, -by, bz], [bx, -by, bz], [bx, by, bz], [-bx, by, bz]];
  const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(E.flatMap(([a, b]) => [...C[a], ...C[b]]), 3));
  const wmat = new THREE.LineDashedMaterial({ color: 0xa3adbf, dashSize: 0.16, gapSize: 0.11, transparent: true });
  const wire = new THREE.LineSegments(wg, wmat);
  wire.computeLineDistances();
  grp.add(wire);

  const Rf = 0.5 * Math.hypot(fw, fh, td) + 0.2;
  const Ru = Math.max(fw + td, fh + td) / 2 + 0.7;
  viewer.frameR = Rf;
  viewer.updateFrustum();
  return {
    set(a) {
      top.rotation.x = a * Math.PI / 2;
      right.rotation.y = -a * Math.PI / 2;
      wmat.opacity = 1 - a;
      viewer.setObjectOpacity(1 - 0.85 * a);
      viewer.setTarget(a * td / 2, a * td / 2, 0);
      viewer.frameR = Rf + (Ru - Rf) * a;
      viewer.updateFrustum();
      viewer.requestRender();
    },
  };
}
