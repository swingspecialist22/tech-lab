/* 기술 실습실 · 라즈베리파이 살펴보기 (부품 알아보기, 부품 찾기, 누가 할 일?) */
const $ = id => document.getElementById(id);
// 받침이 있으면 '이에요', 없으면 '예요' (끝의 괄호 설명은 빼고 봄)
const iyeyo = w => { const c = w.replace(/\s*\([^)]*\)$/, '').slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '이에요' : '예요'; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('rpi-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('rpi-' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } }
};
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- 부품 ---------- */
const PARTS = {
  cpu: { name: 'CPU (중앙 처리 장치)', text: '라즈베리파이의 두뇌예요. 프로그램을 읽고 계산해요. 아두이노 칩보다 훨씬 빨라서 영상을 보거나 AI를 돌릴 수 있어요.', ardu: '아두이노에도 칩이 있지만, 프로그램 하나만 천천히 돌려요.' },
  ram: { name: '메모리 (RAM)', text: '지금 하는 일을 잠깐 올려 두는 책상이에요. 넓을수록 여러 프로그램을 한꺼번에 돌려요. 전원을 끄면 지워져요.', ardu: '아두이노 우노의 메모리는 2KB로, 라즈베리파이(몇 GB)의 백만분의 일쯤이에요.' },
  sd: { name: 'microSD 카드 자리 (뒷면)', text: '운영체제와 프로그램, 사진을 담아 두는 저장 장치예요. 컴퓨터의 하드 디스크와 같아요. 카드가 없으면 켜지지 않아요.', ardu: '아두이노는 코드를 칩 안에 바로 저장해서 카드가 필요 없어요.' },
  usb: { name: 'USB 포트', text: '키보드, 마우스, USB 메모리, 웹캠을 꽂아요. 파란 포트가 더 빠른 USB 3.0이에요.', ardu: '아두이노의 USB 단자는 컴퓨터와 이어 코드를 올리는 데 써요.' },
  lan: { name: '유선 인터넷 (이더넷)', text: '랜선을 꽂아 인터넷에 이어요. 무선보다 빠르고 끊기지 않아요.', ardu: '아두이노 우노에는 없어요.' },
  wifi: { name: '와이파이·블루투스', text: '선 없이 인터넷과 블루투스 기기(스피커, 키보드)에 이어요. 금속 덮개 안에 들어 있어요.', ardu: '아두이노 우노에는 없어서 모듈을 따로 달아야 해요.' },
  hdmi: { name: 'HDMI 포트 (모니터)', text: '모니터나 TV를 이어요. 작은 마이크로 HDMI가 두 개라 모니터 두 대까지 쓸 수 있어요.', ardu: '아두이노는 모니터에 화면을 띄우지 못해요.' },
  power: { name: '전원 (USB-C)', text: '5V 전원을 넣어요. 스위치가 없어서 꽂으면 바로 켜져요. 힘이 넉넉한 어댑터(3A)를 써야 해요.', ardu: '아두이노는 전기를 훨씬 적게 써서 건전지로도 오래 켜 둘 수 있어요.' },
  gpio: { name: 'GPIO 핀 40개', text: 'LED, 버튼, 센서를 잇는 핀이에요. 파이썬 코드로 핀을 켜고 끄고 읽어요. 3.3V로 움직여서 5V를 이으면 망가져요.', ardu: '아두이노 핀과 같은 일을 해요. 아두이노는 5V이고 아날로그 입력(A0~A5)이 있지만, 라즈베리파이는 아날로그 입력이 없어요.' },
  csi: { name: '카메라 단자', text: '카메라 모듈을 납작한 띠 케이블로 이어요. 사진을 찍고 AI로 알아보는 데 써요.', ardu: '아두이노 우노로는 카메라 영상을 다루기 어려워요.' },
  dsi: { name: '디스플레이 단자', text: '라즈베리파이용 작은 터치 화면을 이어요.', ardu: '' },
  audio: { name: '소리 단자', text: '이어폰이나 스피커를 꽂아요. 새 모델에는 없기도 해요.', ardu: '' }
};
const KEYS = Object.keys(PARTS);

