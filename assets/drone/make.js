/* 기술 실습실 · 수송 › 드론 만들기 (화면)
   ① 설계하기 ② 연결하기 ③ 균형 잡기 ④ 흔들림 줄이기 ⑤ 첫 비행
   계산과 코드 실행은 make-sim.js, 3D 그림은 make-scene.js, 배선은 make-wire.js, 미션 틀은 construct/page.js
   저장: code-<미션>, k·d(③④에서 찾은 값), mine(설계한 부품. 드론 코딩에서도 이 드론이 난다) */
import { $, clamp, makePage } from '../construct/page.js';
import { makeEditor } from '../ardu/editor.js';
import { FRAMES, MOTORS, PROPS, PACK, BOARDS, NEED, BASIC, FIRST, spec, good, stand, flight, pilot } from './make-sim.js';
import { MakeScene } from './make-scene.js';
import { myDesign } from './my-drone.js';
import { NAMES, TERMS, W, H, check, counts, sensorFault, motorOf, link, svgOf } from './make-wire.js';
import { LEG } from './drone-sim.js';

/* ---------- 미션 ---------- */
const MISSIONS = [
  { key: 'design', name: '① 설계하기', text: `무게의 ${NEED.lift}배를 들고, ${NEED.min}분 넘게 날고, 값은 ${NEED.won}만 원까지인 드론을 설계하세요.`, learn: ['드론은 <b>무게의 2배쯤</b>을 들 힘이 있어야 바람에 버티고 잘 움직여요.', '배터리를 더 달면 오래 날지만 <b>무게와 값도 늘어요.</b> 하나를 얻으면 하나를 잃어요.', '조건을 정하고, 시험하고, 고치기를 되풀이하는 것이 <b>설계</b>예요.'] },
  { key: 'wire', name: '② 연결하기', text: '전선 8개를 이어 센서와 모터를 아두이노에 연결하세요. 두 단자를 차례로 누르면 이어져요.', learn: ['모터 세기는 <b>~가 붙은 핀</b>으로 조절해요.', '모터는 전기를 많이 써서 아두이노에 바로 잇지 않고 <b>변속기</b>를 거쳐요.', '기울기 센서는 <b>SDA와 SCL</b> 두 줄로 값을 보내요.', '진짜 드론은 <b>프로펠러를 빼고</b> 모터를 시험해요.'] },
  { key: 'balance', name: '③ 균형 잡기', text: '좌우로 기우는 시험대에서 8초 동안 버티게 하세요. fix를 네 모터에 어떻게 써야 할까요?', learn: ['기울기를 재고 모터를 고치는 일을 <b>1초에 100번쯤</b> 되풀이해요.', '결과를 재서 다시 고치는 방법을 <b>피드백 제어</b>라고 해요.', '고치는 힘이 약하면 쓰러지고, <b>너무 세도</b> 흔들려요.'] },
  { key: 'damp', name: '④ 흔들림 줄이기', text: '툭 밀어도 1초 안에 멈추게 하세요. 기우는 빠르기 speed도 함께 써 보세요.', learn: ['기운 각만 보면 <b>지나쳤다 돌아오기</b>를 되풀이해요.', '<b>기우는 빠르기</b>까지 보면 미리 힘을 줄여서 금방 멈춰요.', '로봇 팔이나 자율주행차도 이렇게 흔들림을 줄여요.'] },
  { key: 'fly', name: '⑤ 첫 비행', text: '바람이 불어도 1\u00a0m 높이에서 날다 내리게 하세요. 네 모터에 좌우(lr)와 앞뒤(fb)를 나눠 써요.', learn: ['좌우와 앞뒤를 따로 재서 <b>네 모터에 나눠 더하면</b> 어느 쪽으로 기울어도 바로 서요.', '균형은 <b>아두이노</b>가 맡고, 어디로 갈지는 <b>라즈베리파이</b>가 정해요.', '<a href="code.html">드론 코딩</a>에서 이 드론을 파이썬으로 날려 보세요.'] }
];
const PINS = '// F 앞, B 뒤, L 왼쪽, R 오른쪽\nint FL = 3, FR = 5;\nint BL = 6, BR = 9;\n\n', SETUP = 'void setup() {\n  startSensor();\n}\n\n';
const START = {
  balance: () => `#include <Drone.h>\n${PINS}int base = 120;  // 기본 세기\nfloat k = 1;     // 고치는 힘\n\n${SETUP}void loop() {\n  // 오른쪽으로 기울면 +, 왼쪽은 -\n  float angle = readAngle(LR);\n  float fix = angle * k;\n\n  analogWrite(FL, base);\n  analogWrite(BL, base);\n  analogWrite(FR, base);\n  analogWrite(BR, base);\n  delay(10);\n}\n`,
  damp: () => `#include <Drone.h>\n\nfloat k = ${store.get('k', 2)};  // 기울기에 곱해요\nfloat d = 0.1;  // 빠르기에 곱해요\n\n${SETUP}void loop() {\n  // 기운 각과 기우는 빠르기\n  float angle = readAngle(LR);\n  float speed = readSpeed(LR);\n  float fix = angle * k;\n\n  // ③처럼 네 모터에 나눠요\n  balance(fix);\n  delay(10);\n}\n`,
  fly: () => `#include <Drone.h>\n${PINS}float k = ${store.get('k', 3)};\nfloat d = ${store.get('d', .5)};\n\n${SETUP}void loop() {\n  int base = holdHeight(100);\n  // 오른쪽으로 기울면 lr이 +\n  float lr = readAngle(LR) * k\n           + readSpeed(LR) * d;\n  // 앞으로 기울면 fb가 +\n  float fb = readAngle(FB) * k\n           + readSpeed(FB) * d;\n\n  analogWrite(FL, base);\n  analogWrite(FR, base);\n  analogWrite(BL, base);\n  analogWrite(BR, base);\n  delay(10);\n}\n`
};
const PAL = { balance: ['fix'], damp: ['speed * d'], fly: ['lr', 'fb'] }, SPAN = { balance: 8, damp: 7, fly: 12 };
const coding = () => page.key() in START;

