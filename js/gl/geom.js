// A small geometry writer. Everything on the plot is built from quads, boxes and
// short profiles, grouped into "chunks" that fly in or crumble as one piece.
import * as THREE from 'three';

export class Geo {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.d = []; this.k = []; this.i = []; this.chunk = [0, 0, 0]; this.delay = 0; this.col = [1, 1, 1]; }
  at(c, delay) { this.chunk = c; if (delay !== undefined) this.delay = delay; return this; }
  color(hex) { const c = new THREE.Color(hex); this.col = [c.r, c.g, c.b]; return this; }
  v(p, n, u, w) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.uv.push(u, w); this.c.push(...this.chunk); this.d.push(this.delay); this.k.push(...this.col); return this.p.length / 3 - 1; }
  /** a,b,c,d counter-clockwise seen from outside; uv in metres unless given */
  quad(a, b, c, d, uv) {
    const u = sub(b, a), v = sub(d, a), n = norm(cross(u, v));
    const L = len(u), H = len(v); const q = uv || [0, 0, L, 0, L, H, 0, H];
    const i0 = this.v(a, n, q[0], q[1]), i1 = this.v(b, n, q[2], q[3]), i2 = this.v(c, n, q[4], q[5]), i3 = this.v(d, n, q[6], q[7]);
    this.i.push(i0, i1, i2, i0, i2, i3); return this;
  }
  tri(a, b, c) {
    const n = norm(cross(sub(b, a), sub(c, a))); const i0 = this.v(a, n, a[0], a[1]), i1 = this.v(b, n, b[0], b[1]), i2 = this.v(c, n, c[0], c[1]); this.i.push(i0, i1, i2); return this;
  }
  /** box in a wall frame F: x along, y up, z outward */
  box(F, x0, x1, y0, y1, z0, z1, skip = '') {
    const P = (x, y, z) => F.pt(x, y, z); const A = P(x0, y0, z1), B = P(x1, y0, z1), C = P(x1, y1, z1), D = P(x0, y1, z1), E = P(x0, y0, z0), G = P(x1, y0, z0), H = P(x1, y1, z0), I = P(x0, y1, z0);
    const uw = F.u0 || 0;
    if (!skip.includes('f')) this.quad(A, B, C, D, [uw + x0, y0, uw + x1, y0, uw + x1, y1, uw + x0, y1]);
    if (!skip.includes('r')) this.quad(B, G, H, C);
    if (!skip.includes('l')) this.quad(E, A, D, I);
    if (!skip.includes('t')) this.quad(D, C, H, I);
    if (!skip.includes('b')) this.quad(E, G, B, A);
    if (skip.includes('K')) this.quad(G, E, I, H);
    return this;
  }
  /** flat polygon (points [x,z]) at height y, facing up or down */
  poly(pts, y, up = true) {
    const tris = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (const [a, b, c] of tris) {
      const A = [pts[a][0], y, pts[a][1]], B = [pts[b][0], y, pts[b][1]], C = [pts[c][0], y, pts[c][1]];
      const ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);
      const n = [0, up ? 1 : -1, 0]; const T = (ny > 0) === up ? [A, B, C] : [A, C, B];
      const i = T.map((q) => this.v(q, n, q[0], q[2])); this.i.push(...i);
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.k, 3));
    g.setAttribute('aC', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(this.d, 1));
    g.setIndex(this.i); return g;
  }
}

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(...a);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Wall frame: origin A, x towards B, z outward (to the right of A->B seen from above). */
export class Frame {
  constructor(A, B, y = 0, u0 = 0) {
    this.L = Math.hypot(B[0] - A[0], B[1] - A[1]); this.ex = [(B[0] - A[0]) / this.L, 0, (B[1] - A[1]) / this.L];
    this.ez = [-this.ex[2], 0, this.ex[0]]; this.o = [A[0], y, A[1]]; this.u0 = u0;
  }
  pt(x, y, z = 0) { return [this.o[0] + this.ex[0] * x + this.ez[0] * z, this.o[1] + y, this.o[2] + this.ex[2] * x + this.ez[2] * z]; }
}

/** Panes of glass with a pretend room behind each one (see windows.js). */
export class Panes {
  constructor() { this.p = []; this.uv = []; this.sz = []; this.n = []; this.t = []; this.id = []; this.c = []; this.d = []; this.i = []; this.count = 0; this.meta = []; }
  add(F, x0, x1, y0, y1, z, chunk, delay, meta = {}) {
    const k = this.p.length / 3; const id = this.count++;
    for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
      this.p.push(...F.pt(x, y, z)); this.uv.push(x - x0, y - y0); this.sz.push(x1 - x0, y1 - y0, meta.bay || (x1 - x0) * 1.9, meta.curtain ?? 1);
      this.n.push(...F.ez); this.t.push(...F.ex); this.id.push(id); this.c.push(...chunk); this.d.push(delay);
    }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    this.meta.push({ ...meta, id, pos: F.pt((x0 + x1) / 2, (y0 + y1) / 2, z + 0.1), nrm: F.ez, w: x1 - x0, h: y1 - y0 }); return id;
  }
  build() {
    const g = new THREE.BufferGeometry(); const A = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    A('position', this.p, 3); A('normal', this.n, 3); A('uv', this.uv, 2); A('aSz', this.sz, 4); A('aT', this.t, 3); A('aId', this.id, 1); A('aC', this.c, 3); A('aD', this.d, 1);
    g.setIndex(this.i); return g;
  }
}
