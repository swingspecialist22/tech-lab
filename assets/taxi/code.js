/* 기술 실습실 · 수송 › 자율주행 택시 코딩
   파이썬으로 택시의 판단 규칙을 쓴다. 명령은 이 활동에서 쓰려고 만든 taxi 모듈이다.
   실행기는 라즈베리파이 실습의 py.js, 도로와 택시는 code-road.js. 저장: code-<미션>(코드), m, solved
   단추는 '규칙'(if·elif·else 한 줄과 그 아래 할 일)을 통째로 고치고 옮긴다. 글자로 직접 써도 된다 */
import { createPython, BF, Mod, E, P } from '../rpi/py.js';
import { pyEditor } from '../rpi/editor.js';
import { $, clamp, makePage } from '../construct/page.js';
import { guide, guiding, guideWhenFree } from '../guide.js';
import { pic } from '../construct/rounds.js';
import { begin, box, fill, zz } from '../mat/art.js';
import { course, step, draw as paint, order, seen, still, EYE, DO, kmh, man, light } from './code-road.js';
import { still as card } from './rule.js';

/* ---------- 미션 ---------- */
const HEAD = 'from taxi import Taxi\n\ntaxi = Taxi()\n\nwhile taxi.running():\n';
const rule = (l, last = 'go') => HEAD + l.map(([w, a], i) => `    ${i ? 'elif' : 'if'} taxi.sees('${w}'):\n        taxi.${a}()\n`).join('') + `    else:\n        taxi.${last}()`;
const START = { look: rule([['사람', 'go']]), light: rule([['빨간불', 'slow']]), first: rule([['초록불', 'go'], ['학교 앞', 'slow'], ['사람', 'stop']]), work: rule([['사람', 'stop'], ['손님', 'go']]) };
const MISSIONS = [
  { key: 'look', name: '① 앞을 보고 멈추기', text: '실행해서 달려 본 뒤, 도착 깃발까지 안전하게 가도록 코드를 고치세요.', learn: ['<b>if</b>는 ‘만약 ~이면’이에요. 맞으면 바로 아래에 들여 쓴 줄을 해요.', '<b>else</b>는 ‘아니면’이에요. 앞의 것이 맞지 않을 때 해요.', '<b>while</b> 덕분에 택시는 도착할 때까지 <b>계속 다시 살펴봐요</b>.'] },
  { key: 'light', name: '② 신호등 지키기', text: '신호등 세 개를 모두 지키며 가도록 규칙을 고치고 더하세요.', learn: ['<b>elif</b>는 ‘그게 아니고 만약 ~이면’이에요. 볼 것이 늘어나면 elif를 이어 써요.', '노란불은 곧 빨간불로 바뀐다는 뜻이라 <b>정지선 앞에서 멈춰요</b>.'] },
  { key: 'first', name: '③ 무엇이 먼저일까', text: '규칙은 다 있는데 자꾸 문제가 생겨요. 규칙의 차례를 바꿔 보세요.', learn: ['컴퓨터는 <b>위에서부터</b> 살펴보고, 맞는 규칙을 찾으면 <b>그 아래는 보지 않아요</b>.', '그래서 <b>가장 중요한 규칙을 맨 위에</b> 써요. 자율주행차는 사람의 안전이 먼저예요.'] },
  { key: 'work', name: '④ 택시 영업하기', text: '손님 두 명을 태워 내릴 곳에 내려 주세요. 사람과 신호등도 지켜야 해요.', learn: ['작은 규칙을 하나씩 더하면 <b>스스로 일하는 택시</b>가 돼요.', '자율주행차는 <b>보고, 판단하고, 움직이는</b> 일을 1초에도 여러 번 되풀이해요.'] }
];
/* 미션마다 쓰는 단추: 보이는 것, 할 일, 규칙 넣기(add), 차례 바꾸기(move) */
const USE = {
  look: { see: [], act: ['go', 'slow', 'stop'] },
  light: { see: ['초록불', '노란불', '빨간불'], act: ['go', 'slow', 'stop'], add: 1 },
  first: { see: [], act: ['go', 'slow', 'stop'], move: 1 },
  work: { see: ['사람', '빨간불', '손님', '내릴 곳'], act: ['go', 'stop', 'pick_up', 'drop_off'], add: 1, move: 1 }
};

/* ---------- 상태 ---------- */
const code = $('code'); let R = course('look'), T = 0, running = false, gen = 0, rate = 1, live = -1, badLine = 0, cur = 0, out = '', note = '', doneAt = 0; const met = {};

