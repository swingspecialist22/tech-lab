/* 기술 실습실 · 건설 단원 공통 틀 (건물 짓는 순서, 산 넘어 도로 내기)
   미션 단추, 알림, 배운 내용 카드(완수한 순간에만 나타남), 한 화면에 맞추기, 캔버스 크기.
   미션을 푸는 중간 상태는 저장하지 않는다(새로 열면 답이 남아 있지 않게). 저장: m(보던 미션), solved(✓) */
import * as track from '../track/track.js';
export const $ = id => document.getElementById(id);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const FONT = 'Pretendard, "Malgun Gothic", sans-serif';

export function makeStore(prefix) {
  return {
    get(k, d) { try { const v = track.box().getItem(prefix + '-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { track.box().setItem(prefix + '-' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } }
  };
}

/* o: { prefix, missions: [{ key, name, text, learn: [글], flex }], enter(key), reset(key), draw(dt), H/W 비율 aspect, minH }
   single(폭): 한 줄로 쌓일 때의 비율(선택). after(): 자리를 맞춘 뒤 부르는 일(선택). flex 미션: 캔버스 높이를 남는 자리에 맞춘다(아래에 표가 함께 있을 때) */
export function makePage(o) {
  const store = makeStore(o.prefix), solved = track.joined() ? track.solvedOf(o.prefix) : store.get('solved', {}), learned = {};
  const cv = $('field'), work = $('work'), left = work.children[0], side = work.children[1];
  let mi = store.get('m', 0); if (!(mi >= 0 && mi < o.missions.length)) mi = 0;
  const M = () => o.missions[mi], key = () => M().key;

  function say(html, cls = '') { const g = $('goal'); g.innerHTML = html; g.className = 'goal-msg' + (html ? '' : ' off') + (cls ? ' ' + cls : ''); }
  $('goal').addEventListener('click', () => say(''));

  function card(pop) {
    const c = $('learn'), mine = learned[key()], L = M().learn;
    c.hidden = !mine || !L;
    c.innerHTML = c.hidden ? '' : `<h2>배운 내용</h2><p class="mine"></p><ul>${L.map(t => `<li>${t}</li>`).join('')}</ul>`;
    if (!c.hidden) c.querySelector('.mine').textContent = '내 실험: ' + mine;
    c.classList.remove('pop'); if (pop && !c.hidden) { void c.offsetWidth; c.classList.add('pop'); }
    fitRec();
  }
  function solve(html, mine) {
    if (!solved[key()]) { solved[key()] = 1; if (!track.joined()) store.set('solved', solved); tabs(); }
    track.done(o.prefix, key()); // 수업에 들어와 있으면 선생님께 기록
    learned[key()] = mine;
    say(html + '<br><span class="sub at-side">배운 내용을 오른쪽에서 확인하세요.</span><span class="sub at-below">배운 내용을 아래에서 확인하세요.</span>', 'ok');
    card(true);
  }

  function tabs() { $('mis').innerHTML = o.missions.map((m, i) => `<button data-i="${i}"${i === mi ? ' class="on"' : ''}>${m.name}${solved[m.key] ? ' ✓' : ''}</button>`).join(''); }
  $('mis').addEventListener('click', e => { const b = e.target.closest('button'); if (b && +b.dataset.i !== mi) go(+b.dataset.i); });
  function go(i) { mi = i; store.set('m', i); $('mission').textContent = M().text; say(''); tabs(); o.enter(key()); card(); later(); }
  $('reset').addEventListener('click', () => { delete learned[key()]; say(''); o.reset(key()); card(); later(); });

  /* ---------- 한 화면에 맞추기 ---------- */
  const two = () => getComputedStyle(work).gridTemplateColumns.trim().split(/\s+/).length > 1;
  function fit() {
    work.style.gridTemplateColumns = ''; $('recWrap').style.maxHeight = '';
    const A = o.aspect, flex = M().flex;
    if (!two()) { cv.style.height = Math.round(cv.clientWidth * (o.single ? o.single(cv.clientWidth) : flex ? Math.min(A, .5) : A)) + 'px'; size(); if (o.after) o.after(); return; }
    const gap = parseFloat(getComputedStyle(work).columnGap) || 0, total = work.clientWidth - gap;
    const maxW = total - Math.min(430, Math.max(345, total * .42));
    for (let i = 0; i < 2; i++) {
      const c = cv.getBoundingClientRect(), p = left.getBoundingClientRect(), pad = p.width - c.width;
      const h = Math.max(flex ? 150 : 240, innerHeight - (c.top + scrollY) - (p.bottom - c.bottom) - 18);
      const w = Math.floor(Math.max(380, Math.min(total * .66, maxW, flex ? 1e4 : h / A)));
      work.style.gridTemplateColumns = `${w + pad}px minmax(0, 1fr)`;
      cv.style.height = Math.round(Math.min(h, w * A)) + 'px';
    }
    size(); fitRec();
  }
  function fitRec() { // 배운 내용 카드까지 들어오게, 넘치면 기록표 안에서만 스크롤
    const r = $('recWrap'); r.style.maxHeight = '';
    if (o.after) o.after();
    if (r.hidden || !two() || !r.querySelector('tr')) return;
    const over = side.getBoundingClientRect().bottom + scrollY - (innerHeight - 18);
    if (over > 0) { const h = r.querySelector('tr').offsetHeight; r.style.maxHeight = Math.max(3, Math.floor((r.clientHeight - over) / h)) * h + 'px'; }
  }
  let ft = 0; function later() { clearTimeout(ft); ft = setTimeout(fit, 30); }
  addEventListener('resize', later);
  let lw = 0; const main = document.querySelector('.main');
  new ResizeObserver(() => { if (main.clientWidth !== lw) { lw = main.clientWidth; later(); } }).observe(main);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);

  /* ---------- 캔버스와 움직임 ---------- */
  function size() { const d = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } }
  new ResizeObserver(size).observe(cv);
  let last = performance.now();
  function frame(now) { const dt = clamp((now - last) / 1000, 0, .05); last = now; o.draw(dt); requestAnimationFrame(frame); }

  return {
    store, say, solve, key, later, fitRec, cv,
    learned: () => !!learned[key()],
    records(html) { $('rec').innerHTML = html; $('recWrap').hidden = !html; fitRec(); },
    start() { go(mi); fit(); requestAnimationFrame(frame); }
  };
}
/* 물음 단추: 맞으면 right(), 틀리면 wrong(값) */
export function ask(html, list, right, wrong) {
  const a = $('ans'); a.innerHTML = html ? `<span class="ans-l">${html}</span>` + list.map(([v, t]) => `<button class="btn sm" data-a="${v}">${t}</button>`).join('') : '';
  a.onclick = html ? e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === String(right.v)) { ask(''); right.go(); } else { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); wrong(b.dataset.a); } } : null;
}
