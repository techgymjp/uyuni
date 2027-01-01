// ストア用の画像（20言語）を、実際のゲーム画面から撮る。リポジトリを 8123 番で配信してから使う。
//   node tools/store-shots.js <場面> [言語,…]     場面: ride / photo / feature / ogp（ogp はシェア画像で、assets/ogp/ に出る）。撮影はデバッグ入口（?debug）を使い、アプリには入らない
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../docs/store/play'), LANG = { ja: 'ja-JP', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', it: 'it-IT', ko: 'ko-KR', 'zh-Hant': 'zh-TW', id: 'id', ru: 'ru-RU', vi: 'vi', tr: 'tr-TR', th: 'th', ar: 'ar', hi: 'hi-IN', bn: 'bn-BD', ur: 'ur', sw: 'sw', ta: 'ta-IN' };
const [, , what, only] = process.argv, langs = only ? only.split(',') : Object.keys(LANG);
(async () => {
  const B = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ogp = what === 'ogp', wide = what === 'feature' || ogp, p = await (await B.newContext({ locale: 'ja-JP', viewport: wide ? { width: ogp ? 1200 : 1024, height: ogp ? 630 : 500 } : { width: 432, height: 768 }, deviceScaleFactor: wide ? 1 : 2.5, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', e => console.log(e.stack));
  // 時計を手で進める。同じ場面を、全部の言語で撮れる
  await p.addInitScript(() => { const q = []; window.requestAnimationFrame = f => (q.push(f), 1); window.T = 1000; window.adv = n => { for (let i = 0; i < n; i++) { T += 33; q.splice(0).forEach(f => f(T)); } }; let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
  await p.goto('http://localhost:8123/' + (what === 'photo' ? 'photo/' : '') + '?debug'); await p.waitForSelector('#start:not([disabled])', { timeout: 50000 });
  await p.addStyleTag({ content: wide ? '#stage{width:100vw!important;height:100vh!important}#hud,#swipe,#hint,.pin,#sound,#pauseBtn,.screen,.pop{display:none!important}#cap{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:30px;background:radial-gradient(ellipse 42% 46% at 50% 20%,#0a2f86d8,#0a2f8699 52%,#0a2f8600);color:#fff;text-align:center;text-shadow:0 3px 18px #08246b,0 1px 4px #08246b}#cap b{font-size:60px;font-weight:900;line-height:1.25;max-width:900px}#cap span{font-size:28px;font-weight:800;line-height:1.45;margin-top:6px;max-width:860px;white-space:pre-line}#cap img{display:none}'
    : 'body{background:linear-gradient(#0a3f9e,#1668cf)!important}#stage{position:absolute!important;left:0;bottom:0;width:100vw!important;height:650px!important;border-radius:26px 26px 0 0}*{animation-duration:.01s!important;animation-delay:0s!important;transition:none!important}#hint,#swipe{display:none!important}#cap{position:fixed;top:0;left:0;right:0;height:118px;display:flex;align-items:center;justify-content:center;padding:0 22px;color:#fff;font-weight:900;font-size:25px;line-height:1.35;text-align:center;white-space:pre-line}#cap:lang(ja){word-break:auto-phrase}' });
  if (ogp) await p.addStyleTag({ content: '#cap{padding-top:44px!important}#cap b{font-size:76px!important;max-width:1120px!important}#cap span{font-size:36px!important;max-width:1060px!important}' });
  await p.evaluate(() => { const c = document.createElement('div'); c.id = 'cap'; document.body.append(c); });
  await p.evaluate(async () => { const g = async (f, k) => (await import('/js/' + f))[k]; window.X = { R: await g('i18n-ride.js', 'RIDE'), A: await g('i18n-app.js', 'APP'), S: await g('i18n-shots.js', 'SHOT_TEXT') };
    const first = (l, s) => l === 'th' ? s.split(' ')[0] : l === 'ar' ? s.split('.')[0] : s.split(/[.。।۔]/)[0];
    window.CAP = { story: l => X.R[l].story, drift: l => X.R[l].hint2, smoke: l => first(l, X.R[l].how2), all: l => X.R[l].all, photo: l => X.A[l].photo.replace('-', '‑'), shot: k => l => X.S[l][k] }; });
  const snap = async (name, cap) => { for (const l of langs) {
    await p.evaluate(([l, cap]) => { const s = document.getElementById('lang'); s.value = l; s.onchange({ target: s }); const [k, a] = cap.split(':'), c = document.getElementById('cap'); c.lang = l; c.textContent = (a ? CAP[k](a) : CAP[k])(l); c.style.fontSize = '25px'; const n = Math.max(2, c.textContent.split('\n').length); for (let f = 25; f >= 16; f -= .5) { c.style.fontSize = f + 'px'; const r = document.createRange(); r.selectNodeContents(c); if (r.getBoundingClientRect().height <= n * f * 1.35 + 3) break; } }, [l, cap]);
    const d = path.join(OUT, LANG[l], 'screenshots'); fs.mkdirSync(d, { recursive: true }); await p.screenshot({ path: path.join(d, name + '.jpg'), type: 'jpeg', quality: 88 }); } };
  // 人を見やすい場所へ並べ、決めた時刻から少し走らせる
  const ride = (t, set, steps, steer = 0) => p.evaluate(([t, set, steps, steer]) => { const g = ride.g; ride.auto = 0; g.time = t; new Function('g', 'at', set)(g, (q, a, d) => { q.x = g.x - Math.sin(g.h + a) * d; q.z = g.z - Math.cos(g.h + a) * d; q.state = 0; });
    for (let i = 0; i < steps; i++) { if (steer) { const old = g.step; g.step = (dt) => old(dt, steer); adv(1); g.step = old; } else adv(1); } }, [t, set, steps, steer]);
  const clear = 'g.rocks.length&&g.rocks.forEach(o=>{if(Math.hypot(o.x-g.x,o.z-g.z)<60){o.x+=200}});g.pools.forEach(o=>{if(Math.hypot(o.x-g.x,o.z-g.z)<70)o.x+=250});';
  if (what === 'ride') {
    await p.evaluate(() => { ride.begin(); adv(25); });
    await ride(4, clear + 'at(g.people[0],-.05,62);at(g.people[1],.22,95);at(g.people[2],-.27,120);at(g.people[4],.36,140);', 21); await snap('1-pickup', 'story');
    await ride(20, clear + 'at(g.people[5],.5,90);at(g.people[6],.75,110);', 44, 1); await snap('2-drift', 'drift');
    await ride(39, clear + 'g.people.slice(3).forEach((q,i)=>at(q,(i-3)*.085,75+(i%3)*14));', 9); await snap('3-smoke', 'smoke');
    await p.evaluate(() => { const g = ride.g; g.people.forEach(q => { q.state = 2; }); g.home = 10; g.aboard = 0; g.time = 52.7; adv(140); }); await p.evaluate(() => { adv(60); document.activeElement?.blur(); }); await snap('4-all-home', 'all');
  } else if (what === 'photo') {
    await p.evaluate(() => { document.getElementById('start').click(); adv(3); }); await p.waitForTimeout(600); await p.evaluate(() => adv(3));
    const shoot = async (i, name, cap) => { await p.evaluate(async i => { document.getElementById('shots').hidden || document.querySelectorAll('#grid button')[i].click(); await new Promise(r => setTimeout(r, 60)); adv(3); const { SHOTS } = await import('/js/illusion.js'), w = uyuni.world, s = SHOTS[i]; w.setShot(i, 0, 1); w.place(s.d, 0); w.st.x = w.st.tx = s.sx * s.d; w.st.mode = 'pose'; w.st.hop = .01; w.st.still = true; for (let k = 0; k < 39; k++) w.update(.033); w.render(); }, i); await snap(name, cap); };
    await snap('8-shots', 'shot:shots');
    await shoot(0, '5-palm', 'photo'); for (const [i, n, k] of [[4, '6-dino', 'dino'], [6, '7-circle', 'ring']]) { await p.evaluate(() => { document.getElementById('shots').hidden = false; }); await shoot(i, n, 'shot:' + k); }
  } else {
    await p.evaluate(() => { ride.begin(); adv(25); }); await ride(5, clear + 'g.people.forEach((q,i)=>{const k=i-4.5;at(q,Math.sign(k)*(.42+Math.abs(k)*.105),58+(i%2)*9)});', 8);
    for (const l of langs) { await p.evaluate(l => { const c = document.getElementById('cap'), [a, b] = X.R[l].title.split(/\s*[:：]\s*/); c.lang = l; c.dir = ['ar', 'ur'].includes(l) ? 'rtl' : 'ltr'; c.replaceChildren(Object.assign(document.createElement('b'), { textContent: a + (/[぀-龥]/.test(a) ? '：' : ': ') + b }), Object.assign(document.createElement('span'), { textContent: X.R[l].story })); }, l);
      if (ogp) { const d = path.join(__dirname, '../assets/ogp'); fs.mkdirSync(d, { recursive: true }); await p.screenshot({ path: path.join(d, l + '.jpg'), type: 'jpeg', quality: 84 }); continue; }
      const d = path.join(OUT, LANG[l]); fs.mkdirSync(d, { recursive: true }); await p.screenshot({ path: path.join(d, 'feature-graphic.png') }); }
  }
  await B.close();
})();
