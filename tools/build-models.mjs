// 手と人物の立体を作り、assets/models.bin に書き出す。
// 丸い部品をなめらかにつないだ形（距離関数）を、表面だけの網に変える。
// 使い方: node tools/build-models.mjs
import { writeFileSync } from 'node:fs';

const { hypot, max, min, abs, sqrt } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
// 色の番号: 0肌 1上着 2ズボン 3靴 4帽子 5差し色 6髪 7手のひら
const cap = (r, a, b, r1, r2 = r1) => ({ r, d: (x, y, z) => {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const t = clamp(((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1);
  return hypot(x - a[0] - ux * t, y - a[1] - uy * t, z - a[2] - uz * t) - (r1 + (r2 - r1) * t);
} });
const ell = (r, c, s) => ({ r, d: (x, y, z) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const k0 = hypot(px / s[0], py / s[1], pz / s[2]);
  const k1 = hypot(px / s[0] ** 2, py / s[1] ** 2, pz / s[2] ** 2);
  return k1 < 1e-9 ? -min(...s) : k0 * (k0 - 1) / k1;
} });
const box = (r, c, s, q) => ({ r, d: (x, y, z) => {
  const a = abs(x - c[0]) - s[0] + q, b = abs(y - c[1]) - s[1] + q, e = abs(z - c[2]) - s[2] + q;
  return hypot(max(a, 0), max(b, 0), max(e, 0)) + min(max(a, b, e), 0) - q;
} });
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };

// prims を結合。k はつなぎ目のなめらかさ
function shape(prims, k, { cut, region } = {}) {
  const f = (x, y, z) => {
    let d = 1e9;
    for (const p of prims) d = smin(d, p.d(x, y, z), p.k ?? k);
    return cut ? max(d, cut(x, y, z)) : d;
  };
  const r = (x, y, z) => {
    let b = 1e9, g = 0;
    for (const p of prims) { const d = p.d(x, y, z); if (d < b) { b = d; g = p.r; } }
    return region ? region(g, x, y, z) : g;
  };
  return { f, r };
}

// 表面を網にする（surface nets）
function mesh({ f, r }, lo, hi, h) {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / h) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const g = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++)
    g[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const id = new Int32Array(g.length).fill(-1), P = [], N = [], R = [], I = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, s = [0, 0, 0];
    for (let ax = 0; ax < 3; ax++) for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) {
      const p = [0, 0, 0]; p[(ax + 1) % 3] = u; p[(ax + 2) % 3] = v;
      const q = [...p]; q[ax] = 1;
      const a = g[at(i + p[0], j + p[1], k + p[2])], b = g[at(i + q[0], j + q[1], k + q[2])];
      if ((a < 0) === (b < 0)) continue;
      p[ax] = a / (a - b); c++; s = s.map((w, m) => w + p[m]);
    }
    if (!c) continue;
    let [x, y, z] = [i, j, k].map((w, m) => lo[m] + (w + s[m] / c) * h);
    const e = h * .4;
    let nx, ny, nz;
    for (let it = 0; it < 2; it++) { // 本当の表面へ寄せる
      nx = f(x + e, y, z) - f(x - e, y, z); ny = f(x, y + e, z) - f(x, y - e, z); nz = f(x, y, z + e) - f(x, y, z - e);
      const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const d = clamp(f(x, y, z), -h / 2, h / 2); x -= nx * d; y -= ny * d; z -= nz * d;
    }
    id[at(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(nx, ny, nz); R.push(r(x, y, z));
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++)
    for (let ax = 0; ax < 3; ax++) {
      const o = [0, 0, 0]; o[ax] = 1;
      const a = g[at(i, j, k)] < 0, b = g[at(i + o[0], j + o[1], k + o[2])] < 0;
      if (a === b) continue;
      const U = [0, 0, 0], V = [0, 0, 0]; U[(ax + 1) % 3] = 1; V[(ax + 2) % 3] = 1;
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => id[at(i - U[0] * u - V[0] * v, j - U[1] * u - V[1] * v, k - U[2] * u - V[2] * v)]);
      if (q.some(w => w < 0)) continue;
      if (a) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  return { P, N, R, I };
}

