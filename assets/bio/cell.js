/* 기술 실습실 · 생명기술 › 생명공학 연구소 ① 핵이식 (현미경 게임)
   바늘을 천천히 움직여 난자의 핵을 빼고, 체세포의 핵을 넣고, 전기 자극을 준다.
   계산(update)과 그림(draw)을 나눠서 화면 없이도 시험할 수 있다. 좌표는 700×504 기준 */
export const W = 700, H = 504;
export const DONOR = { wolf: { name: '늑대', face: '🐺', color: '#d9480f' }, dog: { name: '개', face: '🐶', color: '#7c5cff' } };
const C = { x: 312, y: 258 }, R = 122, ZONA = 150, SAFE = 150, HOLD = 1.3, TAU = Math.PI * 2;
const FONT = 'Pretendard, "Malgun Gothic", sans-serif', clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const STEP = { pick: '', out: '파란 핵에 바늘 끝을 대고 기다려요', pull: '바늘을 난자 밖으로 천천히 빼요', in: '점선 원 안에 바늘 끝을 대고 기다려요', pull2: '바늘을 난자 밖으로 천천히 빼요', zap: '초록 칸에 올 때 전기를 줘요', grow: '새끼가 자라고 있어요', born: '', dead: '' };

/* on: { step(이름), dead(), born(donor, 생존력), miss() } */
export function cloneGame(on = {}) {
  const G = { step: 'pick', donor: null, life: 100, t: 0, st: 0, tip: { x: 640, y: 200 }, aim: { x: 640, y: 200 }, v: 0, fill: 0, inside: false, load: null, nuc: true, neo: false, mark: 0, zone: .5, hot: 0, puffs: [] };
  const to = s => { G.step = s; G.st = 0; G.fill = 0; if (on.step) on.step(s); };
  const hurt = d => { if (G.step === 'dead') return; G.life = Math.max(0, G.life - d); if (G.life <= 0) { to('dead'); if (on.dead) on.dead(); } };
  G.nucleus = () => ({ x: C.x + 44 * Math.sin(G.t * .62 + .8), y: C.y + 46 * Math.cos(G.t * .47) });
  G.start = donor => { Object.assign(G, { donor, life: 100, t: 0, tip: { x: 640, y: 200 }, aim: { x: 640, y: 200 }, v: 0, inside: false, load: null, nuc: true, neo: false, hot: 0, puffs: [], zone: .28 + Math.random() * .44 }); to('out'); };
  G.stop = () => to('pick');
  G.busy = () => ['out', 'pull', 'in', 'pull2', 'zap', 'grow'].includes(G.step);
  G.needle = () => ['out', 'pull', 'in', 'pull2'].includes(G.step);
  G.move = (x, y) => { G.aim.x = clamp(x, 120, 690); G.aim.y = clamp(y, 20, 490); };
  G.shift = (dx, dy) => G.move(G.aim.x + dx, G.aim.y + dy);
  G.zap = () => { if (G.step !== 'zap') return; if (Math.abs(G.mark - G.zone) < .075) to('grow'); else { hurt(12); if (G.step === 'zap' && on.miss) on.miss(); } };
  G.update = dt => {
    G.t += dt; G.st += dt; G.hot = Math.max(0, G.hot - dt * 2.5); G.puffs = G.puffs.filter(p => (p.t += dt) < .9);
    if (G.needle()) {
      const k = 1 - Math.exp(-dt * 13), ox = G.tip.x, oy = G.tip.y; G.tip.x += (G.aim.x - ox) * k; G.tip.y += (G.aim.y - oy) * k;
      const v = dt ? Math.hypot(G.tip.x - ox, G.tip.y - oy) / dt : 0; G.v += (v - G.v) * Math.min(1, dt * 20);
      const d = Math.hypot(G.tip.x - C.x, G.tip.y - C.y), was = G.inside; G.inside = d < R;
      if (G.inside !== was) { G.puffs.push({ x: G.tip.x, y: G.tip.y, t: 0 }); if (G.inside) hurt(3); }
      if (G.inside && G.v > SAFE) { hurt(Math.min(45, (G.v - SAFE) * .09) * dt); G.hot = 1; }
      if (G.step === 'out' || G.step === 'in') {
        const q = G.step === 'out' ? G.nucleus() : C, near = G.inside && Math.hypot(G.tip.x - q.x, G.tip.y - q.y) < 22;
        G.fill = clamp(G.fill + (near ? dt / HOLD : -dt / 2), 0, 1);
        if (G.fill >= 1) { if (G.step === 'out') { G.nuc = false; G.load = 'egg'; to('pull'); } else { G.load = null; G.neo = true; to('pull2'); } }
      } else if (d > ZONA + 8) { if (G.step === 'pull') { G.load = G.donor; to('in'); } else to('zap'); }
    } else if (G.step === 'zap') G.mark = .5 + .5 * Math.sin(G.st * 2.5);
    else if (G.step === 'grow' && G.st > 5) { to('born'); if (on.born) on.born(G.donor, Math.round(G.life)); }
  };
  return G;
}
export const starOf = life => (life >= 80 ? 3 : life >= 50 ? 2 : 1);

