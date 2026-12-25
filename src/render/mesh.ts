// Procedural hard-surface modelling. Every machine in the game is built from these primitives.
// Model space: +X forward, +Y up, +Z right. Boxes and cylinders are placed by the centre of their base.

/** Material: sRGB colour, team paint amount, roughness, metalness, glow, pattern flag. */
export interface Mat { c: number; team: number; r: number; m: number; e: number; f: number }
export const enum Fl { None, Track, Hazard, Fire, Window, Blink, Glass, Stone, Brick }
const mat = (c: number, r: number, m: number, team = 0, e = 0, f = 0): Mat => ({ c, team, r, m, e, f });

export const M = {
  /** Team coloured plates. */
  paint: mat(0xb8b2a4, 0.55, 0.25, 1),
  paintDark: mat(0x4a4744, 0.5, 0.5, 0.34),
  /** Bone-white markings and trims. */
  trim: mat(0xd2cab6, 0.6, 0.1),
  /** Neutral plates and structure. */
  steel: mat(0x5d5a56, 0.5, 0.75),
  dark: mat(0x2e2c2b, 0.62, 0.6),
  gun: mat(0x3b3a3c, 0.38, 0.9),
  light: mat(0x9a948a, 0.5, 0.6),
  rust: mat(0x7a4327, 0.85, 0.35),
  copper: mat(0xa8623a, 0.35, 0.95),
  brass: mat(0xb08a4a, 0.35, 0.95),
  track: mat(0x2a2624, 0.8, 0.5, 0, 0, Fl.Track),
  rubber: mat(0x1f1d1c, 0.95, 0),
  hazard: mat(0xd6a01e, 0.6, 0.2, 0, 0, Fl.Hazard),
  concrete: mat(0x857e75, 0.95, 0, 0, 0, Fl.Stone),
  concreteDark: mat(0x565250, 0.95, 0, 0, 0, Fl.Stone),
  brick: mat(0x7c4430, 0.95, 0, 0, 0, Fl.Brick),
  fire: mat(0xff7a1e, 0.9, 0, 0, 1, Fl.Fire),
  hot: mat(0xff5a14, 0.9, 0, 0, 0.7, Fl.Fire),
  lamp: mat(0xffd9a0, 0.4, 0, 0, 0.9),
  red: mat(0xff3020, 0.4, 0, 0, 0.9, Fl.Blink),
  blue: mat(0x59c8ff, 0.4, 0, 0, 0.9),
  window: mat(0xffc878, 0.3, 0, 0, 0.55, Fl.Window),
  glass: mat(0x1c2a30, 0.08, 0.9, 0, 0, Fl.Glass),
  ore: mat(0xc08a5c, 0.22, 0.95),
  oreDark: mat(0x57403a, 0.8, 0.3),
  rock: mat(0x6a5148, 0.95, 0),
  ice: mat(0xbfd6e4, 0.2, 0.2),
  /* Landscape */
  wood: mat(0x4a3b2e, 0.95, 0),
  char: mat(0x1e1b1a, 0.95, 0),
  leaf: mat(0x4f6b28, 0.9, 0),
  leaf2: mat(0x73842f, 0.9, 0),
  shroom: mat(0x36e0c0, 0.5, 0, 0, 0.55),
  sulfur: mat(0xc9b62e, 0.45, 0.1),
  salt: mat(0xe4ddcd, 0.35, 0.1),
  patina: mat(0x4f8f7e, 0.75, 0.3),
  bone: mat(0xa9a08c, 0.8, 0.2),
} as const;

export interface Geo { v: ArrayBuffer; n: number; idx: Uint32Array }
interface Prim { c: number[]; x: number[]; y: number[]; z: number[] }
type V3 = [number, number, number];

export interface BoxOpt {
  /** Bevel size. */
  b?: number;
  /** Scale and shift of the top face. */
  tx?: number; tz?: number; sx?: number; sz?: number;
  /** Rotation: yaw, pitch (nose up), roll. */
  ry?: number; rz?: number; rx?: number;
}
export interface CylOpt { r2?: number; seg?: number; axis?: 'x' | 'y' | 'z'; b?: number; open?: boolean; rz?: number; ry?: number }

