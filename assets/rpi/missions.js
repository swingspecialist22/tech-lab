/* 기술 실습실 · 라즈베리파이 미션 (처음 코드와 성공 확인)
   s: { t(ms), parts, res } 를 매 화면마다 받아, 성공하면 true */

const lit = (s, p) => s.res && s.res.leds && s.res.leds[p.id] && s.res.leds[p.id].bright > .3;
const leds = s => s.parts.filter(p => p.type === 'led');
const sounding = s => Object.values((s.res && s.res.buz) || {}).some(b => b.freq || b.dc);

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
    return ['green,yellow,red', 'yellow,red,green', 'red,green,yellow'].includes(seq.slice(-3).join(','));
  };
}
// 눌렀을 때 켜지고, 떼면 꺼지기를 두 번
function pressCheck(on) {
  let ready = false, n = 0;
  return s => {
    const pressed = s.parts.some(p => p.type === 'btn' && p.pressed), v = on(s);
    if (!pressed && !v) ready = true;
    if (pressed && v && ready) { ready = false; n++; }
    return n >= 2;
  };
}
function dimCheck() {
  const seen = {};
  return s => {
    leds(s).forEach(p => {
      const b = s.res && s.res.leds && s.res.leds[p.id] ? s.res.leds[p.id].bright : 0;
      if (b > .03 && b < .3) seen.low = 1; else if (b >= .35 && b <= .82) seen.mid = 1; else if (b > .85) seen.high = 1;
    });
    return seen.low && seen.mid && seen.high;
  };
}
function melodyCheck() {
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
    text: 'LED를 GPIO17에 연결하고 1초마다 깜빡이게 해 보세요.',
    wiring: 'GPIO17(11번 핀) → LED 긴 다리(+) / LED 짧은 다리(−) → 330Ω 저항 → GND',
    ok: '성공! LED가 깜빡여요. 🎉<br><span class="sub">led.on()과 led.off()로 켜고 끄고, sleep(1)로 1초 기다렸어요.</span>',
    code: `# LED를 1초마다 깜빡이게 해 보세요.
from gpiozero import LED
from time import sleep

led = LED(17)       # GPIO17에 이은 LED

while True:
    led.on()        # 켜기
    sleep(1)        # 1초 기다리기
    # 여기에 LED를 끄고 1초 기다리는 코드를 써 보세요.
` },
  { key: 'button', name: '버튼', check: () => pressCheck(s => leds(s).some(p => lit(s, p))),
    text: '버튼을 누르는 동안만 LED가 켜지게 해 보세요.',
    wiring: '버튼 한쪽 → GPIO2(3번 핀) / 다른 쪽 → GND. 저항은 필요 없어요(속에 풀업 저항이 있어요). LED는 GPIO17',
    ok: '성공! 버튼을 누를 때만 LED가 켜져요. 🎉<br><span class="sub">button.is_pressed로 버튼을 읽고, if와 else로 LED를 켜고 껐어요.</span>',
    code: `# 버튼을 누르는 동안만 LED 켜기
from gpiozero import LED, Button
from time import sleep

led = LED(17)
button = Button(2)

while True:
    if button.is_pressed:   # 누르고 있으면 True
        led.on()
    # 아니면(else) LED를 끄는 코드를 써 보세요.
    sleep(0.05)
` },
  { key: 'traffic', name: '신호등', check: trafficCheck,
    text: '초록 → 노랑 → 빨강 순서로 켜지는 신호등을 만들어 보세요.',
    wiring: '빨강 LED는 GPIO22(15번 핀), 노랑은 GPIO27(13번 핀), 초록은 GPIO17(11번 핀). LED마다 330Ω 저항을 거쳐 GND로',
    ok: '성공! 초록 → 노랑 → 빨강 순서로 켜져요. 🎉',
    code: `# 신호등: 초록 3초 → 노랑 1초 → 빨강 3초
from gpiozero import LED
from time import sleep

red = LED(22)
yellow = LED(27)
green = LED(17)

while True:
    green.on()
    sleep(3)
    green.off()
    # 노랑 1초, 빨강 3초를 이어서 써 보세요.
` },
  { key: 'dim', name: 'LED 밝기', check: dimCheck,
    text: 'PWMLED로 LED를 어둡게, 중간, 가장 밝게 바꿔 보세요.',
    wiring: 'GPIO17(11번 핀) → LED 긴 다리(+) / LED 짧은 다리(−) → 330Ω 저항 → GND',
    ok: '성공! LED 밝기가 바뀌어요. 🎉<br><span class="sub">value를 0(꺼짐)부터 1(가장 밝게) 사이로 정하면, 아주 빠르게 켰다 껐다 하며 밝기를 조절해요(PWM).</span>',
    code: `# LED 밝기 조절하기
from gpiozero import PWMLED
from time import sleep

led = PWMLED(17)

while True:
    led.value = 0.1   # 어둡게
    sleep(1)
    # 0.5(중간)와 1(가장 밝게)도 이어서 써 보세요.
` },
  { key: 'bell', name: '초인종', check: () => pressCheck(sounding),
    text: '버튼을 누르면 부저가 울리고, 떼면 멈추는 초인종을 만들어 보세요.',
    wiring: '버튼 한쪽 → GPIO2(3번 핀) / 다른 쪽 → GND. 부저 + → GPIO18(12번 핀) / 부저 − → GND',
    ok: '성공! 누르면 울리는 초인종이에요. 🎉<br><span class="sub">when_pressed에 할 일을 맡겨 두면, pause()로 기다리는 동안 버튼이 눌릴 때마다 저절로 실행돼요.</span>',
    code: `# 초인종: 누르면 울리고, 떼면 멈추기
from gpiozero import Buzzer, Button
from signal import pause

buzzer = Buzzer(18)
button = Button(2)

button.when_pressed = buzzer.on    # ( ) 없이 써요
# 버튼을 떼면 부저가 꺼지게 해 보세요. (when_released)

pause()    # 프로그램이 끝나지 않고 버튼을 기다려요
` },
  { key: 'melody', name: '도레미', check: melodyCheck,
    text: 'TonalBuzzer로 도·레·미를 연주해 보세요.',
    wiring: 'GPIO18(12번 핀) → 부저 + / 부저 − → GND',
    ok: '성공! 도·레·미가 울려요. 🎉<br><span class="sub">play("C4")처럼 음 이름을 넣으면 그 높이의 소리가 나요.</span>',
    code: `# 도(C4) 레(D4) 미(E4)
from gpiozero import TonalBuzzer
from time import sleep

bz = TonalBuzzer(18)

bz.play("C4")   # 도
sleep(0.5)
# 레와 미도 이어서 연주해 보세요.
bz.stop()
` },
  { key: 'servo', name: '서보 모터', check: servoCheck,
    text: '서보 모터를 -90°, 0°, 90°로 움직여 보세요.',
    wiring: '서보 갈색 선 → GND / 빨간 선 → 5V(2번 핀) / 주황 선 → GPIO18(12번 핀)',
    ok: '성공! 서보가 -90°, 0°, 90°로 움직여요. 🎉<br><span class="sub">angle에 각도를 넣으면 그 각도로 돌아가요.</span>',
    code: `# 서보 모터 각도 바꾸기
from gpiozero import AngularServo
from time import sleep

servo = AngularServo(18, min_angle=-90, max_angle=90)

while True:
    servo.angle = -90
    sleep(1)
    # 0°와 90°로도 움직여 보세요.
` },
  { key: 'free', name: '자유 실습', check: null,
    text: '부품을 마음대로 연결하고 파이썬 코드를 짜 보세요.',
    wiring: '',
    code: `from gpiozero import LED
from time import sleep

led = LED(17)

for i in range(5):
    led.on()
    sleep(0.5)
    led.off()
    sleep(0.5)
    print(i + 1, "번 깜빡였어요")
` }
];
