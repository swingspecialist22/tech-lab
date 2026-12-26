/* 기술 실습실 · 수송 › 드론 만들기 ② 연결하기 (배선 그림, 잘못 이을 때 까닭, 시험)
   드론을 위에서 본 그림. 단자 하나에는 전선 하나. 배터리에서 변속기로 가는 굵은 전선은 미리 이어 둔 것으로 친다. */
export const NAMES = ['왼쪽 앞', '오른쪽 앞', '왼쪽 뒤', '오른쪽 뒤'];
const DIG = [2, 3, 4, 5, 6, 7, 8, 9], TILDE = [3, 5, 6, 9];
export const W = 700, H = 504;
const MOT = [[104, 112], [596, 112], [104, 392], [596, 392]];
export const TERMS = {};
DIG.forEach((n, i) => { TERMS['P' + n] = { x: 231 + i * 34, y: 190, d: [0, -1], kind: 'dig' }; });
Object.assign(TERMS, {
  V5: { x: 270, y: 306, d: [0, 1], kind: 'pow' }, GN: { x: 316, y: 306, d: [0, 1], kind: 'pow' }, A4: { x: 384, y: 306, d: [0, 1], kind: 'ana' }, A5: { x: 430, y: 306, d: [0, 1], kind: 'ana' },
  SV: { x: 290, y: 402, d: [0, -1], kind: 'sen' }, SG: { x: 330, y: 402, d: [0, -1], kind: 'sen' }, SC: { x: 370, y: 402, d: [0, -1], kind: 'sen' }, SD: { x: 410, y: 402, d: [0, -1], kind: 'sen' },
  M0: { x: 214, y: 106, d: [1, 0], kind: 'esc' }, M1: { x: 486, y: 106, d: [-1, 0], kind: 'esc' }, M2: { x: 214, y: 398, d: [0, -1], kind: 'esc' }, M3: { x: 486, y: 398, d: [0, -1], kind: 'esc' }
});

/* 두 단자를 이을 수 있으면 '', 안 되면 까닭 */
export function check(a, b) {
  const k = [TERMS[a].kind, TERMS[b].kind].sort().join('-'), s = [a, b].sort().join('-');
  if (k === 'dig-esc') return '';
  if (s === 'SV-V5' || s === 'GN-SG' || k === 'ana-sen' && !/SV|SG/.test(s)) return '';
  if (k === 'pow-sen') return /SC|SD/.test(s) ? '이 자리는 값을 보내는 줄이에요. 전기를 바로 넣으면 안 돼요.' : '전기가 거꾸로 들어가면 센서가 망가져요. 단자에 적힌 이름을 견주어 보세요.';
  if (k === 'ana-sen') return '센서를 켜는 전기는 5V와 GND에서 와요.';
  if (k === 'dig-sen') return /SV|SG/.test(s) ? '센서를 켜는 전기는 5V와 GND에서 와요.' : '센서 값은 정해진 두 핀으로만 와요. 아두이노 아래쪽에서 같은 이름을 찾아보세요.';
  if (/esc/.test(k)) return k === 'esc-esc' ? '변속기끼리는 잇지 않아요.' : '변속기는 아두이노가 보내는 세기 신호를 받아요. 숫자가 적힌 핀에 이어요.';
  return '이 두 단자는 잇지 않아요.';
}
export const link = (wires, id) => { const w = wires.find(q => q.includes(id)); return w ? (w[0] === id ? w[1] : w[0]) : null; };
export const counts = wires => [['기울기 센서', ['SV', 'SG', 'SC', 'SD'].filter(t => link(wires, t)).length, 4], ['모터 변속기', ['M0', 'M1', 'M2', 'M3'].filter(t => link(wires, t)).length, 4]];
/* 센서가 대답하면 '', 아니면 까닭 */
export function sensorFault(wires) {
  if (['SV', 'SG', 'SC', 'SD'].some(t => !link(wires, t))) return '기울기 센서에 이을 전선이 남았어요.';
  return link(wires, 'SD') === 'A4' ? '' : '기울기 센서가 대답하지 않아요. SDA와 SCL이 서로 바뀌지 않았는지 보세요.';
}
export const motorOf = (wires, pin) => { const t = link(wires, 'P' + pin); return t ? +t[1] : -1; };

