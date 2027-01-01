// 「最後の一台」の画面。
import * as T from '../vendor/three.slim.js';
import { createLake } from './lake.js';
import { loadPeople } from './people.js';
import { loadTruck, SEATS, WHEEL } from './truck.js';
import { build, cactus, pile } from './skyworld.js';
import { DAY, INN_R, PEOPLE } from './ride.js';

const TAU = Math.PI * 2, ease = k => k * k * (3 - 2 * k), clamp = k => Math.max(0, Math.min(1, k)), rnd = s => { const v = Math.sin(s * 127.1) * 43758.5453; return v - Math.floor(v); };
// 面ごとに色を分けた箱と、横から見た形を押し出した板
function kit() {
  const b = build(), quad = (p, c) => { const v = p.map(q => b.v(...q, ...c)); b.f(v[0], v[1], v[2], v[0], v[2], v[3]); };
  return {
    b, quad, done: b.done,
    box(x, y, z, w, h, d, c, e = .03) { // 角を落とした箱
      const X = w / 2, Y = h / 2, Z = d / 2, s = Math.min(e, X * .6, Y * .6, Z * .6), P = (i, j, k, a) => [x + i * (X - (a === 0 ? 0 : s)), y + j * (Y - (a === 1 ? 0 : s)), z + k * (Z - (a === 2 ? 0 : s))], l = c.map(v => Math.min(1, v * 1.12 + .02));
      for (const i of [-1, 1]) { quad([P(i, -1, -1, 0), P(i, 1, -1, 0), P(i, 1, 1, 0), P(i, -1, 1, 0)], c); quad([P(-1, i, -1, 1), P(1, i, -1, 1), P(1, i, 1, 1), P(-1, i, 1, 1)], c); quad([P(-1, -1, i, 2), P(1, -1, i, 2), P(1, 1, i, 2), P(-1, 1, i, 2)], c); }
      for (const i of [-1, 1]) for (const j of [-1, 1]) { quad([P(i, j, -1, 0), P(i, j, 1, 0), P(i, j, 1, 1), P(i, j, -1, 1)], l); quad([P(i, -1, j, 0), P(i, 1, j, 0), P(i, 1, j, 2), P(i, -1, j, 2)], l); quad([P(-1, i, j, 1), P(1, i, j, 1), P(1, i, j, 2), P(-1, i, j, 2)], l); }
    },
    slab(pts, w0, w1, c, e = .05) { // pts は (z,y)。下の幅 w0 から上の幅 w1 へすぼまる
      const ys = pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), cz = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = ys.reduce((a, v) => a + v, 0) / pts.length, W = y => w0 + (w1 - w0) * (y - lo) / (hi - lo), n = pts.length, l = c.map(v => Math.min(1, v * 1.12 + .02));
      const inn = pts.map(([z, y]) => { const d = Math.hypot(z - cz, y - cy); return [z - (z - cz) / d * e * 1.3, y - (y - cy) / d * e * 1.3]; });
      for (let i = 0; i < n; i++) {
        const p = pts[i], q = pts[(i + 1) % n], a = inn[i], d = inn[(i + 1) % n]; quad([[-W(p[1]) + e, p[1], p[0]], [W(p[1]) - e, p[1], p[0]], [W(q[1]) - e, q[1], q[0]], [-W(q[1]) + e, q[1], q[0]]], c);
        for (const s of [-1, 1]) { quad([[s * (W(p[1]) - e), p[1], p[0]], [s * (W(q[1]) - e), q[1], q[0]], [s * W(d[1]), d[1], d[0]], [s * W(a[1]), a[1], a[0]]], l); const v = [[s * W(a[1]), a[1], a[0]], [s * W(d[1]), d[1], d[0]], [s * W(cy), cy, cz]].map(k => b.v(...k, ...c)); b.f(...v); }
      }
    },
  };
}
function inn() { // 塩のブロックと草ぶき屋根の宿
  const k = kit(), block = (x0, x1, z0, z1, h) => {
    const rows = Math.round(h / .5); for (let r = 0; r < rows; r++) for (const [ax, a0, a1, f] of [[0, x0, x1, z0], [0, x0, x1, z1], [1, z0, z1, x0], [1, z0, z1, x1]]) {
      const L = a1 - a0, n = Math.round(L / 1), w = L / n, o = r % 2 ? .5 : 0; for (let i = 0; i < n + (o ? 1 : 0); i++) { const s = Math.max(a0, a0 + (i - o) * w), e = Math.min(a1, a0 + (i + 1 - o) * w), q = .74 + rnd(r * 17 + i * 5 + f * 3 + ax) * .2, c = [q, q * .97, q * .92]; if (ax) k.box(f, .25 + r * .5, (s + e) / 2, .5, .47, e - s - .03, c, .03); else k.box((s + e) / 2, .25 + r * .5, f, e - s - .03, .47, .5, c, .03); }
    }
  };
  block(-5, 5, -2.6, 2.6, 3); const roof = (x0, x1, z, y, h) => { const n = 22; for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const q = .32 + rnd(i * 7 + j * 31 + s) * .2, a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, t0 = j / 5, t1 = (j + 1) / 5 + .03, L = .12 * (1 - j / 5); k.quad([[a, y + h * t0 + L * rnd(i + j), s * z * (1 - t0)], [b, y + h * t0 + L * rnd(i + j + 1), s * z * (1 - t0)], [b, y + h * t1, s * z * (1 - t1)], [a, y + h * t1, s * z * (1 - t1)]], [q * 1.25, q * .95, q * .5]); } };
  roof(-5.8, 5.8, 3.5, 2.9, 2.0); for (const s of [-1, 1]) { const v = [[s * 5, 2.9, -2.9], [s * 5, 2.9, 2.9], [s * 5, 4.8, 0]].map(p => k.b.v(...p, .8, .77, .7)); k.b.f(...v); }
  for (const s of [-1, 1]) { k.box(0, 1.1, s * 2.85, 1.3, 2.2, .16, [.25, .12, .06]); }
  const pole = (x, z, h) => k.box(x, h / 2, z, .1, h, .1, [.3, .22, .15], .02); for (const [x, z] of [[-9, -9], [9, -9], [9, 9], [-9, 9]]) pole(x, z, 5.2);
  const FC = [[.85, .1, .06], [.95, .7, .08], [.05, .5, .2], [.1, .25, .7], [.9, .9, .88]]; // 色とりどりの小旗
  const cs = [[-9, -9], [9, -9], [9, 9], [-9, 9]]; cs.forEach((a, i) => { const b = cs[(i + 1) % 4]; for (let j = 0; j < 18; j++) { const t = (j + .5) / 18, y = 5.1 - Math.sin(t * Math.PI) * 1.0, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, dx = (b[0] - a[0]) / 18 * .36, dz = (b[1] - a[1]) / 18 * .36, v = [[x - dx, y, z - dz], [x + dx, y, z + dz], [x + .1, y - .62, z + .1]].map(p => k.b.v(...p, ...FC[j % 5])); k.b.f(...v); } });
  return k.done();
}
function windows() { const k = kit(), c = [1, .74, .32]; for (const s of [-1, 1]) for (const x of [-3.3, -1.75, 1.75, 3.3]) k.box(x, 1.6, s * 2.86, .9, 1.0, .06, c, .01); for (const s of [-1, 1]) k.box(s * 5.26, 1.6, 0, .06, 1.0, 1.2, c, .01); for (const [x, z] of [[-9, -9], [9, -9], [9, 9], [-9, 9]]) k.box(x, 5.35, z, .34, .34, .34, c, .08); return k.done(); }

