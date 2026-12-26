// Map generator. Every map is symmetric, so all starting positions are equally good.
import { PI, TAU, Rng, fbm, vnoise, sin, cos, atan2, smooth, clamp, dist } from '../core/math.js';

export interface MapCfg {
  size: number;
  /** Number of starting positions: 2, 4 or 6. 1 = survival arena with a fortress plateau in the middle. */
  slots: number;
  seed: number;
  biome: number;
  /** 0..1 amount of water or slag. */
  liquid: number;
  /** 0..1 amount of plateaus and mountains. */
  relief: number;
  /** Ore density multiplier. */
  ore: number;
  /** Overall plan of the battlefield, see SHAPES. */
  shape?: number;
}
export interface Spot { x: number; y: number }
export interface GameMap {
  cfg: MapCfg;
  w: number;
  h: number;
  /** Terrain height at cell corners, (w+1)*(h+1). */
  ht: Float32Array;
  spawns: Spot[];
  ores: Spot[];
  vents: Spot[];
  /** Centre of every expansion, useful for the AI. */
  sites: Spot[];
  /** Survival: where the waves arrive. */
  gates: Spot[];
}

export const LIQ_Y = -0.45;
export const HIGH_Y = 2.3;
const LOW_Y = -1.6;

/** Biomes that hold molten slag instead of water: no ships there. */
export interface Biome { name: string; desc: string; liquid: number; relief: number; /** Slag or acid instead of water: ships cannot sail. */ slag: boolean }
export const BIOMES: readonly Biome[] = [
  { name: 'Rudá pánev', desc: 'Rudá poušť s řekami žhavé strusky.', liquid: 0.35, relief: 0.5, slag: true },
  { name: 'Popelové pole', desc: 'Popel, spálené stromy a hodně strusky. Úzké cesty.', liquid: 0.45, relief: 0.65, slag: true },
  { name: 'Solná pláň', desc: 'Bílé pláně a voda, jezdí i lodě.', liquid: 0.55, relief: 0.4, slag: false },
  { name: 'Zamrzlá huť', desc: 'Led, útesy a zálivy, jezdí i lodě.', liquid: 0.5, relief: 0.6, slag: false },
  { name: 'Zarostlá šachta', desc: 'Doly pohltil prales. Stromy tanky povalí, jezdí i lodě.', liquid: 0.42, relief: 0.62, slag: false },
  { name: 'Mrtvé město', desc: 'Rozbité ulice, trosky domů a kalné kanály, jezdí i lodě.', liquid: 0.3, relief: 0.5, slag: false },
  { name: 'Kyselé mokřady', desc: 'Bahno, síra a jezera kyseliny. Lodě tu nejezdí.', liquid: 0.55, relief: 0.45, slag: true },
  { name: 'Slané pobřeží', desc: 'Písek, zelené útesy a hodně moře. Ráj pro lodě.', liquid: 0.68, relief: 0.45, slag: false },
];
export const BIOME_NAMES: readonly string[] = BIOMES.map(b => b.name);
export const SHAPES: readonly { name: string; desc: string }[] = [
  { name: 'Smíšená', desc: 'Pláně, útesy i řeky, pokaždé jinak.' },
  { name: 'Ostrovy', desc: 'Moře s ostrovy spojenými úzkými hrázemi. Rozhodují lodě, vznášedla a letadla.' },
  { name: 'Kaňon', desc: 'Bludiště širokých soutěsek mezi horami. Kdo ucpe průchod, drží mapu.' },
  { name: 'Kráter', desc: 'Uprostřed kráter plný rudy s jezerem, kolem něj val s průsmyky.' },
  { name: 'Otevřená pláň', desc: 'Skoro žádné překážky. Místo pro opravdu velké bitvy.' },
  { name: 'Horské pevnosti', desc: 'Každý začíná na vysoké plošině, nahoru vedou jen rampy.' },
];

