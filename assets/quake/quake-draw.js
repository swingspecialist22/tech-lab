/* 기술 실습실 · 지진에 견디는 건물 › 그림
   Scene: 건물 하나(방 안 물건, 전등, 먼지, 무너지는 움직임까지)
   drawModels: 흔들림 판 위의 모형 건물 셋
   흔들림은 눈에 보이게 EX배로 크게 그린다. */
import { HS, ISO_GAP, DT, TIP, newBuilding, step, floorMeter, worst } from './quake-sim.js';

export const W = 960, H = 600, EX = 10;
const GY = 496;
const FONT = 'Pretendard, "Malgun Gothic", sans-serif';
const DC = ['#16a34a', '#eab308', '#ea580c', '#dc2626'];
const DT_SHORT = ['멀쩡', '금이 감', '크게 부서짐', '무너짐'];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = t => t * t * (3 - 2 * t);
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function rnd(s) { let a = s * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }

/* ---------- 배경 ---------- */
const sky = (() => {
  let c = null;
  return () => {
    if (c) return c;
    c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
    const g = c.getContext('2d'); g.scale(2, 2);
    const s = g.createLinearGradient(0, 0, 0, GY); s.addColorStop(0, '#cfe4fb'); s.addColorStop(1, '#f7fafd');
    g.fillStyle = s; g.fillRect(0, 0, W, H);
    const r = rnd(4);
    g.fillStyle = '#dbe6f3';
    for (let x = -10; x < W; x += 34 + r() * 30) { const h = 50 + r() * 130; g.fillRect(x, GY - h, 30 + r() * 26, h); }
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const [x, y, k] of [[130, 80, 1], [800, 120, 1.25], [640, 50, .7]]) {
      g.beginPath(); g.ellipse(x, y, 46 * k, 15 * k, 0, 0, 7); g.ellipse(x - 20 * k, y - 10 * k, 20 * k, 16 * k, 0, 0, 7); g.ellipse(x + 10 * k, y - 15 * k, 26 * k, 20 * k, 0, 0, 7); g.fill();
    }
    return c;
  };
})();
function soil(g, dx, pit) {
  g.save(); g.translate(dx, 0);
  g.fillStyle = '#b08a63'; g.fillRect(-200, GY, W + 400, H - GY + 10);
  g.fillStyle = '#9b7650'; g.fillRect(-200, GY + 46, W + 400, H);
  g.fillStyle = '#87643f'; g.fillRect(-200, GY + 80, W + 400, H);
  const r = rnd(9);
  g.fillStyle = 'rgba(70,45,20,.28)';
  for (let i = 0; i < 120; i++) { g.beginPath(); g.ellipse(-190 + r() * (W + 380), GY + 16 + r() * 88, 2 + r() * 5, 1.5 + r() * 2.5, 0, 0, 7); g.fill(); }
  g.fillStyle = '#6fae5a'; g.fillRect(-200, GY - 3, W + 400, 9);
  if (pit) {
    g.fillStyle = '#3b4657'; g.fillRect(pit.x1, GY - 4, pit.x2 - pit.x1, 40);
    g.fillStyle = '#aab4c2'; g.fillRect(pit.x1 - 9, GY - 6, 9, 50); g.fillRect(pit.x2, GY - 6, 9, 50); g.fillRect(pit.x1 - 9, GY + 34, pit.x2 - pit.x1 + 18, 12);
  }
  g.restore();
}
function tree(g, x, lean, k) {
  g.save(); g.translate(x, GY - 2); g.transform(1, 0, -lean, 1, 0, 0); g.scale(k, k);
  g.fillStyle = '#8a5a35'; g.fillRect(-4, -34, 8, 34);
  g.fillStyle = '#4f9a53'; for (const [a, b, r] of [[0, -58, 26], [-16, -42, 18], [16, -42, 18]]) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(-8, -66, 11, 0, 7); g.fill();
  g.restore();
}

