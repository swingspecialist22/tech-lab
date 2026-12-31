/* 기술 실습실 · 정보통신 › AI 탐정 사무소 (네 게임이 함께 쓰는 그림과 AI 규칙). 좌표 700×504. 사진은 모두 그때그때 그린 그림이다 */
import { TAU, clamp, tx, pill, P2, box, poly, line, dot, fill, INK, small, zz } from '../med/kit.js';
import { dummy, mark } from '../taxi/art.js';
export { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, rnd, pickOne, shuffle, small, zz } from '../med/kit.js';
export { dummy, mark } from '../taxi/art.js';

/* ---------- AI가 배우는 규칙 ----------
   본 사진 가운데 가장 닮은 사진을 떠올려 그 이름표를 답한다. 색이나 배경(c)이 다르면 생김새(k)가 다른 것보다 더 멀게 느낀다.
   그래서 검은 강아지만 본 AI는 검은 고양이도 강아지라고 한다. 비기면 잘못 붙은 이름표가 섞이도록 많은 쪽, 그다음 틀린 쪽을 고른다 */
export function guess(list, q) {
  if (!list.length) return { n: null, by: null }; const far = a => (a.k === q.k ? 0 : 1) + (a.c === q.c ? 0 : 1.2), m = Math.min(...list.map(far)), near = list.filter(a => far(a) < m + .01), cnt = {};
  for (const a of near) cnt[a.n] = (cnt[a.n] || 0) + 1; const n = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || (a === q.k ? 1 : 0) - (b === q.k ? 1 : 0))[0]; return { n, by: near.find(a => a.n === n) };
}

