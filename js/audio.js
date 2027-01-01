// 音はファイルを使わず、開始前にすべて計算して用意しておく。
export const RATE = 22050;
let parts = {};
let ctx, master, bgm, low, began = 0, muted = false;
const buf = {};
try { muted = localStorage.getItem('uyuni.mute') === '1'; } catch {}

export const make = (sec, fn) => { const a = new Float32Array(Math.ceil(sec * RATE)); fn(a); return a; };
export const noise = () => Math.random() * 2 - 1;
function step(a) { // 塩を踏む、ザクッという音
  let lp = 0, hp = 0, grain = 0;
  for (let i = 0; i < a.length; i++) {
    const t = i / RATE;
    if (Math.random() < .035) grain = .4 + Math.random();
    grain *= .985;
    const env = Math.min(1, t / .006) * (Math.exp(-t * 26) + .55 * Math.exp(-(((t - .085) / .03) ** 2)));
    lp += .5 * (noise() * grain - lp); hp += .12 * (lp - hp);
    a[i] = (lp - hp) * env * 1.3;
  }
}
export function tone(a, at, f, len, vol, f2 = f, shape = 0) {
  const s = Math.floor(at * RATE); let p = 0;
  for (let i = 0; i < len * RATE && s + i < a.length; i++) {
    const t = i / RATE, k = t / len;
    p += (f + (f2 - f) * k) / RATE;
    const w = Math.sin(6.2832 * p) + shape * Math.sin(12.566 * p);
    a[s + i] += w * vol * Math.min(1, t / .004) * (1 - k) ** 2;
  }
}
export function pluck(a, at, f, vol, damp = .994) { // 弦をはじく音
  const n = Math.round(RATE / f), r = new Float32Array(n), s = Math.floor(at * RATE), L = RATE * 1.6;
  let prev = 0;
  for (let i = 0; i < n; i++) { prev = .5 * prev + .5 * noise(); r[i] = prev; }
  for (let i = 0, k = 0; i < L; i++) {
    const m = (k + 1) % n, v = r[k];
    r[k] = damp * .5 * (v + r[m]); k = m;
    a[(s + i) % a.length] += v * vol * (1 - i / L);
  }
}
export function voice(a, notes) { // 遠くの友だちの小さな声
  let p = 0; const st = [[0, 0], [0, 0], [0, 0]];
  for (let i = 0; i < a.length; i++) {
    const t = i / RATE, n = notes.find(q => t >= q.t && t < q.t + q.d);
    if (!n) { a[i] = 0; continue; }
    const k = (t - n.t) / n.d, f = n.f[0] + (n.f[1] - n.f[0]) * k + Math.sin(t * 38) * 5;
    p = (p + f / RATE) % 1;
    let out = 0; const src = (p < .4 ? 1 - p * 5 : -.4) * .5;
    [[n.a[0], n.b[0]], [n.a[1], n.b[1]], [2900, 2900]].forEach(([u, v], j) => {
      const w = 6.2832 * (u + (v - u) * k) / RATE, r = .975, s = st[j];
      const y = src * (1 - r) + 2 * r * Math.cos(w) * s[0] - r * r * s[1];
      s[1] = s[0]; s[0] = y; out += y * [1, .7, .25][j];
    });
    a[i] = out * 1.6 * Math.min(1, k * 9, (1 - k) * 6);
  }
}

const photo = {
  step1: () => make(.2, step), step2: () => make(.2, step), step3: () => make(.2, step),
  shutter: () => make(.22, a => {
    for (let i = 0; i < a.length; i++) { const t = i / RATE; a[i] = noise() * (.8 * Math.exp(-t * 190) + (t > .085 ? .6 * Math.exp(-(t - .085) * 130) : 0)); }
    tone(a, 0, 1500, .03, .3, 500); tone(a, .085, 1100, .03, .25, 400);
  }),
  fit: () => make(.35, a => { tone(a, 0, 420, .1, .5, 980, .2); tone(a, .06, 1175, .26, .3, 1190, .15); }),
  wobble: () => make(.5, a => { for (let i = 0; i < 4; i++) tone(a, i * .1, 560 - i * 40, .11, .22, i % 2 ? 700 : 430); }),
  tap: () => make(.07, a => tone(a, 0, 620, .06, .35, 420)),
  win: () => make(1.5, a => [587, 740, 880, 1175].forEach((f, i) => { pluck(a, i * .1, f, .7); pluck(a, i * .1 + .015, f * 2, .25); })),
  close: () => make(.9, a => { pluck(a, 0, 587, .7); pluck(a, .16, 659, .7); }),
  miss: () => make(.8, a => { tone(a, 0, 330, .2, .32, 300, .4); tone(a, .22, 247, .45, .32, 185, .4); }),
  whoosh: () => make(1.4, a => { let l = 0; for (let i = 0; i < a.length; i++) { const k = i / a.length, e = Math.sin(3.1416 * k); l += (.02 + .12 * e) * (noise() - l); a[i] = l * e * 1.1; } }),
  hey: () => make(.75, a => voice(a, [{ t: 0, d: .4, f: [330, 370], a: [480, 850], b: [480, 850] }, { t: .4, d: .3, f: [390, 300], a: [480, 850], b: [310, 2300] }])),
  yay: () => make(.7, a => voice(a, [{ t: 0, d: .16, f: [400, 440], a: [310, 2300], b: [800, 1300] }, { t: .18, d: .48, f: [470, 620], a: [310, 2300], b: [820, 1300] }])),
  bgm: () => make(15.36, a => { // 8小節の小さな弦の曲
    const b = .24, chords = [[147, 294, 370, 440], [123, 247, 294, 370], [98, 247, 294, 392], [110, 277, 330, 440]];
    for (let bar = 0; bar < 8; bar++) {
      const c = chords[bar % 4], s = bar * 8 * b;
      pluck(a, s, c[0], .5, .997); pluck(a, s + 5 * b, c[0], .32, .997);
      [2, 3, 6, 7].forEach((n, i) => pluck(a, s + n * b, c[1 + i % 3], .2));
    }
    [[0, 740], [3, 880], [6, 740], [8, 587], [11, 659], [14, 740], [16, 587], [19, 494], [22, 587], [24, 659], [28, 554],
     [32, 880], [35, 988], [38, 880], [40, 740], [43, 587], [46, 740], [48, 659], [51, 587], [54, 494], [56, 554], [59, 659], [60, 440]]
      .forEach(([n, f]) => pluck(a, n * b, f, .42, .996));
  }),
};

