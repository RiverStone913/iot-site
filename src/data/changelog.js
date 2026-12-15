// 버전 기록(교사용 /teacher/history/). 사이트를 고칠 때마다 맨 위에 더한다.
// - 같은 날 고친 것은 한 묶음(date)에 모은다. 날짜가 곧 버전 이름이다.
// - kind: 'new'(새 기능) | 'lesson'(수업 내용) | 'fix'(고침)
// - where: 어느 일차·교시인지(있으면). href: 사이트 안의 주소(u()에 넣을 값).
// - server: true 이면 기록 서버(Apps Script)의 Code.gs 나 Forms.gs 를 새 판으로 바꿔야 동작하는 변경이다.
export const changelog = [
  {
    date: '2026-12-15',
    title: '예제 코드 공개 스위치, 버전 기록',
    items: [
      { kind: 'new', text: '예제 코드를 하나씩 학생 화면에 보이거나 숨기는 스위치. 누르면 바로 저장되고 학생 화면에는 30초 안에 반영된다.', where: '1~15일차 운영 메모의 "예제 코드 공개" 칸, 전체 목록', href: 'teacher/codes/', server: true },
      { kind: 'new', text: '버전 기록 쪽(이 쪽).', href: 'teacher/history/' },
    ],
  },
  {
    date: '2026-12-11',
    title: '화면에서 쓰는 활동지, 학교 PC 초기화 대비',
    items: [
      { kind: 'new', text: '공용 PC에서 내 기록 지우기 단추.', where: '매 일차 마지막 교시 끝, 학번 바꾸기 창' },
      { kind: 'new', text: '하루의 활동지와 메모를 PDF 하나로 모아 저장.', where: '매 일차 마지막 교시 끝 (1·2교시 끝에는 그 교시만)' },
      { kind: 'new', text: '화면에서 쓰는 활동지: 사례 해부 카드(2일차 1교시), 위험 요소와 대책(4일차 1교시), 학교 센서 시스템(6일차 1교시), 센서 분류표(8일차 1교시), 센서 카드(9일차 1교시), 센서 지도(10일차 1교시), 디버깅 기록지(10일차 3교시·11일차 2교시).', href: 'teacher/#check' },
      { kind: 'new', text: '측정·실험 기록지: 5일차 2교시, 6일차 2·3교시, 7일차 2·3교시, 8일차 3교시, 11일차 1교시, 13일차 2교시, 14일차 3교시, 15일차 2교시.' },
      { kind: 'new', text: '8×8 그림판(칸을 눌러 그리면 코드가 만들어진다).', where: '8일차 2교시', href: 'days/08/2/' },
      { kind: 'lesson', text: '학교 PC는 다시 켜면 지워지므로, 활동지와 메모는 그 시간 안에 PDF로 저장해 클래스룸에 올리도록 안내. 스케치는 구글 드라이브나 클래스룸 비공개 댓글에.', where: '전 일차, 13~15일차 3교시' },
      { kind: 'lesson', text: '기록 칸이 없던 토의·실험에 메모 칸.', where: '2일차 3교시, 4일차 2교시, 5일차 3교시, 15일차 3교시' },
      { kind: 'lesson', text: '모터가 돌 때 USB 연결이 끊기는 경우의 대처.', where: '4일차 2교시', href: 'days/04/2/' },
      { kind: 'fix', text: '왼쪽 수업 목록을 월별로 접고 펼치기(오늘이나 다음 수업의 월만 펼침).' },
      { kind: 'fix', text: '실험실 링크를 새 탭으로 열기. 실물 확인 결과 15가지를 일차별 운영 메모에 반영.', href: 'teacher/check/' },
    ],
  },
  {
    date: '2026-12-10',
    title: '수업 안내와 일정, 활동 기록 설문지',
    items: [
      { kind: 'new', text: '수업 안내와 수업 일정. 수업이 있는 날과 없는 날은 교사용 쪽에서 고친다.', href: 'teacher/schedule/', server: true },
      { kind: 'new', text: '일차별 활동 기록(구글 설문지) 단추. 학교와 학번을 미리 채워 연다.', where: '매 일차 마지막 교시 끝', href: 'teacher/forms/', server: true },
      { kind: 'new', text: '오른쪽 위 "교사용 기기" 단추: 열쇠를 확인하고 지금 보는 쪽에 맞는 교사용 쪽으로 간다.' },
      { kind: 'new', text: '실물 확인 점검표.', href: 'teacher/check/' },
      { kind: 'new', text: '모둠 활동지 "서비스 해부하기"를 화면에서 직접 쓰고 PDF로 저장.', where: '1일차 2교시', href: 'print/service/' },
      { kind: 'lesson', text: '활동 기록 문항을 학기 말 생활기록부 작성에 참고할 수 있게 보강.', server: true },
    ],
  },
  {
    date: '2026-12-04',
    title: '11~16일차, 웹 리모컨',
    items: [
      { kind: 'lesson', text: '11일차 서보모터와 자동 제어(수행평가 ③ 안내), 12일차 프로젝트 문제 정의와 설계(수행평가 ④ 안내), 13일차 제작: 회로, 14일차 제작: 프로그램, 15일차 사용자 테스트와 개선, 16일차 발표와 돌아보기.', where: '11~16일차' },
      { kind: 'new', text: '웹 리모컨: 앱 인벤터를 쓸 수 없는 스마트폰에서 보드에 글자 보내기.', where: '10일차부터', href: 'remote/' },
      { kind: 'lesson', text: '흐름도 그림과 설명.', where: '11일차 1교시, 12일차 2교시' },
      { kind: 'fix', text: '13~16일차 제목을 수행평가 ④ 과제지의 단계에 맞춤. 카드 묶음 아래 간격.' },
    ],
  },
  {
    date: '2026-12-03',
    title: '첫 판: 1~10일차, 학번 접속과 풀이 기록',
    items: [
      { kind: 'lesson', text: '1~10일차의 1·2·3교시와 일차별 교사용 운영 메모.', where: '1~10일차' },
      { kind: 'new', text: '학교와 학번만 넣고 접속, 문제 풀이 결과를 풀이 모니터링 화면에서 학생별로 보기.', href: 'teacher/monitor/', server: true },
      { kind: 'new', text: '센서 데이터 실험실(값 받기, 그래프, 기준값 찾기, 값 두 개로 판단하기).', where: '5일차부터', href: 'lab/' },
      { kind: 'new', text: '수행평가 안내를 교사용 쪽의 공개 / 비공개 버튼으로 학생 쪽에 열기.', where: '4일차, 9일차 운영 메모(뒤에 11·12일차에도)', server: true },
      { kind: 'new', text: 'AI 융합 수업 계획과 오리엔테이션 미션.', href: 'teacher/ai/' },
      { kind: 'fix', text: '빈칸 채점에서 전각 문자와 문장 부호를 구분하지 않게. 왼쪽 메뉴의 표기를 "N일차"로.' },
    ],
  },
];

export const KINDS = { new: '새 기능', lesson: '수업 내용', fix: '고침' };
