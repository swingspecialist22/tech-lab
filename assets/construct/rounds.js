/* 기술 실습실 · 세 판짜리 게임 화면 틀 (자율주행 택시 회사가 씀)
   page.js 위에 얹는다: 판마다 별 하나, 등급, 안내 창, 오른쪽 칸, 끌기·누르기, 다시 보기.
   게임 파일이 내보내는 것: NAMES, fresh(판, 기억), tick(s, dt, api), view(s, 하는 중) → { ctl, run, off }, chip(s), act{}, run(s, api), draw(g, s, T)
   선택: swipe(s) 끌기를 쓰는지, down/move/up, again(s) 다시 볼 장면이 있는지, replay(s), key(s, 자판)
   o: { prefix, missions, games, ranks, tall, talk, msg }  msg[미션]: 알림 자리 'up' 또는 'low'. 판마다 다르면 배열 */
import { $, clamp, makePage } from './page.js';
import { guide, guiding, guideWhenFree } from '../guide.js';
import { W, H, begin, tiny } from '../mat/art.js';

const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
/* 안내 창에 넣을 그림: 700×504 그림에서 (cx, cy)를 가운데로 zoom배 */
export function pic(f, zoom = .84, cx = 350, cy = 252) { const c = document.createElement('canvas'); c.width = 600; c.height = 380; const g = c.getContext('2d'); begin(g, 600, 380); g.setTransform(zoom, 0, 0, zoom, 300 - cx * zoom, 190 - cy * zoom); tiny(16, () => f(g)); return `<img src="${c.toDataURL('image/jpeg', .86)}" alt="">`; }
const talk = ([a, b]) => ({ did: { ...a, art: a.a() }, next: { ...b, art: b.a() } });

export function makeRounds(o) {
  const ctl = $('ctl'), run = $('run'), phase = $('phase'), re = $('replay'), seen = {}, total = o.missions.length * 3;
  let S = null, T = 0, G = null, store = null, html = '', grab = null;
  const page = makePage({ prefix: o.prefix, missions: o.missions, aspect: .72, single: w => (w > 480 ? clamp((innerHeight - (S ? o.tall[S.k] : 620)) / w, .44, .72) : .78), enter: open, reset: k => { seen[k] = 0; open(k); }, draw });
  store = page.store; const { say, solve, cv } = page;
  const api = { say, tip: m => say('💡 ' + m), view, finish };

  /* ---------- 열기와 마치기 ---------- */
  function open(k) {
    G = o.games[k]; S = { k, star: [], mem: {} }; round(0);
    if (!seen[k]) guideWhenFree(() => talk(o.talk[k][0]), () => S && S.k === k && !S.i && !seen[k] && (seen[k] = 1));
  }
  function round(i) { S = { k: S.k, star: S.star, mem: S.mem, i, stage: 'edit', g: G.fresh(i, S.mem) }; grab = null; say(''); look(); rank(); view(); }
  function look() { cv.classList.toggle('swipe', !!(G.swipe && G.swipe(S.g))); for (const c of ['up', 'low']) $('work').classList.toggle(c, [].concat((o.msg || {})[S.k])[Array.isArray((o.msg || {})[S.k]) ? S.i : 0] === c); }
  function finish(star, msg, all, mine) {
    S.stage = 'ok'; S.star[S.i] = !!star; grab = null;
    if (S.i < 2) say(`${msg} ${star ? '⭐ 별을 받았어요!' : ''}`, 'ok');
    else { const n = Math.max(1, S.star.filter(Boolean).length); S.last = true; solve(`${all} 🎉 ${stars(n)}`, mine); const s = store.get('star', {}); if (n > (s[S.k] || 0)) { s[S.k] = n; store.set('star', s); } rank(true); }
    view();
  }
  function rank(pop) {
    const s = store.get('star', {}), all = o.missions.reduce((t, m) => t + (s[m.key] || 0), 0), r = o.ranks.filter(([n]) => all >= n).pop(), up = o.ranks.find(([n]) => n > all), el = $('rank');
    el.innerHTML = `<b>${r[1]}</b><span class="st">${stars(s[S.k] || 0)}</span><small>별 ${all}/${total}${up ? ` · 승급까지 ${up[0] - all}개` : ''}</small>`;
    el.classList.remove('pop'); if (pop) { void el.offsetWidth; el.classList.add('pop'); }
  }
  $('ask').addEventListener('click', () => S && guide(talk(o.talk[S.k][S.i])));

  /* ---------- 오른쪽 칸 ---------- */
  function view() {
    if (!S || !S.g) return; const edit = S.stage === 'edit', v = G.view(S.g, edit), ok = !edit;
    const h = `<div class="ct-town">${G.NAMES.map((n, i) => `<span class="${i === S.i ? 'on' : ''}">${S.star[i] != null ? (S.star[i] ? '⭐' : '✓') : ''} ${n}</span>`).join('')}</div>` + v.ctl + (ok && !S.last && !S.star[S.i] ? '<div class="ct-btns"><button class="btn sm" data-do="again">⭐ 별 받으러 다시 하기</button></div>' : '');
    if (h !== html) { html = h; ctl.innerHTML = h; } ctl.classList.toggle('done', !!(ok && S.last));
    const text = ok ? (S.last ? '↻ 다시 하기' : '다음 판 ▶') : v.run; run.hidden = !text; run.textContent = text || ''; run.disabled = !ok && !!v.off; chip(); page.later();
  }
  function chip() { const c = S.stage === 'ok' ? '완료' : G.chip(S.g); if (phase.textContent !== c) phase.textContent = c; if (re) { const no = !(G.again && G.again(S.g)); if (re.hidden !== no) re.hidden = no; } }
  ctl.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const [f, x] = b.dataset.do.split(' '); if (f === 'again') return round(S.i); G.act[f](S.g, x, api); view(); });
  run.addEventListener('click', () => { if (S.stage === 'ok') { if (S.last) return open(S.k); round(S.i + 1); return guide(talk(o.talk[S.k][S.i])); } say(''); G.run(S.g, api); view(); });
  if (re) re.addEventListener('click', () => { say(''); G.replay(S.g); chip(); });

  /* ---------- 판에서 끌고 누르기 ---------- */
  const spot = e => { const b = cv.getBoundingClientRect(), k = Math.min(b.width / W, b.height / H); return [(e.clientX - b.left - (b.width - W * k) / 2) / k, (e.clientY - b.top - (b.height - H * k) / 2) / k]; };
  cv.addEventListener('pointerdown', e => { if (!S || guiding() || S.stage !== 'edit' || !G.down) return; const p = spot(e); if (G.swipe && G.swipe(S.g)) { e.preventDefault(); cv.setPointerCapture(e.pointerId); grab = p; } G.down(S.g, ...p, api); view(); });
  cv.addEventListener('pointermove', e => { if (!grab || !S || guiding() || S.stage !== 'edit') return; const p = spot(e); G.move(S.g, ...p, p[0] - grab[0], p[1] - grab[1], api); grab = p; });
  ['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, () => { if (!grab) return; grab = null; if (S && S.g && G.up) { G.up(S.g, api); view(); } }));
  addEventListener('keydown', e => { if (!S || !G.key || guiding() || S.stage !== 'edit' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (G.key(S.g, e.key, api)) { e.preventDefault(); view(); } });

  function draw(dt) { if (!S || !S.g || !cv.width) return; const d = guiding() ? 0 : dt; T += d; if (d) G.tick(S.g, d, api); chip(); const g = cv.getContext('2d'); begin(g, cv.width, cv.height); G.draw(g, S.g, T); }
  page.start();
  return { get S() { return S; }, page };
}