/* ---------- 동물(앉은 모습, 발바닥이 x, y. 키 약 105) ---------- */
export const COL = { yellow: ['#f2b54a', '#9a6414', '노란', '#fbe3b0'], black: ['#4a4852', '#1f1d23', '검은', '#77747f'], white: ['#fbf8f1', '#8d8778', '흰', '#ffffff'], brown: ['#a8703f', '#5f3a18', '갈색', '#dcb48a'], gray: ['#a3abb0', '#5d666c', '회색', '#d5dadd'] };
export const NAME = { cat: '고양이', dog: '강아지', coon: '너구리' }, TAG = { cat: '#c2620c', dog: '#2563a8', coon: '#6d3fd6' };
export function animal(g, x, y, s, k, c, o = {}) {
  const [a, d, , l] = COL[c]; g.save(); g.translate(x, y); g.rotate(o.r || 0); g.scale(o.flip ? -s : s, s); const tail = P2(p => { p.moveTo(18, -12); p.bezierCurveTo(58, -6, 58, -40, 44, -58); });
  if (k === 'dog') { line(g, [[20, -24], [42, -44]], d, 15); line(g, [[20, -24], [42, -44]], a, 10); }
  else { g.lineWidth = k === 'coon' ? 23 : 15; g.strokeStyle = d; g.stroke(tail); g.lineWidth = k === 'coon' ? 18 : 10; g.strokeStyle = a; g.stroke(tail); if (k === 'coon') { g.save(); g.setLineDash([8, 11]); g.lineCap = 'butt'; g.lineWidth = 18; g.strokeStyle = '#3b3a40'; g.stroke(tail); g.restore(); } }
  fill(g, P2(p => p.ellipse(0, -30, 27, 31, 0, 0, TAU)), a, d, 2.8); fill(g, P2(p => p.ellipse(0, -26, 14, 21, 0, 0, TAU)), l); for (const q of [-1, 1]) fill(g, P2(p => p.ellipse(q * 12, -5, 10, 7, 0, 0, TAU)), l, d, 2.4);
  const HX = 0, HY = -76;
  if (k === 'cat') for (const q of [-1, 1]) { fill(g, poly([[q * 24, HY - 8], [q * 22, HY - 40], [q * 4, HY - 22]]), a, d, 2.8); fill(g, poly([[q * 20, HY - 14], [q * 19, HY - 31], [q * 10, HY - 21]]), '#f3a6a0'); }
  if (k === 'coon') for (const q of [-1, 1]) { fill(g, P2(p => p.arc(q * 20, HY - 20, 10, 0, TAU)), a, d, 2.8); dot(g, q * 20, HY - 19, 5, '#3b3a40'); }
  fill(g, P2(p => p.ellipse(HX, HY, k === 'dog' ? 27 : 29, 25, 0, 0, TAU)), a, d, 2.8);
  if (k === 'cat') { for (const q of [-1, 1]) { fill(g, P2(p => p.ellipse(q * 11, HY - 2, 6.5, 8, 0, 0, TAU)), '#d6ef7a', d, 1.6); fill(g, P2(p => p.ellipse(q * 11, HY - 2, 2.2, 6.4, 0, 0, TAU)), '#1d1b20'); for (const w of [-3, 4]) line(g, [[q * 13, HY + 9], [q * 38, HY + 7 + w]], c === 'black' ? '#d9d6de' : d, 1.8); } fill(g, poly([[-4, HY + 6], [4, HY + 6], [0, HY + 11]]), '#ee7f86', d, 1.2); if (c === 'yellow' || c === 'gray') for (const q of [-7, 0, 7]) line(g, [[q, HY - 23], [q * .8, HY - 13]], d, 2.6); }
  if (k === 'dog') { for (const q of [-1, 1]) fill(g, P2(p => { p.moveTo(q * 17, HY - 22); p.bezierCurveTo(q * 40, HY - 28, q * 46, HY + 14, q * 32, HY + 20); p.bezierCurveTo(q * 22, HY + 18, q * 24, HY - 4, q * 17, HY - 22); }), c === 'white' ? '#d9c7a4' : d, d, 2.4); fill(g, P2(p => p.ellipse(0, HY + 10, 16, 12, 0, 0, TAU)), l, d, 1.8); fill(g, P2(p => p.ellipse(0, HY + 4, 7.5, 5.5, 0, 0, TAU)), '#26222a'); fill(g, P2(p => p.roundRect(-5, HY + 15, 10, 12, 5)), '#ef7d8a', '#a8404e', 1.6); for (const q of [-1, 1]) { dot(g, q * 11, HY - 6, 5.2, '#fff'); dot(g, q * 11, HY - 6, 3.8, '#26222a'); } line(g, [[-17, -52], [0, -47], [17, -52]], '#e2443a', 6); dot(g, 0, -45, 5, '#ffd640'); }
  if (k === 'coon') { for (const q of [-1, 1]) { fill(g, P2(p => p.ellipse(q * 13, HY - 1, 14, 9, q * .45, 0, TAU)), '#333238'); line(g, [[q * 5, HY - 14], [q * 19, HY - 13]], '#fff', 5); dot(g, q * 11, HY - 2, 4.6, '#fff'); dot(g, q * 11, HY - 2, 3, '#111'); } fill(g, P2(p => p.ellipse(0, HY + 11, 11, 9, 0, 0, TAU)), '#fff', d, 1.8); fill(g, P2(p => p.ellipse(0, HY + 7, 5, 4, 0, 0, TAU)), '#111'); }
  g.restore();
}
/* 옆에서 본 오리와 닭(발이 x, y. 키 약 110) */
export function bird(g, x, y, s, k, o = {}) {
  g.save(); g.translate(x, y); g.scale(o.flip ? -s : s, s); const d = '#8a7f69';
  if (k === 'duck') { for (const q of [-8, 10]) { line(g, [[q, -20], [q, -2]], '#e0801c', 5); line(g, [[q - 7, -1], [q + 6, -1]], '#e0801c', 6); } g.translate(0, -9); fill(g, P2(p => { p.moveTo(-50, -48); p.quadraticCurveTo(-40, -8, 4, -10); p.quadraticCurveTo(44, -12, 40, -46); p.quadraticCurveTo(20, -58, -10, -48); p.quadraticCurveTo(-30, -44, -50, -48); }), '#fdfaf2', d, 3); fill(g, P2(p => { p.moveTo(-26, -40); p.quadraticCurveTo(0, -52, 20, -34); p.quadraticCurveTo(0, -18, -26, -40); }), '#ece5d3', d, 2.4); fill(g, box(14, -90, 24, 52, 12), '#fdfaf2'); line(g, [[15, -52], [15, -80]], d, 3); line(g, [[38, -50], [38, -76]], d, 3); }
  else { for (const q of [-6, 10]) { line(g, [[q, -18], [q, -2]], '#e6a21d', 4); line(g, [[q - 6, -1], [q + 8, -1]], '#e6a21d', 4); } fill(g, P2(p => { p.moveTo(-34, -40); p.bezierCurveTo(-62, -60, -58, -92, -40, -92); p.bezierCurveTo(-38, -70, -20, -64, -4, -62); p.lineTo(14, -90); p.lineTo(38, -86); p.quadraticCurveTo(48, -30, 14, -16); p.quadraticCurveTo(-24, -12, -34, -40); }), '#f3e3c8', d, 3); fill(g, P2(p => { p.moveTo(-22, -46); p.quadraticCurveTo(2, -56, 16, -40); p.quadraticCurveTo(0, -22, -22, -46); }), '#d9b98a', d, 2.4); }
  g.restore();
  g.save(); g.translate(x, y); g.scale(o.flip ? -s : s, s);
  if (k === 'duck') { g.translate(0, -9); fill(g, P2(p => p.arc(26, -92, 19, 0, TAU)), '#fdfaf2', d, 3); fill(g, P2(p => p.roundRect(40, -95, 30, 12, 6)), '#f49a2c', '#a85f0e', 2.4); dot(g, 31, -97, 3.4, '#1d1b20'); }
  else { for (const [a, b] of [[14, -111], [25, -117], [36, -110]]) dot(g, a, b, 8, '#df3b34'); fill(g, P2(p => p.arc(26, -94, 17, 0, TAU)), '#f3e3c8', d, 3); fill(g, poly([[41, -100], [58, -93], [41, -87]]), '#f0a01c', '#a86a0e', 2); fill(g, P2(p => p.ellipse(39, -80, 5, 8, 0, 0, TAU)), '#df3b34'); dot(g, 31, -97, 3.2, '#1d1b20'); }
  g.restore();
}