/* ---------- 택시 명령 ---------- */
const fail = m => { throw E('TaxiError', m); }, NAMES = ['running', 'sees', ...Object.keys(DO)];
const plain = s => s.replace(/\s/g, ''), WORD = Object.keys(EYE);
const wait = s => { const t = R.t + s, r = R; return { until: () => r !== R || r.t >= t || r.done }; };
function* act(cmd) {
  const j = order(R, cmd, py.line); live = py.line; strip();
  if (cmd === 'pick_up' || cmd === 'drop_off') { if (!j) fail(cmd === 'pick_up' ? `지금은 태울 손님이 없어요. pick_up()은 '손님'이 보일 때 써요.` : `지금은 내려 줄 곳이 아니에요. drop_off()는 '내릴 곳'이 보일 때 써요.`); yield { until: () => j.done }; }
  return null;
}
const taxi = () => ({
  pyType: 'Taxi', hint: `쓸 수 있는 명령: ${NAMES.join(', ')}`, repr: () => '<택시>', pyNames: () => NAMES,
  pyGet(n) {
    if (DO[n]) return new BF(n, function* (a, k) { P(n, a, k, []); return yield* act(n); }, true);
    if (n === 'running') return new BF(n, function* (a, k) { P(n, a, k, []); if (!R.done) yield wait(.05); R.why = null; return !R.done; }, true);
    if (n === 'sees') return new BF(n, (a, k) => {
      const w = P(n, a, k, ['thing']).thing; if (typeof w !== 'string') throw E('TypeError', "sees()의 괄호 안에는 '사람'처럼 따옴표로 감싼 말을 넣어요.");
      const key = WORD.find(x => plain(x) === plain(w)); if (!key) fail(`택시가 모르는 말이에요: ${w}. 알아보는 말: ${WORD.join(', ')}`);
      const y = EYE[key](R); if (y) R.why = key; return y;
    });
    return undefined;
  }
});
const TAXI = new Mod('taxi', { Taxi: new BF('Taxi', (a, k) => { P('Taxi', a, k, []); return taxi(); }) });
const py = createPython({
  print(t) { out = (out + t).slice(-4000); shell(); }, warn(m) { note = m; tip(m); },
  importHint: n => (WORD.some(w => plain(w) === n) ? `'${n}'처럼 따옴표로 감싸 주세요.` : n === 'Taxi' ? '맨 위에 from taxi import Taxi를 먼저 써 주세요.' : n === 'taxi' ? '먼저 taxi = Taxi()로 택시를 만들어요.' : '')
});

/* ---------- 틀 ---------- */
$('reset').addEventListener('click', e => { if (code.value !== START[page.key()] && !confirm('코드를 처음으로 되돌릴까요? 지금 코드는 지워져요.')) e.stopImmediatePropagation(); }, true);
const page = makePage({
  prefix: 'tcode', missions: MISSIONS, aspect: .72, single: w => (w > 500 ? .5 : .72), after: fitEd, draw,
  enter(k) { halt(); R = course(k); code.value = page.store.get('code-' + k, START[k]); opened(); hello(k); },
  reset(k) { halt(); R = course(k); code.value = START[k]; ed.flush(); opened(); }
});
const ed = pyEditor(code, $('gut'), $('err'), v => page.store.set('code-' + page.key(), v));
function opened() { ed.showErr(null); out = ''; shell(); live = -1; badLine = 0; const c = chain(); cur = c ? c[0].a : 0; pal(); strip(); }
function tip(m) { page.say('💡 ' + m); }

/* ---------- 실행 ---------- */
function ui() { $('run').textContent = running ? '↻ 다시 실행' : '▶ 실행'; $('stop').disabled = !running; $('work').classList.toggle('running', running); code.readOnly = running; document.querySelectorAll('#pal button, #tool button').forEach(b => { b.disabled = running; }); }
function halt() { gen++; py.stop(); running = false; live = -1; ui(); }
async function run() {
  halt(); const my = gen; ed.flush(); ed.showErr(null); page.say(''); out = ''; shell(); badLine = 0; doneAt = 0; note = '';
  R = course(page.key()); running = true; ui(); let err = null;
  try { await py.start(code.value, { taxi: TAXI }); } catch (e) { err = e; }
  if (my !== gen) return; halt();
  if (err) { ed.showErr(err); if (err.line) cur = err.line - 1; reveal(); strip(); fitEd(); return; }
  if (R.done) return arrive();
  R.cmd = 'stop'; strip();
  tip(/^\s*while\b/m.test(code.value) ? '도착하지 않았는데 코드가 끝났어요. 할 일을 <b>while</b> 아래에 들여 썼는지 살펴보세요.' : '한 번만 살펴보고 끝났어요. <b>while taxi.running():</b> 아래에 들여 쓰면 계속 살펴봐요.');
}
$('run').addEventListener('click', run);
$('stop').addEventListener('click', () => { halt(); R.job = null; R.cmd = 'stop'; strip(); });
$('fast').addEventListener('change', e => { rate = e.target.checked ? 3 : 1; });

