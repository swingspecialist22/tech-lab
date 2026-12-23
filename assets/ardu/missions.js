/* 기술 실습실 · 아두이노 미션 (처음 코드와 성공 확인) */

// s: { t(ms), parts, res } 를 매 화면마다 받아, 성공하면 true
const lit = (s, p) => s.res && s.res.leds && s.res.leds[p.id] && s.res.leds[p.id].bright > .3;
const leds = s => s.parts.filter(p => p.type === 'led');

function blinkCheck() {
  const st = {};
  return s => leds(s).some(p => {
    const k = st[p.id] || (st[p.id] = { on: null, n: 0 });
    const v = lit(s, p);
    if (k.on !== null && v !== k.on) k.n++;
    k.on = v;
    return k.n >= 4;
  });
}
function trafficCheck() {
  const seq = [];
  return s => {
    const on = [...new Set(leds(s).filter(p => lit(s, p)).map(p => p.color))];
    if (on.length === 1 && seq[seq.length - 1] !== on[0]) seq.push(on[0]);
    const k = seq.slice(-3).join(',');
    return ['green,yellow,red', 'yellow,red,green', 'red,green,yellow'].includes(k);
  };
}
function buttonCheck() {
  let ready = false, n = 0;
  return s => {
    const pressed = s.parts.some(p => p.type === 'btn' && p.pressed), on = leds(s).some(p => lit(s, p));
    if (!pressed && !on) ready = true;
    if (pressed && on && ready) { ready = false; n++; }
    return n >= 2;
  };
}
function potCheck() {
  const seen = {};
  return s => {
    leds(s).forEach(p => {
      const b = s.res && s.res.leds && s.res.leds[p.id] ? s.res.leds[p.id].bright : 0;
      if (b > .03 && b < .35) seen.low = 1; else if (b >= .35 && b <= .7) seen.mid = 1; else if (b > .75) seen.high = 1;
    });
    return seen.low && seen.mid && seen.high;
  };
}
function lightCheck() {
  const since = {}, ok = {};
  return s => {
    const ldr = s.parts.filter(p => p.type === 'ldr');
    if (!ldr.length) return false;
    const on = leds(s).some(p => lit(s, p));
    const dark = ldr.every(p => (p.light ?? .6) < .35), bright = ldr.every(p => (p.light ?? .6) > .65);
    const key = dark && on ? 'dark' : bright && !on ? 'bright' : null;
    ['dark', 'bright'].forEach(k => { if (k !== key) since[k] = null; });
    if (key) { since[key] = since[key] ?? s.t; if (s.t - since[key] > 400) ok[key] = true; }
    return ok.dark && ok.bright;
  };
}
function buzzerCheck() {
  const fs = new Set();
  return s => {
    Object.values((s.res && s.res.buz) || {}).forEach(b => { if (b.freq) fs.add(Math.round(b.freq)); });
    return fs.size >= 3;
  };
}
function servoCheck() {
  const seen = {};
  return s => {
    Object.values((s.res && s.res.servo) || {}).forEach(v => {
      if (!v.power || v.angle == null) return;
      if (v.angle <= 15) seen.lo = 1; else if (v.angle >= 75 && v.angle <= 105) seen.mid = 1; else if (v.angle >= 165) seen.hi = 1;
    });
    return seen.lo && seen.mid && seen.hi;
  };
}

