/* 기술 실습실 · 라인 트레이서 미션 (처음 코드와 성공 확인)
   check(world)는 실행할 때마다 새로 만들어지고, 화면마다 s를 받아 { ok } 또는 { hint }를 돌려줘요.
   s: { t(초), x, y, a, still(멈춰 있던 초), moved(출발점에서 떨어진 거리), sens: [왼쪽, 오른쪽] } */
import { MAPS } from './robot-sim.js';

const DRIVE = `// 두 바퀴 속도 정하기: -255(뒤로) ~ 255(앞으로)
void drive(int left, int right) {
  digitalWrite(4, left >= 0 ? HIGH : LOW);
  analogWrite(5, abs(left));
  digitalWrite(7, right >= 0 ? HIGH : LOW);
  analogWrite(6, abs(right));
}`;
const SETUP = `void setup() {
  pinMode(4, OUTPUT);
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(2, INPUT);
  pinMode(3, INPUT);
}`;
const SENS = '// 센서: 왼쪽 2번, 오른쪽 3번 (검은색이면 1, 흰색이면 0)';

// 길을 따라 정해진 곳들을 차례로 지나면 성공
export function route(w, fs, r = 60) {
  const cps = fs.map(f => w.at(f));
  let i = 0;
  return s => {
    while (i < cps.length && Math.hypot(s.x - cps[i].x, s.y - cps[i].y) < r) i++;
    return i >= cps.length ? { ok: true } : null;
  };
}

export const FREE_MAPS = ['oval', 'curvy', 'stopbar', 'eight', 'go'];
export const TEST_MAPS = ['oval', 'curvy', 'eight'];

// 로봇 만들기 › 시험 주행 코드(핀은 코드에 정해져 있어요. 배선이 다르면 로봇이 이상하게 움직여요)
export const TEST_CODE = `// 시험 주행 코드: 선 따라가기 (속도 150)
// 왼쪽 센서 2번, 오른쪽 센서 3번
// 왼쪽 바퀴 5번(속도)·4번(방향), 오른쪽 바퀴 6번(속도)·7번(방향)

${DRIVE}

${SETUP}

void loop() {
  int L = digitalRead(2);
  int R = digitalRead(3);

  if (L == 1 && R == 0) {
    drive(0, 150);      // 왼쪽 센서에 선: 왼쪽으로
  } else if (L == 0 && R == 1) {
    drive(150, 0);      // 오른쪽 센서에 선: 오른쪽으로
  } else {
    drive(150, 150);    // 그 밖에는 앞으로
  }
}
`;

