// Camera and weather for each point of the tour. A shot lists only what differs
// from BASE; the tour blends every number and colour between neighbouring shots.
import * as THREE from 'three';
const c = (h) => new THREE.Color(h);

export const BASE = {
  pos: [44, 9, 30], tgt: [2, 10, 4], fov: 38, fovP: 1.25, pull: 1, sx: .16, sy: 0, syP: -.17, sway: 1, shR: 72,
  skyTop: c('#1d3a78'), skyHor: c('#c49488'), fogC: c('#4d5c86'), fog: .0050, cloud: .62,
  az: 4.35, el: .07, sun: .9, sunC: c('#ff9a62'), sunSky: 1.1, amb: 2.1, exp: 1.18, bloom: .5, vig: .6, old: 0,
  snow: 1, fall: 1, leaf: 0, autumn: 0, night: .75, city: .42, lamp: 1, eraH: 60, modern: 1, cobble: 0,
  star: 1, museum: 0, mansion: 0, fenceOld: 0, fenceNow: 1, solar: 0, cars: 1, dust: 0, smoke: 0, smoke2: 0, plate: 0, oldLit: 0, home: .5, glow: 1, front: 0,
};
const mix = (...a) => Object.assign({}, ...a);
const NIGHT = { skyTop: c('#0f1d42'), skyHor: c('#3f4f80'), fogC: c('#26345c'), fog: .0052, el: .62, sun: .95, az: 1.9, sunC: c('#9fb6f2'), sunSky: .10, amb: 1.35, night: 1, cloud: .35, exp: 1.15, bloom: .55, vig: .7 };
const OLD = { star: 0, fenceNow: 0, fenceOld: 1, museum: 1, mansion: 1, cobble: 1, modern: 0, cars: 0, solar: 0, snow: 0, fall: 0 };
const GOLD = { skyTop: c('#5b8cc6'), skyHor: c('#f6d09c'), fogC: c('#d8bd98'), fog: .0044, az: 2.02, el: .44, sun: 4.4, sunC: c('#ffc682'), sunSky: 1, amb: 1.75, night: 0, city: 0, lamp: 0, leaf: 1, exp: .92, bloom: .18, cloud: .6, vig: .5 };
const GREY = { skyTop: c('#949a9f'), skyHor: c('#dcd7c9'), fogC: c('#b9b6ab'), fog: .0058, az: 2.3, el: .75, sun: 1.7, sunC: c('#fff1dc'), sunSky: .2, amb: 2.7, night: 0, city: .02, lamp: 0, leaf: .8, autumn: .25, exp: 1.12, bloom: .1, cloud: 1, vig: .55 };
const DAY = { skyTop: c('#3f80c8'), skyHor: c('#d4e6f0'), fogC: c('#c2d4df'), fog: .0032, az: 2.6, el: .66, sun: 4.6, sunC: c('#fff0d6'), sunSky: .8, amb: 2.05, night: 0, city: 0, lamp: 0, snow: 0, fall: 0, leaf: 1, exp: 1.04, bloom: .12, cloud: .5, vig: .42 };
const AIR = { front: 1, shR: 190, az: 1.15, el: .36, sun: 1.5, sunC: c('#c3cdf5'), sunSky: .4, vig: .6, sway: .5 };

