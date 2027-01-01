// 「最後の一台」の画面。
import * as T from '../vendor/three.slim.js';
import { createLake } from './lake.js';
import { loadPeople } from './people.js';
import { build, cactus, pile } from './skyworld.js';
import { DAY, INN_R } from './ride.js';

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
const PAINT = [.05, .36, .35], CREAM = [.86, .80, .66], DARK = [.035, .037, .045], GLASS = [.05, .08, .12];
function carBody() {
  const k = kit();
  k.slab([[-2.12, .62], [-2.16, .98], [-2.02, 1.1], [-.85, 1.2], [2.1, 1.2], [2.16, 1.05], [2.12, .55], [-1.9, .5]], .88, .86, PAINT, .06);
  k.slab([[-.86, 1.18], [-.28, 1.80], [1.95, 1.80], [2.1, 1.18]], .85, .70, PAINT, .05); k.slab([[-.34, 1.80], [-.22, 1.88], [1.9, 1.88], [2.0, 1.80]], .74, .70, CREAM, .04);
  k.box(0, .50, 0, 1.5, .1, 4.0, [.02, .02, .025]); // 車の底
  const g = (p, c = GLASS) => k.quad(p, c), sx = y => .858 - .15 * (y - 1.18) / .62;
  for (const s of [-1, 1]) for (const [a, b, c, d] of [[-.66, -.27, .45, .45], [.55, .55, 1.2, 1.2], [1.3, 1.3, 1.96, 1.88]]) g([[s * (sx(1.27) + .012), 1.27, a], [s * (sx(1.70) + .012), 1.70, b], [s * (sx(1.70) + .012), 1.70, d], [s * (sx(1.27) + .012), 1.27, c]]);
  g([[-.72, 1.26, -.83], [.72, 1.26, -.83], [.62, 1.74, -.375], [-.62, 1.74, -.375]]); g([[-.68, 1.30, 2.085], [.68, 1.30, 2.085], [.60, 1.70, 1.995], [-.60, 1.70, 1.995]], [.07, .10, .15]);
  k.box(0, .62, -2.2, 1.78, .2, .2, DARK); k.box(0, .6, 2.2, 1.78, .2, .18, DARK); k.box(0, .86, -2.15, 1.0, .22, .06, DARK); // 前後のバンパーと格子
  for (const s of [-1, 1]) for (const z of [-1.35, 1.32]) { k.box(s * .87, 1.0, z, .2, .07, 1.06, DARK, .02); k.box(s * .87, .84, z - .52, .2, .34, .07, DARK, .02); k.box(s * .87, .84, z + .52, .2, .34, .07, DARK, .02); k.box(s * .80, .72, z, .1, .5, .96, [.015, .015, .02]); }
  for (const s of [-1, 1]) { k.box(s * .87, .5, 0, .16, .07, 1.5, DARK, .02); k.box(s * .98, 1.3, -.62, .18, .16, .08, DARK, .02); k.box(s * .55, 1.95, .8, .05, .05, 2.1, DARK, .01); k.box(s * .62, 1.0, 2.15, .02, .02, .02, DARK); }
  for (let i = 0; i < 6; i++) k.box(0, 1.98, -.15 + i * .38, 1.24, .035, .05, DARK, .01); // 屋根の荷台
  k.box(0, .74, 2.24, .42, .13, .02, CREAM, .005); return k.done();
}
function lamps() { const k = kit(); for (const s of [-1, 1]) { k.box(s * .66, .9, -2.17, .26, .2, .06, [1, .93, .72], .02); k.box(s * .77, .98, 2.15, .14, .26, .05, [.95, .06, .03], .02); } return k.done(); }
function wheel(w = .25, R = .42) {
  const b = build(), n = 28, prof = [[-w / 2, .2], [-w / 2, R - .05], [-w / 2 + .05, R], [w / 2 - .05, R], [w / 2, R - .05], [w / 2, .2], [w / 2 - .05, .19], [w / 2 - .06, 0]], rows = [];
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = prof.map(([x, q], j) => { const t = j === 2 || j === 3 ? q - (i % 2) * .022 : q, c = j < 5 ? .035 : j === 5 ? .05 : .42 + .12 * (i % 7 < 3 ? 1 : 0); return b.v(x, Math.cos(a) * t, Math.sin(a) * t, c, c, c * 1.02); }); rows.push(r); if (i) for (let j = 1; j < prof.length; j++) { const p = rows[i - 1]; b.f(p[j - 1], p[j], r[j - 1], p[j], r[j], r[j - 1]); } }
  return b.done();
}
function bags(i) { // 乗った人の荷物。1人につき1つ、屋根に増える
  const k = kit(), C = [[.72, .12, .05], [.90, .58, .08], [.12, .25, .55], [.42, .22, .10], [.30, .45, .16], [.65, .20, .42]][i % 6];
  if (i % 2) { k.box(0, .17, 0, .52, .32, .34, C, .05); k.box(0, .17, .175, .5, .04, .02, C.map(v => v * .5)); k.box(0, .35, 0, .16, .04, .05, DARK, .01); } else { k.box(0, .2, 0, .36, .4, .28, C, .1); k.box(0, .16, .17, .26, .2, .1, C.map(v => v * .75), .04); k.box(0, .44, 0, .46, .13, .15, [.55, .55, .5], .05); }
  return k.done();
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

export async function createRideWorld(canvas, light) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, stencil: true }); const maxRatio = Math.min(devicePixelRatio || 1, light ? 1.5 : 2); let ratio = maxRatio, W = 1, H = 1, slow = 0, cnt = 0;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(66, 1, .2, 1200), [lake, people] = await Promise.all([createLake(scene), loadPeople()]);
  for (const n of ['night', 'sunset', 'day']) { await lake.setTime(n); renderer.initTexture?.(await lake.preload(n)); } lake.setWet(1);
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), dim = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, color: '#a9b6c8' });
  const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), glowDim = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: '#b0a8a0' });
  const under = new T.Group(); under.scale.y = -1; scene.add(under); const pairs = [];
  // 物と、水面に映ったその姿を一緒に作る
  function both(geo, parent = null, lit = false) { const a = new T.Mesh(geo, lit ? glow : mat), b = new T.Mesh(geo, lit ? glowDim : dim); (parent ? parent[0] : scene).add(a); (parent ? parent[1] : under).add(b); const p = [a, b]; pairs.push(p); return p; }
  function group() { const p = [new T.Group(), new T.Group()]; scene.add(p[0]); under.add(p[1]); pairs.push(p); return p; }
  const sync = () => { for (const [a, b] of pairs) { b.position.copy(a.position); b.rotation.copy(a.rotation); b.scale.copy(a.scale); b.visible = a.visible; } };

  // 遠くの山なみ。方角の手がかりにもなる
  const mb = build(); let pr = null; for (let i = 0; i <= 240; i++) { const a = i / 240 * TAU, d = (a - 5.4 + TAU) % TAU, v = Math.max(0, 1 - Math.abs(d - .5) / .42), h = 10 + 9 * Math.sin(a * 3 + 1) + 6 * Math.sin(a * 7) + 3 * Math.sin(a * 23) + 1.5 * Math.sin(a * 61) + 62 * v ** 1.5 + 4 * v * Math.sin(a * 90), y = Math.max(1, h), row = [0, .35, 1].map(k => mb.v(Math.sin(a) * 1000, y * k, Math.cos(a) * 1000, 1 - k * .35, 1 - k * .28, 1 - k * .16)); if (pr) for (let j = 0; j < 2; j++) mb.f(pr[j], row[j], pr[j + 1], row[j], row[j + 1], pr[j + 1]); pr = row; }
  const mg = mb.done(), mm = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, depthTest: false, depthWrite: false }), hill = new T.Mesh(mg, mm), hill2 = new T.Mesh(mg, mm); hill.renderOrder = hill2.renderOrder = -8; hill2.scale.y = -1; hill.frustumCulled = hill2.frustumCulled = false; scene.add(hill, hill2);

  const car = group(); const bodyP = both(carBody(), car), lampP = both(lamps(), car, true), wg = wheel(), wheels = [[-.84, -1.35], [.84, -1.35], [-.84, 1.32], [.84, 1.32]].map(([x, z]) => { const p = both(wg, car); p[0].position.set(x, .42, z); p[0].rotation.y = x < 0 ? Math.PI : 0; return p[0]; });
  const spare = both(wheel(.2, .36), car)[0]; spare.position.set(.12, 1.0, 2.32); spare.rotation.set(0, -Math.PI / 2, 0);
  const load = Array.from({ length: 10 }, (_, i) => { const m = both(bags(i), car)[0]; m.position.set([-.36, .1, .42, -.38, .12, .4, -.3, .2, -.1, .3][i], i < 9 ? 1.99 + (i > 5 ? .36 : 0) : 2.7, [-.02, .1, 0, .75, .8, .72, .3, .4, 1.3, .35][i]); m.rotation.y = rnd(i + 3) * .7 - .35; m.visible = false; return m; });
  const innP = group(); const innMat = mat.clone(); innMat.emissive.set('#ff9a3c'); both(inn(), innP)[0].material = innMat; both(windows(), innP, true);
  const pg = [pile(.3), pile(.8)], cg = [cactus(.15), cactus(.75)], rocks = Array.from({ length: 46 }, () => both(pg[0])), shown = Array.from({ length: 2 }, (_, i) => people.person(i ? 'm' : 'w', scene, lake));

  // 煙・光・水たまり。どれも1枚の板に描く
  const S = (frag, u = {}, add = false) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? 2 : 1, uniforms: { t: { value: 0 }, dark: { value: 0 }, ...u }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float t,dark;float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}' + frag });
  const plane = new T.PlaneGeometry(1, 1), up = new T.PlaneGeometry(1, 1).translate(0, .5, 0), flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const smokeMat = S(`uniform float flip;void main(){float y=q.y,c=.5+(.16*y*y)+.07*y*sin(y*7.-t*1.2);float w=.055+.24*y;float n=ns(vec2(q.x*7.,y*9.-t*1.5))*.6+ns(vec2(q.x*16.,y*21.-t*2.6))*.4;float a=(1.-smoothstep(w*.35,w,abs(q.x-c)+(.5-n)*w*.9))*(1.-smoothstep(.45,1.,y));
    vec3 k=mix(vec3(.95,.16,.07),vec3(.80,.22,.16),y)*(.62+.6*n)*(1.-dark*.45*y);float g=exp(-length(vec2((q.x-.5)*9.,y*42.))*1.3);k=mix(k,vec3(1.,.72,.4),clamp(g*1.6,0.,1.));gl_FragColor=vec4(k,clamp(a*.9+g,0.,1.)*mix(1.,.45,flip));}`, { flip: { value: 0 } }), smokeMat2 = smokeMat.clone(); smokeMat2.uniforms.flip.value = 1;
  const smokes = Array.from({ length: 10 }, () => { const a = new T.Mesh(up, smokeMat), b = new T.Mesh(up, smokeMat2); a.renderOrder = 3; b.renderOrder = 2; scene.add(a, b); return [a, b]; });
  const poolMat = S('void main(){vec2 p=q*2.-1.;float a=atan(p.y,p.x),r=length(p)*(1.+.09*sin(a*3.+1.)+.05*sin(a*7.));float e=1.-smoothstep(.80,.90,r),rim=smoothstep(.76,.86,r)*(1.-smoothstep(.90,1.,r));vec3 c=mix(vec3(.05,.34,.40),vec3(.0,.07,.13),1.-smoothstep(.2,.85,r));c=mix(c,vec3(.93,.96,.97),rim);c*=1.-dark*.72;gl_FragColor=vec4(c,max(e*.86,rim*.85));}'), pools = Array.from({ length: 22 }, () => { const m = new T.Mesh(flat, poolMat); m.renderOrder = 1; scene.add(m); return m; });
  const ringMat = S('void main(){float r=length(q*2.-1.);float a=exp(-pow((r-.94)/.025,2.))*(.65+.35*sin(t*4.))+.20*smoothstep(.5,.95,r)*step(r,.95);gl_FragColor=vec4(1.,.78,.34,a*.9);}'), ring = new T.Mesh(flat, ringMat); ring.scale.set(INN_R * 2, 1, INN_R * 2); ring.position.y = .02; ring.renderOrder = 1; scene.add(ring);
  const beamMat = S('void main(){float a=exp(-pow((q.x-.5)*7.,2.))*(1.-q.y)*(.30+.45*dark);gl_FragColor=vec4(1.,.80,.42,a);}', {}, true), beam = new T.Mesh(up, beamMat); beam.scale.set(9, 75, 1); beam.renderOrder = 4; scene.add(beam);
  const headMat = S('void main(){float y=1.-q.y,w=.10+.36*y;float a=(1.-smoothstep(w*.5,w,abs(q.x-.5)))*exp(-y*3.2)*(1.-y)*(1.-y)*smoothstep(0.,.06,y);gl_FragColor=vec4(1.,.90,.64,a*dark*.8);}', {}, true), headG = new T.PlaneGeometry(1, 1).translate(0, -.5, 0).rotateX(Math.PI / 2), head = new T.Mesh(headG, headMat); head.scale.set(22, 1, 60); head.renderOrder = 2; scene.add(head);

  // 水しぶき
  const N = 600, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), inf = new Float32Array(N * 2), geo = new T.BufferGeometry(); let pi = 0; geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('inf', new T.BufferAttribute(inf, 2)); const pu = { h: { value: 800 }, c: { value: new T.Vector3(1, 1, 1) } };
  const drops = new T.Points(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pu, vertexShader: 'attribute vec2 inf;uniform float h;varying float a;void main(){a=inf.x;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=a>0.?min(90.,h*inf.y*(1.6-a)/-p.z):0.;}', fragmentShader: 'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.||a<=0.)discard;gl_FragColor=vec4(c,(1.-d*d)*a*.55);}' })); drops.frustumCulled = false; drops.renderOrder = 5; scene.add(drops);
  function spray(x, z, vx, vz, n, pow, size = .07) { for (let i = 0; i < n; i++) { const k = pi++ % N; pos.set([x + (Math.random() - .5) * .3, .05, z + (Math.random() - .5) * .3], k * 3); vel.set([vx + (Math.random() - .5) * pow, .8 + Math.random() * pow * .7, vz + (Math.random() - .5) * pow], k * 3); inf.set([.5 + Math.random() * .5, size * (.6 + Math.random() * .8)], k * 2); } }

  let now = 0, yaw = 0, roll = 0, pitch = 0, shake = 0, kick = 0, spin = 0, g = null, hop = [], emit = 0, lastV = 0;
  const cols = { c: new T.Color() };
  const world = {
    lake, scene, camera, renderer,
    size(w, h) { W = w; H = h; camera.aspect = w / h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); pu.h.value = h * ratio; camera.updateProjectionMatrix(); },
    reset(ride) {
      g = ride; yaw = g.h; roll = pitch = shake = kick = 0; hop = []; lastV = 0; shown.forEach(p => { p.show(false); p.of = null; });
      g.rocks.forEach((o, i) => { const m = rocks[i][0], [a, b] = rocks[i]; a.geometry = b.geometry = (o.kind === 'pile' ? pg : cg)[o.seed > .5 ? 1 : 0]; m.position.set(o.x, 0, o.z); m.rotation.y = o.seed * 20; m.scale.setScalar(o.s * (o.kind === 'pile' ? 1.25 : 1.1)); });
      g.pools.forEach((o, i) => { pools[i].position.set(o.x, .012, o.z); pools[i].scale.set(o.r * 2.3, 1, o.r * 2.3); pools[i].rotation.y = o.seed * 6; });
    },
    picked(p) { kick = -.6; hop.push({ x: p.x, z: p.z, t: 0, i: g.aboard - 1 }); spray(p.x, p.z, 0, 0, 14, 3); },
    delivered() { kick = 1; for (let i = 0; i < 40; i++) spray(g.x + (Math.random() - .5) * 4, g.z + (Math.random() - .5) * 4, g.vx * .5, g.vz * .5, 1, 6, .10); },
    bump(k) { shake = .5 + k; spray(g.x - Math.sin(g.h) * 2, g.z - Math.cos(g.h) * 2, 0, 0, 40, 7, .12); }, pool() { shake = .5; for (const s of [-1, 1]) spray(g.x + Math.cos(g.h) * s, g.z - Math.sin(g.h) * s, Math.cos(g.h) * s * 5 + g.vx * .6, -Math.sin(g.h) * s * 5 + g.vz * .6, 60, 6, .13); },
    update(dt, mode = 'play', clock = 0) {
      now += dt; const k = clamp(g.time / DAY), a = k < .55 ? ease(clamp((k - .08) / .42)) : ease(clamp((k - .76) / .24)), dark = clamp((k - .5) / .4), sp = Math.hypot(g.vx, g.vz);
      lake.fade(k < .55 ? 'day' : 'sunset', k < .55 ? 'sunset' : 'night', a);
      const h = lake.haze; const md = 1 - .5 * clamp((k - .25) / .3); mm.color.setRGB(h.x * .70 * md, h.y * .74 * md, h.z * .92 * md); innMat.emissiveIntensity = dark * .34; pu.c.value.set(h.x * .6 + .42, h.y * .6 + .42, h.z * .6 + .42);
      for (const m of [smokeMat, smokeMat2, poolMat, ringMat, beamMat, headMat]) { m.uniforms.t.value = now; m.uniforms.dark.value = dark; }
      // 車
      const c = car[0], acc = (g.v - lastV) / Math.max(dt, .001); lastV = g.v; const f = 1 - Math.exp(-dt * 7); roll += (-g.steer * Math.min(1, sp / 18) * .085 - roll) * f; pitch += (Math.max(-.05, Math.min(.05, acc * .004)) - pitch) * f;
      c.position.set(g.x, Math.abs(Math.sin(now * 23)) * .012 * Math.min(1, sp / 15) + (g.wet ? -.16 : 0) - g.aboard * .006, g.z); c.rotation.set(pitch, g.h, roll, 'YXZ'); spin -= sp * dt / .42;
      wheels.forEach((w, i) => { const s = i % 2 ? 1 : -1; w.rotation.set(spin * 1, 0, 0); w.rotation.order = 'YXZ'; w.rotation.y = i < 2 ? -g.steer * .42 : 0; w.scale.x = s; });
      load.forEach((m, i) => { const q = hop.find(o => o.i === i); m.visible = i < g.aboard && !(q && q.t < .55); if (q) m.scale.setScalar(Math.min(1, .5 + clamp((q.t - .55) / .18) * .5)); else m.scale.setScalar(1); });
      head.position.set(g.x - Math.sin(g.h) * 2.3, .03, g.z - Math.cos(g.h) * 2.3); head.rotation.y = g.h; head.visible = dark > .02;
      if (sp > 4) { emit += dt * sp * 4; const bx = Math.sin(g.h), bz = Math.cos(g.h); while (emit > 1) { emit--; const s = Math.random() < .5 ? -1 : 1, slip = Math.abs(g.steer); spray(g.x + bx * 1.5 + bz * s * .9, g.z + bz * 1.5 - bx * s * .9, g.vx * .35 + bz * s * (2 + slip * 2), g.vz * .35 - bx * s * (2 + slip * 2), 1, 1.2 + sp * .06 + slip * 2, .045 + sp * .002); } }
      // 人と煙。近い2人だけ、くわしく描く
      const wait = g.people.filter(p => p.state === 0).map(p => [Math.hypot(p.x - camera.position.x, p.z - camera.position.z), p]).sort((u, v) => u[0] - v[0]);
      shown.forEach(p => { const o = p.of; if (o && (o.state !== 0 || !wait.slice(0, 2).some(w => w[1] === o))) { p.of = null; p.show(false); } });
      for (const [d, o] of wait.slice(0, 2)) { if (d > 170 || shown.some(p => p.of === o)) continue; const p = shown.find(q => !q.of); if (p) p.of = o; }
      for (const p of shown) { const o = p.of; if (!o) continue; const j = Math.max(0, Math.sin(now * 7 + o.seed * 9)); p.root.position.set(o.x, j * .22, o.z); p.root.rotation.y = Math.atan2(g.x - o.x, g.z - o.z); p.pose({ armL: 2.7 + Math.sin(now * 11) * .3, armR: 2.7 - Math.sin(now * 11) * .3, kneeL: (1 - j) * .25, kneeR: (1 - j) * .25, legL: -(1 - j) * .12, legR: -(1 - j) * .12, spread: .1 }); p.show(true, .6); }
      g.people.forEach((p, i) => { const [m, n] = smokes[i], on = p.state === 0; m.visible = n.visible = on; if (!on) return; const d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z), s = Math.min(34, 5 + d * .26) + d * .05, ry = Math.atan2(camera.position.x - p.x, camera.position.z - p.z), ox = Math.cos(ry) * 1.5, oz = -Math.sin(ry) * 1.5; m.position.set(p.x + ox, 0, p.z + oz); n.position.copy(m.position); m.scale.set(s * .42, s, 1); n.scale.set(s * .42, -s, 1); m.rotation.y = n.rotation.y = ry; });
      for (const o of hop) o.t += dt; hop = hop.filter(o => o.t < 1);
      beam.rotation.y = Math.atan2(camera.position.x, camera.position.z);
      for (let i = 0; i < N; i++) { if (inf[i * 2] <= 0) continue; const o = i * 3; vel[o + 1] -= 9 * dt; for (let j = 0; j < 3; j++) pos[o + j] += vel[o + j] * dt; if (pos[o + 1] < 0) { pos[o + 1] = 0; vel[o + 1] *= -.2; } inf[i * 2] -= dt * 1.35; }
      geo.attributes.position.needsUpdate = geo.attributes.inf.needsUpdate = true;
      // カメラ。車のうしろから追う。始まりと終わりだけ、回り込む
      const dh = Math.atan2(Math.sin(g.h - yaw), Math.cos(g.h - yaw)); yaw += dh * (1 - Math.exp(-dt * 4.2)); shake *= Math.exp(-dt * 5); kick *= Math.exp(-dt * 4);
      const q = shake * .22, j = () => (Math.random() - .5) * q; let back = 10.4 + sp * .07, high = 4.7, ang = yaw, look = 11;
      if (mode === 'title') { ang = yaw + .5 + Math.sin(now * .15) * .25; back = 8.6; high = 2.5; look = 2; } if (mode === 'intro') { const e = ease(clamp(clock / 4)); ang = yaw + 2.3 * (1 - e); high = 2.2 + 2.5 * e; back = 9 + 1.4 * e; look = 1 + 10 * e; } if (mode === 'end') { ang = yaw + clock * .35; high = 3; look = 3; }
      camera.position.set(g.x + Math.sin(ang) * back + j(), high + j(), g.z + Math.cos(ang) * back + j()); const lx = g.x - Math.sin(ang) * look, lz = g.z - Math.cos(ang) * look; camera.rotation.set(Math.atan2(1.7 - camera.position.y, Math.hypot(lx - camera.position.x, lz - camera.position.z)), ang, roll * .25, 'YXZ');
      const fov = 62 + sp * .28 + kick * 2; if (Math.abs(fov - camera.fov) > .02) { camera.fov = fov; camera.updateProjectionMatrix(); }
      hill.position.set(camera.position.x, 0, camera.position.z); hill2.position.copy(hill.position); lake.update(camera, now); sync();
    },
    render() { scene.updateMatrixWorld(true); renderer.render(scene, camera); },
    photo() { const c = document.createElement('canvas'); c.width = 720; c.height = Math.round(720 * H / W); world.render(); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c; },
    measure(ms) { if (ms > 100) return; slow += ms; if (++cnt > 45) { if (slow / cnt > 20 && ratio > .75) { ratio *= .82; world.size(W, H); } slow = cnt = 0; } },
  };
  return world;
}