/* ---------- 탐정 조수 로봇(발바닥이 x, y. 키 약 130). mood: think, ok, no ---------- */
export function bot(g, x, y, s = 1, o = {}) {
  const t = o.t || 0, m = o.mood || 'ok'; g.save(); g.translate(x, y + Math.sin(t * 2.4) * 1.6); g.scale(o.flip ? -s : s, s); const b = '#e8eef1', d = '#4d6470';
  for (const q of [-1, 1]) { line(g, [[q * 13, -22], [q * 14, -6]], d, 9); fill(g, box(q * 15 - 12, -9, 24, 10, 5), '#6e8794', d, 2); }
  fill(g, box(-27, -62, 54, 44, 13), '#c98a4b', '#7a4a1c', 2.8); fill(g, poly([[-12, -62], [12, -62], [0, -44]]), '#fdf6e6', '#7a4a1c', 2); fill(g, box(-4, -52, 8, 14, 2), '#c23b3b'); for (const q of [-1, 1]) dot(g, q * 14, -30, 2.6, '#7a4a1c');
  line(g, [[-26, -52], [-41, -38]], d, 9); line(g, [[26, -52], [42, -62]], d, 9); g.strokeStyle = '#7a4a1c'; g.lineWidth = 5; line(g, [[44, -64], [50, -74]], '#7a4a1c', 7); fill(g, P2(p => p.arc(57, -87, 14, 0, TAU)), 'rgba(170,225,250,.65)', '#5b4a36', 4);
  fill(g, box(-34, -112, 68, 52, 17), b, d, 3); fill(g, box(-26, -103, 52, 34, 11), '#17323d'); const e = '#6ff0e0', bl = (t % 3.4) < .12 ? .15 : 1;
  for (const q of [-1, 1]) { if (m === 'no') { line(g, [[q * 12 - 5, -93], [q * 12 + 5, -85]], '#ffb35c', 3.4); line(g, [[q * 12 + 5, -93], [q * 12 - 5, -85]], '#ffb35c', 3.4); } else { g.fillStyle = e; g.beginPath(); g.ellipse(q * 12 + (m === 'think' ? Math.sin(t * 5) * 3 : 0), -89, 4.4, 6 * bl, 0, 0, TAU); g.fill(); } }
  g.strokeStyle = m === 'no' ? '#ffb35c' : e; g.lineWidth = 2.8; g.beginPath(); if (m === 'no') g.arc(0, -73, 5, Math.PI * 1.15, Math.PI * 1.85); else if (m === 'think') { g.moveTo(-5, -77); g.lineTo(5, -77); } else g.arc(0, -81, 6.5, .3, Math.PI - .3); g.stroke(); if (o.hat === 0) return g.restore();
  fill(g, P2(p => { p.moveTo(-34, -108); p.quadraticCurveTo(-30, -138, 0, -139); p.quadraticCurveTo(30, -138, 34, -108); p.closePath(); }), '#a8743c', '#6b4316', 2.8); line(g, [[0, -138], [0, -110]], 'rgba(107,67,22,.5)', 2.4); line(g, [[-24, -122], [24, -122]], 'rgba(107,67,22,.5)', 2.4); fill(g, P2(p => { p.moveTo(-46, -103); p.quadraticCurveTo(0, -120, 46, -103); p.quadraticCurveTo(0, -109, -46, -103); }), '#8a5b28', '#6b4316', 2.4); dot(g, 0, -140, 4.5, '#6b4316');
  g.restore();
}
/* 말풍선. 꼬리는 (px, py) 쪽 */
export function talkBox(g, t, x, y, px, py, z = 21, c = INK, bg = '#fff') { z = zz(g, z); g.font = `700 ${z}px Pretendard, "Malgun Gothic", sans-serif`; const L = t.split('\n'), w = Math.max(z * 2.6, Math.max(...L.map(l => g.measureText(l).width)) + z * 1.5), h = z * (.7 + 1.3 * L.length), a = Math.atan2(py - y, px - x), q = Math.min(w, h) * .3; const tail = poly([[x - Math.sin(a) * q, y + Math.cos(a) * q], [px, py], [x + Math.sin(a) * q, y - Math.cos(a) * q]]); fill(g, tail, bg, INK, 2.6); fill(g, box(x - w / 2, y - h / 2, w, h, z * .7), bg, INK, 2.6); g.fillStyle = bg; g.fill(tail); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((l, i) => g.fillText(l, x, y + 1 + (i - (L.length - 1) / 2) * z * 1.3)); }

