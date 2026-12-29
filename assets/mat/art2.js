/* 기술 실습실 · 재료 › 재료 공방 (그림 2: ③ 휴대폰 거치대 만들기, ④ 신소재 시험과 부탁)
   좌표는 700×504. 재료 질감과 작업대, 사람은 art.js에서 가져온다 */
import { W, H, TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, skin, smoke, flame, star, kid, room } from './art.js';
import { SAW, HEAT, BEND } from './data.js';
const INK = '#33413f', C = { x: 372, y: 330 }; // C: 플라스틱 판이 휘는 자리

/* ---------- ③ 거치대 만들기. s: { step, wear, cut, saw, dust, rough, pad, hot, ang, hold, burn, on, T } ---------- */
const bench = g => { g.fillStyle = '#dfe6df'; g.fillRect(-600, -10, 1900, 540); g.strokeStyle = 'rgba(90,120,110,.16)'; g.lineWidth = 2; for (let x = -580; x < 1300; x += 40) { g.beginPath(); g.moveTo(x, -10); g.lineTo(x, 530); g.stroke(); } for (let y = 10; y < 520; y += 40) { g.beginPath(); g.moveTo(-600, y); g.lineTo(1300, y); g.stroke(); } };
const glove = (g, x, y, a = 0, s = 1, c = '#f3e3a6') => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); line(g, [[0, 60], [0, 260]], '#2f7a68', 62); line(g, [[0, 60], [0, 260]], '#3d9c86', 55); for (let i = 0; i < 4; i++) fill(g, box(-33 + i * 17, -44 + Math.abs(i - 1.5) * 5, 17, 62, 8), c, '#7b6a3a', 2.4); fill(g, box(26, -8, 32, 18, 9), c, '#7b6a3a', 2.4); fill(g, box(-34, -4, 70, 72, 20), c, '#7b6a3a', 2.6); g.restore(); };
const MAKE = {
  wear(g, s) {
    room(g, 430); fill(g, box(60, 96, 130, 210, 10), '#c98b4a', '#8a5a26', 3); for (const [x, y] of [[96, 130], [150, 130], [96, 226], [150, 226]]) dot(g, x, y, 4, '#6d4519');
    line(g, [[96, 134], [96, 200]], '#7b8894', 9); fill(g, box(88, 194, 16, 34, 6), '#d64545', '#8f2323', 2); fill(g, box(132, 136, 38, 20, 4), '#59656e', '#363f46', 2); line(g, [[151, 156], [151, 214]], '#b98246', 10); fill(g, P2(p => { p.moveTo(82, 240); p.lineTo(170, 240); p.lineTo(170, 256); p.lineTo(82, 272); p.closePath(); }), '#dfe5ea', '#66737e', 2.4);
    fill(g, box(510, 120, 150, 172, 10), '#fff', '#5b7674', 3); tx(g, '작업장 약속', 585, 146, 19, '#bf5029'); ['눈을 지켜요', '옷을 지켜요', '손을 지켜요'].forEach((t, i) => { dot(g, 532, 184 + i * 34, 6, '#16a34a'); tx(g, t, 546, 185 + i * 34, 17, INK, { a: 'left', w: 600 }); });
    kid(g, 350, 488, 1.62, { wear: s.wear, mood: 'ok' });
  },
  saw(g, s) {
    bench(g); const { x, y0, y1 } = SAW, L = y1 - y0, c = clamp(s.cut, 0, 1), off = s.off || 0, yk = y0 + L * c;
    g.fillStyle = 'rgba(60,80,70,.18)'; g.beginPath(); g.roundRect(96, y0 + 12, 520 + off, L, 8); g.fill();
    const L1 = box(90, y0, x - 90, L, [8, 0, 0, 8]), R1 = box(x + off, y0, 260, L, [0, 8, 8, 0]); g.save(); if (off) { g.translate(x, y1); g.rotate(off * .0012); g.translate(-x, -y1); } skin(g, R1, 'wood', [x + off, y0, 260, L], 2.5); g.restore(); skin(g, L1, 'wood', [90, y0, x - 90, L], 2.5);
    if (!off) { g.strokeStyle = '#e2b67f'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y0 + 3); g.lineTo(x, y1 - 3); g.stroke(); g.setLineDash([9, 7]); line(g, [[x, yk], [x, y1]], '#374151', 2.6); g.setLineDash([]); if (c > 0) line(g, [[x, y0 - 1], [x, yk]], '#4a2c0c', 8); }
    for (const d of s.dust) dot(g, d.x, d.y, 3, `rgba(190,140,80,${clamp(1.4 - d.t, 0, 1)})`);
    glove(g, 214, 292, .5, 1); // 판을 잡은 손
    const y = s.saw, k = s.jolt > 0 ? Math.sin(s.T * 70) * 7 : 0; g.save(); g.translate(x + 13 + k, y);
    fill(g, P2(p => { p.moveTo(-3, -172); p.lineTo(3, -172); p.lineTo(26, 92); p.lineTo(-7, 92); p.closePath(); }), '#dfe5ea', '#66737e', 2.4); g.fillStyle = '#66737e'; for (let i = 0; i < 24; i++) { const q = -164 + i * 10.5; g.beginPath(); g.moveTo(-4, q); g.lineTo(-10, q + 5); g.lineTo(-4.500, q + 9); g.fill(); }
    fill(g, box(-9, 88, 38, 130, 14), '#c98b4a', '#7d4c20', 3); g.restore(); glove(g, x + 25 + k, y + 146, 0, 1.05);
    if (s.jolt > 0) for (const q of [[-56, -30], [50, -54], [62, 20]]) star(g, x + q[0], clamp(y, y0, y1) + q[1], 15, '#ef4444');
    if (!off && !s.moved) { const q = (s.T * .7) % 1; g.globalAlpha = 1 - Math.max(0, q - .75) * 4; line(g, [[x + 96, 190], [x + 96, 190 + q * 130]], '#bf5029', 9); fill(g, poly([[x + 78, 186 + q * 130], [x + 114, 186 + q * 130], [x + 96, 214 + q * 130]]), '#bf5029'); g.globalAlpha = 1; pill(g, '아래로 당길 때 잘려요', x + 210, 118, '#bf5029', 20); }
  },
  sand(g, s) {
    bench(g); g.fillStyle = 'rgba(60,80,70,.18)'; g.beginPath(); g.roundRect(100, 122, 360, 280, 8); g.fill(); skin(g, box(90, 110, 360, 280, [12, 0, 0, 12]), 'wood', [90, 110, 360, 280], 3);
    s.rough.forEach((r, i) => { const y = 122 + i * 54; for (let q = 0; q < 4; q++) { const L = (18 + ((i * 7 + q * 13) % 16)) * r; if (L < 1.5) continue; fill(g, poly([[449, y + q * 12.6], [449 + L, y + 5 + q * 12.6], [449, y + 11 + q * 12.6]]), '#e2b67f', '#9a6530', 2); } if (r < .05) { star(g, 472, y + 25, 9, '#facc15'); } });
    for (const d of s.dust) dot(g, d.x, d.y, 3, `rgba(190,140,80,${clamp(1.4 - d.t, 0, 1)})`);
    const [x, y] = s.pad; fill(g, box(x - 32, y - 46, 64, 92, 8), '#b6552f', '#6f2f17', 3); g.fillStyle = 'rgba(255,220,190,.5)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(x - 26 + (i * 37) % 53, y - 40 + (i * 23) % 80, 1.8, 0, TAU); g.fill(); } glove(g, x + 6, y + 34, -.25, .95);
    tx(g, '사포', x, y - 60, 18, '#8f3f1d', { halo: '#dfe6df' });
  },
  heat(g, s) {
    room(g, 420); const a = s.ang * Math.PI / 180, hot = s.hot, soft = hot >= HEAT.lo;
    fill(g, box(110, 338, 170, 82, 6), '#b98246', '#7d4c20', 3); fill(g, box(140, 296, 34, 40, 5), '#59656e', '#363f46', 2.6); line(g, [[157, 296], [157, 262]], '#59656e', 9); line(g, [[138, 262], [176, 262]], '#363f46', 9);
    if (s.step === 'bend') { g.setLineDash([10, 9]); const b = -BEND * Math.PI / 180; line(g, [[C.x, C.y], [C.x + Math.cos(b) * 196, C.y + Math.sin(b) * 196]], '#16a34a', 5); g.setLineDash([]); g.strokeStyle = '#16a34a'; g.lineWidth = 3; g.beginPath(); g.arc(C.x, C.y, 74, b, 0); g.stroke(); tx(g, BEND + '도', C.x + 96, C.y - 60, 21, '#15803d', { halo: '#eaf0ea' }); }
    const sag = s.step === 'heat' && soft ? (hot - HEAT.lo) * 60 : 0, ex = C.x + Math.cos(-a) * 190, ey = C.y + Math.sin(-a) * 190 + sag, R = [[120, C.y], [C.x - 22, C.y]], curve = w => { g.lineWidth = w; g.beginPath(); g.moveTo(...R[0]); g.lineTo(...R[1]); g.quadraticCurveTo(C.x + 6, C.y, C.x + Math.cos(-a) * 28, C.y + Math.sin(-a) * 28 + sag * .1); g.lineTo(ex, ey); g.stroke(); };
    g.lineCap = 'butt'; g.strokeStyle = '#255fae'; curve(20); g.strokeStyle = '#4a8fe7'; curve(15); g.strokeStyle = 'rgba(255,255,255,.4)'; curve(3); g.lineCap = 'round';
    const r = g.createRadialGradient(C.x, C.y, 2, C.x, C.y, 62); r.addColorStop(0, `rgba(249,115,22,${.75 * hot})`); r.addColorStop(1, 'rgba(249,115,22,0)'); g.fillStyle = r; g.fillRect(C.x - 70, C.y - 70, 140, 140);
    if (s.burn > 0) { for (let i = 0; i < 6; i++) dot(g, C.x - 30 + i * 12, C.y - 6 - (i % 2) * 5, 6, 'rgba(60,40,30,.8)'); smoke(g, C.x, C.y - 20, s.T, 6); }
    if (s.step === 'heat') {
      const y = s.on ? 218 : 206; if (s.on) for (let i = 0; i < 12; i++) { const q = (s.T * 1.8 + i / 12) % 1; dot(g, C.x + ((i % 3) - 1) * (10 + q * 20), y + 34 + q * (C.y - y - 46), 6 + q * 4, `rgba(249,115,22,${.6 * (1 - q)})`); }
      fill(g, poly([[C.x - 26, y], [C.x + 26, y], [C.x + 16, y + 32], [C.x - 16, y + 32]]), '#4b5563', '#2f3742', 3); fill(g, box(C.x - 40, y - 76, 80, 78, 16), '#e4572e', '#a5341a', 3); fill(g, box(C.x + 34, y - 60, 84, 34, 12), '#374151', '#1f2937', 3); glove(g, C.x + 96, y - 34, -1.35, .82);
      const gx = 60, gw = 580, gy = 78, X = v => gx + gw * v; fill(g, box(gx - 6, gy - 6, gw + 12, 42, 21), '#fff', '#5b7674', 3); for (const [p, q, c] of [[0, HEAT.lo, '#cfd8dc'], [HEAT.lo, HEAT.hi, '#22c55e'], [HEAT.hi, 1, '#ef4444']]) { g.fillStyle = c; g.fillRect(X(p), gy, X(q) - X(p), 30); }
      tx(g, '딱딱해요', X(HEAT.lo / 2), gy + 16, 16, '#4b5a60'); tx(g, '말랑해요', X((HEAT.lo + HEAT.hi) / 2), gy + 16, 16, '#fff'); tx(g, '타요', X((HEAT.hi + 1) / 2), gy + 16, 16, '#fff'); fill(g, poly([[X(hot) - 12, gy + 52], [X(hot) + 12, gy + 52], [X(hot), gy + 31]]), INK, '#fff', 2.5);
    } else {
      glove(g, ex + 8, ey + 14, -.5 - a * .6, .9); if (s.hold > 0) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 13; g.beginPath(); g.arc(ex, ey, 46, 0, TAU); g.stroke(); g.strokeStyle = '#1d6fb8'; g.lineWidth = 9; g.beginPath(); g.arc(ex, ey, 46, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(s.hold, 0, 1)); g.stroke(); pill(g, '식는 중이에요. 놓지 마세요', 350, 70, '#1d6fb8', 21); }
    }
  },
  done(g, s) {
    room(g, 400); const q = ease(s.a / .7), r = g.createRadialGradient(350, 250, 20, 350, 250, 300); r.addColorStop(0, 'rgba(255,236,160,.8)'); r.addColorStop(1, 'rgba(255,236,160,0)'); g.fillStyle = r; g.fillRect(0, 0, W, 400);
    const b = -BEND * Math.PI / 180; skin(g, box(190, 356, 320, 44, 6), 'wood', [190, 356, 320, 44], 3); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(192, 386, 316, 12);
    g.save(); g.translate(396, 346); g.rotate(b + Math.PI); g.translate(0, 0); g.restore();
    const p = P2(z => { z.moveTo(286, 340); z.lineTo(392, 340); z.quadraticCurveTo(410, 340, 415, 326); z.lineTo(415 + 62, 326 - 172); }); for (const [w, c] of [[21, '#255fae'], [15, '#4a8fe7'], [3, 'rgba(255,255,255,.45)']]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); } for (const x of [310, 370]) dot(g, x, 340, 6, '#dfe5ea');
    g.save(); g.translate(398, 326 - (1 - q) * 190); g.rotate(b + Math.PI / 2); g.globalAlpha = q; fill(g, box(-34, -226, 27, 226, 8), '#1f2937', '#0b1220', 3); fill(g, box(-39, -214, 7, 202, 3), '#7dd3fc'); g.globalAlpha = 1; g.restore(); fill(g, box(338, 318, 16, 24, 4), '#4a8fe7', '#255fae', 3);
    if (q >= 1) for (const [x, y, z, d] of [[196, 160, 17, 0], [262, 92, 12, 2], [560, 120, 18, 1], [610, 220, 12, 3], [150, 270, 11, 4]]) star(g, x, y, z * (1 + .25 * Math.sin(s.T * 4 + d)));
  }
};
MAKE.bend = MAKE.heat;
export const drawMake = (g, s) => MAKE[s.step](g, s);

