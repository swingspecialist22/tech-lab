/* 기술 실습실 · 건설 › 산 넘어 도로 내기 (화면)
   ① 기울기 맞추기  ② 깎은 흙으로 메우기  ③ 터널과 다리로 공사비 줄이기  ④ 번호가 같은 산에서 겨루기 */
import { $, clamp, makePage, ask } from '../construct/page.js';
import { TERRAIN, numbered, natural, ground, roadAt, calc, cheapest, N, SEG, LEN, MAXG, TOP, LOW, COVER } from './road-sim.js';
import { W, H, X0, X1, toWorld, drawRoad, drawCross, crossText } from './road-draw.js';

const BUDGET = 100;
const missions = [
  { key: 'slope', name: '① 길 잇기', text: `짐 실은 트럭이 건너갈 길을 내세요. 기울기는 ${MAXG}%까지예요.`, learn: ['<b>기울기(%) = 높이 차 ÷ 수평 거리 × 100</b>', '높은 곳은 깎고(절토) 낮은 곳은 흙을 쌓아(성토) 길을 완만하게 만들어요.', '가파르면 무거운 차가 오르기 어렵고, 내려올 때는 브레이크가 뜨거워져 위험해요.'] },
  { key: 'soil', name: '② 흙 맞추기', text: '깎은 흙으로 낮은 곳을 메우세요. 남거나 모자라는 흙을 10% 안으로 줄이세요.', learn: ['깎은 흙을 가까운 곳에 쌓으면 흙을 버리거나 사 오지 않아도 돼요.', '깎는 양과 쌓는 양을 맞추는 일은 도로 설계에서 아주 중요해요.', '기울기를 지키면서 길의 높이를 조금만 바꿔도 흙의 양이 크게 달라져요.'] },
  { key: 'cost', name: '③ 터널과 다리', text: `터널과 다리도 써서 ${BUDGET}억 원 안에 길을 내세요.`, learn: ['얕으면 깎거나 쌓고, 깊으면 <b>터널</b>, 강은 <b>다리</b>가 유리해요.', '깊이가 2배면 깎는 흙은 2배보다 훨씬 많아요.', '터널과 다리는 산과 동물의 길을 지키는 데도 도움이 돼요.'] },
  { key: 'race', name: '④ 겨루기', text: '번호가 같으면 산도 같아요. 누가 더 싸게 길을 낼까요?' }
];

const S = {}; let time = 0, no = 1, C = null, crossKey = '';
const page = makePage({ prefix: 'road', missions, aspect: H / W, enter, reset, draw });
const { say, solve, cv } = page, g = cv.getContext('2d');
const s = () => S[page.key()], busy = () => ['build', 'drive', 'flood'].includes(s().ph), money = () => page.key() === 'cost' || page.key() === 'race';
function fresh(k) { const t = k === 'race' ? numbered(no) : TERRAIN[k]; return { t, r: natural(t), want: Array(N).fill(0), sel: 0, at: 0, ph: 'plan', b: X0, truck: null, flood: 0, rec: [], n: 0, best: null }; }
const won = c => c < .05 ? '0억' : `${c.toFixed(1)}억`, soil = v => `${v.toFixed(1)}만 ㎥`, balance = () => Math.abs(C.left) / Math.max(C.C, C.F, .01);

