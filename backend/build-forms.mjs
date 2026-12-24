// src/data/forms.js 의 문항으로 backend/Forms.gs 를 만든다.
// 사용: iot-site 폴더에서  node backend/build-forms.mjs
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = pathToFileURL(path.join(here, '..', 'src', 'data', 'forms.js')).href;
const { survey, records, recordItems, recordTitle, RECORD_DESC, formId } = await import(src);

const defs = [
  { id: survey.id, title: survey.title, desc: survey.desc, items: survey.items },
  ...records.map((r) => ({
    id: formId(r.day),
    title: recordTitle(r.day),
    desc: RECORD_DESC + (r.note ? '\n\n' + r.note : ''),
    items: recordItems(r),
  })),
];

const code = `/**
 * 「사물 인터넷과 자동화」 웹 교과서 — 구글 설문지 만들기 (Google Apps Script)
 *
 * 이 파일은 저절로 만들어진다. 문항을 고치려면 사이트의 src/data/forms.js 를 고치고
 * \`node backend/build-forms.mjs\` 를 실행한다.
 *
 * 쓰는 법 (설치 안내.md 의 "수업 일정과 활동 기록 설문지"):
 *  1. 풀이 기록 시트의 Apps Script 프로젝트에 "Forms" 라는 스크립트 파일을 더하고 이 내용을 붙여 넣는다.
 *  2. 함수 고르는 칸에서 makeForms 를 골라 실행한다. 권한을 묻는 창에서 허용한다.
 *     첫 시간 설문 1개와 1~16일차 활동 기록 16개가 내 드라이브의 과목 폴더(수업 > 과목)에 생긴다.
 *  3. 시간이 모자라 다 만들지 못하면 실행 기록에 "다시 실행"이라고 나온다. 한 번 더 실행하면 이어서 만든다.
 *  4. 웹 앱을 새 버전으로 배포한다. 사이트의 3교시 끝과 1일차 1교시에 설문지 단추가 나타난다.
 *
 * 이미 만든 설문지는 다시 만들지 않는다. 하나를 새로 만들려면 교사용 쪽 "설문지 연결"에서 그 연결을 지우고 다시 실행한다.
 *
 * 그 밖의 함수
 *  - syncForms   : 이미 만든 설문지의 문항을 이 파일의 문항으로 바꿔 넣는다(주소는 그대로). 응답을 받기 전에만 쓴다.
 *  - makeSummary : 학기 말에 모든 활동 기록을 학생별로 모은 "학생별 모음" 시트를 만든다.
 *  - listForms   : 설문지의 응답 주소와 편집 주소를 실행 기록에 적는다.
 *  - moveFormsToFolder : 이미 만든 설문지와 응답 시트를 과목 폴더(내 드라이브 > 수업 > 과목)로 옮긴다. 새로 만드는 것은 처음부터 그 폴더에 생긴다.
 * 학교(SCHOOLS)는 Code.gs 의 것을 쓴다.
 */

const FORM_DEFS = ${JSON.stringify(defs, null, 2)};

// 문항이 바뀌면 이 값이 달라진다. syncForms 가 "이번 판으로 이미 바꾼 설문지"를 가려내는 데 쓴다.
const FORMS_VERSION = '${createHash('sha1').update(JSON.stringify(defs)).digest('hex').slice(0, 10)}';

const FORMS_SHEET_NAME = '사물 인터넷과 자동화 설문 응답';

// [사용자 2026-12-24] 설문지와 응답 시트를 만들 때 내 드라이브 맨 위가 아니라 과목 폴더에 넣는다.
// 스크립트 속성 forms_folder(폴더 ID)가 있으면 그 폴더, 없으면 내 드라이브 > 수업 > 이름이 아래 값으로 시작하는 폴더.
// 폴더를 찾지 못하면 전처럼 내 드라이브 맨 위에 둔다(실행 기록에 알림). 옮겨도 주소는 그대로다.
const FORMS_FOLDER_PATH = ['수업', '2027 사물인터넷'];
let formsFolderCache_ = undefined;

function formsFolder_() {
  if (formsFolderCache_ !== undefined) return formsFolderCache_;
  formsFolderCache_ = null;
  const id = PropertiesService.getScriptProperties().getProperty('forms_folder');
  if (id) {
    try { formsFolderCache_ = DriveApp.getFolderById(id); return formsFolderCache_; } catch (err) { Logger.log('forms_folder 의 폴더를 열지 못했어요: ' + err); }
  }
  let cur = DriveApp.getRootFolder();
  for (let i = 0; i < FORMS_FOLDER_PATH.length; i++) {
    const want = FORMS_FOLDER_PATH[i];
    let found = null;
    const exact = cur.getFoldersByName(want);
    if (exact.hasNext()) found = exact.next();
    else {
      const all = cur.getFolders();
      while (all.hasNext()) { const f = all.next(); if (f.getName().indexOf(want) === 0) { found = f; break; } }
    }
    if (!found) { Logger.log('폴더 "' + FORMS_FOLDER_PATH.slice(0, i + 1).join(' > ') + '"를 찾지 못해 내 드라이브 맨 위에 둬요. 스크립트 속성 forms_folder 에 폴더 ID를 넣어도 돼요.'); return null; }
    cur = found;
  }
  formsFolderCache_ = cur;
  return cur;
}

function toFolder_(fileId) {
  const folder = formsFolder_();
  if (!folder) return false;
  try { DriveApp.getFileById(fileId).moveTo(folder); return true; } catch (err) { Logger.log('폴더로 옮기지 못했어요: ' + err); return false; }
}

/** 이미 만든 설문지와 응답 시트를 과목 폴더로 옮긴다. 여러 번 실행해도 된다. 주소는 그대로라서 다시 배포하지 않아도 된다. */
function moveFormsToFolder() {
  const props = PropertiesService.getScriptProperties();
  const folder = formsFolder_();
  if (!folder) return;
  let n = 0;
  FORM_DEFS.forEach(function (def) {
    const raw = props.getProperty('form_' + def.id);
    if (!raw) return;
    const f = JSON.parse(raw);
    if (!f.edit) { Logger.log(def.id + ': 직접 넣은 주소라서 건너뜀.'); return; }
    try { if (toFolder_(FormApp.openByUrl(f.edit).getId())) n += 1; } catch (err) { Logger.log(def.id + ': ' + err); }
  });
  const sheetId = props.getProperty('forms_sheet');
  if (sheetId && toFolder_(sheetId)) n += 1;
  Logger.log('"' + folder.getName() + '" 폴더로 ' + n + '개를 옮겼어요.');
}

/** 아직 만들지 않은 설문지를 만든다. 여러 번 실행해도 된다. */
function makeForms() {
  const props = PropertiesService.getScriptProperties();
  const started = Date.now();
  let made = 0;
  let left = 0;
  FORM_DEFS.forEach(function (def) {
    if (props.getProperty('form_' + def.id)) return;
    if (Date.now() - started > 4 * 60 * 1000) { left += 1; return; } // 실행 시간 한도(6분) 전에 멈춘다
    const info = makeForm_(def, props);
    props.setProperty('form_' + def.id, JSON.stringify(info));
    props.setProperty('synced_' + def.id, FORMS_VERSION);
    made += 1;
    Logger.log('만듦: ' + def.title);
  });
  if (left > 0) Logger.log('★ 시간이 모자라 ' + left + '개가 남았어요. makeForms 를 다시 실행하세요.');
  else Logger.log('끝. 이번에 ' + made + '개를 만들었어요. 웹 앱을 새 버전으로 배포하면 사이트에 단추가 나타나요.');
  listForms();
}

/** 만든 설문지의 주소를 실행 기록에 적는다. */
function listForms() {
  const props = PropertiesService.getScriptProperties();
  FORM_DEFS.forEach(function (def) {
    const raw = props.getProperty('form_' + def.id);
    if (!raw) { Logger.log(def.id + '  (아직 없음)  ' + def.title); return; }
    const f = JSON.parse(raw);
    Logger.log(def.id + '  ' + def.title + '\\n   응답: ' + f.url + '\\n   편집: ' + (f.edit || '-'));
  });
  const sheetId = props.getProperty('forms_sheet');
  if (sheetId) Logger.log('응답 시트: https://docs.google.com/spreadsheets/d/' + sheetId + '/edit');
}

const SID_HELP = '예: 20101';

function sidHelp_(sid) {
  sid.setHelpText(SID_HELP);
  try {
    sid.setValidation(FormApp.createTextValidation().setHelpText('학번을 숫자로 적어요. ' + SID_HELP).requireTextMatchesPattern('^[0-9]{5}$').build());
  } catch (err) { /* 검사를 걸지 못해도 설문지는 쓸 수 있다 */ }
}

function addItems_(form, def) {
  def.items.forEach(function (it) {
    const req = it.req !== false;
    let item;
    if (it.t === 'p') item = form.addParagraphTextItem();
    else if (it.t === 't') item = form.addTextItem();
    else if (it.t === 'c') item = form.addMultipleChoiceItem().setChoiceValues(it.opts);
    else if (it.t === 'k') item = form.addCheckboxItem().setChoiceValues(it.opts);
    else if (it.t === 's') item = form.addScaleItem().setBounds(1, 5).setLabels(it.low || '', it.high || '');
    else return;
    item.setTitle(it.q).setRequired(req);
    if (it.help) item.setHelpText(it.help);
  });
}

/**
 * 이미 만든 설문지의 문항을 이 파일의 문항으로 바꿔 넣는다. 설문지 주소와 사이트 연결은 그대로다.
 * "학교"와 "학번" 문항은 남기고(학번의 도움말만 고친다) 나머지 문항을 지운 뒤 새로 넣는다.
 * ★ 학생 응답을 받기 시작한 뒤에는 실행하지 않는다. 지운 문항에 달린 응답은 설문지에서 사라진다.
 *    그래서 응답이 하나라도 있는 설문지는 건너뛴다(시험 삼아 넣은 응답은 설문지의 "응답" 탭에서 먼저 지운다).
 */
function syncForms() {
  const props = PropertiesService.getScriptProperties();
  const started = Date.now();
  let done = 0;
  let left = 0;
  let skipped = 0;
  FORM_DEFS.forEach(function (def) {
    const raw = props.getProperty('form_' + def.id);
    if (!raw) { Logger.log(def.id + ': 아직 만들지 않았어요. makeForms 를 실행하세요.'); return; }
    if (props.getProperty('synced_' + def.id) === FORMS_VERSION) return; // 이번 판으로 이미 바꿨다
    if (Date.now() - started > 4 * 60 * 1000) { left += 1; return; }
    const f = JSON.parse(raw);
    if (!f.edit) { Logger.log(def.id + ': 직접 넣은 주소라서 건너뜀'); skipped += 1; return; }
    const form = FormApp.openByUrl(f.edit);
    if (form.getResponses().length > 0) { Logger.log('★ ' + def.id + ': 응답이 있어서 건너뜀. 응답을 지운 뒤 다시 실행하거나 설문지에서 직접 고치세요.'); skipped += 1; return; }
    const items = form.getItems();
    if (items.length < 2 || items[0].getTitle() !== '학교' || items[1].getTitle() !== '학번') {
      Logger.log('★ ' + def.id + ': 앞의 두 문항이 "학교", "학번"이 아니라서 건너뜀(직접 고친 설문지로 보여요).');
      skipped += 1;
      return;
    }
    form.setTitle(def.title);
    form.setDescription(def.desc);
    sidHelp_(items[1].asTextItem());
    for (let i = items.length - 1; i >= 2; i -= 1) form.deleteItem(items[i]);
    addItems_(form, def);
    props.setProperty('synced_' + def.id, FORMS_VERSION);
    done += 1;
    Logger.log('바꿈: ' + def.title);
  });
  if (left > 0) Logger.log('★ 시간이 모자라 ' + left + '개가 남았어요. syncForms 를 다시 실행하세요.');
  else Logger.log('끝. 이번에 ' + done + '개를 바꿨고 ' + skipped + '개를 건너뛰었어요. 주소가 그대로라서 다시 배포하지 않아도 돼요.');
}

/**
 * 학기 말에: 모든 활동 기록 응답을 학생별로 모은 시트 "학생별 모음"을 응답 시트 파일 안에 만든다.
 * 한 줄 = 학생 한 명이 한 문항에 쓴 답. 학교·학번으로 걸러 읽으면 한 학생의 한 학기 기록이 차례로 보인다.
 * 여러 번 실행해도 된다(그때마다 새로 만든다). 응답을 고치지 않는다.
 */
function makeSummary() {
  const props = PropertiesService.getScriptProperties();
  const sheetId = props.getProperty('forms_sheet');
  if (!sheetId) { Logger.log('응답 시트가 없어요.'); return; }
  const ss = SpreadsheetApp.openById(sheetId);
  const idOf = function (url) { const m = String(url || '').match(/\\/forms\\/d\\/([^/]+)/); return m ? m[1] : ''; };
  const byForm = {};
  FORM_DEFS.forEach(function (def, order) {
    const raw = props.getProperty('form_' + def.id);
    if (!raw) return;
    const id = idOf(JSON.parse(raw).edit);
    if (id) byForm[id] = { name: def.id === 'survey' ? '첫 시간 설문' : Number(def.id.slice(1)) + '일차', order: order };
  });
  const rows = [];
  ss.getSheets().forEach(function (sh) {
    const info = byForm[idOf(sh.getFormUrl())];
    if (!info || sh.getLastRow() < 2) return;
    const values = sh.getDataRange().getDisplayValues();
    const head = values[0];
    const cSchool = head.indexOf('학교');
    const cSid = head.indexOf('학번');
    if (cSchool < 0 || cSid < 0) return;
    for (let r = 1; r < values.length; r += 1) {
      for (let c = 1; c < head.length; c += 1) {
        if (c === cSchool || c === cSid || !head[c]) continue;
        const answer = values[r][c];
        if (answer === '') continue;
        rows.push([values[r][cSchool], values[r][cSid], info.order, info.name, head[c], answer, values[r][0]]);
      }
    }
  });
  rows.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[2] - b[2]; });
  const NAME = '학생별 모음';
  let out = ss.getSheetByName(NAME);
  if (out) out.clear(); else out = ss.insertSheet(NAME, 0);
  const head = ['학교', '학번', '회차', '문항', '답', '쓴 시각'];
  out.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  out.setFrozenRows(1);
  if (rows.length) {
    out.getRange(2, 1, rows.length, head.length).setValues(rows.map(function (r) { return [r[0], r[1], r[3], r[4], r[5], r[6]]; }));
    out.getRange(2, 5, rows.length, 1).setWrap(true);
  }
  out.setColumnWidth(4, 320);
  out.setColumnWidth(5, 520);
  const oldFilter = out.getFilter();
  if (oldFilter) oldFilter.remove();
  out.getRange(1, 1, Math.max(rows.length, 1) + 1, head.length).createFilter();
  Logger.log('"' + NAME + '" 시트에 ' + rows.length + '줄을 모았어요: https://docs.google.com/spreadsheets/d/' + sheetId + '/edit');
}

function makeForm_(def, props) {
  const form = FormApp.create(def.title);
  toFolder_(form.getId());
  form.setDescription(def.desc);
  // 학교 계정에서는 "같은 기관 사용자만"과 "이메일 수집"이 기본으로 켜질 수 있다. 세 학교 학생이 학번만으로 쓰도록 끈다.
  try { form.setRequireLogin(false); } catch (err) { /* 개인 계정에는 이 설정이 없다 */ }
  try { form.setCollectEmail(false); } catch (err) { /* 무시 */ }
  try { form.setAllowResponseEdits(true); } catch (err) { /* 무시 */ }
  try { form.setShowLinkToRespondAgain(false); } catch (err) { /* 무시 */ }
  try { form.setConfirmationMessage('기록했어요. 고칠 것이 있으면 아래 "응답 수정"으로 고칠 수 있어요.'); } catch (err) { /* 무시 */ }

  const school = form.addMultipleChoiceItem().setTitle('학교').setChoiceValues(SCHOOLS).setRequired(true);
  const sid = form.addTextItem().setTitle('학번').setRequired(true);
  sidHelp_(sid);
  addItems_(form, def);

  // 학교와 학번을 미리 채우는 주소에서 두 문항의 entry 이름을 알아낸다.
  let base = form.getPublishedUrl();
  let schoolEntry = '';
  let sidEntry = '';
  try {
    const pre = form.createResponse()
      .withItemResponse(school.createResponse(SCHOOLS[0]))
      .withItemResponse(sid.createResponse('00000'))
      .toPrefilledUrl();
    const parts = pre.split('?');
    base = parts[0];
    (parts[1] || '').split('&').forEach(function (kv) {
      const i = kv.indexOf('=');
      if (i < 0) return;
      const k = kv.slice(0, i);
      const v = decodeURIComponent(kv.slice(i + 1).replace(/\\+/g, ' '));
      if (k.indexOf('entry.') !== 0) return;
      if (v === '00000') sidEntry = k;
      else if (v === SCHOOLS[0]) schoolEntry = k;
    });
  } catch (err) { Logger.log('미리 채우기 주소를 만들지 못했어요(' + def.id + '): ' + err); }

  // 응답을 한 파일의 시트로 모은다(설문지마다 탭 하나).
  try {
    let sheetId = props.getProperty('forms_sheet');
    if (!sheetId) {
      sheetId = SpreadsheetApp.create(FORMS_SHEET_NAME).getId();
      toFolder_(sheetId);
      props.setProperty('forms_sheet', sheetId);
    }
    form.setDestination(FormApp.DestinationType.SPREADSHEET, sheetId);
  } catch (err) { Logger.log('응답 시트에 잇지 못했어요(' + def.id + '). 응답은 설문지 안에 그대로 쌓여요: ' + err); }

  return { url: base, school: schoolEntry, sid: sidEntry, edit: form.getEditUrl(), title: def.title };
}
`;

fs.writeFileSync(path.join(here, 'Forms.gs'), code);
console.log(`Forms.gs 를 만들었어요. 설문지 ${defs.length}개, 문항 ${defs.reduce((n, d) => n + d.items.length, 0)}개(학교·학번 제외).`);
