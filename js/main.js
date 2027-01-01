import { createWorld } from './world.js';
import { judge, MATCH, SHOTS } from './illusion.js';
import * as audio from './audio.js';
import { TEXT, LANGS, RTL, detect } from './i18n.js';
import { RIDE } from './i18n-ride.js';
import { SHOT_TEXT } from './i18n-shots.js';
import * as ads from './ads.js';

const SITE = 'https://techgymjp.github.io/uyuni/photo/';
const $ = id => document.getElementById(id);
const pc = matchMedia('(hover:hover) and (pointer:fine)').matches;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const stage = $('stage'), view = $('view');
let lang, t, world, state = 'boot', clock = 0, ready = false, failed = false;
let shot = null, result = null, held = null, idle = 0, touched = false, wasFit = false, round = 0, pick = 0, best = {}, settle = 0;
try { best = JSON.parse(localStorage.getItem('uyuni.photo.best')) || {}; } catch {}

// ---- 言語
function setLang(l) {
  lang = l; t = { ...TEXT[l], ...SHOT_TEXT[l] };
  document.documentElement.lang = l; document.documentElement.dir = RTL.includes(l) ? 'rtl' : 'ltr';
  document.title = t.title;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  const [a, b] = t.title.split(/\s*[:：]\s*/), h = document.querySelector('h1'), s = document.createElement('small');
  s.textContent = b; h.replaceChildren(a.replace('塩湖', '塩湖\u200b'), s); // 塩湖のあとで改行する
  $('how1').textContent = pc ? t.how1pc : t.how1; // 指で遊ぶ端末には、パソコンの操作を出さない
  $('start').textContent = failed ? t.error : ready ? t.start : t.loading;
  $('sound').setAttribute('aria-label', t.sound); $('lang').setAttribute('aria-label', t.lang);
  $('lang').value = l; $('ride').textContent = RIDE[l].title.split(/\s*[:：]\s*/)[0]; ads.link($('ride'), '', l);
  paintShots(); if (result) showResult();
}
// お題の一覧。見本の写真と、いちばん良かっただまされ度
function paintShots() {
  $('grid').replaceChildren(...SHOTS.map((s, i) => { const b = document.createElement('button'), im = new Image(), n = document.createElement('span'), k = document.createElement('b'); im.src = new URL(`../assets/shots/${s.id}.webp`, import.meta.url).href; im.alt = ''; n.textContent = t[s.id]; k.textContent = best[s.id] ? best[s.id] + '%' : ''; k.dir = 'ltr'; k.classList.toggle('ok', best[s.id] >= 80); b.append(im, n, k); b.onclick = () => { audio.unlock(); audio.play('tap', .5); pick = i; turn(newRound); }; return b; }));
}
for (const l of LANGS) $('lang').add(new Option(TEXT[l].name, l));
{
  let saved; try { saved = localStorage.getItem('uyuni.lang'); } catch {}
  const page = document.documentElement.lang;
  setLang(TEXT[saved] ? saved : page !== 'ja' && TEXT[page] ? page : detect(navigator.languages));
}
$('lang').onchange = e => { setLang(e.target.value); try { localStorage.setItem('uyuni.lang', lang); } catch {} };

