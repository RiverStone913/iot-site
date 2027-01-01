// 교사 인증(2026-12-18): 기록 서버가 "구글 모드"이면(시트 "교사"에 계정이 있고 GOOGLE_CLIENT_ID 가 정해짐)
// 교사용 쪽은 등록된 구글 계정으로 로그인해야 열린다. 로그인하면 서버가 준 통행증(tk_…)을
// 교사용 열쇠 자리(sessionStorage …:monkey)에 넣어, 열쇠를 쓰던 기능들이 그대로 통행증으로 동작한다.
// 열쇠 모드(예전 방식)이면 이 파일은 아무것도 하지 않는다.
import { post, teacherKey, PFX } from './sitedata.js';
import { TRACK_URL } from '../data/config.js';

const CONF = `${PFX}:authconf`;
const CONF_TTL = 5 * 60 * 1000;
const KEY_INPUTS = 'input[type="password"][name="key"], [data-cs-key], [data-fa-key], [data-sa-key], [data-as-key], [data-se-key]';

let confPending = null;
/** { mode: 'google'|'key', clientId } 또는 null(서버에 닿지 못함) */
export async function authConfig(force = false) {
  try {
    const c = JSON.parse(sessionStorage.getItem(CONF) || 'null');
    if (!force && c && Date.now() - c.at < CONF_TTL) return c.data;
  } catch { /* 무시 */ }
  if (!TRACK_URL) return null;
  if (!confPending) {
    confPending = post({ action: 'auth-config' })
      .then((d) => {
        // 예전 판 서버는 unknown-action → 열쇠 모드
        const data = d && d.ok ? { mode: d.mode === 'google' ? 'google' : 'key', clientId: d.clientId || '' } : { mode: 'key', clientId: '' };
        try { sessionStorage.setItem(CONF, JSON.stringify({ at: Date.now(), data })); } catch { /* 무시 */ }
        return data;
      })
      .catch(() => null)
      .finally(() => { confPending = null; });
  }
  return confPending;
}

const isToken = (k) => /^tk_[0-9a-f]{40,}$/.test(k || '');

/** 열쇠 칸을 통행증으로 채우고 감춘다(이 쪽에서 다시 묻지 않게). */
function fillKeyInputs(token) {
  document.querySelectorAll(KEY_INPUTS).forEach((el) => {
    el.value = token;
    const box = el.closest('label') || el;
    box.hidden = true;
    box.style.display = 'none';
  });
}

function css() {
  if (document.getElementById('tauth-css')) return;
  const s = document.createElement('style');
  s.id = 'tauth-css';
  s.textContent = `
html.tauth-lock #main > *:not(.tauth-gate){display:none!important}
.tauth-gate{max-width:30rem;margin:3rem auto;padding:1.5rem;border:1px solid #d0d7de;border-radius:12px;background:#fff;text-align:center}
.tauth-gate h2{margin:0 0 .5rem;font-size:1.2rem}
.tauth-gate p{margin:.4rem 0;color:#444;line-height:1.6}
.tauth-gate [data-tauth-btn]{display:flex;justify-content:center;margin:1rem 0}
.tauth-gate .tauth-err{color:#b42318;font-weight:600}
.tauth-bar{display:flex;gap:.6rem;align-items:center;justify-content:flex-end;font-size:.85rem;color:#555;margin:0 0 .6rem}
.tauth-bar button{font:inherit;border:1px solid #ccc;background:#fff;border-radius:6px;padding:.15rem .6rem;cursor:pointer}`;
  document.head.appendChild(s);
}

function loadGis() {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => no(new Error('gis'));
    document.head.appendChild(s);
  });
}

const ERRS = {
  'not-teacher': (d) => `${d.email || '이 계정'}은(는) 등록된 교사 계정이 아니에요. 기록 시트의 "교사" 탭에 계정을 적어 주세요.`,
  'bad-token': () => '구글 로그인을 확인하지 못했어요. 다시 해 보세요.',
  'no-client-id': () => '기록 서버에 GOOGLE_CLIENT_ID 가 아직 정해지지 않았어요.',
};

function showGate(main, conf, message = '') {
  css();
  document.documentElement.classList.add('tauth-lock');
  let gate = main.querySelector('.tauth-gate');
  if (!gate) {
    gate = document.createElement('section');
    gate.className = 'tauth-gate';
    gate.innerHTML = '<h2>교사 로그인</h2><p>교사용 쪽은 등록된 교사 구글 계정으로만 열려요.</p><div data-tauth-btn></div><p class="tauth-err" data-tauth-err hidden></p><p data-tauth-note>로그인은 이 탭을 닫거나 6시간이 지나면 풀려요.</p>';
    main.prepend(gate);
  }
  const err = gate.querySelector('[data-tauth-err]');
  const say = (t) => { err.textContent = t; err.hidden = !t; };
  say(message);
  loadGis().then(() => {
    const gid = window.google.accounts.id;
    gid.initialize({
      client_id: conf.clientId,
      auto_select: false,
      callback: async (r) => {
        say('');
        try {
          const d = await post({ action: 'auth-google', credential: r.credential });
          if (!d.ok) { say((ERRS[d.error] || (() => `로그인하지 못했어요. (${d.error})`))(d)); return; }
          teacherKey(d.token);
          location.reload();
        } catch { say('기록 서버에 연결하지 못했어요. 잠시 뒤에 다시 해 보세요.'); }
      },
    });
    gid.renderButton(gate.querySelector('[data-tauth-btn]'), { theme: 'outline', size: 'large', text: 'signin_with', locale: 'ko' });
  }).catch(() => say('구글 로그인 단추를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'));
}

function showBar(main, email) {
  css();
  const bar = document.createElement('div');
  bar.className = 'tauth-bar';
  bar.innerHTML = '<span data-tauth-who></span><button type="button" data-tauth-out>로그아웃</button>';
  bar.querySelector('[data-tauth-who]').textContent = `교사 로그인: ${email}`;
  bar.querySelector('[data-tauth-out]').addEventListener('click', async () => {
    const token = teacherKey();
    teacherKey('');
    try { window.google?.accounts?.id?.disableAutoSelect(); } catch { /* 무시 */ }
    try { await post({ action: 'auth-logout', token }); } catch { /* 무시 */ }
    location.reload();
  });
  main.prepend(bar);
}

async function run() {
  const teacherPage = document.body.dataset.teacher === '1';
  const main = document.getElementById('main');
  const token = teacherKey();
  if (teacherPage && main) { css(); document.documentElement.classList.add('tauth-lock'); }
  const conf = await authConfig();
  if (!conf || conf.mode !== 'google') {           // 열쇠 모드이거나 서버에 닿지 못함: 예전처럼
    document.documentElement.classList.remove('tauth-lock');
    return;
  }
  document.documentElement.dataset.auth = 'google';
  if (isToken(token)) fillKeyInputs(token);         // 교사용 기기의 수업 쪽 스위치들도 통행증으로
  if (!teacherPage || !main) return;
  if (!isToken(token)) { showGate(main, conf); return; }
  let d = null;
  try { d = await post({ action: 'auth-check', token }); } catch { d = null; }
  if (d && d.ok) {
    document.documentElement.classList.remove('tauth-lock');
    showBar(main, d.email);
    return;
  }
  if (!d) {                                          // 확인 실패(연결): 화면은 열되 서버 동작은 서버가 막는다
    document.documentElement.classList.remove('tauth-lock');
    return;
  }
  teacherKey('');
  showGate(main, conf, '로그인 시간이 지났거나 계정이 교사 목록에서 빠졌어요. 다시 로그인해 주세요.');
}

run();
