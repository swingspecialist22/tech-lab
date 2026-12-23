/* 기술 실습실 · 선생님 쪽 저장 (구글 로그인 + 실시간 현황). teacher.html에서만 불러온다 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.12.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider } from 'https://www.gstatic.com/firebasejs/12.12.1/firebase-auth.js';
import { getFirestore, collection, doc, query, where, onSnapshot, runTransaction, getDocs, writeBatch, deleteDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js';
import { FB } from './config.js';

const app = initializeApp(FB), auth = getAuth(app), db = getFirestore(app);
const cls = code => doc(db, 'classes', code), st = code => collection(db, 'classes', code, 'st');
const ms = t => (t && t.toMillis ? t.toMillis() : Date.now()); // 방금 저장한 것은 서버 시각이 아직 비어 있다

export function onUser(cb) { onAuthStateChanged(auth, u => cb(u ? { name: u.email || u.displayName || '' } : null)); }
export async function login() { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); await signInWithPopup(auth, p); }
export const logout = () => signOut(auth);
export const watchClasses = (cb, bad) => onSnapshot(query(collection(db, 'classes'), where('owner', '==', auth.currentUser.uid)), s => cb(s.docs.map(d => ({ code: d.id, name: d.data().name, at: ms(d.data().at) }))), bad);
export const watchStudents = (code, cb, bad) => onSnapshot(st(code), s => cb(s.docs.map(d => ({ no: +d.id, done: d.data().done, at: ms(d.data().at) }))), bad);
/* 이미 있는 코드면 false */
export const makeClass = (name, code) => runTransaction(db, async t => {
  if ((await t.get(cls(code))).exists()) return false;
  t.set(cls(code), { owner: auth.currentUser.uid, name, at: serverTimestamp() }); return true;
});
export const removeStudent = (code, no) => deleteDoc(doc(db, 'classes', code, 'st', String(no)));
export async function removeClass(code) { // 학생 기록까지 함께 지운다
  const all = (await getDocs(st(code))).docs; // 규칙의 확인 횟수 한도 때문에 10개씩, 반은 맨 마지막에
  for (let i = 0; i < all.length; i += 10) { const b = writeBatch(db); all.slice(i, i + 10).forEach(d => b.delete(d.ref)); await b.commit(); }
  await deleteDoc(cls(code));
}
