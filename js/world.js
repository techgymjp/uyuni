// 塩湖・手・人物・カメラ。友だちは縮小せず、本当に奥へ歩く。
import * as T from '../vendor/three.slim.js';
import { FRIEND, HAND_DIST, CAM_H, MATCH, PALM_Y } from './illusion.js';

const FOV = 44, PITCH = -3.6 * Math.PI / 180;
const SUN = new T.Vector3(-.42, 1, .3).normalize();
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;

// 番号: 0肌 1上着 2ズボン 3靴 4帽子 5差し色 6髪 7手のひら
const LOOKS = [
  ['#b9744a', '#f0502c', '#7c2f4a', '#5a2a1c', '#f7b21b', '#fff0d0', '#2a1714', '#dda07c'],
  ['#e3a27a', '#f7b21b', '#a8402c', '#4a2430', '#e23b5a', '#fff3dc', '#4a2618', '#f3c0a0'],
  ['#8a5233', '#e23b5a', '#8a4a22', '#4a2418', '#f58a1f', '#ffe9c0', '#1c1210', '#c78f70'],
];

export async function createWorld(canvas, light) {
  const res = await fetch(new URL('../assets/models.bin', import.meta.url));
  if (!res.ok) throw new Error('models ' + res.status);
  const bin = await res.arrayBuffer();
  const jl = new DataView(bin).getUint32(0, true), base = 4 + jl;
  const info = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, jl)));

  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'default', stencil: false });
  const maxRatio = Math.min(devicePixelRatio || 1, light ? 1.5 : 2);
  let ratio = maxRatio;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, .08, 900);
  scene.matrixWorldAutoUpdate = false;
  scene.add(new T.HemisphereLight('#dcebff', '#fff6ea', 2.1));
  const sun = new T.DirectionalLight('#fff4e0', 1.9); sun.position.copy(SUN); scene.add(sun);

  // --- 空
  const sky = document.createElement('canvas'); sky.width = 1024; sky.height = 256;
  const g = sky.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#0a3f9e'); gr.addColorStop(.45, '#1668cf'); gr.addColorStop(.8, '#4fa3ea'); gr.addColorStop(1, '#c4e6fb');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 26; c++) { // 薄い雲のすじ
    const cx = rnd() * 1024, cy = 95 + rnd() * 125, w = 25 + rnd() * 60;
    for (let i = 0; i < 16; i++) {
      const x = cx + (rnd() - .5) * w * 2, y = cy + (rnd() - .5) * 5, r = 6 + rnd() * 16;
      for (const o of [-1024, 0, 1024]) {
        g.save(); g.translate(x + o, y); g.scale(1, .22);
        const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
      }
    }
  }
  const skyTex = new T.CanvasTexture(sky); skyTex.colorSpace = T.SRGBColorSpace;
  const dome = new T.Mesh(new T.SphereGeometry(700, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, depthWrite: false }));
  dome.renderOrder = -3; dome.position.y = -2; scene.add(dome);

  // --- 地面。ひび割れは足元の近くだけ。奥は真っ白で、距離が分からない
  const N = 512, cr = document.createElement('canvas'); cr.width = cr.height = N;
  const c = cr.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, N, N);
  const G = 4, pts = [];
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) pts.push([(i + .5 + (j % 2) * .5 + (rnd() - .5) * .35) * N / G, (j + .5 + (rnd() - .5) * .35) * N / G]);
  const img = c.getImageData(0, 0, N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 1e9, b = 1e9; const wx = x + 5 * Math.sin(y * Math.PI / 32), wy = y + 5 * Math.sin(x * Math.PI / 32);
    for (const p of pts) {
      let dx = Math.abs(wx - p[0]) % N, dy = Math.abs(wy - p[1]) % N; dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy);
      const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    const v = Math.max(0, 1 - (b - a) / 9); img.data[(y * N + x) * 4] = 255 * v;
  }
  c.putImageData(img, 0, 0);
  const crack = new T.CanvasTexture(cr); crack.wrapS = crack.wrapT = T.RepeatWrapping; crack.anisotropy = 4;
  const ground = new T.Mesh(new T.CircleGeometry(690, 48), new T.ShaderMaterial({
    depthWrite: false, uniforms: { t: { value: crack } },
    vertexShader: 'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D t;varying vec2 p;void main(){float d=length(p);
      vec3 c=mix(vec3(.93,.955,.985),vec3(.985,.99,1.),smoothstep(2.,9.,d));
      float n=1.-smoothstep(2.6,5.6,d);
      if(n>0.){float k=texture2D(t,p*.42).r;c=mix(c,vec3(.72,.80,.90),k*n*.75);}
      c=mix(c,vec3(.88,.95,1.),smoothstep(150.,650.,d));gl_FragColor=vec4(c,1.);}`,
  }));
  ground.rotation.x = -Math.PI / 2; ground.renderOrder = -2; scene.add(ground);

  // --- 形の読み込み
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const shadowMat = new T.MeshBasicMaterial({ color: '#8fa9cb', side: T.DoubleSide, depthTest: false, depthWrite: false });
  const shadows = [], tables = LOOKS.map(l => l.map(h => new T.Color(h)));
  const flatten = new T.Matrix4().set(1, -SUN.x / SUN.y, 0, 0, 0, 0, 0, .002, 0, -SUN.z / SUN.y, 1, 0, 0, 0, 0, 1);
  const cast = m => { // 影は、本当の位置の地面に落とす
    const s = new T.Mesh(m.geometry, shadowMat);
    s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false; s.frustumCulled = false; s.renderOrder = -1;
    s.userData.of = m; shadows.push(s); scene.add(s);
  };
  const geos = {};
  function part(name, look) {
    const o = info[name], key = name + look;
    if (!geos[key]) {
      const ge = new T.BufferGeometry(), col = new Uint8Array(o.n * 3), reg = new Uint8Array(bin, base + o.r, o.n), tmp = new T.Color();
      for (let i = 0; i < o.n; i++) { tmp.copy(tables[look][reg[i]]); col[i * 3] = tmp.r * 255; col[i * 3 + 1] = tmp.g * 255; col[i * 3 + 2] = tmp.b * 255; }
      const raw = new Int16Array(bin, base + o.p, o.n * 3), pos = new Float32Array(o.n * 3);
      for (let i = 0; i < pos.length; i++) pos[i] = raw[i] * o.s;
      ge.setAttribute('position', new T.BufferAttribute(pos, 3));
      ge.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin, base + o.nr, o.n * 3), 3, true));
      ge.setAttribute('color', new T.BufferAttribute(col, 3, true));
      ge.setIndex(new T.BufferAttribute(new Uint16Array(bin, base + o.ix, o.i), 1));
      geos[key] = ge;
    }
    return geos[key];
  }
  const eyeGeo = new T.SphereGeometry(.017, 10, 8), eyeMat = new T.MeshBasicMaterial({ color: '#1d1210' });
  const smileGeo = new T.SphereGeometry(.017, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const blushMat = new T.MeshBasicMaterial({ color: '#e8694e' }), mouthMat = new T.MeshBasicMaterial({ color: '#7a1f22' });
  function person(skipArm) {
    const root = new T.Group(), body = new T.Group(), P = {}; root.add(body);
    const put = (n, x, y, z = 0) => { const m = new T.Mesh(part(n, 0), mat); m.position.set(x, y, z); body.add(m); P[n] = m; cast(m); };
    put('torso', 0, 0); put('head', 0, 1.3 - .02); put('legL', .095, .8); put('legR', -.095, .8);
    if (!skipArm) put('armL', .2, 1.205); put('armR', -.2, 1.205);
    for (const s of [-1, 1]) {
      const e = new T.Mesh(eyeGeo, eyeMat); e.position.set(s * .052, .17, .123); e.scale.set(1, 1.35, .7); P.head.add(e);
      const b = new T.Mesh(eyeGeo, blushMat); b.position.set(s * .088, .118, .101); b.scale.set(1.2, .7, .4); b.rotation.y = s * .65; P.head.add(b);
    }
    const mouth = new T.Mesh(smileGeo, mouthMat); mouth.position.set(0, .098, .116); mouth.scale.set(2, 1.5, .6); P.head.add(mouth);
    P.mouth = mouth;
    const scale = FRIEND / 1.7; root.scale.setScalar(scale); scene.add(root);
    return { root, body, P, look(i) { for (const n of ['torso', 'head', 'legL', 'legR', 'armL', 'armR']) if (P[n]) P[n].geometry = part(n, i); shadows.forEach(s => { s.geometry = s.userData.of.geometry; }); } };
  }
  const friend = person(false), owner = person(true);

  // --- 手。手前に差し出した、もう一人の旅仲間の手
  const hand = new T.Mesh(part('hand', 1), mat); scene.add(hand); cast(hand);
  {  // 足が乗って見える輪郭の高さに、手をぴたりと置く
    const p = hand.geometry.attributes.position.array, target = CAM_H / MATCH - .0012; let lo = -.05, hi = .05;
    for (let k = 0; k < 24; k++) {
      const y = (lo + hi) / 2; let top = 9;
      for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i] - .002) < .012) top = Math.min(top, (CAM_H - (PALM_Y + y + p[i + 1])) / (HAND_DIST - p[i + 2]));
      if (top > target) lo = y; else hi = y;
    }
    hand.userData.y = PALM_Y + lo;
  }
  hand.position.set(0, hand.userData.y, -HAND_DIST);
  owner.root.position.set(.66, .13, -HAND_DIST + .24); owner.root.rotation.y = -Math.PI / 2;
  owner.P.armR.rotation.z = -.12;
  const upper = new T.Mesh(new T.CylinderGeometry(.05, .064, 1, 14), new T.MeshLambertMaterial({ color: LOOKS[1][1] })); scene.add(upper); cast(upper);
  { const a = new T.Vector3(.30, hand.userData.y - .027, -HAND_DIST + .05), b = new T.Vector3(.65, 1.335, -HAND_DIST + .05), d = b.clone().sub(a);
    upper.position.copy(a).add(b).multiplyScalar(.5); upper.scale.y = d.length() * 1.08; upper.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d.normalize()); }
  // 三脚に立てたカメラ（種明かしの時だけ見える）
  const tripod = new T.Group(), dark = new T.MeshLambertMaterial({ color: '#43303a' });
  const camBox = new T.Mesh(new T.BoxGeometry(.2, .14, .1), dark); camBox.position.y = CAM_H; tripod.add(camBox);
  const lens = new T.Mesh(new T.CylinderGeometry(.045, .05, .1, 14), dark); lens.rotation.x = Math.PI / 2; lens.position.set(0, CAM_H, -.08); tripod.add(lens);
  for (let i = 0; i < 3; i++) { const l = new T.Mesh(new T.CylinderGeometry(.016, .02, 1.5, 6), dark), a = i * 2.094 + .5; l.position.set(Math.sin(a) * .2, .72, Math.cos(a) * .2); l.rotation.set(-Math.cos(a) * .27, 0, Math.sin(a) * .27); tripod.add(l); }
  tripod.children.forEach(cast); tripod.position.z = .1; scene.add(tripod);
  // 本当の距離を示す線
  const line = new T.Group(), lineMat = new T.MeshBasicMaterial({ color: '#e8402a' }), dashGeo = new T.PlaneGeometry(.1, .3);
  for (let i = 0; i < 60; i++) { const m = new T.Mesh(dashGeo, lineMat); m.rotation.x = -Math.PI / 2; m.position.set(0, .01, -.6 - i * .5); line.add(m); }
  scene.add(line);

  const st = { d: MATCH, x: 0, td: MATCH, tx: 0, pose: 0, walk: 0, lean: 0, t: 0, dip: 0, dipV: 0, wob: 0, mode: 'idle', orbit: 0, act: 0, look: 0, aspect: .5 };
  const v = new T.Vector3();
  let W = 1, H = 1;
  function size(w, h) { W = w; H = h; st.aspect = w / h; camera.aspect = w / h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); }
  function setLooks(f, o) {
    friend.look(f); owner.look(o); hand.geometry = part('hand', o); upper.material.color.set(LOOKS[o][1]);
    shadows.forEach(s => { s.geometry = s.userData.of.geometry; });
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
    const f = friend, P = f.P, w = st.walk, s = Math.sin(phase), posing = st.mode === 'pose' ? 1 : 0;
    st.pose = lerp(st.pose, posing, 1 - Math.exp(-dt * 22));
    const q = st.pose, wob = Math.sin(t * 13) * (st.wob * .17 + (st.mode === 'balance' ? .13 : 0));
    // 手が沈む分だけ、友だちも画面の上で一緒に沈む
    f.root.position.set(st.x, st.dip * st.d / HAND_DIST + Math.abs(s) * .035 * w, -st.d);
    hand.position.y = hand.userData.y + st.dip;
    let armL = .14, armR = .14, al = 0, ar = 0, jump = 0, legL = 0, legR = 0, spread = 0, tilt = wob, turn = 0, head = 0;
    al = s * .55 * w; ar = -s * .55 * w; legL = -s * .5 * w; legR = s * .5 * w;
    const wide = Math.max(q, st.wob > .05 ? Math.min(1, st.wob * 2) : 0);
    armL = lerp(armL, 1.95 - wob * 2.2, wide); armR = lerp(armR, 1.95 + wob * 2.2, wide); spread = .2 * q;
    if (st.mode === 'idle') { head = Math.sin(t * 1.3) * .05; armL += Math.sin(t * 2) * .02; armR += Math.sin(t * 2) * .02; }
    if (st.mode === 'balance') { armL = 1.55 + Math.sin(t * 11) * .5; armR = 1.55 - Math.sin(t * 11) * .5; legL = -.95; }
    if (st.mode === 'wave') { const j = Math.max(0, Math.sin(t * 7)); jump = j * .34; armL = 2.6 + Math.sin(t * 14) * .35; armR = 2.6 - Math.sin(t * 14) * .35; spread = j * .35; }
    if (st.mode === 'meh') { armR = 2.45 + Math.sin(t * 7) * .3; armL = .12; tilt = .05; head = .22; }
    f.root.position.y += jump;
    f.body.rotation.set(st.lean, turn, tilt);
    P.armL.rotation.set(al, 0, armL); P.armR.rotation.set(ar, 0, -armR);
    P.legL.rotation.set(legL, 0, spread); P.legR.rotation.set(legR, 0, -spread);
    P.head.rotation.set(0, 0, head - tilt * .6); P.mouth.scale.y = lerp(1.5, 2.5, Math.max(q, st.mode === 'wave' ? 1 : 0));
    f.root.rotation.y = Math.atan2(-st.x, st.d);
    owner.P.head.rotation.y = lerp(.45, .1, ease(st.orbit)); owner.P.head.rotation.x = .12;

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
    scene.updateMatrixWorld(true);
    for (const s of shadows) { s.visible = s.userData.of.visible && (s.userData.of.parent !== tripod || tripod.visible); s.matrixWorld.multiplyMatrices(flatten, s.userData.of.matrixWorld); }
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
  return { st, size, drag, place, bump, update, render, photo, screen, setLooks, measure, looks: LOOKS.length, renderer };
}
