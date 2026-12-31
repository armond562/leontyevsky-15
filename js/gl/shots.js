// Camera and weather for each point of the tour. A shot lists only what differs
// from BASE; the tour blends every number and colour between neighbouring shots.
import * as THREE from 'three';
const c = (h) => new THREE.Color(h);

export const BASE = {
  pos: [44, 9, 30], tgt: [2, 10, 4], fov: 38, fovP: 1.25, pull: 1, sx: .16, sy: 0, syP: -.17, sway: 1, shR: 72,
  skyTop: c('#16316e'), skyHor: c('#dca085'), fogC: c('#56689a'), fog: .0042, cloud: .40,
  az: 4.35, el: .07, sun: .9, sunC: c('#ff9a62'), sunSky: 1.1, amb: 2.1, exp: 1.18, bloom: .5, vig: .6, old: 0,
  snow: 1, fall: 1, leaf: 0, autumn: 0, night: .75, city: .42, lamp: 1, eraH: 60, modern: 1, cobble: 0,
  star: 1, museum: 0, mansion: 0, fenceOld: 0, fenceNow: 1, solar: 0, cars: 1, dust: 0, smoke: 0, smoke2: 0, sat: 1.02, ao: .9, aoR: 2.6, mist: .35, ap: .9, fd: 0, numC: c('#e9e6df'), table: 0, plate: 0, oldLit: 0, home: .5, glow: 1, front: 0,
};
const mix = (...a) => Object.assign({}, ...a);
const NIGHT = { skyTop: c('#0f1d42'), skyHor: c('#3f4f80'), fogC: c('#26345c'), fog: .0052, el: .62, sun: .95, az: 1.9, sunC: c('#9fb6f2'), sunSky: .10, amb: 1.35, night: 1, cloud: .35, exp: 1.15, bloom: .55, vig: .7 };
const OLD = { star: 0, fenceNow: 0, fenceOld: 1, museum: 1, mansion: 1, cobble: 1, modern: 0, cars: 0, solar: 0, snow: 0, fall: 0 };
const GOLD = { skyTop: c('#5b8cc6'), skyHor: c('#f6d09c'), fogC: c('#d8bd98'), fog: .0044, az: 2.02, el: .44, sun: 4.4, sunC: c('#ffc682'), sunSky: 1, amb: 1.75, night: 0, city: 0, lamp: 0, leaf: 1, exp: .92, bloom: .18, cloud: .6, vig: .5 };
const GREY = { skyTop: c('#949a9f'), skyHor: c('#dcd7c9'), fogC: c('#b9b6ab'), fog: .0058, az: 2.3, el: .75, sun: 1.7, sunC: c('#fff1dc'), sunSky: .2, amb: 2.7, night: 0, city: .02, lamp: 0, leaf: .8, autumn: .25, exp: 1.12, bloom: .1, cloud: 1, vig: .55 };
const DAY = { skyTop: c('#3f80c8'), skyHor: c('#d4e6f0'), fogC: c('#c2d4df'), fog: .0032, az: 2.6, el: .66, sun: 4.6, sunC: c('#fff0d6'), sunSky: .8, amb: 2.05, night: 0, city: 0, lamp: 0, snow: 0, fall: 0, leaf: 1, exp: 1.04, bloom: .12, cloud: .5, vig: .42 };
const AIR = { front: 1, shR: 190, az: 1.15, el: .36, sun: 1.5, sunC: c('#c3cdf5'), sunSky: .4, vig: .6, sway: .5 };

