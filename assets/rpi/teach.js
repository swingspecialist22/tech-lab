/* 기술 실습실 · AI 가르치기 (AI 카메라 프로젝트와 AI 자율주행 로봇이 함께 써요)
   카메라로 종류마다 사진을 찍어 가르치고(MobileNet 특징 + 가장 닮은 사진 찾기), 지금 화면이 무엇인지 알아본다.
   화면 요소의 id: video, still, camMsg, seeLbl, camOn, camFlip, testFile, clearStill, aiMsg, classes, addCls, resetAi
   사진은 이 기기 안에서만 쓰고 어디에도 보내지 않는다. */
import { BF, Fl, E, P, num, repr, josa } from './py.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TF_URL = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
const MODEL_URL = 'https://storage.googleapis.com/tfjs-models/tfjs/mobilenet_v1_0.25_224/model.json';
const COLORS = ['#64748b', '#ef4444', '#3b82f6', '#f59e0b', '#10b981'];
const MAX_SAMPLES = 300, K = 7;
export const SURE = 0.6;
const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); });

/* store: { get(k, d), set(k, v) }, key: 이름을 저장할 칸, names: 처음 종류 이름들 */
export function makeTeacher({ store, key, names: defNames }) {
  let net = null, aiReady = false, loading = null;
  function aiMsg(t, bad) { const m = $('aiMsg'); m.textContent = t; m.hidden = !t; m.classList.toggle('bad', !!bad); }
  function load() {
    if (loading) return loading;
    aiMsg('AI를 불러오는 중이에요…');
    loading = (async () => {
      try {
        if (!window.tf) await loadScript(TF_URL);
        const mb = await window.tf.loadLayersModel(MODEL_URL);
        net = window.tf.model({ inputs: mb.inputs, outputs: mb.getLayer('conv_pw_13_relu').output });
        window.tf.tidy(() => net.predict(window.tf.zeros([1, 224, 224, 3])));
        aiReady = true;
        aiMsg('');
      } catch (e) {
        console.error(e);
        loading = null;
        aiMsg('AI를 불러오지 못했어요. 인터넷 연결을 확인하고 새로 고침해 주세요.', true);
      }
    })();
    return loading;
  }
  // 사진 한 장 → 특징 숫자 256개(길이 1로 맞춤)
  function embed(canvas) {
    const tf = window.tf;
    return tf.tidy(() => {
      const x = tf.browser.fromPixels(canvas).toFloat().div(127.5).sub(1).expandDims(0);
      const f = net.predict(x).mean([1, 2]).squeeze();
      return f.div(f.norm().add(1e-6)).dataSync().slice();
    });
  }
  const cv = document.createElement('canvas');
  cv.width = cv.height = 224;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  function grab(src) {
    if (!src) return null;
    const w = src.videoWidth || src.naturalWidth, h = src.videoHeight || src.naturalHeight;
    if (!w || !h) return null;
    const s = Math.min(w, h);
    cx.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 224, 224);
    return cv;
  }
  function thumb() {
    const t = document.createElement('canvas');
    t.width = t.height = 56;
    t.getContext('2d').drawImage(cv, 0, 0, 56, 56);
    return t.toDataURL('image/jpeg', 0.7);
  }

  /* ---------- 가르칠 종류 ---------- */
  let names = store.get(key, defNames);
  if (!Array.isArray(names) || names.length < 2 || names.length > 5) names = defNames.slice();
  const classes = names.map(n => ({ name: String(n).slice(0, 10), samples: [], thumbs: [] }));
  const saveNames = () => store.set(key, classes.map(c => c.name));
  const trained = () => classes.filter(c => c.samples.length).length;
  const ai = { label: null, conf: 0, probs: [] };

  function renderClasses() {
    $('classes').innerHTML = classes.map((c, i) => `
      <div class="cls" data-i="${i}" style="--c:${COLORS[i]}">
        <div class="cls-top">
          <input class="cname" value="${esc(c.name)}" maxlength="10" aria-label="${i + 1}번째 종류 이름">
          <span class="cnt">${c.samples.length}장</span>
          <button class="btn sm hold" data-i="${i}">누르고 찍기</button>
          <label class="btn sm">사진<input type="file" accept="image/*" multiple hidden data-i="${i}"></label>
          <button class="x" data-del="${i}" aria-label="${esc(c.name)} 지우기"${classes.length <= 2 ? ' hidden' : ''}>✕</button>
        </div>
        <div class="cls-bot">
          <div class="bar"><i></i></div><b class="pct"></b>
          <div class="thumbs">${c.thumbs.map(t => `<img src="${t}" alt="">`).join('')}</div>
        </div>
      </div>`).join('');
    $('addCls').hidden = classes.length >= 5;
    updateBars();
  }
  function updateCls(i) {
    const row = $('classes').children[i], c = classes[i];
    if (!row) return;
    row.querySelector('.cnt').textContent = c.samples.length + '장';
    row.querySelector('.thumbs').innerHTML = c.thumbs.map(t => `<img src="${t}" alt="">`).join('');
  }
  function updateBars() {
    [...$('classes').children].forEach((row, i) => {
      const p = ai.probs[i] || 0, top = ai.label === classes[i].name && ai.conf >= SURE;
      row.querySelector('.bar i').style.width = (p * 100).toFixed(0) + '%';
      row.querySelector('.pct').textContent = trained() >= 2 ? Math.round(p * 100) + '%' : '';
      row.classList.toggle('top', top);
    });
    const s = $('seeLbl');
    if (trained() >= 2 && source()) { s.hidden = false; s.textContent = text(); }
    else s.hidden = true;
  }
  function addSample(i, src) {
    const c = classes[i];
    if (!aiReady) { aiMsg('AI를 불러오는 중이에요. 조금만 기다려 주세요.'); return false; }
    if (c.samples.length >= MAX_SAMPLES) { aiMsg(`한 종류에 ${MAX_SAMPLES}장까지 찍을 수 있어요.`); return false; }
    const g = grab(src);
    if (!g) return false;
    c.samples.push(embed(g));
    c.thumbs.push(thumb());
    if (c.thumbs.length > 8) c.thumbs.shift();
    updateCls(i);
    return true;
  }
  function predict() {
    if (!aiReady || trained() < 2) { ai.label = null; ai.conf = 0; ai.probs = []; return; }
    const g = grab(source());
    if (!g) { ai.label = null; ai.conf = 0; ai.probs = []; return; }
    const v = embed(g), all = [];
    classes.forEach((c, ci) => c.samples.forEach(s => { let d = 0; for (let j = 0; j < v.length; j++) d += v[j] * s[j]; all.push([d, ci]); }));
    all.sort((a, b) => b[0] - a[0]);
    const k = Math.min(K, all.length), votes = classes.map(() => 0);
    for (let j = 0; j < k; j++) votes[all[j][1]] += 1;
    ai.probs = votes.map(x => x / k);
    let bi = 0;
    ai.probs.forEach((p, j) => { if (p > ai.probs[bi]) bi = j; });
    ai.label = classes[bi].name; ai.conf = ai.probs[bi];
  }

  $('classes').addEventListener('change', e => {
    const t = e.target;
    if (t.classList.contains('cname')) {
      const i = +t.closest('.cls').dataset.i, v = t.value.trim().slice(0, 10);
      if (!v || classes.some((c, j) => j !== i && c.name === v)) { t.value = classes[i].name; aiMsg(v ? '같은 이름이 이미 있어요.' : ''); return; }
      classes[i].name = v; saveNames(); aiMsg('');
      return;
    }
    if (t.type === 'file') {
      const i = +t.dataset.i, files = [...t.files];
      t.value = '';
      files.forEach(f => {
        const img = new Image(), url = URL.createObjectURL(f);
        img.onload = () => { addSample(i, img); URL.revokeObjectURL(url); };
        img.src = url;
      });
    }
  });
  $('classes').addEventListener('click', e => {
    const d = e.target.closest('[data-del]');
    if (!d) return;
    const i = +d.dataset.del;
    if (classes[i].samples.length && !confirm(`'${classes[i].name}'에 가르친 사진 ${classes[i].samples.length}장도 지워져요. 지울까요?`)) return;
    classes.splice(i, 1); saveNames(); renderClasses();
  });
  $('addCls').addEventListener('click', () => {
    if (classes.length >= 5) return;
    let n = classes.length + 1, name;
    do name = '종류 ' + n++; while (classes.some(c => c.name === name));
    classes.push({ name, samples: [], thumbs: [] }); saveNames(); renderClasses();
  });
  $('resetAi').addEventListener('click', () => {
    if (!classes.some(c => c.samples.length)) return;
    if (!confirm('가르친 사진을 모두 지울까요?')) return;
    classes.forEach(c => { c.samples = []; c.thumbs = []; });
    renderClasses();
  });
  // 누르고 있는 동안 1초에 열 장쯤 찍기
  let capturing = null, lastCap = 0;
  $('classes').addEventListener('pointerdown', e => {
    const b = e.target.closest('.hold');
    if (!b) return;
    e.preventDefault();
    if (!source()) { camMsg('먼저 카메라를 켜 주세요.'); return; }
    capturing = +b.dataset.i; lastCap = 0; b.classList.add('on');
    try { b.setPointerCapture(e.pointerId); } catch (er) { /* 합성 이벤트 */ }
  });
  const stopCap = () => { capturing = null; document.querySelectorAll('.hold.on').forEach(b => b.classList.remove('on')); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => $('classes').addEventListener(t, stopCap));
  $('classes').addEventListener('contextmenu', e => { if (e.target.closest('.hold')) e.preventDefault(); });

  /* ---------- 카메라 ---------- */
  const video = $('video'), still = $('still');
  let stream = null, facing = 'user', stillOn = false;
  const source = () => (stream && video.videoWidth ? video : stillOn && still.naturalWidth ? still : null);
  function camMsg(t) { const m = $('camMsg'); m.textContent = t; m.hidden = !t; }
  async function camOn() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camMsg('이 주소에서는 카메라를 켤 수 없어요. https 주소로 열어 주세요.'); return; }
    camMsg('카메라를 켜는 중…');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      video.srcObject = stream;
      await video.play();
      video.classList.toggle('mirror', facing === 'user');
      stillOn = false; still.hidden = true; video.hidden = false;
      camMsg('');
    } catch (e) {
      stream = null;
      camMsg(e.name === 'NotAllowedError' ? '카메라를 쓰도록 허락해 주세요. 주소창의 카메라 표시에서 바꿀 수 있어요.'
        : e.name === 'NotFoundError' || e.name === 'OverconstrainedError' ? '카메라를 찾지 못했어요. 사진 파일로 가르칠 수도 있어요.'
          : '카메라를 켜지 못했어요. 다른 앱이 카메라를 쓰고 있지 않은지 확인하세요.');
    }
    syncCam();
  }
  function camOff() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; video.srcObject = null;
    if (!stillOn) camMsg('카메라를 켜면 AI에게 물건을 보여 줄 수 있어요.');
    syncCam();
  }
  function syncCam() {
    $('camOn').textContent = stream ? '카메라 끄기' : '📷 카메라 켜기';
    $('camFlip').hidden = !stream;
    $('clearStill').hidden = !stillOn;
  }
  $('camOn').addEventListener('click', () => (stream ? camOff() : camOn()));
  $('camFlip').addEventListener('click', async () => { facing = facing === 'user' ? 'environment' : 'user'; camOff(); await camOn(); });
  $('testFile').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (stream) camOff();
    const url = URL.createObjectURL(f);
    still.onload = () => { stillOn = true; still.hidden = false; video.hidden = true; camMsg(''); syncCam(); };
    still.src = url;
  });
  $('clearStill').addEventListener('click', () => { stillOn = false; still.hidden = true; still.removeAttribute('src'); camOff(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopCap(); });

  /* ---------- 매 화면: 찍기·알아보기 ---------- */
  let lastPred = 0;
  function tick(t) {
    if (capturing != null && t - lastCap > 100) { lastCap = t; addSample(capturing, source()); }
    else if (t - lastPred > 180) { lastPred = t; predict(); updateBars(); }
  }
  // 화면에 보여 줄 글: '-', '잘 모르겠어요', '캔 86%'
  function text() { return trained() >= 2 && source() ? (ai.conf >= SURE ? `${ai.label} ${Math.round(ai.conf * 100)}%` : '잘 모르겠어요') : '-'; }
  // 파이썬 camera.see(): 준비가 안 됐으면 까닭을 알려 주고 None
  function see(warn) {
    if (!aiReady) { warn('AI를 아직 불러오는 중이라 camera.see()가 None을 돌려줘요.'); return null; }
    if (!source()) { warn('카메라가 꺼져 있어서 camera.see()가 None을 돌려줘요. 카메라를 켜 주세요.'); return null; }
    if (trained() < 2) { warn('AI가 아직 배우지 않았어요. 두 종류 이상을 사진으로 가르쳐 주세요.'); return null; }
    return ai.conf >= SURE ? ai.label : null;
  }

  renderClasses();
  camMsg('카메라를 켜면 AI에게 물건을 보여 줄 수 있어요.');
  syncCam();
  return {
    load, tick, text, see, source, trained, ai, classes, off: camOff,
    get ready() { return aiReady; },
    get camOn() { return !!stream; }
  };
}