/* ---------- 구간 칸 ---------- */
const KIND = { cut: '깎기', fill: '쌓기', tunnel: '터널', bridge: '다리' };
function strip() {
  const st = s(), m = money(), tag = m ? 'button' : 'div', full = page.key() !== 'slope';
  $('strip').innerHTML = C.segs.map(x => `<${tag} class="rd-cell ${x.earth ? '' : x.kind}${full && Math.floor(st.at / SEG) === x.i && st.at ? ' sel' : ''}" data-i="${x.i}"${m ? ` aria-label="${x.i + 1}번 구간 기울기 ${x.g}%, ${KIND[x.kind]} ${won(x.cost)} 원"` : ''}><span class="g${Math.abs(x.g) > MAXG ? ' bad' : ''}"><i>${x.g > 0 ? '↗' : x.g < 0 ? '↘' : ''}</i>${Math.abs(x.g)}%</span>${full ? `<span class="k">${KIND[x.kind]}</span><span class="c">${m ? (x.cost >= 10 ? Math.round(x.cost) + '억' : won(x.cost)) : Math.max(x.cut, x.fill).toFixed(1) + '만'}</span>` : ''}</${tag}>`).join('');
}
$('strip').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || busy()) return; const st = s(), i = +b.dataset.i, x = C.segs[i]; plan(); st.at = i * SEG + 50; st.sel = 0;
  if (!x.earth) st.want[i] = 0; else if (x.canT || x.canB) st.want[i] = 1;
  else { refresh(); say(x.cut > x.fill ? `💡 터널을 뚫으려면 위에 흙이 ${COVER} m 넘게 남아 있어야 해요.` : '💡 다리를 놓으려면 길이 땅보다 더 높이 떠 있어야 해요.'); $('strip').children[i].classList.add('no'); return; }
  say(''); refresh(); $('strip').children[i].focus();
});

/* ---------- 오른쪽 ---------- */
function ctl() {
  const k = page.key(), st = s();
  if (k === 'slope') { const bad = C.segs.filter(x => Math.abs(x.g) > MAXG).length; $('ctl').innerHTML = `<p class="qk-desc" style="margin-top:0">동그라미를 위아래로 끌거나, 손으로 쭉 그어 길을 정하세요.</p><p class="qk-key"><span><i style="background:#f3a6a6"></i>깎을 곳</span><span><i style="background:#f3d27a"></i>쌓을 곳</span></p><p class="rd-left${bad ? '' : ' ok'}">${bad ? `${MAXG}%가 넘는 구간 ${bad}곳` : `모든 구간이 ${MAXG}% 이하예요`}</p>`; return; }
  const cross = `<div class="rd-cross"><canvas id="cross"></canvas><p id="crossT"></p></div>`;
  if (k === 'soil') {
    const mx = Math.max(C.C, C.F, 1), ok = balance() <= .1;
    $('ctl').innerHTML = `<div class="rd-bars"><div><span>깎는 흙</span><i style="width:${C.C / mx * 100}%"></i><b>${soil(C.C)}</b></div><div><span>쌓는 흙</span><i style="width:${C.F / mx * 100}%"></i><b>${soil(C.F)}</b></div></div><p class="rd-left${ok ? ' ok' : ''}">${ok ? '흙의 양이 거의 맞아요' : `${soil(Math.abs(C.left))} ${C.left > 0 ? '남아요' : '모자라요'} (덤프트럭 ${(Math.round(Math.abs(C.left) * 10) * 100).toLocaleString()}대)`}</p>${cross}`;
  } else {
    const over = k === 'cost' && C.total > BUDGET;
    $('ctl').innerHTML = (k === 'race' ? `<div class="rd-num"><label for="no">산 번호</label><button class="btn sm" data-d="-1" aria-label="이전 산">◀</button><input id="no" inputmode="numeric" value="${no}"><button class="btn sm" data-d="1" aria-label="다음 산">▶</button></div>` : `<p class="qk-desc" style="margin-top:0">그림 아래 칸을 누르면 터널이나 다리로 바뀌어요.</p>`)
      + `<div class="budget"><span>공사비</span><div class="meter"><i style="width:${Math.min(100, C.total / (k === 'cost' ? BUDGET * 1.6 : 250) * 100)}%;${over ? 'background:var(--bad)' : k === 'cost' ? 'background:var(--ok)' : ''}"></i></div><b>${won(C.total)} 원</b></div>
      <div class="rd-cost"><span>깎고 쌓기<b>${won(C.earth)}</b></span><span>${C.left >= 0 ? '흙 버리기' : '흙 사 오기'}<b>${won(C.extra)}</b></span><span>터널<b>${won(C.tunnel)}</b></span><span>다리<b>${won(C.bridge)}</b></span></div>${cross}`;
  }
  crossKey = ''; cross2();
}
function cross2() { // 앞에서 본 모습
  const c = $('cross'); if (!c || !c.clientWidth) return; const st = s(), at = st.at || deepest(), d = roadAt(st.r, at) - ground(st.t, at), x = C.segs[Math.min(N - 1, Math.floor(at / SEG))];
  const mine = [x, C.segs[Math.max(0, Math.ceil(at / SEG) - 1)]].find(y => !y.earth), kind = mine ? mine.kind : 'earth', dp = Math.min(2, devicePixelRatio || 1), key = [d.toFixed(1), kind, c.clientWidth].join(); if (key === crossKey) return; crossKey = key;
  c.width = c.clientWidth * dp; c.height = c.clientHeight * dp; drawCross(c.getContext('2d'), c.width, c.height, d, kind);
  $('crossT').innerHTML = `앞에서 본 모습<b>${crossText(d, kind)}</b>`;
}
function deepest() { let b = 50, m = -1; for (let x = 10; x < LEN; x += 10) { const d = Math.abs(roadAt(s().r, x) - ground(s().t, x)); if (d > m) { m = d; b = x; } } return b; }
$('ctl').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) setNo(no + +b.dataset.d); });
$('ctl').addEventListener('change', e => { if (e.target.id === 'no') setNo(parseInt(e.target.value, 10)); });
function setNo(n) { no = clamp(n || 1, 1, 99); S.race = fresh('race'); say(''); ask(''); enter('race'); }

