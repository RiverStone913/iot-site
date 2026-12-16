// 교시 쪽의 예제 코드: 교사용 "예제 코드 공개"에서 숨긴 코드는 학생 화면에서 가린다.
// - 숨긴 코드의 목록은 기록 서버의 사이트 설정에 있다(sitedata.js). 30초마다 다시 확인하므로 교사가 바꾸면 새로 고치지 않아도 반영된다.
// - 목록을 알기 전에는 코드를 잠깐 가려 둔다(global.css). 서버에 닿지 못하면 수업이 멈추지 않게 모두 보여 준다.
// - 빈칸 판이 있는 코드(<CodeBlock blanks />)는 숨겼을 때 빈칸 판을, 그 밖의 C 코드는 뼈대 코드를 안내 대신 보여 준다.
// - 교사용 기기에서는 가리지 않고 "학생 화면에서는 숨김"(뼈대가 있으면 "뼈대만") 표시만 붙인다.
// 주의: 가린 코드도 쪽의 원본(소스 보기)에는 들어 있다. 평가 문항이나 정답을 지키는 수단이 아니다.
import { siteData, lastSiteData } from './sitedata.js';

const blocks = [...document.querySelectorAll('.code[data-code-id]')];

if (blocks.length) {
  let isTeacher = false;
  try { isTeacher = localStorage.getItem('iot:teacher') === '1'; } catch { /* 무시 */ }
  let known = false;

  // 빈칸 판이 있는 코드는 처음부터 숨겨져 있고, 교사가 연 것(opened)만 보인다. 그 밖의 코드는 숨긴 목록(hidden)에 있을 때만 숨긴다.
  // opened 가 null 이면(예전 판 서버, 서버에 닿지 못함) 빈칸 판 코드도 다른 코드처럼 다룬다(수업이 멈추지 않게).
  const apply = (hidden, opened = null) => {
    known = true;
    const set = new Set(hidden || []);
    const openSet = opened ? new Set(opened) : null;
    blocks.forEach((b) => {
      const off = 'codeBlanks' in b.dataset && openSet ? !openSet.has(b.dataset.codeId) : set.has(b.dataset.codeId);
      const closed = off && !isTeacher;
      b.dataset.codeState = closed ? 'closed' : 'open';
      const note = b.querySelector('[data-code-closed]');
      const flag = b.querySelector('[data-code-flag]');
      if (note) note.hidden = !closed;
      const skel = b.querySelector('[data-code-skeleton]'); // 뼈대가 있는 코드는 안내 대신 뼈대를 보여 준다
      if (skel) skel.hidden = !closed;
      if (flag) flag.hidden = !(off && isTeacher);
    });
    document.dispatchEvent(new CustomEvent('iot:codes')); // 빈칸 판이 보이는지에 따라 풀이 현황을 다시 그린다(widgets.js)
  };

  const ask = (force) => siteData(force).then((d) => {
    if (d) apply(d.codes, d.codesOpen);
    else if (!known) apply([]);
  }).catch(() => { if (!known) apply([]); });

  const last = lastSiteData();
  if (last) apply(last.codes, last.codesOpen);
  ask(true); // 쪽을 열 때마다 새로 묻는다. 적어 둔 것만 믿으면 교사가 방금 바꾼 것이 늦게 보인다
  setTimeout(() => { if (!known) apply([]); }, 6000); // 서버가 답하지 않으면 보여 준다
  setInterval(() => { if (document.visibilityState === 'visible') ask(true); }, 30000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ask(false); });
}
