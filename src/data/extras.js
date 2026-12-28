// 교시 끝 "더 해 보기"의 내용(사물인터넷과 자동화). 학생이 교시마다 스스로 고른다 [사용자 2026-12-17].
// - 기본 다지기: 구문 카드(설명 + 예시 코드 + 바로 풀어 보는 작은 연습). 코드 문제 옆 "구문 도움말" 단추도 이 교시의 카드를 연다.
// - 심화 도전: 수업 내용을 넓히는 과제 하나. 학생이 사이트에 글·코드로 내면 기록 서버의 "심화제출" 시트에 쌓인다.
// 내용은 Claude 초안(2026-12-18) → 선생님 검토. 카드의 연습은 채점 문항 수(questions.json)에 들어가지 않는다.
// 아두이노(C/C++) 문법. 12~16일차(프로젝트)는 프로젝트가 곧 도전이라 구문 카드만 둔다.
//
// SYNTAX[id] = { title, body(HTML 조금), code, q, answer(여러 답은 |), explain }
// PAGE_SYNTAX[쪽] = [카드 id…]   CHALLENGE[쪽] = { title, task(HTML), starter?(코드), check(교사용 볼 점) }

// 심화 도전 입력 칸 위의 안내(과목마다 실행 환경이 달라서 여기에 둔다)
export const CH_NOTE = '업로드해 본 코드와 시리얼 모니터에 나온 값을 붙여 넣어도 돼요.';