/* ---------- 보드 그림 (85×56mm를 10배) ---------- */
function boardSVG() {
  const g = (k, inner) => `<g class="pp" data-k="${k}">${inner}</g>`;
  let s = '';
  s += '<rect x="0" y="0" width="850" height="560" rx="30" fill="#1f8a4c"/>';
  s += '<path d="M14 14h822v532H14z" fill="none" stroke="#2ea562" stroke-width="2" rx="20"/>';
  [[35, 35], [615, 35], [35, 525], [615, 525]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="17" fill="#c9a227"/><circle cx="${x}" cy="${y}" r="11" fill="#f4f6f9"/>`; });
  // 회로 무늬
  s += '<g stroke="#2b9d5a" stroke-width="3" fill="none" opacity=".8"><path d="M200 250H270M410 250H450M570 250H690M340 330V420M120 300H200V250M520 300V420M620 140V200"/></g>';
  // microSD (뒷면, 점선)
  s += g('sd', '<rect x="-14" y="210" width="150" height="120" rx="8" fill="rgba(255,255,255,.08)" stroke="#e5e7eb" stroke-width="3" stroke-dasharray="10 7"/><text x="62" y="252" class="lb">뒷면</text>');
  // 디스플레이 단자
  s += g('dsi', '<rect x="24" y="360" width="34" height="130" rx="4" fill="#f4f1e8" stroke="#bdb6a3" stroke-width="2"/><rect x="34" y="368" width="14" height="114" fill="#2a2d33"/>');
  // GPIO 40핀
  let pins = '<rect x="70" y="10" width="510" height="56" rx="4" fill="#16181c"/>';
  for (let i = 0; i < 20; i++) for (let r = 0; r < 2; r++) pins += `<rect x="${80 + i * 25.4}" y="${19 + r * 25.4}" width="12" height="12" fill="#d4af37"/>`;
  s += g('gpio', pins);
  // 무선 (금속 덮개)
  s += g('wifi', '<rect x="90" y="100" width="150" height="110" rx="8" fill="#c7ccd3" stroke="#8a939e" stroke-width="2"/><path d="M130 160a35 35 0 0 1 70 0M145 162a20 20 0 0 1 40 0" fill="none" stroke="#6b7280" stroke-width="5" stroke-linecap="round"/><circle cx="165" cy="166" r="6" fill="#6b7280"/>');
  // CPU
  s += g('cpu', '<rect x="270" y="180" width="140" height="140" rx="10" fill="#b9bfc7" stroke="#8a939e" stroke-width="3"/><rect x="286" y="196" width="108" height="108" rx="6" fill="#d4d8de"/>');
  // 메모리
  s += g('ram', '<rect x="450" y="200" width="110" height="100" rx="6" fill="#26292e" stroke="#111" stroke-width="2"/><circle cx="464" cy="214" r="4" fill="#555"/>');
  // 이더넷(위), USB 3.0 파랑·USB 2.0 검정(아래)
  const port = (y, blue) => `<rect x="680" y="${y}" width="190" height="130" rx="6" fill="#c9ced6" stroke="#8a939e" stroke-width="2"/>` +
    [0, 1].map(i => `<rect x="700" y="${y + 18 + i * 52}" width="150" height="38" rx="3" fill="#16181c"/><rect x="708" y="${y + 26 + i * 52}" width="134" height="14" fill="${blue ? '#2563eb' : '#2f3238'}"/>`).join('');
  s += g('lan', '<rect x="660" y="22" width="210" height="160" rx="6" fill="#c9ced6" stroke="#8a939e" stroke-width="2"/><rect x="690" y="52" width="150" height="100" rx="4" fill="#16181c"/><rect x="740" y="130" width="50" height="22" fill="#c9ced6"/><rect x="676" y="32" width="22" height="12" fill="#f59e0b"/><rect x="676" y="160" width="22" height="12" fill="#22c55e"/>');
  s += g('usb', port(205, true) + port(380, false));
  // 아래쪽: 전원, HDMI 2, 카메라, 소리
  s += g('power', '<rect x="72" y="488" width="90" height="86" rx="14" fill="#c9ced6" stroke="#8a939e" stroke-width="2"/><rect x="88" y="530" width="58" height="22" rx="11" fill="#16181c"/>');
  const hd = x => `<rect x="${x}" y="496" width="76" height="76" rx="6" fill="#c9ced6" stroke="#8a939e" stroke-width="2"/><path d="M${x + 14} 528h48l-6 22h-36z" fill="#16181c"/>`;
  s += g('hdmi', hd(222) + hd(358));
  s += g('csi', '<rect x="452" y="380" width="30" height="150" rx="4" fill="#f4f1e8" stroke="#bdb6a3" stroke-width="2"/><rect x="461" y="388" width="12" height="134" fill="#2a2d33"/>');
  s += g('audio', '<rect x="508" y="470" width="66" height="104" rx="10" fill="#26292e"/><circle cx="541" cy="548" r="16" fill="#0c0d10" stroke="#555" stroke-width="3"/>');
  return s;
}
const LABEL_AT = {
  cpu: [340, 250], ram: [505, 250], sd: [62, 292], usb: [775, 362], lan: [765, 102], wifi: [165, 155],
  hdmi: [335, 534], power: [117, 534], gpio: [325, 38], csi: [467, 455], dsi: [41, 425], audio: [541, 520]
};
const SHORT = { cpu: 'CPU', ram: '메모리', sd: 'SD 카드', usb: 'USB', lan: '랜 포트', wifi: '와이파이', hdmi: 'HDMI', power: '전원', gpio: 'GPIO 핀', csi: '카메라', dsi: '화면', audio: '소리' };

const svg = $('board');
svg.innerHTML = '<g>' + boardSVG() + '</g><g class="labels" id="labels"></g>';
function drawLabels(on) {
  $('labels').innerHTML = on ? KEYS.map(k => {
    const [x, y] = LABEL_AT[k], t = SHORT[k], w = [...t].reduce((a, c) => a + (/[가-힣]/.test(c) ? 27 : 15), 26);
    return `<g pointer-events="none"><rect x="${x - w / 2}" y="${y - 20}" width="${w}" height="40" rx="20" fill="rgba(255,255,255,.95)" stroke="#1d2433" stroke-width="2"/><text x="${x}" y="${y + 1}" class="tag">${t}</text></g>`;
  }).join('') : '';
}
const mark = (k, cls) => { svg.querySelectorAll('.pp').forEach(el => el.classList.toggle(cls, el.dataset.k === k)); };
const flash = (k, cls) => { const el = svg.querySelector(`.pp[data-k="${k}"]`); if (!el) return; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 900); };

/* ---------- ① 부품 알아보기 ---------- */
const seen = new Set(store.get('seen', []).filter(k => PARTS[k]));
function showPart(k) {
  const P = PARTS[k];
  seen.add(k); store.set('seen', [...seen]);
  mark(k, 'on');
  $('info').innerHTML = `<h2>${P.name}</h2><p>${P.text}</p>` + (P.ardu ? `<p class="vs"><b>아두이노는?</b> ${P.ardu}</p>` : '');
  $('seen').textContent = `살펴본 부품 ${seen.size} / ${KEYS.length}`;
  if (seen.size === KEYS.length) $('seen').textContent += ' · 다 봤어요! ‘부품 찾기’에 도전해 보세요.';
}

/* ---------- ② 부품 찾기 ---------- */
const QUIZ = [
  ['모니터를 이으려면 어디에 꽂을까요?', 'hdmi'],
  ['LED와 버튼을 이을 곳은 어디일까요?', 'gpio'],
  ['운영체제와 파일을 담아 두는 곳은 어디일까요?', 'sd'],
  ['전원은 어디에 넣을까요?', 'power'],
  ['키보드와 마우스는 어디에 꽂을까요?', 'usb'],
  ['계산을 하는 두뇌는 어디일까요?', 'cpu'],
  ['카메라 모듈은 어디에 이을까요?', 'csi'],
  ['선 없이 인터넷에 이어 주는 부품은 어디일까요?', 'wifi'],
  ['랜선은 어디에 꽂을까요?', 'lan'],
  ['지금 하는 일을 잠깐 올려 두는 책상 같은 부품은 어디일까요?', 'ram']
];
let qs = [], qi = 0, tried = false, right = 0, busy = false;
function startQuiz() { qs = shuffle(QUIZ.slice()); qi = 0; right = 0; nextQ(); }
function nextQ() {
  tried = false; busy = false; mark(null, 'on');
  if (qi >= qs.length) {
    $('qtext').textContent = '다 찾았어요! 🎉';
    $('qmsg').className = 'msg ok';
    $('qmsg').innerHTML = `처음에 바로 맞힌 문제 <b>${right} / ${qs.length}</b>`;
    const b = store.get('qbest', 0); if (right > b) store.set('qbest', right);
    $('qagain').hidden = false; $('qnum').textContent = '';
    return;
  }
  $('qagain').hidden = true;
  $('qnum').textContent = `${qi + 1} / ${qs.length}`;
  $('qtext').textContent = qs[qi][0];
  $('qmsg').className = 'msg'; $('qmsg').textContent = '보드에서 눌러 보세요.';
}
function answer(k) {
  if (busy || qi >= qs.length) return;
  const want = qs[qi][1];
  if (k === want) {
    if (!tried) right++;
    busy = true; mark(k, 'on'); flash(k, 'ok');
    $('qmsg').className = 'msg ok'; $('qmsg').textContent = `맞아요! ${PARTS[k].name}${iyeyo(PARTS[k].name)}.`;
    setTimeout(() => { qi++; nextQ(); }, 1100);
  } else {
    tried = true; flash(k, 'no');
    $('qmsg').className = 'msg bad'; $('qmsg').innerHTML = `그건 <b>${PARTS[k].name}</b>${iyeyo(PARTS[k].name)}. 다시 찾아보세요.`;
  }
}
$('qagain').addEventListener('click', startQuiz);

/* ---------- ③ 누가 할 일? ---------- */
const CARDS = [
  { t: '모니터에 웹 브라우저 띄우기', a: 'pi', why: '라즈베리파이는 운영체제가 있는 작은 컴퓨터라 화면을 띄울 수 있어요.' },
  { t: '카메라로 사람 얼굴 알아보기', a: 'pi', why: '영상과 AI는 빠른 CPU와 큰 메모리가 필요해요.' },
  { t: '전원을 켜자마자 바로 LED 깜빡이기', a: 'ardu', why: '아두이노는 켜자마자 코드가 시작돼요. 라즈베리파이는 운영체제가 켜지는 데 수십 초 걸려요.' },
  { t: '건전지로 몇 달 동안 온도 재기', a: 'ardu', why: '아두이노는 전기를 아주 적게 써요.' },
  { t: '가변저항 값을 바로 읽기', a: 'ardu', why: '아두이노에는 아날로그 입력 핀(A0~A5)이 있어요. 라즈베리파이는 변환 칩을 따로 달아야 해요.' },
  { t: '음성 명령을 알아듣는 스마트 스피커', a: 'pi', why: '말소리를 알아듣는 AI는 성능 좋은 컴퓨터가 필요해요.' },
  { t: '여러 프로그램을 한꺼번에 돌리기', a: 'pi', why: '운영체제가 여러 프로그램을 나눠서 돌려 줘요.' },
  { t: '모터를 정확한 순간에 켜고 끄기', a: 'ardu', why: '아두이노는 한 가지 일만 해서 시간이 정확해요. 라즈베리파이는 다른 일도 하느라 조금씩 늦을 수 있어요.' },
  { t: '갑자기 전원이 끊겨도 괜찮은 장치', a: 'ardu', why: '라즈베리파이는 갑자기 끄면 SD 카드의 파일이 망가질 수 있어요.' },
  { t: '사진을 찍어 인터넷에 올리기', a: 'pi', why: '카메라, 와이파이, 파일 저장을 다 갖춘 라즈베리파이가 알맞아요.' }
];
let deck = [], placed = [];
function startSort() { deck = shuffle(CARDS.map((c, i) => i)); placed = []; renderSort(); }
function renderSort() {
  const card = (i, extra = '') => `<div class="scard${extra}"><b>${CARDS[i].t}</b>`;
  const left = deck.filter(i => !placed.some(p => p.i === i)), i = left[0];
  $('pool').innerHTML = left.length ? `<div class="scard big"><span class="cnt">${placed.length + 1} / ${CARDS.length}</span><b>${CARDS[i].t}</b></div>` +
      `<div class="row pick"><button class="btn" data-i="${i}" data-to="ardu">🔌 아두이노</button><button class="btn" data-i="${i}" data-to="pi">🖥️ 라즈베리파이</button></div>`
    : `<p class="msg ok">다 나눴어요! 맞힌 카드 <b>${placed.filter(p => p.ok).length} / ${CARDS.length}</b></p><button class="btn" id="sagain">다시 하기</button>`;
  ['ardu', 'pi'].forEach(k => {
    $('bin-' + k).innerHTML = placed.filter(p => CARDS[p.i].a === k).reverse().map(p => card(p.i, p.ok ? ' ok' : ' no') + `<small>${p.ok ? '✓' : '✗ 이쪽이 알맞아요.'} ${CARDS[p.i].why}</small></div>`).join('');
  });
  $('sscore').textContent = placed.length ? `${placed.filter(p => p.ok).length} / ${placed.length} 맞음` : '';
}
$('sort').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'sagain') { startSort(); return; }
  if (b.dataset.to) { const i = +b.dataset.i; placed.push({ i, ok: CARDS[i].a === b.dataset.to }); renderSort(); }
});

/* ---------- 탭 ---------- */
let tab = store.get('tab', 'look');
if (!['look', 'find', 'sort'].includes(tab)) tab = 'look';
function setTab(t) {
  tab = t; store.set('tab', t);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  $('boardPanel').hidden = t === 'sort';
  $('lookSide').hidden = t !== 'look'; $('findSide').hidden = t !== 'find'; $('sort').hidden = t !== 'sort';
  $('names').closest('label').hidden = t !== 'look';
  drawLabels(t === 'look' && $('names').checked);
  mark(null, 'on');
  if (t === 'find') startQuiz();
  if (t === 'sort') startSort();
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.t !== tab) setTab(b.dataset.t); });
$('names').addEventListener('change', () => drawLabels($('names').checked));
svg.addEventListener('click', e => {
  const p = e.target.closest('.pp'); if (!p) return;
  if (tab === 'look') showPart(p.dataset.k);
  else if (tab === 'find') answer(p.dataset.k);
});
$('seen').textContent = `살펴본 부품 ${seen.size} / ${KEYS.length}`;
setTab(tab);
