// Google AdMob の広告。Android アプリの時だけ動き、Web 版では何もしない。
import * as audio from './audio.js';
const UNITS = {
  // Google が公開しているテスト用
  test: { banner: 'ca-app-pub-3940256099942544/9214589741', inter: 'ca-app-pub-3940256099942544/1033173712', reward: 'ca-app-pub-3940256099942544/5224354917' },
  // 本番。空の種類は、本番のビルドでは出さない
  production: { banner: 'ca-app-pub-6411535997477460/3464356721', inter: 'ca-app-pub-6411535997477460/9838193387', reward: 'ca-app-pub-6411535997477460/4966451133' },
};
const cap = window.Capacitor, native = !!cap?.isNativePlatform?.(), A = native ? cap.Plugins?.AdMob : null;
const testing = window.AD_MODE !== 'production', ids = UNITS[testing ? 'test' : 'production'], RETRY = 20000;
export const plugin = name => native ? cap.Plugins?.[name] : null;
export const isApp = native;
let ready = false, showing = false, privacy = false; const waiting = {};
const slots = {
  inter: { ok: false, job: null, load: () => A.prepareInterstitial({ adId: ids.inter, isTesting: testing }) },
  reward: { ok: false, job: null, load: () => A.prepareRewardVideoAd({ adId: ids.reward, isTesting: testing }) },
};
// 先に読み込んでおく。失敗したら少し待って、もう一度
function prepare(k) {
  const s = slots[k]; if (!ready || !ids[k] || s.ok || s.job) return;
  s.job = s.load().then(() => { s.ok = true; }).catch(() => { setTimeout(() => prepare(k), RETRY); }).finally(() => { s.job = null; });
}
function finish(k, v) { const w = waiting[k]; if (!w) return; waiting[k] = null; showing = false; audio.hold(false); prepare(k); w(v); setTimeout(paintBanner); } // 次の画面が決まってから、バナーを出し直す
function show(k, run) {
  if (!A || !ready || showing || !slots[k].ok) return Promise.resolve(false);
  showing = true; slots[k].ok = false; paintBanner(); audio.hold(true);
  return new Promise(r => { waiting[k] = r; run().catch(() => finish(k, false)); });
}
// 全画面広告。読み込めていなければ、何も出さずに先へ進む
export const interstitial = () => show('inter', () => A.showInterstitial());
// リワード広告。最後まで見た時だけ true
export const rewarded = () => show('reward', () => A.showRewardVideoAd());
export const rewardReady = () => !!A && ready && !showing && slots.reward.ok;
export const privacyNeeded = () => privacy;
export const privacyForm = () => A?.showPrivacyOptionsForm().catch(() => {});

// バナー。題名・遊び方・一時停止・結果の画面だけ。その高さの分、画面の下をあける
let want = false, made = false, shown = false, height = 0;
const space = () => document.documentElement.style.setProperty('--banner-h', (shown ? height : 0) + 'px');
function paintBanner() {
  if (!A || !ready || !ids.banner) return; const on = want && !showing; if (on === shown) return; shown = on; space();
  if (on && !made) { made = true; A.showBanner({ adId: ids.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: testing }).catch(() => { made = shown = false; space(); }); }
  else (on ? A.resumeBanner() : A.hideBanner()).catch(() => {});
}
export function banner(on) { want = on; paintBanner(); }

// 別の遊びへ移る。バナーはページと別の所にあるので、先に片づける
export const link = (el, page, lang) => {
  el.href = new URL('../' + page + (native ? 'index.html' : lang === 'ja' ? '' : lang + '/'), import.meta.url).href;
  el.onclick = async e => { if (!native) return; e.preventDefault(); if (made) await A.removeBanner().catch(() => {}); location.href = el.href; };
};

export const started = A ? (async () => {
  try { await A.initialize({ initializeForTesting: testing }); } catch { return; }
  // 同意の確認が必要な地域でだけ、Google の画面が出る。確認に失敗しても、広告は出せるようにする
  try {
    let c = await A.requestConsentInfo(); if (c.status === 'REQUIRED' && c.isConsentFormAvailable) c = await A.showConsentForm();
    ready = c.canRequestAds !== false; privacy = c.privacyOptionsRequirementStatus === 'REQUIRED';
  } catch { ready = true; }
  const on = (e, f) => A.addListener(e, f); let won = false;
  on('bannerAdSizeChanged', i => { height = i?.height || 0; space(); }); on('bannerAdFailedToLoad', () => { height = 0; space(); });
  on('interstitialAdDismissed', () => finish('inter', true)); on('interstitialAdFailedToShow', () => finish('inter', false));
  on('onRewardedVideoAdShowed', () => { won = false; }); on('onRewardedVideoAdReward', () => { won = true; });
  on('onRewardedVideoAdDismissed', () => finish('reward', won)); on('onRewardedVideoAdFailedToShow', () => finish('reward', false));
  prepare('inter'); prepare('reward'); paintBanner();
})() : Promise.resolve();
