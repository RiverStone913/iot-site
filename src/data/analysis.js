// 교사용 "학생별 분석"의 설정(학생별 활동 분석 설계안 1단계).
// - 교시(쪽)마다 대표 성취기준 하나: 그 일차의 첫 성취기준(course.js 의 DAY_STD, 「사물 일차별 성취기준 연결표」).
// - 프로젝트 구간(12~16일차)은 채점 문항이 적고 활동지 중심이라 정답률을 참고용으로만 보여 준다(피드백 근거로 쓰지 않음)
//   [사용자 2026-12-16: 연결표 가안대로].
import { days, standards } from './course.js';
import { pad } from '../lib/url.js';

export const MAIN_STD = {};
for (const d of days) {
  for (const p of d.periods || []) MAIN_STD[`d${pad(d.n)}p${p.n}`] = (d.std || [])[0] || '';
}

/** 참고용으로만 볼 교시: 12~16일차(프로젝트) */
export const REF_PAGES = days.filter((d) => d.n >= 12).flatMap((d) => (d.periods || []).map((p) => `d${pad(d.n)}p${p.n}`));

/** 성취기준 목록(차례대로, 참고용 교시만 걸린 것은 빼고)과 문장 */
export const STD_LIST = Object.keys(standards).filter((s) => Object.entries(MAIN_STD).some(([id, v]) => v === s && !REF_PAGES.includes(id)));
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