const scene = new MakeScene($('field')), code = $('code');
let part = { ...FIRST }, seen = {}, rows = [], D = null, wires = [], pick = null, W2 = null, P = null, T = null, busy = false, ghost = null, cur = 0, store = null;

/* ---------- 틀 ---------- */
$('reset').addEventListener('click', e => { if (coding() && code.value !== START[page.key()]() && !confirm('코드를 처음으로 되돌릴까요? 지금 코드는 지워져요.')) e.stopImmediatePropagation(); }, true);
const page = makePage({
  prefix: 'dmake', missions: MISSIONS, aspect: .72,
  enter(k) { halt(); setup(k); if (coding()) load(store.get('code-' + k, START[k]())); view(); },
  reset(k) { halt(); if (k === 'design') { part = { ...FIRST }; seen = {}; rows = []; } if (k === 'wire') wires = []; setup(k); if (coding()) { load(START[k]()); ed.save(); } view(); },
  single: w => (w > 500 ? .5 : .72), after: fitEd, draw
});
store = page.store; part = { ...(myDesign() || FIRST) };
wires = store.get('wires', []).filter(w => Array.isArray(w) && TERMS[w[0]] && TERMS[w[1]] && !check(w[0], w[1])); // 이어 두던 전선
const { say, solve } = page, tip = m => say('💡 ' + m);
const ed = makeEditor({ code, gutter: $('gut'), err: $('err'), onSave: v => { if (coding()) store.set('code-' + page.key(), v); } });
const mine = () => myDesign() || BASIC;

function setup(k) {
  pick = null; T = null; ghost = null; D = null; W2 = null;
  scene.parts(k === 'design' ? part : mine());
}
function view() {
  const k = page.key(), c = coding(), w = $('work'); w.classList.toggle('code', c); w.classList.toggle('wiring', k === 'wire'); w.classList.toggle('design', k === 'design');
  $('codeBox').hidden = !c; $('ctl').hidden = c; $('reset').textContent = c ? '처음 코드로' : k === 'wire' ? '전선 모두 빼기' : '처음으로';
  if (c) { pal(); strip(); } else ctl(); records(); sync(); paint(); $('phase').textContent = '';
}
const running = () => !!(P || W2 || (D && D.on));
function sync() {
  const r = running(), k = page.key(); $('run').textContent = { design: '▶ 시험 비행', wire: '▶ 시험하기' }[k] || (r ? '↻ 다시 실행' : '▶ 실행'); $('run').disabled = r && !coding(); $('stop').disabled = !r;
  $('work').classList.toggle('running', r); code.readOnly = r; document.querySelectorAll('#pal button, #tool button, #ctl button').forEach(b => { b.disabled = r; });
}
function halt() { if (P) { P.stop(); P = null; } D = null; W2 = null; busy = false; }
$('stop').addEventListener('click', () => { halt(); T = null; say(''); $('phase').textContent = ''; sync(); if (page.key() === 'wire') paint(); });
$('run').addEventListener('click', () => { const k = page.key(); halt(); say(''); if (k === 'design') tryOut(); else if (k === 'wire') testWire(); else runCode(); });