/* ---------- 길 바꾸기 ---------- */
function plan() { const st = s(); st.ph = 'plan'; st.b = X0; st.truck = null; st.flood = 0; ask(''); }
function refresh() { C = calc(s().t, s().r, s().want); strip(); ctl(); sync(); }
function put(i, h) { if (i < 1 || i >= N) return false; const v = clamp(Math.round(h), LOW, TOP), st = s(); st.sel = i; st.at = i * SEG; if (st.r[i] === v) return false; st.r[i] = v; return true; }
let drag = null;
cv.addEventListener('pointerdown', e => {
  if (busy()) return; const p = toWorld(cv, e.clientX, e.clientY), i = Math.round(p.x / SEG), st = s(), far = Math.hypot((p.x - i * SEG) * p.px, (p.h - (st.r[i] || 0)) * 3 * p.px);
  drag = { lock: i > 0 && i < N && far < 30 ? i : 0, x: p.x, h: p.h, off: 0 }; if (drag.lock) { drag.off = st.r[i] - p.h; st.sel = i; st.at = i * SEG; if (st.ph !== 'plan') { plan(); say(''); } refresh(); }
  try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 합성 이벤트 */ }
});
cv.addEventListener('pointermove', e => {
  if (!drag) return; const p = toWorld(cv, e.clientX, e.clientY); let ch = false;
  if (drag.lock) { if (Math.abs(p.x - drag.lock * SEG) > 62) { drag.x = drag.lock * SEG; drag.h = s().r[drag.lock]; drag.lock = 0; } else ch = put(drag.lock, p.h + drag.off); }
  if (!drag.lock) { const a = Math.min(drag.x, p.x), b = Math.max(drag.x, p.x); for (let i = 1; i < N; i++) if (i * SEG > a && i * SEG <= b) ch = put(i, drag.h + (p.h - drag.h) * (i * SEG - drag.x) / (p.x - drag.x)) || ch; drag.x = p.x; drag.h = p.h; }
  if (ch) { if (s().ph !== 'plan') plan(); say(''); refresh(); }
});
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { drag = null; });
cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!k || busy()) return; e.preventDefault(); const st = s(); if (k[0]) { st.sel = clamp((st.sel || (k[0] > 0 ? 0 : N)) + k[0], 1, N - 1); st.at = st.sel * SEG; } else { if (!st.sel) st.sel = 1; put(st.sel, st.r[st.sel] + k[1]); say(''); } plan(); refresh(); });

