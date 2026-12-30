/* 미래 병원 ④ AI 의사 도우미: 가슴 엑스레이에서 하얀 점 찾기. 첫 판은 혼자, 둘째 판은 AI와 함께(AI도 헛것을 짚거나 놓친다), 셋째 판은 AI 알림 기준 정하기.
   사진은 모두 그때그때 그린 그림이다(진짜 환자 사진이 아님) */
import { TAU, clamp, tx, pill, P2, box, line, dot, fill, INK, rnd, shuffle, pickOne, small } from './kit.js';

export const NAMES = ['혼자 찾기', 'AI와 함께', '알림 기준'];
const Q = 6, SEC = 15, X0 = 22, Y0 = 26, Z = 452, HIT = 34, LENS = [586, 150, 84], ROW = 7;
/* 사진 만들기: 0~1 좌표 */
const SPOTS = [[.27, .34], [.32, .5], [.25, .62], [.36, .28], [.7, .36], [.75, .52], [.66, .3], [.77, .66], [.3, .7], [.69, .47]];
function photo(kind) { // hit: 점 있음(AI 맞힘) · miss: 점 있음(AI 놓침) · false: 점 없음(AI 헛짚음) · clean
  const [a, b] = shuffle(SPOTS).slice(0, 2).map(([x, y]) => [x + rnd(-.02, .02), y + rnd(-.02, .02)]), sick = kind === 'hit' || kind === 'miss';
  return { kind, sick, spot: sick ? a : null, cross: b, pale: kind === 'miss' ? rnd(.22, .27) : pickOne([.27, .34, .45]), r: rnd(.022, .03), seed: rnd(0, 9), ai: kind === 'hit' ? { at: a, p: Math.round(rnd(78, 95)) } : kind === 'false' ? { at: b, p: Math.round(rnd(54, 66)) } : { at: null, p: Math.round(kind === 'miss' ? rnd(58, 70) : rnd(88, 97)) } };
}
function xray(o, z = 904) {
  const c = document.createElement('canvas'); c.width = c.height = z; const g = c.getContext('2d'); g.scale(z / 452, z / 452); g.lineCap = 'round'; const w = 452, sd = k => Math.sin(o.seed * 13.7 + k * 7.3);
  g.fillStyle = '#0d1418'; g.fillRect(0, 0, w, w); const body = g.createRadialGradient(226, 250, 60, 226, 250, 300); body.addColorStop(0, '#7f8d93'); body.addColorStop(.72, '#5c6a70'); body.addColorStop(1, '#11191d'); g.fillStyle = body; g.beginPath(); g.moveTo(170, 0); g.bezierCurveTo(150, 60, 20, 50, 6, 150); g.lineTo(20, 452); g.lineTo(432, 452); g.lineTo(446, 150); g.bezierCurveTo(432, 50, 302, 60, 282, 0); g.closePath(); g.fill();
  for (const q of [-1, 1]) { g.save(); g.translate(226 + q * 92, 218); const l = g.createRadialGradient(0, 0, 20, 0, 0, 170); l.addColorStop(0, '#141d22'); l.addColorStop(.75, '#1d282e'); l.addColorStop(1, '#3f4d53'); g.fillStyle = l; g.beginPath(); g.moveTo(-q * 24, -146); g.bezierCurveTo(q * 60, -160, q * 92, -20, q * 84, 128 + sd(1) * 8); g.quadraticCurveTo(q * 20, 96, -q * 52, 136); g.bezierCurveTo(-q * 62, 40, -q * 52, -120, -q * 24, -146); g.fill(); g.restore(); }
  const heart = g.createRadialGradient(252, 292, 10, 252, 292, 96); heart.addColorStop(0, 'rgba(196,208,212,.95)'); heart.addColorStop(.7, 'rgba(160,174,180,.85)'); heart.addColorStop(1, 'rgba(120,134,140,0)'); g.fillStyle = heart; g.beginPath(); g.ellipse(250, 292, 84, 88, .5, 0, TAU); g.fill(); g.fillStyle = 'rgba(196,208,212,.55)'; g.fillRect(208, 0, 36, 452); for (let k = 0; k < 13; k++) { g.fillStyle = 'rgba(230,238,240,.28)'; g.fillRect(206, 12 + k * 34, 40, 20); }
  for (const q of [-1, 1]) { for (let k = 0; k < 8; k++) { g.strokeStyle = `rgba(206,218,222,${.26 - k * .008})`; g.lineWidth = 12; g.beginPath(); g.moveTo(226 + q * 20, 62 + k * 36); g.bezierCurveTo(226 + q * 90, 28 + k * 38, 226 + q * 182, 62 + k * 42 + sd(k) * 5, 226 + q * (176 + k * 3), 126 + k * 41); g.stroke(); } g.strokeStyle = 'rgba(224,234,236,.5)'; g.lineWidth = 15; g.beginPath(); g.moveTo(226 + q * 22, 62); g.quadraticCurveTo(226 + q * 100, 34, 226 + q * 186, 66); g.stroke(); for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(190,204,208,.2)'; g.lineWidth = 3.500 - k * .35; g.beginPath(); g.moveTo(226 + q * 46, 226); g.quadraticCurveTo(226 + q * 90, 210 + (k - 2) * 30, 226 + q * (128 + sd(k) * 14), 150 + k * 44); g.stroke(); } }
  { const [x, y] = o.cross.map(v => v * w); for (const [w2, a] of [[13, .07], [8, .11], [4, .16]]) { g.strokeStyle = `rgba(222,232,235,${a})`; g.lineWidth = w2; g.beginPath(); g.moveTo(x - 30, y - 9); g.quadraticCurveTo(x, y - 6, x + 28, y + 15); g.moveTo(x - 25, y + 17); g.quadraticCurveTo(x + 2, y + 5, x + 25, y - 19); g.stroke(); } }
  if (o.spot) { const [x, y] = o.spot.map(v => v * w), r = o.r * w * 1.25, c2 = g.createRadialGradient(x, y, 0, x, y, r); c2.addColorStop(0, `rgba(240,246,247,${o.pale + .12})`); c2.addColorStop(.6, `rgba(232,240,242,${o.pale})`); c2.addColorStop(1, 'rgba(230,238,240,0)'); g.fillStyle = c2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .05; for (let k = 0; k < 5200; k++) { g.fillStyle = k % 2 ? '#fff' : '#000'; g.fillRect(Math.random() * z, Math.random() * z, 3, 3); } return c;
}
export function fresh(i, mem = {}) {
  const s = { i, go: true, t: 0, mem, n: 0, right: 0, aiOk: 0, left: SEC, mark: null, fb: null };
  if (i < 2) { s.ps = i ? [photo('hit'), ...shuffle(['hit', 'hit', 'false', 'miss', 'clean']).map(photo)] : shuffle(['hit', 'hit', 'hit', 'miss', 'clean', 'false']).map(photo); return s; }
  const d = () => Math.round(rnd(-2, 2)), low = 33 + d(); // 아픈 사람 가운데 가장 낮은 점수
  const sick = [low, 56 + d(), 74 + d(), 91 + d()], fine = [6, 11, 17, 22, 27, low + 9, low + 15, low + 28].map(v => v + (v < 28 ? Math.round(rnd(-2, 1)) : 0));
  return Object.assign(s, { cards: shuffle([...sick.map(p => ({ p, sick: true })), ...fine.map(p => ({ p }))]), cut: 60, log: [], day: null, win: false });
}
export const swipe = () => false;
const cur = s => s.ps[s.n];
export function down(s, x, y) { if (s.i > 1 || s.fb || s.n >= Q) return; const u = (x - X0) / Z, v = (y - Y0) / Z; if (u > 0 && u < 1 && v > 0 && v < 1) s.mark = [u, v]; return true; }
export function move() { } export function up() { }
export function tick(s, dt, api) {
  s.t += dt;
  if (s.i > 1) { if (s.day != null && !s.win) { s.day += dt; if (s.day > 2.4) judge(s, api); } return; }
  if (s.fb) { s.fb.t += dt; return; } if (!s.go) return;
  s.left -= dt; if (s.left <= 0) { s.left = 0; answer(s, null, api, true); }
}
function answer(s, at, api, late) {
  const o = cur(s), ok = !late && (o.spot ? !!at && Math.hypot(at[0] - o.spot[0], at[1] - o.spot[1]) * Z < HIT : !at), box2 = at && Math.hypot(at[0] - o.cross[0], at[1] - o.cross[1]) * Z < HIT; s.fb = { ok, t: 0 }; if (ok) s.right++; if (o.kind === 'hit' || o.kind === 'clean') s.aiOk++;
  const ai = s.i ? { hit: 'AI도 맞혔어요.', miss: 'AI는 놓쳤지만', false: 'AI가 잘못 짚었지만', clean: 'AI도 맞혔어요.' }[o.kind] : '';
  if (ok) api.say(s.i && (o.kind === 'miss' || o.kind === 'false') ? `${ai} 잘 찾아냈어요!` : `맞아요! ${o.spot ? '하얀 점을 찾았어요.' : '이상이 없는 사진이에요.'}`, 'ok');
  else api.tip(late ? `시간이 다 됐어요. ${o.spot ? '초록 동그라미가 하얀 점이에요.' : '이상이 없는 사진이었어요.'}` : o.spot ? (at ? '여기가 아니에요. 초록 동그라미가 하얀 점이에요.' : '놓쳤어요! 초록 동그라미에 하얀 점이 있어요.') : box2 ? '줄 두 개가 겹쳐서 밝아 보인 곳이에요. 이상이 없는 사진이에요.' : '이상이 없는 사진이었어요.');
  api.view();
}
function next(s, api) {
  s.n++; s.fb = null; s.mark = null; s.left = SEC; api.say('');
  if (s.n < Q) return api.view(); s.go = false;
  if (!s.i) { s.mem.alone = s.right; return api.finish(s.right >= 4, `혼자서 여섯 장 가운데 ${s.right}장을 맞혔어요.`); }
  s.mem.pair = s.right; s.mem.ai = s.aiOk; api.finish(s.right >= 5, `AI와 함께 여섯 장 가운데 ${s.right}장을 맞혔어요.`);
}
function judge(s, api) {
  const al = s.cards.filter(c => c.p >= s.cut).length, lost = s.cards.filter(c => c.sick && c.p < s.cut).length; s.day = null; s.log.unshift([s.cut, lost, al]);
  if (!lost && al <= ROW) { s.win = true; return api.finish(s.log.length <= 3, '', '아픈 사람을 한 명도 놓치지 않았어요!', `알림 기준을 ${s.cut}점으로 정해서 ${al}명만 다시 살펴봤어요.`); }
  api.tip(lost ? `아픈 사람을 <b>${lost}명 놓쳤어요</b>. 기준을 낮추면 더 많이 알려 줘요.` : `놓친 사람은 없지만 <b>${al}명</b>을 다시 봐야 해요. 의사가 너무 바빠요.`); api.view();
}
export const act = { none(s, _, api) { if (!s.fb) answer(s, null, api); }, cut(s, v, api) { if (s.day == null && !s.win) { s.cut = clamp(s.cut + +v, 5, 95); } } };
export function run(s, api) { if (s.i > 1) { if (s.day == null) { s.day = 0; api.say(''); api.view(); } return; } if (s.fb) return next(s, api); if (s.mark) answer(s, s.mark, api); }
export const slide = (s, v) => { if (s.day == null && !s.win) s.cut = +v; };
export const chip = s => (s.i > 1 ? `환자 12명` : `사진 ${Math.min(Q, s.n + 1)} / ${Q}`);
export function view(s, edit) {
  if (s.i > 1) return { run: edit && !s.win ? '하루 돌려 보기 ▶' : '', off: s.day != null, ctl: `<div class="md-cut"><span>AI 알림 기준</span><b id="cutV">${s.cut}점</b><button data-do="cut -1" aria-label="1점 낮추기">−</button><input type="range" id="cut" min="5" max="95" value="${s.cut}" aria-label="AI 알림 기준"${s.day != null || !edit ? ' disabled' : ''}><button data-do="cut 1" aria-label="1점 높이기">+</button></div><p class="md-how"${edit ? '' : ' hidden'}>이 점수부터 의사에게 알려요. 목표는 <b>놓친 사람 0명</b>, 알림 <b>${ROW}명 이하</b>예요.</p>` + (s.log.length ? `<table class="md-log"><tr><th>기준</th><th>놓친 사람</th><th>알림</th></tr>${s.log.slice(0, 3).map(([c, l, a]) => `<tr><td>${c}점</td><td class="${l ? 'no' : 'ok'}">${l}명</td><td class="${a > ROW ? 'no' : 'ok'}">${a}명</td></tr>`).join('')}</table>` : '') + (edit ? '<p class="md-how">⭐ 세 번 안에 찾기</p>' : '') };
  if (!edit) return { ctl: s.i ? table(s) : `<div class="md-big"><b>${s.right}</b> / ${Q}장</div>` };
  return { run: s.fb ? (s.n === Q - 1 ? '결과 보기 ▶' : '다음 사진 ▶') : '여기가 이상해요', off: !s.fb && !s.mark, ctl: `<p class="md-how">하얀 <b>동그란 점</b>이 있으면 눌러서 표시하세요. 돋보기로 확인하고 정하면 돼요.</p><div class="ct-btns"><button class="btn" data-do="none"${s.fb ? ' disabled' : ''}>이상이 없어요</button></div><div class="md-dots">${s.ps.map((_, j) => `<i class="${j < s.n || (j === s.n && s.fb) ? 'on' : j === s.n ? 'now' : ''}"></i>`).join('')}<span>맞힌 사진 <b>${s.right}</b></span></div><p class="md-how">⭐ ${Q}장 가운데 ${s.i ? 5 : 4}장 맞히기</p>` };
}
const table = s => `<table class="md-log"><tr><th>누가 봤나요</th><th>맞힌 사진</th></tr>${[['나 혼자', s.mem.alone], ['AI 혼자', s.mem.ai], ['나와 AI가 함께', s.mem.pair]].filter(r => r[1] != null).map(([n, v]) => `<tr><td>${n}</td><td><b>${v}</b> / ${Q}장</td></tr>`).join('')}</table>`;

/* ---------- 그림 ---------- */
const ring = (g, x, y, r, c, w = 5) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
function lens(g, img, at) { const [x, y, r] = LENS; g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#0d1418'; g.fill(); g.clip(); if (at) { const z = img.width, k = 2.7, w = r * 2 / k * z / Z; g.filter = 'contrast(1.25)'; g.drawImage(img, at[0] * z - w / 2, at[1] * z - w / 2, w, w, x - r, y - r, r * 2, r * 2); g.filter = 'none'; } g.restore(); ring(g, x, y, r + 3, '#e8b04a', 7); line(g, [[x + r * .74, y + r * .74], [x + r * 1.05, y + r * 1.05]], '#e8b04a', 15); if (!at) { tx(g, '돋보기', x, y, 19, '#9fb0b6'); } }
export function robo(g, x, y, z, mood) { g.save(); g.translate(x, y); g.scale(z, z); line(g, [[0, -34], [0, -48]], '#33465a', 5); dot(g, 0, -51, 6, '#f59e0b'); fill(g, box(-42, -34, 84, 62, 18), '#dbe4ec', '#33465a', 4); fill(g, box(-31, -22, 62, 36, 12), '#22384a'); for (const q of [-1, 1]) dot(g, q * 14, -5, 6, mood ? '#fbbf24' : '#5ee6b5'); g.restore(); }
export function draw(g, s) {
  g.fillStyle = '#26343b'; g.fillRect(-600, 0, 1900, 504); if (s.i > 1) return ward(g, s);
  const k = Math.min(s.n, Q - 1), o = s.ps[k]; if (!o.img) o.img = xray(o); const P = ([u, v]) => [X0 + u * Z, Y0 + v * Z];
  fill(g, box(X0 - 8, Y0 - 8, Z + 16, Z + 16, 12), '#10191d', '#5d7078', 4); g.drawImage(o.img, X0, Y0, Z, Z);
  if (s.i && o.ai.at) { const [x, y] = P(o.ai.at); g.strokeStyle = '#fbbf24'; g.lineWidth = 4; g.setLineDash([9, 6]); g.stroke(box(x - 32, y - 32, 64, 64, 8)); g.setLineDash([]); pill(g, `AI ${o.ai.p}%`, x, y - 48, '#b45309', 15, '#fff', 1); }
  if (s.mark) { const [x, y] = P(s.mark); ring(g, x, y, 22, s.fb ? (s.fb.ok ? '#4ade80' : '#f87171') : '#7dd3fc', 4); line(g, [[x - 30, y], [x - 16, y]], '#7dd3fc', 3); line(g, [[x + 16, y], [x + 30, y]], '#7dd3fc', 3); }
  if (s.fb && o.spot) { const [x, y] = P(o.spot); ring(g, x, y, 27 + Math.sin(s.t * 6) * 2, '#4ade80', 6); }
  lens(g, o.img, s.fb ? o.spot || s.mark : s.mark);
  if (s.i) { robo(g, 586, 326, 1, !!o.ai.at); const t = o.ai.at ? ['여기가', '이상해 보여요'] : ['이상한 곳을', '못 찾았어요']; if (small(g)) { tx(g, o.ai.at ? '이상해요' : '없어요', 586, 388, 18, '#fff'); tx(g, `${o.ai.p}%`, 586, 428, 15, '#fbbf24'); } else { t.forEach((w, j) => tx(g, w, 586, 378 + j * 26, 18, '#fff')); tx(g, `자신 있는 정도 ${o.ai.p}%`, 586, 434, 15, '#fbbf24'); } }
  else { (small(g) ? [['하얀 점을', 330], ['찾으세요', 368]] : [['하얀 동그란 점을', 324], ['찾아보세요', 350]]).forEach(([w, y]) => tx(g, w, 586, y, 18, '#fff')); }
  if (s.go && !s.fb) { fill(g, box(504, 460, 164, 16, 8), '#435660'); g.fillStyle = s.left < 5 ? '#f87171' : '#7dd3fc'; g.fill(box(504, 460, Math.max(10, 164 * s.left / SEC), 16, 8)); }
}
function ward(g, s) {
  const run = s.day != null ? s.day / 2.2 * 12 : 0, lo = small(g);
  s.cards.forEach((c, j) => { const x = 22 + (j % 4) * 166, y = 62 + Math.floor(j / 4) * 146, al = c.p >= s.cut, on = s.win || s.day == null || j < run; fill(g, box(x, y, 158, 134, 14), al && on ? '#fff4d6' : '#eef3f3', al && on ? '#e59b1c' : '#93a5ab', al && on ? 5 : 3);
    dot(g, x + 46, y + 50, 25, '#4a342a'); dot(g, x + 46, y + 54, 22, '#fbd9b9'); dot(g, x + 38, y + 54, 3, '#2b2b2b'); dot(g, x + 54, y + 54, 3, '#2b2b2b'); fill(g, box(x + 18, y + 78, 56, 18, 9), ['#3d9c86', '#4a8fe7', '#e4785a', '#8b6fc4'][(j * 7) % 4]);
    if (!lo) tx(g, 'AI 점수', x + 112, y + 34, 14, '#5b6b70'); tx(g, String(c.p), x + 112, y + 64, 32, al ? '#b45309' : INK); if (al && on) pill(g, s.win || lo ? '🔔' : '🔔 알림', x + (s.win ? 128 : 112), y + 104, '#e07a10', 15, '#fff', 1);
    if (s.win && (c.sick || !lo)) pill(g, lo ? '치료' : c.sick ? '치료 시작' : al ? '괜찮아요' : '건강해요', x + 50, y + 113, c.sick ? '#16a34a' : '#64748b', 14, '#fff', 1); });
}
export { photo, xray };
