// src/data/forms.js 의 문항으로 backend/Forms.gs 를 만든다.
// 사용: iot-site 폴더에서  node backend/build-forms.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = pathToFileURL(path.join(here, '..', 'src', 'data', 'forms.js')).href;
const { survey, records, COMMON_TAIL, recordTitle, RECORD_DESC, formId } = await import(src);

const defs = [
  { id: survey.id, title: survey.title, desc: survey.desc, items: survey.items },
  ...records.map((r) => ({
    id: formId(r.day),
    title: recordTitle(r.day),
    desc: RECORD_DESC + (r.note ? '\n\n' + r.note : ''),
    items: [...r.items, ...COMMON_TAIL],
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
 *     첫 시간 설문 1개와 1~16일차 활동 기록 16개가 내 드라이브에 생긴다.
 *  3. 시간이 모자라 다 만들지 못하면 실행 기록에 "다시 실행"이라고 나온다. 한 번 더 실행하면 이어서 만든다.
 *  4. 웹 앱을 새 버전으로 배포한다. 사이트의 3교시 끝과 1일차 1교시에 설문지 단추가 나타난다.
 *
 * 이미 만든 설문지는 다시 만들지 않는다. 하나를 새로 만들려면 교사용 쪽 "설문지 연결"에서 그 연결을 지우고 다시 실행한다.
 * 학교(SCHOOLS)는 Code.gs 의 것을 쓴다.
 */

const FORM_DEFS = ${JSON.stringify(defs, null, 2)};

const FORMS_SHEET_NAME = '사물 인터넷과 자동화 설문 응답';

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

function makeForm_(def, props) {
  const form = FormApp.create(def.title);
  form.setDescription(def.desc);
  // 학교 계정에서는 "같은 기관 사용자만"과 "이메일 수집"이 기본으로 켜질 수 있다. 세 학교 학생이 학번만으로 쓰도록 끈다.
  try { form.setRequireLogin(false); } catch (err) { /* 개인 계정에는 이 설정이 없다 */ }
  try { form.setCollectEmail(false); } catch (err) { /* 무시 */ }
  try { form.setAllowResponseEdits(true); } catch (err) { /* 무시 */ }
  try { form.setShowLinkToRespondAgain(false); } catch (err) { /* 무시 */ }
  try { form.setConfirmationMessage('기록했어요. 고칠 것이 있으면 아래 "응답 수정"으로 고칠 수 있어요.'); } catch (err) { /* 무시 */ }

  const school = form.addMultipleChoiceItem().setTitle('학교').setChoiceValues(SCHOOLS).setRequired(true);
  const sid = form.addTextItem().setTitle('학번').setHelpText('숫자 4~5자리').setRequired(true);
  try {
    sid.setValidation(FormApp.createTextValidation().setHelpText('학번은 숫자 4~5자리로 적어요.').requireTextMatchesPattern('^[0-9]{4,5}$').build());
  } catch (err) { /* 검사를 걸지 못해도 설문지는 쓸 수 있다 */ }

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
      props.setProperty('forms_sheet', sheetId);
    }
    form.setDestination(FormApp.DestinationType.SPREADSHEET, sheetId);
  } catch (err) { Logger.log('응답 시트에 잇지 못했어요(' + def.id + '). 응답은 설문지 안에 그대로 쌓여요: ' + err); }

  return { url: base, school: schoolEntry, sid: sidEntry, edit: form.getEditUrl(), title: def.title };
}
`;

fs.writeFileSync(path.join(here, 'Forms.gs'), code);
console.log(`Forms.gs 를 만들었어요. 설문지 ${defs.length}개, 문항 ${defs.reduce((n, d) => n + d.items.length, 0)}개(학교·학번 제외).`);
