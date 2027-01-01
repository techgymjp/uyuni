import { createRideWorld, SMOKE } from './rideworld.js';
import { createRide, bearing, PEOPLE, DAY } from './ride.js';
import { sounds } from './ridesound.js';
import * as audio from './audio.js';
import { TEXT, LANGS, RTL, detect } from './i18n.js';
import { RIDE } from './i18n-ride.js';
import { APP } from './i18n-app.js';
import * as ads from './ads.js';

const SITE = 'https://techgymjp.github.io/uyuni/', $ = id => document.getElementById(id);
const pc = matchMedia('(hover:hover) and (pointer:fine)').matches, stage = $('stage'), view = $('view');
document.body.classList.toggle('pc', pc);
let lang, t, world, g, state = 'boot', clock = 0, ready = false, failed = false, best = 0, record = false, shot = false, told = false, line = '', motor, water;
let fast = 0, spare = 0; // 全員を助けた時に、日没まで残した秒数
try { best = +localStorage.getItem('uyuni.ride.best') || 0; fast = +localStorage.getItem('uyuni.ride.fast') || 0; } catch {}

function setLang(l) {
  lang = l; t = { ...TEXT[l], ...RIDE[l], ...APP[l] };
  document.documentElement.lang = l; document.documentElement.dir = RTL.includes(l) ? 'rtl' : 'ltr'; document.title = t.title;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  const [a, b] = t.title.split(/\s*[:：]\s*/), s = document.createElement('small'); s.textContent = b; document.querySelector('h1').replaceChildren(a, s);
  $('how1').textContent = pc ? t.how1pc : t.how1;
  $('start').textContent = failed ? t.error : ready ? t.start : t.loading;
  $('pauseBtn').setAttribute('aria-label', t.paused); $('sound').setAttribute('aria-label', t.sound); $('lang').setAttribute('aria-label', t.lang); $('lang').value = l; ads.link($('photo'), 'photo/', l); $('privacy').href = `https://techgym.jp/privacy-policy${l === 'ja' ? '' : '-en'}/`; paintBest();
}
const paintBest = () => { // 1行目は今回の出来、2行目は次の目標
  const n = g?.home || 0, all = line === 'all'; $('line').textContent = all ? t.all : record ? t.record : line ? t[line] : `${t.best} ${best} / ${PEOPLE}`; $('result').classList.toggle('win', all || record);
  $('goal').textContent = all ? t.spare.replace('{s}', spare.toFixed(1)) + (record ? ` · ${t.record}` : ` · ${t.best} ${fast.toFixed(1)}`) : t.more.replace('{n}', PEOPLE - n); if (g?.extended) $('goal').textContent += ` · ${t.extended}`;
};
for (const l of LANGS) $('lang').add(new Option(TEXT[l].name, l));
{ let saved; try { saved = localStorage.getItem('uyuni.lang'); } catch {} const page = document.documentElement.lang; setLang(TEXT[saved] ? saved : page !== 'ja' && TEXT[page] ? page : detect(navigator.languages)); }
$('lang').onchange = e => { setLang(e.target.value); try { localStorage.setItem('uyuni.lang', lang); } catch {} };

