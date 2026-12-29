/* 기술 실습실 · 생명기술 › 생명공학 연구소 ② 유전자 재조합 ③ 유전자 가위 (문제 만들기, 채점, SVG 그림)
   유전자는 설계도 띠로, 자르는 자리는 네 가지 모양으로 보여 준다(글자 암호는 쓰지 않음).
   문제는 할 때마다 새로 만들고, ②는 정답 가위가 꼭 하나인지 확인한 뒤 내보낸다. 좌표는 700×504 */
export const SH = { tri: { name: '세모', c: '#dc2626', bg: '#fde2e2' }, sq: { name: '네모', c: '#2563eb', bg: '#dbeafe' }, cir: { name: '동그라미', c: '#16a34a', bg: '#d9f7e3' }, zig: { name: '지그재그', c: '#9333ea', bg: '#f1e4ff' } };
const KEYS = Object.keys(SH), rnd = n => Math.floor(Math.random() * n), f1 = v => v.toFixed(1), ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const tx = (x, y, t, z = 18, c = '#4b4a45', a = 'middle', w = 700) => `<text x="${x}" y="${y}" font-size="${z}" fill="${c}" text-anchor="${a}" font-weight="${w}">${t}</text>`;
export function shape(k, x, y, r) {
  const c = SH[k].c; if (k === 'cir') return `<circle cx="${x}" cy="${y}" r="${r * .92}" fill="${c}"/>`; if (k === 'sq') return `<rect x="${x - r * .84}" y="${y - r * .84}" width="${r * 1.68}" height="${r * 1.68}" rx="${r * .15}" fill="${c}"/>`;
  if (k === 'tri') return `<path d="M${x} ${y - r}L${x + r} ${y + r * .8}H${x - r}z" fill="${c}" stroke="${c}" stroke-width="${r * .15}" stroke-linejoin="round"/>`;
  return `<path d="M${x - r} ${y + r * .6}L${x - r * .5} ${y - r * .6}L${x} ${y + r * .6}L${x + r * .5} ${y - r * .6}L${x + r} ${y + r * .6}" fill="none" stroke="${c}" stroke-width="${r * .42}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
export const icon = k => `<svg class="sh" viewBox="0 0 30 30" aria-hidden="true">${shape(k, 15, 15, 11)}</svg>`;

/* ---------- ② 유전자 재조합 ---------- */
export const ORDERS = [
  { from: '사람의 설계도', gene: '인슐린', outer: ['눈 색', '머리카락'], want: '당뇨병 약 <b>인슐린</b>', emo: '💉', col: '#f7b955' },
  { from: '사람의 설계도', gene: '성장 호르몬', outer: ['혈액형', '손톱'], want: '키가 잘 자라지 않을 때 쓰는 <b>성장 호르몬</b>', emo: '💊', col: '#b9a3f5' },
  { from: '송아지의 설계도', gene: '치즈 효소', outer: ['털 색', '뿔'], want: '우유를 굳혀 치즈를 만드는 <b>효소</b>', emo: '🧀', col: '#ffd65c' }
];
const PLAN = [ // A가 정답. both: 조각 양쪽, side: 한쪽만, inner: 조각 가운데, pl: 고리에 있는 수
  { both: ['A', 'B'], side: 'C', inner: '', pl: { A: 1, B: 0, C: 1 } },
  { both: ['A', 'B'], side: 'C', inner: 'B', pl: { A: 1, B: 1, C: 1 } },
  { both: ['A', 'B', 'C'], side: '', inner: 'D', pl: { A: 1, B: 2, C: 0, D: 1 } }
];
const TX = 20, TW = 660, TY = 72, HH = 50, GW = 120, ST = 41, RX = 230, RW = 240, RY = 314; // 띠와 고리의 자리
export function makeSplice(r) {
  const P = PLAN[r], keys = Object.keys(P.pl), s = shuffle(KEYS), S = Object.fromEntries(keys.map((k, i) => [k, s[i]])), L = shuffle(P.both), R = shuffle(P.both); if (P.side) { const a = rnd(2) ? L : R; a.splice(rnd(a.length + 1), 0, P.side); }
  const free = TW - GW - ST * (L.length + R.length), g0 = TX + free * (.4 + Math.random() * .2) + ST * L.length, g1 = g0 + GW;
  const marks = [...L.map((k, i) => ({ k: S[k], x: g0 - ST * (L.length - i - .5) })), ...(P.inner ? [{ k: S[P.inner], x: (g0 + g1) / 2 }] : []), ...R.map((k, i) => ({ k: S[k], x: g1 + ST * (i + .5) }))];
  const pl = shuffle(keys.flatMap(k => Array(P.pl[k]).fill(S[k]))), ring = pl.map((k, i) => ({ k, x: RX + RW * (i + .5) / pl.length }));
  return { marks, ring, g0, g1, enz: shuffle(keys.map(k => S[k])), ans: S.A };
}
export function judge(q, k) {
  const at = a => a.filter(m => m.k === k).map(m => m.x), d = at(q.marks), p = at(q.ring), left = d.filter(x => x < q.g0).length, right = d.filter(x => x > q.g1).length, mid = d.length - left - right;
  const why = !d.length ? '위쪽 설계도에 이 모양이 없어요.' : mid ? '필요한 조각의 가운데까지 잘렸어요.' : !left || !right ? '한쪽만 잘려서 조각이 떨어지지 않았어요.'
    : !p.length ? '조각은 나왔는데 고리가 열리지 않아 끼울 수 없어요.' : p.length > 1 ? '고리가 두 곳이나 잘려 조각났어요.' : '';
  return { k, d, p, why };
}
/* 자른 끝 모양: 위에서 아래로 [오른쪽으로 나온 길이, 높이 비율] */
const ARC = Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI; return [Math.sin(a) * 13, .5 - Math.cos(a) * .26]; });
const EDGE = { tri: [[0, .2], [16, .5], [0, .8]], sq: [[0, .28], [13, .28], [13, .72], [0, .72]], cir: ARC, zig: [[12, .2], [0, .4], [12, .6], [0, .8]] };
function outline(xa, ka, xb, kb, y) {
  const down = kb ? EDGE[kb].map(([d, f]) => `L${f1(xb + d)} ${f1(y + f * HH)}`).join('') : '', up = ka ? EDGE[ka].slice().reverse().map(([d, f]) => `L${f1(xa + d)} ${f1(y + f * HH)}`).join('') : '';
  return `M${f1(xa)} ${y}L${f1(xb)} ${y}${down}L${f1(xb)} ${y + HH}L${f1(xa)} ${y + HH}${up}z`;
}
function pieces(id, body, x0, x1, y, cuts, k) { const E = [x0, ...cuts, x1]; return E.slice(1).map((b, i) => { const d = outline(E[i], i ? k : '', b, i < cuts.length ? k : '', y); return `<clipPath id="${id}${i}"><path d="${d}"/></clipPath><g clip-path="url(#${id}${i})">${body}</g>${cuts.length || id === 'ct' ? `<path d="${d}" fill="none" stroke="#8a8576" stroke-width="2.5" stroke-linejoin="round"/>` : ''}`; }); }
const badge = (m, y, off) => (off === m.k ? '' : `<path d="M${f1(m.x)} ${y}v${HH}" stroke="#a5a296" stroke-width="2" stroke-dasharray="4 4"/><circle cx="${f1(m.x)}" cy="${y + HH / 2}" r="18" fill="#fff" stroke="#d8d2bf" stroke-width="1.5"/>${shape(m.k, m.x, y + HH / 2, 10.5)}`);
const mv = (s, x, y) => `<g transform="translate(${f1(x)} ${f1(y)})">${s}</g>`;
export const spliceDone = (cut, t) => t > (cut.why ? 1.1 : 2.8);
export function spliceSvg(q, o, cut, t = 0) {
  const k = cut ? cut.k : '', a = ease(t / .5), b = cut && !cut.why ? ease((t - .7) / 1.1) : 0, off = a > 0 ? k : '', L = q.marks.filter(m => m.x < q.g0).length, R = q.marks.filter(m => m.x > q.g1).length, l = q.g0 - ST * L, r = q.g1 + ST * R, c = (q.g0 + q.g1) / 2;
  const tape = `<rect x="${TX}" y="${TY}" width="${TW}" height="${HH}" fill="#f1eee4"/><rect x="${TX}" y="${TY}" width="${f1(l - TX)}" height="${HH}" fill="#dfe5ea"/><rect x="${f1(r)}" y="${TY}" width="${f1(TX + TW - r)}" height="${HH}" fill="#dfe5ea"/>${tx(f1((TX + l) / 2), TY + 32, o.outer[0], 19, '#66727c')}${tx(f1((r + TX + TW) / 2), TY + 32, o.outer[1], 19, '#66727c')}<rect x="${f1(q.g0)}" y="${TY}" width="${GW}" height="${HH}" fill="${o.col}"/>${q.marks.some(m => m.x > q.g0 && m.x < q.g1) ? '' : tx(f1(c), TY + 36, o.emo, 30)}${q.marks.map(m => badge(m, TY, off)).join('')}`;
  const ring = `<rect x="${RX}" y="${RY}" width="${RW}" height="${HH}" fill="#a9d8b8"/>${q.ring.map(m => badge(m, RY, off)).join('')}`;
  const T = pieces('ct', tape, TX, TX + TW, TY, cut ? cut.d : [], k), P = pieces('cr', ring, RX, RX + RW, RY, cut ? cut.p : [], k), nT = T.length, nP = P.length;
  let s = tx(TX, 34, o.from, 20, '#33332f', 'start') + `<rect x="24" y="276" width="652" height="216" rx="104" fill="#eef8f0" stroke="#8fc7a0" stroke-width="4"/>` + tx(24, 262, '대장균 <tspan font-weight="500" fill="#7a776d">안에 있는 고리에 끼워요</tspan>', 20, '#33332f', 'start');
  const lab = `<g>${tx(f1(c), TY - 12, o.gene, 20, '#8a4b06')}</g>`, loop = (e, u = 0) => `<path d="M${f1(RX - e + 1)} ${RY + 25 + u}C${f1(140 - e)} ${RY + 25} ${f1(140 - e)} ${RY + 137} ${f1(RX - e)} ${RY + 137}H${f1(RX + RW + e)}C${f1(560 + e)} ${RY + 137} ${f1(560 + e)} ${RY + 25} ${f1(RX + RW + e - 1)} ${RY + 25 + u}" fill="none" stroke="#a9d8b8" stroke-width="${HH}"/>`;
  if (!cut) return s + `<path d="M${f1(c)} 136C${f1(c)} 200 350 190 350 ${RY - 60}" fill="none" stroke="#c9c5b6" stroke-width="3" stroke-dasharray="7 7"/>` + lab + T[0] + loop(0) + P[0];
  if (cut.why) return s + T.map((p, i) => mv(p, (i - (nT - 1) / 2) * 14 * a, nT > 2 && i && i < nT - 1 ? 16 * a : 0)).join('') + (nT > 2 ? '' : lab) + loop(nP > 1 ? 9 * a : 0) + P.map((p, i) => mv(p, (i - (nP - 1) / 2) * 18 * a, nP > 2 && i === 1 ? -26 * a : 0)).join('');
  const e = (cut.d[1] - cut.d[0]) / 2, m = (cut.d[0] + cut.d[1]) / 2, z = 1 - (1 - Math.min(1, 300 / (205 + e))) * b, open = 9 * a * (1 - b) + e * b;
  s += mv(T[0], -14 * a - 90 * b, 0) + mv(T[2], 14 * a + 90 * b, 0) + `<g transform="translate(350 ${RY + 81}) scale(${z.toFixed(3)}) translate(-350 ${-(RY + 81)})">${loop(open)}${mv(P[0], -open, 0)}${mv(P[1], open, 0)}${mv(T[1] + lab, (cut.p[0] - m) * b, 16 * a * (1 - b) + (RY - TY) * b)}</g>`;
  return t > 1.85 ? s + tx(350, 462, '모양이 딱 맞아요!', 22, '#15803d') : s;
}
/* 대장균 공장: 기르기 → 거르기 → 담기 */
export function brewSvg(o, t) {
  const n = Math.min(64, 2 ** Math.floor(t / .5)), P = '#7b98a0', box = (x, y, w, h, r, f, sw = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${P}" stroke-width="${sw}"/>`;
  let s = `<rect width="700" height="504" fill="#f7f5ee"/>` + tx(350, 38, `대장균 공장에서 ${o.gene}${o.gene === '치즈 효소' ? '를' : '을'} 만들어요`, 24, '#33332f') + tx(350, 66, '대장균은 20분마다 두 배로 늘어나요', 18, '#7a776d', 'middle', 500);
  s += `<path d="M96 380v36M264 380v36" stroke="${P}" stroke-width="10"/>` + box(150, 84, 60, 30, 6, '#d6e2e6') + box(60, 110, 240, 282, 40, '#fff') + `<rect x="66" y="156" width="228" height="230" rx="34" fill="#fdf1d3"/>`;
  s += `<path d="M180 114V322" stroke="${P}" stroke-width="7"/><path d="M${f1(180 - 62 * Math.cos(t * 5))} 322H${f1(180 + 62 * Math.cos(t * 5))}" stroke="${P}" stroke-width="13" stroke-linecap="round"/>`;
  for (let i = 0; i < 9; i++) { const y = 372 - ((t * 70 + i * 37) % 206); s += `<circle cx="${88 + (i * 53) % 186}" cy="${f1(y)}" r="${3 + i % 3}" fill="#fff" opacity=".9"/>`; }
  for (let i = 0; i < n; i++) { const x = 90 + (i * .7549 + .3) % 1 * 180 + Math.sin(t * 3 + i) * 4, y = 178 + (i * .5698 + .4) % 1 * 188 + Math.cos(t * 2.4 + i) * 4; s += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${(i * 47) % 180})"><rect x="-15" y="-8" width="30" height="16" rx="8" fill="#8fd0a4" stroke="#3f8f5b" stroke-width="1.6"/><circle r="4" fill="${o.col}"/></g>`; }
  s += box(238, 118, 74, 32, 8, '#22343a', 3) + tx(275, 141, '37℃', 19, '#86efac') + tx(122, 143, '기르기', 20);
  s += `<path d="M300 200H372" stroke="${P}" stroke-width="16"/>` + box(368, 164, 92, 74, 12, '#e8eef0') + `<path d="M382 188h64M382 201h64M382 214h64" stroke="#a9bcc2" stroke-width="4" stroke-dasharray="7 5"/>` + tx(414, 268, '거르기', 20) + `<path d="M460 200H520V272" fill="none" stroke="${P}" stroke-width="16" stroke-linejoin="round"/>`;
  s += box(330, 376, 350, 22, 11, '#4b5a60', 0); for (let i = 0; i < 9; i++) s += `<circle cx="${346 + i * 40}" cy="387" r="7" fill="#9fb0b6"/>`; s += tx(610, 286, '담기', 20);
  for (let i = 0; i < 5; i++) { const q = t - .9 - i * .55; if (q < 0) continue; const x = Math.min(520 + q * 150, 652 - i * 50); s += `<g transform="translate(${f1(x)} 376)"><rect x="-10" y="-74" width="20" height="14" rx="3" fill="#bf5029"/><rect x="-21" y="-62" width="42" height="62" rx="9" fill="#fff" stroke="${P}" stroke-width="3"/>${tx(0, -20, o.emo, 26)}</g>`; }
  return s;
}

