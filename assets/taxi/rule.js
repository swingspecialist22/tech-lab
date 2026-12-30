/* 자율주행 택시 ② 판단 규칙: 보이는 것마다 어떻게 할지 정해 주고(판 1·2), 규칙이 겹치면 무엇을 먼저 따를지 차례를 정한다(판 3).
   차는 정해 준 규칙대로만 달린다. 규칙은 도로교통법을 쉽게 줄인 것(정차한 어린이 통학버스 앞에서는 멈춤, 구급차에는 비켜섬) */
import { TAU, clamp, tx, pill, P2, box, line, dot, fill, INK, small, cab, dummy, lamp, road, mark, RY } from './art.js';

export const NAMES = ['동네 길', '돌발 상황', '규칙 차례'];
const ACT = { go: '그대로', slow: '천천히', stop: '멈춤', side: '비켜서기' };
const hit = '부딪혔어요';
export const THING = {
  green: { n: '초록 신호등', s: '초록불', ok: ['go'], bad: { slow: '초록불인데 느려서 뒤차가 답답해해요', stop: '초록불에 서 버려서 뒤차가 빵빵!' } },
  bump: { n: '과속 방지턱', s: '방지턱', ok: ['slow'], bad: { go: '덜컹! 손님이 튀어 올랐어요', stop: '방지턱마다 서면 도착할 수 없어요' } },
  red: { n: '빨간 신호등', s: '빨간불', ok: ['stop'], bad: { go: '빨간불에 지나가 버렸어요', slow: '느리게 가도 신호를 어긴 거예요' } },
  walk: { n: '횡단보도를 건너는 인형', s: '건너는 인형', ok: ['stop'], bad: { go: '건너던 인형과 ' + hit, slow: '느리게 가도 인형과 ' + hit } },
  bag: { n: '날아온 비닐봉지', s: '비닐봉지', ok: ['go', 'slow'], bad: { stop: '비닐봉지에 놀라 서서 뒤차가 빵빵!', side: '비닐봉지 때문에 차로를 벗어났어요' } },
  ball: { n: '굴러온 공', s: '공', ok: ['stop', 'slow'], bad: { go: '공을 따라온 인형과 ' + hit, side: '공만 피하고 따라온 인형과 ' + hit } },
  amb: { n: '뒤에서 온 구급차', s: '구급차', ok: ['side'], bad: { go: '구급차가 지나가지 못했어요', slow: '구급차가 더 늦어졌어요', stop: '길 한가운데 서서 구급차를 막았어요' } },
  bus: { n: '멈춰 선 어린이 버스', s: '어린이 버스', ok: ['stop'], bad: { go: '버스 뒤에서 나온 인형과 ' + hit, slow: '느리게 가도 나온 인형과 ' + hit, side: '비켜 가다 나온 인형과 ' + hit } }
};
const SET = [['bump', 'green', 'walk', 'red'], ['bag', 'ball', 'amb', 'bus']];
/* 판 3: 카드와 두 규칙이 겹치는 장면. 맞는 차례는 사람 → 학교 앞 → 초록불 → 손님 부탁 */
export const CARD = { man: ['사람이 있으면 <b>멈춘다</b>', 'stop', '사람'], school: ['학교 앞에서는 <b>천천히</b> 간다', 'slow', '학교 앞'], green: ['초록불이면 <b>그대로</b> 간다', 'go', '초록불'], ask: ['손님이 부탁하면 <b>빨리</b> 간다', 'fast', '손님 부탁'] };
const RIGHT = ['man', 'school', 'green', 'ask'];
export const BOTH = [{ k: ['green', 'man'], s: '초록불 + 사람', n: '초록불인데 사람이 건너요', no: '초록불만 보고 가다가 인형과 ' + hit }, { k: ['ask', 'school'], s: '학교 앞 + 급한 손님', n: '학교 앞인데 손님이 급해요', no: '학교 앞에서 너무 빨리 달렸어요' }, { k: ['school', 'green'], s: '학교 앞 + 초록불', n: '학교 앞 초록불이에요', no: '초록불만 보고 학교 앞을 쌩 지나갔어요' }, { k: ['ask', 'green'], s: '초록불 + 급한 손님', n: '초록불인데 손님이 급해요', no: '제한 속도를 넘어 버렸어요' }];
const first = (ord, k) => ord.find(q => k.includes(q));