// ---- 手。原点は「足が乗る点」のすぐそば。指は左(-x)、腕は右(+x)、親指はカメラ側(+z)。
const tilt = .30, ct = Math.cos(tilt), st = Math.sin(tilt); // 手前へ傾けて、手のひらを見せる
const finger = (z, len, rad, up) => {
  const a = [-.036, -.011, z], z2 = z + (z - .042) * .35;
  const b = [a[0] - len * .45, a[1] + up * .12, z + (z2 - z) * .4], c = [b[0] - len * .32, b[1] + up * .36, z + (z2 - z) * .75], e = [c[0] - len * .2, c[1] + up * .52, z2];
  return [cap(0, a, b, rad * 1.06, rad), cap(0, b, c, rad, rad * .93), cap(0, c, e, rad * .93, rad * .8)].map(p => ({ ...p, k: .006 }));
};
const handPrims = [
  { ...box(0, [.006, -.013, .042], [.047, .0125, .041], .012), k: .012 },
  { ...ell(0, [.026, -.007, .066], [.034, .014, .021]), k: .014 },   // 親指の付け根
  { ...ell(0, [.026, -.009, .017], [.034, .0125, .017]), k: .014 },  // 小指側のふくらみ
  { ...ell(0, [-.034, -.009, .042], [.013, .0115, .038]), k: .012 },
  ...finger(.0105, .060, .0078, .017), ...finger(.0315, .076, .0088, .021),
  ...finger(.0525, .081, .0091, .019), ...finger(.0735, .073, .0089, .013),
  { ...cap(0, [.032, -.010, .074], [-.002, -.004, .104], .0145, .0112), k: .016 },
  { ...cap(0, [-.002, -.004, .104], [-.031, .004, .113], .0108, .0088), k: .005 },
  { ...cap(0, [.045, -.014, .042], [.10, -.018, .042], .0235, .025), k: .03 },
  { ...cap(1, [.094, -.019, .042], [.33, -.03, .042], .035, .046), k: .009 },
  { ...cap(5, [.090, -.019, .042], [.103, -.019, .042], .0375, .0375), k: .006 },
];
const flat = shape(handPrims, .01, { region: (g, x, y) => g === 0 && y > -.010 ? 7 : g });
// しわ
const crease = (x, z) => {
  const l = (d, w) => Math.exp(-((d / w) ** 2));
  const inside = clamp((x + .04) / .01, 0, 1) * clamp((.045 - x) / .01, 0, 1);
  return .0015 * inside * (l(x + .021 + (z - .03) ** 2 * 5, .0036) * (z > .005 && z < .07) + l(x + .008 - (z - .05) * .3, .0036) * (z > .02 && z < .08)
    + l(hypot(x - .036, z - .078) - .040, .0036));
};
const hf = (x, y, z) => { const v = y * ct + z * st, w = -y * st + z * ct; return flat.f(x, v, w) + (v > -.012 ? crease(x, w) : 0); };
const hand = mesh({ f: hf, r: (x, y, z) => flat.r(x, y * ct + z * st, -y * st + z * ct) }, [-.145, -.11, -.05], [.39, .05, .14], .0039);

