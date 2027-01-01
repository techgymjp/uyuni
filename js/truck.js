// 軽トラック。形と陰りはあらかじめ作った assets/truck.bin から読み、塗装やガラスには今の空を映す。
import * as T from '../vendor/three.slim.js';
import { SKY } from './lake.js';

export const WHEEL = { r: .317, x: .70, z: [-1.20, 1.24] };
// 荷台の席 [横, 高さ, 奥行き, 向き, 立つか]。前の2人は運転席の後ろの枠につかまって立ち、残りはあおりに腰かける
const S = (x, z) => [x * .80, 1.13, z, -x * 1.12, 0];
export const SEATS = [[-.38, .81, -.22, Math.PI + .3, 1], S(1, 1.66), S(-1, 1.66), [.38, .81, -.22, Math.PI - .3, 1], S(1, 1.16), S(-1, 1.16), S(1, .66), S(-1, .66), S(-1, .20), S(1, .20)];

export async function loadTruck(lake) {
  const zip = 'DecompressionStream' in self && !self.PLAIN_ASSETS, res = await fetch(new URL('../assets/truck.bin' + (zip ? '.gz' : ''), import.meta.url)); if (!res.ok) throw new Error('truck ' + res.status);
  let bin = await res.arrayBuffer(); const h = new Uint8Array(bin, 0, 2); if (h[0] === 31 && h[1] === 139) bin = await new Response(new Response(bin).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const len = new DataView(bin).getUint32(0, true), base = 4 + len, info = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, len)));
  const geo = name => {
    const o = info[name], g = new T.BufferGeometry(), p = new Int16Array(bin, base + o.p, o.n * 3), P = new Float32Array(o.n * 3), k = new Uint8Array(bin, base + o.k, o.n * 2), C = new Float32Array(o.n * 4), M = new Float32Array(o.n * 4);
    for (let i = 0; i < P.length; i++) P[i] = p[i] / 32767 * 2.6;
    for (let i = 0; i < o.n; i++) { const m = info.mats[k[i * 2 + 1]]; C.set([m[0], m[1], m[2], k[i * 2] / 255], i * 4); M.set(m.slice(3), i * 4); }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin, base + o.nr, o.n * 4), 4, true)); g.setAttribute('tint', new T.BufferAttribute(C, 4)); g.setAttribute('kind', new T.BufferAttribute(M, 4));
    g.setIndex(new T.BufferAttribute(new Uint16Array(bin, base + o.ix, o.i), 1)); return g;
  };
  const u = { ...lake.uniforms, night: { value: 0 }, brake: { value: 0 }, rise: { value: 0 }, flip: { value: 1 } };
  const vertexShader = `attribute vec4 tint,kind;uniform float flip,rise;varying vec3 w,n,o;varying vec4 tn,kd;
  void main(){vec4 p=modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*p;w=p.xyz;n=mat3(modelMatrix)*normal;w.y*=flip;n.y*=flip;o=vec3(position.x,w.y-rise,position.z);tn=tint;kd=kind;}`;
  const fragmentShader = SKY + `uniform vec3 eye,sun,amb,lit,haze;uniform float flip,night,brake;varying vec3 w,n,o;varying vec4 tn,kd;
  float hs(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
  float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
  vec3 L(vec3 c){return c*c*(.3*c+.7);}
  void main(){
    vec3 E=vec3(eye.x,eye.y*flip,eye.z),N=normalize(n),V=normalize(E-w);if(!gl_FrontFacing)N=-N;
    float ao=tn.a,nv=max(dot(N,V),.02),gl=kd.x,metal=kd.y;vec3 base=tn.rgb;
    // 裾ほど白くこびりついた塩
    float d=kd.w*smoothstep(.95,.18,o.y+.30*ns(o*7.)-.1)*smoothstep(.1,.9,ns(o*vec3(6.,4.,6.))*.6+ns(o*90.)*.25+.15);d=clamp(d*.72+kd.w*.05*ns(o*30.),0.,1.);
    base=mix(base,vec3(.60,.60,.58),d);gl*=1.-d*.85;metal*=1.-d;
    vec3 hz=L(haze),up=L(amb*1.35+.06)+night*vec3(.012,.018,.032),A=mix(hz*.62,mix(hz,up,.45)*1.12,N.y*.5+.5);
    vec3 dif=base*(1.-metal)*(A*ao+L(min(lit*1.25,1.6))*1.35*max(dot(N,sun),0.)*smoothstep(.15,.7,ao));
    // 空と水面の映り込み
    vec3 R=reflect(-V,N),S=L(skyAt(R.y>0.?R:vec3(R.x,-R.y*.9,R.z)))*(R.y>0.?1.:.72);S=mix(hz*.6*(R.y*.3+.8),S,smoothstep(.1,.8,gl));
    vec3 f0=mix(vec3(.045),base,metal),F=f0+(max(vec3(gl),f0)-f0)*pow(1.-nv,5.);float so=mix(1.,smoothstep(0.,.75,ao),.85);
    float g2=mix(12.,900.,gl*gl);vec3 sp=L(min(lit*1.2,1.5))*pow(max(dot(R,sun),0.),g2)*gl*gl*6.;
    vec3 c=dif+S*F*so*mix(.35,1.,gl)+sp*(F+.12)*so;
    if(kd.z>1.5)c+=base*(.25+night*1.3+brake*2.6);else if(kd.z>.5)c=mix(c*.8+.06,vec3(1.,.93,.74)*1.25,clamp(night*1.4,0.,1.));
    c=c/(1.+max(c-.75,0.)*.55);c=pow(max(c,0.),vec3(.4545));if(flip<0.)c*=vec3(.74,.78,.84);gl_FragColor=vec4(c,1.);}`;
  const make = f => new T.ShaderMaterial({ uniforms: { ...u, flip: { value: f } }, vertexShader, fragmentShader });
  return { body: geo('body'), wheel: geo('wheel'), mats: [make(1), make(-1)], u };
}