export function fresh(i) { return i < 2 ? { i, rule: {}, play: null, last: null, res: {}, tries: 0, t: 0 } : { i, ord: ['green', 'ask', 'man', 'school'], play: null, last: null, res: {}, tries: 0, t: 0 }; }
const L = 440, NOSE = 262, Y = 303, V = 235, DUR = 2.9;
const list = s => (s.i < 2 ? SET[s.i].map(k => ({ k, act: s.rule[k], ok: THING[k].ok.includes(s.rule[k]), n: THING[k].n, note: THING[k].bad[s.rule[k]] })) : BOTH.map((b, j) => { const f = first(s.ord, b.k), r = first(RIGHT, b.k); return { k: b.k[0] + b.k[1], both: b, act: CARD[f][1], card: f, ok: f === r, n: b.n, note: b.no, j }; }));
const begin = p => Object.assign(p, { t: 0, x: 0, v: V, y: 0, hop: 0 });
export function tick(s, dt, api) {
  s.t += dt; const p = s.play; if (!p) return; p.t += dt; const q = p.list[p.n], a = q.act, stopAt = q.k === 'red' ? L - 40 : L - 95;
  const want = a === 'fast' ? V * 1.7 : a === 'go' ? V : a === 'slow' ? (p.t > .35 ? V * (q.ok ? .5 : .62) : V) : a === 'side' ? V * .7 : Math.min(V, Math.max(0, (stopAt - p.x) * 3)); p.v += (want - p.v) * Math.min(1, dt * 7); if (a === 'stop' && p.x > stopAt) p.v = 0;
  p.x += p.v * dt; p.y += ((a === 'side' ? 32 : 0) - p.y) * Math.min(1, dt * 4); p.off += p.v * dt;
  if (p.t < DUR + (q.ok ? 0 : .5)) return; if (!p.re) { s.res[p.n] = q.ok; api.view(); }
  if (p.n < p.list.length - 1) { p.n++; begin(p); return; } s.play = null; if (p.re) return; s.tries++;
  const bad = p.list.filter(e => !e.ok); if (bad.length) { api.tip(`${bad[0].note}. ${s.i < 2 ? '<b>규칙</b>을 고쳐 보세요.' : '카드 <b>차례</b>를 바꿔 보세요.'}`); return api.view(); }
  const st = s.tries <= [2, 2, 3][s.i]; api.finish(st, ['동네 길을 안전하게 달렸어요!', '돌발 상황도 잘 넘겼어요!'][s.i], '규칙이 겹쳐도 안전하게 달렸어요!', `안전 → 교통 규칙 → 손님 부탁 차례로 정해서 ${s.tries}번 만에 달렸어요.`);
}
export const act = {
  set(s, v) { if (s.play) return; const [k, a] = v.split('-'); s.rule[k] = a; s.res = {}; },
  up(s, v) { if (s.play) return; const j = +v; if (!j) return; [s.ord[j - 1], s.ord[j]] = [s.ord[j], s.ord[j - 1]]; s.res = {}; }
};
export const run = s => { s.res = {}; s.play = begin({ n: 0, off: 0, list: list(s) }); s.last = s.play; };
export const again = s => !!(s.last && !s.play), replay = s => { s.play = begin({ n: 0, off: 0, list: s.last.list, re: 1 }); };
export const chip = s => (s.play ? s.play.list[s.play.n].n : s.i < 2 ? `규칙 ${Object.keys(s.rule).length} / 4` : s.tries ? `${s.tries}번 달렸어요` : '규칙 카드 4장');
export function view(s, edit) {
  const off = !!s.play || !edit, sym = j => (s.res[j] == null ? '' : s.res[j] ? '<i class="ok">✓</i>' : '<i class="no">✕</i>');
  if (s.i < 2) { const A = s.i ? ['go', 'slow', 'stop', 'side'] : ['go', 'slow', 'stop']; return { run: edit ? '달려 보기 ▶' : '', off: off || Object.keys(s.rule).length < 4, ctl: SET[s.i].map((k, j) => `<div class="tx-rule"><p>${THING[k].n}${sym(j)}</p><div class="md-opt">${A.map(a => `<button data-do="set ${k}-${a}" class="${s.rule[k] === a ? 'on' : ''}"${off ? ' disabled' : ''}>${ACT[a]}</button>`).join('')}</div></div>`).join('') + '<p class="md-how">⭐ 두 번 안에 성공하기</p>' }; }
  return { run: edit ? '달려 보기 ▶' : '', off, ctl: `<p class="md-l">위에 있는 규칙부터 따라요</p><ol class="tx-ord">${s.ord.map((k, j) => `<li><b>${j + 1}</b><span>${CARD[k][0]}</span><button data-do="up ${j}"${off || !j ? ' disabled' : ''} aria-label="${CARD[k][2]} 규칙을 위로">▲</button></li>`).join('')}</ol><ul class="tx-res two">${BOTH.map((b, j) => `<li class="${s.res[j] == null ? '' : s.res[j] ? 'ok' : 'no'}">${s.res[j] == null ? '·' : s.res[j] ? '✓' : '✕'} ${b.s}</li>`).join('')}</ul><p class="md-how">⭐ 세 번 안에 성공하기</p>` };
}

