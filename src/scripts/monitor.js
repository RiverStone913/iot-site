// 교사용 모니터링 화면. 기록 서버(Apps Script)에서 한 일차의 기록을 받아 학생 × 문항 표로 보여 준다.
import { TRACK_URL, SCHOOLS } from '../data/config.js';

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const form = $('[data-mon-form]');
const stateEl = $('[data-mon-state]');
const outEl = $('[data-mon-out]');
let timer = 0;
let lastData = null;
let lastView = null;

const setState = (text, bad = false) => { stateEl.textContent = text; stateEl.dataset.state = bad ? 'no' : ''; };

try { form.elements.key.value = sessionStorage.getItem('iot:monkey') || ''; } catch { /* 무시 */ }
if (!TRACK_URL) {
  setState('기록 서버 주소가 아직 설정되지 않았어요. backend/설치 안내.md 를 따라 설정한 뒤 다시 빌드해 주세요. 지금은 "예시 데이터로 보기"로 화면만 확인할 수 있어요.', true);
}

/** 기록을 학생 × 문항 표로 모은다. 같은 기록이 두 번 들어와도 결과가 달라지지 않게 '시도 번호'로 계산한다. */
export function aggregate(data, { period = '', school = '' } = {}) {
  const all = data.events.filter((e) => (!period || e.page.endsWith('p' + period)) && (!school || e.school === school));
  // 차시 끝 "더 해 보기"(구문 카드·구문 연습·구문 도움말·심화 열기) 기록은 문항 표에 넣지 않고 학생마다 따로 센다
  const isExtra = (e) => /-[sqh]-/.test(e.item);
  const events = all.filter((e) => !isExtra(e));
  const pages = [...new Set(events.map((e) => e.page))].sort();
  const count = {};
  const labels = {};
  events.forEach((e) => {
    if (e.item === '_visit') count[e.page] = Math.max(count[e.page] || 0, e.total || 0);
    else {
      const n = Number(e.item.split('-')[1]) || 0;
      count[e.page] = Math.max(count[e.page] || 0, n);
      if (e.label) labels[e.item] = e.label;
    }
  });
  const cols = pages.flatMap((p) => Array.from({ length: count[p] || 0 }, (_, i) => {
    const id = `${p}-${i + 1}`;
    return { id, page: p, period: p.slice(-1), n: i + 1, label: labels[id] || '' };
  }));

  const students = new Map();
  const get = (sc, sid) => {
    const k = `${sc}|${sid}`;
    if (!students.has(k)) students.set(k, { school: sc, sid, name: '', inRoster: false, last: 0, visited: false, cells: {}, ex: { cards: new Set(), pq: {}, help: 0, adv: false } });
    return students.get(k);
  };
  const hasRoster = data.roster.length > 0;
  data.roster.forEach((r) => {
    if (school && r.school !== school) return;
    const s = get(r.school, r.sid);
    s.name = r.name;
    s.inRoster = true;
  });
  events.forEach((e) => {
    const s = get(e.school, e.sid);
    s.visited = true;
    s.last = Math.max(s.last, e.at || 0);
    if (e.item === '_visit') return;
    const c = (s.cells[e.item] ||= { tries: 0, ok: false, okTry: 0, right: 0, total: 0, hints: 0 });
    if (e.try >= c.tries) { c.tries = e.try; c.right = e.right; c.total = e.total; }
    c.hints = Math.max(c.hints, e.hints || 0);
    if (e.ok && (!c.okTry || e.try < c.okTry)) { c.ok = true; c.okTry = e.try; }
  });

  all.filter(isExtra).forEach((e) => {
    const s = get(e.school, e.sid);
    s.visited = true;
    s.last = Math.max(s.last, e.at || 0);
    if (e.kind === '구문 카드') s.ex.cards.add(e.item);
    else if (e.kind === '구문 연습') s.ex.pq[e.item] = s.ex.pq[e.item] || e.ok;
    else if (e.kind === '구문 도움') s.ex.help += 1;
    else if (e.kind === '심화 열기') s.ex.adv = true;
  });
  const status = (c) => (!c ? 'none' : c.ok ? (c.okTry === 1 ? 'first' : 'retry') : 'no');
  const rows = [...students.values()].sort((a, b) => SCHOOLS.indexOf(a.school) - SCHOOLS.indexOf(b.school) || a.sid.localeCompare(b.sid, 'ko', { numeric: true }));
  rows.forEach((s) => {
    s.st = cols.map((col) => status(s.cells[col.id]));
    s.tried = s.st.filter((x) => x !== 'none').length;
    s.right = s.st.filter((x) => x === 'first' || x === 'retry').length;
    s.first = s.st.filter((x) => x === 'first').length;
    s.hinted = cols.filter((col) => (s.cells[col.id]?.hints || 0) > 0).length;
    const pq = Object.values(s.ex.pq);
    s.syn = { cards: s.ex.cards.size, pq: pq.length, pok: pq.filter(Boolean).length, help: s.ex.help, adv: s.ex.adv };
  });
  const active = rows.filter((s) => s.visited);
  const colStats = cols.map((col, i) => {
    const tried = active.filter((s) => s.st[i] !== 'none').length;
    const first = active.filter((s) => s.st[i] === 'first').length;
    return { tried, first, rate: tried ? Math.round((first / tried) * 100) : null };
  });
  return { cols, rows, active, colStats, hasRoster };
}

