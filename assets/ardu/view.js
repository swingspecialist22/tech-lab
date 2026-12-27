/* 기술 실습실 · 아두이노 회로판 조작 (부품 놓기·옮기기, 전선 잇기, 실행 중 모습) */
import { P, NC, ROWS, RAILS, PINS, nodePos, allHoles, legNodes, KINDS } from './circuit.js';
import { boardSVG, partSVG, wireSVG } from './draw.js';

const WIRE_COLS = ['#2f7fd6', '#f08a00', '#16a34a', '#9333ea', '#0ea5b7', '#d946ef'];
const isHole = id => /^[a-j]\d+$/.test(id);
const isGnd = id => /^GND|^(T|B)-/.test(id);
const isPlus = id => /^(5V|3V3|VIN)|^(T|B)\+/.test(id);
let seq = 0;
export const uid = () => 'x' + Date.now().toString(36) + (seq++).toString(36);

// 같은 줄로 이어진 구멍들(밝게 표시용)
function stripOf(id) {
  const m = /^(T\+|T-|B-|B\+|[a-j])(\d+)$/.exec(id);
  if (!m) return [id];
  if (RAILS.includes(m[1])) return Array.from({ length: NC }, (_, i) => m[1] + (i + 1));
  const top = ROWS.indexOf(m[1]) < 5;
  return ROWS.slice(top ? 0 : 5, top ? 5 : 10).map(r => r + m[2]);
}

