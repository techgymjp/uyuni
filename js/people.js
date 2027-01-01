// 人物。体・服・髪は MakeHuman 由来の素材（CC0）。
import * as T from '../vendor/three.slim.js';
import { loadTexture } from './lake.js';

const BONES = ['hips', 'spine', 'chest', 'head', 'uaL', 'laL', 'haL', 'uaR', 'laR', 'haR', 'ulL', 'llL', 'ftL', 'ulR', 'llR', 'ftR'];
const PARENT = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14];

export async function loadPeople(extra) { // extra: 「指でつまむ」手も読む（写真だけで使う）
  const zip = 'DecompressionStream' in self && !self.PLAIN_ASSETS; // 対応する端末では、縮めた方を読む
  const open = async f => { // 先頭に目次、その後ろに数の並び
    const res = await fetch(new URL('../assets/' + f + '.bin' + (zip ? '.gz' : ''), import.meta.url)); if (!res.ok) throw new Error(f + ' ' + res.status);
    let bin = await res.arrayBuffer(); const h = new Uint8Array(bin, 0, 2); if (h[0] === 31 && h[1] === 139) bin = await new Response(new Response(bin).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const len = new DataView(bin).getUint32(0, true), o = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, len))); for (const k in o) { o[k].bin = bin; o[k].base = 4 + len; } return o;
  };
  const [info, more, ...tex] = await Promise.all([open('people'), extra ? open('pinch') : {}, ...['person_w', 'person_m', 'hand_w', 'hand_m', ...(extra ? ['pinch_w'] : [])].map(f => loadTexture(f + '.webp'))]);
  Object.assign(info, more);
  tex.forEach(t => { t.flipY = false; t.anisotropy = 4; });
  function geometry(o) {
    const view = (K, at, n) => new K(o.bin, o.base + at, n), g = new T.BufferGeometry(), raw = view(Int16Array, o.p, o.n * 3), p = new Float32Array(o.n * 3);
    for (let i = 0; i < p.length; i++) p[i] = raw[i] * o.s;
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(view(Uint16Array, o.uv, o.n * 2), 2, true));
    g.setIndex(new T.BufferAttribute(view(Uint16Array, o.ix, o.i), 1));
    if (o.joints) {
      const ao = view(Uint8Array, o.ao, o.n), c = new Uint8Array(o.n * 3); for (let i = 0; i < o.n; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 110 + ao[i] * .57;
      g.setAttribute('normal', new T.BufferAttribute(view(Int8Array, o.nr, o.n * 3), 3, true)); g.setAttribute('color', new T.BufferAttribute(c, 3, true));
      g.setAttribute('skinIndex', new T.BufferAttribute(view(Uint8Array, o.si, o.n * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(view(Uint8Array, o.sw, o.n * 4), 4, true));
    }
    return g;
  }
  const mirrorY = new T.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);

  // kind は 'w'（女性）か 'm'（男性）。lake を渡すと、影と水面の映り込みが付く
  function person(kind, scene, lake) {
    const o = info['person_' + kind], geo = geometry(o), map = tex[kind === 'w' ? 0 : 1];
    const root = new T.Group(), J = o.joints, B = {};
    const list_ = [], list = BONES.map((n, i) => {
      const b = new T.Bone(), q = PARENT[i]; b.position.set(...J[i]);
      if (q >= 0) { b.position.x -= J[q][0]; b.position.y -= J[q][1]; b.position.z -= J[q][2]; list_[q].add(b); } else root.add(b);
      list_[i] = B[n] = b; return b;
    });
    const sk = new T.Skeleton(list, J.map(j => new T.Matrix4().makeTranslation(-j[0], -j[1], -j[2])));
    const mat = new T.MeshLambertMaterial({ map, vertexColors: true, alphaTest: .45, side: T.DoubleSide });
    const skin = (m, order, world) => {
      const s = new T.SkinnedMesh(geo, m); s.bindMode = 'detached'; s.bind(sk, new T.Matrix4()); s.frustumCulled = false; s.renderOrder = order;
      s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false; if (world) s.matrixWorld = world; scene.add(s); return s;
    };
    const mesh = skin(mat, 0), shadow = skin(lake.shadowMat, -5, lake.flatten);
    const mm = mat.clone(); mm.blending = 5; mm.blendSrcAlpha = 200; mm.blendDstAlpha = 201; // 先に描く必要があるので、透明の扱いにはしない
     mm.opacity = .72; const mirror = skin(mm, -7, mirrorY); mirror.visible = false;
    // 先に奥行きだけを描き、薄い映り込みで服の下が透けないようにする
    const veil = skin(new T.MeshBasicMaterial({ map, alphaTest: .45, colorWrite: false, side: T.DoubleSide }), -7.1, mirrorY); veil.visible = false;
    scene.add(root);
    const axis = new T.Vector3(), rest = Math.atan2(J[6][0] - J[4][0], J[4][1] - J[6][1]);
    return {
      root, B, mirror, veil, joints: J, height: 1.7,
      // ghost は水面の映り込みの濃さ
      show(v, ghost = .8) { mesh.visible = v; shadow.visible = v && lake.wet < .99; mirror.visible = v && lake.wet > .01 && ghost > 0; veil.visible = mirror.visible; mm.opacity = ghost * lake.wet; mm.alphaTest = Math.max(.01, .45 * mm.opacity); },
      hideLeftArm(h) { geo.setDrawRange(0, h ? o.body : Infinity); },
      // 角度は、真下に下ろした腕が0、真横が1.57、真上が3.14
      pose({ armL = .16, armR = .16, foreL = 0, foreR = 0, swingL = 0, swingR = 0, legL = 0, legR = 0, kneeL = 0, kneeR = 0, spread = 0, elbow = 0, lean = 0, tilt = 0, head = 0, nod = 0, turn = 0, toe = 0 }) {
        const up = a => Math.max(0, a - 1.35) * .22;
        B.uaL.rotation.set(swingL, 0, armL - rest); B.uaR.rotation.set(swingR, 0, rest - armR);
        B.laL.rotation.set(-Math.abs(foreL) * .3 - .12, 0, foreL); B.laR.rotation.set(-Math.abs(foreR) * .3 - .12, 0, -foreR);
        if (elbow) { // ひじを、体の前へ曲げる
          B.laL.quaternion.setFromAxisAngle(axis.set(Math.cos(rest), Math.sin(rest), 0), -elbow); B.laR.quaternion.setFromAxisAngle(axis.set(Math.cos(rest), -Math.sin(rest), 0), -elbow);
        }
        B.ulL.rotation.set(legL, 0, spread - .06); B.ulR.rotation.set(legR, 0, .06 - spread);
        B.llL.rotation.x = kneeL; B.llR.rotation.x = kneeR; B.ftL.rotation.x = -(legL + kneeL) * .5; B.ftR.rotation.x = -(legR + kneeR) * .5; if (toe) { B.ftL.rotation.x += toe; B.ftR.rotation.x += toe; }
        B.hips.rotation.set(lean * .4, 0, tilt); B.spine.rotation.set(lean * .3, turn * .5, 0); B.chest.rotation.set(lean * .3, turn * .5, (up(armR) - up(armL)) * .3);
        B.head.rotation.set(nod - lean * .5, -turn * .5, head - tilt * .7);
      },
    };
  }
  // 姿勢を付けた人を、頂点に色を持つ軽い形へ焼き直す（遠目の大勢用）。cell はまとめる細かさ（m）
  const pixels = [];
  function bake(kind, p, cell = .036) {
    if (Array.isArray(cell)) return cell.map(c => bake(kind, p, c));
    const o = info['person_' + kind], q = kind === 'w' ? 0 : 1, scene = new T.Scene(), stub = { shadowMat: new T.MeshBasicMaterial(), flatten: new T.Matrix4(), wet: 0 }, who = person(kind, scene, stub);
    who.pose(p); scene.updateMatrixWorld(true);
    if (!pixels[q]) { const im = tex[q].image, c = document.createElement('canvas'), w = c.width = Math.min(512, im.width), h = c.height = Math.round(w * im.height / im.width), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); pixels[q] = { d: x.getImageData(0, 0, w, h).data, w, h }; }
    const px = pixels[q], g = geometry(o), A = g.attributes, n = o.n, M = BONES.map((b, i) => new T.Matrix4().makeTranslation(-o.joints[i][0], -o.joints[i][1], -o.joints[i][2]).premultiply(who.B[b].matrixWorld));
    const v = new T.Vector3(), cells = new Map(), P = [], C = [], K = [], of = new Int32Array(n), clear = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0, z = 0; for (let j = 0; j < 4; j++) { const w = A.skinWeight.array[i * 4 + j] / 255; if (!w) continue; v.fromBufferAttribute(A.position, i).applyMatrix4(M[A.skinIndex.array[i * 4 + j]]); x += v.x * w; y += v.y * w; z += v.z * w; }
      const t = (Math.min(px.h - 1, A.uv.array[i * 2 + 1] / 65535 * px.h | 0) * px.w + Math.min(px.w - 1, A.uv.array[i * 2] / 65535 * px.w | 0)) * 4; clear[i] = px.d[t + 3] < 110 ? 1 : 0;
      const k = Math.round(x / cell) + ',' + Math.round(y / cell) + ',' + Math.round(z / cell); let id = cells.get(k); if (id === undefined) { id = K.length; cells.set(k, id); K.push(0); P.push(0, 0, 0); C.push(0, 0, 0); }
      of[i] = id; K[id]++; P[id * 3] += x; P[id * 3 + 1] += y; P[id * 3 + 2] += z; const ao = A.color.array[i * 3] / 255; for (let j = 0; j < 3; j++) C[id * 3 + j] += (px.d[t + j] / 255) ** 2.2 * ao;
    }
    for (let i = 0; i < K.length; i++) for (let j = 0; j < 3; j++) { P[i * 3 + j] /= K[i]; C[i * 3 + j] /= K[i]; }
    const ix = [], seen = new Set(); for (let i = 0; i < o.i; i += 3) { const [a, b, c] = [0, 1, 2].map(j => g.index.array[i + j]); if (clear[a] + clear[b] + clear[c] > 1) continue; const x = of[a], y = of[b], z = of[c]; if (x === y || y === z || x === z) continue; const k = [x, y, z].sort((s, t) => s - t).join(); if (seen.has(k)) continue; seen.add(k); ix.push(x, y, z); }
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); r.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); r.setIndex(ix); r.computeVertexNormals(); r.userData.tris = ix.length / 3; return r;
  }
  // 手のひら。肌の透け感と光は、画像に焼き込み済み
  function hand(kind) {
    const o = info[kind === 'pinch' ? 'pinch_w' : 'hand_' + kind], m = new T.Mesh(geometry(o), new T.MeshBasicMaterial({ map: tex[kind === 'pinch' ? 4 : kind === 'w' ? 2 : 3] }));
    m.userData.shoulder = o.shoulder; return m;
  }
  return { person, hand, bake, hip: info.person_w.joints[0][1] };
}
