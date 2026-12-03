// 사이트 전체 설정.

// 채점 기록을 받는 주소(Google Apps Script 웹 앱 URL, .../exec 로 끝난다).
// 비워 두면 기록은 학생 기기에만 남고 교사용 모니터링 화면에는 나타나지 않는다.
// 설치 방법: iot-site/backend/설치 안내.md
export const TRACK_URL = import.meta.env.PUBLIC_TRACK_URL || 'https://script.google.com/macros/s/AKfycbx_Fs_oUnuS-x_ss7Uhs8K3-VNuj1nAwHILdE7nis37_6-zy3HR7mHs_sJ00LvYu5Rs/exec';

// 접속 화면에서 고르는 학교. backend/Code.gs 의 SCHOOLS 와 같아야 한다.
export const SCHOOLS = ['와우고', '봉담고', '화담고'];

// 학번 형식(숫자 4~5자리). backend/Code.gs 의 SID_PATTERN 과 같아야 한다.
export const SID_PATTERN = /^\d{4,5}$/;
