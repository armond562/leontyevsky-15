// The years stand in the scene as monuments: extruded numerals, snow and lamplight included.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAP, DIGITS } from './digits.js'; import { solid } from './surfaces.js'; import { U, patch } from './shared.js';

const cache = new Map();
function digit(ch) {
  if (cache.has(ch)) return cache.get(ch); const [adv, d] = DIGITS[ch]; const S = 1 / CAP; const path = new THREE.ShapePath(); const T = d.match(/[MLQCZ][^MLQCZ]*/g);
  for (const t of T) { const v = t.slice(1).trim().split(' ').map((x) => x * S); if (t[0] === 'M') path.moveTo(...v); else if (t[0] === 'L') path.lineTo(...v); else if (t[0] === 'Q') path.quadraticCurveTo(...v); else if (t[0] === 'C') path.bezierCurveTo(...v); }
  const g = new THREE.ExtrudeGeometry(path.toShapes(false), { depth: .16, bevelEnabled: true, bevelThickness: .012, bevelSize: .010, bevelOffset: -.010, bevelSegments: 2, curveSegments: 10 }); const r = [adv * S, g]; cache.set(ch, r); return r;
}
export function numerals() {
  const g = new THREE.Group(), made = new Map(); const glow = { value: 0 }, tube = { value: new THREE.Color('#ff7a3c') };
  // On a roof the numerals become an illuminated sign: a lit face inside a darker rim.
  const mat = patch(new THREE.MeshLambertMaterial({ color: '#ffffff' }), { key: 'num', snow: 1.1, gloss: .16, uniforms: { uGlow: glow, uTube: tube }, parsF: 'uniform float uGlow; uniform vec3 uTube;', frag: 'if(uGlow>.001){ float f=smoothstep(.55,.9,abs(dot(normalize(vWN),normalize(vec3(vWP.x-cameraPosition.x,0.,vWP.z-cameraPosition.z))))); vec2 b=fract(vWP.xy*vec2(1.6,1.6))-.5; xEmit+=uTube*f*uGlow*(1.05+.35*smoothstep(.34,.10,length(b))); diffuseColor.rgb*=mix(1.,.35,uGlow); xSnowK=mix(1.,.55,uGlow); }' });
  // the scaffold that carries the sign
  const bars = []; const bar = (x0, y0, x1, y1, z) => { const L = Math.hypot(x1 - x0, y1 - y0), b = new THREE.BoxGeometry(L, .012, .012); b.rotateZ(Math.atan2(y1 - y0, x1 - x0)); b.translate((x0 + x1) / 2, (y0 + y1) / 2, z); bars.push(b); }; for (let i = -6; i <= 6; i++) { const x = i * .2; bar(x, -.16, x, .96, -.12); if (i < 6) { bar(x, -.16, x + .2, .12, -.12); bar(x, .12, x + .2, -.16, -.12); } } for (const y of [-.02, .3, .62, .94]) bar(-1.24, y, 1.24, y, -.12); for (let i = -6; i <= 6; i += 2) { const b = new THREE.BoxGeometry(.012, .012, .42); b.rotateX(-.9); b.translate(i * .2, .02, -.28); bars.push(b); }
  const frame = new THREE.Mesh(mergeGeometries(bars), solid(null, { color: '#2a2f38', snow: .3 })); frame.castShadow = true; frame.frustumCulled = false; frame.visible = false; g.add(frame); void U;
  /** list: [{ text, at:[x,z], yaw, h, k }] ; k 0..1 raises the numeral out of the ground */
  const set = (list) => {
    for (const m of made.values()) m.visible = false; frame.visible = false; let sig = '', lit = 0;
    for (const n of list) { if (n.k < .002) continue; let m = made.get(n.text); if (!m) { let x = 0; const parts = [...n.text].map((c) => { const [w, q] = digit(c); const p = q.clone(); p.translate(x, 0, 0); x += w * 1.02; return p; }); const q = mergeGeometries(parts); q.translate(-x / 2, 0, -.08); m = new THREE.Mesh(q, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; made.set(n.text, m); g.add(m); }
      const e = 1 - Math.pow(1 - n.k, 3); m.visible = true; m.scale.set(n.h, n.h, n.h); m.position.set(n.at[0], n.y ? n.y + (e - 1) * n.h * .9 : (e - 1) * (n.h + (n.b || 0)) * 1.05 + (n.b || 0) - .1, n.at[1]); m.rotation.y = n.yaw; sig += n.text + e.toFixed(3); if (n.y) { const w = n.h * n.text.length / 4.1; frame.visible = true; frame.scale.set(w, n.h * e, n.h); frame.position.set(n.at[0], n.y, n.at[1]); frame.rotation.y = n.yaw; } lit = Math.max(lit, (n.glow || 0) * n.k); }
    glow.value = lit;
    return sig;
  };
  return { group: g, set, mat };
}
