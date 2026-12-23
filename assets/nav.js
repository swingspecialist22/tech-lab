/* 기술 실습실 · 왼쪽 목록
   단원은 접혀 있고, 지금 보는 단원만 펼쳐집니다(한 번에 하나).
   새 활동은 해당 단원의 groups 안에 한 줄, 새 단원은 UNITS에 한 덩어리를 추가하면 됩니다. */
(function () {
  var HOME = { href: 'index.html', label: '처음 화면', icon: '🏠' };
  var UNITS = [
    { name: '정투상도', icon: '📐', groups: [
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
    { name: '건설', icon: '🏗️', groups: [
      { name: '실습', items: [
        { href: 'construct/quake.html', label: '지진에 견디는 건물' },
        { href: 'construct/order.html', label: '건물 짓는 순서' },
        { href: 'construct/road.html', label: '산 넘어 도로 내기' }
      ] }
    ] },
    { name: '에너지', icon: '⚡', groups: [
      { name: '실습', items: [
        { href: 'energy/town.html', label: '우리 마을 전기 만들기' },
        { href: 'energy/solar.html', label: '태양광 패널 실험' },
        { href: 'energy/wind.html', label: '풍력 발전기 실험' }
      ] }
    ] },
    { name: '아두이노', icon: '🔌', groups: [
      { name: '실습', items: [
        { href: 'arduino/lab.html', label: '아두이노 실습' },
        { href: 'arduino/robot.html', label: '라인 트레이서 로봇' },
        { href: 'arduino/farm.html', label: '스마트팜' }
      ] }
    ] },
    { name: '라즈베리파이', icon: '🍓', groups: [
      { name: '살펴보기', items: [
        { href: 'rpi/intro.html', label: '라즈베리파이 살펴보기' }
      ] },
      { name: '실습', items: [
        { href: 'rpi/lab.html', label: '파이썬으로 부품 제어' },
        { href: 'rpi/ai.html', label: 'AI 카메라 프로젝트' },
        { href: 'rpi/rover.html', label: 'AI 자율주행 로봇' }
      ] }
    ] }
  ];

  var LOGO = '<svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">' +
    '<path d="M16 3 28 10 16 17 4 10z" fill="#f7d6aa"/>' +
    '<path d="M16 17v12L4 22V10z" fill="#bcd0f7"/>' +
    '<path d="M16 17 28 10v12L16 29z" fill="#b0e0ca"/>' +
    '<path d="M16 3 28 10v12L16 29 4 22V10zM4 10l12 7 12-7M16 17v12" fill="none" stroke="#1d2433" stroke-width="1.7" stroke-linejoin="round"/></svg>';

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

  var saved = '';
  try { saved = localStorage.getItem('tl-unit') || ''; } catch (e) {}
  var curSec = '';
  var home = link(HOME, '<span class="ico">' + HOME.icon + '</span>');
  var units = UNITS.map(function (u) {
    var n = 0, body = '', has = false, count = 0;
    u.groups.forEach(function (g) {
      body += '<div class="nav-sub">' + g.name + '</div>';
      g.items.forEach(function (m) {
        var l = link(m, '<span class="num">' + (++n) + '</span>');
        if (l.on) has = true;
        body += l.html; count++;
      });
    });
    if (has) curSec = u.icon + ' ' + u.name;
    return { u: u, body: body, has: has, count: count };
  });
  // 펼칠 단원: 지금 보는 단원 → 마지막으로 연 단원 → 첫 단원
  var openName = (units.filter(function (x) { return x.has; })[0] || {}).u;
  openName = openName ? openName.name : (UNITS.some(function (u) { return u.name === saved; }) ? saved : UNITS[0].name);

  var html = '<a class="brand" href="' + new URL('index.html', root).href + '">' + LOGO + '<span>기술 실습실</span></a><nav class="nav">' + home.html;
  units.forEach(function (x) {
    html += '<details class="nu' + (x.has ? ' has-on' : '') + '" data-unit="' + x.u.name + '"' + (x.u.name === openName ? ' open' : '') + '>' +
      '<summary><span class="ico">' + x.u.icon + '</span><span class="nu-name">' + x.u.name + '</span>' +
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
      try { localStorage.setItem('tl-unit', d.getAttribute('data-unit')); } catch (e) {}
    });
  });

  var app = document.querySelector('.app');
  var main = document.querySelector('.main');
  var bar = document.createElement('div');
  bar.className = 'topline';
  bar.innerHTML = '<button class="side-toggle" type="button" aria-label="목록 열기·닫기">☰</button>' +
    (curSec ? '<span class="crumb">' + curSec + '</span>' : '');
  main.insertBefore(bar, main.firstChild);

  var narrow = window.matchMedia('(max-width: 900px)');
  try { if (!narrow.matches && localStorage.getItem('tl-side') === 'hidden') app.classList.add('side-hidden'); } catch (e) {}
  bar.querySelector('button').addEventListener('click', function () {
    if (narrow.matches) { app.classList.toggle('side-open'); return; }
    app.classList.toggle('side-hidden');
    try { localStorage.setItem('tl-side', app.classList.contains('side-hidden') ? 'hidden' : ''); } catch (e) {}
  });
  // 수업 코드와 완수 기록 (주소가 비어 있으면 아무것도 보이지 않음)
  import(new URL('assets/track/track.js', root).href).catch(function () {});

  var scrim = document.querySelector('.scrim');
  if (scrim) scrim.addEventListener('click', function () { app.classList.remove('side-open'); });
})();