let auto = 0, paused = false, busy = false;
function go(s) {
  state = s; clock = 0; $('title').hidden = s !== 'title'; $('result').hidden = s !== 'result'; $('hud').hidden = s !== 'play' && s !== 'offer'; $('offer').hidden = true; $('story').hidden = s !== 'intro';
  $('hint').classList.add('gone'); $('swipe').classList.add('gone'); lesson = 0; screens();
}
const screens = () => { $('pauseBtn').hidden = state !== 'play' || paused; ads.banner(state === 'title' || state === 'result' || paused || !$('howto').hidden); }; // 一時停止のボタンと、バナーを出してよい画面か
// 教えるのは1つずつ。1人目が乗ったら曲がり方、2人目のあとに加速のこつ
let lesson = 0, steered = false;
function teach(text, hand) { $('hint').textContent = text; $('hint').classList.remove('gone'); $('swipe').classList.toggle('gone', !hand); }
function learned() { steered = true; if (lesson === 1) { $('hint').classList.add('gone'); $('swipe').classList.add('gone'); } }
function quiet() { audio.stopMusic(); motor?.stop(); water?.stop(); motor = water = null; }
function fresh() { g = createRide(); world.reset(g); held = null; keys.clear(); }
function toTitle() { quiet(); fresh(); g.z = -46; go('title'); }
function start() { if (told) { begin(); return; } told = true; fresh(); go('intro'); audio.play('call', .35); }
function begin() { slow = 0; geared = {}; partying = false; if (state !== 'intro') fresh(); record = false; line = ''; shot = false; quiet(); world.boost('start', .7); audio.play('boost', .35); roll(); audio.play('horn', .35); paint(); go('play'); }
function roll() { audio.startMusic(.58, { band: .8, beat: 0, pipes: .3, dusk: 0 }); motor = audio.loop('engine'); water = audio.loop('water'); }
function pause(on) { if (on === paused || on && state !== 'play') return; paused = on; $('pause').hidden = !on; held = null; keys.clear(); audio.hold(on); screens(); if (on) $('resume').focus({ preventScroll: true }); }

