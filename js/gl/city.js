// Everything around the plot: neighbours, lane, sky, lamps, trees, snow.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solid } from './surfaces.js';
import { U, GLSL, patch, patchDepth, bakeLamps, rng } from './shared.js';

const FH = 3.35;

// ---------------------------------------------------------------- neighbours
export function neighbours(geo) {
  const tall = [], down = new Float32Array(256 * 4), downT = new THREE.DataTexture(down, 256, 1, THREE.RGBAFormat, THREE.FloatType); downT.needsUpdate = true;
  const p = [], n = [], uv = [], col = [], ex = [], idx = [], rp = [], rn = [], rc = [], re = [], ri = []; const c = new THREE.Color();
  const roofs = ['#6b706c', '#5d6a5c', '#74706a', '#6d5a50', '#5a6470'];
  geo.b.forEach((b, bi) => {
    const P = b.p.slice().reverse(); const h = 1 + b.l * FH + (b.l < 6 ? .8 : .3); c.set(b.c); const hs = {}; c.getHSL(hs); c.setHSL(hs.h, hs.s * .62, hs.l * .97); const seed = (bi * 7.31) % 97; const y = b.y ? 1 : b.f ? 2 : bi === 30 ? 3 : 0;
    const X = [h, y, seed + bi * 100, b.l]; tall.push(h);
    for (let i = 0; i < P.length; i++) {
      const A = P[i], B = P[(i + 1) % P.length]; const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz); if (L < .05) continue; const N = [-dz / L, 0, dx / L]; const cells = L < 1.7 ? 0 : Math.max(1, Math.round(L / 2.75));
      const q = (a, b2, y0, y1, o, u0, u1, k) => { const s = p.length / 3; for (const [Q, yy, uu] of [[a, y0, u0], [b2, y0, u1], [b2, y1, u1], [a, y1, u0]]) { p.push(Q[0] + N[0] * o, yy, Q[1] + N[2] * o); n.push(...N); uv.push(uu, yy); col.push(c.r * k, c.g * k, c.b * k); ex.push(...X); } idx.push(s, s + 1, s + 2, s, s + 2, s + 3); };
      q(A, B, 0, h, 0, 0, cells, 1);
      if (b.l > 1 && L > 1) { // cornice and string course, so facades catch the light
        for (const [y0, y1, o] of [[h - .55, h, .38], [1 + FH - .1, 1 + FH + .12, .12]]) { q(A, B, y0, y1, o, -9, -9, 1.12); const s = p.length / 3; for (const [Q, oo, yy, ny] of [[A, 0, y1, 1], [A, o, y1, 1], [B, o, y1, 1], [B, 0, y1, 1], [A, o, y0, -1], [A, 0, y0, -1], [B, 0, y0, -1], [B, o, y0, -1]]) { p.push(Q[0] + N[0] * oo, yy, Q[1] + N[2] * oo); n.push(0, ny, 0); uv.push(-9, yy); col.push(c.r, c.g, c.b); ex.push(...X); } idx.push(s, s + 1, s + 2, s, s + 2, s + 3, s + 4, s + 5, s + 6, s + 4, s + 6, s + 7); }
      }
    }
    // roof: flat, or lifted towards the middle when the shape allows it
    c.set(roofs[bi % roofs.length]); const V = P.map((q) => new THREE.Vector2(q[0], q[1])); const area = Math.abs(THREE.ShapeUtils.area(V));
    let cx = 0, cz = 0; P.forEach((q) => { cx += q[0] / P.length; cz += q[1] / P.length; });
    const push = (x, yy, z, N) => { rp.push(x, yy, z); rn.push(...N); rc.push(c.r, c.g, c.b); re.push(...X); return rp.length / 3 - 1; };
    const flat = (Q, yy) => { for (const t of THREE.ShapeUtils.triangulateShape(Q.map((q) => new THREE.Vector2(q[0], q[1])), [])) { const [a, b2, d] = t.map((k) => Q[k]); const s = (b2[1] - a[1]) * (d[0] - a[0]) - (b2[0] - a[0]) * (d[1] - a[1]); const T = s > 0 ? [a, b2, d] : [a, d, b2]; ri.push(...T.map((q) => push(q[0], yy, q[1], [0, 1, 0]))); } };
    if (b.r && P.length < 13 && area < 1400) {
      const k = area < 250 ? .35 : .55, up = Math.min(3.2, Math.sqrt(area) * .13); const I = P.map((q) => [cx + (q[0] - cx) * k, cz + (q[1] - cz) * k]);
      for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; const a = new THREE.Vector3(P[i][0], h, P[i][1]), b2 = new THREE.Vector3(P[j][0], h, P[j][1]), d = new THREE.Vector3(I[j][0], h + up, I[j][1]), e = new THREE.Vector3(I[i][0], h + up, I[i][1]); const N = b2.clone().sub(a).cross(e.clone().sub(a)).normalize(); const s = [a, b2, d, e].map((v) => push(v.x, v.y, v.z, N.toArray())); ri.push(s[0], s[1], s[2], s[0], s[2], s[3]); }
      flat(I, h + up);
    } else flat(P, h);
  });
  const mk = (p, n, col, ex, idx, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aX', new THREE.Float32BufferAttribute(ex, 4)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
  // The city grows: volumes taller than the period allows stand part-sunk in the ground.
  const parsV = 'attribute vec4 aX; varying vec4 vX; uniform sampler2D uDown;'; const vert = 'vX=vec4(aX.xy,mod(aX.z,100.),aX.w); transformed.y-=texture2D(uDown,vec2((floor(aX.z/100.)+.5)/256.,.5)).r; transformed.y-=max(0.,aX.x-uEraH-fract(aX.z)*2.)+(aX.y>2.5?(1.-uModern)*max(0.,min(aX.x,uEraH)-9.5):aX.y>1.5?(1.-uFront)*(aX.x+4.):aX.y*(1.-uModern)*(aX.x+4.));';
  const walls = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {
    key: 'nb', uniforms: { uDown: { value: downT } }, parsV: parsV + 'varying vec2 vU;', vert: vert + 'vU=uv;', parsF: 'varying vec4 vX; varying vec2 vU;', frag: `{
      float g=fbm(vec2(vU.x*.7+vX.z,vWP.y*.35)); diffuseColor.rgb*=.80+.34*g; diffuseColor.rgb*=mix(.6,1.,smoothstep(0.,2.6,vWP.y));
      if(vU.x>-1.){ float top=1.+vX.w*${FH.toFixed(2)}; vec2 w=vec2(fract(vU.x),(vU.y-1.)/${FH.toFixed(2)}); float fl=floor(w.y); float ly=fract(w.y); float far=smoothstep(140.,60.,length(vWP-cameraPosition));
        if(vU.y>1.&&vU.y<top){ vec2 q=vec2(abs(w.x-.5)/.205,abs(ly-.50)/.28); float r=max(q.x,q.y); float fw=fwidth(vU.x), aa=fw*3.+.02;
          float trim=smoothstep(1.32+aa,1.32-aa,r)*step(.4,fract(vX.z*.37)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.16+.03,trim*far);
          float pane=smoothstep(1.+aa,1.-aa,r); float id=h21(vec2(floor(vU.x)+vX.z*13.,fl*3.+vX.z+floor(vWN.x*3.)*7.)); float on=step(id,uCity);
          float bk=smoothstep(.10,.03,fw); float bar=min(smoothstep(.010,.018+fw,abs(w.x-.5)),smoothstep(.009,.016+fw,abs(ly-.60))); bar=min(bar,smoothstep(1.,.93-fw*3.,r)); bar=mix(1.,bar,bk); float shade=smoothstep(.95,.55,(ly-.50)/.27);
          vec3 warm=mix(vec3(1.,.56,.22),vec3(1.,.74,.44),h11(id*91.)); warm=mix(warm,vec3(.62,.80,1.),step(.95,h11(id*37.)));
          vec3 trimC=vec3(.52,.50,.46); vec3 gl=mix(vec3(.05,.06,.07),uSkyHor*.35,.35*(1.-uNight)); gl=mix(gl,trimC,(1.-bar)*far); diffuseColor.rgb=mix(diffuseColor.rgb,gl*(.5+.5*shade),pane);
          xEmit+=pane*bar*on*warm*(.25+.95*h11(id*17.))*(.5+.6*smoothstep(-1.,1.,(ly-.5)/.27))*(.35+.65*uNight)*1.25; if(pane>.5) xRough=.25; } } }` });
  const w = new THREE.Mesh(mk(p, n, col, ex, idx, uv), walls); const depth = patchDepth({ key: 'nb', uniforms: { uDown: { value: downT } }, parsV, vert }); w.customDepthMaterial = depth;
  const rf = new THREE.Mesh(mk(rp, rn, rc, re, ri), patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'nbr', uniforms: { uDown: { value: downT } }, parsV, vert, snow: 1.5, frag: 'diffuseColor.rgb*=.75+.4*fbm(vWP.xz*.6); xSnowC=vec3(.80,.86,.98)*(.82+.24*fbm(vWP.xz*.25+vX.z));', parsF: 'varying vec4 vX;' })); rf.customDepthMaterial = patchDepth({ key: 'nb', uniforms: { uDown: { value: downT } }, parsV, vert, side: THREE.DoubleSide });
  w.castShadow = w.receiveShadow = rf.castShadow = rf.receiveShadow = true; const g = new THREE.Group(); g.add(w, rf);
  // Free look: whatever stands between the visitor and the house steps out of the way.
  const box = geo.b.map((b) => { const x = b.p.map((q) => q[0]), z = b.p.map((q) => q[1]); return [Math.min(...x) - 3, Math.max(...x) + 3, Math.min(...z) - 3, Math.max(...z) + 3]; });
  const inside = (P, x, z) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) on = !on; } return on; };
  g.userData.clear = (cam, tgt, dt) => { let moved = false; const dx = tgt.x - cam.x, dz = tgt.z - cam.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L; const want = new Uint8Array(tall.length); if (dt >= 0) for (const o of [-15, 0, 15]) for (let k = 0; k <= 22; k++) { const t = k / 22 * .86, x = cam.x + (dx + nx * o) * t + nx * (1 - t) * Math.sign(o) * 3, z = cam.z + (dz + nz * o) * t + nz * (1 - t) * Math.sign(o) * 3, y = cam.y + (4 - cam.y) * t; for (let i = 0; i < tall.length; i++) { const B = box[i]; if (want[i] || y > tall[i] + 2 || x < B[0] || x > B[1] || z < B[2] || z > B[3]) continue; if (k < 2 || inside(geo.b[i].p, x, z)) want[i] = 1; } }
    for (let i = 0; i < tall.length; i++) { const to = want[i] ? tall[i] + 5 : 0, v = down[i * 4], n = dt < 0 ? 0 : v + (to - v) * Math.min(1, dt * 5); if (Math.abs(n - v) > .01) { down[i * 4] = n; moved = true; } } if (moved) downT.needsUpdate = true; return moved; };
  return g;
}

