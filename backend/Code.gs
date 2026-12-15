/**
 * 「사물 인터넷과 자동화」 웹 교과서 — 채점 기록 받기 (Google Apps Script)
 *
 * 구글 스프레드시트에 붙여 쓰는 스크립트다. 설치 방법은 같은 폴더의 "설치 안내.md"를 본다.
 *  - 학생 쪽: 문제를 확인할 때마다 { action: 'log', events: [...] } 를 보낸다 → "기록" 시트에 한 줄씩 쌓인다.
 *  - 교사 쪽: { action: 'read', key, day } 를 보낸다 → 열쇠가 맞으면 그 일차의 기록과 "명단" 시트를 돌려준다.
 *  - 수행평가 안내 공개: { action: 'assess-get' } 은 누구나(공개 여부만), { action: 'assess-set', key, no, open } 은 열쇠가 맞아야 한다.
 *  - 수업 일정과 설문지 주소: { action: 'site-get' } 은 누구나, 'schedule-set' · 'forms-set' · 'forms-read' 는 열쇠가 맞아야 한다.
 *  - 예제 코드 공개: 숨긴 코드의 목록은 'site-get' 에 함께 실려 나가고, { action: 'codes-set', key, hide, show } 는 열쇠가 맞아야 한다.
 *  - 구글 설문지 만들기: 같은 프로젝트에 Forms.gs 파일을 더하고 makeForms 를 한 번 실행한다(설치 안내.md).
 */

// ★ 반드시 바꾸세요. 교사용 모니터링 화면에서 입력하는 열쇠다. 학생에게 알려 주지 않는다.
const TEACHER_KEY = '여기에-교사용-열쇠를-정하세요';

// 사이트의 src/data/config.js 와 같아야 한다.
const SCHOOLS = ['와우고', '봉담고', '화담고'];
const SID_PATTERN = /^\d{4,5}$/;

const LOG_SHEET = '기록';
const ROSTER_SHEET = '명단';
const LOG_HEAD = ['받은 시각', '학교', '학번', '쪽', '문항', '종류', '문항 내용', '정답', '맞은 수', '전체 수', '시도', '기기 시각'];
const ROSTER_HEAD = ['학교', '학번', '이름(선택)'];

