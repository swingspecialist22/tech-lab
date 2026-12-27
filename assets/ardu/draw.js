/* 기술 실습실 · 아두이노 그림 (브레드보드·보드·부품·전선 SVG) */
import { NC, ROWS, BB, AR, colX, rowY, PINS, KINDS, nodePos, legNodes, allHoles } from './circuit.js';

export const LED_COL = { red: '#e3342f', yellow: '#f5c400', green: '#1fae4b' };
const BANDS = { 220: ['#c0392b', '#c0392b', '#7b4a12'], 330: ['#e67e22', '#e67e22', '#7b4a12'], 1000: ['#7b4a12', '#16181c', '#c0392b'], 10000: ['#7b4a12', '#16181c', '#e67e22'] };
const T = (x, y, t, o = '') => `<text x="${x}" y="${y}" ${o}>${t}</text>`;

export function boardSVG() { return breadboardSVG() + unoSVG(); }

export function breadboardSVG() {
  let s = '';
  s += `<rect x="${BB.x}" y="${BB.y}" width="${BB.w}" height="${BB.h}" rx="10" fill="#f3f4f6" stroke="#d3d8df"/>`;
  s += `<rect x="${BB.x + 8}" y="${rowY('e') + 15}" width="${BB.w - 16}" height="${rowY('f') - rowY('e') - 30}" rx="3" fill="#e2e6eb"/>`;
  const L = BB.x + 28, R = BB.x + BB.w - 28;
  [['T+', -11, '#e5484d'], ['T-', 11, '#3b82f6'], ['B-', -11, '#3b82f6'], ['B+', 11, '#e5484d']].forEach(([r, d, c]) => {
    s += `<path d="M${L} ${rowY(r) + d}H${R}" stroke="${c}" stroke-width="2"/>`;
    const t = r[1] === '+' ? '+' : '−', o = `font-size="13" font-weight="800" fill="${c}" text-anchor="middle"`;
    s += T(BB.x + 15, rowY(r) + 5, t, o) + T(BB.x + BB.w - 15, rowY(r) + 5, t, o);
  });
  const lo = 'font-size="10" fill="#9aa3b2" text-anchor="middle"';
  ROWS.forEach(r => { s += T(BB.x + 17, rowY(r) + 4, r, lo) + T(BB.x + BB.w - 17, rowY(r) + 4, r, lo); });
  for (let c = 1; c <= NC; c++) {
    if (c === 1 || c % 5 === 0) s += T(colX(c), rowY('a') - 12, c, lo) + T(colX(c), rowY('j') + 19, c, lo);
  }
  allHoles().forEach(id => { const p = nodePos(id); s += `<rect x="${p.x - 3.5}" y="${p.y - 3.5}" width="7" height="7" rx="1.5" fill="#3d4452"/>`; });
  return s;
}

