/* 기술 실습실 · 재료 › 재료 공방 (그림 1: 재료 질감, 작업대, ① 조각 시험, ② 물건에 재료 끼우기)
   좌표는 700×504. 재료마다 색과 무늬를 정해 두고 모든 그림에서 똑같이 쓴다: 나무=결, 금속=은빛, 플라스틱=파랑 */
export const W = 700, H = 504, TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const FONT = 'Pretendard, "Malgun Gothic", sans-serif', INK = '#33413f';
let MIN = 0; // 안내 창에 작게 그릴 때의 가장 작은 글씨(0이면 화면에서 12.5px)
export const tiny = (n, f) => { MIN = n; try { return f(); } finally { MIN = 0; } };
export const zz = (g, z, min = 12.5) => Math.max(z, MIN || min * Math.min(2, Math.max(1, devicePixelRatio || 1)) / g.getTransform().a);
export function begin(g, w, h, a = '#f4f6ef', b = '#e4ece6') {
  const s = Math.min(w / W, h / H); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.setLineDash([]);
  const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, a); c.addColorStop(1, b); g.fillStyle = c; g.fillRect(0, 0, w, h);
  g.setTransform(s, 0, 0, s, (w - W * s) / 2, (h - H * s) / 2); g.lineCap = 'round'; g.lineJoin = 'round';
}
export function tx(g, t, x, y, z = 20, c = INK, o = {}) {
  z = zz(g, z, o.min); g.font = `${o.w || 700} ${z}px ${FONT}`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle';
  if (o.halo) { g.lineWidth = z * .24; g.strokeStyle = o.halo; g.strokeText(t, x, y); } g.fillStyle = c; g.fillText(t, x, y); return z;
}
export function pill(g, t, x, y, bg = INK, z = 20, c = '#fff', free = 0) { z = zz(g, z); g.font = `700 ${z}px ${FONT}`; const w = g.measureText(t).width + z * 1.3, h = z * 1.8; if (!free) x = clamp(x, w / 2 + 6, W - w / 2 - 6); g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y + 1); }
export const P2 = f => { const p = new Path2D(); f(p); return p; }, box = (x, y, w, h, r = 6) => P2(p => p.roundRect(x, y, w, h, r)), poly = a => P2(p => { a.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); });
export const line = (g, a, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); a.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
export const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
export const fill = (g, p, c, s, w = 2.5) => { g.fillStyle = c; g.fill(p); if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(p); } };

