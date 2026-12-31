// 塩湖・手・人物・カメラ。友だちは縮小せず、本当に奥へ歩く。
import * as T from '../vendor/three.slim.js';
import { createLake } from './lake.js';
import { loadPeople } from './people.js';
import { HAND_DIST, CAM_H, MATCH } from './illusion.js';

const FOV = 44, PITCH = -3.6 * Math.PI / 180;
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
const KINDS = ['m', 'w'];

export async function createWorld(canvas, light) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'default', stencil: true });
  const maxRatio = Math.min(devicePixelRatio || 1, light ? 1.5 : 2);
  let ratio = maxRatio;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, .08, 900);
  scene.matrixWorldAutoUpdate = false;
  const [lake, people] = await Promise.all([createLake(scene), loadPeople()]);
  await lake.setTime('day');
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
    o.root.rotation.y = -Math.PI / 2; o.root.position.set(s[0] + j[2], 0, s[2] - j[0]);
  }
  let friend, owner, hand;
  // 三脚に立てたカメラ（種明かしの時だけ見える）
  const tripod = new T.Group(), dark = new T.MeshLambertMaterial({ color: '#26262b' });
  const camBox = new T.Mesh(new T.BoxGeometry(.15, .1, .07), dark); camBox.position.y = CAM_H; tripod.add(camBox);
  const lens = new T.Mesh(new T.CylinderGeometry(.034, .036, .09, 18), dark); lens.rotation.x = Math.PI / 2; lens.position.set(0, CAM_H, -.07); tripod.add(lens);
  for (let i = 0; i < 3; i++) { const l = new T.Mesh(new T.CylinderGeometry(.013, .01, 1.5, 6), dark), a = i * 2.094 + .5; l.position.set(Math.sin(a) * .2, .72, Math.cos(a) * .2); l.rotation.set(-Math.cos(a) * .27, 0, Math.sin(a) * .27); tripod.add(l); }
  tripod.position.z = .1; scene.add(tripod);
  // 本当の距離を示す線
  const line = new T.Group(), lineMat = new T.MeshBasicMaterial({ color: '#e8402a' }), dashGeo = new T.PlaneGeometry(.1, .3);
  for (let i = 0; i < 60; i++) { const m = new T.Mesh(dashGeo, lineMat); m.rotation.x = -Math.PI / 2; m.position.set(0, .01, -.6 - i * .5); line.add(m); }
  scene.add(line);

  const st = { d: MATCH, x: 0, td: MATCH, tx: 0, pose: 0, walk: 0, lean: 0, t: 0, dip: 0, dipV: 0, wob: 0, mode: 'idle', orbit: 0, act: 0, look: 0, aspect: .5 };
  const v = new T.Vector3();
  let W = 1, H = 1;
  function size(w, h) { W = w; H = h; st.aspect = w / h; camera.aspect = w / h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); }
  function setLooks(f, o) {
    const a = KINDS[f % 2], b = KINDS[o % 2]; friend = folk[a].friend; owner = folk[b].owner; hand = hands[b];
    for (const k of KINDS) { folk[k].friend.show(k === a); folk[k].owner.show(k === b); hands[k].visible = k === b; }
  }
  setLooks(0, 1);
  const halfW = () => Math.tan(FOV * Math.PI / 360) * st.aspect;

  // 画面の上での動き（高さを1とする）を、地面の上の動きに直す。指と足が同じだけ動く
  function drag(dx, dy) {
    const u = 2 * Math.tan(FOV * Math.PI / 360);
    let foot = CAM_H / st.td, sx = st.tx / st.td;
    foot = Math.min(CAM_H / 3.1, Math.max(CAM_H / 30, foot + dy * u));
    const lim = halfW() * .92; sx = Math.max(-lim, Math.min(lim, sx + dx * u));
    st.td = CAM_H / foot; st.tx = sx * st.td;
  }
  function place(d, sx) { st.d = st.td = d; st.x = st.tx = sx * halfW() * d; st.lean = 0; }
  function bump() { st.dipV = -.075; st.wob = 1; }

  // 種明かしの視点。手の人と友だちが両方とも画面に入る、いちばん近い所を選ぶ
  let view = null;
  function findView() {
    const e = { a: st.aspect < .62 ? .82 : 1.05, x: (st.x + .7) / 2, z: -(st.d + .4) / 2, fov: 48, r: 3, y: 0 };
    const keep = [camera.position.clone(), camera.quaternion.clone()], ends = [[.95, -.4], [st.x + .5, -st.d], [st.x - .5, -st.d], [-.2, 0]];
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
    st.d = 1 / foot; st.x = sx * st.d;
    const sp = Math.hypot(st.d - od, st.x - ox) / Math.max(dt, .001);
    st.walk = lerp(st.walk, sp > .15 ? 1 : 0, 1 - Math.exp(-dt * 14));
    if (sp > .15) { const p = phase; phase += dt * Math.min(20, 7 + sp * 2); if (Math.floor(p / Math.PI) !== Math.floor(phase / Math.PI)) onStep?.(st.d); }
    st.lean = lerp(st.lean, Math.max(-.22, Math.min(.22, (st.d - od) / Math.max(dt, .001) * -.02)), k);
    // 手の沈み（ばね）
    st.dipV += (-st.dip * 260 - st.dipV * 15) * dt; st.dip += st.dipV * dt; st.wob *= Math.exp(-dt * 2.2);
    const f = friend, w = st.walk, s = Math.sin(phase), posing = st.mode === 'pose' ? 1 : 0;
    st.pose = lerp(st.pose, posing, 1 - Math.exp(-dt * 22));
    const q = st.pose, wob = Math.sin(t * 13) * (st.wob * .17 + (st.mode === 'balance' ? .13 : 0));
    // 手が沈む分だけ、友だちも画面の上で一緒に沈む
    f.root.position.set(st.x, st.dip * st.d / HAND_DIST + Math.abs(s) * .035 * w, -st.d);
    hand.position.y = hand.userData.y + st.dip;
    let jump = 0;
    const p = { armL: .16, armR: .16, swingL: s * .5 * w, swingR: -s * .5 * w, legL: -s * .42 * w, legR: s * .42 * w, kneeL: Math.max(0, s) * .7 * w, kneeR: Math.max(0, -s) * .7 * w, lean: st.lean, tilt: wob };
    const wide = Math.max(q, st.wob > .05 ? Math.min(1, st.wob * 2) : 0);
    p.armL = lerp(p.armL, 2.05 - wob * 2.2, wide); p.armR = lerp(p.armR, 2.05 + wob * 2.2, wide); p.foreL = p.foreR = wide * .12; p.spread = .17 * q;
    if (st.mode === 'idle') { p.head = Math.sin(t * 1.1) * .04; p.turn = Math.sin(t * .7) * .05; p.armL += Math.sin(t * 1.8) * .012; p.armR += Math.sin(t * 1.8) * .012; }
    if (st.mode === 'balance') { p.armL = 1.6 + Math.sin(t * 9) * .45; p.armR = 1.6 - Math.sin(t * 9) * .45; p.legL = -.8; p.kneeL = 1.2; }
    if (st.mode === 'wave') { const j = Math.max(0, Math.sin(t * 6)); jump = j * .28; p.armL = 2.7 + Math.sin(t * 12) * .25; p.armR = 2.7 - Math.sin(t * 12) * .25; p.kneeL = p.kneeR = (1 - j) * .35; p.legL = p.legR = -p.kneeL * .5; }
    if (st.mode === 'meh') { p.armR = 2.5; p.foreR = .3 + Math.sin(t * 7) * .35; p.head = .14; }
    f.root.position.y += jump; f.pose(p);
    f.root.rotation.y = Math.atan2(-st.x, st.d);
    owner.pose({ armL: 1.5, armR: .14, nod: .16, turn: lerp(.3, .1, ease(st.orbit)), spread: .04 });

    // カメラ：撮影中は固定。種明かしで横へ回り込む
    const o = ease(Math.min(1, st.orbit));
    camera.position.set(0, CAM_H, 0); camera.rotation.set(PITCH, 0, 0); camera.fov = FOV;
    if (o > 0) {
      const e = view || (view = findView()), a = o * e.a, r = lerp(.01, e.r, Math.sin(o * Math.PI / 2)), j = Math.min(1, o * 1.5);
      const cx = lerp(0, e.x, o), cz = lerp(0, e.z, o);
      camera.position.set(cx + Math.sin(a) * r, lerp(CAM_H, e.y, o), cz + Math.cos(a) * r);
      v.set(lerp(0, e.x, j), lerp(CAM_H + Math.tan(PITCH) * 20, .7, j), lerp(-20, e.z, j)); camera.lookAt(v);
      camera.fov = lerp(FOV, e.fov, o);
    } else view = null;
    camera.updateProjectionMatrix();
    tripod.visible = o > .25; line.visible = o > .45;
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
    out.getContext('2d').drawImage(canvas, (cw - w) / 2, (ch - h) * .5, w, h, 0, 0, out.width, out.height);
    ratio = old; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); render();
    return out;
  }
  function screen(x, y, z) { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
  // 重い端末では、描く細かさを自動で下げる
  let slow = 0, n = 0;
  function measure(ms) { if (ms > 100) return; slow += ms; if (++n < 45) return; const avg = slow / n; slow = n = 0; if (avg > 21 && ratio > .85) { ratio = Math.max(.85, ratio * .82); size(W, H); } }
  return { st, size, drag, place, bump, update, render, photo, screen, setLooks, measure, looks: KINDS.length, renderer, lake, scene, camera };
}
