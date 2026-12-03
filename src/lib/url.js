// 사이트가 하위 경로(/저장소 이름/)에 올라가도 링크가 깨지지 않게 한다.
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function u(path = '/') {
  return base + '/' + String(path).replace(/^\//, '');
}

export const pad = (n) => String(n).padStart(2, '0');
export const dayUrl = (d) => u(`days/${pad(d)}/`);
export const periodUrl = (d, p) => u(`days/${pad(d)}/${p}/`);
