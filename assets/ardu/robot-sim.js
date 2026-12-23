/* 기술 실습실 · 라인 트레이서 로봇 (길판, 바퀴 움직임, 바닥 센서, 그림)
   좌표는 길판 기준 960×600. 로봇 자리(x, y)는 두 바퀴 사이 가운데, a는 앞을 보는 방향(라디안). */
export const W = 960, H = 600;
const S = 2;                 // 길판 그림 배율(센서가 읽는 그림)
export const LINE = 18;      // 검은 선 굵기(길판 단위 1 = 1mm로 봐요)
export const BOT = {
  wb: 60,                    // 두 바퀴 사이
  sx: 44, sy: 13,            // 센서: 바퀴 축에서 앞으로 44, 가운데에서 양옆으로 13
  maxV: 220,                 // 속도 255일 때 바퀴 속도(길판 단위/초)
  dead: 25,                  // 이보다 약하면 모터가 못 돌아요
  tau: 0.1                   // 바퀴 속도가 따라오는 데 걸리는 시간
};

/* ---------- 길 ---------- */
function sample(cmds, step = 3) {
  const pts = [];
  let cx = 0, cy = 0;
  const push = (x, y) => pts.push({ x, y });
  for (const c of cmds) {
    if (c[0] === 'M') { cx = c[1]; cy = c[2]; push(cx, cy); }
    else if (c[0] === 'L') {
      const [, x, y] = c, n = Math.max(1, Math.ceil(Math.hypot(x - cx, y - cy) / step));
      for (let i = 1; i <= n; i++) push(cx + (x - cx) * i / n, cy + (y - cy) * i / n);
      cx = x; cy = y;
    } else if (c[0] === 'C') {
      const [, x1, y1, x2, y2, x, y] = c;
      const n = Math.max(4, Math.ceil((Math.hypot(x1 - cx, y1 - cy) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x - x2, y - y2)) / step));
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        push(u * u * u * cx + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x, u * u * u * cy + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y);
      }
      cx = x; cy = y;
    } else if (c[0] === 'A') {
      const [, ox, oy, r, a0, a1] = c, n = Math.max(4, Math.ceil(Math.abs(a1 - a0) * r / step));
      for (let i = 1; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; push(ox + r * Math.cos(a), oy + r * Math.sin(a)); }
      cx = ox + r * Math.cos(a1); cy = oy + r * Math.sin(a1);
    }
  }
  return pts;
}
const PI = Math.PI;
const OVAL = [['M', 480, 450], ['L', 300, 450], ['A', 300, 300, 150, PI / 2, PI * 1.5], ['L', 660, 150], ['A', 660, 300, 150, -PI / 2, PI / 2], ['L', 480, 450]];
// 굽은 길, 머리핀, 직각 코너(너무 빠르면 여기서 선을 놓쳐요)
const CURVY = [['M', 70, 520], ['L', 250, 520], ['A', 250, 440, 80, PI / 2, 0], ['L', 330, 300], ['A', 390, 300, 60, PI, PI * 1.5],
  ['L', 520, 240], ['A', 520, 280, 40, -PI / 2, PI / 2], ['L', 480, 320], ['A', 480, 370, 50, -PI / 2, -PI], ['L', 430, 430],
  ['A', 480, 430, 50, PI, PI / 2], ['L', 725, 480], ['L', 725, 200], ['A', 805, 200, 80, PI, PI * 1.5], ['L', 870, 120]];
function eightPts() {
  const pts = [], a = 380, n = 720;
  for (let i = 0; i <= n; i++) {
    const t = i / n * PI * 2, d = 1 + Math.sin(t) ** 2;
    pts.push({ x: 480 + a * Math.cos(t) / d, y: 300 + a * Math.sin(t) * Math.cos(t) / d });
  }
  return pts;
}

export const MAPS = {
  go: { name: '빈 바닥', start: { x: 150, y: 300, a: 0 }, goal: { x0: 560, x1: 680, y0: 235, y1: 365 } },
  stop: { name: '정지선', start: { x: 140, y: 300, a: 0 }, band: { x0: 600, w: 30, y0: 170, y1: 430 } },
  oval: { name: '타원', start: { x: 480, y: 450, a: PI }, cmds: OVAL, closed: true },
  curvy: { name: '구불구불', start: { x: 70, y: 520, a: 0 }, cmds: CURVY, finish: true },
  stopbar: { name: '정지선 타원', start: { x: 480, y: 450, a: PI }, cmds: OVAL, closed: true, bar: { x: 480, y: 150, w: 22, h: 72 } },
  eight: { name: '8자', start: { x: 860, y: 300, a: PI / 2 }, eight: true, closed: true }
};