// ---- 画面の切り替え
const show = (id, on) => { $(id).hidden = !on; };
function go(s) {
  state = s; clock = 0;
  show('title', s === 'title'); show('shots', s === 'shots'); show('howto', s === 'how'); show('print', s === 'print');
  show('skip', s === 'print' || s === 'reveal'); show('result', s === 'result'); show('dist', false);
  $('hint').classList.toggle('gone', s !== 'play' || touched); screens();
}
// アプリだけの広告。バナーは題名・遊び方・結果だけ、全画面は画面を移る時
const screens = () => ads.banner(state === 'title' || state === 'result' || !$('howto').hidden);
let busy = false;
async function turn(fn) { if (busy) return; busy = true; await ads.interstitial(); busy = false; fn(); }
function toTitle() {
  result = null; world.st.orbit = 0; world.st.mode = 'pose'; world.setShot(0, 0, 1); world.place(MATCH, 0); go('title');
}
function newRound() {
  const st = world.st; st.orbit = 0; st.mode = 'idle'; st.pose = 0; held = null; idle = 0; result = null; wasFit = false; touched = false;
  const f = round++ % world.looks; const S = SHOTS[pick]; world.setShot(pick, f, (f + 1) % world.looks); st.still = false; settle = 0; $('hint').classList.toggle('low', pick > 0); $('hint').textContent = S.tap ? t.timing : S.cam ? t[S.id] + '\n' + t.cam : pick ? t[S.id] : t.hint; // 撮る側と撮られる側は交代する
  const side = Math.random() < .5 ? -1 : 1;
  if (S.tap) world.place(S.d, 0);
  else if (S.wet) world.place(S.d * (.62 + Math.random() * .2), .55 + Math.random() * .3);
  else if (round > 1 && Math.random() < .3) world.place(S.d * (1.65 + Math.random() * .6), side * (.25 + Math.random() * .4));
  else world.place(S.d * (.4 + Math.random() * .14), side * (.12 + Math.random() * .3));
  if (S.cam) world.setHeight(S.h * (Math.random() < .6 ? 1.5 + Math.random() * .3 : .68 + Math.random() * .08));
  go('play'); audio.play('hey', .28);
}

// ---- 操作。友だちが小さくなっても指で隠れないよう、画面のどこから動かしてもよい
function grab(id, x, y) {
  if (state !== 'play' || held) return;
  if (world.st.shot.tap) { if (clock > .5) { world.st.still = true; touched = true; shutter(); } return; } // 跳ぶお題は、押した瞬間に撮る
  const r = view.getBoundingClientRect(); held = { id, x, y, cam: world.st.shot.cam && id !== 'key' && !world.touches(x - r.left, y - r.top) }; world.st.mode = 'idle'; idle = 0;
  touched = true; $('hint').classList.add('gone');
}
view.addEventListener('pointerdown', e => {
  if (e.button) return; audio.unlock(); grab(e.pointerId, e.clientX, e.clientY);
  try { view.setPointerCapture(e.pointerId); } catch {}
});
view.addEventListener('pointermove', e => {
  if (!held || held.id !== e.pointerId) return;
  const h = view.clientHeight; if (held.cam) world.crouch((e.clientY - held.y) / h); else world.drag((e.clientX - held.x) / h, (e.clientY - held.y) / h);
  held.x = e.clientX; held.y = e.clientY; held.moved = true;
});
const drop = e => { if (held && held.id === e.pointerId) release(); };
function release() {
  if (state === 'play' && held.moved) { world.st.mode = 'pose'; idle = .0001; }
  held = null;
}
view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
view.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
const keys = new Set(), ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'Space'];
addEventListener('keydown', e => {
  if (state !== 'play' || e.repeat || !ARROWS.includes(e.code)) return;
  e.preventDefault(); if (e.code === 'Space' && !world.st.shot.tap) return; if (world.st.shot.tap) { grab('key', 0, 0); return; } keys.add(e.code); grab('key', 0, 0); if (held?.id === 'key') held.moved = true;
});
const keyUp = () => { if (!keys.size && held?.id === 'key') release(); };
addEventListener('keyup', e => { keys.delete(e.code); keyUp(); });
addEventListener('blur', () => { keys.clear(); keyUp(); });

