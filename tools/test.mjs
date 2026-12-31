// だまし絵の計算とページの確認。使い方: node --test tools/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
    const h = readFileSync(new URL(`../${l === 'ja' ? '' : l + '/'}index.html`, import.meta.url), 'utf8');
    assert.ok(h.includes(`<html lang="${l}"`) && h.includes('og:image') && h.includes('summary_large_image') && !h.includes('{{'));
  }
});
test('端末の言語を選ぶ', () => { assert.equal(detect(['zh-TW']), 'zh-Hant'); assert.equal(detect(['pt-BR']), 'pt'); assert.equal(detect(['nl', 'fr-CA']), 'fr'); assert.equal(detect(['nl']), 'en'); });
