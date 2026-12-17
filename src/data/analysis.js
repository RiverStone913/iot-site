// 교사용 "학생별 분석"의 설정(학생별 활동 분석 설계안 1단계).
// - 분석과 피드백은 교시(쪽) 단위. 교시마다 그 일차의 성취기준 모두(course.js 의 DAY_STD, 「사물 일차별 성취기준 연결표」)를 근거로 쓴다
//   [사용자 2026-12-17: 성취기준별 표 대신 차시별로, 그 차시의 성취기준을 기준으로 피드백].
// - 프로젝트 구간(12~16일차)은 채점 문항이 적고 활동지 중심이라 정답률을 참고용으로만 보여 준다(피드백 근거로 쓰지 않음)
//   [사용자 2026-12-16: 연결표 가안대로].
import { days, standards } from './course.js';
import { pad } from '../lib/url.js';

/** 교시(쪽) → 그 교시에 들어 있는 성취기준 목록(그 일차의 성취기준 모두) */
export const LESSON_STDS = {};
/** 교시 → 기록 서버 "요약" 시트의 성취기준 칸에 적는 값 */
export const MAIN_STD = {};
for (const d of days) {
  for (const p of d.periods || []) {
    const id = `d${pad(d.n)}p${p.n}`;
    LESSON_STDS[id] = d.std || [];
    MAIN_STD[id] = LESSON_STDS[id].join(',');
  }
}

/** 참고용으로만 볼 교시: 12~16일차(프로젝트) */
export const REF_PAGES = days.filter((d) => d.n >= 12).flatMap((d) => (d.periods || []).map((p) => `d${pad(d.n)}p${p.n}`));

/** 성취기준 목록(차례대로, 참고용 교시만 걸린 것은 빼고)과 문장 */
export const STD_LIST = Object.keys(standards).filter((s) => Object.entries(LESSON_STDS).some(([id, l]) => l.includes(s) && !REF_PAGES.includes(id)));
export const stdText = (s) => standards[s] || '';
/** 표의 머리에 쓰는 짧은 이름: '사자01-01-02' → '01-01-02' */
export const stdShort = (s) => s.replace(/^사자/, '');
/** 화면에 보일 이름: '사자01-01-02' → '[사자 01-01-02]' */
export const stdLabel = (s) => `[${s.replace(/^사자/, '사자 ')}]`;

/** 학생의 반. 이 과목은 한 반이라 모두 한 표에 보인다 [사용자 2026-12-16]. */
export function groupOf() {
  return '전체';
}

/** 반 이름 앞에 학교를 붙일지. 세 학교 학생이 한 반이므로 붙이지 않는다. */
export const GROUP_BY_SCHOOL = false;

/** 이 사이트가 학생 기기에 저장하는 이름의 앞머리(scripts/widgets.js 의 store). 내 학습 현황이 학번을 미리 넣을 때 쓴다. */
export const STORE = 'iot';

/** 성취기준의 짧은 이름(규칙 피드백 문장에 넣는다). 성취기준 문장을 그대로 넣으면 길고 어색해서 직접 줄였다. */
export const STD_BRIEF = {
  '사자01-01-02': '사물 인터넷 서비스의 단계(생성·저장·분석·서비스)',
  '사자01-01-03': '사물 인터넷의 구성 요소',
  '사자01-02-02': '사물 인터넷 서비스의 분야별 적용 사례',
  '사자02-01-02': '스마트 디바이스의 구동 단계(입력·처리·출력)',
  '사자02-01-03': '스마트 디바이스 개발 환경 구성',
  '사자02-02-02': '센서에 맞는 프로토콜 구분',
  '사자03-01-01': '센서의 동작 원리와 신호 처리',
  '사자03-01-02': '생활 속 센서 시스템의 동작',
  '사자03-01-03': '사물 인터넷 사례 속 센서의 역할',
  '사자03-02-01': '검출 대상에 따른 센서 분류',
  '사자03-02-02': '출력 신호 형식에 따른 센서 분류',
  '사자03-02-03': '변환 현상에 따른 센서 분류',
  '사자04-01': '환경 감지 센서의 유목화',
  '사자04-02': '센서와 디바이스를 연결한 회로 구성',
  '사자04-03': '센서 데이터를 처리하는 펌웨어 프로그래밍',
};