/* ---------- 결과 ---------- */
const has = w => new RegExp(`['"]${w.replace(' ', '\\s*')}['"]`).test(code.value);
function crash() {
  const f = R.fail; halt(); badLine = f.line || 0; if (badLine) cur = badLine - 1; reveal(); strip();
  const did = f.line ? `<b>${f.line}번째 줄 taxi.${f.cmd}()</b> 때문이에요.` : '택시가 할 일이 코드에 없어요.', no = w => (has(w) ? '' : ` 아직 <b>${w}</b> 규칙이 없어요.`), up = page.key() === 'first' ? ' 컴퓨터는 <b>위에 있는 규칙</b>부터 봐요.' : '';
  const see = (f.see || [])[0]; if (!f.line && note) return page.say('💡 ' + note, 'bad');
  page.say({
    man: `통! 사람과 부딪혔어요. ${did}${f.cmd === 'slow' ? ' 느리게 가도 부딪혀요.' : ''}${no('사람')}${up}`,
    red: `빨간불에 지나갔어요. ${did}${no('빨간불')}`,
    yellow: `노란불에 지나갔어요. ${did}${no('노란불')}`,
    zone: `학교 앞에서 너무 빨랐어요. ${did}${no('학교 앞')}${up}`,
    miss: `손님을 지나쳤어요. ${did}${no('손님')}`,
    over: `내릴 곳을 지나쳤어요. ${did}${no('내릴 곳')}`,
    stall: `${see ? `${see}인데` : '길이 비었는데'} 계속 서 있어요. ${did}`
  }[f.k], 'bad');
}
function arrive() {
  const k = page.key(), c = chain() || [], n = c.filter(r => r.w).length, t = Math.round(R.time); strip();
  if (k === 'look') page.solve('사람을 기다려 주고 무사히 도착했어요! 🎉', `사람을 ${R.waits}번 기다려 주고 ${t}초 만에 도착했어요.`);
  if (k === 'light') page.solve('신호등 세 개를 모두 지켰어요! 🎉', `규칙 ${n}개로 신호등 세 개를 지키며 ${t}초 만에 도착했어요.`);
  if (k === 'first') page.solve('두 가지가 겹쳐도 안전하게 달렸어요! 🎉', c[0] && c[0].w ? `맨 위에 ‘${c[0].w}’ 규칙을 두었어요.` : `${t}초 만에 도착했어요.`);
  if (k === 'work') page.solve('손님 두 명을 모두 태워다 줬어요! 🎉', `규칙 ${n}개로 손님 ${R.rode}명을 태웠어요.`);
}

/* ---------- 그리기 ---------- */
let D = {}; const cv = $('field');
const put = (id, v, c = '') => { if (D[id] !== v + c) { D[id] = v + c; const e = $(id); e.textContent = v; e.style.color = c; } };
$('dash').innerHTML = [['dS', '보이는 것'], ['dC', '지금 하는 일'], ['dV', '빠르기'], ['dD', '남은 거리']].map(([i, t]) => `<div class="rd"><span>${t}</span><b id="${i}"></b></div>`).join('');
function draw(dt) {
  if (!cv.width) return; const d = guiding() ? 0 : dt; T += d; let left = d * rate;
  if (running || R.fail || R.done || R.v > 0) while (left > 1e-6) { const h = Math.min(1 / 120, left); left -= h; const was = R.fail; step(R, h); if (R.fail && !was) { if (running) crash(); else R.fail = null; } }
  if (running && R.done) { doneAt = doneAt || T; if (T - doneAt > .8) { halt(); arrive(); } }
  const g = cv.getContext('2d'); begin(g, cv.width, cv.height); paint(g, R, T);
  const s = seen(R).slice(0, 2).join(', '), a = R.last && DO[R.last.cmd];
  put('dS', s || '없음'); put('dC', R.done ? '도착' : a ? a[0] : '기다림', a && !R.done ? a[1] : ''); put('dV', `시속 ${kmh(R.v)}km`); put('dD', `${Math.max(0, Math.round((R.end - R.X) / 10))}m`);
  const p = R.fail ? '문제가 생겼어요' : R.done ? '도착' : running ? '달리는 중' : '출발 준비'; if ($('phase').textContent !== p) $('phase').textContent = p;
}

