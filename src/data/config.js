// 사이트 전체 설정.

// 채점 기록을 받는 주소(Google Apps Script 웹 앱 URL, .../exec 로 끝난다).
// 비워 두면 기록은 학생 기기에만 남고 교사용 모니터링 화면에는 나타나지 않는다.
// 설치 방법: iot-site/backend/설치 안내.md
export const TRACK_URL = import.meta.env.PUBLIC_TRACK_URL || 'https://script.google.com/macros/s/AKfycbx_Fs_oUnuS-x_ss7Uhs8K3-VNuj1nAwHILdE7nis37_6-zy3HR7mHs_sJ00LvYu5Rs/exec';

// 접속 화면에서 고르는 학교. backend/Code.gs 의 SCHOOLS 와 같아야 한다.
export const SCHOOLS = ['와우고', '봉담고', '화담고'];

// 학번 형식(숫자 5자리: 학년 1자리 + 반 2자리 + 번호 2자리 [사용자 2026-12-17]). backend/Code.gs 의 SID_PATTERN 과 같아야 한다.
export const SID_PATTERN = /^\d{5}$/;

// 수행평가 안내 공개는 교사용 쪽(teacher/04/, teacher/09/ 등)의 "공개 / 비공개" 버튼으로 정한다.
// 아래 날짜는 버튼을 한 번도 누르지 않았거나 기록 서버에 닿지 못할 때만 쓰는 예비 값이다(한국 시간).
// '2027-03-17' 처럼 쓰면 그날 0시부터, '2027-03-17 13:30' 처럼 쓰면 그 시각부터 보인다.
// '' 로 비워 두면 공개하지 않는다. 지금 바로 공개하려면 지난 날짜를 넣는다.
// 안내 내용은 교사용 쪽(teacher/04/ 등)에서 언제든 볼 수 있다.
// 주의: 날짜 전에도 쪽의 원본(소스 보기)에는 내용이 들어 있다. 문항이나 채점 기준은 절대 넣지 않는다.
export const ASSESS_OPEN = {
  1: '',
  2: '',
  3: '',
  4: '',
};
