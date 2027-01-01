# ウユニ塩湖

遊ぶ（最後の一台）: https://techgymjp.github.io/uyuni/
おまけの遠近トリック写真: https://techgymjp.github.io/uyuni/photo/
空を歩く（試作）: https://techgymjp.github.io/uyuni/sky/
景色だけを見る: https://techgymjp.github.io/uyuni/lake/

日没までに、塩湖に取り残された10人を軽トラックで宿へ連れて帰るゲーム。題名の画面から、遠近トリック写真でも遊べる。前のURL `ride/` は、いまの場所へ自動で移る。

## Android アプリ

- 動作確認用の APK（テスト広告）: https://github.com/techgymjp/uyuni/releases/tag/android-latest

<img src="docs/apk-qr.png" alt="リリース画面の QR コード" width="180">

- パッケージ名 `jp.techgym.uyuni`。[Capacitor](https://capacitorjs.com/) でゲームを同梱し、オフラインで遊べる。縦画面
- `npm run build:app` が、アプリに要るファイルだけを `www/` に集める。`main` に push すると `.github/workflows/android.yml` が APK を作り、Release に載せる。署名鍵の Secrets（`ANDROID_KEYSTORE_BASE64` `ANDROID_KEYSTORE_PASSWORD` `ANDROID_KEY_ALIAS` `ANDROID_KEY_PASSWORD`）があれば、Google Play 用の AAB も作る
- 広告は `js/ads.js`。バナーは題名・遊び方・一時停止・結果だけ、全画面は画面を移る時、リワードは日没のあとに1回だけ「＋15秒」。Web 版には出ない
- 本番の広告 ID は登録済み（アプリ ID は `tools/app-names.mjs`、広告ユニットは `js/ads.js` の `production`）。使うのは Google Play 用の AAB だけで、動作確認用の APK はテスト広告
- アイコンは `tools/make-icons.py`、ホーム画面の名前（20言語）は `tools/app-names.mjs`
- ストア用の素材は `docs/store/`（掲載文 `listings/`、画像 `play/`、リリースノート）。画像は `node tools/store-shots.js ride|photo|feature` で20言語分を撮り直せる。登録と申請は `techgymjp/play-publisher` の Actions

## 中身

- `js/illusion.js` 写真の8つのお題と、だまし絵の計算・判定。文言は `js/i18n-shots.js`、小物は `js/props.js`（形は `tools/assets/props.py`、つまむ手は `pinch.py`）、一覧の見本は `tools/make-thumbs.js`。はまる距離、点数の厳しさはここ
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

文言かひな形（`tools/page*.html`）を変えたら `node tools/build-pages.mjs`、確認は `node --test tools/test.mjs`。各言語の `index.html` は生成物なので直接は直さない。

端末のカメラ、写真、位置情報は使わない。3D描画に [three.js](https://threejs.org/)（MIT）を使用。`vendor/three.slim.js` は 0.180.0 から使う部品だけをまとめたもの。

## 素材

- 人物・服・髪・手：[MakeHuman](http://www.makehumancommunity.org) の素材（CC0）を npm の `ara3d-data` から取り出し、加工。動作データは使っていない
- 昼の空：[Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)、夕焼け：[Belfast Sunset (Pure Sky)](https://polyhaven.com/a/belfast_sunset_puresky)（Poly Haven、CC0）。ウユニで撮った空ではない
- 星空と塩の地面は、計算で描いた絵

## ライセンス

著作権はテックジム株式会社に帰属します。許可なく複製・改変・再配布・公開・販売することはできません（テックジムの受講生の学習目的は除く）。詳しくは `LICENSE`。上の素材と three.js は、それぞれのライセンスのままです。
