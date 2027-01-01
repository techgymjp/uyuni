// 「最後の一台」と、おまけの写真を www/ にまとめる。アプリ（Android）に入れる時は --app を付ける。
// Web 版（GitHub Pages）は main の中身をそのまま公開しているので、この www/ は使わない。
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'www'), app = process.argv.includes('--app');
const put = f => { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(path.join(root, f), path.join(out, f)); };
fs.rmSync(out, { recursive: true, force: true });

// 入口から import をたどり、使うファイルだけを入れる
const seen = new Set(), walk = f => { if (seen.has(f)) return; seen.add(f); put(f); for (const m of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/(?:from|import)\s*['"](\.[^'"]+)['"]/g)) walk(path.join(path.dirname(f), m[1]).replace(/\\/g, '/')); };
walk('js/ride-main.js'); walk('js/main.js');
for (const f of ['style.css', 'sky.css', 'ride.css', 'vendor/three.LICENSE', 'assets/icon.png', 'assets/icon-ride.png', 'assets/day.webp', 'assets/sunset.webp', 'assets/night.webp', 'assets/salt.webp', 'assets/person_w.webp', 'assets/person_m.webp', 'assets/hand_w.webp', 'assets/hand_m.webp', 'assets/people.bin', 'assets/truck.bin', 'assets/pinch.bin', 'assets/props.bin', 'assets/pinch_w.webp', ...fs.readdirSync(path.join(root, 'assets/shots')).map(f => 'assets/shots/' + f)]) put(f);
// .gz は入れない。Android のビルドが勝手に展開して名前を変え、元のファイルとぶつかるため
if (!app) for (const f of ['assets/people.bin.gz', 'assets/truck.bin.gz', 'assets/pinch.bin.gz', 'assets/props.bin.gz', ...fs.readdirSync(path.join(root, 'assets/ogp')).map(f => 'assets/ogp/' + f), 'assets/ogp.jpg']) put(f);

const mode = process.env.ADMOB_MODE === 'production' ? 'production' : 'test';
const version = process.env.VERSION_CODE ? `v${process.env.VERSION_NAME || require('../package.json').version} (build ${process.env.VERSION_CODE})` : 'dev';
fs.writeFileSync(path.join(out, 'js/ads-config.js'), `// ビルド時に生成\nwindow.AD_MODE = '${mode}';\n`);
fs.writeFileSync(path.join(out, 'js/build-info.js'), `// ビルド時に生成\nwindow.APP_VERSION = '${version}';\nwindow.PLAIN_ASSETS = ${app};\n`);

if (app) for (const n of ['js/ride-main.js', 'js/main.js']) { // 確かめるための仕掛けは、アプリに入れない
  const f = path.join(out, n), a = fs.readFileSync(f, 'utf8').split('\n'), b = a.filter(l => !l.includes('@web-only'));
  if (a.length === b.length) throw new Error(n + ' に @web-only がない'); fs.writeFileSync(f, b.join('\n'));
}
for (const [page, up] of [['index.html', './'], ['photo/index.html', '../']]) {
  let html = fs.readFileSync(path.join(root, page), 'utf8').replace('<script type="module"', `<script src="${up}js/ads-config.js"></script>\n<script src="${up}js/build-info.js"></script>\n<script type="module"`);
  if (app) html = html.split('\n').filter(l => !/<link rel="(alternate|canonical)"|<meta (property="og:|name="twitter:)/.test(l)).join('\n'); // 検索やSNSのための行
  fs.mkdirSync(path.dirname(path.join(out, page)), { recursive: true }); fs.writeFileSync(path.join(out, page), html);
}
console.log(`www/ (${app ? 'app' : 'web'}, ads: ${mode}, ${version}, ${seen.size} modules)`);
