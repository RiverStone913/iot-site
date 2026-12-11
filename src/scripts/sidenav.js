// 왼쪽 수업 목록: 월 묶음을 접고 펼친다.
// 일차 쪽에서는 그 일차가 든 월이 쪽을 만들 때 이미 펼쳐져 있다.
// 그 밖의 쪽에서는 "오늘이거나 다음에 할 수업"이 든 월 하나만 펼친다. 날짜는 수업 일정(기록 서버, 없으면 기본값)을 따른다.
import { buildSchedule, dayDates, todayKST } from '../lib/schedule.js';
import { lastSiteData, siteData } from './sitedata.js';

const groups = [...document.querySelectorAll('[data-side-month]')];
const pinned = groups.some((g) => g.open); // 일차 쪽: 쪽을 만들 때 정한 대로 둔다
let touched = false;

function focusGroup(saved) {
  const dates = dayDates(buildSchedule(saved));
  const today = todayKST();
  const nums = Object.keys(dates).map(Number).sort((a, b) => a - b);
  const next = nums.find((n) => dates[n] >= today) ?? nums[nums.length - 1];
  return groups.find((g) => g.dataset.sideDays.split(',').map(Number).includes(next)) || groups[0];
}

function apply(saved) {
  if (pinned || touched || groups.length === 0) return;
  const g = focusGroup(saved);
  groups.forEach((x) => { x.open = x === g; });
}

if (groups.length) {
  groups.forEach((g) => g.querySelector('summary').addEventListener('click', () => { touched = true; }));
  apply(lastSiteData()?.schedule || null);
  if (!pinned) siteData().then((d) => apply(d?.schedule || null)).catch(() => {});
}
