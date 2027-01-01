// お題の見本の写真と、写真側のシェア画像を撮る。リポジトリを 8123 番で配信してから: node tools/make-thumbs.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 360, height: 620 } });
  p.on('pageerror', e => console.log(e.stack));
  await p.goto('http://localhost:8123/photo/?debug'); await p.waitForSelector('#start:not([disabled])', { timeout: 40000 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); await p.waitForTimeout(300);
  for (let i = 0; i < 8; i++) {
    const [id, url] = await p.evaluate(async i => { const w = uyuni.world, { SHOTS } = await import('/js/illusion.js'), s = SHOTS[i]; w.setShot(i, 0, 1); w.place(s.d, 0); w.st.x = w.st.tx = s.sx * s.d; w.st.mode = 'pose'; w.st.hop = .01; w.st.still = true; for (let k = 0; k < 39; k++) w.update(.033);
      w.render(); const c = document.getElementById('view'), W = c.width * .86, h = W * 5 / 3, y = (c.height - h) * (s.focus ?? 62) / 100, o = document.createElement('canvas'); o.width = 210; o.height = 350; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, (c.width - W) / 2, y, W, h, 0, 0, 210, 350); return [s.id, o.toDataURL('image/webp', .82)]; }, i);
    fs.writeFileSync(path.join(__dirname, '../assets/shots', id + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
