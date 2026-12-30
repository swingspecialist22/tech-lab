/* 자율주행 택시 ① 센서 달기: 카메라·레이더·라이다가 무엇을 보고 못 보는지 알아보고, 택시에 달아 시험한다.
   카메라=색(어두움·안개에 약함), 레이더=거리(안개에 강함, 모양·색 모름), 라이다=모양(밤에 강함, 짙은 안개에 약함). 값은 알기 쉽게 줄인 것 */
import { TAU, clamp, tx, pill, P2, box, line, dot, fill, INK, pickOne, shuffle, meter, small, cab, dummy, carton, lamp, road, night, fog, mark, RY } from './art.js';

export const NAMES = ['센서 수첩', '사방 보기', '시험 주행'];
export const SEN = { cam: { n: '카메라', p: 2, c: '#e08a00', a: 134, r: 205, say: '빛으로 사진을 찍어요' }, rad: { n: '레이더', p: 3, c: '#2563eb', a: 84, r: 235, say: '전파를 쏘아요' }, lid: { n: '라이다', p: 6, c: '#0f9d58', a: 360, r: 232, say: '레이저 빛을 쏘아요' } };
const KS = ['cam', 'rad', 'lid'], COL = [['night', '밤'], ['fog', '안개'], ['color', '신호등 색']], SEE = { cam: { day: 1, night: .3, fog: .25 }, rad: { day: 1, night: 1, fog: 1 }, lid: { day: 1, night: 1, fog: .3 } };
const sees = (k, w) => (w === 'color' ? k === 'cam' : SEE[k][w] > .5);

/* ---------- 달 자리 ---------- */
const CX = 330, CY = 252, SP = { win: { n: '유리창', x: CX + 42, y: CY, a: 0 }, bump: { n: '앞 범퍼', x: CX + 92, y: CY, a: 0 }, left: { n: '왼쪽', x: CX - 4, y: CY - 44, a: -90 }, right: { n: '오른쪽', x: CX - 4, y: CY + 44, a: 90 }, back: { n: '뒤', x: CX - 92, y: CY, a: 180 }, roof: { n: '지붕', x: CX - 16, y: CY, a: 0 } };
const BUDGET = [0, 10, 14], STAR = [0, 8, 12], none = () => ({ win: null, bump: null, left: null, right: null, back: null, roof: null });
const cost = s => Object.values(s.fit).reduce((t, k) => t + (k ? SEN[k].p : 0), 0);
const spotAt = (deg, k = 1) => { const a = deg / 360 * TAU; return [CX + Math.cos(a) * 205 * k, CY + Math.sin(a) * 158 * k]; };
/* (x, y)를 볼 수 있는 센서 */
function seen(fit, x, y, w = 'day', only) { for (const p in fit) { const k = fit[p]; if (!k || (only && k !== only)) continue; const q = SP[p], s = SEN[k], dx = x - q.x, dy = y - q.y; if (Math.hypot(dx, dy) > s.r * SEE[k][w]) continue; if (s.a < 360) { let d = Math.atan2(dy, dx) / TAU * 360 - q.a; d = ((d + 540) % 360) - 180; if (Math.abs(d) > s.a / 2) continue; } return k; } return null; }
export const around = (fit, w) => { let n = 0; for (let i = 0; i < 72; i++) if (seen(fit, ...spotAt(i * 5), w)) n++; return Math.round(n / 72 * 100); };
const EIGHT = [0, 45, 90, 135, 180, 225, 270, 315], SIDE = ['앞', '오른쪽 앞', '오른쪽', '오른쪽 뒤', '뒤', '왼쪽 뒤', '왼쪽', '왼쪽 앞'];
/* 시험 주행 세 장면: 무엇이 어디서 나오는지 */
const TEST = [{ w: 'day', n: '낮, 빨간 신호등', sees: f => !!(f.win === 'cam' || f.bump === 'cam'), no: '낮: 신호등이 <b>무슨 색인지</b> 몰랐어요.', at: [[0, 'lamp']] }, { w: 'night', n: '밤, 양옆의 인형', at: [[-75, 'dummy'], [75, 'dummy']], no: '밤: 깜깜한 옆에서 나온 인형을 <b>못 봤어요</b>.' }, { w: 'fog', n: '안개, 앞의 상자', at: [[0, 'box']], no: '안개: 앞에 있는 상자를 <b>못 봤어요</b>.' }];
const pass = (f, t) => (t.sees ? t.sees(f) : t.at.every(([d]) => seen(f, ...spotAt(d, .8), t.w)));