/* ---------- 방 안 물건(m 단위로 그림, 바닥 가운데가 0,0) ---------- */
const ITEM = {
  shelf: { w: .95, h: 1.95, d(g) {
    g.fillStyle = '#8b5e3c'; g.fillRect(-.475, -1.95, .95, 1.95);
    g.fillStyle = '#f3e6d3'; for (let i = 0; i < 3; i++) g.fillRect(-.4, -1.86 + i * .62, .8, .52);
    const c = ['#e76f51', '#2a9d8f', '#457b9d', '#e9c46a', '#9b5de5'];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { g.fillStyle = c[(i * 2 + j) % 5]; g.fillRect(-.37 + j * .15, -1.76 + i * .62, .11, .42); }
  } },
  cabinet: { w: .95, h: 1.9, d(g) {
    g.fillStyle = '#e2e8f0'; g.fillRect(-.475, -1.9, .95, 1.9); g.strokeStyle = '#94a3b8'; g.lineWidth = .05; g.strokeRect(-.475, -1.9, .95, 1.9);
    g.fillStyle = '#bfdbfe'; g.fillRect(-.39, -1.8, .36, .95); g.fillRect(.03, -1.8, .36, .95);
    g.fillStyle = '#f97316'; g.fillRect(-.33, -1.12, .12, .22); g.fillStyle = '#22c55e'; g.fillRect(-.17, -1.15, .1, .25); g.fillStyle = '#3b82f6'; g.fillRect(.1, -1.12, .14, .22);
  } },
  plant: { w: .5, h: 1.2, d(g) {
    g.fillStyle = '#c2703d'; g.beginPath(); g.moveTo(-.25, -.42); g.lineTo(.25, -.42); g.lineTo(.18, 0); g.lineTo(-.18, 0); g.fill();
    g.fillStyle = '#3f9b57'; for (const [x, y, a] of [[0, -.85, 0], [-.18, -.72, -.6], [.18, -.72, .6]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, .14, .38, 0, 0, 7); g.fill(); g.restore(); }
  } },
  iv: { w: .5, h: 1.9, d(g) {
    g.strokeStyle = '#64748b'; g.lineWidth = .07; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -1.9); g.moveTo(-.25, -.03); g.lineTo(.25, -.03); g.moveTo(-.22, -1.86); g.lineTo(.22, -1.86); g.stroke();
    g.fillStyle = '#93c5fd'; rr(g, .08, -1.8, .26, .46, .06); g.fill(); g.fillStyle = '#fca5a5'; rr(g, -.34, -1.8, .26, .46, .06); g.fill();
  } },
  bed: { w: 2, h: .8, d(g) {
    g.fillStyle = '#94a3b8'; g.fillRect(-1, -.3, 2, .12); g.fillRect(-.95, -.3, .1, .3); g.fillRect(.85, -.3, .1, .3); g.fillRect(-1, -.95, .1, .7);
    g.fillStyle = '#fff'; g.fillRect(-.9, -.52, 1.9, .24); g.fillStyle = '#7dd3fc'; g.fillRect(-.35, -.56, 1.35, .26); g.fillStyle = '#e2e8f0'; g.fillRect(-.88, -.66, .45, .16);
  } },
  sofa: { w: 1.9, h: .9, d(g) {
    g.fillStyle = '#d98c6a'; rr(g, -.95, -.9, 1.9, .6, .12); g.fill(); g.fillStyle = '#c47654'; rr(g, -1, -.52, 2, .42, .1); g.fill(); g.fillStyle = '#6b4a35'; g.fillRect(-.9, -.1, .12, .1); g.fillRect(.78, -.1, .12, .1);
  } }
};
const CAR = g => {
  g.fillStyle = '#3b82f6'; rr(g, -2, -1, 4, .72, .2); g.fill(); g.beginPath(); g.moveTo(-1.3, -.95); g.lineTo(-.85, -1.5); g.lineTo(.75, -1.5); g.lineTo(1.3, -.95); g.fill();
  g.fillStyle = '#dbeafe'; g.beginPath(); g.moveTo(-1.05, -.98); g.lineTo(-.75, -1.38); g.lineTo(-.05, -1.38); g.lineTo(-.05, -.98); g.fill(); g.beginPath(); g.moveTo(.08, -.98); g.lineTo(.08, -1.38); g.lineTo(.66, -1.38); g.lineTo(1.02, -.98); g.fill();
  g.fillStyle = '#1f2937'; for (const x of [-1.15, 1.15]) { g.beginPath(); g.arc(x, -.32, .32, 0, 7); g.fill(); } g.fillStyle = '#cbd5e1'; for (const x of [-1.15, 1.15]) { g.beginPath(); g.arc(x, -.32, .14, 0, 7); g.fill(); }
};