/* ---------- ① 설계하기 ---------- */
const won = v => (Number.isInteger(v) ? v : v.toFixed(1)) + '만 원', idOf = c => `${c.f}${c.m}${c.p}${c.n}`, SIZE = ['작은', '중간', '큰'];
function ctl() {
  const k = page.key(), c = $('ctl');
  if (k === 'design') {
    const row = (t, key, list, on, info) => `<div class="dm-row"><span>${t}</span><div class="seg sm" data-k="${key}">${list.map((n, i) => `<button data-v="${i}"${i === on ? ' class="on"' : ''}>${n}</button>`).join('')}</div><small>${info.w} g · ${won(info.won)}</small></div>`;
    c.innerHTML = row('몸체', 'f', SIZE, part.f, FRAMES[part.f]) + row('모터', 'm', SIZE, part.m, MOTORS[part.m]) + row('프로펠러', 'p', PROPS.map(p => p.name), part.p, PROPS[part.p])
      + row('배터리', 'n', [1, 2, 3, 4], part.n - 1, { w: PACK.w * part.n, won: PACK.won * part.n }) + `<p class="qk-desc">아두이노, 라즈베리파이, 센서, 변속기는 모두 더해 ${BOARDS.w} g, ${won(BOARDS.won)}이에요.</p>`;
  }
  if (k === 'wire') {

    c.innerHTML = `<p class="qk-desc">코드에 적힌 핀 번호대로 모터를 이어요.</p><pre class="dm-pins">${['FL', 'FR', 'BL', 'BR'].map((n, i) => `<span${W2 && W2.want === i ? ' class="on"' : ''}>int <b>${n}</b> = <b>${[3, 5, 6, 9][i]}</b>;  <i>// ${NAMES[i]}</i></span>`).join('')}</pre><p class="qk-desc">전선을 누르면 빠져요.</p>`;
  }
}
$('ctl').addEventListener('click', e => {
  const b = e.target.closest('.seg button'); if (!b || running()) return; const key = b.parentNode.dataset.k, v = +b.dataset.v + (key === 'n' ? 1 : 0); if (part[key] === v) return;
  part[key] = v; D = null; scene.parts(part); say(''); ctl();
});
function tryOut() { const s = spec(part); D = { on: true, t: 0, s, y: LEG, id: idOf(part), c: { ...part } }; sync(); }
const RISE = 1.1, COUNT = 3.2;
function flyOut(dt) { // 시험 비행: 힘을 재고, 배터리가 다 될 때까지 빨리 감기
  const s = D.s; D.t += dt; const t = D.t;
  if (s.clash) { if (t > 1.3) outEnd(); return; }
  if (s.lift < 1.02) { if (t > 2.2) outEnd(); return; }
  const up = clamp((t - .9) / RISE, 0, 1), dn = clamp((t - .9 - RISE - COUNT) / 1, 0, 1), e = x => x * x * (3 - 2 * x); D.y = LEG + .85 * e(up) * (1 - e(dn));
  D.min = s.min * clamp((t - .9 - RISE * .6) / COUNT, 0, 1); if (dn >= 1) outEnd();
}
function outEnd() {
  const s = D.s; D.on = false; D.min = s.min; D.y = LEG; seen[D.id] = 1; const same = rows.findIndex(r => r.id === D.id); if (same >= 0) rows.splice(same, 1); rows.unshift({ id: D.id, c: D.c, s }); rows.length = Math.min(rows.length, 8);
  records(); sync();
  if (s.clash) return tip('프로펠러끼리 부딪혀요. 몸체와 프로펠러의 크기를 맞춰 보세요.');
  if (s.lift < 1.02) return tip('힘이 무게보다 약해서 떠오르지 못했어요.');
  if (good(s)) { store.set('mine', D.c); return solve('조건에 꼭 맞는 드론이에요! 🎉', `무게 ${s.g} g, 힘 ${s.lift.toFixed(1)}배, ${s.min.toFixed(0)}분, ${won(s.won)}이에요. ${Object.keys(seen).length}번 시험해서 찾았어요.`); }
  const bad = []; if (s.lift < NEED.lift) bad.push(`드는 힘이 무게의 ${s.lift.toFixed(1)}배뿐이에요`); if (s.min < NEED.min) bad.push(`${s.min.toFixed(1)}분밖에 못 날아요`); if (s.won > NEED.won) bad.push(`값이 ${won(s.won - NEED.won)} 넘었어요`);
  tip(bad.join('. ') + '. 어떤 부품을 바꾸면 될까요?');
}
function records() {
  if (page.key() !== 'design' || !rows.length) { page.records(''); return; }
  const td = (ok, t) => `<td class="${ok ? 'r0' : 'r2'}">${t}</td>`;
  page.records('<tr><th>부품</th><th>힘</th><th>시간</th><th>값</th></tr>' + rows.map(({ c, s }) => `<tr><td>${SIZE[c.f]}·${SIZE[c.m]}·${PROPS[c.p].name.replace(' cm', '')}·${c.n}</td>${s.clash ? '<td class="r2" colspan="2">부딪혀요</td>' : s.lift < 1.02 ? td(0, s.lift.toFixed(1) + '배') + td(0, '못 떠요') : td(s.lift >= NEED.lift, s.lift.toFixed(1) + '배') + td(s.min >= NEED.min, s.min.toFixed(1) + '분')}${td(s.won <= NEED.won, won(s.won))}</tr>`).join(''));
}