/* ---------- 재료 질감 ---------- */
function grain(g, x, y, w, h, base, ink, wave) {
  g.fillStyle = base; g.fillRect(x - 40, y - 40, w + 80, h + 80); g.strokeStyle = ink; g.lineWidth = clamp(Math.min(w, h) * .035, 1.2, 2.6);
  const v = h > w * 1.2, L = v ? h : w, D = v ? w : h, n = Math.max(3, Math.round(D / 9));
  for (let i = 0; i <= n; i++) { g.beginPath(); for (let q = 0; q <= 14; q++) { const a = q / 14 * L, b = (i + .3) / n * D + Math.sin(q * .8 + i * .55) * Math.min(4.5, D * wave); if (q) g.lineTo(v ? x + b : x + a, v ? y + a : y + b); else g.moveTo(v ? x + b : x + a, v ? y + a : y + b); } g.stroke(); }
}
function shine(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x - 40, y - 40, w + 80, h + 80); g.fillStyle = 'rgba(255,255,255,.38)'; if (h > w * 1.2) g.fillRect(x + w * .16, y, w * .2, h); else g.fillRect(x, y + h * .16, w, h * .2); }
const SKIN = {
  wood: (g, ...b) => grain(g, ...b, '#e2b67f', 'rgba(150,95,40,.42)', .035), sheet: (g, ...b) => grain(g, ...b, '#cf9a63', 'rgba(110,64,24,.5)', .012),
  metal(g, x, y, w, h) { const v = h > w * 1.2, c = v ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h); [[0, '#eef2f5'], [.3, '#c2cbd3'], [.5, '#a3afba'], [.72, '#c9d1d8'], [1, '#97a3ae']].forEach(a => c.addColorStop(...a)); g.fillStyle = c; g.fillRect(x - 40, y - 40, w + 80, h + 80); g.fillStyle = 'rgba(255,255,255,.5)'; if (v) g.fillRect(x + w * .14, y, w * .1, h); else g.fillRect(x, y + h * .14, w, h * .1); },
  plastic: (g, ...b) => shine(g, ...b, '#4a8fe7'), red: (g, ...b) => shine(g, ...b, '#d9534f'), gray: (g, ...b) => shine(g, ...b, '#b9b4a6'),
  clear: (g, ...b) => shine(g, ...b, 'rgba(120,196,240,.42)'),
  none(g, x, y, w, h) { g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - 40, y - 40, w + 80, h + 80); },
  carbon(g, x, y, w, h) { g.fillStyle = '#33383d'; g.fillRect(x - 40, y - 40, w + 80, h + 80); g.fillStyle = '#4b5259'; for (let i = -2; i < h / 7 + 2; i++) for (let j = -2; j < w / 7 + 2; j++) if ((i + j) % 2) g.fillRect(x + j * 7, y + i * 7, 6, 3.4); },
  cera: (g, ...b) => shine(g, ...b, '#f3efe6'), bio: (g, ...b) => shine(g, ...b, '#a9cf7c'),
  aramid(g, x, y, w, h) { g.fillStyle = '#e8c33f'; g.fillRect(x - 40, y - 40, w + 80, h + 80); g.strokeStyle = 'rgba(140,100,10,.4)'; g.lineWidth = 1.4; for (let i = -h; i < w + h; i += 8) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i + h, y + h); g.moveTo(x + i + h, y); g.lineTo(x + i, y + h); g.stroke(); } }
};
SKIN.silver = SKIN.metal; SKIN.sma = SKIN.metal; SKIN.cfrp = SKIN.carbon;
const EDGE = { wood: '#9a6530', sheet: '#7d4c20', metal: '#66737e', silver: '#66737e', plastic: '#255fae', red: '#9c2f2c', gray: '#7f7a6c', clear: '#4d94bd', none: '#a8a294', carbon: '#16191c', cfrp: '#16191c', cera: '#a79f8c', bio: '#5f8c33', aramid: '#94700f', sma: '#66737e' };
export function skin(g, p, k, b, w = 2.5) { k = k || 'none'; g.save(); g.clip(p); SKIN[k](g, ...b); g.restore(); g.strokeStyle = EDGE[k]; g.lineWidth = w; if (k === 'none') g.setLineDash([9, 7]); g.stroke(p); g.setLineDash([]); }
export const swatch = k => { const c = document.createElement('canvas'); c.width = c.height = 56; const g = c.getContext('2d'); g.lineJoin = 'round'; skin(g, box(4, 4, 48, 48, 12), k, [4, 4, 48, 48], 3); return c.toDataURL(); };
/* 막대 조각: b만큼 가운데가 처진다 */
export function bar(g, cx, y, w, h, k, b = 0) {
  const x0 = cx - w / 2, x1 = cx + w / 2, dx = 13, dy = -11, B = [x0, y + dy, w + dx, h - dy + b + 4];
  const top = P2(p => { p.moveTo(x0, y); p.quadraticCurveTo(cx, y + b * 2, x1, y); p.lineTo(x1 + dx, y + dy); p.quadraticCurveTo(cx + dx, y + dy + b * 2, x0 + dx, y + dy); p.closePath(); });
  const front = P2(p => { p.moveTo(x0, y); p.quadraticCurveTo(cx, y + b * 2, x1, y); p.lineTo(x1, y + h); p.quadraticCurveTo(cx, y + h + b * 2, x0, y + h); p.closePath(); });
  const side = poly([[x1, y], [x1 + dx, y + dy], [x1 + dx, y + dy + h], [x1, y + h]]);
  skin(g, top, k, B, 2); g.fillStyle = 'rgba(255,255,255,.32)'; g.fill(top); skin(g, side, k, B, 2); g.fillStyle = 'rgba(0,0,0,.16)'; g.fill(side); skin(g, front, k, [x0, y, w, h + b], 2);
}
export const smoke = (g, x, y, t, n = 5, c = '90,90,90') => { for (let i = 0; i < n; i++) { const q = (t * .7 + i / n) % 1; dot(g, x + Math.sin(q * 6 + i * 2) * 12 + (i - n / 2) * 7, y - q * 90, 8 + q * 18, `rgba(${c},${.4 * (1 - q)})`); } };
export const flame = (g, x, y, h, t) => { for (const [c, k] of [['#f97316', 1], ['#fbbf24', .62], ['#fff3b0', .3]]) { const q = h * k * (1 + .1 * Math.sin(t * 17 + x)), w = h * .3 * k; fill(g, P2(p => { p.moveTo(x - w, y); p.quadraticCurveTo(x - w * 1.3, y - q * .45, x + Math.sin(t * 11 + x) * 3, y - q); p.quadraticCurveTo(x + w * 1.3, y - q * .45, x + w, y); p.quadraticCurveTo(x, y + w * .5, x - w, y); }), c); } };
export const star = (g, x, y, r, c = '#facc15') => fill(g, P2(p => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - Math.PI / 2, q = i % 2 ? r * .36 : r; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); }), c);

