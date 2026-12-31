// だまし絵の計算。このゲームの土台。画面の見え方だけで判定する。
export const FRIEND = 1.7;        // 友だちの身長（メートル）
export const HAND_DIST = 0.6;     // カメラから手まで
export const TINY = 0.10;         // 手の上での見かけの背丈
export const CAM_H = 1.5;         // カメラの高さ（固定）
export const MATCH = FRIEND * HAND_DIST / TINY; // はまる距離 = 10.2
export const PALM_Y = CAM_H - CAM_H * HAND_DIST / MATCH; // 足の裏が手に乗って見える、手の高さ

// 友だちが奥行き d、横 x にいるとき、手のひらの上の理想とどれだけずれて見えるか。
// 長さはすべて「理想の背丈」を1とした割合。
export function judge(d, x) {
  const want = FRIEND / MATCH;
  const size = (FRIEND / d) / want - 1;                    // 背丈のずれ
  const footY = (CAM_H / MATCH - CAM_H / d) / want;        // 足の上下のずれ
  const footX = (x / d) / want;                            // 足の左右のずれ
  const side = Math.max(0, Math.abs(footX) - 0.16);        // 手のひらの幅の分は許す
  const err = Math.hypot(size, footY, side);
  const score = Math.round(100 * Math.exp(-Math.pow(err / 0.22, 1.5)));
  const grade = score >= 80 ? 2 : score >= 35 ? 1 : 0;     // 2だまされた 1あと一歩 0変な写真
  const hint = Math.hypot(size, footY) >= side ? (size > 0 ? 'far' : 'near') : 'side';
  return { size, footX, footY, err, score, grade, hint };
}