/* ---------- 그림 ---------- */
const COLORS = ['#f59e0b', '#8b5cf6', '#10b981', '#ec4899'];
const text = (x, y, t, cls = 'bt', anchor = 'middle') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${t}</text>`;
function path(a, b) {
  const m = [a, b].find(t => t === 'M2' || t === 'M3'), p = [a, b].find(t => t[0] === 'P');
  if (m && p) { const q = TERMS[p], e = TERMS[m], s = m === 'M2' ? -1 : 1, x = 350 + s * 168; return `M${q.x} ${q.y} C${q.x} ${q.y - 46} ${x} ${q.y - 60} ${x} ${q.y + 34} L${x} ${e.y - 62} C${x} ${e.y - 26} ${e.x} ${e.y - 44} ${e.x} ${e.y}`; } // 뒤쪽 모터 전선은 보드 옆으로 돌아간다
  const A = TERMS[a], B = TERMS[b], k = Math.max(34, Math.min(120, Math.hypot(A.x - B.x, A.y - B.y) * .42));
  return `M${A.x} ${A.y} C${A.x + A.d[0] * k} ${A.y + A.d[1] * k} ${B.x + B.d[0] * k} ${B.y + B.d[1] * k} ${B.x} ${B.y}`;
}
export function svgOf(wires, pending, live = {}) {
  let s = '';
  MOT.forEach(([x, y]) => { s += `<path d="M350 252 L${x} ${y}" stroke="#c9c5b6" stroke-width="22" stroke-linecap="round"/>`; });
  s += '<rect x="196" y="150" width="308" height="312" rx="26" fill="#dcd8cb"/>';
  s += '<path d="M350 24 l20 24 h-12 v18 h-16 v-18 h-12 z" fill="#bf5029"/>' + text(350, 86, '앞', 'dt big');
  MOT.forEach(([x, y], i) => {
    const c = i === 0 || i === 3 ? '#2f6fdf' : '#e07a10', on = live.motor === i;
    s += `<circle cx="${x}" cy="${y}" r="78" fill="${c}" opacity="${on ? .34 : .13}"/><circle cx="${x}" cy="${y}" r="78" fill="none" stroke="${c}" stroke-width="${on ? 5 : 2}"/>`;
    s += `<g class="pr${on ? ' on' : ''}" style="transform-origin:${x}px ${y}px"><rect x="${x - 72}" y="${y - 7}" width="144" height="14" rx="7" fill="${c}"/></g><circle cx="${x}" cy="${y}" r="17" fill="#4b5563"/>`;
    s += text(x, y + (i < 2 ? 100 : -88), NAMES[i], 'dt b' + (live.want === i ? ' want' : ''));
    const e = TERMS['M' + i], L = i % 2 ? 0 : -66; // 변속기
    s += i < 2 ? `<rect x="${e.x + L}" y="${e.y - 21}" width="66" height="42" rx="6" fill="#374151"/>` + text(e.x + L + 33, e.y - 2, '변속기', 'bt sm') + text(e.x + L + 33, e.y + 13, '신호', 'bt sm dim')
      : `<rect x="${e.x - 33}" y="${e.y}" width="66" height="42" rx="6" fill="#374151"/>` + text(e.x, e.y + 21, '변속기', 'bt sm') + text(e.x, e.y + 35, '신호', 'bt sm dim');
  });
  s += '<rect x="206" y="172" width="288" height="146" rx="10" fill="#177f8d"/><rect x="218" y="181" width="264" height="18" rx="4" fill="#0f5560"/><rect x="250" y="297" width="200" height="18" rx="4" fill="#0f5560"/><rect x="306" y="236" width="88" height="22" rx="3" fill="#0b3f47"/>' + text(350, 252, '아두이노', 'bt');
  DIG.forEach(n => { s += text(TERMS['P' + n].x, 217, (TILDE.includes(n) ? '~' : '') + n, 'bt pin'); });
  [['V5', '5V'], ['GN', 'GND'], ['A4', 'SDA'], ['A5', 'SCL']].forEach(([id, t]) => { s += text(TERMS[id].x, 290, t, 'bt pin'); });
  s += `<rect x="266" y="392" width="168" height="58" rx="7" fill="${live.sensor ? '#15803d' : '#1e3a8a'}"/>` + text(350, 442, '기울기 센서', 'bt sm');
  [['SV', 'VCC'], ['SG', 'GND'], ['SC', 'SCL'], ['SD', 'SDA']].forEach(([id, t]) => { s += text(TERMS[id].x, 424, t, 'bt sm'); });
  wires.forEach(([a, b], i) => {
    const m = [a, b].find(t => t[0] === 'M'), p = a + b, col = m ? COLORS[+m[1]] : /V5/.test(p) ? '#dc2626' : /GN/.test(p) ? '#111827' : /SD/.test(p) ? '#0ea5e9' : '#65a30d', d = path(a, b);
    s += `<g class="wg" data-w="${i}"><path class="wire" d="${d}" stroke="${col}"/><path class="whit" d="${d}"/></g>`;
  });
  const used = new Set(wires.flat());
  Object.entries(TERMS).forEach(([id, t]) => { s += `<g class="term${used.has(id) ? ' used' : ''}${pending === id ? ' on' : ''}${live.bad === id ? ' bad' : ''}" data-t="${id}"><circle class="hit" cx="${t.x}" cy="${t.y}" r="17"/><circle class="dot" cx="${t.x}" cy="${t.y}" r="8"/></g>`; });
  return s;
}
