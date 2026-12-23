/* 기술 실습실 · 회로판을 한 화면에 (아두이노 실습·라즈베리파이 실습이 함께 씀)
   화면 높이에 맞춰 회로판(브레드보드 + 보드) 크기를 정하고, 남는 너비는 코드 칸에 준다.
   부품 상자는 회로판 왼쪽(세로)과 위(가로) 가운데 회로판이 더 크게 나오는 쪽에 둔다.
   두 칸이 위아래로 쌓이는 좁은 화면(태블릿 세로)에서는 예전처럼 칸 너비에 맞춘다. */
const RATIO = 575 / 560;   // 회로판 그림의 세로 ÷ 가로

export function fitBoard(view, wrap, opt = {}) {
  const work = wrap.closest('.work'), panel = wrap.closest('.panel');
  const below = opt.below ?? 66;       // 회로판 아래에 보여야 할 것(고른 부품 막대)과 칸 아래 여백
  const minCode = opt.minCode ?? 340;  // 코드 칸은 이만큼은 남김
  const minW = opt.minW ?? 320;        // 회로판이 이보다 작아지면 알아보기 어려움
  const ed = work.querySelector('.editor'), tailEl = work.querySelector('.serial');
  let timer = 0;

  // 부품 상자를 위(top=true)나 왼쪽에 두고 회로판 너비를 정해 봄
  function attempt(top) {
    panel.classList.toggle('pal-top', top);
    work.style.gridTemplateColumns = '';
    const total = work.clientWidth - (parseFloat(getComputedStyle(work).columnGap) || 0);
    const side = panel.offsetWidth - wrap.offsetWidth + 2;   // 칸 안쪽 여백·테두리·부품 상자 + 회로판 테두리
    const maxW = Math.min(total * 0.58, total - minCode) - side;
    let w = 0;
    // 칸 너비가 바뀌면 부품 상자 줄 수가 바뀌어 회로판 위치가 달라질 수 있어 한 번 더 잰다
    for (let i = 0; i < 2; i++) {
      const y = wrap.getBoundingClientRect().top + scrollY;
      const h = Math.max(400, innerHeight - y - below);
      w = Math.floor(Math.max(minW, Math.min(maxW, h / RATIO)));
      work.style.gridTemplateColumns = `${w + side}px minmax(0, 1fr)`;
    }
    return w;
  }

  function layout() {
    work.style.gridTemplateColumns = ''; wrap.style.height = ''; wrap.style.maxHeight = '';
    panel.classList.remove('pal-top');
    if (ed) ed.style.height = '';
    if (getComputedStyle(work).gridTemplateColumns.trim().split(/\s+/).length < 2) { view.setBase(0); return; }
    const wSide = attempt(false), wTop = attempt(true);
    if (wSide >= wTop) attempt(false);
    // 실제로 생긴 회로판 칸 너비에 그림을 딱 맞춤(소수점 차이로 스크롤바가 생기지 않게)
    wrap.style.overflow = 'hidden';
    const cw = wrap.clientWidth;
    wrap.style.overflow = '';
    wrap.style.height = Math.ceil(cw * RATIO) + 2 + 'px';
    wrap.style.maxHeight = 'none';
    view.setBase(cw);
    // 코드 칸: 아래 셸(출력 창)까지 한 화면에 보이도록 높이를 맞춤
    if (ed && tailEl) {
      const r = ed.getBoundingClientRect(), tail = tailEl.getBoundingClientRect().bottom - r.bottom;
      ed.style.height = Math.round(Math.min(460, Math.max(220, innerHeight - (r.top + scrollY) - tail - 26))) + 'px';
    }
  }
  const again = () => { clearTimeout(timer); timer = setTimeout(layout, 60); };
  addEventListener('resize', again);
  if (window.ResizeObserver) {
    // 왼쪽 목록을 접거나 펴면 창 크기는 그대로인데 쓸 수 있는 너비가 바뀜
    let lastW = 0;
    const main = work.closest('.main') || document.body;
    new ResizeObserver(() => { if (main.clientWidth !== lastW) { lastW = main.clientWidth; again(); } }).observe(main);
    // 버튼·가변저항 조작 줄이 생기거나 없어지면 코드 칸 높이를 다시 맞춤
    const inp = work.querySelector('.inputs');
    if (inp) { let lastH = -1; new ResizeObserver(() => { if (inp.offsetHeight !== lastH) { lastH = inp.offsetHeight; again(); } }).observe(inp); }
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
  layout();
  return { layout };
}