// ---- ハンドル。触れた所を中心に、左右へなぞった分だけ切れる
let held = null; const keys = new Set(), steer = () => { const k = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0); return k || (held ? held.s : 0); };
view.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); audio.unlock(); if (state === 'intro') { if (clock > .5) begin(); } if (held) return; held = { id: e.pointerId, x: e.clientX, s: 0 }; try { view.setPointerCapture(e.pointerId); } catch {} });
view.addEventListener('pointermove', e => { if (!held || held.id !== e.pointerId) return; const r = Math.min(90, stage.clientWidth * .2); let d = (e.clientX - held.x) / r; if (Math.abs(d) > 1) { held.x = e.clientX - Math.sign(d) * r; d = Math.sign(d); } held.s = Math.sign(d) * Math.abs(d) ** 1.25; if (Math.abs(d) > .4) learned(); });
const drop = e => { if (held?.id === e.pointerId) held = null; }; view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
view.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => { if (state === 'intro' && e.code === 'Space') { e.preventDefault(); begin(); return; } if (state !== 'play' || !['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) return; e.preventDefault(); keys.add(e.code); learned(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); held = null; });

// ---- 走っている間の表示
const pinMan = $('pinMan'), pinInn = $('pinInn'), pins = { man: 0, inn: 0 }; let goal = null;
let fuse = 0; function bang(dt) { if (g.home < 7) return; fuse -= dt; if (fuse <= 0) { fuse = (g.home === PEOPLE ? .5 : 1.7) * (.8 + Math.random() * .7); audio.play('fire', .2 + Math.random() * .2, .85 + Math.random() * .35); } }
let partying = false, pic = null, until = 0, slow = 0, boosted = 0, geared = {};
function paint() { if ($('safe').textContent !== g.home + '/' + PEOPLE) { $('safe').textContent = g.home + '/' + PEOPLE; if (g.home) $('safeBox').animate?.([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 450); } }
// 行き先の印。画面に見えていない時だけ、曲がる側の端に出す。宿は、人を乗せている間なら見えていても真上に出す
function pin(e, key, o, over) {
  const at = world.spot(o, over), W = stage.clientWidth, H = stage.clientHeight; e.hidden = false;
  const b = bearing(g, o), side = at ? 0 : Math.abs(b) > 2.7 && pins[key] ? pins[key] : b > 0 ? -1 : 1; pins[key] = side; // 真後ろでは、左右がちらつかないよう前の向きを保つ
  e.dataset.side = side; e.style.transform = side ? `translate(${side < 0 ? 42 : W - 42}px,${H * (key === 'inn' ? .50 : .38)}px)` : `translate(${Math.max(30, Math.min(W - 30, at[0] * W))}px,${Math.max(H * .2, at[1] * H - 34)}px)`;
}
function guide() {
  const far = p => Math.hypot(p.x - g.x, p.z - g.z), wait = g.people.filter(p => p.state === 0); pinMan.hidden = pinInn.hidden = true;
  if (wait.length && !wait.some(p => far(p) < 260 && world.spot(p, 1))) { const n = wait.reduce((a, p) => far(p) < far(a) ? p : a); if (!goal || goal.state !== 0 || !wait.includes(goal) || far(n) < far(goal) * .75) { goal = n; pins.man = 0; } pin(pinMan, 'man', goal, 1); pinMan.style.setProperty('--c', SMOKE[g.people.indexOf(goal)]); if (!pins.man) pinMan.hidden = true; }
  if (g.aboard || !wait.length) pin(pinInn, 'inn', { x: 0, z: 0 }, 6);
  const left = Math.max(0, Math.ceil(DAY - g.time)); $('time').textContent = (left / 60 | 0) + ':' + String(left % 60).padStart(2, '0'); $('timeBox').classList.toggle('few', left <= 10); $('left').textContent = left <= 10 && state === 'play' ? left : '';
}
function pop(text) { const e = document.createElement('b'); e.className = 'pop'; e.textContent = text; e.style.left = '50%'; e.style.top = '47%'; stage.append(e); e.onanimationend = () => e.remove(); }
function events(list) {
  for (const e of list) {
    if (e.type === 'pick') { world.picked(e.p); audio.play('jump', .35, 1.3); audio.play('cheer', .4, .9 + e.p.seed * .3); navigator.vibrate?.(15); paint(); slow = .16; pop(e.chain > 1 ? `+1  ×${e.chain}` : '+1'); }
    if (e.type === 'boost') { world.boost(e.why, e.sec); if (e.why !== 'pick' && e.why !== 'home') audio.play('boost', e.why === 'drift' ? .5 : .3, e.sec > 1.2 ? 1.15 : 1); if (e.why === 'drift') boosted++; if (e.why === 'drift' && boosted === 1) $('hint').classList.add('gone'); }
    if (e.type === 'gear') { if (g.time - (geared[e.gear] ?? -99) > 12) { world.gear(); audio.play('gear', .3, .85 + e.gear * .15); } geared[e.gear] = g.time; } // 曲がるたびに鳴り直さないようにする
    if (e.type === 'charge') { audio.play('charge', .2, e.lv === 2 ? 1.3 : 1); }
    if (e.type === 'jump') { audio.play('jump', .5); world.jump = 1; }
    if (e.type === 'land') { world.land(e.air); audio.play('splash', .7, .85); navigator.vibrate?.(30); }
    if (e.type === 'near') audio.play('near', .6);
    if (e.type === 'flock') audio.play('birds', .5);
    if (e.type === 'home') { world.delivered(e.n); slow = .22; audio.play('home', .6); navigator.vibrate?.([15, 40, 15]); paint(); pop(`${g.home} / ${PEOPLE}`); }
    if (e.type === 'pool') { world.pool(); audio.play('splash', .6); }
    if (e.type === 'bump') { world.bump(e.power); audio.play('bump', .4 + e.power * .4); navigator.vibrate?.(35); }
    if (e.type === 'tick') { audio.play('tick', .5); if (e.left === 10) audio.musicRate(1.12); }
    if (e.type === 'end') { if (!e.all && !g.extended && ads.rewardReady()) { quiet(); audio.play('late', .6); go('offer'); } else conclude(e.all); }
  }
}
function conclude(all) {
  const e = { all }, n = g.home; line = e.all ? 'all' : g.aboard ? 'late' : ''; record = n > best; spare = Math.max(0, DAY - g.time); if (e.all && !g.extended && spare > fast) { record = true; fast = spare; } best = Math.max(best, n); if (record) try { localStorage.setItem('uyuni.ride.best', best); localStorage.setItem('uyuni.ride.fast', fast); } catch {} quiet(); if (state !== 'offer') audio.play(e.all ? 'all' : 'late', .6); go('end');
}
// 日が沈んだあと、広告を最後まで見ると、1回だけ日没が15秒のびる。見なければ、そのまま結果へ
async function extend(yes) {
  if (state !== 'offer' || busy) return; if (!yes) { conclude(false); return; }
  busy = true; $('offer').hidden = true; const ok = await ads.rewarded(); busy = false; if (!ok) { conclude(false); return; }
  g.done = false; g.extended = true; g.time = DAY - 15; g.last = 0; held = null; keys.clear(); roll(); audio.play('home', .6); go('play'); lesson = 3; pop('+15');
}
function toResult() { $('score').textContent = g.home; paintBest(); go('result'); $('again').focus({ preventScroll: true }); }

$('share').onclick = async () => {
  if (clock < .35) return;
  const url = SITE + (lang === 'ja' ? '' : lang + '/'), text = t.shareText.replace('{n}', g.home) + (g.extended ? ` (${t.extended})` : '') + ' #techgym', app = ads.plugin('Share');
  if (app) { try { await app.share({ text, url }); } catch {} return; } // アプリでは Android の共有メニュー
  if (navigator.share && !pc) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  open('https://x.com/intent/post?' + new URLSearchParams({ text, url }), '_blank', 'noopener');
};
const tap = (id, fn) => { $(id).onclick = () => { if (state === 'result' && clock < .35) return; audio.unlock(); audio.play('tap', .5); fn(); }; }; // 連打のまま押してしまうのを防ぐ
$('start').onclick = () => { if (failed) { location.reload(); return; } turn(start); };
// 全画面広告をはさんで、次の画面へ移る。アプリでない時は、すぐ移る
async function turn(fn) { if (busy) return; busy = true; if (!paused) audio.unlock(); await ads.interstitial(); busy = false; fn(); }
tap('openHow', () => { $('howto').hidden = false; $('howto').scrollTop = 0; $('closeHow').focus({ preventScroll: true }); screens(); });
const closeHow = () => turn(() => { $('howto').hidden = true; screens(); }); tap('closeHow', closeHow);
tap('again', () => turn(begin)); tap('home', () => turn(toTitle));
const resume = () => turn(() => pause(false)); tap('pauseBtn', () => pause(true)); tap('resume', resume); tap('quit', () => turn(() => { pause(false); toTitle(); }));
tap('watch', () => extend(true)); tap('noAd', () => extend(false));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); }); // 別のアプリへ移ったら止める
addEventListener('keydown', e => { if (e.code !== 'Escape') return; if (paused) resume(); else pause(true); });
if (ads.isApp) {
  $('about').hidden = false; $('version').textContent = window.APP_VERSION || '';
  ads.started.then(() => { $('adSettings').hidden = !ads.privacyNeeded(); }); $('adSettings').onclick = () => ads.privacyForm();
  // 戻るボタン。走っている時は一時停止、題名と結果では終わる
  ads.plugin('App')?.addListener('backButton', () => { if (busy) return; if (!$('howto').hidden) closeHow(); else if (paused) resume(); else if (state === 'play') pause(true); else if (state === 'offer') extend(false); else if (state === 'intro') toTitle(); else if (state === 'title' || state === 'result') ads.plugin('App').exitApp(); });
}
const paintSound = () => { $('sound').classList.toggle('muted', audio.isMuted()); $('sound').setAttribute('aria-pressed', !audio.isMuted()); };
$('sound').onclick = () => { audio.toggleMute(); audio.unlock(); paintSound(); }; paintSound();

let last = 0, skip = false;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || state === 'boot' || paused || busy && state === 'offer' || !$('howto').hidden) { last = now; return; }
  if (state === 'result') { // 結果の写真は、しばらく動き続ける
    const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt; if (partying && clock < 15 && pic) { bang(dt); world.update(dt, 'end', 9); world.render(); pic.getContext('2d').drawImage(view, 0, 0, pic.width, pic.height); } return; }
  if (state === 'title' && (skip = !skip)) return; // 題名の画面は、描く回数を半分にする
  const ms = now - last; let dt = Math.min(.05, ms / 1000); last = now; clock += dt;
  if (state === 'play') {
    world.measure(ms); slow = Math.max(0, slow - dt); dt *= slow > 0 ? .38 : 1; events(g.step(dt, auto ? g.auto(auto) : steer()));
    const met = g.home + g.aboard;
    if (state !== 'play') ; else if (!lesson && (met || clock > 4)) { lesson = 1; if (!steered) teach(pc ? '' : t.hint, true); }
    else if (lesson === 1 && steered && !boosted && clock > 8 && met > 1) { lesson = 2; until = clock + 7; teach(t.hint2); }
    else if (lesson === 2 && clock > until) { lesson = 3; $('hint').classList.add('gone'); }
    const v = Math.hypot(g.vx, g.vz); 
    // 走るほど打楽器が、人を乗せるほど笛が、日が傾くほど弦が加わる。跳んでいる間は、曲が遠のく
    const late = Math.max(0, Math.min(1, (g.time / DAY - .45) / .4)); audio.mix('beat', Math.min(1, Math.max(0, (v - 18) / 30)) * .85 + (g.boost > 0 ? .15 : 0), .3); audio.mix('pipes', .35 + .65 * Math.min(1, g.aboard / 3)); audio.mix('dusk', late, 1); audio.muffle(g.y > .6, 1400);
    motor?.set(.07 + v * .0018, (g.y > .1 ? 1.25 : 1) * (.8 + Math.min(v, 75) * .027 + (g.boost > 0 ? .25 : 0))); water?.set(g.y > .1 ? 0 : Math.min(.3, v * .006 + (g.drift ? .12 : 0)) * (g.wet ? 1.8 : 1), .7 + v * .02);
  } else if (state === 'end' || state === 'offer') { g.vx *= 1 - dt * 1.6; g.vz *= 1 - dt * 1.6; g.v *= 1 - dt * 1.6; g.x += g.vx * dt; g.z += g.vz * dt; }
  world.update(dt, state === 'offer' ? 'end' : state, clock); world.render(); if (state === 'play') guide(); else pinMan.hidden = pinInn.hidden = true;
  if (state === 'intro' && clock > 3.6) begin();
  // 走り終わりを見届けてから声をかけ、8秒たったら結果へ進む
  if (state === 'offer') { if (clock > 2 && $('offer').hidden) { $('offer').hidden = false; $('hud').hidden = true; } if (clock > 10) extend(false); }
  if (state === 'end') { 
    if (g.home && !partying && clock > .9) { partying = true; fuse = .25; world.party(); view.animate?.([{ filter: 'brightness(0)' }, { filter: 'brightness(1)' }], 700); audio.play('cheer', .6); }
    if (partying) bang(dt);
    if (clock > (g.home ? 3.9 : 1.9)) { $('shot').replaceChildren(pic = world.photo()); toResult(); } }
}
requestAnimationFrame(frame);
function fit() { world?.size(stage.clientWidth, stage.clientHeight); if (world && state !== 'boot') world.render(); }
new ResizeObserver(fit).observe(stage);

(async () => {
  try {
    const bar = k => $('start').style.setProperty('--p', Math.round(k * 100) + '%');
    world = await createRideWorld(view, !pc); world.onLand = () => { audio.play('door', .6); navigator.vibrate?.(15); }; fit(); toTitle(); bar(.4);
    await audio.loadSounds(k => bar(.4 + k * .6), sounds); ready = true;
  } catch (e) { console.error(e); failed = true; }
  $('start').disabled = false; $('start').textContent = failed ? t.error : t.start;
})();
view.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
if (new URLSearchParams(location.search).has('debug')) window.ride = { get world() { return world; }, get g() { return g; }, get state() { return state; }, begin, audio, set auto(v) { auto = v; } }; // @web-only
