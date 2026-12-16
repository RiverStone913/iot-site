/**
 * 완성 코드에서 "뼈대"를 만든다.
 * - 맨 바깥의 줄(#include, 핀 정의, 함수의 머리, 자료 묶음 = { … };)은 그대로 둔다.
 * - 함수 안의 줄은 그 줄의 주석만 남긴다. 주석이 없는 줄은 빠진다.
 * - 남은 것이 없는 함수에는 "(여기를 채워요)"를 넣는다.
 * 숨긴 예제 코드 자리에 이 뼈대를 보여 주어, 학생이 주석을 보고 코드를 채우게 한다(<CodeBlock skeleton />).
 * 뼈대는 그대로 컴파일된다(함수 안이 주석뿐이다). 값을 돌려주는 함수는 경고가 날 수 있다.
 */
export function skeletonOf(code) {
  const out = [];
  let depth = 0; // 중괄호 깊이
  let data = false; // 맨 바깥의 자료 묶음 안
  const tidy = (l) => l.replace(/\s+$/, '');
  for (const line of String(code).replace(/\r\n/g, '\n').split('\n')) {
    const m = line.match(/^(.*?)(\/\/.*)?$/);
    const text = (m[1] || '').trim();
    const note = m[2] || '';
    const bare = (m[1] || '').replace(/'.'|"[^"]*"/g, ''); // 글자 안의 중괄호는 세지 않는다
    const open = (bare.match(/\{/g) || []).length;
    const close = (bare.match(/\}/g) || []).length;
    const before = depth;
    depth = Math.max(0, depth + open - close);
    if (before === 0) {
      if (open > close && /=\s*\{$/.test(text)) data = true;
      out.push(tidy(line));
    } else if (data) {
      out.push(tidy(line));
      if (depth === 0) data = false;
    } else if (depth === 0) {
      out.push(tidy(line)); // 함수를 닫는 줄
    } else if (note) {
      out.push('  ' + note); // 들여쓰기는 한 단으로 맞춘다(조건문의 틀은 남기지 않으므로)
    } else if (!text && out.length && out[out.length - 1].trim() !== '' && !/\{$/.test(out[out.length - 1])) {
      out.push('');
    }
  }
  const done = [];
  out.forEach((l, i) => {
    const next = out.slice(i + 1).find((x) => x.trim() !== '') || '';
    if (l.trim() === '' && (/^\}/.test(next) || done.length === 0 || done[done.length - 1].trim() === '')) return;
    done.push(l);
    if (/\)\s*\{\s*(\/\/.*)?$/.test(l) && /^\S/.test(l) && /^\}/.test(next)) done.push('  // (여기를 채워요)');
  });
  while (done.length && done[done.length - 1].trim() === '') done.pop();
  return done.join('\n');
}
