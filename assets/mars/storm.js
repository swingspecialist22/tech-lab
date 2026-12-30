/* 화성 기지 ④ 먼지 폭풍 버티기: 하루에 하나씩, 켤 것을 골라 배터리를 아껴 쓴다. 산소·온기·식물이 0이 되면 처음부터.
   들어오는 전기 = 그날 햇빛 − 전지판 먼지. 실험실을 켠 날이 많을수록 별에 가까워진다 */
import { TAU, clamp, mix, tx, pill, P2, box, line, dot, fill, small, INK, mars, storm, astro, dome, solar, leaf } from './art.js';

export const NAMES = ['맑은 날', '먼지 폭풍', '긴 폭풍'];
export const SUN = { a: [9, '맑음'], b: [6, '흐림'], c: [2, '폭풍'] }, DEV = { air: ['💨', '산소 장치', 2], heat: ['🔥', '난방', 3], farm: ['🌱', '온실 전등', 2], wipe: ['🧹', '전지판 닦기', 1], lab: ['🔬', '실험실', 3] };
/* 셋을 날마다 켜기만 하면 셋째 판에서 전기가 떨어지고, 폭풍 전에 채워 두면 별 목표를 이룰 수 있게 맞춘 값 */
const DAYS = [['aabaa', 'abaaa'], ['aabccaaa', 'aaaccbaa', 'aaccbaaa', 'aaaccaba'], ['aaacccbaaa', 'aaaccbcaaa', 'aabccbcaaa']], GOAL = [3, 4, 3], CAP = 20, G = { air: [2, 3], heat: [2, 3], farm: [2, 2] }, NM = { air: '산소', heat: '온기', farm: '식물' };
export const fresh = i => { const p = DAYS[i][Math.floor(Math.random() * DAYS[i].length)]; return { i, sky: [...p], d: 0, bat: 10, g: { air: 7, heat: 7, farm: 7 }, dirt: 0, on: { air: 1, heat: 1, farm: 1, wipe: 0, lab: 0 }, lab: 0, play: null, dead: '', t: 0, dust: 0 }; };
export const gain = s => Math.max(0, SUN[s.sky[s.d]][0] - s.dirt), cost = s => Object.keys(DEV).reduce((t, k) => t + (s.on[k] ? DEV[k][2] : 0), 0);
/* 하루가 지난 뒤의 값 */
export function after(s) { const g = { ...s.g }; for (const k in G) g[k] = clamp(g[k] + (s.on[k] ? G[k][0] : -G[k][1]), 0, 10); const c = s.sky[s.d]; return { g, bat: Math.min(CAP, s.bat + gain(s) - cost(s)), dirt: Math.min(3, (s.on.wipe ? 0 : s.dirt) + (c === 'c' ? 2 : 1)), lab: s.lab + (s.on.lab ? 1 : 0) }; }
export const act = { sw(s, k) { if (!s.play && !s.dead) s.on[k] = s.on[k] ? 0 : 1; } };
export function key(s, k) { const n = Object.keys(DEV)[+k - 1]; if (!n || s.play) return false; act.sw(s, n); return true; }
export function run(s) { if (s.dead) { const f = fresh(s.i); Object.assign(s, f, { sky: s.sky }); return; } s.play = { t: 0, to: after(s), from: { bat: s.bat, g: { ...s.g } } }; }
export function tick(s, dt, api) {
  s.t += dt; const want = s.sky[Math.min(s.d, s.sky.length - 1)] === 'c' ? 1 : s.sky[Math.min(s.d, s.sky.length - 1)] === 'b' ? .3 : 0; s.dust += (want - s.dust) * Math.min(1, dt * 2.5); const p = s.play; if (!p) return; p.t += dt / 1.5; if (p.t < 1) return;
  s.play = null; Object.assign(s, { g: p.to.g, bat: p.to.bat, dirt: p.to.dirt, lab: p.to.lab }); s.d++; const low = Object.keys(G).find(k => s.g[k] <= 0);
  if (low) { s.dead = low; api.tip(`<b>${NM[low]}</b>${low === 'heat' ? '가' : low === 'air' ? '가' : '이'} 바닥났어요. ${s.i ? '폭풍이 오기 전에 채워 두고, ' : '끈 것은 줄어들어요. '}돌아가며 켜 보세요.`); return api.view(); }
  if (s.d >= s.sky.length) { const k = s.lab >= GOAL[s.i]; return api.finish(k, k ? `${s.d}일을 버티고 실험도 ${s.lab}번 했어요!` : `${s.d}일을 버텼어요. 실험은 ${s.lab}번 했어요.`, '긴 먼지 폭풍을 이겨 냈어요!', `배터리를 아껴 ${s.d}일을 버티고 실험을 ${s.lab}번 했어요.`); }
  if (cost(s) > s.bat + gain(s)) s.on.lab = 0; api.view();
}
export const chip = s => `${Math.min(s.d + 1, s.sky.length)}일째 / ${s.sky.length}일`;
const cells = (n, m, c) => `<i class="ms-c">${Array.from({ length: m }, (_, j) => `<u${j < n ? ` style="background:${c}"` : ''}></u>`).join('')}</i>`;
export function view(s, edit) {
  if (s.dead) return { run: edit ? '처음부터 다시 ▶' : '', ctl: '<p class="md-how">하늘 예보는 그대로예요. 이번에는 무엇을 먼저 채워 둘까요?</p>' }; const last = s.d >= s.sky.length, a = last ? 0 : gain(s), c = cost(s), left = s.bat + a - c, no = left < 0;
  return { run: edit && !last ? '하루 보내기 ▶' : '', off: !!s.play || no, ctl: `<div class="ms-sw">${Object.entries(DEV).map(([k, [e, n, w]]) => `<button data-do="sw ${k}" class="${s.on[k] ? 'on' : ''}"${s.play || !edit ? ' disabled' : ''}><b>${e} ${n}</b>${cells(w, w, '#e8a522')}<em>${s.on[k] ? '켬' : '끔'}</em></button>`).join('')}</div><p class="md-big ms-pw">배터리 ${s.bat} <span class="ms-in">+${a}</span> <span class="ms-out">−${c}</span> = <b${no ? ' class="se-no"' : ''}>${Math.min(CAP, left)}</b></p><p class="md-how">${no ? '<b class="se-no">전기가 모자라요.</b> 하나를 꺼 주세요.' : '끈 것은 조금씩 줄어들어요.'}</p><p class="md-how">⭐ 실험실을 <b>${GOAL[s.i]}번</b> 켜기 · 지금 ${s.lab}번</p>` };
}
/* ---------- 그림 ---------- */
function gauge(g, x, y, k, v, warn) { const c = { air: '#2f9fe0', heat: '#e2643a', farm: '#4fae5c' }[k]; fill(g, box(x, y, 206, 36, 11), 'rgba(255,255,255,.95)', warn ? '#dc2626' : null, 3); tx(g, NM[k], x + 28, y + 19, 16, INK); for (let i = 0; i < 10; i++) fill(g, box(x + 56 + i * 14.3, y + 9, 11, 18, 3), i < Math.round(v) ? (v <= 3 ? '#dc2626' : c) : '#e2dfd6'); }
function icon(g, k, x, y, r) { if (k === 'a' || k === 'b') { for (let i = 0; i < 8; i++) { const a = i * TAU / 8; line(g, [[x + Math.cos(a) * r * .74, y + Math.sin(a) * r * .74], [x + Math.cos(a) * r, y + Math.sin(a) * r]], '#ff9f1c', 3); } dot(g, x, y, r * .55, '#ff9f1c'); if (k === 'b') { g.fillStyle = '#c9a27e'; g.beginPath(); g.ellipse(x + 4, y + r * .42, r * .85, r * .42, 0, 0, TAU); g.fill(); } } else for (let i = 0; i < 4; i++) line(g, [[x - r * (.9 - i * .18), y - r * .6 + i * r * .42], [x + r * (.9 - (3 - i) * .12), y - r * .6 + i * r * .42]], '#8a4c25', 4); }
export function draw(g, s, T) {
  const p = s.play, k = p ? clamp(p.t, 0, 1) : 0, v = q => (p ? mix(p.from.g[q], p.to.g[q], k) : s.g[q]), sm = small(g), d = Math.min(s.d, s.sky.length - 1), Y = 372; mars(g, T, 316, s.dust);
  const sx = p ? mix(60, 640, k) : 200, sy = 206 - Math.sin((sx - 60) / 580 * Math.PI) * 46; g.globalAlpha = 1 - s.dust * .75; dot(g, sx, sy, 26, 'rgba(255,240,200,.5)'); dot(g, sx, sy, 17, '#fff3c9'); g.globalAlpha = 1;
  for (const [x, z] of [[72, 1], [160, 1.12], [250, 1]]) solar(g, x, Y - 8 + (z > 1 ? 34 : 0), z, s.dirt * .28);
  if (s.on.wipe) { const x = 72 + ((T * 70) % 190); fill(g, box(x - 13, Y - 78, 26, 17, 5), '#f4bb3c', '#8a5a0c', 2.5); line(g, [[x, Y - 61], [x, Y - 40]], '#8a5a0c', 4); line(g, [[x - 11, Y - 38], [x + 11, Y - 38]], '#fff', 6); }
  dome(g, 414, Y + 22, 190, 120); fill(g, box(352, Y - 48, 124, 66, 14), s.on.heat ? '#ffe3ad' : '#9fb6c4', '#6f7f88', 2.5); const cold = v('heat') < 4; for (const [x, c, o] of [[388, '#ef5b7b', 0], [438, '#4a8fe7', .5]]) astro(g, x + (cold ? Math.sin(T * 34 + o) * 1.8 : 0), Y + 16, .72, { t: cold ? 0 : T * .4 + o, c: cold ? '#9cc3e6' : c });
  dome(g, 586, Y + 22, 160, 104, { glass: 1, c: '#e6f5ea', lit: !!s.on.farm }); for (let i = 0; i < 3; i++) { leaf(g, 546 + i * 40, Y - 2, .5 + v('farm') * .055, v('farm') < 4); fill(g, box(533 + i * 40, Y - 4, 26, 22, 4), '#c2653a', '#7c3516', 2.5); } if (s.on.farm) { fill(g, box(552, Y - 62, 68, 8, 4), '#fff6b8', '#c99a1d', 2); g.fillStyle = 'rgba(255,246,170,.28)'; g.fill(P2(q => { q.moveTo(552, Y - 54); q.lineTo(620, Y - 54); q.lineTo(652, Y + 16); q.lineTo(520, Y + 16); q.closePath(); })); }
  fill(g, box(304, Y - 34, 40, 56, 8), '#e9eef1', '#5b6b73', 3); for (let i = 0; i < 3; i++) if (s.on.air) { const q = (T * .6 + i / 3) % 1; dot(g, 324 + Math.sin(q * 6 + i) * 6, Y - 40 - q * 40, 4 + q * 5, `rgba(160,215,250,${.9 * (1 - q)})`); } fill(g, box(312, Y - 24, 24, 12, 3), s.on.air ? '#2f9fe0' : '#b7c0c4'); if (s.on.lab) { pill(g, '🔬 실험 중', 414, Y - 112, '#6d3fd6', 15); }
  if (s.dust > .05) storm(g, T, s.dust);
  /* 배터리와 살림 */
  const b = p ? mix(p.from.bat, p.to.bat, k) : s.bat; fill(g, box(20, 446, 200, 40, 11), 'rgba(255,255,255,.95)'); fill(g, box(34, 455, 170, 22, 5), '#e2dfd6', INK, 2.5); g.fillStyle = b < 5 ? '#dc2626' : '#16a34a'; g.fill(box(37, 458, 164 * clamp(b / CAP, 0, 1), 16, 3)); fill(g, box(204, 461, 6, 10, 2), INK); tx(g, `배터리 ${Math.round(b)}`, 119, 467, 14, INK, { halo: '#fff' });
  ['air', 'heat', 'farm'].forEach((q, i) => { const w = v(q) <= 3 && T % .8 < .5; gauge(g, 236 + (i % 2) * 226, i < 2 ? 406 : 450, q, v(q), w); });
  /* 하늘 예보 */
  const n = s.sky.length, w = Math.min(58, 500 / n), x0 = 350 - n * w / 2; s.sky.forEach((c, i) => { const x = x0 + i * w + w / 2, hide = s.i === 2 && i > s.d + 1; fill(g, box(x - w / 2 + 2, 68, w - 4, 52, 9), i === d ? '#fff' : i < d ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.75)', i === d ? '#e2643a' : null, 4); if (hide) tx(g, '?', x, 96, 24, '#8a6a55'); else { g.globalAlpha = i < d ? .4 : 1; icon(g, c, x, 88, 13); g.globalAlpha = 1; if (!sm) tx(g, SUN[c][1], x, 111, 11.5, '#6b4630', { min: 10.5 }); } });
}
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
