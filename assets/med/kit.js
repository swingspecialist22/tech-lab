/* 기술 실습실 · 생명기술 › 미래 병원 (네 게임이 함께 쓰는 것). 그림 함수는 재료 공방 것을 그대로 쓴다. 좌표 700×504 */
export { W, H, TAU, clamp, ease, mix, begin, tx, pill, P2, box, poly, line, dot, fill, star, tiny, zz, kid } from '../mat/art.js';
import { zz } from '../mat/art.js';
export const small = g => zz(g, 1) > 22; // 휴대폰처럼 판이 작아서 글씨가 그림보다 커 보일 때: 글을 줄인다
export const INK = '#33413f';
export const rnd = (a, b) => a + Math.random() * (b - a), pickOne = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/* 상태 막대. goal: 별을 받는 자리(%) */
export const meter = (name, v, goal) => `<div class="md-m" style="--c:${v >= goal ? '#15803d' : v >= goal / 2 ? '#c2620c' : '#b91c1c'}"><span>${name}</span><b>${Math.round(v)}%</b><div><i style="width:${v}%"></i><u style="left:${goal}%"></u></div><small>⭐ ${goal}%부터</small></div>`;
export const choice = (f, list, on, dis) => `<div class="md-opt">${list.map(([k, n]) => `<button data-do="${f} ${k}" class="${String(on) === String(k) ? 'on' : ''}"${dis ? ' disabled' : ''}>${n}</button>`).join('')}</div>`;
