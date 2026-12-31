// The three houses that have stood on the plot.
//  star()    1964, from the OpenStreetMap footprint and photographs of the facades
//  museum()  the three-storey No. 15, measured off the photograph of May 1921
//  mansion() No. 15a, "Leskov's house", measured off the photograph of 1956
import * as THREE from 'three';
import { Geo, Panes, Frame } from './geom.js';
import { makeGlass, makeSurfaces } from './surfaces.js';
import { rng } from './shared.js';

const mesh = (g, m, depth) => { const o = new THREE.Mesh(g.build(), m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (depth) o.customDepthMaterial = depth; return o; };

/** Wall panel with a rectangular hole, reveals and a frame. */
function windowCell(w, F, x0, x1, y0, y1, win, st, ch, dl) {
  const { x: a, y: b, w: ww, h: hh } = win; const c = a + ww, d = b + hh, r = st.reveal; const u = F.u0;
  const Q = (X0, X1, Y0, Y1) => { if (X1 - X0 > .005 && Y1 - Y0 > .005) w.wall.quad(F.pt(X0, Y0), F.pt(X1, Y0), F.pt(X1, Y1), F.pt(X0, Y1), [u + X0, Y0 + F.o[1], u + X1, Y0 + F.o[1], u + X1, Y1 + F.o[1], u + X0, Y1 + F.o[1]]); };
  for (const g of [w.wall, w.trim, w.dark]) g.at(ch, dl);
  Q(x0, a, y0, y1); Q(c, x1, y0, y1); Q(a, c, y0, b); Q(a, c, d, y1);
  w.wall.quad(F.pt(a, b, 0), F.pt(a, b, -r), F.pt(a, d, -r), F.pt(a, d, 0)); w.wall.quad(F.pt(c, b, -r), F.pt(c, b, 0), F.pt(c, d, 0), F.pt(c, d, -r));
  w.wall.quad(F.pt(a, d, 0), F.pt(a, d, -r), F.pt(c, d, -r), F.pt(c, d, 0)); w.wall.quad(F.pt(a, b, -r), F.pt(a, b, 0), F.pt(c, b, 0), F.pt(c, b, -r));
  const id = w.panes.add(F, a, c, b, d, -r + .02, ch, dl + .03, { bay: st.bay, curtain: st.curtain, ...win.meta });
  sash(w.trim, F, a, c, b, d, -r + .03, st);
  return id;
}
function sash(g, F, a, c, b, d, z, st) {
  const f = st.frame, t = .05; g.color(st.frameCol);
  g.box(F, a, a + f, b, d, z, z + t); g.box(F, c - f, c, b, d, z, z + t); g.box(F, a, c, b, b + f, z, z + t); g.box(F, a, c, d - f, d, z, z + t);
  for (const m of st.mull || []) g.box(F, a + (c - a) * m - f * .45, a + (c - a) * m + f * .45, b, d, z, z + t);
  for (const m of st.trans || []) g.box(F, a, c, b + (d - b) * m - f * .45, b + (d - b) * m + f * .45, z, z + t);
}
const flat = (w, F, x0, x1, y0, y1, ch, dl, g = w.wall) => g.at(ch, dl).quad(F.pt(x0, y0), F.pt(x1, y0), F.pt(x1, y1), F.pt(x0, y1), [F.u0 + x0, y0 + F.o[1], F.u0 + x1, y0 + F.o[1], F.u0 + x1, y1 + F.o[1], F.u0 + x0, y1 + F.o[1]]);

// ---------------------------------------------------------------- 1964
export const STAR = { floors: 7, plinth: .85, fh: 3.22 };
STAR.top = STAR.plinth + STAR.floors * STAR.fh;

export function star(foot, S, q) {
  const asm = { uB: { value: 0 }, uMode: { value: 0 } }, solar = { uB: { value: 0 }, uMode: { value: 0 } };
  const w = { wall: new Geo(), trim: new Geo(), dark: new Geo(), panes: new Panes() }, roof = new Geo(), rail = new Geo(), sol = new Geo(), late = new Geo(); const R = rng(15);
  const P = foot; const { floors, plinth, fh, top } = STAR; const par = top + .75;
  const st = { reveal: .20, frame: .07, frameCol: '#e9e6de', mull: [.32], bay: 3.4 };
  // [from vertex, to vertex, bays: [kind, width share]]
  const E = [
    [0, 1, ['w', 3], ['w', 2.6], ['w', 3], ['w', 3], ['w', 2.6], ['w', 3]], [1, 2, ['n', 3.8]], [2, 3, ['w', 2.7], ['L', 5], ['b', 1.4]], [3, 4, ['b', 1]], [4, 5, ['w', 4], ['w', 4]], [5, 6, ['b', 1.6], ['s', 2.6], ['b', 1.6]], [6, 7, ['b', 1]],
    [7, 8, ['b', 1], ['w', 2.6], ['b', 2.9], ['b', 2.9]], [8, 12, ['w', 4.8], ['w', 4.8]], [12, 13, ['b', 1]], [13, 14, ['L', 5.9], ['b', 1.1]], [14, 15, ['w', 4.2]], [15, 17, ['n', 1.9], ['L', 5.6], ['b', .6]], [17, 18, ['b', 1]],
    [18, 22, ['w', 3.6], ['w', 3.6], ['w', 3.5]], [22, 23, ['w', 4.9], ['w', 4.9]], [23, 24, ['L', 5.2], ['b', 1]], [24, 25, ['w', 5.7]], [25, 26, ['w', 4.4]], [26, 27, ['b', 1]], [27, 28, ['w', 3.3], ['w', 3.2], ['w', 3.3]], [28, 29, ['n', 4.8]], [29, 30, ['b', 1]],
    [30, 31, ['w', 3.4], ['L', 5], ['w', 3.3], ['w', 3.4]], [31, 32, ['b', 1]], [32, 33, ['b', 1]], [33, 0, ['w', 3.2], ['L', 5.2], ['w', 3.2], ['L', 5.2]],
  ];
  let u0 = 0;
  E.forEach(([a, b, ...bays], ei) => {
    const F = new Frame(P[a], P[b % P.length], 0, u0); u0 += F.L; const tot = bays.reduce((s, x) => s + x[1], 0); let x = 0;
    // plinth of grey granite
    w.dark.color('#6d7073').at(F.pt(F.L / 2, .4), .0 + R() * .04); w.dark.box(F, -.02, F.L + .02, -.4, plinth, 0, .06, 'b');
    bays.forEach(([kind, sh], bi) => {
      const x0 = x, x1 = x + sh / tot * F.L; x = x1; const bw = x1 - x0, mid = (x0 + x1) / 2;
      for (let f = 0; f < floors; f++) {
        const y0 = plinth + f * fh, y1 = y0 + fh; const dl = .04 + (f / floors) * .74 + R() * .10; const ch = F.pt(mid, y0 + fh / 2);
        const meta = { edge: ei, bay: 3.4, floor: f, bi, kind };
        if (kind === 'w' || kind === 'n') {
          const ww = kind === 'n' ? Math.min(1.15, bw - .7) : Math.min(1.75, bw - .8), hh = f === 0 ? 1.35 : 1.62; const wx = mid - ww / 2;
          if (kind === 'n' && ei === 1 && f === 0) { // the entrance, under its canopy
            windowCell(w, F, x0, x1, y0, y1, { x: mid - 1.05, y: y0 + .02, w: 2.1, h: 2.35, meta: { ...meta, door: 1, curtain: 0 } }, { ...st, frameCol: '#5a3320', mull: [.5], curtain: 0 }, ch, dl);
            w.trim.color('#ddd8cc').at(ch, dl + .05); w.trim.box(F, mid - 2.6, mid + 3.2, y0 + 2.75, y0 + 3.0, 0, 2.2); continue;
          }
          windowCell(w, F, x0, x1, y0, y1, { x: wx, y: y0 + .92, w: ww, h: hh, meta }, st, ch, dl);
          w.dark.color('#8d8478').at(ch, dl); w.dark.box(F, wx - .08, wx + ww + .08, y0 + .84, y0 + .90, 0, .12);
        } else if (kind === 'L') { // balcony the width of a living room, ochre underneath
          const gx0 = x0 + .35, gx1 = x1 - .35; const top1 = f === 0 ? 1.5 : 2.45;
          windowCell(w, F, x0, x1, y0, y1, { x: gx0 + .1, y: y0 + (f ? .12 : .9), w: gx1 - gx0 - .2, h: f ? top1 : 1.5, meta: { ...meta, big: 1 } }, { ...st, reveal: .3, mull: [.18, .36, .68, .84] }, ch, dl);
          if (f > 0) {
            w.trim.color('#d3a03c').at(ch, dl + .04); w.trim.box(F, x0 + .1, x1 - .1, y0 - .16, y0 + .02, 0, 1.25);
            w.trim.color('#e4dfd2'); w.trim.box(F, x0 + .1, x1 - .1, y0 - .10, y0 + .03, 1.25, 1.29);
            late.color('#b9bcb8').at(ch, dl + .06); const n = Math.round((x1 - x0) / .16);
            for (let i = 0; i <= n; i++) { const X = x0 + .12 + (x1 - x0 - .28) * i / n; late.box(F, X, X + .035, y0 + .05, y0 + 1.0, 1.18, 1.21, 'b'); }
            late.box(F, x0 + .1, x1 - .1, y0 + 1.0, y0 + 1.06, 1.15, 1.24); late.box(F, x0 + .1, x0 + .14, y0, y0 + 1.0, 0, 1.2); late.box(F, x1 - .14, x1 - .1, y0, y0 + 1.0, 0, 1.2);
          }
          if (f === floors - 1) { w.trim.color('#d3a03c').at(ch, dl + .04); w.trim.box(F, x0 + .1, x1 - .1, y1 - .28, y1 - .08, 0, 1.25); }
        } else if (kind === 's') { // small service balconies on the end wall
          windowCell(w, F, x0, x1, y0, y1, { x: mid - .6, y: y0 + (f ? .1 : .95), w: 1.2, h: f ? 2.25 : 1.3, meta }, { ...st, mull: [.5] }, ch, dl);
          if (f > 0) { w.trim.color('#b98f45').at(ch, dl + .04); w.trim.box(F, x0, x1, y0 - .14, y0, 0, .95); w.trim.color('#cfc7b8'); w.trim.box(F, x0, x1, y0, y0 + .95, .90, .95); w.trim.box(F, x0, x0 + .05, y0, y0 + .95, 0, .9); w.trim.box(F, x1 - .05, x1, y0, y0 + .95, 0, .9); }
        } else flat(w, F, x0, x1, y0, y1, ch, dl);
      }
      // parapet
      const c2 = F.pt(mid, top + .3), dl2 = .80 + R() * .08; flat(w, F, x0, x1, top, par, c2, dl2); w.dark.color('#8f8d88').at(c2, dl2 + .02); w.dark.box(F, x0, x1, par, par + .07, -.35, .10);
    });
    // roof railing
    const n = Math.max(1, Math.round(F.L / 2.2)); rail.color('#7f8388');
    for (let i = 0; i < n; i++) { const X = F.L * i / n; rail.at(F.pt(X, par + .5), .9 + R() * .06); rail.box(F, X, X + .04, par, par + .95, -.28, -.24); }
    rail.at(F.pt(F.L / 2, par + .9), .95); rail.box(F, 0, F.L, par + .9, par + .94, -.28, -.25); rail.box(F, 0, F.L, par + .48, par + .51, -.28, -.25);
  });
  roof.color('#6f716f').at([0, top, 0], .84); roof.poly(P, top + .05, true);
  // lift houses and vents
  const boxAt = (g, cx, cz, a, l, d, y0, y1, col, dl) => { const c = Math.cos(a), s = Math.sin(a); const A = [cx - c * l / 2 - s * d / 2 * -1, cz - s * l / 2 - c * d / 2 * 1]; const F = new Frame([cx - c * l / 2, cz - s * l / 2], [cx + c * l / 2, cz + s * l / 2]); g.color(col).at([cx, (y0 + y1) / 2, cz], dl); g.box(F, 0, l, y0, y1, -d / 2, d / 2, 'bK'); void A; };
  boxAt(w.wall, -3.4, -4.6, .3, 6.2, 5, top, top + 3, '#ffffff', .88); boxAt(roof, -3.4, -4.6, .3, 6.6, 5.4, top + 3, top + 3.2, '#777a78', .9);
  for (const [x, z] of [[-14, -14], [-19, -18], [-9, 12], [-6, 17], [9, -7], [13, -5], [-23, -14]]) { boxAt(w.wall, x, z, .75, 1.1, .8, top, top + 1.5, '#ffffff', .9); boxAt(roof, x, z, .75, 1.3, 1, top + 1.5, top + 1.62, '#6c6e6c', .92); }
  // the solar panels of 2007, on the southern arm and the eastern arm (exact layout not recorded)
  const pan = (cx, cz, a) => { const c = Math.cos(a), s = Math.sin(a); const L = 1.6, H = 1.0; const F = new Frame([cx - c * L / 2, cz - s * L / 2], [cx + c * L / 2, cz + s * L / 2], top + .35); const t = .55; const y = Math.sin(t) * H, z = Math.cos(t) * H; sol.at([cx, top + .6, cz], R() * .7);
    sol.color('#14264d').quad(F.pt(0, 0, z), F.pt(L, 0, z), F.pt(L, y, 0), F.pt(0, y, 0)); sol.color('#a9b0b5'); sol.box(F, 0, L, -.03, .02, z, z + .03); sol.box(F, 0, .03, -.3, y, 0, .03); sol.box(F, L - .03, L, -.3, y, 0, .03); };
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { pan(-12.5 + k * 1.9, 6 + i * 2.6, -.02); pan(2 + i * 2.6, -8.6 + k * 2.6 - i * .7, -.02); }

  const g = new THREE.Group(); const depth = S.depth(asm);
  g.add(mesh(w.wall, S.brick(asm), depth), mesh(w.trim, S.paint(asm, {}), depth), mesh(w.dark, S.paint(asm, {}), depth), mesh(late, S.paint(asm, {}), depth), mesh(rail, S.paint(asm, { snow: .2 }), depth), mesh(roof, S.roof(asm), depth), mesh(sol, S.paint(solar, { gloss: .8, snow: .3 }), S.depth(solar)));
  const glass = makeGlass(w.panes.count, asm); const gm = new THREE.Mesh(w.panes.build(), glass); gm.frustumCulled = false; g.add(gm);
  return { group: g, uB: asm.uB, solar: solar.uB, glass, panes: w.panes.meta };
}

// ---------------------------------------------------------------- old houses
/** quarter-round-ish cornice along a wall */
function cornice(g, F, x0, x1, y, h, out, col, ch, dl) { g.color(col).at(ch, dl); const n = 4; for (let i = 0; i < n; i++) { const o = out * (i + 1) / n; g.box(F, x0 - (F.capL ? o : 0), x1 + (F.capR ? o : 0), y + h * i / n, y + h * (i + 1) / n, 0, o); } }

export const K = [6.3, 29.4]; // the corner in the 1921 photograph
const D = [.678, -.736], NW = [-.736, -.678]; // along the lane towards Tverskaya; into the plot
const at = (s, q) => [K[0] + D[0] * s + NW[0] * q, K[1] + D[1] * s + NW[1] * q];

export function museum(S) {
  const asm = { uB: { value: 1 }, uMode: { value: 1 } }; const w = { wall: new Geo(), trim: new Geo(), dark: new Geo(), panes: new Panes() }, roof = new Geo(); const R = rng(1914);
  const len = 14.4, dep = 21.5, H = 12.75; const c = [at(-len, 0), at(0, 0), at(0, dep), at(-len, dep)];
  const st = { reveal: .22, frame: .065, frameCol: '#4a3a2c', mull: [.5], trans: [.68], bay: 4.2, curtain: 1 };
  const wallC = '#cdbf9f', trimC = '#d9cfb8';
  const face = (A, B, wins, first, detail) => {
    const F = new Frame(A, B, 0); F.capR = F.capL = true; const xs = wins; const edges = [0, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2), F.L];
    const rows = [[0, 4.95, 1.72, 1.95], [4.95, 9.55, 5.78, 2.18], [9.55, H, 10.08, 2.02]];
    xs.forEach((x, i) => rows.forEach(([y0, y1, wy, wh], f) => {
      const ch = F.pt(x, (y0 + y1) / 2), dl = f * .22 + R() * .25; w.wall.color(wallC); windowCell(w, F, edges[i], edges[i + 1], y0, y1, { x: x - .55, y: wy, w: 1.1, h: wh, meta: { floor: f } }, st, ch, dl);
      if (!detail) return; w.trim.color(trimC).at(ch, dl);
      w.trim.box(F, x - .72, x + .72, wy - .16, wy - .04, 0, .14);
      if (f === 1) { // segmental hoods over the piano nobile
        w.trim.box(F, x - .72, x - .56, wy, wy + wh + .12, 0, .06); w.trim.box(F, x + .56, x + .72, wy, wy + wh + .12, 0, .06); w.trim.box(F, x - .82, x + .82, wy + wh + .34, wy + wh + .46, 0, .2);
        for (let k = 0; k < 8; k++) { const a = -1 + k / 4, b = a + .25, ya = Math.sqrt(1 - a * a * .82) * .5 - .16, yb = Math.sqrt(1 - Math.min(1, b * b) * .82) * .5 - .16; const y = wy + wh + .46; w.trim.quad(F.pt(x + a * .8, y, .16), F.pt(x + b * .8, y, .16), F.pt(x + b * .8, y + Math.max(.02, yb), .16), F.pt(x + a * .8, y + Math.max(.02, ya), .16)); w.trim.quad(F.pt(x + a * .82, y + Math.max(.02, ya), .22), F.pt(x + b * .82, y + Math.max(.02, yb), .22), F.pt(x + b * .82, y + Math.max(.02, yb) + .04, 0), F.pt(x + a * .82, y + Math.max(.02, ya) + .04, 0)); }
      }
      if (f === 0 && first) { w.dark.color('#3a332c').at(ch, dl); w.dark.box(F, x - .45, x + .45, .25, .78, 0, .03); }
    }));
    for (let x = 0; x < F.L; x += 3.6) { const x1 = Math.min(F.L, x + 3.6), ch = F.pt((x + x1) / 2, H), dl = .62 + R() * .2; F.capL = x === 0; F.capR = x1 === F.L; cornice(w.trim, F, x, x1, H - .25, .85, .62, trimC, ch, dl); w.trim.color(trimC).at(F.pt((x + x1) / 2, 5), .25 + R() * .1); w.trim.box(F, x, x1, 4.82, 5.0, 0, .12); w.trim.box(F, x, x1, 5.5, 5.62, 0, .1); w.trim.at(F.pt((x + x1) / 2, 9.6), .5 + R() * .1); w.trim.box(F, x, x1, 9.5, 9.68, 0, .13); }
  };
  const sideW = [2.05, 6.26, 8.34, 10.47, 12.55, 14.65, 16.75, 19.4];
  face(c[0], c[1], [len - 11.84, len - 9.28, len - 6.7, len - 4.23, len - 1.74], true, true); face(c[1], c[2], sideW, false, true); face(c[2], c[3], [2.4, 7.2, 12], false, false); face(c[3], c[0], [3, 8, 13, 18], false, false);
  // hipped iron roof with chimneys and a round dormer
  const e = .62, y = H + .6; const o = (s, q) => { const p = at(s, q); return [p[0], y, p[1]]; }; const rz = (s, q) => { const p = at(s, q); return [p[0], y + 2.6, p[1]]; };
  roof.color('#5b6157').at([(c[0][0] + c[2][0]) / 2, y, (c[0][1] + c[2][1]) / 2], .8);
  const a = o(-len - e, -e), b = o(e, -e), cc = o(e, dep + e), d = o(-len - e, dep + e), r0 = rz(-len / 2, len / 2), r1 = rz(-len / 2, dep - len / 2);
  roof.tri(a, b, r0); roof.quad(b, cc, r1, r0); roof.tri(cc, d, r1); roof.quad(d, a, r0, r1);
  const chim = (s, q) => { const p = at(s, q), p2 = at(s + 1.1, q); const F = new Frame(p, p2, y); w.wall.color('#b98f78').at(F.pt(.5, 1.6), .7 + R() * .15); w.wall.box(F, 0, 1.1, -.3, 2.7, -.8, 0, 'bK'); w.trim.color(trimC).at(F.pt(.5, 1.6), .75); w.trim.box(F, -.12, 1.22, 2.7, 2.95, -.92, .12); };
  chim(-3.4, 4.6); chim(-3.2, 13.6); chim(-9, 9); chim(-5, 18);
  // the porch canopy next door and the hand-painted sign
  const F = new Frame(at(0, 0), at(0, dep)); w.trim.color('#6f7a63').at(F.pt(11.5, H + 1.5), .7); w.trim.box(F, 10.6, 12.6, H + .6, H + 1.7, -1.6, .1);
  const g = new THREE.Group(), depth = S.depth(asm); g.add(mesh(w.wall, S.plaster(asm), depth), mesh(w.trim, S.plaster(asm), depth), mesh(w.dark, S.paint(asm), depth), mesh(roof, S.roof(asm), depth));
  const glass = makeGlass(w.panes.count, asm, { old: true }); const gm = new THREE.Mesh(w.panes.build(), glass); gm.frustumCulled = false; g.add(gm);
  return { group: g, uB: asm.uB, glass, panes: w.panes.meta };
}

