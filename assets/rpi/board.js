/* 기술 실습실 · 라즈베리파이 40핀 보드 (핀 자리, 회로 계산 설정, 그림)
   브레드보드·부품·회로 계산은 아두이노 실습 것을 함께 쓰고, 보드만 바꿔 끼운다. */
import { AR, usePins } from '../ardu/circuit.js';
import { breadboardSVG } from '../ardu/draw.js';

// 실제 핀 번호(1~40) 순서. G17 = GPIO17
const PHYS = [null,
  '3V3', '5V', 'G2', '5Vb', 'G3', 'GND', 'G4', 'G14', 'GNDb', 'G15',
  'G17', 'G18', 'G27', 'GNDc', 'G22', 'G23', '3V3b', 'G24', 'G10', 'GNDd',
  'G9', 'G25', 'G11', 'G8', 'GNDe', 'G7', 'G0', 'G1', 'G5', 'GNDf',
  'G6', 'G12', 'G13', 'GNDg', 'G19', 'G16', 'G26', 'G20', 'GNDh', 'G21'];
const STEP = 24, X0 = AR.x + 42, YT = AR.y + 34, YB = AR.y + 58;
const labelOf = id => id.startsWith('G') && !id.startsWith('GND') ? id.slice(1) : id.startsWith('3V3') ? '3.3V' : id.startsWith('5V') ? '5V' : 'GND';
export const PI_PINS = PHYS.slice(1).map((id, i) => {
  const phys = i + 1, col = Math.floor(i / 2), top = phys % 2 === 0;
  return { id, phys, label: labelOf(id), bcm: /^G\d/.test(id) ? +id.slice(1) : null, x: X0 + col * STEP, y: top ? YT : YB, top };
});
usePins(PI_PINS);

export const physOf = bcm => PHYS.indexOf('G' + bcm);       // GPIO 번호 → 실제 핀 번호
export const bcmOfPhys = p => (/^G\d/.test(PHYS[p] || '') ? +PHYS[p].slice(1) : null);
export const pinInfo = id => {
  const p = PI_PINS.find(q => q.id === id);
  if (!p) return '';
  const what = p.bcm != null ? `GPIO${p.bcm}` : p.label === 'GND' ? 'GND (0V)' : p.label;
  return `${p.phys}번 핀 · ${what}`;
};

// 회로 계산 설정: 핀은 3.3V, 풀업 약 50kΩ, 핀 하나에 16mA까지
export const PI = {
  n: 28, node: n => 'G' + n, name: n => 'GPIO' + n, high: 3.3, pullTo: '3V3', pullG: 1 / 50000, full: 0.0032,
  src: [['5V', 5, '5V'], ['3V3', 3.3, '3.3V'], ['GND', 0, 'GND']],
  join: [['5V', '5Vb'], ['3V3', '3V3b'], ...['GNDb', 'GNDc', 'GNDd', 'GNDe', 'GNDf', 'GNDg', 'GNDh'].map(g => ['GND', g])]
};

const T = (x, y, t, o = '') => `<text x="${x}" y="${y}" ${o}>${t}</text>`;
const COL = { '3.3V': '#fdba74', '5V': '#fca5a5', GND: '#cbd5e1' };
export function piBoardSVG() {
  let s = breadboardSVG();
  const { x, y, w, h } = AR;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#1f8a4c" stroke="#16683a" stroke-width="1.5"/>`;
  // 핀 머리
  s += `<rect x="${X0 - 13}" y="${YT - 13}" width="${19 * STEP + 26}" height="${YB - YT + 26}" rx="3" fill="#16181c"/>`;
  PI_PINS.forEach(p => {
    s += `<rect x="${p.x - 4}" y="${p.y - 4}" width="8" height="8" fill="#d4af37"/>`;
    const c = COL[p.label] || '#fff', fs = p.label.length > 3 ? 6.6 : 8;
    s += T(p.x, p.top ? p.y - 17 : p.y + 23, p.label, `font-size="${fs}" font-weight="800" fill="${c}" text-anchor="middle"`);
  });
  const sm = 'font-size="7.5" fill="rgba(255,255,255,.65)" text-anchor="middle"';
  s += T(X0 - 22, YB + 3, '1', sm) + T(X0 - 22, YT + 3, '2', sm) + T(X0 + 19 * STEP + 22, YB + 3, '39', sm) + T(X0 + 19 * STEP + 22, YT + 3, '40', sm);
  // 보드 모습
  s += `<rect x="${x + 196}" y="${y + 96}" width="56" height="56" rx="5" fill="#b9bfc7" stroke="#8a939e"/><rect x="${x + 204}" y="${y + 104}" width="40" height="40" rx="3" fill="#d4d8de"/>`;
  s += `<rect x="${x + 272}" y="${y + 104}" width="42" height="38" rx="3" fill="#26292e"/>`;
  s += `<rect x="${x + 70}" y="${y + 100}" width="58" height="44" rx="4" fill="#c7ccd3" stroke="#8a939e"/>`;
  [[0, '#c9ced6'], [1, '#2563eb'], [2, '#2f3238']].forEach(([i, c]) => {
    s += `<rect x="${x + w - 62}" y="${y + 84 + i * 28}" width="68" height="24" rx="3" fill="#c9ced6" stroke="#8a939e"/>`;
    if (i) s += `<rect x="${x + w - 54}" y="${y + 92 + i * 28}" width="54" height="8" fill="${c}"/>`;
  });
  s += T(x + 400, y + 126, 'Raspberry Pi', 'font-size="15" font-weight="800" fill="rgba(255,255,255,.92)" text-anchor="middle"');
  s += T(x + 400, y + 142, '라즈베리파이 · 숫자는 GPIO 번호', 'font-size="9" fill="rgba(255,255,255,.75)" text-anchor="middle"');
  s += `<rect x="${x + 20}" y="${y + 106}" width="11" height="6" rx="1.5" fill="#ff5a5a"/>` + T(x + 38, y + 112, 'PWR', 'font-size="7.5" fill="#e3f5ea"');
  s += `<rect id="ledL" x="${x + 20}" y="${y + 120}" width="11" height="6" rx="1.5" fill="#24452e"/>` + T(x + 38, y + 126, 'ACT', 'font-size="7.5" fill="#e3f5ea"');
  return s;
}
