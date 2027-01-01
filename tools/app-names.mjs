// Android のホーム画面に出る名前を、言語ごとに作る。使い方: node tools/app-names.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { RIDE } from '../js/i18n-ride.js';
const R = new URL('../android/app/src/main/res/', import.meta.url), DIR = { 'zh-Hant': 'zh-rTW', id: 'in' };
const esc = s => s.replace(/&/g, '&amp;').replace(/'/g, "\\'"), name = l => esc(RIDE[l].title.split(/\s*[:：]\s*/)[0]);
const file = (l, more = '') => `<?xml version='1.0' encoding='utf-8'?>\n<resources>\n    <string name="app_name">${name(l)}</string>\n    <string name="title_activity_main">${name(l)}</string>\n${more}</resources>\n`;
for (const l in RIDE) { const d = new URL(`values-${DIR[l] || l}/`, R); mkdirSync(d, { recursive: true }); writeFileSync(new URL('strings.xml', d), file(l)); }
// 本番の AdMob アプリ ID が届くまでは、Google のテスト用の ID
writeFileSync(new URL('values/strings.xml', R), file('en', `    <string name="package_name">jp.techgym.uyuni</string>\n    <string name="custom_url_scheme">jp.techgym.uyuni</string>\n    <string name="admob_app_id">ca-app-pub-3940256099942544~3347511713</string>\n`));