/* 사진에 붙는 이름표: 휴대폰에서도 사진을 덮지 않게 다른 글씨보다 조금 작게 */
export function label(g, t, x, y, c, z) { z = Math.max(z, 9.5 * Math.min(2, Math.max(1, devicePixelRatio || 1)) / g.getTransform().a); g.font = `700 ${z}px Pretendard, "Malgun Gothic", sans-serif`; const w = g.measureText(t).width + z * 1.2, h = z * 1.6; fill(g, box(x - w / 2, y - h / 2, w, h, h / 2), c); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + z * .06); }

/* ---------- 사진틀. 안쪽은 200×160 좌표로 그린다. o: { on, tag, c, dim, ok } ---------- */
export function photo(g, x, y, w, h, f, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.r || 0); fill(g, box(-w / 2, -h / 2, w, h, 7), '#fff', o.on ? '#d2562a' : '#b9b4a6', o.on ? 5 : 2); const m = Math.max(4, w * .045), iw = w - m * 2, ih = h - m * 2 - (o.foot || 0), k = Math.max(iw / 200, ih / 160);
  g.save(); g.beginPath(); g.roundRect(-iw / 2, -h / 2 + m, iw, ih, 4); g.clip(); g.translate(0, -h / 2 + m + ih / 2); g.scale(k, k); g.translate(-100, -80); f(g); g.restore();
  if (o.dim) { g.fillStyle = `rgba(255,255,255,${o.dim})`; g.fill(box(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 7)); }
  g.restore(); if (o.tag) label(g, o.tag, x, y + h / 2 - 8, o.c || INK, o.z || 15); if (o.ok != null) mark(g, x + w / 2 - 11, y - h / 2 + 11, o.ok, o.m || 12);
}
/* 사진 속 배경(200×160) */
export function place(g, k = 'wall') {
  if (k === 'wall') { g.fillStyle = '#d9c4a5'; g.fillRect(-60, -60, 320, 300); g.strokeStyle = 'rgba(140,105,70,.35)'; g.lineWidth = 2; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(-60, i * 20); g.lineTo(260, i * 20); for (let j = -2; j < 8; j++) { g.moveTo(j * 40 + (i % 2) * 20, i * 20); g.lineTo(j * 40 + (i % 2) * 20, i * 20 + 20); } g.stroke(); } g.fillStyle = '#a9a294'; g.fillRect(-60, 128, 320, 120); }
  if (k === 'grass') { g.fillStyle = '#cfe8f3'; g.fillRect(-60, -60, 320, 300); g.fillStyle = '#9fd08a'; g.fillRect(-60, 78, 320, 200); for (let i = 0; i < 12; i++) line(g, [[i * 19 - 4, 112 + i % 3 * 17], [i * 19, 103 + i % 3 * 17], [i * 19 + 4, 112 + i % 3 * 17]], '#6cab58', 2.4); }
  if (k === 'room') { g.fillStyle = '#e9dcec'; g.fillRect(-60, -60, 320, 300); g.fillStyle = '#c9a47a'; g.fillRect(-60, 120, 320, 130); fill(g, box(128, 14, 54, 48, 4), '#bfe3f2', '#fff', 5); line(g, [[155, 14], [155, 62]], '#fff', 4); }
  if (k === 'night') { g.fillStyle = '#232c45'; g.fillRect(-60, -60, 320, 300); g.fillStyle = '#343c52'; g.fillRect(-60, 126, 320, 130); dot(g, 168, 26, 13, '#fdf0b4'); g.fillStyle = 'rgba(255,236,160,.16)'; g.beginPath(); g.moveTo(100, -20); g.lineTo(200, 160); g.lineTo(0, 160); g.fill(); }
}
/* 탐정 사무소: 안내 창과 뒷배경 */
export function office(g, T = 0) {
  g.fillStyle = '#efe4cf'; g.fillRect(-600, -10, 1900, 540); g.fillStyle = '#d8c39d'; for (let i = -8; i < 20; i++) g.fillRect(i * 74, -10, 4, 330); g.fillStyle = '#b98a58'; g.fillRect(-600, 316, 1900, 14); g.fillStyle = '#9c6b3c'; g.fillRect(-600, 330, 1900, 260);
  fill(g, box(150, 40, 400, 226, 8), '#d9a768', '#80532a', 9); const P = [[215, 98, 'cat', 'yellow'], [345, 88, 'dog', 'black'], [478, 104, 'coon', 'gray'], [268, 200, 'dog', 'white'], [420, 204, 'cat', 'black']]; line(g, P.map(p => [p[0], p[1] - 30]), '#d0342c', 3);
  P.forEach(([x, y, k, c], i) => { photo(g, x, y, 84, 76, q => { place(q, i % 2 ? 'wall' : 'grass'); animal(q, 100, 146, 1.15, k, c); }, { r: (i % 3 - 1) * .06 }); dot(g, x, y - 32, 5, '#d0342c'); });
}
/* 누른 자리 옆에 잠깐 뜨는 말. n: { x, y, t(지난 시간), m(말), ok } */
export function note(g, n) { if (!n || n.t > 2.6) return; g.globalAlpha = clamp((2.6 - n.t) * 3, 0, 1); pill(g, n.m, n.x, clamp(n.y, 84, 476), n.ok ? '#15803d' : '#5b4a2e', 20); g.globalAlpha = 1; }