/** 처음 한 번 실행한다. "기록"과 "명단" 시트를 만든다. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  sheet_(ss, LOG_SHEET, LOG_HEAD);
  sheet_(ss, ROSTER_SHEET, ROSTER_HEAD);
}

function sheet_(ss, name, head) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return out_({ ok: false, error: 'bad-json' });
  }
  try {
    if (body.action === 'log') return out_(saveLog_(body));
    if (body.action === 'read') return out_(readLog_(body));
    if (body.action === 'assess-get') return out_({ ok: true, assess: assessState_() });
    if (body.action === 'assess-set') return out_(assessSet_(body));
    if (body.action === 'site-get') return out_({ ok: true, schedule: scheduleState_(), forms: formsState_(false), codes: codesState_() });
    if (body.action === 'codes-set') return out_(codesSet_(body));
    if (body.action === 'schedule-set') return out_(scheduleSet_(body));
    if (body.action === 'forms-read') return out_(formsRead_(body));
    if (body.action === 'forms-set') return out_(formsSet_(body));
    return out_({ ok: false, error: 'unknown-action' });
  } catch (err) {
    return out_({ ok: false, error: 'server', detail: String(err) });
  }
}

// 주소를 브라우저로 직접 열었을 때 동작 확인용.
function doGet() {
  return out_({ ok: true, service: 'iot-site tracking' });
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// 시트에서 수식으로 실행되지 않도록 글자를 다듬는다.
function text_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function int_(v, min, max) {
  const n = Math.floor(Number(v));
  if (!isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function saveLog_(body) {
  const events = Array.isArray(body.events) ? body.events.slice(0, 60) : [];
  const now = new Date();
  const rows = [];
  events.forEach(function (ev) {
    if (!ev || SCHOOLS.indexOf(ev.school) < 0) return;
    const sid = String(ev.sid || '');
    if (!SID_PATTERN.test(sid)) return;
    if (!/^d\d{2}p\d$/.test(String(ev.page || ''))) return;
    if (!/^(_visit|d\d{2}p\d-\d{1,2})$/.test(String(ev.item || ''))) return;
    rows.push([
      now,
      ev.school,
      "'" + sid, // 앞자리 0이 지워지지 않게 글자로 저장
      ev.page,
      ev.item,
      text_(ev.kind, 10),
      text_(ev.label, 60),
      ev.ok === true,
      int_(ev.right, 0, 99),
      int_(ev.total, 0, 99),
      int_(ev.try, 0, 999),
      new Date(int_(ev.ts, 0, 8640000000000000)),
    ]);
  });
  if (rows.length) {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const sh = sheet_(SpreadsheetApp.getActiveSpreadsheet(), LOG_SHEET, LOG_HEAD);
      sh.getRange(sh.getLastRow() + 1, 1, rows.length, LOG_HEAD.length).setValues(rows);
    } finally {
      lock.releaseLock();
    }
  }
  return { ok: true, saved: rows.length };
}

// 열쇠가 맞으면 '' 를, 아니면 오류 이름을 돌려준다.
function keyError_(body) {
  if (TEACHER_KEY.indexOf('여기에') === 0) return 'key-not-set';
  if (String(body.key || '') !== TEACHER_KEY) {
    Utilities.sleep(1500); // 열쇠를 마구 넣어 보는 시도를 늦춘다
    return 'bad-key';
  }
  return '';
}

// 수행평가 안내 공개 여부. 'open'(공개), 'closed'(비공개), ''(아직 고르지 않음: 사이트 설정 파일의 날짜를 따름)
const ASSESS_NOS = ['1', '2', '3', '4'];

function assessState_() {
  const props = PropertiesService.getScriptProperties();
  const state = {};
  ASSESS_NOS.forEach(function (no) {
    const v = props.getProperty('assess_' + no);
    state[no] = v === 'open' || v === 'closed' ? v : '';
  });
  return state;
}

function assessSet_(body) {
  const bad = keyError_(body);
  if (bad) return { ok: false, error: bad };
  const no = String(body.no || '');
  if (ASSESS_NOS.indexOf(no) < 0) return { ok: false, error: 'bad-no' };
  PropertiesService.getScriptProperties().setProperty('assess_' + no, body.open === true ? 'open' : 'closed');
  return { ok: true, assess: assessState_() };
}

// ---------- 예제 코드 공개 ----------
// 스크립트 속성 'codes_hidden'에 학생 화면에서 숨길 예제 코드의 id 목록을 저장한다(예: ["d02p2-1k3x9af", …]).
// 목록에 없는 코드는 모두 보인다. 교사용 쪽의 "예제 코드 공개"에서 바꾼다.
const CODE_ID = /^d\d{2}p\d-[0-9a-z]{1,8}$/;
const CODE_MAX = 400;

function codesState_() {
  const raw = PropertiesService.getScriptProperties().getProperty('codes_hidden');
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter(function (id) { return CODE_ID.test(String(id)); }) : [];
  } catch (err) { return []; }
}

function codesSet_(body) {
  const bad = keyError_(body);
  if (bad) return { ok: false, error: bad };
  const ids = function (v) {
    return (Array.isArray(v) ? v : []).slice(0, CODE_MAX).map(String).filter(function (id) { return CODE_ID.test(id); });
  };
  const hide = ids(body.hide);
  const show = ids(body.show);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const set = {};
    codesState_().forEach(function (id) { set[id] = true; });
    hide.forEach(function (id) { set[id] = true; });
    show.forEach(function (id) { delete set[id]; });
    const list = Object.keys(set).sort();
    if (list.length > CODE_MAX) return { ok: false, error: 'too-many' };
    PropertiesService.getScriptProperties().setProperty('codes_hidden', JSON.stringify(list));
    return { ok: true, codes: list };
  } finally {
    lock.releaseLock();
  }
}

// ---------- 수업 일정 ----------
// 스크립트 속성 'schedule'에 { '2027-04-28': { on: false, note: '…' }, … } 를 저장한다.
// 저장한 적이 없으면 null 을 돌려주고, 사이트는 자기 기본값(src/lib/schedule.js)을 쓴다.
function scheduleState_() {
  const raw = PropertiesService.getScriptProperties().getProperty('schedule');
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (err) { return null; }
}

function scheduleSet_(body) {
  const bad = keyError_(body);
  if (bad) return { ok: false, error: bad };
  const props = PropertiesService.getScriptProperties();
  if (body.schedule === null) { // 기본값으로 되돌리기
    props.deleteProperty('schedule');
    return { ok: true, schedule: null };
  }
  const src = body.schedule && typeof body.schedule === 'object' ? body.schedule : {};
  const clean = {};
  Object.keys(src).slice(0, 60).forEach(function (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const v = src[date] || {};
    clean[date] = { on: v.on !== false, note: String(v.note == null ? '' : v.note).replace(/[\u0000-\u001f]/g, ' ').slice(0, 60) };
  });
  props.setProperty('schedule', JSON.stringify(clean));
  return { ok: true, schedule: clean };
}

// ---------- 구글 설문지 연결 ----------
// 스크립트 속성 'form_survey', 'form_d01' ~ 'form_d16' 에 설문지 하나씩의 정보를 저장한다.
//   { url: 응답 주소, school: 학교 문항의 entry 이름, sid: 학번 문항의 entry 이름, edit: 편집 주소, title }
// Forms.gs 의 makeForms 가 만들어 넣고, 교사용 쪽 "설문지 연결"에서 주소를 직접 넣거나 지울 수도 있다.
const FORM_IDS = ['survey'].concat(Array.from({ length: 16 }, function (_, i) { return 'd' + ('0' + (i + 1)).slice(-2); }));

function formsState_(withEdit) {
  const props = PropertiesService.getScriptProperties();
  const state = {};
  FORM_IDS.forEach(function (id) {
    const raw = props.getProperty('form_' + id);
    if (!raw) return;
    try {
      const f = JSON.parse(raw);
      if (!f.url) return;
      state[id] = { url: f.url, school: f.school || '', sid: f.sid || '' };
      if (withEdit) { state[id].edit = f.edit || ''; state[id].title = f.title || ''; }
    } catch (err) { /* 깨진 값은 없는 것으로 본다 */ }
  });
  return state;
}

