/* 기술 실습실 · 생명기술 › 생명공학 연구소 ① 핵이식 (현미경 게임)
   바늘을 천천히 움직여 난자의 핵을 빼고, 체세포의 핵을 넣고, 전기 자극을 준다.
   개의 난자에 늑대의 핵을 넣던 것을 양으로 바꿨다(복제 양 돌리와 같은 방법). 계산(update)과 그림(draw)을 나눠서 화면 없이도 시험할 수 있다. 좌표는 700×504 기준 */
import { sheepFace, sheepBody } from './sheep.js';
export const W = 700, H = 504;
export const DONOR = { white: { name: '흰 얼굴 양', color: '#d9480f' }, black: { name: '검은 얼굴 양', color: '#7c5cff' } };
const EGG = '#2563a8', C = { x: 312, y: 258 }, R = 122, ZONA = 150, SAFE = 150, HOLD = 1.3, TAU = Math.PI * 2;
const FONT = 'Pretendard, "Malgun Gothic", sans-serif', clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const STEP = { pick: '', out: '파란 핵에 바늘 끝을 대고 기다려요', pull: '핵을 잡았어요! 바늘을 밖으로 천천히 빼요', in: '점선 원 안에 바늘 끝을 대고 기다려요', pull2: '핵을 넣었어요! 바늘을 밖으로 천천히 빼요', zap: '표시가 초록 칸에 올 때 전기를 줘요', grow: '난자가 나뉘며 자라고 있어요', ready: '이제 어미 양에게 옮겨요', carry: '어미 양 배 속에서 자라고 있어요', born: '', dead: '' };

/* on: { step(이름), dead(), born(donor, 생존력), miss() } */
export function cloneGame(on = {}) {
  const G = { step: 'pick', donor: null, life: 100, t: 0, st: 0, tip: { x: 640, y: 200 }, aim: { x: 640, y: 200 }, v: 0, fill: 0, inside: false, load: null, nuc: true, neo: false, mark: 0, zone: .5, hot: 0, puffs: [], loss: { n: 0, t: 9 } };
  const to = s => { G.step = s; G.st = 0; G.fill = 0; if (on.step) on.step(s); };
  const hurt = d => { if (G.step === 'dead') return; if (G.loss.t > .8) G.loss.n = 0; G.loss.n += d; G.loss.t = 0; G.life = Math.max(0, G.life - d); if (G.life <= 0) { to('dead'); if (on.dead) on.dead(); } };
  G.nucleus = () => ({ x: C.x + 44 * Math.sin(G.t * .62 + .8), y: C.y + 46 * Math.cos(G.t * .47) });
  G.start = donor => { Object.assign(G, { donor, life: 100, t: 0, tip: { x: 640, y: 200 }, aim: { x: 640, y: 200 }, v: 0, inside: false, load: null, nuc: true, neo: false, hot: 0, puffs: [], loss: { n: 0, t: 9 }, zone: .28 + Math.random() * .44 }); to('out'); };
  G.stop = () => to('pick');
  G.busy = () => ['out', 'pull', 'in', 'pull2', 'zap', 'grow', 'ready', 'carry'].includes(G.step);
  G.needle = () => ['out', 'pull', 'in', 'pull2'].includes(G.step);
  G.move = (x, y) => { G.aim.x = clamp(x, 120, 690); G.aim.y = clamp(y, 20, 490); };
  G.shift = (dx, dy) => G.move(G.aim.x + dx, G.aim.y + dy);
  G.zap = () => { if (G.step !== 'zap') return; if (Math.abs(G.mark - G.zone) < .075) to('grow'); else { hurt(12); if (G.step === 'zap' && on.miss) on.miss(); } };
  G.carry = () => { if (G.step === 'ready') to('carry'); };
  G.update = dt => {
    G.t += dt; G.st += dt; G.hot = Math.max(0, G.hot - dt * 2.5); G.loss.t += dt; G.puffs = G.puffs.filter(p => (p.t += dt) < .9);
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
    else if (G.step === 'grow' && G.st > 3.6) to('ready');
    else if (G.step === 'carry' && G.st > 2.2) { to('born'); if (on.born) on.born(G.donor, Math.ceil(G.life)); }
  };
  return G;
}
export const starOf = life => (life >= 80 ? 3 : life >= 50 ? 2 : 1), toneOf = life => ['#dc2626', '#c2570c', '#15803d'][starOf(life) - 1];

