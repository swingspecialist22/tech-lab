/* 기술 실습실 · 선생님 화면: 반 만들기, 수업 코드 보여 주기, 번호별 완수 현황 */
import { ACTS, UNITS } from './acts.js';
import { on, practice } from './send.js';

const $ = id => document.getElementById(id), body = $('body');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const home = new URL('../../index.html', import.meta.url);
const link = code => `${home.href.replace(/index\.html$/, '')}?c=${code}`;
let api = null, user = null, list = [], cur = null, kids = [], unit = UNITS[0], offList = null, offKids = null, sure = null;
try { cur = localStorage.getItem('tl-room') || null; const u = localStorage.getItem('tl-room-unit'); if (UNITS.includes(u)) unit = u; } catch (e) { /* 계속 */ }

if (!on) body.innerHTML = '<section class="panel tk-empty"><p>아직 기록을 저장할 곳이 연결되지 않았어요.</p></section>';
else import(practice ? './practice.js' : './fire.js').then(m => { api = m; api.onUser(u => { user = u; start(); }); }, () => { body.innerHTML = '<section class="panel tk-empty"><p>연결하지 못했어요. 인터넷을 확인하고 새로 고침해 보세요.</p></section>'; });

const denied = () => { body.innerHTML = '<section class="panel tk-empty"><p>기록을 불러오지 못했어요. 새로 고침해 보세요.</p></section>'; };
function start() {
  if (offList) offList(); if (offKids) offKids(); offList = offKids = null; list = []; kids = [];
  $('user').innerHTML = user ? `<span class="tk-me">${esc(user.name)}</span><button class="btn sm" id="out">로그아웃</button>` : '';
  if (!user) {
    body.innerHTML = `<section class="panel tk-empty"><p>${practice ? '연습용 화면이에요. 이 브라우저에만 저장돼요.' : '구글로 로그인하면 반을 만들 수 있어요. 학생은 수업 코드로 들어와요.'}</p><button class="btn primary" id="in">${practice ? '연습 시작하기' : '구글로 로그인'}</button><p class="bad" id="inBad" role="alert"></p></section>`;
    return;
  }
  body.innerHTML = `${practice ? '<p class="tk-prac">연습용이에요. 이 브라우저에만 저장되고 다른 기기와 이어지지 않아요.</p>' : ''}<div class="tk-rooms" id="rooms"></div><div id="room"></div>`;
  offList = api.watchClasses(l => { list = l.sort((a, b) => a.at - b.at); if (!list.some(c => c.code === cur)) cur = list.length ? list[list.length - 1].code : null; rooms(); pick(cur); }, denied);
}

/* ---------- 반 ---------- */
function rooms() {
  const el = $('rooms'); if (!el || el.querySelector('form')) return;
  el.innerHTML = list.map(c => `<button class="tk-room${c.code === cur ? ' on' : ''}" data-code="${esc(c.code)}">${esc(c.name)}</button>`).join('') + '<button class="tk-room add" id="add">+ 반 만들기</button>';
}
let shown = null;
function pick(code) {
  cur = code; try { localStorage.setItem('tl-room', code || ''); } catch (e) { /* 계속 */ }
  if (shown === code && offKids) return; shown = code; if (offKids) offKids(); offKids = null; kids = []; sure = null;
  const c = list.find(x => x.code === code), r = $('room');
  if (!c) { r.innerHTML = '<section class="panel tk-empty"><p>반을 만들면 학생에게 알려 줄 수업 코드가 나와요.</p></section>'; return; }
  r.innerHTML = `<section class="panel"><div class="tk-top"><div><small>수업 코드</small><b class="tk-code">${code.slice(0, 3)} ${code.slice(3)}</b></div><button class="btn primary" id="big">QR 띄우기</button><button class="btn" id="copy">주소 복사</button><span class="spacer"></span><span id="del"></span></div><div class="seg wrap" id="units"${UNITS.length < 2 ? ' hidden' : ''}></div><div class="tk-wrap" id="tab"></div><details class="why" id="names"><summary>미션 이름 보기</summary><div></div></details></section>`;
  delRoom(); table();
  offKids = api.watchStudents(code, l => { kids = l.filter(s => s.no >= 1 && s.no <= 99).map(s => ({ no: s.no, at: +s.at || 0, done: new Set(Array.isArray(s.done) ? s.done : []) })).sort((a, b) => a.no - b.no); table(); }, denied);
}
const delRoom = ask => { const d = $('del'); if (d) d.innerHTML = ask ? '이 반과 기록을 모두 지울까요? <button class="btn sm bad" id="delY">지우기</button> <button class="btn sm" id="delN">취소</button>' : '<button class="btn sm" id="delA">반 지우기</button>'; };

