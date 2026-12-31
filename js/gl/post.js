// Scene -> HDR target with depth -> ambient occlusion and depth of field at half
// size -> a small bloom pyramid -> one pass that adds ground mist, tone-maps and
// grades. Written by hand to keep it to seven short programs.
import * as THREE from 'three';

const V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const DEPTH = `uniform sampler2D tD; uniform mat4 uIP; float dRaw(vec2 u){ return texture2D(tD,u).r; } vec3 vpos(vec2 u,float d){ vec4 p=uIP*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }
  float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
const AO = `${DEPTH} uniform vec2 uT; uniform float uR,uPS; varying vec2 vUv;
  void main(){ float d=dRaw(vUv); if(d>=.99999){ gl_FragColor=vec4(1.); return; } vec3 P=vpos(vUv,d);
    vec3 a=vpos(vUv+vec2(uT.x,0.),dRaw(vUv+vec2(uT.x,0.)))-P, b=P-vpos(vUv-vec2(uT.x,0.),dRaw(vUv-vec2(uT.x,0.))), c=vpos(vUv+vec2(0.,uT.y),dRaw(vUv+vec2(0.,uT.y)))-P, e=P-vpos(vUv-vec2(0.,uT.y),dRaw(vUv-vec2(0.,uT.y)));
    vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e)); float px=clamp(uR*uPS/-P.z,3.,90.); float an=ign(gl_FragCoord.xy)*6.2832, s=0.;
    for(int i=0;i<14;i++){ float k=(float(i)+.5)/14.; float t=an+k*6.2832*4.; vec2 u=vUv+vec2(cos(t),sin(t))*px*k*uT; vec3 q=vpos(u,dRaw(u))-P; float qq=dot(q,q); float f=max(1.-qq/(uR*uR),0.); s+=f*max(dot(q,n)-.012-.0009*-P.z,0.)/(sqrt(qq)+.02); }
    float o=max(1.-s*2.6/14.,0.); gl_FragColor=vec4(o*o,-P.z/400.,0.,1.); }`;
const AOB = `uniform sampler2D tA; uniform vec2 uT; varying vec2 vUv; void main(){ vec2 c=texture2D(tA,vUv).rg; float s=0.,w=0.; for(int y=-2;y<=1;y++) for(int x=-2;x<=1;x++){ vec2 q=texture2D(tA,vUv+(vec2(x,y)+.5)*uT).rg; float k=exp(-abs(q.g-c.g)*900./(1.+c.g*40.)); s+=q.r*k; w+=k; } gl_FragColor=vec4(w>.01?s/w:c.r,c.g,0.,1.); }`;
const COC = 'uniform float uFocus,uAp; float coc(float z){ return clamp(abs(z-uFocus)/max(z,.1)*uAp-.35,0.,1.); }';
const DOF = `${DEPTH} ${COC} uniform sampler2D tA; uniform vec2 uT; uniform float uMax; varying vec2 vUv;
  void main(){ float z=-vpos(vUv,dRaw(vUv)).z, c=coc(z); vec3 s=min(texture2D(tA,vUv).rgb,vec3(9.)); float w=1.; if(c>.01||z<uFocus*1.02){ float an=ign(gl_FragCoord.xy)*6.2832; for(int i=1;i<26;i++){ float r=sqrt(float(i)/25.); float t=an+float(i)*2.39996; vec2 o=vec2(cos(t),sin(t))*r*uMax; vec2 u=vUv+o*max(c,.25)*uT; float zz=-vpos(u,dRaw(u)).z, cc=coc(zz); float k=zz>z?min(cc,c):cc; k=smoothstep(0.,.12,k-r*max(c,.25)*.7+.06); s+=min(texture2D(tA,u).rgb,vec3(9.))*k; w+=k; } } gl_FragColor=vec4(s/w,1.); }`;
const DOWN = `uniform sampler2D tA; uniform vec2 uT; uniform float uCut; varying vec2 vUv;
  vec3 s(vec2 o){ vec3 c=min(texture2D(tA,vUv+o*uT).rgb,vec3(12.)); if(uCut>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(uCut*.7,uCut*1.5,l); } return c; }
  void main(){ vec3 c=s(vec2(0.))*.25; c+=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125; c+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625; gl_FragColor=vec4(c,1.); }`;
const UP = `uniform sampler2D tA; uniform vec2 uT; uniform float uW; varying vec2 vUv;
  void main(){ vec3 c=texture2D(tA,vUv).rgb*.25; for(int i=0;i<4;i++){ vec2 d=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(tA,vUv+d*uT*1.2).rgb*.125; } vec2 e=uT*1.7; c+=(texture2D(tA,vUv+vec2(e.x,0.)).rgb+texture2D(tA,vUv-vec2(e.x,0.)).rgb+texture2D(tA,vUv+vec2(0.,e.y)).rgb+texture2D(tA,vUv-vec2(0.,e.y)).rgb)*.0625; gl_FragColor=vec4(c*uW,1.); }`;
const FINAL = `${DEPTH} ${COC} uniform sampler2D tA,tB,tO,tF; uniform mat4 uIV; uniform vec3 uMistC,uCam,uShade; uniform float uBloom,uExp,uVig,uOld,uTime,uSat,uAO,uMist,uFine; varying vec2 vUv;
  float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  vec3 fit(vec3 v){ vec3 a=v*(v+.0245786)-.000090537, b=v*(.983729*v+.4329510)+.238081; return a/b; }
  vec3 aces(vec3 c){ mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return clamp(O*fit(I*c),0.,1.); }
  void main(){ vec3 c=texture2D(tA,vUv).rgb;
    if(uFine>.5){ float d=dRaw(vUv); vec3 P=vpos(vUv,d); float z=-P.z; vec3 W=(uIV*vec4(P,1.)).xyz; float sky=step(.99999,d);
      float k=smoothstep(.02,.30,coc(z)); if(sky<.5||uAp>.01) c=mix(c,texture2D(tF,vUv).rgb,k*(1.-sky*.999));
      float o=mix(1.,texture2D(tO,vUv).r,uAO*(1.-sky)*exp(-z*.0035)); float l=max(c.r,max(c.g,c.b)); o=mix(o,1.,smoothstep(.9,2.2,l)); c*=mix(uShade,vec3(1.),o);
      float m=uMist*(1.-sky)*exp(-max(W.y,0.)*.13)*(1.-exp(-max(length(W-uCam)-18.,0.)*.011)); c=mix(c,uMistC,clamp(m,0.,.92)); }
    c+=texture2D(tB,vUv).rgb*uBloom; c=aces(c*uExp/.6); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
    vec2 d=vUv-.5; c*=1.-dot(d,d)*uVig; float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,uSat); c=mix(c,vec3(l)*vec3(1.07,.99,.86),uOld); c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*mix(.014,.055,uOld); gl_FragColor=vec4(c,1.); }`;

export function createPost(renderer, low) {
  const hdr = { type: THREE.HalfFloatType, depthBuffer: false }; const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: low ? 2 : 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); main.depthTexture.format = THREE.DepthFormat;
  const LV = low ? 4 : 5, down = Array.from({ length: LV }, () => new THREE.WebGLRenderTarget(4, 4, hdr)), ao = new THREE.WebGLRenderTarget(4, 4, hdr), aob = new THREE.WebGLRenderTarget(4, 4, hdr), dof = new THREE.WebGLRenderTarget(4, 4, hdr);
  const M = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra }); const v2 = () => ({ value: new THREE.Vector2() });
  const shared = { tD: { value: main.depthTexture }, uIP: { value: new THREE.Matrix4() }, uFocus: { value: 50 }, uAp: { value: 0 } };
  const mA = M(AO, { ...shared, uT: v2(), uR: { value: 2.4 }, uPS: { value: 500 } }), mAB = M(AOB, { tA: { value: ao.texture }, uT: v2() }), mDF = M(DOF, { ...shared, tA: { value: main.texture }, uT: v2(), uMax: { value: 9 } });
  const mD = M(DOWN, { tA: { value: null }, uT: v2(), uCut: { value: 0 } }), mU = M(UP, { tA: { value: null }, uT: v2(), uW: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
  const mF = M(FINAL, { ...shared, tA: { value: main.texture }, tB: { value: down[0].texture }, tO: { value: aob.texture }, tF: { value: dof.texture }, uIV: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uMistC: { value: new THREE.Color() }, uShade: { value: new THREE.Color(.10, .10, .16) }, uMist: { value: 0 }, uAO: { value: 1 }, uFine: { value: 1 }, uBloom: { value: .4 }, uExp: { value: 1 }, uVig: { value: .8 }, uOld: { value: 0 }, uTime: { value: 0 }, uSat: { value: 1.05 } });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mF); quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad);
  const pass = (mat, to, clear) => { quad.material = mat; renderer.setRenderTarget(to); renderer.autoClear = clear; renderer.render(sc, cam); }; const P = { bloom: true, fine: true, aoR: 2.4 }; let Hp = 4;
  P.size = (w, h) => { main.setSize(w, h); Hp = h; let x = w, y = h; for (const t of down) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); t.setSize(x, y); } const a = Math.max(2, w >> 1), b = Math.max(2, h >> 1); for (const t of [ao, aob, dof]) t.setSize(a, b); for (const m of [mA, mAB, mDF]) m.uniforms.uT.value.set(1 / a, 1 / b); mDF.uniforms.uMax.value = b / 62; };
  P.render = (scene, camera) => {
    const ac = renderer.autoClear; renderer.setRenderTarget(main); renderer.autoClear = true; renderer.render(scene, camera); const su = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; const F = mF.uniforms; F.uFine.value = P.fine ? 1 : 0;
    if (P.fine) { shared.uIP.value.copy(camera.projectionMatrixInverse); F.uIV.value.copy(camera.matrixWorld); F.uCam.value.setFromMatrixPosition(camera.matrixWorld); mA.uniforms.uPS.value = camera.projectionMatrix.elements[5] * Hp * .25; mA.uniforms.uR.value = P.aoR; pass(mA, ao, true); pass(mAB, aob, true); if (shared.uAp.value > .01) pass(mDF, dof, true); }
    if (P.bloom && F.uBloom.value > .01) {
      let src = main; down.forEach((t, i) => { mD.uniforms.tA.value = src.texture; mD.uniforms.uT.value.set(1 / src.width, 1 / src.height); mD.uniforms.uCut.value = i ? 0 : 1.0; pass(mD, t, true); src = t; });
      for (let i = LV - 1; i > 0; i--) { mU.uniforms.tA.value = down[i].texture; mU.uniforms.uT.value.set(1 / down[i].width, 1 / down[i].height); mU.uniforms.uW.value = .85; pass(mU, down[i - 1], false); }
    } else F.uBloom.value = 0;
    pass(mF, null, true); renderer.autoClear = ac; renderer.shadowMap.enabled = su;
  };
  P.u = mF.uniforms; P.main = main; P.warm = () => { const s = new THREE.Scene(); for (const m of [mD, mU, mA, mAB, mDF]) { const q = new THREE.Mesh(quad.geometry, m); q.frustumCulled = false; s.add(q); } renderer.setRenderTarget(down[0]); const a = renderer.compileAsync(s, cam); const f = new THREE.Scene(); f.add(new THREE.Mesh(quad.geometry, mF)); renderer.setRenderTarget(null); return Promise.all([a, renderer.compileAsync(f, cam)]); };
  return P;
}