/* 길판 하나: 보이는 그림이자 센서가 읽는 그림 */
const SPOT = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]];
export function makeWorld(key, opt = {}) {
  const map = MAPS[key];
  const cv = document.createElement('canvas');
  cv.width = W * S; cv.height = H * S;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.scale(S, S);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  // 연한 모눈(40마다). 센서는 흰색으로 읽어요
  g.strokeStyle = '#edf0f4'; g.lineWidth = 1; g.beginPath();
  for (let x = 40; x < W; x += 40) { g.moveTo(x, 0); g.lineTo(x, H); }
  for (let y = 40; y < H; y += 40) { g.moveTo(0, y); g.lineTo(W, y); }
  g.stroke();
  const label = (t, x, y) => { g.fillStyle = '#9aa3b2'; g.font = '700 15px Pretendard, sans-serif'; g.textAlign = 'center'; g.fillText(t, x, y); };
  const greenBox = (x0, y0, x1, y1) => {
    g.fillStyle = 'rgba(34,197,94,.16)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = '#4ade80'; g.lineWidth = 2; g.setLineDash([8, 6]); g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.setLineDash([]);
  };

  const pts = map.cmds ? sample(map.cmds) : map.eight ? eightPts() : null;
  if (map.goal) { const b = map.goal; greenBox(b.x0, b.y0, b.x1, b.y1); label('도착', (b.x0 + b.x1) / 2, b.y0 - 10); }
  let finish = null;
  if (map.finish && pts) {
    const p = pts[pts.length - 1];
    finish = { x: p.x, y: p.y, r: 50 };
    greenBox(p.x - 50, p.y - 50, p.x + 50, p.y + 50); label('도착', p.x, p.y - 58);
  }
  if (pts) {
    g.strokeStyle = '#16181c'; g.lineWidth = LINE; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    if (map.closed) g.closePath();
    g.stroke();
  }
  let band = null;
  if (map.band) {
    const x0 = opt.bandX ?? map.band.x0;
    band = { x0, x1: x0 + map.band.w, y0: map.band.y0, y1: map.band.y1 };
    g.fillStyle = '#16181c'; g.fillRect(band.x0, band.y0, map.band.w, band.y1 - band.y0);
  }
  if (map.bar) { const b = map.bar; g.fillStyle = '#16181c'; g.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h); }
  // 출발 자리
  const s = map.start;
  g.save(); g.translate(s.x, s.y); g.rotate(s.a);
  g.strokeStyle = '#c3cad5'; g.lineWidth = 2; g.setLineDash([6, 5]); g.strokeRect(-34, -40, 92, 80); g.setLineDash([]);
  g.restore();
  label('출발', s.x - Math.cos(s.a) * 10 + (Math.abs(Math.sin(s.a)) > .5 ? 70 : 0), s.y + (Math.abs(Math.sin(s.a)) > .5 ? 5 : 62));

  const d = g.getImageData(0, 0, cv.width, cv.height).data, pw = W * S;
  function dark(x, y) {
    let sum = 0;
    for (const [dx, dy] of SPOT) {
      const px = Math.round((x + dx) * S), py = Math.round((y + dy) * S);
      if (px < 0 || py < 0 || px >= pw || py >= H * S) continue;
      const i = (py * pw + px) * 4;
      sum += 1 - (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    }
    return sum / SPOT.length;
  }
  // 길을 따라 몇 % 지점인지(검사용)
  let len = [0];
  if (pts) for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const at = f => {          // f: 0~1(넘으면 한 바퀴 돌아 다시)
    if (!pts) return null;
    let k = f - Math.floor(f);
    if (k === 0 && f > 0) k = 1;
    const L = len[len.length - 1] * k;
    let i = len.findIndex(v => v >= L); if (i < 0) i = pts.length - 1;
    return pts[i];
  };
  function lineDist(x, y) {
    if (!pts) return 0;
    let m = Infinity;
    for (let i = 0; i < pts.length; i += 2) { const q = pts[i], v = (q.x - x) ** 2 + (q.y - y) ** 2; if (v < m) m = v; }
    return Math.sqrt(m);
  }
  return { key, map, canvas: cv, pts, band, finish, dark, at, lineDist };
}

