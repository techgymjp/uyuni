// ウユニ塩湖の景色。どの遊びからも使える部品。
// 空は実写（Poly Haven, CC0）。乾季は塩の亀甲模様、雨季は空を映す鏡になる。
import * as T from '../vendor/three.slim.js';

const at = f => new URL('../assets/' + f, import.meta.url).href;
export function loadTexture(file, srgb = true) {
  return new Promise((ok, ng) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { const t = new T.Texture(im); if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; ok(t); };
    im.onerror = () => ng(new Error(file)); im.src = at(file);
  });
}
// 時間帯ごとの光。sun=太陽の向き、haze=地平線の色
export const TIMES = {
  day: { sky: 'day.webp', sun: [-.50, .78, .36], key: ['#fff3df', 2.3], fill: ['#cfe2ff', '#f6f3ee', 1.75], amb: [.44, .50, .60], lit: [.66, .60, .51], haze: [.86, .87, .90], shadow: ['#8d9fbe', .8] },
  sunset: { sky: 'sunset.webp', sun: [.10, .16, -1], key: ['#ffb56a', 1.7], fill: ['#8f97c4', '#7a6a78', 1.15], amb: [.42, .41, .50], lit: [1.25, .78, .42], haze: [.80, .66, .48], shadow: ['#4a4a66', .55] },
  night: { sky: 'night.webp', sun: [-.3, .8, -.4], key: ['#b9caff', .9], fill: ['#7d93cc', '#56648c', 1.15], amb: [.09, .12, .20], lit: [.06, .08, .12], haze: [.17, .22, .32], shadow: ['#0c1222', .5] },
};
export const SKY = `uniform sampler2D sky,sky2;uniform float mixk;
vec3 skyAt(vec3 d){float a=atan(d.x,-d.z)*.31830989;float e=asin(clamp(d.y,0.,1.))*.81851114;
  vec2 q=vec2(.5+a,min(e,.995));vec3 c=texture2D(sky,q).rgb;if(mixk>0.)c=mix(c,texture2D(sky2,q).rgb,mixk);return c;}`;