/* ---------- 그림 ---------- */
function ambul(g, x, y, T) { g.save(); g.translate(x, y); g.fillStyle = 'rgba(20,30,30,.18)'; g.fill(box(-86, -34, 176, 80, 16)); fill(g, box(-88, -40, 176, 80, 14), '#fbfcfc', '#7d898f', 3); g.fillStyle = '#e2483d'; g.fillRect(-88, -31, 176, 8); g.fillRect(-88, 23, 176, 8); fill(g, box(46, -28, 20, 56, 6), '#2f4753'); g.fillStyle = '#16a34a'; g.fillRect(-46, -5, 34, 10); g.fillRect(-34, -17, 10, 34); const q = Math.floor(T * 6) % 2; for (const e of [-1, 1]) { dot(g, 24, e * 15, 9, (e > 0) === !!q ? '#ff3b30' : '#3b82f6'); g.globalAlpha = .25; dot(g, 24, e * 15, 22, (e > 0) === !!q ? '#ff3b30' : '#3b82f6'); g.globalAlpha = 1; } g.restore(); }
function schoolBus(g, x, y, T) { g.save(); g.translate(x, y); g.scale(-1, 1); g.fillStyle = 'rgba(20,30,30,.18)'; g.fill(box(-108, -34, 222, 80, 14)); fill(g, box(-110, -40, 220, 80, 13), '#ffcf2e', '#a57a05', 3); fill(g, box(78, -29, 18, 58, 6), '#2f4753'); for (let i = 0; i < 4; i++) fill(g, box(-88 + i * 40, -24, 26, 48, 5), '#ffe27a', '#c79a18', 2); const q = Math.floor(T * 4) % 2; for (const e of [-1, 1]) for (const p of [-103, 103]) dot(g, p, e * 30, 7, q ? '#ff3b30' : '#8c1d16'); g.restore(); if (!small(g)) pill(g, '어린이 보호', x, y, '#fff', 15, '#8a6200', 1); }
function zebra(g, x) { g.fillStyle = '#f4f1e8'; for (let y = RY[0] + 14; y < RY[2] - 16; y += 25) g.fillRect(x, y, 62, 14); g.fillRect(x - 18, RY[0] + 10, 7, RY[2] - RY[0] - 20); }
function school(g, x) { g.fillStyle = 'rgba(196,62,48,.55)'; g.fillRect(x - 210, RY[0] + 10, 420, RY[2] - RY[0] - 20); g.globalAlpha = .9; tx(g, '30', x - 60, Y, 62, '#fff'); g.globalAlpha = 1; line(g, [[x - 150, 148], [x - 150, 92]], '#7d898f', 5); fill(g, P2(p => { p.moveTo(x - 150, 56); p.lineTo(x - 122, 76); p.lineTo(x - 122, 104); p.lineTo(x - 178, 104); p.lineTo(x - 178, 76); p.closePath(); }), '#ffd23c', '#7a5b00', 3); tx(g, '학교', x - 150, 86, 16, '#5b4300'); }
const fast = (g, x, y, n = 3) => { for (let i = 0; i < n; i++) line(g, [[x - 20 - i * 16, y - 26 + i * 26], [x - 62 - i * 16, y - 26 + i * 26]], 'rgba(255,255,255,.85)', 5); };
/* 한 장면. p: { x 달린 거리, t, y 옆으로 비킨 정도 }, q: 장면 */
export function scene(g, p, q, T) {
  const X = NOSE + L - p.x, a = q.act, has = k => (q.both ? q.both.k.includes(k) : q.k === k), cx = NOSE - 88, contact = L - 28; let cy = Y + p.y, hop = 0;
  road(g, p.off, has('bus')); if (has('school')) school(g, X);
  const man = has('walk') || has('man'); if (man) zebra(g, X - 6);
  if (has('green') || has('red')) { const w = has('red') ? 'red' : 'green'; if (!man) { g.fillStyle = '#f4f1e8'; g.fillRect(X, RY[0] + 10, 9, RY[2] - RY[0] - 20); } lamp(g, X + 40, RY[0] - 24, w, 1.05); }
  if (has('bump')) { g.save(); g.clip(box(X, RY[0] + 8, 34, RY[2] - RY[0] - 16, 5)); g.fillStyle = '#ffd23c'; g.fillRect(X, RY[0], 34, 220); g.fillStyle = '#3b4246'; for (let y = RY[0] - 20; y < RY[2]; y += 42) { g.beginPath(); g.moveTo(X, y); g.lineTo(X + 34, y + 20); g.lineTo(X + 34, y + 41); g.lineTo(X, y + 21); g.fill(); } g.restore(); if (p.x > L && a !== 'slow') hop = Math.max(0, Math.sin(clamp((p.x - L) / 190, 0, 1) * Math.PI)); else if (p.x > L) hop = .15 * Math.max(0, Math.sin(clamp((p.x - L) / 190, 0, 1) * Math.PI)); }
  if (has('bus')) schoolBus(g, X - 60, 201, T);
  /* 인형: 건너기 / 공 따라오기 / 버스 앞으로 나오기 */
  const meet = !q.ok && a !== 'stop', near = clamp(p.x / contact, 0, 1), way = (y0, y1, t0, d) => (meet ? y0 + (Y - 14 - y0) * clamp((near - .25) / .75, 0, 1) : y0 + clamp((p.t - t0) / d, 0, 1) * (y1 - y0));
  const walker = man ? [X + 26, way(175, 390, 0, 2.5)] : has('ball') ? [X + 24, way(100, 330, .75, 1.7)] : has('bus') ? [X + 74, way(196, 366, .55, 1.7)] : null;
  if (has('ball')) { const u = clamp(p.t / 1.6, 0, 1); dot(g, X + 24, 110 + u * 270, 15, '#fff'); g.strokeStyle = '#2563eb'; g.lineWidth = 5; g.beginPath(); g.arc(X + 24, 110 + u * 270, 12, T * 5, T * 5 + 4); g.stroke(); }
  const bang = walker && !q.ok && a !== 'stop' && p.x > contact; if (bang && !p.hit) p.hit = p.t;
  if (walker && !bang) dummy(g, walker[0], walker[1] + 20, .92, { t: p.t < 2.5 ? p.t : 0 });
  if (has('amb')) { const free = a === 'side', ax = free ? -140 + clamp((p.t - .5) / 2.2, 0, 1) * 1050 : Math.min(cx - 182, -160 + p.t * 330); if (!free || ax < 900) ambul(g, ax, free ? 214 : Y, T); if (!free && p.t > 1.2) pill(g, '삐뽀 삐뽀', Math.max(90, ax), 236, '#dc2626', 17); if (free) cy = Y + p.y * .85; }
  if (a === 'fast') fast(g, cx - 84, cy); if (has('school') || a === 'fast') pill(g, `시속 ${a === 'fast' ? 70 : a === 'go' ? 50 : a === 'slow' ? 30 : Math.round(p.v / V * 50)}km`, cx, cy + 66, q.ok ? '#33413f' : '#dc2626', 16);
  if (hop > .3) { g.fillStyle = 'rgba(20,30,30,.2)'; g.beginPath(); g.ellipse(cx, cy + 20, 86, 34, 0, 0, TAU); g.fill(); } cab(g, cx, cy - hop * 24, 1 + hop * .1, { brake: p.v < V * .75 && a !== 'side', a: hop > .3 ? -.05 : 0 });
  if (has('bag')) { const bx = X + 10 - Math.sin(T * 2) * 20, by = 285 + Math.sin(T * 3.1) * 34; fill(g, P2(r => { r.moveTo(bx - 17, by + 17); r.quadraticCurveTo(bx - 25, by - 10, bx - 11, by - 17); r.lineTo(bx - 5, by - 30); r.lineTo(bx, by - 17); r.lineTo(bx + 7, by - 29); r.lineTo(bx + 11, by - 16); r.quadraticCurveTo(bx + 25, by - 6, bx + 16, by + 18); r.closePath(); }), 'rgba(255,255,255,.92)', '#94a3a8', 2.5); }
  if (bang) { const f = clamp((p.t - p.hit) / .8, 0, 1); dummy(g, cx + 108, Math.min(walker[1] + 20, cy + 40), .92, { fly: Math.max(.02, f) }); if (f < 1) pill(g, '통!', cx + 130, cy - 74, '#dc2626', 22); }
  if (has('ask')) { fill(g, box(cx - 96, cy - 116, 176, 44, 14), '#fff', INK, 2.5); fill(g, P2(r => { r.moveTo(cx - 14, cy - 73); r.lineTo(cx, cy - 52); r.lineTo(cx + 10, cy - 73); r.closePath(); }), '#fff'); tx(g, '빨리 가 주세요!', cx - 8, cy - 93, 18); }
  if (!q.ok && a === 'stop' && !walker && p.t > 1.6 && !has('amb')) pill(g, '뒤차: 빵빵!', 92, cy - 66, '#dc2626', 17);
  const end = p.t > DUR - .9; if (q.card && p.t > .35) pill(g, `따른 규칙: ${CARD[q.card][2]}`, 350, 408, '#33413f', 18);
  if (end) { mark(g, 350, 452, q.ok, 20); if (!q.ok) pill(g, q.note, 350, 490, '#dc2626', 16); }
}
export function draw(g, s, T) {
  if (s.play) return scene(g, s.play, s.play.list[s.play.n], T);
  const big = small(g), y0 = big ? 128 : 172, h = big ? 42 : 28, head = y0 + (big ? 34 : 26), row = j => y0 + (big ? 80 : 57) + j * h; // 작은 화면에서는 표를 넓게
  road(g, 0); cab(g, NOSE - (big ? 130 : 88), Y); fill(g, box(330, y0, 340, big ? 244 : 160, 18), 'rgba(255,255,255,.95)', INK, 3); tx(g, s.i < 2 ? '규칙표' : '먼저 따르는 차례', 500, head, 19);
  if (s.i < 2) SET[s.i].forEach((k, j) => { const a = s.rule[k]; tx(g, big ? THING[k].s : THING[k].n, 346, row(j), 16, INK, { a: 'left' }); tx(g, a ? ACT[a] : '?', 654, row(j), 16, a ? '#bf5029' : '#98a2a0', { a: 'right' }); });
  else s.ord.forEach((k, j) => { dot(g, 362, row(j) - 1, big ? 17 : 11, j ? '#94a3b8' : '#bf5029'); tx(g, String(j + 1), 362, row(j), 14, '#fff', { min: 9 }); tx(g, CARD[k][2], 390, row(j), 17, INK, { a: 'left' }); });
}
/* 안내 창 그림: 장면 하나를 t초에서 멈춰 보여 준다 */
export const still = (i, k, act, t, o = {}) => g => { const b = i > 1 ? BOTH[k] : null, q = b ? { k: b.k.join(''), both: b, act, ok: true, n: '' } : { k, act, ok: true, n: '' }; scene(g, { t, x: o.x || 150, y: o.y || 0, v: act === 'stop' ? 0 : V, off: 0 }, q, 1.1); };
export const demo = (i, o = {}) => ({ ...fresh(i), ...o });
