/* 기술 실습실 · 생명공학 연구소 ① 핵이식에 나오는 양 그림 (캔버스)
   k: 'white' 흰 얼굴 양, 'black' 검은 얼굴 양. 얼굴은 가로 약 100, 몸은 가로 약 210 크기 */
const TAU = Math.PI * 2, INK = '#4a433d', WOOL = '#fffaf0';
const SKIN = { white: { face: '#ffe6cf', ear: '#ffd3b5', leg: '#f3cfae', nose: '#c2706a' }, black: { face: '#4b4542', ear: '#3a3533', leg: '#3f3a37', nose: '#1f1c1b' } };
function wool(g, list) { // 동그라미 여러 개를 하나의 구름처럼
  g.fillStyle = g.strokeStyle = INK; g.lineWidth = 5; for (const [x, y, r] of list) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
  g.fillStyle = WOOL; for (const [x, y, r] of list) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
}
export function sheepFace(g, x, y, s, k) {
  const c = SKIN[k]; g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3;
  for (const d of [-1, 1]) { g.fillStyle = c.ear; g.beginPath(); g.ellipse(d * 40, 0, 19, 10, d * .35, 0, TAU); g.fill(); g.stroke(); }
  g.fillStyle = c.face; g.beginPath(); g.ellipse(0, 12, 30, 36, 0, 0, TAU); g.fill(); g.stroke();
  wool(g, [[-24, -18, 13], [-12, -30, 14], [5, -33, 15], [19, -25, 13], [26, -13, 10], [0, -20, 13]]);
  for (const d of [-1, 1]) { g.fillStyle = k === 'black' ? '#fff' : '#2b2725'; g.beginPath(); g.arc(d * 13, 7, k === 'black' ? 6 : 4.6, 0, TAU); g.fill(); g.fillStyle = k === 'black' ? '#1f1c1b' : '#fff'; g.beginPath(); g.arc(d * 13 + (k === 'black' ? 0 : 1.5), k === 'black' ? 7.5 : 5.4, k === 'black' ? 3.4 : 1.5, 0, TAU); g.fill(); }
  g.fillStyle = c.nose; g.beginPath(); g.ellipse(0, 25, 6.5, 4.4, 0, 0, TAU); g.fill();
  g.strokeStyle = k === 'black' ? '#d8cfc8' : INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 29); g.lineTo(0, 33); g.moveTo(-9, 34); g.quadraticCurveTo(-4, 39, 0, 33); g.quadraticCurveTo(4, 39, 9, 34); g.stroke(); g.restore();
}
export function sheepBody(g, x, y, s, k) {
  const c = SKIN[k]; g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3;
  for (const lx of [-34, -12, 32, 54]) { g.fillStyle = c.leg; g.beginPath(); g.roundRect(lx - 7, 34, 14, 48, 5); g.fill(); g.stroke(); g.fillStyle = INK; g.fillRect(lx - 7, 75, 14, 7); }
  wool(g, [[84, -2, 13], [-40, 4, 27], [-28, -22, 25], [0, -32, 27], [30, -30, 27], [56, -14, 26], [58, 12, 25], [34, 28, 24], [4, 32, 25], [-24, 26, 25], [8, 0, 40]]);
  sheepFace(g, -62, -26, .78, k); g.restore();
}
/* 단추에 넣는 작은 얼굴 그림 */
const memo = {};
export function faceIcon(k) { if (!memo[k]) { const c = document.createElement('canvas'); c.width = 132; c.height = 112; sheepFace(c.getContext('2d'), 66, 60, 1.08, k); memo[k] = c.toDataURL(); } return `<img class="bio-face" src="${memo[k]}" alt="">`; }
