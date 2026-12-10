// 수업 일정 쪽과 첫 화면의 날짜 표시. 기본값으로 먼저 그리고, 기록 서버에 저장된 일정이 오면 다시 그린다.
import { buildSchedule, dayDates, dateLabel, weekday, todayKST, TOTAL_DAYS } from '../lib/schedule.js';
import { siteData, lastSiteData } from './sitedata.js';

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

function drawTable(body, rows) {
  const info = JSON.parse(body.dataset.days || '{}'); // { 1: { title, url, assess }, … }
  const today = todayKST();
  const next = rows.find((r) => r.on && r.date >= today);
  body.replaceChildren();
  rows.forEach((r) => {
    const tr = el('tr', r.on ? '' : 'is-off');
    if (next && r.date === next.date) tr.classList.add('is-next');
    else if (r.date < today) tr.classList.add('is-past');
    const d = info[r.day];

    const th = el('th', '', `${dateLabel(r.date)} (${weekday(r.date)})`);
    th.scope = 'row';
    const kind = el('td');
    kind.append(el('span', `sched-badge ${r.on ? 'sched-badge--on' : 'sched-badge--off'}`, r.on ? (r.day <= TOTAL_DAYS ? `${r.day}일차` : '수업') : '수업 없음'));
    if (next && r.date === next.date) kind.append(el('span', 'sched-badge sched-badge--next', r.date === today ? '오늘' : '다음 수업'));

    const what = el('td');
    if (r.on && d) {
      const a = el('a', '', d.title);
      a.href = d.url;
      what.append(a);
      if (d.assess) what.append(' ', el('span', 'chip chip--assess', `수행평가 ${d.assess}`));
      if (r.note) what.append(el('small', '', r.note));
    } else {
      what.append(r.note || (r.on ? '수업 (회차 밖)' : ''));
    }
    tr.append(th, kind, what);
    body.append(tr);
  });
}

function draw(saved) {
  const rows = buildSchedule(saved);
  document.querySelectorAll('[data-sched-body]').forEach((b) => drawTable(b, rows));
  // 첫 화면 수업 목록의 날짜
  const dates = dayDates(rows);
  document.querySelectorAll('[data-day-date]').forEach((n) => {
    const date = dates[n.dataset.dayDate];
    n.textContent = date ? dateLabel(date) : '날짜 미정';
  });
  const count = rows.filter((r) => r.on).length;
  document.querySelectorAll('[data-sched-count]').forEach((n) => {
    n.textContent = `수요일 ${rows.length}번 가운데 수업이 있는 날은 ${count}번이에요.`;
  });
}

if (document.querySelector('[data-sched-body], [data-day-date]')) {
  draw(lastSiteData()?.schedule || null);
  siteData().then((d) => { if (d) draw(d.schedule); });
}
