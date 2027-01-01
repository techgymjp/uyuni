// 「最後の一台」の曲。アンデスの弾むリズムで走る、オリジナルの曲。
// 4つの層を同じ長さ（笛だけ2倍）で作って同時に鳴らし、走りに合わせて音量を変える。
// band=弦と太鼓 / beat=走る打楽器と低音 / pipes=笛の旋律 / dusk=夕暮れの弦
import { RATE, noise } from './audio.js';

const BEAT = Math.round(RATE * 60 / 132 / 4) * 4, N16 = BEAT / 4, BAR = BEAT * 4, TAU = 6.2831853;
const hz = m => 440 * 2 ** ((m - 69) / 12);
// 和音 [低音, 構成音…]。前半8小節は旅、後半8小節は夕日へ向かって持ち上がる
const Am = [45, 57, 60, 64], C = [48, 55, 60, 64], G = [43, 55, 59, 62], F = [41, 57, 60, 65], E = [40, 56, 59, 64];
const SONG = [Am, Am, C, G, F, C, G, Am, F, G, Am, C, F, G, E, E];
// 旋律 [高さ, 8分音符いくつ分]。0 は休み
const TUNE = [
  [69, 3], [72, 1], [74, 2], [76, 2], [76, 2], [79, 2], [76, 1], [74, 1], [72, 2], [79, 3], [76, 1], [74, 2], [72, 2], [74, 6], [0, 2],
  [72, 3], [74, 1], [72, 2], [69, 2], [67, 2], [72, 2], [76, 4], [74, 2], [76, 1], [74, 1], [71, 2], [67, 2], [69, 6], [0, 2],
  [81, 3], [79, 1], [77, 2], [72, 2], [79, 3], [81, 1], [79, 2], [74, 2], [76, 2], [81, 2], [84, 3], [83, 1], [79, 6], [0, 2],
  [81, 2], [81, 1], [79, 1], [77, 2], [81, 2], [79, 2], [79, 1], [77, 1], [74, 2], [79, 2], [76, 2], [80, 2], [83, 2], [86, 2], [83, 4], [80, 2], [76, 2]];

const put = (a, s, b, v) => { const n = a.length; for (let i = 0; i < b.length; i++) a[(s + i) % n] += b[i] * v; };
const memo = f => { const m = new Map(); return (...k) => { const q = k.join(); if (!m.has(q)) m.set(q, f(...k)); return m.get(q); }; };
// はじいた弦。同じ高さは一度だけ作って使い回す
export const string = memo((m, damp, sec, bright) => {
  const p = RATE / hz(m) - .5, n = Math.floor(p), fr = p - n, r = new Float32Array(n + 1), o = new Float32Array(sec * RATE | 0); let q = 0;
  for (let i = 0; i <= n; i++) { q += bright * (noise() - q); r[i] = q; }
  let k = 0, last = 0; const L = n + 1;
  for (let i = 0; i < o.length; i++) { const x = r[k], y = r[(k + 1) % L], z = x * fr + y * (1 - fr); o[i] = z * Math.min(1, i / 20) * (1 - i / o.length); r[k] = damp * .5 * (z + last); last = z; k = (k + 1) % L; }
  return o;
});
const hit = (f, drop, dec, click, sec = .32) => { const o = new Float32Array(sec * RATE | 0); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE; p += f * (1 + drop * Math.exp(-t * 34)) / RATE; o[i] = Math.sin(TAU * p) * Math.exp(-t * dec) + noise() * click * Math.exp(-t * 120); } return o; };
const hiss = (sec, dec, lo, rise = .002) => { const o = new Float32Array(sec * RATE | 0); let l = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE, x = noise(); l += lo * (x - l); o[i] = (x - l) * Math.min(1, t / rise) * Math.exp(-t * dec); } return o; };
// 竹の笛。息の音で始まり、あとから揺れる
export const pipe = memo((m, len) => {
  const f = hz(m), o = new Float32Array((len + .12) * RATE | 0), w = TAU * f / RATE, r = .985, c1 = 2 * r * Math.cos(w), c2 = r * r; let p = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < o.length; i++) {
    const t = i / RATE, e = Math.min(1, t / .035) * (t > len ? Math.max(0, 1 - (t - len) / .12) : 1) * (.82 + .18 * Math.exp(-t * 5)), vib = Math.min(1, Math.max(0, t - .18) * 4) * .006 * Math.sin(TAU * 5.3 * t);
    p += f * (1 + vib - .018 * Math.exp(-t * 45)) / RATE; const y = noise() * (1 - r) + c1 * y1 - c2 * y2; y2 = y1; y1 = y;
    o[i] = (Math.sin(TAU * p) + .16 * Math.sin(TAU * 2 * p) + .20 * Math.sin(TAU * 3 * p) + .05 * Math.sin(TAU * 5 * p) + y * (.5 + 1.8 * Math.exp(-t * 28)) + noise() * .22 * Math.exp(-t * 60)) * e;
  }
  return o;
});
const echo = (a, d, v) => { const b = a.slice(), n = a.length; for (let i = 0; i < n; i++) a[i] += b[(i - d + n) % n] * v + b[(i - 2 * d + n) % n] * v * v; };
// 一番大きい所をそろえ、はみ出しは丸める
const level = (a, rms) => { let s = 0; for (const x of a) s += x * x; const k = rms / Math.sqrt(s / a.length + 1e-9); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * k); return a; };
const song = n => new Float32Array(BAR * 16 * n);

