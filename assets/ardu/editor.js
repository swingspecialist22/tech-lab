/* 기술 실습실 · 아두이노 코드 칸 (줄 번호, Tab·Enter 들여쓰기, 오류 줄 표시) */
export function makeEditor({ code, gutter, err, onSave }) {
  let errLine = null, saveT = 0;
  code.setAttribute('wrap', 'off');
  function paint() {
    const n = code.value.split('\n').length;
    gutter.innerHTML = Array.from({ length: n }, (_, i) => i + 1 === errLine ? `<b>${i + 1}</b>` : i + 1).join('\n');
    gutter.scrollTop = code.scrollTop;
  }
  function save() { clearTimeout(saveT); onSave(code.value); }
  code.addEventListener('input', () => { paint(); clearTimeout(saveT); saveT = setTimeout(save, 500); });
  code.addEventListener('scroll', () => { gutter.scrollTop = code.scrollTop; });
  code.addEventListener('keydown', e => {
    if (e.isComposing) return;
    const ins = t => { if (!document.execCommand('insertText', false, t)) { code.setRangeText(t, code.selectionStart, code.selectionEnd, 'end'); code.dispatchEvent(new Event('input')); } };
    if (e.key === 'Tab') { e.preventDefault(); ins('  '); }
    else if (e.key === 'Enter') {
      const line = code.value.slice(0, code.selectionStart).split('\n').pop();
      e.preventDefault();
      ins('\n' + line.match(/^\s*/)[0] + (/\{\s*$/.test(line) ? '  ' : ''));
    }
  });
  function showErr(e) {
    if (!e) { err.hidden = true; errLine = null; paint(); return; }
    errLine = e.line || null;
    err.hidden = false;
    err.textContent = (errLine ? `${errLine}번째 줄: ` : '') + e.message;
    paint();
    if (errLine) code.scrollTop = Math.max(0, (errLine - 3) * parseFloat(getComputedStyle(code).lineHeight));
  }
  function set(text) { code.value = text; paint(); }
  return { showErr, paint, save, set, get value() { return code.value; } };
}
