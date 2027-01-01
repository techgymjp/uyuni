// 写真の小物。形は tools/assets/props.py で作る。瓶だけは、ここで回転体として作る
import * as T from '../vendor/three.slim.js';
export async function loadProps() {
  const zip = 'DecompressionStream' in self && !self.PLAIN_ASSETS, res = await fetch(new URL('../assets/props.bin' + (zip ? '.gz' : ''), import.meta.url)); if (!res.ok) throw new Error('props ' + res.status);
  let bin = await res.arrayBuffer(); const m = new Uint8Array(bin, 0, 2); if (m[0] === 31 && m[1] === 139) bin = await new Response(new Response(bin).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const len = new DataView(bin).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, len))), base = 4 + len, out = {}, mat = new T.MeshLambertMaterial({ vertexColors: true });
  for (const k in info) {
    const o = info[k], g = new T.BufferGeometry(), raw = new Int16Array(bin, base + o.p, o.n * 3), c = new Uint8Array(bin, base + o.c, o.n * 3), p = new Float32Array(o.n * 3), q = new Float32Array(o.n * 3);
    for (let i = 0; i < p.length; i++) { p[i] = raw[i] * o.s; q[i] = (c[i] / 255) ** 2.2; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(q, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin, base + o.nr, o.n * 3), 3, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, base + o.ix, o.i), 1));
    out[k] = () => new T.Mesh(g, mat);
  }
  // 透明な瓶。ふちほど濃く、左に光の筋。コルクのふた
  out.bottle = () => {
    const pts = [[0, 0], [.050, 0], [.054, .004], [.054, .135], [.050, .152], [.032, .170], [.024, .180], [.024, .196], [.028, .198], [.028, .206], [.022, .206]].map(a => new T.Vector2(...a)), g = new T.Group();
    const glass = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),v)),e=pow(f,3.);vec3 q=normalize(n);float s=smoothstep(.06,.0,abs(q.x+.62))*.75+smoothstep(.03,.0,abs(q.x-.72))*.5;gl_FragColor=vec4(mix(vec3(.30,.56,.56),vec3(1.),clamp(s*1.3+e*.15,0.,1.)),clamp(.05+e*.62+s*.55,0.,.9));}' });
    const body = new T.Mesh(new T.LatheGeometry(pts, 48), glass); body.renderOrder = 5; g.add(body);
    const cork = new T.Mesh(new T.CylinderGeometry(.0235, .0205, .032, 24), new T.MeshLambertMaterial({ color: '#b98a55' })); cork.position.y = .210; g.add(cork); return g;
  };
  return out;
}
