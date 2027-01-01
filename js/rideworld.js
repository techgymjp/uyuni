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
  // 屋根の荷台に座る人たち。外を向いて足を下ろし、手を振る。宿に着いた人は、宿の前で喜ぶ
  const sit = [['w', 1], ['m', 1], ['w', 0], ['m', 0]].map(([k, up]) => people.bake(k, { legL: -1.45, legR: -1.38, kneeL: 1.25, kneeR: 1.15, armL: up ? 2.75 : .5, foreL: up ? .25 : 0, armR: up ? .55 : 2.6, foreR: up ? 0 : .3, spread: .08, lean: .1, nod: -.1 })), stand = ['w', 'm'].map(k => people.bake(k, { armL: 2.6, armR: 2.75, foreL: .2, foreR: .15, spread: .12 }));
  const SEAT = [[-.27, 1.62, 0], [.27, 1.62, 0], [-.42, .9, -1], [.42, .9, 1], [-.42, .38, -1], [.42, .38, 1], [-.42, 1.38, -1], [.42, 1.38, 1], [-.24, -.02, 2], [.24, -.02, 2]];
  const load = SEAT.map(([x, z, d], i) => { const m = both(sit[i % 4], car)[0]; m.position.set(x, 2.06 - people.hip + .07, z); m.rotation.y = d * Math.PI / 2; m.visible = false; return m; });
  const far = SEAT.map((_, i) => both(stand[i % 2])[0]);
  const safe = SEAT.map((_, i) => { const m = both(stand[i % 2])[0]; m.visible = false; return m; });
  const innP = group(); const innMat = mat.clone(); innMat.emissive.set('#ff9a3c'); both(inn(), innP)[0].material = innMat; both(windows(), innP, true);
  const pg = [pile(.3), pile(.8)], cg = [cactus(.15), cactus(.75)], rocks = Array.from({ length: 46 }, () => both(pg[0])), shown = Array.from({ length: 2 }, (_, i) => people.person(i ? 'm' : 'w', scene, lake));

  const pc = { value: new T.Vector3(1, 1, 1) };
  // 煙・光・水たまり。どれも1枚の板に描く
  const S = (frag, u = {}, add = false) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? 2 : 1, uniforms: { t: { value: 0 }, dark: { value: 0 }, ...u }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float t,dark;float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}' + frag });
  const plane = new T.PlaneGeometry(1, 1), up = new T.PlaneGeometry(1, 1).translate(0, .5, 0), flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const smokeMat = S(`uniform float flip;void main(){float y=q.y,c=.5+(.16*y*y)+.07*y*sin(y*7.-t*1.2);float w=.055+.24*y;float n=ns(vec2(q.x*7.,y*9.-t*1.5))*.6+ns(vec2(q.x*16.,y*21.-t*2.6))*.4;float a=(1.-smoothstep(w*.35,w,abs(q.x-c)+(.5-n)*w*.9))*(1.-smoothstep(.45,1.,y));
    vec3 k=mix(vec3(.95,.16,.07),vec3(.80,.22,.16),y)*(.62+.6*n)*(1.-dark*.45*y);float g=exp(-length(vec2((q.x-.5)*9.,y*42.))*1.3);k=mix(k,vec3(1.,.72,.4),clamp(g*1.6,0.,1.));gl_FragColor=vec4(k,clamp(a*.9+g,0.,1.)*mix(1.,.45,flip));}`, { flip: { value: 0 } }), smokeMat2 = smokeMat.clone(); smokeMat2.uniforms.flip.value = 1;
  const smokes = Array.from({ length: 10 }, () => { const a = new T.Mesh(up, smokeMat), b = new T.Mesh(up, smokeMat2); a.renderOrder = 3; b.renderOrder = 2; scene.add(a, b); return [a, b]; });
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
  const WN = 46, wp = new Float32Array(WN * 12), wa = new Float32Array(WN * 4), wind = Array.from({ length: WN }, () => ({ t: 9, l: 0 })), wgeo = new T.BufferGeometry(); wgeo.setAttribute('position', new T.BufferAttribute(wp, 3)); wgeo.setAttribute('a', new T.BufferAttribute(wa, 1)); { const ix = []; for (let i = 0; i < WN; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); wgeo.setIndex(ix); }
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

  let jet = 0, dip = 0, slide = 0, now = 0, yaw = 0, roll = 0, pitch = 0, shake = 0, kick = 0, spin = 0, g = null, hop = [], out = [], emit = 0, lastV = 0;
  const cols = { c: new T.Color() };
  const world = {
    lake, scene, camera, renderer,
    size(w, h) { W = w; H = h; camera.aspect = w / h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); pu.h.value = h * ratio; camera.updateProjectionMatrix(); },
    reset(ride) {
      g = ride; yaw = g.h; roll = pitch = shake = kick = 0; hop = []; out = []; lastV = 0; shown.forEach(p => { p.show(false); p.of = null; p.busy = false; }); safe.forEach(m => { m.visible = false; });
      g.rocks.forEach((o, i) => { const m = rocks[i][0], [a, b] = rocks[i]; a.geometry = b.geometry = (o.kind === 'pile' ? pg : cg)[o.seed > .5 ? 1 : 0]; m.position.set(o.x, 0, o.z); m.rotation.y = o.seed * 20; m.scale.setScalar(o.s * (o.kind === 'pile' ? 1.25 : 1.1)); });
      trails.forEach(r => { r.pts.length = 0; }); jet = dip = slide = 0; g.ramps.forEach((o, i) => { ramps[i][0].position.set(o.x, 0, o.z); ramps[i][0].rotation.y = i; }); g.flocks.forEach((o, i) => flocks[i].position.set(o.x, 0, o.z));
      g.pools.forEach((o, i) => { pools[i].position.set(o.x, .012, o.z); pools[i].scale.set(o.r * 2.3, 1, o.r * 2.3); pools[i].rotation.y = o.seed * 6; });
    },
    boost(why, sec) { kick = Math.min(3.2, 1.6 + sec); jet = 1; const bx = Math.sin(g.h), bz = Math.cos(g.h); for (const s of [-1, 1]) spray(g.x + bx * 2 + bz * s, g.z + bz * 2 - bx * s, g.vx * .2 + bz * s * 5, g.vz * .2 - bx * s * 5, 26, 5, .10); },
    gear() { kick = Math.max(kick, 1.1); for (const s of [-1, 1]) spray(g.x + Math.cos(g.h) * s, g.z - Math.sin(g.h) * s, g.vx * .3 + Math.cos(g.h) * s * 6, g.vz * .3 - Math.sin(g.h) * s * 6, 14, 3, .08); },
    land(air) { shake = .35 + air * .5; dip = -.22 - air * .2; for (let i = 0; i < 70; i++) { const a = i / 70 * TAU; spray(g.x + Math.cos(a) * 1.4, g.z + Math.sin(a) * 1.4, Math.cos(a) * 8 + g.vx * .5, Math.sin(a) * 8 + g.vz * .5, 1, 3.5, .12); } },
    picked(p) { kick = Math.max(kick, .5); let r = shown.find(q => q.of === p) || shown.find(q => !q.busy); if (r.busy) { hop = hop.filter(o => o.who !== r); } r.of = p; r.busy = true; hop.push({ x: p.x, z: p.z, t: 0, i: g.aboard - 1, who: r, spin: rnd(p.seed * 99) < .5 ? 1 : -1 }); spray(p.x, p.z, 0, 0, 18, 3); },
    delivered(n) { kick = 1; for (const o of hop) { o.who.show(false); o.who.busy = false; o.who.of = null; } hop = []; for (let i = 0; i < n; i++) { const k = out.length, s = g.z < 0 ? -1 : 1; out.push({ i: k, t: 0, w: i * .09, x: g.x + (Math.random() - .5), z: g.z + (Math.random() - .5), tx: (k % 5 - 2) * 1.5 + (Math.random() - .5) * .5, tz: s * (3.9 + Math.floor(k / 5) * 1.3 + Math.random() * .4) }); } for (let i = 0; i < 40; i++) spray(g.x + (Math.random() - .5) * 4, g.z + (Math.random() - .5) * 4, g.vx * .5, g.vz * .5, 1, 6, .10); },
    bump(k) { shake = .5 + k; spray(g.x - Math.sin(g.h) * 2, g.z - Math.cos(g.h) * 2, 0, 0, 40, 7, .12); }, pool() { shake = .5; for (const s of [-1, 1]) spray(g.x + Math.cos(g.h) * s, g.z - Math.sin(g.h) * s, Math.cos(g.h) * s * 5 + g.vx * .6, -Math.sin(g.h) * s * 5 + g.vz * .6, 60, 6, .13); },
    update(dt, mode = 'play', clock = 0) {
      now += dt; const k = clamp(g.time / DAY), a = k < .55 ? ease(clamp((k - .08) / .42)) : ease(clamp((k - .76) / .24)), dark = clamp((k - .5) / .4), sp = Math.hypot(g.vx, g.vz);
      lake.fade(k < .55 ? 'day' : 'sunset', k < .55 ? 'sunset' : 'night', a);
      const h = lake.haze; const md = 1 - .5 * clamp((k - .25) / .3); mm.color.setRGB(h.x * .70 * md, h.y * .74 * md, h.z * .92 * md); innMat.emissiveIntensity = dark * .34; pu.c.value.set(h.x * .6 + .42, h.y * .6 + .42, h.z * .6 + .42);
      for (const m of [smokeMat, smokeMat2, poolMat, ringMat, beamMat, headMat]) { m.uniforms.t.value = now; m.uniforms.dark.value = dark; }
      // 車
      const c = car[0], acc = (g.v - lastV) / Math.max(dt, .001); lastV = g.v; const f = 1 - Math.exp(-dt * 7); slide += ((g.drift ? g.steer * .42 : g.steer * .07) - slide) * (1 - Math.exp(-dt * 6)); dip += (0 - dip) * (1 - Math.exp(-dt * 9)); roll += (-g.steer * Math.min(1, sp / 18) * (g.drift ? .13 : .085) - roll) * f; pitch += ((g.y > 0 ? Math.max(-.16, Math.min(.2, g.vy * .028)) : Math.max(-.05, Math.min(.09, acc * .004 + (g.boost > 0 ? .035 : 0)))) - pitch) * f;
      c.position.set(g.x, Math.abs(Math.sin(now * 23)) * .012 * Math.min(1, sp / 15) + (g.wet ? -.16 : 0) - g.aboard * .006 + g.y + dip, g.z); c.rotation.set(pitch, g.h - slide, roll, 'YXZ'); spin -= sp * dt / .42;
      wheels.forEach((w, i) => { const s = i % 2 ? 1 : -1; w.rotation.set(spin * 1, 0, 0); w.rotation.order = 'YXZ'; w.rotation.y = i < 2 ? -g.steer * .42 : 0; w.scale.x = s; });
      // 遠くで手を振る人は、軽い形で描く
      g.people.forEach((p, i) => { const m = far[i], on = p.state === 0 && !shown.some(s => s.of === p) && Math.hypot(p.x - g.x, p.z - g.z) < 190; m.visible = on; if (on) { m.position.set(p.x, Math.max(0, Math.sin(now * 7 + p.seed * 9)) * .22, p.z); m.rotation.y = Math.atan2(g.x - p.x, g.z - p.z); m.rotation.z = Math.sin(now * 5 + i) * .07; } });
      // 座っている人。揺れに合わせて体が傾く
      load.forEach((m, i) => { m.visible = i < g.aboard - hop.length; m.position.y = 2.06 - people.hip + .07 + Math.max(0, Math.sin(now * 9 + i * 1.7)) * .035 + Math.max(0, -dip) * .5; m.rotation.z = Math.sin(now * 7 + i * 2) * .05; m.rotation.x = Math.sin(now * 5 + i) * .03; });
      // 飛び乗る。助走して踏み切り、走っている車の屋根へ弧を描く
      for (const o of hop) {
        o.t += dt; const q = clamp(o.t / .62), a = g.h - slide, [sx, sz] = SEAT[o.i], tx = g.x + Math.cos(a) * sx + Math.sin(a) * sz, tz = g.z - Math.sin(a) * sx + Math.cos(a) * sz, e = q * q * (1.6 - .6 * q), r = o.who;
        r.root.position.set(o.x + (tx - o.x) * e, (2.06 - people.hip + g.y) * e + Math.sin(q * Math.PI) * 2.3, o.z + (tz - o.z) * e); r.root.rotation.y = Math.atan2(tx - o.x, tz - o.z) + ease(clamp((q - .35) / .65)) * Math.PI * o.spin;
        const u = Math.sin(q * Math.PI), n = clamp((q - .6) / .4); r.pose({ armL: 1.2 + u * 1.5, armR: 1.2 + u * 1.5, legL: -.9 * u - 1.45 * n, legR: .6 * u - 1.38 * n, kneeL: 1.2 * u + 1.2 * n, kneeR: .8 * u + 1.1 * n, lean: .2 * (1 - q), spread: .1 }); r.show(true, .6);
        if (q >= 1) { r.show(false); r.of = null; r.busy = false; dip = -.13; world.onLand?.(); }
      }
      hop = hop.filter(o => o.t < .62);
      // 飛び降りて、宿の前へ
      for (const o of out) { o.t += dt; const q = clamp((o.t - o.w) / .8), m = safe[o.i]; if (q <= 0 && o.t < o.w) { m.visible = false; continue; } m.visible = true; const j = q >= 1 ? Math.max(0, Math.sin(now * 7 + o.i * 1.3)) * .22 : 0; m.position.set(o.x + (o.tx - o.x) * q, 1.1 * (1 - q) + Math.sin(q * Math.PI) * 2.4 + j, o.z + (o.tz - o.z) * q); m.rotation.y = Math.atan2(g.x - m.position.x, g.z - m.position.z); }
      head.position.set(g.x - Math.sin(g.h) * 2.3, .03, g.z - Math.cos(g.h) * 2.3); head.rotation.y = g.h; head.visible = dark > .02;
      const lvC = g.level === 2 ? '#ffb030' : '#4fd8ff'; jet = g.boost > 0 ? Math.min(1, jet + dt * 8) : Math.max(0, jet - dt * 4); jetMat.uniforms.p.value = Math.max(jet, g.drift && g.level ? .55 + .2 * Math.sin(now * 40) : 0); if (g.drift || jet < .05) jetMat.uniforms.c.value.set(lvC);
      for (const m of jets) { const a = g.h - slide, l = jet > .05 ? 2.6 + jet * 2.4 : 1.3, x = m.userData.x, z = 2.2 + l / 2; m.visible = jetMat.uniforms.p.value > .02; m.scale.set(.75, 1, l); m.rotation.y = a + Math.PI; m.position.set(g.x + Math.cos(a) * x + Math.sin(a) * z, g.y + .46, g.z - Math.sin(a) * x + Math.cos(a) * z); }
      // 航跡
      for (const r of trails) { const a = g.h - slide, x = g.x + Math.sin(a) * 1.4 + Math.cos(a) * r.s * .84, z = g.z + Math.cos(a) * 1.4 - Math.sin(a) * r.s * .84, l = r.pts[0], m = r.pts[1]; for (const q of r.pts) q.t += dt; if (!m || Math.hypot(m.x - x, m.z - z) > .9) r.pts.unshift({ x, z, t: 0, nx: Math.cos(a), nz: -Math.sin(a), v: g.y > .1 ? 0 : Math.min(1, sp / 20) * (g.drift || g.boost > 0 ? 1 : .6) }); else { l.x = x; l.z = z; } if (r.pts.length > TN) r.pts.length = TN;
        for (let i = 0; i < TN; i++) { const q = r.pts[Math.min(i, r.pts.length - 1)], w = .16 + q.t * .55, al = i < r.pts.length ? q.v * Math.max(0, 1 - q.t / 1.9) * .75 : 0, o = i * 6; r.p[o] = q.x - q.nx * w; r.p[o + 2] = q.z - q.nz * w; r.p[o + 3] = q.x + q.nx * w; r.p[o + 5] = q.z + q.nz * w; r.p[o + 1] = r.p[o + 4] = .02; r.a.set([al, -1, al, 1], i * 4); } r.g.attributes.position.needsUpdate = r.g.attributes.k.needsUpdate = true; }
      if (sp > 4 && g.y < .1) { emit += dt * sp * (g.drift ? 7 : 4); const bx = Math.sin(g.h), bz = Math.cos(g.h); while (emit > 1) { emit--; const s = Math.random() < .5 ? -1 : 1, slip = Math.abs(g.steer); spray(g.x + bx * 1.5 + bz * s * .9, g.z + bz * 1.5 - bx * s * .9, g.vx * .35 + bz * s * (2 + slip * 2), g.vz * .35 - bx * s * (2 + slip * 2), 1, 1.2 + sp * .06 + slip * 2, .045 + sp * .002); } }
      // 人と煙。近い2人だけ、くわしく描く
      const wait = g.people.filter(p => p.state === 0).map(p => [Math.hypot(p.x - camera.position.x, p.z - camera.position.z), p]).sort((u, v) => u[0] - v[0]);
      shown.forEach(p => { const o = p.of; if (o && !p.busy && (o.state !== 0 || !wait.slice(0, 2).some(w => w[1] === o && w[0] < 50))) { p.of = null; p.show(false); } });
      for (const [d, o] of wait.slice(0, 2)) { if (d > 46 || shown.some(p => p.of === o)) continue; const p = shown.find(q => !q.of); if (p) p.of = o; }
      for (const p of shown) { const o = p.of; if (!o || p.busy) continue; const j = Math.max(0, Math.sin(now * 7 + o.seed * 9)); p.root.position.set(o.x, j * .22, o.z); p.root.rotation.y = Math.atan2(g.x - o.x, g.z - o.z); p.pose({ armL: 2.7 + Math.sin(now * 11) * .3, armR: 2.7 - Math.sin(now * 11) * .3, kneeL: (1 - j) * .25, kneeR: (1 - j) * .25, legL: -(1 - j) * .12, legR: -(1 - j) * .12, spread: .1 }); p.show(true, .6); }
      g.people.forEach((p, i) => { const [m, n] = smokes[i], on = p.state === 0; m.visible = n.visible = on; if (!on) return; const d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z), s = Math.min(34, 5 + d * .26) + d * .05, ry = Math.atan2(camera.position.x - p.x, camera.position.z - p.z), ox = Math.cos(ry) * 1.5, oz = -Math.sin(ry) * 1.5; m.position.set(p.x + ox, 0, p.z + oz); n.position.copy(m.position); m.scale.set(s * .42, s, 1); n.scale.set(s * .42, -s, 1); m.rotation.y = n.rotation.y = ry; });
      beam.rotation.y = Math.atan2(camera.position.x, camera.position.z);
      for (let i = 0; i < N; i++) { if (inf[i * 2] <= 0) continue; const o = i * 3; vel[o + 1] -= 9 * dt; for (let j = 0; j < 3; j++) pos[o + j] += vel[o + j] * dt; if (pos[o + 1] < 0) { pos[o + 1] = 0; vel[o + 1] *= -.2; } inf[i * 2] -= dt * 1.35; }
      geo.attributes.position.needsUpdate = geo.attributes.inf.needsUpdate = true;
      for (let i = 0; i < 6; i++) { const o = g.flocks[i], m = flocks[i], q = m.material.uniforms; q.t.value = now; q.f.value = o.fly < 0 ? 0 : g.time - o.fly; q.dir.value = o.dir; q.lit.value = 1 - dark * .55; m.visible = q.f.value < 14; }
      const fast = clamp((sp - 27) / 22);
      // カメラ。車のうしろから追う。始まりと終わりだけ、回り込む
      const dh = Math.atan2(Math.sin(g.h - yaw), Math.cos(g.h - yaw)); yaw += dh * (1 - Math.exp(-dt * 4.2)); shake *= Math.exp(-dt * 5); kick *= Math.exp(-dt * 4);
      const q = shake * .22, j = () => (Math.random() - .5) * q; let back = 11.2 - fast * 2.2 + kick * .55, high = 4.7 - fast * 1.3 + g.y * .5, ang = yaw, look = 11;
      if (mode === 'title') { ang = yaw + .5 + Math.sin(now * .15) * .25; back = 8.6; high = 2.5; look = 2; } if (mode === 'intro') { const e = ease(clamp(clock / 4)); ang = yaw + 2.3 * (1 - e); high = 2.2 + 2.5 * e; back = 9 + 1.4 * e; look = 1 + 10 * e; } if (mode === 'end') { ang = yaw + clock * .35; high = 3; look = 3; }
      camera.position.set(g.x + Math.sin(ang) * back + j(), high + j() + fast * (Math.random() - .5) * .025, g.z + Math.cos(ang) * back + j()); const lx = g.x - Math.sin(ang) * look, lz = g.z - Math.cos(ang) * look; camera.rotation.set(Math.atan2(1.7 - camera.position.y, Math.hypot(lx - camera.position.x, lz - camera.position.z)), ang, roll * .25, 'YXZ');
      const fov = 58 + sp * .22 + fast * 15 + kick * 3.2; if (Math.abs(fov - camera.fov) > .02) { camera.fov = fov; camera.updateProjectionMatrix(); }
      // 風の線を、カメラの前から後ろへ流す
      const fx = -Math.sin(ang), fz = -Math.cos(ang), rx = -fz, rz = fx; for (let i = 0; i < WN; i++) { const o = wind[i]; o.t += dt; if (o.t > .5 && mode === 'play' && i < WN * fast) { o.t = Math.random() * .1; const a = Math.random() * TAU, r = 3.2 + Math.random() * 5; o.x = Math.cos(a) * r; o.y = Math.max(.3, 2.4 + Math.sin(a) * r); o.l = 5 + Math.random() * 9; o.d = 42 + Math.random() * 14; }
        const on = o.t < .5 ? fast * Math.sin(Math.min(1, o.t / .5) * Math.PI) * .42 : 0, d = (o.d || 0) - o.t * 95, w = .018 + .02 * fast; for (let e = 0; e < 4; e++) { const q = d + (e > 1 ? o.l : 0), s = (o.x || 0) + (e % 2 ? w : -w); wp.set([camera.position.x + fx * q + rx * s, (o.y || 0) + (e % 2 ? w : -w), camera.position.z + fz * q + rz * s], (i * 4 + e) * 3); wa[i * 4 + e] = e > 1 ? 0 : on; } }
      wgeo.attributes.position.needsUpdate = wgeo.attributes.a.needsUpdate = true;
      hill.position.set(camera.position.x, 0, camera.position.z); hill2.position.copy(hill.position); lake.update(camera, now); sync();
    },
    render() { scene.updateMatrixWorld(true); renderer.render(scene, camera); },
    photo() { const c = document.createElement('canvas'); c.width = 720; c.height = Math.round(720 * H / W); world.render(); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c; },
    measure(ms) { if (ms > 100) return; slow += ms; if (++cnt > 45) { if (slow / cnt > 20 && ratio > .75) { ratio *= .82; world.size(W, H); } slow = cnt = 0; } },
  };
  return world;
}