export const SYNTAX = {
  'setup-loop': {
    title: '스케치의 뼈대: setup() 과 loop()',
    body: "<code>setup()</code>은 전원을 켜면 <b>한 번만</b>, <code>loop()</code>는 그 뒤로 <b>끝없이 되풀이</b>해요. 핀 정하기는 setup에, 읽기·판단·출력은 loop에 써요. 문장 끝에는 <code>;</code>을 붙여요.",
    code: `void setup() {
  pinMode(13, OUTPUT);     // 한 번만
}

void loop() {
  digitalWrite(13, HIGH);  // 계속 되풀이
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}`,
    q: "위 loop()가 한 바퀴 도는 데 걸리는 시간은 몇 밀리초일까요?", answer: "1000",
    explain: "delay(500)이 두 번이라 500 + 500 = 1000밀리초(1초)예요.",
  },
  'pin-mode': {
    title: '핀 정하기와 켜고 끄기',
    body: "<code>pinMode(핀, OUTPUT)</code>으로 그 핀을 <b>내보내는 핀</b>으로 정하고, <code>digitalWrite(핀, HIGH)</code>로 켜고 <code>LOW</code>로 꺼요. 읽는 핀은 <code>INPUT</code>으로 정해요.",
    code: `void setup() {
  pinMode(3, OUTPUT);
}

void loop() {
  digitalWrite(3, HIGH);   // 켜기
}`,
    q: "센서 값을 읽는 핀으로 쓸 때 pinMode(핀, ?) 의 ? 에 들어갈 말은?", answer: "INPUT|INPUT_PULLUP",
    explain: "읽는 핀은 INPUT이에요. 버튼처럼 안쪽 저항을 쓰면 INPUT_PULLUP이에요.",
  },
  'delay-ms': {
    title: '기다리기: delay(밀리초)',
    body: "<code>delay()</code>의 단위는 <b>밀리초</b>예요. 1초 = 1000밀리초. delay 동안 보드는 <b>아무것도 하지 않고</b> 기다려요.",
    code: `delay(1000);   // 1초
delay(200);    // 0.2초
delay(2500);   // 2.5초`,
    q: "0.3초를 기다리려면 delay( ? ) 의 ? 는?", answer: "300",
    explain: "0.3 × 1000 = 300밀리초예요.",
  },
  'const-var': {
    title: '이름 붙이기: const int 와 int',
    body: "<code>const int RED = 9;</code>는 9라는 핀 번호에 <b>바뀌지 않는 이름</b>을 붙여요. 값이 바뀌는 상자는 <code>int count = 0;</code>처럼 const 없이 만들어요. 이름을 쓰면 핀을 옮겨도 한 줄만 고치면 돼요.",
    code: `const int RED = 9;     // 바뀌지 않는 값
int count = 0;         // 바뀌는 값

void loop() {
  count = count + 1;   // 된다
  // RED = 10;         // 오류! const 는 바꿀 수 없다
}`,
    q: "const int LED = 3; 다음에 LED = 5; 라고 쓰면 어떻게 될까요? (된다 / 오류)", answer: "오류|에러|error",
    explain: "const로 만든 이름은 값을 바꿀 수 없어 업로드할 때 오류가 나요.",
  },
  'serial-print': {
    title: '보드가 말하기: Serial.print 와 println',
    body: "<code>Serial.begin(9600);</code>으로 통신을 시작하고, <code>print</code>는 줄을 바꾸지 않고, <code>println</code>은 보내고 <b>줄을 바꿔요</b>. 값과 판단을 함께 찍으면 동작을 확인하기 쉬워요.",
    code: `Serial.print("value = ");
Serial.print(512);
Serial.print(",");
Serial.println(1);      // value = 512,1  (여기서 줄 바뀜)`,
    q: "Serial.print(1); Serial.println(2); Serial.print(3); 을 하면 시리얼 모니터의 첫 줄은?", answer: "12",
    explain: "1과 2가 한 줄에 나오고 println에서 줄이 바뀌어, 3은 둘째 줄로 가요.",
  },
  'serial-read': {
    title: 'PC가 말하기: available() 과 read()',
    body: "<code>Serial.available()</code>은 도착한 글자가 있는지, <code>Serial.read()</code>는 <b>한 글자</b>를 꺼내요. 글자 하나는 <code>char</code>에 담고, 비교할 때는 작은따옴표 <code>'1'</code>을 써요(큰따옴표는 문자열).",
    code: `if (Serial.available()) {
  char data = Serial.read();
  if (data == '1') {
    digitalWrite(3, HIGH);
  }
}`,
    q: "글자 하나를 담는 자료형의 이름은?", answer: "char",
    explain: "char는 글자(character) 하나를 담아요.",
  },
  'if-else': {
    title: '판단: if / else if / else',
    body: "위에서부터 차례로 보다가 <b>처음 맞는 하나</b>만 실행해요. 그래서 큰 기준부터 적어요. 같다는 <code>==</code>예요(<code>=</code>는 넣기).",
    code: `int value = 500;
if (value > 680) {
  Serial.println("강");
} else if (value > 340) {
  Serial.println("약");    // 이쪽
} else {
  Serial.println("끔");
}`,
    q: "value 가 700일 때 위 코드는 무엇을 출력할까요?", answer: "강",
    explain: "첫 조건 700 > 680이 참이라 '강'만 출력하고 나머지는 보지 않아요.",
  },
  'logic-ops': {
    title: '조건 묶기: &&, ||, !',
    body: "<code>&amp;&amp;</code>(그리고)는 둘 다 참일 때, <code>||</code>(또는)는 하나라도 참일 때 참이에요. <code>!</code>는 참과 거짓을 뒤집어요.",
    code: `bool bright = true;
bool hot = false;
if (bright && hot) { }    // 거짓: 둘 다는 아님
if (bright || hot) { }    // 참: 하나는 참
if (!hot) { }             // 참`,
    q: "(5 > 3) && (2 > 4) 의 값은 true 일까 false 일까?", answer: "false|0|거짓",
    explain: "2 > 4가 거짓이라 &&로 묶으면 거짓이에요.",
  },
  'analog-write': {
    title: '밝기와 속도: analogWrite(핀, 0~255)',
    body: "<code>analogWrite</code>는 아주 빠르게 켰다 껐다 하며 <b>켜진 시간의 비율</b>을 0~255로 정해요(PWM). 0은 꺼짐, 255는 늘 켜짐이에요. ~ 표시가 있는 핀에서만 돼요.",
    code: `analogWrite(9, 255);   // 가장 밝게
analogWrite(9, 64);    // 4분의 1쯤
analogWrite(9, 0);     // 끄기`,
    q: "절반쯤의 밝기로 하려면 analogWrite(9, ?) 의 ? 는? (정수)", answer: "127|128",
    explain: "255의 절반쯤이라 127이나 128이에요.",
  },
  'digital-read': {
    title: '버튼 읽기: INPUT_PULLUP 과 LOW',
    body: "<code>pinMode(BTN, INPUT_PULLUP)</code>으로 하면 안 누를 때는 <b>HIGH</b>, 누르면 <b>LOW</b>가 돼요. 그래서 '눌렸으면'은 <code>digitalRead(BTN) == LOW</code>예요.",
    code: `const int BTN = 5;
void setup() {
  pinMode(BTN, INPUT_PULLUP);
}
void loop() {
  if (digitalRead(BTN) == LOW) {   // 눌렸다
  }
}`,
    q: "INPUT_PULLUP 으로 정한 버튼을 누르고 있을 때 digitalRead 의 값은? (HIGH / LOW)", answer: "LOW|0",
    explain: "누르면 핀이 GND와 이어져 LOW(0)가 돼요.",
  },
  'edge-c': {
    title: '바뀐 순간 찾기: last 와 now',
    body: "loop는 아주 빨리 돌아 버튼을 한 번 눌러도 여러 번 '눌림'으로 읽혀요. 바로 전 상태 <code>last</code>를 기억해 두고 <code>last == HIGH && now == LOW</code>일 때만 처리하면 <b>한 번 누르면 한 번</b>이 돼요.",
    code: `int last = HIGH;
void loop() {
  int now = digitalRead(BTN);
  if (last == HIGH && now == LOW) {
    // 누른 순간에 한 번만
  }
  last = now;      // 잊지 말기
  delay(20);
}`,
    q: "if (last == LOW && now == HIGH) 는 버튼을 '누른 순간'과 '뗀 순간' 가운데 어느 쪽일까요?", answer: "뗀순간|뗀때|떼는순간",
    explain: "눌림(LOW)에서 안 눌림(HIGH)으로 바뀐 것이니 손을 뗀 순간이에요.",
  },
  'modulo': {
    title: '나머지: % 로 돌아가며 세기',
    body: "<code>%</code>는 나눈 <b>나머지</b>예요. <code>count % 4</code>는 1, 2, 3, 0, 1, 2, 3, 0 … 으로 돌아가서, 누를 때마다 차례를 바꾸는 데 써요.",
    code: `Serial.println(5 % 4);    // 1
Serial.println(8 % 4);    // 0
Serial.println(10 % 3);   // 1`,
    q: "11 % 4 의 값은?", answer: "3",
    explain: "11을 4로 나누면 몫 2, 나머지 3이에요.",
  },
  'random': {
    title: '무작위 수: random(처음, 끝)',
    body: "<code>random(0, 256)</code>은 0부터 255까지 가운데 하나를 골라요. <b>끝 값은 나오지 않아요.</b> <code>randomSeed(analogRead(A0))</code>를 setup에 두면 켤 때마다 다른 순서가 나와요.",
    code: `int v = random(0, 256);   // 0~255
int dice = random(1, 7);  // 1~6`,
    q: "random(10, 20) 이 낼 수 있는 가장 큰 수는?", answer: "19",
    explain: "끝 값 20은 들어가지 않아 19까지예요.",
  },
  'array-for': {
    title: '값을 줄 세우기: 배열',
    body: "<code>int notes[8] = {262, 294, ...};</code>처럼 같은 종류의 값을 한 줄로 담아요. 칸 번호는 <b>0부터</b>라서 8칸이면 0~7이에요. 다른 배열의 같은 번호끼리 짝지어 쓸 수도 있어요.",
    code: `int notes[3] = {262, 330, 392};
Serial.println(notes[0]);   // 262
Serial.println(notes[2]);   // 392
// notes[3] 은 없는 칸!`,
    q: "int a[4] = {5, 8, 2, 9}; 일 때 a[1] 의 값은?", answer: "8",
    explain: "0번 5, 1번 8이에요.",
  },
  'for-c': {
    title: '정한 횟수 되풀이: for',
    body: "<code>for (int i = 0; i &lt; 8; i++)</code>는 i를 0에서 시작해 <b>8보다 작은 동안</b> 하나씩 늘리며 되풀이해요. 그래서 0~7, 모두 8번이에요.",
    code: `for (int i = 0; i < 3; i++) {
  Serial.println(i);    // 0, 1, 2
}`,
    q: "for (int i = 2; i < 7; i++) 는 몇 번 되풀이할까요?", answer: "5",
    explain: "i가 2, 3, 4, 5, 6으로 다섯 번이에요.",
  },
  'tone': {
    title: '소리 내기: tone 과 noTone',
    body: "<code>tone(핀, 주파수, 길이)</code>는 그 높이(Hz)의 소리를 그 시간(밀리초) 동안 내요. 길이를 빼면 <code>noTone(핀)</code>을 부를 때까지 계속 울려요.",
    code: `tone(8, 262, 300);    // 도, 0.3초
delay(400);
tone(8, 440);         // 라, 계속
delay(1000);
noTone(8);            // 멈추기`,
    q: "440Hz 소리를 0.5초 동안 내려면 tone(8, 440, ?) 의 ? 는?", answer: "500",
    explain: "길이의 단위가 밀리초라 0.5초는 500이에요.",
  },
  'analog-read': {
    title: '센서 값 읽기: analogRead',
    body: "<code>analogRead(A0)</code>는 A0 핀의 전압을 <b>0~1023</b> 사이의 수로 알려 줘요. 0은 0V, 1023은 5V예요. 센서마다 커지는 방향(밝을수록? 어두울수록?)을 먼저 확인해요.",
    code: `int value = analogRead(A0);   // 0~1023
Serial.println(value);`,
    q: "analogRead 가 돌려줄 수 있는 가장 큰 값은?", answer: "1023",
    explain: "0부터 1023까지 1024단계예요.",
  },
  'map-c': {
    title: '범위 바꾸기: map 과 constrain',
    body: "<code>map(값, 0, 1023, 0, 255)</code>는 0~1023 값을 0~255로 비율에 맞게 옮겨요(소수점은 버림). 범위 밖 값이 들어오면 결과도 밖으로 나가니 <code>constrain(값, 0, 255)</code>로 잘라요.",
    code: `int speed = map(512, 0, 1023, 0, 255);   // 127
int light = map(900, 200, 800, 0, 255);   // 297 → 범위 밖!
light = constrain(light, 0, 255);         // 255`,
    q: "map(512, 0, 1023, 0, 100) 의 값은? (정수)", answer: "50",
    explain: "512는 1023의 절반쯤이라 50이에요(소수점 버림).",
  },
  'threshold': {
    title: '기준값과 여유 구간',
    body: "기준값 하나로 켜고 끄면 값이 기준 근처에서 흔들릴 때 <b>깜빡여요</b>. 켤 때는 <code>THRESHOLD + GAP</code>, 끌 때는 <code>THRESHOLD - GAP</code>을 쓰고 그 사이에서는 <b>지금 상태를 그대로</b> 두면 안정돼요.",
    code: `if (value >= THRESHOLD + GAP) {
  led = 1;                 // 확실히 어두움
} else if (value <= THRESHOLD - GAP) {
  led = 0;                 // 확실히 밝음
}                          // 그 사이: 그대로`,
    q: "THRESHOLD = 500, GAP = 30, 지금 led = 0 일 때 value 가 515이면 led 는?", answer: "0",
    explain: "515는 530보다 작고 470보다 커서 사이 구간이에요. 그대로 0이에요.",
  },
  'func-c': {
    title: '함수 만들기: 돌려주는 값과 void',
    body: "<code>float readCm() { ... return 값; }</code>처럼 앞에 <b>돌려줄 값의 자료형</b>을 적어요. 아무것도 돌려주지 않는 함수는 <code>void</code>예요. 재료가 있으면 괄호 안에 적어요.",
    code: `float half(float x) {
  return x / 2;
}
void setColor(int r, int g, int b) {
  analogWrite(9, r);
  analogWrite(10, g);
  analogWrite(11, b);
}`,
    q: "값을 돌려주지 않는 함수의 이름 앞에 쓰는 말은?", answer: "void",
    explain: "void는 '없음'이라는 뜻이에요. setup과 loop도 void예요.",
  },
  'float-div': {
    title: '정수 나눗셈과 실수 나눗셈',
    body: "C에서 <b>정수끼리 나누면 소수점을 버려요</b>. <code>7 / 2</code>는 3이에요. 실수 결과가 필요하면 한쪽을 <code>2.0</code>처럼 실수로 써요. 그래서 거리 계산에 <code>29.0</code>, 전압 계산에 <code>5.0</code>을 써요.",
    code: `int a = 7 / 2;        // 3
float b = 7 / 2.0;    // 3.5
float v = 512 * 5.0 / 1023;   // 약 2.5`,
    q: "int 로 계산한 9 / 4 의 값은?", answer: "2",
    explain: "9 ÷ 4 = 2.25인데 정수 나눗셈이라 2예요.",
  },
  'counter-c': {
    title: '연속 횟수 세기',
    body: "조건이 맞으면 <code>count = count + 1</code>, 한 번이라도 안 맞으면 <code>count = 0</code>. 그리고 <code>count &gt;= NEED</code>일 때만 행동하면 잠깐 튀는 잡음에 속지 않아요. 대가는 <b>조금 늦게 반응</b>하는 것이에요.",
    code: `if (cm > 0 && cm < NEAR) {
  count = count + 1;
} else {
  count = 0;
}
if (count >= NEED) {
  // 경보
}`,
    q: "가까움, 가까움, 멂, 가까움, 가까움 순서로 읽었다면 마지막 count 는?", answer: "2",
    explain: "'멂'에서 0이 되고, 그 뒤 두 번 가까워 2예요.",
  },
  'avg-c': {
    title: '평균 내기: 합 ÷ 개수',
    body: "여러 번 잰 값을 <code>sum</code>에 더한 뒤 개수로 나누면 흔들림이 줄어요. 합이 커질 수 있으니 <code>long sum</code>을 쓰고, 나눌 때 <code>(float)sum / COUNT</code>로 실수 나눗셈을 해요.",
    code: `long sum = 0;
for (int i = 0; i < 10; i++) {
  sum = sum + analogRead(A1);
  delay(50);
}
float avg = (float)sum / 10;`,
    q: "10, 20, 30, 40 의 평균은?", answer: "25|25.0",
    explain: "합 100을 4로 나누면 25예요.",
  },
  'library': {
    title: '라이브러리: #include 와 객체 만들기',
    body: "다른 사람이 만든 코드 묶음을 <code>#include \"DHT.h\"</code>로 불러오고, <code>DHT dht(2, DHT11);</code>처럼 <b>이름을 붙여 하나 만든 뒤</b> <code>dht.begin()</code>, <code>dht.readTemperature()</code>처럼 점(.)으로 써요.",
    code: `#include <Servo.h>
Servo servo;           // 서보모터 하나 만들기
void setup() {
  servo.attach(9);
  servo.write(90);
}`,
    q: "라이브러리를 불러오는 줄은 어떤 말로 시작할까요?", answer: "#include|include",
    explain: "#include 뒤에 라이브러리 파일 이름을 적어요.",
  },
  'isnan-return': {
    title: '이번 차례 건너뛰기: isnan 과 return',
    body: "센서 읽기에 실패하면 값이 <b>NaN</b>(숫자가 아님)이 돼요. <code>isnan(값)</code>으로 확인하고, loop 안에서 <code>return;</code>을 만나면 <b>이번 loop를 끝내고</b> 다음 loop를 처음부터 시작해요.",
    code: `float temp = dht.readTemperature();
if (isnan(temp)) {
  return;          // 이번에는 건너뛰기
}
Serial.println(temp);`,
    q: "loop 안에서 return; 을 만나면? (가) 프로그램이 멈춘다 (나) 이번 loop 를 끝내고 다시 loop 를 처음부터", answer: "나|(나)",
    explain: "return은 loop라는 함수 하나를 끝낼 뿐이고, loop는 곧 다시 불려요.",
  },
  'byte-binary': {
    title: '그림을 0과 1로: B01100110',
    body: "도트 매트릭스 한 줄은 LED 8개예요. <code>B</code> 뒤의 0과 1 여덟 자리가 <b>한 줄에서 켤 칸</b>이에요(1 = 켜짐). 여덟 줄을 배열에 담으면 그림 하나가 돼요.",
    code: `byte line = B00111100;   // 가운데 네 칸 켜기
lc.setRow(0, 3, line);   // 3번 줄에 그리기`,
    q: "B10000001 로 한 줄을 그리면 켜지는 LED는 몇 개일까요?", answer: "2",
    explain: "1이 맨 앞과 맨 뒤에 하나씩, 두 개예요.",
  },
  'nested-for': {
    title: '줄과 칸: 이중 for',
    body: "for 안에 for를 넣으면 <b>줄마다 칸을 모두</b> 돌아요. 바깥이 줄(row), 안쪽이 칸(col)이에요. 8 × 8이면 안쪽이 모두 64번 실행돼요.",
    code: `for (int row = 0; row < 8; row++) {
  for (int col = 0; col < 8; col++) {
    lc.setLed(0, row, col, true);
  }
}`,
    q: "바깥 for 가 3번, 안쪽 for 가 4번 돌면 안쪽 내용은 모두 몇 번 실행될까요?", answer: "12",
    explain: "3 × 4 = 12번이에요.",
  },
  'lcd-cursor': {
    title: 'LCD에 쓰기: setCursor(칸, 줄)',
    body: "<code>lcd.setCursor(칸, 줄)</code>로 자리를 정하고 <code>lcd.print()</code>로 써요. 칸과 줄 모두 <b>0부터</b> 세요. 숫자가 짧아지면 앞 글자가 남으니 뒤에 빈칸을 붙여 지워요.",
    code: `lcd.setCursor(0, 0);     // 첫째 줄 맨 앞
lcd.print("Light:");
lcd.setCursor(7, 0);     // 같은 줄 8번째 칸
lcd.print(value);
lcd.print("   ");        // 꼬리 지우기`,
    q: "둘째 줄 맨 앞으로 가려면 setCursor( ? ) 에 무엇을 넣을까요? (예: 3,0)", answer: "0,1|(0,1)",
    explain: "칸 0, 줄 1이에요(줄도 0부터 세요).",
  },
  'hex': {
    title: '16진수: 0x27',
    body: "I2C 장치의 주소는 흔히 16진수로 적어요. <code>0x</code>가 앞에 붙고, 한 자리가 0~9, A~F(10~15)예요. <code>0x27</code> = 2 × 16 + 7 = 39.",
    code: `Serial.println(0x27);        // 39
Serial.println(39, HEX);     // 27`,
    q: "0x20 을 10진수로 바꾸면?", answer: "32",
    explain: "2 × 16 + 0 = 32예요.",
  },
  'soft-serial': {
    title: '시리얼 하나 더: SoftwareSerial',
    body: "PC와 쓰는 <code>Serial</code>은 그대로 두고, 블루투스 모듈과 이야기할 통로를 <code>SoftwareSerial BTSerial(4, 5);</code>로 하나 더 만들어요. 쓰는 법은 Serial과 같아요(<code>available</code>, <code>read</code>, <code>println</code>).",
    code: `#include <SoftwareSerial.h>
SoftwareSerial BTSerial(4, 5);
void setup() {
  BTSerial.begin(9600);
}
void loop() {
  if (BTSerial.available()) {
    char c = BTSerial.read();
  }
}`,
    q: "이 수업의 BLE 모듈이 쓰는 두 핀 번호는? (예: 1,2)", answer: "4,5|4와5|(4,5)",
    explain: "SoftwareSerial BTSerial(4, 5)라서 4번과 5번 핀이에요. 다른 부품을 꽂지 않아요.",
  },
  'millis': {
    title: '멈추지 않고 시간 재기: millis()',
    body: "<code>millis()</code>는 전원이 켜진 뒤 지난 밀리초예요. 마지막으로 한 때를 기억해 두고 <code>millis() - lastSend &gt;= 1000</code>일 때만 하면, delay 없이 <b>1초마다</b> 하면서 그 사이에 명령도 들을 수 있어요.",
    code: `unsigned long lastSend = 0;
void loop() {
  if (millis() - lastSend >= 1000) {
    lastSend = millis();
    // 1초마다 할 일
  }
  // 그 사이에도 다른 일을 한다
}`,
    q: "lastSend = 3000, millis() = 3800 일 때 millis() - lastSend >= 1000 은 참일까 거짓일까?", answer: "거짓|false|0",
    explain: "3800 - 3000 = 800으로 아직 1000이 안 됐어요.",
  },
  'servo': {
    title: '서보모터: attach 와 write(각도)',
    body: "<code>#include &lt;Servo.h&gt;</code>, <code>Servo servo;</code>로 만들고 <code>servo.attach(핀)</code>으로 연결한 뒤 <code>servo.write(각도)</code>로 0~180도 가운데 한 곳으로 보내요. 서보는 그 각도에서 <b>멈춰 있어요</b>.",
    code: `servo.write(0);     // 한쪽 끝
delay(1000);
servo.write(90);    // 가운데
delay(1000);`,
    q: "서보모터를 가운데로 보내려면 write( ? ) 의 ? 는?", answer: "90",
    explain: "0~180의 가운데라 90도예요.",
  },
  'bool-state': {
    title: '상태를 기억하는 변수: bool',
    body: "<code>bool</code>은 <code>true</code>/<code>false</code>만 담아요. '지금 수동 모드인가', '알림을 껐는가'처럼 <b>loop가 돌아도 기억해야 할 상태</b>를 loop 밖(맨 위)에 만들어 둬요.",
    code: `bool muted = false;       // loop 밖에!
void loop() {
  if (pressed) {
    muted = true;
  }
  if (alarm && !muted) {
    tone(8, 880);
  }
}`,
    q: "bool on = false; on = !on; 다음 on 의 값은?", answer: "true|1|참",
    explain: "!는 뒤집기라 false가 true가 돼요.",
  },
  'until-time': {
    title: '정한 시간만: onUntil = millis() + 2000',
    body: "'지금부터 2초 동안'은 <b>끝나는 시각</b>을 적어 두면 쉬워요. <code>onUntil = millis() + 2000;</code> 그리고 <code>millis() &lt; onUntil</code>인 동안만 켜요. delay를 쓰지 않아 그 사이에도 버튼과 센서를 읽어요.",
    code: `unsigned long onUntil = 0;
if (digitalRead(BTN) == LOW) {
  onUntil = millis() + 2000;
}
digitalWrite(LED, millis() < onUntil);`,
    q: "millis() 가 5000일 때 버튼을 눌렀다면 onUntil 은?", answer: "7000",
    explain: "5000 + 2000 = 7000이에요. 7000밀리초가 될 때까지 켜져 있어요.",
  },
}