/* ---------- ③ 유전자 가위 ---------- */
export const JOBS = [
  { want: '썰어 두어도 <b>갈색으로 변하지 않는 버섯</b>', kind: 'mush', off: '갈색으로 변해요', others: ['향이 나요', '크게 자라요'], after: ['보통 버섯', '새로 만든 버섯'], len: 6, only: 2 },
  { want: '<b>흰가루병에 잘 걸리지 않는 밀</b>', kind: 'wheat', off: '흰가루병에 걸려요', others: ['키가 자라요', '낟알이 커져요'], after: ['보통 밀', '새로 만든 밀'], len: 6, only: 1 },
  { want: '<b>카페인이 적은 커피</b>', kind: 'coffee', off: '카페인이 생겨요', others: ['향이 나요', '열매가 열려요', '뿌리가 자라요'], after: ['보통 커피', '새로 만든 커피'], len: 7, only: 1 }
];
export const PICK = 3;
export const hits = (rows, w) => rows.map(r => { const o = []; for (let i = 0; i + PICK <= r.seq.length; i++) if (w.every((c, j) => r.seq[i + j] === c)) o.push(i); return o; });
export function makeCrispr(r) {
  const J = JOBS[r], any = () => Array.from({ length: J.len }, () => KEYS[rnd(4)]);
  for (let n = 0; n < 60000; n++) {
    const tgt = any(), other = J.others.map(() => { const s = any(), m = 3 + rnd(3), a = rnd(J.len - m + 1), b = rnd(J.len - m + 1); s.splice(b, m, ...tgt.slice(a, a + m)); return s; });
    const names = shuffle([J.off, ...J.others]); let c = 0; const rows = names.map(name => ({ name, target: name === J.off, seq: name === J.off ? tgt : other[c++] })), t = rows.findIndex(x => x.target);
    const all = Array.from({ length: J.len - PICK + 1 }, (_, i) => hits(rows, tgt.slice(i, i + PICK))); if (all.some(h => h[t].length > 1) || all.filter(h => h.flat().length === 1).length !== J.only) continue;
    return { rows, t };
  }
  throw new Error('문제를 만들지 못했어요.');
}
const CX = 224, CS = 66, CT = 56;
export const rowY = (n, k) => (n > 3 ? 14 + k * 82 : 20 + k * 98), rowH = n => (n > 3 ? 70 : 76);
export const tileAt = (q, x, y) => { const n = q.rows.length, r = q.rows.findIndex((_, k) => y > rowY(n, k) && y < rowY(n, k) + rowH(n)); return r < 0 || x < CX - 6 ? null : { r, i: Math.min(q.rows[r].seq.length - PICK, Math.max(0, Math.floor((x - CX) / CS) - 1)) }; };
const tile = (k, x, y, z) => `<rect x="${f1(x)}" y="${f1(y)}" width="${z}" height="${z}" rx="11" fill="${SH[k].bg}"/>${shape(k, x + z / 2, y + z / 2, z * .28)}`;
/* v: { sel{r,i}, scan{row,x}, cuts[[..]] } */
export function crisprSvg(q, v) {
  const n = q.rows.length, h = rowH(n); let s = '';
  q.rows.forEach((r, k) => {
    const y = rowY(n, k), c = v.cuts ? v.cuts[k] : [], ty = y + (h - CT) / 2;
    s += `<rect x="10" y="${y}" width="680" height="${h}" rx="14" fill="#fff" stroke="${c.length ? '#dc2626' : '#e3dfd2'}" stroke-width="2.5"/>` + tx(26, y + h / 2 + 7, r.name, 21, '#33332f', 'start');
    r.seq.forEach((z, i) => { const dx = c.length ? (i < c[0] + 2 ? -4 : 4) : 0; s += `<g class="b" data-r="${k}" data-i="${i}">${tile(z, CX + i * CS + dx, ty, CT)}</g>`; });
    for (const i of c) s += `<path d="M${CX + (i + 2) * CS - 5} ${y + 3}v${h - 6}" stroke="#dc2626" stroke-width="6" stroke-linecap="round"/>`;
    if (v.sel && v.sel.r === k) s += `<rect x="${CX + v.sel.i * CS - 5}" y="${ty - 5}" width="${PICK * CS}" height="${CT + 10}" rx="14" fill="none" stroke="#1f1e1d" stroke-width="4"/>`;
  });
  const y0 = n > 3 ? 356 : 340; s += `<rect x="170" y="${y0}" width="360" height="100" rx="24" fill="#efe7ff" stroke="#8b5cf6" stroke-width="3"/>` + tx(206, y0 + 64, '✂️', 40) + tx(262, y0 + 57, '길잡이', 20, '#6d28d9', 'middle');
  for (let j = 0; j < PICK; j++) { const x = 312 + j * 68, y = y0 + 21; s += v.sel ? tile(q.rows[v.sel.r].seq[v.sel.i + j], x, y, 58) : `<rect x="${x}" y="${y}" width="58" height="58" rx="11" fill="#fff" stroke="#b9a3f5" stroke-width="2.5" stroke-dasharray="7 6"/>`; }
  if (v.scan) { const y = rowY(n, v.scan.row) + h / 2; s += `<g transform="translate(${f1(v.scan.x)} ${y})"><rect x="-66" y="-42" width="132" height="84" rx="24" fill="#8b5cf6" opacity=".28" stroke="#7c3aed" stroke-width="3"/>${tx(0, 13, '✂️', 38)}</g>`; }
  return s;
}
/* 길러서 확인하기: 왼쪽은 그대로 둔 것 */
export function afterSvg(j, t) {
  const p = ease(t / 2.4), mix = (a, b, k) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  let s = '<rect width="700" height="504" fill="#f7f5ee"/>'; const spots = [[-50, -60], [20, -84], [52, -30], [-16, -22], [-60, 6], [34, 24], [-24, 44], [60, 48], [4, -52], [-40, -98], [44, -106], [-70, 48]];
  [178, 522].forEach((x, i) => {
    s += `<rect x="${x - 150}" y="60" width="300" height="330" rx="20" fill="#fff" stroke="${i ? '#86efac' : '#e3dfd2'}" stroke-width="${i ? 4 : 2}"/>` + tx(x, 98, j.after[i], 21, i ? '#15803d' : '#4b4a45'); const k = i ? p * .06 : p;
    if (j.kind === 'mush') { const c = mix('fbf6ea', '8a5a34', k), d = mix('eadfc8', '6b4224', k); s += `<g transform="translate(${x} 252)" stroke="${d}" stroke-width="4"><path d="M-34 10 C-30 60 -40 92 -30 108 H30 C40 92 30 60 34 10z" fill="${mix('fffdf7', 'a87850', k)}"/><path d="M-108 14 C-112 -74 -50 -104 0 -104 C50 -104 112 -74 108 14 C70 34 -70 34 -108 14z" fill="${c}"/><path d="M-84 14 C-40 26 40 26 84 14" fill="none"/></g>`; }
    if (j.kind === 'wheat') { s += tx(x, 320, '🌾', 190); spots.forEach(([a, b], q) => { const r = Math.max(0, Math.min(1, k * 14 - q)) * 13; if (r > .4) s += `<circle cx="${x + a}" cy="${250 + b}" r="${r}" fill="#fff" stroke="#c9c5b6" stroke-width="2"/>`; }); }
    if (j.kind === 'coffee') { s += tx(x, 280, '☕', 150); const n = i ? 1 : Math.round(1 + p * 9); s += tx(x, 322, '카페인', 16); for (let q = 0; q < 10; q++) s += `<rect x="${x - 117 + q * 24}" y="336" width="19" height="24" rx="5" fill="${q < n ? (i ? '#22c55e' : '#92400e') : '#eceae2'}"/>`; }
  });
  s += tx(350, 38, j.kind === 'mush' ? '썰어서 하루 둔 뒤' : j.kind === 'wheat' ? '흰가루병이 돌 때' : '커피 한 잔에 든 카페인', 20, '#33332f'); return s;
}

