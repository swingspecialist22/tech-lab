/* 기술 실습실 · 발명 › 스캠퍼 발명 공방 (그림)
   umbrella: ① 우산 일곱 가지(300x320), thing: ② 바뀌기 전과 후(160x140), desk·bottle: ③ 책상과 물병(700x600), mini: 물병만 작게 */
const K = '#44403c', B = '#2563eb';
const P = (d, f = 'none', s = K, w = 2, x = '') => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
const C = (x, y, r, f, s = K, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const R = (x, y, w, h, f, s = K, r = 3, sw = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${sw}"/>`;
const drops = a => a.map(([x, y]) => `<path d="M${x} ${y}q6 9 0 13q-6-4 0-13z" fill="#60a5fa"/>`).join('');
const RAIN = drops([[24, 16], [70, 4], [226, 6], [276, 20], [10, 78], [288, 84], [118, 0], [186, 2]]);

/* ---------- ① 우산 ---------- */
const CAN = 'M30 150Q44 42 150 38 256 42 270 150q-20-17-40 0-20-17-40 0-20-17-40 0-20-17-40 0-20-17-40 0-20-17-40 0z', RIB = 'M150 38Q112 82 110 150M150 38Q188 82 190 150', SHAFT = 'M150 142v118q0 15-14 15t-14-13';
const top = (f, o = '') => P('M150 38V22', 'none', K, 4) + P(CAN, f, K, 2.5, o) + P(RIB, 'none', K, 1.5, ' stroke-opacity=".4"');
const face = (x, y, r, happy = 1) => C(x, y, r, '#fcd9b6') + C(x - r * .36, y - r * .05, r * .09, K, K, 0) + C(x + r * .36, y - r * .05, r * .09, K, K, 0) + P(happy ? `M${x - r * .36} ${y + r * .3}q${r * .36} ${r * .4} ${r * .72} 0` : `M${x - r * .3} ${y + r * .52}q${r * .3} ${-r * .34} ${r * .6} 0`);
const UMB = {
  '': () => RAIN + P(SHAFT, 'none', K, 5) + top('#e0874f'),
  S: () => RAIN + `<g>${R(186, 70, 30, 66, '#3f3f46', K, 8)}${C(201, 84, 8, '#ef4444', K, 1)}${C(201, 103, 8, '#facc15', K, 1)}${C(201, 122, 8, '#22c55e', K, 1)}${P('M201 136v120', 'none', K, 5)}</g>` + P(SHAFT, 'none', K, 5) + top('#bae6fd', ' fill-opacity=".42"'),
  C: () => RAIN + '<path d="M132 268 84 322h132l-48-54z" fill="#fde047" fill-opacity=".7"/>' + P('M150 142v70', 'none', K, 5) + R(137, 206, 26, 48, '#475569') + R(130, 250, 40, 19, '#1f2937') + C(150, 228, 5, '#ef4444', K, 1) + top('#4f6fa8'),
  A: () => RAIN + P(SHAFT, 'none', K, 5) + P('M30 158Q44 72 118 62h64Q256 72 270 158q-20-17-40 0-20-17-40 0-20-17-40 0-20-17-40 0-20-17-40 0-20-17-40 0z', '#e0874f', K, 2.5) + P('M126 64Q112 100 110 158M174 64Q188 100 190 158', 'none', K, 1.5, ' stroke-opacity=".4"') + P('M150 30V14', 'none', K, 4) + P('M92 58Q104 30 150 28 196 30 208 58 150 44 92 58z', '#c65f2c', K, 2.5) + P('M120 124Q118 80 74 52M180 124Q182 80 226 52M74 52l3 13M74 52l13 1M226 52l-3 13M226 52l-13 1', 'none', '#0284c7', 3.5),
  M: () => RAIN + P(SHAFT, 'none', K, 5) + `<g transform="translate(150 150) scale(1.2 1.02) translate(-150 -150)">${top('#e0874f')}</g>` + `<g transform="translate(0 6)">${face(86, 214, 24)}${face(214, 214, 24)}${P('M56 292q2-48 30-48t30 48', '#86b7e8')}${P('M184 292q2-48 30-48t30 48', '#f2a7b8')}</g>`,
  P: () => P('M150 0v30', 'none', K, 3) + `<g transform="translate(0 296) scale(1 -1)">${P('M150 142v104q0 15-14 15t-14-13', 'none', K, 5)}${top('#e0874f')}</g>` + P('M58 146v26M112 146v26M188 146v26M242 146v26', 'none', K, 2) + P('M48 172h20v30q0 12 12 12h8q4 12-8 13H62q-14 0-14-16z', '#60a5fa') + P('M178 172h20v30q0 12 12 12h8q4 12-8 13h-18q-14 0-14-16z', '#fb923c') + P('M94 172h36l10 14-10 9v38H94v-38l-10-9z', '#f9fafb') + R(228, 172, 28, 46, '#fda4af'),
  E: () => RAIN + P('M96 150q-2 74 54 84 56-10 54-84', 'none', '#b91c1c', 4) + face(150, 186, 44) + P('M84 312q4-76 66-76t66 76', '#86b7e8') + top('#e0874f') + P('M84 296 40 262M216 296l44-34', 'none', '#86b7e8', 17) + C(36, 258, 11, '#fcd9b6') + C(264, 258, 11, '#fcd9b6'),
  R: () => P('M150 226v26q0 5-6 5h-20q-14 0-14 14t14 14h34', 'none', K, 6) + P('M102 44q48-24 96 0l-34 184h-28z', '#fef3c7', K, 2.5) + P('M128 40l16 186M172 40l-16 186', 'none', K, 1.5, ' stroke-opacity=".4"') + `<ellipse cx="150" cy="42" rx="47" ry="13" fill="#e0874f" stroke="${K}" stroke-width="2.5"/>` + drops([[134, 34], [150, 38], [166, 33]]) + P('M60 120l-22-8M60 150H36M60 180l-22 8M240 120l22-8M240 150h24M240 180l22 8', 'none', '#f59e0b', 4)
};
export const umbrella = k => `<svg viewBox="0 0 300 324">${UMB[k]()}</svg>`;
export const person = (happy, i) => `<svg viewBox="0 0 90 110">${P('M12 108q0-46 33-46t33 46', ['#86b7e8', '#f2a7b8', '#a7d7a0', '#f6c85f', '#c4a7e7'][i % 5])}${face(45, 36, 27, happy)}${P(i % 2 ? 'M18 36q0-30 27-30t27 30q-8-16-27-16t-27 16z' : 'M18 34q2-28 27-28t27 28q-12-8-16-14-16 12-38 14z', '#5b4636')}</svg>`;

/* ---------- ② 바뀌기 전과 후 ---------- */
const cup = P('M50 60h60l-8 72H58z', '#e0f2fe') + P('M53.500 84h53l-5 47H59z', '#fdba74', 'none', 0), fan = (x, y, r) => C(x, y, r, '#f1f5f9') + [0, 120, 240].map(a => `<path d="M0 0q${r * .5} ${-r * .5} 0 ${-r * .84}q${-r * .5} ${r * .34} 0 ${r * .84}z" transform="translate(${x} ${y}) rotate(${a})" fill="#60a5fa" stroke="${K}"/>`).join('') + C(x, y, r * .14, '#fff');
const pencil = (x, e) => `<g transform="translate(${x} 0)">${R(-9, 34, 18, 70, '#facc15')}${P('M-9 104 0 126 9 104z', '#fde8c8')}${P('M-3 118 0 126 3 118z', K)}${e ? R(-9, 24, 18, 10, '#d4d4d8', K, 1) + R(-9, 10, 18, 15, '#f9a8d4', K, 5) : ''}</g>`;
const shoe = P('M22 62h34q6 22 40 26 24 4 24 20H22z', '#60a5fa') + R(18, 106, 106, 10, '#f8fafc', K, 5) + P('M58 72l12-6M68 82l10-8', 'none', '#fff', 3), wheel = (x, y, r) => C(x, y, r, '#3f3f46') + C(x, y, r * .4, '#e4e4e7');
const ketchup = u => (u ? P('M58 20h44q4 40-4 86H62q-8-46-4-86z', '#ef4444') + R(62, 106, 36, 20, '#fff') : P('M62 40h36q8 44 4 88H58q-4-44 4-88z', '#ef4444') + P('M70 40l6-26h8l6 26z', '#fff')) + R(66, 62, 28, 30, '#fef3c7', K, 5);
const ice = (x, y) => P(`M${x - 8} ${y}h16M${x - 4} ${y - 7}l8 14M${x + 4} ${y - 7}l-8 14`, 'none', '#0284c7', 2.5);
const THING = {
  straw: a => P('M88 122 98 12', 'none', a ? '#b98a4e' : '#f43f5e', 9) + (a ? P('M96 30l-5-3M94 50l-5-3M98 12', 'none', '#fff', 3) : '') + cup,
  spoon: a => `<g transform="rotate(38 80 70)">${R(74, 56, 12, 78, a ? '#d6a05c' : '#f1f5f9', K, 6)}<ellipse cx="80" cy="36" rx="22" ry="28" fill="${a ? '#d6a05c' : '#f1f5f9'}" stroke="${K}" stroke-width="2"/>${a ? [[72, 26], [86, 32], [78, 44], [80, 76], [80, 100]].map(p => C(p[0], p[1], 3, '#7c4a1e', 'none', 0)).join('') + C(103, 22, 13, '#fff', '#fff', 0) : ''}</g>`,
  pencil: a => (a ? pencil(80, 1) : pencil(56) + P('M92 66h34l8 12v22h-34l-8-12z', '#f9a8d4') + P('M92 88l8 12M92 66l8 12h34M100 78v22', 'none', K, 1.500)),
  shoe: a => (a ? shoe + wheel(42, 124, 10) + wheel(98, 124, 10) : `<g transform="translate(-8 -34)">${shoe}</g>` + wheel(120, 112, 17)),
  burr: a => (a ? R(14, 34, 78, 32, '#334155', K, 5) + Array.from({ length: 6 }, (v, i) => P(`M${22 + i * 12} 66v9q0 5 6 4`, 'none', K, 2.500)).join('') + R(66, 86, 80, 32, '#64748b', K, 5) + Array.from({ length: 6 }, (v, i) => P(`M${72 + i * 12} 86q0-9 5-9t5 9`, 'none', K, 2)).join('') : Array.from({ length: 16 }, (v, i) => `<path d="M0-34v-18q0-6 7-4" transform="translate(80 72) rotate(${i * 22.500})" fill="none" stroke="#65793a" stroke-width="3.500" stroke-linecap="round"/>`).join('') + `<ellipse cx="80" cy="72" rx="33" ry="37" fill="#a3b565" stroke="${K}" stroke-width="2"/>` + P('M66 54q14 10 28 0M62 72q18 10 36 0M66 90q14 10 28 0', 'none', '#65793a', 2)),
  sucker: a => (a ? C(80, 44, 30, '#c4b5fd') + C(80, 44, 11, '#fff') + P('M80 55v32q0 17 16 17t16-15', 'none', K, 6) + P('M88 100h36v34H88z', '#fda4af') : P('M34 132q-14-76 34-102 34-16 58 8-28 0-38 28-8 28 4 66z', '#c084fc') + [[56, 112, 9], [54, 88, 9], [62, 66, 8], [76, 49, 7], [93, 39, 5]].map(p => C(p[0], p[1], p[2], '#f5e1ff') + C(p[0], p[1], p[2] * .4, '#a855f7', 'none', 0)).join('')),
  small: a => (a ? fan(80, 56, 25) + R(72, 81, 16, 40, '#fda4af', K, 7) + C(80, 96, 3, '#fff') : fan(80, 48, 42) + P('M80 90v32', 'none', K, 6) + `<ellipse cx="80" cy="128" rx="34" ry="7" fill="#cbd5e1" stroke="${K}" stroke-width="2"/>`),
  bend: a => P(a ? 'M86 122 90 40 124 16' : 'M88 122 98 8', 'none', '#22a06b', 9) + (a ? P('M85 52l10 1M86 46l10 1M88 40l10 3', 'none', '#fff', 2) : '') + cup,
  pet: a => (a ? P('M52 68h56l-5 62H57z', '#bfe3f7') + P('M54 82h52l-4 47H58z', '#7c5a3a', 'none', 0) + P('M80 80V36', 'none', '#15803d', 4) + P('M80 60q-28 2-30-22 28-2 30 22zM80 48q2-28 32-28 0 28-32 28z', '#4ade80', '#15803d') : P('M58 132V58q0-14 12-20V24h20v14q12 6 12 20v74z', '#dff1fb') + R(68, 10, 24, 14, B, K, 4) + R(58, 72, 44, 28, '#93c5fd', K, 0)),
  tire: a => (a ? P('M20 12h120', 'none', '#7c4a1e', 9) + P('M52 14l12 52M108 14 96 66', 'none', '#a16207', 4) + `<g transform="translate(0 28)">${C(80, 66, 38, '#3f3f46')}${C(80, 66, 18, '#fff')}</g>` : C(80, 72, 54, '#3f3f46') + C(80, 72, 26, '#fff') + Array.from({ length: 12 }, (v, i) => `<path d="M0-52v10" transform="translate(80 72) rotate(${i * 30})" stroke="#a1a1aa" stroke-width="4"/>`).join('')),
  blade: a => (a ? `<ellipse cx="80" cy="52" rx="34" ry="43" fill="none" stroke="${K}" stroke-width="13"/><ellipse cx="80" cy="52" rx="34" ry="43" fill="none" stroke="#e2e8f0" stroke-width="9"/>` + R(66, 97, 28, 32, '#94a3b8', K, 6) : fan(80, 48, 42) + P('M80 90v32', 'none', K, 6) + `<ellipse cx="80" cy="128" rx="34" ry="7" fill="#cbd5e1" stroke="${K}" stroke-width="2"/>`),
  bud: a => (a ? '' : P('M46 70v14q0 28 34 28v22M114 70v14q0 28-34 28', 'none', K, 4) + R(74, 122, 12, 16, '#94a3b8')) + [[46, 1], [114, -1]].map(([x, s]) => `<g transform="translate(${x} 0) scale(${s} 1)">${R(-6, 40, 12, a ? 46 : 32, '#f8fafc', K, 6)}${C(0, 38, 17, '#f8fafc')}${C(9, 38, 7, '#94a3b8')}</g>`).join('') + (a ? P('M72 34q8-8 16 0M66 26q14-14 28 0', 'none', B, 3.500) : ''),
  ketchup: a => ketchup(a),
  fridge: a => R(44, 8, 72, 124, '#e2e8f0', K, 7) + (a ? P('M44 88h72', 'none', K, 2.500) + ice(80, 110) + P('M104 40v32M104 98v14', 'none', K, 4) + P('M66 40h22M66 52h22', 'none', '#22c55e', 4) : P('M44 52h72', 'none', K, 2.500) + ice(80, 30) + P('M104 22v14M104 68v32', 'none', K, 4) + P('M66 88h22M66 100h22', 'none', '#22c55e', 4))
};
export const thing = (k, after) => `<svg viewBox="0 0 160 140">${THING[k](after ? 1 : 0)}</svg>`;

/* ---------- ③ 물병 (바닥 가운데가 0,0) ---------- */
const BODY = 'M-34 0V-110q0-16 16-22v-14h36v14q16 6 16 22V0z', cap = (y = -166, c = B) => R(-20, y, 40, 22, c, K, 5), water = '<path d="M-32-80h64v78h-64z" fill="#7dd3fc"/>';
const BOT = {
  '': () => P(BODY, '#e0f2fe') + water + P(BODY) + cap(),
  Sg: () => P(BODY, '#4b5563') + P('M-34-20h68M-34-38h68M-34-56h68M-34-74h68M-34-92h68', 'none', '#9ca3af', 3) + cap(-166, '#1f2937'),
  Sb: () => P(BODY, '#ecfeff') + water + P(BODY, 'none', '#0891b2', 3) + P('M-22-20v-80', 'none', '#fff', 6) + cap(-166, '#a8a29e'),
  Cg: () => BOT['']() + P('M-12-166v-8a12 12 0 0 1 24 0v8', 'none', '#ea580c', 6),
  Cb: () => BOT['']() + C(0, -50, 17, '#fde047') + P('M-7-50q7 9 14 0M-6-58v1M6-58v1', 'none', K, 3),
  Ag: () => P('M-46 0q8-20 46-20T46 0z', '#c084fc') + `<g transform="translate(0 -14)">${BOT['']()}</g>`,
  Ab: () => BOT['']() + [[-18, -20], [14, -28], [-8, -48], [20, -58], [-20, -76], [6, -84], [-6, -106], [18, -104]].map(p => C(p[0], p[1], 7, '#d97706', '#78350f', 4)).join(''),
  Mg: () => P('M-38 0V-126h20v-20h36v20h20V0z', '#e0f2fe') + '<path d="M-36-84h72v82h-72z" fill="#7dd3fc"/>' + P('M-38 0V-126h20v-20h36v20h20V0z') + P('M-14-126V0', 'none', K, 1.500) + cap(),
  Mb: () => `<g transform="scale(.86 1.34)">${BOT['']()}</g>`,
  Pg: () => BOT['']() + P('M-46-30V-6q0 14 46 14t46-14v-24q0 14-46 14t-46-14z', '#d6b37c') + P('M-46-30q0-8 12-11M46-30q0-8-12-11', 'none', K),
  Pb: () => P(BODY, '#e0f2fe') + '<path d="M-32-70h64v68h-64z" fill="#7c5a3a"/>' + P(BODY) + P('M0-70v-120', 'none', '#15803d', 5) + P('M0-160q-28 0-30-24 28 0 30 24z', '#4ade80', '#15803d') + [0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-13" r="10" transform="translate(0 -196) rotate(${a})" fill="#f472b6"/>`).join('') + C(0, -196, 8, '#fde047', K, 1),
  Eg: () => P('M-46-4q-12-62 6-104 18-12 22-24h36q4 12 22 24 18 42 6 104-46 12-92 0z', '#bae6fd') + P('M-30-30q30 12 60 0M-32-60q32 12 64 0', 'none', '#38bdf8', 3) + cap(-154),
  Eb: () => P(BODY, '#e0f2fe') + '<path d="M-32-40h64v38h-64z" fill="#7dd3fc"/>' + P(BODY),
  Rg: () => P('M-34-20V-110q0-16 16-22v-14h36v14q16 6 16 22v90q0 28-34 28t-34-28z', '#e0f2fe') + '<path d="M-32-80h64v40h-64z" fill="#7dd3fc"/>' + P('M-34-40h68v20q0 28-34 28t-34-28z', '#57534e') + P('M-34-20V-110q0-16 16-22v-14h36v14q16 6 16 22v90') + cap(),
  Rb: () => P(BODY, '#e0f2fe') + water + P(BODY) + `<g transform="translate(0 166)">${cap(-166)}</g>`
};
export const mini = k => `<svg viewBox="-70 -216 140 236">${BOT[k]()}</svg>`;
/* 시험하기: pose lie 눕힘, stand 세움, hang 걸기 · act roll 굴러떨어짐, stay 버팀, wob 오뚝이 */
export function desk(k, pose, act) {
  const g = { lie: 'translate(424 232) rotate(-90) scale(.88)', stand: 'translate(350 292) scale(.88)', hang: 'translate(612 516) scale(.84)' }[pose];
  const bot = `<g class="sc-b ${pose} ${act}"><g transform="${g}">${BOT[k]()}</g></g>`, spill = k === 'Eb' ? '<path class="sc-late" d="M130 236q-52 20-28 58 60 30 160 14 44-22 8-52-60-34-140-20z" fill="#7dd3fc" fill-opacity=".85"/>' : '', chips = k === 'Sb' ? '<path class="sc-late" d="M262 498l22-34 18 34zM318 504l30-46 24 46zM388 498l14-28 26 28z" fill="#cffafe" stroke="#0891b2" stroke-width="2.500"/>' : '';
  return `<svg viewBox="0 0 700 600" aria-label="책상 위 물병 시험"><rect y="430" width="700" height="170" fill="#e4dcc8"/><path d="M108 348v176M592 348v176" stroke="#8a6a3f" stroke-width="16" stroke-linecap="round"/><path d="M190 174v60M510 174v60" stroke="#8a6a3f" stroke-width="10"/><path d="M160 172h380l90 160H70z" fill="#d9b27c" stroke="${K}" stroke-width="2.500"/><path d="M70 332h560v18H70z" fill="#b98a4e" stroke="${K}" stroke-width="2.500"/>${pose === 'hang' ? P('M596 340h16v22', 'none', '#57534e', 7) : ''}${spill}${bot}${chips}</svg>`;
}
