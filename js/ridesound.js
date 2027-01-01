// 「最後の一台」の音。
import { RATE, make, noise, tone, pluck, voice } from './audio.js';
import { music } from './ridemusic.js';
const wash = (a, v, dec) => { let l = 0, h = 0; for (let i = 0; i < a.length; i++) { const t = i / RATE; l += .32 * (noise() - l); h += .05 * (l - h); a[i] += (l - h) * v * Math.min(1, t / .01) * Math.exp(-t * dec); } };
const drum = (a, at, f, v, d) => { const s = Math.floor(at * RATE); for (let i = 0; i < .3 * RATE; i++) { const t = i / RATE; a[(s + i) % a.length] += (Math.sin(6.2832 * f * (t + .035 * (1 - Math.exp(-t * 32)))) + noise() * .2 * Math.exp(-t * 90)) * Math.exp(-t * d) * v; } };
export const sounds = {
  // つなぎ目が鳴らないよう、周期がちょうど収まる長さにする
  engine: () => make(1, a => { let l = 0; for (let i = 0; i < a.length; i++) { const t = i / RATE; let v = 0; for (const [f, g] of [[40, .5], [80, .42], [120, .3], [160, .2], [200, .16], [320, .08]]) v += Math.sin(6.2832 * f * t + Math.sin(6.2832 * 20 * t) * .5) * g; a[i] = v * (.8 + .2 * Math.sin(6.2832 * 20 * t)) * .5; } }),
  water: () => make(1, a => { let l = 0, h = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < a.length; i++) { l += .4 * (noise() - l); h += .08 * (l - h); a[i] = (l - h) * .5; } const n = 1500; for (let i = 0; i < n; i++) { const k = i / n; a[i] = a[i] * k + a[a.length - n + i] * (1 - k); } }),
  // 加速の音は、衝突に聞こえないよう、低い打音を入れず、ふわっと立ち上げる
  boost: () => make(1.1, a => { let l = 0, h = 0, p = 0; for (let i = 0; i < a.length; i++) { const t = i / RATE, e = Math.sin(1.5708 * Math.min(1, t / .16)) ** 2 * Math.exp(-Math.max(0, t - .16) * 3.4) * Math.min(1, (1.1 - t) / .1); l += (.12 + .38 * Math.min(1, t / .3)) * (noise() - l); h += .06 * (l - h); p += (300 + 420 * (1 - Math.exp(-t * 4))) / RATE; a[i] = ((l - h) * 1.7 + Math.sin(6.2832 * p) * .10) * e; } }),
  gear: () => make(.7, a => { let p = 0; for (let i = 0; i < a.length; i++) { const t = i / RATE, e = Math.sin(3.1416 * t / .7) ** 2; p += (240 + 260 * t) / RATE; a[i] = (Math.sin(6.2832 * p) * .3 + Math.sin(12.566 * p) * .1) * e; } }),
  charge: () => make(.35, a => { tone(a, 0, 660, .3, .3, 1320, .3); tone(a, .04, 1320, .25, .12, 1980); }),
  jump: () => make(.6, a => { let l = 0; for (let i = 0; i < a.length; i++) { const t = i / RATE; l += .25 * (noise() - l); a[i] = l * .7 * Math.exp(-t * 7); } tone(a, 0, 260, .4, .25, 620, .2); }),
  near: () => make(.3, a => { let l = 0; for (let i = 0; i < a.length; i++) { const k = i / a.length, e = Math.sin(3.1416 * k) ** 2; l += (.1 + .35 * e) * (noise() - l); a[i] = l * e * 1.6; } }),
  birds: () => make(1.3, a => { for (let n = 0; n < 15; n++) { const s = Math.floor((n * .075 + Math.random() * .03) * RATE); let l = 0; for (let i = 0; i < 1300; i++) { l += .3 * (noise() - l); a[s + i] += l * Math.sin(3.1416 * i / 1300) * .55; } } for (let n = 0; n < 5; n++) { const s = .05 + n * .17; for (const f of [310, 620, 930]) tone(a, s, f + n * 9, .11, .09, f * .86, .6); } }),
  horn: () => make(.7, a => { for (const [s, l] of [[0, .16], [.24, .34]]) for (const f of [392, 494]) tone(a, s, f, l, .2, f, .5); }),
  door: () => make(.3, a => { drum(a, 0, 95, .8, 22); for (let i = 0; i < 1500; i++) a[i] += noise() * .3 * Math.exp(-i / 200); }),
  cheer: () => make(.7, a => voice(a, [{ t: 0, d: .16, f: [400, 440], a: [310, 2300], b: [800, 1300] }, { t: .18, d: .48, f: [470, 620], a: [310, 2300], b: [820, 1300] }])),
  call: () => make(.75, a => voice(a, [{ t: 0, d: .4, f: [330, 370], a: [480, 850], b: [480, 850] }, { t: .4, d: .3, f: [390, 300], a: [480, 850], b: [310, 2300] }])),
  home: () => make(1.2, a => [523, 659, 784, 1047].forEach((f, i) => { pluck(a, i * .07, f, .7); pluck(a, i * .07 + .01, f * 2, .25); })),
  splash: () => make(.9, a => wash(a, 1.7, 5)),
  bump: () => make(.5, a => { drum(a, 0, 70, 1, 12); wash(a, .9, 16); }),
  // 遠くで開く花火。低い響きのあと、ぱらぱらと散る
  fire: () => make(1.6, a => { drum(a, 0, 58, .7, 9); let l = 0; for (let i = 0; i < a.length; i++) { const t = i / RATE; l += .12 * (noise() - l); a[i] += l * .9 * Math.exp(-t * 6); if (t > .25 && Math.random() < .004) for (let k = 0; k < 60 && i + k < a.length; k++) a[i + k] += noise() * .16 * Math.exp(-k / 14) * Math.exp(-(t - .25) * 2.2); } }),
  tick: () => make(.12, a => tone(a, 0, 988, .1, .3)),
  late: () => make(1.9, a => [587, 494, 440, 294].forEach((f, i) => pluck(a, i * .24, f, .7, .997))),
  all: () => make(2.2, a => [587, 740, 880, 1175, 880, 1175, 1480].forEach((f, i) => { pluck(a, i * .12, f, .7); pluck(a, i * .12, f * 1.5, .25); })),
  tap: () => make(.07, a => tone(a, 0, 620, .06, .35, 420)),
  ...music, // 曲
};