/* ---------- 공사하고 달리기 ---------- */
$('run').addEventListener('click', () => { const st = s(); say(''); plan(); st.ph = 'build'; st.b = 0; st.sel = 0; sync(); });
$('stop').addEventListener('click', () => { plan(); say(''); sync(); });
function sync() { const st = s(); $('run').disabled = busy(); $('stop').disabled = !busy(); $('run').textContent = st.ph === 'end' ? '↻ 다시' : '▶ 공사하고 달리기'; $('ctl').querySelectorAll('.rd-num button, .rd-num input').forEach(e => { e.disabled = busy(); }); }
function step(dt) {
  const st = s();
  if (st.ph === 'build') { st.b += dt * 330; if (st.b >= LEN) { st.b = X1 + 200; if (C.blocked) { st.ph = 'flood'; st.flood = .01; } else { st.ph = 'drive'; st.truck = { x: -44, v: 90 }; } } return; }
  if (st.ph === 'flood') { st.flood = Math.min(1, st.flood + dt / 1.3); if (st.flood >= 1) end('flood'); return; }
  const k = st.truck; if (!k) return;
  if (st.ph === 'end') { if (k.stop === 'up' && k.roll > 0) { const d = Math.min(k.roll, dt * 26); k.roll -= d; k.x -= d; } return; }
  if (st.ph !== 'drive') return;
  const i = Math.floor(k.x / SEG), g2 = k.x < 0 || k.x >= LEN ? 0 : st.r[i + 1] - st.r[i], in2 = k.x - i * SEG;
  let to = 205 - Math.max(0, g2) * 12; if (g2 > MAXG) to = Math.max(8, 110 * (1 - in2 / 42)); if (g2 < -MAXG) { to = 330; k.smoke = in2 > 30; } else if (g2 <= MAXG) k.smoke = g2 > 6;
  if (g2 > MAXG) k.smoke = true;
  k.v += (to - k.v) * Math.min(1, dt * (g2 > MAXG ? 9 : 3.4)); k.x += k.v * dt;
  if (g2 > MAXG && in2 > 36) { k.stop = 'up'; k.roll = 16; return end('up', i); }
  if (g2 < -MAXG && in2 > 84) { k.stop = 'down'; return end('down', i); }
  if (k.x > LEN + 14) end('ok');
}
const RES = { up: '못 오름', down: '너무 가파른 내리막', flood: '강이 막힘', ok: '도착' };
function end(how, i) {
  const st = s(), k = page.key(); st.ph = 'end'; st.n++;
  st.rec.unshift({ n: st.n, how, steep: C.steep, C: C.C, F: C.F, total: C.total, T: C.nT, B: C.nB }); st.rec.length = Math.min(8, st.rec.length); rec(); sync();
  if (how === 'up') return say(`💡 ${i + 1}번 구간이 ${Math.abs(C.segs[i].g)}% 오르막이라 트럭이 못 올라가요. 앞 구간부터 조금씩 높여 보세요.`);
  if (how === 'down') return say(`💡 ${i + 1}번 구간이 ${Math.abs(C.segs[i].g)}% 내리막이라 브레이크가 뜨거워졌어요. 더 완만하게 바꿔 보세요.`);
  if (how === 'flood') return say(`💡 흙이 강을 막아 물이 넘쳤어요. 물이 지나갈 자리가 있어야 해요.`);
  if (k === 'slope') {
    if (page.learned()) return say('트럭이 무사히 건넜어요!');
    say('트럭이 무사히 건넜어요! 아래 물음에 답해 보세요.');
    ask('200 m 가는 동안 12 m 높아지는 길의 기울기는?', [['12', '12%'], ['6', '6%'], ['24', '24%']], { v: '6', go: () => solve('맞아요! 12 ÷ 200 × 100 = 6%예요.', `가장 가파른 곳이 ${C.steep}%인 길을 냈어요.`) }, v => say(v === '12' ? '💡 100 m가 아니라 200 m를 갔어요.' : '💡 높이 차를 수평 거리로 나누어 보세요.'));
    page.fitRec(); return;
  }
  if (k === 'soil') {
    if (balance() <= .1) return page.learned() ? say('길도 잇고 흙의 양도 맞췄어요!') : solve('길도 잇고 흙의 양도 맞췄어요!', `${soil(C.C)}를 깎아 ${soil(C.F)}를 쌓았어요.`);
    return say(`트럭은 건넜지만 흙이 ${soil(Math.abs(C.left))} ${C.left > 0 ? '남아요. 골짜기를 더 높게 메우거나 산을 덜 깎아 보세요.' : '모자라요. 산을 더 깎거나 골짜기를 덜 메워 보세요.'}`);
  }
  if (k === 'cost') {
    if (C.total > BUDGET) { const x = [...C.segs].filter(y => y.earth && (y.canT ? y.cost > 20 : y.canB && y.cost > 18)).sort((a, b) => b.cost - a.cost)[0]; return say(`길은 이었지만 예산을 ${won(C.total - BUDGET)} 원 넘었어요. ${x ? `${x.i + 1}번 구간을 다른 방법으로 바꿔 보세요.` : C.extra > 12 ? `${C.left > 0 ? '남는' : '모자라는'} 흙을 줄여 보세요.` : '길의 높이를 바꿔 터널과 다리를 줄여 보세요.'}`); }
    if (page.learned()) return say(`${won(C.total)} 원에 완성했어요!`, 'ok');
    say(`${won(C.total)} 원에 완성했어요! 아래 물음에 답해 보세요.`); const cost = C.total;
    ask('깊은 곳에서 터널이 더 싼 까닭은?', [['a', '터널은 길이가 짧아서'], ['b', '깊을수록 깎는 흙이 크게 늘어서'], ['c', '터널은 흙을 안 파서']], { v: 'b', go: () => solve('맞아요! 깊을수록 양옆도 넓게 깎아야 해요.', `터널 ${C.nT * SEG} m, 다리 ${C.nB * SEG} m로 ${won(cost)} 원에 완성했어요.`) }, v => say(v === 'a' ? '💡 어느 방법이든 지나가는 거리는 같아요.' : '💡 터널도 땅속의 흙을 파내요. 앞에서 본 모습을 비교해 보세요.'));
    page.fitRec(); return;
  }
  const mine = C.total, prev = st.best; st.best = prev == null ? mine : Math.min(prev, mine); st.par = st.par || cheapest(st.t).total; rec();
  if (mine <= st.par * 1.03) return say(`${won(mine)} 원에 완성! 컴퓨터가 찾은 길만큼 싸요.`, 'ok');
  say(`${won(mine)} 원에 완성했어요. ${prev != null && mine < prev ? '기록을 줄였어요! ' : ''}<br><span class="sub">컴퓨터가 찾은 길은 ${won(st.par)} 원이에요.</span>`);
}
function rec() {
  const st = s(), k = page.key(), R = st.rec, row = (a, x) => `<tr><td>${x.n}번째</td>${a.map(c => `<td>${c}</td>`).join('')}<td class="r${x.how === 'ok' ? 0 : 3}">${RES[x.how]}</td></tr>`;
  page.records(!R.length ? '' : k === 'slope' ? '<tr><th>길</th><th>가장 가파른 곳</th><th>결과</th></tr>' + R.map(x => row([x.steep + '%'], x)).join('')
    : k === 'soil' ? '<tr><th>길</th><th>깎은 흙</th><th>쌓은 흙</th><th>결과</th></tr>' + R.map(x => row([x.C.toFixed(1) + '만', x.F.toFixed(1) + '만'], x)).join('')
      : '<tr><th>길</th><th>터널</th><th>다리</th><th>공사비</th><th>결과</th></tr>' + R.map(x => row([x.T * SEG + ' m', x.B * SEG + ' m', (x.how === 'ok' && x.total === st.best ? '🏆 ' : '') + won(x.total)], x)).join(''));
}

/* ---------- 공통 ---------- */
function enter(k) { S[k] = S[k] || fresh(k); const st = S[k]; ask(''); if (busy()) plan(); C = calc(st.t, st.r, st.want); strip(); ctl(); rec(); sync(); }
function reset(k) { S[k] = fresh(k); enter(k); }
function draw(dt) {
  time += dt; step(dt); const st = s(); if (cv.width < 2) return;
  drawRoad(g, cv.width, cv.height, { t: st.t, r: st.r, c: C, sel: st.sel, edit: st.ph === 'plan', b: st.b, truck: st.truck, flood: st.flood, time });
  cross2();
}
page.start();