// ---- 撮影
function shutter() {
  const st = world.st, S = st.shot; st.d = st.td; st.x = st.tx; st.h = st.th;
  world.update(0); result = { ...judge(st.d, st.x, S, st.h, S.tap ? st.up : 0), d: st.d, id: S.id };
  if (result.score > (best[S.id] || 0)) { best[S.id] = result.score; try { localStorage.setItem('uyuni.photo.best', JSON.stringify(best)); } catch {} }
  shot = world.photo();
  document.querySelector('.paper').replaceChildren(shot);
  const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  audio.play('shutter', .9); navigator.vibrate?.(20);
  go('print');
}
function reveal() { world.st.still = false; world.st.mode = result.grade === 2 ? 'balance' : 'pose'; go('reveal'); audio.play('whoosh', .5); }
function showResult() {
  const g = result.grade, r = $('result');
  r.classList.toggle('win', g === 2);
  $('grade').textContent = t['g' + g]; $('line').textContent = result.id !== 'palm' ? (g < 2 ? (g || world.st.shot.wet ? '' : t.l0 + (/[一-龠ぁ-ん]/.test(t.l0) ? '。' : /[.।۔]$/.test(t.l0) ? ' ' : '. ')) + t[result.hint] : t[result.id]) : t['l' + g] + (g < 2 ? (/[一-龠ぁ-ん]/.test(t.l0) ? '。' : /[.।۔]$/.test(t['l' + g]) ? ' ' : '. ') + t[result.hint] : '');
  $('score').textContent = result.score + '%';
}
function toResult() { shot.style.objectPosition = `50% ${world.st.shot.focus ?? 56}%`; $('shot').replaceChildren(shot); showResult(); go('result'); }
$('skip').onclick = () => { audio.unlock(); if (state === 'print' && clock > .4) reveal(); else if (state === 'reveal') toResult(); };

// ---- 送る・残す
$('share').onclick = async () => {
  const url = SITE + (lang === 'ja' ? '' : lang + '/'), text = (result.id === 'palm' ? t.shareText.replace('{n}', result.score) : `${t[result.id]} ${t.meter} ${result.score}%`) + ' #techgym', app = ads.plugin('Share');
  if (app) { try { await app.share({ text, url }); } catch {} return; }
  if (navigator.share && !pc) {
    try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  open('https://x.com/intent/post?' + new URLSearchParams({ text, url }), '_blank', 'noopener');
};
$('save').onclick = () => shot.toBlob(async b => {
  const fs = ads.plugin('Filesystem');
  if (fs) { // アプリでは、一時ファイルを共有メニューに渡し、保存先を選んでもらう。写真の権限は使わない
    try {
      const data = await new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.onerror = j; f.readAsDataURL(b); });
      const { uri } = await fs.writeFile({ path: 'uyuni.jpg', data, directory: 'CACHE' }); await ads.plugin('Share').share({ files: [uri] });
    } catch {} return;
  }
  const file = new File([b], 'uyuni.jpg', { type: 'image/jpeg' });
  if (!pc && navigator.canShare?.({ files: [file] })) { // スマホは、端末の保存メニューを開く
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'uyuni.jpg'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}, 'image/jpeg', .92);

const tap = (id, fn) => { $(id).onclick = () => { audio.unlock(); audio.play('tap', .5); fn(); }; };
$('start').onclick = () => {
  if (failed) { location.reload(); return; }
  audio.unlock(); audio.startMusic(); audio.play('tap', .5); paintShots(); go('shots');
};
tap('openHow', () => { $('howto').hidden = false; $('howto').scrollTop = 0; $('closeHow').focus({ preventScroll: true }); screens(); });
const closeHow = () => turn(() => { $('howto').hidden = true; screens(); });
tap('closeHow', closeHow); tap('again', () => turn(newRound)); tap('next', () => { pick = (pick + 1) % SHOTS.length; turn(newRound); }); tap('list', () => { paintShots(); world.setShot(0, 0, 1); world.place(MATCH, 0); world.st.orbit = 0; world.st.mode = 'pose'; result = null; go('shots'); }); tap('shotsBack', toTitle);
// 戻るボタン。題名の画面では「最後の一台」へ戻る
ads.plugin('App')?.addListener('backButton', () => { if (busy) return; if (!$('howto').hidden) closeHow(); else if (state === 'title' || state === 'boot') $('ride').click(); else if (state === 'shots') toTitle(); else turn(toTitle); });
const paintSound = () => { $('sound').classList.toggle('muted', audio.isMuted()); $('sound').setAttribute('aria-pressed', !audio.isMuted()); };
$('sound').onclick = () => { audio.toggleMute(); audio.unlock(); paintSound(); }; paintSound();

