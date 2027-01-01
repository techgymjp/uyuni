import { createSky } from './skyworld.js';
import { createRun, BEAT_SEC, GOAL } from './skyrun.js';
import { sounds } from './skysound.js';
import * as audio from './audio.js';
import { TEXT, LANGS, RTL, detect } from './i18n.js';
import { SKY } from './i18n-sky.js';

const SITE = 'https://techgymjp.github.io/uyuni/sky/', $ = id => document.getElementById(id);
const pc = matchMedia('(hover:hover) and (pointer:fine)').matches, stage = $('stage'), view = $('view');
let lang, t, world, run, state = 'boot', clock = 0, songT = 0, ready = false, failed = false, round = 0, best = 0, record = false, shot = false, told = false;
try { best = +localStorage.getItem('uyuni.sky.best') || 0; } catch {}

function setLang(l) {
  lang = l; t = { ...TEXT[l], ...SKY[l] };
  document.documentElement.lang = l; document.documentElement.dir = RTL.includes(l) ? 'rtl' : 'ltr'; document.title = t.title;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  const [a, b] = t.title.split(/\s*[:：]\s*/), s = document.createElement('small'); s.textContent = b; document.querySelector('h1').replaceChildren(a, s);
  $('how1').textContent = pc ? t.how1pc : t.how1;
  $('start').textContent = failed ? t.error : ready ? t.start : t.loading;
  $('sound').setAttribute('aria-label', t.sound); $('lang').setAttribute('aria-label', t.lang); $('lang').value = l; paintBest();
}
const paintBest = () => { $('line').textContent = record ? t.record : `${t.best} ${best} m`; $('result').classList.toggle('win', record); };
for (const l of LANGS) $('lang').add(new Option(TEXT[l].name, l));
{ let saved; try { saved = localStorage.getItem('uyuni.lang'); } catch {} const page = document.documentElement.lang; setLang(TEXT[saved] ? saved : page !== 'ja' && TEXT[page] ? page : detect(navigator.languages)); }
$('lang').onchange = e => { setLang(e.target.value); try { localStorage.setItem('uyuni.lang', lang); } catch {} };

function go(s) {
  state = s; clock = 0; $('title').hidden = s !== 'title'; $('result').hidden = s !== 'result'; $('hud').hidden = s !== 'play' && s !== 'dead'; $('story').hidden = s !== 'intro';
  $('hint').classList.toggle('gone', s !== 'play');
}
function fresh() { run = createRun(); songT = 0; world.reset(round); }
function toTitle() { audio.stopMusic(); fresh(); go('title'); }
// 最初の1回だけ、短い場面を見せてから走り出す
function start() { if (told) { begin(); return; } told = true; round = 0; fresh(); world.reset(1); go('intro'); }
function begin() { round++; record = false; fresh(); audio.stopMusic(); audio.startMusic(.42); shown = -1; pips(); go('play'); }

function flip() {
  if (state === 'intro') { if (clock > .5) begin(); return; }
  if (state !== 'play' || !run.flip()) return;
  world.flip(run.side); audio.muffle(run.side < 0); audio.play(run.side > 0 ? 'up' : 'down', .5); if (run.flips === 1) $('hint').classList.add('gone');
}
view.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); audio.unlock(); flip(); });
view.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => { if ((state === 'play' || state === 'intro') && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) { e.preventDefault(); if (!e.repeat) flip(); } });

// ---- 走っている間の表示
let shown = -1;
const pip = $('pips'); for (let i = 0; i < GOAL; i++) pip.append(document.createElement('i'));
function pips() { pip.classList.toggle('full', run.shield); [...pip.children].forEach((e, i) => e.classList.toggle('on', run.shield || i < run.stars)); }
function pop(text, side) { const e = document.createElement('b'), [x, y] = world.screen(side * 1.9); e.className = 'pop'; e.textContent = text; e.style.left = x + 'px'; e.style.top = y + 'px'; stage.append(e); e.onanimationend = () => e.remove(); }

