/* 도면 그리기 실습 (draw.html = 빠진 도면 하나, drawall.html = 세 도면 모두)
   <body data-mode="all"> 이면 세 도면을 모두 그립니다. */
import { Shape, PRESETS, VIEW, VIEWS, Viewer3D, drawThreeViews, computeView, isPlainRect, hasHidden, variants, mergeLines, LineEditor, grade, shuffle, fontsReady } from './ortho.js';
await fontsReady;

const $ = id => document.getElementById(id);
const ALL_MODE = document.body.dataset.mode === 'all';

/* 문제 모음 */
const ALL = [];
for (const p of PRESETS) for (const s of variants(Shape.fromLayers(p.layers))) {
  const V = {};
  for (const v of VIEWS) V[v] = computeView(s, v);
  if (ALL_MODE) {
    const ans = {};
    for (const v of VIEWS) ans[v] = V[v].lines;
    ALL.push({ s, views: VIEWS, ans, hid: VIEWS.some(v => hasHidden(V[v])) });
  } else {
    for (const v of VIEWS) if (!isPlainRect(V[v])) ALL.push({ s, views: [v], ans: { [v]: V[v].lines }, hid: hasHidden(V[v]) });
  }
}

let level = 'all', pool = [], idx = 0, solved = 0, lastW = 0, tool = 'S';
let sts = {}, eds = {}, revealed = false, counted = false;
const viewer = new Viewer3D($('v3d'));
const vbtns = [...document.querySelectorAll('#v3d [data-v]')];

function msg(html, cls = '') { $('msg').className = 'msg ' + cls; $('msg').innerHTML = html; }
function makePool() {
  pool = shuffle(ALL.filter(p => level === 'all' || (level === 'easy' ? !p.hid : p.hid)));
  idx = 0;
}
function render() {
  const P = pool[idx];
  const out = drawThreeViews($('views'), P.s, { hidden: true, fill: $('optColor').checked, omit: P.views });
  eds = {};
  for (const v of P.views) {
    eds[v] = new LineEditor(out.svg, out.rects[v], sts[v], P.ans[v]);
    eds[v].onChange = () => msg('');
  }
}
function setView(v, ms = 550) { viewer.setView(v, ms); vbtns.forEach(b => b.classList.toggle('on', b.dataset.v === v)); }
function load() {
  const P = pool[idx];
  sts = {};
  for (const v of P.views) sts[v] = { segs: new Map(), tool, result: null, revealed: false };
  revealed = false; counted = false;
  $('reveal').textContent = '정답 보기';
  viewer.setShape(P.s);
  setView('iso', 0);
  $('ask').innerHTML = ALL_MODE ? '세 도면을 모두 그려 보세요'
    : `<span style="color:${VIEW[P.views[0]].color}">${VIEW[P.views[0]].name}</span>를 그려 보세요`;
  msg('');
  render();
}
/* 한 칸짜리가 아니라 이어진 선 개수로 세기 */
const count = list => mergeLines(new Map(list)).length;
function problems(r) {
  const parts = [];
  if (r.extra.length) parts.push(`<span class="r">필요 없는 선 ${count(r.extra)}</span>`);
  if (r.wrong.length) parts.push(`<span class="o">종류가 다른 선 ${count(r.wrong)}</span>`);
  if (r.missing.length) parts.push(`빠진 선 ${count(r.missing)}`);
  return parts.join(', ');
}

[...$('level').children].forEach(b => b.onclick = () => {
  level = b.dataset.l;
  [...$('level').children].forEach(x => x.classList.toggle('on', x === b));
  makePool(); load();
});
[...$('tools').children].forEach(b => b.onclick = () => {
  tool = b.dataset.t;
  for (const v in sts) sts[v].tool = tool;
  [...$('tools').children].forEach(x => x.classList.toggle('on', x === b));
});
vbtns.forEach(b => b.onclick = () => setView(b.dataset.v));
viewer.controls.addEventListener('start', () => vbtns.forEach(b => b.classList.remove('on')));

$('check').onclick = () => {
  if (revealed) return;
  const P = pool[idx];
  const rs = P.views.map(v => {
    const r = grade(sts[v].segs, P.ans[v]);
    sts[v].result = r;
    eds[v].render();
    return [v, r];
  });
  if (rs.every(([, r]) => r.ok)) {
    msg('정답이에요! 🎉', 'ok');
    if (!counted) { counted = true; solved++; $('solved').textContent = solved; }
    return;
  }
  if (!ALL_MODE) { msg(problems(rs[0][1]), 'bad'); return; }
  msg(rs.map(([v, r]) => `<span style="color:${VIEW[v].color}">${VIEW[v].name}</span> ${r.ok ? '✓' : problems(r)}`).join('<br>'), 'bad');
};
$('reveal').onclick = () => {
  revealed = !revealed;
  counted = true;
  for (const v in sts) { sts[v].revealed = revealed; eds[v].render(); }
  $('reveal').textContent = revealed ? '내 답 보기' : '정답 보기';
  msg(revealed ? '<span style="color:#16a34a">초록 선</span>이 정답이에요.' : '');
};
$('clearAll').onclick = () => {
  for (const v in sts) { sts[v].segs.clear(); sts[v].result = null; eds[v].render(); }
  msg('');
};
$('next').onclick = () => { idx = (idx + 1) % pool.length; load(); };
if ($('optHide3d')) $('optHide3d').onchange = () => $('v3d').classList.toggle('covered', $('optHide3d').checked);
$('optColor').onchange = () => { viewer.o.faceColors = $('optColor').checked; viewer.setShape(pool[idx].s); render(); };
new ResizeObserver(() => { const w = $('views').clientWidth; if (w !== lastW) { lastW = w; if (pool.length) render(); } }).observe($('views'));

makePool();
load();
