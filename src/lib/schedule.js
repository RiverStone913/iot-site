// 수업 일정: 3월 첫 수요일부터 7월 마지막 수요일까지의 수요일을 만들고,
// 수업이 있는 날에 차례대로 1일차, 2일차… 를 붙인다.
// 수업이 있는 날과 없는 날은 교사용 쪽(/teacher/schedule/)에서 고치며, 고친 내용은 기록 서버에 저장된다.
// 쪽을 만들 때(서버)와 브라우저에서 함께 쓰므로 여기에는 브라우저 전용 기능을 넣지 않는다.

export const YEAR = 2027;
export const TOTAL_DAYS = 16;
const WD = ['일', '월', '화', '수', '목', '금', '토'];

// 교사가 한 번도 고치지 않았을 때 쓰는 기본값. 여기 없는 수요일은 수업이 있는 날이다.
export const DEFAULT_OFF = {
  '2027-04-28': '1차 지필평가 기간 (예정)',
  '2027-05-05': '어린이날',
  '2027-06-02': '프로젝트 사전 과제 주간 (관찰·인터뷰)',
  '2027-06-30': '2차 지필평가 기간 (예정)',
  '2027-07-21': '여름 방학 (예정)',
  '2027-07-28': '여름 방학 (예정)',
};

const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** 그 해 3월 첫 수요일부터 7월 마지막 수요일까지. ['2027-03-03', …] */
export function wednesdays(year = YEAR) {
  const out = [];
  const d = new Date(Date.UTC(year, 2, 1));
  while (d.getUTCDay() !== 3) d.setUTCDate(d.getUTCDate() + 1);
  while (d.getUTCMonth() <= 6) {
    out.push(iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()));
    d.setUTCDate(d.getUTCDate() + 7);
  }
  return out;
}

/** '2027-03-03' → '3월 3일' */
export function dateLabel(date) {
  const [, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일`;
}
export const weekday = (date) => WD[new Date(`${date}T00:00:00Z`).getUTCDay()];

/**
 * saved: 서버에 저장된 { '2027-04-28': { on: false, note: '…' }, … } 또는 null(저장한 적 없음).
 * 돌려주는 것: [{ date, on, note, day }]. day는 수업이 있는 날의 차례(1부터), 없는 날은 0.
 */
export function buildSchedule(saved, year = YEAR) {
  let n = 0;
  return wednesdays(year).map((date) => {
    const s = saved && saved[date];
    const on = s ? s.on !== false : !(date in DEFAULT_OFF);
    const note = s ? String(s.note || '') : DEFAULT_OFF[date] || '';
    if (on) n += 1;
    return { date, on, note, day: on ? n : 0 };
  });
}

/** 일차 → 날짜. { 1: '2027-03-03', … } */
export function dayDates(rows) {
  const map = {};
  rows.forEach((r) => { if (r.day) map[r.day] = r.date; });
  return map;
}

/** 오늘(한국 시간) 날짜를 '2027-03-03' 꼴로. */
export function todayKST(now = Date.now()) {
  return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);
}