function unoSVG() {
  let s = '';
  s += `<rect x="${AR.x}" y="${AR.y}" width="${AR.w}" height="${AR.h}" rx="12" fill="#177f8d" stroke="#0e5f6a" stroke-width="1.5"/>`;
  s += `<rect x="${AR.x - 6}" y="${AR.y + 28}" width="54" height="42" rx="3" fill="#c9ced6" stroke="#9aa3ad"/>`;
  s += `<rect x="${AR.x - 6}" y="${AR.y + 104}" width="44" height="38" rx="4" fill="#2a2d33"/>`;
  s += `<rect x="${AR.x + 250}" y="${AR.y + 72}" width="210" height="30" rx="3" fill="#1f2328"/>`;
  for (let i = 0; i < 14; i++) {
    const x = AR.x + 258 + i * 14.6;
    s += `<rect x="${x}" y="${AR.y + 66}" width="5" height="6" fill="#aeb4bc"/><rect x="${x}" y="${AR.y + 102}" width="5" height="6" fill="#aeb4bc"/>`;
  }
  s += T(AR.x + 118, AR.y + 96, 'UNO', 'font-size="28" font-weight="800" fill="rgba(255,255,255,.9)" text-anchor="middle" letter-spacing="2"');
  s += T(AR.x + 118, AR.y + 114, '아두이노', 'font-size="10" fill="rgba(255,255,255,.75)" text-anchor="middle"');
  const wt = 'fill="#dff3f5" text-anchor="middle"';
  s += T(AR.x + 350, AR.y + 56, 'DIGITAL (~ PWM)', `font-size="9" ${wt}`);
  s += T(AR.x + 250, AR.y + AR.h - 44, 'POWER', `font-size="9" ${wt}`);
  s += T(AR.x + 390, AR.y + AR.h - 44, 'ANALOG IN', `font-size="9" ${wt}`);
  PINS.forEach(p => {
    s += `<rect x="${p.x - 9}" y="${p.y - 9}" width="18" height="18" fill="#1b1d21"/><rect x="${p.x - 3.5}" y="${p.y - 3.5}" width="7" height="7" rx="1" fill="#6b7280"/>`;
    const fs = p.label.length > 4 ? 6.5 : 8;
    s += T(p.x, p.top ? p.y + 21 : p.y - 14, p.label, `font-size="${fs}" ${wt}`);
  });
  const p13 = PINS.find(p => p.id === 'D13');
  s += `<rect id="ledL" x="${p13.x - 6}" y="${AR.y + 40}" width="12" height="7" rx="1.5" fill="#5e5221"/>`;
  s += T(p13.x - 14, AR.y + 47, 'L', `font-size="8" ${wt}`);
  s += `<rect x="${AR.x + 76}" y="${AR.y + 128}" width="12" height="7" rx="1.5" fill="#5dff8a"/>` + T(AR.x + 96, AR.y + 135, 'ON', `font-size="8" ${wt}`);
  return s;
}

// 센서 다리 이름(뒤집으면 순서도 바뀜)
const tags = (p, L, y) => L.map((a, i) => T(a.x, y, KINDS[p.type].tags[i], `font-size="${KINDS[p.type].tags[i].length > 3 ? 7.2 : 8}" font-weight="800" fill="#fff" text-anchor="middle"`)).join('');