/* ---------- 안내 창(guide.js)에 넣는 그림. 물음표는 답을 알려 주지 않으려고 쓴다 ---------- */
const frame = (h, s) => `<svg viewBox="0 0 700 ${h}" aria-hidden="true"><rect width="700" height="${h}" fill="#f7f5ee"/><g font-family="Pretendard, 'Malgun Gothic', sans-serif">${s}</g></svg>`;
const arrow = (x, y) => `<path d="M${x} ${y}h52m-20 -18l20 18l-20 18" fill="none" stroke="#bf5029" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
const germ = (x, y, k, col, e) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-92" y="-56" width="184" height="112" rx="56" fill="#dff3e4" stroke="#6fb285" stroke-width="6"/><ellipse rx="50" ry="30" fill="none" stroke="#8fcaa2" stroke-width="15"/><path d="M-24 -26.500A50 30 0 0 1 24 -26.500" fill="none" stroke="${col}" stroke-width="19"/>${e ? tx(0, 14, e, 34) : ''}</g>`;
const bottle = (x, y, k, e) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-20" y="-150" width="40" height="28" rx="6" fill="#bf5029"/><rect x="-44" y="-126" width="88" height="126" rx="18" fill="#fff" stroke="#7b98a0" stroke-width="5"/>${tx(0, -42, e, 54)}</g>`;
const quiz = (x, y, r = 30) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#bf5029" stroke-width="5"/>${tx(x, y + r * .42, '?', r * 1.25, '#bf5029')}`;
export const ART = {
  move: o => frame(400, `<rect x="38" y="154" width="170" height="92" rx="10" fill="${o.col}" stroke="#8a8576" stroke-width="4"/>${tx(123, 219, o.emo, 54)}${tx(123, 128, '설계도 조각', 30)}${arrow(226, 200)}${germ(392, 200, 1.08, o.col, '')}${tx(392, 122, '대장균', 30)}${arrow(508, 200)}${bottle(630, 266, .95, o.emo)}${tx(630, 312, '약', 30)}`),
  pick: o => frame(400, `<rect x="40" y="66" width="620" height="92" rx="8" fill="#dfe5ea"/><rect x="250" y="66" width="200" height="92" fill="${o.col}"/>${tx(350, 130, o.emo, 52)}<path d="M205 54v116M495 54v116" stroke="#bf5029" stroke-width="5" stroke-dasharray="11 9"/>${quiz(205, 112)}${quiz(495, 112)}${tx(92, 53, '✂️', 44)}<path d="M205 176C205 236 330 226 342 262M495 176C495 236 370 226 358 262" fill="none" stroke="#c9c5b6" stroke-width="5" stroke-dasharray="11 9"/><rect x="180" y="272" width="340" height="82" rx="8" fill="#a9d8b8"/><path d="M350 262v104" stroke="#bf5029" stroke-width="5" stroke-dasharray="11 9"/>${quiz(350, 313)}${tx(610, 326, '고리', 32)}`),
  fit: o => frame(400, `${germ(350, 210, 2.5, o.col, '')}${tx(350, 224, '딱!', 50, '#15803d')}${tx(108, 84, '✨', 52)}${tx(596, 346, '✨', 52)}`),
  brew: o => `<svg viewBox="0 84 700 400" aria-hidden="true"><g font-family="Pretendard, 'Malgun Gothic', sans-serif">${brewSvg(o, 2.8)}</g></svg>`,
  made: o => frame(400, `${bottle(350, 322, 1.75, o.emo)}${bottle(172, 330, 1.2, o.emo)}${bottle(528, 330, 1.2, o.emo)}${tx(82, 96, '✨', 48)}${tx(620, 96, '✨', 48)}`),
  board: (q, o) => frame(504, spliceSvg(q, o, null).replace(/(ct|cr)(\d)/g, 'g$1$2')), // 화면의 그림과 이름이 겹치지 않게
  find: () => { const row = (y, a) => a.map((k, i) => tile(k, 106 + i * 82, y, 72)).join(''); return frame(400, `<rect x="62" y="58" width="576" height="104" rx="18" fill="#fff" stroke="#e3dfd2" stroke-width="4"/>${row(74, ['sq', 'tri', 'cir', 'zig', 'sq', 'tri'])}<rect x="178" y="46" width="256" height="128" rx="28" fill="#8b5cf6" opacity=".22" stroke="#7c3aed" stroke-width="5"/>${tx(306, 44, '✂️', 48)}<path d="M306 262v-66m-20 20l20 -20l20 20" fill="none" stroke="#7c3aed" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="88" y="272" width="440" height="102" rx="26" fill="#efe7ff" stroke="#8b5cf6" stroke-width="4"/>${tx(140, 333, '길잡이', 28, '#6d28d9')}${['tri', 'cir', 'zig'].map((k, i) => tile(k, 206 + i * 82, 287, 72)).join('')}`); },
  rows: (q, v = {}) => frame(460, crisprSvg(q, v)),
  grow: (j, t) => frame(410, afterSvg(j, t))
};