export const SHOTS = {
  hero: { pos: [54, 5.6, 34], tgt: [1, 11.4, 4], fov: 40, sx: .17, syP: -.10, fovP: 1.5 },
  lane: mix(AIR, { pos: [88, 112, 104], tgt: [8, 0, 10], fov: 34, fall: .35, sx: .17, city: .6, fog: .0019, pull: 1.4, skyHor: c('#7f86a8') }),
  scott: mix(OLD, GOLD, { eraH: 11, pos: [47, 5.4, 19.5], tgt: [19, 6.7, 7], fov: 34, sx: .19, fovP: 1.35 }),
  scott2: mix(OLD, GOLD, { front: 1, eraH: 11, pos: [36, 3.2, 1.5], tgt: [18, 6.4, 12], fov: 40, sx: .17, fovP: 1.3 }),
  theatre: mix(OLD, { eraH: 13, leaf: 1, skyTop: c('#2a3a78'), skyHor: c('#e8a07c'), fogC: c('#7d7298'), az: 5.0, el: .10, sun: 1.0, sunC: c('#ff9e78'), sunSky: 1, night: .55, city: .16, lamp: .95, oldLit: .75, amb: 1.7, pos: [38, 4, 25.5], tgt: [17, 5.4, 10], fov: 38, sx: .18, exp: 1.12, bloom: .45, fovP: 1.35 }),
  plateFar: mix(OLD, GREY, { front: 1, leaf: .12, autumn: 0, eraH: 17, pos: [40.2, 1.7, 10.6], tgt: [23, 3.5, 20.9], fov: 48, plate: 1, sx: .17, old: .75, sway: .6, fovP: 1.15, syP: -.14 }),
  plate: mix(OLD, GREY, { front: 1, leaf: .12, autumn: 0, eraH: 17, pos: [36.08, 1.35, 15.05], tgt: [22.33, 3.35, 21.07], fov: 47, plate: 1, sx: .17, old: .8, sway: 0, fovP: 1.18, syP: -.14 }),
  plateOff: mix(OLD, GREY, { front: 1, leaf: .12, autumn: 0, eraH: 17, pos: [36.08, 1.35, 15.05], tgt: [22.33, 3.35, 21.07], fov: 47, plate: 0, sx: .17, old: .35, sway: 0, fovP: 1.18, syP: -.14 }),
  museum: mix(OLD, GREY, { eraH: 17, pos: [31, 5.4, 36], tgt: [2, 6.6, 25.5], fov: 42, plate: 0, sx: .18, old: .15, autumn: .5, fovP: 1.35 }),
  night: mix(OLD, NIGHT, { leaf: .9, autumn: .3, eraH: 22, city: .06, lamp: .25, oldLit: .12, pos: [-24, 25, 62], tgt: [66, 2, -24], fov: 42, sx: .15, skyTop: c('#141f45'), skyHor: c('#94675f'), fogC: c('#3a3f5c'), amb: 1.7, sun: 1.5, exp: 1.3, front: 1, shR: 120, smoke2: 1 }),
  night2: mix(OLD, NIGHT, { leaf: 1, eraH: 22, city: .03, lamp: 0, oldLit: .06, pos: [25, 21, 19], tgt: [-9, 3, 78], fov: 46, sx: .15, skyTop: c('#141f45'), skyHor: c('#a06a60'), fogC: c('#3d3f5c'), amb: 1.7, sun: 1.5, exp: 1.3, front: 1, shR: 110, smoke: 1 }),
  build0: mix(OLD, DAY, { skyTop: c('#4f86c4'), skyHor: c('#f3dcc2'), fogC: c('#d6cabd'), az: 1.9, el: .40, sunC: c('#ffdcae'), sun: 4.2, leaf: .5, eraH: 28, pos: [56, 17, 34], tgt: [4, 7, 8], fov: 42, sx: .16 }),
  build1: mix(OLD, DAY, { skyTop: c('#4f86c4'), skyHor: c('#efdcc8'), fogC: c('#d6cabd'), az: 2.1, el: .46, sun: 4.0, leaf: .5, eraH: 28, museum: 0, mansion: 0, fenceOld: 0, dust: 1, pos: [54, 21, 38], tgt: [2, 6, 6], fov: 43, sx: .16 }),
  build2: mix(DAY, { eraH: 30, modern: 0, leaf: .6, star: .0, fenceNow: 0, dust: .25, cars: 0, pos: [50, 26, 40], tgt: [-2, 9, 2], fov: 44, sx: .15, cobble: 0 }),
  build3: mix(DAY, { eraH: 32, modern: 0, leaf: .85, star: 1, fenceNow: 0, dust: 0, cars: 0, home: 0, pos: [44, 17, 46], tgt: [-3, 11, 2], fov: 44, sx: .15 }),
  windows: mix(NIGHT, { pos: [37, 13.5, 38], tgt: [1.2, 11.2, 3], fov: 42, sx: .15, sy: -.05, syP: -.13, home: 0, city: .25, fall: .22, amb: 1.7, exp: 1.2, sway: .5, fovP: 1.45, pull: 1.42 }),
  stairs: mix(NIGHT, { pos: [35, 13.5, 35.5], tgt: [1.2, 12.4, 3], fov: 40, sx: .17, syP: -.20, home: 0, city: .25, fall: .25, amb: 1.6, exp: 1.18, sway: .7, fovP: 1.45, pull: 1.42 }),
  last: mix(NIGHT, { skyTop: c('#1d3060'), skyHor: c('#8593bb'), fogC: c('#55668c'), pos: [52, 12, 40], tgt: [0, 11, 4], fov: 38, sx: .16, home: .0, city: .12, lamp: .6, fall: .6, amb: 1.6, cars: 2 }),
  around: mix(AIR, { skyTop: c('#2f4a86'), skyHor: c('#e7b08e'), fogC: c('#7d86a6'), pos: [46, 232, 196], tgt: [25, 0, 14], fov: 42, sx: .15, sy: 0, syP: -.21, fog: .0012, az: 4.6, el: .30, sun: 2.4, sunC: c('#ffb688'), snow: 1, fall: .15, city: .5, amb: 2, exp: 1.12, home: .5, cars: 2, solar: 1, pull: 1.62 }),
  today: mix(DAY, { pos: [45, 13, 34], tgt: [1, 9.5, 4], fov: 42, sx: .17, cars: 2, autumn: .3, home: 0, solar: 1 }),
  today2: mix(DAY, { front: 1, pos: [30, 47, 34], tgt: [-3, 16, 1], fov: 40, sx: .17, cars: 2, autumn: .3, home: 0, solar: 1, az: 2.95, el: .7 }),
  open: mix(NIGHT, { pos: [64, 15, 47], tgt: [2, 9, 6], fov: 36, sx: .1, fall: .7, home: .35, city: .4, cars: 2, solar: 1, amb: 1.5 }),
};
export function full(name) { return { ...BASE, ...(typeof name === 'string' ? SHOTS[name] : name) }; }
export function blend(a, b, t) {
  const o = {}; for (const k in BASE) { const x = a[k], y = b[k]; if (Array.isArray(x)) o[k] = x.map((v, i) => v + (y[i] - v) * t); else if (x.isColor) o[k] = x.clone().lerp(y, t); else if (k === 'cars') o[k] = t < .5 ? x : y; else o[k] = x + (y - x) * t; } return o;
}