const synText = (x) => [x.cards ? `카드 ${x.cards}` : '', x.pq ? `연습 ${x.pok}/${x.pq}` : '', x.help ? `도움말 ${x.help}` : '', x.adv ? '심화' : ''].filter(Boolean).join(' · ');

const SYMBOL = { first: '●', retry: '◐', no: '✗', none: '·' };

function render(view) {
  const { cols, rows, active, colStats, hasRoster } = view;
  if (rows.length === 0) {
    outEl.innerHTML = '<p>이 조건에 해당하는 기록이 아직 없어요.</p>';
    return;
  }
  const allTried = active.reduce((a, s) => a + s.tried, 0);
  const allFirst = active.reduce((a, s) => a + s.first, 0);
  const hard = colStats
    .map((c, i) => ({ ...c, col: cols[i] }))
    .filter((c) => c.tried >= 2 && c.rate !== null)
    .sort((a, b) => a.rate - b.rate)[0];
  const done = cols.length ? active.filter((s) => s.right === cols.length).length : 0;

  const cell = (s, col, i) => {
    const st = s.st[i];
    const c = s.cells[col.id];
    let txt = SYMBOL[st];
    if (st === 'retry') txt += c.okTry;
    if (st === 'no') txt += c.tries;
    if (c && c.hints) txt += '<sup class="mon-h">h</sup>';
    const tip = (st === 'none' ? '안 풂' : st === 'first' ? '한 번에 맞힘' : st === 'retry' ? `${c.okTry}번째 시도에 맞힘` : `${c.tries}번 시도, 아직 오답${c.total > 1 ? ` (마지막 ${c.right}/${c.total})` : ''}`) + (c && c.hints ? ` · 힌트 ${c.hints}단계` : '');
    return `<td data-st="${st}" title="${esc(tip)}">${txt}</td>`;
  };

  outEl.innerHTML = `
    <ul class="mon-stats">
      <li><b>${active.length}${hasRoster ? `<small> / ${rows.filter((s) => s.inRoster).length}</small>` : ''}</b>접속한 학생${hasRoster ? ' / 명단' : ''}</li>
      <li><b>${cols.length}</b>문항 수</li>
      <li><b>${allTried ? Math.round((allFirst / allTried) * 100) + '%' : '–'}</b>첫 시도 정답률</li>
      <li><b>${done}</b>모두 맞힌 학생</li>
      <li><b>${hard ? `${hard.col.period}교시 ${hard.col.n}번` : '–'}</b>가장 어려워한 문항${hard ? ` (${hard.rate}%)` : ''}</li>
    </ul>
    <div class="table-wrap">
      <table class="mon-table">
        <thead>
          <tr>
            <th scope="col">학교 · 학번</th>
            ${cols.map((c) => `<th scope="col" title="${esc(c.label)}"><small>${c.period}교시</small>${c.n}</th>`).join('')}
            <th scope="col">푼 문항</th><th scope="col">정답</th><th scope="col">한 번에</th><th scope="col" title="단계별 힌트를 연 문항 수">힌트</th><th scope="col" title="차시 끝 기본 다지기: 구문 카드를 편 수 · 구문 연습 맞힘/함 · 코드 문제에서 구문 도움말을 연 수">구문 도움</th><th scope="col">마지막 활동</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((s) => `
            <tr class="${!s.visited ? 'is-absent' : hasRoster && !s.inRoster ? 'is-unknown' : ''}">
              <th scope="row">${esc(s.school)} ${esc(s.sid)}${s.name ? ` <small>${esc(s.name)}</small>` : ''}${hasRoster && !s.inRoster ? ' <small>명단에 없음</small>' : ''}${!s.visited ? ' <small>미접속</small>' : ''}</th>
              ${cols.map((col, i) => cell(s, col, i)).join('')}
              <td>${s.tried}/${cols.length}</td><td>${s.right}</td><td>${s.first}</td><td>${s.hinted || ''}</td><td class="mon-syn">${synText(s.syn)}</td>
              <td>${s.last ? new Date(s.last).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : '–'}</td>
            </tr>`).join('')}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">첫 시도 정답률</th>
            ${colStats.map((c) => `<td title="푼 학생 ${c.tried}명 중 ${c.first}명">${c.rate === null ? '–' : c.rate + '%'}</td>`).join('')}
            <td colspan="6"></td>
          </tr>
        </tfoot>
      </table>
    </div>
    <p class="mon-legend">● 한 번에 맞힘 &nbsp; ◐<i>n</i> n번째 시도에 맞힘 &nbsp; ✗<i>n</i> n번 시도, 아직 오답 &nbsp; · 안 풂 &nbsp; <sup>h</sup> 단계별 힌트를 열고 푼 문항. "구문 도움"은 차시 끝 기본 다지기(카드: 편 구문 카드 수, 연습: 맞힘/함, 도움말: 코드 문제 옆 단추), "심화"는 심화 도전을 열어 본 것이에요(낸 글은 학생별 분석에서 봐요). 칸에 마우스를 올리면 자세한 내용이 보여요.</p>
    <h2 id="items">문항 목록</h2>
    <ol class="mon-items" style="list-style:none;padding:0">
      ${cols.map((c, i) => `<li><b>${c.period}교시 ${c.n}번</b> ${esc(c.label || '(아직 푼 학생이 없어 내용을 알 수 없음)')}${colStats[i].rate === null ? '' : ` — ${colStats[i].rate}%`}</li>`).join('')}
    </ol>`;
}