function formsRead_(body) {
  const bad = keyError_(body);
  if (bad) return { ok: false, error: bad };
  return { ok: true, forms: formsState_(true) };
}

function formsSet_(body) {
  const bad = keyError_(body);
  if (bad) return { ok: false, error: bad };
  const id = String(body.id || '');
  if (FORM_IDS.indexOf(id) < 0) return { ok: false, error: 'bad-id' };
  const props = PropertiesService.getScriptProperties();
  const url = String(body.url || '').trim();
  if (!url) {
    props.deleteProperty('form_' + id);
  } else {
    if (!/^https:\/\/(docs\.google\.com\/forms\/|forms\.gle\/)[\w\-./?=&%:@]+$/.test(url) || url.length > 400) return { ok: false, error: 'bad-url' };
    // 직접 넣은 주소는 학교·학번을 미리 채울 수 없다(문항 이름을 모르므로).
    props.setProperty('form_' + id, JSON.stringify({ url: url, school: '', sid: '', edit: '', title: '(직접 넣은 주소)' }));
  }
  return { ok: true, forms: formsState_(true) };
}

function readLog_(body) {
  const bad = keyError_(body);
  if (bad) return { ok: false, error: bad };
  const day = String(body.day || '');
  if (!/^d\d{2}$/.test(day)) return { ok: false, error: 'bad-day' };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const log = sheet_(ss, LOG_SHEET, LOG_HEAD);
  const last = log.getLastRow();
  const events = [];
  if (last > 1) {
    const values = log.getRange(2, 1, last - 1, LOG_HEAD.length).getValues();
    values.forEach(function (r) {
      const page = String(r[3]);
      if (page.indexOf(day) !== 0) return;
      events.push({
        at: r[0] instanceof Date ? r[0].getTime() : 0,
        school: String(r[1]),
        sid: String(r[2]),
        page: page,
        item: String(r[4]),
        kind: String(r[5]),
        label: String(r[6]),
        ok: r[7] === true,
        right: Number(r[8]) || 0,
        total: Number(r[9]) || 0,
        try: Number(r[10]) || 0,
      });
    });
  }

  const roster = [];
  const rs = sheet_(ss, ROSTER_SHEET, ROSTER_HEAD);
  if (rs.getLastRow() > 1) {
    rs.getRange(2, 1, rs.getLastRow() - 1, 3).getDisplayValues().forEach(function (r) {
      const sid = String(r[1]).trim();
      if (r[0] && sid) roster.push({ school: String(r[0]).trim(), sid: sid, name: String(r[2] || '').trim() });
    });
  }
  return { ok: true, day: day, now: Date.now(), events: events, roster: roster };
}