export const SHOTS = {
  hero: { pos: [63, 5.4, 42], tgt: [0, 18, 3], fov: 38, sx: .18, syP: -.10, fovP: 1.5, ap: .5 },
  lane: mix(AIR, { pos: [88, 112, 104], tgt: [8, 0, 10], fov: 34, fall: .35, sx: .17, city: .6, fog: .0019, pull: 1.4, skyHor: c('#7f86a8'), mist: 0, ap: 2.6, aoR: 7 }),
  scott: mix(OLD, GOLD, { eraH: 11, pos: [58.5, 4.6, 24.5], tgt: [19.5, 9.2, 8], fov: 33, sx: .19, fovP: 1.35, ap: .6, mist: .22, fog: .0030, numC: c('#ffffff'), cloud: .35, skyTop: c('#3f7cc4') }),
  scott2: mix(OLD, GOLD, { front: 1, eraH: 11, pos: [36, 3.2, 1.5], tgt: [18, 6.4, 12], fov: 40, sx: .17, fovP: 1.3, ap: .18 }),
  theatre: mix(OLD, { eraH: 13, leaf: 1, skyTop: c('#2a3a78'), skyHor: c('#e8a07c'), fogC: c('#7d7298'), az: 5.0, el: .10, sun: 1.0, sunC: c('#ff9e78'), sunSky: 1, night: .55, city: .16, lamp: .95, oldLit: .75, amb: 1.7, pos: [54, 3.6, 33], tgt: [17.5, 8.6, 10.5], fov: 36, sx: .18, exp: 1.12, bloom: .45, fovP: 1.35, ap: .6, fog: .0036, numC: c('#ffe6d2') }),
  plateFar: mix(OLD, GREY, { front: 1, leaf: .12, autumn: 0, eraH: 17, pos: [40.2, 1.7, 10.6], tgt: [23, 3.5, 20.9], fov: 48, plate: 1, sx: .17, old: .75, sway: .6, fovP: 1.15, syP: -.14, ap: .2 }),
  plate: mix(OLD, GREY, { front: 1, leaf: .12, autumn: 0, eraH: 17, pos: [36.08, 1.35, 15.05], tgt: [22.33, 3.35, 21.07], fov: 47, plate: 1, sx: .17, old: .8, sway: 0, fovP: 1.18, syP: -.14, ap: 0 }),
  plateOff: mix(OLD, GREY, { front: 1, leaf: .12, autumn: 0, eraH: 17, pos: [36.08, 1.35, 15.05], tgt: [22.33, 3.35, 21.07], fov: 47, plate: 0, sx: .17, old: .35, sway: 0, fovP: 1.18, syP: -.14, ap: .15 }),
  museum: mix(OLD, GREY, { eraH: 17, pos: [42, 4.6, 47], tgt: [1, 9.4, 27], fov: 37, plate: 0, sx: .18, old: .15, autumn: .5, fovP: 1.35, mist: .2, fog: .0024, ap: .6, cloud: .7, numC: c('#41619f') }),
  night: mix(OLD, NIGHT, { leaf: .9, autumn: .3, eraH: 22, city: .06, lamp: .25, oldLit: .12, pos: [-24, 25, 62], tgt: [66, 2, -24], fov: 42, sx: .15, skyTop: c('#141f45'), skyHor: c('#8d6f74'), fogC: c('#3a3f5c'), amb: 1.9, sun: 2.0, exp: 1.3, front: 1, shR: 120, smoke2: 1, mist: .5, ap: .6, numC: c('#e8ddd2'), az: 3.75, el: .5 }),
  night2: mix(OLD, NIGHT, { leaf: 1, eraH: 22, city: .03, lamp: 0, oldLit: .06, pos: [31, 27, 13], tgt: [-8, 9.5, 80], fov: 46, sx: .15, skyTop: c('#141f45'), skyHor: c('#8d6f74'), fogC: c('#3d3f5c'), amb: 1.9, sun: 2.0, exp: 1.3, front: 1, shR: 110, smoke: 1, mist: .4, ap: .6, numC: c('#e8ddd2'), az: .75, el: .5 }),
  build0: mix(OLD, DAY, { skyTop: c('#4f86c4'), skyHor: c('#f3dcc2'), fogC: c('#d6cabd'), az: 1.9, el: .40, sunC: c('#ffdcae'), sun: 4.2, leaf: .5, eraH: 28, pos: [56, 17, 34], tgt: [4, 7, 8], fov: 42, sx: .16 }),
  build1: mix(OLD, DAY, { skyTop: c('#4f86c4'), skyHor: c('#efdcc8'), fogC: c('#d6cabd'), az: 2.1, el: .46, sun: 4.0, leaf: .5, eraH: 28, museum: 0, mansion: 0, fenceOld: 0, dust: 1, pos: [54, 21, 38], tgt: [2, 6, 6], fov: 43, sx: .16 }),
  build2: mix(DAY, { eraH: 30, modern: 0, leaf: .6, star: .0, fenceNow: 0, dust: .25, cars: 0, pos: [50, 26, 40], tgt: [-2, 9, 2], fov: 44, sx: .15, cobble: 0 }),
  build3: mix(DAY, { eraH: 32, modern: 0, leaf: .85, star: 1, fenceNow: 0, dust: 0, cars: 0, home: 0, pos: [54, 15, 55], tgt: [-2, 17, 2], fov: 41, sx: .15, ap: .5, mist: .15 }),
  windows: mix(NIGHT, { pos: [37, 13.5, 38], tgt: [1.2, 11.2, 3], fov: 42, sx: .15, sy: -.05, syP: -.13, home: 0, city: .25, fall: .22, amb: 1.7, exp: 1.2, sway: .5, fovP: 1.45, pull: 1.42, ap: .35, mist: .3 }),
  stairs: mix(NIGHT, { pos: [35, 13.5, 35.5], tgt: [1.2, 12.4, 3], fov: 40, sx: .17, syP: -.20, home: 0, city: .25, fall: .25, amb: 1.6, exp: 1.18, sway: .7, fovP: 1.45, pull: 1.42, ap: .35, mist: .3, sun: 1.5 }),
  last: mix(NIGHT, { skyTop: c('#1d3060'), skyHor: c('#8593bb'), fogC: c('#55668c'), pos: [62, 9, 47], tgt: [0, 16, 4], fov: 37, sx: .16, home: .0, city: .12, lamp: .6, fall: .6, amb: 1.6, cars: 2, ap: .6 }),
  summer: mix(DAY, { skyTop: c('#6d9bd2'), skyHor: c('#ffd2a0'), fogC: c('#e6cdb4'), az: 2.0, el: .30, sun: 4.4, sunC: c('#ffc07a'), amb: 1.95, exp: 1.06, cloud: .55, pos: [61, 7, 45], tgt: [0, 17, 3], fov: 38, sx: .27, cars: 2, home: 0, solar: 1, ap: .5, mist: .3, syP: -.22 }),
  table: mix(NIGHT, { table: 1, skyTop: c('#1a2c5e'), skyHor: c('#c08a78'), fogC: c('#4a5478'), snow: 0, fall: 0, leaf: 1, pos: [47.8, 11.9, 32.2], tgt: [39.3, 7.9, 26.4], fov: 40, sx: .18, syP: -.23, fovP: 1.25, home: .75, city: .6, cars: 2, solar: 1, amb: 1.5, exp: 1.12, ap: 1.5, aoR: .7, mist: 0, sway: .8, bloom: .34 }),
  around: mix(AIR, { skyTop: c('#2f4a86'), skyHor: c('#e7b08e'), fogC: c('#7d86a6'), pos: [46, 232, 196], tgt: [25, 0, 14], fov: 42, sx: .15, sy: 0, syP: -.21, fog: .0008, az: 4.55, el: .26, sun: 3.4, sunC: c('#ffb688'), snow: 1, fall: .15, city: .5, amb: 1.5, exp: 1.12, home: .5, cars: 2, solar: 1, pull: 1.62, mist: 0, ap: 3.2, aoR: 9, sat: 1.1 }),
  today: mix(DAY, { pos: [58, 9, 45], tgt: [0, 15.5, 3], fov: 38, sx: .17, cars: 2, autumn: .3, home: 0, solar: 1, ap: .5, mist: .15 }),
  today2: mix(DAY, { front: 1, pos: [30, 47, 34], tgt: [-3, 16, 1], fov: 40, sx: .17, cars: 2, autumn: .3, home: 0, solar: 1, az: 2.95, el: .7 }),
  open: mix(NIGHT, { pos: [64, 15, 47], tgt: [2, 9, 6], fov: 36, sx: .1, fall: .7, home: .35, city: .4, cars: 2, solar: 1, amb: 1.5 }),
};
/** Year monuments: d metres from the camera along its view, x metres to the right, h metres tall. */
export const NUMS = {
  hero: { text: '15', roof: 1, h: 15, glow: 1 }, scott: { text: '1857', d: 122, x: -3, h: 33, b: 13 }, theatre: { text: '1863', d: 118, x: -9, h: 31, b: 13 }, museum: { text: '1914', d: 116, x: 1, h: 30, b: 14 }, night: { text: '1919', d: 150, x: 10, h: 34, b: 6 },
  summer: { text: '2012', roof: 1, h: 12 }, night2: { text: '1941', d: 165, x: -2, h: 40, b: 6 }, build3: { text: '1964', roof: 1, h: 13 }, plenum: { text: '1967', roof: 1, h: 12, glow: .9 }, redrawn: { text: '1968', roof: 1, h: 12, glow: .9 }, last: { text: '2008', roof: 1, h: 12 }, today: { text: '2026', roof: 1, h: 12 }, open: { text: '15', roof: 1, h: 14, glow: 1 },
};
function stand(shot, n, k = 1) { if (!n) return []; const dx = shot.tgt[0] - shot.pos[0], dz = shot.tgt[2] - shot.pos[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; if (n.roof) return [{ text: n.text, at: n.at || [-1, 1], y: 25.6, yaw: Math.atan2(-ux, -uz) + (n.yaw || 0), h: n.h, glow: n.glow, k }]; return [{ text: n.text, b: n.b, at: [shot.pos[0] + ux * n.d - uz * n.x, shot.pos[2] + uz * n.d + ux * n.x], yaw: Math.atan2(-ux, -uz) + (n.yaw || 0), h: n.h, k }]; }
/** The sign for free look, on the roof of the 1964 house. */
export const signFor = (era, light) => (era > 1950 ? [{ text: era === 2026 ? '15' : String(era), at: [-1, 1], y: 25.6, yaw: .82, h: 13, glow: light === 'day' ? 0 : 1, k: 1 }] : []);
export function full(name) { const s = { ...BASE, ...(typeof name === 'string' ? SHOTS[name] : name) }; s.nums = typeof name === 'string' ? stand(s, NUMS[name]) : []; return s; }
export function blend(a, b, t) {
  const o = {}; for (const k in BASE) { const x = a[k], y = b[k]; if (Array.isArray(x)) o[k] = x.map((v, i) => v + (y[i] - v) * t); else if (x.isColor) o[k] = x.clone().lerp(y, t); else if (k === 'cars') o[k] = t < .5 ? x : y; else o[k] = x + (y - x) * t; }
  const go = Math.max(0, 1 - t / .45), come = Math.max(0, (t - .5) / .5); o.nums = [...(a.nums || []).filter((n) => !(b.nums || []).some((m) => m.text === n.text)).map((n) => ({ ...n, k: n.k * go })), ...(b.nums || []).map((n) => ({ ...n, k: n.k * ((a.nums || []).some((m) => m.text === n.text) ? 1 : come) }))];
  return o;
}
