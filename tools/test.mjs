// だまし絵の計算とページの確認。使い方: node --test tools/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { judge, MATCH, PALM_Y } from '../js/illusion.js';
import { TEXT, LANGS, detect } from '../js/i18n.js';
test('はまる距離は10.2メートル', () => { assert.ok(Math.abs(MATCH - 10.2) < 1e-9); assert.ok(Math.abs(PALM_Y - 1.41176) < 1e-4); });
test('ぴったりなら100、離れるほど下がる', () => {
  assert.equal(judge(MATCH, 0).score, 100);
  assert.equal(judge(MATCH + .5, 0).grade, 2); assert.equal(judge(MATCH - .5, 0).grade, 2);
  assert.equal(judge(5, 0).grade, 0); assert.equal(judge(20, 0).grade, 0); assert.equal(judge(MATCH, 1.2).grade, 0);
  assert.equal(judge(5, 0).hint, 'far'); assert.equal(judge(20, 0).hint, 'near'); assert.equal(judge(MATCH, 1.2).hint, 'side');
});
test('20言語がそろい、OGPがある', () => {
  assert.equal(LANGS.length, 20);
  for (const l of LANGS) {
    assert.ok(TEXT[l].shareText.includes('{n}'), l); assert.match(TEXT[l].title, /[:：]/);
    const h = readFileSync(new URL(`../photo/${l === 'ja' ? '' : l + '/'}index.html`, import.meta.url), 'utf8');
    assert.ok(h.includes(`<html lang="${l}"`) && h.includes('og:image') && h.includes('summary_large_image') && !h.includes('{{'));
  }
});
test('端末の言語を選ぶ', () => { assert.equal(detect(['zh-TW']), 'zh-Hant'); assert.equal(detect(['pt-BR']), 'pt'); assert.equal(detect(['nl', 'fr-CA']), 'fr'); assert.equal(detect(['nl']), 'en'); });

// ---- 空を歩く
import { createRun, BEAT_SEC } from '../js/skyrun.js';
import { SKY } from '../js/i18n-sky.js';
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function play(seed, sec, act) { const r = createRun(seeded(seed)); for (let t = 0; t < sec && !r.dead; t += 1 / 60) { act?.(r); r.step(t / BEAT_SEC); } return r; }
test('空を歩く：どの並びも、必ず避けられる', () => { for (let s = 1; s <= 200; s++) { const r = play(s, 180, r => r.auto(.35)); assert.ok(!r.dead, `seed ${s} beat ${r.beat}`); } });
test('空を歩く：何もしないと、最初の障害物でぶつかる', () => { const r = play(5, 20); assert.ok(r.dead); assert.ok(r.beat > 7.9 && r.beat < 8.2); });
test('空を歩く：ぎりぎりで入れ替わると星が増え、10個で1回守られる', () => {
  assert.ok(play(3, 60, r => r.auto(.25)).near > play(3, 60, r => r.auto(.49)).near);
  const r = createRun(seeded(9)); r.shield = true; let ev = []; for (let t = 0; t < 4.2; t += 1 / 60) ev.push(...r.step(t / BEAT_SEC)); assert.ok(ev.some(e => e.type === 'guard')); assert.ok(!r.shield);
});
test('空を歩く：20言語のページがそろう', () => {
  for (const l of LANGS) { assert.ok(SKY[l].shareText.includes('{n}')); const h = readFileSync(new URL(`../sky/${l === 'ja' ? '' : l + '/'}index.html`, import.meta.url), 'utf8'); assert.ok(h.includes(`<html lang="${l}"`) && h.includes('ogp-sky.jpg') && !h.includes('{{')); }
});

// ---- 最後の一台
import { createRide, DAY, PEOPLE } from '../js/ride.js';
import { RIDE } from '../js/i18n-ride.js';
const drive = (seed, load) => { const g = createRide(seeded(seed * 77)); while (!g.done) g.step(1 / 60, g.auto(load)); return g; }, avg = load => { let n = 0; for (let s = 1; s <= 40; s++) n += drive(s, load).home; return n / 40; };
test('最後の一台：全員を助けられる配置があり、乗せる人数に迷いがある', () => {
  assert.ok(avg(4) > avg(1) + 1.5); let all = 0; for (let s = 1; s <= 60; s++) if (drive(s, 5).home === PEOPLE) all++; assert.ok(all > 5, String(all));
});
test('最後の一台：人は障害物に埋まらず、時間で必ず終わる', () => {
  for (let s = 1; s <= 80; s++) { const g = createRide(seeded(s)); for (const p of g.people) { for (const o of [...g.rocks, ...g.pools]) assert.ok(Math.hypot(o.x - p.x, o.z - p.z) > o.r + 8); } assert.equal(g.rocks.length, 46); assert.equal(g.pools.length, 22); while (!g.done) g.step(1 / 30, Math.sin(g.time * s)); assert.ok(g.time <= DAY + .1 && Number.isFinite(g.x + g.z)); }
});
test('最後の一台：20言語のページがそろう', () => { for (const l of LANGS) { assert.ok(RIDE[l].shareText.includes('{n}') && RIDE[l].more.includes('{n}') && RIDE[l].spare.includes('{s}')); const h = readFileSync(new URL(`../${l === 'ja' ? '' : l + '/'}index.html`, import.meta.url), 'utf8'); assert.ok(h.includes(`<html lang="${l}"`) && h.includes(`assets/ogp/${l}.jpg`) && existsSync(new URL(`../assets/ogp/${l}.jpg`, import.meta.url)) && !h.includes('{{')); } });
test('前のURL ride/ は、新しい場所へ移る', () => { for (const l of LANGS) { const s = l === 'ja' ? '' : l + '/', h = readFileSync(new URL(`../ride/${s}index.html`, import.meta.url), 'utf8'); assert.ok(h.includes(`location.replace("${s ? '../../' + s : '../'}"`) && h.includes(`og:url" content="https://techgymjp.github.io/uyuni/${s}"`)); } });
test('写真のお題：正しい位置で満点、ずれると下がり、直す向きを教える', async () => {
  const { SHOTS } = await import('../js/illusion.js'), { SHOT_TEXT } = await import('../js/i18n-shots.js');
  for (const s of SHOTS) {
    const x = s.sx * s.d; assert.equal(judge(s.d, x, s).score, 100, s.id); assert.ok(judge(s.d * 1.5, x * 1.5, s).score < 60, s.id);
    for (const l of LANGS) assert.ok(SHOT_TEXT[l][s.id], l + s.id);
    if (!s.tap) { assert.equal(judge(s.d * .6, x * .6, s).hint, 'far'); assert.equal(judge(s.d * 1.8, x * 1.8, s).hint, 'near'); assert.equal(judge(s.d, x + s.d * .12, s).hint, 'side'); }
    if (s.cam) { assert.equal(judge(s.d, x, s, s.h * 1.6).hint, 'down'); assert.equal(judge(s.d, x, s, s.h * .6).hint, 'up'); assert.ok(judge(s.d, x, s, s.h * 1.5).score < 80, s.id); }
    if (s.tap) { assert.ok(judge(s.d, 0, s, s.h, .04).score >= 80); assert.ok(judge(s.d, 0, s, s.h, .3).score < 35); }
  }
});