function show() {
  if (!lastData) return;
  lastView = aggregate(lastData, { period: form.elements.period.value, school: form.elements.school.value });
  render(lastView);
}

const ERRORS = {
  'bad-key': '열쇠가 맞지 않아요.',
  'key-not-set': '서버 스크립트의 TEACHER_KEY를 아직 바꾸지 않았어요. Code.gs 맨 위의 열쇠를 정하고 다시 배포해 주세요.',
  'bad-day': '일차를 골라 주세요.',
};

async function load(quiet = false) {
  if (!TRACK_URL) return;
  const key = form.elements.key.value;
  if (!key) { setState('열쇠를 입력해 주세요.', true); return; }
  if (!quiet) setState('불러오는 중…');
  try {
    const res = await fetch(TRACK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'read', key, day: form.elements.day.value }),
    });
    const data = await res.json();
    if (!data.ok) { setState(ERRORS[data.error] || `불러오지 못했어요. (${data.error})`, true); stopAuto(); return; }
    try { sessionStorage.setItem('iot:monkey', key); } catch { /* 무시 */ }
    lastData = data;
    show();
    setState(`${new Date().toLocaleTimeString('ko-KR')}에 불러왔어요. 기록 ${data.events.length}건.`);
  } catch {
    setState('기록 서버에 연결하지 못했어요. 인터넷 연결과 서버 주소를 확인해 주세요.', true);
  }
}

