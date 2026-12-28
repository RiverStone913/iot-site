// 규칙 피드백과 학생 화면의 단계 말(학생별 분석 2단계). 교사용 "학생별 분석"과 학생 "내 학습 현황"이 함께 쓴다.
// 세 과목 사이트가 같은 파일을 쓴다. 학생에게는 숫자 대신 단계 말을 보여 준다 [사용자 2026-12-17].

/** 푼 문항이 이보다 적으면 단계를 매기지 않는다 */
export const MIN_N = 3;

// 판단 기준은 "한 번에 맞힌 비율"이다 [사용자 2026-12-17, 50명 시험 데이터 검증 뒤].
// 이 사이트는 맞힐 때까지 다시 풀 수 있어서 끝내 맞힌 비율은 거의 모두 90%를 넘어 약한 학생을 가려내지 못한다.
export const GOOD = 0.75; // 이상이면 "잘하고 있어요"
export const MORE = 0.5;  // 이상이면 "조금 더", 밑이면 "다시 보기"
/** 힌트가 있는 문항의 종류(힌트에 기댄 정도는 이 문항들 가운데서 센다) */
export const HINT_KINDS = ['빈칸', '단답', '코드 빈칸'];

/** 차시(또는 묶음) 하나의 단계. n: 푼 문항, first: 한 번에 맞힌 문항 */
export function levelOf(n, first) {
  if (n < MIN_N) return { key: 'few', word: '아직 푼 문제가 적어요' };
  const r = first / n;
  if (r >= GOOD) return { key: 'good', word: '잘하고 있어요' };
  if (r >= MORE) return { key: 'more', word: '조금 더' };
  return { key: 'again', word: '다시 보기' };
}

/** 힌트에 기댔는가: 힌트가 있는 문항(hn) 가운데 절반 이상을 힌트를 보고 풀었다 */
export const leanedOn = (d) => (d.hn || 0) >= MIN_N && d.hinted / d.hn >= 0.5;

/** 성취기준 문장을 피드백에 넣기 좋게 줄인다: 첫 쉼표나 '-하고' 앞까지, 끝의 '을/를'과 마침표를 떼고, 길면 자른다 */
export function stdBrief(text) {
  let t = String(text || '').split(/[,，]|하고 |이해하고/)[0].trim().replace(/[.。]$/, '');
  t = t.replace(/\s*(을|를|에 대한 이해를 바탕으로)$/, ''); // '…특성을' → '…특성'
  return t.length > 34 ? `${t.slice(0, 33)}…` : t;
}

const pageList = (ps, max = 4) => ps.slice(0, max).map((p) => `${p.label}(${p.title})`).join(', ') + (ps.length > max ? ` 외 ${ps.length - max}개` : '');
/** 차시 이름과 그 차시의 성취기준: 'Ⅲ-02-1 1차시(제목) — 자료형' */
const lessonName = (d) => {
  const briefs = (d.stds || []).map((x) => x.brief || stdBrief(x.text)).filter(Boolean);
  return `${d.label}(${d.title})${briefs.length ? ` — ${briefs.join(', ')}` : ''}`;
};

/**
 * 학기(지금까지) 규칙 피드백 초안(해요체, 숫자 없이). 교사가 읽고 고친 뒤 승인·공개한다.
 * 차시 단위로 판단하고, 그 차시에 들어 있는 성취기준을 함께 적는다 [사용자 2026-12-17].
 * a: { lessons: [{ label, title, stds: [{ label, text, brief }], n, first, hinted, hn(힌트가 있는 문항 수) }], absent: [쪽], partial: [쪽] }  쪽 = { label, title }
 * brief(성취기준의 짧은 이름, data/analysis.js 의 STD_BRIEF)가 있으면 쓰고, 없으면 성취기준 문장을 줄여 쓴다.
 */
export function draftText(a) {
  const lines = [];
  const lv = a.lessons.map((d, i) => ({ ...d, i, lv: levelOf(d.n, d.first) }));
  const good = lv.filter((d) => d.lv.key === 'good' && !leanedOn(d)).sort((x, y) => y.first / y.n - x.first / x.n || y.i - x.i).slice(0, 2).sort((x, y) => x.i - y.i);
  const weak = lv.filter((d) => d.lv.key === 'again' || d.lv.key === 'more').sort((x, y) => x.first / x.n - y.first / y.n).slice(0, 3).sort((x, y) => x.i - y.i);
  const leaned = lv.filter((d) => leanedOn(d) && !weak.includes(d)).slice(0, 2);
  if (good.length) lines.push(`■ 잘하고 있는 차시: ${good.map(lessonName).join(' / ')}. 한 번에 맞힌 문제가 많아요.`);
  weak.forEach((d) => {
    lines.push(`■ ${d.lv.key === 'again' ? '다시 보면 좋은 차시' : '조금 더 연습할 차시'}: ${lessonName(d)}. 한 번에 맞히지 못한 문제를 다시 풀어 보고, 해설을 읽어 봐요.`);
  });
  leaned.forEach((d) => lines.push(`■ 힌트 없이 다시 풀어 보기: ${lessonName(d)}. 힌트를 보고 맞힌 문제가 많아요. 이번에는 힌트 없이 풀어 봐요.`));
  if (a.absent.length) lines.push(`■ 아직 하지 않은 차시: ${pageList(a.absent)}. 수업 쪽을 열어 문제를 풀어 봐요.`);
  if (a.partial.length) lines.push(`■ 덜 푼 차시: ${pageList(a.partial)}. 남은 문제를 마저 풀어 봐요.`);
  // 더 해 보기(학생이 차시 끝에서 스스로 고름) [사용자 2026-12-17]
  const chN = lv.filter((d) => d.ch).length;
  const basicN = lv.filter((d) => d.basic).length;
  if (chN) lines.push(`■ 심화 도전: ${chN > 1 ? '여러 차시에서' : '한 차시에서'} 스스로 골라 냈어요. 더 깊이 생각해 본 점이 좋아요.`);
  if (basicN) lines.push(`■ 기본 다지기: ${basicN > 1 ? '여러 차시에서' : '한 차시에서'} 구문 카드로 문법을 스스로 다시 익혔어요.`);
  if (good.length >= 2 && !chN && lv.some((d) => d.hasCh)) lines.push("■ 잘하는 차시가 많아요. 차시 끝의 '심화 도전'에도 도전해 봐요.");
  if (weak.length && !basicN && weak.some((d) => d.hasSyn)) lines.push("■ 어려웠던 차시는 차시 끝의 '기본 다지기' 구문 카드로 문법을 다시 익혀 봐요.");
  if (!weak.length && !leaned.length && !a.absent.length && !a.partial.length) lines.push(good.length ? '■ 지금처럼 꾸준히 해 봐요.' : '■ 아직 푼 문제가 적어요. 수업 쪽의 문제를 풀어 봐요.');
  return lines.join('\n');
}