function events(list, quiet) {
  for (const { type, it, n } of list) {
    if (type === 'turn') { world.turned(it, run.beat); if (!quiet) audio.play('up', .3, .7); }
    if (type === 'star') { world.star(run.side); if (!quiet) { audio.play('star', .3, 1 + Math.min(9, run.stars) * .06); pips(); } }
    if (type === 'near') { world.near(run.side); if (!quiet) { audio.play('near', .5); pop('★+2', run.side); navigator.vibrate?.(12); } }
    if (type === 'shield' && !quiet) { audio.play('shield', .45); pips(); pip.classList.remove('beat'); void pip.offsetWidth; pip.classList.add('beat'); }
    if (type === 'guard') { world.guard(run.side); if (!quiet) { audio.play('guard', .7); navigator.vibrate?.(40); pips(); } }
    if (type === 'crash') {
      const n = Math.floor(run.dist); record = n > best; if (record) { best = n; try { localStorage.setItem('uyuni.sky.best', n); } catch {} }
      shot = false; world.crash(run.side); audio.stopMusic(); audio.play('crash', .55); navigator.vibrate?.([30, 40, 60]); go('dead');
    }
  }
}
function toResult() { $('score').textContent = Math.floor(run.dist); paintBest(); go('result'); audio.play(record ? 'best' : 'over', .5); $('again').focus({ preventScroll: true }); }

$('share').onclick = async () => {
  if (clock < .35) return;
  const url = SITE + (lang === 'ja' ? '' : lang + '/'), text = t.shareText.replace('{n}', Math.floor(run.dist)) + ' #techgym';
  if (navigator.share && !pc) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  open('https://x.com/intent/post?' + new URLSearchParams({ text, url }), '_blank', 'noopener');
};
const tap = (id, fn) => { $(id).onclick = () => { if (state === 'result' && clock < .35) return; audio.unlock(); audio.play('tap', .5); fn(); }; }; // 連打のまま押してしまうのを防ぐ
$('start').onclick = () => { if (failed) { location.reload(); return; } audio.unlock(); start(); };
tap('openHow', () => { $('howto').hidden = false; $('howto').scrollTop = 0; $('closeHow').focus({ preventScroll: true }); }); tap('closeHow', () => { $('howto').hidden = true; });
tap('again', begin); tap('home', toTitle);
const paintSound = () => { $('sound').classList.toggle('muted', audio.isMuted()); $('sound').setAttribute('aria-pressed', !audio.isMuted()); };
$('sound').onclick = () => { audio.toggleMute(); audio.unlock(); paintSound(); }; paintSound();

let last = 0, skip = false;
const foot = n => { if (state === 'play') audio.play(n % 2 ? 'foot1' : 'foot2', .22, .92 + Math.random() * .16); };
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || state === 'boot' || !$('howto').hidden) { last = now; return; }
  if (state === 'result') { clock += Math.min(.05, (now - last) / 1000); last = now; return; }
  const ms = now - last, dt = Math.min(.05, ms / 1000); last = now; clock += dt;
  songT += dt;
  if (state === 'play') { // 拍がずれないよう、鳴っている曲の時刻へ少しずつ寄せる
    const m = audio.musicTime(); if (m !== null && m >= 0) { const e = m - songT; songT += Math.abs(e) > .25 ? e : e * .12; }
    world.measure(ms);
  }
  if (state === 'intro') {
    const on = s => clock >= s && clock - dt < s; if (on(1.5)) audio.play('shield', .4); if (on(3.1)) audio.play('down', .5); if (on(4.65)) audio.play('up', .5);
    world.intro(clock, dt); world.render(); if (clock > 5.3) begin(); return;
  }
  const quiet = state === 'title';
  if (quiet && run.auto()) world.flip(run.side);
  if (state !== 'dead') events(run.step(Math.max(run.beat, songT / BEAT_SEC)), quiet);
  world.update(run, dt, foot); world.render();
  const m = Math.floor(run.dist); if (m !== shown && state === 'play') { shown = m; $('dist').firstChild.data = m; }
  if (state === 'dead' && !shot && clock > .2) { shot = true; $('shot').replaceChildren(world.photo()); } // 転んだところの1枚
  if (state === 'dead' && clock > 1.05) toResult();
}
requestAnimationFrame(frame);
function fit() { world?.size(stage.clientWidth, stage.clientHeight); if (world && state !== 'boot') world.render(); }
new ResizeObserver(fit).observe(stage);

(async () => {
  try {
    const bar = k => $('start').style.setProperty('--p', Math.round(k * 100) + '%');
    world = await createSky(view, !pc); fit(); toTitle(); bar(.4);
    await audio.loadSounds(k => bar(.4 + k * .6), sounds); ready = true;
  } catch (e) { console.error(e); failed = true; }
  $('start').disabled = false; $('start').textContent = failed ? t.error : t.start;
})();
view.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
if (new URLSearchParams(location.search).has('debug')) window.sky = { get world() { return world; }, get run() { return run; }, get state() { return state; }, get songT() { return songT; }, set songT(v) { songT = v; }, begin, flip, audio };
