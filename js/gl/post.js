// Scene -> HDR target -> small bloom pyramid -> one final pass that tone-maps,
// grades and adds grain. Three short programs instead of a stock pipeline of thirteen.
import * as THREE from 'three';

const V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const DOWN = `uniform sampler2D tA; uniform vec2 uT; uniform float uCut; varying vec2 vUv;
  vec3 s(vec2 o){ vec3 c=min(texture2D(tA,vUv+o*uT).rgb,vec3(12.)); if(uCut>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(uCut*.7,uCut*1.5,l); } return c; }
  void main(){ vec3 c=s(vec2(0.))*.25; c+=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125; c+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625; gl_FragColor=vec4(c,1.); }`;
const UP = `uniform sampler2D tA; uniform vec2 uT; uniform float uW; varying vec2 vUv;
  void main(){ vec3 c=texture2D(tA,vUv).rgb*.25; for(int i=0;i<4;i++){ vec2 d=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(tA,vUv+d*uT*1.2).rgb*.125; } vec2 e=uT*1.7; c+=(texture2D(tA,vUv+vec2(e.x,0.)).rgb+texture2D(tA,vUv-vec2(e.x,0.)).rgb+texture2D(tA,vUv+vec2(0.,e.y)).rgb+texture2D(tA,vUv-vec2(0.,e.y)).rgb)*.0625; gl_FragColor=vec4(c*uW,1.); }`;
const FINAL = `uniform sampler2D tA,tB; uniform float uBloom,uExp,uVig,uOld,uTime,uSat; varying vec2 vUv;
  float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  vec3 fit(vec3 v){ vec3 a=v*(v+.0245786)-.000090537, b=v*(.983729*v+.4329510)+.238081; return a/b; }
  vec3 aces(vec3 c){ mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return clamp(O*fit(I*c),0.,1.); }
  void main(){ vec3 c=texture2D(tA,vUv).rgb+texture2D(tB,vUv).rgb*uBloom; c=aces(c*uExp/.6); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
    vec2 d=vUv-.5; c*=1.-dot(d,d)*uVig; float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,uSat); c=mix(c,vec3(l)*vec3(1.07,.99,.86),uOld); c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*mix(.016,.055,uOld); gl_FragColor=vec4(c,1.); }`;

export function createPost(renderer, low) {
  const hdr = { type: THREE.HalfFloatType, depthBuffer: false }; const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: low ? 2 : 4 }); const LV = low ? 4 : 5; const down = Array.from({ length: LV }, () => new THREE.WebGLRenderTarget(4, 4, hdr));
  const M = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const mD = M(DOWN, { tA: { value: null }, uT: { value: new THREE.Vector2() }, uCut: { value: 0 } }), mU = M(UP, { tA: { value: null }, uT: { value: new THREE.Vector2() }, uW: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
  const mF = M(FINAL, { tA: { value: main.texture }, tB: { value: down[0].texture }, uBloom: { value: .4 }, uExp: { value: 1 }, uVig: { value: .8 }, uOld: { value: 0 }, uTime: { value: 0 }, uSat: { value: 1.1 } });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mF); quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad);
  const pass = (mat, to, clear) => { quad.material = mat; renderer.setRenderTarget(to); renderer.autoClear = clear; renderer.render(sc, cam); }; const P = { bloom: true };
  P.size = (w, h) => { main.setSize(w, h); let x = w, y = h; for (const t of down) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); t.setSize(x, y); } };
  P.render = (scene, camera) => {
    const ac = renderer.autoClear; renderer.setRenderTarget(main); renderer.autoClear = true; renderer.render(scene, camera); const su = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
    if (P.bloom && mF.uniforms.uBloom.value > .01) {
      let src = main; down.forEach((t, i) => { mD.uniforms.tA.value = src.texture; mD.uniforms.uT.value.set(1 / src.width, 1 / src.height); mD.uniforms.uCut.value = i ? 0 : 1.0; pass(mD, t, true); src = t; });
      for (let i = LV - 1; i > 0; i--) { mU.uniforms.tA.value = down[i].texture; mU.uniforms.uT.value.set(1 / down[i].width, 1 / down[i].height); mU.uniforms.uW.value = .85; pass(mU, down[i - 1], false); }
    } else mF.uniforms.uBloom.value = 0;
    pass(mF, null, true); renderer.autoClear = ac; renderer.shadowMap.enabled = su;
  };
  P.u = mF.uniforms; P.main = main; P.warm = () => { const s = new THREE.Scene(); for (const m of [mD, mU]) { const q = new THREE.Mesh(quad.geometry, m); q.frustumCulled = false; s.add(q); } renderer.setRenderTarget(down[0]); const a = renderer.compileAsync(s, cam); const f = new THREE.Scene(); const q = new THREE.Mesh(quad.geometry, mF); f.add(q); renderer.setRenderTarget(null); return Promise.all([a, renderer.compileAsync(f, cam)]); };
  return P;
}