/* ---------- 그림 ---------- */
const GR = Array.from({ length: 70 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + .5) / 70); return [Math.cos(a) * r, Math.sin(a) * r, 1.2 + (i * 7 % 5) * .5]; });
export function drawCell(g, w, h, G) {
  const s = Math.min(w / W, h / H); g.setTransform(1, 0, 0, 1, 0, 0);
  const bg = g.createRadialGradient(w / 2, h / 2, h * .1, w / 2, h / 2, w * .62); bg.addColorStop(0, '#eef6f6'); bg.addColorStop(.7, '#d3e4e6'); bg.addColorStop(1, '#a9c4c9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.setTransform(s, 0, 0, s, (w - W * s) / 2, (h - H * s) / 2); g.lineCap = 'round'; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (G.step === 'pick') return pick(g, G);
  if (G.step === 'grow' || G.step === 'born') return grow(g, G);
  // 붙잡는 유리관
  g.fillStyle = 'rgba(255,255,255,.55)'; g.strokeStyle = '#7b98a0'; g.lineWidth = 3; g.beginPath(); g.moveTo(-60, C.y - 46); g.lineTo(C.x - ZONA - 10, C.y - 46); g.quadraticCurveTo(C.x - ZONA + 14, C.y - 40, C.x - ZONA + 6, C.y - 14); g.lineTo(C.x - ZONA + 6, C.y + 14); g.quadraticCurveTo(C.x - ZONA + 14, C.y + 40, C.x - ZONA - 10, C.y + 46); g.lineTo(-60, C.y + 46); g.fill(); g.stroke();
  egg(g, G);
  if (G.needle()) needle(g, G);
  if (G.step === 'zap') gauge(g, G);
  if (G.hot > 0) { g.fillStyle = `rgba(220,38,38,${G.hot * .9})`; g.font = `700 24px ${FONT}`; g.fillText('천천히!', C.x, C.y - R - 52); }
}
function egg(g, G) {
  const dead = G.step === 'dead', q = dead ? Math.max(.72, 1 - G.st * .5) : 1, r = R * q;
  g.fillStyle = 'rgba(255,255,255,.5)'; g.strokeStyle = '#8fb0b7'; g.lineWidth = 2.5; g.beginPath(); g.arc(C.x, C.y, ZONA, 0, TAU); g.fill(); g.stroke();
  const c = g.createRadialGradient(C.x - 34, C.y - 40, 10, C.x, C.y, r); if (dead) { c.addColorStop(0, '#d6cfc4'); c.addColorStop(1, '#a8998a'); } else { c.addColorStop(0, '#fff6dd'); c.addColorStop(.75, '#f7dfae'); c.addColorStop(1, '#e8c17c'); }
  // 바늘이 닿은 자리가 살짝 눌린 막
  const d = Math.hypot(G.tip.x - C.x, G.tip.y - C.y), a0 = Math.atan2(G.tip.y - C.y, G.tip.x - C.x), dent = G.needle() ? clamp(1 - Math.abs(d - R) / 26, 0, 1) * (G.inside ? 7 : -12) : 0, shake = G.hot * 2.5;
  g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, e = Math.cos(a - a0), b = e > .8 ? (e - .8) / .2 : 0, rr = r + dent * b * b + Math.sin(a * 6 + G.t * 9) * shake + (dead ? Math.sin(a * 9) * 7 : 0); const x = C.x + Math.cos(a) * rr, y = C.y + Math.sin(a) * rr; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.fillStyle = c; g.strokeStyle = G.hot > .3 ? '#dc2626' : '#c99a4b'; g.lineWidth = 3; g.fill(); g.stroke();
  g.fillStyle = 'rgba(173,122,45,.28)'; for (const [x, y, z] of GR) { g.beginPath(); g.arc(C.x + x * (r - 14) + Math.sin(G.t * .8 + x * 9) * 2, C.y + y * (r - 14), z, 0, TAU); g.fill(); }
  if (G.nuc) { const n = G.nucleus(); nuc(g, n.x, n.y, 25, '#2563a8'); if (G.step === 'out') ring(g, n.x, n.y, G.fill); }
  if (G.neo) nuc(g, C.x, C.y, 25, DONOR[G.donor].color);
  if (G.step === 'in') { g.setLineDash([6, 6]); g.strokeStyle = '#7a5a20'; g.lineWidth = 2.5; g.beginPath(); g.arc(C.x, C.y, 27, 0, TAU); g.stroke(); g.setLineDash([]); ring(g, C.x, C.y, G.fill); }
  for (const p of G.puffs) { g.strokeStyle = `rgba(201,154,75,${1 - p.t / .9})`; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 6 + p.t * 34, 0, TAU); g.stroke(); }
}
function nuc(g, x, y, r, col) { g.globalAlpha = .9; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = r * .1; for (let i = -1; i <= 1; i++) { g.beginPath(); for (let k = 0; k <= 8; k++) { const px = x - r * .52 + k * r * .13, py = y + i * r * .34 + Math.sin(k * 1.4 + i) * r * .13; if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); } }
function ring(g, x, y, f) { if (f <= 0) return; g.strokeStyle = '#16a34a'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + TAU * f); g.stroke(); }
function needle(g, G) {
  const { x, y } = G.tip, dx = .985, dy = -.17, nx = -dy, ny = dx, L = 760, hw = 11;
  g.fillStyle = 'rgba(255,255,255,.62)'; g.strokeStyle = '#55757e'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + dx * L + nx * hw, y + dy * L + ny * hw); g.lineTo(x + dx * 26 + nx * hw, y + dy * 26 + ny * hw); g.lineTo(x, y); g.lineTo(x + dx * 8 - nx * hw, y + dy * 8 - ny * hw); g.lineTo(x + dx * L - nx * hw, y + dy * L - ny * hw); g.fill(); g.stroke();
  if (G.load) nuc(g, x + dx * 40, y + dy * 40, 10.5, G.load === 'egg' ? '#2563a8' : DONOR[G.load].color);
  g.fillStyle = '#bf5029'; g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill();
}
function gauge(g, G) {
  const x = 130, y = 440, w = 440, h = 26; g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#7b98a0'; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, 13); g.fill(); g.stroke();
  g.fillStyle = '#86efac'; g.beginPath(); g.roundRect(x + (G.zone - .075) * w, y + 2, .15 * w, h - 4, 8); g.fill();
  g.fillStyle = '#bf5029'; g.beginPath(); g.roundRect(x + G.mark * w - 4, y - 7, 8, h + 14, 4); g.fill();
  g.font = '34px sans-serif'; g.fillText('⚡', C.x + ZONA + 40, C.y - 30); g.fillText('⚡', C.x + ZONA + 40, C.y + 34);
}
const lab = (g, t, x, y, c = '#33474c', z = 19) => { g.fillStyle = c; g.font = `700 ${z}px ${FONT}`; g.fillText(t, x, y); };
function dish(g, x, y, r) { g.fillStyle = 'rgba(255,255,255,.7)'; g.strokeStyle = '#8fb0b7'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r - 9, 0, TAU); g.stroke(); }
function pick(g, G) {
  dish(g, 190, 250, 132); dish(g, 510, 250, 132);
  const c = g.createRadialGradient(170, 225, 8, 190, 250, 72); c.addColorStop(0, '#fff6dd'); c.addColorStop(1, '#eccb8b'); g.fillStyle = c; g.strokeStyle = '#c99a4b'; g.lineWidth = 3; g.beginPath(); g.arc(190, 250, 72, 0, TAU); g.fill(); g.stroke(); nuc(g, 206, 238, 19, '#2563a8');
  const D = DONOR[G.donor] || { name: '', face: '❓', color: '#a5a296' }; for (let i = 0; G.donor && i < 9; i++) { const a = i * 2.4 + .4, r = 27 * Math.sqrt(i) + 6, x = 510 + Math.cos(a) * r, y = 250 + Math.sin(a) * r; g.fillStyle = '#fde8df'; g.strokeStyle = '#d8a48f'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 23, 18, a, 0, TAU); g.fill(); g.stroke(); nuc(g, x, y, 8, D.color); }
  g.font = '40px sans-serif'; g.fillText('🐕', 190, 82); g.fillText(D.face, 510, 82);
  lab(g, '개의 난자', 190, 420); lab(g, G.donor ? `${D.name}의 세포` : '핵을 줄 세포', 510, 420); lab(g, '핵을 빼요', 190, 448, '#5f777d', 16); lab(g, '핵(설계도)을 꺼내요', 510, 448, '#5f777d', 16);
  g.strokeStyle = '#bf5029'; g.lineWidth = 4; g.beginPath(); g.moveTo(374, 250); g.lineTo(330, 250); g.moveTo(342, 238); g.lineTo(330, 250); g.lineTo(342, 262); g.stroke();
}
function grow(g, G) {
  const t = G.step === 'born' ? 9 : G.st, n = Math.min(16, 2 ** Math.floor(t / .7)), D = DONOR[G.donor];
  if (t < 3.7) {
    dish(g, 350, 250, 190); const r = [84, 62, 50, 41, 34][Math.log2(n)], P = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
    const at = i => { if (n === 1) return [0, 0]; if (n === 2) return P[i + 1].map(v => v * r * .86); const a = i * (TAU / (n === 4 ? 4 : 1)) + .5, k = n === 4 ? r * 1.15 : 0; if (n === 4) return [Math.cos(a) * k, Math.sin(a) * k]; const b = i * 2.4, q = r * .98 * Math.sqrt(i + .35); return [Math.cos(b) * q, Math.sin(b) * q]; };
    for (let i = 0; i < n; i++) { const [x, y] = at(i), z = 1 + .03 * Math.sin(G.t * 5 + i); g.fillStyle = '#f9e3b6'; g.strokeStyle = '#c99a4b'; g.lineWidth = 2.5; g.beginPath(); g.arc(350 + x, 250 + y, r * z, 0, TAU); g.fill(); g.stroke(); nuc(g, 350 + x, 250 + y, r * .34, D.color); }
    lab(g, `세포 ${n}개`, 350, 470, '#33474c', 22); return;
  }
  const e = clamp((t - 3.7) / .6, 0, 1); g.textBaseline = 'middle'; g.globalAlpha = e;
  g.font = '150px sans-serif'; g.fillText('🐕', G.step === 'born' ? 215 : 350, 236); lab(g, '어미 개', G.step === 'born' ? 215 : 350, 352, '#33474c', 22); g.globalAlpha = 1;
  if (G.step === 'born') { const z = Math.min(1, G.st * 3), b = 1 + Math.sin(Math.min(G.st, 1) * Math.PI) * .18; g.save(); g.translate(490, 240); g.scale(z * b, z * b); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 88, 0, TAU); g.fill(); g.font = '116px sans-serif'; g.fillText(D.face, 0, 8); g.restore(); lab(g, `${D.name} 새끼`, 490, 352, '#bf5029', 24); }
}
