// 교시 쪽의 예제 코드(<CodeBlock … title="…" />)를 빌드할 때 모은다.
// 교사용 쪽에서 코드마다 학생 화면에 보일지 숨길지 고르려면 코드마다 이름표(id)가 필요하다.
// id 는 "쪽 이름-제목의 해시"(예: d02p2-1k3x9af)다. 쪽 안의 순서가 아니라 제목으로 만들기 때문에
// 코드를 끼워 넣거나 순서를 바꿔도 다른 코드의 id 는 그대로다. 제목을 고치면 그 코드의 id 만 바뀐다(다시 '보임'이 된다).
const raw = import.meta.glob('../pages/days/*/*.astro', { query: '?raw', import: 'default', eager: true });

export const DEFAULT_TITLE = '아두이노 스케치';

function hash(text) { // FNV-1a 32비트
  let h = 0x811c9dc5;
  for (const ch of new TextEncoder().encode(text)) {
    h ^= ch;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

export const codeId = (page, title) => `${page}-${hash(title || DEFAULT_TITLE)}`;

/** '/iot-site/days/02/2/' → 'd02p2'. 교시 쪽이 아니면 ''. */
export function pageOf(pathname) {
  const m = String(pathname).match(/days\/(\d\d)\/(\d)\/?(?:index\.html)?$/);
  return m ? `d${m[1]}p${m[2]}` : '';
}

export const codes = [];
for (const [path, src] of Object.entries(raw)) {
  const m = path.match(/days\/(\d\d)\/(\d)\.astro$/);
  if (!m) continue;
  const page = `d${m[1]}p${m[2]}`;
  const seen = new Set();
  for (const x of src.matchAll(/<CodeBlock\b([^>]*)>/g)) {
    const attrs = x[1];
    if (/\btitle=\{/.test(attrs)) throw new Error(`${path}: <CodeBlock> 의 title 은 따옴표로 쓴 글자여야 해요(교사용 "예제 코드 공개" 목록이 제목을 읽어요).`);
    const t = attrs.match(/\btitle="([^"]*)"/) || attrs.match(/\btitle='([^']*)'/);
    const title = t ? t[1] : DEFAULT_TITLE;
    const id = codeId(page, title);
    if (seen.has(id)) throw new Error(`${path}: 한 쪽 안에 제목이 같은 <CodeBlock> 이 둘 있어요("${title}"). 제목을 다르게 해 주세요.`);
    seen.add(id);
    codes.push({ id, page, day: Number(m[1]), period: Number(m[2]), title, text: /\blang="text"/.test(attrs), blanks: /(^|\s)blanks(?=[\s=/]|$)/.test(attrs), skeleton: !/(^|\s)blanks(?=[\s=/]|$)/.test(attrs) && !/\blang="text"/.test(attrs) });
  }
}
// 같은 교시 안에서는 쪽에 나온 차례 그대로 둔다(정렬은 안정적이다).
codes.sort((a, b) => a.day - b.day || a.period - b.period);

export const codesOf = (day = null) => codes.filter((x) => day === null || x.day === day);