// opt.board: 보드 그림(SVG 글), opt.label: 화면 읽기용 이름. 핀 목록은 circuit.js의 PINS(usePins로 바꿀 수 있음)
export function createView(host, ckt, cb, opt = {}) {
  const NODES = [...allHoles(), ...PINS.map(p => p.id)].map(id => Object.assign({ id }, nodePos(id)));
  host.innerHTML = `<svg class="ckt" viewBox="0 0 560 575" role="img" aria-label="${opt.label || '아두이노와 브레드보드'}">` +
    '<defs><filter id="blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>' +
    '<radialGradient id="potMetal" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fafbfc"/><stop offset=".55" stop-color="#cfd4da"/><stop offset="1" stop-color="#959ea9"/></radialGradient></defs>' +
    `<g>${opt.board || boardSVG()}</g><g class="g-hl"></g><g class="g-parts"></g><g class="g-wires"></g><g class="g-ui"></g></svg>`;
  const svg = host.querySelector('svg');
  const [gHl, gParts, gWires, gUi] = ['.g-hl', '.g-parts', '.g-wires', '.g-ui'].map(s => svg.querySelector(s));
  let sel = null, tool = null, pending = null, drag = null, running = false, hover = null, mouse = null;
  let refs = new Map();
  let base = 0, zf = 1;
  const size = () => { svg.style.width = base ? Math.round(base * zf) + 'px' : (zf * 100) + '%'; };

  const cap = e => { try { svg.setPointerCapture(e.pointerId); } catch (er) { /* 합성 이벤트 */ } };
  const toSvg = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
  function nearest(x, y, max = 13, holesOnly = false) {
    let best = null, bd = max;
    for (const n of NODES) {
      if (holesOnly && !isHole(n.id)) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  function occupied(skip) {
    const m = new Map();
    ckt.parts.forEach(p => { if (p === skip) return; (legNodes(p) || []).forEach(n => m.set(n, { kind: 'part', id: p.id })); });
    ckt.wires.forEach(w => { m.set(w.a, { kind: 'wire', id: w.id }); m.set(w.b, { kind: 'wire', id: w.id }); });
    return m;
  }
  function valid(p) {
    const L = legNodes(p);
    if (!L) return false;
    const occ = occupied(p);
    return L.every(n => !occ.has(n));
  }
  // 누른 곳 가까이에 있는 전선 끝
  function wireEndAt(x, y, max = 10) {
    let best = null, bd = max;
    for (const w of ckt.wires) for (const k of ['a', 'b']) {
      const p = nodePos(w[k]); if (!p) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = { w, k }; }
    }
    return best;
  }
  function autoColor(a, b) {
    if (isGnd(a) || isGnd(b)) return '#26292e';
    if (isPlus(a) || isPlus(b)) return '#e5484d';
    return WIRE_COLS[ckt.wires.length % WIRE_COLS.length];
  }

  function render() {
    gParts.innerHTML = ckt.parts.map(p => `<g class="part${sel && sel.id === p.id ? ' sel' : ''}${drag && drag.part === p && drag.bad ? ' bad' : ''}" data-part="${p.id}">${partSVG(p)}</g>`).join('');
    gWires.innerHTML = ckt.wires.map(w => wireSVG(w, sel && sel.id === w.id)).join('');
    refs = new Map();
    gParts.querySelectorAll('[data-part]').forEach(g => refs.set(g.dataset.part, {
      g, glow: g.querySelector('.glow'), body: g.querySelectorAll('.body'), burn: g.querySelector('.burn'),
      waves: g.querySelector('.waves'), horn: g.querySelector('.horn'), cap: g.querySelector('.cap'),
      ping: g.querySelectorAll('.ping'), dome: g.querySelector('.dome'), walk: g.querySelector('.walk'), sv1: g.querySelector('.sv1'), sv2: g.querySelector('.sv2')
    }));
    drawUi();
    if (lastLive) live(lastLive.res, lastLive.ledL);
  }
  function drawUi() {
    let s = '';
    const show = pending || hover;
    if (show) stripOf(show).forEach(id => { const p = nodePos(id); s += `<circle cx="${p.x}" cy="${p.y}" r="6.5" fill="none" stroke="#22c55e" stroke-width="2"/>`; });
    gHl.innerHTML = s;
    let u = '';
    if (pending) {
      const a = nodePos(pending);
      u += `<circle cx="${a.x}" cy="${a.y}" r="8" fill="#3457d5" fill-opacity=".25" stroke="#3457d5" stroke-width="2"/>`;
      if (mouse) u += `<path d="M${a.x} ${a.y}L${mouse.x.toFixed(1)} ${mouse.y.toFixed(1)}" stroke="#3457d5" stroke-width="2.5" stroke-dasharray="5 4"/>`;
    }
    if (tool && hover && isHole(hover)) {
      const m = /^([a-j])(\d+)$/.exec(hover);
      const ghost = Object.assign({ id: 'ghost', type: tool.type, col: +m[2], row: m[1], flip: false }, tool);
      const span = Math.max(...KINDS[tool.type].legs.map(l => l[0]));
      ghost.col = Math.min(ghost.col, NC - span);
      u += `<g opacity=".45" pointer-events="none">${partSVG(ghost)}</g>`;
    }
    gUi.innerHTML = u;
  }
  function select(s) { sel = s; pending = null; render(); cb.onSelect(sel); }

  function place(n) {
    if (!n || !isHole(n.id)) { cb.msg('브레드보드 구멍을 눌러 놓을 곳을 정하세요.'); return; }
    const m = /^([a-j])(\d+)$/.exec(n.id), span = Math.max(...KINDS[tool.type].legs.map(l => l[0]));
    const p = Object.assign({ id: uid(), type: tool.type, col: Math.min(+m[2], NC - span), row: m[1], flip: false }, tool);
    if (p.type === 'btn' && p.row === 'j') p.row = 'i';
    if (!valid(p)) { cb.msg('다리가 다른 부품이나 전선과 겹쳐요. 다른 곳을 누르세요.'); return; }
    ckt.parts.push(p);
    tool = null; cb.onTool(null);
    select({ kind: 'part', id: p.id });
    cb.onChange();
  }
  function tapNode(pt) {
    const n = nearest(pt.x, pt.y);
    if (tool) { place(n); return; }
    if (!n) { pending = null; hover = null; select(null); cb.msg(''); return; }
    const occ = occupied().get(n.id);
    if (!pending) {
      if (occ) { select({ kind: occ.kind, id: occ.id }); return; }
      sel = null; cb.onSelect(null);
      pending = n.id; render();
      cb.msg('이을 곳을 누르세요. 같은 곳을 다시 누르면 취소돼요.');
      return;
    }
    if (n.id === pending) { pending = null; render(); cb.msg(''); return; }
    if (occ) { cb.msg('그 구멍은 이미 쓰고 있어요. 빈 구멍을 누르세요.'); return; }
    ckt.wires.push({ id: uid(), a: pending, b: n.id, color: autoColor(pending, n.id) });
    pending = null; cb.msg('');
    render(); cb.onChange();
  }

  svg.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const pt = toSvg(e);
    // 부품·전선 아래에 빈 구멍이 바로 있으면 구멍을 먼저(전선 시작)
    const near = nearest(pt.x, pt.y, 6), free = near && !occupied().has(near.id);
    const pe = !free && e.target.closest('[data-part]'), we = !free && e.target.closest('[data-wire]');
    // 전선 끝을 끌어 다른 구멍·핀으로 옮기기 (그냥 누르면 전선 고르기)
    // (실행 중 버튼을 누를 때는 버튼이 먼저)
    const pressing = running && pe && ckt.parts.some(x => x.id === pe.dataset.part && x.type === 'btn');
    const grab = !free && !tool && !pending && !pressing && wireEndAt(pt.x, pt.y);
    if (grab) {
      const occ = occupied(); occ.delete(grab.w[grab.k]);
      drag = { end: grab, from: grab.w[grab.k], occ, cx: e.clientX, cy: e.clientY, moved: false };
      cap(e);
      e.preventDefault();
      return;
    }
    if (pe && !tool && !pending) {
      const p = ckt.parts.find(x => x.id === pe.dataset.part);
      if (running && p.type === 'btn') { p.pressed = true; drag = { press: p }; cap(e); cb.onLive(); live(lastLive?.res, lastLive?.ledL); return; }
      drag = { part: p, sx: pt.x, sy: pt.y, col0: p.col, row0: p.row, moved: false };
      cap(e);
      e.preventDefault();
      return;
    }
    if (we && !tool && !pending) { drag = { wire: we.dataset.wire, cx: e.clientX, cy: e.clientY }; return; }
    drag = { tap: true, cx: e.clientX, cy: e.clientY };
  });
  // 손가락으로 부품을 끌 때 화면이 스크롤되지 않게
  svg.addEventListener('touchstart', e => { if (drag && (drag.part || drag.press || drag.end)) e.preventDefault(); }, { passive: false });
  svg.addEventListener('pointermove', e => {
    const pt = toSvg(e);
    if (drag && drag.end) {
      if (!drag.moved && Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy) < 6) return;
      drag.moved = true;
      // 가장 가까운 빈 구멍·핀에 붙여 미리 보여 줌(쓰는 곳과 전선의 다른 끝은 건너뜀).
      // 근처에 놓을 곳이 없으면 원래 자리로 돌아가 보임 → 거기서 놓으면 그대로
      const { w, k } = drag.end, other = w[k === 'a' ? 'b' : 'a'];
      let best = null, bd = 16;
      for (const n of NODES) {
        if (n.id === other || drag.occ.has(n.id)) continue;
        const d = Math.hypot(n.x - pt.x, n.y - pt.y);
        if (d < bd) { bd = d; best = n; }
      }
      const to = best ? best.id : drag.from;
      drag.pt = pt;
      if (to !== w[k] || hover !== (best && best.id)) { w[k] = to; hover = best ? best.id : null; render(); }
      return;
    }
    if (drag && drag.part) {
      const p = drag.part, dx = pt.x - drag.sx, dy = pt.y - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      const a = nodePos(drag.row0 + drag.col0), n = nearest(a.x + dx, a.y + dy, 40, true);
      if (n) {
        const m = /^([a-j])(\d+)$/.exec(n.id);
        const span = Math.max(...KINDS[p.type].legs.map(l => l[0]));
        p.row = p.type === 'btn' && m[1] === 'j' ? 'i' : m[1];
        p.col = Math.min(+m[2], NC - span);
        drag.bad = !valid(p);
        render();
      }
      return;
    }
    if (e.pointerType === 'mouse' && !drag) {
      const n = nearest(pt.x, pt.y);
      const h = n ? n.id : null;
      mouse = pt;
      if (h !== hover && cb.onHover) cb.onHover(h);
      if (h !== hover || pending || tool) { hover = h; drawUi(); }
    }
  });
  const end = (e, cancel) => {
    const d = drag; drag = null;
    if (!d) return;
    if (d.press) { d.press.pressed = false; cb.onLive(); live(lastLive?.res, lastLive?.ledL); return; }
    if (d.end) {
      const { w, k } = d.end;
      if (!d.moved) { select(sel && sel.id === w.id ? null : { kind: 'wire', id: w.id }); return; }
      hover = null;
      if (cancel) { w[k] = d.from; render(); return; }
      sel = { kind: 'wire', id: w.id }; cb.onSelect(sel);
      render();
      if (w[k] !== d.from) { cb.msg(''); cb.onChange(); return; }
      const n = d.pt && nearest(d.pt.x, d.pt.y, 12);
      if (n && n.id !== d.from && d.occ.has(n.id)) cb.msg('그 자리는 이미 쓰고 있어요. 빈 구멍이나 핀에 놓으세요.');
      return;
    }
    if (d.part) {
      if (d.moved) {
        if (cancel || !valid(d.part)) { d.part.col = d.col0; d.part.row = d.row0; if (!cancel) cb.msg('거기에는 놓을 수 없어요. 다리가 겹치거나 판 밖이에요.'); }
        sel = { kind: 'part', id: d.part.id }; cb.onSelect(sel);
        render(); cb.onChange();
      } else select(sel && sel.id === d.part.id ? null : { kind: 'part', id: d.part.id });
      return;
    }
    if (cancel || Math.hypot(e.clientX - d.cx, e.clientY - d.cy) > 8) return;
    if (d.wire) { select(sel && sel.id === d.wire ? null : { kind: 'wire', id: d.wire }); return; }
    tapNode(toSvg(e));
  };
  svg.addEventListener('pointerup', e => end(e, false));
  svg.addEventListener('pointercancel', e => end(e, true));
  svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && hover) { hover = null; mouse = null; if (cb.onHover) cb.onHover(null); drawUi(); } });

  /* 실행 중 모습 */
  let lastLive = null;
  function live(res, ledL) {
    lastLive = { res, ledL };
    const L = svg.querySelector('#ledL');
    const rgb = opt.ledRGB || '255,212,59';
    if (L) L.setAttribute('fill', ledL > 0 ? `rgba(${rgb},${0.35 + 0.65 * ledL})` : (opt.ledOff || '#5e5221'));
    for (const p of ckt.parts) {
      const r = refs.get(p.id);
      if (!r) continue;
      if (p.type === 'led') {
        const b = res && res.leds[p.id] ? res.leds[p.id].bright : 0;
        r.glow.setAttribute('opacity', (b * .9).toFixed(2));
        r.body.forEach(el => el.setAttribute('fill-opacity', (.72 + .28 * b).toFixed(2)));
        r.burn.setAttribute('opacity', p.over ? 1 : 0);
      } else if (p.type === 'buz') {
        const z = res && res.buz[p.id];
        r.waves.classList.toggle('on', !!(z && (z.freq || (opt.dcBuzz && z.dc))));
      } else if (p.type === 'servo') {
        const s = res && res.servo[p.id];
        if (s && s.power && s.angle != null) p.angle = s.angle;
        r.horn.style.transform = `rotate(${-(p.angle ?? 90)}deg)`;
      } else if (p.type === 'btn') {
        r.cap.setAttribute('fill', p.pressed ? '#e11d48' : '#2d333b');
        r.cap.setAttribute('r', p.pressed ? 12 : 14);
      } else if (p.type === 'sonic') {
        r.sv1.textContent = p.dist ?? 50;
        r.ping.forEach(el => el.classList.toggle('on', !!p.using));
      } else if (p.type === 'pir') {
        r.walk.classList.toggle('on', !!p.moving);
        const s = res && res.sense[p.id];
        r.dome.setAttribute('fill', p.moving && s && s.power ? '#fecaca' : '#f4f6f8');
      } else if (p.type === 'dht') {
        r.sv1.textContent = `${p.temp ?? 24}℃`;
        r.sv2.textContent = `💧${p.hum ?? 45}%`;
      }
    }
  }

  render();
  return {
    render, live, valid,
    get sel() { return sel; },
    select,
    setTool(t) { tool = t; pending = null; sel = null; cb.onSelect(null); render(); },
    setRunning(r) { running = r; },
    cancel() { pending = null; tool = null; render(); },
    // Esc: 잇던 전선 → 고른 부품 → 선택 순서로 하나씩 취소. 취소한 게 있으면 true
    escape() {
      if (pending) { pending = null; render(); cb.msg(''); return true; }
      if (tool) { tool = null; cb.onTool(null); render(); cb.msg(''); return true; }
      if (sel) { select(null); return true; }
      return false;
    },
    // 크기: base는 한 화면에 맞춘 너비(px, 0이면 칸 너비 그대로), z는 확대 배율
    setZoom(z) { zf = z; size(); },
    setBase(px) { base = px || 0; size(); }
  };
}
export { P };
