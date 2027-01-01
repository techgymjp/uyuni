# ウユニ塩湖トリックアート：遠近写真ゲーム

遊ぶ: https://techgymjp.github.io/uyuni/
空を歩く（試作）: https://techgymjp.github.io/uyuni/sky/
最後の一台（試作）: https://techgymjp.github.io/uyuni/ride/
景色だけを見る: https://techgymjp.github.io/uyuni/lake/

遠くの友だちを手のひらに乗せて撮る、遠近トリック写真ゲーム。いまは段階1「手のひらの小人」1枚だけの試作。

- `js/illusion.js` だまし絵の計算と判定。はまる距離、点数の厳しさはここ
- `js/lake.js` 塩湖の景色（昼・夕焼け・星空、乾季・雨季の鏡）。ほかの遊びでも使える
- `js/people.js` 人物と手。姿勢は `pose()` で付ける
- `js/skyrun.js` 「空を歩く」の決まりごと（難しさ、当たり、星）。`js/skyworld.js` 画面、`js/sky.js` 進行、`js/skysound.js` 音、`js/i18n-sky.js` 文言
- `js/ride.js` 「最後の一台」の決まりごと。`js/rideworld.js` 画面、`js/ride-main.js` 進行、`js/ridesound.js` 音、`js/ridemusic.js` 曲、`js/i18n-ride.js` 文言
- `js/truck.js` 軽トラックの読み込みと質感。形は `tools/build-truck.py` で作る
- `js/world.js` 手のひらの写真の場面と、種明かしのカメラ
- `js/main.js` 操作と画面の流れ
- `js/audio.js` 音。ファイルは使わず、開始前に計算して作る
- `js/i18n.js` 20言語の文言
- `tools/` 言語別ページの生成、確認
- `tools/assets/` 人物・手・空・地面の素材を作った時の台本（控え。Blenderと下の素材が要る）

文言かひな形（`tools/page.html`）を変えたら `node tools/build-pages.mjs`、確認は `node --test tools/test.mjs`。各言語の `index.html` は生成物なので直接は直さない。

端末のカメラ、写真、位置情報は使わない。3D描画に [three.js](https://threejs.org/)（MIT）を使用。`vendor/three.slim.js` は 0.180.0 から使う部品だけをまとめたもの。

## 素材

- 人物・服・髪・手：[MakeHuman](http://www.makehumancommunity.org) の素材（CC0）を npm の `ara3d-data` から取り出し、加工。動作データは使っていない
- 昼の空：[Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)、夕焼け：[Belfast Sunset (Pure Sky)](https://polyhaven.com/a/belfast_sunset_puresky)（Poly Haven、CC0）。ウユニで撮った空ではない
- 星空と塩の地面は、計算で描いた絵
