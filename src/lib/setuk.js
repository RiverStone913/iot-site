// 세특 초안(학생별 활동 분석 4단계) — 바이트 세기와 기재요령 점검. 세 과목 사이트가 같은 파일을 쓴다.
// 나이스 바이트: 한글 등 3, 영문·숫자·빈칸·기호 1, 줄바꿈 2 [사용자 2026-12-18: 1500바이트 이내, 최대한 풍부하게]
// 점검은 "후보"를 알려 줄 뿐이다. 최종 판단은 교사가 2026학년도 학교생활기록부 기재요령 원문으로 한다.

export const SETUK_LIMIT = 1500;

export function setukBytes(text) {
  let n = 0;
  for (const c of String(text || '').replace(/\r/g, '')) n += c === '\n' ? 2 : c.charCodeAt(0) <= 0x7f ? 1 : 3;
  return n;
}

// 상호명·제품명·서비스명 후보(일반 명칭으로 바꾸기). 프로그래밍 언어 이름(파이썬 등)은 넣지 않았다.
export const BRANDS = [
  'ChatGPT', '챗GPT', '챗지피티', 'Claude', '클로드', 'Gemini', '제미나이', 'Copilot', '코파일럿', '구글', 'Google', '유튜브', 'YouTube',
  '네이버', '카카오', '삼성', '애플', '마이크로소프트', '아두이노', 'Arduino', '오렌지보드', 'ESP32', '라즈베리파이', '마이크로비트', 'micro:bit',
  'MediaPipe', '미디어파이프', 'OpenCV', '오픈CV', 'Thonny', '토니', '코랩', 'Colab', '앱 인벤터', '앱인벤터', 'App Inventor', '엔트리', '스크래치',
  'VS Code', '티처블 머신', 'Teachable Machine', '캔바', 'Canva', '패들렛', 'Padlet', '노션', 'Notion', '엑셀', '한글 프로그램', 'PyAutoGUI', 'Bluefy',
];

const RULES = [
  { re: /대학교|대학원|[가-힣]{2,}대학(?!생|입시|진학)|교수님?|연구소|박사/, msg: '대학·기관·강사 이름으로 보이는 말이 있어요.' },
  { re: /대회|수상|입상|자격증|토익|TOEIC|토플|TOEFL|TEPS|공인\s*어학|올림피아드/, msg: '교외 대회·수상·자격·어학 시험으로 보이는 말이 있어요.' },
  { re: /\d+\s*(%|퍼센트|점(?![검을이])|회(?![로의])|번째?\s*만에|개\s*중)/, msg: '점수·퍼센트·횟수 같은 수치가 있어요.' },
  { re: /구문\s*카드|힌트|심화\s*도전|기본\s*다지기|웹\s*교과서|사이트|AI\s*코치|확인\s*코드|구글\s*시트/, msg: '웹 교과서 안의 장치 이름이 있어요(일반적인 말로).' },
  { re: /(해요|했어요|어요|아요|예요|이에요|세요)[.!?]?(\s|$)/, msg: '해요체 문장이 있어요(기록부 문체로).' },
  { re: /(^|[.]\s*)(이\s*)?학생은\s/, msg: '"학생은" 같은 주어가 있어요.' },
  { re: /부모|아버지|어머니|가정\s*형편/, msg: '부모·가정에 관한 말이 있어요.' },
  { re: /다른\s*학생(들)?보다|반에서\s*가장|1등|최상위/, msg: '다른 학생과 견주는 말이 있어요.' },
];

/**
 * 세특 글 점검. names: 이 반 학생 이름들, sid: 이 학생 학번
 * 돌려주는 값: [{ level: 'error' | 'warn', msg, hit }]
 */
export function setukCheck(text, { names = [], sid = '' } = {}) {
  const t = String(text || '');
  const out = [];
  const bytes = setukBytes(t);
  if (bytes > SETUK_LIMIT) out.push({ level: 'error', msg: `${SETUK_LIMIT}바이트를 넘어요(${bytes}바이트).` });
  if (/\n/.test(t.trim())) out.push({ level: 'warn', msg: '줄바꿈이 있어요(1번에 2바이트). 한 문단으로 쓰기를 권해요.' });
  if (sid && t.includes(sid)) out.push({ level: 'error', msg: '학번이 들어 있어요.', hit: sid });
  const nm = names.filter((n) => n && n.length >= 2 && t.includes(n));
  if (nm.length) out.push({ level: 'error', msg: '학생 이름이 들어 있어요.', hit: nm.join(', ') });
  const br = BRANDS.filter((b) => t.toLowerCase().includes(b.toLowerCase()));
  if (br.length) out.push({ level: 'warn', msg: '상호명·제품명·서비스명 후보가 있어요(일반 명칭으로).', hit: br.join(', ') });
  RULES.forEach((r) => { const m = t.match(r.re); if (m) out.push({ level: 'warn', msg: r.msg, hit: m[0].trim() }); });
  const big = (t.match(/탁월|완벽|최고의|천재|독보적|압도적/g) || []);
  if (big.length > 1) out.push({ level: 'warn', msg: '과장으로 읽힐 말이 여러 번 있어요.', hit: [...new Set(big)].join(', ') });
  return out;
}