/* ---------- ② 연결하기 ---------- */
const svg = $('wire'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
function paint() { if (page.key() !== 'wire') return; if (!W2) store.set('wires', wires); svg.innerHTML = svgOf(wires, pick, W2 || {}); }
svg.addEventListener('click', e => {
  if (W2) return; const t = e.target.closest('[data-t]'), w = e.target.closest('[data-w]');
  if (t) {
    const id = t.dataset.t; say('');
    if (pick === id) pick = null;
    else if (!pick) { if (link(wires, id)) { wires = wires.filter(q => !q.includes(id)); } pick = id; }
    else { const no = check(pick, id); if (no) { tip(no); pick = null; } else { wires = wires.filter(q => !q.includes(pick) && !q.includes(id)); wires.push([pick, id]); pick = null; } }
  } else if (w) { wires.splice(+w.dataset.w, 1); pick = null; say(''); } else { if (!pick) return; pick = null; }
  paint(); ctl();
});
function testWire() { pick = null; const no = sensorFault(wires); W2 = { t: 0, i: -1, sensor: !no, no, want: -1, motor: -1, log: [] }; $('phase').textContent = '기울기 센서'; sync(); paint(); }
const EACH = 1.15;
function wireStep(dt) {
  const w = W2; w.t += dt; if (w.i < 0) { if (w.t < .8) return; if (w.no) { const m = w.no; halt(); sync(); paint(); $('phase').textContent = ''; tip(m); return; } w.t = EACH; }
  if (w.t < EACH) return; w.t = 0; w.i++;
  if (w.i < 4) { w.want = w.i; w.motor = motorOf(wires, [3, 5, 6, 9][w.i]); w.log.push(w.motor); $('phase').textContent = NAMES[w.i] + ' 차례'; paint(); ctl(); sync(); return; }
  const log = w.log, i = log.findIndex((m, n) => m !== n); halt(); $('phase').textContent = ''; sync(); paint(); ctl();
  if (i < 0) return solve('네 모터가 차례대로 돌았어요! 🎉', '전선 8개를 이어 센서와 네 모터를 모두 움직였어요.');
  if (log[i] >= 0) return tip(`‘${NAMES[i]}’ 차례에 ${NAMES[log[i]]} 모터가 돌았어요. 핀 번호를 살펴보세요.`);
  const at = link(wires, 'M' + i); tip(at ? `‘${NAMES[i]}’ 차례에 아무것도 돌지 않았어요. 이 모터는 ${at.slice(1)}번 핀에 이어져 있어요.` : `${NAMES[i]} 모터의 변속기에 전선이 없어요.`);
}

/* ---------- ③④⑤ 코드 실행 ---------- */
async function runCode() {
  const k = page.key(); ed.save(); ed.showErr(null); if (T && T.log.length > 40) ghost = { a: T.log, b: T.log2 };
  const body = k === 'balance' ? stand({ time: 8 }) : k === 'damp' ? stand({ time: 7, from: 0, pushes: [[1.5, 80], [4, -80]] }) : flight(spec(mine()).lift);
  let me; try { me = pilot(code.value, body); } catch (e) { T = null; ed.showErr(e); fitEd(); if (e.line) { cur = e.line - 1; strip(); } return; }
  P = me; T = body; busy = true; sync(); await me.start(); if (P === me) busy = false;
}
async function advance(dt) {
  if (busy || !P) return; busy = true; const me = P; await me.step(dt); if (P !== me) return; busy = false;
  if (me.err) { P = null; sync(); ed.showErr(me.err); fitEd(); if (me.err.line) { cur = me.err.line - 1; strip(); } return; }
  if (T.done) { me.stop(); P = null; sync(); fitEd(); result(me); }
}
const WHY = { flat: ax => `${ax} 기울어도 모터 세기가 그대로예요.`, reverse: () => '기운 쪽이 더 약해져서 금방 넘어갔어요. ＋와 −를 살펴보세요.', weak: () => '고치는 힘이 약해서 버티지 못했어요. 숫자를 바꿔 보세요.', shake: () => '고치는 힘이 너무 세서 점점 크게 흔들렸어요. 숫자를 바꿔 보세요.' };
const num = n => { const m = new RegExp(`\\b${n}\\s*=\\s*(\\d*\\.?\\d+)`).exec(code.value); return m ? +m[1] : null; }, sec = v => v.toFixed(1) + '초';
function result(me) {
  const k = page.key();
  if (!me.wrote) return tip(k === 'damp' ? '모터를 돌리는 명령이 없어요. balance(fix);를 써요.' : '모터를 돌리는 명령이 없어요. analogWrite()를 써요.');
  if (me.stray != null && k !== 'damp') return tip(`${me.stray}번 핀에는 모터가 없어요. 모터는 3, 5, 6, 9번에 이어져 있어요.`);
  if (k === 'balance') {
    if (T.fell) return tip(`${sec(T.t)} 만에 쓰러졌어요. ` + (T.why() === 'flat' ? '기울어도 네 모터의 세기가 그대로예요. fix를 써 보세요.' : WHY[T.why()]()));
    const big = T.late(2); if (big > 10) return tip(`버텼지만 ${big.toFixed(0)}°까지 흔들려요. k를 바꿔 10° 안으로 줄여 보세요.`);
    const v = num('k'); if (v) store.set('k', v); return solve('8초 동안 버텼어요! 🎉', `${v ? `k가 ${v}일 때 ` : ''}마지막 2초 동안 ${big.toFixed(1)}°보다 적게 기울었어요.`);
  }
  if (k === 'damp') {
    if (T.fell) return tip('쓰러졌어요. ' + (T.why() === 'flat' ? 'fix가 늘 0이에요.' : WHY[T.why()]()));
    const s = Math.max(...T.hits.map(h => h.stop)), F = (/fix\s*=([^;]*)/.exec(code.value) || [])[1] || '';
    if (s > 1 && /-\s*(speed|d)\b/.test(F)) return tip('speed를 빼니 더 오래 흔들려요. 부호를 살펴보세요.');
    if (s > 1) return tip((s > 2.3 ? '다음에 밀 때까지도 흔들려요. ' : `멈추는 데 ${sec(s)} 걸렸어요. `) + (/speed/.test(F) ? 'k와 d를 하나씩 바꾸며 견주어 보세요.' : 'fix에 speed도 함께 써 보세요.'));
    const a = num('k'), b = num('d'); if (a) store.set('k', a); if (b) store.set('d', b); return solve('툭 밀어도 금방 멈춰요! 🎉', `${a && b ? `k ${a}, d ${b}로 ` : ''}${sec(s)} 만에 멈췄어요.`);
  }
  const ax = ['좌우로', '앞뒤로'][T.axis];
  if (T.end === 'ok') return solve('바람 속에서 날다 내렸어요! 🎉', `내 드론이 ${sec(T.t)} 동안 날았어요. 바람이 세 번 불어도 스스로 균형을 잡았어요.`);
  if (T.end === 'ground') return tip('떠오르지 못했어요. holdHeight()로 정한 base를 네 모터에 모두 써요.');
  if (T.end === 'high') return tip('계속 올라가기만 해요. base에 holdHeight(100)을 넣어요.');
  if (T.end === 'stay' || T.end === 'drop') return tip('높이를 지키지 못했어요. base에 holdHeight(100)을 넣어요.');
  const mix = mixed(); if (mix) return tip(mix);
  tip(`${ax} ${T.end === 'flip' ? '뒤집혔어요' : '기운 채 멀리 흘러갔어요'}. ` + WHY[T.why()](ax));
}
function mixed() { // 네 줄의 부호가 서로 어긋나는지
  const got = ['FL', 'FR', 'BL', 'BR'].map(n => { const m = new RegExp(`analogWrite\\s*\\(\\s*${n}\\s*,([^;]*);`).exec(code.value), sg = t => { const q = m && new RegExp(`([+-])\\s*${t}\\b`).exec(m[1]); return q ? q[1] : ''; }; return { lr: sg('lr'), fb: sg('fb') }; });
  const [a, b, c, d] = got; for (const [t, x, y, z, w, s] of [['lr', a.lr, c.lr, b.lr, d.lr, '왼쪽 두 모터끼리, 오른쪽 두 모터끼리'], ['fb', a.fb, b.fb, c.fb, d.fb, '앞쪽 두 모터끼리, 뒤쪽 두 모터끼리']]) {
    if (!(x || y || z || w)) continue; if (!(x && y && z && w)) return `${t}를 쓰지 않은 모터가 있어요. 네 줄을 모두 살펴보세요.`; if (x !== y || z !== w || x === z) return `${t}의 부호가 어긋나 있어요. ${s} 견주어 보세요.`;
  }
  return '';
}

/* ---------- 코드 칸 ---------- */
const lines = () => code.value.split('\n'), NUMB = /(\d*\.?\d+)(?=\D*$)/, lh = () => parseFloat(getComputedStyle(code).lineHeight), bare = l => l.replace(/\/\/.*$/, '');
function load(v) { ed.set(v); ed.showErr(null); const l = lines(); cur = Math.max(0, l.findIndex(x => target(x))); code.scrollTop = 0; strip(); }
const target = l => (page.key() === 'damp' ? /\bfix\s*=/ : /analogWrite\s*\(/).test(bare(l));
function pal() { $('pal').innerHTML = PAL[page.key()].flatMap(t => ['+', '-'].map(s => `<button class="ctl" data-s="${s}" data-m="${t}">${s === '+' ? '＋' : '−'} ${t}</button>`)).join('') + (page.key() === 'fly' ? '' : `<span>${page.key() === 'damp' ? 'fix 줄을' : 'analogWrite 줄을'} 누르고 넣어요</span>`); }
function write(ls, n) {
  const v = ls.join('\n'), focus = document.activeElement === code;
  if (focus) { code.select(); if (!document.execCommand('insertText', false, v)) code.value = v; } else code.value = v;
  cur = clamp(n, 0, ls.length - 1); if (focus) { const s = ls.slice(0, cur).reduce((t, l) => t + l.length + 1, 0) + bare(ls[cur]).trimEnd().length; code.setSelectionRange(s, s); }
  code.dispatchEvent(new Event('input')); ed.showErr(null); reveal(); strip();
}
$('pal').addEventListener('click', e => { // 식 끝에 + fix, - fix 넣기. 같은 것을 다시 누르면 빠진다
  const b = e.target.closest('button'); if (!b || running()) return; const ls = lines(), L = ls[cur] || '', t = b.dataset.m, s = b.dataset.s;
  const m = /^([^;]*?)(\)?\s*;.*)$/.exec(L); if (!m || !target(L)) return tip(page.key() === 'damp' ? 'float fix 줄을 먼저 눌러요.' : 'analogWrite 줄을 먼저 눌러요.');
  const old = new RegExp(`\\s*([+-])\\s*${t.replace(/[*]/g, '\\*').replace(/ /g, '\\s*')}(?!\\w)`), had = old.exec(m[1]); say('');
  ls[cur] = m[1].replace(old, '') + (had && had[1] === s ? '' : ` ${s} ${t}`) + m[2]; write(ls, cur);
});
for (const id of ['pal', 'tool']) $(id).addEventListener('pointerdown', e => e.preventDefault());
$('tool').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || running()) return; const ls = lines(), L = ls[cur] || '', c = bare(L), m = NUMB.exec(c); if (!m || !/=|\(/.test(c)) return tip('숫자가 있는 줄을 먼저 눌러요.');
  const st = /\bk\s*=/.test(c) ? .5 : /base|holdHeight/.test(c) ? 10 : /\bd\s*=/.test(c) ? .1 : 1, v = clamp(+m[1] + (b.dataset.t === 'plus' ? st : -st), 0, 255);
  ls[cur] = L.slice(0, m.index) + String(Math.round(v * 100) / 100) + L.slice(m.index + m[1].length); write(ls, cur);
});
function strip() { const s = $('strip'); s.hidden = running(); s.style.height = lh() + 'px'; s.style.top = 10 + cur * lh() - code.scrollTop + 'px'; $('lineNo').textContent = `${cur + 1}번째 줄`; }
function reveal() { // 고를 줄이 넷이면 넷이 함께 보이게
  const y = cur * lh(), z = y + (page.key() !== 'damp' && target(lines()[cur] || '') ? 3 * lh() : 0), h = code.clientHeight - 24; if (z > code.scrollTop + h - lh()) code.scrollTop = z - h + lh(); if (y < code.scrollTop) code.scrollTop = y;
}
code.addEventListener('scroll', strip);
['click', 'keyup', 'input', 'focus'].forEach(t => code.addEventListener(t, () => { if (document.activeElement === code && !running()) { cur = code.value.slice(0, code.selectionStart).split('\n').length - 1; strip(); } }));
function fitEd() { // 코드 칸 높이를 남는 자리에 맞춘다
  if (!page || !coding()) return; const e = $('ed'), side = document.querySelector('.qk-side'), full = lines().length * 21 + 36;
  if (getComputedStyle($('work')).gridTemplateColumns.trim().split(/\s+/).length < 2) { e.style.height = clamp(full, 230, 420) + 'px'; strip(); return; }
  const over = side.getBoundingClientRect().bottom + scrollY - (innerHeight - 18); e.style.height = clamp(Math.min(full, e.offsetHeight - over), 170, 520) + 'px'; reveal(); strip();
}

