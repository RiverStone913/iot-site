// 기록 서버에 저장된 사이트 설정(수업 일정, 설문지 주소, 숨긴 예제 코드)을 읽는다.
// 30초 동안은 이 탭에 적어 둔 것을 다시 쓴다. 서버에 닿지 못하면 null.
import { TRACK_URL } from '../data/config.js';

const KEY = 'iot:site';
/** 이 사이트가 탭 저장소(sessionStorage)에 쓰는 이름 앞부분 */
export const PFX = 'iot';
const TTL = 30000;

export const ERR = {
  'bad-key': '열쇠가 맞지 않아요.',
  'google-only': '이 기록 서버는 등록된 교사 구글 계정으로만 열려요. 교사용 쪽에서 구글로 로그인해 주세요.',
  'auth-expired': '교사 로그인 시간이 지났어요. 쪽을 새로 고쳐 다시 로그인해 주세요.',
  'key-not-set': '기록 서버의 스크립트에 교사용 열쇠(TEACHER_KEY)가 아직 정해지지 않았어요.',
  'unknown-action': '기록 서버의 스크립트가 예전 판이에요. backend/설치 안내.md 의 "수업 일정과 활동 기록 설문지"대로 새 판으로 바꿔 주세요.',
  'bad-url': '구글 설문지 주소가 아니에요. https://docs.google.com/forms/ 또는 https://forms.gle/ 로 시작해야 해요.',
};

export async function post(body) {
  if (!TRACK_URL) throw new Error('no-url');
  const res = await fetch(TRACK_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  return res.json();
}

function cached() {
  try {
    const c = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (c && c.data) return c;
  } catch { /* 무시 */ }
  return null;
}

/** 앞서 읽어 둔 값(오래됐어도). 화면을 먼저 그릴 때 쓴다. */
export const lastSiteData = () => cached()?.data || null;

let pending = null; // 한 쪽에서 여러 곳이 동시에 물어도 요청은 한 번만 보낸다

/** { schedule: {...}|null, forms: {...}, codes: [숨긴 코드 id]|null(서버가 예전 판) } 또는 null */
export async function siteData(force = false) {
  const c = cached();
  if (!force && c && Date.now() - c.at < TTL) return c.data;
  if (!pending) {
    pending = post({ action: 'site-get' })
      .then((d) => {
        if (!d.ok) return null;
        // codesOpen: 처음에 숨겨진 코드(빈칸 판) 가운데 교사가 연 것. 예전 판 서버는 보내지 않는다(null).
        const data = { schedule: d.schedule || null, forms: d.forms || {}, codes: Array.isArray(d.codes) ? d.codes : null, codesOpen: Array.isArray(d.codesOpen) ? d.codesOpen : null };
        try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), data })); } catch { /* 무시 */ }
        return data;
      })
      .catch(() => null) // 서버에 닿지 못함
      .finally(() => { pending = null; });
  }
  const fresh = await pending;
  if (fresh) return fresh;
  return c ? c.data : null;
}

export function forgetSiteData() {
  try { sessionStorage.removeItem(KEY); } catch { /* 무시 */ }
}

export function teacherKey(value) {
  try {
    if (value === undefined) return sessionStorage.getItem('iot:monkey') || '';
    sessionStorage.setItem('iot:monkey', value);
  } catch { /* 무시 */ }
  return value || '';
}

/** 학교와 학번을 미리 채운 설문지 주소. who가 없으면 빈 설문지 주소. */
export function formUrl(info, who) {
  if (!info || !info.url) return '';
  if (!who || !info.school || !info.sid) return info.url;
  const q = `usp=pp_url&${info.school}=${encodeURIComponent(who.school)}&${info.sid}=${encodeURIComponent(who.sid)}`;
  return info.url + (info.url.includes('?') ? '&' : '?') + q;
}

export function whoAmI() {
  try {
    const w = JSON.parse(localStorage.getItem('iot:who') || 'null');
    if (w && typeof w.school === 'string' && /^\d{5}$/.test(String(w.sid))) return { school: w.school, sid: String(w.sid) };
  } catch { /* 무시 */ }
  return null;
}
