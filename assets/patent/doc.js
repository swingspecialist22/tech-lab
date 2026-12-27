/* 기술 실습실 · 발명 › 특허 받기: ③ 설명서 만들기 (교과서 164쪽: 도면에 부호 넣기, 발명 설명서 쓰기)
   도면에 부호를 붙인 다음 설명서의 빈칸을 채우면, 그 설명서만 보고 만든 물건이 오른쪽에 나온다. 틀리게 쓰면 엉뚱한 물건이 된다 */
const INK = '#44403c';
/* ---------- 만든 물건 그림 (160x140) ---------- */
const cup = (x, y, w, h, fill) => `<path d="M${x} ${y}h${w}l${-w * .13} ${h}h${-w * .74}z" fill="#dbeafe" fill-opacity=".6" stroke="#2563eb" stroke-width="2"/>${fill ? `<path d="M${x + w * .065} ${y + h * .5}h${w * .87}l${-w * .065} ${h * .5}h${-w * .74}z" fill="${fill === 'drink' ? '#fb923c' : '#60a5fa'}"/>` : ''}${fill === 'drink' ? `<path d="M${x + w * .55} ${y + h * .8}l${w * .3} ${-h * 1.1}" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>` : ''}`;
const drop = (x, y) => `<path d="M${x} ${y}q5 7 0 10q-5-3 0-10z" fill="#60a5fa"/>`;
function umbrella(a, open) { // a: [컵 자리 tip/grip, 내려오는 때 open/fold, 담는 것 water/drink]
  const tip = a[0] === 'tip', out = (a[1] === 'open') === open, drink = a[2] === 'drink';
  if (open) return `${[[24, 12], [48, 4], [112, 6], [138, 16], [14, 40], [148, 44]].map(p => drop(...p)).join('')}<path d="M80 40v84q0 9-9 9t-9-8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M18 88q8-50 62-52 54 2 62 52-10-9-20 0-11-9-21 0-10-9-21 0-11-9-21 0-10-9-21 0-10-9-20 0z" fill="#e0874f" stroke="${INK}" stroke-width="1.8"/><path d="M80 38q-20 18-21 50M80 38q20 18 21 50" fill="none" stroke="${INK}" stroke-opacity=".35"/>${tip ? (out ? cup(66, 12, 28, 25, drink ? 'drink' : 'water') : '<rect x="70" y="32" width="20" height="6" rx="2" fill="#93c5fd" stroke="#2563eb"/>') : out ? cup(84, 100, 26, 26, drink ? 'drink' : '') : '<rect x="75" y="104" width="10" height="7" rx="2" fill="#93c5fd" stroke="#2563eb"/>'}`;
  const wet = !(tip && out);
  return `${wet ? `<ellipse cx="80" cy="133" rx="38" ry="5" fill="#93c5fd"/>${drop(80, 112)}${drop(72, 118)}${drop(89, 117)}` : ''}<path d="M80 26V13q0-8 8-8t8 8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M80 22 65 36q-3 40 12 68h6q15-28 12-68z" fill="#e0874f" stroke="${INK}" stroke-width="1.8"/><path d="M73 34q-1 36 5 66M87 34q1 36-5 66" fill="none" stroke="${INK}" stroke-opacity=".35"/><path d="M80 104v7" stroke="${INK}" stroke-width="3"/>${tip ? (out ? cup(59, 92, 42, 40, drink ? 'drink' : 'water') : '<rect x="70" y="97" width="20" height="6" rx="2" fill="#93c5fd" stroke="#2563eb"/>') : out ? cup(98, 12, 28, 27, drink ? 'drink' : '') : '<rect x="75" y="17" width="10" height="7" rx="2" fill="#93c5fd" stroke="#2563eb"/>'}`;
}
function pot(a, now) { // a: [물통 자리 under/over, 끈 in/side, 물길 up/pour], now: 만든 날, 아니면 일주일 뒤
  const over = a[0] === 'over', side = a[1] === 'side', pour = a[2] === 'pour', good = !over && !side && !pour, dry = !now && !good, ty = over ? 6 : 104, lv = now ? .25 : good ? .6 : pour ? .85 : .25;
  const leaf = dry ? '#a3843d' : '#4ade80', line = dry ? '#7c5a1e' : '#15803d';
  const plant = over ? `<path d="M80 62q-4-14-30-10M80 62q4-14 32-8M80 62q-2-10-18-18M80 62q4-10 18-16" fill="none" stroke="${line}" stroke-width="5" stroke-linecap="round"/>` : dry ? `<path d="M80 62q0-22-16-24-12 0-13 18M80 60q1-18 15-18 11 1 12 16" fill="none" stroke="${line}" stroke-width="3"/><path d="M51 56q-7 8 0 16 7-8 0-16zM107 58q-6 8 1 15 6-8-1-15z" fill="${leaf}" stroke="${line}"/>`
    : `<path d="M80 62V${now ? 34 : 24}" stroke="${line}" stroke-width="3"/><path d="M80 52q-3-15-22-17 1 15 22 17zM80 47q3-17 23-20-1 18-23 20z" fill="${leaf}" stroke="${line}"/>${now ? `<path d="M80 38q-8-12 0-22 8 10 0 22z" fill="${leaf}" stroke="${line}"/>` : '<g fill="#f472b6"><circle cx="80" cy="10" r="6"/><circle cx="71" cy="16" r="6"/><circle cx="89" cy="16" r="6"/><circle cx="75" cy="25" r="6"/><circle cx="85" cy="25" r="6"/></g><circle cx="80" cy="18" r="5" fill="#fde047"/>'}`;
  const tank = `<rect x="54" y="${ty}" width="52" height="30" rx="4" fill="#fff" stroke="#2563eb" stroke-width="2"/><rect x="55.5" y="${ty + 28.5 * lv}" width="49" height="${28.5 * (1 - lv)}" fill="#60a5fa"/>`;
  return `${pour && !now ? '<ellipse cx="80" cy="134" rx="66" ry="6" fill="#93c5fd"/>' : ''}${tank}${plant}<path d="M50 62h60l-9 41H59z" fill="#d97757" stroke="${INK}" stroke-width="1.8"/><path d="M53 67h54l-1.500 7H54.500z" fill="${dry && !pour ? '#c8a878' : '#6b4423'}"/>${side ? `<path d="M88 68q30-16 36 6v36" fill="none" stroke="#fff" stroke-width="5"/><path d="M88 68q30-16 36 6v36" fill="none" stroke="${INK}" stroke-width="1.500" stroke-dasharray="4 3"/>` : (d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="5"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="1.500" stroke-dasharray="4 3"/>`)(over ? 'M84 74q26-20 12-46' : 'M80 72q-6 14 0 28t0 26')}${pour ? `<path d="M60 40v22M70 36v26M92 36v26M102 40v22M46 66q-6 8-4 18M114 66q6 8 4 18" stroke="#3b82f6" stroke-width="4" stroke-linecap="round" stroke-opacity=".75" fill="none"/>` : ''}`;
}

/* ---------- 두 발명: 도면 부호(part)와 설명서 빈칸(line) ---------- */
export const DOC = [
  { name: '빗물 안 흘리는 우산', e: '☂️', draw: umbrella, state: ['펼쳤을 때', '접었을 때'],
    part: [[100, '우산 천', 452, 226, 330, 214], [200, '컵', 486, 420, 366, 418], [300, '손잡이', 208, 62, 312, 54], [400, '우산대', 208, 128, 316, 116]],
    line: [
      { a: '컵(200)은', b: '끝에 있다.', o: [['tip', '우산 천(100)'], ['grip', '손잡이(300)']], no: '컵이 손잡이에 달렸어요.' },
      { a: '우산을', b: '컵이 내려온다.', o: [['fold', '접으면'], ['open', '펴면']], no: '접었을 때 컵이 없어서 빗물이 떨어져요.' },
      { a: '컵에는', b: '담는다.', o: [['water', '빗물을'], ['drink', '음료를']], no: '컵에 음료를 담은 우산이 됐어요.' }
    ] },
  { name: '저절로 물 주는 화분', e: '🪴', draw: pot, state: ['만든 날', '일주일 뒤'],
    part: [[100, '화분', 540, 236, 432, 250], [200, '끈', 156, 262, 344, 284], [300, '물통', 540, 410, 432, 404]],
    line: [
      { a: '물통(300)은 화분(100)', b: '둔다.', o: [['under', '아래에'], ['over', '위에']], no: '물통이 위에 올라가서 풀이 눌렸어요.' },
      { a: '끈(200)은 흙에서', b: '이어진다.', o: [['in', '물통 속으로'], ['side', '화분 밖으로']], no: '끈이 물에 닿지 않아서 풀이 시들었어요.' },
      { a: '물은', b: '흙을 적신다.', o: [['up', '끈을 타고 올라와'], ['pour', '위에서 쏟아져']], no: '물이 위에서 쏟아져 바닥까지 넘쳤어요.' }
    ] }
];
export const answer = D => D.line.map(l => l.o[0][0]);
export const wrong = (D, pick) => D.line.find((l, i) => pick[i] !== l.o[0][0]);

/* ---------- 도면에 부호 붙이기 (700x504) ---------- */
const LINE = [
  '<path d="M320 138V62q0-26 22-26t22 26"/><path d="M320 138c-18 14-34 26-38 44-6 70 8 148 30 206h16c22-58 36-136 30-206-4-18-20-30-38-44z" fill="#f5f5f4"/><path d="M308 160c-6 70-4 160 8 226M332 160c6 70 4 160-8 226" stroke-width="1.6"/><path d="M320 388v26"/><path d="M276 366h88l-10 78h-68z" fill="#fff" fill-opacity=".6"/><path d="M276 366h88" stroke-width="5"/>',
  '<path d="M268 334h164v116H268z" fill="#fff"/><path d="M268 372h164" stroke-width="1.6" stroke-dasharray="10 6"/><path d="M350 186v-70M350 160q-8-42-60-48 4 42 60 48zM350 144q8-44 62-50-2 46-62 50zM350 116q-20-34 0-62 20 28 0 62z" fill="#f5f5f4"/><path d="M252 186h196l-28 146H280z" fill="#fff"/><path d="M256 206h188" stroke-width="1.6"/><path d="M350 222q-18 52 0 104t0 98" stroke-width="7"/>'
];
export function sheet(r, put, sel, bad) {
  return `<rect x="70" y="8" width="560" height="488" fill="#fff" stroke="#d6d3c8"/><rect x="82" y="20" width="536" height="464" fill="none" stroke="#a8a29e"/><text class="lt" x="350" y="476" font-size="17" fill="#57534e">도면 1</text>
    <g fill="none" stroke="#1f1e1d" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${LINE[r]}</g>
    ${DOC[r].part.map(([no, , x, y, tx, ty], i) => `<g class="pt-tag${bad === i ? ' no' : ''}" data-tag="${i}"><path d="M${x} ${y}L${tx} ${ty}" stroke="#1f1e1d" stroke-width="1.4"/><circle cx="${tx}" cy="${ty}" r="4" fill="#1f1e1d"/><circle cx="${x}" cy="${y}" r="30" fill="${put[i] ? '#ecfdf3' : sel != null ? '#fff7ed' : '#fff'}" stroke="${put[i] ? '#16a34a' : '#c2572f'}" stroke-width="2.6"${put[i] ? '' : ' stroke-dasharray="6 5"'}/><text class="lt" x="${x}" y="${y + 7}" font-size="20" fill="${put[i] ? '#15803d' : '#c2572f'}">${put[i] ? no : '?'}</text></g>`).join('')}`;
}