/* 부품: 다리 위치에 맞춰 그림. class 이름은 실행 중 모습을 바꿀 때 씀 */
export function partSVG(p) {
  const L = (legNodes(p) || []).map(nodePos);
  if (!L.length) return '';
  const leg = (a, y2, c = '#9aa1ab') => `<path d="M${a.x} ${a.y}V${y2}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`;
  let s = '';
  if (p.type === 'led') {
    const [A, C] = L, mx = (A.x + C.x) / 2, top = A.y - 30, col = LED_COL[p.color] || LED_COL.red;
    s += leg(A, top + 14) + leg(C, top + 14);
    s += `<circle class="glow" cx="${mx}" cy="${top}" r="22" fill="${col}" opacity="0" filter="url(#blur)"/>`;
    s += `<path class="body" d="M${mx - 8} ${top + 13}V${top}a8 8 0 0 1 16 0V${top + 13}Z" fill="${col}" fill-opacity=".72" stroke="rgba(0,0,0,.3)"/>`;
    s += `<rect class="body" x="${mx - 9.5}" y="${top + 11}" width="19" height="4" rx="1" fill="${col}" stroke="rgba(0,0,0,.3)"/>`;
    s += T(A.x + (A.x < C.x ? -8 : 8), top + 24, '+', 'font-size="11" font-weight="800" fill="#c0392b" text-anchor="middle"');
    s += T(mx, top - 13, '💥', 'class="burn" font-size="15" text-anchor="middle" opacity="0"');
  } else if (p.type === 'res') {
    const [A, B] = L, y = A.y, bd = BANDS[p.ohms] || BANDS[220];
    s += `<path d="M${A.x} ${y}H${B.x}" stroke="#9aa1ab" stroke-width="2.4"/>`;
    s += `<rect x="${A.x + 13}" y="${y - 7}" width="${B.x - A.x - 26}" height="14" rx="6" fill="#e6d3a6" stroke="#b49a63"/>`;
    bd.forEach((c, i) => { s += `<rect x="${A.x + 19 + i * 6}" y="${y - 7}" width="3.5" height="14" fill="${c}"/>`; });
    s += `<rect x="${B.x - 22}" y="${y - 7}" width="3.5" height="14" fill="#c9a227"/>`;
  } else if (p.type === 'btn') {
    const [TL, TR, BL] = L, cx = (TL.x + TR.x) / 2, cy = (TL.y + BL.y) / 2;
    s += `<rect x="${Math.min(TL.x, TR.x) - 9}" y="${TL.y - 9}" width="${Math.abs(TR.x - TL.x) + 18}" height="${BL.y - TL.y + 18}" rx="5" fill="#d9dde3" stroke="#8a93a0"/>`;
    s += `<circle class="cap" cx="${cx}" cy="${cy}" r="14" fill="#2d333b" stroke="#111"/>`;
  } else if (p.type === 'pot') {
    // 위에서 본 둥근 금속 가변저항: 납작한 단자 3개, 눈금, 톱니 손잡이
    const [A, , C] = L, cx = (A.x + C.x) / 2, y = A.y, cy = y - 40, dir = A.x < C.x ? 1 : -1;
    const ang = (((p.val ?? .5) - .5) * 270 * dir).toFixed(1);   // 0이면 첫 다리 쪽, 1이면 끝 다리 쪽
    L.forEach(a => { s += leg(a, y - 12) + `<rect x="${a.x - 3.2}" y="${y - 34}" width="6.4" height="22" rx="1.5" fill="#c7ccd3" stroke="#8a939e" stroke-width=".8"/>`; });
    s += `<circle cx="${cx}" cy="${cy}" r="22" fill="url(#potMetal)" stroke="#7d8692" stroke-width="1.2"/>`;
    let tk = '';
    for (let i = 0; i <= 10; i++) {
      const a = (-135 + i * 27) * Math.PI / 180, r2 = i % 5 ? 18.6 : 20;
      tk += `M${(cx + 16 * Math.sin(a)).toFixed(1)} ${(cy - 16 * Math.cos(a)).toFixed(1)}L${(cx + r2 * Math.sin(a)).toFixed(1)} ${(cy - r2 * Math.cos(a)).toFixed(1)}`;
    }
    s += `<path d="${tk}" stroke="#4b525c" stroke-width="1.2" stroke-linecap="round"/>`;
    s += T(cx, cy + 19.5, '10kΩ', 'font-size="5.5" font-weight="700" fill="#4b525c" text-anchor="middle"');
    s += `<g class="knob" transform="rotate(${ang} ${cx} ${cy})">` +
      `<circle cx="${cx}" cy="${cy}" r="13.5" fill="#1d2025"/>` +
      `<circle cx="${cx}" cy="${cy}" r="12.4" fill="none" stroke="#59606b" stroke-width="2.2" stroke-dasharray="2 1.25"/>` +
      `<circle cx="${cx}" cy="${cy}" r="9.6" fill="#30353d" stroke="#17191d" stroke-width=".8"/>` +
      `<path d="M${cx} ${cy - 2.5}V${cy - 12.6}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`;
  } else if (p.type === 'ldr') {
    const [A, B] = L, cx = (A.x + B.x) / 2, cy = A.y - 24;
    s += leg(A, cy + 6) + leg(B, cy + 6);
    s += `<circle cx="${cx}" cy="${cy}" r="13" fill="#f1e0b8" stroke="#b9a06b"/>`;
    s += `<path d="M${cx - 8} ${cy - 5}h4v5h4v-5h4v5h4v5" fill="none" stroke="#c0392b" stroke-width="1.6"/>`;
  } else if (p.type === 'buz') {
    const [A, B] = L, cx = (A.x + B.x) / 2, cy = A.y - 26;
    s += leg(A, cy + 10) + leg(B, cy + 10);
    s += `<circle cx="${cx}" cy="${cy}" r="17" fill="#23262b"/><circle cx="${cx}" cy="${cy}" r="3.5" fill="#555b64"/>`;
    s += T(A.x + (A.x < B.x ? -8 : 8), cy + 22, '+', 'font-size="11" font-weight="800" fill="#c0392b" text-anchor="middle"');
    s += `<g class="waves" opacity="0" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"><path d="M${cx + 22} ${cy - 8}q5 8 0 16"/><path d="M${cx + 28} ${cy - 13}q8 13 0 26"/></g>`;
  } else if (p.type === 'servo') {
    const [G, V, S] = L, x0 = Math.min(G.x, S.x), y = G.y;
    [[G, '#7b4a12'], [V, '#e5484d'], [S, '#f08a00']].forEach(([a, c]) => { s += leg(a, y - 18, c); });
    s += `<rect x="${x0 - 8}" y="${y - 28}" width="56" height="12" rx="2" fill="#26292e"/>`;
    s += `<rect x="${x0 - 22}" y="${y - 86}" width="84" height="40" rx="5" fill="#3466b0" stroke="#24508f"/>`;
    s += `<path d="M${x0 + 20} ${y - 46}V${y - 28}" stroke="#555" stroke-width="5"/>`;
    const hx = x0 + 38, hy = y - 66;
    s += `<g class="horn" style="transform-origin:${hx}px ${hy}px;transform:rotate(${-(p.angle ?? 90)}deg)"><rect x="${hx - 4}" y="${hy - 5}" width="34" height="10" rx="5" fill="#f4f6f9" stroke="#9aa3ad"/></g>`;
    s += `<circle cx="${hx}" cy="${hy}" r="7" fill="#f4f6f9" stroke="#9aa3ad"/>`;
    s += T(x0 + 2, y - 70, 'SERVO', 'font-size="9" font-weight="700" fill="#dbe6f7"');
  } else if (p.type === 'sonic') {
    // 초음파 센서: 눈처럼 생긴 두 원(보내는 쪽 T, 받는 쪽 R)
    const xs = L.map(a => a.x), cx = (Math.min(...xs) + Math.max(...xs)) / 2, y = L[0].y, cy = y - 57;
    L.forEach(a => { s += leg(a, y - 26); });
    s += `<rect x="${cx - 65}" y="${y - 80}" width="130" height="56" rx="4" fill="#1f6fb5" stroke="#164f82"/>`;
    [[-42, 'T'], [42, 'R']].forEach(([d, t]) => {
      s += `<g class="ping" opacity="0" fill="none" stroke="#f59e0b" stroke-width="2.5"><circle cx="${cx + d}" cy="${cy}" r="21"/></g>`;
      s += `<circle cx="${cx + d}" cy="${cy}" r="19" fill="#d5dae0" stroke="#8a939e" stroke-width="1.5"/><circle cx="${cx + d}" cy="${cy}" r="14" fill="#3a3f47"/>`;
      s += `<path d="M${cx + d - 9} ${cy - 5}h18M${cx + d - 11} ${cy}h22M${cx + d - 9} ${cy + 5}h18M${cx + d - 5} ${cy - 9}v18M${cx + d} ${cy - 11}v22M${cx + d + 5} ${cy - 9}v18" stroke="#6b727c" stroke-width="1"/>`;
      s += T(cx + d + (d < 0 ? 20 : -20), y - 70, t, 'font-size="7.5" font-weight="800" fill="#cfe4f7" text-anchor="middle"');
    });
    s += T(cx, cy + 3, `${p.dist ?? 50}`, 'class="sv1" font-size="15" font-weight="800" fill="#fff" text-anchor="middle"') + T(cx, cy + 13, 'cm', 'font-size="8.5" font-weight="700" fill="#cfe4f7" text-anchor="middle"');
    s += tags(p, L, y - 28);
  } else if (p.type === 'pir') {
    // 움직임 센서: 하얀 반구 뚜껑
    const cx = L[1].x, y = L[0].y, cy = y - 59;
    L.forEach(a => { s += leg(a, y - 26); });
    s += `<rect x="${cx - 36}" y="${y - 90}" width="72" height="66" rx="4" fill="#2f8f57" stroke="#1f6b3f"/>`;
    s += `<circle class="dome" cx="${cx}" cy="${cy}" r="23" fill="#f4f6f8" stroke="#c3c9d1" stroke-width="1.5"/>`;
    s += `<path d="M${cx - 21} ${cy - 8}H${cx + 21}M${cx - 21} ${cy + 8}H${cx + 21}M${cx - 11} ${cy - 20}V${cy + 20}M${cx} ${cy - 23}V${cy + 23}M${cx + 11} ${cy - 20}V${cy + 20}" stroke="#d3d8df" stroke-width="1.2" fill="none"/>`;
    s += T(cx, cy + 9, '🚶', 'class="walk" font-size="25" text-anchor="middle" opacity="0"');
    s += tags(p, L, y - 28);
  } else if (p.type === 'dht') {
    // 온습도 센서: 파란 상자에 구멍
    const cx = L[1].x, y = L[0].y;
    L.forEach(a => { s += leg(a, y - 26); });
    s += `<rect x="${cx - 32}" y="${y - 88}" width="64" height="64" rx="4" fill="#20262e" stroke="#0f1318"/>`;
    s += `<rect x="${cx - 26}" y="${y - 84}" width="52" height="46" rx="3" fill="#3f9fe0" stroke="#2878b0"/>`;
    s += `<path d="M${cx - 21} ${y - 79}h42M${cx - 21} ${y - 43}h42" stroke="#1f6596" stroke-width="3.4" stroke-dasharray="4.5 3"/>`;
    s += T(cx, y - 60, `${p.temp ?? 24}℃`, 'class="sv1" font-size="14.5" font-weight="800" fill="#fff" text-anchor="middle"');
    s += T(cx, y - 48.5, `💧${p.hum ?? 45}%`, 'class="sv2" font-size="10" font-weight="700" fill="#eaf6ff" text-anchor="middle"');
    s += tags(p, L, y - 28);
  }
  return s;
}

