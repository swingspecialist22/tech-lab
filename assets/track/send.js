/* 기술 실습실 · 학생 쪽 저장 (로그인 없음).
   학생 화면을 가볍게 하려고 Firebase 도구 없이 주소 호출만 쓴다.
   저장 모양: classes/{코드} {owner, name, at} · classes/{코드}/st/{번호} {no, done: ['order.plan', ...], at} */
import { FB } from './config.js';
export const real = !!(FB.apiKey && FB.projectId);
export const practice = !real && /^(localhost|127\.0\.0\.1)$/.test(location.hostname); // 연결 전, 내 컴퓨터에서만 되는 연습용
export const on = real || practice;

const DOCS = `projects/${FB.projectId}/databases/(default)/documents`, API = 'https://firestore.googleapis.com/v1/';

/* 반 찾기: { name } 또는 없으면 null, 통신이 안 되면 오류 */
export async function getClass(code) {
  if (practice) return (await import('./practice.js')).getClass(code);
  const r = await fetch(`${API}${DOCS}/classes/${code}?key=${FB.apiKey}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('net');
  const d = await r.json();
  return { name: d.fields && d.fields.name ? d.fields.name.stringValue : '' };
}
/* 완수 더하기: 'ok' 저장됨 · 'no' 거절됨(반이 없어짐) · 'net' 통신 안 됨 */
export async function push(code, no, ids) {
  if (practice) return (await import('./practice.js')).push(code, no, ids);
  const body = { writes: [{
    update: { name: `${DOCS}/classes/${code}/st/${no}`, fields: { no: { integerValue: String(no) } } },
    updateMask: { fieldPaths: ['no'] },
    updateTransforms: [
      { fieldPath: 'done', appendMissingElements: { values: ids.map(x => ({ stringValue: x })) } },
      { fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }
    ]
  }] };
  try {
    const r = await fetch(`${API}${DOCS}:commit?key=${FB.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true });
    return r.ok ? 'ok' : r.status === 429 || r.status >= 500 ? 'net' : 'no';
  } catch (e) { return 'net'; }
}