/* ---------- 그림 ---------- */
const GR = Array.from({ length: 70 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + .5) / 70); return [Math.cos(a) * r, Math.sin(a) * r, 1.2 + (i * 7 % 5) * .5]; });
export function drawCell(g, w, h, G) {
  const s = Math.min(w / W, h / H); g.setTransform(1, 0, 0, 1, 0, 0);
  const bg = g.createRadialGradient(w / 2, h / 2, h * .1, w / 2, h / 2, w * .62); bg.addColorStop(0, '#eef6f6'); bg.addColorStop(.7, '#d3e4e6'); bg.addColorStop(1, '#a9c4c9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.setTransform(s, 0, 0, s, (w - W * s) / 2, (h - H * s) / 2); g.lineCap = 'round'; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (G.step === 'pick') return pick(g, G);
  if (['grow', 'ready', 'carry', 'born'].includes(G.step)) return grow(g, G);
  // 붙잡는 유리관
  g.fillStyle = 'rgba(255,255,255,.55)'; g.strokeStyle = '#7b98a0'; g.lineWidth = 3; g.beginPath(); g.moveTo(-60, C.y - 46); g.lineTo(C.x - ZONA - 10, C.y - 46); g.quadraticCurveTo(C.x - ZONA + 14, C.y - 40, C.x - ZONA + 6, C.y - 14); g.lineTo(C.x - ZONA + 6, C.y + 14); g.quadraticCurveTo(C.x - ZONA + 14, C.y + 40, C.x - ZONA - 10, C.y + 46); g.lineTo(-60, C.y + 46); g.fill(); g.stroke();
  egg(g, G);
  if (G.needle()) { needle(g, G); hint(g, G); }
  if (G.step === 'zap') gauge(g, G);
  if (G.step !== 'dead') lifeTag(g, G); lossTag(g, G);
}
/* 난자 상태: 별을 정하는 것이라 난자 바로 밑에 붙여 두고, 깎이면 바늘 옆에 얼마나 깎였는지 띄운다 */
const px = (g, n, min) => Math.max(n, min * (devicePixelRatio > 1 ? Math.min(2, devicePixelRatio) : 1) / g.getTransform().a);
function lifeTag(g, G) { const p = Math.ceil(G.life), hot = G.hot > .3; balloon(g, hot ? '천천히!' : G.small ? `${p}%` : `난자 상태 ${p}%`, C.x + (hot ? Math.sin(G.t * 45) * 4 : 0), C.y + ZONA, hot ? '#dc2626' : toneOf(p), px(g, 20, 13)); }
function lossTag(g, G) {
  const { n, t } = G.loss, v = Math.round(n); if (t > 1.1 || !v) return; const z = px(g, 32, 17), nd = G.needle(), x = nd ? clamp(G.tip.x - 8, 60, W - 60) : C.x, y = (nd ? G.tip.y : C.y) - z * 1.3 - t * 26;
  g.globalAlpha = clamp((1.1 - t) * 2.5, 0, 1); g.font = `800 ${z}px ${FONT}`; g.lineWidth = z * .26; g.strokeStyle = '#fff'; g.strokeText(`-${v}%`, x, y); g.fillStyle = '#dc2626'; g.fillText(`-${v}%`, x, y); g.globalAlpha = 1;
}
/* 지금 할 일을 판 위에서 바로 보여 주는 표시. G.wait: 아직 바늘을 잡지 않았을 때의 말 */
function hint(g, G) {
  const p = .5 + .5 * Math.sin(G.t * 5); g.lineWidth = 4;
  if (G.wait) { g.strokeStyle = `rgba(191,80,41,${.95 - p * .5})`; g.beginPath(); g.arc(G.tip.x, G.tip.y, 18 + p * 10, 0, TAU); g.stroke(); return G.touch ? balloon(g, G.wait, W / 2, 470) : balloon(g, G.wait, G.tip.x - 20, G.tip.y + (G.tip.y > 390 ? -58 : 60)); }
  if (G.step === 'out' && !G.fill) { const n = G.nucleus(); g.strokeStyle = `rgba(191,80,41,${.95 - p * .5})`; g.beginPath(); g.arc(n.x, n.y, 32 + p * 7, 0, TAU); g.stroke(); }
  if (G.step === 'pull' || G.step === 'pull2') { const x = C.x + ZONA - 20 + p * 14; g.lineWidth = 7; arrow(g, x, C.y + 96, x + 88, C.y + 82, 15); balloon(g, '밖으로 천천히', C.x + ZONA + 60, C.y + 132); }
}
function balloon(g, t, x, y, c = '#bf5029', z = px(g, 18, 12.5)) { const h = z * 1.9; g.font = `700 ${z}px ${FONT}`; const w = g.measureText(t).width + z * 1.5; x = clamp(x, w / 2 + 6, W - w / 2 - 6); g.fillStyle = c; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.fillStyle = '#fff'; g.fillText(t, x, y + 1); } // 휴대폰에서도 12.5px보다 작아지지 않게
const fade = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
function egg(g, G) {
  const dead = G.step === 'dead', bad = 1 - G.life / 100, q = dead ? Math.max(.72, 1 - G.st * .5) : 1 - bad * .1, r = R * q; // 상할수록 색이 바래고 쪼그라든다
  g.fillStyle = 'rgba(255,255,255,.5)'; g.strokeStyle = '#8fb0b7'; g.lineWidth = 2.5; g.beginPath(); g.arc(C.x, C.y, ZONA, 0, TAU); g.fill(); g.stroke();
  const c = g.createRadialGradient(C.x - 34, C.y - 40, 10, C.x, C.y, r); if (dead) { c.addColorStop(0, '#d6cfc4'); c.addColorStop(1, '#a8998a'); } else { c.addColorStop(0, fade('#fff6dd', '#e2dace', bad)); c.addColorStop(.75, fade('#f7dfae', '#cdc0ab', bad)); c.addColorStop(1, fade('#e8c17c', '#b0a08c', bad)); }
  // 바늘이 닿은 자리가 살짝 눌린 막
  const d = Math.hypot(G.tip.x - C.x, G.tip.y - C.y), a0 = Math.atan2(G.tip.y - C.y, G.tip.x - C.x), dent = G.needle() ? clamp(1 - Math.abs(d - R) / 26, 0, 1) * (G.inside ? 7 : -12) : 0, shake = G.hot * 2.5;
  g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, e = Math.cos(a - a0), b = e > .8 ? (e - .8) / .2 : 0, rr = r + dent * b * b + Math.sin(a * 6 + G.t * 9) * shake + Math.sin(a * 9) * (dead ? 7 : bad * 6); const x = C.x + Math.cos(a) * rr, y = C.y + Math.sin(a) * rr; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.fillStyle = c; g.strokeStyle = G.hot > .3 ? '#dc2626' : '#c99a4b'; g.lineWidth = 3; g.fill(); g.stroke();
  g.fillStyle = 'rgba(173,122,45,.28)'; for (const [x, y, z] of GR) { g.beginPath(); g.arc(C.x + x * (r - 14) + Math.sin(G.t * .8 + x * 9) * 2, C.y + y * (r - 14), z, 0, TAU); g.fill(); }
  if (G.nuc) { const n = G.nucleus(); nuc(g, n.x, n.y, 25, EGG); if (G.step === 'out') ring(g, n.x, n.y, G.fill); }
  if (G.neo) nuc(g, C.x, C.y, 25, DONOR[G.donor].color);
  if (G.step === 'in') { g.setLineDash([6, 6]); g.strokeStyle = '#7a5a20'; g.lineWidth = 2.5; g.beginPath(); g.arc(C.x, C.y, 27, 0, TAU); g.stroke(); g.setLineDash([]); ring(g, C.x, C.y, G.fill); }
  for (const p of G.puffs) { g.strokeStyle = `rgba(201,154,75,${1 - p.t / .9})`; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 6 + p.t * 34, 0, TAU); g.stroke(); }
}
function nuc(g, x, y, r, col) { g.globalAlpha = .9; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = r * .1; for (let i = -1; i <= 1; i++) { g.beginPath(); for (let k = 0; k <= 8; k++) { const px = x - r * .52 + k * r * .13, py = y + i * r * .34 + Math.sin(k * 1.4 + i) * r * .13; if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); } }
function ring(g, x, y, f) { if (f <= 0) return; g.strokeStyle = '#16a34a'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + TAU * f); g.stroke(); }
function needle(g, G) {
  const { x, y } = G.tip, dx = .985, dy = -.17, nx = -dy, ny = dx, L = 760, hw = 11;
  g.fillStyle = 'rgba(255,255,255,.62)'; g.strokeStyle = '#55757e'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + dx * L + nx * hw, y + dy * L + ny * hw); g.lineTo(x + dx * 26 + nx * hw, y + dy * 26 + ny * hw); g.lineTo(x, y); g.lineTo(x + dx * 8 - nx * hw, y + dy * 8 - ny * hw); g.lineTo(x + dx * L - nx * hw, y + dy * L - ny * hw); g.fill(); g.stroke();
  if (G.load) nuc(g, x + dx * 40, y + dy * 40, 10.5, G.load === 'egg' ? EGG : DONOR[G.load].color);
  g.fillStyle = '#bf5029'; g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill();
}
function gauge(g, G) {
  const x = 130, y = 456, w = 440, h = 26; g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#7b98a0'; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, 13); g.fill(); g.stroke();
  g.fillStyle = '#86efac'; g.beginPath(); g.roundRect(x + (G.zone - .075) * w, y + 2, .15 * w, h - 4, 8); g.fill();
  g.fillStyle = '#bf5029'; g.beginPath(); g.roundRect(x + G.mark * w - 4, y - 7, 8, h + 14, 4); g.fill();
  g.font = '34px sans-serif'; g.fillText('⚡', C.x + ZONA + 40, C.y - 30); g.fillText('⚡', C.x + ZONA + 40, C.y + 34);
}
const lab = (g, t, x, y, c = '#33474c', z = 19) => { g.fillStyle = c; g.font = `700 ${z}px ${FONT}`; g.fillText(t, x, y); };
function dish(g, x, y, r) { g.fillStyle = 'rgba(255,255,255,.7)'; g.strokeStyle = '#8fb0b7'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r - 9, 0, TAU); g.stroke(); }
const arrow = (g, x1, y1, x2, y2, z = 12) => { const a = Math.atan2(y2 - y1, x2 - x1); g.strokeStyle = '#bf5029'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); for (const d of [-.6, .6]) { g.moveTo(x2 - z * 1.4 * Math.cos(a + d), y2 - z * 1.4 * Math.sin(a + d)); g.lineTo(x2, y2); } g.stroke(); };
function smallEgg(g, x, y, r) { const c = g.createRadialGradient(x - r * .28, y - r * .35, r * .1, x, y, r); c.addColorStop(0, '#fff6dd'); c.addColorStop(1, '#eccb8b'); g.fillStyle = c; g.strokeStyle = '#c99a4b'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); }
function pick(g, G) {
  dish(g, 190, 250, 132); dish(g, 510, 250, 132); smallEgg(g, 190, 250, 72); nuc(g, 206, 238, 19, EGG);
  const D = DONOR[G.donor]; for (let i = 0; D && i < 9; i++) { const a = i * 2.4 + .4, r = 27 * Math.sqrt(i) + 6, x = 510 + Math.cos(a) * r, y = 250 + Math.sin(a) * r; g.fillStyle = '#fde8df'; g.strokeStyle = '#d8a48f'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 23, 18, a, 0, TAU); g.fill(); g.stroke(); nuc(g, x, y, 8, D.color); }
  sheepFace(g, 190, 66, .82, 'black'); if (D) sheepFace(g, 510, 66, .82, G.donor); else { g.font = '40px sans-serif'; g.fillText('❓', 510, 74); }
  lab(g, '검은 얼굴 양의 난자', 190, 416); lab(g, D ? `${D.name}의 세포` : '핵을 줄 세포', 510, 416); lab(g, '핵을 빼요', 190, 444, '#5f777d', 16); lab(g, '핵(설계도)을 꺼내요', 510, 444, '#5f777d', 16);
  g.lineWidth = 4; arrow(g, 374, 250, 330, 250);
}
function cells(g, G, n) {
  const D = DONOR[G.donor], r = [84, 62, 50, 41, 34][Math.log2(n)]; dish(g, 350, 250, 190);
  const at = i => { if (n === 1) return [0, 0]; if (n === 2) return [(i ? -1 : 1) * r * .86, 0]; if (n === 4) { const a = i * TAU / 4 + .5; return [Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15]; } const b = i * 2.4, q = r * .98 * Math.sqrt(i + .35); return [Math.cos(b) * q, Math.sin(b) * q]; };
  for (let i = 0; i < n; i++) { const [x, y] = at(i), z = 1 + .03 * Math.sin(G.t * 5 + i); g.fillStyle = '#f9e3b6'; g.strokeStyle = '#c99a4b'; g.lineWidth = 2.5; g.beginPath(); g.arc(350 + x, 250 + y, r * z, 0, TAU); g.fill(); g.stroke(); nuc(g, 350 + x, 250 + y, r * .34, D.color); }
}
function grow(g, G) {
  if (G.step === 'grow' || G.step === 'ready') { const n = G.step === 'ready' ? 16 : Math.min(16, 2 ** Math.floor(G.st / .7)); cells(g, G, n); return lab(g, `세포 ${n}개`, 350, 470, '#33474c', 22); }
  g.fillStyle = 'rgba(120,150,110,.28)'; g.beginPath(); g.ellipse(350, 372, 330, 34, 0, 0, TAU); g.fill();
  if (G.step === 'carry') { // 배 속에서 자라는 중
    sheepBody(g, 340, 250, 1.55, 'black'); const z = 24 + G.st * 9 + Math.sin(G.t * 6) * 1.5; g.fillStyle = 'rgba(253,232,223,.96)'; g.strokeStyle = '#e39a83'; g.lineWidth = 3; g.beginPath(); g.arc(376, 258, z, 0, TAU); g.fill(); g.stroke(); nuc(g, 376, 258, z * .45, DONOR[G.donor].color);
    return lab(g, '어미 양', 350, 432, '#33474c', 24);
  }
  const f = G.small ? 34 : 24; if (G.small) { g.translate(77, -14); g.scale(.78, .78); } // 휴대폰에서는 알림에 가려지지 않게 위로
  sheepBody(g, 210, 250, 1.4, 'black'); lab(g, '어미 양', 214, 96, '#33474c', f);
  const z = Math.min(1, G.st * 3), b = (1 + Math.sin(Math.min(G.st, 1) * Math.PI) * .16) * .98; g.save(); g.translate(510, 364); g.scale(z * b, z * b); sheepBody(g, 0, -80, 1, G.donor); g.restore(); lab(g, `${DONOR[G.donor].name.replace(' 양', '')} 새끼 양`, 512, 178, '#bf5029', f);
}