export const PAGE_SYNTAX = {
  d01p3: ['setup-loop', 'pin-mode', 'delay-ms'],
  d02p2: ['serial-print', 'serial-read', 'const-var'],
  d02p3: ['const-var', 'analog-write', 'func-c'],
  d03p2: ['digital-read', 'edge-c', 'modulo', 'random'],
  d03p3: ['array-for', 'for-c', 'tone'],
  d04p2: ['analog-read', 'map-c', 'if-else'],
  d05p2: ['analog-read', 'if-else', 'map-c'],
  d05p3: ['threshold', 'if-else'],
  d06p2: ['func-c', 'float-div', 'if-else'],
  d06p3: ['counter-c', 'avg-c', 'logic-ops'],
  d07p2: ['library', 'isnan-return', 'counter-c'],
  d07p3: ['array-for', 'for-c', 'func-c'],
  d08p2: ['byte-binary', 'nested-for', 'map-c'],
  d08p3: ['hex', 'lcd-cursor', 'if-else'],
  d09p2: ['float-div', 'avg-c', 'for-c'],
  d10p2: ['soft-serial', 'serial-read', 'millis'],
  d10p3: ['soft-serial', 'serial-read'],
  d11p1: ['servo', 'if-else', 'threshold'],
  d11p2: ['logic-ops', 'until-time', 'bool-state', 'millis'],
  // 12~16일차(프로젝트): 구문 카드만
  d12p3: ['analog-read', 'serial-print'],
  d13p1: ['digital-read', 'pin-mode', 'serial-print'],
  d13p2: ['if-else', 'threshold'],
  d14p1: ['logic-ops', 'bool-state', 'serial-print'],
  d14p2: ['isnan-return', 'bool-state', 'until-time'],
  d14p3: ['soft-serial', 'edge-c', 'bool-state'],
  d15p3: ['const-var', 'func-c'],
};

