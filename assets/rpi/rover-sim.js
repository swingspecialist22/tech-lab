/* 기술 실습실 · AI 자율주행 로봇의 바닥판 (벽, 도착 칸, 표지판, 초음파 센서, 로봇 그림)
   좌표는 바닥판 기준 960×600(1 = 1mm). 로봇 자리(x, y)는 두 바퀴 사이 가운데, a는 앞을 보는 방향(라디안).
   바퀴 움직임은 라인 트레이서와 같은 계산(robot-sim.js의 step)을 써요. */
export const W = 960, H = 600;
export const R = 46;            // 부딪힘을 따지는 로봇 크기(바퀴 축 가운데에서)
export const FRONT = 52;        // 바퀴 축에서 로봇 앞(초음파 센서)까지
const PI = Math.PI;

// 벽은 네모 {x, y, w, h}. 표지판은 벽 면의 한 점과 그 면이 보는 쪽(nx, ny)
export const WORLDS = {
  open: {
    name: '빈 바닥', start: { x: 150, y: 470, a: 0 }, walls: [],
    goal: { x0: 510, y0: 90, x1: 690, y1: 250 }
  },
  wall: {
    name: '벽 앞', start: { x: 140, y: 300, a: 0 }, walls: [{ x: 700, y: 130, w: 34, h: 340 }], movable: true
  },
  course: {
    name: '표지판 길', start: { x: 120, y: 470, a: 0 },
    walls: [{ x: 600, y: 330, w: 30, h: 270 }, { x: 630, y: 330, w: 330, h: 30 }],
    goal: { x0: 640, y0: 100, x1: 860, y1: 300 },
    signs: [
      { x: 600, y: 470, nx: -1, ny: 0, name: '왼쪽', text: '← 왼쪽' },
      { x: 400, y: 0, nx: 0, ny: 1, name: '오른쪽', text: '오른쪽 →' },
      { x: 960, y: 200, nx: -1, ny: 0, name: '도착', text: '도착', goal: true }
    ]
  }
};

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }

/* 바닥판 하나: 움직이지 않는 그림은 미리 그려 둬요 */
export function makeField(key, opt = {}) {
  const def = WORLDS[key];
  const walls = def.walls.map(w => ({ ...w }));
  if (def.movable && opt.wallX != null) walls[0].x = opt.wallX;
  const signs = (def.signs || []).map(s => ({ ...s }));
  const S = 2, cv = document.createElement('canvas');
  cv.width = W * S; cv.height = H * S;
  const g = cv.getContext('2d');
  g.scale(S, S);
  g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#eceee8'; g.lineWidth = 1; g.beginPath();
  for (let x = 40; x < W; x += 40) { g.moveTo(x, 0); g.lineTo(x, H); }
  for (let y = 40; y < H; y += 40) { g.moveTo(0, y); g.lineTo(W, y); }
  g.stroke();
  const label = (t, x, y, c = '#9aa3b2') => { g.fillStyle = c; g.font = '700 15px Pretendard, sans-serif'; g.textAlign = 'center'; g.fillText(t, x, y); };
  // 도착 칸
  if (def.goal) {
    const b = def.goal;
    g.fillStyle = 'rgba(34,197,94,.14)'; g.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    g.strokeStyle = '#4ade80'; g.lineWidth = 2; g.setLineDash([8, 6]); g.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); g.setLineDash([]);
    label('도착 칸', (b.x0 + b.x1) / 2, b.y1 - 12, '#22a35a');
  }
  // 벽 앞 미션: 멈출 곳(벽에서 4~25cm)
  if (key === 'wall') {
    const w = walls[0], x0 = w.x - 250, x1 = w.x - 40;
    g.fillStyle = 'rgba(34,197,94,.12)'; g.fillRect(x0, w.y, x1 - x0, w.h);
    g.strokeStyle = '#86d9a6'; g.lineWidth = 1.5; g.setLineDash([6, 5]);
    g.beginPath(); g.moveTo(w.x - 150, w.y); g.lineTo(w.x - 150, w.y + w.h); g.stroke(); g.setLineDash([]);
    label('로봇 앞이 여기쯤 오면 멈춰요', (x0 + x1) / 2, w.y - 12, '#22a35a');
    label('15cm', w.x - 150, w.y + w.h + 20, '#22a35a');
  }
  // 벽
  walls.forEach(w => {
    g.fillStyle = '#5b6474'; g.fillRect(w.x, w.y, w.w, w.h);
    g.save(); g.beginPath(); g.rect(w.x, w.y, w.w, w.h); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 6;
    for (let k = -w.h; k < w.w + w.h; k += 16) { g.beginPath(); g.moveTo(w.x + k, w.y); g.lineTo(w.x + k - w.h, w.y + w.h); g.stroke(); }
    g.restore();
  });
  // 바깥 벽(가장자리)
  g.strokeStyle = '#5b6474'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8);
  // 표지판
  signs.forEach(s => {
    const w = s.goal ? 64 : 86, h = 30, cx = s.x + s.nx * (w / 2 + 8), cy = s.y + s.ny * (h / 2 + 8);
    rr(g, cx - w / 2, cy - h / 2, w, h, 7);
    g.fillStyle = s.goal ? '#22c55e' : '#facc15'; g.fill();
    g.strokeStyle = '#1f2937'; g.lineWidth = 2; g.stroke();
    g.fillStyle = s.goal ? '#fff' : '#1f2937'; g.font = '800 16px Pretendard, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s.text, cx, cy + 1); g.textBaseline = 'alphabetic';
    s.cx = cx; s.cy = cy;
  });
  // 출발 자리
  const s = def.start;
  g.save(); g.translate(s.x, s.y); g.rotate(s.a);
  g.strokeStyle = '#c3cad5'; g.lineWidth = 2; g.setLineDash([6, 5]); g.strokeRect(-38, -44, 98, 88); g.setLineDash([]);
  g.restore();
  label('출발', s.x + 10, s.y + 66);

  // 바깥 벽까지 넣은 부딪힘·초음파용 벽
  const solid = [...walls, { x: -200, y: -200, w: W + 400, h: 200 }, { x: -200, y: H, w: W + 400, h: 200 },
    { x: -200, y: 0, w: 200, h: H }, { x: W, y: 0, w: 200, h: H }];
  return { key, def, walls, solid, signs, goal: def.goal || null, canvas: cv };
}

