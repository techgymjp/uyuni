// だまし絵の計算。このゲームの土台。画面の見え方だけで判定する。
export const FRIEND = 1.7;        // 友だちの身長（メートル）
export const HAND_DIST = 0.6;     // カメラから手まで
export const CAM_H = 1.5;         // 手のひらのお題での、カメラの高さ
export const PALM_Y = CAM_H - CAM_H * HAND_DIST / 10.2; // 足の裏が手に乗って見える、手の高さ

// お題。near=手前の物までの距離、tiny=そこでの見かけの背丈、y=足が乗って見える所の高さ、x=その左右の位置。
// はまる距離は near と tiny から、はまるカメラの高さは y から決まる。cam があるお題は、カメラの高さも合わせる
const dry = o => { const d = FRIEND * o.near / o.tiny; return { x: 0, slack: .16, ...o, d, h: o.y / (1 - o.near / d), sx: (o.x || 0) / o.near }; };
export const SHOTS = [
  dry({ id: 'palm', near: HAND_DIST, tiny: .10, y: PALM_Y }),
  dry({ id: 'pinch', near: .6, tiny: .10, y: 1.4118, slack: .05, focus: 20 }),
  dry({ id: 'pan', near: .9, tiny: .13, y: 1.386, x: -.01, slack: .2, focus: 62 }),
  dry({ id: 'bottle', near: .7, tiny: .115, y: .262, cam: true, slack: .05, focus: 12 }),
  dry({ id: 'dino', near: .85, tiny: .15, y: .25, x: -.085, cam: true, slack: .12, focus: 22 }),
  dry({ id: 'shoe', near: .8, tiny: .12, y: .46, x: -.02, cam: true, slack: .12, focus: 8 }),
  { id: 'ring', wet: true, d: 7, h: 1.05, x: 1.02, sx: 1.02 / 7, slack: .04, focus: 66 },
  { id: 'toes', wet: true, tap: true, d: 6, h: .95, x: 0, sx: 0, slack: 1, focus: 62 },
];
export const MATCH = SHOTS[0].d; // 手のひらのはまる距離 = 10.2

// 友だちが奥行き d、横 x、カメラの高さが h のとき、理想とどれだけずれて見えるか。
// 長さはすべて「理想の背丈」を1とした割合。足の理想の位置は、手前の物がカメラの高さにつれて動く分も含む
export function judge(d, x, s = SHOTS[0], h = s.h, up = 0) {
  const want = FRIEND / s.d;
  const size = (FRIEND / d) / want - 1;                    // 背丈のずれ
  const foot = s.wet ? h / s.d : (h - s.y) / s.near;       // 足が来てほしい所
  const footY = (foot - h / d) / want;                     // 足の上下のずれ
  const footX = (x / d - s.sx) / want;                     // 足の左右のずれ
  const side = Math.max(0, Math.abs(footX) - s.slack);     // 物の幅の分は許す
  const jump = up / FRIEND * 1.5;                          // 雨季：水から離れた高さ
  const err = Math.hypot(size, footY, side, jump);
  const score = Math.round(100 * Math.exp(-Math.pow(err / 0.22, 1.5)));
  const grade = score >= 80 ? 2 : score >= 35 ? 1 : 0;     // 2だまされた 1あと一歩 0変な写真
  // いちばん大きなずれを、次の一手として教える。高さは、奥行きを合わせた時に残る分で見る
  const lift = s.cam ? (h - s.h) * (1 / s.near - 1 / s.d) / want : 0;
  const hint = s.tap ? 'timing' : side > Math.max(Math.abs(size), Math.abs(lift)) ? 'side' : Math.abs(lift) > Math.abs(size) ? (lift > 0 ? 'down' : 'up') : size > 0 ? 'far' : 'near';
  return { size, footX, footY, err, score, grade, hint };
}
