/* 기술 실습실 · 우리 마을 전기 만들기
   지도 칸에 발전소를 짓고, 하루(여러 날)를 시간 단위로 돌려 마을 전기가 모자란 때가 있는지 확인한다. */
(function () {
  'use strict';

  /* ---------- 지도 ---------- */
  var T = 60, COLS = 9, ROWS = 6, W = COLS * T, H = ROWS * T;
  var MAP = [
    'MMKHFFHHH',
    'MGKFFVVFH',
    'MMRFVVVFB',
    'HARAFVFBS',
    'FARFFFBSS',
    'FBRTTBSSS'
  ];
  var TER = {
    M: { n: '산', c: '#93c47d' }, H: { n: '언덕', c: '#b7da8c' }, F: { n: '들판', c: '#d9edb4' },
    K: { n: '계곡', c: '#93c47d' }, R: { n: '강', c: '#d9edb4' }, S: { n: '바다', c: '#6fb4e6' },
    B: { n: '바닷가', c: '#f2e3b6' }, T: { n: '갯벌', c: '#bba98a' }, A: { n: '농장', c: '#e3e8a6' },
    G: { n: '온천', c: '#d6c3a5' }, V: { n: '마을', c: '#ece7dc' }
  };
  var LEGEND = ['산', '언덕', '들판', '계곡', '강', '농장', '온천', '마을', '바닷가', '갯벌', '바다'];

  /* ---------- 발전소 ----------
     cap: 가장 잘 맞는 곳에서 한 시간에 만드는 최대 전기, fit: 땅마다 얼마나 잘 맞는지(0~1) */
  var LAND = { M: 1, H: 1, F: 1, A: 1, B: 1, G: 1, V: 1 };
  var B = {
    solar: { n: '태양광', cost: 2, cap: 4, kind: 'sun', desc: '햇빛 → 전기',
      fit: { F: 1, H: .95, B: .9, A: .8, G: .7, M: .55, V: .5 }, no: '물 위나 갯벌에는 지을 수 없어요.' },
    wind: { n: '풍력', cost: 3, cap: 4, kind: 'wind', desc: '바람 → 전기',
      fit: { S: 1, B: .8, H: .8, M: .7, G: .5, F: .35, A: .35 }, no: '여기에는 세울 수 없어요.', noV: '마을 안에는 세울 수 없어요. 소리가 커요.' },
    hydro: { n: '수력', cost: 6, cap: 2, kind: 'flat', desc: '흐르는 물 → 전기',
      fit: { K: 1, R: .35 }, no: '수력 발전소는 강이나 계곡에 지어요.' },
    tidal: { n: '조력', cost: 7, cap: 4, kind: 'tide', desc: '밀물·썰물 → 전기',
      fit: { T: 1 }, no: '조력 발전소는 밀물과 썰물이 드나드는 갯벌에 지어요.' },
    geo: { n: '지열', cost: 9, cap: 3, kind: 'flat', desc: '땅속의 열 → 전기',
      fit: { G: 1 }, no: '지열 발전소는 땅속이 뜨거운 온천 지대에 지어요.' },
    bio: { n: '바이오', cost: 6, cap: 2, kind: 'flat', desc: '농작물·가축 분뇨 → 전기',
      fit: { A: 1 }, no: '바이오 발전소는 원료를 얻는 농장에 지어요.' },
    fuel: { n: '연료 전지', cost: 8, cap: 2, kind: 'flat', desc: '수소 + 산소 → 전기 (신에너지)',
      fit: LAND, no: '물 위에는 지을 수 없어요.' },
    bat: { n: '저장 장치', cost: 2, store: 12, rate: 4, kind: 'bat', desc: '남는 전기를 모았다가 써요',
      fit: LAND, no: '물 위에는 지을 수 없어요.' }
  };
  var ORDER = ['solar', 'wind', 'hydro', 'tidal', 'geo', 'bio', 'fuel', 'bat'];
  var STACK = ['geo', 'hydro', 'bio', 'fuel', 'tidal', 'wind', 'solar'];
  var COL = { solar: '#f4b400', wind: '#56b4e9', hydro: '#2f6fdf', tidal: '#0fa3a3', geo: '#e06c2c',
    bio: '#5aa83a', fuel: '#8b5cf6', bat: '#8492a6', short: '#e11d48' };

  /* ---------- 날씨와 마을이 쓰는 전기 ---------- */
  var DAYS = {
    sun: { n: '맑은 날', s: '맑음', ico: '☀️', sun: 1, wind: .45, rain: 1, ph: .3, tint: 0 },
    cloud: { n: '흐린 날', s: '흐림', ico: '☁️', sun: .25, wind: .45, rain: 1, ph: 1.7, tint: .16 },
    calm: { n: '바람 없는 날', s: '바람 없음', ico: '🎐', sun: 1, wind: .06, rain: 1, ph: 2.9, tint: 0 },
    rain: { n: '비 오는 날', s: '비', ico: '🌧️', sun: .12, wind: .7, rain: 1.6, ph: 4.1, tint: .24 }
  };
  var NEED = [5, 4, 4, 4, 4, 5, 7, 9, 9, 8, 8, 8, 9, 9, 8, 8, 9, 10, 11, 11, 10, 9, 7, 6];

  var STAGES = [
    { days: ['sun'], budget: 22, text: '맑은 날 하루, 마을 전기가 끊기지 않게 해 보세요.', done: '해가 진 밤까지 전기를 챙겼어요.' },
    { days: ['sun', 'cloud'], budget: 25, text: '맑은 날과 흐린 날을 모두 버텨 보세요.', done: '흐린 날에도 버틸 수 있어요.' },
    { days: ['sun', 'cloud', 'calm'], budget: 32, text: '바람 없는 날까지 버텨 보세요.', done: '여러 에너지를 섞고 저장해 두면 날씨가 달라도 버틸 수 있어요.' }
  ];
  var FREE_DAYS = ['sun', 'cloud', 'calm', 'rain'];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sunAt(d, h) { var s = Math.sin(Math.PI * (h + .5 - 6) / 12); return s > 0 ? s * DAYS[d].sun : 0; }
  function windAt(d, h) {
    var p = DAYS[d].ph;
    var v = 1 + .35 * Math.sin(2 * Math.PI * h / 24 + p) + .22 * Math.sin(2 * Math.PI * h * 3 / 24 + p * 2.3);
    return clamp(DAYS[d].wind * v, 0, 1);
  }
  function tideAt(di, h) { return Math.abs(Math.sin(2 * Math.PI * (h + .5 + 1.3 + .83 * di) / 12.42)); }
  function light(h) { return clamp(Math.sin(Math.PI * (h + .5 - 6) / 12) * 1.8, 0, 1); }

  function output(b, d, di, h) {
    var s = B[b.t];
    switch (s.kind) {
      case 'sun': return s.cap * b.fit * sunAt(d, h);
      case 'wind': return s.cap * b.fit * windAt(d, h);
      case 'tide': return s.cap * b.fit * tideAt(di, h);
      case 'flat': return s.cap * b.fit * (b.t === 'hydro' ? DAYS[d].rain : 1);
    }
    return 0;
  }

  // 시간마다: 만든 전기 → 마을에 쓰고, 남으면 저장, 모자라면 저장한 것을 꺼내 씀
  function simulate(blds, seq) {
    var nb = blds.filter(function (b) { return b.t === 'bat'; }).length;
    var capS = B.bat.store * nb, rate = B.bat.rate * nb;
    function pass(lvl) {
      var hours = [], per = {};
      seq.forEach(function (d, di) {
        for (var h = 0; h < 24; h++) {
          var prod = {}, total = 0;
          blds.forEach(function (b) {
            if (b.t === 'bat') return;
            var v = output(b, d, di, h);
            prod[b.t] = (prod[b.t] || 0) + v; total += v;
            per[b.k] = (per[b.k] || 0) + v;
          });
          var need = NEED[h], dis = 0, chg = 0, short = 0, waste = 0;
          if (total >= need) { chg = Math.min(total - need, rate, capS - lvl); lvl += chg; waste = total - need - chg; }
          else { dis = Math.min(need - total, rate, lvl); lvl -= dis; short = need - total - dis; if (short < .05) short = 0; }
          hours.push({ d: d, di: di, h: h, need: need, prod: prod, total: total, dis: dis, chg: chg, short: short, waste: waste, lvl: lvl, frac: capS ? lvl / capS : 0 });
        }
      });
      return { hours: hours, per: per, lvl: lvl };
    }
    // 전날 밤에 남아 있던 만큼 들고 시작하도록 미리 두 번 돌려 둔다
    var l = capS / 2;
    l = pass(l).lvl; l = pass(l).lvl;
    var r = pass(l);
    r.capS = capS;
    return r;
  }

  /* ---------- 상태 ---------- */
  var grid = MAP.map(function (row) { return row.split('').map(function () { return null; }); });
  var stage = 0, freeDay = 'sun', tool = 'solar';
  var cleared = {}, track = null, KEYS = ['s1', 's2', 's3']; // KEYS: 선생님께 기록하는 단계 이름(track/acts.js와 같게)
  import('./track/track.js').then(function (m) {
    track = m; if (!m.joined()) return;
    var s = m.solvedOf('town'); KEYS.forEach(function (k, i) { if (s[k]) cleared[i] = true; }); showStageMarks();
  }).catch(function () {});
  var res = null, running = false, step = 0, timer = null;

  function days() { return stage === 'free' ? [freeDay] : STAGES[stage].days; }
  function list() {
    var out = [];
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var t = grid[r][c];
      if (t) out.push({ t: t, r: r, c: c, k: r + ',' + c, fit: B[t].fit[MAP[r][c]] || 0 });
    }
    return out;
  }
  function spent() { return list().reduce(function (s, b) { return s + B[b.t].cost; }, 0); }

  /* ---------- 그림 ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function icon(t) {
    switch (t) {
      case 'solar': return '<path d="M-17 7-9-9H17L9 7Z" fill="#2b5ca8" stroke="#183a6e" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M-13-1H13M-.3-9-8.3 7M8.3-9 .3 7" stroke="#a9c8f2" stroke-width="1"/>' +
        '<path d="M0 7V15M-6 15H6" stroke="#5b6472" stroke-width="2.2" stroke-linecap="round"/>';
      case 'wind': return '<path d="M-1.8 18-.9-8H.9L1.8 18Z" fill="#f8fafc" stroke="#8a94a6" stroke-width="1"/>' +
        '<g transform="translate(0 -8)"><g class="blades">' + [0, 120, 240].map(function (a) {
          return '<path transform="rotate(' + a + ')" d="M0 0C3-5 2.4-14 0-19C-1.8-14-1.6-5 0 0Z" fill="#fff" stroke="#8a94a6" stroke-width="1"/>';
        }).join('') + '</g><circle r="2.6" fill="#e2e8f0" stroke="#8a94a6"/></g>';
      case 'hydro': return '<path d="M-18-11H18L14 11H-14Z" fill="#cfd5dd" stroke="#7d8696" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M-18-11H18" stroke="#5d6676" stroke-width="2.4"/><path d="M-5-9H5V11H-5Z" fill="#6ec0f2"/>' +
        '<path d="M-2.5-5V9M2.5-3V9" stroke="#e8f6ff" stroke-width="1.2" stroke-linecap="round"/>' +
        '<path d="M-14 15Q-10 12-6 15T2 15T10 15T18 15" fill="none" stroke="#6ec0f2" stroke-width="2"/>';
      case 'tidal': return '<path d="M-13-2V-12H-5V-2M5-2V-12H13V-2" fill="#dde2e8" stroke="#7d8696" stroke-width="1.3"/>' +
        '<path d="M-19-2H19V9H-19Z" fill="#c7cdd6" stroke="#7d8696" stroke-width="1.3"/>' +
        '<circle cx="-9" cy="3.5" r="3.2" fill="#0fa3a3"/><circle cx="9" cy="3.5" r="3.2" fill="#0fa3a3"/>' +
        '<path d="M-19 15Q-14 12-9 15T1 15T11 15T21 15" fill="none" stroke="#e9f6ff" stroke-width="2"/>';
      case 'geo': return '<path d="M-16 12V-2H4V12Z" fill="#efe3d1" stroke="#8a7a66" stroke-width="1.3"/>' +
        '<rect x="-12" y="2" width="5" height="4" fill="#8a7a66"/><rect x="-4" y="2" width="5" height="4" fill="#8a7a66"/>' +
        '<path d="M6 12 8-10H15L17 12Z" fill="#e06c2c" stroke="#8a3f1c" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<circle cx="11.5" cy="-15" r="4.5" fill="#fff" opacity=".95"/><circle cx="6" cy="-20" r="3.5" fill="#fff" opacity=".85"/>' +
        '<circle cx="14" cy="-22" r="3" fill="#fff" opacity=".75"/>';
      case 'bio': return '<path d="M-16 12V1A16 12 0 0 1 16 1V12Z" fill="#dcefc4" stroke="#4f7a2e" stroke-width="1.3"/>' +
        '<path d="M-7 8C-8-2 0-8 9-7C9 3 2 8-7 8Z" fill="#5aa83a"/><path d="M-7 8C-2 2 2-1 6-4" stroke="#dcefc4" stroke-width="1.2" fill="none"/>';
      case 'fuel': return '<rect x="-16" y="-11" width="32" height="23" rx="4" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.4"/>' +
        '<text x="0" y="5.5" text-anchor="middle" font-size="13" font-weight="800" fill="#6d28d9">H₂</text>';
      case 'bat': return '<rect x="-4" y="-18" width="8" height="4" rx="1" fill="#475569"/>' +
        '<rect x="-10" y="-15" width="20" height="30" rx="3.5" fill="#fff" stroke="#475569" stroke-width="1.8"/>' +
        '<rect class="lvl" x="-7" y="0" width="14" height="12" rx="1.5" fill="#22c55e"/>';
    }
    return '';
  }

  function terrain(code, x, y) {
    var s = '<rect x="' + x + '" y="' + y + '" width="' + T + '" height="' + T + '" fill="' + TER[code].c + '"/>';
    function p(d, fill, extra) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (extra || '') + '/>'; }
    function m(dx, dy) { return (x + dx) + ' ' + (y + dy); }
    switch (code) {
      case 'M':
        s += p('M' + m(3, 50) + 'L' + m(21, 15) + 'L' + m(39, 50) + 'Z', '#6f9f5c') + p('M' + m(25, 54) + 'L' + m(42, 24) + 'L' + m(59, 54) + 'Z', '#7fae69');
        break;
      case 'K':
        s += p('M' + m(0, 46) + 'L' + m(9, 24) + 'L' + m(18, 46) + 'Z', '#6f9f5c') + p('M' + m(42, 32) + 'L' + m(51, 12) + 'L' + m(60, 32) + 'Z', '#7fae69');
        s += '<rect x="' + (x + 23) + '" y="' + y + '" width="14" height="' + T + '" fill="#7cc3ee"/>';
        s += p('M' + m(30, 2) + 'q-3 9 0 18t0 18t0 20', null, ' stroke="#c4e6f9" stroke-width="1.6"');
        s += '<circle cx="' + (x + 22) + '" cy="' + (y + 16) + '" r="3" fill="#9aa3ad"/><circle cx="' + (x + 38) + '" cy="' + (y + 40) + '" r="2.6" fill="#9aa3ad"/>';
        break;
      case 'R':
        s += '<rect x="' + (x + 19) + '" y="' + y + '" width="22" height="' + T + '" fill="#7cc3ee"/>';
        s += p('M' + m(30, 2) + 'q-4 9 0 18t0 18t0 20', null, ' stroke="#c4e6f9" stroke-width="1.6"');
        break;
      case 'H':
        s += p('M' + m(1, 48) + 'Q' + m(17, 22) + ' ' + m(33, 48) + 'Z', '#a2cc72') + p('M' + m(25, 30) + 'Q' + m(42, 8) + ' ' + m(59, 30) + 'Z', '#a8d078');
        break;
      case 'F':
        s += p('M' + m(12, 20) + 'l3 5 3-5M' + m(38, 14) + 'l3 5 3-5M' + m(22, 42) + 'l3 5 3-5M' + m(46, 40) + 'l3 5 3-5', null, ' stroke="#b0d184" stroke-width="1.6" stroke-linecap="round"');
        break;
      case 'A':
        for (var i = 0; i < 5; i++) s += p('M' + m(7, 10 + i * 10) + 'H' + (x + 53), null, ' stroke="#b8c66b" stroke-width="3.2" stroke-linecap="round"');
        break;
      case 'G':
        s += '<ellipse cx="' + (x + 30) + '" cy="' + (y + 40) + '" rx="16" ry="8" fill="#a8dcea" stroke="#86c3d6"/>';
        s += p('M' + m(22, 30) + 'q-4-5 0-10t0-10M' + m(30, 28) + 'q-4-5 0-10t0-10M' + m(38, 30) + 'q-4-5 0-10t0-10', null, ' stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"');
        break;
      case 'S':
        s += p('M' + m(6, 20) + 'q5-4 10 0t10 0M' + m(30, 42) + 'q5-4 10 0t10 0', null, ' stroke="#a9d6f5" stroke-width="2" stroke-linecap="round"');
        break;
      case 'B':
        s += '<circle cx="' + (x + 14) + '" cy="' + (y + 18) + '" r="1.6" fill="#d8c38a"/><circle cx="' + (x + 40) + '" cy="' + (y + 30) + '" r="1.6" fill="#d8c38a"/><circle cx="' + (x + 22) + '" cy="' + (y + 46) + '" r="1.6" fill="#d8c38a"/>';
        break;
      case 'T':
        s += p('M' + m(0, 34) + 'q12-8 22 0t22 0t16-2', null, ' stroke="#9cc8e2" stroke-width="2.4"');
        [[12, 14], [34, 12], [48, 22], [18, 50], [42, 50]].forEach(function (q) {
          s += '<circle cx="' + (x + q[0]) + '" cy="' + (y + q[1]) + '" r="1.5" fill="#8f7d61"/>';
        });
        break;
      case 'V':
        [[9, 20, '#e07a5f'], [31, 12, '#6c8ebf']].forEach(function (q) {
          var hx = x + q[0], hy = y + q[1];
          s += '<path d="M' + (hx - 2) + ' ' + hy + 'L' + (hx + 9) + ' ' + (hy - 8) + 'L' + (hx + 20) + ' ' + hy + 'Z" fill="' + q[2] + '"/>';
          s += '<rect x="' + hx + '" y="' + hy + '" width="18" height="13" fill="#fff" stroke="#b9ad99"/>';
        });
        break;
    }
    return s;
  }

  var mapEl = document.getElementById('map');
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '마을 지도');
  mapEl.insertBefore(svg, mapEl.firstChild);

  (function drawStatic() {
    var s = '<g>';
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) s += terrain(MAP[r][c], c * T, r * T);
    s += '</g><g stroke="rgba(255,255,255,.55)" stroke-width="1">';
    for (var i = 1; i < COLS; i++) s += '<path d="M' + i * T + ' 0V' + H + '"/>';
    for (var j = 1; j < ROWS; j++) s += '<path d="M0 ' + j * T + 'H' + W + '"/>';
    s += '</g><g id="bld"></g><rect id="tint" width="' + W + '" height="' + H + '" fill="#64748b" opacity="0" pointer-events="none"/>' +
      '<rect id="night" width="' + W + '" height="' + H + '" fill="#0b1638" opacity="0" pointer-events="none"/><g id="lights">';
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) if (MAP[r][c] === 'V') {
      [[9, 20], [31, 12]].forEach(function (q) {
        s += '<rect class="win" x="' + (c * T + q[0] + 6) + '" y="' + (r * T + q[1] + 4) + '" width="6" height="5" fill="#cdd5df"/>';
      });
    }
    s += '</g><g id="fx" pointer-events="none"></g><g id="hit">';
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++)
      s += '<rect class="hit" data-r="' + r + '" data-c="' + c + '" x="' + c * T + '" y="' + r * T + '" width="' + T + '" height="' + T + '" fill="transparent"><title>' + TER[MAP[r][c]].n + '</title></rect>';
    s += '</g>';
    svg.innerHTML = s;
  })();
  var gB = svg.querySelector('#bld'), gFx = svg.querySelector('#fx');
  var night = svg.querySelector('#night'), tint = svg.querySelector('#tint');
  var wins = svg.querySelectorAll('.win');

  function drawBuildings() {
    var s = '';
    list().forEach(function (b) {
      var x = b.c * T, y = b.r * T;
      var tf = MAP[b.r][b.c] === 'V' ? 'translate(' + (x + 41) + ' ' + (y + 41) + ') scale(.66)' : 'translate(' + (x + 30) + ' ' + (y + 31) + ')';
      s += '<g class="b-' + b.t + '" data-k="' + b.k + '" transform="' + tf + '">' + icon(b.t) + '</g>';
    });
    gB.innerHTML = s;
    setLevel(.5);
  }
  function setLevel(f) {
    gB.querySelectorAll('.lvl').forEach(function (r) {
      var h = 24 * clamp(f, 0, 1);
      r.setAttribute('y', 12 - h); r.setAttribute('height', h);
    });
  }

  // 풍력 날개 돌리기
  var windNow = .5, ang = 0, last = 0;
  function spin(t) {
    var dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t;
    ang = (ang + dt * 900 * windNow) % 360;
    gB.querySelectorAll('.b-wind').forEach(function (g) {
      var fit = B.wind.fit[MAP[+g.dataset.k.split(',')[0]][+g.dataset.k.split(',')[1]]] || 0;
      g.querySelector('.blades').setAttribute('transform', 'rotate(' + (ang * (.4 + fit)).toFixed(1) + ')');
    });
    requestAnimationFrame(spin);
  }
  requestAnimationFrame(spin);

  /* ---------- 고르기 판 ---------- */
  var pal = document.getElementById('pal'), desc = document.getElementById('desc');
  pal.innerHTML = ORDER.map(function (t) {
    return '<button type="button" data-t="' + t + '"' + (t === tool ? ' class="on"' : '') + '><svg viewBox="-24 -28 48 48" aria-hidden="true">' + icon(t) +
      '</svg>' + B[t].n + '<small>💰' + B[t].cost + '</small></button>';
  }).join('');
  pal.querySelectorAll('.lvl').forEach(function (r) { r.setAttribute('y', -4); r.setAttribute('height', 16); });
  function showDesc() { desc.innerHTML = '<b>' + B[tool].n + '</b> · ' + B[tool].desc + ' · 💰' + B[tool].cost; }
  pal.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    tool = b.dataset.t;
    pal.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
    showDesc();
  });

  document.getElementById('legend').innerHTML = LEGEND.map(function (n) {
    var code = Object.keys(TER).filter(function (k) { return TER[k].n === n; })[0];
    var c = code === 'K' || code === 'R' ? '#7cc3ee' : TER[code].c;
    return '<span><i style="background:' + c + '"></i>' + n + '</span>';
  }).join('');

  /* ---------- 짓기·없애기 ---------- */
  var msg = document.getElementById('msg');
  function say(html, cls) { msg.className = 'msg' + (cls ? ' ' + cls : ''); msg.innerHTML = html || ''; }
  function flash(r, c) {
    var e = document.createElementNS(NS, 'rect');
    e.setAttribute('x', c * T + 2); e.setAttribute('y', r * T + 2); e.setAttribute('width', T - 4); e.setAttribute('height', T - 4);
    e.setAttribute('rx', 6); e.setAttribute('fill', 'none'); e.setAttribute('stroke', '#e11d48'); e.setAttribute('stroke-width', 3);
    gFx.appendChild(e); setTimeout(function () { e.remove(); }, 700);
  }
  svg.querySelector('#hit').addEventListener('click', function (e) {
    var h = e.target.closest('.hit'); if (!h || running) return;
    var r = +h.dataset.r, c = +h.dataset.c, code = MAP[r][c];
    if (grid[r][c]) { grid[r][c] = null; changed(); say(''); return; }
    var s = B[tool];
    if (!s.fit[code]) { flash(r, c); say(code === 'V' && s.noV ? s.noV : s.no, 'bad'); return; }
    if (stage !== 'free' && spent() + s.cost > STAGES[stage].budget) { flash(r, c); say('예산이 모자라요.', 'bad'); return; }
    grid[r][c] = tool; changed(); say('');
  });
  function changed() { res = null; drawBuildings(); idle(); drawChart(); showTotals(); showMoney(); document.getElementById('next').hidden = true; }

  /* ---------- 단계 ---------- */
  var stageEl = document.getElementById('stage'), daysEl = document.getElementById('days');
  function showMoney() {
    var m = document.getElementById('money'), sp = spent();
    if (stage === 'free') { m.innerHTML = '쓴 돈 <b>💰' + sp + '</b>'; return; }
    var left = STAGES[stage].budget - sp;
    m.innerHTML = '남은 예산 <b' + (left < 0 ? ' style="color:var(--bad)"' : '') + '>💰' + left + '</b> / ' + STAGES[stage].budget;
  }
  function showStage() {
    stageEl.querySelectorAll('button').forEach(function (b) {
      var k = b.dataset.s === 'free' ? 'free' : +b.dataset.s;
      b.classList.toggle('on', k === stage);
      b.textContent = (k === 'free' ? '자유' : (k + 1) + '단계') + (cleared[k] ? ' ✓' : '');
    });
    document.getElementById('mission').textContent = stage === 'free' ? '날씨를 골라 마음껏 지어 보세요.' : STAGES[stage].text;
    if (stage === 'free') {
      daysEl.innerHTML = FREE_DAYS.map(function (d) {
        return '<button type="button" class="chip' + (d === freeDay ? ' on' : '') + '" data-d="' + d + '">' + DAYS[d].ico + ' ' + DAYS[d].n + '</button>';
      }).join('');
    } else {
      daysEl.innerHTML = days().map(function (d) { return '<span class="chip day">' + DAYS[d].ico + ' ' + DAYS[d].n + '</span>'; }).join('');
    }
    document.getElementById('run').textContent = days().length > 1 ? '▶ ' + days().length + '일 돌려 보기' : '▶ 하루 돌려 보기';
    stop(); res = null; idle(); drawChart(); showTotals(); showMoney(); say('');
    document.getElementById('next').hidden = true;
  }
  stageEl.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    stage = b.dataset.s === 'free' ? 'free' : +b.dataset.s;
    showStage();
  });
  daysEl.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || stage !== 'free') return;
    freeDay = b.dataset.d; showStage();
  });

  /* ---------- 돌려 보기 ---------- */
  var clock = document.getElementById('clock');
  var runBtn = document.getElementById('run'), skipBtn = document.getElementById('skip');
  function idle() {
    night.setAttribute('opacity', 0); tint.setAttribute('opacity', 0);
    wins.forEach(function (w) { w.setAttribute('fill', '#cdd5df'); });
    gFx.innerHTML = ''; clock.hidden = true; windNow = .5;
    setLevel(.5);
  }
  function showHour(i) {
    var o = res.hours[i], dk = DAYS[o.d];
    night.setAttribute('opacity', (.55 * (1 - light(o.h))).toFixed(3));
    tint.setAttribute('opacity', dk.tint);
    var dark = o.short > 0;
    wins.forEach(function (w) { w.setAttribute('fill', dark ? '#3a4150' : '#ffd54a'); });
    var fx = '';
    if (dark) {
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (MAP[r][c] === 'V')
        fx += '<rect x="' + c * T + '" y="' + r * T + '" width="' + T + '" height="' + T + '" fill="#e11d48" opacity=".28"/>';
    }
    gFx.innerHTML = fx;
    windNow = windAt(o.d, o.h);
    setLevel(o.frac);
    clock.hidden = false;
    clock.innerHTML = dk.ico + ' ' + dk.n + ' · <b>' + o.h + '시</b>' + (dark ? ' <span class="r">정전!</span>' : '');
  }
  function stop() {
    if (timer) clearInterval(timer);
    timer = null; running = false;
    runBtn.hidden = false; skipBtn.hidden = true;
    pal.classList.remove('locked');
  }
  function run() {
    if (running) return;
    var blds = list();
    if (!blds.some(function (b) { return b.t !== 'bat'; })) { say('발전소를 먼저 지어 보세요.', 'bad'); return; }
    if (stage !== 'free' && spent() > STAGES[stage].budget) { say('예산을 넘었어요. 몇 개를 없애 보세요.', 'bad'); return; }
    res = simulate(blds, days());
    running = true; step = 0; say('');
    gB.querySelectorAll('.badge').forEach(function (b) { b.remove(); });
    runBtn.hidden = true; skipBtn.hidden = false; pal.classList.add('locked');
    document.getElementById('next').hidden = true;
    showTotals();
    var ms = days().length > 1 ? 110 : 160;
    timer = setInterval(function () {
      showHour(step); drawChart(step + 1); step++;
      if (step >= res.hours.length) finish();
    }, ms);
  }
  function finish() {
    stop(); idle(); drawChart(); badges(); showTotals(); result();
  }
  runBtn.addEventListener('click', run);
  skipBtn.addEventListener('click', function () { if (running) finish(); });

  function badges() {
    var s = '';
    list().forEach(function (b) {
      if (b.t === 'bat') return;
      var v = Math.round(res.per[b.k] || 0), txt = String(v), w = 8 + txt.length * 7;
      var x = b.c * T + 3, y = b.r * T + T - 17;
      s += '<g class="badge"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="14" rx="7" fill="#fff" stroke="' + COL[b.t] + '" stroke-width="1.5"/>' +
        '<text x="' + (x + w / 2) + '" y="' + (y + 10.5) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1d2433">' + txt + '</text></g>';
    });
    gFx.innerHTML = s;
  }

  /* ---------- 그래프 ---------- */
  var chartEl = document.getElementById('chart');
  function drawChart(upto) {
    var seq = days(), n = seq.length * 24;
    // 칸 너비 그대로 그려 글자 크기를 일정하게
    var CW = Math.min(760, Math.max(280, Math.round(chartEl.clientWidth) || 600)), CH = 200, ml = 30, mr = 8, mt = 26, mb = 24;
    var pw = CW - ml - mr, ph = CH - mt - mb, xs = pw / n;
    var hrs = pw / seq.length < 150 ? [0, 12] : [0, 6, 12, 18];
    var top = 15;
    if (res) res.hours.forEach(function (o) { top = Math.max(top, o.total + o.dis, o.need); });
    top = Math.ceil(top / 5) * 5;
    function X(i) { return ml + i * xs; }
    function Y(v) { return mt + ph - v / top * ph; }
    var s = '';
    for (var v = 0; v <= top; v += 5) {
      s += '<path d="M' + ml + ' ' + Y(v) + 'H' + (CW - mr) + '" stroke="#eef1f5"/>' +
        '<text x="' + (ml - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="#8b93a3">' + v + '</text>';
    }
    seq.forEach(function (d, di) {
      var x0 = X(di * 24);
      if (di) s += '<path d="M' + x0 + ' ' + (mt - 18) + 'V' + (mt + ph) + '" stroke="#c5ccd8" stroke-dasharray="4 3"/>';
      s += '<text x="' + (x0 + 4) + '" y="' + (mt - 8) + '" font-size="12" font-weight="700" fill="#5d6677">' + DAYS[d].ico + ' ' + DAYS[d].s + '</text>';
      hrs.forEach(function (h) {
        s += '<text x="' + X(di * 24 + h) + '" y="' + (CH - 7) + '" font-size="10.5" fill="#8b93a3"' + (h ? ' text-anchor="middle"' : '') + '>' + h + '시</text>';
      });
      s += '<rect x="' + X(di * 24) + '" y="' + mt + '" width="' + (6 * xs) + '" height="' + ph + '" fill="#0b1638" opacity=".045"/>' +
        '<rect x="' + X(di * 24 + 18) + '" y="' + mt + '" width="' + (6 * xs) + '" height="' + ph + '" fill="#0b1638" opacity=".045"/>';
    });
    if (res) {
      var m = upto == null ? n : upto, bw = xs * .86;
      for (var i = 0; i < m; i++) {
        var o = res.hours[i], acc = 0, x = X(i) + (xs - bw) / 2;
        STACK.forEach(function (t) {
          var val = o.prod[t] || 0; if (val <= 0) return;
          s += '<rect x="' + x.toFixed(2) + '" y="' + Y(acc + val).toFixed(2) + '" width="' + bw.toFixed(2) + '" height="' + (val / top * ph).toFixed(2) + '" fill="' + COL[t] + '"/>';
          acc += val;
        });
        if (o.dis > 0) { s += '<rect x="' + x.toFixed(2) + '" y="' + Y(acc + o.dis).toFixed(2) + '" width="' + bw.toFixed(2) + '" height="' + (o.dis / top * ph).toFixed(2) + '" fill="' + COL.bat + '"/>'; acc += o.dis; }
        if (o.short > 0) s += '<rect x="' + x.toFixed(2) + '" y="' + Y(o.need).toFixed(2) + '" width="' + bw.toFixed(2) + '" height="' + (o.short / top * ph).toFixed(2) + '" fill="' + COL.short + '" opacity=".85"/>';
      }
      if (upto != null && upto < n) s += '<path d="M' + X(upto) + ' ' + mt + 'V' + (mt + ph) + '" stroke="#1d2433" stroke-width="1.5"/>';
    }
    var dpath = '';
    for (var k = 0; k < n; k++) {
      var y = Y(NEED[k % 24]).toFixed(2);
      dpath += (k ? 'H' + X(k).toFixed(2) + 'V' : 'M' + X(0) + ' ') + y;
    }
    dpath += 'H' + X(n);
    s += '<path d="' + dpath + '" fill="none" stroke="#1d2433" stroke-width="2.2" stroke-linejoin="round"/>';
    chartEl.innerHTML = '<svg viewBox="0 0 ' + CW + ' ' + CH + '" role="img" aria-label="시간별 전기 그래프">' + s + '</svg>';
  }
  var chartW = 0;
  if (window.ResizeObserver) new ResizeObserver(function () {
    var w = chartEl.clientWidth;
    if (w && w !== chartW) { chartW = w; drawChart(running ? step : undefined); }
  }).observe(chartEl);

  function showTotals() {
    var el = document.getElementById('totals');
    var items = ['<span><i class="line"></i>마을에 필요한 전기</span>'];
    if (res) {
      var sum = {}, dis = 0, short = 0;
      res.hours.forEach(function (o) {
        for (var t in o.prod) sum[t] = (sum[t] || 0) + o.prod[t];
        dis += o.dis; short += o.short;
      });
      STACK.slice().reverse().forEach(function (t) {
        if (sum[t] > 0) items.push('<span><i style="background:' + COL[t] + '"></i>' + B[t].n + ' <b>' + Math.round(sum[t]) + '</b></span>');
      });
      if (dis > 0) items.push('<span><i style="background:' + COL.bat + '"></i>저장했다 쓴 전기 <b>' + Math.round(dis) + '</b></span>');
      if (short > 0) items.push('<span><i style="background:' + COL.short + '"></i>모자란 전기 <b>' + Math.round(short) + '</b></span>');
    }
    el.innerHTML = items.join('');
  }

  /* ---------- 결과와 힌트 ---------- */
  function result() {
    var shorts = res.hours.filter(function (o) { return o.short > 0; });
    if (!shorts.length) {
      if (stage === 'free') { say('전기가 한 번도 끊기지 않았어요. 🎉', 'ok'); return; }
      cleared[stage] = true; showStageMarks(); if (track) track.done('town', KEYS[stage]);
      say('성공! 전기가 한 번도 끊기지 않았어요. 🎉<br><span style="font-weight:600">' + STAGES[stage].done + '</span>', 'ok');
      document.getElementById('next').hidden = stage >= STAGES.length - 1;
      return;
    }
    // 정전된 시간을 날마다 묶어서 보여 주기
    var parts = [];
    days().forEach(function (d, di) {
      var hs = shorts.filter(function (o) { return o.di === di; }).map(function (o) { return o.h; });
      if (!hs.length) return;
      var ranges = [], a = hs[0], b = hs[0];
      for (var i = 1; i <= hs.length; i++) {
        if (i < hs.length && hs[i] === b + 1) { b = hs[i]; continue; }
        ranges.push(a === b ? a + '시' : a + '~' + b + '시');
        if (i < hs.length) { a = b = hs[i]; }
      }
      parts.push((days().length > 1 ? DAYS[d].ico + ' ' + DAYS[d].s + ' ' : '') + ranges.join(', '));
    });
    say('<span class="r">전기가 끊긴 때</span>: ' + parts.join(' / ') + '<br><span style="font-weight:600">' + hint(shorts) + '</span>', 'bad');
  }
  function hint(shorts) {
    var has = {}; list().forEach(function (b) { has[b.t] = true; });
    // 어느 날씨에서 모자랐는지가 먼저, 맑은 날이면 밤인지 낮인지
    var amt = { night: 0, cloud: 0, calm: 0, other: 0 };
    shorts.forEach(function (o) {
      if (o.d === 'calm' && has.wind) amt.calm += o.short;
      else if ((o.d === 'cloud' || o.d === 'rain') && has.solar) amt.cloud += o.short;
      else if (o.h < 6 || o.h >= 18) amt.night += o.short;
      else amt.other += o.short;
    });
    var k = Object.keys(amt).sort(function (a, b) { return amt[b] - amt[a]; })[0];
    if (k === 'calm') return '바람이 없으면 풍력 발전기가 거의 멈춰요.';
    if (k === 'cloud') return '흐리면 햇빛이 약해서 태양광이 많이 줄어요.';
    if (k === 'night') return has.solar ? '해가 지면 태양광은 전기를 만들지 못해요.' : '밤에도 전기를 만들거나, 낮에 남는 전기를 모아 둬야 해요.';
    return '전기를 더 만들어야 해요.';
  }
  function showStageMarks() {
    stageEl.querySelectorAll('button').forEach(function (b) {
      var k = b.dataset.s === 'free' ? 'free' : +b.dataset.s;
      b.textContent = (k === 'free' ? '자유' : (k + 1) + '단계') + (cleared[k] ? ' ✓' : '');
    });
  }

  document.getElementById('next').addEventListener('click', function () {
    if (stage !== 'free' && stage < STAGES.length - 1) { stage++; showStage(); }
  });
  document.getElementById('clearAll').addEventListener('click', function () {
    if (running) return;
    grid.forEach(function (row) { for (var c = 0; c < COLS; c++) row[c] = null; });
    changed(); say('');
  });

  showDesc(); drawBuildings(); showStage();
})();
