// 교시 쪽의 메모 칸(<Memo id="..." label="..." />)을 빌드할 때 모은다.
// 메모는 학생 기기에만 저장되므로, 하루나 한 교시의 메모를 모아 PDF로 내게 할 때 질문 글이 필요하다.
const raw = import.meta.glob('../pages/days/*/*.astro', { query: '?raw', import: 'default', eager: true });

export const memos = [];
for (const [path, src] of Object.entries(raw)) {
  const m = path.match(/days\/(\d\d)\/(\d)\.astro$/);
  if (!m) continue;
  for (const x of src.matchAll(/<Memo\s+id="([^"]+)"\s+label="([^"]*)"/g)) {
    memos.push({ id: x[1], day: Number(m[1]), period: Number(m[2]), label: x[2] });
  }
}
// 같은 교시 안에서는 쪽에 나온 차례 그대로 둔다(정렬은 안정적이다).
memos.sort((a, b) => a.day - b.day || a.period - b.period);

export const memosOf = (day, period = null) => memos.filter((x) => x.day === day && (period === null || x.period === period));
