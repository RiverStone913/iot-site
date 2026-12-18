// src/data/project.js 의 KIT 와 STEPS 확인 기준을 Code.gs 에 붙일 글로 만든다.
// 실행: node backend/project-text.mjs  → 출력된 두 줄을 Code.gs 의 PROJECT_KIT_TEXT, PROJECT_STEP_TEXT 자리에 붙인다.
import { KIT, STEPS } from '../src/data/project.js';
const kit = KIT.map((k) => `- ${k.name}(${k.pin}): ${k.what}`).join('\n');
const steps = STEPS.map((s) => `${s.n}단계 ${s.title}(${s.periods.join(', ')}): ` + s.checks.join(' / ')).join('\n');
console.log('const PROJECT_KIT_TEXT = ' + JSON.stringify(kit) + ';');
console.log('const PROJECT_STEP_TEXT = ' + JSON.stringify(steps) + ';');