const wp2 = new T.Vector3();
// 煙の色。並びは人の順で、続けて会う人どうしが似た色にならないようにする
export const SMOKE = ['#f0301c', '#ffc400', '#12a84a', '#e81f96', '#ff7a00', '#7a35e0', '#00b3a6', '#ff5f9e', '#1f56e6', '#8fce00'];
export async function createRideWorld(canvas, light) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, stencil: true }); const maxRatio = Math.min(devicePixelRatio || 1, light ? 1.5 : 2); let ratio = maxRatio, W = 1, H = 1, slow = 0, cnt = 0;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(66, 1, .2, 1200), [lake, people] = await Promise.all([createLake(scene), loadPeople()]), truck = await loadTruck(lake);
  for (const n of ['night', 'sunset', 'day']) { await lake.setTime(n); renderer.initTexture?.(await lake.preload(n)); } lake.setWet(1);
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), dim = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, color: '#a9b6c8' });
  const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), glowDim = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: '#b0a8a0' });
  const under = new T.Group(); under.scale.y = -1; scene.add(under); const pairs = [];
  // 物と、水面に映ったその姿を一緒に作る
  function both(geo, parent = null, lit = false, low = geo) { const a = new T.Mesh(geo, lit ? glow : mat), b = new T.Mesh(low, lit ? glowDim : dim); (parent ? parent[0] : scene).add(a); (parent ? parent[1] : under).add(b); const p = [a, b]; pairs.push(p); return p; }
  function group() { const p = [new T.Group(), new T.Group()]; scene.add(p[0]); under.add(p[1]); pairs.push(p); return p; }
  const sync = () => { for (const [a, b] of pairs) { b.position.copy(a.position); b.rotation.copy(a.rotation); b.scale.copy(a.scale); b.visible = a.visible; } };

  // 遠くの山なみ。方角の手がかりにもなる
  const mb = build(); let pr = null; for (let i = 0; i <= 240; i++) { const a = i / 240 * TAU, d = (a - 5.4 + TAU) % TAU, v = Math.max(0, 1 - Math.abs(d - .5) / .42), h = 10 + 9 * Math.sin(a * 3 + 1) + 6 * Math.sin(a * 7) + 3 * Math.sin(a * 23) + 1.5 * Math.sin(a * 61) + 62 * v ** 1.5 + 4 * v * Math.sin(a * 90), y = Math.max(1, h), row = [0, .35, 1].map(k => mb.v(Math.sin(a) * 1000, y * k, Math.cos(a) * 1000, 1 - k * .35, 1 - k * .28, 1 - k * .16)); if (pr) for (let j = 0; j < 2; j++) mb.f(pr[j], row[j], pr[j + 1], row[j], row[j + 1], pr[j + 1]); pr = row; }
  const mg = mb.done(), mm = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, depthTest: false, depthWrite: false }), hill = new T.Mesh(mg, mm), hill2 = new T.Mesh(mg, mm); hill.renderOrder = hill2.renderOrder = -8; hill2.scale.y = -1; hill.frustumCulled = hill2.frustumCulled = false; scene.add(hill, hill2);

  // 軽トラック
  const car = group(), skin = geo => { const p = both(geo, car); p.forEach((m, i) => { m.material = truck.mats[i]; }); return p[0]; }; skin(truck.body);
  const wheels = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([s, i]) => { const w = skin(truck.wheel); w.position.set(s * WHEEL.x, WHEEL.r, WHEEL.z[i]); return w; });
  // 荷台の人たち。立って枠につかまる人と、あおりに腰かけて手を振る人。宿に着いた人は、宿の前で喜ぶ
  const CELL = [.045, .095], sit = [['w', 1], ['m', 0], ['m', 1], ['w', 0]].map(([k, up]) => people.bake(k, { legL: -1.42, legR: -1.34, kneeL: 1.38, kneeR: 1.25, armL: up ? 2.75 : .45, foreL: up ? .25 : .2, armR: up ? .5 : 2.6, foreR: up ? .2 : .3, spread: .06, lean: .06, nod: -.1 }, CELL)), hold = ['m', 'w'].map((k, i) => people.bake(k, { armL: i ? 2.75 : 1.15, foreL: i ? .2 : .35, armR: i ? 1.15 : 2.75, foreR: i ? .35 : .2, spread: .1, lean: .07 }, CELL)), stand = ['w', 'm'].map(k => people.bake(k, { armL: 2.6, armR: 2.75, foreL: .2, foreR: .15, spread: .12 }, CELL));
  const SEAT = SEATS.map(([x, y, z, r, up]) => [x, up ? y : y - people.hip + .07, z, r, up]);
  const load = SEAT.map(([x, y, z, r, up], i) => { const b = up ? hold[x < 0 ? 0 : 1] : sit[i % 4], m = both(b[0], car, false, b[1])[0]; m.position.set(x, y, z); m.rotation.y = r; m.visible = false; return m; });
  const far = SEAT.map((_, i) => both(stand[i % 2][1])[0]);
  const safe = SEAT.map((_, i) => { const b = stand[i % 2], m = both(b[0], null, false, b[1])[0]; m.visible = false; return m; });
  const innP = group(); const innMat = mat.clone(); innMat.emissive.set('#ff9a3c'); both(inn(), innP)[0].material = innMat; both(windows(), innP, true);
  const pg = [pile(.3), pile(.8)], cg = [cactus(.15), cactus(.75)], rocks = Array.from({ length: 46 }, () => both(pg[0])), shown = Array.from({ length: 2 }, (_, i) => people.person(i ? 'm' : 'w', scene, lake));

  const pc = { value: new T.Vector3(1, 1, 1) };
  // 煙・光・水たまり。どれも1枚の板に描く
  const S = (frag, u = {}, add = false) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? 2 : 1, uniforms: { t: { value: 0 }, dark: { value: 0 }, ...u }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float t,dark;float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}' + frag });
  const plane = new T.PlaneGeometry(1, 1), up = new T.PlaneGeometry(1, 1).translate(0, .5, 0), flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const smokeMat = S(`uniform float flip,k0;uniform vec3 tint;void main(){float y=q.y,c=.5+(.16*y*y)+.07*y*sin(y*7.-t*1.2);float w=.055+.24*y;float n=ns(vec2(q.x*7.,y*9.-t*1.5))*.6+ns(vec2(q.x*16.,y*21.-t*2.6))*.4;float a=(1.-smoothstep(w*.35,w,abs(q.x-c)+(.5-n)*w*.9))*(1.-smoothstep(.45,1.,y));
    vec3 k=mix(tint,mix(tint,vec3(.72),.22),y)*(.66+.55*n)*(1.-dark*.45*y);float g=exp(-length(vec2((q.x-.5)*9.,y*42.))*1.3);k=mix(k,vec3(1.,.72,.4),clamp(g*1.6,0.,1.));gl_FragColor=vec4(k,clamp(a*.95+g,0.,1.)*mix(1.,.45,flip)*k0);}`, { flip: { value: 0 }, k0: { value: 1 }, tint: { value: new T.Vector3() } });
  const smokes = SMOKE.map(c => { const v = new T.Vector3(...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)), [a, b] = [0, 1].map(f => { const m = new T.Mesh(up, smokeMat.clone()), u = m.material.uniforms; u.tint.value = v; u.flip.value = f; m.renderOrder = 3 - f; scene.add(m); return m; }); b.material.uniforms.k0 = a.material.uniforms.k0; return [a, b]; }); // 1人ずつ違う色
  const poolMat = S('void main(){vec2 p=q*2.-1.;float a=atan(p.y,p.x),r=length(p)*(1.+.09*sin(a*3.+1.)+.05*sin(a*7.));float e=1.-smoothstep(.80,.90,r),rim=smoothstep(.76,.86,r)*(1.-smoothstep(.90,1.,r));vec3 c=mix(vec3(.05,.34,.40),vec3(.0,.07,.13),1.-smoothstep(.2,.85,r));c=mix(c,vec3(.93,.96,.97),rim);c*=1.-dark*.72;gl_FragColor=vec4(c,max(e*.86,rim*.85));}'), pools = Array.from({ length: 22 }, () => { const m = new T.Mesh(flat, poolMat); m.renderOrder = 1; scene.add(m); return m; });
  const ringMat = S('void main(){float r=length(q*2.-1.);float a=exp(-pow((r-.94)/.025,2.))*(.65+.35*sin(t*4.))+.20*smoothstep(.5,.95,r)*step(r,.95);gl_FragColor=vec4(1.,.78,.34,a*.9);}'), ring = new T.Mesh(flat, ringMat); ring.scale.set(INN_R * 2, 1, INN_R * 2); ring.position.y = .02; ring.renderOrder = 1; scene.add(ring);
  const beamMat = S('void main(){float a=exp(-pow((q.x-.5)*7.,2.))*(1.-q.y)*(.30+.45*dark);gl_FragColor=vec4(1.,.80,.42,a);}', {}, true), beam = new T.Mesh(up, beamMat); beam.scale.set(9, 75, 1); beam.renderOrder = 4; scene.add(beam);
  const trailMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: pc }, vertexShader: 'attribute vec2 k;varying vec2 q;void main(){q=k;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 q;void main(){float e=abs(q.y);gl_FragColor=vec4(c,q.x*(.30+.7*smoothstep(.35,.95,e))*(1.-smoothstep(.95,1.,e)));}' });
  const headMat = S('void main(){float y=1.-q.y,w=.10+.36*y;float a=(1.-smoothstep(w*.5,w,abs(q.x-.5)))*exp(-y*3.2)*(1.-y)*(1.-y)*smoothstep(0.,.06,y);gl_FragColor=vec4(1.,.90,.64,a*dark*.8);}', {}, true), headG = new T.PlaneGeometry(1, 1).translate(0, -.5, 0).rotateX(Math.PI / 2), head = new T.Mesh(headG, headMat); head.scale.set(22, 1, 60); head.renderOrder = 2; scene.add(head);

  // 水しぶき
  const N = 600, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), inf = new Float32Array(N * 2), geo = new T.BufferGeometry(); let pi = 0; geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('inf', new T.BufferAttribute(inf, 2)); const pu = { h: { value: 800 }, c: pc };
  const drops = new T.Points(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pu, vertexShader: 'attribute vec2 inf;uniform float h;varying float a;void main(){a=inf.x;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=a>0.?min(90.,h*inf.y*(1.6-a)/-p.z):0.;}', fragmentShader: 'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.||a<=0.)discard;gl_FragColor=vec4(c,(1.-d*d)*a*.55);}' })); drops.frustumCulled = false; drops.renderOrder = 5; scene.add(drops);
  function spray(x, z, vx, vz, n, pow, size = .07) { for (let i = 0; i < n; i++) { const k = pi++ % N; pos.set([x + (Math.random() - .5) * .3, .05, z + (Math.random() - .5) * .3], k * 3); vel.set([vx + (Math.random() - .5) * pow, .8 + Math.random() * pow * .7, vz + (Math.random() - .5) * pow], k * 3); inf.set([.5 + Math.random() * .5, size * (.6 + Math.random() * .8)], k * 2); } }

  // 航跡。左右の後輪が通ったあとを、広がりながら消える帯にする
  const TN = 90, trails = [-1, 1].map(s => { const p = new Float32Array(TN * 6), a = new Float32Array(TN * 4), g = new T.BufferGeometry(), ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('k', new T.BufferAttribute(a, 2)); g.setIndex(ix);
    const m = new T.Mesh(g, trailMat); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return { s, p, a, g, pts: [] }; });
  // 風の線。速いほど増える
  const WN = 80, wp = new Float32Array(WN * 12), wa = new Float32Array(WN * 4), wind = Array.from({ length: WN }, () => ({ t: 9, l: 0 })), wgeo = new T.BufferGeometry(); wgeo.setAttribute('position', new T.BufferAttribute(wp, 3)); wgeo.setAttribute('a', new T.BufferAttribute(wa, 1)); { const ix = []; for (let i = 0; i < WN; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); wgeo.setIndex(ix); }
  const windM = new T.Mesh(wgeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: 2, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;void main(){gl_FragColor=vec4(1.,1.,1.,v);}' })); windM.frustumCulled = false; windM.renderOrder = 6; scene.add(windM);
  // 後ろへ吹く加速の光
  const jetMat = S('uniform float p;uniform vec3 c;void main(){float y=1.-q.y,w=.5*(1.-y)*(.7+.3*sin(t*60.+y*9.));float a=(1.-smoothstep(w*.2,w,abs(q.x-.5)))*pow(1.-y,1.5);gl_FragColor=vec4(mix(c,vec3(1.),a*a*.7),a*p);}', { p: { value: 0 }, c: { value: new T.Color('#4fd8ff') } }, true), jets = [-.5, .5].map(x => { const m = new T.Mesh(flat, jetMat); m.renderOrder = 4; m.userData.x = x; scene.add(m); return m; });
  // 塩の丘と、フラミンゴの群れ
  const rampG = (() => { const b = build(), rows = []; for (let i = 0; i <= 12; i++) { const r = [], k = i / 12; for (let j = 0; j < 40; j++) { const a = j / 40 * TAU, h = rnd(i * 41 + j), y = 1.25 * (1 - k * k) ** 1.4, v = .88 + h * .1 - k * .06, arrow = k > .42 && k < .62 ? 1 : 0; r.push(b.v(Math.cos(a) * 4.6 * k, y + .01 + h * .03 * (1 - k), Math.sin(a) * 4.6 * k, arrow ? .95 : v, arrow ? .45 : v, arrow ? .10 : v * 1.02)); } rows.push(r); if (i) for (let j = 0; j < 40; j++) { const p = rows[i - 1], e = (j + 1) % 40; b.f(p[j], p[e], r[j], p[e], r[e], r[j]); } } return b.done(); })();
  const ramps = Array.from({ length: 13 }, () => both(rampG));
  const birdG = seed => { // 1つの群れを1つの形にまとめ、動きは頂点の計算で付ける
    const k = kit(), ps = [], fl = [], PK = [.96, .42, .40], LT = [1, .66, .60]; let from = 0;
    const mark = (o, wing) => { const n = k.quad && k.b.n(); for (let i = from; i < n; i++) { ps.push(o[0], o[1], o[2]); fl.push(wing, o[3]); } from = n; };
    for (let i = 0; i < 11; i++) {
      const r = 2 + rnd(seed + i * 3) * 6, a = rnd(seed * 3 + i) * TAU, o = [Math.cos(a) * r, Math.sin(a) * r, rnd(seed + i * 7) * TAU, rnd(seed + i * 11)];
      k.box(0, 1.02, 0, .24, .26, .50, LT, .10); k.box(0, .98, .32, .1, .12, .22, PK, .04); for (const s of [-1, 1]) k.box(s * .05, .48, .02, .025, .9, .025, [.85, .35, .35], .005);
      for (const [y, z, h, d] of [[1.22, -.26, .32, .07], [1.50, -.30, .30, .07], [1.70, -.35, .09, .16]]) k.box(0, y, z, .07, h, d, LT, .02); k.box(0, 1.66, -.46, .05, .07, .09, [.1, .08, .08], .01); mark(o, 0);
      for (const s of [-1, 1]) { k.quad([[s * .1, 1.1, -.17], [s * .1, 1.1, .2], [s * .48, 1.1, .24], [s * .48, 1.1, -.16]], PK); k.quad([[s * .48, 1.1, -.16], [s * .48, 1.1, .24], [s * .88, 1.1, .16], [s * .80, 1.1, -.06]], [.08, .05, .06]); mark(o, s); }
    }
    const g = k.done(); g.setAttribute('o', new T.BufferAttribute(new Float32Array(ps), 3)); g.setAttribute('w', new T.BufferAttribute(new Float32Array(fl), 2)); return g;
  };
  const birdMat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: { value: 0 }, f: { value: 0 }, dir: { value: 0 }, lit: { value: 1 } }, vertexShader: `attribute vec3 o,color;attribute vec2 w;uniform float t,f,dir;varying vec3 c;
    void main(){vec3 p=position;float d=max(0.,f-w.y*.45),go=smoothstep(0.,.35,d);float fl=sin(t*17.+w.y*20.)*go;
    if(w.x!=0.){float r=abs(p.x)-.1;if(go>0.01){p.y+=sin(fl*.95)*r*1.0;p.x=sign(p.x)*(.1+cos(fl*.95)*r);}else{p.x=sign(p.x)*(.12+r*.06);p.y=1.1-r*.35;p.z+=r*.4;}}
    else if(p.y<.93){p.z+=go*(.93-p.y)*.9;p.y=mix(p.y,.95-(.93-p.y)*.15,go);}
    else if(go>.01&&p.z<-.18&&p.y>1.05){float n=p.y-1.1;p=mix(p,vec3(p.x,1.12+n*.22+(p.z+.3)*.3,-.22-n*1.05),go);}
    else if(go<.01&&p.z<-.2)p.y-=max(0.,sin(t*.8+w.y*30.))*(p.y-1.05)*1.1;
    float a=mix(o.z,dir+3.14159+(w.y-.5)*.9,smoothstep(0.,.7,d));vec2 m=vec2(p.x*cos(a)+p.z*sin(a),-p.x*sin(a)+p.z*cos(a));float s=36.*d*d/(d+.5);vec2 R=vec2(cos(dir),-sin(dir));float sd=dot(o.xy,R)>=0.?1.:-1.;vec2 L=R*sd*d*d*9./(1.+d*.5);float q=dir+(w.y-.5)*.9;
    vec3 v=vec3(m.x+o.x+sin(q)*s+L.x,p.y*1.15+d*d*6./(d+.6),m.y+o.y+cos(q)*s+L.y);c=color*(.72+.28*normalize(normal).y);gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);if(gl_Position.w<7.)gl_Position=vec4(9.,9.,9.,1.);}`, fragmentShader: 'uniform float lit;varying vec3 c;void main(){gl_FragColor=vec4(pow(c,vec3(.6))*lit,1.);}' });
  const flocks = Array.from({ length: 6 }, (_, i) => { const g = birdG(i * 13.7 + 2), m = birdMat.clone(), a = new T.Mesh(g, m), b = new T.Mesh(g, m); a.frustumCulled = b.frustumCulled = false; scene.add(a); under.add(b); pairs.push([a, b]); return a; });

  const warm = [[2.6, 2.0, 1.45], [1.7, 1.4, 1.1]].map(c => { const m = mat.clone(); m.color.setRGB(...c); return m; }); // 宿の明かりに照らされた人
  // 花火。空と水面に同じ形を描く
  const FN = 12, FP = 110, fpos = new Float32Array(FN * FP * 3), fdat = new Float32Array(FN * FP * 4), fcol = new Float32Array(FN * FP * 3); { const c = [[1, .78, .32], [1, .36, .30], [.45, .85, 1], [1, .62, .85], [.62, 1, .66]];
    for (let b = 0; b < FN; b++) { const ox = (rnd(b + 1) - .5) * 34, oy = 17 + rnd(b + 9) * 11, oz = -34 - rnd(b + 20) * 24, w = b * .42 + rnd(b + 40) * .2, k = c[b % 5]; for (let i = 0; i < FP; i++) { const n = b * FP + i, y = 1 - 2 * (i + .5) / FP, r = Math.sqrt(1 - y * y), a = i * 2.39996; fpos.set([r * Math.cos(a), y, r * Math.sin(a)], n * 3); fdat.set([ox, oy, oz, w], n * 4); fcol.set(k, n * 3); } } }
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fpos, 3)); fg.setAttribute('o', new T.BufferAttribute(fdat, 4)); fg.setAttribute('k', new T.BufferAttribute(fcol, 3)); const fire = [1, -1].map(f => { const m = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: 2, uniforms: { t: { value: -1 }, n: { value: 0 }, h: pu.h, f: { value: f } }, vertexShader: 'attribute vec4 o;attribute vec3 k;uniform float t,n,h,f;varying vec4 c;void main(){float q=mod(t-o.w,5.2),s=1.-exp(-q*2.6),e=clamp(1.-q/2.1,0.,1.);vec3 p=o.xyz+position*s*11.;p.y-=q*q*1.1;p.y*=f;c=vec4(mix(k,vec3(1.),exp(-q*5.)),t<o.w||o.w>n?0.:e*e*(.7+.3*sin(q*40.+position.x*50.))*(f>0.?1.:.6));vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=c.a>0.?h*1.0/-v.z:0.;}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb*(1.+exp(-d*5.)),c.a*exp(-d*d*4.)*1.5);}' })); m.frustumCulled = false; m.renderOrder = f > 0 ? -7 : -6; m.visible = false; scene.add(m); return m; });
  let jet = 0, dip = 0, slide = 0, now = 0, yaw = 0, roll = 0, pitch = 0, shake = 0, kick = 0, spin = 0, g = null, party = 0, hop = [], out = [], emit = 0, lastV = 0;
  const cols = { c: new T.Color() };
  const world = {
    lake, scene, camera, renderer,
    size(w, h) { W = w; H = h; camera.aspect = w / h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); pu.h.value = h * ratio; camera.updateProjectionMatrix(); },
    reset(ride) {
      g = ride; yaw = g.h; roll = pitch = shake = kick = 0; if (party) pairs.forEach(p => { if (safe.includes(p[0]) || load.includes(p[0])) { p[0].material = mat; p[1].material = dim; } }); party = 0; fire.forEach(m => { m.visible = false; }); hop = []; out = []; lastV = 0; shown.forEach(p => { p.show(false); p.of = null; p.busy = false; }); safe.forEach(m => { m.visible = false; });
      g.rocks.forEach((o, i) => { const m = rocks[i][0], [a, b] = rocks[i]; a.geometry = b.geometry = (o.kind === 'pile' ? pg : cg)[o.seed > .5 ? 1 : 0]; m.position.set(o.x, 0, o.z); m.rotation.y = o.seed * 20; m.scale.setScalar(o.s * (o.kind === 'pile' ? 1.25 : 1.1)); });
      trails.forEach(r => { r.pts.length = 0; }); jet = dip = slide = 0; g.ramps.forEach((o, i) => { ramps[i][0].position.set(o.x, 0, o.z); ramps[i][0].rotation.y = i; }); g.flocks.forEach((o, i) => flocks[i].position.set(o.x, 0, o.z));
      g.pools.forEach((o, i) => { pools[i].position.set(o.x, .012, o.z); pools[i].scale.set(o.r * 2.3, 1, o.r * 2.3); pools[i].rotation.y = o.seed * 6; });
    },
    boost(why, sec) { kick = why === 'drift' ? Math.min(4, 2.6 + sec) : Math.min(2.6, 1.2 + sec); jet = 1; const bx = Math.sin(g.h), bz = Math.cos(g.h); for (const s of [-1, 1]) spray(g.x + bx * 2 + bz * s, g.z + bz * 2 - bx * s, g.vx * .2 + bz * s * 5, g.vz * .2 - bx * s * 5, 26, 5, .10); },
    gear() { kick = Math.max(kick, 1.1); for (const s of [-1, 1]) spray(g.x + Math.cos(g.h) * s, g.z - Math.sin(g.h) * s, g.vx * .3 + Math.cos(g.h) * s * 6, g.vz * .3 - Math.sin(g.h) * s * 6, 14, 3, .08); },
    land(air) { shake = .35 + air * .5; dip = -.22 - air * .2; for (let i = 0; i < 70; i++) { const a = i / 70 * TAU; spray(g.x + Math.cos(a) * 1.4, g.z + Math.sin(a) * 1.4, Math.cos(a) * 8 + g.vx * .5, Math.sin(a) * 8 + g.vz * .5, 1, 3.5, .12); } },
    picked(p) { kick = Math.max(kick, .5); let r = shown.find(q => q.of === p) || shown.find(q => !q.busy); if (r.busy) { hop = hop.filter(o => o.who !== r); } r.of = p; r.busy = true; hop.push({ x: p.x, z: p.z, t: 0, i: g.aboard - 1, who: r, spin: rnd(p.seed * 99) < .5 ? 1 : -1 }); spray(p.x, p.z, 0, 0, 18, 3); },
    delivered(n) { kick = 1; for (const o of hop) { o.who.show(false); o.who.busy = false; o.who.of = null; } hop = []; for (let i = 0; i < n; i++) { const k = out.length, s = g.z < 0 ? -1 : 1; out.push({ i: k, t: 0, w: i * .09, x: g.x + (Math.random() - .5), z: g.z + (Math.random() - .5), tx: (k % 5 - 2) * 1.5 + (Math.random() - .5) * .5, tz: s * (3.9 + Math.floor(k / 5) * 1.3 + Math.random() * .4) }); } for (let i = 0; i < 40; i++) spray(g.x + (Math.random() - .5) * 4, g.z + (Math.random() - .5) * 4, g.vx * .5, g.vz * .5, 1, 6, .10); },
    bump(k) { shake = .5 + k; spray(g.x - Math.sin(g.h) * 2, g.z - Math.cos(g.h) * 2, 0, 0, 40, 7, .12); }, pool() { shake = .5; for (const s of [-1, 1]) spray(g.x + Math.cos(g.h) * s, g.z - Math.sin(g.h) * s, Math.cos(g.h) * s * 5 + g.vx * .6, -Math.sin(g.h) * s * 5 + g.vz * .6, 60, 6, .13); },
    update(dt, mode = 'play', clock = 0) {
      now += dt; const k = clamp(g.time / DAY), a = k < .55 ? ease(clamp((k - .08) / .42)) : ease(clamp((k - .76) / .24)), dark = clamp((k - .5) / .4), sp = Math.hypot(g.vx, g.vz);
      lake.fade(k < .55 ? 'day' : 'sunset', k < .55 ? 'sunset' : 'night', a);
      const h = lake.haze; const md = 1 - .5 * clamp((k - .25) / .3); mm.color.setRGB(h.x * .70 * md, h.y * .74 * md, h.z * .92 * md); innMat.emissiveIntensity = dark * .34; pu.c.value.set(h.x * .6 + .42, h.y * .6 + .42, h.z * .6 + .42);
      for (const m of [...smokes.flatMap(p => p.map(m => m.material)), poolMat, ringMat, beamMat, headMat]) { m.uniforms.t.value = now; m.uniforms.dark.value = dark; }
      // 車
      const c = car[0], acc = (g.v - lastV) / Math.max(dt, .001); lastV = g.v; const f = 1 - Math.exp(-dt * 7); slide += ((g.drift ? g.steer * .42 : g.steer * .07) - slide) * (1 - Math.exp(-dt * 6)); dip += (0 - dip) * (1 - Math.exp(-dt * 9)); roll += (-g.steer * Math.min(1, sp / 18) * (g.drift ? .13 : .085) - roll) * f; pitch += ((g.y > 0 ? Math.max(-.16, Math.min(.2, g.vy * .028)) : Math.max(-.05, Math.min(.13, acc * .004 + (g.boost > 0 ? .07 : 0)))) - pitch) * f;
      c.position.set(g.x, Math.abs(Math.sin(now * 23)) * .012 * Math.min(1, sp / 15) + (g.wet ? -.16 : 0) - g.aboard * .006 + g.y + dip, g.z); c.rotation.set(pitch, g.h - slide, roll, 'YXZ'); spin -= sp * dt / WHEEL.r; truck.u.night.value = dark; truck.u.rise.value = c.position.y; truck.u.brake.value += ((acc < -6 || g.drift ? 1 : 0) - truck.u.brake.value) * f;
      wheels.forEach((w, i) => { const s = i % 2 ? 1 : -1; w.rotation.set(spin * 1, 0, 0); w.rotation.order = 'YXZ'; w.rotation.y = i < 2 ? -g.steer * .42 : 0; w.scale.x = s; });
      // 遠くで手を振る人は、軽い形で描く
      g.people.forEach((p, i) => { const m = far[i], on = p.state === 0 && !shown.some(s => s.of === p) && Math.hypot(p.x - g.x, p.z - g.z) < 190; m.visible = on; if (on) { m.position.set(p.x, Math.max(0, Math.sin(now * 7 + p.seed * 9)) * .22, p.z); m.rotation.y = Math.atan2(g.x - p.x, g.z - p.z); m.rotation.z = Math.sin(now * 5 + i) * .07; } });
      // 座っている人。揺れに合わせて体が傾く
      load.forEach((m, i) => { m.visible = i < g.aboard - hop.length; m.position.y = SEAT[i][1] + Math.max(0, Math.sin(now * 9 + i * 1.7)) * .035 + Math.max(0, -dip) * .5; m.rotation.z = Math.sin(now * 7 + i * 2) * .05; m.rotation.x = Math.sin(now * 5 + i) * .03; });
      // 飛び乗る。助走して踏み切り、走っている軽トラックの荷台へ弧を描く
      for (const o of hop) {
        o.t += dt; const q = clamp(o.t / .62), a = g.h - slide, [sx, sy, sz, , up] = SEAT[o.i], tx = g.x + Math.cos(a) * sx + Math.sin(a) * sz, tz = g.z - Math.sin(a) * sx + Math.cos(a) * sz, e = q * q * (1.6 - .6 * q), r = o.who;
        r.root.position.set(o.x + (tx - o.x) * e, (sy + g.y) * e + Math.sin(q * Math.PI) * 2.3, o.z + (tz - o.z) * e); r.root.rotation.y = Math.atan2(tx - o.x, tz - o.z) + ease(clamp((q - .35) / .65)) * Math.PI * o.spin;
        const u = Math.sin(q * Math.PI), n = up ? 0 : clamp((q - .6) / .4); r.pose({ armL: 1.2 + u * 1.5, armR: 1.2 + u * 1.5, legL: -.9 * u - 1.45 * n, legR: .6 * u - 1.38 * n, kneeL: 1.2 * u + 1.2 * n, kneeR: .8 * u + 1.1 * n, lean: .2 * (1 - q), spread: .1 }); r.show(true, .6);
        if (q >= 1) { r.show(false); r.of = null; r.busy = false; dip = -.13; world.onLand?.(); }
      }
      hop = hop.filter(o => o.t < .62);
      // 飛び降りて、宿の前へ
      for (const o of out) { if (party) break; o.t += dt; const q = clamp((o.t - o.w) / .8), m = safe[o.i]; if (q <= 0 && o.t < o.w) { m.visible = false; continue; } m.visible = true; const j = q >= 1 ? Math.max(0, Math.sin(now * 7 + o.i * 1.3)) * .22 : 0; m.position.set(o.x + (o.tx - o.x) * q, 1.1 * (1 - q) + Math.sin(q * Math.PI) * 2.4 + j, o.z + (o.tz - o.z) * q); m.rotation.y = Math.atan2(g.x - m.position.x, g.z - m.position.z); }
      head.position.set(g.x - Math.sin(g.h) * 2.3, .03, g.z - Math.cos(g.h) * 2.3); head.rotation.y = g.h; head.visible = dark > .02;
      const lvC = g.level === 2 ? '#ffb030' : '#4fd8ff'; jet = g.boost > 0 ? Math.min(1, jet + dt * 8) : Math.max(0, jet - dt * 4); jetMat.uniforms.p.value = Math.max(jet, g.drift && g.level ? .55 + .2 * Math.sin(now * 40) : 0); if (g.drift || jet < .05) jetMat.uniforms.c.value.set(lvC);
      for (const m of jets) { const a = g.h - slide, l = jet > .05 ? 2.6 + jet * 4.2 : 1.3, x = m.userData.x, z = 2.2 + l / 2; m.visible = jetMat.uniforms.p.value > .02; m.scale.set(.75, 1, l); m.rotation.y = a + Math.PI; m.position.set(g.x + Math.cos(a) * x + Math.sin(a) * z, g.y + .46, g.z - Math.sin(a) * x + Math.cos(a) * z); }
      // 航跡
      for (const r of trails) { const a = g.h - slide, x = g.x + Math.sin(a) * 1.24 + Math.cos(a) * r.s * .72, z = g.z + Math.cos(a) * 1.24 - Math.sin(a) * r.s * .72, l = r.pts[0], m = r.pts[1]; for (const q of r.pts) q.t += dt; if (!m || Math.hypot(m.x - x, m.z - z) > .9) r.pts.unshift({ x, z, t: 0, nx: Math.cos(a), nz: -Math.sin(a), v: g.y > .1 ? 0 : Math.min(1, sp / 20) * (g.drift || g.boost > 0 ? 1 : .6) }); else { l.x = x; l.z = z; } if (r.pts.length > TN) r.pts.length = TN;
        for (let i = 0; i < TN; i++) { const q = r.pts[Math.min(i, r.pts.length - 1)], w = .16 + q.t * .55, al = i < r.pts.length ? q.v * Math.max(0, 1 - q.t / 1.9) * .75 : 0, o = i * 6; r.p[o] = q.x - q.nx * w; r.p[o + 2] = q.z - q.nz * w; r.p[o + 3] = q.x + q.nx * w; r.p[o + 5] = q.z + q.nz * w; r.p[o + 1] = r.p[o + 4] = .02; r.a.set([al, -1, al, 1], i * 4); } r.g.attributes.position.needsUpdate = r.g.attributes.k.needsUpdate = true; }
      if (sp > 4 && g.y < .1) { emit += dt * sp * (g.drift ? 7 : 4); const bx = Math.sin(g.h), bz = Math.cos(g.h); while (emit > 1) { emit--; const s = Math.random() < .5 ? -1 : 1, slip = Math.abs(g.steer); spray(g.x + bx * 1.5 + bz * s * .9, g.z + bz * 1.5 - bx * s * .9, g.vx * .35 + bz * s * (2 + slip * 2), g.vz * .35 - bx * s * (2 + slip * 2), 1, 1.2 + sp * .06 + slip * 2, .045 + sp * .002); } }
      // 人と煙。近い2人だけ、くわしく描く
      const wait = g.people.filter(p => p.state === 0).map(p => [Math.hypot(p.x - camera.position.x, p.z - camera.position.z), p]).sort((u, v) => u[0] - v[0]);
      shown.forEach(p => { const o = p.of; if (o && !p.busy && (o.state !== 0 || !wait.slice(0, 2).some(w => w[1] === o && w[0] < 50))) { p.of = null; p.show(false); } });
      for (const [d, o] of wait.slice(0, 2)) { if (d > 46 || shown.some(p => p.of === o)) continue; const p = shown.find(q => !q.of); if (p) p.of = o; }
      for (const p of shown) { const o = p.of; if (!o || p.busy) continue; const j = Math.max(0, Math.sin(now * 7 + o.seed * 9)); p.root.position.set(o.x, j * .22, o.z); p.root.rotation.y = Math.atan2(g.x - o.x, g.z - o.z); p.pose({ armL: 2.7 + Math.sin(now * 11) * .3, armR: 2.7 - Math.sin(now * 11) * .3, kneeL: (1 - j) * .25, kneeR: (1 - j) * .25, legL: -(1 - j) * .12, legR: -(1 - j) * .12, spread: .1 }); p.show(true, .6); }
      g.people.forEach((p, i) => { const [m, n] = smokes[i], on = p.state === 0, u = m.material.uniforms.k0; // 乗った人の煙は、縮みながらすぐに消える
        u.value = on ? 1 : Math.max(0, u.value - dt * 2.8); m.visible = n.visible = u.value > 0 && !party; if (!on) { const s = m.scale.x / .42 * Math.exp(-dt * 1.2), h = Math.abs(m.scale.y) * Math.exp(-dt * 5); m.scale.set(s * .42, h, 1); n.scale.set(s * .42, -h, 1); return; } const d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z), s = Math.min(34, 5 + d * .26) + d * .05, ry = Math.atan2(camera.position.x - p.x, camera.position.z - p.z), ox = Math.cos(ry) * 1.5, oz = -Math.sin(ry) * 1.5; m.position.set(p.x + ox, 0, p.z + oz); n.position.copy(m.position); m.scale.set(s * .42, s, 1); n.scale.set(s * .42, -s, 1); m.rotation.y = n.rotation.y = ry; });
      beam.visible = !party; beam.rotation.y = Math.atan2(camera.position.x, camera.position.z);
      for (let i = 0; i < N; i++) { if (inf[i * 2] <= 0) continue; const o = i * 3; vel[o + 1] -= 9 * dt; for (let j = 0; j < 3; j++) pos[o + j] += vel[o + j] * dt; if (pos[o + 1] < 0) { pos[o + 1] = 0; vel[o + 1] *= -.2; } inf[i * 2] -= dt * 1.35; }
      geo.attributes.position.needsUpdate = geo.attributes.inf.needsUpdate = true;
      for (let i = 0; i < 6; i++) { const o = g.flocks[i], m = flocks[i], q = m.material.uniforms; q.t.value = now; q.f.value = o.fly < 0 ? 0 : g.time - o.fly; q.dir.value = o.dir; q.lit.value = 1 - dark * .55; m.visible = q.f.value < 14; }
      const fast = clamp((sp - 26) / 42);
      // カメラ。車のうしろから追う。始まりと終わりだけ、回り込む
      const dh = Math.atan2(Math.sin(g.h - yaw), Math.cos(g.h - yaw)); yaw += dh * (1 - Math.exp(-dt * 4.2)); shake *= Math.exp(-dt * 5); kick *= Math.exp(-dt * 4);
      const q = shake * .22, j = () => (Math.random() - .5) * q; let back = 10.2 - fast * 3.2 + kick * 1.0, high = 4.5 - fast * 1.7 + g.y * .5, ang = yaw, look = 11;
      if (mode === 'title') { ang = yaw + .5 + Math.sin(now * .15) * .25; back = 8.6; high = 2.5; look = 2; } if (mode === 'intro') { const e = ease(clamp(clock / 2.9)); ang = yaw + 2.3 * (1 - e); high = 2.2 + 2.5 * e; back = 9 + 1.4 * e; look = 1 + 10 * e; } if (mode === 'end') { ang = yaw + clock * .35; high = 3; look = 3; }
      { const r = Math.hypot(g.x + Math.sin(ang) * back, g.z + Math.cos(ang) * back); high += 5.2 * ease(clamp((10.5 - r) / 3.5)); } // 宿の中へは入らず、屋根の上へよける
      camera.position.set(g.x + Math.sin(ang) * back + j(), high + j() + fast * (Math.random() - .5) * .05, g.z + Math.cos(ang) * back + j()); const lx = g.x - Math.sin(ang) * look, lz = g.z - Math.cos(ang) * look; camera.rotation.set(Math.atan2((mode === 'title' ? -.55 : 1.7) - camera.position.y, Math.hypot(lx - camera.position.x, lz - camera.position.z)), ang, roll * .25, 'YXZ');
      const fov = Math.min(104, 56 + Math.min(sp, 40) * .2 + fast * 30 + kick * 3.4); if (Math.abs(fov - camera.fov) > .02) { camera.fov = fov; camera.updateProjectionMatrix(); }
      // 風の線を、カメラの前から後ろへ流す
      const fx = -Math.sin(ang), fz = -Math.cos(ang), rx = -fz, rz = fx; for (let i = 0; i < WN; i++) { const o = wind[i]; o.t += dt; if (o.t > .5 && mode === 'play' && i < WN * fast) { o.t = Math.random() * .1; const a = Math.random() * TAU, r = 3.2 + Math.random() * 5; o.x = Math.cos(a) * r; o.y = Math.max(.3, 2.4 + Math.sin(a) * r); o.l = 5 + Math.random() * 9; o.d = 42 + Math.random() * 14; }
        const on = o.t < .5 ? fast * Math.sin(Math.min(1, o.t / .5) * Math.PI) * .42 : 0, d = (o.d || 0) - o.t * 95, w = .018 + .02 * fast; for (let e = 0; e < 4; e++) { const q = d + (e > 1 ? o.l : 0), s = (o.x || 0) + (e % 2 ? w : -w); wp.set([camera.position.x + fx * q + rx * s, (o.y || 0) + (e % 2 ? w : -w), camera.position.z + fz * q + rz * s], (i * 4 + e) * 3); wa[i * 4 + e] = e > 1 ? 0 : on; } }
      wgeo.attributes.position.needsUpdate = wgeo.attributes.a.needsUpdate = true;
      if (party) { // 宿の前を、ゆっくり引きながら写す
        party += dt; fire.forEach(m => { m.material.uniforms.t.value = party; }); safe.forEach((m, i) => { if (i < g.home) m.position.y = Math.max(0, Math.sin(now * 7 + i * 1.9)) * .24; });
        const e = ease(clamp(party / 5)); camera.position.set(-2.4 + e * 2.6, 1.5 + e * .5, 21 + e * 5); camera.rotation.set(.13, -.07 + e * .06, 0, 'YXZ'); if (camera.fov !== 56) { camera.fov = 56; camera.updateProjectionMatrix(); }
      }
      hill.position.set(camera.position.x, 0, camera.position.z); hill2.position.copy(hill.position); lake.update(camera, now); sync();
    },
    // 物が画面のどこに見えるか [横, 縦]（0〜1）。見えなければ null
    spot(o, y) { wp2.set(o.x, y, o.z).project(camera); return wp2.z < 1 && Math.abs(wp2.x) < .94 ? [wp2.x * .5 + .5, .5 - wp2.y * .5] : null; },
    render() { scene.updateMatrixWorld(true); renderer.render(scene, camera); },
    // 帰ってきた人が宿の前に並ぶ、終わりの場面。間に合わなかった人も、荷台に乗ったまま着いている
    party() {
      party = 0.001; const n = g.home; for (const o of hop) { o.who.show(false); o.who.busy = false; } hop = []; out = []; jet = slide = dip = roll = pitch = 0; g.x = 3.5; g.z = 9.0; g.h = 2.35; g.v = g.vx = g.vz = g.y = g.boost = g.steer = 0; g.drift = false; trails.forEach(r => { r.pts.length = 0; });
      pairs.forEach(p => { if (safe.includes(p[0]) || load.includes(p[0])) { p[0].material = warm[0]; p[1].material = warm[1]; } });
      safe.forEach((m, i) => { const row = i < 5 ? 0 : 1, c = row ? n - 5 : Math.min(5, n), k = i - row * 5; m.visible = i < n; m.position.set((k - (c - 1) / 2) * .98 - 1.5, 0, 6.6 - row * 1.3); m.rotation.y = (rnd(i + 3) - .5) * .5; });
      const shots = n >= PEOPLE ? 99 : n >= 7 ? 1.4 : -1; fire.forEach(m => { m.visible = shots > 0; m.material.uniforms.n.value = shots; });
    },
    photo() { const c = document.createElement('canvas'); c.width = 720; c.height = Math.round(720 * H / W); world.render(); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c; },
    measure(ms) { if (ms > 100) return; slow += ms; if (++cnt > 45) { if (slow / cnt > 20 && ratio > .75) { ratio *= .82; world.size(W, H); } slow = cnt = 0; } },
  };
  return world;
}