/* ---------- 건물 하나 ---------- */
export function layout(n) {
  const hs = Math.min(84, 420 / n), pxm = hs / HS, bw = (n <= 6 ? 12 : n <= 14 ? 18 : 16) * pxm;
  return { n, hs, pxm, bw, cx: W / 2, x0: W / 2 - bw / 2 };
}
export function cellAt(L, x, y) {
  const i = Math.floor((GY - y) / L.hs), k = Math.floor((x - L.x0) / (L.bw / 2));
  return i >= 0 && i < L.n && k >= 0 && k < 2 ? { i, k } : null;
}
export class Scene {
  /* design: 계산용 설계, look: { use:'home'|'hospital', sign, open1:1층이 빈 건물 } */
  constructor(design, look) {
    this.d = design; this.look = look; this.L = layout(design.n);
    this.b = newBuilding(design); this.m = floorMeter(this.b);
    this.xg = 0; this.ag = 0; this.fall = 0; this.dust = []; this.t = 0;
    const n = design.n, hos = look.use === 'hospital';
    this.items = [];
    for (let i = 0; i < n; i++) {
      if (i === 0 && look.open1) continue;
      this.items.push({ i, k: 0, kind: hos ? (i % 2 ? 'iv' : 'cabinet') : (i % 2 ? 'plant' : 'shelf'), thr: TIP[0], x: .2, rot: 0, dir: 0 });
      this.items.push({ i, k: 1, kind: hos ? (i % 2 ? 'cabinet' : 'iv') : (i % 2 ? 'shelf' : 'plant'), thr: TIP[1], x: .8, rot: 0, dir: 0 });
    }
    this.th = new Float64Array(n); this.om = new Float64Array(n);
  }
  get tipped() { return this.items.filter(o => o.dir).length; }
  /* 계산 한 걸음 */
  step(ag, xg) {
    const b = this.b;
    this.ag = ag; this.xg = xg;
    step(b, ag); this.m.tick(ag);
    if (!b.down) {
      for (const o of this.items) if (!o.dir && Math.abs(this.m.now[o.i]) > o.thr) o.dir = this.m.now[o.i] > 0 ? -1 : 1;
      for (let i = 0; i < b.n; i++) { // 천장에 매단 전등
        const a = b.a[i + 1] + ag;
        this.om[i] += (-(9.8 * Math.sin(this.th[i]) + a * Math.cos(this.th[i])) / .9 - .5 * this.om[i]) * DT; this.th[i] += this.om[i] * DT;
      }
    }
  }
  /* 화면 움직임(넘어지기, 무너지기, 먼지) */
  anim(dt) {
    this.t += dt;
    for (const o of this.items) if (o.dir && o.rot < 1) o.rot = Math.min(1, o.rot + dt * (1.2 + o.rot * 5));
    const b = this.b;
    if (b.down && this.fall < 1) {
      if (!this.fall) {
        const y = GY - (b.down - .5) * this.L.hs;
        for (let i = 0; i < 46; i++) this.dust.push({ x: this.L.cx + (Math.random() - .5) * this.L.bw * 1.1, y: y + (Math.random() - .3) * this.L.hs, r: 8 + Math.random() * 16, vx: (Math.random() - .5) * 220, vy: -10 - Math.random() * 40, a: 1, t0: Math.random() * .35 });
        for (const o of this.items) if (!o.dir) o.dir = Math.random() < .5 ? -1 : 1;
      }
      this.fv = (this.fv || 0) + dt * 5.5; this.fall = Math.min(1, this.fall + this.fv * dt + .001);
    }
    for (const p of this.dust) { if ((p.t0 -= dt) > 0) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2 * dt; p.r += 26 * dt; p.a -= dt * .55; }
    this.dust = this.dust.filter(p => p.a > 0);
  }
  X(i) { return this.L.cx + (this.xg + this.b.u[i]) * this.L.pxm * EX; }

