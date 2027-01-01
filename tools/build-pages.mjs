// 言語ごとのページを作る。SNSは台本を動かさずにOGPを読むので、言語別のHTMLが要る。
// 文言は js/i18n.js、ひな形は tools/page.html。使い方: node tools/build-pages.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { TEXT, LANGS, RTL } from '../js/i18n.js';
import { SKY } from '../js/i18n-sky.js';
import { RIDE } from '../js/i18n-ride.js';
import { APP } from '../js/i18n-app.js';
export const SITE = 'https://techgymjp.github.io/uyuni/';
const LOC = { ja: 'ja_JP', en: 'en_US', es: 'es_ES', pt: 'pt_BR', de: 'de_DE', fr: 'fr_FR', it: 'it_IT', ko: 'ko_KR', 'zh-Hant': 'zh_TW', id: 'id_ID', ru: 'ru_RU', vi: 'vi_VN', tr: 'tr_TR', th: 'th_TH', ar: 'ar_AR', hi: 'hi_IN', bn: 'bn_IN', ur: 'ur_PK', sw: 'sw_KE', ta: 'ta_IN' };
const at = new URL('../', import.meta.url), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// 遊びごとに、置き場所とひな形と文言を変える
for (const [base, page, over] of [['', 'page-ride.html', RIDE], ['photo/', 'page.html', {}], ['sky/', 'page-sky.html', SKY], ['ride/', 'page-moved.html', RIDE]]) {
  const url = l => SITE + (base === 'ride/' ? '' : base) + (l === 'ja' ? '' : l + '/');
  const tpl = readFileSync(new URL('tools/' + page, at), 'utf8');
  const alternates = LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${url('ja')}">`;
  for (const l of LANGS) {
    const t = Object.fromEntries(Object.entries({ ...TEXT[l], ...over[l], photo: APP[l].photo, rideTitle: RIDE[l].title.split(/\s*[:：]\s*/)[0] }).map(([k, v]) => [k, esc(v)]));
    const [a, b] = t.title.split(/\s*[:：]\s*/), root = (base ? '../' : '') + (l === 'ja' ? '' : '../') || './';
    const v = { ...t, lang: l, sub: l === 'ja' ? '' : l + '/', dir: RTL.includes(l) ? 'rtl' : 'ltr', url: url(l), site: SITE, root, locale: LOC[l], alternates, h1: `${a.replace('塩湖', '塩湖<wbr>')}<small>${b}</small>` };
    const dir = new URL(base + (l === 'ja' ? '' : l + '/') || './', at); mkdirSync(dir, { recursive: true });
    writeFileSync(new URL('index.html', dir), tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in v)) throw new Error(k); return v[k]; }));
  }
  console.log(base || '/', LANGS.length, 'pages');
}
