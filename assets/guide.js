/* 기술 실습실 · 안내 창: 왼쪽 '했어요', 오른쪽 '이제 해 봐요'를 그림과 함께 보여 준다.
   guide({ did: { tag, t, p, art }, next: { tag, t, p, art }, btn }, 닫은 뒤 할 일). 그림 art는 svg나 img 글자 */
let box = null, after = null;
export const guiding = () => !!(box && box.open);
const part = (cls, o, tag) => `<section class="${cls}"><em>${o.tag || tag}</em>${o.art ? `<div class="g-art">${o.art}</div>` : ''}<h2>${o.t}</h2>${o.p ? `<p>${o.p}</p>` : ''}</section>`;
export function guide(o, done) {
  if (!box) {
    box = document.createElement('dialog'); box.className = 'guide'; document.body.append(box);
    box.addEventListener('click', e => { if (e.target.closest('button')) box.close(); });
    box.addEventListener('close', () => { if (box.open) return; const f = after; after = null; if (f) f(); }); // 닫자마자 다음 창이 열렸으면 그대로 둔다
  }
  if (box.open) { after = null; box.close(); }
  after = done || null; box.setAttribute('aria-label', o.next.t);
  box.innerHTML = `<div class="g-two">${part('g-did', o.did, '✓ 했어요')}<i aria-hidden="true"></i>${part('g-next', o.next, '이제 해 봐요')}</div><button class="btn primary">${o.btn || '해 볼게요 ▶'}</button>`;
  box.showModal(); box.querySelector('button').focus({ preventScroll: true });
}
/* 다른 창(학생 로그인 등)이 떠 있으면 닫힌 다음에 연다. ok(): 그때도 보여 줘야 하는지 */
export function guideWhenFree(o, ok, done) { const go = () => { if (!ok()) return; if (document.querySelector('dialog[open]')) setTimeout(go, 400); else guide(o(), done); }; setTimeout(go, 350); }
