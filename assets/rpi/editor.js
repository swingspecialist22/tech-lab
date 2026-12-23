/* 기술 실습실 · 파이썬 코드 칸 (줄 번호, 들여쓰기 4칸, 오류 줄 표시) */
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

export function pyEditor(code, gut, errEl, save) {
  let errLine = null, saveT = 0;
  code.setAttribute('wrap', 'off');
  function gutter() {
    const n = code.value.split('\n').length;
    gut.innerHTML = Array.from({ length: n }, (_, i) => (i + 1 === errLine ? `<b>${i + 1}</b>` : i + 1)).join('\n');
    gut.scrollTop = code.scrollTop;
  }
  const flush = () => { clearTimeout(saveT); save(code.value); };
  code.addEventListener('input', () => { gutter(); clearTimeout(saveT); saveT = setTimeout(flush, 500); });
  code.addEventListener('scroll', () => { gut.scrollTop = code.scrollTop; });
  // Tab은 빈칸 4칸, 엔터는 윗줄 들여쓰기를 따라가고 :로 끝나면 4칸 더, 빈칸만 있는 줄의 백스페이스는 4칸씩
  code.addEventListener('keydown', e => {
    if (e.isComposing) return;
    const ins = t => { if (!document.execCommand('insertText', false, t)) { code.setRangeText(t, code.selectionStart, code.selectionEnd, 'end'); code.dispatchEvent(new Event('input')); } };
    const a = code.selectionStart, b = code.selectionEnd, before = code.value.slice(0, a), line = before.split('\n').pop();
    if (e.key === 'Tab' && !e.shiftKey && a === b) { e.preventDefault(); ins(' '.repeat(4 - (line.length % 4))); }
    else if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault();
      const ls = before.lastIndexOf('\n') + 1, n = (code.value.slice(ls).match(/^ {1,4}/) || [''])[0].length;
      if (n) { code.setSelectionRange(ls, ls + n); ins(''); code.setSelectionRange(Math.max(ls, a - n), Math.max(ls, a - n)); }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const ind = line.match(/^\s*/)[0], open = /:\s*(#.*)?$/.test(line);
      ins('\n' + ind + (open ? '    ' : ''));
    } else if (e.key === 'Backspace' && a === b && line.length && /^ +$/.test(line)) {
      e.preventDefault();
      const n = line.length % 4 || 4;
      code.setSelectionRange(a - n, a); ins('');
    }
  });
  function showErr(e) {
    if (!e) { errEl.hidden = true; errLine = null; gutter(); return; }
    errLine = e.line || null;
    errEl.hidden = false;
    errEl.innerHTML = `<span class="etype">${esc(e.type || 'Error')}</span>${errLine ? ` ${errLine}번째 줄` : ''}<br>${esc(e.message)}`;
    gutter();
    if (errLine) code.scrollTop = Math.max(0, (errLine - 3) * parseFloat(getComputedStyle(code).lineHeight));
  }
  return { gutter, showErr, flush };
}