export const CHALLENGE = {
  d01p3: {
    title: '내 이니셜을 모스 부호로',
    task: "내 이름 영문 이니셜 두 글자를 외부 LED로 <b>모스 부호</b> 깜박이기로 보내요. 점은 0.2초, 선은 0.6초 켜고, 신호 사이 0.2초, 글자 사이 1초를 쉬어요. 같은 일을 되풀이하는 부분은 함수 <code>dot()</code>, <code>dash()</code>로 묶어요.",
    check: "점·선·쉼 길이 비율, 함수로 묶기, loop 안 순서",
  },
  d02p2: {
    title: '명령 늘리기',
    task: "'1' 켜기, '2' 끄기에 더해 <b>'3'</b>을 받으면 세 번 깜박이고, <b>'?'</b>를 받으면 지금 상태(ON/OFF)를 알려 주게 해요. 기록 줄(<code>time_ms,state</code>) 형식은 그대로 지켜요.",
    check: "상태 변수, 새 명령의 if, 기록 형식 유지",
  },
  d02p3: {
    title: '야간 모드 신호등',
    task: "시리얼로 <b>'N'</b>을 받으면 노란불만 천천히 깜박이는 야간 모드, <b>'D'</b>를 받으면 원래 신호등으로 돌아가게 해요. 모드를 기억하는 변수를 두고, 모드마다 loop가 할 일을 나눠요.",
    check: "모드 변수, 모드별 분기, 명령 읽기 위치(신호 도중에도 반영되는지 고민)",
  },
  d03p2: {
    title: '두 번 눌러야 켜지는 스위치',
    task: "버튼을 <b>1초 안에 두 번</b> 누르면 LED가 켜지고 꺼지게(토글) 해요. 한 번만 누르고 1초가 지나면 없던 일로 해요. <code>millis()</code>로 첫 번째 누른 시각을 기억해요.",
    check: "누른 순간 감지, 첫 누름 시각 저장, 시간 차 비교와 되돌리기",
  },
  d03p3: {
    title: '방문자 수 멜로디',
    task: "초인종을 누를 때마다 <b>방문자 수만큼의 음</b>을 도레미 배열에서 차례로 연주해요(1번째 방문은 '도', 3번째는 '도레미'). 8번째 다음은 다시 1부터 세요.",
    check: "배열과 for, 방문 수를 반복 횟수로, % 로 되돌리기",
  },
  d04p2: {
    title: '자연풍 모드',
    task: "가변저항을 <b>맨 끝(값 50 미만)</b>까지 돌리면 '자연풍 모드'가 되어 속도가 80 → 255 → 80으로 천천히 오르내리고, 그 밖에서는 지금처럼 가변저항으로 속도를 정해요. 모터가 멈추지 않는 가장 낮은 값을 재어 적어요.",
    check: "구간에 따른 모드 나누기, for 로 오르내리기, 최소 속도 측정",
  },
  d05p2: {
    title: '해 질 녘 3단계 조명',
    task: "내 자리에서 잰 값으로 <b>밝음 / 어스름 / 어둠</b> 세 구간을 정하고, 조명을 끔 / 약하게 / 강하게 켜요. 구간을 나눈 두 값과 그렇게 정한 근거(잰 값)를 적어요.",
    check: "if/else if 순서, analogWrite 단계, 근거 값",
  },
  d05p3: {
    title: '내 기준값 성적표',
    task: "기준값을 찾을 때 쓰지 않은 <b>새 데이터</b> 10개(밝다 5, 어둡다 5)를 모아, 내 기준값이 몇 번 맞고 헛켜짐·놓침이 몇 번인지 표로 세어요. 여유 구간(GAP)을 넣었을 때 달라진 점도 적어요.",
    check: "시험 데이터 분리, 두 종류의 틀림 구분, GAP 효과 설명",
  },
  d06p2: {
    title: '신호등 후방 감지기',
    task: "후방 감지기에 3색 LED를 더해 60cm 이상이면 초록, 30~60cm 노랑, 30cm 미만 빨강, 값이 0이면 모두 끄기로 해요. 소리와 불빛이 같은 구간 기준을 쓰도록 기준값은 맨 위에 이름으로 한 번만 적어요.",
    check: "구간 판단 순서, 0 처리, 기준값 상수로 빼기",
  },
  d06p3: {
    title: '평균과 연속 조건 견주기',
    task: "같은 경보기에 ① <code>smooth()</code>(최근 5개 평균) ② 연속 3번 조건을 각각 넣어, 같은 시험(손 빨리 스치기 5번, 30cm 안에 머물기 5번)을 해요. 헛경보·놓침·반응이 늦은 정도를 표로 견주고 어느 쪽을 고를지 적어요.",
    check: "두 방법 구현, 같은 조건 시험, 대가(늦음) 설명",
  },
  d07p2: {
    title: '화분 물 주기 알리미',
    task: "토양 수분 값을 <b>촉촉 / 적당 / 마름</b> 세 단계로 나눠 LED 색으로 보여 주고, '마름'이 <b>연속 3번</b>일 때만 짧게 소리를 내요. 습도(DHT11)도 함께 시리얼에 기록해요.",
    check: "세 구간, 연속 조건 재사용, 읽기 실패 처리(isnan)",
  },
  d07p3: {
    title: 'K 바꿔 보기',
    task: "같은 새 점 5개를 K = 1, 3, 5로 각각 판단해 표로 정리해요. 결과가 바뀐 점은 왜 바뀌었는지 이웃을 들어 설명하고, K를 짝수(예: 4)로 하면 생길 수 있는 문제를 적어요.",
    check: "K 에 따른 결과 비교, 이웃 근거 설명, 동점 문제",
  },
  d08p2: {
    title: '움직이는 그림',
    task: "그림 3장(예: 걷는 사람 세 동작)을 배열로 만들어 차례로 보여 주는 <b>애니메이션</b>을 만들어요. 조도 센서 값에 따라 어두울수록 느리게 바뀌게 해요.",
    check: "그림 배열 여러 개, show 함수 재사용, map 으로 간격",
  },
  d08p3: {
    title: '근거 화면 넘기기',
    task: "버튼을 누를 때마다 LCD가 <b>결과 화면</b>(DARK / BRIGHT)과 <b>근거 화면</b>(값/기준값/차이)으로 번갈아 바뀌게 해요. 근거 화면이 꼭 필요한 사람과 필요 없는 사람을 한 명씩 들어 적어요.",
    check: "누른 순간 감지, 화면 상태 변수, clear 또는 꼬리 지우기",
  },
  d09p2: {
    title: '측정 흔들림 경고',
    task: "10번 잰 값의 <b>최고 - 최저</b>가 1℃보다 크면 시리얼에 'UNSTABLE'을 함께 찍어요. 일부러 흔들림을 만들어 보고(손 가까이, 선 흔들기 등) 무엇이 원인이었는지 적어요.",
    check: "최고·최저 구하기, 온도로 바꿔 비교, 원인 탐구",
  },
  d10p2: {
    title: '어두워지는 순간 알리기',
    task: "1초마다 값을 보내는 대신, 조명이 <b>어두워지는 순간</b>과 <b>밝아지는 순간</b>에만 스마트폰에 'DARK!' / 'BRIGHT!'를 한 번 보내요. 여유 구간을 넣어 경계에서 여러 번 보내지 않게 해요.",
    check: "상태 변수와 바뀐 순간, 여유 구간, BTSerial 출력",
  },
  d10p3: {
    title: '판단하는 곳 옮겨 보기',
    task: "'어두우면 LED 켜기'를 ① 보드가 판단하는 버전 ② 값만 보내고 밖(PC 또는 앱)이 판단해 돌려보내는 버전으로 만들어요. 연결을 끊었을 때 두 버전이 어떻게 다르게 움직이는지 시험하고 표로 정리해요.",
    check: "두 구조 구현, 끊김 시험, 장단점 정리",
  },
  d11p1: {
    title: '부드러운 햇빛 가리개',
    task: "가리개가 한 번에 휙 움직이지 않고 <b>1도씩 천천히</b> 내려가고 올라가게 해요. 기준값 근처에서 오르내림을 되풀이하지 않도록 여유 구간도 넣어요.",
    check: "지금 각도 변수, for 또는 한 걸음씩 다가가기, 여유 구간",
  },
  d11p2: {
    title: '수동 모드 자동 풀림',
    task: "스마트폰으로 'D'나 'U'를 보내 수동 모드가 되면, <b>10초(실제로는 1분)</b> 뒤 저절로 자동 모드로 돌아가게 해요. 돌아갈 때 스마트폰에 'AUTO'를 알려요. 이 기능이 왜 필요한지 사용자의 처지에서 적어요.",
    check: "명령 시각 저장(millis), 경과 비교, 상태 바뀔 때 알림",
  },
};