function stopAuto() { clearInterval(timer); timer = 0; form.elements.auto.checked = false; }

form.addEventListener('submit', (e) => { e.preventDefault(); load(); });
form.elements.period.addEventListener('change', show);
form.elements.school.addEventListener('change', show);
form.elements.day.addEventListener('change', () => { if (lastData && !lastData.demo) load(); });
form.elements.auto.addEventListener('change', () => {
  clearInterval(timer);
  timer = 0;
  if (form.elements.auto.checked) { load(); timer = setInterval(() => load(true), 20000); }
});

/* 화면 확인용 예시 데이터 (서버에 보내지 않는다) */
$('[data-mon-demo]').addEventListener('click', () => {
  stopAuto();
  const day = form.elements.day.value;
  const labels = ['사물 인터넷 기기일까요?', '일어나는 순서대로 놓아 보세요.', '빈칸을 채워 정리해 보세요.', '조건이 아닌 것은?', '어느 단계일까요?', '보안은 디바이스 층에만 적용하면 된다.'];
  const events = [];
  const roster = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  SCHOOLS.forEach((sc, si) => {
    for (let k = 1; k <= 6; k += 1) {
      const sid = String(20100 + (si + 1) * 100 + k);
      roster.push({ school: sc, sid, name: '' });
      if (rnd() < 0.12) continue; // 미접속
      const skill = 0.45 + rnd() * 0.5;
      [2, 3].forEach((p) => {
        const page = `${day}p${p}`;
        events.push({ at: Date.now() - rnd() * 6e5, school: sc, sid, page, item: '_visit', kind: '접속', label: '', ok: true, right: 0, total: 6, try: 0 });
        for (let n = 1; n <= 6; n += 1) {
          if (rnd() > 0.85) break;
          let t = 1;
          while (t <= 4) {
            const ok = rnd() < skill + (t - 1) * 0.2 - (n === 5 ? 0.3 : 0);
            events.push({ at: Date.now() - rnd() * 6e5, school: sc, sid, page, item: `${page}-${n}`, kind: '선택', label: labels[n - 1], ok, right: ok ? 1 : 0, total: 1, try: t });
            if (ok || rnd() < 0.2) break;
            t += 1;
          }
        }
      });
    }
  });
  events.push({ at: Date.now(), school: SCHOOLS[0], sid: '29999', page: `${day}p2`, item: '_visit', kind: '접속', label: '', ok: true, right: 0, total: 6, try: 0 });
  lastData = { ok: true, demo: true, events, roster };
  show();
  setState('예시 데이터예요. 실제 학생 기록이 아니에요.');
});

/* 표를 CSV로 내려받기 (엑셀에서 열림) */
$('[data-mon-csv]').addEventListener('click', () => {
  if (!lastView || lastView.rows.length === 0) { setState('먼저 기록을 불러와 주세요.', true); return; }
  const { cols, rows } = lastView;
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const word = { first: '정답(1회)', retry: '정답(재시도)', no: '오답', none: '' };
  const lines = [
    ['학교', '학번', '이름', ...cols.map((c) => `${c.period}교시 ${c.n}번`), '푼 문항', '정답', '한 번에 정답'].map(q).join(','),
    ...rows.map((s) => [s.school, s.sid, s.name, ...s.st.map((st, i) => (st === 'retry' || st === 'no' ? `${word[st]} ${s.cells[cols[i].id].tries}회` : word[st])), s.tried, s.right, s.first].map(q).join(',')),
  ];
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `풀이기록_${form.elements.day.value}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
});

/* 이 기기를 학생 기기로 되돌리기 */
$('[data-mon-unteacher]')?.addEventListener('click', () => {
  try { localStorage.removeItem('iot:teacher'); } catch { /* 무시 */ }
  setState('이 기기의 교사용 표시를 지웠어요. 교사용 쪽을 다시 열면 다시 표시돼요.');
});