export function fresh(i) {
  if (!i) return { i, cells: {}, at: null, lane: 1, light: 'red', miss: 0, t: 0 };
  return { i, fit: none(), pen: 'cam', play: null, last: null, res: null, t: 0, off: 0 };
}
const DUR = [0, 2.6, 2.7];
export function tick(s, dt, api) {
  s.t += dt; const p = s.play; if (!p) return; p.t += dt; if (s.i === 2 && !(p.ok[p.n] && p.t > .9)) s.off += dt * 190;
  if (p.t < DUR[s.i]) return; if (s.i === 2 && p.n < 2) { p.n++; p.t = 0; if (!p.re) { s.res[p.n - 1] = p.ok[p.n - 1]; api.view(); } return; }
  s.play = null; if (p.re) return;
  const c = cost(s);
  if (s.i === 1) { const bad = EIGHT.findIndex(d => !seen(s.fit, ...spotAt(d))); if (!p.all) { api.tip(bad >= 0 ? `<b>${SIDE[bad]}</b>에서 온 인형을 못 봤어요. 빈 곳을 채워 보세요.` : around(s.fit) < 100 ? '인형은 다 봤지만 <b>빈틈</b>이 남아 있어요.' : '둘레는 다 보이는데 <b>신호등 색</b>을 볼 센서가 앞에 없어요.'); api.view(); } else api.finish(c <= STAR[1], `빈틈없이 다 보여요! 코인 ${c}개를 썼어요.`); return; }
  s.res[2] = p.ok[2]; if (p.ok.every(Boolean)) api.finish(c <= STAR[2], '', '낮, 밤, 안개 시험을 모두 지났어요!', `센서 ${Object.values(s.fit).filter(Boolean).length}개를 코인 ${c}개로 달아 세 시험을 지났어요.`);
  else { api.tip(TEST[p.ok.indexOf(false)].no); api.view(); }
}
export const act = {
  see(s, v) { const [k, w] = v.split('-'); s.at = { k, w }; if (!s.cells[v]) { s.lane = pickOne([0, 1, 2].filter(q => q !== s.lane)); s.light = pickOne(['red', 'green']); } },
  ans(s, v, api) {
    const { k, w } = s.at, key = `${k}-${w}`, ok = sees(k, w), right = w === 'color' ? (ok ? s.light : 'no') : ok ? String(s.lane) : 'no'; if (s.cells[key]) return;
    if (v !== right) { s.miss++; return api.tip(right === 'no' ? '화면에 정말 보이나요? 안 보이면 <b>안 보여요</b>를 고르세요.' : w === 'color' ? '신호등에 <b>불이 들어온 칸</b>을 다시 보세요.' : '화면에서 <b>인형이 있는 쪽</b>을 다시 찾아보세요.'); }
    s.cells[key] = ok ? 'o' : 'x'; api.say(`${SEN[k].n}는 ${w === 'color' ? (ok ? '색을 알아봐요!' : '색을 몰라요.') : ok ? `${w === 'night' ? '깜깜한 밤' : '짙은 안개'}에도 찾았어요!` : `${w === 'night' ? '깜깜한 밤' : '짙은 안개'}에는 못 봐요.`}`, 'ok');
    if (Object.keys(s.cells).length === 9) api.finish(s.miss <= 2, '수첩을 다 채웠어요! 센서마다 잘 보는 것이 달라요.');
  },
  pen(s, v) { s.pen = v; }, wipe(s) { if (!s.play) { s.fit = none(); s.res = null; } }
};
export function down(s, x, y, api) {
  if (!s.i || s.play) return; let p = null, m = 34; for (const k in SP) { const d = Math.hypot(SP[k].x - x, SP[k].y - y); if (d < m) { m = d; p = k; } } if (!p) return; api.say('');
  if (s.fit[p] === s.pen) { s.fit[p] = null; return; }
  if (s.pen === 'lid' && p !== 'roof') return api.tip('라이다는 사방을 보니까 <b>지붕</b>에 달아요.'); if (s.pen !== 'lid' && p === 'roof') return api.tip('지붕은 <b>라이다</b> 자리예요.');
  const c = cost(s) - (s.fit[p] ? SEN[s.fit[p]].p : 0) + SEN[s.pen].p; if (c > BUDGET[s.i]) return api.tip(`코인이 모자라요. 다른 센서를 떼면 달 수 있어요.`);
  s.fit[p] = s.pen;
}
const start = s => (s.i === 1 ? { t: 0, all: around(s.fit) === 100 && (s.fit.win === 'cam' || s.fit.bump === 'cam'), fit: { ...s.fit } } : { t: 0, n: 0, ok: TEST.map(t => pass(s.fit, t)), fit: { ...s.fit } });
export const run = s => { s.play = start(s); s.last = s.play; s.res = []; };
export const again = s => !!(s.last && !s.play), replay = s => { s.play = { ...s.last, t: 0, n: 0, re: 1 }; };
export const chip = s => (!s.i ? `수첩 ${Object.keys(s.cells).length} / 9` : s.play ? (s.i === 2 ? TEST[s.play.n].n : '시험하는 중') : `코인 ${cost(s)} / ${BUDGET[s.i]}`);