// ---------------------------------------------------------------- the ground
export function ground(map) {
  map.colorSpace = THREE.NoColorSpace; map.anisotropy = 8; map.flipY = false;
  const m = patch(new THREE.MeshLambertMaterial({}), { key: 'gr', snow: 1, uniforms: { uG: { value: map } }, parsF: `uniform sampler2D uG;
    vec2 stones(vec2 p){ p*=vec2(5.2,4.); float r=floor(p.y); p.x+=.5*mod(r,2.)+.3*h11(r); vec2 i=floor(p),f=fract(p)-.5; f+=(vec2(h21(i),h21(i+7.))-.5)*.16; float d=max(abs(f.x),abs(f.y)); return vec2(smoothstep(.50,.34,d),h21(i+3.)); }
    vec3 lampSpec(vec3 p,vec3 v){ vec2 h=normalize(v.xz); float s=0.; for(int i=1;i<6;i++){ float k=float(i)*2.6; s+=texture2D(uLampT,(p.xz+h*k+130.)/260.).b*exp(-k*.16); } return vec3(1.,.58,.24)*s*uLampOn; }`,
    frag: `{ vec2 uvG=(vWP.xz+200.)/400.; vec3 G=(uvG.x>0.&&uvG.x<1.&&uvG.y>0.&&uvG.y<1.)?texture2D(uG,uvG).rgb:vec3(0.,.4,0.);
      vec2 q=vec2(dot(vWP.xz,vec2(.678,-.736)),dot(vWP.xz,vec2(.736,.678))); float ns=fbm(vWP.xz*.6), nf=vn(vWP.xz*14.);
      vec3 slab=vec3(.40,.385,.37)*(.82+.3*ns)*(.94+.12*h21(floor(q*vec2(1.6,2.4)))); slab*=1.-.22*smoothstep(.46,.5,max(abs(fract(q.x*1.6)-.5),abs(fract(q.y*2.4)-.5)));
      vec3 asph=vec3(.115,.118,.125)*(.75+.5*ns)*(.86+.28*nf); vec2 st=stones(q); vec3 cob=mix(vec3(.10,.09,.08),vec3(.34,.32,.30)*(.6+.75*st.y),st.x);
      vec3 yard=mix(vec3(.30,.27,.22)*(.7+.5*ns),slab,1.-uCobble); vec3 road=mix(asph,cob,uCobble); road=mix(road,yard,smoothstep(.75,.45,G.r)*step(.02,G.r)*uCobble);
      vec3 turf=mix(vec3(.23,.19,.13),mix(vec3(.12,.22,.06),vec3(.24,.24,.07),ns*uAutumn+.1*ns),smoothstep(0.,.6,uLeaf))*(.6+.6*nf)*(.75+.5*ns); turf=mix(turf,vec3(.55,.36,.10),uAutumn*step(.80,vn(vWP.xz*6.))*uLeaf*.8);
      float rd=smoothstep(.3,.7,G.r); vec3 c=mix(yard,road,rd); c=mix(c,turf,smoothstep(.35,.65,G.g)*(1.-rd)); float kerb=smoothstep(.12,.5,G.r)*smoothstep(.88,.5,G.r)*(1.-uCobble*.5); c=mix(c,vec3(.5,.49,.47),kerb*.35);
      c*=1.-.62*smoothstep(0.,.75,G.b); diffuseColor.rgb=c;
      float lane=q.y-33.; float track=smoothstep(.16,.42,abs(abs(abs(lane+.1)-1.5)-.78)+.12*(ns-.5)); xSnowK=mix(1.,.30+.55*track*smoothstep(.22,.55,ns+.12),rd*(1.-uCobble*.6)*smoothstep(7.,5.,abs(lane))); xSnowK*=mix(1.,.85,kerb);
      float wet=rd*(1.-uCobble*.45)*smoothstep(.05,.4,uSnow+.0)+.12*rd; xRough=mix(.95,.42,wet);
      vec3 V=normalize(vWP-cameraPosition); vec3 N=normalize(vec3((vn(vWP.xz*3.)-.5)*.10,1.,(vn(vWP.zx*3.+9.)-.5)*.10)); float fr=.04+.96*pow(1.-max(dot(-V,N),0.),5.);
      xEmit+=lampSpec(vWP,V)*fr*(wet*1.6+.05)*(1.-uSnow*xSnowK*.7)+mix(uSkyHor,uSkyTop,.4)*fr*wet*.5; }` });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 1, 1).rotateX(-Math.PI / 2), m); g.receiveShadow = true; return g;
}

