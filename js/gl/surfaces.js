// Materials: brick, plaster, glass-with-rooms, and the textures behind them.
import * as THREE from 'three';
import { U, GLSL, patch, patchDepth, rng } from './shared.js';

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h); return c; }
function tex(c, { srgb = true, rep = 1, aniso = 8 } = {}) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
function normalFrom(c, k = 2) {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data; const o = canvas(w, h, () => {}); const g = o.getContext('2d'); const im = g.createImageData(w, h);
  const H = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; im.data[i] = (dx / l * .5 + .5) * 255; im.data[i + 1] = (-dy / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return o;
}

/** Facing brick of the 1964 house: long pale tiles, light joints. Tile = 2.6 m x 2.6 m. */
function brick(size, cols, rows, hues, joint) {
  const R = rng(7); const col = canvas(size, size, (g, w, h) => {
    g.fillStyle = joint; g.fillRect(0, 0, w, h); const bw = w / cols, bh = h / rows;
    for (let r = 0; r < rows; r++) for (let c = -1; c < cols; c++) {
      const [hu, sa, li] = hues[Math.floor(R() * hues.length)]; g.fillStyle = `hsl(${hu + (R() - .5) * 8} ${sa + (R() - .5) * 8}% ${li + (R() - .5) * 9}%)`;
      const x = c * bw + (r % 2 ? bw / 2 : 0); g.fillRect(x + 1.6, r * bh + 1.6, bw - 3.2, bh - 3.2);
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R() < .5 ? '40,25,15' : '255,240,220'},${R() * .10})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 2); }
  });
  const hgt = canvas(size, size, (g, w, h) => { g.fillStyle = '#555'; g.fillRect(0, 0, w, h); const bw = w / cols, bh = h / rows; for (let r = 0; r < rows; r++) for (let c = -1; c < cols; c++) { const x = c * bw + (r % 2 ? bw / 2 : 0); g.fillStyle = `rgb(${200 + R() * 40 | 0},0,0)`; g.fillRect(x + 2.4, r * bh + 2.4, bw - 4.8, bh - 4.8); } });
  return { map: tex(col), normalMap: tex(normalFrom(hgt, 1.6), { srgb: false }) };
}

/** Old plaster is damp at the foot, patched, and streaked under the ledges. */
export function solid(asm, o = {}) {
  return patch(new THREE.MeshLambertMaterial(o.color ? { color: o.color } : { vertexColors: true }), {
    asm, key: 'solid' + (o.color ? 'c' : ''), snow: o.snow ?? 1, gloss: o.gloss ?? .02, uniforms: { uKind: { value: o.kind ?? 0 } }, parsF: 'uniform float uKind;', frag: `
    if(uKind>1.5){ float s=abs(fract(dot(vWP.xz,vec2(.9,.43))*1.5)-.5); diffuseColor.rgb*=(.82+.25*fbm(vWP.xz*.8))*mix(.7,1.,smoothstep(.0,.05,s)); }
    else if(uKind>.5){ vec2 w=vec2(dot(vWP.xz,normalize(vec2(vWN.z,-vWN.x)+1e-4)),vWP.y);
      float a=fbm(w*vec2(.55,.45)), b=fbm(w*vec2(2.6,.7)+9.), c=fbm(w*5.);
      diffuseColor.rgb*=.80+.42*a; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.62,.58),smoothstep(.52,.74,b)*.55);
      float damp=smoothstep(2.6,.1,vWP.y+c*1.6-.4); diffuseColor.rgb*=mix(1.,.52,damp*.8);
      float chip=smoothstep(.66,.70,fbm(w*1.15+31.))*smoothstep(6.,.5,vWP.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.17,.11)*(.8+.5*step(.25,fract(w.y*13.))),chip*.8); }` });
}

