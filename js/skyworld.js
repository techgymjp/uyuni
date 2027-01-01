// 「空を歩く」の画面。水面を境に、上の世界と鏡の世界を同時に見せる。
import * as T from '../vendor/three.slim.js';
import { createLake } from './lake.js';
import { loadPeople } from './people.js';
import { BEAT_SEC, speedOf } from './skyrun.js';

const Z = -6.2, TAU = Math.PI * 2, ORDER = ['day', 'sunset', 'night'], STAGE = 64, FADE = 10; // 64拍（約30秒）ごとに時が移る
const ease = k => k * k * (3 - 2 * k), rand = s => { const v = Math.sin(s * 127.1) * 43758.5453; return v - Math.floor(v); };

// ---- 形
export function build() {
  const p = [], c = [], ix = [];
  return {
    v(x, y, z, r, g, b) { p.push(x, y, z); c.push(r, g, b); return p.length / 3 - 1; }, f(...a) { ix.push(...a); }, at: i => p[i], n: () => p.length / 3,
    done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(c), 3)); g.setIndex(ix); g.computeVertexNormals(); return g; },
  };
}
export function cactus(seed) { // ウユニの島に生える、背の高い柱サボテン
  const b = build(), R = 13;
  const col = (path, r) => {
    const g = []; const S = R * 4, n = path.length;
    path.forEach((q, i) => {
      const a = path[Math.max(0, i - 1)], d = path[Math.min(n - 1, i + 1)], dx = d[0] - a[0], dy = d[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dy / l, uy = -dx / l, k = i / (n - 1);
      const rr = r * Math.sqrt(Math.max(.0001, 1 - Math.max(0, (k - .84) / .16) ** 2)) * (.93 + .07 * Math.sin(k * 11 + seed * 9)), ring = [], late = [];
      for (let j = 0; j < S; j++) {
        const t = j / S * TAU, w = .5 + .5 * Math.cos(t * R), m = rr * (.78 + .22 * w), cc = Math.cos(t), ss = Math.sin(t), e = .3 + .7 * w, y = w > .9 ? 1 : 0;
        ring.push(b.v(q[0] + ux * cc * m, q[1] + uy * cc * m, ss * m, .15 * e + y * .22, .27 * e + y * .15, .09 * e + y * .07));
        if (y && i && i < n - 1) for (let s = 0; s < 3; s++) late.push([t, m, s, rand(i * 31 + j * 7 + s * 3 + seed * 50)]);
      }
      for (const [t, m, s, h] of late) {
        const o = m + .04 + h * .06, yy = (s - 1) * .03, tt = t + (h - .5) * .9, C = [.92, .78, .46];
        b.f(b.v(q[0] + ux * Math.cos(t) * m, q[1] + uy * Math.cos(t) * m + yy - .005, Math.sin(t) * m, ...C), b.v(q[0] + ux * Math.cos(t) * m, q[1] + uy * Math.cos(t) * m + yy + .005, Math.sin(t) * m, ...C), b.v(q[0] + ux * Math.cos(tt) * o, q[1] + uy * Math.cos(tt) * o + yy + (h - .4) * .06, Math.sin(tt) * o, ...C));
      }
      g.push(ring);
    });
    const cap = b.v(path[0][0], 0, 0, .34, .40, .20); if (path === line) for (let j = 0; j < S; j++) b.f(cap, g[0][j], g[0][(j + 1) % S]);
    for (let i = 1; i < n; i++) for (let j = 0; j < S; j++) { const a = g[i - 1][j], d = g[i - 1][(j + 1) % S], e = g[i][j], f = g[i][(j + 1) % S]; b.f(a, e, d, d, e, f); }
  };
  const H = 2.25 + seed * .35, line = [], N = 26; for (let i = 0; i <= N; i++) line.push([Math.sin(i * .12 + seed * 5) * .03, H * i / N - .05]);
  col(line, .235);
  const arm = (y, dir, len, up) => { const q = []; for (let i = 0; i <= 14; i++) { const k = i / 14, a = Math.min(1, k * 2.2) * Math.PI / 2; const x = Math.sin(a) * .36, yy = (1 - Math.cos(a)) * .3 + Math.max(0, k - .455) * up; q.push([dir * (.12 + x * len), y + yy]); } col(q, .14); };
  arm(.75 + seed * .3, 1, 1.05, 1.25); if (seed > .3) arm(1.05 - seed * .3, -1, .95, 1.0);
  return b.done();
}
export function pile(seed) { // 塩を集めた山。赤い布の目印つき
  const b = build(), n = 40, m = 14, rows = [];
  for (let i = 0; i <= m; i++) {
    const k = i / m, row = []; for (let j = 0; j < n; j++) {
      const t = j / n * TAU, h = rand(i * 57 + j * 13 + seed * 99) - .5, r = .82 * (1 - k ** 1.15) * (1 + .1 * Math.sin(t * 3 + seed * 9) + .07 * Math.sin(t * 7)) + h * .05 * (1 - k), v = .78 + .2 * k + h * .16, d = Math.max(0, .25 - k) * 1.1;
      row.push(b.v(Math.cos(t) * r, 1.28 * k + h * .05 * (k < 1 ? 1 : 0), Math.sin(t) * r, v - d * .35, v - d * .55, v * 1.02 - d * .85));
    } rows.push(row);
  }
  for (let i = 1; i <= m; i++) for (let j = 0; j < n; j++) { const a = rows[i - 1][j], d = rows[i - 1][(j + 1) % n], e = rows[i][j], f = rows[i][(j + 1) % n]; b.f(a, e, d, d, e, f); }
  const cap = b.v(0, .01, 0, .90, .93, .98); for (let j = 0; j < n; j++) { const t = [j, (j + 1) % n].map(q => { const o = rows[0][q] * 3; return b.v(b.at(o), .008, b.at(o + 2), .72, .78, .88); }); b.f(cap, t[0], t[1]); }
  const pole = []; for (const y of [1.1, 2.3]) for (let j = 0; j < 6; j++) pole.push(b.v(Math.cos(j / 6 * TAU) * .018, y, Math.sin(j / 6 * TAU) * .018, .3, .2, .13));
  for (let j = 0; j < 6; j++) b.f(pole[j], pole[j + 6], pole[(j + 1) % 6], pole[(j + 1) % 6], pole[j + 6], pole[(j + 1) % 6 + 6]);
  let pa, pb; for (let i = 0; i <= 10; i++) { const x = i / 10 * .62, w = Math.sin(i * .9) * .05 * i / 10, u = b.v(x, 2.26 - i * .006, w, .82, .07, .04), v = b.v(x, 1.86 + i * .008, w * 1.2, .74, .05, .03); if (i) b.f(pa, u, pb, pb, u, v); pa = u; pb = v; }
  return b.done();
}
function moon() { // 三日月
  const b = build(), n = 44, R = .98, rows = [];
  for (let i = 0; i <= n; i++) {
    const a = (-.5 + i / n) * 4.3, k = Math.cos((i / n - .5) * Math.PI), w = .50 * k ** .8, row = [], M = 12;
    for (let j = 0; j < M; j++) { const t = j / M * TAU, r = R - w / 2 + Math.cos(t) * w / 2, h = rand(i * 17 + j * 5), c = .84 + .16 * Math.cos(t) - (h > .86 ? .13 : 0); row.push(b.v(-Math.cos(a) * r + .2, 1.14 + Math.sin(a) * r, Math.sin(t) * w * .32, c, c * .86, c * .5)); } rows.push(row);
    if (i) for (let j = 0; j < M; j++) { const q = rows[i - 1], e = (j + 1) % M; b.f(q[j], row[j], q[e], q[e], row[j], row[e]); }
  }
  return b.done();
}
function thunder() { // 雷雲
  const b = build(), ball = (x, y, z, r) => { const rows = []; for (let i = 0; i <= 14; i++) { const row = [], p = i / 14 * Math.PI; for (let j = 0; j < 20; j++) { const t = j / 20 * TAU, d = r * (1 + .05 * Math.sin(t * 5 + y * 9) * Math.sin(p * 6) + (rand(i * 31 + j + x * 90) - .5) * .03), s = Math.cos(p), c = .46 - .26 * s + .05 * Math.sin(t * 3); row.push(b.v(x + Math.sin(p) * Math.cos(t) * d, y + s * d * .85, z + Math.sin(p) * Math.sin(t) * d, c * .95, c * .95, c * 1.22)); } rows.push(row); if (i) for (let j = 0; j < 20; j++) { const q = rows[i - 1], e = (j + 1) % 20; b.f(q[j], q[e], row[j], q[e], row[e], row[j]); } } };
  // 鏡の中で逆さになるので、ここでは下が雲の頭、上が稲妻
  [[0, .72, 0, .52], [-.5, .68, .05, .38], [.52, .7, -.05, .40], [.22, .42, .1, .36], [-.25, .40, -.05, .34], [.85, .78, 0, .23], [-.82, .76, 0, .22]].forEach(a => ball(...a));
  const z = [[.02, 1.0], [.26, 1.0], [.10, 1.42], [.30, 1.42], [-.16, 2.2], [0, 1.6], [-.2, 1.6]];
  for (const s of [.03, -.03]) { const v = z.map(q => b.v(q[0], q[1], .12 + s, 1, .86, .25)); b.f(v[0], v[1], v[5], v[1], v[2], v[5], v[0], v[5], v[6], v[2], v[3], v[5], v[3], v[4], v[5]); }
  return b.done();
}
function starShape() {
  const b = build(), f = b.v(0, 0, .08, 1, .93, .55), k = b.v(0, 0, -.08, 1, .85, .35), r = [];
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? .1 : .235; r.push(b.v(Math.cos(a) * q, Math.sin(a) * q, 0, 1, i % 2 ? .62 : .80, i % 2 ? .08 : .25)); }
  for (let i = 0; i < 10; i++) { const u = r[i], v = r[(i + 1) % 10]; b.f(f, u, v, k, v, u); } return b.done();
}

