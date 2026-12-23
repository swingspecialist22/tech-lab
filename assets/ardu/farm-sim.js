/* 기술 실습실 · 스마트팜 (온실 날씨, 흙 물기·온도·빛, 상추 자라기)
   시간 단위는 '시간(h)'. 하루는 아침 6시에 시작해 다음 날 아침 6시까지로 셉니다. */
export const WEATHER = {
  S: { name: '맑음', icon: '☀️', cloud: 1, tMean: 17, tAmp: 6 },
  C: { name: '흐림', icon: '☁️', cloud: .35, tMean: 15, tAmp: 3 },
  R: { name: '비', icon: '🌧️', cloud: .2, tMean: 13, tAmp: 2, rain: true },
  H: { name: '더움', icon: '🔥', cloud: 1, tMean: 21, tAmp: 5 }
};
export const SPRING = 'SSCSSHSRCSSSHHSCSSSRCSSHSSCSSH';   // 키우기 게임 30일 날씨
export const HEADS = 20;                                   // 상추 포기 수
export const PRICE = 6000, WATER_PRICE = 5, KWH_PRICE = 200; // 상추 1kg, 물 1L, 전기 1kWh (원)
export const POWER = { pump: .03, fan: .05, led: .15 };    // kW
export const FLOW = 3;                                      // 펌프가 1시간에 주는 물(L)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function sunAt(h) { return h > 6 && h < 18 ? Math.sin(Math.PI * (h - 6) / 12) : 0; }
export function env(f) {
  const h = ((f.t % 24) + 24) % 24, k = Math.floor((f.t - 6) / 24), n = f.days.length;
  const w = WEATHER[f.days[((k % n) + n) % n]] || WEATHER.S;
  return { h, k, w, sun: sunAt(h) * w.cloud, out: w.tMean + w.tAmp * Math.sin(2 * Math.PI * (h - 9) / 24) };
}

export function newFarm(o = {}) {
  const f = {
    t: 6, days: o.days || 'S', m: o.fixM ?? o.m ?? 55, fixM: o.fixM ?? null, g: o.g ?? 20, hp: 100,
    pump: 0, fan: 0, led: 0, water: 0, kwh: 0,
    day: 0, lightH: 0, dayLight: [], fanCold: 0, ledBright: 0, dead: false, hist: [], histT: 6
  };
  const e = env(f);
  f.T = e.out; f.h = e.h; f.sun = e.sun; f.light = e.sun * 100; f.out = e.out; f.k = 0;
  return f;
}

export function step(f, dt) {
  const e = env(f);
  // 온실 온도: 해가 비치면 바깥보다 훨씬 더워지고, 환풍기를 돌리면 바깥 온도에 가까워져요
  const target = e.out + e.sun * (f.fan ? 2 : 12) + f.led * .8;
  f.T += (target - f.T) * Math.min(1, dt / (f.fan ? .5 : 1.2));
  // 흙 물기: 햇볕·더위에 마르고, 펌프로 채워요. 넘친 물은 빠져나가요
  if (f.fixM != null) f.m = f.fixM;
  else {
    const dry = (.5 + 2.2 * e.sun + .08 * Math.max(0, f.T - 18)) * (.4 + .6 * f.m / 60) + .3 * f.g / 250 * (e.sun > 0 ? 1 : .3);
    f.m += (f.pump * 20 - dry) * dt;
    if (f.m > 90) f.m -= (f.m - 90) * Math.min(1, dt / .5);
    f.m = clamp(f.m, 0, 100);
  }
  f.water += f.pump * FLOW * dt;
  f.kwh += (f.pump * POWER.pump + f.fan * POWER.fan + f.led * POWER.led) * dt;
  // 빛과 하루 빛 시간(아침 6시에 새로 셈)
  const light = Math.min(100, e.sun * 100 + f.led * 60);
  if (light >= 40) f.lightH += dt;
  if (f.fan && f.T < 20) f.fanCold += dt;
  if (f.led > 0 && e.sun >= .6) f.ledBright += dt;
  // 상추: 빛·온도·물이 알맞을수록 잘 자라요. 하루 16시간 넘게 빛을 받아도 더 자라지 않아요(밤에는 쉬어야 해요)
  const Lf = Math.min(1, light / 60) * (f.lightH <= 16 ? 1 : 0);
  const Tf = f.T < 5 || f.T > 34 ? 0 : f.T < 15 ? (f.T - 5) / 10 : f.T > 25 ? (34 - f.T) / 9 : 1;
  const Wf = f.m < 20 ? 0 : f.m < 35 ? (f.m - 20) / 15 : f.m > 85 ? .5 : 1;
  if (!f.dead) {
    f.g += .9 * Lf * Tf * Wf * (.3 + .7 * f.hp / 100) * dt;
    let hurt = 0;
    if (f.m < 20) hurt += 5;
    if (f.m > 88) hurt += 2;
    if (f.T > 32) hurt += 3;
    if (f.T < 3) hurt += 2;
    f.hp = clamp(f.hp + (hurt ? -hurt : .4) * dt, 0, 100);
    if (f.hp <= 0) f.dead = true;
  }
  f.t = Math.round((f.t + dt) * 1e6) / 1e6;    // 끝자리 오차 없이(하루 끝을 정확히 알려고)
  const k = Math.floor((f.t - 6) / 24);
  if (k !== f.day) { f.dayLight.push(f.lightH); f.day = k; f.lightH = 0; }
  f.h = ((f.t % 24) + 24) % 24; f.sun = e.sun; f.light = light; f.out = e.out; f.k = k;
  if (f.t >= f.histT) {
    f.hist.push({ t: f.t, m: f.m, T: f.T, s: light, sun: e.sun * 100, p: f.pump, f: f.fan, l: f.led });
    f.histT += .25;
    if (f.hist.length > 3000) f.hist.shift();
  }
}

export function status(f) {
  if (f.dead) return ['시들어 죽었어요', 'bad'];
  if (f.m < 30) return ['목말라요', 'bad'];
  if (f.m > 85) return ['물이 너무 많아요', 'bad'];
  if (f.T > 30) return ['너무 더워요', 'bad'];
  if (f.T < 8) return ['추워요', 'warn'];
  if (f.h > 8 && f.h < 16 && f.light < 40) return ['빛이 모자라요', 'warn'];
  return ['싱싱해요', 'ok'];
}

export function result(f) {
  const kg = f.dead ? 0 : HEADS * f.g / 1000;
  const sale = Math.round(kg * PRICE * (.5 + .5 * f.hp / 100) / 10) * 10;
  const wc = Math.round(f.water * WATER_PRICE / 10) * 10, ec = Math.round(f.kwh * KWH_PRICE / 10) * 10;
  return { kg, sale, wc, ec, net: sale - wc - ec };
}