export class Mesh {
  private p: number[] = [];
  private nrm: number[] = [];
  private col: number[] = [];
  private mt: number[] = [];
  private ix: number[] = [];
  private prims: Prim[] = [];
  private cur: Mat = M.steel;
  private st: number[][] = [];
  /** Current transform, 3x4 row major. */
  private t = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  /** Detail: 0 close-up, 1 the usual view, 2 from afar and for shadows. */
  constructor(readonly lod: number) {}
  /** Too small to matter in the usual view. */
  private tiny(...q: number[]): boolean { return this.lod === 1 && Math.max(...q) * this.big() < 0.085; }
  /** Size of one unit after the current transform. */
  private big(): number { const t = this.t; return Math.max(Math.hypot(t[0], t[4], t[8]), Math.hypot(t[1], t[5], t[9]), Math.hypot(t[2], t[6], t[10])); }

  mat(m: Mat): this { this.cur = m; return this; }
  push(): this { this.st.push(this.t.slice()); return this; }
  pop(): this { this.t = this.st.pop()!; return this; }
  private apply(b: number[]): this {
    const a = this.t, o = new Array<number>(12);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++)
      o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0);
    this.t = o;
    return this;
  }
  move(x: number, y: number, z: number): this { return this.apply([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]); }
  /** Yaw: turns forward towards the right side. */
  yaw(a: number): this { const c = Math.cos(a), s = Math.sin(a); return this.apply([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0]); }
  /** Pitch: nose up. */
  pitch(a: number): this { const c = Math.cos(a), s = Math.sin(a); return this.apply([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); }
  roll(a: number): this { const c = Math.cos(a), s = Math.sin(a); return this.apply([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); }
  scale(x: number, y = x, z = x): this { return this.apply([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]); }
  /** Run for the right side and mirrored for the left side. */
  both(f: (s: 1 | -1) => void): this { f(1); f(-1); return this; }
  /** Small details, left out of the distant model. */
  fine(f: () => void): this { if (this.lod < 2) f(); return this; }
  ring(n: number, f: (i: number, a: number) => void): this {
    for (let i = 0; i < n; i++) { this.push().yaw((i / n) * Math.PI * 2); f(i, (i / n) * Math.PI * 2); this.pop(); }
    return this;
  }

  private xf(v: V3): V3 {
    const t = this.t;
    return [t[0] * v[0] + t[1] * v[1] + t[2] * v[2] + t[3], t[4] * v[0] + t[5] * v[1] + t[6] * v[2] + t[7], t[8] * v[0] + t[9] * v[1] + t[10] * v[2] + t[11]];
  }
  private vert(v: V3, n: V3, wear: number): number {
    const i = this.p.length / 3, c = this.cur;
    this.p.push(v[0], v[1], v[2]);
    this.nrm.push(n[0], n[1], n[2]);
    // Bevels show worn, brighter metal and lose some paint.
    const soft = c.f >= Fl.Stone || c.m < 0.01 ? 0.3 : 1, k = 1 + wear * 0.55 * soft, w = wear * 34 * soft;
    this.col.push(Math.min(255, ((c.c >> 16) & 255) * k + w), Math.min(255, ((c.c >> 8) & 255) * k + w), Math.min(255, (c.c & 255) * k + w), c.team * 255 * (1 - wear * 0.45));
    this.mt.push(c.r * 255 * (1 - wear * 0.3), Math.min(1, c.m + wear * 0.35) * 255, c.e * 255, c.f);
    return i;
  }
  /** Flat polygon from already transformed points, counter-clockwise seen from outside. */
  private face(q: V3[], wear = 0, n?: V3): void {
    let nn = n;
    if (!nn) {
      const a = q[0], b = q[1], c = q[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      const l = Math.hypot(x, y, z);
      if (l < 1e-9) return;
      x /= l; y /= l; z /= l;
      nn = [x, y, z];
    }
    const s = q.map(v => this.vert(v, nn!, wear));
    for (let i = 2; i < s.length; i++) this.ix.push(s[0], s[i - 1], s[i]);
  }

  box(x: number, y: number, z: number, lx: number, ly: number, lz: number, o: BoxOpt = {}): this {
    if (this.tiny(lx, ly, lz)) return this;
    this.push().move(x, y, z);
    if (o.ry) this.yaw(o.ry);
    if (o.rz) this.pitch(o.rz);
    if (o.rx) this.roll(o.rx);
    const hx = lx / 2, hz = lz / 2, tx = hx * (o.tx ?? 1), tz = hz * (o.tz ?? 1), sx = o.sx ?? 0, sz = o.sz ?? 0;
    // The usual view keeps worn edges only on the big plates, where they catch light.
    const plate = this.lod === 0 || (this.lod === 1 && Math.min(lx, ly, lz) > 0.15 && Math.max(lx, ly, lz) > 0.42);
    const b = plate ? Math.min(o.b ?? Math.min(lx, ly, lz) * 0.12, Math.min(lx, ly, lz) * 0.45) : 0;
    // Corners: bottom 0-3, top 4-7, counter-clockwise from above starting at -x,-z.
    const C: V3[] = [
      [-hx, 0, -hz], [hx, 0, -hz], [hx, 0, hz], [-hx, 0, hz],
      [-tx + sx, ly, -tz + sz], [tx + sx, ly, -tz + sz], [tx + sx, ly, tz + sz], [-tx + sx, ly, tz + sz],
    ];
    this.solid(C, b);
    const c = this.xf([sx / 2, ly / 2, sz / 2]), ax = this.xf([sx / 2 + 1, ly / 2, sz / 2]), ay = this.xf([sx / 2, ly / 2 + 1, sz / 2]), az = this.xf([sx / 2, ly / 2, sz / 2 + 1]);
    const ex = (hx + tx) / 2, ez = (hz + tz) / 2, d = (a: V3, l: number): number[] => {
      const u = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], q = u[0] * u[0] + u[1] * u[1] + u[2] * u[2];
      return [u[0] / (q * l), u[1] / (q * l), u[2] / (q * l)];
    };
    this.prims.push({ c, x: d(ax, ex), y: d(ay, ly / 2), z: d(az, ez) });
    return this.pop();
  }

  /** Convex hexahedron with chamfered edges. */
  private solid(C: V3[], b: number): void {
    const F = [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]];
    if (b <= 0.0015) {
      for (const f of F) this.face(f.map(i => this.xf(C[i])));
      return;
    }
    // Inset every face, then bridge edges and corners.
    const ins: V3[][] = F.map(f => f.map((ci, k) => {
      const p = C[ci], a = C[f[(k + 3) % 4]], c = C[f[(k + 1) % 4]];
      const u = [a[0] - p[0], a[1] - p[1], a[2] - p[2]], v = [c[0] - p[0], c[1] - p[1], c[2] - p[2]];
      const lu = Math.hypot(u[0], u[1], u[2]) || 1, lv = Math.hypot(v[0], v[1], v[2]) || 1, bu = Math.min(b, lu * 0.45) / lu, bv = Math.min(b, lv * 0.45) / lv;
      return [p[0] + u[0] * bu + v[0] * bv, p[1] + u[1] * bu + v[1] * bv, p[2] + u[2] * bu + v[2] * bv] as V3;
    }));
    F.forEach((_, k) => this.face(ins[k].map(v => this.xf(v))));
    const at = (f: number, c: number): V3 => ins[f][F[f].indexOf(c)];
    const mid: V3 = [0, 0, 0];
    for (const c of C) { mid[0] += c[0] / 8; mid[1] += c[1] / 8; mid[2] += c[2] / 8; }
    const out = (q: V3[]): void => {
      // Orient away from the centre.
      const a = q[0], e = q[1], f = q[2];
      const nx = (e[1] - a[1]) * (f[2] - a[2]) - (e[2] - a[2]) * (f[1] - a[1]), ny = (e[2] - a[2]) * (f[0] - a[0]) - (e[0] - a[0]) * (f[2] - a[2]), nz = (e[0] - a[0]) * (f[1] - a[1]) - (e[1] - a[1]) * (f[0] - a[0]);
      if (nx * (a[0] - mid[0]) + ny * (a[1] - mid[1]) + nz * (a[2] - mid[2]) < 0) q.reverse();
      this.face(q.map(v => this.xf(v)), 1);
    };
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      const s = F[i].filter(c => F[j].includes(c));
      if (s.length === 2) out([at(i, s[0]), at(i, s[1]), at(j, s[1]), at(j, s[0])]);
    }
    for (let c = 0; c < 8; c++) { const f = [0, 1, 2, 3, 4, 5].filter(k => F[k].includes(c)); out(f.map(k => at(k, c))); }
  }

  /** Side profile (points x,y counter-clockwise when seen from the right) extruded across the width. */
  prism(pts: readonly (readonly [number, number])[], z0: number, z1: number, b = 0.03, inset = 1): this {
    const n = pts.length;
    if (this.lod === 2 || (this.lod === 1 && z1 - z0 < 0.3)) b = 0;
    let cx = 0, cy = 0;
    for (const p of pts) { cx += p[0] / n; cy += p[1] / n; }
    const ip = pts.map(p => { const dx = cx - p[0], dy = cy - p[1], l = Math.hypot(dx, dy) || 1, k = Math.min(b * 1.3, l * 0.4) / l; return [p[0] + dx * k, p[1] + dy * k] as const; });
    const w = (z1 - z0) / 2, zc = (z0 + z1) / 2, wi = w * inset;
    const R = ip.map(p => this.xf([p[0], p[1], zc + wi])), L = ip.map(p => this.xf([p[0], p[1], zc - wi]));
    const Ro = pts.map(p => this.xf([p[0], p[1], zc + w - b])), Lo = pts.map(p => this.xf([p[0], p[1], zc - w + b]));
    this.face(R);
    this.face([...L].reverse());
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.face([Ro[j], Ro[i], Lo[i], Lo[j]]);
      if (b > 0) {
        this.face([R[j], R[i], Ro[i], Ro[j]], 1);
        this.face([Lo[j], Lo[i], L[i], L[j]], 1);
      }
    }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    this.aabb((x0 + x1) / 2, (y0 + y1) / 2, zc, ((x1 - x0) / 2) * 0.86, ((y1 - y0) / 2) * 0.9, w);
    return this;
  }
  private aabb(x: number, y: number, z: number, ex: number, ey: number, ez: number): void {
    const c = this.xf([x, y, z]), d = (v: V3, l: number): number[] => {
      const a = this.xf(v), u = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], q = u[0] * u[0] + u[1] * u[1] + u[2] * u[2];
      return [u[0] / (q * l), u[1] / (q * l), u[2] / (q * l)];
    };
    this.prims.push({ c, x: d([x + 1, y, z], ex), y: d([x, y + 1, z], ey), z: d([x, y, z + 1], ez) });
  }

  cyl(x: number, y: number, z: number, r: number, h: number, o: CylOpt = {}): this {
    const n0 = o.seg ?? (r > 0.6 ? 20 : r > 0.2 ? 14 : 10), n = this.lod === 2 ? Math.max(5, Math.ceil(n0 / 2)) : this.lod ? Math.max(6, Math.ceil(n0 * (r > 0.3 ? 0.8 : 0.6))) : n0, r2 = o.r2 ?? r;
    if (this.tiny(r * 2, r2 * 2, h)) return this;
    const b = this.lod === 2 || (this.lod === 1 && r < 0.4) ? 0 : o.b ?? Math.min(r, r2, h) * 0.12;
    this.push().move(x, y, z);
    if (o.ry) this.yaw(o.ry);
    if (o.rz) this.pitch(o.rz);
    if (o.axis === 'x') this.apply([0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0]);
    else if (o.axis === 'z') this.apply([1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0]);
    const loop = (rr: number, yy: number): V3[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * rr, yy, Math.sin(a) * rr] as V3; });
    const side = (a: V3[], c: V3[], wear: number): void => {
      const dr = Math.hypot(a[0][0], a[0][2]) - Math.hypot(c[0][0], c[0][2]), dy = c[0][1] - a[0][1], l = Math.hypot(dr, dy) || 1;
      const o0 = this.xf([0, 0, 0]);
      const nv = (i: number): V3 => {
        const q = (i / n) * Math.PI * 2, v = this.xf([(Math.cos(q) * dy) / l, dr / l, (Math.sin(q) * dy) / l]);
        const w: V3 = [v[0] - o0[0], v[1] - o0[1], v[2] - o0[2]], m = Math.hypot(...w) || 1;
        return [w[0] / m, w[1] / m, w[2] / m];
      };
      const A = a.map((v, i) => this.vert(this.xf(v), nv(i), wear)), B = c.map((v, i) => this.vert(this.xf(v), nv(i), wear));
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.ix.push(A[i], B[i], B[j], A[i], B[j], A[j]); }
    };
    side(loop(r, b), loop(r2, h - b), 0);
    if (b > 0) { side(loop(r - b, 0), loop(r, b), 1); side(loop(r2, h - b), loop(r2 - b, h), 1); }
    if (!o.open) {
      this.face(loop(r - b, 0).map(v => this.xf(v)));
      if (r2 > 0.004) this.face(loop(r2 - b, h).reverse().map(v => this.xf(v)));
    }
    this.aabb(0, h / 2, 0, ((r + r2) / 2) * 0.82, h / 2, ((r + r2) / 2) * 0.82);
    return this.pop();
  }

  dome(x: number, y: number, z: number, r: number, o: { sy?: number; seg?: number; rings?: number; full?: boolean } = {}): this {
    if (this.tiny(r * 2)) return this;
    const n = this.lod === 2 ? 7 : this.lod ? Math.min(o.seg ?? 14, r > 0.5 ? 14 : 9) : o.seg ?? 14, m = this.lod === 2 ? 2 : this.lod ? Math.min(o.rings ?? 4, 3) : o.rings ?? 4, sy = o.sy ?? 1, a0 = o.full ? -Math.PI / 2 : 0;
    this.push().move(x, y, z);
    const o0 = this.xf([0, 0, 0]), idx: number[][] = [];
    for (let j = 0; j <= m; j++) {
      const a = a0 + ((Math.PI / 2 - a0) * j) / m, row: number[] = [];
      for (let i = 0; i < n; i++) {
        const q = (i / n) * Math.PI * 2, c = Math.cos(a), p: V3 = [Math.cos(q) * c * r, Math.sin(a) * r * sy, Math.sin(q) * c * r];
        const v = this.xf([Math.cos(q) * c * sy, Math.sin(a), Math.sin(q) * c * sy]), w = [v[0] - o0[0], v[1] - o0[1], v[2] - o0[2]], l = Math.hypot(w[0], w[1], w[2]) || 1;
        row.push(this.vert(this.xf(p), [w[0] / l, w[1] / l, w[2] / l], 0));
      }
      idx.push(row);
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; this.ix.push(idx[j][i], idx[j + 1][i], idx[j + 1][k], idx[j][i], idx[j + 1][k], idx[j][k]); }
    this.aabb(0, o.full ? 0 : (r * sy) / 2, 0, r * 0.75, (r * sy) / (o.full ? 1.2 : 2), r * 0.75);
    return this.pop();
  }

  /** Gun barrel along +X with a muzzle brake. */
  barrel(x: number, y: number, z: number, len: number, r: number, brake = 1.5): this {
    this.cyl(x, y, z, r * 1.35, len * 0.32, { axis: 'x', seg: 10 });
    this.cyl(x + len * 0.3, y, z, r, len * 0.7, { axis: 'x', seg: 10 });
    if (brake) this.cyl(x + len * 0.86, y, z, r * brake, len * 0.14, { axis: 'x', seg: 10 });
    return this;
  }

  /** Caterpillar track: loop between x0 and x1, on the side z. */
  tread(x0: number, x1: number, z: number, w: number, h: number, wheels = 5, y = 0): this {
    const r = h / 2, pts: [number, number][] = [], k = 4 - this.lod;
    for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + (Math.PI * i) / k; pts.push([x1 - r + Math.cos(a) * r, y + r + Math.sin(a) * r]); }
    for (let i = 0; i <= k; i++) { const a = Math.PI / 2 + (Math.PI * i) / k; pts.push([x0 + r + Math.cos(a) * r, y + r + Math.sin(a) * r]); }
    this.mat(M.track).prism(pts, z - w / 2, z + w / 2, 0.02);
    this.fine(() => {
      this.mat(M.dark);
      const s = z > 0 ? 1 : -1;
      for (let i = 0; i < wheels; i++) {
        const X = x0 + r + ((x1 - x0 - h) * i) / Math.max(1, wheels - 1);
        this.cyl(X, y + r, z + s * (w / 2) - (s > 0 ? 0 : 0.035), r * 0.72, 0.035, { axis: 'z', seg: 10 });
      }
    });
    return this;
  }

  wheel(x: number, y: number, z: number, r: number, w: number): this {
    this.mat(M.rubber).cyl(x, y, z - w / 2, r, w, { axis: 'z', seg: 12, b: r * 0.2 });
    return this.fine(() => { this.mat(M.light).cyl(x, y, z > 0 ? z + w / 2 - 0.01 : z - w / 2 - 0.02, r * 0.5, 0.03, { axis: 'z', seg: 8 }); });
  }

  /** Tube through points. */
  pipe(q: readonly V3[], r: number, seg = 7): this {
    for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz);
      this.push().move(a[0], a[1], a[2]).yaw(Math.atan2(dz, dx)).pitch(Math.atan2(dy, Math.hypot(dx, dz)));
      this.cyl(0, 0, 0, r, l, { axis: 'x', seg, b: 0 });
      this.pop();
      if (i < q.length - 1 && !this.lod) this.dome(b[0], b[1], b[2], r * 1.12, { full: true, seg: 6, rings: 3 });
    }
    return this;
  }

  /** Row of slats, good for radiators and vents. */
  grille(x: number, y: number, z: number, lx: number, lz: number, n: number, h = 0.03, along: 'x' | 'z' = 'x'): this {
    if (this.lod === 2) return this;
    if (this.lod) n = Math.min(n, 5);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n - 0.5;
      if (along === 'x') this.box(x + f * lx, y, z, (lx / n) * 0.5, h, lz, { b: 0.004 });
      else this.box(x, y, z + f * lz, lx, h, (lz / n) * 0.5, { b: 0.004 });
    }
    return this;
  }

  /** Lattice mast. */
  mast(x: number, y: number, z: number, w0: number, w1: number, h: number, n: number, r = 0.025): this {
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (i: number, k: number): V3 => { const w = w0 + ((w1 - w0) * i) / n; return [x + (c[k][0] * w) / 2, y + (h * i) / n, z + (c[k][1] * w) / 2]; };
    for (let k = 0; k < 4; k++) this.pipe([at(0, k), at(n, k)], r, 5);
    this.fine(() => { for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) this.pipe([at(i, k), at(i + 1, (k + 1) % 4)], r * 0.65, 4); });
    return this;
  }

  /** Jagged rock or crystal. */
  rock(x: number, y: number, z: number, r: number, h: number, seed: number, n = 6): this {
    let s = seed * 9301 + 49297;
    const rnd = (): number => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const a0 = rnd() * 6, ring = (rr: number, yy: number, j: number): V3[] => Array.from({ length: n }, (_, i) => { const a = a0 + ((i + rnd() * 0.5) / n) * Math.PI * 2, q = rr * (1 - j + rnd() * j * 2); return [x + Math.cos(a) * q, y + yy * (0.85 + rnd() * 0.3), z + Math.sin(a) * q] as V3; });
    const A = ring(r, -0.05, 0.12), B = ring(r * 0.86, h * 0.5, 0.2), top: V3 = [x + (rnd() - 0.5) * r * 0.7, y + h, z + (rnd() - 0.5) * r * 0.7], T = ring(r * 0.36, h * 0.9, 0.3).map(v => [v[0] + top[0] - x, v[1], v[2] + top[2] - z] as V3);
    const q = (a: V3[], b: V3[]): void => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.face([a[i], b[i], b[j]].map(v => this.xf(v)), rnd() * 0.25); this.face([a[i], b[j], a[j]].map(v => this.xf(v)), rnd() * 0.25); } };
    q(A, B);
    q(B, T);
    for (let i = 0; i < n; i++) this.face([T[i], top, T[(i + 1) % n]].map(v => this.xf(v)), 0.2);
    this.aabb(x, y + h * 0.4, z, r * 0.7, h * 0.4, r * 0.7);
    return this;
  }

  /** Pack into the vertex layout: float3 position, snorm8x4 normal+AO, unorm8x4 colour+team, unorm8x4 material. */
  build(ground = true): Geo {
    const n = this.p.length / 3, v = new ArrayBuffer(n * 24), f = new Float32Array(v), b = new Int8Array(v), u = new Uint8Array(v);
    const ao = this.occlusion(ground);
    for (let i = 0; i < n; i++) {
      f[i * 6] = this.p[i * 3]; f[i * 6 + 1] = this.p[i * 3 + 1]; f[i * 6 + 2] = this.p[i * 3 + 2];
      const o = i * 24;
      b[o + 12] = this.nrm[i * 3] * 127; b[o + 13] = this.nrm[i * 3 + 1] * 127; b[o + 14] = this.nrm[i * 3 + 2] * 127; b[o + 15] = ao[i] * 127;
      for (let k = 0; k < 4; k++) { u[o + 16 + k] = this.col[i * 4 + k]; u[o + 20 + k] = this.mt[i * 4 + k]; }
    }
    return { v, n, idx: new Uint32Array(this.ix) };
  }

  /** Ambient occlusion per vertex: march short rays through a voxelised copy of the model. */
  private occlusion(ground: boolean): Float32Array {
    const n = this.p.length / 3, ao = new Float32Array(n).fill(1);
    if (!n) return ao;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], this.p[i * 3 + k]); hi[k] = Math.max(hi[k], this.p[i * 3 + k]); }
    const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 26 || 1, d = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / s) + 1), g = new Uint8Array(d[0] * d[1] * d[2]);
    for (const q of this.prims) {
      const inv = (a: number[]): number => 1 / (Math.hypot(a[0], a[1], a[2]) || 1), ex = inv(q.x), ey = inv(q.y), ez = inv(q.z), r = Math.hypot(ex, ey, ez);
      const a = [0, 1, 2].map(k => Math.max(0, Math.floor((q.c[k] - r - lo[k]) / s))), b = [0, 1, 2].map(k => Math.min(d[k] - 1, Math.ceil((q.c[k] + r - lo[k]) / s)));
      for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) {
        const px = lo[0] + (x + 0.5) * s - q.c[0], py = lo[1] + (y + 0.5) * s - q.c[1], pz = lo[2] + (z + 0.5) * s - q.c[2];
        if (Math.abs(px * q.x[0] + py * q.x[1] + pz * q.x[2]) < 1 && Math.abs(px * q.y[0] + py * q.y[1] + pz * q.y[2]) < 1 && Math.abs(px * q.z[0] + py * q.z[1] + pz * q.z[2]) < 1) g[(z * d[1] + y) * d[0] + x] = 1;
      }
    }
    for (let i = 0; i < n; i++) {
      const nx = this.nrm[i * 3], ny = this.nrm[i * 3 + 1], nz = this.nrm[i * 3 + 2];
      let hit = 0;
      for (const r of RAYS) {
        let x = r[0], y = r[1], z = r[2];
        if (x * nx + y * ny + z * nz < 0.1) { const t = 2 * (x * nx + y * ny + z * nz); x -= nx * t; y -= ny * t; z -= nz * t; }
        let w = 1;
        for (let k = 1; k <= 5; k++) {
          const q = (0.9 + k * 1.15) * s, X = Math.floor((this.p[i * 3] + nx * s * 0.9 + x * q - lo[0]) / s), Y = Math.floor((this.p[i * 3 + 1] + ny * s * 0.9 + y * q - lo[1]) / s), Z = Math.floor((this.p[i * 3 + 2] + nz * s * 0.9 + z * q - lo[2]) / s);
          if (ground && Y < -1) { hit += w * 0.8; break; }
          if (X < 0 || Y < 0 || Z < 0 || X >= d[0] || Y >= d[1] || Z >= d[2]) continue;
          if (g[(Z * d[1] + Y) * d[0] + X]) { hit += w; break; }
          w *= 0.86;
        }
      }
      ao[i] = Math.max(0.18, 1 - (hit / RAYS.length) * 0.92);
    }
    return ao;
  }
}

const RAYS: V3[] = Array.from({ length: 14 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
