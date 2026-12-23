/* 기술 실습실 · 스마트팜 코드 미션
   days: 날마다의 날씨(S 맑음, C 흐림, R 비, H 더움), len: 며칠 동안, start: 처음 상태(fixM은 흙 물기를 고정)
   fail(f): 실패하면 까닭을 돌려줘요. 끝까지 버티면 성공 */
const dry = f => (f.m < 30 ? '흙이 너무 말랐어요. 흙 물기 값이 작아지면 펌프를 켜 보세요.' : f.m > 90 ? '물이 넘쳐요. 흙이 충분히 젖으면 펌프를 꺼 보세요.' : null);
function shortDay(f, need) {
  const i = f.dayLight.length - 1;
  if (i >= 0 && f.dayLight[i] < need) return `${i + 1}일째에 빛을 받은 시간이 ${Math.floor(f.dayLight[i])}시간뿐이에요. 햇빛이 약할 때 조명을 켜 보세요.`;
  return null;
}

export const FREE_WX = { S: { name: '맑은 날', days: 'S' }, C: { name: '흐린 날', days: 'C' }, H: { name: '더운 날', days: 'H' }, V: { name: '바뀌는 날씨', days: 'SSCSSHSRCSSSHHSCSSSRCSSHSSCSSH' } };

export const MISSIONS = [
  { key: 'water', name: '물 주기', days: 'SS', len: 2, start: { m: 50 },
    text: '흙이 마르면 물 펌프를 켜서, 이틀 동안 흙 물기를 30~90%(센서 값 300~900) 사이로 지켜 보세요.',
    fail: dry,
    ok: '성공! 흙이 마르면 저절로 물을 주는 장치를 만들었어요. 🎉',
    code: `// 흙이 마르면 물 펌프를 켜 보세요.
// 흙 물기 센서: A0 (0 바싹 마름 ~ 1023 흠뻑 젖음)
// 물 펌프: 7번 (HIGH 켜기, LOW 끄기)

void setup() {
  pinMode(7, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int soil = analogRead(A0);
  Serial.println(soil);

  if (soil < 400) {
    // 흙이 말랐어요. 펌프를 켜 보세요.

  } else {
    // 흙이 촉촉해요. 펌프를 꺼 보세요.

  }
  delay(200);
}
` },

  { key: 'fan', name: '더우면 환풍기', days: 'HH', len: 2, start: { fixM: 60 },
    text: '더운 날이에요. 온실이 30°C를 넘지 않게 환풍기를 돌려 보세요. 서늘할 때는 꺼요.',
    fail: f => (f.T > 30 ? '온실이 30°C를 넘었어요. 조금 더 낮은 온도에서 환풍기를 켜 보세요.' : f.fanCold > 3 ? '서늘한데도 환풍기가 계속 돌아요. 더울 때만 켜 보세요.' : null),
    ok: '성공! 더울 때만 환풍기를 돌려 온실 온도를 지켰어요. 🎉',
    code: `// 온실이 30°C를 넘지 않게 환풍기를 돌려 보세요.
// 온도 센서: A1 (값을 2로 나누면 대략 온도 °C)
// 환풍기: 8번 (HIGH 켜기, LOW 끄기)

void setup() {
  pinMode(8, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int temp = analogRead(A1) / 2;
  Serial.println(temp);

  // 몇 도가 넘으면 환풍기를 켤까요?

  delay(200);
}
` },

  { key: 'light', name: '흐린 날 조명', days: 'SC', len: 2, start: { fixM: 60 },
    text: '햇빛이 약할 때 식물 조명을 켜서, 날마다 12시간 넘게 빛을 받게 해 보세요. 해가 쨍쨍할 때는 꺼요.',
    fail: f => (f.ledBright > 1 ? '해가 쨍쨍한데 조명이 켜져 있어요. 햇빛이 약할 때만 켜 보세요.' : shortDay(f, 12)),
    ok: '성공! 햇빛이 모자랄 때만 조명으로 채웠어요. 🎉',
    code: `// 햇빛이 약하면 식물 조명을 켜 보세요.
// 빛 센서(지붕 위): A2 (0 캄캄함 ~ 1023 아주 밝음)
// 식물 조명: 9번 (HIGH 켜기, LOW 끄기)

void setup() {
  pinMode(9, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int sun = analogRead(A2);
  Serial.println(sun);

  // 햇빛이 얼마보다 약하면 조명을 켤까요?

  delay(200);
}
` },

  { key: 'all', name: '스마트팜 완성', days: 'SHC', len: 3, start: { m: 50 },
    text: '맑은 날, 더운 날, 흐린 날이 와요. 사흘 동안 물·온도·빛을 모두 알맞게 맞춰 보세요.',
    fail: f => dry(f) || (f.T > 32 ? '온실이 너무 더워요(32°C 넘음). 환풍기를 켜 보세요.' : null) || shortDay(f, 12),
    ok: f => `성공! 사흘 동안 상추가 ${Math.round(f.g)}g까지 자랐어요. 🎉<br><span class="sub">센서로 재고, 아두이노가 판단하고, 장치가 움직이는 게 스마트팜이에요.</span>`,
    code: `// 사흘 동안 상추를 돌봐 보세요.
// 흙 물기 A0 → 물 펌프 7번
// 온도 A1 (÷2 하면 °C) → 환풍기 8번
// 햇빛 A2 → 식물 조명 9번

void setup() {
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
  pinMode(9, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int soil = analogRead(A0);
  int temp = analogRead(A1) / 2;
  int sun = analogRead(A2);

  Serial.print("흙 ");
  Serial.print(soil);
  Serial.print("  온도 ");
  Serial.print(temp);
  Serial.print("  햇빛 ");
  Serial.println(sun);

  // 1. 흙이 마르면 물 주기

  // 2. 더우면 환풍기 켜기

  // 3. 햇빛이 약하면 조명 켜기

  delay(200);
}
` },

  { key: 'free', name: '자유 실습', free: true,
    text: '날씨를 골라 마음대로 키워 보세요.',
    code: `// 날씨를 골라 마음대로 키워 보세요.
// 흙 물기 A0 → 물 펌프 7번 / 온도 A1(÷2 하면 °C) → 환풍기 8번 / 햇빛 A2 → 식물 조명 9번(~)

void setup() {
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
  pinMode(9, OUTPUT);
}

void loop() {
  int soil = analogRead(A0);
  int temp = analogRead(A1) / 2;
  int sun = analogRead(A2);

  digitalWrite(7, soil < 400 ? HIGH : LOW);   // 흙이 마르면 물
  digitalWrite(8, temp > 25 ? HIGH : LOW);    // 더우면 바람
  digitalWrite(9, sun < 400 ? HIGH : LOW);    // 어두우면 조명

  delay(200);
}
` }
];