/* ---------- 현황표 ---------- */
const NUM = '①②③④⑤⑥⑦⑧⑨⑩';
function when(t) { if (!t) return ''; const d = new Date(t), n = new Date(), p = x => String(x).padStart(2, '0'); return d.toDateString() === n.toDateString() ? `${p(d.getHours())}:${p(d.getMinutes())}` : `${d.getMonth() + 1}월 ${d.getDate()}일`; }
function table() {
  const el = $('tab'); if (!el) return; const A = ACTS.filter(a => a.unit === unit);
  $('units').innerHTML = UNITS.map(u => `<button data-u="${esc(u)}"${u === unit ? ' class="on"' : ''}>${esc(u)}</button>`).join('');
  $('names').hidden = !kids.length; $('names').lastElementChild.innerHTML = A.map(a => `<p><b>${esc(a.name)}</b> ${a.mis.map((m, i) => `<span>${NUM[i]} ${esc(m[1])}</span>`).join(' ')}</p>`).join('');
  if (!kids.length) { el.innerHTML = '<p class="tk-none">아직 들어온 학생이 없어요. 학생이 코드와 번호를 넣으면 여기에 나타나요.</p>'; return; }
  const has = (s, a, m) => s.done.has(`${a.id}.${m[0]}`), full = (s, a) => a.mis.every(m => has(s, a, m));
  el.innerHTML = `<table class="tk"><thead><tr><th rowspan="2">번호</th>${A.map(a => `<th colspan="${a.mis.length}" class="a">${esc(a.name)}<small>완수 ${kids.filter(s => full(s, a)).length} / ${kids.length}명</small></th>`).join('')}<th rowspan="2">마지막 기록</th><th rowspan="2"></th></tr><tr>${A.map(a => a.mis.map((m, i) => `<th class="m${i ? '' : ' f'}" title="${esc(m[1])}">${NUM[i]}</th>`).join('')).join('')}</tr></thead><tbody>${kids.map(s => `<tr><th>${s.no}</th>${A.map(a => a.mis.map((m, i) => `<td class="${i ? '' : 'f'}${full(s, a) ? ' all' : ''}" title="${esc(m[1])}">${has(s, a, m) ? '<i class="y" aria-label="완수">✓</i>' : '<i aria-label="아직"></i>'}</td>`).join('')).join('')}<td class="t">${when(s.at)}</td><td class="x">${sure === s.no ? `<button class="btn sm bad" data-yes="${s.no}">지우기</button> <button class="btn sm" data-no>취소</button>` : `<button class="tk-x" data-del="${s.no}" aria-label="${s.no}번 기록 지우기" title="${s.no}번 기록 지우기">×</button>`}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- QR 띄우기 (교실 화면용) ---------- */
let qrLib = null;
const loadQr = () => qrLib || (qrLib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = ok; s.onerror = () => { qrLib = null; no(); }; document.head.append(s); }));
function qrSvg(text) { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`; return `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="들어가는 QR 코드" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#1d2433"/></svg>`; }
function big() {
  const c = list.find(x => x.code === cur); if (!c) return; const d = document.createElement('dialog'); d.className = 'tk-big';
  d.innerHTML = `<div class="q"><p>QR을 만드는 중…</p></div><div><h2>${esc(c.name)}</h2><small>수업 코드</small><b>${cur.slice(0, 3)} ${cur.slice(3)}</b><p>${esc(link(cur).replace(/^https?:\/\//, '').replace(/\?c=.*/, ''))}</p><button class="btn">닫기</button></div>`;
  document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.btn')) d.close(); }); d.showModal();
  const q = d.querySelector('.q'), url = link(cur);
  loadQr().then(() => { q.innerHTML = `${qrSvg(url)}<p>카메라로 찍고 번호만 넣으면 돼요</p>`; }, () => { q.innerHTML = '<p>QR을 만들지 못했어요.<br>학생 로그인에서 코드를 넣어도 돼요.</p>'; });
}

/* ---------- 누르기 ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || !api) return;
  if (b.id === 'in') { b.disabled = true; $('inBad').textContent = ''; try { await api.login(); } catch (x) { if ($('inBad')) $('inBad').textContent = /popup-closed|cancelled/.test(x.code || '') ? '' : x.code === 'auth/popup-blocked' ? '로그인 창이 막혔어요. 브라우저에서 팝업을 허용하고 다시 눌러 보세요.' : x.code === 'auth/unauthorized-domain' ? '이 주소가 Firebase의 승인된 도메인에 없어요.' : '로그인하지 못했어요. 다시 눌러 보세요.'; } finally { b.disabled = false; } }
  else if (b.id === 'out') api.logout();
  else if (b.id === 'add') { $('rooms').innerHTML = '<form class="row"><input name="n" maxlength="20" placeholder="반 이름 (예: 2학년 3반)" aria-label="반 이름"><button class="btn primary">만들기</button><button class="btn" type="button" id="addN">취소</button></form>'; $('rooms').querySelector('input').focus(); }
  else if (b.id === 'addN') { $('rooms').innerHTML = ''; rooms(); }
  else if (b.dataset.code) { pick(b.dataset.code); rooms(); }
  else if (b.dataset.u) { unit = b.dataset.u; try { localStorage.setItem('tl-room-unit', unit); } catch (x) { /* 계속 */ } table(); }
  else if (b.id === 'big') big();
  else if (b.id === 'copy') { try { await navigator.clipboard.writeText(link(cur)); b.textContent = '복사했어요'; } catch (x) { b.textContent = '복사하지 못했어요'; } setTimeout(() => { b.textContent = '주소 복사'; }, 1600); }
  else if (b.id === 'delA') delRoom(true); else if (b.id === 'delN') delRoom();
  else if (b.id === 'delY') { b.disabled = true; try { await api.removeClass(cur); } catch (x) { delRoom(); } }
  else if (b.dataset.del) { sure = +b.dataset.del; table(); } else if ('no' in b.dataset) { sure = null; table(); }
  else if (b.dataset.yes) { sure = null; try { await api.removeStudent(cur, +b.dataset.yes); } catch (x) { /* 표는 저장된 대로 */ } table(); }
});
document.addEventListener('submit', async e => {
  if (!e.target.closest('#rooms')) return; e.preventDefault(); const i = e.target.n, name = i.value.trim(); if (!name) { i.focus(); return; }
  const go = e.target.querySelector('.primary'); go.disabled = true;
  try {
    for (let k = 0; k < 8; k++) { const r = crypto.getRandomValues(new Uint32Array(1))[0], code = String(100000 + r % 900000); if (await api.makeClass(name, code)) { cur = code; break; } }
    $('rooms').innerHTML = ''; rooms(); pick(list.some(c => c.code === cur) ? cur : shown);
  } catch (x) { go.disabled = false; if (x.code === 'permission-denied') denied(x); }
});
