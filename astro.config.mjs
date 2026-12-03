import { defineConfig } from 'astro/config';

// GitHub Pages에 올릴 때는 저장소 이름에 맞춰 환경 변수를 준다.
//   SITE_URL=https://<계정>.github.io  SITE_BASE=/<저장소 이름>/
// 값을 주지 않으면 내 컴퓨터 미리보기용(루트 경로)으로 만든다.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.SITE_BASE || '/',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
