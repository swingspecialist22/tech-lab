/* 표준이 사라진 날 ④ 그림 문자: 첫 판은 장소에 맞는 그림 달기, 둘째 판은 그림만 보고 심장 제세동기 찾아가기, 셋째 판은 누구나 알아보는 그림 문자 만들기 */
import { TAU, clamp, ease, mix, tx, pill, P2, box, poly, line, dot, fill, INK, shuffle, pickOne, choice, small, room, dummy, mark, note, spark, why, sign, ink, bubble, PIC, goblin } from './art.js';

export const NAMES = ['뜻 맞혀 달기', '그림 따라 찾기', '그림 문자 만들기'];
/* 첫 판. 건물 여섯 칸과 그림 여덟 장 */
const PLACE = { exit: '나가는 문', quiet: '도서실', toilet: '화장실', bus: '버스 서는 곳', info: '안내 책상', lift: '승강기', slip: '물 닦은 바닥', stair: '계단' }, RX = i => 122 + (i % 3) * 228, RY = i => 62 + Math.floor(i / 3) * 130, RW = 216, RH = 122, RK = RH / 144, RI = RW / RK, TX = i => 92 + (i % 4) * 172, TY = i => 364 + Math.floor(i / 4) * 92;
/* 둘째 판. 갈림길 다섯 곳 */
const TURN = ['left', 'up', 'right'], ARROW = { left: '왼쪽', up: '곧장', right: '오른쪽' }, LIMIT = 40, LOST = 6;
/* 셋째 판. [부탁, 판 모양, 그림] */
const WANT = [['복도에서 뛰지 마세요', 'no', 'run'], ['친구 의자를 빼지 마세요', 'no', 'chair'], ['바닥이 미끄러우니 조심하세요', 'warn', 'slip'], ['불이 나면 이 문으로 나가세요', 'safe', 'exit']];
const SHAPE = [['no', '빨간 동그라미'], ['warn', '노란 세모'], ['safe', '초록 네모']], MEAN = { no: '하지 마세요', warn: '조심하세요', safe: '이쪽이 안전해요' }, ART = ['run', 'slip', 'exit', 'chair'];
const eul = w => ((w.charCodeAt(w.length - 1) - 44032) % 28 ? '을' : '를');
export function fresh(i) {
  const s = { i, t: 0, go: null, slips: 0 };
  if (!i) { const k = shuffle(Object.keys(PLACE)); s.room = k.slice(0, 6); s.pic = shuffle([...k]); s.on = Array(6).fill(0); s.at = 0; s.hit = null; }
  if (i === 1) Object.assign(s, trip());
  if (i === 2) { s.j = 0; s.ask = [pickOne([WANT[0], WANT[1]]), WANT[2], WANT[3]]; if (Math.random() < .5) s.ask = [s.ask[1], s.ask[0], s.ask[2]]; s.miss = 0; s.look = s.art = s.far = null; }
  return s;
}
/* 갈림길마다 세 방향에 그림 하나씩. 심장 제세동기가 있는 쪽이 정답 */
const trip = () => { let last = ''; const way = Array.from({ length: 5 }, () => { let d; do d = pickOne(TURN); while (d === last); last = d; const o = shuffle(['toilet', 'lift', 'stair', 'info', 'quiet', 'exit', 'bus']); return shuffle(TURN.map(t => [t === d ? 'aed' : o.pop(), t])); }); return { way, k: 0, left: LIMIT, on: 0, step: null, lost: 0 }; };
/* ---------- 누르기 ---------- */
export function down(s, x, y, api) {
  if (s.go) return;
  if (!s.i) { if (s.hit) return; for (let i = 0; i < 6; i++) if (Math.abs(x - RX(i)) < RW / 2 && y > RY(i) && y < RY(i) + RH) { if (!s.on[i]) { s.at = i; api.say(''); } return; } const n = s.pic.findIndex((_, i) => Math.abs(x - TX(i)) < 82 && Math.abs(y - TY(i)) < 45); if (n >= 0) act.hang(s, n, api); return; }
  if (s.i === 1) { if (y > 400) act.way(s, TURN[clamp(Math.floor(x / 233.4), 0, 2)]); return; }
  const n = ART.findIndex((_, i) => Math.abs(x - 92 - i * 172) < 80); if (n >= 0 && y > 378) { s.art = ART[n]; api.say(''); }
}
export function key(s, k, api) {
  if (s.go) return false; if (!s.i && k >= '1' && k <= '8') { act.hang(s, +k - 1, api); return true; } const d = { ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right' }[k]; if (s.i === 1 && s.on && d) { act.way(s, d); return true; } if (s.i === 2 && k >= '1' && k <= '4') { s.art = ART[+k - 1]; return true; } return false;
}
export const act = {
  hang(s, n, api) { if (s.go || s.hit) return; const k = s.pic[n]; if (s.room.some((r, i) => r === k && s.on[i])) return; const ok = s.room[s.at] === k; s.hit = { k, i: s.at, ok, t: 0 }; if (ok) { s.on[s.at] = 1; s.why = ''; api.say(''); } else { s.slips++; s.why = `${PIC[k]} 그림이라 손님이 못 알아봤어요`; api.tip(`그 그림은 <b>${PIC[k]}</b>${eul(PIC[k])} 뜻해요. ${PLACE[s.room[s.at]]}에 맞는 그림을 찾아보세요.`); } },
  way(s, d) { if (!s.on || s.go || s.step) return; const ok = s.way[s.k].find(r => r[1] === d)[0] === 'aed'; s.step = { d, ok, t: 0 }; if (!ok) { s.lost++; s.why = `${PIC[s.way[s.k].find(r => r[1] === d)[0]]} 그림을 따라가서 되돌아왔어요`; } },
  look(s, k, api) { if (!s.go) { s.look = k; api.say(''); } }, far(s, k, api) { if (!s.go) { s.far = k; api.say(''); } }
};
/* ---------- 해 보기 ---------- */
export function run(s) { if (s.go) return; if (s.i === 1) { s.on = 1; return; } if (s.i === 2) { const a = s.ask[s.j]; s.why = ''; s.go = { t: 0, bad: s.look !== a[1] ? 'look' : s.art !== a[2] ? 'art' : s.far !== 'big' ? 'far' : null }; s.go.ok = !s.go.bad; } }
export function tick(s, dt, api) {
  s.t += dt; const g = s.go; if (g && g.done) return; if (g) g.t += dt;
  if (!s.i) { if (s.hit && (s.hit.t += dt) > .9) { s.hit = null; const n = s.on.findIndex((v, i) => !v && i > s.at); if (s.on[s.at]) s.at = n >= 0 ? n : s.on.findIndex(v => !v); if (s.on.every(Boolean)) s.go = { t: 0 }; api.view(); } if (g && g.t > .9) { g.done = 1; api.finish(s.slips < 2, '글을 몰라도 그림만 보고 길을 찾아가요!'); } return; }
  if (s.i === 1) {
    if (!s.on) return; if (g) { if (g.t > 3.2) { g.done = 1; api.finish(!s.lost && !s.slips, '심장 제세동기를 제때 가져왔어요!'); } return; }
    s.left -= dt; if (s.step) { s.step.t += dt; if (s.step.t > (s.step.ok ? .85 : 1.3)) { const ok = s.step.ok; s.step = null; if (ok) s.k++; else s.left -= LOST; if (s.k >= 5) s.go = { t: 0 }; api.view(); } }
    if (!s.go && s.left <= 0) { const n = s.slips + 1; Object.assign(s, trip(), { slips: n, why: '시간 안에 찾지 못했어요' }); api.tip('시간이 다 됐어요. <b>하트에 번개</b>가 있는 그림의 화살표만 따라가세요.'); api.view(); } return;
  }
  if (!g || g.t < 2.8) return; if (g.ok) { if (s.j === 2) { g.done = 1; return api.finish(s.miss < 2, '', '누구나 알아보는 그림 문자를 만들었어요!', '그림 문자 세 개를 만들어 학교에 달았어요.'); } s.j++; s.go = s.look = s.art = s.far = null; api.say('🎉 모두 알아봤어요! 다음 부탁이에요.', 'ok'); return api.view(); }
  s.miss++; const a = s.ask[s.j]; s.why = { look: `${SHAPE.find(q => q[0] === s.look)[1]}는 다른 뜻으로 보여요`, art: '그림이 부탁과 달라요', far: '작고 복잡해서 멀리서 안 보여요' }[g.bad];
  api.tip({ look: `사람들은 이 판을 <b>${MEAN[s.look]}</b>라는 뜻으로 읽었어요. 부탁은 "${a[0]}"예요.`, art: '판의 색과 모양은 맞지만 <b>그림</b>이 달라요.', far: '멀리서도 보이게 <b>크고 단순한</b> 그림으로 바꿔 보세요.' }[g.bad]); s.go = null; api.view();
}
export const chip = s => (!s.i ? `단 그림 ${s.on.filter(Boolean).length} / 6` : s.i === 1 ? (s.on ? `남은 시간 ${Math.max(0, Math.ceil(s.left))}초` : '출발 준비') : `${s.j + 1}번째 부탁 / 3`);
export function view(s, edit) {
  const b = !edit || !!s.go;
  if (!s.i) return { run: '', ctl: `<p class="md-how">다른 나라에서 온 손님들은 우리글을 몰라요. <b>주황 테두리 장소</b>에 어울리는 그림을 아래에서 골라 다세요.</p><p class="md-how">장소를 눌러 순서를 바꿔도 돼요. 남는 그림이 두 장 있어요.</p>${why(s)}<p class="md-how">⭐ 한 번까지만 틀리기</p>` };
  if (s.i === 1) return { run: edit && !s.on ? '찾으러 가기 ▶' : '', ctl: `<p class="md-how">사람이 쓰러졌어요. 다른 사람이 119에 신고하는 동안 <b>심장 제세동기</b>를 찾아와야 해요.</p><p class="md-how">표지판에서 <b>하트에 번개</b>가 있는 그림을 찾아 그 화살표 쪽으로 가세요. 방향키로도 할 수 있어요.</p>${why(s)}<p class="md-how">⭐ 한 번도 길을 잘못 들지 않기</p>` };
  return { run: edit ? '달아 보기 ▶' : '', off: b || !s.look || !s.art || !s.far, ctl: `<div class="md-ask">“${s.ask[s.j][0]}”</div><p class="md-l">판의 색과 모양</p>${choice('look', SHAPE, s.look, b)}<p class="md-l">그림의 크기</p>${choice('far', [['big', '크고 단순하게'], ['tiny', '작고 자세하게']], s.far, b)}${why(s)}<p class="md-how">⭐ 세 부탁에서 한 번만 틀리기</p>` };
}
/* ---------- 그림 ---------- */
const SKIN = ['#4b86c9', '#ef5b7b', '#4f9a6b', '#d99a12', '#a98ac9', '#e07a2f'];
/* 장소 그림. 가운데 아래가 0, 0 */
function place(g, k) {
  const e = '#56636f';
  if (k === 'exit') { fill(g, box(-30, -84, 60, 84, 3), '#a9c5d6', e, 3); line(g, [[0, -84], [0, 0]], e, 3); for (const q of [-7, 7]) line(g, [[q, -46], [q, -34]], '#33413f', 4); fill(g, box(-44, -4, 88, 6, 2), '#8b98a5'); }
  if (k === 'quiet') { fill(g, box(-46, -86, 92, 86, 3), '#c98f55', '#6d4418', 3); for (let r = 0; r < 3; r++) { fill(g, box(-41, -81 + r * 28, 82, 23, 1), '#7a4d22'); for (let i = 0; i < 8; i++) fill(g, box(-39 + i * 10, -77 + r * 28 + (i * r) % 3, 8, 19, 1), SKIN[(i + r) % 6]); } }
  if (k === 'toilet') { fill(g, box(-6, -74, 46, 36, 6), '#fff', e, 3); fill(g, P2(p => { p.moveTo(-34, -36); p.lineTo(34, -36); p.quadraticCurveTo(30, -10, 6, -8); p.lineTo(12, 0); p.lineTo(-14, 0); p.lineTo(-10, -10); p.quadraticCurveTo(-34, -14, -34, -36); p.closePath(); }), '#fff', e, 3); fill(g, box(-38, -42, 76, 8, 4), '#dfe5e6', e, 2.5); }
  if (k === 'bus') { fill(g, box(-56, -74, 112, 62, 9), '#3f8fd0', '#1d4f7a', 3); for (let i = 0; i < 3; i++) fill(g, box(-49 + i * 26, -65, 21, 22, 3), '#d8eefb'); fill(g, box(31, -65, 18, 46, 3), '#d8eefb'); for (const q of [-32, 26]) { dot(g, q, -9, 11, '#22302e'); dot(g, q, -9, 5, '#c9d2d6'); } }
  if (k === 'info') { fill(g, box(-52, -46, 104, 46, 5), '#c98f55', '#6d4418', 3); fill(g, box(-58, -52, 116, 10, 4), '#e0b27a', '#6d4418', 3); fill(g, box(16, -78, 32, 25, 3), '#33413f'); fill(g, box(19, -75, 26, 18, 2), '#a9d3ea'); }
  if (k === 'lift') { fill(g, box(-40, -92, 80, 92, 3), '#8d979b', e, 3); fill(g, box(-33, -84, 32, 84, 1), '#d5dcde', e, 2); fill(g, box(1, -84, 32, 84, 1), '#d5dcde', e, 2); fill(g, box(46, -54, 11, 24, 3), '#33413f'); dot(g, 51.5, -47, 3, '#ffd23c'); dot(g, 51.5, -37, 3, '#ffd23c'); }
  if (k === 'slip') { g.beginPath(); g.ellipse(-4, -3, 54, 9, 0, 0, TAU); g.fillStyle = '#8fd0ee'; g.fill(); g.strokeStyle = '#4b9bc4'; g.lineWidth = 2.5; g.stroke(); fill(g, poly([[14, -10], [44, -10], [40, -40], [18, -40]]), '#e0573a', '#8d2f1b', 3); line(g, [[-26, -12], [2, -86]], '#8a6242', 6); for (let i = 0; i < 5; i++) line(g, [[-26, -16], [-42 + i * 8, -2]], '#e8e2d4', 5); }
  if (k === 'stair') { fill(g, poly([[-54, 0], [-54, -16], [-30, -16], [-30, -34], [-6, -34], [-6, -52], [18, -52], [18, -70], [54, -70], [54, 0]]), '#c9beaa', '#7a6a50', 3); line(g, [[-50, -58], [22, -112]], '#7a6a50', 5); for (const [a, b] of [[-42, -16], [-18, -34], [6, -52]]) line(g, [[a, b], [a, b - 48]], '#7a6a50', 3.5); }
}
function drawHang(g, s, T) {
  g.fillStyle = '#cfd8dc'; g.fillRect(-600, -200, 1900, 900); const h = s.hit, sm = small(g);
  s.room.forEach((k, i) => {
    let x = RX(i), y = RY(i); const now = s.at === i && !s.go && !s.on[i], ok = s.on[i], out = k === 'bus'; g.save(); g.translate(x, y); g.scale(RK, RK); x = y = 0; g.save(); g.beginPath(); g.rect(-RI / 2, 0, RI, 144); g.clip(); g.fillStyle = out ? '#cfe8f7' : i % 2 ? '#f3ead9' : '#eef1ea'; g.fillRect(-RI / 2, 0, RI, 144); g.fillStyle = out ? '#8d979b' : '#d8c7a6'; g.fillRect(-RI / 2, 124, RI, 30); g.save(); g.translate(56, 126); g.scale(.98, .98); place(g, k); g.restore(); g.restore();
    dummy(g, -90, 134, .72, { c: SKIN[i], t: ok ? T : 0 }); const S = sm ? .62 : .56; if (ok || (h && h.i === i)) sign(g, ok ? k : h.k, x - 40, y + 33, S * (h && h.i === i ? 1 + Math.sin(clamp(h.t / .4, 0, 1) * Math.PI) * .25 : 1)); else { g.setLineDash([7, 6]); fill(g, box(x - 67, y + 7, 54, 54, 8), 'rgba(255,255,255,.7)', now ? '#d2562a' : '#8b98a5', 3); g.setLineDash([]); tx(g, '?', x - 40, y + 36, 28, now ? '#d2562a' : '#8b98a5'); }
    fill(g, box(-RI / 2, 0, RI, 144, 6), 'rgba(0,0,0,0)', now ? '#d2562a' : '#7d878c', now ? 7 : 3); if (h && h.i === i) mark(g, -72, 14, h.ok, 14); if (!sm) tx(g, PLACE[k], 54, 18, 18, '#56636f', { halo: '#fff' }); g.restore();
  });
  s.pic.forEach((k, i) => { const x = TX(i), y = TY(i), off = s.room.some((r, q) => r === k && s.on[q]); fill(g, box(x - 80, y - 43, 160, 86, 12), off ? '#c3ccd0' : '#fff', '#8b98a5', 2.5); if (off) tx(g, '달았어요', x, y, 15, '#7d878c'); else sign(g, k, x, y, .74); });
}
/* 읽을 수 없는 다른 나라 글 흉내 */
const junk = (g, x, y, n) => { for (let i = 0; i < 4; i++) { const k = (n * 7 + i * 5) % 6, a = x - 48 + i * 32, c = 'rgba(255,255,255,.5)'; line(g, [[a, y - 13], [a, y + 13]], c, 4); if (k & 1) line(g, [[a, y - 13], [a + 13, y - 2], [a, y + 4]], c, 4); if (k & 2) line(g, [[a, y + 13], [a + 14, y + 13]], c, 4); if (k & 4) line(g, [[a - 8, y - 6], [a + 12, y + 8]], c, 4); if (!k) dot(g, a + 10, y, 4, c); } };
const way = (g, d, x, y, s, c) => { g.save(); g.translate(x, y); g.rotate({ left: Math.PI, up: -Math.PI / 2, right: 0 }[d]); g.scale(s, s); line(g, [[-24, 0], [6, 0]], c, 11); fill(g, poly([[30, 0], [2, -20], [2, 20]]), c); g.restore(); };
const box2 = (g, x, y, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); fill(g, box(-42, -52, 84, 104, 8), '#f7f7f2', '#17864b', 6); sign(g, 'aed', 0, -12, .58); fill(g, box(-26, 26, 52, 13, 4), '#17864b'); g.restore(); };
function drawWalk(g, s, T) {
  const st = s.step, go = s.go, z = st ? ease(st.t / .85) : 0;
  if (!s.on || go) {
    room(g, '#eef1ea', '#cfd6cf', 300); const near = go ? ease((go.t - .2) / .9) : 0; line(g, [[-600, 300], [1300, 300]], '#a3aca6', 5); g.save(); g.translate(330, 408); g.rotate(-Math.PI / 2 + .06); dummy(g, 0, 40, 1.15, { c: '#a98ac9', fly: .0001 }); g.restore(); dummy(g, 178, 416, 1.05, { c: '#d99a12', fly: go ? 0 : .0001 }); if (!go) { bubble(g, 178, 262, 190, 50); tx(g, '119에 신고할게요', 178, 263, 18, INK); dummy(g, 590, 452, 1.2, { c: '#ef5b7b', t: T }); bubble(g, 566, 244, 226, 84, 20); sign(g, 'aed', 502, 244, .62); tx(g, '를 찾아야 해!', 602, 245, 18, INK); }
    else { const x = mix(760, 540, near); dummy(g, x, 446, 1.15, { c: '#ef5b7b', t: near < 1 ? T : 0 }); box2(g, x - 62, 372, .74); if (near === 1) { note(g, '제때 가져왔어요!', 350, 96, '#15803d', 24); spark(g, 350, 96, (go.t - 1.1) / .9); if (go.t > 1.8) { bubble(g, 330, 226, 220, 50); tx(g, '이제 구할 수 있어요', 330, 227, 18, INK); } } }
    return;
  }
  /* 복도 갈림길 */
  const d = st ? { left: 1, up: 0, right: -1 }[st.d] : 0, back = st && !st.ok && st.t > .85; g.save(); if (st) { const q = back ? 1 - ease((st.t - .85) / .45) : z; g.translate(350 + d * q * 200, 220); g.scale(1 + q * .55, 1 + q * .55); g.translate(-350, -220); }
  g.fillStyle = '#e9ece6'; g.fillRect(-700, -500, 2100, 1500); fill(g, poly([[-700, 760], [140, 330], [560, 330], [1400, 760]]), '#c9b896'); fill(g, poly([[-700, -400], [140, 70], [560, 70], [1400, -400]]), '#f7f8f5'); fill(g, poly([[-700, -400], [140, 70], [140, 330], [-700, 760]]), '#d3dcd6', '#a3aca6', 4); fill(g, poly([[1400, -400], [560, 70], [560, 330], [1400, 760]]), '#d3dcd6', '#a3aca6', 4);
  fill(g, box(140, 70, 420, 260, 0), '#e2e8e3', '#a3aca6', 4); fill(g, box(284, 140, 132, 190, 3), '#8fa39a', '#56636f', 4); fill(g, poly([[284, 330], [320, 298], [380, 298], [416, 330]]), '#b8a681'); fill(g, box(320, 176, 60, 122, 2), '#a9bab1');
  for (const q of [-1, 1]) { const a = 350 + q * 236, b = 350 + q * 322; fill(g, poly([[a, 116], [b, 72], [b, 436], [a, 338]]), '#7c9087', '#56636f', 4); fill(g, poly([[a, 338], [b, 436], [b, 400], [a, 322]]), '#b8a681'); } g.restore();
  /* 표지판 */
  if (!st || back) { const R = s.way[s.k], y0 = 64, h = 84; for (const x of [190, 510]) line(g, [[x, -20], [x, y0 + 10]], '#56636f', 6); fill(g, box(150, y0, 400, h * 3 + 16, 14), '#2c3a42', '#141d22', 4); R.forEach(([k, t], i) => { const y = y0 + 8 + h * i + h / 2; if (i) line(g, [[166, y - h / 2], [534, y - h / 2]], 'rgba(255,255,255,.2)', 2); sign(g, k, 212, y, .72); if (!small(g)) junk(g, 344, y, i + s.k * 2); way(g, t, small(g) ? 440 : 478, y, 1.05, '#fff'); }); }
  if (st && !st.ok && st.t > .5) note(g, '이쪽이 아니에요!', 350, 356, '#b91c1c', 22); if (st && st.ok) note(g, s.k === 4 ? '찾았어요!' : '맞아요!', 350, 356, '#15803d', 22); if (st && st.ok && s.k === 4) box2(g, 350, 214, .6 + z);
  if (!st) TURN.forEach((t, i) => { const x = 118 + i * 232; fill(g, box(x - 106, 424, 212, 64, 14), '#d2562a', '#22333f', 3); way(g, t, x - 62, 456, .8, '#fff'); tx(g, ARROW[t], x + 22, 457, 22, '#fff'); });
  const p = clamp(s.left / LIMIT, 0, 1); fill(g, box(180, 392, 340, 17, 8), '#fff', '#56636f', 2.5); if (p > .02) fill(g, box(183, 395, 334 * p, 11, 5), p < .3 ? '#dc2626' : '#16a34a');
}
/* 작고 자세하게 그린 그림: 줄어든 그림에 이것저것 덧붙인다 */
function made(g, s, x, y, k) {
  const L = s.look, big = s.far !== 'tiny', c = L === 'safe' ? '#fff' : L ? '#1d2323' : '#8b98a5';
  if (!L) { g.setLineDash([9, 8]); fill(g, box(x - 50 * k, y - 50 * k, 100 * k, 100 * k, 12), 'rgba(255,255,255,.8)', '#8b98a5', 3); g.setLineDash([]); if (!s.art) return void tx(g, '?', x, y, 30 * k, '#8b98a5'); } else if (big) return sign(g, s.art, x, y, k, L); else sign(g, null, x, y, k, L);
  if (!s.art) return; g.save(); g.translate(x, y + (L === 'warn' ? 13 * k : 0)); const q = big ? .72 : .34; ink(g, s.art, 0, 0, k * q, c);
  if (!big) { for (const e of L === 'warn' ? [1] : [-1, 1]) for (let i = 0; i < 6; i++) line(g, [[(-23 + i * 8.4) * k, e * 23 * k], [(-19 + i * 8.4) * k, e * 23 * k]], c, 2 * k); for (const [a, b] of [[-22, -8], [-22, 6], [22, -8], [22, 6]]) dot(g, a * k, b * k, 1.8 * k, c); } g.restore();
}
function drawMake(g, s, T) {
  const go = s.go; room(g, '#eef1ea', '#d8c7a6', 330);
  if (!go) { fill(g, box(34, 26, 330, 262, 14), '#fff', '#8b98a5', 3); made(g, s, 199, 158, 1.9); if (!small(g)) tx(g, '만드는 중', 82, 50, 15, '#8b98a5'); fill(g, box(420, 46, 240, 210, 8), '#dfe8e3', '#a3aca6', 3); fill(g, poly([[420, 256], [500, 196], [580, 196], [660, 256]]), '#c9b896'); fill(g, box(500, 104, 80, 92, 2), '#eef1ea', '#a3aca6', 2.5); made(g, s, 540, 138, .34); tx(g, '멀리서 본 모습', 540, 278, small(g) ? 14 : 16, '#56636f'); goblin(g, 392, 330, .62, T, { sad: 1 }); }
  else { fill(g, box(270, 14, 160, 160, 12), '#fff', '#8b98a5', 3); made(g, s, 350, 94, 1.36); const say = go.bad === 'look' ? MEAN[s.look] : go.bad === 'art' ? '무슨 뜻이지?' : go.bad === 'far' ? '안 보여요' : null; [90, 220, 350, 480, 610].forEach((x, i) => { const t = go.t - .3 - i * .25; if (t < 0) return; const u = ease(t / .5), ok = go.ok || i === (go.bad === 'far' ? 2 : -1), X = mix(-60, x, u); dummy(g, X, 326, .95, { c: SKIN[i], t: u < 1 || go.ok ? T : 0 }); if (t > .6) mark(g, x, 212, ok, 15); }); if (go.t > 1.7) note(g, go.ok ? '모두 알아봤어요!' : `“${say}”`, 350, 350, go.ok ? '#15803d' : '#b91c1c', 22); if (go.ok) spark(g, 350, 94, (go.t - 1.7) / .9); }
  if (!go && !s.art) pill(g, '그림을 하나 고르세요', 350, 352, '#33413f', 17);
  ART.forEach((k, i) => { const x = 92 + i * 172, on = s.art === k; fill(g, box(x - 78, 374, 156, 118, 14), on ? '#fff1e6' : '#fff', on ? '#d2562a' : '#a9b3b0', on ? 5 : 2.5); ink(g, k, x, 434, 1.12, '#33413f'); });
}
export function draw(g, s, T) { [drawHang, drawWalk, drawMake][s.i](g, s, T); }
export const still = (i, f) => g => { const s = fresh(i); if (f) f(s); draw(g, s, 1.3); };