export function view(s, edit) {
  if (!s.i) {
    const a = s.at, key = a && `${a.k}-${a.w}`, open = a && !s.cells[key] && edit, Q = a && (a.w === 'color' ? [['red', '빨간불'], ['green', '초록불'], ['no', '안 보여요']] : [['0', '왼쪽'], ['1', '가운데'], ['2', '오른쪽'], ['no', '안 보여요']]);
    return { ctl: `<table class="tx-book"><tr><th></th>${COL.map(c => `<th>${c[1]}</th>`).join('')}</tr>${KS.map(k => `<tr><th>${SEN[k].n}</th>${COL.map(([w]) => { const q = `${k}-${w}`, c = s.cells[q]; return `<td><button data-do="see ${q}" class="${key === q ? 'on ' : ''}${c || ''}" aria-label="${SEN[k].n} ${w}">${c === 'o' ? '○' : c === 'x' ? '✕' : '?'}</button></td>`; }).join('')}</tr>`).join('')}</table>` + (open ? `<p class="md-l">${a.w === 'color' ? '신호등이 무슨 색인가요?' : '풍선 인형이 어디에 있나요?'}</p><div class="md-opt">${Q.map(([v, t]) => `<button data-do="ans ${v}">${t}</button>`).join('')}</div>` : edit ? '<p class="md-how">물음표를 눌러 센서가 본 화면을 보세요.</p>' : '') + '<p class="md-how">⭐ 실수 두 번까지</p>' };
  }
  const c = cost(s), v = around(s.fit), off = !!s.play || !edit;
  return { run: edit ? (s.i === 1 ? '인형 시험 ▶' : '시험 주행 ▶') : '', off: !!s.play || !c, ctl: `<p class="md-l">달 센서를 고르세요</p><div class="md-opt tx-pen">${KS.map(k => `<button data-do="pen ${k}" class="${s.pen === k ? 'on' : ''}" style="--c:${SEN[k].c}"${off ? ' disabled' : ''}><b>${SEN[k].n}</b><small>${SEN[k].p}코인</small></button>`).join('')}</div>` + (s.i === 1 ? meter('보이는 둘레', v, 100).replace('⭐ 100%부터', '목표 100%').replace('class="md-m"', 'class="md-m tx-gap"') : `<ul class="tx-res">${TEST.map((t, j) => { const r = s.res && s.res[j] != null ? s.res[j] : null; return `<li class="${r == null ? '' : r ? 'ok' : 'no'}">${r == null ? '·' : r ? '✓' : '✕'} ${t.n}</li>`; }).join('')}</ul>`) + `<p class="md-how">택시의 <b>동그란 자리</b>를 누르면 달고, 다시 누르면 떼요.${s.i === 1 ? ' 앞에서는 <b>신호등 색</b>도 봐야 해요.' : ''}</p><p class="md-how">⭐ 코인 ${STAR[s.i]}개까지</p>` };
}