/* ---------- 사람(발이 x, y) ---------- */
export function kid(g, x, y, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); const has = k => o.wear && o.wear[k], line2 = 2.4;
  for (const q of [-1, 1]) {
    fill(g, box(q * 17 - 13, -84, 26, 76, 8), '#4a5f7a', '#2f4058', line2);
    if (has('slip')) { fill(g, box(q * 19 - 17, -14, 34, 13, 6), '#f6d3b0', '#c99770', 2); fill(g, box(q * 19 - 18, -6, 36, 7, 3), '#e76f51', '#a8432a', 2); fill(g, box(q * 19 - 12, -17, 22, 10, 5), '#e76f51', '#a8432a', 2); }
    else { fill(g, box(q * 19 - 18, -16, 36, 17, 8), '#fdfdfb', '#7b8794', 2); }
  }
  const sh = o.shake ? Math.sin(o.t * 38) * 2 : 0; g.translate(sh, 0);
  const A = o.arms || [[-54, -88], [54, -88]];
  for (const i of [0, 1]) { const q = i ? 1 : -1, [ax, ay] = A[i]; line(g, [[q * 34, -136], [(q * 34 + ax) / 2 + q * 5, (-136 + ay) / 2], [ax, ay]], '#2f7a68', 23); line(g, [[q * 34, -136], [(q * 34 + ax) / 2 + q * 5, (-136 + ay) / 2], [ax, ay]], '#3d9c86', 18); }
  fill(g, box(-40, -156, 80, 80, 20), '#3d9c86', '#2f7a68', line2);
  if (has('apron')) { fill(g, P2(p => { p.moveTo(-22, -140); p.lineTo(22, -140); p.lineTo(26, -112); p.lineTo(38, -106); p.lineTo(36, -44); p.quadraticCurveTo(0, -36, -36, -44); p.lineTo(-38, -106); p.lineTo(-26, -112); p.closePath(); }), '#c98b4a', '#8a5a26', line2); fill(g, box(-18, -88, 36, 24, 5), '#b97a3a', '#8a5a26', 2); line(g, [[-22, -140], [-15, -158]], '#8a5a26', 4); line(g, [[22, -140], [15, -158]], '#8a5a26', 4); }
  for (const i of [0, 1]) { const [ax, ay] = A[i]; if (has('glove')) { dot(g, ax, ay + 5, 15, '#7b6a3a'); dot(g, ax, ay + 5, 13, '#f3e3a6'); } else { dot(g, ax, ay + 4, 12, '#c99770'); dot(g, ax, ay + 4, 10.300, '#fbd9b9'); } }
  fill(g, box(-10, -168, 20, 18, 5), '#f3c79f'); const f = has('goggle');
  fill(g, P2(p => p.arc(0, -198, 38, 0, TAU)), '#fbd9b9', '#c99770', line2);
  fill(g, P2(p => { p.moveTo(-39, -194); p.quadraticCurveTo(-46, -242, 0, -243); p.quadraticCurveTo(46, -242, 39, -194); p.quadraticCurveTo(34, -214, 18, -218); p.quadraticCurveTo(-8, -210, -26, -218); p.quadraticCurveTo(-35, -208, -39, -194); p.closePath(); }), '#4a342a');
  dot(g, -13, -195, 4, '#2b2b2b'); dot(g, 13, -195, 4, '#2b2b2b'); dot(g, -23, -183, 6, 'rgba(240,120,110,.35)'); dot(g, 23, -183, 6, 'rgba(240,120,110,.35)');
  g.strokeStyle = '#7a3b2e'; g.lineWidth = 3; g.beginPath(); if (o.mood === 'bad') g.arc(0, -170, 9, Math.PI * 1.15, Math.PI * 1.85); else if (o.mood === 'so') { g.moveTo(-8, -178); g.lineTo(8, -178); } else g.arc(0, -186, 10, .25, Math.PI - .25); g.stroke();
  if (f) { line(g, [[-38, -200], [38, -200]], '#2f3b46', 6); for (const q of [-1, 1]) fill(g, box(q * 16 - 15, -211, 30, 24, 9), 'rgba(150,215,245,.75)', '#2f3b46', 3.5); }
  if (has('phone')) { g.strokeStyle = '#d64545'; g.lineWidth = 7; g.beginPath(); g.arc(0, -202, 42, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); for (const q of [-1, 1]) fill(g, box(q * 41 - 8, -212, 16, 30, 7), '#d64545', '#8f2323', 2); }
  if (has('scarf')) { fill(g, box(-32, -168, 64, 20, 10), '#e4572e', '#a5341a', 2.4); fill(g, box(8, -158, 20, 66, 7), '#e4572e', '#a5341a', 2.4); for (const q of [-134, -116]) line(g, [[10, q], [26, q]], '#ffd9a0', 4); }
  if (o.sweat) { fill(g, P2(p => { p.moveTo(40, -232); p.quadraticCurveTo(50, -216, 40, -212); p.quadraticCurveTo(30, -216, 40, -232); }), '#60a5fa'); }
  g.restore();
}

/* ---------- 공방 ---------- */
export function room(g, top = 372) {
  g.fillStyle = 'rgba(120,140,130,.16)'; for (let y = 34; y < top - 30; y += 34) for (let x = -290; x < 1000; x += 34) { g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
  g.fillStyle = '#8fa8a6'; g.fillRect(-600, top, 1900, 20); g.fillStyle = '#6f8b89'; g.fillRect(-600, top + 20, 1900, 400); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-600, top, 1900, 4);
}

