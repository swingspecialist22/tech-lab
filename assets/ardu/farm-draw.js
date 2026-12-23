/* 기술 실습실 · 스마트팜 그림 (하늘, 온실, 상추, 장치, 그래프) */
import { env, sunAt, WEATHER } from './farm-sim.js';

export const FW = 800, FH = 450;
const PI = Math.PI;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function mix(a, b, t) {
  const A = hex(a), B = hex(b), k = Math.min(1, Math.max(0, t));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
const roofY = x => { const s = (x - 110) / 580; return 235 - 350 * s * (1 - s); };
const STARS = Array.from({ length: 40 }, (_, i) => [(i * 197) % 800, 12 + (i * 71) % 190]);

function cloud(g, x, y, s, col) {
  g.fillStyle = col; g.beginPath();
  [[0, 0, 26], [28, -10, 30], [58, 0, 24], [30, 8, 26]].forEach(([dx, dy, r]) => { g.moveTo(x + dx * s + r * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, 0, PI * 2); });
  g.fill();
}

function lettuce(g, x, y, f) {
  const s = 15 + 50 * Math.pow(Math.min(1, f.g / 400), .7);
  const droop = f.dead ? 1 : f.m < 30 ? Math.min(1, (30 - f.m) / 12) : 0;
  const hp = f.dead ? 0 : f.hp / 100;
  const outer = f.dead ? '#8b6b3e' : mix('#b59a3c', '#3f9f45', hp), inner = f.dead ? '#a3845a' : mix('#d6c463', '#86d47e', hp);
  [[outer, 1, 1.2], [inner, .62, .7]].forEach(([col, k, sp0]) => {
    const n = 9, sp = sp0 + droop * .5, L = s * k * (1 - droop * .25);
    for (let i = 0; i < n; i++) {
      const a = -PI / 2 + (i / (n - 1) - .5) * 2 * sp;
      g.save(); g.translate(x, y); g.rotate(a);
      g.beginPath(); g.ellipse(L * .5, 0, L * .55, L * .27 * (1 - droop * .3), 0, 0, PI * 2);
      g.fillStyle = col; g.fill();
      g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 1; g.stroke();
      g.restore();
    }
  });
}

let fanAng = 0, last = 0;
export function drawFarm(g, f, o = {}) {
  const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
  // day: 하늘 밝기(5~7시 동틀 녘, 17~19시 해 질 녘에 서서히 바뀌어요)
  const e = env(f), h = e.h, raw = sunAt(h), cloudy = e.w.cloud < 1;
  const day = Math.min(1, Math.max(0, (h - 5) / 2)) * Math.min(1, Math.max(0, (19 - h) / 2));
  // 하늘
  const sk = g.createLinearGradient(0, 0, 0, 390);
  sk.addColorStop(0, mix('#0c1630', cloudy ? '#8fa3b8' : '#5fb2f0', day));
  sk.addColorStop(1, mix('#26345a', cloudy ? '#cdd6e0' : '#cfeaff', day));
  g.fillStyle = sk; g.fillRect(0, 0, FW, 390);
  if (day < .6) { g.fillStyle = `rgba(255,255,255,${(.6 - day) * 1.2})`; STARS.forEach(([x, y]) => g.fillRect(x, y, 2, 2)); }
  if (raw > 0) {
    const x = 60 + (h - 6) / 12 * 680, y = 230 - raw * 185;
    g.globalAlpha = cloudy ? .45 : 1;
    const gl = g.createRadialGradient(x, y, 10, x, y, 60); gl.addColorStop(0, 'rgba(255,236,150,.8)'); gl.addColorStop(1, 'rgba(255,236,150,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, 60, 0, PI * 2); g.fill();
    g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(x, y, 22, 0, PI * 2); g.fill();
    g.globalAlpha = 1;
  } else {
    const k = (h >= 18 ? h - 18 : h + 6) / 12, x = 60 + k * 680, y = 230 - Math.sin(PI * k) * 165;
    g.fillStyle = '#f1f5f9'; g.beginPath(); g.arc(x, y, 16, 0, PI * 2); g.fill();
    g.fillStyle = mix('#0c1630', '#26345a', .3); g.beginPath(); g.arc(x + 7, y - 4, 14, 0, PI * 2); g.fill();
  }
  if (cloudy) {
    const col = mix('#4b5567', e.w.rain ? '#9aa4b2' : '#e9edf2', day);
    for (let i = 0; i < 5; i++) cloud(g, ((i * 230 + now / 1000 * 14) % 1100) - 150, 46 + (i % 3) * 36, 1 + (i % 2) * .3, col);
  }
  if (e.w.rain) {
    g.strokeStyle = 'rgba(170,195,230,.55)'; g.lineWidth = 1.5; g.beginPath();
    for (let i = 0; i < 60; i++) { const x = (i * 53) % 800, y = ((i * 97 + now / 3) % 400); g.moveTo(x, y); g.lineTo(x - 4, y + 12); }
    g.stroke();
  }
  // 땅
  g.fillStyle = mix('#24331f', '#7cb35a', day); g.fillRect(0, 385, FW, 10);
  g.fillStyle = mix('#33281d', '#9a7552', day); g.fillRect(0, 395, FW, FH - 395);
  // 온실
  g.beginPath(); g.moveTo(110, 390); g.lineTo(110, 235); g.quadraticCurveTo(400, 60, 690, 235); g.lineTo(690, 390); g.closePath();
  g.fillStyle = `rgba(235,246,255,${.2 + .22 * day})`; g.fill();
  g.lineWidth = 3; g.strokeStyle = '#7f95ad'; g.stroke();
  g.lineWidth = 1.5; g.strokeStyle = 'rgba(127,149,173,.55)';
  [255, 400, 545].forEach(x => { g.beginPath(); g.moveTo(x, roofY(x)); g.lineTo(x, 390); g.stroke(); });
  g.beginPath(); g.moveTo(110, 235); g.lineTo(690, 235); g.stroke();
  // 식물 조명(빛이 아래로 퍼져요)
  const ly = 196;
  if (f.led > 0) {
    const gr = g.createLinearGradient(0, ly, 0, 352);
    gr.addColorStop(0, `rgba(244,114,182,${.5 * f.led})`); gr.addColorStop(1, `rgba(244,114,182,${.1 * f.led})`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(262, ly + 8); g.lineTo(538, ly + 8); g.lineTo(628, 352); g.lineTo(172, 352); g.closePath(); g.fill();
  }
  g.strokeStyle = '#64748b'; g.lineWidth = 1.5;
  [290, 510].forEach(x => { g.beginPath(); g.moveTo(x, roofY(x)); g.lineTo(x, ly); g.stroke(); });
  rr(g, 260, ly, 280, 9, 4); g.fillStyle = f.led > 0 ? '#f9a8d4' : '#475569'; g.fill();
  // 화단과 흙(젖을수록 진해요)
  rr(g, 165, 348, 470, 40, 6); g.fillStyle = '#6b4c34'; g.fill();
  rr(g, 172, 351, 456, 15, 4); g.fillStyle = mix('#c29a68', '#3d2818', f.m / 100); g.fill();
  [270, 400, 530].forEach(x => lettuce(g, x, 354, f));
  // 물통·펌프·물 호스
  rr(g, 118, 334, 36, 52, 5); g.fillStyle = '#bfdbfe'; g.fill(); g.strokeStyle = '#60a5fa'; g.lineWidth = 1.5; g.stroke();
  rr(g, 122, 352, 28, 30, 3); g.fillStyle = '#60a5fa'; g.fill();
  rr(g, 124, 318, 26, 16, 4); g.fillStyle = f.pump ? '#2563eb' : '#64748b'; g.fill();
  g.strokeStyle = '#64748b'; g.lineWidth = 4; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(150, 324); g.lineTo(162, 324); g.lineTo(162, 340); g.lineTo(628, 340); g.stroke();
  if (f.pump) {
    g.fillStyle = '#3b82f6';
    for (let x = 200; x <= 600; x += 40) { const y = 343 + ((now / 7 + x * 3) % 10); g.beginPath(); g.arc(x, y, 2.4, 0, PI * 2); g.fill(); }
  }
  // 환풍기
  if (f.fan) fanAng += dt * 14;
  const fx = 668, fy = 290;
  g.beginPath(); g.arc(fx, fy, 21, 0, PI * 2); g.fillStyle = '#e2e8f0'; g.fill(); g.strokeStyle = '#64748b'; g.lineWidth = 2; g.stroke();
  g.fillStyle = f.fan ? '#0d9488' : '#94a3b8';
  for (let i = 0; i < 3; i++) { g.save(); g.translate(fx, fy); g.rotate(fanAng + i * PI * 2 / 3); g.beginPath(); g.ellipse(9, 0, 9, 4.5, 0, 0, PI * 2); g.fill(); g.restore(); }
  g.beginPath(); g.arc(fx, fy, 3.5, 0, PI * 2); g.fillStyle = '#334155'; g.fill();
  if (f.fan) {
    g.strokeStyle = 'rgba(13,148,136,.55)'; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const x = 700 + ((now / 12 + i * 18) % 50), y = fy - 12 + i * 12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 4, x + 16, y); g.stroke(); }
  }
  // 센서: 흙 물기, 온도, 빛(지붕 위)
  g.fillStyle = '#94a3b8'; g.fillRect(585, 344, 3, 20); g.fillRect(594, 344, 3, 20);
  rr(g, 581, 333, 20, 12, 3); g.fillStyle = '#16a34a'; g.fill();
  rr(g, 132, 256, 16, 22, 4); g.fillStyle = '#f97316'; g.fill();
  g.beginPath(); g.arc(140, 272, 4, 0, PI * 2); g.fillStyle = '#fff7ed'; g.fill();
  g.beginPath(); g.arc(400, 145, 8, PI, 0); g.fillStyle = '#facc15'; g.fill(); g.fillStyle = '#475569'; g.fillRect(392, 145, 16, 4);
  // 이름표
  const lab = (t, x, y) => { g.font = '700 13px Pretendard, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(t, x, y); g.fillStyle = '#1f2937'; g.fillText(t, x, y); };
  const p = o.pins;
  lab(p ? '펌프 7' : '물 펌프', 137, 312); lab(p ? '환풍기 8' : '환풍기', fx, 328); lab(p ? '조명 9' : '식물 조명', 400, 226);
  lab(p ? '흙 A0' : '흙 물기', 591, 326); lab(p ? '온도 A1' : '온도', 140, 249); lab(p ? '빛 A2' : '빛', 400, 130);
}

/* 그래프: 흙 물기(파랑), 온도(빨강, 0~50°C), 햇빛(노랑), 아래 띠는 장치가 켜진 때 */
export function drawChart(g, w, hgt, f, span) {
  g.clearRect(0, 0, w, hgt);
  const H = f.hist, top = 6, bot = hgt - 20, ph = bot - top;
  const t1 = Math.max(6 + span, f.t), t0 = t1 - span, X = t => (t - t0) / span * w, Y = v => bot - v / 100 * ph;
  // 밤(18시~6시) 그늘과 날짜 금
  for (let d = Math.floor(t0 / 24) * 24; d < t1 + 24; d += 24) {
    g.fillStyle = 'rgba(30,41,59,.07)'; g.fillRect(X(d - 6), top, X(d + 6) - X(d - 6), ph);
    if (span <= 96) { g.fillStyle = '#9aa3b2'; g.font = '600 11px Pretendard, sans-serif'; g.textAlign = 'left'; const k = Math.floor((d + 6 - 6) / 24) + 1; if (X(d + 6) > 0 && X(d + 6) < w - 30) g.fillText(k + '일째', X(d + 6) + 3, top + 11); }
  }
  // 알맞은 흙 물기(40~80%)
  g.fillStyle = 'rgba(37,99,235,.07)'; g.fillRect(0, Y(80), w, Y(40) - Y(80));
  const vis = H.filter(p => p.t >= t0);
  if (vis.length > 1) {
    g.beginPath(); g.moveTo(X(vis[0].t), bot);
    vis.forEach(p => g.lineTo(X(p.t), Y(p.sun)));
    g.lineTo(X(vis[vis.length - 1].t), bot); g.closePath(); g.fillStyle = 'rgba(250,204,21,.28)'; g.fill();
    const line = (fn, col) => { g.beginPath(); vis.forEach((p, i) => (i ? g.lineTo(X(p.t), Y(fn(p))) : g.moveTo(X(p.t), Y(fn(p))))); g.strokeStyle = col; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); };
    line(p => p.m, '#2563eb');
    line(p => Math.min(100, Math.max(0, p.T * 2)), '#ef4444');
    // 장치 띠
    [['p', '#3b82f6'], ['f', '#0d9488'], ['l', '#ec4899']].forEach(([k, col], r) => {
      g.fillStyle = col; const y = bot + 3 + r * 5;
      vis.forEach((p, i) => { if (p[k] > 0) { const x = X(p.t), nx = i + 1 < vis.length ? X(vis[i + 1].t) : x + 2; g.fillRect(x, y, Math.max(1, nx - x), 4); } });
    });
  }
}

export function weatherIcons(days) { return [...days].map(c => (WEATHER[c] || WEATHER.S).icon); }
