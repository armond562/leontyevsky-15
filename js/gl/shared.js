// Uniforms and shader code shared by every material in the scene, so that snow,
// fog, lamplight and the "assembly" animation behave the same on all of them.
import * as THREE from 'three';

export const LAMP_R = 130; // half-width of the baked lamplight map, metres
/** Lamps never move, so their light is stored in a small map instead of a loop. */
export function bakeLamps(spots) {
  const N = 256, d = new Float32Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ((i + .5) / N * 2 - 1) * LAMP_R, z = ((j + .5) / N * 2 - 1) * LAMP_R; let dx = 0, dz = 0, w = 0; for (const [a, b] of spots) { const u = a - x, v = b - z, q = u * u + v * v; if (q > 1100) continue; const I = 1 / (1 + q * .11) * Math.max(0, 1 - q / 1100); const l = Math.sqrt(q) + .6; dx += u / l * I; dz += v / l * I; w += I; } const k = (j * N + i) * 4; d[k] = dx; d[k + 1] = dz; d[k + 2] = w; d[k + 3] = 1; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uLampT.value = t;
}

function noiseTexture() {
  const N = 256, R = rng(4), d = new Uint8Array(N * N * 4); const lat = [32, 16, 32, 64, 128].map((n) => ({ n, v: Float32Array.from({ length: n * n }, () => R()) }));
  const val = ({ n, v }, x, y) => { const fx = x / N * n, fy = y / N * n, i = Math.floor(fx), j = Math.floor(fy); let a = fx - i, b = fy - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const g = (p, q) => v[(q % n) * n + (p % n)]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; d[k] = val(lat[0], x, y) * 255; d[k + 1] = (val(lat[1], x, y) * .5 + val(lat[2], x, y) * .25 + val(lat[3], x, y) * .125 + val(lat[4], x, y) * .0625) * 255; d[k + 2] = R() * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export const U = {
  uN: { value: noiseTexture() },
  uLampT: { value: null },      // baked lamplight: direction in rg, strength in b
  uTime: { value: 0 },
  uSnow: { value: 1 },          // snow lying on upward faces, 0..1
  uLeaf: { value: 0 },          // foliage, 0..1
  uEraH: { value: 60 },         // tallest neighbour allowed, metres
  uModern: { value: 1 },        // 1 shows sheds and garages that are recent
  uCity: { value: 0.4 },        // share of neighbours' windows that are lit
  uNight: { value: 1 },
  uCobble: { value: 0 },
  uLampOn: { value: 1 },
  uFront: { value: 1 },         // 0 lowers the houses across the lane
  uGloss: { value: 1 },
  uSkyTop: { value: new THREE.Color('#1b2a4a') },
  uSkyHor: { value: new THREE.Color('#c98b6a') },
  uFogC: { value: new THREE.Color('#5a6684') },
  uFogD: { value: 0.006 },
  uAutumn: { value: 0 },
  uStar: { value: 1 },          // trees planted with the 1964 house
  uFall: { value: 1 },
  uClear: { value: 0 },         // free look: foliage near the visitor thins out
};

const NOISE = /* glsl */`
uniform sampler2D uN;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 h31(float p){ vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
float vn(vec2 p){ return texture2D(uN,p/32.).r; }
float fbm(vec2 p){ return texture2D(uN,p/16.).g; }
`;

// Each vertex knows the centre of the piece it belongs to (aC) and when that
// piece arrives (aD). uB runs 0..1: at 0 nothing stands, at 1 all of it does.
const ASM = /* glsl */`
attribute vec3 aC; attribute float aD; uniform float uB; uniform float uMode;
varying float vK;
vec4 asmQ; vec3 asmO; float asmS;
vec3 qrot(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void asmSetup(){
  float w=.22; float k=clamp((uB*(1.+w)-aD)/w,0.,1.);
  float t=1.-k; vec3 r=h31(dot(aC,vec3(12.9,78.2,37.7)))-.5;
  float e;
  if(uMode<.5){ e=t*t; asmO=vec3(r.x*16.,7.+r.y*12.+8.*t,r.z*16.)*e; asmS=smoothstep(0.,.35,k); }
  else { e=t*t; asmO=vec3(r.x*7.*t,-(aC.y+.3)*e,r.z*7.*t); asmS=1.-smoothstep(.55,1.,t); }
  float an=e*(1.5+3.*abs(r.y)); vec3 ax=normalize(r+vec3(.01,.02,.03));
  asmQ=vec4(ax*sin(an*.5),cos(an*.5)); vK=k;
}
vec3 asmPos(vec3 p){ return aC+asmO+qrot(asmQ,(p-aC)*asmS); }
`;

const LIGHT = /* glsl */`
uniform sampler2D uLampT; uniform float uLampOn;
vec3 lampLight(vec3 p, vec3 n){
  vec4 L=texture2D(uLampT,(p.xz+${LAMP_R}.)/${2 * LAMP_R}.);
  float hv=exp(-max(p.y-4.2,0.)*.26); float w=n.y>.5?L.b*1.0:max(dot(n.xz,L.rg),0.)*1.15+L.b*.10;
  return vec3(1.,.56,.22)*w*hv*uLampOn*1.35;
}`;

export const GLSL = { NOISE, ASM, LIGHT };

/**
 * Teach a built-in material about the shared world.
 * opts.asm     {uB,uMode} uniform objects for the assembly animation
 * opts.vert    extra GLSL that runs once `transformed` exists
 * opts.frag    extra GLSL after the base colour is known (diffuseColor, vWP, vWN)
 * opts.pars    extra GLSL declarations for both stages
 * opts.snow    how readily snow settles (0 = never)
 */
export function patch(mat, opts = {}) {
  const uniforms = { ...U, ...(opts.uniforms || {}) };
  if (opts.asm) { uniforms.uB = opts.asm.uB; uniforms.uMode = opts.asm.uMode; }
  const snow = opts.snow ?? 1; uniforms.uSnowK = { value: snow }; uniforms.uGlossK = { value: opts.gloss ?? 0 };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        ${NOISE}
        uniform float uTime,uSnow,uLeaf,uEraH,uModern,uStar,uFront,uClear;
        varying vec3 vWP; varying vec3 vWN;
        ${opts.asm ? ASM : ''} ${opts.parsV || ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        ${opts.asm ? 'asmSetup(); objectNormal=qrot(asmQ,objectNormal);' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${opts.asm ? 'transformed=asmPos(transformed);' : ''}
        ${opts.vert || ''}
        #ifdef USE_INSTANCING
          vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
        #else
          vWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);
        #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        ${NOISE}
        uniform float uTime,uSnow,uLeaf,uNight,uCity,uCobble,uAutumn,uSnowK,uGlossK; uniform vec3 uSkyTop,uSkyHor; varying vec3 vWP; varying vec3 vWN;
        ${LIGHT} ${opts.asm ? 'varying float vK;' : ''} ${opts.parsF || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${opts.asm ? 'if(vK<.002) discard;' : ''}
        vec3 xEmit=vec3(0.); float xRough=-1.; float xSnowK=1.; vec3 xSnowC=vec3(.86,.90,.97);
        ${opts.frag || ''}
        ${snow ? `{ float sN=smoothstep(.45,.8,vWN.y*(gl_FrontFacing?1.:-1.)+(vn(vWP.xz*1.7)-.5)*.35)*smoothstep(0.,.55,uSnow*uSnowK+(fbm(vWP.xz*.35)-.45)*.5*step(.01,uSnow))*step(.01,uSnow)*xSnowK;
          diffuseColor.rgb=mix(diffuseColor.rgb,xSnowC*(.94+.06*vn(vWP.xz*9.)),clamp(sN,0.,1.)); }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if(xRough>=0.) roughnessFactor=xRough;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*lampLight(vWP,normalize(vWN)*(gl_FrontFacing?1.:-1.))+xEmit;
        ${opts.gloss ? 'if(uGlossK>0.){ vec3 gV=normalize(vWP-cameraPosition), gN=normalize(vWN)*(gl_FrontFacing?1.:-1.), gR=reflect(gV,gN); float gF=.04+.96*pow(1.-max(dot(-gV,gN),0.),4.); totalEmissiveRadiance+=mix(uSkyHor,uSkyTop,smoothstep(-.1,.6,gR.y))*mix(gF,1.,.10)*uGlossK*(gR.y>-.05?1.:.35); }' : ''}`);
  };
  mat.customProgramCacheKey = () => (opts.key || '') + (opts.asm ? 'A' : '') + (snow ? 'S' : '') + (opts.gloss ? 'G' : '');
  return mat;
}

/** Depth material that repeats the vertex animation, so shadows follow it. */
export function patchDepth(opts) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: opts.side ?? THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, opts.asm ? { uB: opts.asm.uB, uMode: opts.asm.uMode } : {}, opts.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        ${NOISE} uniform float uTime,uSnow,uLeaf,uEraH,uModern,uStar,uFront,uClear;
        ${opts.asm ? ASM : ''} ${opts.parsV || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${opts.asm ? 'asmSetup(); transformed=asmPos(transformed);' : ''} ${opts.vert || ''}`);
    if (opts.asm) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;')
      .replace('#include <map_fragment>', 'if(vK<.002) discard;\n#include <map_fragment>');
    if (opts.fragD) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + opts.fragD);
  };
  m.customProgramCacheKey = () => 'D' + (opts.key || '') + (opts.asm ? 'A' : '');
  return m;
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
