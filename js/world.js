// 塩湖・手・小物・人物・カメラ。お題（illusion.js の SHOTS）ごとに置き換える。友だちは縮小せず、本当に奥へ歩く。
import * as T from '../vendor/three.slim.js';
import { createLake } from './lake.js';
import { loadPeople } from './people.js';
import { loadProps } from './props.js';
import { SHOTS, FRIEND, HAND_DIST, CAM_H, MATCH } from './illusion.js';

const FOV = 44, PITCH = -3.6 * Math.PI / 180;
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
const KINDS = ['m', 'w'];
const TOE = .075; // つま先を伸ばした時に、かかとが浮く高さ
// 2人で作る丸の、片側の姿勢。side は立つ側（左-1、右1）、q は伸ばし具合
const ARCH = (side, q, t) => { const up = q * 2.02, out = .16 + q * .6, k = Math.sin(t * 1.6) * .01; return { z: side * (.30 * q + k), armL: side < 0 ? up : out, armR: side < 0 ? out : up, foreL: side < 0 ? q * .35 : 0, foreR: side < 0 ? 0 : q * .35, spread: .10 * q, head: side * -.12 * q }; };
// お題ごとの、写真に写る姿勢
const POSE = {
  pinch(p, q, t) { Object.assign(p, { armL: .45 + Math.sin(t * 9) * .12, armR: .45 - Math.sin(t * 9) * .12, foreL: .2, foreR: .2, legL: -.35 + Math.sin(t * 11) * .3, legR: -.1 - Math.sin(t * 11) * .3, kneeL: .7, kneeR: .5, spread: .08, tilt: Math.sin(t * 5) * .05 }); },
  pan(p, q, t, f) { const j = Math.abs(Math.sin(t * 5.2)); f.root.position.y += j * .5 * q; Object.assign(p, { armL: 1.9 + j * .5, armR: 1.9 + j * .5, legL: -.5 * j, legR: .2, kneeL: 1.1 * j, kneeR: .9 * j, spread: .3 * q, tilt: Math.sin(t * 2.6) * .18 }); },
  bottle(p, q, t) { Object.assign(p, { armL: 2.2, armR: 2.2, foreL: -.35, foreR: -.35, swingL: -.5, swingR: -.5, spread: .08, tilt: 0, head: Math.sin(t * 2) * .1 }); },
  dino(p, q, t) { const s = Math.sin(t * 15) * .1; Object.assign(p, { armL: 2.5 + s, armR: 2.5 - s, foreL: .35, foreR: .35, spread: .16, kneeL: .25, kneeR: .25, legL: -.15, legR: -.15, tilt: -.16, lean: -.12 }); },
  shoe(p, q, t) { const s = Math.sin(t * 2) * .03; Object.assign(p, { armL: 2.85 + s, armR: 2.85 - s, foreL: -.2, foreR: -.2, kneeL: .55, kneeR: .55, legL: -.35, legR: -.35, spread: .2, tilt: 0, nod: -.3 }); },
  ring(p, q, t, f) { const a = ARCH(1, q, t); f.root.rotation.z = a.z; Object.assign(p, a); },
};