/* ---------- ① 조각 시험. t: 시험을 시작한 뒤 흐른 시간 ---------- */
export const DUR = 2.3;
const RES = { tap: '#bf5029', water: '#1d6fb8', volt: '#a16207', heat: '#c2410c' };
function lane(g, cx, p, run, w) {
  const t = run ? run.t : 0, k = p.k, look = p.show ? k : p.look, T = run && run.test, by = 326, bw = Math.min(116, w * .68);
  const legs = () => { for (const q of [-1, 1]) fill(g, poly([[cx + q * bw * .36 - 9, 372], [cx + q * bw * .36 + 9, 372], [cx + q * bw * .36 + 5, by + 24], [cx + q * bw * .36 - 5, by + 24]]), '#5b6f74', '#3f5054', 2); };
  if (T === 'water') {
    const x = cx - w * .41, ww = w * .82, y0 = 214, s = 262, end = { wood: s - 13, plastic: s + 4, metal: 334 }[k], q = clamp(t / .55, 0, 1), bob = k === 'metal' ? 0 : Math.sin(t * 7) * 7 * Math.exp(-t * 1.6), y = q < 1 ? mix(150, k === 'metal' ? 300 : end + 14, q * q) : k === 'metal' ? mix(300, end, clamp((t - .55) / .3, 0, 1)) : end + bob;
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x, y0, ww, 372 - y0); g.fillStyle = 'rgba(96,170,225,.35)'; g.fillRect(x, s, ww, 372 - s); bar(g, cx - 5, y, bw * .9, 26, look);
    g.fillStyle = 'rgba(96,170,225,.42)'; g.fillRect(x, s, ww, 372 - s); line(g, Array.from({ length: 13 }, (_, i) => [x + ww * i / 12, s + Math.sin(i * 1.3 + t * 5) * 2.6 * Math.exp(-t * .7)]), '#3b8fcf', 3);
    if (q >= 1 && t < 1.2) for (let i = 0; i < 5; i++) dot(g, cx + (i - 2) * 16, s - 26 * Math.sin((t - .55) * 4.8) * (1 - Math.abs(i - 2) * .2), 4, '#7fbfe8');
    line(g, [[x, y0], [x, 371], [x + ww, 371], [x + ww, y0]], '#7a98a8', 4);
  } else {
    legs(); const sag = T === 'heat' && k === 'plastic' ? ease((t - .5) / 1.1) * 21 : 0, hop = T === 'tap' ? [.3, .75, 1.2].reduce((s, h) => s + (t > h && t < h + .12 ? 3 : 0), 0) : 0;
    if (T === 'volt') { const on = k === 'metal' && t > .7, x0 = cx - bw / 2, x1 = cx + bw / 2 + 8, c = '#d64545'; line(g, [[x0 + 5, by + 8], [x0 + 5, 236], [cx - 14, 236]], c, 5); line(g, [[x1 - 6, by + 4], [x1 - 6, 236], [cx + 14, 236]], '#374151', 5);
      if (on) { const r = g.createRadialGradient(cx, 200, 6, cx, 200, 84); r.addColorStop(0, 'rgba(255,220,80,.85)'); r.addColorStop(1, 'rgba(255,220,80,0)'); g.fillStyle = r; g.fillRect(cx - 90, 112, 180, 176); for (let i = 0; i < 5; i++) { const q = (t * 1.3 + i / 5) % 1; dot(g, q < .5 ? x0 + 5 : x1 - 6, q < .5 ? mix(236, by, q * 2) : mix(by, 236, q * 2 - 1), 5, '#fde047'); } }
      fill(g, P2(p => p.arc(cx, 200, 26, 0, TAU)), on ? '#fff2a8' : '#f4f6f5', '#7b8a88', 3); line(g, [[cx - 8, 212], [cx - 5, 196], [cx + 5, 196], [cx + 8, 212]], on ? '#d97706' : '#9aa7a5', 3); fill(g, box(cx - 13, 222, 26, 20, 4), '#9aa7a5', '#6b7876', 2);
      fill(g, box(x1 - 20, 262, 28, 40, 4), '#2f3b46', '#1c252d', 2); g.fillStyle = '#f59e0b'; g.fillRect(x1 - 18, 264, 24, 11); tx(g, '+', x1 - 6, 288, 18, '#fff', { min: 6 }); }
    bar(g, cx - 6, by + hop, bw, 26, look, sag);
    if (T === 'heat') {
      const a = ease((t - .3) / 1.2); if (k === 'metal') { g.globalAlpha = a * .5; fill(g, box(cx - 6 - bw / 2, by, bw, 26, 3), '#ef4444'); g.globalAlpha = 1; for (const q of [-1, 0, 1]) line(g, Array.from({ length: 7 }, (_, i) => [cx - 6 + q * 28 + Math.sin(i * 1.4 + t * 8) * 5, by - 14 - i * 5]), `rgba(220,38,38,${a})`, 4); }
      for (let i = 0; i < 9; i++) { const q = (t * 1.8 + i / 9) % 1; if (k !== 'metal' || q < .45) dot(g, cx - 6 + ((i % 3) - 1) * (9 + q * 20), 250 + q * 66, 5 + q * 4, `rgba(249,115,22,${.55 * (1 - q)})`); }
      fill(g, poly([[cx - 26, 222], [cx + 14, 222], [cx + 6, 246], [cx - 18, 246]]), '#4b5563', '#2f3742', 2.5); fill(g, box(cx - 34, 168, 56, 56, 12), '#e4572e', '#a5341a', 2.5); fill(g, box(cx + 12, 180, 42, 22, 8), '#374151', '#1f2937', 2); }
    if (T === 'tap') {
      const s = [.3, .75, 1.2], n = s.filter(h => t > h).length, last = n ? t - s[n - 1] : 9, up = t < .3 ? 1 - ease(t / .3) : Math.min(1, last / .22) * (n < 3 ? 1 - ease((last - .22) / .23) : 1), a = -.15 - up * .8, hx = cx + w * .36, hy = by - 26;
      if (last < .7) for (let i = 0; i < (k === 'metal' ? 4 : 2); i++) { g.strokeStyle = `rgba(${k === 'metal' ? '217,119,6' : k === 'wood' ? '146,94,40' : '37,95,174'},${.8 * (1 - last / .7)})`; g.lineWidth = k === 'metal' ? 4 : 5; g.beginPath(); g.arc(cx - 6, by, 14 + i * 15 + last * (k === 'metal' ? 74 : 26), Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
      g.save(); g.translate(hx, hy); g.rotate(-a - .25); fill(g, box(-w * .34, -6, w * .4, 11, 5), '#b98246', '#7d4c20', 2); fill(g, box(-w * .34 - 13, -22, 26, 42, 6), '#59656e', '#363f46', 2.5); g.restore();
    }
  }
  if (run && t > (T === 'tap' ? .35 : 1)) { const q = ease((t - (T === 'tap' ? .35 : 1)) / .2); g.save(); g.translate(cx, T === 'tap' ? 196 : 132); g.scale(q, q); pill(g, p.res, 0, 0, RES[T], 22, '#fff', 1); g.restore(); }
}
/* o: { ps: [{ k, look, show, res }], run: { test, at: [], t }, sel, tag(i) → { head, name, mat, ok } } */
export function drawGuess(g, o) {
  room(g); const n = o.ps.length, w = W / n;
  o.ps.forEach((p, i) => {
    const cx = w * (i + .5), r = o.run && o.run.at.includes(i) ? o.run : null, a = o.tag ? o.tag(i) : null;
    if (o.sel === i && n > 1) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.roundRect(cx - w * .47, 92, w * .94, 402, 16); g.fill(); g.strokeStyle = '#bf5029'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#8fa8a6'; g.fillRect(cx - w * .47 + 1.5, 372, w * .94 - 3, 20); g.fillStyle = '#6f8b89'; g.beginPath(); g.roundRect(cx - w * .47 + 1.5, 392, w * .94 - 3, 100, [0, 0, 15, 15]); g.fill(); }
    if (r) p.res = o.word(p.k, r.test); lane(g, cx, p, r, w);
    if (!a) return; const bw = w * .8, z = zz(g, 21);
    fill(g, box(cx - bw / 2, 408, bw, 76, 12), a.ok ? '#ecfdf3' : '#fff', a.ok ? '#16a34a' : '#5b7674', 2.5);
    if (a.head && bw < z * 6.5) { dot(g, cx, 408, z * .74, '#33413f'); tx(g, a.head, cx, 409, 18, '#fff'); tx(g, a.name, cx, 456, 20, a.pick ? INK : '#a19c8e'); } else if (a.head) { dot(g, cx - bw / 2 + z * 1.05, 446, z * .82, '#33413f'); tx(g, a.head, cx - bw / 2 + z * 1.05, 447, 20, '#fff'); tx(g, a.name, cx + z * .85, 447, 21, a.pick ? INK : '#a19c8e'); } else tx(g, a.name, cx, 447, 24);
  });
}

/* ---------- ② 물건에 재료 끼우기. t < 0이면 아직 안 써 봄, bad: 잘못 고른 부분 ---------- */
const hand = (g, x, y, s = 1, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); line(g, [[92, 0], [250, 0]], '#2f7a68', 46); line(g, [[92, 0], [250, 0]], '#3d9c86', 40); fill(g, box(20, -24, 76, 48, 22), '#fbd9b9', '#c99770', 2.6); for (let i = 0; i < 4; i++) fill(g, box(-6, -25 + i * 12.5, 46, 14, 7), '#fbd9b9', '#c99770', 2.2); fill(g, box(26, -38, 44, 17, 8), '#fbd9b9', '#c99770', 2.2); g.restore(); };
const mark = (g, x, y, ok) => { dot(g, x, y, 17, ok ? '#16a34a' : '#dc2626'); line(g, ok ? [[x - 7, y], [x - 2, y + 6], [x + 8, y - 6]] : [[x - 6, y - 6], [x + 6, y + 6]], '#fff', 4); if (!ok) line(g, [[x + 6, y - 6], [x - 6, y + 6]], '#fff', 4); };
const what = (g, x, y, z = 30) => { dot(g, x, y, z * .72, '#fff'); tx(g, '?', x, y + 1, z, '#bf5029', { min: 6 }); };
export const USE_DUR = 3;
export const DRAW = {
  pan(g, { put, t, bad, T }) {
    g.fillStyle = 'rgba(120,150,150,.14)'; for (let y = 0; y < 330; y += 56) for (let x = -280; x < 1000; x += 56) { g.beginPath(); g.roundRect(x + 2, y + 2, 52, 52, 4); g.fill(); }
    g.fillStyle = '#59656e'; g.fillRect(-600, 404, 1900, 200); g.fillStyle = '#7b8894'; g.fillRect(-600, 398, 1900, 10);
    const on = t >= 0, h = on ? ease(t / .5) : 0, b = put.body, p = put.grip, melt = b === 'plastic' ? ease((t - .7) / 1.3) : 0, burn = b === 'wood' ? ease((t - .6) / 1.2) : 0;
    fill(g, box(180, 372, 240, 14, 6), '#2f3b46'); for (const x of [196, 300, 404]) fill(g, box(x - 7, 352, 14, 46, 4), '#2f3b46'); if (on) for (let i = 0; i < 6; i++) flame(g, 210 + i * 36, 376, 40 * h + 4, T);
    const gp = P2(q => { q.moveTo(420, 292); q.lineTo(636, 254); q.quadraticCurveTo(652, 262, 640, 284); q.lineTo(420, 324); q.closePath(); }); skin(g, gp, p, [420, 254, 232, 70]);
    if (on && p === 'metal') { const c = g.createLinearGradient(420, 0, 640, 0), a = ease((t - .5) / 1); c.addColorStop(0, `rgba(239,68,68,${.75 * a})`); c.addColorStop(1, `rgba(239,68,68,${.4 * a})`); g.fillStyle = c; g.fill(gp); }
    const body = P2(q => { q.moveTo(150, 280); q.quadraticCurveTo(156, 342 + melt * 24, 200, 346 + melt * 26); if (melt > .02) for (let i = 0; i < 5; i++) { const x = 208 + i * 42, d = melt * (22 + (i * 17) % 26); q.quadraticCurveTo(x, 346 + melt * 20, x + 4, 346 + melt * 20 + d); q.quadraticCurveTo(x + 14, 350 + melt * 20 + d, x + 20, 344 + melt * 18); } q.lineTo(400, 346 + melt * 12); q.quadraticCurveTo(444, 342 + melt * 16, 450, 280); q.closePath(); });
    skin(g, body, b, [150, 280, 300, 66]); if (burn) { const c = g.createLinearGradient(0, 350, 0, 280); c.addColorStop(0, `rgba(25,18,14,${.95 * burn})`); c.addColorStop(1, `rgba(25,18,14,${.35 * burn})`); g.fillStyle = c; g.fill(body); }
    const rim = P2(q => q.ellipse(300, 280 + melt * 6, 150, 34, 0, 0, TAU)); skin(g, rim, b, [150, 246, 300, 68]); g.fillStyle = b === 'none' || !b ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.14)'; g.fill(rim); if (burn) { g.fillStyle = `rgba(25,18,14,${.5 * burn})`; g.fill(rim); }
    if (b) { const c = b === 'metal' ? ease((t - .5) / 1.2) : 0; fill(g, P2(q => { for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = 1 + .13 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 5); q[i ? 'lineTo' : 'moveTo'](292 + Math.cos(a) * 82 * r, 280 + melt * 8 + Math.sin(a) * 19 * r); } q.closePath(); }), c > .05 ? `rgba(255,255,255,${.45 + .55 * c})` : 'rgba(245,240,215,.5)', c > .4 ? '#e9c98a' : null, 3); fill(g, P2(q => q.ellipse(286, 274 + melt * 8, 27, 12, 0, 0, TAU)), '#fbbf24', '#d98a0b', 2); if (c > .3) smoke(g, 300, 238, T, 4, '255,255,255'); }
    if (burn > .2) { smoke(g, 300, 244, T, 7, '60,60,60'); for (const x of [176, 428]) flame(g, x, 300, 46 * burn, T); }
    if (on && t > .7) { const q = ease((t - .7) / .5), out = p === 'metal' ? ease((t - 1.5) / .25) : 0; hand(g, 572 + (1 - q) * 160 + out * 60, 268 - out * 56, .92, -.18); if (out > .5) { pill(g, '앗, 뜨거워!', 560, 160, '#dc2626', 24); star(g, 596, 214, 20, '#f97316'); } else if (t > 1.7 && p !== 'metal') pill(g, '안 뜨거워요', 560, 190, '#15803d', 22); }
    if (!on) { if (!b) what(g, 300, 318, 32); if (!p) what(g, 540, 288, 32); if (bad.body) mark(g, 172, 352); if (bad.grip) mark(g, 630, 234); }
  },
  wire(g, { put, t, bad, T }) {
    room(g, 420); const on = t >= 0, c = put.core, s = put.skin, bend = on ? ease(t / .8) : 0, crack = s === 'wood' ? ease((t - .5) / .3) : 0, lit = on && c === 'metal' && !crack && t > 1, y = q => 262 + Math.sin(q * Math.PI) * 104 * bend, X = q => mix(176, 520, q), pt = (a, b, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const q = mix(a, b, i / n); return [X(q), y(q)]; });
    const C = { wood: '#e2b67f', metal: '#b4bfc9', plastic: '#4a8fe7' }, D = { wood: '#9a6530', metal: '#66737e', plastic: '#255fae' }, L = { wood: 'rgba(150,95,40,.5)', metal: 'rgba(255,255,255,.75)', plastic: 'rgba(255,255,255,.45)' };
    const tube = (a, b, k, w) => { const p = pt(a, b); g.lineCap = 'butt'; if (!k) { g.setLineDash([10, 8]); line(g, p.map(([x, y]) => [x, y - w / 2]), '#a8a294', 3); line(g, p.map(([x, y]) => [x, y + w / 2]), '#a8a294', 3); g.setLineDash([]); g.lineCap = 'round'; return; } line(g, p, D[k], w + 5); line(g, p, C[k], w); for (const o of k === 'wood' ? [-.28, 0, .26] : [-.24]) line(g, p.map(([x, y]) => [x, y + w * o]), L[k], k === 'wood' ? 2 : w * .16); g.lineCap = 'round'; };
    fill(g, box(40, 206, 96, 112, 12), '#2f3b46', '#1c252d', 3); fill(g, box(40, 206, 96, 30, [12, 12, 0, 0]), '#f59e0b', '#1c252d', 3); fill(g, box(136, 246, 14, 32, 4), '#9aa7a5', '#6b7876', 2); tx(g, '전지', 88, 280, 24, '#fff');
    if (lit) { const r = g.createRadialGradient(592, 216, 10, 592, 216, 150); r.addColorStop(0, 'rgba(255,220,80,.9)'); r.addColorStop(1, 'rgba(255,220,80,0)'); g.fillStyle = r; g.fillRect(440, 60, 310, 310); }
    fill(g, P2(p => p.arc(592, 212, 50, 0, TAU)), lit ? '#fff2a8' : '#f4f6f5', '#7b8a88', 4); line(g, [[578, 240], [582, 206], [592, 218], [602, 206], [606, 240]], lit ? '#d97706' : '#9aa7a5', 4); fill(g, box(566, 254, 52, 40, 6), '#9aa7a5', '#6b7876', 3); fill(g, box(552, 294, 80, 126, 8), '#5b7674', '#3f5654', 3); fill(g, box(544, 246, 24, 32, 4), '#9aa7a5', '#6b7876', 2);
    tube(-.075, 1.07, c, 20); if (crack) { tube(.07, .47, s, 56); tube(.53, .93, s, 56); for (const q of [-1, 0, 1]) star(g, X(.5) + q * 26, y(.5) - 44 + Math.abs(q) * 16, 13, '#d98a0b'); } else tube(.07, .93, s, 56);
    if (lit) for (let i = 0; i < 7; i++) { const q = (T * .5 + i / 7) % 1; if (q < .06 || q > .94 || !s) dot(g, X(q), y(q), 6, '#fde047'); else dot(g, X(q), y(q), 5, 'rgba(253,224,71,.8)'); }
    if (on && t > 1.3 && !crack) { const q = ease((t - 1.3) / .5), zap = s === 'metal' && c === 'metal' && t > 1.85; hand(g, X(.6) + 8 + (1 - q) * 60, y(.6) + 46 + (1 - q) * 90 + (zap ? Math.sin(T * 60) * 4 : 0), .9, .9); if (zap) { for (const [a, b] of [[-40, -46], [36, -58], [66, -4]]) fill(g, P2(p => { const x = X(.6) + a, z = y(.6) + b; p.moveTo(x + 6, z - 26); p.lineTo(x - 10, z + 4); p.lineTo(x, z + 4); p.lineTo(x - 6, z + 26); p.lineTo(x + 12, z - 6); p.lineTo(x + 2, z - 6); p.closePath(); }), '#facc15', '#b45309', 2.5); pill(g, '찌릿!', X(.5) - 60, 186, '#dc2626', 26); } }
    if (on && t > 1.2 && c !== 'metal' && !crack) pill(g, '불이 안 켜져요', 560, 128, '#5b6563', 22);
    if (!on) { if (!c) what(g, 154, 262, 28); if (!s) what(g, 348, 262, 34); if (bad.core) mark(g, 160, 222); if (bad.skin) mark(g, 348, 212); }
  },
  stop(g, { put, t, bad, T }) {
    const on = t >= 0, wind = on && t < 1.25 ? 1 : 0, snow = on && t > 1.9 ? ease((t - 1.9) / .4) : 0, sun = on && !wind && !snow, r = put.roof, p = put.post, s = put.seat;
    const sky = g.createLinearGradient(0, 0, 0, 420); sky.addColorStop(0, wind ? '#8ea3b3' : snow ? '#c3d3e2' : '#9fd3f5'); sky.addColorStop(1, wind ? '#c5d0d6' : '#eaf6fb'); g.fillStyle = sky; g.fillRect(-600, -10, 1900, 440); if (!wind && !snow) { dot(g, 236, 62, 34, '#fde68a'); dot(g, 236, 62, 24, '#fbbf24'); }
    g.fillStyle = snow > .5 ? '#eef4f8' : '#b7c79a'; g.fillRect(-600, 404, 1900, 20); g.fillStyle = '#8b9499'; g.fillRect(-600, 424, 1900, 200); g.fillStyle = '#f4f4ee'; for (let x = -560; x < 1200; x += 120) g.fillRect(x, 462, 64, 8);
    const lean = p === 'plastic' && on ? ease(t / .8) * 46 * (wind ? 1 + .12 * Math.sin(T * 14) : .9) : wind && p ? Math.sin(T * 12) * 1.6 : 0, post = x => P2(q => { q.moveTo(x - 12, 410); q.quadraticCurveTo(x - 12, 300, x - 12 + lean, 150); q.lineTo(x + 12 + lean, 150); q.quadraticCurveTo(x + 12, 300, x + 12, 410); q.closePath(); });
    if (sun && r && r !== 'plastic') { g.fillStyle = 'rgba(30,41,59,.5)'; g.beginPath(); g.moveTo(140 + lean, 150); g.lineTo(560 + lean, 150); g.lineTo(560, 408); g.lineTo(140, 408); g.fill(); }
    skin(g, box(206, 322, 288, 20, 5), s, [206, 322, 288, 20]); for (const x of [230, 470]) fill(g, box(x - 7, 342, 14, 66, 3), '#5b6f74', '#3f5054', 2);
    if (on) kid(g, 350, 412, .92, { mood: snow && s === 'metal' ? 'bad' : wind ? 'so' : (r && r !== 'plastic' && sun) ? 'so' : 'ok', shake: snow && s === 'metal', t: T });
    for (const x of [176, 524]) { const q = post(x); skin(g, q, p, [x - 12, 150, 24 + Math.abs(lean), 260]); if (p === 'wood' && on) { const a = ease((t - .3) / 1), c = g.createLinearGradient(0, 410, 0, 320); c.addColorStop(0, `rgba(48,62,30,${.95 * a})`); c.addColorStop(1, 'rgba(48,62,30,0)'); g.fillStyle = c; g.fill(q); if (a > .7) for (const d of [-9, 0, 8]) dot(g, x + d, 398 - Math.abs(d), 5, '#d8d2a8'); } }
    g.save(); g.translate(lean, 0); const rf = poly([[128, 152], [572, 152], [548, 122], [160, 122]]); skin(g, rf, r === 'plastic' ? 'clear' : r, [128, 122, 444, 30]); skin(g, box(128, 150, 444, 13, 4), r === 'plastic' ? 'clear' : r, [128, 150, 444, 13]); g.restore();
    fill(g, box(634, 170, 9, 240, 3), '#5b6f74'); fill(g, box(606, 128, 66, 56, 10), '#1d6fb8', '#124a7c', 2.5); fill(g, box(619, 138, 40, 26, 5), '#fff'); dot(g, 628, 168, 5, '#fff'); dot(g, 650, 168, 5, '#fff');
    if (sun && r === 'plastic') { g.fillStyle = 'rgba(255,236,150,.35)'; g.beginPath(); g.moveTo(190, 152); g.lineTo(520, 152); g.lineTo(560, 408); g.lineTo(230, 408); g.fill(); }
    if (wind) { for (let i = 0; i < 34; i++) { const x = ((i * 83 + T * 560) % 900) - 100, y = (i * 57 + T * 620) % 410; line(g, [[x, y], [x + 11, y + 20]], 'rgba(70,110,150,.55)', 2.6); } for (let i = 0; i < 3; i++) { const x = ((T * 420 + i * 260) % 1000) - 200, y = 210 + i * 62; line(g, Array.from({ length: 9 }, (_, q) => [x + q * 16, y + Math.sin(q * .9) * 6]), 'rgba(255,255,255,.7)', 5); } }
    if (snow) for (let i = 0; i < 36; i++) dot(g, ((i * 97 + T * 24) % 800) - 50, (i * 61 + T * 70) % 408, 3.4, `rgba(255,255,255,${.95 * snow})`);
    if (on) pill(g, wind ? '비바람' : snow ? '추운 겨울' : '맑은 날', 350, 66, wind ? '#475569' : snow ? '#4f7ca3' : '#c2700b', 22); if (snow > .8 && s === 'metal') pill(g, '앗, 차가워!', 480, 220, '#1d6fb8', 24); if (sun && r && r !== 'plastic') pill(g, '어두워요', 480, 220, '#475569', 24);
    if (!on) { if (!r) what(g, 350, 142, 32); if (!p) { what(g, 176, 280, 28); what(g, 524, 280, 28); } if (!s) what(g, 350, 332, 28); if (bad.roof) mark(g, 560, 118); if (bad.post) mark(g, 176, 240); if (bad.seat) mark(g, 480, 316); }
  }
};