// ---------------------------------------------------------------- sky
export function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uCloud: { value: .5 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `${GLSL.NOISE} uniform vec3 uSkyTop,uSkyHor,uFogC,uSun,uSunC; uniform float uNight,uTime,uCloud; varying vec3 vD;
      void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); vec3 sd=normalize(uSun); float az=dot(normalize(d.xz+1e-4),normalize(sd.xz+1e-4))*.5+.5; vec3 hor=mix(mix(uSkyHor,uSkyTop,.45)*1.05,uSkyHor,smoothstep(.15,.95,az)); vec3 c=mix(hor,uSkyTop,pow(smoothstep(0.,.75,h),.62)); c=mix(uFogC,c,smoothstep(-.02,.13,d.y));
        float s=max(dot(d,normalize(uSun)),0.); c+=uSunC*(pow(s,900.)*7.+pow(s,24.)*.22+pow(s,5.)*.10);
        if(d.y>.02){ vec2 p=d.xz/(d.y+.16); float f=fbm(p*1.3+uTime*.004)+.35*fbm(p*4.+uTime*.007); float k=smoothstep(.62,1.02,f+.30*uCloud)*uCloud*smoothstep(.02,.25,d.y); vec3 cl=mix(uSkyHor*1.05+.03,uSkyTop*.65,smoothstep(.55,1.25,f)); cl+=uSunC*pow(s,6.)*.35; c=mix(c,cl,k*.75);
          vec2 sc=vec2(atan(d.z,d.x)*60.,d.y*60.), sg=fract(sc)-.5; float si=h21(floor(sc)); float st=step(.94,si)*smoothstep(.16,.02,length(sg*vec2(sqrt(max(1.-d.y*d.y,.05)),1.)))*uNight*(1.-k)*smoothstep(.08,.35,d.y)*(.3+.9*fract(si*177.)); c+=st*vec3(.8,.9,1.)*(.7+.3*sin(uTime*2.+si*400.)); }
        gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m); o.frustumCulled = false; o.renderOrder = -5; return o;
}

// ---------------------------------------------------------------- lamps
export function lamps() {
  const D = [.678, -.736], N = [-.736, -.678], C = [13.65, 31.39]; const at = (s, o) => [C[0] + D[0] * s + N[0] * o, C[1] + D[1] * s + N[1] * o];
  const spots = [[-92, 5.4], [-68, -5.4], [-45, 5.4], [-24, -5.6], [-4, 5.3], [13, -5.6], [30, 5.4], [58, -5.4], [82, 5.4], [108, -5.4]].map(([s, o]) => at(s, o)); spots.push([-26, 8], [14, -21]);
  const parts = []; const cyl = (r0, r1, h, y, seg = 10) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); g.translate(0, y, 0); return g; };
  parts.push(cyl(.17, .21, .7, .35), cyl(.07, .1, 3.6, 2.4), cyl(.13, .09, .18, 4.2), cyl(.10, .20, .1, 4.32, 4), cyl(.30, .30, .04, 4.98, 4), cyl(.03, .30, .26, 5.13, 4), cyl(.035, .035, .14, 5.3)); const post = mergeGeometries(parts);
  for (const k of [0, 1, 2, 3]) { const a = k * Math.PI / 2; const b = new THREE.CylinderGeometry(.012, .012, .66, 4); b.rotateX(-.17); b.translate(0, 4.66, .235); b.rotateY(a + Math.PI / 4 * 0); parts.push(b); }
  void post; const frame = mergeGeometries(parts); const glow = new THREE.CylinderGeometry(.24, .15, .6, 4); glow.translate(0, 4.66, 0); const M = new THREE.Matrix4();
  const all = (g) => mergeGeometries(spots.map(([x, z]) => g.clone().applyMatrix4(M.makeRotationY(.74).setPosition(x, 0, z)))); const im = new THREE.Mesh(all(frame), solid(null, { color: '#17191c', snow: .5, gloss: .3 })), gm = new THREE.MeshBasicMaterial({ color: 0xffffff }), ig = new THREE.Mesh(all(glow), gm); im.castShadow = true; bakeLamps(spots);
  // soft halo around each lantern
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(spots.flatMap(([x, z]) => [x, 4.7, z]), 3));
  const halo = new THREE.Points(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: { value: 900 } }, vertexShader: 'uniform float uPx; varying float vF; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(uPx*6./-v.z,420.); vF=exp(v.z*.012); }', fragmentShader: 'uniform float uLampOn; varying float vF; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(1.-d,0.),3.2)*.55; gl_FragColor=vec4(vec3(1.,.62,.28)*a*uLampOn*vF,1.); }' })); halo.frustumCulled = false;
  const g = new THREE.Group(); g.add(im, ig, halo); return { group: g, bulb: gm, halo };
}

// ---------------------------------------------------------------- trees
function card(draw, s = 256) { const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function broadleaf(seed, H, cards) {
  const R = rng(seed); const P = [], N = [], I = [], LP = [], LN = [], LU = [], LC = [], LI = []; const tips = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const limb = (a, b, r0, r1, seg) => { const d = b.clone().sub(a).normalize(); const u = Math.abs(d.y) < .95 ? V(0, 1, 0) : V(1, 0, 0); const x = u.clone().cross(d).normalize(), y = d.clone().cross(x); const s = P.length / 3; for (const [c, r] of [[a, r0], [b, r1]]) for (let i = 0; i < seg; i++) { const t = i / seg * Math.PI * 2; const n = x.clone().multiplyScalar(Math.cos(t)).add(y.clone().multiplyScalar(Math.sin(t))); P.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); N.push(n.x, n.y, n.z); } for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; I.push(s + i, s + j, s + seg + j, s + i, s + seg + j, s + seg + i); } };
  const grow = (p, d, L, r, lv) => { const n = lv === 0 ? 5 : 3; let q = p.clone(), dir = d.clone(); for (let i = 0; i < n; i++) { dir.add(V((R() - .5) * .34, lv ? .05 : .02, (R() - .5) * .34)).normalize(); const e = q.clone().addScaledVector(dir, L / n); const r0 = r * (1 - i / n * .62), r1 = r * (1 - (i + 1) / n * .62); limb(q, e, r0, r1, lv === 0 ? 8 : lv === 1 ? 5 : 3); q = e; if (lv > 1) tips.push(q.clone());
      if (lv < 4 && !(lv === 0 && i < 1)) { const k = lv === 0 ? 3 : 2; for (let m = 0; m < k; m++) { const a = R() * Math.PI * 2, sp = .55 + R() * .55; const nd = dir.clone().add(V(Math.cos(a) * sp, .12 + R() * .3, Math.sin(a) * sp)).normalize(); grow(q, nd, L * (.44 + R() * .2) * (lv === 0 ? 1.05 - i * .10 : 1), r1 * .62, lv + 1); } } } tips.push(q.clone()); };
  grow(V(0, -.2, 0), V((R() - .5) * .1, 1, (R() - .5) * .1).normalize(), H * .78, H * .021, 0);
  const cen = V(0, H * .62, 0);
  for (let i = 0; i < cards; i++) { const t = tips[Math.floor(R() * tips.length)]; const c = t.clone().add(V((R() - .5) * 1.1, (R() - .5) * 1.0, (R() - .5) * 1.1)); const s = .42 + R() * .42; const n = c.clone().sub(cen).normalize().add(V((R() - .5) * .9, R() * .5, (R() - .5) * .9)).normalize(); const x = V(R() - .5, R() - .5, R() - .5).cross(n).normalize().multiplyScalar(s), y = n.clone().cross(x).normalize().multiplyScalar(s); const k = LP.length / 3; const sn = c.clone().sub(cen).normalize();
    for (const [a, b, uu, vv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { LP.push(c.x + x.x * a + y.x * b, c.y + x.y * a + y.y * b, c.z + x.z * a + y.z * b); LN.push(sn.x, sn.y * .7 + .3, sn.z); LU.push(uu, vv); LC.push(c.x, c.y, c.z); } LI.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3)); l.setAttribute('normal', new THREE.Float32BufferAttribute(LN, 3)); l.setAttribute('uv', new THREE.Float32BufferAttribute(LU, 2)); l.setAttribute('aCen', new THREE.Float32BufferAttribute(LC, 3)); l.setIndex(LI); return [g, l];
}
function conifer(seed, H) {
  const R = rng(seed); const P = [], N = [], T = [], I = []; const rows = Math.round(H * 2.6);
  for (let r = 0; r < rows; r++) { const f = r / rows, y = H * (.07 + .93 * f), len = (1 - f) * H * .25 + .18, n = Math.max(5, Math.round(13 - f * 7)), off = R() * 6.28; for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2 + (R() - .5) * .35, L = len * (.75 + R() * .5), dr = L * (.30 + R() * .22), w = L * .36 + .10; const cx = Math.cos(a), cz = Math.sin(a), k = P.length / 3; const pts = [[0, 0, -w * .35], [L, -dr, -w], [L, -dr, w], [0, 0, w * .35]]; pts.forEach(([x, yy, z], q) => { P.push(cx * x - cz * z, y + yy + (q === 1 || q === 2 ? L * .06 : 0), cz * x + cx * z); N.push(cx * .55, .8, cz * .55); T.push([0, 1, 1, 0][q], [0, 0, 1, 1][q]); }); I.push(k, k + 2, k + 1, k, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
}
export function trees(q) {
  const g = new THREE.Group(); const R = rng(77);
  const leafT = card((c, s) => { for (let i = 0; i < 95; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * s * .40, x = s / 2 + Math.cos(a) * r, y = s / 2 + Math.sin(a) * r, k = s * (.032 + R() * .026); c.save(); c.translate(x, y); c.rotate(R() * 6.28); const v = 120 + R() * 110 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.moveTo(0, -k * 1.35); c.bezierCurveTo(k * 1.15, -k * .7, k * .95, k * .8, 0, k * 1.2); c.bezierCurveTo(-k * .95, k * .8, -k * 1.15, -k * .7, 0, -k * 1.35); c.fill(); c.restore(); } });
  const needT = card((c, s) => { c.strokeStyle = '#4a3a28'; c.lineWidth = s * .018; c.beginPath(); c.moveTo(0, s / 2); c.lineTo(s * .98, s / 2); c.stroke(); for (let i = 0; i < 520; i++) { const x = R() * s * .97, sd = R() < .5 ? -1 : 1, L = (s * .47) * (1 - Math.pow(x / s, 2.2) * .75) * (.55 + R() * .5); const v = 90 + R() * 130 | 0; c.strokeStyle = `rgb(${v * .72 | 0},${v},${v * .74 | 0})`; c.lineWidth = s * .008 + R() * s * .006; c.beginPath(); c.moveTo(x, s / 2); c.lineTo(Math.min(s, x + L * .55), s / 2 + sd * L); c.stroke(); } });
  // [x, z, scale, kind(0..2 broadleaf, 3 spruce), planted with the 1964 house?]
  const T = [[8.6, 23.4, 1.05, 0, 1], [12.6, 16.6, .82, 1, 0], [-1.5, 6.5, .95, 2, 3], [5.5, 3.2, 1.05, 0, 3], [-14, 2, 1, 1, 3], [-8, -12, 1, 2, 3], [14, -8, .9, 1, 3], [15.6, 16.2, .82, 3, 1], [19.6, 10.2, 1.0, 3, 1], [22.6, 5.6, .72, 3, 1], [11.0, 11.4, .8, 1, 1], [27, 2.6, .9, 2, 1], [3.2, 28.4, 1.12, 0, 1], [6.6, 14.2, .5, 3, 1], [30.6, -2.6, .95, 1, 1],
    [-33, 6, 1.1, 1, 0], [-37, -8, .95, 2, 0], [-30, 17, 1, 0, 0], [-27, -34, 1.1, 0, 0], [-12, -34, .95, 1, 0], [2, -31, 1.05, 2, 0], [16, -26, 1.1, 0, 0], [30, -20, .95, 1, 0], [38, -30, 1.05, 2, 0], [47, -17, .9, 0, 0], [22, -40, 1, 1, 0], [52, -36, .8, 2, 0], [-14, -50, 1, 2, 0]];
  for (const [x, z] of [[62, 8], [70, 0], [66, 20], [76, 10], [84, 2], [74, 30], [85, 20], [94, 12], [84, 42], [95, 30], [104, 22], [58, 22], [92, 48]]) T.push([x + R() * 3, z + R() * 3, .75 + R() * .3, Math.floor(R() * 3), 2]);
  const vert = 'float gr=aEra<.5?1.:aEra<2.5?uStar:1.-uStar; transformed*=max(gr,.001);'; const parsV = 'attribute float aEra;';
  const BILL = `{ vec3 lo=transformed-aCen; float sz=length(lo)*.80; vec2 lq=(uv-.5)*2.; float la=h21(aCen.zx*5.)*6.28; lq=vec2(cos(la)*lq.x-sin(la)*lq.y,sin(la)*lq.x+cos(la)*lq.y); mat3 im=mat3(instanceMatrix); vec3 bR=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), bU=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 bo=(transpose(im)*(bR*lq.x+bU*lq.y))/length(im[0])*sz; float nd=distance(instanceMatrix[3].xz,cameraPosition.xz); transformed=aCen+mix(lo,bo,.78)*uLeaf*smoothstep(4.,10.,nd); }`;
  const sway = `transformed.xz+=vec2(sin(uTime*.9+aCen.x*2.+instanceMatrix[3].x),cos(uTime*.8+aCen.z*2.))*.035*aCen.y*.16;`;
  const bark = patch(new THREE.MeshLambertMaterial({ color: '#4b4038' }), { key: 'bark', vert, parsV, snow: .8, frag: 'diffuseColor.rgb*=.6+.8*vn(vec2(vWP.x*9.+vWP.z*9.,vWP.y*2.2));' });
  const leaf = patch(new THREE.MeshLambertMaterial({ map: leafT, alphaTest: .42, side: THREE.DoubleSide }), { key: 'leaf', snow: 0, parsV: parsV + 'attribute vec3 aCen; varying float vR;', vert: BILL + 'vR=h21(aCen.xz*7.);' + sway + vert, parsF: 'varying float vR;', frag: `{ if(uLeaf<.03) discard; vec3 a=mix(vec3(.13,.27,.05),vec3(.26,.38,.09),vR), b=mix(vec3(.62,.38,.06),vec3(.70,.22,.05),fract(vR*7.)); diffuseColor.rgb*=mix(a,b,smoothstep(.45,.0,vR+.55-uAutumn))*1.9; }` });
  const leafD = patchDepth({ key: 'leaf', side: THREE.DoubleSide, parsV: parsV + 'attribute vec3 aCen;', vert: BILL + vert }); leafD.map = leafT; leafD.alphaTest = .42; const barkD = patchDepth({ key: 'bark', vert, parsV });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); const put = (geo, mat, dep, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length); const era = new Float32Array(list.length); list.forEach((t, i) => { Q.setFromAxisAngle(Y, i * 2.4 + t[0]); M.compose(new THREE.Vector3(t[0], 0, t[1]), Q, new THREE.Vector3(t[2], t[2], t[2])); m.setMatrixAt(i, M); era[i] = t[4]; }); m.geometry.setAttribute('aEra', new THREE.InstancedBufferAttribute(era, 1)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = dep; g.add(m); };
  for (let k = 0; k < 3; k++) { const [a, b] = broadleaf(40 + k * 9, [13.5, 11.5, 12.5][k], q.low ? 900 : 2100); const list = T.filter((t) => t[3] === k); put(a, bark, barkD, list); put(b, leaf, leafD, list); }
  const nd = patch(new THREE.MeshLambertMaterial({ map: needT, alphaTest: .35, side: THREE.DoubleSide, color: '#5f8a78' }), { key: 'need', vert: 'vTip=uv.x;' + vert, parsV: parsV + 'varying float vTip;', snow: .8, parsF: 'varying float vTip;', frag: 'xSnowK=smoothstep(.25,1.,vTip)*(.35+.9*vn(vWP.xz*3.+vWP.y*2.)); diffuseColor.rgb*=.55+.6*vTip; xSnowC=vec3(.80,.87,.98);' }); const ndD = patchDepth({ key: 'need', vert, parsV, side: THREE.DoubleSide }); ndD.map = needT; ndD.alphaTest = .35; put(conifer(5, 11.5), nd, ndD, T.filter((t) => t[3] === 3)); return g;
}

// ---------------------------------------------------------------- weather and dust
export function snowfall(n) {
  const R = rng(9); const a = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { a[i * 3] = R(); a[i * 3 + 1] = R(); a[i * 3 + 2] = R(); s[i] = R(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uPx: { value: 900 } }, vertexShader: 'attribute float aS; uniform float uTime,uPx,uFall; varying float vA; void main(){ vec3 B=vec3(70.,34.,70.); vec3 p=position*B; p.y-=uTime*(1.1+aS*1.1); p.x+=sin(uTime*.5+aS*40.)*1.1+uTime*.35; p.z+=cos(uTime*.4+aS*30.)*.9; vec3 c=cameraPosition; p=mod(p-c,B)-B*.5+c; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float d=-v.z; gl_PointSize=uPx*(.035+.05*aS)/max(d,1.); vA=step(aS*.98,uFall)*smoothstep(.8,3.,d)*smoothstep(36.,18.,d)*(p.y>0.?1.:0.); if(vA<=0.) gl_Position=vec4(2.,2.,2.,1.); }', fragmentShader: 'uniform vec3 uSkyHor; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(vec3(.9,.94,1.),uSkyHor,.25)*.95,smoothstep(1.,.1,d)*vA*.8); }' })); o.frustumCulled = false; return o;
}
export function dust(n) {
  const R = rng(21); const a = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const r = Math.sqrt(R()) * 24, t = R() * 6.28; a[i * 3] = 4 + Math.cos(t) * r; a[i * 3 + 1] = R(); a[i * 3 + 2] = 14 + Math.sin(t) * r; s[i] = R(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); const u = { uDust: { value: 0 }, uPx: { value: 900 } };
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, ...u }, vertexShader: 'attribute float aS; uniform float uTime,uPx,uDust; varying float vA; varying float vS; void main(){ vec3 p=position; p.y=.5+p.y*9.*(.4+uDust)+sin(uTime*.3+aS*9.)*.5; p.xz+=vec2(sin(aS*50.+uTime*.12),cos(aS*30.+uTime*.1))*2.5; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(uPx*(3.+5.*aS)/max(-v.z,2.),500.); vA=uDust*(.35+.65*aS)*smoothstep(4.,12.,-v.z); vS=aS; if(uDust<.01) gl_Position=vec4(2.); }', fragmentShader: 'uniform vec3 uSkyHor,uFogC; varying float vA; varying float vS; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(uFogC,vec3(.72,.62,.50),.55)*(.75+.4*vS),pow(max(1.-d,0.),1.6)*vA*.16); }' })); o.frustumCulled = false; o.userData.u = u; return o;
}

// ---------------------------------------------------------------- cars
export function cars() {
  // side profile with wheel arches, pulled in above the waist and rounded at the ends
  const make = (L, W, o) => {
    const ra = o.r + .07, S = new THREE.Shape(); S.moveTo(0, o.base); for (const x of o.wheels) { S.lineTo(x * L - ra, o.base); S.absarc(x * L, o.r, ra, Math.PI + Math.asin((o.r - o.base) / ra), -Math.asin((o.r - o.base) / ra), true); } S.lineTo(L, o.base); for (const [x, y] of o.body.slice().reverse()) S.lineTo(x * L, y); S.closePath();
    const form = (g, w, belt, tuck) => { g.translate(-L / 2, 0, -w / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const e = Math.abs(p.getX(i)) / (L / 2), y = p.getY(i); p.setZ(i, p.getZ(i) * (1 - Math.max(0, y - belt) * tuck) * (1 - .16 * Math.pow(Math.max(0, e - .72) / .28, 2))); } g.computeVertexNormals(); return g; };
    const b = form(new THREE.ExtrudeGeometry(S, { depth: W - .2, bevelEnabled: true, bevelSize: .09, bevelThickness: .1, bevelSegments: 3, curveSegments: 10 }), W - .2, o.belt, .10);
    const cabin = (pts, w, bev) => form(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * L, y))), { depth: w, bevelEnabled: true, bevelSize: bev, bevelThickness: .1, bevelSegments: 3 }), w, o.belt, .34);
    const top = Math.max(...o.cab.map((p) => p[1])); const gl = cabin(o.cab, W - .34, .03); const mx = o.cab.reduce((s, p) => s + p[0], 0) / o.cab.length; const hi = o.cab.filter((p) => p[1] > top - .1); const rf = cabin([[hi[0][0] - .01, top - .02], [hi[0][0], top + .05], [hi[hi.length - 1][0], top + .05], [hi[hi.length - 1][0] + .01, top - .02]], W - .36, .04); void mx;
    const wh = [], ch = [], rd = []; for (const x of o.wheels) for (const z of [-1, 1]) { const t = new THREE.CylinderGeometry(o.r, o.r, .22, 22); t.rotateX(Math.PI / 2); t.translate(x * L - L / 2, o.r, z * (W / 2 - .14)); wh.push(t); const h = new THREE.CylinderGeometry(o.r * .52, o.r * .52, .235, 18); h.rotateX(Math.PI / 2); h.translate(x * L - L / 2, o.r, z * (W / 2 - .14)); ch.push(h); }
    const bx = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
    if (o.chrome) { for (const e of [-1, 1]) ch.push(bx(.10, .11, W * .86, e * (L / 2 + .09), .50, 0)); for (const z of [-1, 1]) ch.push(bx(L * .74, .025, .02, 0, o.belt - .12, z * (W / 2 + .005))); ch.push(bx(.05, .17, W * .5, L / 2 + .07, .70, 0)); }
    for (const z of [-1, 1]) { const h = new THREE.CylinderGeometry(.10, .10, .08, 16); h.rotateZ(Math.PI / 2); h.translate(L / 2 + .05, o.lampY, z * W * .36); ch.push(h); rd.push(bx(.06, .16, .16, -L / 2 - .06, o.lampY, z * W * .36)); }
    return { b: mergeGeometries([b, rf].map((g) => g.index ? g.toNonIndexed() : g)), gl, wh: mergeGeometries(wh), ch: mergeGeometries(ch.map((g) => g.index ? g.toNonIndexed() : g)), rd: mergeGeometries(rd) };
  };
  const chaika = make(5.6, 1.98, { base: .30, r: .37, wheels: [.21, .79], belt: .98, lampY: .74, chrome: 1, body: [[0, .52], [.005, .90], [.03, 1.0], [.28, 1.0], [.70, 1.0], [.96, .94], [.995, .84], [1, .52]], cab: [[.29, .98], [.37, 1.44], [.60, 1.46], [.70, .98]] });
  const volga = make(4.75, 1.78, { base: .30, r: .35, wheels: [.21, .79], belt: 1.0, lampY: .78, chrome: 1, body: [[0, .55], [.005, .92], [.04, 1.03], [.30, 1.04], [.70, 1.04], [.95, .98], [.99, .86], [1, .55]], cab: [[.27, 1.02], [.37, 1.52], [.62, 1.54], [.73, 1.02]] });
  const suv = make(4.65, 1.86, { base: .34, r: .37, wheels: [.19, .80], belt: 1.08, lampY: .86, body: [[0, .55], [0, 1.0], [.03, 1.12], [.30, 1.13], [.72, 1.12], [.95, 1.0], [.995, .88], [1, .55]], cab: [[.05, 1.10], [.13, 1.60], [.55, 1.66], [.74, 1.10]] });
  const g = new THREE.Group(); const glass = solid(null, { color: '#0c1116', snow: .25, gloss: 1.1 }), tyre = solid(null, { color: '#121212', snow: .2 }), chrome = solid(null, { color: '#8f959a', snow: .1, gloss: 1 }), red = solid(null, { color: '#7d1410', snow: .1, gloss: .5 });
  const put = (m, col, x, z, r) => { const o = new THREE.Group(); const body = solid(null, { color: col, snow: .8, gloss: .6 }); [[m.b, body], [m.gl, glass], [m.wh, tyre], [m.ch, chrome], [m.rd, red]].forEach(([a, b]) => { const k = new THREE.Mesh(a, b); k.castShadow = b !== chrome && b !== red; k.receiveShadow = true; o.add(k); }); o.position.set(x, 0, z); o.rotation.y = r; return o; };
  const lane = Math.atan2(.736, .678); const soviet = new THREE.Group(), modern = new THREE.Group(); // parked along the near kerb
  const P = (s, o) => [13.65 + .678 * s - .736 * o, 31.39 - .736 * s - .678 * o]; const at = (m, c, s, o, f) => put(m, c, ...P(s, o), lane + (f ? Math.PI : 0));
  soviet.add(at(chaika, '#090a0d', 21.5, 3.4, 0), at(volga, '#11161c', 29.6, 3.5, 0), at(volga, '#4a5a60', -22, 3.5, 1)); modern.add(at(suv, '#22252a', 17.2, 3.5, 0), at(suv, '#6c7278', 23.8, 3.5, 0), at(suv, '#dfe1e2', 1.6, 3.5, 0), at(suv, '#5b1d1a', 37.4, 3.5, 1)); g.add(soviet, modern); return { group: g, soviet, modern };
}

/** Smoke from the yard of No. 10, where the embassy burned its papers in June 1941. */
export function smoke(n, at = [-6, 3, 86], k = 1) {
  const R = rng(1941), s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = i / n + R() * .02; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); const u = { uSmoke: { value: 0 }, uPx: { value: 900 }, uAt: { value: new THREE.Vector3(...at) }, uK: { value: k } };
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, ...u }, vertexShader: `uniform vec3 uAt; uniform float uTime,uPx,uSmoke,uK; attribute float aS; varying float vA; varying float vY; void main(){ float t=fract(aS+uTime*.022); vec3 p=uAt; p.y+=t*52.*uK; p.x+=t*t*34.+sin(aS*60.+uTime*.3)*(1.+t*7.); p.z+=cos(aS*47.+uTime*.2)*(1.+t*6.)-t*10.; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(uPx*(3.+t*22.)/max(-v.z,2.),620.); vA=uSmoke*smoothstep(0.,.06,t)*pow(1.-t,1.4); vY=t; if(uSmoke<.01) gl_Position=vec4(2.); }`, fragmentShader: `uniform vec3 uSkyHor; varying float vA; varying float vY; void main(){ float d=length(gl_PointCoord-.5)*2.; vec3 c=mix(vec3(1.,.42,.12)*1.1,mix(uSkyHor*.5,vec3(.16,.16,.19),.4),smoothstep(0.,.16,vY)); gl_FragColor=vec4(c,pow(max(1.-d,0.),1.5)*vA*.30); }` })); o.frustumCulled = false; o.userData.u = u; return o;
}