export function mansion(S) {
  const asm = { uB: { value: 1 }, uMode: { value: 1 } }; const w = { wall: new Geo(), trim: new Geo(), dark: new Geo(), panes: new Panes() }, roof = new Geo(); const R = rng(1857);
  const s0 = 17.2, W = 11.6, dep = 15.5, H = 8.45; const c = [at(s0, 0), at(s0 + W, 0), at(s0 + W, dep), at(s0, dep)];
  const st = { reveal: .2, frame: .06, frameCol: '#e8e2d2', mull: [.5], trans: [.7], bay: 3.8, curtain: 1 }; const wallC = '#e0bd76', trimC = '#f3eee0';
  const X = [1.46, 3.63, 5.80, 7.97, 10.14];
  const face = (A, B, xs, front) => {
    const F = new Frame(A, B, 0); const edges = [0, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2), F.L];
    const rows = [[0, 1.55, .12, .86], [1.55, 4.85, 2.32, 1.58], [4.85, H, 5.76, 1.74]];
    xs.forEach((x, i) => rows.forEach(([y0, y1, wy, wh], f) => { const ch = F.pt(x, (y0 + y1) / 2), dl = f * .2 + R() * .25; w.wall.color(f ? wallC : '#cfc3a8'); windowCell(w, F, edges[i], edges[i + 1], y0, y1, { x: x - .46, y: wy, w: .92, h: wh, meta: { floor: f } }, f ? st : { ...st, trans: [], mull: [.5] }, ch, dl); w.trim.color(trimC).at(ch, dl); if (f) w.trim.box(F, x - .6, x + .6, wy - .14, wy - .02, 0, .13); }));
    for (let x = 0; x < F.L - .01; x += F.L / 4) { const x1 = x + F.L / 4; F.capL = x < .01; F.capR = x1 > F.L - .01; const ch = F.pt((x + x1) / 2, H); cornice(w.trim, F, x, x1, H - .5, .95, .75, trimC, ch, .6 + R() * .2); w.trim.color(trimC).at(F.pt((x + x1) / 2, 1.5), .1); w.trim.box(F, x, x1, 1.45, 1.6, 0, .16); if (!front) continue; w.trim.at(F.pt((x + x1) / 2, 4.85), .35); w.trim.box(F, x, x1, 4.78, 4.9, 0, .07); }
    if (front) for (const [i, px] of [2.54, 4.72, 6.88, 9.05].entries()) { // four Ionic pilasters through both floors
      const ch = F.pt(px, 5), dl = .3 + i * .07; w.trim.color(trimC).at(ch, dl); w.trim.box(F, px - .38, px + .38, 1.6, 7.6, 0, .24); w.trim.box(F, px - .48, px + .48, 1.6, 1.86, 0, .32); w.trim.box(F, px - .54, px + .54, 7.78, 7.95, 0, .36);
      for (const sgn of [-1, 1]) { const cx = px + sgn * .38, cy = 7.62, n = 12; for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, r = .2; w.trim.tri(F.pt(cx, cy, .35), F.pt(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, .33), F.pt(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, .33)); w.trim.quad(F.pt(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, .33), F.pt(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, .33), F.pt(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, 0), F.pt(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, 0)); } }
    }
    return F;
  };
  const F = face(c[0], c[1], X, true); face(c[1], c[2], [1.9, 4.8, 7.7, 10.6, 13.5], false); face(c[2], c[3], [1.9, 5.8, 9.7], false); face(c[3], c[0], [1.9, 4.8, 7.7, 10.6, 13.5], false);
  // pediment with its half-moon window
  const y = H + .45, px0 = 2.0, px1 = 9.6, ap = 2.35, m = (px0 + px1) / 2; const ch = F.pt(m, y + 1), dl = .7;
  w.wall.color(wallC).at(ch, dl); const rad = .82, n = 14; const arc = Array.from({ length: n + 1 }, (_, k) => [m - rad * Math.cos(k / n * Math.PI), y + .12 + rad * Math.sin(k / n * Math.PI)]);
  const slope = (x) => y + ap * (1 - Math.abs(x - m) / (m - px0));
  for (let k = 0; k < n; k++) { const [xa, ya] = arc[k], [xb, yb] = arc[k + 1]; w.wall.quad(F.pt(xa, ya, .1), F.pt(xb, yb, .1), F.pt(xb, slope(xb), .1), F.pt(xa, slope(xa), .1)); w.dark.color('#2a2622').at(ch, dl); w.dark.tri(F.pt(m, y + .12, .02), F.pt(xb, yb, .02), F.pt(xa, ya, .02)); }
  w.wall.tri(F.pt(px0, y, .1), F.pt(m - rad, y, .1), F.pt(m - rad, slope(m - rad), .1)); w.wall.tri(F.pt(m + rad, y, .1), F.pt(px1, y, .1), F.pt(m + rad, slope(m + rad), .1)); w.wall.quad(F.pt(m - rad, y, .1), F.pt(m + rad, y, .1), F.pt(m + rad, y + .12, .1), F.pt(m - rad, y + .12, .1));
  w.trim.color(trimC).at(ch, dl); w.trim.box(F, m - .05, m + .05, y + .12, y + .12 + rad, .02, .08);
  const e = .55; const ridge = (z) => F.pt(m, y + ap + .22, z), lo = F.pt(px0 - .5, y - .02, e), ro = F.pt(px1 + .5, y - .02, e), lb = F.pt(px0 - .5, y - .02, -6.5), rb = F.pt(px1 + .5, y - .02, -6.5); const top = ridge(e), topb = ridge(-6.5);
  roof.color('#4f5a4d').at(ch, .82); roof.quad(ro, rb, topb, top); roof.quad(lb, lo, top, topb);
  w.trim.quad(lo, F.pt(px0 + .1, y - .02, e), F.pt(m, y + ap - .1, e), top); w.trim.quad(F.pt(px1 - .1, y - .02, e), ro, top, F.pt(m, y + ap - .1, e)); w.trim.quad(F.pt(px0 + .1, y - .02, e), F.pt(px0 + .1, y - .02, .1), F.pt(m, y + ap - .1, .1), F.pt(m, y + ap - .1, e)); w.trim.quad(F.pt(px1 - .1, y - .02, .1), F.pt(px1 - .1, y - .02, e), F.pt(m, y + ap - .1, e), F.pt(m, y + ap - .1, .1));
  // main hipped roof
  const o = (x, z, h = 0) => F.pt(x, y + h, z); const v = .8, A = o(-v, v), B = o(W + v, v), C = o(W + v, -dep - v), Dd = o(-v, -dep - v), r0 = o(W / 2, -W / 2, 2.1), r1 = o(W / 2, -dep + W / 2, 2.1);
  roof.tri(A, B, r0); roof.quad(B, C, r1, r0); roof.tri(C, Dd, r1); roof.quad(Dd, A, r0, r1);
  for (const [x, z] of [[2.6, -5], [8.6, -9.4]]) { w.wall.color('#b98f78').at(F.pt(x, y + 2, z), .85); w.wall.box(F, x, x + .9, y, y + 2.7, z - .8, z, 'bK'); w.trim.color(trimC).at(F.pt(x, y + 2, z), .85); w.trim.box(F, x - .1, x + 1, y + 2.7, y + 2.9, z - .9, z + .1); }
  const g = new THREE.Group(), depth = S.depth(asm); g.add(mesh(w.wall, S.plaster(asm), depth), mesh(w.trim, S.plaster(asm), depth), mesh(w.dark, S.paint(asm), depth), mesh(roof, S.roof(asm), depth));
  const glass = makeGlass(w.panes.count, asm, { old: true }); const gm = new THREE.Mesh(w.panes.build(), glass); gm.frustumCulled = false; g.add(gm);
  return { group: g, uB: asm.uB, glass, panes: w.panes.meta };
}