  /* o: { edit: 고칠 수 있는 칸(k)마다 이름, hover: {i,k}, tag: 피해 이름표 보이기 } */
  draw(g, o = {}) {
    const { b, L, d } = this, { n, hs, pxm, bw } = L, hw = bw / 2, gx = this.xg * pxm * EX;
    g.drawImage(sky(), 0, 0, W, H);
    const lean = clamp(this.ag * .02, -.2, .2);
    tree(g, 82 + gx, lean, .95); tree(g, 176 + gx, lean, .7); tree(g, 884 + gx, lean, 1.05); tree(g, 800 + gx, lean, .66);
    const gap = ISO_GAP * pxm * EX + 6;
    soil(g, gx, d.iso ? { x1: L.cx - hw - gap, x2: L.cx + hw + gap } : null);
    if (d.iso) this.pads(g, gx);
    else { g.fillStyle = '#8b97a8'; g.fillRect(L.cx - hw - 8 + gx, GY, bw + 16, 14); for (const q of [-hw, 0, hw]) g.fillRect(L.cx + q - 7 + gx, GY + 12, 14, 34); }

    const dn = b.down, f = this.fall * this.fall;
    let y = GY;
    const Y = [GY];
    for (let i = 1; i <= n; i++) { y -= hs * (i === dn ? 1 - .82 * f : 1); Y.push(y); }
    for (let i = 1; i <= n; i++) {
      if (i === dn + 1 && dn) { // 무너진 층 위는 통째로 기운다
        g.save(); g.translate(this.X(dn), Y[dn]); g.rotate((b.dir || 1) * .055 * f); g.translate(-this.X(dn), -Y[dn]);
      }
      this.storey(g, i, Y, o);
    }
    this.roof(g, this.X(n), Y[n]);
    if (dn && dn < n) g.restore();
    for (const p of this.dust) if (p.t0 <= 0) { g.fillStyle = `rgba(150,135,118,${(p.a * .5).toFixed(3)})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    if (o.tag) this.tags(g, Y);
    for (let i = 0; i < n; i += n > 12 ? 5 : 1) if (i + 1 !== dn) this.floorNo(g, i, Y);
  }
  floorNo(g, i, Y) {
    g.font = `700 ${clamp(this.L.hs * .42, 15, 20)}px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#64748b';
    g.fillText(i + 1 + '층', this.L.cx - this.L.bw / 2 - 26 + Math.min(0, this.X(i) - this.L.cx), (Y[i] + Y[i + 1]) / 2);
  }
  pads(g, gx) {
    const { L, b } = this, hw = L.bw / 2, x0 = this.X(0);
    for (const q of [-hw + 12, 0, hw - 12]) {
      const w = clamp(L.hs * .5, 20, 34), a = L.cx + gx + q, c = x0 + q;
      for (let j = 0; j < 6; j++) {
        const t1 = j / 6, t2 = (j + 1) / 6, xa = a + (c - a) * t1, xb = a + (c - a) * t2, y1 = GY + 34 - 22 * t1, y2 = GY + 34 - 22 * t2;
        g.fillStyle = j % 2 ? '#e2e8f0' : '#111827';
        g.beginPath(); g.moveTo(xa - w / 2, y1); g.lineTo(xa + w / 2, y1); g.lineTo(xb + w / 2, y2); g.lineTo(xb - w / 2, y2); g.fill();
      }
    }
    g.fillStyle = '#7c899b'; g.fillRect(x0 - hw - 8, GY, L.bw + 16, 12);
    if (b.hit) { g.fillStyle = '#dc2626'; g.font = `800 21px ${FONT}`; g.textAlign = 'center'; g.fillText('쿵! 받침이 끝까지 밀렸어요', L.cx, GY + 72); }
  }
  storey(g, i, Y, o) {
    const { b, L, d, look } = this, { hs, pxm, bw } = L, hw = bw / 2;
    const xb = this.X(i - 1), xt = this.X(i), yb = Y[i - 1], yt = Y[i], h = yb - yt, dmg = b.dmg[i], s = i - 1;
    const open = look.open1 && i === 1, wall = !open && d.wall && d.wall[s] > 0;
    const edge = (off, up) => up ? g.bezierCurveTo(xb + off, yb - h * .5, xt + off, yt + h * .5, xt + off, yt) : g.bezierCurveTo(xt + off, yt + h * .5, xb + off, yb - h * .5, xb + off, yb);
    const path = () => { g.beginPath(); g.moveTo(xb - hw, yb); edge(-hw, 1); g.lineTo(xt + hw, yt); edge(hw, 0); g.closePath(); };
    g.save();
    path();
    if (!open) { g.fillStyle = wall ? '#d9a27f' : look.use === 'hospital' ? '#e9f3f6' : ['#fbf1dd', '#f4ecdf'][i % 2]; g.fill(); }
    g.clip();
    // 창문과 벽: 층이 찌그러지는 대로 같이 기운다
    g.save();
    g.transform(1, 0, -(xt - xb) / hs, h / hs, xb, yb);
    if (wall) { g.strokeStyle = 'rgba(150,90,60,.35)'; g.lineWidth = 1; g.beginPath(); for (let q = 7; q < hs; q += 9) { g.moveTo(-hw, -q); g.lineTo(hw, -q); } g.stroke(); }
    if (!open) for (const c of [-hw / 2, hw / 2]) {
      const ww = hw * .36, wh = hs * .42;
      g.fillStyle = '#fff'; g.fillRect(c - ww / 2 - 2, -hs * .8 - 2, ww + 4, wh + 4);
      g.fillStyle = dmg >= 2 ? '#9fb3c6' : '#bfe0fa'; g.fillRect(c - ww / 2, -hs * .8, ww, wh);
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(c, -hs * .8); g.lineTo(c, -hs * .8 + wh); g.stroke();
      if (dmg >= 2) { g.strokeStyle = 'rgba(30,41,59,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(c - ww * .4, -hs * .75); g.lineTo(c, -hs * .6); g.lineTo(c + ww * .3, -hs * .78); g.moveTo(c, -hs * .6); g.lineTo(c - ww * .1, -hs * .42); g.stroke(); }
    }
    if (dmg) this.cracks(g, i, hs, hw, dmg);
    g.restore();
    // 전등과 물건: 바닥·천장에 붙어 있고 찌그러지지는 않는다
    if (hs >= 50 && !open && !b.down) for (const c of [-hw / 2, hw / 2]) {
      g.save(); g.translate(xt + c, yt); g.rotate(-this.th[s]); g.strokeStyle = '#64748b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, hs * .17); g.stroke();
      g.fillStyle = '#f59e0b'; g.beginPath(); g.moveTo(-hs * .08, hs * .24); g.lineTo(hs * .08, hs * .24); g.lineTo(hs * .035, hs * .16); g.lineTo(-hs * .035, hs * .16); g.fill(); g.restore();
    }
    if (open) { g.save(); g.translate(xb - hw / 2, yb); g.scale(pxm, pxm); CAR(g); g.restore(); }
    if (hs >= 30) {
      if (!open) for (const c of [0, 1]) { g.save(); g.translate(xb - hw + (c + .5) * hw, yb); g.scale(pxm, pxm); ITEM[look.use === 'hospital' ? 'bed' : (i + c) % 2 ? 'sofa' : 'bed'].d(g); g.restore(); }
      for (const it of this.items) if (it.i === s) {
        const I = ITEM[it.kind], a = it.dir * ease(it.rot) * Math.PI / 2;
        g.save(); g.translate(xb - hw + (it.k + it.x) * hw, yb); g.scale(pxm, pxm);
        if (it.dir) { g.translate(it.dir * I.w / 2, 0); g.rotate(a); g.translate(-it.dir * I.w / 2, 0); }
        I.d(g); g.restore();
      }
    }
    g.restore();
    // 가새(X), 댐퍼
    const sl = Math.max(3, hs * .09);
    for (const k of this.braceBays(s)) this.brace(g, xb - hw + k * hw, xt - hw + k * hw, yb, yt + sl, hw, hs);
    if (d.damper && d.damper[s]) for (const k of look.split ? [1] : [0, 1]) this.damper(g, xb - hw + k * hw, xt - hw + k * hw, yb, yt + sl, hw, hs);
    // 기둥
    const cw = Math.max(4, hs * .1);
    for (const off of [-hw, 0, hw]) {
      g.lineCap = 'butt'; g.lineWidth = cw + 2; g.strokeStyle = '#475569'; g.beginPath(); g.moveTo(xb + off, yb); edge(off, 1); g.stroke();
      g.lineWidth = cw; g.strokeStyle = dmg >= 2 ? '#c98d6b' : '#aab6c6'; g.beginPath(); g.moveTo(xb + off, yb); edge(off, 1); g.stroke();
      if (dmg >= 2) { g.fillStyle = '#7f1d1d'; for (const [px, py] of [[xb + off, yb - cw * .8], [xt + off, yt + cw * 1.2]]) { g.beginPath(); g.ellipse(px, py, cw * .42, cw * .55, 0, 0, 7); g.fill(); } }
    }
    // 바닥판
    g.fillStyle = '#d5dce5'; g.strokeStyle = '#64748b'; g.lineWidth = 1;
    rr(g, xt - hw - cw * .9, yt - 1, bw + cw * 1.8, sl, 2); g.fill(); g.stroke();
    // 고칠 수 있는 칸
    if (o.edit) for (const k of [0, 1]) if (o.edit[k]) {
      const on = k === 0 || o.edit[0] === o.edit[1] ? (this.d.cells ? this.d.cells[s * 2 + k] : d.brace && d.brace[s]) : d.damper && d.damper[s];
      const hov = o.hover && o.hover.i === s && o.hover.k === k;
      const x = L.x0 + k * hw + cw * .5 + 3, yy = yt + sl + 2, w = hw - cw - 6, hh = h - sl - 4;
      if (hov || !on) {
        g.fillStyle = hov ? 'rgba(52,87,213,.24)' : 'rgba(255,255,255,.46)'; rr(g, x, yy, w, hh, 5); g.fill();
        g.setLineDash([5, 4]); g.lineWidth = hov ? 2 : 1.2; g.strokeStyle = hov ? '#3457d5' : 'rgba(52,87,213,.5)'; g.stroke(); g.setLineDash([]);
      }
      if (!on || hov) {
        g.fillStyle = '#2746b5'; g.font = `800 ${clamp(hs * .42, 16, 22)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText((on ? '빼기' : '+ ' + o.edit[k]), x + w / 2, yy + hh / 2 + 1);
      }
    }
  }
  braceBays(s) {
    const d = this.d;
    if (d.cells) return [0, 1].filter(k => d.cells[s * 2 + k]);
    const c = (d.brace && d.brace[s]) || 0;
    return c > 1 ? [0, 1] : c ? [0] : [];
  }
  brace(g, a, c, yb, yt, w, hs) {
    const t = Math.max(3, hs * .075);
    g.lineCap = 'round';
    for (const [lw, col] of [[t + 2, '#7c2d12'], [t, '#f0642f']]) {
      g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.moveTo(a + 6, yb - 3); g.lineTo(c + w - 6, yt + 3); g.moveTo(a + w - 6, yb - 3); g.lineTo(c + 6, yt + 3); g.stroke();
    }
    g.fillStyle = '#7c2d12'; g.beginPath(); g.arc((a + c + w) / 2, (yb + yt) / 2, t * .9, 0, 7); g.fill();
  }
  damper(g, a, c, yb, yt, w, hs) {
    const x1 = a + 6, y1 = yb - 3, x2 = c + w - 6, y2 = yt + 3, len = Math.hypot(x2 - x1, y2 - y1), rest = Math.hypot(w - 12, yb - yt - 6), t = Math.max(6, hs * .17);
    g.save(); g.translate(x1, y1); g.rotate(Math.atan2(y2 - y1, x2 - x1)); g.lineCap = 'round';
    g.lineWidth = Math.max(3, hs * .06); g.strokeStyle = '#64748b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(len, 0); g.stroke();
    g.fillStyle = '#0d9488'; g.strokeStyle = '#115e59'; g.lineWidth = 1.5; rr(g, rest * .3, -t / 2, rest * .3, t, 3); g.fill(); g.stroke();
    g.fillStyle = '#99f6e4'; const p = clamp(rest * .45 + (len - rest) * 2.2, rest * .33, rest * .56); g.fillRect(p, -t / 2 + 2, Math.max(3, t * .22), t - 4);
    g.restore();
  }
  cracks(g, i, hs, hw, dmg) {
    const r = rnd(i * 31 + 5), N = dmg >= 2 ? 7 : 3;
    g.lineWidth = dmg >= 2 ? 2 : 1.4; g.strokeStyle = dmg >= 2 ? 'rgba(60,20,10,.8)' : 'rgba(70,40,30,.65)';
    for (let c = 0; c < N; c++) {
      let x = (r() * 2 - 1) * hw * .92, y = -hs * (.1 + r() * .35); const dir = r() < .5 ? -1 : 1;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 4; j++) { x += dir * hs * (.05 + r() * .12); y -= hs * (.06 + r() * .12); g.lineTo(x, y); }
      g.stroke();
    }
    if (dmg >= 2) { g.fillStyle = 'rgba(180,60,30,.14)'; g.fillRect(-hw, -hs, hw * 2, hs); }
  }
  roof(g, x, y) {
    const { hs, bw } = this.L, hw = bw / 2, t = Math.max(3, hs * .12);
    g.fillStyle = '#aab6c6'; g.fillRect(x - hw - 4, y - t - 1, 6, t + 2); g.fillRect(x + hw - 2, y - t - 1, 6, t + 2);
    if (this.look.sign) {
      const fs = clamp(hs * .42, 18, 24); g.font = `800 ${fs}px ${FONT}`; const w = g.measureText(this.look.sign).width + 22;
      g.fillStyle = '#475569'; g.fillRect(x - w / 4, y - 8, 3, 8); g.fillRect(x + w / 4, y - 8, 3, 8);
      g.fillStyle = this.look.use === 'hospital' ? '#0f766e' : '#334155'; rr(g, x - w / 2, y - fs - 18, w, fs + 11, 5); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(this.look.sign, x, y - fs / 2 - 11.5);
    }
  }
  tags(g, Y) {
    const { b, L } = this, w = b.down || worst(b);
    for (let i = 1; i <= b.n; i++) {
      const x = L.cx + L.bw / 2 + 34, y = (Y[i - 1] + Y[i]) / 2, c = DC[b.dmg[i]];
      if (i === w && b.dmg[i]) {
        const s = `${i}층 ${DT_SHORT[b.dmg[i]]}`; g.font = `800 21px ${FONT}`; const tw = g.measureText(s).width;
        g.fillStyle = c; g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x + 3, y - 9); g.lineTo(x + 3, y + 9); g.fill(); rr(g, x, y - 19, tw + 24, 38, 10); g.fill();
        g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, x + 12, y + 1);
      } else if (b.dmg[i]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    }
  }
}

/* ---------- 모형 건물 셋과 흔들림 판 ---------- */
export const MODELS = [{ n: 3, c: '#e76f51' }, { n: 8, c: '#2a9d8f' }, { n: 15, c: '#4361ee' }];
const AMP = 6;
export function drawModels(g, st) {
  g.drawImage(sky(), 0, 0, W, H);
  const gx = Math.sin(st.ph) * AMP * st.on;
  g.fillStyle = '#e8edf4'; g.fillRect(0, GY + 44, W, H); g.fillStyle = '#cdd6e2'; g.fillRect(0, GY + 44, W, 4);
  // 레일과 바퀴, 모터
  g.fillStyle = '#64748b'; g.fillRect(60, GY + 36, W - 120, 8);
  for (const x of [120, 340, 620, 840]) { g.fillStyle = '#334155'; g.beginPath(); g.arc(x + gx, GY + 28, 9, 0, 7); g.fill(); g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(x + gx, GY + 28, 3.5, 0, 7); g.fill(); }
  g.fillStyle = '#475569'; rr(g, 78 + gx, GY, W - 156, 20, 5); g.fill(); g.fillStyle = '#94a3b8'; g.fillRect(82 + gx, GY + 2, W - 164, 4);
  const mx = 40, my = GY + 10;
  g.strokeStyle = '#94a3b8'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx + Math.sin(st.ph) * 12, my - Math.cos(st.ph) * 12); g.lineTo(82 + gx, GY + 10); g.stroke();
  g.fillStyle = '#334155'; g.beginPath(); g.arc(mx, my, 23, 0, 7); g.fill(); g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(mx + Math.sin(st.ph) * 12, my - Math.cos(st.ph) * 12, 6, 0, 7); g.fill();
  MODELS.forEach((m, j) => {
    const cx = [215, 490, 775][j], b = st.b[j], hs = 25.5, hw = 44, X = i => cx + gx + b.u[i] * AMP;
    for (let i = 1; i <= m.n; i++) {
      const xb = X(i - 1), xt = X(i), yb = GY - (i - 1) * hs, yt = yb - hs;
      g.strokeStyle = '#475569'; g.lineWidth = 3; g.lineCap = 'butt';
      for (const q of [-hw + 5, hw - 5]) { g.beginPath(); g.moveTo(xb + q, yb); g.bezierCurveTo(xb + q, yb - hs * .5, xt + q, yt + hs * .5, xt + q, yt); g.stroke(); }
      g.fillStyle = m.c; rr(g, xt - hw, yt - 1, hw * 2, 9, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(xt - hw + 3, yt, hw * 2 - 6, 2.5);
    }
    const top = GY - m.n * hs, x = X(m.n), v = st.mul[j], hit = v >= st.goal;
    if (st.on > .5) {
      const s = '×' + v.toFixed(1); g.font = `800 ${hit ? 30 : 23}px ${FONT}`; const w = g.measureText(s).width + 20;
      g.fillStyle = hit ? '#dc2626' : 'rgba(30,41,59,.78)'; rr(g, x - w / 2, top - 52, w, 40, 10); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, top - 31);
    }
    g.fillStyle = st.found[j] ? '#15803d' : '#334155'; g.font = `800 24px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.n + '층' + (st.found[j] ? ' ✓' : ''), cx, GY + 72);
  });
}
/* 땅이 1만큼 오갈 때(T초에 한 번) 모형 셋을 한 걸음 움직인다 */
export function newModels() { return MODELS.map(m => newBuilding({ n: m.n, linear: true, zeta: .07 })); }
export function stepModels(bs, ph, T, on) { const w = 2 * Math.PI / T, ag = -on * w * w * Math.sin(ph); for (const b of bs) step(b, ag); }
