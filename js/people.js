// 人物。体・服・髪は MakeHuman 由来の素材（CC0）。
import * as T from '../vendor/three.slim.js';
import { loadTexture } from './lake.js';

const BONES = ['hips', 'spine', 'chest', 'head', 'uaL', 'laL', 'haL', 'uaR', 'laR', 'haR', 'ulL', 'llL', 'ftL', 'ulR', 'llR', 'ftR'];
const PARENT = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14];

export async function loadPeople() {
  const zip = 'DecompressionStream' in self; // 対応する端末では、縮めた方を読む
  const [res, ...tex] = await Promise.all([fetch(new URL('../assets/people.bin' + (zip ? '.gz' : ''), import.meta.url)), ...['person_w', 'person_m', 'hand_w', 'hand_m'].map(f => loadTexture(f + '.webp'))]);
  if (!res.ok) throw new Error('people ' + res.status);
  const head = new Uint8Array(await res.clone().arrayBuffer(), 0, 2), packed = head[0] === 31 && head[1] === 139;
  const bin = await (packed ? new Response(res.body.pipeThrough(new DecompressionStream('gzip'))) : res).arrayBuffer(), len = new DataView(bin).getUint32(0, true), base = 4 + len;
  const info = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, len)));
  tex.forEach(t => { t.flipY = false; t.anisotropy = 4; });
  const view = (K, o, n) => new K(bin, base + o, n);
  function geometry(o) {
    const g = new T.BufferGeometry(), raw = view(Int16Array, o.p, o.n * 3), p = new Float32Array(o.n * 3);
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
      pose({ armL = .16, armR = .16, foreL = 0, foreR = 0, swingL = 0, swingR = 0, legL = 0, legR = 0, kneeL = 0, kneeR = 0, spread = 0, elbow = 0, lean = 0, tilt = 0, head = 0, nod = 0, turn = 0 }) {
        const up = a => Math.max(0, a - 1.35) * .22;
        B.uaL.rotation.set(swingL, 0, armL - rest); B.uaR.rotation.set(swingR, 0, rest - armR);
        B.laL.rotation.set(-Math.abs(foreL) * .3 - .12, 0, foreL); B.laR.rotation.set(-Math.abs(foreR) * .3 - .12, 0, -foreR);
        if (elbow) { // ひじを、体の前へ曲げる
          B.laL.quaternion.setFromAxisAngle(axis.set(Math.cos(rest), Math.sin(rest), 0), -elbow); B.laR.quaternion.setFromAxisAngle(axis.set(Math.cos(rest), -Math.sin(rest), 0), -elbow);
        }
        B.ulL.rotation.set(legL, 0, spread - .06); B.ulR.rotation.set(legR, 0, .06 - spread);
        B.llL.rotation.x = kneeL; B.llR.rotation.x = kneeR; B.ftL.rotation.x = -(legL + kneeL) * .5; B.ftR.rotation.x = -(legR + kneeR) * .5;
        B.hips.rotation.set(lean * .4, 0, tilt); B.spine.rotation.set(lean * .3, turn * .5, 0); B.chest.rotation.set(lean * .3, turn * .5, (up(armR) - up(armL)) * .3);
        B.head.rotation.set(nod - lean * .5, -turn * .5, head - tilt * .7);
      },
    };
  }
  // 手のひら。肌の透け感と光は、画像に焼き込み済み
  function hand(kind) {
    const o = info['hand_' + kind], m = new T.Mesh(geometry(o), new T.MeshBasicMaterial({ map: tex[kind === 'w' ? 2 : 3] }));
    m.userData.shoulder = o.shoulder; return m;
  }
  return { person, hand };
}
