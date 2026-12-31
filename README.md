# ウユニ塩湖トリックアート：遠近写真ゲーム

遊ぶ: https://techgymjp.github.io/uyuni/

遠くの友だちを手のひらに乗せて撮る、遠近トリック写真ゲーム。いまは段階1「手のひらの小人」1枚だけの試作。

- `js/illusion.js` だまし絵の計算と判定。はまる距離、点数の厳しさはここ
- `js/world.js` 塩湖・手・人物・種明かしのカメラ
- `js/main.js` 操作と画面の流れ
- `js/audio.js` 音。ファイルは使わず、開始前に計算して作る
- `js/i18n.js` 20言語の文言
- `tools/` 立体の生成、言語別ページの生成、確認

文言かひな形（`tools/page.html`）を変えたら `node tools/build-pages.mjs`、手や人の形を変えたら `node tools/build-models.mjs`、確認は `node --test tools/test.mjs`。各言語の `index.html` は生成物なので直接は直さない。

端末のカメラ、写真、位置情報は使わない。3D描画に [three.js](https://threejs.org/)（MIT）を使用。`vendor/three.slim.js` は 0.180.0 から使う部品だけをまとめたもの。