/* 로봇이 벽에 닿는지 */
export function blocked(f, x, y) {
  for (const w of f.solid) {
    const qx = Math.max(w.x, Math.min(x, w.x + w.w)), qy = Math.max(w.y, Math.min(y, w.y + w.h));
    if ((qx - x) ** 2 + (qy - y) ** 2 < R * R) return true;
  }
  return false;
}

/* 초음파 센서: 로봇 앞에서 앞으로 소리를 쏴 가장 가까운 벽까지(mm). 소리는 조금 퍼져서 세 갈래로 재요 */
function rayRect(ox, oy, dx, dy, w) {
  let t0 = -Infinity, t1 = Infinity;
  for (const [o, d, lo, hi] of [[ox, dx, w.x, w.x + w.w], [oy, dy, w.y, w.y + w.h]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return Infinity; continue; }
    let a = (lo - o) / d, b = (hi - o) / d;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return Infinity;
  }
  return t1 < 0 ? Infinity : Math.max(0, t0);
}
export function frontPoint(b) { return { x: b.x + FRONT * Math.cos(b.a), y: b.y + FRONT * Math.sin(b.a) }; }
export function sonar(f, b) {
  const p = frontPoint(b);
  let best = Infinity, tc = Infinity;       // tc: 가운데 줄이 닿는 곳(그림용)
  for (const da of [-0.13, 0, 0.13]) {
    const dx = Math.cos(b.a + da), dy = Math.sin(b.a + da);
    for (const w of f.solid) {
      const t = rayRect(p.x, p.y, dx, dy, w);
      if (t < best) best = t;
      if (da === 0 && t < tc) tc = t;
    }
  }
  tc = Math.min(tc, 4000);
  return { mm: best, from: p, hit: { x: p.x + Math.cos(b.a) * tc, y: p.y + Math.sin(b.a) * tc } };
}

/* 로봇 카메라로 보이는 표지판(앞쪽 ±28°, 38cm 안) */
export const VIEW = { deg: 28, mm: 380 };
export function signAhead(f, b) {
  const p = frontPoint(b);
  let best = null, bd = VIEW.mm;
  for (const s of f.signs) {
    const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy);
    if (d > bd) continue;
    // 표지판 면이 로봇 쪽을 봐야 읽을 수 있어요
    if (dx * s.nx + dy * s.ny > 0) continue;
    let da = Math.atan2(dy, dx) - b.a;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) > VIEW.deg * PI / 180) continue;
    bd = d; best = s;
  }
  return best;
}

/* ---------- 로봇 그림 ---------- */
export function drawRover(g, b, look = {}) {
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
  rr(g, -28, -26, 80, 52, 9); g.fillStyle = '#3b4556'; g.fill(); g.strokeStyle = '#272f3b'; g.lineWidth = 1.5; g.stroke();
  // 아두이노(뒤)
  rr(g, -24, -18, 28, 36, 3); g.fillStyle = '#177f8d'; g.fill();
  g.fillStyle = '#0f5560'; g.fillRect(-21, -16, 22, 3); g.fillRect(-21, 13, 22, 3);
  g.fillStyle = '#1f2328'; g.fillRect(-14, -5, 12, 10);
  g.beginPath(); g.arc(-18, -9, 2.2, 0, PI * 2); g.fillStyle = look.rxA ? '#ffd43b' : '#5e5221'; g.fill();
  g.beginPath(); g.arc(-18, 9, 2.2, 0, PI * 2); g.fillStyle = look.txA ? '#ffd43b' : '#5e5221'; g.fill();
  // 라즈베리파이(가운데)
  rr(g, 8, -17, 24, 34, 3); g.fillStyle = '#2e9e5b'; g.fill();
  g.fillStyle = '#c5a46a'; g.fillRect(10, -15, 2, 30);
  g.fillStyle = '#d9dde3'; g.fillRect(17, -7, 9, 14);
  g.beginPath(); g.arc(28, 12, 2.6, 0, PI * 2); g.fillStyle = '#e11d48'; g.fill();
  // 두 보드를 잇는 USB 선
  g.strokeStyle = look.link ? '#60a5fa' : '#9aa3b2'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(4, -2); g.bezierCurveTo(6, -2, 6, 2, 8, 2); g.stroke();
  // 카메라
  rr(g, 34, -6, 7, 12, 2); g.fillStyle = '#111827'; g.fill();
  g.beginPath(); g.arc(40, 0, 2.4, 0, PI * 2); g.fillStyle = look.cam ? '#60a5fa' : '#475569'; g.fill();
  // 초음파 센서(앞)
  rr(g, 43, -17, 9, 34, 2); g.fillStyle = '#1d4ed8'; g.fill();
  [-8, 8].forEach(y => {
    g.beginPath(); g.arc(50, y, 5.2, 0, PI * 2); g.fillStyle = '#d0d5dc'; g.fill();
    g.beginPath(); g.arc(50, y, 2.4, 0, PI * 2); g.fillStyle = '#4b5563'; g.fill();
  });
  g.restore();
}