export function wireSVG(w, sel) {
  const a = nodePos(w.a), b = nodePos(w.b);
  if (!a || !b) return '';
  const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1;
  let nx = -dy / dist, ny = dx / dist;
  if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; }
  const bow = Math.min(40, dist * .18 + 4);
  const c1 = [a.x + dx * .3 + nx * bow, a.y + dy * .3 + ny * bow], c2 = [a.x + dx * .7 + nx * bow, a.y + dy * .7 + ny * bow];
  const d = `M${a.x} ${a.y}C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${b.x} ${b.y}`;
  return `<g class="wire${sel ? ' sel' : ''}" data-wire="${w.id}">` +
    `<path d="${d}" fill="none" stroke="transparent" stroke-width="16"/>` +
    (sel ? `<path d="${d}" fill="none" stroke="#3457d5" stroke-width="9" stroke-opacity=".35" stroke-linecap="round"/>` : '') +
    `<path d="${d}" fill="none" stroke="${w.color}" stroke-width="4.5" stroke-linecap="round"/>` +
    [a, b].map(p => wireEnd(p, w.color, sel)).join('') + '</g>';
}
// 전선 끝: 끌어서 옮길 수 있음(고르면 흰 손잡이로 보임)
function wireEnd(p, color, sel) {
  return `<circle class="wend" cx="${p.x}" cy="${p.y}" r="9" fill="transparent"/>` +
    (sel ? `<circle cx="${p.x}" cy="${p.y}" r="6" fill="#fff" stroke="${color}" stroke-width="3" pointer-events="none"/>`
      : `<circle cx="${p.x}" cy="${p.y}" r="4" fill="${color}" pointer-events="none"/>`);
}