export const MISSIONS = [
  { key: 'go', name: '앞으로 가서 멈추기', map: 'go',
    text: '로봇을 앞으로 보내 초록 상자 안에 멈춰 보세요.',
    ok: '성공! 바퀴 속도와 시간으로 갈 거리를 정했어요. 🎉',
    check: () => {
      const g = MAPS.go.goal;
      return s => {
        if (s.still < .6 || s.moved < 30) return null;
        if (s.x >= g.x0 && s.x <= g.x1 && s.y >= g.y0 && s.y <= g.y1) return { ok: true };
        if (s.x > g.x1) return { hint: '초록 상자를 지나쳤어요. 기다리는 시간(delay)을 줄여 보세요.' };
        if (s.x < g.x0) return { hint: '조금 더 가야 해요. 기다리는 시간(delay)을 늘려 보세요.' };
        return { hint: '똑바로 가지 않았어요. 두 바퀴 속도를 똑같이 맞춰 보세요.' };
      };
    },
    code: `// 로봇을 앞으로 보내 초록 상자 안에 멈춰 보세요.
// 왼쪽 바퀴: 5번(~) 속도, 4번 방향
// 오른쪽 바퀴: 6번(~) 속도, 7번 방향
// 방향 핀이 HIGH면 앞으로, LOW면 뒤로 돌아요.

void setup() {
  pinMode(4, OUTPUT);
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);

  digitalWrite(4, HIGH);   // 왼쪽 바퀴 앞으로
  digitalWrite(7, HIGH);   // 오른쪽 바퀴 앞으로
  analogWrite(5, 150);     // 왼쪽 바퀴 속도 (0~255)
  analogWrite(6, 150);     // 오른쪽 바퀴 속도

  delay(1000);             // 1초 동안 가기. 몇 초가 알맞을까요?

  analogWrite(5, 0);       // 멈추기
  analogWrite(6, 0);
}

void loop() {
}
` },

  { key: 'stop', name: '정지선에서 멈추기', map: 'stop',
    text: '검은 정지선을 만나면 멈춰 보세요. 정지선 자리는 실행할 때마다 바뀌어요.',
    ok: '성공! 센서로 정지선을 알아챘어요. 🎉<br><span class="sub">시간 대신 센서를 쓰면 정지선이 어디 있든 멈출 수 있어요.</span>',
    check: w => s => {
      if (s.moved < 40) return null;
      const fx = Math.max(s.sens[0].x, s.sens[1].x), b = w.band;
      if (s.still >= .6) {
        if (fx >= b.x0 - 8 && fx <= b.x1 + 30) return { ok: true };
        if (fx < b.x0 - 8) return { hint: '정지선 앞에서 멈췄어요. 센서가 검은색(1)을 볼 때 멈추게 해 보세요.' };
      }
      if (fx > b.x1 + 60) return { hint: '정지선을 지나쳤어요. 센서 값이 1이 되면 멈추게 해 보세요.' };
      return null;
    },
    code: `// 검은 정지선을 만나면 멈춰 보세요.
// 정지선 자리는 실행할 때마다 바뀌어요.
${SENS}

${DRIVE}

${SETUP}

void loop() {
  int left = digitalRead(2);   // 왼쪽 센서 읽기

  if (left == 1) {
    // 여기에 멈추는 코드를 써 보세요.
  } else {
    drive(150, 150);           // 앞으로
  }
}
` },

  { key: 'oval', name: '선 따라 한 바퀴', map: 'oval', timed: true,
    text: '검은 선을 따라 한 바퀴 돌아 보세요.',
    ok: '성공! 두 센서로 선을 따라갔어요. 🎉',
    check: w => route(w, [.25, .5, .75, 1]),
    code: `// 검은 선을 따라 한 바퀴 돌아 보세요.
${SENS}

${DRIVE}

${SETUP}

void loop() {
  int L = digitalRead(2);
  int R = digitalRead(3);

  if (L == 0 && R == 0) {
    drive(150, 150);    // 둘 다 흰색: 선이 가운데 있어요. 앞으로
  } else if (L == 1 && R == 0) {
    drive(0, 150);      // 왼쪽 센서에 선: 왼쪽으로 돌기
  }
  // 오른쪽 센서에 선이 걸리면 어떻게 할까요?
}
` },

  { key: 'curvy', name: '구불구불 길', map: 'curvy', timed: true,
    text: '구불구불한 길을 끝까지 달려 보세요. 너무 빠르면 꺾인 곳에서 선을 놓쳐요.',
    lost: '꺾인 곳에서 선을 놓쳤나요? speed를 줄여 보세요.',
    ok: '성공! 알맞은 속도를 찾았어요. 🎉<br><span class="sub">빠를수록 좋은 게 아니라, 센서가 선을 놓치지 않을 만큼이어야 해요.</span>',
    check: w => route(w, [.25, .5, .75, 1], 55),
    code: `// 구불구불한 길을 끝까지 달려 보세요.
// 너무 빠르면 꺾인 곳에서 선을 놓쳐요. speed를 바꿔 보세요.
${SENS}

int speed = 255;   // 0~255

${DRIVE}

${SETUP}

void loop() {
  int L = digitalRead(2);
  int R = digitalRead(3);

  if (L == 0 && R == 0) {
    drive(speed, speed);       // 앞으로
  } else if (L == 1 && R == 0) {
    drive(0, speed);           // 왼쪽으로 돌기
  } else if (L == 0 && R == 1) {
    drive(speed, 0);           // 오른쪽으로 돌기
  }
}
` },

  { key: 'stopbar', name: '정지선 지키기', map: 'stopbar', timed: true,
    text: '선을 따라 달리다 정지선에서 2초 멈추고, 다시 출발해 한 바퀴 돌아오세요.',
    ok: '성공! 정지선을 지키며 한 바퀴 돌았어요. 🎉',
    check: w => {
      const bar = MAPS.stopbar.bar;
      let phase = 0, told = false, rt = null;
      const near = s => Math.abs(s.y - bar.y) < 45;
      return s => {
        if (phase === 0) {
          // 2초 멈춤: 로봇이 서서히 서는 시간을 빼면 1.5초쯤 서 있어요
          if (near(s) && s.x > bar.x - 110 && s.x < bar.x + 20 && s.still >= 1.3) {
            phase = 1; rt = route(w, [.75, 1, 1.25, 1.5]);
            return { hint: '정지선에서 잘 멈췄어요! 이제 한 바퀴 돌아 다시 정지선까지 와 보세요.' };
          }
          if (near(s) && s.x > bar.x + 60 && !told) { told = true; return { hint: '정지선을 지나쳤어요. 두 센서가 모두 1이면 2초 멈추게 해 보세요.' }; }
          return null;
        }
        return rt(s);
      };
    },
    code: `// 선을 따라 달리다 정지선에서 2초 멈추고, 다시 출발해 보세요.
// 두 센서가 모두 검은색(1)이면 정지선이에요.
${SENS}

${DRIVE}

${SETUP}

void loop() {
  int L = digitalRead(2);
  int R = digitalRead(3);

  if (L == 1 && R == 1) {
    // 정지선! 2초 멈췄다가, 정지선을 넘어갈 만큼 조금 앞으로 가 보세요.

  } else if (L == 0 && R == 0) {
    drive(150, 150);
  } else if (L == 1) {
    drive(0, 150);
  } else {
    drive(150, 0);
  }
}
` },

  { key: 'free', name: '자유 주행', map: null,
    text: '길을 골라 마음대로 달려 보세요. 멈춘 동안 로봇을 끌어 옮길 수 있어요.',
    code: `// 길을 골라 마음대로 달려 보세요.
// 왼쪽 바퀴: 5번(~) 속도, 4번 방향 / 오른쪽 바퀴: 6번(~) 속도, 7번 방향
// 센서: 왼쪽 2번(A0), 오른쪽 3번(A1). analogRead로 0~1023 값도 읽을 수 있어요.

${DRIVE}

${SETUP}

void loop() {
  int L = digitalRead(2);
  int R = digitalRead(3);

  if (L == 0 && R == 0) {
    drive(150, 150);
  } else if (L == 1 && R == 0) {
    drive(0, 150);
  } else if (L == 0 && R == 1) {
    drive(150, 0);
  } else {
    drive(150, 150);    // 둘 다 검은색: 갈림길이나 정지선. 그냥 앞으로
  }
}
` }
];
