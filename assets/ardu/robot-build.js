/* 기술 실습실 · 라인 트레이서 로봇 만들기 (배선 퍼즐, 잘못 이을 때 까닭, 배선에서 핀 읽기)
   단자 하나에는 전선 하나만 이어요. 센서 전원(5V·GND), 센서 AO(A0·A1), 공통 GND는 미리 이어 둔 것으로 쳐요. */
import { PWM } from './interp.js';

export const STD = { sL: 2, sR: 3, Ls: 5, Ld: 4, Rs: 6, Rd: 7 };     // 코드가 쓰는 핀
export const DEFAULT_WIRES = [['P2', 'SL'], ['P3', 'SR'], ['P5', 'EA'], ['P4', 'IA'], ['P6', 'EB'], ['P7', 'IB'], ['OA', 'ML'], ['OB', 'MR'], ['VP', 'BP'], ['VN', 'BN']];
const PIN_NUMS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

// 단자: 자리(x, y), 전선이 나가는 쪽(d), 종류(kind)
export const TERMS = {};
PIN_NUMS.forEach((n, i) => { TERMS['P' + n] = { x: 150, y: 106 + i * 28, d: [1, 0], kind: 'ard' }; });
Object.assign(TERMS, {
  SL: { x: 252, y: 50, d: [0, 1], kind: 'sens' }, SR: { x: 372, y: 50, d: [0, 1], kind: 'sens' },
  EA: { x: 236, y: 160, d: [-1, 0], kind: 'in' }, IA: { x: 236, y: 186, d: [-1, 0], kind: 'in' },
  EB: { x: 236, y: 218, d: [-1, 0], kind: 'in' }, IB: { x: 236, y: 244, d: [-1, 0], kind: 'in' },
  OA: { x: 386, y: 170, d: [1, 0], kind: 'out' }, OB: { x: 386, y: 238, d: [1, 0], kind: 'out' },
  VP: { x: 286, y: 282, d: [0, 1], kind: 'pow' }, VN: { x: 336, y: 282, d: [0, 1], kind: 'pow' },
  ML: { x: 416, y: 170, d: [-1, 0], kind: 'mot' }, MR: { x: 416, y: 238, d: [-1, 0], kind: 'mot' },
  BP: { x: 286, y: 338, d: [0, -1], kind: 'bat' }, BN: { x: 336, y: 338, d: [0, -1], kind: 'bat' }
});

// 두 단자를 이을 수 있으면 '', 안 되면 까닭
export function check(a, b) {
  const A = TERMS[a], B = TERMS[b], k = [A.kind, B.kind].sort().join('-');
  if (k === 'ard-sens' || k === 'ard-in' || k === 'mot-out') return '';
  if (k === 'bat-pow') return a[1] === b[1] ? '' : '배터리 +와 −가 바뀌었어요. +는 +에, −는 −에 이어요.';
  if (k === 'ard-mot') return '아두이노 핀은 모터를 돌릴 만큼 전류를 내지 못해요. 모터는 모터 드라이버의 A 모터·B 모터 단자에 이어요.';
  if (k === 'ard-bat') return '배터리를 아두이노 핀에 바로 이으면 핀이 망가져요. 배터리는 모터 드라이버의 +, −에 이어요.';
  if (k === 'ard-out' || k === 'ard-pow') return '그 단자에는 모터를 돌리는 큰 전기가 흘러요. 아두이노 핀은 모터 드라이버의 속도·방향 단자에 이어요.';
  if (k === 'ard-ard') return '아두이노 핀끼리는 잇지 않아요.';
  if (A.kind === 'sens' || B.kind === 'sens') return '센서가 본 것은 아두이노가 읽어야 해요. 센서 OUT은 아두이노 핀에 이어요.';
  if (A.kind === 'in' || B.kind === 'in') return '속도·방향 단자는 아두이노가 보내는 신호를 받아요. 아두이노 핀에 이어요.';
  if (A.kind === 'mot' || B.kind === 'mot') return '모터는 모터 드라이버의 A 모터·B 모터 단자에 이어요.';
  if (A.kind === 'bat' || B.kind === 'bat') return '배터리는 모터 드라이버의 +, −에 이어요.';
  return '이 두 단자는 잇지 않아요.';
}

// 배선에서 읽은 연결: 센서 핀, 바퀴별 속도·방향 핀, 배터리, 핀마다 하는 일
export function mapOf(wires) {
  const other = {};
  wires.forEach(([a, b]) => { other[a] = b; other[b] = a; });
  const pin = id => (other[id] && other[id][0] === 'P' ? +other[id].slice(1) : null);
  const ch = (E, I, O, name) => ({ name, spd: pin(E), dir: pin(I), motor: other[O] === 'ML' ? 'L' : other[O] === 'MR' ? 'R' : null });
  const A = ch('EA', 'IA', 'OA', 'A'), B = ch('EB', 'IB', 'OB', 'B');
  const role = {};
  ['SL', 'SR', 'EA', 'IA', 'EB', 'IB'].forEach(id => { const p = pin(id); if (p != null) role[p] = id; });
  return {
    sens: { L: pin('SL'), R: pin('SR') },
    wheel: { L: [A, B].find(c => c.motor === 'L') || null, R: [A, B].find(c => c.motor === 'R') || null },
    power: other.VP === 'BP' && other.VN === 'BN', role,
    complete: ['SL', 'SR', 'EA', 'IA', 'EB', 'IB', 'OA', 'OB', 'VP', 'VN'].every(id => other[id])
  };
}