/** Generate a map. A layout where the bases cannot reach each other is thrown away and rolled again. */
export function makeMap(cfg: MapCfg): GameMap {
  let m: GameMap | null = null;
  for (let k = 0; k < 24 && !m; k++) m = roll({ ...cfg, seed: cfg.seed + k * 7717 }, k > 20);
  m!.cfg = cfg;
  return m!;
}

function roll(cfg: MapCfg, force: boolean): GameMap | null {
  const N = cfg.size, C = N, w = N, h = N, n = w * h; // C = 2 * centre
  const rng = new Rng(Math.imul(cfg.seed, 7919) + 13);
  const K = cfg.slots === 4 ? 4 : 2, arena = cfg.slots === 1, shape = cfg.shape ?? 0;
  const sx = (k: number, x: number, y: number): number => (k === 0 ? x : K === 2 ? C - x : k === 1 ? C - y : k === 2 ? C - x : y);
  const sy = (k: number, x: number, y: number): number => (k === 0 ? y : K === 2 ? C - y : k === 1 ? x : k === 2 ? C - y : C - x);

  /* Starting positions */
  const spawns: Spot[] = [];
  const edge = clamp(N * 0.16, 19, 27);
  const radial = (a: number): number => Math.min(N * 0.46, (N / 2 - edge) / Math.max(Math.abs(cos(a)), Math.abs(sin(a))));
  const a0 = cfg.slots === 2 ? (rng.int(4) * PI) / 4 + rng.range(-0.12, 0.12)
    : cfg.slots === 4 ? PI / 4 + rng.range(-0.3, 0.3) : rng.range(0, 1);
  const gates: Spot[] = [];
  if (arena) {
    spawns.push({ x: N / 2 - 9, y: N / 2 }, { x: N / 2 + 9, y: N / 2 });
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2 + rng.range(-0.3, 0.3), r = (N / 2 - 9) / Math.max(Math.abs(cos(a)), Math.abs(sin(a)));
      if (i < 2) gates.push({ x: Math.round(N / 2 + cos(a) * r), y: Math.round(N / 2 + sin(a) * r) });
    }
    gates.push({ x: N - gates[0].x, y: N - gates[0].y }, { x: N - gates[1].x, y: N - gates[1].y });
  } else for (let i = 0; i < cfg.slots; i++) {
    const a = a0 + (TAU * i) / cfg.slots, r = radial(a);
    spawns.push({ x: Math.round(N / 2 + cos(a) * r), y: Math.round(N / 2 + sin(a) * r) });
  }
  // Exact symmetry after rounding.
  if (!arena) for (let i = 0; i < cfg.slots; i++) {
    const half = cfg.slots / K, base = i % half, k = Math.floor(i / half);
    if (k > 0) spawns[i] = { x: sx(k, spawns[base].x, spawns[base].y), y: sy(k, spawns[base].x, spawns[base].y) };
  }

  /* Elevation field and levels */
  // Islands: a few in every half, mirrored.
  const isles: { x: number; y: number; r: number }[] = [];
  if (shape === 1) for (let t = 0; t < 400 && isles.length < K * (N > 150 ? 4 : 3); t++) {
    const x = rng.range(0.13, 0.87) * N, y = rng.range(0.13, 0.87) * N, r = rng.range(0.085, 0.125) * N, gap = 0.125 * N;
    if (spawns.some(s => dist(s.x, s.y, x, y) < r + 0.2 * N) || dist(N / 2, N / 2, x, y) < r + 0.2 * N) continue;
    if (isles.some(s => dist(s.x, s.y, x, y) < s.r + r + gap * 0.35)) continue;
    let ok = true;
    for (let k = 1; k < K; k++) if (dist(sx(k, x, y), sy(k, x, y), x, y) < r * 2 + gap * 0.35) ok = false;
    if (ok) for (let k = 0; k < K; k++) isles.push({ x: sx(k, x, y), y: sy(k, x, y), r });
  }
  const f = new Float32Array(n);
  const s1 = rng.int(1e6), s2 = rng.int(1e6), gain = K === 4 ? 1.9 : 1.45;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0;
    for (let k = 0; k < K; k++) {
      const px = sx(k, x + 0.5, y + 0.5), py = sy(k, x + 0.5, y + 0.5);
      const wx = (vnoise(px / 23, py / 23, s2) - 0.5) * 14, wy = (vnoise(px / 23 + 40, py / 23, s2) - 0.5) * 14;
      v += fbm((px + wx) / 34, (py + wy) / 34, s1, 4);
    }
    v = 0.5 + (v / K - 0.5) * gain;
    // Plans other than the mixed one lay a large form over the noise. Everything is symmetric, like the noise itself.
    if (shape) {
      const ux = (x + 0.5 - N / 2) / (N / 2), uy = (y + 0.5 - N / 2) / (N / 2), q = Math.sqrt(ux * ux + uy * uy);
      let near = 9, fine = 0, turn = 0;
      for (const s of spawns) near = Math.min(near, dist(x + 0.5, y + 0.5, s.x, s.y) / N);
      for (let k = 0; k < K; k++) {
        const px = sx(k, x + 0.5, y + 0.5), py = sy(k, x + 0.5, y + 0.5);
        fine += vnoise(px / 9.5, py / 9.5, s2 + 5) / K;
        if (shape === 2) turn += fbm(px / 25, py / 25, s1 + 9, 2) / K;
      }
      const wob = (fine - 0.5) * 0.26;
      if (shape === 1) {
        let isle = 0;
        for (const s of isles) { const d = dist(x + 0.5, y + 0.5, s.x, s.y) / (s.r * (1 + wob * 1.7)); isle = Math.max(isle, 1 - d * d); }
        v = v * 0.42 + 0.62 * Math.max(isle, 1 - (near / 0.2) * (near / 0.2), 0.9 - (q / 0.24) * (q / 0.24), -0.4) + wob * 0.25;
      } else if (shape === 2) v = Math.abs(turn - 0.5) * 2.6 + wob * 0.4 - 0.5 * Math.max(0, 1 - near / 0.2);
      else if (shape === 3) { const a = (q * (1 + wob) - 0.47) / 0.09, b = (q * (1 - wob * 1.4)) / 0.2; v = v * 0.55 + 0.75 / (1 + a * a * a * a) - 0.95 / (1 + b * b * b * b) + wob * 0.4; }
      else if (shape === 4) v = 0.5 + (v - 0.5) * 0.35 + (fine - 0.5) * 0.9 - 0.5 * Math.max(0, 1 - near / 0.17);
      else if (shape === 5) v = v * 0.7 + 0.55 / (1 + (near / 0.17) * (near / 0.17) * (near / 0.17) * (near / 0.17)) - 0.1 + wob * 0.3;
    }
    const d = Math.min(x, y, w - 1 - x, h - 1 - y);
    const push = smooth(7, 0.5, d);
    if (push > 0) v += ((shape === 1 || (v < 0.5 && cfg.liquid > 0.35 && !shape) ? -0.25 : 1.35) - v) * push;
    f[y * w + x] = v;
  }
  const sorted = Float32Array.from(f).sort();
  const at = (p: number): number => sorted[clamp(Math.floor(p * n), 0, n - 1)];
  // Shares of the area: liquid, mountains, plateaus.
  const wet = [0.03 + cfg.liquid * 0.27, 0.55, 0.03, 0.1, 0.03, 0.05][shape], mount = [0.05 + cfg.relief * 0.1, 0.03, 0.4, 0.12, 0.05, 0.06][shape], plat = [0.1 + cfg.relief * 0.24, 0.1, 0.05, 0.14, 0.09, 0.3][shape];
  const tL = cfg.liquid > 0.02 ? at(wet) : -9;
  const tM = at(1 - mount);
  const tH = at(1 - mount - plat);
  const lv = new Uint8Array(n);
  for (let i = 0; i < n; i++) lv[i] = f[i] < tL ? 0 : f[i] < tH ? 1 : f[i] < tM ? 2 : 3;

  const baseLvl = arena || shape === 5 || (shape !== 2 && shape !== 4 && cfg.relief > 0.25 && rng.next() < 0.65) ? 2 : 1;
  const disc = (cx: number, cy: number, r: number, level: number, wob: number): void => {
    for (let y = Math.max(1, Math.floor(cy - r - 4)); y < Math.min(h - 1, cy + r + 4); y++)
      for (let x = Math.max(1, Math.floor(cx - r - 4)); x < Math.min(w - 1, cx + r + 4); x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const rr = r + (wob ? (vnoise(Math.abs(dx * 0.31) + 7, Math.abs(dy * 0.31) + 3, s1) - 0.5) * wob : 0);
        if (dx * dx + dy * dy < rr * rr) lv[y * w + x] = level;
      }
  };
  const baseR = clamp(N * 0.105, 12.5, 16);
  if (arena) {
    disc(N / 2, N / 2, 25, 1, 6);
    disc(N / 2, N / 2, 19.5, 2, 4);
    for (const g of gates) disc(g.x, g.y, 5, 1, 2);
  } else for (const s of spawns) disc(s.x, s.y, baseR, baseLvl, 5);

  const clean = (): void => {
    const o = new Uint8Array(n), c = [0, 0, 0, 0];
    for (let it = 0; it < 3; it++) {
      o.set(lv);
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        c[0] = c[1] = c[2] = c[3] = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) c[o[(y + j) * w + x + i]]++;
        for (let l = 0; l < 4; l++) if (c[l] >= 5) lv[y * w + x] = l;
      }
    }
    // Dissolve specks.
    const seen = new Uint8Array(n), st: number[] = [];
    for (let i0 = 0; i0 < n; i0++) {
      if (seen[i0]) continue;
      const l = lv[i0], comp: number[] = [];
      let other = l;
      st.push(i0);
      seen[i0] = 1;
      while (st.length) {
        const i = st.pop()!;
        comp.push(i);
        const x = i % w, y = (i - x) / w;
        for (let k = 0; k < 4; k++) {
          const X = x + (k === 0 ? 1 : k === 1 ? -1 : 0), Y = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          const j = Y * w + X;
          if (lv[j] !== l) { other = lv[j]; continue; }
          if (!seen[j]) { seen[j] = 1; st.push(j); }
        }
      }
      if (comp.length < 34) for (const i of comp) lv[i] = other;
    }
  };
  clean();

  /* Expansions */
  const sites: Spot[] = [], ores: Spot[] = [], vents: Spot[] = [];
  const far = (x: number, y: number, a: Spot[], d: number): boolean => a.every(s => (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y) >= d * d);
  const want = arena ? 4 : clamp(Math.round((N * N * cfg.ore) / (cfg.slots * 2000)), 2, 5);
  const base: { x: number; y: number; n: number; vent: boolean }[] = [];
  for (let tries = 0; tries < 900 && base.length < want; tries++) {
    const x = rng.int(N - 26) + 13, y = rng.int(N - 26) + 13, l = lv[y * w + x];
    if (l !== 1 && l !== 2) continue;
    const gap = tries < 500 ? 17 : 13;
    if (!far(x, y, spawns, base.length === 0 ? 20 : 24) || !far(x, y, sites, gap)) continue;
    if (base.length === 0 && far(x, y, spawns, 34)) continue; // the first one is a natural expansion
    let ok = true;
    for (let k = 1; k < K; k++) {
      const X = sx(k, x, y), Y = sy(k, x, y);
      if ((X - x) * (X - x) + (Y - y) * (Y - y) < gap * gap) ok = false;
    }
    if (!ok) continue;
    const e = { x, y, n: base.length === 0 ? 3 : 2 + rng.int(2), vent: base.length % 2 === 1 };
    base.push(e);
    for (let k = 0; k < K; k++) sites.push({ x: sx(k, x, y), y: sy(k, x, y) });
  }
  const mid = N / 2;
  const centre = far(mid, mid, sites, 13) && far(mid, mid, spawns, 22);
  if (centre) {
    disc(mid, mid, 7.5, 1, 0);
    sites.push({ x: mid, y: mid });
  }
  const addAll = (a: Spot[], x: number, y: number): void => {
    for (let k = 0; k < K; k++) a.push({ x: sx(k, x, y), y: sy(k, x, y) });
  };
  for (const e of base) {
    const l = lv[e.y * w + e.x], ph = rng.range(0, TAU);
    for (let k = 0; k < K; k++) disc(sx(k, e.x, e.y), sy(k, e.x, e.y), 5.6, l, 0);
    for (let i = 0; i < e.n; i++) {
      const a = ph + (TAU * i) / e.n;
      addAll(ores, Math.round(e.x + cos(a) * 3.1), Math.round(e.y + sin(a) * 3.1));
    }
    if (e.vent) addAll(vents, Math.floor(e.x) + 0.5, Math.floor(e.y) + 0.5);
  }
  if (centre) {
    const ph = K === 4 ? PI / 4 : rng.range(0, PI);
    const m = K === 4 ? 1 : 2;
    for (let i = 0; i < m; i++) addAll(ores, Math.round(mid + cos(ph + (i * PI) / 2) * 4.4), Math.round(mid + sin(ph + (i * PI) / 2) * 4.4));
  }
  const half = arena ? 1 : cfg.slots / K;
  for (let i = 0; i < half; i++) {
    const s = spawns[i], out = atan2(s.y - mid, s.x - mid);
    for (const o of [-1.5, -0.52, 0.52, 1.5]) addAll(ores, Math.round(s.x + cos(out + o) * 7.6), Math.round(s.y + sin(out + o) * 7.6));
    const side = rng.next() < 0.5 ? 2.35 : -2.35;
    const vx = Math.floor(s.x + cos(out + side) * 9.2) + 0.5, vy = Math.floor(s.y + sin(out + side) * 9.2) + 0.5;
    addAll(vents, vx, vy);
  }

  /* Roads: connect everything with ramps, passes and causeways */
  const ramps: { x: number; y: number; dx: number; dy: number; hw: number }[] = [];
  const INF = 1e9, cost = new Int32Array(n), prev = new Int32Array(n), used = new Uint8Array(n), way = new Uint8Array(n);
  const B = 1024, head = new Int32Array(B), next = new Int32Array(n * 4), cell = new Int32Array(n * 4);
  const flood = (sx0: number, sy0: number, noise: number): void => {
    cost.fill(INF);
    prev.fill(-1);
    head.fill(-1);
    let pool = 0, live = 0, cur = 0;
    const push = (i: number, d: number): void => {
      if (pool >= next.length) return;
      cell[pool] = i;
      next[pool] = head[d & (B - 1)];
      head[d & (B - 1)] = pool++;
      live++;
    };
    const s = Math.floor(sy0) * w + Math.floor(sx0);
    cost[s] = 0;
    push(s, 0);
    while (live > 0) {
      let q = head[cur & (B - 1)];
      if (q < 0) { cur++; continue; }
      head[cur & (B - 1)] = next[q];
      live--;
      const i = cell[q];
      if (cost[i] !== cur) continue;
      const x = i % w, y = (i - x) / w;
      for (let k = 0; k < 8; k++) {
        const X = x + DX[k], Y = y + DY[k];
        if (X < 4 || Y < 4 || X >= w - 4 || Y >= h - 4) continue;
        const j = Y * w + X, a = lv[i], b = lv[j];
        let c = k < 4 ? 10 : 14;
        if (b === 3) c += 85;
        else if (b === 0) c += 60;
        if (((a === 1 && b === 2) || (a === 2 && b === 1)) && !way[i] && !way[j]) c += 460;
        c += used[j] * noise;
        const d = cur + c;
        if (d < cost[j]) { cost[j] = d; prev[j] = i; push(j, d); }
      }
    }
  };
  const near = shape === 1 ? 13 : 3;
  const carve = (tx: number, ty: number): void => {
    let i = Math.floor(ty) * w + Math.floor(tx);
    if (cost[i] >= INF) return;
    const path: number[] = [];
    while (i >= 0) { path.push(i); i = prev[i]; }
    for (let q = 0; q < path.length; q++) {
      const p = path[q], x = p % w, y = (p - x) / w;
      if (lv[p] === 3 || lv[p] === 0) for (let k = 0; k < K; k++) disc(sx(k, x + 0.5, y + 0.5), sy(k, x + 0.5, y + 0.5), shape === 1 ? 4.4 : 3.1, 1, 0);
      for (let k = 0; k < K; k++) {
        const X = Math.floor(sx(k, x + 0.5, y + 0.5)), Y = Math.floor(sy(k, x + 0.5, y + 0.5));
        for (let b = -near; b <= near; b++) for (let a = -near; a <= near; a++) {
          const u = X + a, v = Y + b;
          if (u >= 0 && v >= 0 && u < w && v < h) used[v * w + u] = 1;
        }
      }
    }
    for (let q = 1; q < path.length; q++) {
      const a = lv[path[q - 1]], b = lv[path[q]];
      if (a === b || a === 0 || b === 0 || a === 3 || b === 3) continue;
      const p0 = path[Math.max(0, q - 5)], p1 = path[Math.min(path.length - 1, q + 4)];
      let dx = (p1 % w) - (p0 % w), dy = Math.floor(p1 / w) - Math.floor(p0 / w);
      const l = Math.sqrt(dx * dx + dy * dy) || 1;
      dx /= l; dy /= l;
      if (b < a) { dx = -dx; dy = -dy; } // always point uphill
      const x = (path[q] % w) + 0.5, y = Math.floor(path[q] / w) + 0.5;
      if (way[path[q]] || way[path[q - 1]]) continue;
      const hw = 2.7 + rng.next() * 1.2;
      for (let k = 0; k < K; k++) {
        const ex = sx(k, x + dx, y + dy) - sx(k, x, y), ey = sy(k, x + dx, y + dy) - sy(k, x, y);
        const rx = sx(k, x, y), ry = sy(k, x, y);
        ramps.push({ x: rx, y: ry, dx: ex, dy: ey, hw });
        for (let v = Math.max(0, Math.floor(ry - 8)); v < Math.min(h, ry + 8); v++) for (let u = Math.max(0, Math.floor(rx - 8)); u < Math.min(w, rx + 8); u++) {
          const qx = u + 0.5 - rx, qy = v + 0.5 - ry;
          if (Math.abs(qx * ex + qy * ey) <= 5.5 && Math.abs(-qx * ey + qy * ex) <= hw + 1.5) way[v * w + u] = 1;
        }
      }
    }
  };
  if (arena) for (const g of gates.slice(0, 2)) {
    // Every gate gets its own ramp into the fortress.
    flood(N / 2, N / 2, 70);
    carve(g.x, g.y);
  } else for (let i = 1; i < spawns.length; i++) {
    // Straight through the middle: the mirrored copy then finishes the same road instead of making a second one beside it.
    if (shape === 1 && centre) { flood(mid, mid, 0); carve(spawns[i - 1].x, spawns[i - 1].y); if (i < spawns.length - 1) continue; }
    flood(spawns[0].x, spawns[0].y, 0);
    carve(spawns[i].x, spawns[i].y);
  }
  for (let i = 0; i < sites.length; i += K) {
    flood(spawns[0].x, spawns[0].y, 0);
    carve(sites[i].x, sites[i].y);
  }
  // A second road between the bases, so there is always a flank.
  if (!arena) {
    flood(spawns[0].x, spawns[0].y, 85);
    carve(spawns[Math.floor(spawns.length / 2)].x, spawns[Math.floor(spawns.length / 2)].y);
  }

  /* Heights */
  const hc = new Float32Array(n), ramp = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, l = lv[i];
    if (l < 3) { hc[i] = l === 0 ? LOW_Y : l === 1 ? 0 : HIGH_Y; continue; }
    let v = 0;
    for (let k = 0; k < K; k++) {
      const px = sx(k, x + 0.5, y + 0.5), py = sy(k, x + 0.5, y + 0.5);
      v += Math.abs(fbm(px / 9, py / 9, s2 + 77, 3) - 0.5) * 2;
    }
    hc[i] = 3.9 + (1 - v / K) * 3.4 * (0.35 + 0.65 * smooth(tM, tM + 0.25, f[i]));
  }
  const RL = 5;
  for (const r of ramps) {
    for (let y = Math.max(0, Math.floor(r.y - 9)); y < Math.min(h, r.y + 9); y++)
      for (let x = Math.max(0, Math.floor(r.x - 9)); x < Math.min(w, r.x + 9); x++) {
        const qx = x + 0.5 - r.x, qy = y + 0.5 - r.y;
        const t = qx * r.dx + qy * r.dy, s = Math.abs(-qx * r.dy + qy * r.dx);
        if (s > r.hw || t < -RL || t > RL) continue;
        const i = y * w + x;
        hc[i] = HIGH_Y * clamp((t + RL - 0.5) / (2 * RL - 1), 0, 1);
        ramp[i] = 1;
      }
  }
  const W1 = w + 1, ht = new Float32Array(W1 * (h + 1));
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
    let s = 0, c = 0;
    for (let j = -1; j <= 0; j++) for (let i = -1; i <= 0; i++) {
      const X = x + i, Y = y + j;
      if (X >= 0 && Y >= 0 && X < w && Y < h) { s += hc[Y * w + X]; c++; }
    }
    ht[y * W1 + x] = s / c;
  }
  // Building ground must be perfectly flat.
  const flat = (cx: number, cy: number, r: number): void => {
    const l = hc[Math.floor(cy) * w + Math.floor(cx)];
    const v = l > 1.2 ? HIGH_Y : 0;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
      if (x > 0 && y > 0 && x < w && y < h) ht[y * W1 + x] = v;
  };
  for (const o of ores) flat(o.x, o.y, 1.6);
  for (const o of vents) flat(o.x, o.y, 2);
  for (const o of spawns) flat(o.x, o.y, 3.5);
  // Drop anything ground units cannot reach. The map is symmetric, so this stays fair.
  const ok = new Uint8Array(n), st: number[] = [Math.floor(spawns[0].y) * w + Math.floor(spawns[0].x)];
  const walk = (x: number, y: number): boolean => {
    const a = ht[y * W1 + x], b = ht[y * W1 + x + 1], c = ht[(y + 1) * W1 + x], d = ht[(y + 1) * W1 + x + 1];
    return Math.max(Math.abs(a - b), Math.abs(c - d), Math.abs(a - c), Math.abs(b - d)) <= 0.62 && (a + b + c + d) / 4 >= LIQ_Y;
  };
  ok[st[0]] = 1;
  while (st.length) {
    const i = st.pop()!, x = i % w, y = (i - x) / w;
    for (let k = 0; k < 4; k++) {
      const X = x + DX[k], Y = y + DY[k], j = Y * w + X;
      if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1 || ok[j] || !walk(X, Y)) continue;
      ok[j] = 1;
      st.push(j);
    }
  }
  const reach = (s: Spot): boolean => ok[Math.floor(s.y) * w + Math.floor(s.x)] === 1;
  if (!force && (!spawns.every(reach) || !gates.every(reach) || ores.filter(reach).length < ores.length * 0.85)) return null;
  // A place with no ore at all, for two armies that bring everything with them.
  return { cfg, w, h, ht, spawns, ores: cfg.ore > 0 ? ores.filter(reach) : [], vents: vents.filter(reach), sites: sites.filter(reach), gates };
}

const DX = [1, -1, 0, 0, 1, 1, -1, -1];
const DY = [0, 0, 1, -1, 1, -1, 1, -1];