// ---- 毎コマ
let last = 0, skipFrame = false;
const onStep = d => audio.play('step' + (1 + Math.floor(Math.random() * 3)), Math.min(.6, 2.6 / d), .9 + Math.random() * .2);
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last, dt = Math.min(.05, ms / 1000);
  // 動きの少ない画面では、電池のために描く回数を減らす
  if (state === 'result' || state === 'shots' || state === 'boot' || document.hidden || !$('howto').hidden) { last = now; return; }
  if (state === 'print') { last = now; clock += dt; if (clock > 2) reveal(); return; }
  if (state === 'title' && (skipFrame = !skipFrame)) return;
  last = now; clock += dt;
  const st = world.st;
  if (state === 'title') { if (clock > 2.4) { clock = 0; world.bump(); } }
  if (state === 'play') {
    if (keys.size && held?.id === 'key') {
      const v = dt * .16, k = n => keys.has(n) ? v : 0;
      world.drag(k('ArrowRight') - k('ArrowLeft'), k('ArrowDown') - k('ArrowUp'));
    }
    if (keys.has('KeyW') || keys.has('KeyS')) world.crouch((keys.has('KeyS') ? 1 : -1) * dt * .5);
    const S = st.shot, j = judge(st.d, st.x, S, st.h); if (S.tap) { const low = st.up < .02; if (low && !wasFit) audio.play('step1', .25); wasFit = low; world.measure(ms); world.update(dt); world.render(); return; }
    if (j.grade === 2 && !wasFit) { // はまった瞬間。手が沈み、友だちがよろける
      wasFit = true; world.bump(); audio.play('fit', .6); audio.play('wobble', .35); navigator.vibrate?.(12);
    } else if (wasFit && j.score < 66) wasFit = false;
    if (idle) { idle += dt; if (idle > (S.wet ? 1.3 : S.cam ? 1.4 : .5)) { // 雨季は波紋が静まるまで、高さも合わせるお題は指を置き直すまで待つ
 shutter(); return; } }
    world.measure(ms);
  }
  if (state === 'reveal') {
    const o = st.orbit; st.orbit = Math.min(1, o + dt / (calm ? .4 : 2.1));
    if (o < 1 && st.orbit === 1) audio.play(['miss', 'close', 'win'][result.grade], .6);
    if (st.orbit > .62 && st.mode !== 'wave' && st.mode !== 'meh') { st.mode = result.grade === 0 ? 'meh' : 'wave'; audio.play(result.grade ? 'yay' : 'hey', .4); }
  }
  world.update(dt, onStep); world.render();
  if (state === 'reveal') {
    const d = $('dist');
    if (st.orbit > .85 && !st.shot.wet) {
      d.hidden = false; d.textContent = result.d.toFixed(1) + ' m';
      const [x, y] = world.screen(st.x * .5, 0, -st.d * .5), w = d.offsetWidth;
      d.style.transform = `translate(${Math.max(8, Math.min(stage.clientWidth - w - 8, x - w / 2))}px,${y + 12}px)`;
    }
    if (clock > 5.4) toResult();
  }
}

requestAnimationFrame(frame);

function fit() { world?.size(stage.clientWidth, stage.clientHeight); if (world && state !== 'boot') world.render(); }
new ResizeObserver(fit).observe(stage);

// ---- 準備。形と音がすべてそろうまで、始めるボタンは押せない
(async () => {
  try {
    const bar = k => $('start').style.setProperty('--p', Math.round(k * 100) + '%');
    world = await createWorld(view, !pc); fit(); toTitle(); world.update(0); world.render(); bar(.35);
    await audio.loadSounds(k => bar(.35 + k * .65));
    ready = true;
  } catch (e) { console.error(e); failed = true; }
  $('start').disabled = false; $('start').textContent = failed ? t.error : t.start;
})();
view.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
if (new URLSearchParams(location.search).has('debug')) window.uyuni = { get world() { return world; }, get state() { return state; }, get result() { return result; }, audio, toResult }; // @web-only
