/* 기술 실습실 · 연습용 저장소. Firebase를 연결하기 전에 내 컴퓨터(localhost)에서만 쓴다.
   이 브라우저 안에만 저장되므로 다른 기기와 이어지지 않는다. 함수 모양은 fire.js와 같다. */
const K = 'tl-practice';
const load = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
const subs = new Set(), tell = () => subs.forEach(f => f());
const save = d => { localStorage.setItem(K, JSON.stringify(d)); tell(); };
addEventListener('storage', e => { if (e.key === K) tell(); });
const watch = f => { subs.add(f); f(); return () => subs.delete(f); };

export async function getClass(code) { const c = load()[code]; return c ? { name: c.name } : null; }
export async function push(code, no, ids) {
  const d = load(), c = d[code]; if (!c) return 'no';
  const s = c.st[no] || { done: [] }; s.done = [...new Set([...s.done, ...ids])]; s.at = Date.now(); c.st[no] = s; save(d); return 'ok';
}

let user = null; const us = new Set();
export function onUser(cb) { us.add(cb); cb(user); }
export async function login() { user = { name: '연습' }; us.forEach(f => f(user)); }
export async function logout() { user = null; us.forEach(f => f(user)); }
export const watchClasses = cb => watch(() => cb(Object.entries(load()).map(([code, c]) => ({ code, name: c.name, at: c.at }))));
export const watchStudents = (code, cb) => watch(() => cb(Object.entries((load()[code] || { st: {} }).st).map(([no, s]) => ({ no: +no, done: s.done, at: s.at }))));
export async function makeClass(name, code) { const d = load(); if (d[code]) return false; d[code] = { name, at: Date.now(), st: {} }; save(d); return true; }
export async function removeStudent(code, no) { const d = load(); delete d[code].st[no]; save(d); }
export async function removeClass(code) { const d = load(); delete d[code]; save(d); }