/* ---------- 로봇 ---------- */
export function newBot(start) { return { x: start.x, y: start.y, a: start.a, vL: 0, vR: 0, dL: 0, dR: 0 }; }
export function step(b, tL, tR, h) {
  const k = Math.min(1, h / BOT.tau);
  b.vL += (tL - b.vL) * k; b.vR += (tR - b.vR) * k;
  const v = (b.vL + b.vR) / 2;
  b.a += (b.vL - b.vR) / BOT.wb * h;
  b.x += v * Math.cos(b.a) * h; b.y += v * Math.sin(b.a) * h;
  b.dL += b.vL * h; b.dR += b.vR * h;
}
// 모터 하나: 속도 0~255, 앞(1)/뒤(-1) → 바퀴 속도
export function wheelSpeed(pwm, dir) { return dir * Math.max(0, pwm - BOT.dead) / (255 - BOT.dead) * BOT.maxV; }
export function sensorPos(b, i) {
  const s = i ? BOT.sy : -BOT.sy, c = Math.cos(b.a), n = Math.sin(b.a);
  return { x: b.x + BOT.sx * c - s * n, y: b.y + BOT.sx * n + s * c };
}
// 바닥 센서: 아날로그 값(흰 바닥 약 60, 검은 선 약 940)과 디지털 값(검은색 1)
export function readSensor(world, b, i) {
  const p = sensorPos(b, i);
  const a = Math.round(Math.min(1023, Math.max(0, 60 + world.dark(p.x, p.y) * 880 + (Math.random() - .5) * 12)));
  return { a, d: a > 512 ? 1 : 0, x: p.x, y: p.y };
}

/* ---------- 그림 ---------- */
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
export function drawBot(g, b, look = {}) {
  g.save(); g.translate(b.x, b.y); g.rotate(b.a);
  // 바퀴(굴러간 만큼 무늬가 움직여요)
  [[-1, b.dL], [1, b.dR]].forEach(([side, dist]) => {
    const y = side * 33;
    rr(g, -16, y - 6, 32, 12, 3); g.fillStyle = '#23262b'; g.fill();
    g.save(); g.beginPath(); g.rect(-16, y - 6, 32, 12); g.clip();
    g.strokeStyle = '#4a4f58'; g.lineWidth = 2;
    const off = ((dist % 8) + 8) % 8;
    for (let x = -24 + off; x < 20; x += 8) { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x, y + 6); g.stroke(); }
    g.restore();
  });
  // 몸체
  rr(g, -28, -26, 80, 52, 9); g.fillStyle = '#2b5fa8'; g.fill(); g.strokeStyle = '#1d4682'; g.lineWidth = 1.5; g.stroke();
  g.beginPath(); g.arc(-20, 0, 5, 0, PI * 2); g.fillStyle = '#c3cad5'; g.fill();
  // 아두이노 보드
  rr(g, -18, -17, 42, 34, 3); g.fillStyle = '#177f8d'; g.fill();
  g.fillStyle = '#0f5560'; g.fillRect(-14, -15, 30, 4); g.fillRect(-14, 11, 30, 4);
  g.fillStyle = '#1f2328'; g.fillRect(-4, -6, 18, 12);
  g.beginPath(); g.arc(18, -10, 2.6, 0, PI * 2); g.fillStyle = look.led13 ? '#ffd43b' : '#5e5221'; g.fill();
  // 센서 막대(센서를 단 자리에 따라 옮겨져요)
  const bx = BOT.sx, hy = Math.max(24, BOT.sy + 11);
  g.fillStyle = '#1f2328';
  if (bx - 8 > 46) { rr(g, 44, -6, bx - 50, 12, 3); g.fill(); }
  rr(g, bx - 8, -hy, 14, hy * 2, 3); g.fill();
  [-1, 1].forEach((side, i) => {
    const y = side * BOT.sy;
    g.beginPath(); g.arc(bx, y, 4.2, 0, PI * 2); g.fillStyle = '#d0d5dc'; g.fill();
    g.beginPath(); g.arc(bx, y, 2, 0, PI * 2); g.fillStyle = '#4b5563'; g.fill();
    const on = look.sens && look.sens[i];
    g.beginPath(); g.arc(bx - 5.5, y + side * 7.5, 2.4, 0, PI * 2);
    g.fillStyle = on ? '#ff3b30' : '#5b1d1d'; g.fill();
    if (on) { g.beginPath(); g.arc(bx - 5.5, y + side * 7.5, 5, 0, PI * 2); g.fillStyle = 'rgba(255,59,48,.3)'; g.fill(); }
  });
  g.restore();
}
