/* 기술 실습실 · AI 자율주행 로봇 미션
   라즈베리파이(파이썬)가 판단하고, 아두이노(C)가 바퀴와 초음파 센서를 맡아 USB로 글자를 주고받아요.
   world: 바닥판(rover-sim.js), cam: 'webcam'(내가 가르친 AI) / 'field'(로봇 카메라가 표지판 읽기) / 없음
   check(s): s = { still(초), moved(mm), inGoal, cm(앞 거리), bumped, piDone } → { ok } 또는 { hint } */

const DRIVE = `
// 바퀴 속도: -255(뒤로) ~ 255(앞으로)
void drive(int left, int right) {
  digitalWrite(4, left >= 0 ? HIGH : LOW);    // 왼쪽 바퀴 방향
  analogWrite(5, abs(left));                  // 왼쪽 바퀴 속도
  digitalWrite(7, right >= 0 ? HIGH : LOW);   // 오른쪽 바퀴 방향
  analogWrite(6, abs(right));                 // 오른쪽 바퀴 속도
}
`;
const COMMANDS = `  if (Serial.available() > 0) {     // 받은 글자가 있으면
    char c = Serial.read();         // 한 글자 꺼내기
    if (c == 'F') drive(180, 180);         // 앞으로
    else if (c == 'B') drive(-180, -180);  // 뒤로
    else if (c == 'L') drive(-120, 120);   // 왼쪽으로 돌기
    else if (c == 'R') drive(120, -120);   // 오른쪽으로 돌기
    else if (c == 'S') drive(0, 0);        // 멈춤
  }`;

// 글자 받아 바퀴 돌리기
const AR_MOVE = `// 라즈베리파이가 보낸 글자 하나대로 바퀴를 돌려요.
// 약속: F 앞으로, B 뒤로, L 왼쪽, R 오른쪽, S 멈춤

void setup() {
  Serial.begin(9600);     // 라즈베리파이와 같은 속도
  pinMode(4, OUTPUT);
  pinMode(7, OUTPUT);
}

void loop() {
${COMMANDS}
}
${DRIVE}`;

// 글자 받아 바퀴 돌리기 + 0.1초마다 거리 보내기
const AR_SENSE = `// 받은 글자대로 바퀴를 돌리고, 0.1초마다 앞 거리(cm)를 보내요.
const int TRIG = 9, ECHO = 10;   // 초음파 센서
unsigned long last = 0;

void setup() {
  Serial.begin(9600);
  pinMode(4, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

void loop() {
${COMMANDS}
  if (millis() - last >= 100) {     // 0.1초마다
    last = millis();
    Serial.println(distance());     // 거리를 한 줄로 보내기
  }
}

// 초음파 센서로 앞 거리(cm) 재기
int distance() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long t = pulseIn(ECHO, HIGH);     // 소리가 갔다 오는 시간(마이크로초)
  return t / 58;                    // cm로 바꾸기
}
${DRIVE}`;

export const PROMISE = '약속: <b>F</b> 앞으로 · <b>B</b> 뒤로 · <b>L</b> 왼쪽 · <b>R</b> 오른쪽 · <b>S</b> 멈춤';
export const CARD_NAMES = ['없음', '앞으로', '왼쪽', '오른쪽'];

