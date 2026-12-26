// The planet of the conquest: a ball divided into 42 territories, twelve five-sided ones and thirty six-sided ones.
// Every territory is a corner of a subdivided icosahedron; its border runs through the middles of the triangles around it.
export type V3 = readonly [number, number, number];

export interface Cell {
  /** Middle on the unit sphere, borders in order around it, and which territory lies behind every side. */
  c: V3;
  ring: V3[];
  next: number[];
}

const norm = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const add = (a: V3, b: V3, c?: V3): V3 => norm(a[0] + b[0] + (c?.[0] ?? 0), a[1] + b[1] + (c?.[1] ?? 0), a[2] + b[2] + (c?.[2] ?? 0));
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function build(): Cell[] {
  const g = (1 + Math.sqrt(5)) / 2;
  const pts: V3[] = ([[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]] as const).map(p => norm(p[0], p[1], p[2]));
  const tri = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const mid = new Map<string, number>(), half = (a: number, b: number): number => {
    const k = Math.min(a, b) + '.' + Math.max(a, b);
    let i = mid.get(k);
    if (i === undefined) { i = pts.push(add(pts[a], pts[b])) - 1; mid.set(k, i); }
    return i;
  };
  const F: number[][] = [];
  for (const [a, b, c] of tri) { const x = half(a, b), y = half(b, c), z = half(c, a); F.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); }
  const heart = F.map(f => add(pts[f[0]], pts[f[1]], pts[f[2]]));
  return pts.map((c, i) => {
    const around = F.map((f, k) => (f.includes(i) ? k : -1)).filter(k => k >= 0);
    // Sort the triangles around the middle, counter-clockwise when seen from outside.
    const u = norm(...sub(heart[around[0]], c)), v = cross(c, u), at = (k: number): number => { const q = sub(heart[k], c); return Math.atan2(dot(q, v), dot(q, u)); };
    around.sort((a, b) => at(a) - at(b));
    const next = around.map((k, j) => { const m = around[(j + 1) % around.length]; return F[k].find(q => q !== i && F[m].includes(q))!; });
    return { c, ring: around.map(k => heart[k]), next };
  });
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export const CELLS: readonly Cell[] = build();

/** Steps from one territory to all others. */
export function steps(from: number): number[] {
  const d = CELLS.map(() => 99), q = [from];
  d[from] = 0;
  for (let i = 0; i < q.length; i++) for (const n of CELLS[q[i]].next) if (d[n] === 99) { d[n] = d[q[i]] + 1; q.push(n); }
  return d;
}
/** The territory under a point of the sphere. */
export function under(p: V3): number { let b = 0, bv = -2; CELLS.forEach((q, i) => { const v = dot(q.c, p); if (v > bv) { bv = v; b = i; } }); return b; }
