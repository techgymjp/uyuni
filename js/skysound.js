// 「空を歩く」の音。曲の1拍は10500標本＝126拍/分。障害物はこの拍に合わせて来る。
import { RATE, make, noise, tone, pluck } from './audio.js';
export const BEAT = 10500 / RATE;
function drop(a, f, v) { for (let i = 0; i < a.length; i++) { const t = i / RATE; a[i] += Math.sin(6.2832 * (f * t + 260 * t * t)) * Math.exp(-t * 34) * v; } }
function splash(a, v, dec) { let l = 0, h = 0; for (let i = 0; i < a.length; i++) { const t = i / RATE; l += .38 * (noise() - l); h += .07 * (l - h); a[i] += (l - h) * v * Math.min(1, t / .006) * Math.exp(-t * dec); } }
function flute(a, at, f, len, vol) { // 葦の笛
  const s = Math.floor(at * RATE); let p = 0, n = 0;
  for (let i = 0; i < len * RATE; i++) {
    const t = i / RATE, e = Math.min(1, t / .035) * Math.min(1, (len - t) / .07), vib = 1 + .006 * Math.sin(t * 34) * Math.min(1, t * 3);
    p += f * vib / RATE; n += .22 * (noise() - n);
    a[(s + i) % a.length] += (Math.sin(6.2832 * p) + .22 * Math.sin(12.566 * p) + .1 * Math.sin(18.85 * p) + n * (.25 + .9 * Math.exp(-t * 30))) * e * vol;
  }
}
function drum(a, at, f, v, d) { const s = Math.floor(at * RATE); for (let i = 0; i < .3 * RATE; i++) { const t = i / RATE; a[(s + i) % a.length] += (Math.sin(6.2832 * f * (t + .035 * (1 - Math.exp(-t * 32)))) + noise() * .22 * Math.exp(-t * 90)) * Math.exp(-t * d) * v; } }
function shaker(a, at, v) { const s = Math.floor(at * RATE); let l = 0; for (let i = 0; i < .07 * RATE; i++) { const t = i / RATE, w = noise(); a[(s + i) % a.length] += (w - l) * v * Math.min(1, t / .012) * Math.exp(-t * 55); l = w; } }
export const sounds = {
  foot1: () => make(.16, a => { splash(a, .55, 34); drop(a, 420, .1); }), foot2: () => make(.16, a => { splash(a, .5, 38); drop(a, 520, .09); }),
  down: () => make(.42, a => { splash(a, 1.3, 11); tone(a, 0, 660, .22, .28, 300, .2); }),
  up: () => make(.42, a => { splash(a, 1.2, 13); tone(a, 0, 330, .22, .28, 720, .2); }),
  star: () => make(.5, a => { tone(a, 0, 1175, .45, .22, 1175, .3); tone(a, .03, 2350, .3, .08); }),
  near: () => make(.45, a => { tone(a, 0, 880, .12, .25, 1320, .2); tone(a, .08, 1760, .34, .2); }),
  shield: () => make(1, a => [587, 740, 880, 1175, 1480].forEach((f, i) => pluck(a, i * .06, f, .7))),
  guard: () => make(.7, a => { splash(a, .9, 9); tone(a, 0, 1480, .5, .3, 370, .3); }),
  crash: () => make(1.1, a => { splash(a, 1.8, 5); tone(a, 0, 180, .35, .7, 60, .4); }),
  over: () => make(1.5, a => [587, 494, 440, 294].forEach((f, i) => pluck(a, i * .17, f, .7))),
  best: () => make(1.7, a => [587, 740, 880, 1175, 880, 1175].forEach((f, i) => { pluck(a, i * .12, f, .7); pluck(a, i * .12, f * 1.5, .25); })),
  tap: () => make(.07, a => tone(a, 0, 620, .06, .35, 420)),
  bgm: () => make(32 * BEAT, a => {
    const ch = [[147, 440, 587, 740], [98, 392, 494, 587], [123, 370, 494, 587], [110, 440, 554, 659]];
    for (let b = 0; b < 32; b++) {
      const c = ch[(b >> 2) % 4], t = b * BEAT;
      drum(a, t, b % 4 === 0 ? 62 : 74, b % 4 === 0 ? .75 : .42, 13); if (b % 4 === 3) drum(a, t + BEAT / 2, 92, .35, 18);
      for (let k = 0; k < 4; k++) shaker(a, t + k * BEAT / 4, k === 2 ? .16 : .07);
      if (b % 2 === 0) pluck(a, t, c[0], .62, .997);
      pluck(a, t + BEAT / 2, c[1 + b % 3], .26, .995); pluck(a, t + BEAT * .75, c[1 + (b + 1) % 3], .18, .995);
    }
    [[0, 587, 1.4], [1.5, 659, .5], [2, 740, 1.5], [4, 587, 1], [5, 494, 1], [6, 587, 1.8], [8, 740, 1.4], [9.5, 880, .5], [10, 740, 1.5], [12, 659, 1], [13, 554, 1], [14, 659, 1.8],
     [16, 880, 1.4], [17.5, 988, .5], [18, 880, 1.5], [20, 740, 1], [21, 587, 1], [22, 784, 1.8], [24, 740, 1.4], [25.5, 659, .5], [26, 587, 1.5], [28, 659, .9], [29, 554, .9], [30, 440, 1.6]].forEach(([b, f, l]) => flute(a, b * BEAT, f, l * BEAT, .19));
  }),
};