export function makeSurfaces(q) {
  const S = {}; const size = q.low ? 512 : 1024;
  const ck = brick(size, 10, 34, [[24, 32, 72], [22, 28, 68], [28, 30, 76], [20, 26, 63]], '#e9e1d4'); ck.map.repeat.set(1 / 2.6, 1 / 2.6); ck.normalMap.repeat.set(1 / 2.6, 1 / 2.6);
  const or = brick(512, 6, 20, [[20, 62, 50], [17, 58, 45], [23, 66, 55]], '#cdb9a2'); or.map.repeat.set(1 / 1.6, 1 / 1.6); or.normalMap.repeat.set(1 / 1.6, 1 / 1.6);

  // Two programs cover every solid on the plot: "tile" (brick with a normal map) and
  // "solid" (paint, plaster or roofing iron, chosen by a uniform). Fewer programs,
  // faster first frame.
  const tile = (asm, t, grime) => patch(new THREE.MeshLambertMaterial({ ...t, vertexColors: true, normalScale: new THREE.Vector2(.8, .8) }), {
    asm, key: 'tile', uniforms: { uGrime: { value: grime } }, parsF: 'uniform float uGrime;', frag: `{ float g=fbm(vWP.xz*.5+vWP.y*.31); diffuseColor.rgb*=mix(1.,(.86+.26*g)*mix(.66,1.,smoothstep(0.,3.2,vWP.y)),uGrime); }` });
  S.brick = (asm) => tile(asm, ck, 1); S.orange = (asm) => tile(asm, or, 0);
  S.plaster = (asm) => solid(asm, { kind: 1 }); S.roof = (asm) => solid(asm, { kind: 2, snow: 1.6, gloss: .12 }); S.paint = (asm, o = {}) => solid(asm, { kind: 0, snow: o.snow ?? 1, gloss: o.gloss ?? .02 });
  S.depth = (asm) => patchDepth({ asm });
  return S;
}

/**
 * Glass. Behind each pane the shader traces a ray into a box-shaped room, so the
 * rooms shift behind the frames as the camera moves. `lit` is a texture with one
 * texel per pane: rgb = colour of the lamp, a = how brightly it burns.
 */