export async function createWorld(canvas, light) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'default', stencil: true });
  const maxRatio = Math.min(devicePixelRatio || 1, light ? 1.5 : 2);
  let ratio = maxRatio;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, .08, 900);
  scene.matrixWorldAutoUpdate = false;
  const [lake, people, props] = await Promise.all([createLake(scene), loadPeople(true), loadProps()]);
  await Promise.all([lake.setTime('day'), lake.preload('sunset')]);
  const folk = {}, hands = {};
  for (const k of KINDS) folk[k] = { friend: people.person(k, scene, lake), owner: people.person(k, scene, lake) };
  // 手。手前に差し出した、もう一人の旅仲間の手。足が乗って見える輪郭の高さに、ぴたりと置く
  for (const k of KINDS) {
    const h = hands[k] = people.hand(k), p = h.geometry.attributes.position.array, target = CAM_H / MATCH - .0012; scene.add(h);
    let lo = -.08, hi = .08;
    for (let n = 0; n < 24; n++) {
      const y = (lo + hi) / 2; let top = 9;
      for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i]) < .014) top = Math.min(top, (CAM_H - y - p[i + 1]) / -p[i + 2]);
      if (top > target) lo = y; else hi = y;
    }
    h.userData.y = lo;
    const o = folk[k].owner, s = h.userData.shoulder, j = o.joints[4]; o.hideLeftArm(true);
    h.userData.stand = [s[0] + j[2], 0, s[2] - j[0]];
  }
  // 「指でつまむ」手。指の先が、友だちの頭のてっぺんに来る高さへ持ち上げる
  const shotOf = id => SHOTS.find(s => s.id === id), pinch = people.hand('pinch'); scene.add(pinch);
  { const s = shotOf('pinch'), q = pinch.geometry.attributes.position.array; let low = 9; for (let i = 1; i < q.length; i += 3) if (q[i - 1] < .16) low = Math.min(low, q[i]); // 袖は除いて、指の先を探す
    let x = 0, z = 0, n = 0; for (let i = 0; i < q.length; i += 3) if (q[i] < .16 && q[i + 1] < low + .012) { x += q[i]; z += q[i + 2]; n++; } x /= n; z /= n;
    pinch.userData.y = s.h - (s.h - FRIEND + .13) / s.d * -z - low; pinch.userData.x = -x; const u = pinch.userData.shoulder, j = folk.w.owner.joints[4]; pinch.userData.stand = [u[0] - x + j[2], u[1] + pinch.userData.y - j[1], u[2] - j[0]]; }
  // 小物。near のグループが、撮る時に揺れる
  const sets = {}, add = (id, m, x, y, z, k = 1) => { m.position.set(x, y, z); m.scale.multiplyScalar(k); (sets[id] ||= []).push(m); scene.add(m); return m; }, shade = (id, m) => { const s = new T.Mesh(m.geometry, lake.shadowMat); s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false; m.updateMatrixWorld(true); s.matrixWorld.multiplyMatrices(lake.flatten, m.matrixWorld); s.frustumCulled = false; s.renderOrder = -5; (sets[id] ||= []).push(s); scene.add(s); };
  { const s = shotOf('pan'), rim = s.h - ((s.h - s.y) / s.near + .012) * (s.near + .127), m = add('pan', props.pan(), s.x, rim - .038, -s.near); m.userData.y = rim - .038; }
  const blockMat = new T.MeshLambertMaterial({ vertexColors: true }); blockMat.color.setScalar(1.5);
  for (const id of ['bottle', 'dino']) { const s = shotOf(id), m = props.block(); m.scale.set(id === 'bottle' ? .21 : .50, .25, .24); m.material = blockMat; add(id, m, id === 'dino' ? .03 : 0, 0, -s.near - .02); shade(id, m); }
  { const s = shotOf('bottle'), b = add('bottle', props.bottle(), 0, .25, -s.near); b.traverse(o => { o.renderOrder = 5; }); }
  { const s = shotOf('dino'), m = props.dino(); m.rotation.y = -.42; add('dino', m, .062, .25, -s.near, s.tiny * 1.32); shade('dino', m); }
  { const m = props.block(); m.scale.set(.5, 1, .5); add('pinch', m, 0, 0, 0); m.userData.step = true; }
  let friend, owner, hand;
  // 三脚に立てたカメラ（種明かしの時だけ見える）
  const tripod = new T.Group(), dark = new T.MeshLambertMaterial({ color: '#26262b' });
  const camBox = new T.Mesh(new T.BoxGeometry(.15, .1, .07), dark); camBox.position.y = CAM_H; tripod.add(camBox);
  const lens = new T.Mesh(new T.CylinderGeometry(.034, .036, .09, 18), dark); lens.rotation.x = Math.PI / 2; lens.position.set(0, CAM_H, -.07); tripod.add(lens);
  for (let i = 0; i < 3; i++) { const l = new T.Mesh(new T.CylinderGeometry(.013, .01, 1.5, 6), dark), a = i * 2.094 + .5; l.position.set(Math.sin(a) * .2, .72, Math.cos(a) * .2); l.rotation.set(-Math.cos(a) * .27, 0, Math.sin(a) * .27); tripod.add(l); }
  tripod.position.z = .1; scene.add(tripod); const camY = h => { tripod.scale.y = h / CAM_H; camBox.scale.y = lens.scale.z = CAM_H / h; };
  // 本当の距離を示す線
  const line = new T.Group(), lineMat = new T.MeshBasicMaterial({ color: '#e8402a' }), dashGeo = new T.PlaneGeometry(.1, .3);
  for (let i = 0; i < 60; i++) { const m = new T.Mesh(dashGeo, lineMat); m.rotation.x = -Math.PI / 2; m.position.set(0, .01, -.6 - i * .5); line.add(m); }
  scene.add(line);

  const st = { d: MATCH, x: 0, td: MATCH, tx: 0, pose: 0, walk: 0, lean: 0, t: 0, dip: 0, dipV: 0, wob: 0, mode: 'idle', orbit: 0, shot: SHOTS[0], h: CAM_H, th: CAM_H, up: 0, rip: 0, act: 0, look: 0, aspect: .5 };
  const v = new T.Vector3();
  let W = 1, H = 1;
  function size(w, h) { W = w; H = h; st.aspect = w / h; camera.aspect = w / h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); }
  function setLooks(f, o) {
    const a = KINDS[f % 2], b = KINDS[o % 2]; friend = folk[a].friend; owner = folk[b].owner; hand = hands[b];
    const s = st.shot, id = s.id, grip = id === 'palm' || id === 'pan', own = grip || id === 'pinch' || id === 'shoe' || id === 'ring';
    for (const k of KINDS) { folk[k].friend.show(k === a); folk[k].owner.show(own && k === b); hands[k].visible = grip && k === b; folk[k].owner.hideLeftArm(grip || id === 'pinch'); }
    pinch.visible = id === 'pinch'; if (id === 'pinch') hand = pinch; else if (!grip) hand = null;
    for (const k in sets) for (const m of sets[k]) m.visible = k === id;
    const r = owner.root; r.rotation.set(0, -Math.PI / 2, 0);
    if (hand) { hand.position.x = hand.userData.x || 0; hand.position.z = 0; r.position.set(...hand.userData.stand); }
    if (id === 'pan') { hand.position.set(.245, 0, -.30); r.position.x += .245; r.position.z -= .30; } // 取っ手を持つ
    if (id === 'pinch') { const m = sets.pinch[0]; m.scale.y = Math.max(.02, r.position.y); m.position.set(r.position.x, 0, r.position.z); }
    if (id === 'shoe') { owner.pose(stomp()); r.position.set(0, 0, 0); r.updateMatrixWorld(true); v.setFromMatrixPosition(owner.B.ftR.matrixWorld); r.position.set(s.x + .075 - v.x, 0, -s.near - v.z); }
    if (id === 'ring') { r.rotation.set(0, 0, 0); r.position.set(-s.x, 0, -s.d); }
  }
  const stomp = () => ({ legR: -1.565 + Math.sin(st.t * 2.2) * .012, kneeR: .70, armL: .5, armR: .5, foreL: .3, foreR: .3, lean: -.06, nod: .3, toe: 0 });
  // お題を替える。k は友だち役と、手を出す役
  function setShot(i, f, o) { const s = st.shot = SHOTS[i]; lake.setWet(s.wet ? 1 : 0); lake.fade(...(s.id === 'ring' ? ['day', 'sunset', .5] : ['day', 'sunset', 0])); lake.setWet(s.wet ? 1 : 0); st.h = st.th = s.h; st.up = st.rip = 0; camera.rotation.set(0, 0, 0); setLooks(f, o); }
  setShot(0, 0, 1);
  const halfW = () => Math.tan(FOV * Math.PI / 360) * st.aspect;

  // 画面の上での動き（高さを1とする）を、地面の上の動きに直す。指と足が同じだけ動く
  function drag(dx, dy) {
    const u = 2 * Math.tan(FOV * Math.PI / 360);
    const s = st.shot; let foot = CAM_H / st.td, sx = st.tx / st.td;
    foot = Math.min(CAM_H / (s.d * .3), Math.max(CAM_H / (s.d * 3), foot + dy * u));
    const lim = halfW() * .92; sx = Math.max(-lim, Math.min(lim, sx + dx * u));
    st.td = CAM_H / foot; st.tx = sx * st.td;
  }
  // カメラの高さ。指を下へ動かすと、しゃがむ
  function crouch(dy) { const s = st.shot; st.th = Math.max(s.h * .4, Math.min(s.h * 2.4, st.th * Math.exp(-dy * 2.4))); }
  // 画面のその場所が、友だちに触れているか（小さくても触れるよう、広めに取る）
  function touches(x, y) { const [a, b] = screen(st.x, 0, -st.d), [, c] = screen(st.x, 1.75, -st.d), m = H * .075; return Math.abs(x - a) < (b - c) * .3 + m && y > c - m && y < b + m; }
  function place(d, sx) { st.d = st.td = d; st.x = st.tx = sx * halfW() * d; st.lean = 0; }
  function setHeight(h) { st.h = st.th = h; }
  function bump() { st.dipV = -.075; st.wob = 1; }

  // 種明かしの視点。手の人と友だちが両方とも画面に入る、いちばん近い所を選ぶ
  let view = null;
  function findView() {
    const e = { a: st.aspect < .62 ? .82 : 1.05, x: (st.x + .7) / 2, z: -(st.d + .4) / 2, fov: 48, r: 3, y: 0 };
    const own = st.shot; if (own.id === 'ring') { e.a = .95; e.x = 0; e.z = -own.d; } if (own.id === 'toes') { e.x = st.x; e.z = -st.d; e.a = .5; }
    const keep = [camera.position.clone(), camera.quaternion.clone()], ends = own.wet ? [[1.6, -st.d], [-1.6, -st.d]] : [[own.cam && own.id !== 'shoe' ? .4 : .95, -.4], [st.x + .5, -st.d], [st.x - .5, -st.d], [-.2, 0]];
    camera.fov = e.fov; camera.updateProjectionMatrix();
    for (; e.r < 60; e.r += .4) {
      e.y = 1 + e.r * .3; camera.position.set(e.x + Math.sin(e.a) * e.r, e.y, e.z + Math.cos(e.a) * e.r); camera.lookAt(e.x, .7, e.z); camera.updateMatrixWorld();
      if (ends.every(([x, z]) => { v.set(x, .8, z).applyMatrix4(camera.matrixWorldInverse); if (v.z > -1) return false; v.applyMatrix4(camera.projectionMatrix); return Math.abs(v.x) < .94 && Math.abs(v.y) < .7; })) break;
    }
    camera.position.copy(keep[0]); camera.quaternion.copy(keep[1]);
    return e;
  }

  let phase = 0;
  function update(dt, onStep) {
    st.t += dt; const t = st.t, k = 1 - Math.exp(-dt * 16);
    const od = st.d, ox = st.x;
    // 奥ほど1歩で進む量が大きく見えるので、見かけの角度でならす
    const foot = lerp(1 / st.d, 1 / st.td, k), sx = lerp(st.x / st.d, st.tx / st.td, k);
    st.d = 1 / foot; st.x = sx * st.d; st.h = lerp(st.h, st.th, k); const S = st.shot, id = S.id;
    const sp = Math.hypot(st.d - od, st.x - ox) / Math.max(dt, .001);
    st.rip = S.wet ? Math.max(sp > .15 ? 1 : 0, st.rip * Math.exp(-dt * 2.6)) : 0; lake.uniforms.rip.value = st.rip; // 歩くと波紋が立ち、鏡が乱れる
    st.walk = lerp(st.walk, sp > .15 ? 1 : 0, 1 - Math.exp(-dt * 14));
    if (sp > .15) { const p = phase; phase += dt * Math.min(20, 7 + sp * 2); if (Math.floor(p / Math.PI) !== Math.floor(phase / Math.PI)) onStep?.(st.d); }
    st.lean = lerp(st.lean, Math.max(-.22, Math.min(.22, (st.d - od) / Math.max(dt, .001) * -.02)), k);
    // 手の沈み（ばね）
    st.dipV += (-st.dip * 260 - st.dipV * 15) * dt; st.dip += st.dipV * dt; st.wob *= Math.exp(-dt * 2.2);
    const f = friend, w = st.walk, s = Math.sin(phase), posing = st.mode === 'pose' ? 1 : 0;
    st.pose = lerp(st.pose, posing, 1 - Math.exp(-dt * 22));
    const q = st.pose, wob = Math.sin(t * 13) * (st.wob * .17 + (st.mode === 'balance' ? .13 : 0));
    // 手が沈む分だけ、友だちも画面の上で一緒に沈む
    f.root.position.set(st.x, (hand ? st.dip : 0) * st.d / (S.near || 1) + Math.abs(s) * .035 * w, -st.d);
    if (hand) hand.position.y = hand.userData.y + st.dip + (id === 'pan' ? -.053 : 0); if (id === 'pan') { const m = sets.pan[0]; m.position.y = m.userData.y + st.dip; m.rotation.x = -st.dip * 2; }
    let jump = 0;
    const p = { armL: .16, armR: .16, swingL: s * .5 * w, swingR: -s * .5 * w, legL: -s * .42 * w, legR: s * .42 * w, kneeL: Math.max(0, s) * .7 * w, kneeR: Math.max(0, -s) * .7 * w, lean: st.lean, tilt: wob };
    const wide = Math.max(q, st.wob > .05 ? Math.min(1, st.wob * 2) : 0);
    p.armL = lerp(p.armL, 2.05 - wob * 2.2, wide); p.armR = lerp(p.armR, 2.05 + wob * 2.2, wide); p.foreL = p.foreR = wide * .12; p.spread = .17 * q;
    if (st.mode === 'idle') { p.head = Math.sin(t * 1.1) * .04; p.turn = Math.sin(t * .7) * .05; p.armL += Math.sin(t * 1.8) * .012; p.armR += Math.sin(t * 1.8) * .012; }
    f.root.rotation.z = 0; if (q > .01 || st.mode === 'balance') POSE[id]?.(p, q, t, f);
    if (st.mode === 'balance' && !POSE[id]) { p.armL = 1.6 + Math.sin(t * 9) * .45; p.armR = 1.6 - Math.sin(t * 9) * .45; p.legL = -.8; p.kneeL = 1.2; }
    if (st.mode === 'wave') { const j = Math.max(0, Math.sin(t * 6)); jump = j * .28; p.armL = 2.7 + Math.sin(t * 12) * .25; p.armR = 2.7 - Math.sin(t * 12) * .25; p.kneeL = p.kneeR = (1 - j) * .35; p.legL = p.legR = -p.kneeL * .5; }
    if (st.mode === 'meh') { p.armR = 2.5; p.foreR = .3 + Math.sin(t * 7) * .35; p.head = .14; }
    if (id === 'toes' && st.mode !== 'wave' && st.mode !== 'meh') { // つま先を伸ばして、跳び続ける。水に触れるのは一瞬だけ
      if (!st.still) st.hop = (st.hop || 0) + dt; const c = (st.hop || 0) % 1.5 / 1.5; st.up = 2.3 * c * (1 - c); jump = st.up + TOE;
      Object.assign(p, { armL: 2.75, armR: 2.75, foreL: -.1, foreR: -.1, legL: .02, legR: .02, kneeL: 0, kneeR: 0, spread: -.02, toe: 1.05, tilt: 0, lean: -.05, turn: 0 }); }
    f.root.position.y += jump; f.pose(p);
    f.root.rotation.y = S.wet ? 0 : Math.atan2(-st.x, st.d);
    if (S.wet) { const m = 1 - Math.min(1, st.rip) * .6; f.mirror.material.opacity = .8 * m; }
    if (id === 'shoe') owner.pose(stomp());
    else if (id === 'ring') { const a = { ...ARCH(-1, .5 + .5 * q, t) }; owner.root.rotation.z = a.z; owner.pose(a); }
    else if (hand) owner.pose({ armL: 1.5, armR: .14, nod: .16, turn: lerp(.3, .1, ease(st.orbit)), spread: .04 });

    // カメラ：撮影中は固定。種明かしで横へ回り込む
    const o = ease(Math.min(1, st.orbit));
    camera.position.set(0, st.h, 0); camera.rotation.set(PITCH, 0, 0); camera.fov = FOV;
    if (o > 0) {
      const e = view || (view = findView()), a = o * e.a, r = lerp(.01, e.r, Math.sin(o * Math.PI / 2)), j = Math.min(1, o * 1.5);
      const cx = lerp(0, e.x, o), cz = lerp(0, e.z, o);
      camera.position.set(cx + Math.sin(a) * r, lerp(st.h, e.y, o), cz + Math.cos(a) * r);
      v.set(lerp(0, e.x, j), lerp(st.h + Math.tan(PITCH) * 20, .7, j), lerp(-20, e.z, j)); camera.lookAt(v);
      camera.fov = lerp(FOV, e.fov, o);
    } else view = null;
    camera.updateProjectionMatrix();
    tripod.visible = o > .25; camY(st.h); line.visible = o > .45 && !S.wet;
    if (line.visible) { const n = (st.d - .5) / .5 * Math.min(1, (o - .45) / .5); line.children.forEach((m, i) => { m.visible = i < n - .5; }); line.rotation.y = Math.atan2(-st.x, st.d); }
  }
  function render() {
    lake.update(camera, st.t); scene.updateMatrixWorld(true);
    renderer.render(scene, camera);
  }
  // 写真。画面より細かく描き直して、3対4に切り取る。文字は入れない
  function photo() {
    const old = ratio, r = Math.max(1, Math.min(3, 1080 / W)); renderer.setPixelRatio(r); renderer.setSize(W, H, false); render();
    const cw = canvas.width, ch = canvas.height; let w = cw, h = w * 4 / 3; if (h > ch) { h = ch; w = h * 3 / 4; }
    const out = document.createElement('canvas'); out.width = Math.round(w); out.height = Math.round(h);
    out.getContext('2d').drawImage(canvas, (cw - w) / 2, (ch - h) * (st.shot.focus ?? 50) / 100, w, h, 0, 0, out.width, out.height);
    ratio = old; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); render();
    return out;
  }
  function screen(x, y, z) { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
  // 重い端末では、描く細かさを自動で下げる
  let slow = 0, n = 0;
  function measure(ms) { if (ms > 100) return; slow += ms; if (++n < 45) return; const avg = slow / n; slow = n = 0; if (avg > 21 && ratio > .85) { ratio = Math.max(.85, ratio * .82); size(W, H); } }
  return { st, size, drag, place, crouch, touches, setHeight, setShot, bump, update, render, photo, screen, setLooks, measure, looks: KINDS.length, renderer, lake, scene, camera };
}