// ---- 人物。背丈1.7、足の裏が y=0、正面は +z
const leg = s => mesh(shape([
  cap(2, [0, -.02, 0], [s * .012, -.42, .012], .088, .07), cap(2, [s * .012, -.42, .012], [s * .016, -.69, 0], .07, .066),
  { ...ell(3, [s * .022, -.75, .035], [.068, .062, .125]), k: .012 },
], .03, { cut: (x, y) => -.8 - y }), [-.13, -.85, -.13], [.13, .1, .2], .02);
const arm = s => mesh(shape([
  cap(1, [0, 0, 0], [s * .03, -.25, .0], .066, .056), cap(1, [s * .03, -.25, 0], [s * .022, -.44, .035], .056, .05),
  { ...cap(5, [s * .022, -.435, .034], [s * .021, -.455, .037], .055), k: .004 },
  { ...ell(0, [s * .018, -.525, .05], [.04, .056, .046]), k: .012 },
  { ...cap(0, [s * -.005, -.5, .06], [s * -.03, -.535, .085], .018), k: .015 },
], .02), [-.13, -.62, -.1], [.13, .1, .15], .0155);
const torso = mesh(shape([
  ell(2, [0, .85, 0], [.17, .12, .125]),
  ell(1, [0, .97, 0], [.178, .17, .137]), ell(1, [0, 1.14, 0], [.19, .15, .125]), cap(1, [-.13, 1.21, 0], [.13, 1.21, 0], .068),
  { ...cap(5, [-.05, 1.292, .012], [.05, 1.292, .012], .068), k: .008 },
  { ...cap(5, [.055, 1.27, .075], [.075, 1.09, .135], .034, .03), k: .008 },
], .06, { region: (g, x, y, z) => g === 1 && ((y > 1.06 && y < 1.095) || (y > 1.01 && y < 1.03)) ? 5 : g }), [-.28, .7, -.2], [.28, 1.42, .22], .019);
const head = mesh(shape([
  ell(0, [0, .16, 0], [.142, .152, .135]), { ...ell(0, [0, .13, .135], [.02, .017, .02]), k: .015 },
  { ...ell(0, [.14, .14, 0], [.02, .035, .025]), k: .01 }, { ...ell(0, [-.14, .14, 0], [.02, .035, .025]), k: .01 },
  { ...ell(6, [0, .13, -.045], [.153, .16, .12]), k: .01 },
  { ...ell(6, [0, .245, .045], [.13, .05, .1]), k: .01 },
  { ...ell(4, [0, .255, -.012], [.166, .13, .158]), k: .004 },
  { ...cap(4, [.15, .2, -.005], [.158, .08, .005], .03, .018), k: .02 }, { ...cap(4, [-.15, .2, -.005], [-.158, .08, .005], .03, .018), k: .02 },
  { ...ell(5, [0, .392, -.012], [.036, .036, .036]), k: .006 },
], .02, { region: (g, x, y) => g === 4 && y > .2 && ((y > .262 && y < .285) || (y > .312 && y < .33)) ? 5 : g }), [-.23, -.06, -.23], [.23, .46, .2], .015);

const parts = { hand, legL: leg(1), legR: leg(-1), armL: arm(1), armR: arm(-1), torso, head };
const headJson = {}, chunks = [];
let off = 0;
const add = t => { const b = Buffer.from(t.buffer, t.byteOffset, t.byteLength); const o = off; const pad = (4 - b.length % 4) % 4; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return o; };
for (const [name, m] of Object.entries(parts)) {
  const s = m.P.reduce((a, v) => max(a, abs(v)), 0) / 32767, n = m.R.length;
  headJson[name] = { n, i: m.I.length, s, p: add(Int16Array.from(m.P, v => Math.round(v / s))), nr: add(Int8Array.from(m.N, v => Math.round(v * 127))), r: add(Uint8Array.from(m.R)), ix: add(Uint16Array.from(m.I)) };
  console.log(name, n, 'verts', m.I.length / 3, 'tris');
  if (n > 65535) throw new Error('too many');
}
let js = JSON.stringify(headJson); while ((js.length + 4) % 4) js += ' ';
const len = Buffer.alloc(4); len.writeUInt32LE(js.length);
writeFileSync(new URL('../assets/models.bin', import.meta.url), Buffer.concat([len, Buffer.from(js), ...chunks]));
console.log('bytes', off);