// ---------------------------------------------------------------- fences
export function fences(S) {
  const old = { uB: { value: 1 }, uMode: { value: 1 } }, now = { uB: { value: 0 }, uMode: { value: 0 } };
  const a = { wall: new Geo(), trim: new Geo(), iron: new Geo() }, b = { pier: new Geo(), iron: new Geo(), cap: new Geo() }; const R = rng(3);
  // 1921: a low wall, plastered piers and a wooden lattice between the two houses
  { const F = new Frame(at(1.6, 0), at(17.1, 0)); const n = 5; for (let i = 0; i <= n; i++) { const x = F.L * i / n; const ch = F.pt(x, 1.2), dl = R() * .5; a.wall.color('#c9bb9c').at(ch, dl); a.wall.box(F, x - .38, x + .38, 0, 2.35, -.35, .35, 'bK'); a.trim.color('#d9cfb8').at(ch, dl); a.trim.box(F, x - .5, x + .5, 2.35, 2.6, -.47, .47, 'K'); if (i === n) break; const x1 = F.L * (i + 1) / n; a.wall.at(F.pt((x + x1) / 2, .5), dl); a.wall.box(F, x + .38, x1 - .38, 0, .95, -.2, .2, 'bK'); a.iron.color('#5a5148').at(F.pt((x + x1) / 2, 1.4), dl); for (let k = 0; k < 13; k++) { const p = x + .4 + (x1 - x - .8) * k / 13, wd = (x1 - x - .8) / 13; for (const [ya, yb] of [[.95, 2.05], [2.05, .95]]) { const t = .035; a.iron.quad(F.pt(p, ya, 0), F.pt(p + t, ya, 0), F.pt(p + wd * 1.6 + t, yb, 0), F.pt(p + wd * 1.6, yb, 0)); a.iron.quad(F.pt(p + t, ya, 0), F.pt(p, ya, 0), F.pt(p + wd * 1.6, yb, 0), F.pt(p + wd * 1.6 + t, yb, 0)); } } a.iron.box(F, x + .38, x1 - .38, 2.02, 2.08, -.03, .03, 'K'); }
    a.trim.color('#cfc5ae').at(F.pt(.2, 1.4), .3); a.trim.box(F, -1.5, -1.1, 0, 2.6, -.3, .3, 'bK'); a.trim.box(F, -1.6, .5, 2.6, 2.85, -.4, .4, 'K'); a.iron.color('#4b3b2c').at(F.pt(-.7, 1.2), .3); a.iron.box(F, -1.1, -.3, 0, 2.3, -.06, .06, 'K'); }
  // today: orange brick piers and wrought iron
  { const A = [4.2, 31.6], B = [34.5, -1.4]; const F = new Frame(A, B); const n = 11; for (let i = 0; i <= n; i++) { const x = F.L * i / n; const ch = F.pt(x, 1), dl = i / n * .7 + R() * .1; b.pier.color('#ffffff').at(ch, dl); b.pier.box(F, x - .3, x + .3, 0, 2.05, -.3, .3, 'bK'); b.cap.color('#c9794a').at(ch, dl); b.cap.box(F, x - .38, x + .38, 2.05, 2.17, -.38, .38, 'K'); if (i === n || i === 3) continue; const x1 = F.L * (i + 1) / n; b.pier.at(F.pt((x + x1) / 2, .25), dl); b.pier.box(F, x + .3, x1 - .3, 0, .48, -.16, .16, 'bK'); b.iron.color('#23262a').at(F.pt((x + x1) / 2, 1.2), dl); const m = 13; for (let k = 1; k < m; k++) { const p = x + .3 + (x1 - x - .6) * k / m; b.iron.box(F, p - .014, p + .014, .48, 1.72 + .06 * Math.sin(k / m * Math.PI), -.014, .014, 'K'); } b.iron.box(F, x + .3, x1 - .3, .66, .70, -.02, .02, 'K'); b.iron.box(F, x + .3, x1 - .3, 1.5, 1.54, -.02, .02, 'K'); } }
  const g = new THREE.Group(), d1 = S.depth(old), d2 = S.depth(now);
  g.add(mesh(a.wall, S.plaster(old), d1), mesh(a.trim, S.plaster(old), d1), mesh(a.iron, S.paint(old, { snow: .3 }), d1), mesh(b.pier, S.orange(now), d2), mesh(b.cap, S.paint(now), d2), mesh(b.iron, S.paint(now, { snow: .2 }), d2));
  return { group: g, old: old.uB, now: now.uB };
}
export { makeSurfaces };