/* ---------- 코드 칸: 규칙 고치기 ---------- */
const rows = () => code.value.split('\n'), pad = l => l.match(/^ */)[0].length, blank = l => !l.trim() || /^\s*#/.test(l);
const OPEN = /^\s*(if|elif|else)\b.*:\s*(#.*)?$/, SEES = /sees\(\s*(['"])(.*?)\1\s*\)/g, ACT = /taxi\.(go|slow|stop|pick_up|drop_off)\(\s*\)/;
const at = () => code.value.slice(0, code.selectionStart).split('\n').length - 1;
/* 커서가 있는 곳(없으면 처음)의 if 묶음을 규칙들로 나눈다: { a, b: 시작·끝 다음 줄, kind, w: 보이는 것 } */
function chain(ls = rows(), n = cur) {
  const list = []; let i = 0;
  while (i < ls.length) {
    if (!/^\s*if\b/.test(ls[i]) || !OPEN.test(ls[i])) { i++; continue; }
    const p = pad(ls[i]), c = [];
    while (i < ls.length) { const m = ls[i].match(OPEN); if (!m || pad(ls[i]) !== p || (c.length && m[1] === 'if')) break; let e = i + 1; while (e < ls.length && (blank(ls[e]) || pad(ls[e]) > p)) e++; while (e > i + 1 && !ls[e - 1].trim()) e--; const w = [...ls[i].matchAll(SEES)]; c.push({ a: i, b: e, kind: m[1], w: w.length === 1 ? w[0][2] : '' }); i = e; while (i < ls.length && !ls[i].trim()) i++; }
    list.push(c);
  }
  return list.find(c => n >= c[0].a && n < c[c.length - 1].b) || list[0] || null;
}
const here = (c, n = cur) => c.find(r => n >= r.a && n < r.b) || c[0];
/* 코드를 바꾸고 n번째 줄에 커서를 둔다. 칸을 누르고 있을 때만 커서를 옮겨 태블릿 자판이 튀어나오지 않게 한다 */
function write(ls, n) {
  const v = ls.join('\n'), focus = document.activeElement === code;
  if (focus) { code.select(); if (!document.execCommand('insertText', false, v)) code.value = v; } else code.value = v;
  cur = clamp(n, 0, ls.length - 1); badLine = 0; if (focus) { const e = ls.slice(0, cur + 1).join('\n').length; code.setSelectionRange(e, e); }
  code.dispatchEvent(new Event('input')); ed.showErr(null); page.say(''); reveal(); strip(); fitEd();
}
const edit = {
  see(w) {
    const ls = rows(), c = chain(ls); if (!c) return tip('if가 있는 줄을 먼저 써 주세요.'); const r = here(c);
    if (r.kind === 'else') return tip('<b>else</b>는 위의 규칙이 모두 아닐 때 해요. if나 elif 줄을 먼저 누르세요.');
    if ([...ls[r.a].matchAll(SEES)].length !== 1) return tip('이 줄은 글자로 직접 고쳐 주세요.');
    ls[r.a] = ls[r.a].replace(SEES, (m, q) => `sees(${q}${w}${q})`); write(ls, r.a);
  },
  act(a) {
    const ls = rows(), c = chain(ls); if (!c) return tip('if가 있는 줄을 먼저 써 주세요.'); const r = here(c); let n = -1;
    if (cur > r.a && cur < r.b && ACT.test(ls[cur])) n = cur; else for (let i = r.a + 1; i < r.b; i++) if (ACT.test(ls[i]) && !/^\s*#/.test(ls[i])) n = i;
    if (n < 0) { n = r.a + 1; ls.splice(n, 0, ' '.repeat(pad(ls[r.a]) + 4) + `taxi.${a}()`); } else ls[n] = ls[n].replace(ACT, `taxi.${a}()`); write(ls, n);
  },
  move(v) {
    const ls = rows(), c = chain(ls); if (!c) return; const r = here(c), i = c.indexOf(r), k = i + +v;
    if (r.kind === 'else') return tip('<b>else</b>는 언제나 맨 마지막이에요.');
    if (k < 0) return tip('이미 맨 위에 있는 규칙이에요.'); if (!c[k] || c[k].kind === 'else') return tip('else 바로 위까지만 내려갈 수 있어요.');
    put2(ls, c, [i, k]);
  },
  add() {
    const ls = rows(), c = chain(ls); if (!c) return tip('if가 있는 줄을 먼저 써 주세요.'); const r = here(c), n = r.kind === 'else' ? r.a : r.b, p = ' '.repeat(pad(ls[c[0].a])), see = USE[page.key()].see, w = see.find(x => !has(x)) || see[0];
    if (c.length > 9) return tip('규칙이 너무 많아요. 안 쓰는 규칙을 지워 보세요.');
    ls.splice(n, 0, `${p}elif taxi.sees('${w}'):`, `${p}    taxi.go()`); write(ls, n);
  },
  del() {
    const ls = rows(), c = chain(ls); if (!c) return; const r = here(c); if (r.kind === 'else') return tip('else는 남겨 두세요. 아무것도 안 보일 때 할 일이에요.');
    if (c.filter(x => x.kind !== 'else').length < 2) return tip('규칙이 하나는 있어야 해요.');
    const nx = c[c.indexOf(r) + 1]; if (r.kind === 'if' && nx) ls[nx.a] = ls[nx.a].replace(/elif/, 'if'); ls.splice(r.a, r.b - r.a); write(ls, Math.min(r.a, ls.length - 1));
  }
};
function put2(ls, c, [i, k]) { // 두 규칙의 자리를 바꾸고 if·elif를 알맞게 고친다
  const [x, y] = i < k ? [c[i], c[k]] : [c[k], c[i]], X = ls.slice(x.a, x.b), M = ls.slice(x.b, y.a), Y = ls.slice(y.a, y.b);
  if (x.kind === 'if') { X[0] = X[0].replace(/\bif\b/, 'elif'); Y[0] = Y[0].replace(/\belif\b/, 'if'); }
  ls.splice(x.a, y.b - x.a, ...Y, ...M, ...X); write(ls, i < k ? x.a + Y.length + M.length : x.a);
}
function pal() {
  const u = USE[page.key()], b = (f, v, t, s = '') => `<button data-f="${f}" data-v="${v}"${s ? ` title="${s}" aria-label="${s}"` : ''}>${t}</button>`;
  $('pal').innerHTML = (u.see.length ? `<p><span>보이는 것</span>${u.see.map(w => b('see', w, w)).join('')}</p>` : '') + `<p><span>할 일</span>${u.act.map(a => b('act', a, DO[a][0], `taxi.${a}()`)).join('')}</p>`;
  $('tool').innerHTML = `<b id="lineNo"></b>${u.move ? b('move', -1, u.add ? '▲' : '▲ 위로', '이 규칙을 위로') + b('move', 1, u.add ? '▼' : '▼ 아래로', '이 규칙을 아래로') : ''}${u.add ? b('add', '', '＋ 규칙 넣기') + b('del', '', '지우기', '이 규칙 지우기') : ''}`;
}
for (const id of ['pal', 'tool']) { $(id).addEventListener('pointerdown', e => e.preventDefault()); $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b && !running) edit[b.dataset.f](b.dataset.v); }); }
/* 고칠 규칙(회색), 지금 하는 줄(초록), 문제가 생긴 줄(빨강) */
const lh = () => parseFloat(getComputedStyle(code).lineHeight);
function strip() {
  const s = $('strip'), c = running ? null : chain(), r = c && cur >= c[0].a && cur < c[c.length - 1].b ? here(c) : null, a = running ? live - 1 : badLine ? badLine - 1 : r ? r.a : cur, n = running || badLine || !r ? 1 : r.b - r.a;
  s.hidden = a < 0; s.className = 'ed-now' + (running ? ' run' : badLine ? ' bad' : ''); s.style.height = n * lh() + 'px'; s.style.top = 10 + a * lh() - code.scrollTop + 'px';
  $('lineNo').textContent = running ? (live > 0 ? `지금 ${live}번째 줄` : '') : r ? (r.kind === 'else' ? '고칠 규칙: 아니면' : `고칠 규칙: ${r.w || r.kind}`) : `${cur + 1}번째 줄`;
}
function reveal(n = cur) { const y = n * lh(), h = code.clientHeight - 24; if (y < code.scrollTop) code.scrollTop = y; else if (y > code.scrollTop + h - lh()) code.scrollTop = y - h + lh(); }
code.addEventListener('scroll', strip);
['click', 'keyup', 'input', 'focus'].forEach(t => code.addEventListener(t, () => { if (document.activeElement === code && !running) { cur = at(); if (t === 'input') badLine = 0; strip(); } }));
function shell() { const o = $('out'), was = o.hidden; o.hidden = !out; o.textContent = out; o.scrollTop = o.scrollHeight; if (was !== o.hidden) fitEd(); }
/* 코드 칸 높이를 남는 자리에 맞춘다. 배운 내용 카드가 나오면 그만큼 줄인다 */
function fitEd() {
  const e = $('ed'), side = document.querySelector('.qk-side'), one = getComputedStyle($('work')).gridTemplateColumns.trim().split(/\s+/).length < 2, full = rows().length * lh() + 28;
  if (one) { e.style.height = clamp(full, 200, 420) + 'px'; strip(); return; }
  const over = side.getBoundingClientRect().bottom + scrollY - (innerHeight - 18); e.style.height = clamp(Math.min(full, e.offsetHeight - over), 150, 480) + 'px'; reveal(); strip();
}