/* 파이썬에서 쓰는 camera 물건. see()는 이름이나 None, conf()는 0~1, names()는 종류 이름 목록 */
export function makeCamera({ see, conf, names }) {
  const checkName = (v, f) => {
    if (typeof v !== 'string') throw E('TypeError', `${f}에는 종류 이름(글자)을 넣어요. 예: "${names()[1] || '캔'}"`);
    if (!names().includes(v)) throw E('ValueError', `${repr(v)}${josa(v, '이라는', '라는').slice(v.length)} 종류는 없어요. 알아보는 종류: ${names().join(', ')}`);
    return v;
  };
  return {
    pyType: 'camera',
    hint: 'camera는 see(), confidence(), wait_for("이름"), names를 써요.',
    pyGet(name) {
      if (name === 'see') return new BF('see', (a, k) => { P('see', a, k, []); return see(); });
      if (name === 'confidence') return new BF('confidence', (a, k) => { P('confidence', a, k, []); return new Fl(Math.round(conf() * 100) / 100); });
      if (name === 'wait_for') return new BF('wait_for', function* (a, k) {
        const o = P('wait_for', a, k, ['name', 'timeout'], { timeout: null }), want = checkName(o.name, 'wait_for()');
        if (see() === want) return true;
        return yield { until: () => see() === want, timeout: o.timeout == null ? null : num(o.timeout, 'timeout') };
      }, true);
      if (name === 'names') return names().slice();
      return undefined;
    },
    pyNames: () => ['see', 'confidence', 'wait_for', 'names'],
    repr: () => '<ai.camera>'
  };
}