// ② 심화 도전마다 CH_HELP[쪽] = { hints: [단계별 힌트 1~3개], example: 예시(HTML) } — 학생이 눌러야 보인다. (2026-12-28, 데이터 과학과 같은 틀)
// 힌트는 그 교시까지 실습에서 쓴 이름과 함수만 쓴다. 예시는 꼴만 보여 주고 답을 그대로 주지 않는다.
export const CH_HELP = {
  d01p3: {
    hints: [
      `점 하나: 켜고 <code>delay(200)</code> → 끄고 <code>delay(200)</code>. 선 하나는 켜는 시간만 600이에요.`,
      `이것을 <code>void dot() { … }</code>, <code>void dash() { … }</code>로 묶어 setup과 loop 바깥에 둬요.`,
      `loop 안에서 내 이니셜 차례대로 dot()과 dash()를 부르고, 글자가 끝날 때 <code>delay(1000)</code>`,
    ],
    example: `<p>K = 선 점 선 → <code>dash(); dot(); dash(); delay(1000);</code><br>모스 부호 표는 수업 쪽 SOS 힌트 근처나 인터넷의 "모스 부호 알파벳"을 보고 내 글자만 찾아요.</p>`,
  },
  d02p2: {
    hints: [
      `LED 상태를 기억할 변수를 맨 위에 둬요: <code>int on = 0;</code> — '1'에서 1, '2'에서 0으로 바꿔요.`,
      `<code>if (data == '3')</code>에서 for로 세 번 켜고 끄기, <code>if (data == '?')</code>에서 on 값으로 ON/OFF를 출력해요.`,
      `기록 줄은 지금처럼 <code>Serial.print(millis()); Serial.print(","); Serial.println(on);</code> 꼴을 그대로 써요.`,
    ],
    example: `<p>1 → 켜짐(기록 3512,1) / ? → ON / 3 → 세 번 깜박인 뒤 원래 상태로 / 2 → 꺼짐(기록 8120,0)</p>`,
  },
  d02p3: {
    hints: [
      `<code>char mode = 'D';</code>를 맨 위에 둬요. 받은 글자가 'N'이나 'D'면 mode에 넣어요.`,
      `loop는 <code>if (mode == 'N') { 노란불 깜박이기 } else { 원래 신호등 }</code>으로 나눠요.`,
      `원래 신호등은 delay가 길어서 그 사이 받은 명령은 다음 바퀴에 반영돼요. 얼마나 늦는지 시험해 적어요.`,
    ],
    example: `<p>N → (지금 신호가 끝난 뒤) 노란불만 1초 켜짐·1초 꺼짐 되풀이 → D → 빨강부터 다시</p>`,
  },
  d03p2: {
    hints: [
      `실습의 토글처럼 <code>last</code>로 "누른 순간"(HIGH → LOW)만 잡아요.`,
      `누른 순간이 왔을 때 기다리는 중이 아니면 <code>first = millis();</code>로 시각을 적고 기다리기 시작해요. 기다리는 중이었다면 <code>millis() - first &lt; 1000</code>인지 봐요.`,
      `1초 안이면 LED를 토글하고 기다리기를 끝내요. 누르지 않은 채 1초가 지나면 기다리기만 끝내요(없던 일).`,
    ],
    example: `<p>딸깍 딸깍(0.4초 사이) → LED 켜짐 / 딸깍 … 2초 뒤 딸깍 → 아무 일 없음(두 번째가 새 첫 누름)</p>`,
  },
  d03p3: {
    hints: [
      `방문 수 변수 <code>int visit = 0;</code>. 초인종을 누른 순간마다 1 늘려요.`,
      `<code>for (int i = 0; i &lt; visit; i++)</code>로 <code>notes[i]</code>를 차례로 연주해요.`,
      `8 다음은 1로: <code>visit = visit % 8 + 1;</code>처럼 늘리면 1, 2, …, 8, 1, …`,
    ],
    example: `<p>3번째 방문 → notes[0], notes[1], notes[2] → 도 레 미<br>9번째 방문 → 다시 도</p>`,
  },
  d04p2: {
    hints: [
      `가변저항 값이 50 미만이면 자연풍, 아니면 지금처럼 map으로 속도를 정해요: <code>if (pot &lt; 50) { … } else { … }</code>`,
      `자연풍: <code>for (int s = 80; s &lt;= 255; s += 5)</code>로 올리고, 같은 꼴로 내려요. 걸음마다 <code>analogWrite(MOTOR, s); delay(30);</code>`,
      `멈추지 않는 가장 낮은 값은 analogWrite 값을 조금씩 줄여 가며 시리얼에 찍어 찾아요.`,
    ],
    example: `<p>잰 값 예: 70에서는 멈춤, 80부터 돎 → 자연풍 아래 끝 80</p>`,
  },
  d05p2: {
    hints: [
      `밝을 때, 해 질 무렵, 어두울 때 값을 몇 번씩 재어 적고 그 사이에 경계 두 개를 정해요.`,
      `<code>if (light &gt; A) { 끔 } else if (light &gt; B) { 약하게 } else { 강하게 }</code> — 큰 쪽부터 견줘요(센서 방향에 따라 부등호가 반대일 수 있어요).`,
      `약하게·강하게는 <code>analogWrite(LED, 60)</code>, <code>analogWrite(LED, 255)</code>처럼 값만 달라요.`,
    ],
    example: `<p>잰 값 예: 밝음 700~760, 어스름 380~450, 어둠 120~180 → 경계 600, 300</p>`,
  },
  d05p3: {
    hints: [
      `기준값을 정할 때 쓴 값은 빼고, 새로 10개(밝다 5, 어둡다 5)를 재요.`,
      `틀림은 두 가지예요: 헛켜짐(밝은데 켬), 놓침(어두운데 안 켬). 표에 따로 세요.`,
      `GAP을 넣으면 경계 근처 값에서 무엇이 달라지는지(켜졌다 꺼졌다 하는지) 같은 10개로 다시 봐요.`,
    ],
    example: `<table><tr><th></th><th>켬</th><th>안 켬</th></tr><tr><td>어둡다(5)</td><td>○</td><td>○ (놓침)</td></tr><tr><td>밝다(5)</td><td>○ (헛켜짐)</td><td>○</td></tr></table>`,
  },
  d06p2: {
    hints: [
      `맨 위에 <code>const int FAR = 60;</code>, <code>const int NEAR = 30;</code>. 소리 판단과 불빛 판단이 이 이름만 써요.`,
      `차례: <code>if (cm == 0) 모두 끄기 else if (cm &lt; NEAR) 빨강 else if (cm &lt; FAR) 노랑 else 초록</code> — 0을 맨 먼저 걸러요.`,
      `소리 간격도 같은 if 안에서 정하면 기준이 어긋나지 않아요.`,
    ],
    example: `<p>cm 45 → 노랑 + 느린 삐삐 / cm 20 → 빨강 + 빠른 삐삐 / cm 0(못 잼) → 모두 끔</p>`,
  },
  d06p3: {
    hints: [
      `① 평균: 수업의 <code>smooth(readCm())</code> 값으로 판단해요.`,
      `② 연속: <code>if (cm &lt; NEAR) count++; else count = 0;</code> → <code>count &gt;= 3</code>이면 경보.`,
      `같은 시험(빨리 스치기 5번, 머물기 5번)을 두 방법에 똑같이 하고, 헛경보·놓침·늦음을 표로 세요.`,
    ],
    example: `<table><tr><th>방법</th><th>헛경보(스치기 5)</th><th>놓침(머물기 5)</th><th>늦음</th></tr><tr><td>평균</td><td>○</td><td>○</td><td>○</td></tr><tr><td>연속 3번</td><td>○</td><td>○</td><td>○</td></tr></table>`,
  },
  d07p2: {
    hints: [
      `젖은 흙, 적당한 흙, 마른 흙에서 값을 재어 경계 두 개를 정하고 if / else if / else로 세 색을 켜요.`,
      `"마름이 연속 3번"은 6일차의 연속 조건을 그대로: <code>if (마름) count++; else count = 0;</code> → <code>count == 3</code>일 때 tone 한 번.`,
      `DHT11은 읽기 실패가 있어요. <code>isnan(humi)</code>이면 그 줄은 건너뛰고 기록해요.`,
    ],
    example: `<p>기록 예: 412,55 (수분, 습도) / 680,54 / 690,nan → 건너뜀<br>마름 3번째에만 삐 — 4번째부터는 소리 없음</p>`,
  },
  d07p3: {
    hints: [
      `새 점마다 모든 점까지의 거리를 재고, 가까운 차례로 K개를 골라요(수업의 classify와 같은 방법).`,
      `K = 1, 3, 5로 바꿔 판단 결과를 표에 적고, 결과가 바뀐 점은 가까운 이웃들이 어떤 쪽인지 들어 설명해요.`,
      `K가 짝수면 두 쪽이 같은 수(2:2)가 될 수 있어요. 그때 어떻게 정할지가 문제예요.`,
    ],
    example: `<table><tr><th>새 점</th><th>K=1</th><th>K=3</th><th>K=5</th></tr><tr><td>(○, ○)</td><td>마름</td><td>촉촉</td><td>촉촉</td></tr></table><p>바뀐 까닭 예: 가장 가까운 한 점은 마름이지만, 그다음 두 점이 촉촉이라서</p>`,
  },
  d08p2: {
    hints: [
      `그림 3장을 수업의 heart처럼 <code>byte walk1[8] = { … };</code>로 하나씩 만들어요.`,
      `수업의 <code>show(walk1); delay(간격);</code> → walk2 → walk3 차례로 불러요.`,
      `간격은 <code>map(light, 어두운값, 밝은값, 600, 150)</code>처럼 어두울수록 커지게 정해요.`,
    ],
    example: `<p>밝을 때 0.15초마다 장면 바뀜 → 손으로 센서를 가리면 0.6초마다 바뀜</p>`,
  },
  d08p3: {
    hints: [
      `버튼은 3일차의 토글처럼 누른 순간만 잡고, <code>int page = 0;</code>을 0 ↔ 1로 바꿔요.`,
      `<code>if (page == 0)</code>이면 DARK/BRIGHT, 아니면 값·기준값·차이(<code>abs(값 - 기준값)</code>)를 써요.`,
      `화면을 바꿀 때 <code>lcd.clear()</code>를 하거나 줄 끝에 빈칸을 붙여 전 화면 글자가 남지 않게 해요.`,
    ],
    example: `<p>결과 화면: DARK<br>근거 화면: V:312 L:500 / D:188</p>`,
  },
  d09p2: {
    hints: [
      `수업의 10번 재기 for 안에서 이미 <code>low</code>, <code>high</code>를 구해요.`,
      `차이는 값이 아니라 온도로 견줘요: <code>toCelsius(high) - toCelsius(low) &gt; 1.0</code>`,
      `크면 온도를 찍는 줄 뒤에 <code>Serial.print(" UNSTABLE")</code>. 손을 가까이 대거나 선을 흔들며 언제 뜨는지 봐요.`,
    ],
    example: `<p>출력 예: 23.4 / 23.6 / 25.1 UNSTABLE (센서에 손가락이 닿았을 때)</p>`,
  },
  d10p2: {
    hints: [
      `<code>bool dark = false;</code>로 지금 상태를 기억해요.`,
      `밝다가 어두워지는 순간(<code>!dark</code>이고 값이 어두운 기준 밖)에만 <code>BTSerial.println("DARK!")</code> 하고 dark를 true로.`,
      `여유 구간: 어두워지는 기준과 밝아지는 기준을 GAP만큼 떨어뜨려요(예: 500 − 30, 500 + 30).`,
    ],
    example: `<p>값이 520 → 490 → 510 → 465 → DARK! 한 번(465에서) → 다시 밝아져 535 넘을 때 BRIGHT! 한 번</p>`,
  },
  d10p3: {
    hints: [
      `① 보드 판단: 보드가 값을 읽고 스스로 LED를 켜요. 보내는 것은 기록뿐이에요.`,
      `② 밖에서 판단: 보드는 값만 보내고, 밖에서 'L'(켜) / 'O'(꺼) 같은 글자를 돌려받아 그대로 해요.`,
      `연결을 끊고 센서를 가려 보며 두 버전이 어떻게 움직이는지 표에 적어요.`,
    ],
    example: `<table><tr><th>버전</th><th>연결 끊김 때</th><th>좋은 점</th><th>아쉬운 점</th></tr><tr><td>보드 판단</td><td>○</td><td>○</td><td>○</td></tr><tr><td>밖에서 판단</td><td>○</td><td>○</td><td>○</td></tr></table>`,
  },
  d11p1: {
    hints: [
      `<code>int angle = 0;</code>으로 지금 각도를 기억해요.`,
      `목표 각도(내림 90, 올림 0 등)를 정하고, loop마다 <code>if (angle &lt; target) angle++; else if (angle &gt; target) angle--;</code> 뒤 <code>servo.write(angle); delay(15);</code>`,
      `목표는 기준값 ± GAP으로 정해요: 아주 밝을 때만 내리고, 꽤 어두워져야 올려요.`,
    ],
    example: `<p>밝아짐 → 가리개가 1도씩 1.5초쯤 걸려 내려감 / 경계 근처 값에서는 그대로 있음</p>`,
  },
  d11p2: {
    hints: [
      `'D'나 'U'를 받을 때 <code>manual = true;</code>와 함께 <code>manualAt = millis();</code>로 시각을 적어요.`,
      `<code>if (manual &amp;&amp; millis() - manualAt &gt; 10000)</code>이면 자동으로 돌아가요.`,
      `돌아가는 그 순간에만 <code>BTSerial.println("AUTO")</code>를 보내고 manual을 false로.`,
    ],
    example: `<p>D → 가리개 내림(수동) → 10초 뒤 AUTO 알림 → 다시 조도로 자동 판단<br>필요한 까닭 예: 수동으로 바꾼 걸 잊고 나가도 하루 종일 그대로 있지 않게</p>`,
  },
};
