/* 기술 실습실 · 수업 참여와 완수 기록 (학생)
   - 들어온 상태(tl-class)는 이 탭에서만 기억한다. 함께 쓰는 태블릿에서 다음 반 학생에게 이어지지 않게.
   - 들어와 있는 동안 실습은 box()에 번호별로 따로 저장한다. 앞 사람 풀이는 안 보이고, 같은 번호로 다시 들어오면 이어진다.
   - 완수한 목록(tl-done)은 이 기기에 두고, 통신이 끊기면 다음에 다시 보낸다. */
import { ACTS, UNITS, known } from './acts.js';
import { on, practice, getClass, push } from './send.js';

const read = (s, k, d) => { try { const v = s.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const write = (s, k, v) => { try { s.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } };
const root = new URL('../../', import.meta.url), KEEP = 60, SEATS = 30;
let me = on ? read(sessionStorage, 'tl-class', null) : null; // { code, no, name }

/* ---------- 실습 페이지에서 쓰는 것 ---------- */
export const joined = () => !!me;
const mineAt = (w, k) => `tl-w:${w}:${k}`;
const mineBox = { getItem: k => localStorage.getItem(mineAt(who(), k)), setItem: (k, v) => localStorage.setItem(mineAt(who(), k), v) };
export const box = () => (me ? mineBox : localStorage);
function seat(w) { // 최근에 들어온 번호 것만 남기고 오래된 풀이는 지운다
  const l = [w, ...read(localStorage, 'tl-seat', []).filter(x => x !== w)].slice(0, SEATS); write(localStorage, 'tl-seat', l);
  try { Object.keys(localStorage).forEach(k => { const m = /^tl-w:([\d-]+):/.exec(k); if (m && !l.includes(m[1])) localStorage.removeItem(k); }); } catch (e) { /* 계속 */ }
}
export function solvedOf(act) { // 이 학생이 완수한 미션 { 미션: 1 }
  const o = {}; mine().d.forEach(id => { const [a, m] = id.split('.'); if (a === act) o[m] = 1; }); return o;
}
export function done(act, mis) {
  const id = act + '.' + mis; if (!me || !known(id)) return;
  const e = mine(); if (!e.d.includes(id)) e.d.push(id); keep(e); wait = 4000; flush();
}

/* ---------- 이 기기에 남기는 목록: { '코드-번호': { d: 완수, s: 보낸 것, t: 시각 } } ---------- */
const who = () => `${me.code}-${me.no}`;
const mine = () => (me && read(localStorage, 'tl-done', {})[who()]) || { d: [], s: [], t: 0 };
function keep(e, k = who()) {
  const all = read(localStorage, 'tl-done', {}); e.t = Date.now(); all[k] = e;
  Object.keys(all).sort((a, b) => all[b].t - all[a].t).slice(KEEP).forEach(x => delete all[x]); write(localStorage, 'tl-done', all);
}
let sending = false, again = false, timer = 0, wait = 4000, state = 'ok';
async function flush() {
  if (!on) return; if (sending) { again = true; return; }
  sending = true; clearTimeout(timer); let net = false, sent = false;
  for (const [k, e] of Object.entries(read(localStorage, 'tl-done', {}))) {
    const left = e.d.filter(x => !e.s.includes(x)); if (!left.length) continue;
    const [code, no] = k.split('-'), r = await push(code, +no, left), here = me && k === who();
    if (r === 'ok') { const now = read(localStorage, 'tl-done', {})[k] || e; now.s = [...new Set([...now.s, ...left])]; keep(now, k); if (here) { state = 'ok'; sent = true; } }
    else { if (r === 'net') net = true; if (here) state = r; else if (r === 'no') { e.s = e.d; keep(e, k); } } // 없어진 반의 옛 기록은 그만 보낸다
  }
  sending = false; chip(); if (sent) flash('기록했어요 ✓');
  if (again) { again = false; return flush(); }
  if (net) { timer = setTimeout(flush, wait); wait = Math.min(wait * 2, 60000); } else wait = 4000;
}
addEventListener('online', () => flush());

/* ---------- 위쪽 단추와 창 ---------- */
const at = u => new URL(u, root).pathname.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, ''), here = location.pathname.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '');
const act = ACTS.find(a => at(a.href) === here), show = on && (here === at('index.html') || !!act);
let btn = null, dlg = null, ft = 0;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function chip() {
  if (!btn || btn.dataset.flash) return;
  btn.className = 'tk-chip' + (me ? ' in ' + state : '');
  btn.innerHTML = !me ? '학생 로그인' : `<span>${esc(me.name)}</span> <b>${me.no}번${state === 'net' ? ' · 아직 못 보냄' : state === 'no' ? ' · 기록 안 됨' : ''}</b>`; // 자리가 좁으면 반 이름만 줄인다
}
function flash(t) { if (!btn) return; clearTimeout(ft); btn.dataset.flash = '1'; btn.className = 'tk-chip in ok hit'; btn.textContent = t; ft = setTimeout(() => { delete btn.dataset.flash; chip(); }, 2600); }
function enter(who2) { // 새로 읽으면 그 번호의 풀이로 시작한다
  try { sessionStorage.clear(); } catch (e) { /* 계속 */ }
  if (who2) { seat(`${who2.code}-${who2.no}`); write(sessionStorage, 'tl-class', who2); write(sessionStorage, 'tl-hello', 1); }
  location.reload();
}
function open(code = '') {
  if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'tk-dlg'; document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-x]')) dlg.close(); }); }
  if (me && !code) {
    const d = mine().d, k = act ? d.filter(x => x.startsWith(act.id + '.')).length : 0;
    dlg.innerHTML = `<h2>${esc(me.name)} ${me.no}번</h2><p>${act ? `이 활동 ${act.mis.length}개 중 ${k}개 완수 · ` : ''}지금까지 모두 ${d.length}개</p>${state === 'no' ? '<p class="bad">선생님이 이 반을 닫았어요. 수업 코드를 다시 확인하세요.</p>' : state === 'net' ? '<p class="bad">인터넷이 끊겼어요. 이어지면 저절로 보내요.</p>' : ''}<div class="row"><button class="btn" data-out>나가기</button><span class="spacer"></span><button class="btn primary" data-x>계속하기</button></div>`;
    dlg.querySelector('[data-out]').onclick = () => enter(null);
  } else {
    dlg.innerHTML = `<form><h2>학생 로그인${practice ? ' (연습용)' : ''}</h2><label>수업 코드<input name="code" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="숫자 6자리" value="${esc(code)}"></label><label>내 번호<input name="no" inputmode="numeric" autocomplete="off" maxlength="2" placeholder="예: 7"></label><p class="bad" role="alert"></p><p class="note">번호와 완수한 미션만 선생님께 보여요. ${act ? '먼저 들어간 뒤 시작하세요. 지금 하던 것은 이어지지 않아요.' : `${UNITS.join(', ')} 단원이 기록돼요.`}</p><div class="row"><button class="btn" type="button" data-x>닫기</button><span class="spacer"></span><button class="btn primary">들어가기</button></div></form>`;
    const f = dlg.querySelector('form'), bad = f.querySelector('.bad'), go = f.querySelector('.primary');
    f.addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); bad.textContent = ''; });
    f.onsubmit = async e => {
      e.preventDefault(); const c = f.code.value, no = +f.no.value;
      if (c.length !== 6) { bad.textContent = '수업 코드는 숫자 6자리예요.'; f.code.focus(); return; }
      if (!(no >= 1 && no <= 99)) { bad.textContent = '내 번호를 넣으세요.'; f.no.focus(); return; }
      go.disabled = true; bad.textContent = '';
      try {
        const k = await getClass(c); if (!k) { bad.textContent = '없는 수업 코드예요. 숫자를 다시 확인하세요.'; f.code.focus(); return; }
        const r = await push(c, no, ['in']); if (r !== 'ok') throw new Error(r);
        const old = read(localStorage, 'tl-done', {})[`${c}-${no}`]; if (old) { old.s = []; keep(old, `${c}-${no}`); } // 이 기기에 남은 완수도 다시 보낸다
        enter({ code: c, no, name: k.name });
      } catch (x) { bad.textContent = '연결하지 못했어요. 인터넷을 확인하고 다시 눌러 보세요.'; } finally { go.disabled = false; }
    };
  }
  dlg.showModal(); const first = [...dlg.querySelectorAll('input')].find(i => !i.value); if (first) first.focus();
}

if (on) {
  const bar = document.querySelector('.topline');
  if (show && bar) {
    btn = document.createElement('button'); btn.type = 'button'; btn.addEventListener('click', () => open()); bar.append(btn); chip();
    if (me && read(sessionStorage, 'tl-hello', 0)) { sessionStorage.removeItem('tl-hello'); flash(`${me.no}번으로 들어왔어요`); }
    const q = new URLSearchParams(location.search), c = (q.get('c') || '').replace(/\D/g, '').slice(0, 6);
    if (q.has('c')) { q.delete('c'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash); if (c) open(c); }
  }
  if (bar && at('teacher.html') !== here) { const a = document.createElement('a'); a.className = 'tk-chip teach'; a.href = new URL('teacher.html', root).href; a.textContent = '선생님 로그인'; bar.append(a); }
  flush();
}
