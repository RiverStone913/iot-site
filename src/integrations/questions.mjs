// 빌드가 끝난 뒤 수업 쪽마다 채점되는 문항의 목록을 dist/teacher/questions.json 으로 남긴다.
// 교사용 "학생별 분석"이 학생마다 "전체 문항 가운데 몇 개를 풀었는지"를 셀 때 쓴다. 쪽마다 학습 목표(goals)도 함께 남겨 AI 피드백 초안의 근거로 쓴다.
// 문항의 번호와 차례는 scripts/widgets.js 와 같다: 선택·분류·순서·빈칸(·단답) 문제를 쪽에 나온 차례대로, 그 뒤에 코드의 빈칸 판.
// (학생별 활동 분석 설계안 1단계. 세 과목 사이트가 같은 파일을 쓴다. 쪽 폴더 이름만 다르다.)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIND = { quiz: '선택', classify: '분류', order: '순서', fill: '빈칸', short: '단답' };

export default function questions(folder) {
  return {
    name: 'question-list',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const root = fileURLToPath(dir);
        const base = path.join(root, folder);
        const pages = {};
        const goals = {}; // 쪽 → 학습 목표 글(AI 피드백 초안의 근거)
        const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
        if (fs.existsSync(base)) {
          for (const d of fs.readdirSync(base).filter((x) => /^\d\d$/.test(x)).sort()) {
            for (const p of fs.readdirSync(path.join(base, d)).filter((x) => /^\d$/.test(x)).sort()) {
              const file = path.join(base, d, p, 'index.html');
              if (!fs.existsSync(file)) continue;
              const html = fs.readFileSync(file, 'utf8');
              const list = [];
              // 여는 태그의 속성만 본다(본문 글자에 같은 낱말이 있어도 세지 않게).
              for (const m of html.matchAll(/<[a-zA-Z][^>]*?\sdata-(quiz|classify|order|fill|short)(?=[\s=>])[^>]*>/g)) list.push(KIND[m[1]]);
              for (const m of html.matchAll(/<[a-zA-Z][^>]*?\sdata-codefill(?=[\s=>])[^>]*>/g)) list.push('코드 빈칸');
              if (list.length) pages[`d${d}p${p}`] = list;
              const g = html.match(/<section[^>]*class="goals[^"]*"[^>]*>([\s\S]*?)<\/section>/);
              if (g) {
                const items = [...g[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((x) => plain(x[1])).filter(Boolean);
                if (items.length) goals[`d${d}p${p}`] = items;
              }
            }
          }
        }
        const out = path.join(root, 'teacher', 'questions.json');
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, JSON.stringify({ built: new Date().toISOString(), pages, goals }));
      },
    },
  };
}