export const MISSIONS = [
  { key: 'blink', name: 'LED 깜빡이기', check: blinkCheck,
    text: 'LED를 13번 핀에 연결하고 1초마다 깜빡이게 해 보세요.',
    wiring: '13번 핀 → LED 긴 다리(+) / LED 짧은 다리(−) → 220Ω 저항 → GND',
    ok: '성공! LED가 깜빡여요. 🎉<br><span class="sub">digitalWrite로 켜고 끄고, delay로 기다렸어요.</span>',
    code: `// LED를 1초마다 깜빡이게 해 보세요.
void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);   // LED 켜기
  delay(1000);              // 1초 기다리기
  // 여기에 LED를 끄고 1초 기다리는 코드를 써 보세요.
}
` },
  { key: 'traffic', name: '신호등', check: trafficCheck,
    text: '초록 → 노랑 → 빨강 순서로 켜지는 신호등을 만들어 보세요.',
    wiring: '빨강 LED는 11번, 노랑은 10번, 초록은 9번 핀. LED마다 저항을 거쳐 GND로',
    ok: '성공! 초록 → 노랑 → 빨강 순서로 켜져요. 🎉',
    code: `// 신호등: 초록 3초 → 노랑 1초 → 빨강 3초
int red = 11;
int yellow = 10;
int green = 9;

void setup() {
  pinMode(red, OUTPUT);
  pinMode(yellow, OUTPUT);
  pinMode(green, OUTPUT);
}

void loop() {
  digitalWrite(green, HIGH);
  delay(3000);
  digitalWrite(green, LOW);
  // 노랑 1초, 빨강 3초를 이어서 써 보세요.
}
` },
  { key: 'button', name: '버튼', check: buttonCheck,
    text: '버튼을 누르는 동안만 LED가 켜지게 해 보세요.',
    wiring: '버튼 한쪽 → 5V / 다른 쪽 → 2번 핀, 그리고 10kΩ 저항 → GND. LED는 13번 핀',
    ok: '성공! 버튼을 누를 때만 LED가 켜져요. 🎉<br><span class="sub">digitalRead로 버튼을 읽고, if로 LED를 켜고 껐어요.</span>',
    code: `// 버튼을 누르는 동안만 LED 켜기
int buttonPin = 2;
int ledPin = 13;

void setup() {
  pinMode(buttonPin, INPUT);
  pinMode(ledPin, OUTPUT);
}

void loop() {
  int state = digitalRead(buttonPin);   // 누르면 HIGH
  // state가 HIGH이면 LED를 켜고, 아니면 끄는 코드를 써 보세요.
}
` },
  { key: 'pot', name: '가변저항', check: potCheck,
    text: '가변저항을 돌리면 LED 밝기가 바뀌게 해 보세요.',
    wiring: '가변저항 양쪽 다리 → 5V와 GND / 가운데 다리 → A0. LED는 9번(~) 핀에서 저항을 거쳐 GND로',
    ok: '성공! 가변저항으로 LED 밝기를 조절해요. 🎉<br><span class="sub">0~1023으로 읽은 값을 0~255로 바꿔 analogWrite에 넣었어요.</span>',
    code: `// 가변저항으로 LED 밝기 조절하기
void setup() {
  pinMode(9, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int value = analogRead(A0);   // 0~1023
  Serial.println(value);
  // value를 0~255로 바꿔 analogWrite(9, 밝기)로 켜 보세요. (map을 써도 돼요)
  delay(100);
}
` },
  { key: 'light', name: '자동 가로등', check: lightCheck,
    text: '어두워지면 LED가 켜지는 가로등을 만들어 보세요. 아래 밝기 막대로 시험해요.',
    wiring: '5V → 조도 센서 → A0 → 10kΩ 저항 → GND. LED는 13번 핀',
    ok: '성공! 어두우면 켜지고 밝으면 꺼지는 가로등이에요. 🎉<br><span class="sub">조도 센서는 밝을수록 저항이 작아져서 A0 값이 커져요.</span>',
    code: `// 어두우면 켜지는 가로등
void setup() {
  pinMode(13, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int light = analogRead(A0);   // 밝을수록 큰 값
  Serial.println(light);
  // 시리얼 모니터 값을 보고, 어두우면 LED를 켜고 밝으면 끄는 코드를 써 보세요.
  delay(100);
}
` },
  { key: 'buzzer', name: '부저', check: buzzerCheck,
    text: '부저로 도·레·미를 연주해 보세요.',
    wiring: '8번 핀 → 부저 + / 부저 − → GND',
    ok: '성공! 도·레·미가 울려요. 🎉<br><span class="sub">tone(핀, 주파수)에서 주파수가 클수록 높은 소리가 나요.</span>',
    code: `// 도(262) 레(294) 미(330)
void setup() {
}

void loop() {
  tone(8, 262);   // 도
  delay(500);
  // 레와 미도 이어서 연주해 보세요.
  noTone(8);
  delay(1000);
}
` },
  { key: 'servo', name: '서보 모터', check: servoCheck,
    text: '서보 모터를 0°, 90°, 180°로 움직여 보세요.',
    wiring: '서보 갈색 선 → GND / 빨간 선 → 5V / 주황 선 → 9번 핀',
    ok: '성공! 서보가 0°, 90°, 180°로 움직여요. 🎉<br><span class="sub">write(각도)로 0~180° 사이 원하는 각도로 돌릴 수 있어요.</span>',
    code: `#include <Servo.h>
// 서보 모터 각도 바꾸기
Servo myServo;

void setup() {
  myServo.attach(9);
}

void loop() {
  myServo.write(0);
  delay(1000);
  // 90°와 180°로도 움직여 보세요.
}
` },
  { key: 'free', name: '자유 실습', check: null,
    text: '부품을 마음대로 연결하고 코드를 짜 보세요.',
    wiring: '',
    code: `void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
` }
];