export function makeGlass(count, asm, opt = {}) {
  const N = 512; const data = new Float32Array(N * 4); const lit = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat, THREE.FloatType); lit.needsUpdate = true;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uB: asm.uB, uMode: asm.uMode, uLit: { value: lit }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color(1, 1, 1) }, uOld: { value: opt.old ? 1 : 0 } },
    side: THREE.DoubleSide,
    vertexShader: `${GLSL.NOISE} ${GLSL.ASM}
      attribute vec4 aSz; attribute vec3 aT; attribute float aId; uniform sampler2D uLit;
      varying vec2 vU; varying vec4 vS; varying vec3 vV; varying vec3 vN2; varying vec3 vT; varying float vId; varying vec4 vL; varying vec3 vW;
      void main(){ asmSetup(); vec3 p=asmPos(position); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vV=w.xyz-cameraPosition;
        vN2=qrot(asmQ,normal); vT=qrot(asmQ,aT); vU=uv; vS=aSz; vId=aId; vL=texture2D(uLit,vec2((aId+.5)/${N}.,.5));
        gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${GLSL.NOISE}
      uniform vec3 uSkyTop,uSkyHor,uFogC,uSun,uSunC; uniform float uFogD,uNight,uOld,uTime;
      varying vec2 vU; varying vec4 vS; varying vec3 vV; varying vec3 vN2; varying vec3 vT; varying float vId; varying vec4 vL; varying vec3 vW; varying float vK;
      vec3 sky(vec3 d){ return mix(uSkyHor,uSkyTop,smoothstep(-.05,.55,d.y)); }
      void main(){ if(vK<.002) discard;
        vec3 V=normalize(vV), N=normalize(vN2), T=normalize(vT), B=vec3(0.,1.,0.);
        float s1=h11(vId+3.1), s2=h11(vId*1.7+9.), s3=h11(vId*2.3+5.);
        // room box, in metres
        float rw=vS.z, rh=2.75, rd=4.2+s1*1.5; float ox=(rw-vS.x)*(.3+.4*s2);
        vec3 ro=vec3(ox+vU.x, .85+vU.y*(rh-1.0)/max(vS.y,1.7), 0.); if(uOld>.5) ro.y=.55+vU.y;
        vec3 d=vec3(dot(V,T),V.y,-dot(V,N)); d.z=max(d.z,.02);
        float tx=(d.x>0.?rw-ro.x:-ro.x)/(abs(d.x)<1e-4?1e-4:d.x), ty=(d.y>0.?rh-ro.y:-ro.y)/(abs(d.y)<1e-4?1e-4:d.y), tz=rd/d.z;
        float t=min(min(tx,ty),tz); vec3 h=ro+d*t;
        vec3 wall=mix(vec3(.80,.66,.46),mix(vec3(.52,.62,.60),vec3(.74,.50,.42),step(.5,s2)),step(.45,s1)); vec3 c; float isBack=step(tz,min(tx,ty)+1e-3);
        if(isBack>.5){ c=wall;
          // bookcase or picture on the far wall
          if(s3>.45){ vec2 b=(h.xy-vec2(rw*.18,.0))/vec2(rw*.5,2.05); if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){ float sh=fract(b.y*5.); float bk=h11(floor(b.x*26.)+floor(b.y*5.)*31.+vId); c=sh<.12?vec3(.20,.11,.06):mix(vec3(.45,.16,.12),mix(vec3(.16,.26,.30),vec3(.70,.60,.42),step(.6,bk)),step(.35,bk))*(.6+.5*bk)*step(sh,.35+.55*bk+.12); } }
          else { vec2 b=(h.xy-vec2(rw*.5,1.55))/vec2(.62,.42); float r=max(abs(b.x),abs(b.y)); if(r<1.) c=r>.86?vec3(.55,.40,.16):mix(vec3(.24,.34,.38),vec3(.62,.52,.36),smoothstep(-.4,.5,b.y+.4*vn(b*3.+vId))); } }
        else if(ty<tx){ c=d.y>0.?vec3(.86,.80,.70):mix(vec3(.30,.17,.09),vec3(.38,.22,.12),step(.5,fract(h.x*4.)))*1.1; }
        else c=wall*.86;
        vec3 lp=vec3(rw*.5,rh-.55,rd*.5); vec3 q=lp-h; float at=1./(.55+dot(q,q)*.42);
        vec3 lamp=vL.rgb*vL.a; vec3 room=c*(lamp*at*3.1);
        float dl=length(cross(d,lp-ro)); float inFront=step(length(lp-ro),t+.3); room+=lamp*smoothstep(.30,.10,dl)*inFront*1.6;
        // daylight reaching the room when nobody has a lamp on
        room+=c*sky(vec3(0.,.4,0.))*.10*(1.-uNight*.8)/(1.+h.z*.6);
        // curtains
        float e=min(vU.x,vS.x-vU.x)/vS.x; float cw=(.06+.24*s3*s3)*vS.w; float fold=.6+.4*sin(vU.x*46.+sin(vU.y*2.)*1.2); float cu=smoothstep(cw,cw-.03,e+.02*sin(vU.y*3.+vId))*step(.001,vS.w);
        vec3 cc=mix(vec3(.80,.72,.58),mix(vec3(.62,.24,.16),vec3(.30,.42,.36),step(.5,s1)),step(.55,s2));
        room=mix(room,cc*fold*(lamp*.62+sky(vec3(0.,.3,0.))*.10*(1.-uNight*.7)),cu);
        float net=smoothstep(.25,.9,h11(vId*5.1))*.35*vS.w; room=mix(room,(lamp*.55+sky(vec3(0.,.3,0.))*.07)*vec3(1.,.95,.86)*(.85+.15*fold),net);
        // reflection of sky and opposite roofs
        vec3 R=reflect(V,N); R.xz+=(vn(vW.xy*.7+vId)-.5)*.05; float f=.05+.95*pow(1.-max(dot(-V,N),0.),4.);
        vec3 rf=sky(R); float roofs=smoothstep(.12,.06,R.y-.10*vn(R.xz*7.+3.)); rf=mix(rf,uFogC*.45,roofs*.85); rf+=uSunC*pow(max(dot(R,uSun),0.),400.)*6.;
        vec3 col=room*(1.-f)+rf*clamp(f*1.6+.10*(1.-uNight),0.,.95);
        float dist=length(vV); col=mix(col,uFogC,1.-exp(-uFogD*uFogD*dist*dist));
        gl_FragColor=vec4(col,1.);
      }`,
  });
  m.userData = { data, lit, count, set(id, r, g, b, a) { const k = id * 4; data[k] = r; data[k + 1] = g; data[k + 2] = b; data[k + 3] = a; }, flush() { lit.needsUpdate = true; } };
  return m;
}