// 코드의 핀 번호와 견주기
export function codeRows(m) {
  const wl = m.wheel.L || {}, wr = m.wheel.R || {};
  return [
    ['왼쪽 센서', m.sens.L, STD.sL], ['오른쪽 센서', m.sens.R, STD.sR],
    ['왼쪽 바퀴 속도', wl.spd, STD.Ls], ['왼쪽 바퀴 방향', wl.dir, STD.Ld],
    ['오른쪽 바퀴 속도', wr.spd, STD.Rs], ['오른쪽 바퀴 방향', wr.dir, STD.Rd]
  ].map(([name, got, want]) => ({ name, got: got ?? null, want, speed: name.endsWith('속도') }));
}
export const matchesCode = m => codeRows(m).every(r => r.got === r.want);

// 할 일 목록
export function checklist(wires) {
  const has = id => wires.some(w => w.includes(id));
  const n = ids => ids.filter(has).length;
  return [
    ['센서 OUT → 아두이노', n(['SL', 'SR']), 2],
    ['속도·방향 → 아두이노', n(['EA', 'IA', 'EB', 'IB']), 4],
    ['모터 → 모터 드라이버', n(['OA', 'OB']), 2],
    ['배터리 → 모터 드라이버', n(['VP', 'VN']), 2]
  ];
}

/* ---------- 그림(SVG) ---------- */
const COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#a855f7', '#0ea5e9', '#ec4899', '#84cc16', '#14b8a6'];
function wirePath(a, b) {
  const A = TERMS[a], B = TERMS[b], k = Math.max(30, Math.min(90, Math.hypot(A.x - B.x, A.y - B.y) * .45));
  return `M${A.x} ${A.y} C${A.x + A.d[0] * k} ${A.y + A.d[1] * k} ${B.x + B.d[0] * k} ${B.y + B.d[1] * k} ${B.x} ${B.y}`;
}
const T = (x, y, t, cls = 'bt', anchor = 'middle') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${t}</text>`;
export function svgOf(wires, pending) {
  let s = '';
  // 아두이노
  s += '<rect x="14" y="56" width="136" height="334" rx="10" fill="#177f8d"/><rect x="4" y="80" width="18" height="34" rx="3" fill="#cbd5e1"/><rect x="6" y="330" width="16" height="28" rx="3" fill="#1f2937"/>';
  s += T(70, 82, '아두이노', 'bt big') + '<rect x="128" y="94" width="16" height="280" rx="3" fill="#0f5560"/>';
  PIN_NUMS.forEach((n, i) => { s += T(120, 110 + i * 28, (PWM.includes(n) ? '~' : '') + n, 'bt pin', 'end'); });
  // 센서 두 개
  [['SL', 210, '왼쪽 센서'], ['SR', 330, '오른쪽 센서']].forEach(([id, x, name]) => {
    s += `<rect x="${x}" y="6" width="84" height="44" rx="6" fill="#1f2937"/><circle cx="${x + 26}" cy="19" r="5" fill="#93c5fd"/><circle cx="${x + 58}" cy="19" r="5" fill="#0b0d10" stroke="#475569"/>`;
    s += T(x + 42, 42, name, 'bt sm') + T(TERMS[id].x - 12, 64, 'OUT', 'dt', 'end');
  });
  // 모터 드라이버
  s += '<rect x="236" y="112" width="150" height="170" rx="8" fill="#c0392b"/><rect x="296" y="140" width="40" height="30" rx="3" fill="#111827"/>' + T(311, 132, '모터 드라이버', 'bt');
  [['EA', 'A 속도'], ['IA', 'A 방향'], ['EB', 'B 속도'], ['IB', 'B 방향']].forEach(([id, t]) => { s += T(248, TERMS[id].y + 4, t, 'bt sm', 'start'); });
  [['OA', 'A 모터'], ['OB', 'B 모터']].forEach(([id, t]) => { s += T(374, TERMS[id].y + 4, t, 'bt sm', 'end'); });
  s += T(286, 272, '+', 'bt') + T(336, 272, '−', 'bt');
  // 모터
  [['ML', 142, '왼쪽'], ['MR', 210, '오른쪽']].forEach(([id, y, t]) => {
    s += `<rect x="416" y="${y}" width="58" height="56" rx="6" fill="#facc15"/><rect x="440" y="${y + 4}" width="30" height="48" rx="4" fill="#eab308"/>`;
    s += T(445, y + 25, t, 'dt b') + T(445, y + 41, '모터', 'dt b');
  });
  // 배터리
  s += '<rect x="250" y="338" width="122" height="52" rx="6" fill="#1f2937"/><rect x="250" y="376" width="122" height="14" rx="0" fill="#f97316"/>' + T(311, 368, '배터리 6V', 'bt sm');
  s += T(270, 356, '+', 'bt') + T(352, 356, '−', 'bt');
  // 전선
  wires.forEach(([a, b], i) => {
    const col = a === 'VP' || b === 'VP' ? '#dc2626' : a === 'VN' || b === 'VN' ? '#111827' : COLORS[i % COLORS.length];
    const d = wirePath(a, b);
    s += `<g class="wg" data-w="${i}"><path class="wire" d="${d}" stroke="${col}"/><path class="whit" d="${d}"/></g>`;
  });
  // 단자
  const used = new Set(wires.flat());
  Object.entries(TERMS).forEach(([id, t]) => {
    s += `<g class="term${used.has(id) ? ' used' : ''}${pending === id ? ' on' : ''}" data-t="${id}"><circle class="hit" cx="${t.x}" cy="${t.y}" r="13"/><circle class="dot" cx="${t.x}" cy="${t.y}" r="6.5"/></g>`;
  });
  return s;
}
