/* 기술 실습실 · QR 만들기와 화면 주소 나누기 (위쪽 줄과 선생님 화면이 함께 씀) */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* 화면에 보여 줄 주소: 한글 도메인은 한글로 (복사와 QR에는 어디서나 열리는 원래 꼴을 씀) */
export const nice = url => decodeURI(url).replace(/^https?:\/\//, '').replace('xn--ok0b319a2qa.kr', '기술실.kr').replace(/\/$/, '');
let qrLib = null;
export const loadQr = () => qrLib || (qrLib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = ok; s.onerror = () => { qrLib = null; no(); }; document.head.append(s); }));
export function qrSvg(text) { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`; return `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="들어가는 QR 코드" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#1d2433"/></svg>`; }
export function share(name, url) {
  const d = document.createElement('dialog'); d.className = 'tk-dlg share-dlg';
  d.innerHTML = `<h2>${esc(name)}</h2><div class="q"><p>QR을 만드는 중…</p></div><p class="note">${esc(nice(url))}</p><div class="row"><button class="btn" data-x>닫기</button><span class="spacer"></span><button class="btn primary" data-copy>주소 복사</button></div>`;
  document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); });
  const c = d.querySelector('[data-copy]'), q = d.querySelector('.q');
  c.onclick = () => navigator.clipboard.writeText(url).then(() => { c.textContent = '복사했어요 ✓'; }, () => { c.textContent = '복사하지 못했어요'; });
  d.showModal(); loadQr().then(() => { q.innerHTML = qrSvg(url); }, () => { q.innerHTML = '<p>QR을 만들지 못했어요. 주소를 복사해 쓰세요.</p>'; });
}