/* ---------- 안내 창 ---------- */
const sheet = (l, z = 34) => () => pic(g => { fill(g, box(8, 82, 684, 340, 18), '#262624', '#3a3936', 3); g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 ${zz(g, z)}px ui-monospace, Consolas, "Malgun Gothic", monospace`; l.forEach((t, i) => { g.fillStyle = t[1] || '#e7eaf3'; g.fillText(t[0], 40, 252 + (i - (l.length - 1) / 2) * z * 1.72); }); }, .84, 350, 252);
const Y = '#ffd37a', G2 = '#8ee6a8', run2 = (k, f) => () => pic(still(k, f), .84, 350, 252);
const talk = {
  look: [{ tag: '택시 게임에서는', t: '규칙 카드를 골랐어요', p: '무엇을 보면 어떻게 할지 카드로 정했어요.', a: () => pic(card(0, 'walk', 'go', .5, { x: 60 }), .84, 370, 252) }, { t: '이번에는 파이썬으로 써요', p: '먼저 ▶ 실행을 눌러 달려 보세요. 문제가 생긴 줄을 알려 주면 할 일을 바꿔요.', a: run2('look', R => { R.l = [man(325)]; }) }],
  light: [{ tag: '첫째 미션에서는', t: '만약과 아니면을 썼어요', p: 'if와 else로 두 가지 할 일을 나눴어요.', a: sheet([['if 사람이 보이면:', Y], ['    할 일 하나'], ['else:', Y], ['    다른 할 일']]) }, { t: '신호등이 나타났어요', p: '볼 것이 늘었어요. ＋ 규칙 넣기를 누르면 elif 줄이 생겨요.', a: run2('light', R => { R.l = [light(268, 'red')]; }) }],
  first: [{ tag: '둘째 미션에서는', t: 'elif로 규칙을 늘렸어요', p: '신호등 색에 따라 할 일을 나눴어요.', a: sheet([['if 하나:', Y], ['elif 둘:', Y], ['elif 셋:', Y], ['else:', Y]]) }, { t: '두 가지가 함께 보이면요?', p: '초록불인데 사람이 건널 때도 있어요. 규칙을 누르고 ▲ ▼로 차례를 바꿔 보세요.', a: run2('first', R => { const m = man(326); m.t = 1; m.y = 300; R.l = [light(268, 'green'), m]; }) }],
  work: [{ tag: '셋째 미션에서는', t: '중요한 규칙을 위로 올렸어요', p: '위에 있는 규칙부터 살펴봤어요.', a: sheet([['1. 먼저 볼 것', G2], ['2. 그다음 볼 것'], ['3. 그다음 볼 것'], ['4. 아무것도 없으면', '#a8a69c']]) }, { t: '손님을 태우러 가요', p: '손님이 보이면 태우고, 내릴 곳이 보이면 내려 줘요. 규칙을 하나씩 더하며 달려 보세요.', a: run2('work', R => { R.l = [{ k: 'rider', x: 330, n: 0 }]; }) }]
};
const say2 = k => { const [a, b] = talk[k]; return { did: { ...a, art: a.a() }, next: { ...b, art: b.a() } }; };
function hello(k) { if (!met[k]) guideWhenFree(() => say2(k), () => page.key() === k && !running && !met[k] && (met[k] = 1)); }
$('ask').addEventListener('click', () => { if (!running) guide(say2(page.key())); });
page.start(); ui();