// 全部の音を用意する。1つ作るたびに画面へ順番を返す
export async function loadSounds(onStep, recipes = photo) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const names = Object.keys(recipes);
  if (AC) try { ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : .9; master.connect(ctx.destination); } catch { ctx = null; }
  for (let i = 0; i < names.length; i++) {
    if (ctx) {
      const d = recipes[names[i]](), b = ctx.createBuffer(1, d.length, RATE);
      b.getChannelData(0).set(d); buf[names[i]] = b;
    }
    onStep((i + 1) / names.length);
    await new Promise(r => setTimeout(r));
  }
}
// 一時停止や広告の間は、すべての音を止める
let held = false;
export function hold(on) { held = on; if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {}); }
export function unlock() { if (ctx && !held && ctx.state !== 'running') ctx.resume().catch(() => {}); }
export function play(name, vol = 1, rate = 1) {
  if (!ctx || muted || ctx.state !== 'running' || !buf[name]) return;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buf[name]; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(master); s.start();
}
// 鳴らし続ける音。set(音量, 速さ) で変える
export function loop(name) {
  if (!ctx || !buf[name]) return { set() {}, stop() {} };
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[name]; s.loop = true; g.gain.value = 0; s.connect(g).connect(master); s.start();
  return { set(v, r) { g.gain.setTargetAtTime(v, ctx.currentTime, .06); s.playbackRate.setTargetAtTime(r, ctx.currentTime, .05); }, stop() { g.gain.setTargetAtTime(0, ctx.currentTime, .12); s.stop(ctx.currentTime + .7); } };
}
// layers に { 名前: 最初の音量 } を渡すと、重ねた曲を同時に始める。音量は mix で変える
export function startMusic(vol = .22, layers = { bgm: 1 }) {
  if (!ctx || bgm) return;
  const at = ctx.currentTime + .03, out = ctx.createGain(); out.gain.value = vol; parts = {};
  low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 11000; out.connect(low).connect(master);
  for (const k in layers) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[k]; s.loop = true; g.gain.value = layers[k]; s.connect(g).connect(out); s.start(at); parts[k] = { s, g, v: layers[k] }; }
  bgm = out; began = at;
}
export function mix(name, v, sec = .5) { const p = bgm && parts[name]; if (p && Math.abs(p.v - v) > .01) { p.v = v; p.g.gain.setTargetAtTime(v, ctx.currentTime, sec); } }
export function musicRate(r) { if (bgm) for (const k in parts) parts[k].s.playbackRate.setTargetAtTime(r, ctx.currentTime, .4); }
// 鏡の中では、曲が水の中のようにこもる
export function muffle(on, f = 750) { if (bgm && low) low.frequency.setTargetAtTime(on ? f : 11000, ctx.currentTime, .06); }
export function stopMusic(fade = .03) { if (!bgm) return; const t = ctx.currentTime; bgm.gain.setTargetAtTime(0, t, fade); for (const k in parts) parts[k].s.stop(t + fade * 6); bgm = null; }
// 曲が始まってからの秒数。鳴っていない時は null
export const musicTime = () => bgm && ctx.state === 'running' ? ctx.currentTime - began - (ctx.outputLatency || 0) : null;
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : .9;
  try { localStorage.setItem('uyuni.mute', muted ? '1' : '0'); } catch {}
  return muted;
}
let awake = false;
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) { awake = ctx.state === 'running'; ctx.suspend().catch(() => {}); }
  else if (awake && !held) ctx.resume().catch(() => {});
});