export async function createLake(scene) {
  const salt = await loadTexture('salt.webp', false);
  salt.wrapS = salt.wrapT = T.RepeatWrapping; salt.anisotropy = 8;
  const skies = {}, u = {
    sky: { value: null }, sky2: { value: null }, skyR: { value: null }, skyR2: { value: null }, rad: { value: 0 }, at: { value: new T.Vector3() }, floorK: { value: 1 }, mixk: { value: 0 }, off: { value: new T.Vector3() }, salt: { value: salt }, sun: { value: new T.Vector3() }, amb: { value: new T.Vector3() }, lit: { value: new T.Vector3() },
    haze: { value: new T.Vector3() }, wet: { value: 0 }, rip: { value: 0 }, t: { value: 0 }, eye: { value: new T.Vector3() },
  };
  const dome = new T.Mesh(new T.SphereGeometry(600, 48, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: SKY + 'varying vec3 d;void main(){gl_FragColor=vec4(skyAt(normalize(d)),1.);}',
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

  const ground = new T.Mesh(new T.CircleGeometry(1, 64), new T.ShaderMaterial({
    depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: SKY + `
    uniform sampler2D salt,skyR,skyR2;uniform vec3 at;uniform float rad,floorK;
    vec3 otherSky(vec3 d){float a=atan(d.x,-d.z)*.31830989,e=asin(clamp(d.y,0.,1.))*.81851114;vec2 q=vec2(.5+a,min(e,.995));vec3 c=texture2D(skyR,q).rgb;return mixk>0.?mix(c,texture2D(skyR2,q).rgb,mixk):c;}
    uniform vec3 sun,amb,lit,haze,eye,off;uniform float wet,t,rip;varying vec3 w;
    void main(){
      vec3 v=w-eye;float d=length(v);v/=d;vec2 p=w.xz+off.xz;
      vec3 a=texture2D(salt,p*.2).rgb,b=texture2D(salt,mat2(.8,.6,-.6,.8)*p*.043+.37).rgb;
      vec2 g=(a.xy-.5)*1.5+(b.xy-.5)*.35;
      float near=exp(-d*.045);g*=.12+.88*near;
      float grain=texture2D(salt,p*1.7).b-.86;
      float al=mix(.9,a.b*1.03*(.90+.12*b.b),.25+.75*near)*1.13+grain*.35*exp(-d*.22);
      vec3 n=normalize(vec3(-g.x,1.,-g.y));
      vec3 c=al*(amb+lit*max(dot(n,sun),0.));
      if(wet>.001){
        // 浅い水。低い角度ほど空を映し、足元では底の塩が透ける
        vec2 q=p*1.3;float s=exp(-d*.07)*(1.+rip*9.);
        vec3 wn=normalize(vec3((sin(q.x*2.1+t*.7+sin(q.y*1.7+t*.4))+.5*sin(q.y*5.3-t*1.1))*.0016*s,1.,(sin(q.y*2.4-t*.6+sin(q.x*1.3))+.5*sin(q.x*4.7+t))*.0016*s));
        vec3 r=reflect(v,wn);r.y=abs(r.y);
        float f=clamp(pow(1.-max(-v.y,0.),2.6)*1.04,0.,1.);
        vec3 floorc=c*vec3(.62,.68,.72);
        vec3 s0=skyAt(r);
        if(rad>0.){float e=rad-distance(w.xz,at.xz),o=smoothstep(0.,.5+rad*.06,e);s0=mix(s0,otherSky(r),o);floorc*=mix(1.,floorK,o);f=mix(f,max(f,.62),o);s0+=vec3(.5,.55,.6)*exp(-e*e*3.)*step(rad,60.);}
        c=mix(c,mix(floorc,s0*.965,.25+.75*f),wet);
      }
      c=mix(c,haze,(1.-exp(-d*d*1.1e-5))*(1.-wet*.93));
      gl_FragColor=vec4(c,1.);
    }`,
  }));
  ground.rotation.x = -Math.PI / 2; ground.scale.setScalar(9000); ground.renderOrder = -9; ground.frustumCulled = false; scene.add(ground);

  const fill = new T.HemisphereLight(), key = new T.DirectionalLight(); scene.add(fill, key);
  const shadowMat = new T.MeshBasicMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, blending: 5, blendSrcAlpha: 200, blendDstAlpha: 201, stencilWrite: true, stencilRef: 1, stencilFunc: 517, stencilZPass: 7681 });
  const flatten = new T.Matrix4();
  const ca = new T.Color(), cb = new T.Color(), va = new T.Vector3();
  const vec = (v, a, b, k) => v.set(...a).lerp(va.set(...b), k), col = (c, a, b, k) => c.copy(ca.set(a)).lerp(cb.set(b), k);
  function blend(a, b, k) {
    const p = TIMES[a], q = TIMES[b], n = (x, y) => x + (y - x) * k;
    vec(lake.sun, p.sun, q.sun, k).normalize(); u.sun.value.copy(lake.sun); vec(u.amb.value, p.amb, q.amb, k); vec(u.lit.value, p.lit, q.lit, k); vec(u.haze.value, p.haze, q.haze, k);
    col(key.color, p.key[0], q.key[0], k); key.intensity = n(p.key[1], q.key[1]); key.position.copy(lake.sun);
    col(fill.color, p.fill[0], q.fill[0], k); col(fill.groundColor, p.fill[1], q.fill[1], k); fill.intensity = n(p.fill[2], q.fill[2]);
    const s = lake.sun, y = Math.max(s.y, .3);
    flatten.set(1, -s.x / y, 0, 0, 0, 0, 0, 0, 0, -s.z / y, 1, 0, 0, 0, 0, 1);
    col(shadowMat.color, p.shadow[0], q.shadow[0], k); lake.shade = n(p.shadow[1], q.shadow[1]); lake.setWet(lake.wet);
  }
  const lake = {
    uniforms: u, sun: new T.Vector3(), flatten, shadowMat, wet: 0, time: '',
    offset: u.off.value, haze: u.haze.value,
    async preload(name) {
      if (!skies[name]) { const s = skies[name] = await loadTexture(TIMES[name].sky, false); s.wrapS = T.MirroredRepeatWrapping; s.generateMipmaps = false; s.minFilter = 1006; }
      return skies[name];
    },
    async setTime(name) {
      const tex = await lake.preload(name); lake.time = name; u.sky.value = u.sky2.value = tex; u.mixk.value = 0; blend(name, name, 0);
    },
    // k=0 で a、k=1 で b。空も光も、なめらかに移る（先に preload しておく）
    fade(a, b, k) { u.sky.value = skies[a]; u.sky2.value = skies[b]; u.mixk.value = k; lake.time = k < 1 ? a : b; blend(a, b, k); },
    // 水面に、上とは別の空を映す。rad は at を中心に広がる範囲（0なら普通の鏡）
    other(a, b, k) { u.skyR.value = skies[a]; u.skyR2.value = skies[b]; const f = n => n === 'night' ? .16 : .8; u.floorK.value = f(a) + (f(b) - f(a)) * k; },
    open(rad, x = 0, z = 0) { u.rad.value = rad; u.at.value.set(x, 0, z); },
    setWet(k) { lake.wet = u.wet.value = k; shadowMat.opacity = lake.shade * (1 - k * .9); },
    update(camera, t) { u.t.value = t; u.eye.value.copy(camera.position); ground.position.set(camera.position.x, 0, camera.position.z); },
  };
  return lake;
}