export async function createSky(canvas, light) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, stencil: true });
  const maxRatio = Math.min(devicePixelRatio || 1, light ? 1.5 : 2); let ratio = maxRatio, W = 1, H = 1, slow = 0, cnt = 0;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 900);
  const [lake, people] = await Promise.all([createLake(scene), loadPeople()]);
  await Promise.all(ORDER.map(lake.preload)); for (const n of [...ORDER].reverse()) { await lake.setTime(n); renderer.initTexture?.(await lake.preload(n)); }
  lake.setWet(1);
  const runners = ['w', 'm'].map(k => { const p = people.person(k, scene, lake); p.mirror.renderOrder = 6; p.veil.renderOrder = 5.9; return p; }); let who = 0;

  const solid = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), gold = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const geos = [cactus(.15), cactus(.75), pile(.3), pile(.8)], above = [moon(), thunder()], starGeo = starShape(), pool = { rock: [], star: [] };
  for (let i = 0; i < 22; i++) { const m = new T.Mesh(geos[0], solid); m.visible = false; scene.add(m); pool.rock.push(m); }
  for (let i = 0; i < 26; i++) { const m = new T.Mesh(starGeo, gold); m.visible = false; scene.add(m); pool.star.push(m); }

  // 波紋
  const ringGeo = new T.PlaneGeometry(2, 2); ringGeo.rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 16 }, () => {
    const m = new T.Mesh(ringGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { k: { value: 1 }, a: { value: 1 }, c: { value: new T.Color('#ffffff') } },
      vertexShader: 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float k,a;uniform vec3 c;varying vec2 q;void main(){float r=length(q),w=.05+.10*(1.-k);float s=exp(-pow((r-k*.88)/w,2.))+.5*exp(-pow((r-k*.58)/w,2.));gl_FragColor=vec4(c,s*a*(1.-k)*step(r,1.));}' }));
    m.visible = false; m.userData = { t: 9 }; scene.add(m); return m;
  }); let ri = 0;
  function ripple(size, z = Z, life = .6, a = .5, color = '#ffffff') { const m = rings[ri++ % rings.length]; m.userData = { t: 0, life, size }; m.material.uniforms.a.value = a; m.material.uniforms.c.value.set(color); m.position.set(0, .004, z); m.visible = true; }
  // しぶき
  const N = 260, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), inf = new Float32Array(N * 4), pg = new T.BufferGeometry(); let pi = 0;
  pg.setAttribute('position', new T.BufferAttribute(pos, 3)); pg.setAttribute('inf', new T.BufferAttribute(inf, 4));
  const pu = { h: { value: 800 } }, drops = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pu,
    vertexShader: 'attribute vec4 inf;uniform float h;varying vec4 v;void main(){v=inf;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=inf.w>0.?h*(.018+.03*inf.w)/-p.z:0.;}',
    fragmentShader: 'varying vec4 v;void main(){float d=length(gl_PointCoord-.5);if(d>.5||v.w<=0.)discard;gl_FragColor=vec4(v.rgb,(1.-smoothstep(.25,.5,d))*min(1.,v.w*2.));}' }));
  drops.frustumCulled = false; scene.add(drops);
  function spray(n, y, dir, power, col = [1, 1, 1], z = Z) {
    for (let i = 0; i < n; i++) { const k = pi++ % N, a = Math.random() * TAU, r = Math.random() * power; pos.set([Math.cos(a) * .15, y, z + Math.sin(a) * .15], k * 3); vel.set([Math.cos(a) * r, (dir ? dir * (1.2 + Math.random() * 2.2) * power * .8 : (Math.random() - .5) * 2 * power), Math.sin(a) * r], k * 3); inf.set([...col, .6 + Math.random() * .4], k * 4); }
  }

  let turn = 0, turnFrom = 0, turnTo = 0, shake = 0, kick = 0, roll = 0, camY = 0, fall = 0, now = 0, lastStep = 0, stageKey = '';
  const world = {
    lake, scene, camera, renderer, ripple, spray,
    size(w, h) { W = w; H = h; camera.aspect = w / h; camera.fov = 60; camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); pu.h.value = h * ratio * 1.6; },
    reset(i) { lake.open(9999); who = i % 2; turn = 1; turnFrom = turnTo = 0; fall = 0; shake = kick = 0; lastStep = 0; for (const r of runners) r.show(false); lake.offset.set(0, 0, 0); },
    flip(side) { turnFrom = lerpTurn(); turnTo += Math.PI; turn = 0; roll = -side; const c = [.92, .96, 1]; ripple(1.7, Z, .7, .85); spray(26, 0, side, 1.5, c); },
    crash(side) { fall = .001; shake = 1; spray(70, side * .8, 0, 3.2); spray(40, 0, side, 2.4); ripple(3, Z, 1.1, 1); },
    near(side) { kick = 1; spray(22, side * 1, 0, 2.6, [1, .85, .35]); ripple(2.2, Z, .6, .9, '#ffe08a'); },
    star(side) { spray(9, side * 1, 0, 1.8, [1, .86, .4]); },
    guard(side) { shake = .7; spray(90, side * .9, 0, 4, [1, .97, .9]); ripple(3, Z, 1, 1, '#ffe08a'); },
    turned(it, beat) { const z = Z - (it.at - beat) * BEAT_SEC * speedOf(beat); ripple(2, z, .8, 1); spray(20, 0, it.side, 1.8, [1, 1, 1], z); },
    // foot: 足がついた時に呼ぶ
    update(run, dt, foot) {
      now += dt; const beat = run.beat, v = speedOf(beat);
      if (!run.dead) lake.offset.z -= v * dt;
      // 時の移ろい
      const n = Math.floor(beat / STAGE), k = Math.max(0, Math.min(1, (beat - n * STAGE - (STAGE - FADE)) / FADE)), key = n + '|' + k.toFixed(3);
      if (key !== stageKey) { stageKey = key; lake.fade(ORDER[n % 3], ORDER[(n + 1) % 3], ease(k)); lake.other(ORDER[(n + 2) % 3], ORDER[n % 3], ease(k)); }
      // 障害物と星
      let ir = 0, is = 0;
      for (const it of run.items) {
        const z = Z - (it.at - beat) * BEAT_SEC * v; if (z > 1.5 || z < -95) continue;
        if (it.kind === 'star') {
          if (it.done) continue;
          const m = pool.star[is++]; if (!m) continue; m.visible = true; m.position.set(0, it.side * (1.02 + Math.sin(now * 4 + it.at) * .05), z); m.rotation.y = now * 3 + it.at; m.rotation.z = it.side > 0 ? 0 : Math.PI;
        } else {
          if (it.broken) continue; const m = pool.rock[ir++]; if (!m) continue; m.visible = true;
          let a = it.side > 0 ? 0 : Math.PI; if (it.turn !== undefined) { const q = ease(Math.max(0, Math.min(1, (beat - it.turn) / .5))); a = (it.from > 0 ? 0 : Math.PI) + Math.PI * q; if (!it.turned && beat > it.turn - 1.2) a += Math.sin(now * 34) * .07; } // 入れ替わる前に震えて知らせる
          // 地上はサボテンと塩の山、鏡の空は月と雷雲。水面をくぐると姿が変わる
          const ground = Math.cos(a) > 0; m.geometry = ground ? geos[(it.seed < .6 ? 0 : 2) + (it.seed * 100 % 1 > .5 ? 1 : 0)] : above[it.seed < .5 ? 0 : 1]; m.material = ground ? solid : gold;
          m.position.set(0, 0, z); m.rotation.set(0, (it.seed * 40 % 1 - .5) * (ground ? 1.2 : .5), a, 'ZYX');
          const grow = Math.min(1, (z + 95) / 14); m.scale.setScalar(.2 + .8 * grow);
        }
      }
      while (ir < pool.rock.length) pool.rock[ir++].visible = false; while (is < pool.star.length) pool.star[is++].visible = false;
      // 走る人。足は半拍ごとにつく
      const r = runners[who]; turn = Math.min(1, turn + dt / .15);
      const s = Math.sin(beat * Math.PI * 2), c = Math.cos(beat * Math.PI * 2), st = Math.floor(beat * 2);
      if (st !== lastStep && !run.dead) { lastStep = st; if (turn >= 1) { ripple(.62, Z + .1, .5, .55); spray(4, 0, run.side, .7); } foot?.(st); }
      const ang = lerpTurn(), side = Math.cos(ang), air = turn < 1 ? Math.sin(turn * Math.PI) : 0;
      let y = Math.abs(Math.sin(beat * Math.PI * 2)) * .05 * side, z = Z, p;
      if (run.dead) {
        fall += dt; const q = Math.min(1, fall / .42), e = 1 - (1 - q) ** 2; z = Z + e * 1.9; y = run.side * (Math.sin(q * Math.PI) * .45 + e * .13);
        r.root.rotation.set(-1.45 * e, Math.PI, ang, 'ZYX'); p = { armL: 1.9 * e, armR: 1.7 * e, elbow: .5, legL: -.5 * (1 - e) - .2, legR: -.35, kneeL: .5, kneeR: .25, spread: .2 * e, nod: -.2 };
      } else {
        const bend = .55 * air; r.root.rotation.set(0, Math.PI, ang, 'ZYX');
        p = { armL: .22 + air * 1.2, armR: .22 + air * 1.2, swingL: s * .75, swingR: -s * .75, elbow: 1.35 * (1 - air * .6), legL: -s * .85 - .15 - bend, legR: s * .85 - .15 - bend, kneeL: .3 + Math.max(0, c) * 1.35 + bend, kneeR: .3 + Math.max(0, -c) * 1.35 + bend, lean: .24, nod: -.1, turn: s * .16 };
      }
      r.root.position.set(0, y, z); r.pose(p); r.show(true, .4);
      // しぶきと波紋は、地面と一緒に後ろへ流れる
      tick(dt, run.dead ? 0 : v * dt);
      // カメラ。走る人の斜め後ろ。奥から来るものが、人に隠れない位置
      const f = 1 - Math.exp(-dt * 7); camY += ((run.side > 0 ? .12 : -.34) - camY) * f; roll *= Math.exp(-dt * 6); shake *= Math.exp(-dt * 5); kick *= Math.exp(-dt * 6);
      const q = shake * .16; camera.position.set(1.75 + (Math.random() - .5) * q, 1.55 + camY + (Math.random() - .5) * q, kick * -.35 + (run.dead ? 1.6 * ease(Math.min(1, fall * 2.4)) : 0));
      camera.rotation.set(-.195 + camY * .22, .165, roll * .035 + (Math.random() - .5) * q * .3, 'YXZ');
      const fov = 60 + (v - 9) * .7 - kick * 3; if (Math.abs(fov - camera.fov) > .02) { camera.fov = fov; camera.updateProjectionMatrix(); }
      lake.update(camera, now);
    },
    // 始まりの短い場面。k は秒。普通の鏡の湖に立つ → 波紋が広がり、水の中が別の空になる → くぐって、戻る
    intro(k, dt) {
      now += dt; const r = runners[who]; if (stageKey !== 'intro') { stageKey = 'intro'; lake.fade('day', 'day', 0); lake.other('night', 'night', 0); }
      lake.open(k < 1.5 ? 0 : .01 + (k - 1.5) ** 2.6 * 9, 0, Z);
      const q = ease(Math.max(0, Math.min(1, (k - 1) / .4))) * (1 - ease(Math.max(0, Math.min(1, (k - 1.7) / .5)))), u = ease(Math.max(0, Math.min(1, (k - 3) / .5))) - ease(Math.max(0, Math.min(1, (k - 4.6) / .4))), air = Math.sin(u * Math.PI);
      if (k >= 1.5 && k - dt < 1.5) { for (let i = 0; i < 3; i++) ripple(2.5 + i * 2, Z, 1.2 + i * .5, 1); spray(18, 0, 1, 1.2); } if (k >= 3.2 && k - dt < 3.2 || k >= 4.75 && k - dt < 4.75) { ripple(2, Z, .8, 1); spray(30, 0, k < 4 ? -1 : 1, 1.6); }
      for (const m of pool.rock) m.visible = false; for (const m of pool.star) m.visible = false;
      r.root.rotation.set(0, Math.PI - .5 * (1 - Math.min(1, Math.max(0, (k - 4) / .6))), u * Math.PI, 'ZYX'); r.root.position.set(0, 0, Z);
      r.pose({ armL: .14 + air * 1.2, armR: .14 + air * 1.2, legL: -q * .5 - air * .5, kneeL: q * .9 + air * .8, kneeR: air * .6, nod: .45 * (1 - Math.min(1, Math.max(0, (k - 4.2) * 2))), lean: q * .12, turn: Math.sin(now) * .04 }); r.show(true, .7 - .3 * Math.min(1, Math.max(0, k - 1.5)));
      tick(dt, 0); camY = -.34 * u; camera.fov = 60; camera.updateProjectionMatrix(); const c = 1 - ease(Math.min(1, k / 2.6)); camera.position.set(1.75 - c * .5, 1.55 + camY - c * .35, -c * 1.6); camera.rotation.set(-.195 + camY * .22, .165, 0, 'YXZ'); lake.update(camera, now);
      if (k > 4.9) lake.open(9999);
    },
    render() { scene.updateMatrixWorld(true); renderer.render(scene, camera); },
    photo() { const c = document.createElement('canvas'); c.width = 720; c.height = Math.round(720 * H / W); world.render(); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c; },
    // 走る人の近くの点を、画面の位置に直す
    screen(y) { const p = new T.Vector3(0, y, Z).project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; },
    measure(ms) { if (ms > 100) return; slow += ms; if (++cnt > 45) { if (slow / cnt > 20 && ratio > .75) { ratio *= .82; world.size(W, H); } slow = cnt = 0; } },
  };
  function tick(dt, mv) {
      for (const m of rings) { const d = m.userData; if (d.t > 1) continue; d.t += dt / d.life; m.position.z += mv; if (d.t > 1 || m.position.z > Z + 3) { m.visible = false; d.t = 9; continue; } m.material.uniforms.k.value = d.t; m.scale.set(d.size, 1, d.size); }
      for (let i = 0; i < N; i++) { if (inf[i * 4 + 3] <= 0) continue; const o = i * 3, up = pos[o + 1] >= 0 ? 1 : -1; vel[o + 1] -= up * 7 * dt; pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt + mv * .45; inf[i * 4 + 3] -= dt * 1.5; }
      pg.attributes.position.needsUpdate = pg.attributes.inf.needsUpdate = true;
  }
  function lerpTurn() { return turnFrom + (turnTo - turnFrom) * ease(turn); }
  return world;
}