const quote = (t) => {
  const x = String(t || '').replace(/\s+/g, ' ').trim();
  return `「${x.length > 26 ? `${x.slice(0, 25)}…` : x}」`;
};
const quoteList = (list, max = 3) => list.slice(0, max).map(quote).join(', ') + (list.length > max ? ` 외 ${list.length - max}개` : '');

/**
 * 수업(차시) 하나의 피드백 초안(해요체, 숫자 없이). 매 수업 뒤에 쓴다 [사용자 2026-12-17].
 * a: { name: '이 수업의 이름', brief: '배운 것(성취기준 짧은 이름)', has: 기록이 있는가, total, n, ok, first,
 *      wrong: [틀린 채 끝난 문제의 내용], leaned: [힌트를 보고 맞힌 문제의 내용], retried: [힌트 없이 여러 번 만에 맞힌 문제의 내용],
 *      extra: { basic, cards, pq, pok, help, ch, hasSyn, hasCh, chHints, chEx } (더 해 보기; chHints 심화 힌트 연 수, chEx 예시 본 수) }
 */
export function draftLesson(a) {
  if (!a.has) return `■ ${a.name}: 이번 수업의 기록이 아직 없어요. 수업 쪽을 열어 문제를 풀어 봐요.`;
  const lines = [`■ ${a.name}${a.brief ? ` — 배운 것: ${a.brief}` : ''}`];
  const allDone = a.total ? a.n >= a.total : a.n > 0;
  if (!a.wrong.length && allDone) lines.push(`모든 문제를 끝까지 맞혔어요.${a.n && a.first / a.n >= GOOD && !a.leaned.length ? ' 한 번에 맞힌 문제가 많아요.' : ''}`);
  else if (!a.wrong.length && a.n) lines.push('푼 문제는 모두 맞혔어요.');
  if (a.wrong.length) lines.push(`■ 다시 풀어 볼 문제: ${quoteList(a.wrong)}. 해설을 읽고 다시 풀어 봐요.`);
  if (a.leaned.length) lines.push(`■ 힌트를 보고 맞힌 문제: ${quoteList(a.leaned)}. 다음에는 힌트 없이 풀어 봐요.`);
  if ((a.retried || []).length) lines.push(`■ 여러 번 고쳐 맞힌 문제: ${quoteList(a.retried)}. 왜 그 답인지 해설로 확인해 봐요.`);
  if (a.total && a.n < a.total) lines.push('■ 아직 풀지 않은 문제가 있어요. 수업 쪽을 다시 열어 마저 풀어 봐요.');
  // 더 해 보기(학생이 차시 끝에서 스스로 고름) [사용자 2026-12-17]
  const x = a.extra || {};
  if (x.ch) lines.push(`■ 심화 도전: 「${x.hasCh}」 과제를 스스로 골라 냈어요.${x.chHints || x.chEx ? ' 힌트를 활용해 끝까지 해낸 점이 좋아요. 다음에는 힌트를 하나 덜 열고 도전해 봐요.' : ''} 선생님이 읽어 볼게요.`);
  else if (x.hasCh && (x.chHints || x.chEx)) lines.push(`■ 심화 도전 「${x.hasCh}」의 힌트까지 살펴봤어요. 생각한 것을 코드나 글로 정리해 내 봐요.`);
  if (x.basic) lines.push(`■ 기본 다지기: 구문 카드로 문법을 스스로 다시 익혔어요.${x.pq && x.pok < x.pq ? ' 틀린 구문 연습은 예시 코드를 한 줄씩 따라가며 한 번 더 해 봐요.' : ''}`);
  const did = a.n && a.first / a.n >= GOOD && !a.wrong.length;
  if (did && x.hasCh && !x.ch && !x.chHints && !x.chEx) lines.push(`■ 다음에는 차시 끝의 '심화 도전'(「${x.hasCh}」)에 도전해 봐요.`);
  if (a.has && !did && x.hasSyn && !x.basic) lines.push("■ 어려웠던 문법은 차시 끝의 '기본 다지기' 구문 카드로 다시 익혀 봐요.");
  return lines.join('\n');
}