/* ---------- 안내 창에 넣는 그림: 위 그림을 그대로 작게 그린다 ---------- */
export function art(kind, donor = 'white') {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 560; c.height = 320; g.fillStyle = '#e3eff0'; g.fillRect(0, 0, 560, 320); g.lineCap = 'round'; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const G = Object.assign(cloneGame(), { donor, t: 1.2 }), D = DONOR[donor], view = (x, y, w) => g.setTransform(560 / w, 0, 0, 560 / w, 280 - x * 560 / w, 160 - y * 560 / w);
  const cell = o => { view(370, 258, 580); Object.assign(G, o); egg(g, G); if (o.tip) needle(g, G); };
  if (kind === 'swap') { sheepFace(g, 84, 84, .95, 'black'); sheepFace(g, 476, 84, .95, 'white'); smallEgg(g, 180, 190, 82); g.setLineDash([9, 8]); g.strokeStyle = '#7a5a20'; g.lineWidth = 4; g.beginPath(); g.arc(180, 190, 30, 0, TAU); g.stroke(); g.setLineDash([]); g.lineWidth = 6; arrow(g, 336, 190, 232, 190, 14); nuc(g, 378, 190, 28, DONOR.white.color); }
  if (kind === 'choose') { for (const [x, k] of [[160, 'white'], [400, 'black']]) { g.fillStyle = '#fff'; g.strokeStyle = '#d6d2c6'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 100, 30, 200, 260, 20); g.fill(); g.stroke(); sheepFace(g, x, 122, 1.35, k); nuc(g, x, 238, 27, DONOR[k].color); } }
  if (kind === 'ready') { sheepFace(g, 70, 62, .8, 'black'); sheepFace(g, 490, 62, .8, donor); smallEgg(g, 185, 180, 92); nuc(g, 205, 164, 26, EGG); for (const [x, y] of [[372, 160], [430, 200], [370, 222]]) { g.fillStyle = '#fde8df'; g.strokeStyle = '#d8a48f'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 38, 30, .4, 0, TAU); g.fill(); g.stroke(); nuc(g, x, y, 14, D.color); } }
  if (kind === 'out') { const n = G.nucleus(); cell({ step: 'out', fill: .7, tip: n, inside: true }); balloon(g, '난자 상태 100%', C.x, C.y + ZONA - 24, toneOf(100), 32); }
  if (kind === 'empty') cell({ step: 'pull', nuc: false, load: 'egg', tip: { x: C.x + ZONA + 34, y: C.y - 26 } });
  if (kind === 'in') cell({ step: 'in', nuc: false, load: donor, fill: .7, tip: { x: C.x, y: C.y }, inside: true });
  if (kind === 'neo') { view(C.x, 258, 580); Object.assign(G, { step: 'zap', nuc: false, neo: true }); egg(g, G); }
  if (kind === 'zap') { view(350, 346, 520); Object.assign(G, { step: 'zap', nuc: false, neo: true, zone: .5, mark: .5 }); egg(g, G); gauge(g, G); }
  if (kind === 'cells') { view(350, 250, 700); cells(g, G, 16); }
  if (kind === 'mother') { sheepBody(g, 330, 150, 1.45, 'black'); smallEgg(g, 74, 236, 44); nuc(g, 74, 236, 17, D.color); g.lineWidth = 6; arrow(g, 128, 232, 214, 196, 14); }
  return `<img src="${c.toDataURL()}" alt="">`;
}