/* ---------- 그림: 센서가 본 화면 ---------- */
const PX = [0, 1, 2].map(q => 350 + (q - 1) * 128), PY = 372;
export function street(g) { const c = g.createLinearGradient(0, 58, 0, 232); c.addColorStop(0, '#9fd0f0'); c.addColorStop(1, '#e3f2f8'); g.fillStyle = c; g.fillRect(0, 50, 700, 190); g.fillStyle = '#a9cf96'; g.fillRect(0, 228, 700, 280); fill(g, P2(p => { p.moveTo(332, 228); p.lineTo(368, 228); p.lineTo(760, 504); p.lineTo(-60, 504); p.closePath(); }), '#69737a'); for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { const a = (i / 5) ** 1.6, b = ((i + .5) / 5) ** 1.6; fill(g, P2(p => { p.moveTo(350 + q * (6 + a * 130), 228 + a * 276); p.lineTo(350 + q * (8 + a * 138), 228 + a * 276); p.lineTo(350 + q * (8 + b * 142), 228 + b * 276); p.lineTo(350 + q * (6 + b * 128), 228 + b * 276); }), '#f3f1e7'); } for (const [x, z] of [[96, 1], [168, .62], [214, .4], [604, .9], [530, .55], [484, .36]]) { g.fillStyle = '#8a6743'; g.fillRect(x - 5 * z, 246 - 6 * z + 34 * z, 10 * z, 36 * z); dot(g, x, 232 + 16 * z, 38 * z, '#5aa469'); } }
const post = (g, c) => { line(g, [[590, 330], [590, 104], [486, 104]], c, 9); };
export function screen(g, k, w, lane, light, T) {
  const color = w === 'color', sky = color ? 'day' : w, ok = sees(k, w), n = SEN[k].n; g.fillStyle = '#1d262b'; g.fillRect(-600, 0, 1900, 504); g.save(); g.clip(box(18, 58, 664, 428, 14));
  if (k === 'cam') {
    street(g); post(g, '#5b666c'); lamp(g, 440, 104, light, 1, false); if (!color && ok) dummy(g, PX[lane], PY, 1.5);
    if (sky === 'night') { g.fillStyle = 'rgba(5,9,22,.975)'; g.fillRect(0, 0, 700, 504); const q = g.createRadialGradient(350, 520, 10, 350, 520, 170); q.addColorStop(0, 'rgba(255,240,190,.34)'); q.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = q; g.fillRect(0, 300, 700, 204); } if (sky === 'fog') fog(g, .965, T);
  } else if (k === 'rad') {
    g.fillStyle = '#0c1c38'; g.fillRect(0, 50, 700, 460); g.strokeStyle = 'rgba(110,160,240,.32)'; g.lineWidth = 2; for (let r = 90; r < 560; r += 90) { g.beginPath(); g.arc(350, 500, r, Math.PI, TAU); g.stroke(); } for (const a of [-60, -30, 0, 30, 60]) line(g, [[350, 500], [350 + Math.sin(a / 57.3) * 560, 500 - Math.cos(a / 57.3) * 560]], 'rgba(110,160,240,.18)', 2); const r = (T * 190) % 520; g.strokeStyle = 'rgba(130,190,255,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(350, 500, r, Math.PI, TAU); g.stroke();
    const blob = (x, y, t) => { const q = g.createRadialGradient(x, y, 4, x, y, 52); q.addColorStop(0, '#dff3ff'); q.addColorStop(.35, '#59b0ff'); q.addColorStop(1, 'rgba(60,130,255,0)'); g.fillStyle = q; g.fillRect(x - 60, y - 60, 120, 120); pill(g, t, x, y + 54, '#17386e', 17, '#cfe6ff'); }; if (color) blob(440, 130, '50 m'); else blob(PX[lane], PY - 80, '30 m');
  } else {
    g.fillStyle = '#07120d'; g.fillRect(0, 50, 700, 460); const pt = (x, y, d, r = 2.2) => dot(g, x, y, r, `hsl(${150 - d * 90} 90% ${62}%)`), H = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
    if (sky === 'fog') { for (let i = 0; i < 520; i++) { const a = H(i + Math.floor(T * 6)) * TAU, r = 40 + H(i * 3 + 1) * 330; pt(350 + Math.cos(a) * r, 470 - Math.abs(Math.sin(a)) * r * .9, H(i * 7), 2); } } else {
      for (let r = 0; r < 11; r++) { const v = (r / 10) ** 1.8, y = 240 + v * 250, wd = 30 + v * 420; for (let i = 0; i <= 34; i++) pt(350 + (i / 17 - 1) * wd, y + Math.sin(i) * .8, .85 - v * .6, 1.5 + v); }
      if (color) { for (let i = 0; i < 40; i++) pt(590 + (i % 2) * 6 - 3, 330 - i * 5.6, .5); for (let i = 0; i < 18; i++) pt(590 - i * 6, 104 + (i % 2) * 5, .5); for (let a = 0; a < 19; a++) for (let b = 0; b < 7; b++) pt(440 - 46 + a * 5.2, 104 - 17 + b * 5.6, .5); }
      else { const X = PX[lane], q = 1.5, put = (cx, cy, rx, ry) => { for (let a = -rx; a <= rx; a += 6.5) for (let b = -ry; b <= ry; b += 6.5) if ((a / rx) ** 2 + (b / ry) ** 2 <= 1.02) pt(X + cx + a, PY + cy + b, .1, 2.6); }; g.fillStyle = '#07120d'; g.fillRect(X - 34, PY - 146, 68, 146); put(0, -78 * q, 19 * q, 19 * q); put(0, -40 * q, 18 * q, 24 * q); for (const e of [-1, 1]) { put(e * 8 * q, -11 * q, 7, 17); put(e * 22 * q, -59 * q, 12, 9); } }
    }
  }
  g.restore(); g.strokeStyle = SEN[k].c; g.lineWidth = 5; g.stroke(box(18, 58, 664, 428, 14)); pill(g, small(g) ? n : `${n}가 본 화면 · ${color ? '맑은 낮' : w === 'night' ? '가로등 없는 밤' : '짙은 안개'}`, 350, 28, SEN[k].c, 18);
}
/* ---------- 그림: 위에서 본 택시 ---------- */
function fans(g, fit, w) { for (const p in fit) { const k = fit[p]; if (!k) continue; const q = SP[p], s = SEN[k], r = s.r * SEE[k][w], a = q.a / 360 * TAU, h = s.a / 720 * TAU, c = g.createRadialGradient(q.x, q.y, 6, q.x, q.y, r); c.addColorStop(0, s.c + 'a8'); c.addColorStop(1, s.c + '3c'); g.fillStyle = c; g.beginPath(); if (s.a < 360) g.moveTo(q.x, q.y); g.arc(q.x, q.y, r, a - h, a + h); g.closePath(); g.fill(); g.strokeStyle = s.c; g.globalAlpha = .75; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; } }
function icon(g, k, x, y) { dot(g, x, y, 15, '#fff'); dot(g, x, y, 12.5, SEN[k].c); if (k === 'cam') { dot(g, x, y, 6, '#fff'); dot(g, x, y, 3, '#222'); } else if (k === 'rad') { g.strokeStyle = '#fff'; g.lineWidth = 2.2; for (const r of [4, 8]) { g.beginPath(); g.arc(x - 3, y, r, -.9, .9); g.stroke(); } } else { g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.stroke(); dot(g, x, y, 2.5, '#fff'); } }
export function draw(g, s, T) {
  if (!s.i) { if (s.at) return screen(g, s.at.k, s.at.w, s.lane, s.light, T); g.fillStyle = '#1d262b'; g.fillRect(-600, 0, 1900, 504); g.save(); g.clip(box(18, 58, 664, 428, 14)); street(g); post(g, '#5b666c'); lamp(g, 440, 104, 'green'); dummy(g, PX[1], PY, 1.5, { t: T * .4 }); g.restore(); if (!small(g)) pill(g, '맑은 낮에 눈으로 본 모습', 350, 28, '#3d5563', 17); return; }
  const p = s.play, test = s.i === 2 && p ? TEST[p.n] : null, w = test ? test.w : 'day', fit = p ? p.fit : s.fit; road(g, s.off);
  if (w === 'night') night(g, SP.bump.x - 10, CY); if (w === 'fog') fog(g, .72, T); fans(g, fit, w);
  if (s.i === 1 && !p) { for (let i = 0; i < 72; i++) { const [x, y] = spotAt(i * 5), k = seen(fit, x, y); dot(g, x, y, 5, k ? '#16a34a' : '#fff'); if (!k) { g.strokeStyle = '#dc2626'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.stroke(); } } }
  cab(g, CX, CY, 1, { bare: 1, brake: test && p.ok[p.n] && p.t > .8 });
  if (!p) for (const k in SP) { const q = SP[k]; if (fit[k]) icon(g, fit[k], q.x, q.y); else { dot(g, q.x, q.y, 14, 'rgba(255,255,255,.92)'); g.strokeStyle = '#56646b'; g.lineWidth = 2.5; g.setLineDash([5, 4]); g.beginPath(); g.arc(q.x, q.y, 14, 0, TAU); g.stroke(); g.setLineDash([]); tx(g, '+', q.x, q.y + 1, 20, '#56646b'); } } else for (const k in SP) if (fit[k]) icon(g, fit[k], SP[k].x, SP[k].y);
  if (s.i === 1 && p) EIGHT.forEach((d, j) => { const k = seen(fit, ...spotAt(d)), u = clamp(p.t / 1.1, 0, 1), f = !k && p.t > 1.35 ? clamp((p.t - 1.35) / .8, 0, 1) : 0, [x, y] = spotAt(d, k ? 1.35 - .35 * u : 1.35 - .35 * u - .35 * clamp((p.t - 1) / .35, 0, 1)); g.globalAlpha = 1 - f * .5; dummy(g, x, y + 34, .72, { t: p.t < 1.1 ? p.t : 0, fly: f, c: ['#ef5b7b', '#8b6fc4', '#3d9c86', '#4a8fe7'][j % 4] }); g.globalAlpha = 1; if (p.t > 1.1) { if (k) { g.strokeStyle = SEN[k].c; g.lineWidth = 4; g.stroke(box(x - 27, y - 40, 54, 78, 10)); mark(g, x + 24, y - 38, true, 11); } else mark(g, x + (f ? 40 : 24), y - 48, false, 13); } });
  if (test) { const ok = p.ok[p.n], u = clamp(p.t / 1.3, 0, 1);
    test.at.forEach(([d, what]) => { const k = what === 'lamp' ? (ok ? 'cam' : null) : seen(fit, ...spotAt(d, .8), w), h = !k && p.t > 1.45 ? clamp((p.t - 1.45) / .9, 0, 1) : 0, far = 1.75 - .95 * u - (k ? 0 : .42 * clamp((p.t - 1.2) / .3, 0, 1)), [x, y] = spotAt(d, far);
      if (what === 'lamp') { const X = CX + 250 + 200 * (1 - u) - (ok ? 0 : 420 * clamp((p.t - 1.3) / 1.2, 0, 1)); g.fillStyle = '#f4f1e8'; g.fillRect(X - 26, RY[0] + 10, 10, RY[2] - RY[0] - 20); lamp(g, X, RY[0] - 22, ok ? 'red' : null, 1); if (!ok && p.t > .7) pill(g, '무슨 색이지?', X, RY[0] - 62, '#64748b', 17); } else if (what === 'box') carton(g, x + 30, y + 24, 1.1, h); else dummy(g, x, y + 34, .9, { t: u < 1 ? p.t : 0, fly: h });
      if (p.t > 1.1 && what !== 'lamp') { if (k) { g.strokeStyle = SEN[k].c; g.lineWidth = 4; g.stroke(what === 'box' ? box(x - 8, y - 34, 76, 66, 10) : box(x - 32, y - 58, 64, 96, 10)); pill(g, `${SEN[k].n}가 찾았어요`, x + (what === 'box' ? 30 : 0), y - (what === 'box' ? 54 : 76), SEN[k].c, 16); } else pill(g, h ? '통!' : '깜깜…', x + 20, y - 70, '#dc2626', 18); } });
    if (p.t > 1.6) pill(g, ok ? '잘 보고 멈췄어요' : '못 봤어요', CX, 470, ok ? '#16a34a' : '#dc2626', 19); }
}
export const demo = (i, o = {}) => ({ ...fresh(i), ...o });