/* ---------- ④ 신소재 시험. t: 시험을 시작한 뒤 흐른 시간 ---------- */
export const TRY_DUR = 3.2, ASK_DUR = 3;
const KINK = [[-190, 0], [-110, -66], [-52, 40], [30, -78], [92, 34], [190, -26]], hotwater = (g, x, y, w, T, a = 1) => { g.globalAlpha = a; g.fillStyle = 'rgba(96,170,225,.5)'; g.fillRect(x - w / 2, y, w, 86); line(g, [[x - w / 2, y - 26], [x - w / 2, y + 86], [x + w / 2, y + 86], [x + w / 2, y - 26]], '#7a98a8', 5); for (const q of [-1, 0, 1]) line(g, Array.from({ length: 7 }, (_, i) => [x + q * w * .3 + Math.sin(i * 1.3 + T * 5) * 6, y - 18 - i * 8]), 'rgba(239,120,80,.6)', 5); g.globalAlpha = 1; };
const block = (g, x, y, k, w = 110, h = 44) => { skin(g, box(x - w / 2, y - h, w, h, 5), k, [x - w / 2, y - h, w, h], 3); };
const soil = (g, y) => { g.fillStyle = '#a27a50'; g.fillRect(-600, y, 1900, 400); g.fillStyle = '#7fb069'; g.fillRect(-600, y - 8, 1900, 12); g.fillStyle = 'rgba(70,45,20,.35)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(-60 + (i * 97) % 820, y + 22 + (i * 53) % 230, 3 + i % 3, 0, TAU); g.fill(); } };
const sprout = (g, x, y, k) => { if (k <= 0) return; line(g, [[x, y], [x, y - 44 * k]], '#3f8f3a', 5); for (const q of [-1, 1]) fill(g, P2(p => { p.moveTo(x, y - 40 * k); p.quadraticCurveTo(x + q * 34 * k, y - 66 * k, x + q * 40 * k, y - 36 * k); p.quadraticCurveTo(x + q * 18 * k, y - 26 * k, x, y - 40 * k); }), '#65b75a', '#3f8f3a', 2); };
const month = (g, n, y = 60) => pill(g, n ? `${n}달 뒤` : '묻은 날', 350, y, '#6b4a24', 23);
export const TRY = {
  sma(g, t, T) {
    room(g); const bend = ease((t - .2) / .6), back = ease((t - 1.7) / .8), k = bend * (1 - back), y = mix(190, 268, ease((t - 1) / .5)); hotwater(g, 350, 262, 430, T, 1);
    line(g, KINK.map(([x, q]) => [350 + x, y + q * k]), '#66737e', 17); line(g, KINK.map(([x, q]) => [350 + x, y + q * k]), '#d3dae0', 11); g.fillStyle = 'rgba(96,170,225,.35)'; g.fillRect(137, 264, 426, 82); if (t > 2.5) pill(g, '다시 펴졌어요!', 350, 120, '#15803d', 25); else if (t < 1.1) pill(g, '휘어 보기', 350, 90, INK, 22); else pill(g, '따뜻한 물에 넣기', 350, 90, '#c2410c', 22);
  },
  cfrp(g, t, T) {
    room(g); const a = ease((t - .5) / .9) * .2 * (1 + .1 * Math.sin(T * 5) * Math.exp(-t)), c = [350, 156]; fill(g, poly([[330, 372], [370, 372], [357, 150], [343, 150]]), '#5b7674', '#3f5654', 3); const e = q => [c[0] + q * 190 * Math.cos(a), c[1] - q * 190 * Math.sin(a)]; line(g, [e(-1), e(1)], '#3f5654', 14); dot(g, ...c, 13, '#bf5029');
    for (const [q, k, n] of [[-1, 'metal', '쇠'], [1, 'cfrp', '탄소 섬유']]) { const [x, y] = e(q); line(g, [[x, y], [x - 62, y + 124]], '#7b8a88', 3); line(g, [[x, y], [x + 62, y + 124]], '#7b8a88', 3); fill(g, box(x - 76, y + 124, 152, 12, 6), '#8fa8a6', '#3f5654', 3); block(g, x, y + 124, k, 112, 50); tx(g, n, x, y + 158, 21, INK, { halo: '#eef2ec' }); } if (t > 1.5) pill(g, '훨씬 가벼워요', 520, 60, '#15803d', 23);
  },
  cera(g, t, T) {
    room(g); const h = ease(t / .5); for (const [x, k, n] of [[200, 'metal', '금속'], [500, 'cera', '파인 세라믹']]) { fill(g, box(x - 40, 340, 80, 32, 6), '#59656e', '#363f46', 3); for (let i = -1; i < 2; i++) flame(g, x + i * 30, 342, 104 * h, T + i); line(g, [[x - 88, 372], [x - 88, 236], [x + 88, 236], [x + 88, 372]], '#5b7674', 6); const m = k === 'metal' ? ease((t - .9) / 1.4) : 0, b = P2(p => { p.moveTo(x - 84, 190); p.quadraticCurveTo(x, 190 + m * 60, x + 84, 190); p.lineTo(x + 84, 232); p.quadraticCurveTo(x, 232 + m * 76, x - 84, 232); p.closePath(); }); skin(g, b, k, [x - 84, 190, 168, 100], 3); if (k === 'metal') { g.fillStyle = `rgba(239,68,20,${.75 * m})`; g.fill(b); } tx(g, n, x, 162, 21, INK, { halo: '#eef2ec' }); } if (t < 2) pill(g, '아주 뜨거운 불', 350, 70, '#c2410c', 22); if (t > 2) { pill(g, '녹아서 처져요', 200, 92, '#dc2626', 22); pill(g, '그대로예요', 500, 92, '#15803d', 22); }
  },
  bio(g, t, T) {
    g.fillStyle = '#dff0f7'; g.fillRect(-600, -10, 1900, 200); soil(g, 186); const n = Math.floor(clamp((t - .4) / 2, 0, 1) * 6), k = ease((t - .5) / 1.9); for (const [x, m, l] of [[200, 'plastic', '보통 플라스틱'], [500, 'bio', '생분해 플라스틱']]) { const z = m === 'bio' ? 1 - k : 1; fill(g, P2(p => p.ellipse(x, 330, 88, 74, 0, 0, TAU)), 'rgba(80,52,26,.55)'); if (z > .03) { g.save(); g.globalAlpha = clamp(z * 1.4, 0, 1); g.translate(x, 380); g.scale(1, .35 + z * .65); skin(g, poly([[-44, -96], [44, -96], [32, 0], [-32, 0]]), m, [-44, -96, 88, 96], 3); g.restore(); } if (m === 'bio') sprout(g, x, 184, ease((t - 2) / .7)); tx(g, l, x, 452, 21, '#fff'); } month(g, n);
  },
  aramid(g, t, T) {
    room(g); const q = clamp((t - .3) / 2, 0, 1); for (const [x, k, n] of [[196, 'red', '보통 천'], [504, 'aramid', '아라미드 섬유']]) { const c = k === 'red' ? q : 0, L = 112; for (const s of [0, 1]) { const y = 196 + (s ? c * 0 : 0); skin(g, box(x - L, s ? 262 + c * 14 : 190 - c * 14, L * 2, s ? 74 : 74, 3), k, [x - L, 190, L * 2, 160], c || !s ? 2.4 : 2.4); } if (k !== 'red') skin(g, box(x - L, 190, L * 2, 146, 3), k, [x - L, 190, L * 2, 146], 3); else if (c < .02) skin(g, box(x - L, 190, L * 2, 146, 3), k, [x - L, 190, L * 2, 146], 3); else if (c < 1) skin(g, box(x - L + L * 2 * c, 190, L * 2 * (1 - c), 146, 0), k, [x - L, 190, L * 2, 146], 0.1); tx(g, n, x, 414, 21, '#fff'); const kx = x - L + L * 2 * q; g.save(); g.translate(kx, 264); g.rotate(-.7); fill(g, P2(p => { p.moveTo(0, 0); p.quadraticCurveTo(30, -26, 122, -20); p.lineTo(122, 6); p.closePath(); }), '#eef2f5', '#66737e', 3); fill(g, box(120, -24, 80, 34, 10), '#374151', '#1f2937', 3); g.restore(); if (k !== 'red' && q > 0 && q < 1) star(g, kx, 264, 12 + 5 * Math.sin(T * 30), '#f59e0b'); }
    if (t > 2.4) { pill(g, '잘렸어요', 196, 76, '#dc2626', 22); pill(g, '멀쩡해요', 504, 76, '#15803d', 22); }
  }
};

/* ---------- ④ 부탁 장면. m: 고른 신소재, t < 0이면 부탁만 보여 준다 ---------- */
const specs = (g, x, y, k, b, s = 1) => { // 안경: b는 휘어진 정도
  g.save(); g.translate(x, y); g.scale(s, s); const lens = q => { g.save(); g.translate(q * 82, b * (q < 0 ? 22 : -10)); g.rotate(b * q * .5 + (q > 0 ? b * .25 : 0)); const r = box(-60, -40, 120, 84, 34); g.fillStyle = 'rgba(180,225,245,.6)'; g.fill(r); g.strokeStyle = EDGES[k] || '#66737e'; g.lineWidth = 15; g.stroke(r); g.strokeStyle = FILLS[k] || '#c2cbd3'; g.lineWidth = 9; g.stroke(r); g.restore(); };
  const arm = q => { const p = [[q * 138, -14 + b * (q < 0 ? 14 : -40)], [q * (200 - b * 30), -40 + b * 60], [q * (240 - b * 70), -16 + b * (q < 0 ? 96 : 20)]]; line(g, p, EDGES[k] || '#66737e', 15); line(g, p, FILLS[k] || '#c2cbd3', 9); }; arm(-1); arm(1); const br = [[-24, -8 + b * 18], [0, -20 + b * 34], [24, -8 - b * 8]]; line(g, br, EDGES[k] || '#66737e', 15); line(g, br, FILLS[k] || '#c2cbd3', 9); lens(-1); lens(1); g.restore();
}, FILLS = { sma: '#d3dae0', cfrp: '#4b5259', cera: '#f3efe6', bio: '#a9cf7c', aramid: '#e8c33f' }, EDGES = { sma: '#66737e', cfrp: '#16191c', cera: '#a79f8c', bio: '#5f8c33', aramid: '#94700f' };
export const ASK = {
  glass(g, { m, t, ok, T }) {
    g.fillStyle = '#eadfce'; g.fillRect(-600, 330, 1900, 200); g.fillStyle = 'rgba(140,110,70,.18)'; for (let x = -560; x < 1200; x += 130) g.fillRect(x, 330, 5, 200); const on = t >= 0, down = on ? ease((t - .25) / .25) * (1 - ease((t - .8) / .35)) : 0, b = !on ? 1 : ok ? ease((t - .42) / .1) * (1 - ease((t - 1.7) / .8)) : ease((t - .42) / .1), y = mix(330, 306, on && t > 1.1 ? 1 : 0);
    if (on && t > 1.15) hotwater(g, 350, 296, 520, T, ease((t - 1.15) / .3)); specs(g, 350, y, m, b, .95); if (on && t < 1.2) { const s = mix(-90, 210, down); fill(g, box(270, s - 330, 90, 340, 20), '#4a5f7a', '#2f4058', 3); fill(g, P2(p => { p.moveTo(250, s); p.quadraticCurveTo(256, s - 58, 300, s - 56); p.lineTo(366, s - 56); p.quadraticCurveTo(392, s - 22, 446, s - 14); p.quadraticCurveTo(470, s + 2, 462, s + 30); p.lineTo(250, s + 30); p.closePath(); }), '#fdfdfb', '#7b8794', 3); fill(g, box(248, s + 24, 218, 14, 6), '#d64545', '#8f2323', 2.5); }
    if (!on) pill(g, '또 밟았어요', 350, 176, '#475569', 23); else if (t > 2.5) pill(g, ok ? '다시 펴졌어요!' : '휘어진 그대로예요', 350, 150, ok ? '#15803d' : '#dc2626', 25); else if (t > 1.2) pill(g, '따뜻한 물에 넣기', 350, 150, '#c2410c', 22);
  },
  bike(g, { m, t, ok, T }) {
    fill(g, P2(p => { p.moveTo(-600, 446); p.lineTo(140, 446); p.quadraticCurveTo(230, 446, 330, 392); p.quadraticCurveTo(470, 307, 580, 300); p.lineTo(1400, 297); p.lineTo(1400, 600); p.lineTo(-600, 600); p.closePath(); }), '#9ccb7e', '#5d9446', 4); const on = t >= 0, u = !on ? .06 : ok ? ease(t / 2.3) : .06 + .22 * Math.sin(clamp(t / 1.9, 0, 1) * Math.PI), pos = v => { const x = mix(90, 610, v), f = z => (z < 140 ? 446 : z < 330 ? mix(446, 392, ((z - 140) / 190) ** 1.5) : z < 580 ? 392 - 92 * Math.sin((z - 330) / 250 * Math.PI / 2) : 300);
 return [x, f(x), Math.atan2(f(x + 26) - f(x - 26), 52)]; }, [x, y, a] = pos(u), c = FILLS[m] || '#8b9aa6', e = EDGES[m] || '#4b5963', w = u * 24;
    g.save(); g.translate(x, y); g.rotate(a); for (const q of [-46, 46]) { g.strokeStyle = '#2b3440'; g.lineWidth = 7; g.beginPath(); g.arc(q, -32, 28, 0, TAU); g.stroke(); for (let i = 0; i < 5; i++) { const z = w + i * TAU / 5; line(g, [[q, -32], [q + Math.cos(z) * 26, -32 + Math.sin(z) * 26]], '#9aa7b0', 2); } } const fr = [[[-46, -32], [-16, -74], [32, -76], [0, -32], [-46, -32]], [[0, -32], [-22, -88]], [[46, -32], [28, -96]]]; for (const [z, k] of [[13, e], [8, c]]) fr.forEach(p => line(g, p, k, z)); line(g, [[-34, -90], [-10, -90]], '#2b3440', 9); line(g, [[28, -96], [44, -102]], '#2b3440', 7);
    line(g, [[-20, -98], [8, -66], [2, -30]], '#4a5f7a', 15); line(g, [[-20, -98], [-2, -148]], '#3d9c86', 28); line(g, [[-2, -146], [22, -118], [40, -104]], '#2f7a68', 11); dot(g, 8, -180, 25, '#c99770'); dot(g, 8, -180, 23, '#fbd9b9'); g.fillStyle = '#d64545'; g.beginPath(); g.arc(8, -184, 27, Math.PI, TAU); g.fill(); dot(g, 20, -178, 3, '#2b2b2b'); if (!ok || !on) fill(g, box(34, -206, 9, 15, 5), '#60a5fa'); g.restore();
    if (!on) pill(g, '너무 무거워요', 200, 160, '#475569', 23); else if (t > 2.2) pill(g, ok ? '쑥쑥 올라가요!' : '언덕을 못 올라가요', 300, 110, ok ? '#15803d' : '#dc2626', 25);
  },
  ship(g, { m, t, ok, T }) {
    const c = g.createLinearGradient(0, 0, 0, H); c.addColorStop(0, '#141c3a'); c.addColorStop(.62, '#2c4a86'); c.addColorStop(1, '#6fb2dc'); g.fillStyle = c; g.fillRect(-600, -10, 1900, 540); for (let i = 0; i < 46; i++) dot(g, (i * 131) % 700, (i * 67) % 240, 1.4 + i % 2, 'rgba(255,255,255,.8)'); g.strokeStyle = 'rgba(200,235,255,.6)'; g.lineWidth = 8; g.beginPath(); g.arc(350, 1510, 1070, Math.PI * 1.3, Math.PI * 1.7); g.stroke();
    const on = t >= 0, h = on ? ease(t / .6) : .35, burn = on && !ok ? ease((t - .8) / 1.2) : 0, wob = on ? Math.sin(T * 26) * 2.5 : 0; g.save(); g.translate(350, 238 + wob); g.rotate(.2); for (let i = 0; i < 11; i++) { const x = -196 + i * 40, z = 1 + .2 * Math.sin(T * 15 + i * 2); fill(g, P2(p => p.ellipse(x - 14, 62, 34, 26 + 38 * h * z, .5, 0, TAU)), `rgba(249,${115 + i * 7},30,${.42 * h + .1})`); }
    fill(g, P2(p => { p.moveTo(-200, -34); p.lineTo(-222, -128); p.lineTo(-170, -124); p.lineTo(-108, -46); p.closePath(); }), '#e6ebef', '#66737e', 3); fill(g, P2(p => { p.moveTo(-206, 30); p.lineTo(-206, -34); p.quadraticCurveTo(-190, -52, -150, -52); p.lineTo(110, -52); p.quadraticCurveTo(196, -46, 226, 14); p.lineTo(214, 30); p.closePath(); }), '#f7f9fa', '#66737e', 3.5); const u = P2(p => { p.moveTo(-210, 26); p.lineTo(224, 14); p.quadraticCurveTo(214, 52, 150, 56); p.lineTo(-206, 60); p.closePath(); }); skin(g, u, m, [-210, 14, 434, 46], 3.5); if (burn) { g.fillStyle = `rgba(20,14,10,${.9 * burn})`; g.fill(u); }
    fill(g, P2(p => { p.moveTo(118, -36); p.quadraticCurveTo(164, -34, 180, -10); p.lineTo(126, -10); p.closePath(); }), '#3b5b8c', '#1f3354', 3); for (const x of [-120, -60, 0, 60]) dot(g, x, -22, 9, '#3b5b8c'); if (burn > .3) smoke(g, -120, -40, T, 7, '40,40,40'); g.restore(); if (!on) { if (!m) tx(g, '?', 344, 278, 34, '#bf5029'); pill(g, '바닥이 뜨거워요', 350, 66, '#c2410c', 23); } else if (t > 2.1) pill(g, ok ? '바닥이 멀쩡해요!' : '바닥이 타 버렸어요', 350, 66, ok ? '#15803d' : '#dc2626', 25);
  },
  farm(g, { m, t, ok, T }) {
    g.fillStyle = '#dff0f7'; g.fillRect(-600, -10, 1900, 270); soil(g, 250); const on = t >= 0, k = on ? ease((t - .5) / 1.8) : 0, gone = on && ok ? 1 - k : 1, n = on ? Math.floor(clamp((t - .4) / 1.9, 0, 1) * 6) : 6, c = m ? FILLS[m] : '#8d99a3';
    for (let i = 0; i < 9; i++) { if (gone < .04) break; const x = 74 + i * 69, y = 300 + (i * 47) % 120, a = i * 1.3; g.save(); g.globalAlpha = gone; g.translate(x, y); g.rotate(a); g.scale(.4 + gone * .6, .4 + gone * .6); fill(g, P2(p => { p.moveTo(-34, -6); p.quadraticCurveTo(-10, -24, 12, -10); p.quadraticCurveTo(30, -16, 36, 2); p.quadraticCurveTo(14, 4, 4, 14); p.quadraticCurveTo(-18, 6, -34, -6); }), c, 'rgba(30,40,50,.5)', 2.5); g.restore(); }
    for (let i = 0; i < 6; i++) { const x = 90 + i * 104; if (on && ok) sprout(g, x, 246, ease((t - 1.5) / 1)); else sprout(g, x, 246, on ? .35 : .4); } if (on) month(g, n); if (!on) pill(g, '땅속에 비닐이 남았어요', 350, 110, '#475569', 23); else if (t > 2.4) pill(g, ok ? '비닐이 사라졌어요!' : '비닐이 그대로 있어요', 350, 128, ok ? '#15803d' : '#dc2626', 25);
  },
  hand(g, { m, t, ok, T }) {
    room(g, 400); const on = t >= 0, q = on ? ease((t - .2) / .6) : 0, rip = !on ? 1 : ok ? 0 : ease((t - 1) / .5), lift = on ? ease((t - 1.5) / .6) : 0, y = mix(150, 250, q) - lift * 60;
    for (const [x, z, s] of [[210, 392, 1], [486, 394, .8], [548, 390, .6]]) fill(g, poly([[x - 40 * s, z], [x - 12 * s, z - 58 * s], [x + 16 * s, z - 30 * s], [x + 44 * s, z]]), 'rgba(170,220,240,.75)', '#5b93ad', 3); const gy = y + 142 < 392 || lift ? y + 130 : 392; g.save(); g.translate(350, on && t > .8 ? y + 120 : 372); fill(g, poly([[-58, 26], [-24, -62], [8, -20], [40, -76], [62, 26]]), 'rgba(170,220,240,.85)', '#5b93ad', 3.5); g.restore();
    const c = m ? FILLS[m] : '#dcd8cc', e = m ? EDGES[m] : '#8d8878'; g.save(); g.translate(350, y); fill(g, box(-52, -220, 104, 150, 16), '#3d9c86', '#2f7a68', 3); const G = P2(p => { p.roundRect(-60, -92, 120, 124, 26); for (let i = 0; i < 4; i++) p.roundRect(-60 + i * 30.5, 10, 28, 76 - Math.abs(i - 1.5) * 9, 13); p.roundRect(56, -44, 34, 80, 15); }); skin(g, G, m || 'gray', [-60, -92, 150, 180], 3); fill(g, box(-64, -100, 128, 24, 9), c, e, 3); if (rip > .1) { for (const [a, b, z] of [[-34, -20, 1], [16, 26, .8], [30, -48, .7]]) { fill(g, P2(p => { p.moveTo(a - 22 * rip * z, b); p.lineTo(a - 6, b - 11 * rip); p.lineTo(a + 4, b - 3); p.lineTo(a + 22 * rip * z, b - 8 * rip); p.lineTo(a + 6, b + 10 * rip); p.lineTo(a - 5, b + 4); p.closePath(); }), '#fbd9b9', '#7b6a3a', 2.4); } } g.restore();
    if (ok && t > 1.8) for (const [x, z] of [[230, 170], [474, 150], [500, 250]]) star(g, x, z, 14 * (1 + .25 * Math.sin(T * 5 + x))); if (!on) pill(g, '장갑이 찢어졌어요', 160, 190, '#475569', 23); else if (t > 2.1) pill(g, ok ? '장갑이 멀쩡해요!' : '손을 지키지 못해요', 160, 190, ok ? '#15803d' : '#dc2626', 25);
  }
};