export const music = {
  band: () => { // チャランゴの「タン・タタ」の刻みと、ギターの低音、大太鼓
    const a = song(1), bombo = hit(66, .7, 11, .25, .4), rim = hit(300, .2, 45, .5, .1), seed = hiss(.16, 26, .6, .03);
    SONG.forEach((c, bar) => {
      const s = bar * BAR;
      for (let b = 0; b < 4; b++) {
        const at = s + b * BEAT; put(a, at, string(b % 2 ? c[0] + 7 : c[0], .9985, 1.1, .5), b % 2 ? .5 : .75); put(a, at, string((b % 2 ? c[0] + 7 : c[0]) + 12, .997, .8, .5), .3);
        for (const [n, v] of [[0, .34], [2, .24], [3, .28]]) { const up = n === 3, ch = [c[1] + 12, c[2] + 12, c[3] + 12, c[1] + 24]; (up ? ch.reverse() : ch).forEach((m, i) => put(a, at + n * N16 + i * 150, string(m, .988, .5, .85), v * (b % 2 && !n ? 1.25 : 1))); }
        put(a, at + 2 * N16, seed, .20); put(a, at, seed, .12);
      }
      put(a, s, bombo, 1.0); put(a, s + BEAT * 1.5, bombo, .5); put(a, s + BEAT * 2, bombo, .8); put(a, s + BEAT * 3.5, bombo, .45); put(a, s + BEAT, rim, .25); put(a, s + BEAT * 3, rim, .3);
    });
    return level(a, .20);
  },
  beat: () => { // 速く走るほど前に出る。四つ打ちと、うなる低音
    const a = song(1), kick = hit(54, 1.6, 13, .35, .3), clap = hiss(.2, 24, .25), hat = hiss(.06, 75, .8), tom = [hit(150, .5, 12, .2), hit(115, .5, 12, .2), hit(88, .5, 11, .2)];
    SONG.forEach((c, bar) => {
      const s = bar * BAR; let p = 0, l = 0, l2 = 0;
      for (let i = 0; i < BAR; i++) { const k = i % (BEAT / 2) / (BEAT / 2), oct = Math.floor(i / (BEAT / 2)) % 4 === 3 ? 2 : 1; p = (p + hz(c[0]) * oct / RATE) % 1; const cut = .05 + .22 * Math.exp(-k * 5); l += cut * (p * 2 - 1 - l); l2 += cut * (l - l2); a[s + i] += l2 * .62 * Math.min(1, k * 30) * Math.min(1, (1 - k) * 8); }
      for (let b = 0; b < 4; b++) { put(a, s + b * BEAT, kick, .95); if (b % 2) { put(a, s + b * BEAT, clap, .55); put(a, s + b * BEAT + 260, clap, .3); } for (let n = 0; n < 4; n++) put(a, s + b * BEAT + n * N16, hat, n === 2 ? .42 : .2); }
      if (bar % 8 === 7) for (let n = 0; n < 6; n++) put(a, s + BEAT * 2.5 + n * N16, tom[n >> 1], .7);
    });
    return level(a, .20);
  },
  pipes: () => { // 2周で1組。2周目は下の声部が重なる
    const a = song(2), e = BEAT / 2;
    for (let r = 0; r < 2; r++) { let at = r * BAR * 16; for (const [m, n] of TUNE) { if (m) {
      const sec = n * e / RATE * (n > 1 ? .9 : .78); put(a, at, pipe(m, +sec.toFixed(3)), .5);
      if (r) { const c = SONG[Math.floor((at - BAR * 16) / BAR + 1e-6)].slice(1).flatMap(x => [x, x + 12, x + 24]).filter(x => x < m - 2); put(a, at + 180, pipe(Math.max(...c), +sec.toFixed(3)), .3); } } at += n * e; } }
    echo(a, N16 * 3, .26); return level(a, .17);
  },
  dusk: () => { // 日が傾くほど満ちてくる弦と、急ぐ高い刻み
    const a = song(1);
    SONG.forEach((c, bar) => {
      const s = bar * BAR; for (const m of [c[0] + 12, c[1] + 12, c[2] + 12, c[3] + 12]) for (const d of [-.06, .07]) { let p = noise() * .5 + .5, l = 0, l2 = 0; const f = hz(m + d), L = BAR * 1.12 | 0; for (let i = 0; i < L; i++) { p = (p + f / RATE) % 1; l += .16 * (p * 2 - 1 - l); l2 += .16 * (l - l2); a[(s + i) % a.length] += l2 * .12 * Math.min(1, i / (BAR * .14)) * Math.min(1, (L - i) / (BAR * .12)); } }
      for (let n = 0; n < 16; n++) put(a, s + n * N16, string([c[1], c[2], c[3], c[2]][n % 4] + 24, .982, .3, .8), n % 4 ? .22 : .38);
    });
    return level(a, .15);
  },
};