/* ---------- 그리기 ---------- */
let dk = '';
function dash(a) { const key = a.map(x => x[0]).join(); if (key !== dk) { dk = key; $('dash').innerHTML = a.map(([t]) => `<div class="rd"><span>${t}</span><b></b></div>`).join(''); } const b = $('dash').querySelectorAll('b'); a.forEach(([, v], i) => { if (b[i].textContent !== v) b[i].textContent = v; }); }
const side = (v, p = '오른쪽', n = '왼쪽') => (Math.abs(v) < .5 ? '0°' : `${v > 0 ? p : n} ${Math.min(90, Math.abs(Math.round(v)))}°`), RAD = Math.PI / 180;
function draw(dt) {
  const k = page.key(); if (W2) wireStep(dt); if (D && D.on) flyOut(dt); if (P) advance(dt);
  if (k === 'design') {
    const s = spec(part), on = D && D.on, tried = seen[idOf(part)], t = D ? D.t : 0, spin = on && !s.clash ? clamp(t / .7, 0, 1) : on ? clamp(t / .5, 0, .25) : 0, wob = on && D.y > .3 && s.lift < 2 ? (2 - s.lift) * .12 : 0;
    scene.draw({ mode: 'build', x: 0, y: D ? D.y : LEG, z: 0, pit: Math.sin(t * 2.7) * wob, rol: Math.sin(t * 3.4) * wob, spin, f: [1, 1, 1, 1].map(() => (on ? (D.y > LEG + .02 ? 1 : .9) : 0)), clash: s.clash }, dt);
    dash([['무게', s.g + ' g'], ['값', won(s.won)], ['드는 힘', s.clash ? '-' : on || tried ? `${s.lift.toFixed(1)}배` : '시험 전'], ['떠 있는 시간', s.clash ? '-' : on ? (D.min || 0).toFixed(1) + '분' : tried ? (s.lift < 1.02 ? '못 떠요' : s.min.toFixed(1) + '분') : '시험 전']]);
    return;
  }
  if (k === 'wire') { if (W2 && W2.motor >= 0) { const g = svg.querySelector('.pr.on'); if (g) g.style.transform = `rotate(${(performance.now() * .9) % 360}deg)`; } const c = counts(wires); dash([[c[0][0], `${c[0][1]} / 4`], [c[1][0], `${c[1][1]} / 4`]]); return; }
  if (k === 'fly') {
    const b = T || { x: 0, y: LEG, z: 0, a: [0, 0], m: [0, 0, 0, 0], t: 0 }, uh = 255 / clamp(spec(mine()).lift, 1.2, 6), g = T && T.gust && T.t - T.gust.t < .9 ? { x: T.gust.x, z: T.gust.z, k: (T.t - T.gust.t) / .9 } : null, sum = Math.max(...b.m);
    scene.draw({ mode: 'fly', x: b.x, y: b.y, z: b.z, pit: b.a[1] * RAD, rol: b.a[0] * RAD, spin: clamp(sum / uh, 0, 1), f: b.m.map(v => clamp(v / uh, 0, 1.7)), gust: g }, dt);
    dash([['높이', Math.max(0, Math.round((b.y - LEG) * 100)) + ' cm'], ['좌우 기울기', side(b.a[0])], ['앞뒤 기울기', side(b.a[1], '앞으로', '뒤로')], ['난 시간', sec(b.t)]]); graph(); return;
  }
  const b = T || { a: 32, w: 0, m: [0, 0, 0, 0], t: 0, hits: [] }, h = T && T.hits[T.hits.length - 1], L = (b.m[0] + b.m[2]) / 2, R = (b.m[1] + b.m[3]) / 2;
  scene.draw({ mode: 'stand', x: 0, y: 0, z: 0, pit: 0, rol: b.a * RAD, spin: clamp(Math.max(...b.m) / 100, 0, 1), f: b.m.map(v => clamp(v / 120, 0, 1.6)), hit: h && T.t - h.t < .5 ? T.hit : 0 }, dt);
  if (k === 'balance') dash([['기울기', side(b.a)], ['버틴 시간', sec(T ? T.t : 0)], ['왼쪽 모터', String(Math.round(L))], ['오른쪽 모터', String(Math.round(R))]]);
  else dash([['기울기', side(b.a)], ['기우는 빠르기', `1초에 ${Math.abs(Math.round(b.w / 5) * 5)}°`], ['첫 번째 툭', stopOf(0)], ['두 번째 툭', stopOf(1)]]);
  graph();
}
function stopOf(i) { const h = T && T.hits[i]; if (!h) return '-'; return !T.done && T.t - h.last < .4 && !(T.hits.length > i + 1) ? '흔들리는 중' : h.stop > 2.3 ? '안 멈춤' : sec(h.stop); }
/* 기울기 그래프: 지난번(회색)과 견준다 */
const gc = $('graph'), g2 = gc.getContext('2d');
function graph() {
  const r = Math.min(2, devicePixelRatio || 1), w = Math.round(gc.clientWidth * r), h = Math.round(gc.clientHeight * r); if (!w || !h) return; if (gc.width !== w || gc.height !== h) { gc.width = w; gc.height = h; }
  const k = page.key(), span = SPAN[k], two = k === 'fly', top = 34, X = i => 34 * r + i * .02 / span * (w - 42 * r), Y = v => h / 2 - clamp(v, -top, top) / top * (h / 2 - 7 * r), sg = two ? 1 : 1;
  g2.clearRect(0, 0, w, h); g2.font = `600 ${11 * r}px Pretendard, sans-serif`; g2.textBaseline = 'middle';
  if (k !== 'fly') { const b = k === 'balance' ? 10 : 3; g2.fillStyle = 'rgba(22,163,74,.16)'; g2.fillRect(34 * r, Y(b), w - 42 * r, Y(-b) - Y(b)); }
  g2.strokeStyle = '#cfccc0'; g2.lineWidth = r; g2.beginPath(); g2.moveTo(34 * r, h / 2); g2.lineTo(w - 8 * r, h / 2); g2.stroke();
  g2.fillStyle = '#6d6a60'; g2.textAlign = 'right'; g2.fillText('0°', 29 * r, h / 2); g2.fillText('30°', 29 * r, Y(30)); g2.fillText('30°', 29 * r, Y(-30));
  const line = (a, c, lw) => { if (!a || a.length < 2) return; g2.strokeStyle = c; g2.lineWidth = lw * r; g2.beginPath(); a.forEach((v, i) => (i ? g2.lineTo(X(i), Y(v * sg)) : g2.moveTo(X(i), Y(v * sg)))); g2.stroke(); };
  if (ghost) { line(ghost.a, '#c4c1b4', 1.6); line(ghost.b, '#dcd9ce', 1.6); }
  if (T) { line(T.log2, '#0d9488', 2.2); line(T.log, '#bf5029', 2.2); }
  g2.textAlign = 'left'; const key = two ? [['좌우', '#bf5029'], ['앞뒤', '#0d9488']] : [['기울기', '#bf5029']]; if (ghost) key.push(['지난번', '#a5a296']); let x = w - 10 * r; g2.textAlign = 'right'; key.reverse().forEach(([t, c]) => { g2.fillStyle = c; g2.fillText(t, x, 9 * r); x -= g2.measureText(t).width + 9 * r; });
}
let drag = null; const cv = $('field');
cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 됨 */ } });
cv.addEventListener('pointermove', e => { if (!drag) return; scene.turn(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; });
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { drag = null; }));
page.start();