export const MISSIONS = [
  {
    key: 'send', name: '① 명령 보내기', world: 'open',
    text: '라즈베리파이가 글자를 보내 로봇을 도착 칸까지 옮겨 보세요.',
    pi: `# 라즈베리파이 → 아두이노: 글자 하나로 명령을 보내요.
import serial
from time import sleep

arduino = serial.Serial("/dev/ttyACM0", 9600)   # USB로 이어진 아두이노
sleep(2)                 # 아두이노가 다시 켜질 때까지 기다리기

arduino.write(b"F")      # 앞으로
sleep(2)
arduino.write(b"S")      # 멈춤

# 도착 칸까지 가 보세요. L(왼쪽)로 돈 다음 다시 F를 보내면 돼요.
`,
    ar: AR_MOVE,
    check(s) {
      if (s.inGoal && s.still > 0.6) return { ok: true };
      if (s.bumped) return { hint: '로봇이 벽에 닿았어요. sleep 시간을 줄여 보세요.' };
      if (s.piDone && s.still > 1 && s.moved > 60) return { hint: '도착 칸 밖에서 멈췄어요. sleep 시간을 바꿔 보세요. 0.5초쯤 L을 보내면 왼쪽으로 90도쯤 돌아요.' };
      return null;
    },
    ok: '도착! 글자 몇 개로 로봇을 움직였어요.<br><span class="sub">두 보드가 미리 정한 약속(F·L·S…)을 통신 규칙(프로토콜)이라고 해요.</span>'
  },
  {
    key: 'sense', name: '② 거리 받기', world: 'wall', randomWall: true,
    text: '아두이노가 보낸 거리를 보고, 벽 앞 15cm쯤에서 멈추게 하세요.',
    pi: `# 아두이노 → 라즈베리파이: 아두이노가 잰 거리를 받아 판단해요.
import serial
from time import sleep

arduino = serial.Serial("/dev/ttyACM0", 9600, timeout=1)
sleep(2)
arduino.reset_input_buffer()   # 기다리는 동안 쌓인 글자 버리기
arduino.write(b"F")            # 앞으로 출발

while True:
    line = arduino.readline().decode().strip()   # 한 줄 받기
    if line == "":
        continue
    d = int(line)              # 앞 거리(cm)
    print("거리:", d)
    # 벽까지 15cm보다 가까우면 S를 보내 멈추게 해 보세요.
`,
    ar: AR_SENSE,
    check(s) {
      if (s.bumped) return { hint: '벽에 부딪혔어요. d가 15보다 작으면 arduino.write(b"S")로 멈추게 하세요.' };
      if (s.still > 0.6 && s.moved > 60 && s.cm >= 4 && s.cm <= 25) return { ok: true };
      if (s.still > 1.5 && s.moved > 60 && s.cm > 25) return { hint: `벽까지 ${Math.round(s.cm)}cm 남기고 멈췄어요. 조금 더 가까이 가서 멈추게 해 보세요.` };
      return null;
    },
    ok: '벽 앞에서 멈췄어요! 아두이노는 재고, 라즈베리파이는 판단했어요.<br><span class="sub">▶ 다시 실행하면 벽 자리가 바뀌어요. 거리를 보고 멈추니 어디서든 돼요.</span>'
  },
  {
    key: 'card', name: '③ AI 카드 조종', world: 'course', cam: 'webcam',
    text: '카드를 AI에게 가르치고, 카드로 로봇을 몰아 보세요.',
    pi: `# 카드를 카메라에 보여 주면 AI가 알아보고 로봇을 움직여요.
from ai import camera
import serial
from time import sleep

arduino = serial.Serial("/dev/ttyACM0", 9600)
sleep(2)

while True:
    card = camera.see()          # AI가 알아본 카드 이름
    if card == "앞으로":
        arduino.write(b"F")
    elif card == "왼쪽":
        arduino.write(b"L")
    # "오른쪽" 카드도 알아듣게 해 보세요.
    else:
        arduino.write(b"S")      # 모르는 카드면 멈춤
    sleep(0.2)
`,
    ar: AR_MOVE,
    check(s) {
      if (s.inGoal && s.still > 0.6 && s.moved > 200) return { ok: true };
      return null;
    },
    ok: '도착! AI가 알아본 카드가 글자가 되어 바퀴까지 전해졌어요.'
  },
  {
    key: 'auto', name: '④ 자율주행', world: 'course', cam: 'field',
    text: '거리와 표지판을 보고, 로봇이 혼자 도착 칸까지 가게 하세요.',
    pi: `# 거리와 표지판을 보고 로봇이 혼자 도착 칸까지 가요.
from ai import camera
import serial
from time import sleep

arduino = serial.Serial("/dev/ttyACM0", 9600, timeout=1)
sleep(2)
arduino.reset_input_buffer()
arduino.write(b"F")

while True:
    line = arduino.readline().decode().strip()
    if line == "":
        continue
    d = int(line)
    if d < 15:                     # 벽 앞에 왔어요
        arduino.write(b"S")
        sign = camera.see()        # 로봇 카메라로 표지판 읽기
        print("표지판:", sign)
        if sign == "왼쪽":
            arduino.write(b"L")
            sleep(0.5)             # 90도쯤 돌기
        # "오른쪽"과 "도착" 표지판도 알맞게 움직여 보세요.
        arduino.reset_input_buffer()   # 도는 동안 쌓인 거리 버리기
        arduino.write(b"F")
`,
    ar: AR_SENSE,
    check(s) {
      if (s.inGoal && s.still > 0.6 && s.moved > 200) return { ok: true };
      if (s.bumped) return { hint: '벽에 부딪혔어요. 표지판마다 알맞은 글자를 보내고, 도착하면 break로 멈춰 보세요.' };
      return null;
    },
    ok: '혼자서 도착했어요! 자율주행 로봇 완성이에요.<br><span class="sub">센서(아두이노) → 판단(라즈베리파이) → 움직임(아두이노)으로 이어졌어요.</span>'
  }
];
