/* 기술 실습실 · 왼쪽 목록
   단원은 모두 접혀 있고, 실습 화면에서는 그 실습이 든 단원만 펼쳐집니다(한 번에 하나).
   새 활동은 해당 단원의 groups 안에 한 줄, 새 단원은 UNITS에 한 덩어리를 추가하면 됩니다. */
(function () {
  var HOME = { href: 'index.html', label: '처음 화면', icon: 'home' };
  var UNITS = [
    { name: '정투상도', icon: 'cube', groups: [
      { name: '살펴보기', items: [
        { href: 'ortho/glassbox.html', label: '유리 상자 펼치기' },
        { href: 'ortho/compare.html', label: '돌려 보며 비교하기' }
      ] },
      { name: '실습', items: [
        { href: 'ortho/build.html', label: '쌓으며 도면 보기' },
        { href: 'ortho/draw.html', label: '빠진 도면 그리기' },
        { href: 'ortho/drawall.html', label: '세 도면 모두 그리기' },
        { href: 'ortho/match.html', label: '도면 보고 입체 찾기' }
      ] }
    ] },
    { name: '발명', icon: 'bulb', groups: [
      { name: '실습', items: [
        { href: 'invent/standard.html', label: '표준이 사라진 날' },
        { href: 'invent/scamper.html', label: '스캠퍼 발명 공방' },
        { href: 'invent/rope.html', label: '줄 없는 줄넘기 만들기' },
        { href: 'invent/patent.html', label: '특허 받기' }
      ] }
    ] },
    { name: '재료', icon: 'layers', groups: [
      { name: '실습', items: [
        { href: 'material/lab.html', label: '재료 공방' }
      ] }
    ] },
    { name: '건설', icon: 'build', groups: [
      { name: '실습', items: [
        { href: 'construct/quake.html', label: '지진에 견디는 건물' },
        { href: 'construct/order.html', label: '건물 짓는 순서' },
        { href: 'construct/road.html', label: '산 넘어 도로 내기' },
        { href: 'construct/city.html', label: '탄소 제로 도시 만들기' },
        { href: 'construct/sea.html', label: '해저 터널 뚫기' },
        { href: 'construct/time.html', label: '시간 여행 건축가' }
      ] }
    ] },
    { name: '에너지', icon: 'bolt', groups: [
      { name: '실습', items: [
        { href: 'energy/town.html', label: '우리 마을 전기 만들기' },
        { href: 'energy/solar.html', label: '태양광 패널 실험' },
        { href: 'energy/wind.html', label: '풍력 발전기 실험' }
      ] }
    ] },
    { name: '수송', icon: 'drone', groups: [
      { name: '실습', items: [
        { href: 'transport/drone.html', label: '드론 띄우기' },
        { href: 'transport/make.html', label: '드론 만들기' },
        { href: 'transport/code.html', label: '드론 코딩' },
        { href: 'transport/taxi.html', label: '자율주행 택시 회사' },
        { href: 'transport/taxi-code.html', label: '자율주행 택시 코딩' }
      ] }
    ] },
    { name: '생명기술', icon: 'dna', groups: [
      { name: '실습', items: [
        { href: 'bio/lab.html', label: '생명공학 연구소' },
        { href: 'bio/hospital.html', label: '미래 병원' }
      ] }
    ] },
    { name: '정보통신', icon: 'wave', groups: [
      { name: '실습', items: [
        { href: 'ict/ai-detective.html', label: 'AI 탐정 사무소' }
      ] }
    ] },
    { name: '아두이노', icon: 'plug', groups: [
      { name: '실습', items: [
        { href: 'arduino/lab.html', label: '아두이노 실습' },
        { href: 'arduino/robot.html', label: '라인 트레이서 로봇' },
        { href: 'arduino/farm.html', label: '스마트팜' }
      ] }
    ] },
    { name: '라즈베리파이', icon: 'cpu', groups: [
      { name: '살펴보기', items: [
        { href: 'rpi/intro.html', label: '라즈베리파이 살펴보기' }
      ] },
      { name: '실습', items: [
        { href: 'rpi/lab.html', label: '파이썬으로 부품 제어' },
        { href: 'rpi/ai.html', label: 'AI 카메라 프로젝트' },
        { href: 'rpi/rover.html', label: 'AI 자율주행 로봇' }
      ] }
    ] },
    { name: '융합 기술', icon: 'rocket', groups: [
      { name: '실습', items: [
        { href: 'fusion/mars.html', label: '화성 기지 살아남기' }
      ] }
    ] }
  ];

  // 얇은 선 아이콘
  var PATHS = {
    home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
    cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
    bulb: 'M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v1h5v-1c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3.5z',
    layers: 'M12 3.5 20.5 8 12 12.5 3.5 8zM3.5 12.2 12 16.7l8.5-4.5M3.5 16.4 12 20.9l8.5-4.5',
    build: 'M5 21V5l8-2v18M13 9h6v12M3 21h18M8 8.5h2M8 12.5h2M8 16.5h2M16 13v.01M16 17v.01',
    bolt: 'M13 3 5 13.5h6L10 21l9-10.5h-6.5z',
    drone: 'M9.5 9.5h5v5h-5zM9.5 9.5 7.3 7.3M14.5 9.5l2.2-2.2M9.5 14.5l-2.2 2.2M14.5 14.5l2.2 2.2M8 5.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M21 5.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M8 18.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M21 18.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
    dna: 'M7 3c0 6 10 6 10 12 0 2.5-1.5 4.5-3.5 6M17 3c0 6-10 6-10 12 0 2.5 1.5 4.5 3.5 6M8.3 6h7.4M8.3 17.5h7.4M10 9h4M10 14.5h4',
    wave: 'M3.5 9.5a12 12 0 0 1 17 0M6.5 12.8a7.7 7.7 0 0 1 11 0M9.4 16a3.6 3.6 0 0 1 5.2 0M12 19v.01',
    plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
    cpu: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
    rocket: 'M12 3c3.2 2.3 4.6 5.6 4.6 9.2L15 15.5H9l-1.6-3.3C7.4 8.6 8.8 5.3 12 3zM13.5 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0M7.6 12.5 5 15.5V19l4-2M16.4 12.5 19 15.5V19l-4-2M12 18.5V21',
    side: 'M6 5h12a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5v-9A2.5 2.5 0 0 1 6 5zM7.5 9v6',
    back: 'M14.5 5.5 8 12l6.5 6.5',
    next: 'M9.5 5.5 16 12l-6.5 6.5',
    share: 'M12 15V4M7.5 8 12 3.5 16.5 8M4.5 13.5V18A2 2 0 0 0 6.5 20h11a2 2 0 0 0 2-2v-4.5'
  };
  function ico(k) {
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + PATHS[k] + '"/></svg>';
  }

  var me = document.currentScript;
  var root = new URL('../', me.src);
  function norm(p) {
    p = p.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '');
    return p.length > 1 ? p.replace(/\/$/, '') : p;
  }
  var here = norm(location.pathname);

  var side = document.getElementById('side');
  if (!side) return;
  function link(m, lead) {
    var url = new URL(m.href, root);
    var on = norm(url.pathname) === here;
    return { on: on, html: '<a href="' + url.href + '"' + (on ? ' class="on" aria-current="page"' : '') + '>' + lead +
      '<span>' + m.label + '</span></a>' };
  }

  var list = [HOME], at = 0, curUnit = '';
  var home = link(HOME, ico(HOME.icon));
  var units = UNITS.map(function (u) {
    var n = 0, body = '', has = false, count = 0;
    u.groups.forEach(function (g) {
      body += '<div class="nav-sub">' + g.name + '</div>';
      g.items.forEach(function (m) {
        var l = link(m, '<span class="num">' + (++n) + '</span>');
        list.push(m); if (l.on) { has = true; at = list.length - 1; }
        body += l.html; count++;
      });
    });
    if (has) curUnit = u.name;
    return { u: u, body: body, has: has, count: count };
  });

  var html = '<a class="brand" href="' + new URL('index.html', root).href + '"><img src="' + new URL('assets/icon.svg', root).href + '" width="26" height="26" alt=""><span>기술 실습실</span></a><nav class="nav">' + home.html;
  units.forEach(function (x) {
    html += '<details class="nu' + (x.has ? ' has-on' : '') + '" data-unit="' + x.u.name + '"' + (x.has ? ' open' : '') + '>' +
      '<summary>' + ico(x.u.icon) + '<span class="nu-name">' + x.u.name + '</span>' +
      '<span class="cnt">' + x.count + '</span><span class="chev" aria-hidden="true"></span></summary>' +
      '<div class="nu-body">' + x.body + '</div></details>';
  });
  html += '</nav>';
  side.innerHTML = html;

  // 한 번에 한 단원만 펼치기
  var all = side.querySelectorAll('details.nu');
  Array.prototype.forEach.call(all, function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      Array.prototype.forEach.call(all, function (o) { if (o !== d) o.open = false; });
    });
  });

  // 위쪽 줄: 목록 접기, 앞뒤 실습으로 가기, 지금 화면 이름, 주소 나누기
  var app = document.querySelector('.app');
  if (!curUnit && !home.on) at = -1;
  function step(m, k, word) {
    if (!m) return '<span class="ib" aria-disabled="true">' + ico(k) + '</span>';
    return '<a class="ib step" href="' + new URL(m.href, root).href + '" title="' + word + ': ' + m.label + '" aria-label="' + word + ': ' + m.label + '">' + ico(k) + '</a>';
  }
  var h1 = document.querySelector('.page-h h1'), name = at < 0 ? (h1 ? h1.textContent : document.title) : list[at].label;
  var bar = document.createElement('header');
  bar.className = 'topline';
  bar.innerHTML = '<button class="ib side-toggle" type="button" title="목록 접기·펴기" aria-label="목록 접기·펴기">' + ico('side') + '</button>' +
    step(at < 0 ? HOME : list[at - 1], 'back', '이전') + step(at < 0 ? null : list[at + 1], 'next', '다음') +
    '<div class="crumb">' + (curUnit ? '<span>' + curUnit + '</span><i>/</i>' : '') + name + '</div>' +
    (at < 0 ? '' : '<button class="ib share" type="button" title="이 화면 주소 나누기" aria-label="이 화면 주소 나누기">' + ico('share') + '</button>');
  document.body.insertBefore(bar, document.body.firstChild);
  Array.prototype.forEach.call(document.querySelectorAll('[data-ico]'), function (e) { e.innerHTML = ico(e.getAttribute('data-ico')); });
  if (at >= 0) bar.querySelector('.share').addEventListener('click', function () {
    import(new URL('assets/track/qr.js', root).href).then(function (m) { m.share(at ? name : '기술 실습실', location.origin + location.pathname); }).catch(function () {});
  });

  var narrow = window.matchMedia('(max-width: 900px)');
  try { if (!narrow.matches && localStorage.getItem('tl-side') === 'hidden') app.classList.add('side-hidden'); } catch (e) {}
  bar.querySelector('.side-toggle').addEventListener('click', function () {
    if (narrow.matches) { app.classList.toggle('side-open'); return; }
    app.classList.toggle('side-hidden');
    try { localStorage.setItem('tl-side', app.classList.contains('side-hidden') ? 'hidden' : ''); } catch (e) {}
  });
  // 수업 코드와 완수 기록 (주소가 비어 있으면 아무것도 보이지 않음)
  import(new URL('assets/track/track.js', root).href).catch(function () {});

  var scrim = document.querySelector('.scrim');
  if (scrim) scrim.addEventListener('click', function () { app.classList.remove('side-open'); });
})();
