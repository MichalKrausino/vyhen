// Turns the state of the game world into draw calls. Purely visual, never touches the simulation.
import { fbm, vnoise } from '../core/math.js';
import { Arm, DEFS, Def, KEY, Nav, Proj, Site, TPS } from '../sim/defs.js';
import { LIQ_Y } from '../sim/map.js';
import { EK, Ent, FOLD, World } from '../sim/world.js';
import { SUN_R, SUN_T } from '../sim/supers.js';
import { Alive } from './alive.js';
import type { Camera } from './camera.js';
import { Fx } from './fx.js';
import { Feats } from './feats.js';
import { Orbit } from './orbit.js';
import { Happen } from './happen.js';
import { iconOf } from './icons.js';
import { Model, PK, model } from './kit.js';
import './units.js';
import './units2.js';
import './giants.js';
import './giants2.js';
import './buildings.js';
import './roj.js';
import './roj2.js';
import './krystaly.js';
import './krystaly2.js';
import './rez.js';
import './rez2.js';
import './heroes.js';
import { COLORS, lin, rgb } from './looks.js';
import type { Renderer } from './renderer.js';
import { Rust } from './rust.js';
import { C3, Shine, gleam } from './shine.js';

interface Foot { x: number; y: number; z: number; sx: number; sz: number; sy: number; tx: number; tz: number; ty: number; t: number; T: number }
interface Vis { /** How much bigger than its model. */ k?: number; yard: boolean; heat: number; tr: number; lx: number; lz: number; nx: number; nz: number; roll: number; feet: Foot[] | null; flash: number; hits: number[]; hi: number; sm: number; tk: number; du: number; seen: number; spin: number; ph: number; bob: number; /** Where the head of a long body has been: x, height, z. */ trail: number[] | null }
interface Prop { ids: number[]; x: number; z: number; h: number; a: number; s: number; sh: number; r: number; occ: boolean; /** Below zero: stands until something of this size comes; above: how far it is pressed down. */ flat: number; /** Falls over instead of being squashed. */ tip: boolean; rad: number }
const BIG = new Set(['obr', 'vez', 'komin', 'sila', 'parabola', 'blokA', 'blokB', 'majak', 'vrak', 'plosina']);
const TIP = new Set(['stromA', 'stromB', 'lampa', 'pahyl', 'spalenec']);
/** Size of a machine that flattens it. */
const SOFT: Record<string, number> = { stromA: 0.55, stromB: 0.55, kapradi: 0.3, houba: 0.3, pahyl: 0.45, spalenec: 0.45, krystal: 0.5, siran: 0.5, ledovec: 0.6, auto: 0.5, lampa: 0.4, sud: 0.45, scrap: 0.6, zidka: 0.7, ruin: 0.7, pneu: 0.4, zebra: 0.5 };
interface Deco { top: number; foot: number; junk: number; grow: number; big: (string | number)[]; high: (string | number)[]; edge: (string | number)[]; low: (string | number)[]; trash: (string | number)[]; sea: (string | number)[] }
/** What stands where: big landmarks and smaller things on mountains, things under cliffs, on open ground, junk yards, sea. Names with their shares. */
const DECO: Record<string, Deco> = {
  poust: { top: 0.3, foot: 0.3, junk: 0.11, grow: 0.02, big: ['obr', 0.3, 'vez', 0.3, 'komin', 0.2, 'sila', 0.2], high: ['rockA', 0.4, 'rockB', 0.4, 'pylon', 0.2], edge: ['rockA', 0.4, 'rockC', 0.35, 'rockB', 0.25], low: ['rockC', 0.6, 'zebra', 0.4], trash: ['scrap', 0.45, 'pipe', 0.25, 'ruin', 0.15, 'pneu', 0.15], sea: [] },
  popel: { top: 0.3, foot: 0.32, junk: 0.12, grow: 0.05, big: ['komin', 0.4, 'obr', 0.25, 'sila', 0.2, 'vez', 0.15], high: ['spalenec', 0.4, 'rockB', 0.4, 'pylon', 0.2], edge: ['rockA', 0.3, 'spalenec', 0.4, 'rockC', 0.3], low: ['spalenec', 0.7, 'rockC', 0.3], trash: ['scrap', 0.35, 'zidka', 0.25, 'pipe', 0.2, 'sud', 0.2], sea: [] },
  sul: { top: 0.3, foot: 0.3, junk: 0.09, grow: 0.045, big: ['parabola', 0.3, 'vez', 0.25, 'obr', 0.25, 'sila', 0.2], high: ['krystal', 0.4, 'rockB', 0.4, 'pylon', 0.2], edge: ['krystal', 0.45, 'rockC', 0.3, 'rockA', 0.25], low: ['krystal', 0.7, 'zebra', 0.3], trash: ['ruin', 0.3, 'scrap', 0.3, 'pipe', 0.2, 'zebra', 0.2], sea: ['vrak', 0.7, 'boje', 0.3] },
  led: { top: 0.3, foot: 0.3, junk: 0.09, grow: 0.03, big: ['parabola', 0.4, 'komin', 0.25, 'sila', 0.2, 'obr', 0.15], high: ['ledovec', 0.4, 'rockB', 0.4, 'pylon', 0.2], edge: ['ledovec', 0.35, 'rockA', 0.35, 'rockC', 0.3], low: ['ledovec', 0.5, 'rockC', 0.5], trash: ['scrap', 0.4, 'pipe', 0.3, 'sud', 0.3], sea: ['vrak', 0.6, 'plosina', 0.4] },
  dzungle: { top: 0.85, foot: 0.62, junk: 0.1, grow: 0.2, big: ['vez', 0.4, 'obr', 0.35, 'komin', 0.25], high: ['stromA', 0.45, 'stromB', 0.45, 'rockB', 0.1], edge: ['stromA', 0.28, 'stromB', 0.2, 'kapradi', 0.3, 'houba', 0.14, 'rockA', 0.08], low: ['kapradi', 0.62, 'houba', 0.2, 'stromA', 0.1, 'rockC', 0.08], trash: ['kapradi', 0.35, 'scrap', 0.25, 'pipe', 0.2, 'ruin', 0.2], sea: ['vrak', 0.6, 'plosina', 0.4] },
  mesto: { top: 0.35, foot: 0.4, junk: 0.2, grow: 0.03, big: ['blokA', 0.5, 'blokB', 0.35, 'komin', 0.15], high: ['zidka', 0.4, 'rockA', 0.3, 'pylon', 0.3], edge: ['zidka', 0.5, 'rockC', 0.25, 'scrap', 0.25], low: ['auto', 0.3, 'pneu', 0.2, 'rockC', 0.5], trash: ['zidka', 0.5, 'scrap', 0.2, 'auto', 0.15, 'sud', 0.15], sea: ['vrak', 0.5, 'plosina', 0.5] },
  mokrad: { top: 0.4, foot: 0.46, junk: 0.1, grow: 0.1, big: ['sila', 0.45, 'komin', 0.2, 'obr', 0.35], high: ['pahyl', 0.6, 'siran', 0.2, 'rockB', 0.2], edge: ['pahyl', 0.4, 'siran', 0.35, 'rockC', 0.25], low: ['pahyl', 0.45, 'siran', 0.4, 'kapradi', 0.15], trash: ['sud', 0.45, 'pipe', 0.25, 'scrap', 0.3], sea: [] },
  pobrezi: { top: 0.32, foot: 0.32, junk: 0.09, grow: 0.05, big: ['majak', 0.35, 'parabola', 0.2, 'vez', 0.2, 'sila', 0.25], high: ['rockA', 0.4, 'rockB', 0.35, 'pahyl', 0.25], edge: ['rockA', 0.4, 'rockC', 0.4, 'krystal', 0.2], low: ['rockC', 0.5, 'pahyl', 0.25, 'zebra', 0.25], trash: ['scrap', 0.35, 'pipe', 0.25, 'ruin', 0.2, 'sud', 0.2], sea: ['vrak', 0.6, 'boje', 0.2, 'plosina', 0.2] },
};

/** Chimneys: forward, height, right, size. Factories smoke only while they work. */
const SMOKE: Record<string, number[][]> = {
  velitelstvi: [[-1.45, 2.0, 1.2, 0.5]], dul3: [[-0.66, 2.05, 0.62, 0.45]], parni: [[-0.5, 2.05, 0.42, 0.55], [-0.5, 2.05, -0.42, 0.55]],
  tavirna: [[-1.05, 2.6, 0.9, 0.6], [-0.5, 2.2, 1.0, 0.5]], dilna: [[-1.62, 2.05, 1.2, 0.5]], strojirna: [[-1.62, 2.45, 1.2, 0.55], [-1.5, 2.7, -1.2, 0.5]],
  zbrojovka: [[-1.62, 2.9, 1.2, 0.6], [-1.62, 2.9, 0.7, 0.6], [-1.5, 2.9, -1.2, 0.5]], kolosarna: [[-2.6, 4.75, 0.9, 0.9], [-2.6, 5.35, 0, 1.0], [-2.6, 4.75, -0.9, 0.9]],
  lodenice: [[-1.6, 1.85, 1.3, 0.5]], pristav: [[-1.6, 2.2, 1.3, 0.55], [-1.6, 2.3, -1.3, 0.55]], kancelar: [[-1.05, 1.75, -0.9, 0.35]],
  svarog: [[-1.75, 3.65, 0.95, 0.8], [-1.75, 3.65, -0.95, 0.8], [-1.2, 3.05, 1.18, 0.6], [-1.2, 3.05, -1.18, 0.6]], triglav: [[-1.15, 4.0, 0.62, 0.4], [-1.15, 4.0, -0.62, 0.4]],
  radegast: [[-2.0, 1.9, 0.68, 0.4], [-2.0, 1.9, -0.68, 0.4]], vodnik: [[-1.2, 2.25, 0.7, 0.4], [-1.2, 2.25, -0.7, 0.4]], sumec: [[-0.34, 1.25, 0, 0.45]], jeseter: [[-0.72, 0.85, 0, 0.3]],
  kovadlina: [[-0.86, 0.9, 0.34, 0.2]], perlik: [], bagr: [[-0.6, 1.05, 0.26, 0.2]],
  vrakoviste: [[-1.42, 2.3, 0.9, 0.5], [-1.42, 1.9, -0.8, 0.4]], drtic: [[-0.82, 1.5, -0.6, 0.26]], drtic2: [[-0.82, 2.06, -0.6, 0.32]], garaz: [[-1.32, 2.4, -0.9, 0.5], [-0.92, 2.2, -0.9, 0.4]], garaz2: [[-1.52, 3.72, 0.6, 0.6]],
  pitevna: [[-1.12, 2.4, -0.7, 0.35]], kostnice: [[-2.52, 4.2, 1.4, 0.9], [-2.52, 4.2, -1.4, 0.9]], plechac: [[-0.72, 0.9, -0.22, 0.14]], drtikol: [[-1.08, 1.6, 0.34, 0.24], [-1.08, 1.5, -0.34, 0.24]],
};
const STEAM: Record<string, number[]> = { geo: [0, 1.75, 0, 0.7], fuze: [0, 2.6, 0, 0.5] };
const WORKS = new Set(['dilna', 'strojirna', 'zbrojovka', 'kolosarna', 'lodenice', 'pristav', 'kancelar', 'garaz', 'garaz2', 'kostnice']);
/** Root of a machine made wider and higher; everything that hangs on it goes along. */
const stretch = (m: Float32Array, w: number, h: number): void => { for (let i = 0; i < 12; i += 4) { m[i] *= w; m[i + 1] *= h; m[i + 2] *= w; } };
const M12 = (): Float32Array => new Float32Array(12);

export interface View {
  team: number;
  sel: Set<number>;
  /** About to be selected. */
  pre?: Set<number>;
  hover: number;
  /** Building being placed. */
  ghost: { def: Def; x: number; y: number; ok: boolean }[] | null;
  aim: { x: number; y: number; r: number; hostile: boolean } | null;
  /** The commander about to use a skill: where he stands, how far he reaches, whether it runs along a line. */
  from?: { x: number; y: number; r: number; line: boolean } | null;
  rally: { x: number; y: number }[];
  dpr: number;
  bars: number;
  overlay: boolean;
  /** Order markers: position, age 0..1, kind 0 move, 1 attack, 2 other. */
  marks?: { x: number; y: number; t: number; k: number }[];
  /** Ordered buildings that nobody started yet. */
  plans?: { def: Def; x: number; y: number }[];
  /** Places the player should notice. */
  beacons?: { x: number; y: number }[];
}
/** Free-standing model for menu scenes. */
export interface Extra { key: string; x: number; z: number; h: number; a: number; s: number; heat: number; team: number; full?: boolean; spin?: number }

export class Scene {
  w!: World;
  fx: Fx;
  readonly alive: Alive;
  readonly shine: Shine;
  readonly rust: Rust;
  readonly show = new Happen(this);
  readonly feats = new Feats(this);
  readonly orbit = new Orbit(this);
  private vis = new Map<number, Vis>();
  private mid = new Map<string, number[]>();
  private props: Prop[] = [];
  /** The only thing selected, if there is one. */
  private picked = 0;
  /** A skill is being aimed: other circles stay out of the way. */
  private aims = false;
  /** Team of whoever is looking. */
  private my = 0;
  private mats: Float32Array[] = Array.from({ length: 48 }, M12);
  /** What we last saw of the ground of every race: 128 nothing, 255 wax, 0 light of crystals. */
  private turf: Uint8Array = new Uint8Array(0);
  private fowCur: Float32Array = new Float32Array(0);
  private fowOut: Uint8Array = new Uint8Array(0);
  private fowT = 0;
  private slowT = 0;
  time = 0;
  /** Show everything (menu scenes, spectators). */
  open = false;
  private x0 = 0; private x1 = 0; private z0 = 0; private z1 = 0;

  constructor(readonly r: Renderer, readonly cam: Camera) {
    this.fx = new Fx(r, cam);
    this.alive = new Alive(r, this.fx);
    this.shine = new Shine(r, this.fx);
    this.rust = new Rust(r, this.fx);
  }

  /** Mesh ids of a model, uploading it on first use. */
  ids(key: string): number[] {
    let a = this.mid.get(key);
    if (!a) {
      a = [];
      for (const p of model(key).parts) a.push(this.r.addPart(p.g));
      this.mid.set(key, a);
    }
    return a;
  }

  setWorld(w: World): void {
    this.w = w;
    this.vis.clear();
    const { map } = w, r = this.r;
    r.setMap(map.w, map.h, map.ht, map.cfg.biome, map.cfg.seed);
    this.fowCur = new Float32Array(map.w * map.h * 3);
    for (let i = 2; i < this.fowCur.length; i += 3) this.fowCur[i] = 128;
    this.fowOut = new Uint8Array(map.w * map.h * 4);
    this.turf = new Uint8Array(map.w * map.h).fill(128);
    this.fx.later.length = this.fx.lamps.length = this.fx.rays.length = this.fx.chunks.length = 0;
    this.fx.chunkMeshes = [this.ids('chunk')[0]];
    this.alive.shards = [this.ids('skorepa')[0]];
    this.shine.shards = [this.ids('strepina')[0]];
    this.shine.crumbs = [this.ids('odstepek')[0]];
    this.rust.sheets = [this.ids('plechy')[0]];
    const L = r.look, s = lin(L.c[1], 0.95), k = lin(L.c[3], 1);
    this.fx.dustC = [s[0], s[1], s[2]];
    this.fx.smokeC = [0.05 + k[0] * 0.6, 0.045 + k[1] * 0.6, 0.042 + k[2] * 0.6];
    this.scatter();
    this.show.reset(); this.orbit.reset();
    // A tile of bare rock colour for the loose stones.
    for (const e of w.ents) this.look(e).heat = 0;
  }

  /** Rocks, plants, ruins and landmarks. Decoration only: they never block anything, and tanks flatten what they can. */
  private scatter(): void {
    const { map, nav } = this.w, n = map.w, S = map.cfg.seed, D = DECO[this.r.look.deco] ?? DECO.poust;
    this.props = [];
    this.soft.clear();
    let q = S * 7 + 11;
    const rnd = (): number => { q = (Math.imul(q, 1103515245) + 12345) & 0x7fffffff; return q / 0x7fffffff; };
    const busy = [...map.ores.map(o => ({ ...o, r: 2.2 })), ...map.vents.map(o => ({ ...o, r: 2.6 })), ...map.spawns.map(o => ({ ...o, r: 7 })), ...(this.w.life?.labs ?? []).map(o => ({ x: o.x, y: o.y, r: 3.6 }))];
    const free = (x: number, z: number, k = 1): boolean => !busy.some(b => (b.x - x) ** 2 + (b.y - z) ** 2 < b.r * b.r * k);
    const add = (key: string, x: number, z: number, s: number, sink = 0, a = rnd() * 6.28): void => {
      const p: Prop = { ids: this.ids(key), x, z, h: this.r.sample(x, z) - sink, a, s, sh: BIG.has(key) ? 1 : 0.8 + rnd() * 0.5, r: s, occ: false, flat: 0, tip: TIP.has(key), rad: BIG.has(key) ? s * 3.4 : key[0] === 's' ? s * 1.6 : s };
      this.props.push(p);
      if (SOFT[key]) { p.flat = -SOFT[key]; const c = Math.floor(z) * n + Math.floor(x), l = this.soft.get(c); if (l) l.push(p); else this.soft.set(c, [p]); }
    };
    const pick = (t: readonly (string | number)[]): string => { let v = rnd(), i = 0; for (; i < t.length - 2; i += 2) { v -= t[i + 1] as number; if (v < 0) break; } return t[i] as string; };
    /* How deep inside impassable land or away from the shore every cell lies. */
    const deep = new Uint8Array(n * n).fill(99), fr: number[] = [], go = nav.tb[0];
    for (const p of map.spawns) { const i = Math.floor(p.y) * n + Math.floor(p.x); if (deep[i]) { deep[i] = 0; fr.push(i); } }
    for (let k = 0; k < fr.length; k++) for (const j of [fr[k] + 1, fr[k] - 1, fr[k] - n, fr[k] + n]) if (deep[j] === 99 && !go[j]) { deep[j] = 0; fr.push(j); }
    for (let i = 0; i < n * n; i++) if (nav.liq[i] && deep[i]) { deep[i] = 0; fr.push(i); }
    for (let k = 0; k < fr.length; k++) { const i = fr[k], x = i % n; for (const j of [x > 0 ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) if (j >= 0 && j < n * n && deep[j] === 99) { deep[j] = deep[i] + 1; fr.push(j); } }
    const big: { x: number; z: number }[] = [], N = Math.round((n * n) / 22);
    const room = (x: number, z: number, d: number): boolean => big.every(b => (b.x - x) ** 2 + (b.z - z) ** 2 > d * d);
    for (let i = 0; i < N * 1.4 && big.length < n / 7; i++) {
      const x = 4 + rnd() * (n - 8), z = 4 + rnd() * (n - 8), c = Math.floor(z) * n + Math.floor(x);
      if (nav.liq[c]) {
        // Wrecks near the shore, buoys and rigs further out.
        if (this.w.slag || !D.sea.length || !room(x, z, 13)) continue;
        const cl = nav.clr[2] ? nav.clr[2][c] : 9;
        if (cl > 3 || cl < 1) continue;
        const k = pick(D.sea); add(k, x, z, 0.85 + rnd() * 0.35, 0); this.props[this.props.length - 1].h = LIQ_Y + 0.05; big.push({ x, z });
      } else if (deep[c] >= 3 && room(x, z, 9)) { const k = pick(D.big); add(k, x, z, 0.85 + rnd() * 0.4, 0.15); big.push({ x, z }); }
    }
    for (let i = 0; i < N; i++) {
      const x = 2 + rnd() * (n - 4), z = 2 + rnd() * (n - 4), c = Math.floor(z) * n + Math.floor(x);
      if (nav.liq[c] || !free(x, z)) continue;
      const steep = nav.slope[c] > 0.6, cl = nav.clr[0][c], foot = !steep && cl <= 2 && cl > 0, v = rnd(), dens = vnoise(x * 0.09, z * 0.09, S + 40), g = this.r.sample(x, z);
      if (deep[c] > 0) {
        if (deep[c] > 1 && v < D.top) { if (room(x, z, 2.4)) { const k = pick(D.high); add(k, x, z, (k.startsWith('rock') ? 0.7 : 0.95) + rnd() * 0.7, 0.1); } }
        else if (v < 0.34) add(v < 0.16 ? 'rockB' : 'rockA', x, z, 0.6 + rnd() * 0.9, 0.16);
      } else if (foot) {
        if (v < D.foot) { const k = pick(D.edge), m = 2 + rnd() * 2; add(k, x, z, 0.62 + rnd() * 0.5, 0.05); for (let j = 1; j < m; j++) { const a = rnd() * 6.28, X = x + Math.cos(a) * 0.9, Z = z + Math.sin(a) * 0.9, C = Math.floor(Z) * n + Math.floor(X); if (!nav.liq[C] && nav.slope[C] < 0.6) add(rnd() < 0.5 ? k : pick(D.edge), X, Z, 0.35 + rnd() * 0.4, 0.05); } }
      } else if (dens > 0.6) { if (v < D.junk) add(pick(D.trash), x, z, 0.75 + rnd() * 0.45, 0.06); else if (v < D.junk + D.grow) add(pick(D.low), x, z, 0.6 + rnd() * 0.6, 0.03); }
      else if (v < D.grow * 1.5) add(pick(D.low), x, z, 0.4 + rnd() * 0.6, 0.03);
      else if (v < D.grow * 1.5 + 0.05) add(v * 50 % 1 < 0.6 ? 'rockA' : 'rockC', x, z, 0.12 + rnd() * 0.2, 0.02);
      void g;
    }
    // Streets have their lamps and dead cars.
    if (this.r.look.gr[3] === 2) for (let z = 1; z < n; z += 6.7) for (let x = 1; x < n; x += 6.5) {
      const u = (x + 5) / 26, w = (z + 9) / 20, fx = Math.abs(u - Math.round(u)) * 26, fz = Math.abs(w - Math.round(w)) * 20, along = fz < fx;
      const X = along ? x : Math.round(u) * 26 - 5 + 1.9, Z = along ? Math.round(w) * 20 - 9 + 1.9 : z, c = Math.floor(Z) * n + Math.floor(X);
      if (X < 2 || Z < 2 || X > n - 2 || Z > n - 2 || nav.liq[c] || nav.slope[c] > 0.3 || nav.clr[0][c] < 2 || !free(X, Z, 1.5) || Math.min(fx, fz) > 5) continue;
      const v = rnd(); if (v < 0.42) add('lampa', X, Z, 0.95 + rnd() * 0.2, 0, along ? Math.PI * 1.5 : Math.PI); else if (v < 0.6) add('auto', X - (along ? 0 : 1.6), Z - (along ? 1.6 : 0), 0.95, 0.02, (along ? 0 : 1.57) + (rnd() - 0.5) * 0.7);
    }
    for (const o of map.ores) this.addOre(o.x, o.y, rnd() * 6.28).s = 1.02;
    for (const o of map.vents) this.props.push({ ids: this.ids('vent'), x: o.x, z: o.y, h: this.r.sample(o.x, o.y), a: rnd() * 6.28, s: 1.1, sh: 1, r: 1.2, occ: false, flat: 0, tip: false, rad: 1.4 });
  }
  /** Ore on a vein. It starts small, the caller lets it grow. */
  addOre(x: number, z: number, a = x * 2.4): Prop {
    const p: Prop = { ids: this.ids('ore'), x, z, h: this.r.sample(x, z), a, s: 0.05, sh: 1, r: 0.9, occ: false, flat: 0, tip: false, rad: 1.1 };
    this.props.push(p);
    return p;
  }
  /** Decorations that heavy machines run over, by cell. */
  private soft = new Map<number, Prop[]>();
  private crush(x: number, z: number, r: number): void {
    const n = this.w.map.w, k = Math.ceil(r * 0.7), X = Math.floor(x), Z = Math.floor(z);
    for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) {
      const l = this.soft.get((Z + j) * n + X + i);
      if (l) for (const p of l) if (p.flat < 0 && -p.flat <= r && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r * 0.8) { p.flat = 0.001; if (this.cam.dist < 60) this.fx.dust(p.x, p.z, 0.5, 3); }
    }
  }

  private hues = new Map<number, C3>();
  /** Light in the colour of a player; from now on pieces that fly around are his. */
  hue(o: number): C3 {
    const c = this.w.players[o]?.color ?? 5;
    let q = this.hues.get(c);
    if (!q) this.hues.set(c, (q = gleam(COLORS[c].hex)));
    this.shine.team = c + 128;
    return q;
  }

  look(e: Ent): Vis {
    let v = this.vis.get(e.id);
    if (!v) {
      v = { yard: false, heat: 0, tr: 0, lx: e.x, lz: e.y, nx: 0, nz: 0, roll: 0, feet: null, flash: 0, hits: new Array<number>(24).fill(9), hi: 0, sm: Math.random(), tk: 0, du: 0, seen: 0, spin: Math.random() * 6, ph: Math.random() * 6, bob: 0, trail: null };
      this.vis.set(e.id, v);
    }
    return v;
  }

  /** Detail level for something of radius r: by the size of its parts in real pixels. */
  private detail(r: number): number { const s = this.cam.scale * this.r.scale; return s > 78 ? 0 : s * (0.6 + r * 0.55) > 21 ? 1 : 2; }

  sees(e: Ent, team: number): boolean {
    return this.open || (e.seen & (1 << team)) !== 0 || (e.def.b && (e.known & (1 << team)) !== 0);
  }
  lit(team: number, x: number, z: number): boolean {
    if (this.open) return true;
    const w = this.w.map.w, X = Math.floor(x), Z = Math.floor(z);
    return X < 0 || Z < 0 || X >= w || Z >= this.w.map.h || this.w.fog.vis[team][Z * w + X] > 0;
  }

  /* ───────────── Matrices ───────────── */

  private root(o: Float32Array, x: number, h: number, z: number, yaw: number, nx: number, nz: number, roll: number): void {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    let ux = nx, uy = 1, uz = nz;
    let l = 1 / Math.hypot(ux, uy, uz);
    ux *= l; uy *= l; uz *= l;
    const d = c * ux + s * uz;
    let fx = c - ux * d, fy = -uy * d, fz = s - uz * d;
    l = 1 / Math.hypot(fx, fy, fz);
    fx *= l; fy *= l; fz *= l;
    let rx = fy * uz - fz * uy, ry = fz * ux - fx * uz, rz = fx * uy - fy * ux;
    if (roll) {
      const a = Math.cos(roll), b = Math.sin(roll), x1 = ux * a + rx * b, y1 = uy * a + ry * b, z1 = uz * a + rz * b;
      rx = rx * a - ux * b; ry = ry * a - uy * b; rz = rz * a - uz * b;
      ux = x1; uy = y1; uz = z1;
    }
    o[0] = fx; o[1] = ux; o[2] = rx; o[3] = x;
    o[4] = fy; o[5] = uy; o[6] = ry; o[7] = h;
    o[8] = fz; o[9] = uz; o[10] = rz; o[11] = z;
  }
  /** Child at a pivot, turned about axis 0=x (roll), 1=y (yaw), 2=z (pitch). */
  private child(o: Float32Array, m: Float32Array, x: number, y: number, z: number, axis: number, a: number): void {
    const c = Math.cos(a), s = Math.sin(a);
    for (let r = 0; r < 12; r += 4) {
      const p = m[r], q = m[r + 1], t = m[r + 2];
      o[r + 3] = p * x + q * y + t * z + m[r + 3];
      if (axis === 1) { o[r] = p * c + t * s; o[r + 1] = q; o[r + 2] = t * c - p * s; }
      else if (axis === 0) { o[r] = p; o[r + 1] = q * c + t * s; o[r + 2] = t * c - q * s; }
      else { o[r] = p * c + q * s; o[r + 1] = q * c - p * s; o[r + 2] = t; }
    }
  }
  private put(mesh: number, m: Float32Array, team: number, heat: number, ghost: number, flash: number, dmg: number, seed: number, scroll: number, cut: number, s = 1, sy = s): void {
    const d = this.r.inst(mesh, ghost > 0 || cut < 1000), o = this.r.at;
    d[o] = m[0] * s; d[o + 1] = m[1] * sy; d[o + 2] = m[2] * s; d[o + 3] = m[3];
    d[o + 4] = m[4] * s; d[o + 5] = m[5] * sy; d[o + 6] = m[6] * s; d[o + 7] = m[7];
    d[o + 8] = m[8] * s; d[o + 9] = m[9] * sy; d[o + 10] = m[10] * s; d[o + 11] = m[11];
    d[o + 12] = team; d[o + 13] = heat; d[o + 14] = ghost; d[o + 15] = flash;
    d[o + 16] = dmg; d[o + 17] = seed; d[o + 18] = scroll; d[o + 19] = cut;
  }

  /* ───────────── One machine ───────────── */

  private drawEnt(e: Ent, a: number, dt: number, v: Vis): void {
    const d = e.def, M = model(d.key), ids = this.ids(d.key), p = this.w.players[e.owner], race = d.race, team = p.color + (e.ebb > 0 && e.mom >= 0 ? 3 : race) * 64, r = this.r, fx = this.fx;
    const x = e.px + (e.x - e.px) * a, z = e.py + (e.y - e.py) * a;
    let h = e.pz + (e.z - e.pz) * a;
    let dd = e.dir - e.pdir;
    if (dd > Math.PI) dd -= Math.PI * 2; else if (dd < -Math.PI) dd += Math.PI * 2;
    const yaw = e.pdir + dd * a, px = this.cam.scale * d.r, lod = this.detail(d.r), close = this.cam.dist < 60;
    const air = d.nav === Nav.Air && !d.b, spd = Math.hypot(e.vx, e.vy);
    let nx = 0, nz = 0, roll = 0;
    const mx = x - v.lx, mz = z - v.lz, moved = Math.hypot(mx, mz);
    if (moved < 3) v.tr += moved * (mx * Math.cos(yaw) + mz * Math.sin(yaw) >= 0 ? 1 : -1);
    v.lx = x; v.lz = z;
    if (d.b && !v.yard && race === 3) { v.yard = true; if (!d.wall) r.splat(x, z, d.w * 0.78, v.ph, 0.3, 0, 0); }
    if (d.b && !v.yard && race !== 1 && race !== 2) { v.yard = true; const g = d.wall ? 0.1 : d.site === Site.Any ? 0.8 : 0.45; if (h > LIQ_Y + 0.2) r.yard(x, z, d.w / 2 + g, d.h / 2 + g); }
    if (moved > 0.001 && !d.b && !air && d.nav !== Nav.Naval && this.soft.size) this.crush(x, z, d.r);
    const on = e.build >= 1 && e.emp <= 0;
    v.heat = Math.max(0, v.heat - dt * (d.hero ? 0.9 : race === 2 ? 0.75 : 0.24));
    v.flash = Math.max(0, v.flash - dt * 6);
    if (e.gd > 0 && this.w.tick - e.hit < 3) v.flash = Math.max(v.flash, d.b || d.giant ? 0.4 : 0.8);

    if (!d.b && !air && d.nav !== Nav.Legs && d.nav !== Nav.Hover && d.nav !== Nav.Naval) {
      const q = d.r * 0.8, nav = this.w.nav, gx = (nav.height(x - q, z) - nav.height(x + q, z)) / (2 * q), gz = (nav.height(x, z - q) - nav.height(x, z + q)) / (2 * q), k = Math.min(1, dt * 9);
      v.nx += (gx - v.nx) * k; v.nz += (gz - v.nz) * k;
      nx = v.nx; nz = v.nz;
    } else if (air) {
      const k = Math.min(1, dt * 5);
      if (d.plane) { v.roll += (Math.max(-0.85, Math.min(0.85, dd * TPS * 0.42)) - v.roll) * k; roll = v.roll; }
      else {
        v.nx += (e.vx * 0.035 - v.nx) * k; v.nz += (e.vy * 0.035 - v.nz) * k;
        nx = v.nx; nz = v.nz;
        h += Math.sin(this.time * 1.7 + v.ph) * (d.giant ? 0.1 : 0.05);
      }
    } else if (d.nav === Nav.Naval || (d.nav === Nav.Hover && !d.giant)) {
      nx = Math.sin(this.time * 1.1 + v.ph) * 0.02; nz = Math.cos(this.time * 0.9 + v.ph) * 0.025;
      h += Math.sin(this.time * 1.4 + v.ph) * 0.025 + (d.nav === Nav.Hover ? 0.05 : 0);
      // Submarines come up only to fire.
      if (d.stealth) { const up = e.wp[0] && this.w.tick - e.wp[0].last < 45 ? -0.06 : -0.3; v.bob += (up - v.bob) * Math.min(1, dt * 2.5); h += v.bob; }
    }
    // Diggers show only their backs and a heap of earth until they bite; others dig in where they stand.
    if (!d.b && !air && (d.nav === Nav.Drill || p.m.hide) && !d.giant) {
      const deep = this.w.tick - e.hit > 40 && !(e.wp[0] && this.w.tick - e.wp[0].last < 45) && e.exit <= 0 && (d.nav === Nav.Drill ? d.stealth > 0 : spd < 0.05 && this.w.tick - e.born > 100);
      v.bob += ((deep ? -d.tall * 0.55 : 0) - v.bob) * Math.min(1, dt * 3);
      h += v.bob;
      if (deep && close && spd > 0.3 && Math.random() < dt * 9) { fx.dust(x - Math.cos(yaw) * d.r * 0.4, z - Math.sin(yaw) * d.r * 0.4, 0.34, 1); if (Math.random() < 0.3) fx.chunk(x, h + 0.4, z, 0.3, 0); }
    }
    // Commanders grow with every level, and lean into whatever they do.
    const grow = d.hero ? 1 + 0.065 * (p.lvl - 1) : 1;
    v.k = grow;
    if (d.hero && e.fly <= 0) { const q = (this.w.tick + a - e.act) / TPS; if (q >= 0 && q < 0.6) { const g = Math.sin((q / 0.6) * Math.PI) * 0.34; nx += Math.cos(yaw) * g; nz += Math.sin(yaw) * g; h -= g * 0.3; } }
    if (M.legs.length) {
      this.walk(e, M, v, x, z, h, yaw, spd, dt);
      h += v.bob;
    }
    // The owner sees where the mines lie.
    if (d.speed === 0 && !d.b && e.team === this.my && this.cam.dist < 70) r.disc(x, z, 0.62, 0, 0.9, 0.5, 0.2, 0.42, 0.1, 0.05);
    if (e.cold > 0 && e.rust <= 0 && close && Math.random() < dt * 5) r.emit(0, x + (Math.random() - 0.5) * d.r, h + d.tall * 0.5, z + (Math.random() - 0.5) * d.r, 0, 0.25, 0, 1.1, d.r * 0.3, d.r * 0.9, 0.62, 0.74, 0.86, 1, 0, 0.35);
    if (d.boom && d.giant && spd > 0.1 && !M.legs.length) h += Math.sin(v.tr * 9) * 0.015;

    const A = this.mats, R = A[0];
    this.root(R, x, h, z, yaw, nx, nz, roll);
    // Living buildings swell from a seed to their full size.
    if (d.b && race === 1 && e.build < 1) { const g = (0.2 + 0.8 * Math.sqrt(e.build)) * (1 + 0.035 * Math.sin(this.time * 5 + v.ph)); for (let i = 0; i < 12; i++) if (i % 4 !== 3) R[i] *= g; }
    // What came on a truck folds out of a heap of sheets, and folds up again before it moves on.
    if (race === 3 && (e.build < 1 || e.fold > 0) && !d.wall) {
      const f = e.fold > 0 ? Math.max(0, 1 - e.fold / (FOLD * TPS)) : e.build, q = 1 - (1 - f) * (1 - f), sh = 1 + 0.025 * Math.sin(this.time * 31 + v.ph);
      stretch(R, (0.42 + 0.58 * Math.min(1, q * 1.5)) * sh, (0.1 + 0.9 * q) * (2 - sh));
    } else if (e.fat > 0) stretch(R, 1 + e.fat * 0.4, 1 + e.fat * 0.5);
    else if (grow > 1) stretch(R, grow, grow);
    // The raised have little strength from the start: that is no reason to be black.
    const dmg = e.hp < e.hpm * 0.72 && e.build >= 1 ? (1 - e.hp / (e.hpm * 0.72)) * (e.ebb > 0 ? 0.35 : 1) : 0;
    const cut = e.build < 1 && race !== 1 && (race !== 3 || d.wall) ? h + 0.05 + (d.tall * 1.12) * e.build : 1000, seed = (e.id * 0.618) % 1;
    let heat = v.heat;
    if (e.morph >= 0 || ((race === 1 || race === 3) && e.build < 1)) heat = Math.max(heat, 0.16 + 0.1 * Math.sin(this.time * 5));
    const flash = e.emp > 0 || e.dark || (d.power < 0 && p.eff < 0.4 && d.b) ? -1 : e.rust > 0 && e.gd <= 0 ? -3 : e.cold > 0 ? -2 : v.flash;
    const work = on && (!WORKS.has(d.key) || e.q.length > 0 || (d.key === 'kancelar' && p.devW >= 0));
    v.spin += dt * (on ? (work ? 1 : 0.12) * (d.power < 0 ? p.eff : 1) : 0);

    for (let i = 0; i < M.parts.length; i++) {
      const q = M.parts[i], o = i === 0 && q.k === PK.Body ? R : A[i], pm = q.parent >= 0 ? A[q.parent] : R;
      if (i === 0) { this.put(ids[0] + lod, R, team, heat, 0, flash, dmg, seed, v.tr, cut); continue; }
      switch (q.k) {
        case PK.Body: this.put(ids[i] + lod, R, team, heat, 0, flash, dmg, seed, v.tr, cut); continue;
        case PK.Turret: {
          let s = e.wp[q.w];
          if (q.alt >= 0 && !s.tgt && e.wp[q.alt].tgt) s = e.wp[q.alt];
          let t = s ? s.dir - s.pdir : 0;
          if (t > Math.PI) t -= Math.PI * 2; else if (t < -Math.PI) t += Math.PI * 2;
          this.child(o, R, q.x, q.y, q.z, 1, s ? s.pdir + t * a - yaw : 0);
          break;
        }
        case PK.Barrel: {
          const s = e.wp[q.w], t = s ? (this.w.tick + a - s.last) / TPS : 9, k = t >= 0 && t < 0.5 ? (1 - t / 0.5) * (1 - t / 0.5) : 0;
          this.child(o, pm, q.x - q.s * k, q.y, q.z, 1, 0);
          break;
        }
        case PK.SpinY: if (px < 7) continue; this.child(o, pm, q.x, q.y, q.z, 1, v.spin * q.s); break;
        case PK.SpinX: if (px < 7) continue; this.child(o, pm, q.x, q.y, q.z, 0, v.spin * q.s); break;
        case PK.SpinZ: if (px < 7) continue; this.child(o, pm, q.x, q.y, q.z, 2, v.spin * q.s); break;
        case PK.Tilt: this.child(o, pm, q.x + (d.key === 'kolosarna' ? Math.sin(v.spin * 0.5) * 1.7 : 0), q.y, q.z + (d.key === 'kolosarna' ? 0 : Math.sin(v.spin * 0.8) * q.s), 1, 0); break;
        case PK.Pump: this.child(o, R, q.x, q.y + (q.s < 0 ? (1 - e.charge) * q.s : Math.sin(v.spin * 2.4) * q.s), q.z, 1, 0); break;
        case PK.Claw: { const s = e.wp[0], t = (this.w.tick + a - Math.max(s.last, d.hero ? e.act : -999)) / TPS, k = t < 0.4 ? Math.sin((t / 0.4) * Math.PI) : 0; this.child(o, R, q.x + k * 0.5, q.y, q.z, 1, Math.sin(this.time * 0.9 + q.s) * 0.12 - q.s * k * 0.5); break; }
        case PK.Leg1: case PK.Leg2: this.legPart(o, R, M, v, q.s, q.k === PK.Leg1); break;
        case PK.Gait: { if (px < 6) continue; const L = d.r * 1.05, w = (v.tr * Math.PI) / L; this.child(o, R, Math.sin(w) * L * 0.24 * q.s, Math.max(0, Math.cos(w) * q.s) * d.r * 0.13, 0, 1, 0); break; }
        case PK.Flap: this.child(o, pm, q.x, q.y, q.z, 0, on ? -q.s * Math.sin(this.time * q.alt + v.ph) - q.s * 0.25 : 0); break;
        case PK.Pulse: { const k = 1 + q.s * Math.sin(this.time * 2.3 + v.ph + i * 1.7) * (on ? 1 : 0.2); this.child(o, pm, q.x, q.y, q.z, 1, 0); this.put(ids[i] + lod, o, team, heat, 0, flash, dmg, seed, v.tr, cut, k, k); continue; }
        case PK.Whip: { const s = e.wp[q.w], t = s ? (this.w.tick + a - Math.max(s.last, d.hero ? e.act : -999)) / TPS : 9, k = t >= 0 && t < 0.7 ? (t < 0.08 ? t / 0.08 : 1 - (t - 0.08) / 0.62) : 0; this.child(o, pm, q.x, q.y, q.z, 2, -q.s * k + Math.sin(this.time * 1.2 + v.ph) * 0.045); break; }
        case PK.Bob: this.child(o, pm, q.x, q.y + (on && !e.dark ? Math.sin(this.time * q.alt + v.ph + i * 1.3) * q.s : -q.s * 1.6), q.z, 1, on ? Math.sin(this.time * q.alt * 0.6 + v.ph + i) * 0.09 : 0); break;
        case PK.Grow: { const k = q.s + (1 - q.s) * this.w.ripe(e); this.child(o, pm, q.x, q.y, q.z, 1, 0); this.put(ids[i] + lod, o, team, heat, 0, flash, dmg, seed, v.tr, cut, k, k); continue; }
        case PK.Seg: this.link(o, v, x, h, z, yaw, q.s, i); break;
        case PK.Bell: { const R0 = d.raise, t = R0 ? e.bt / TPS : 9, g = R0 && t < Math.min(6, R0.every * 0.9) ? Math.exp(-t * 0.42) : 0; this.child(o, pm, q.x, q.y, q.z, 2, Math.sin(this.time * 4.6) * (0.03 + q.s * g)); break; }
      }
      this.put(ids[i] + lod, o, team, heat, 0, flash, dmg, seed, v.tr, cut);
    }

    if (e.load >= 0 && px > 5) this.cargo(R, DEFS[e.load], team, lod, seed);
    if (d.hero) this.feats.stay(e, x, h, z, dt, e.team === this.my, this.picked === e.id && !this.aims);
    if (close && (e.firm > this.w.tick || e.brisk > this.w.tick || e.fierce > this.w.tick || e.leech > this.w.tick)) this.feats.buff(e, x, h, z, dt);

    /* Life around it */
    if (!close && !d.giant) return;
    if (!d.b && !air && e.exit <= 0 && spd > 0.4) {
      v.tk += moved; v.du += dt;
      if (d.nav === Nav.Ground && race !== 1 && race !== 2 && v.tk > d.r * 1.3) { v.tk = 0; r.splat(x, z, d.r * 2.05, yaw, 0, 0, 0.11); }
      if (v.du > 0.16 && fx.near(x, z)) {
        v.du = 0;
        const bx = x - Math.cos(yaw) * d.r, bz = z - Math.sin(yaw) * d.r, wet = this.w.nav.height(x, z) < LIQ_Y;
        if (wet && !this.w.slag) { for (const s of [1, -1]) r.emit(5, bx - Math.sin(yaw) * d.r * 0.4 * s, LIQ_Y + 0.05, bz + Math.cos(yaw) * d.r * 0.4 * s, -Math.sin(yaw) * s * 0.3, 0.05, Math.cos(yaw) * s * 0.3, 1.3, d.r * 0.25, d.r * 0.8, 0.55, 0.6, 0.62, 1.5, 0, 0); }
        else if (d.nav === Nav.Ground && this.cam.dist < 45) { const c = fx.dustC; r.emit(5, bx, h + 0.12, bz, -e.vx * 0.12, 0.25, -e.vy * 0.12, 0.9, d.r * 0.3, d.r * 1.0, c[0], c[1], c[2], 1.4, 0, 0.4); }
      }
    }
    v.sm += dt;
    if (v.sm > 0.13 && fx.near(x, z)) {
      v.sm = 0;
      const S = SMOKE[d.key], c = fx.smokeC, cs = Math.cos(yaw), sn = Math.sin(yaw);
      if (S && work && this.cam.dist < 80) for (const q of S) if (Math.random() < (d.b ? 0.55 : 0.35 + spd * 0.2)) { const X = x + q[0] * cs - q[2] * sn, Z = z + q[0] * sn + q[2] * cs; if (race === 3) { this.rust.puff(X, h + q[1], Z, q[3]); continue; } const k = 0.7 + Math.random() * 0.5; r.emit(0, X, h + q[1], Z, 0.1, 0.75 + Math.random() * 0.4, 0, 2.2 + Math.random() * 1.6, q[3] * 0.36, q[3] * 1.6, c[0] * k * 1.7, c[1] * k * 1.7, c[2] * k * 1.7, 0.25, -0.02, 1); }
      const T = STEAM[d.key];
      if (T && on && Math.random() < 0.7) r.emit(5, x + T[0] * cs - T[2] * sn, h + T[1], z + T[0] * sn + T[2] * cs, 0.1, 1.1, 0, 2.2, T[3] * 0.4, T[3] * 1.9, 0.62, 0.62, 0.64, 0.3, 0, 1);
      if (race === 2) {
        const c = this.hue(e.owner), g = d.b ? d.w * 0.36 : d.r * 0.55;
        if (dmg > 0.2) this.shine.leak(x, h + d.tall * (0.3 + Math.random() * 0.4), z, g, c, dmg);
        if (e.build < 1) this.shine.glints(x, cut, z, 3, g, c, 1.6, 0.3);
        else if (d.reach && !d.hq && on && Math.random() < 0.3) this.shine.glints(x, h + d.tall * 0.7, z, 1, 0.3, c, 0.8, 0.2);
      } else if (race === 3) { if (dmg > 0.2) this.rust.leak(x, h + d.tall * (0.3 + Math.random() * 0.4), z, d.b ? d.w * 0.3 : d.r * 0.45, dmg); if ((e.build < 1 || e.fold > 0) && !d.wall && Math.random() < 0.4) this.rust.clatter(x, h, z, d.w * 0.6); }
      else if (dmg > 0.25 && race === 1) { if (Math.random() < 0.3 + dmg * 0.5) this.alive.bleed(x, h + d.tall * 0.55, z, d.b ? d.w * 0.3 : d.r * 0.4); }
      else if (dmg > 0.25) {
        const w2 = d.b ? d.w * 0.3 : d.r * 0.4, k = 0.5 + Math.random() * 0.5;
        if (Math.random() < 0.35 + dmg * 0.5) r.emit(0, x + (Math.random() - 0.5) * w2 * 2, h + d.tall * 0.6, z + (Math.random() - 0.5) * w2 * 2, 0, 0.9, 0, 1.6 + dmg, w2 * 0.5, w2 * 1.6, 0.05 * k, 0.045 * k, 0.042 * k, 0.4, 0, 1);
        if (dmg > 0.55) for (let i = 0; i < (d.b ? 3 : 1); i++) r.emit(1, x + (Math.random() - 0.5) * w2 * 2.4, h + d.tall * (0.4 + Math.random() * 0.3), z + (Math.random() - 0.5) * w2 * 2.4, 0, 1.0, 0, 0.5 + Math.random() * 0.3, w2 * 0.35, w2 * 0.9, 1, 1, 1, 0.5, -0.4);
      }
      if (e.build < 1 && race === 1) { if (Math.random() < 0.35) this.alive.bleed(x, h + d.tall * e.build * 0.8, z, d.w * 0.35 * e.build + 0.1); }
      else if (e.build < 1 && race !== 2 && race !== 3 && Math.random() < 0.6) { const g = d.w * 0.42; fx.sparks(x + (Math.random() - 0.5) * g * 2, cut, z + (Math.random() - 0.5) * g * 2, 3, 1.4, [3, 1.4, 0.4]); }
      if (e.rust > 0 && e.gd <= 0) this.rust.itch(x, h + d.tall * (0.3 + Math.random() * 0.5), z, d.b ? d.w * 0.35 : d.r * 0.6);
      if (e.ebb > 0 && Math.random() < 0.35) this.rust.motes(x, h + d.tall * 0.3, z, 1, d.r * 0.5, 1.2);
      if (e.emp > 0) { const g = d.b ? d.w * 0.4 : d.r * 0.7; for (let i = 0; i < 2; i++) fx.sparks(x + (Math.random() - 0.5) * g * 2, h + d.tall * Math.random(), z + (Math.random() - 0.5) * g * 2, 2, 1.6, [0.7, 1.6, 3.2]); }
      if (d.key === 'perun' && Math.random() < 0.25) { const q = Math.random() * 6.28; fx.bolt([x + Math.cos(q) * 0.8, h - 1.4, z + Math.sin(q) * 0.8, x + Math.cos(q) * 2.6, h - 2.4 - Math.random(), z + Math.sin(q) * 2.6], 0.05, 0.12); }
      if ((d.key === 'bleskojem' && on && Math.random() < 0.1) || (d.key === 'pavouk' && Math.random() < 0.06)) { const q = Math.random() * 6.28, g = d.b ? 0.7 : 0.5, y0 = h + (d.b ? 2.4 : 1.3); fx.bolt([x, y0, z, x + Math.cos(q) * g, y0 - 0.5 + Math.random() * 0.5, z + Math.sin(q) * g], 0.03, 0.1); }
    }
    // Hot machines glow on the ground around them.
    if (heat > 0.35 || (d.giant && d.eats)) { const g = team >= 192; r.disc(x, z, d.b ? d.w * 0.9 : d.r * 2.2, 1, g ? 0.12 : 1.3, g ? 0.75 : 0.4, g ? 0.28 : 0.08, d.eats ? 0.55 : Math.min(1, heat), 0, 0.05); }
  }

  /** What a truck carries: the building in small, tied down on the bed. */
  private cargo(R: Float32Array, d: Def, team: number, lod: number, seed: number): void {
    const M = model(d.key), ids = this.ids(d.key), A = this.mats, s = 1.12 / (d.wall ? 1.5 : d.w), B = A[43];
    this.child(B, R, -0.26, 0.62, 0, 1, 0);
    for (let i = 0; i < M.parts.length; i++) {
      const q = M.parts[i];
      if (q.k === PK.Body) { this.put(ids[i] + Math.max(1, lod), B, team, 0, 0, 0, 0, seed, 0, 1000, s); continue; }
      const o = A[i], p = q.parent >= 0 && M.parts[q.parent].k !== PK.Body ? A[q.parent] : B;
      this.child(o, p, q.x * s, q.y * s, q.z * s, 1, 0);
      this.put(ids[i] + Math.max(1, lod), o, team, 0, 0, 0, 0, seed, 0, 1000, s);
    }
  }

  /** Matrix of a link that crawls where the head has been, `far` cells behind it. */
  private link(o: Float32Array, v: Vis, x: number, h: number, z: number, yaw: number, far: number, i: number): void {
    const T = (v.trail ??= [x - Math.cos(yaw) * 9, h, z - Math.sin(yaw) * 9]), n = T.length;
    if (Math.hypot(x - T[n - 3], z - T[n - 1]) > 0.16) { T.push(x, h, z); if (T.length > 330) T.splice(0, 90); }
    let px = x, ph = h, pz = z, left = far, k = T.length - 3, a = yaw, sl = 0;
    for (; k >= 0; k -= 3) {
      const dx = T[k] - px, dz = T[k + 2] - pz, l = Math.hypot(dx, dz);
      if (l > 0.001) { a = Math.atan2(-dz, -dx); sl = (ph - T[k + 1]) / l; }
      if (l >= left) { const f = left / l; px += dx * f; pz += dz * f; ph += (T[k + 1] - ph) * f; left = 0; break; }
      left -= l; px = T[k]; ph = T[k + 1]; pz = T[k + 2];
    }
    if (left > 0) { px -= Math.cos(a) * left; pz -= Math.sin(a) * left; }
    const w = Math.sin(v.tr * 3.1 - i * 1.15) * 0.16, s = Math.max(-1.4, Math.min(1.4, sl));
    this.root(o, px, ph, pz, a + w, -Math.cos(a) * s, -Math.sin(a) * s, 0);
  }

  /* ───────────── Walking ───────────── */

  private walk(e: Ent, M: Model, v: Vis, x: number, z: number, h: number, yaw: number, spd: number, dt: number): void {
    const K = v.k ?? 1, c = Math.cos(yaw) * K, s = Math.sin(yaw) * K, nav = this.w.nav, big = e.def.giant;
    const hov = e.def.nav === Nav.Hover, gy = (X: number, Z: number): number => { const g = nav.height(X, Z); return hov ? Math.max(g, LIQ_Y - 0.5) : g; };
    if (!v.feet) v.feet = M.legs.map(l => { const X = x + l.fx * c - l.fz * s, Z = z + l.fx * s + l.fz * c, Y = gy(X, Z); return { x: X, y: Y, z: Z, sx: X, sy: Y, sz: Z, tx: X, ty: Y, tz: Z, t: 1, T: 1 }; });
    const F = v.feet, stride = K * (M.legs[0].l1 + M.legs[0].l2) * (M.legs.length === 2 ? 0.5 : 0.36);
    const busy = [false, false];
    F.forEach((f, i) => { if (f.t < 1) busy[M.legs[i].ph] = true; });
    let low = 0, lift = 0;
    M.legs.forEach((l, i) => {
      const f = F[i], rx = x + l.fx * c - l.fz * s, rz = z + l.fx * s + l.fz * c;
      const gone = Math.hypot(f.x - rx, f.z - rz);
      if (gone > stride * 4 || e.fly > 0) { f.x = f.tx = rx; f.z = f.tz = rz; f.y = f.ty = gy(rx, rz); f.t = 1; }
      if (f.t >= 1) {
        const px = rx + e.vx * 0.2, pz = rz + e.vy * 0.2, d = Math.hypot(f.x - px, f.z - pz);
        if ((d > stride || (spd < 0.05 && gone > 0.16 * stride)) && !busy[1 - l.ph]) {
          const lead = spd > 0.05 ? stride * 0.9 : 0, k = spd > 0.05 ? lead / spd : 0;
          f.sx = f.x; f.sy = f.y; f.sz = f.z;
          f.tx = rx + e.vx * k; f.tz = rz + e.vy * k; f.ty = gy(f.tx, f.tz);
          f.t = 0;
          f.T = Math.max(big ? 0.34 : 0.16, Math.min(big ? 0.75 : 0.34, (stride / Math.max(0.6, spd)) * 0.62));
          busy[l.ph] = true;
        }
      } else {
        f.t = Math.min(1, f.t + dt / f.T);
        const q = f.t * f.t * (3 - 2 * f.t);
        f.x = f.sx + (f.tx - f.sx) * q; f.z = f.sz + (f.tz - f.sz) * q;
        f.y = f.sy + (f.ty - f.sy) * q + Math.sin(f.t * Math.PI) * stride * 0.34;
        if (f.t >= 1) {
          if (this.cam.dist < 70 || big) {
            if (big) { this.fx.dust(f.x, f.z, 0.75, 6); this.fx.bump(f.x, f.z, 0.09); this.r.splat(f.x, f.z, 0.75, 0, 0.16, 0, 0); this.steps.push([f.x, f.z, e.def.key === 'vodnik' ? 0.6 : 1]); }
            else if (this.fx.near(f.x, f.z)) this.fx.dust(f.x, f.z, 0.3, 2);
          }
        }
      }
      low += f.y / M.legs.length;
      if (f.t < 1) lift = Math.max(lift, Math.sin(f.t * Math.PI));
    });
    const want = low - h - lift * stride * 0.045 + (M.legs.length === 2 ? lift * 0.03 : 0);
    v.bob += (want - v.bob) * Math.min(1, dt * 10);
  }
  /** Footsteps of giants for the sound engine: x, z, loudness. */
  steps: [number, number, number][] = [];

  extra: Extra[] = [];

  /** Queue a machine standing at rest anywhere in space: portraits and menu scenes. */
  still(key: string, team: number, x: number, h: number, z: number, yaw: number, heat = 0, spin = 0, ghost = 0): void {
    const M = model(key), ids = this.ids(key), A = this.mats, R = A[0], c = Math.cos(yaw), s = Math.sin(yaw);
    team += (KEY[key]?.race ?? 0) * 64;
    this.root(R, x, h, z, yaw, 0, 0, 0);
    const v = M.legs.length ? ({ feet: M.legs.map(l => { const X = x + l.fx * c - l.fz * s, Z = z + l.fx * s + l.fz * c; return { x: X, y: h, z: Z, sx: X, sy: h, sz: Z, tx: X, ty: h, tz: Z, t: 1, T: 1 }; }) } as unknown as Vis) : null;
    M.parts.forEach((q, i) => {
      const o = i === 0 && q.k === PK.Body ? R : A[i], pm = q.parent >= 0 ? A[q.parent] : R;
      if (q.k === PK.Body) { this.put(ids[i], R, team, heat, ghost, 0, 0, 0.3, 0, 1000); return; }
      if (q.k === PK.Leg1 || q.k === PK.Leg2) this.legPart(o, R, M, v!, q.s, q.k === PK.Leg1);
      else if (q.k === PK.SpinY) this.child(o, pm, q.x, q.y, q.z, 1, spin * q.s);
      else if (q.k === PK.SpinX) this.child(o, pm, q.x, q.y, q.z, 0, spin * q.s);
      else if (q.k === PK.SpinZ) this.child(o, pm, q.x, q.y, q.z, 2, spin * q.s);
      else if (q.k === PK.Seg) this.child(o, R, -q.s * 0.98, 0, 0, 1, Math.sin(q.s * 1.4) * 0.2);
      else if (q.k === PK.Flap) this.child(o, pm, q.x, q.y, q.z, 0, -q.s * 0.35);
      else if (q.k === PK.Bob) this.child(o, pm, q.x, q.y + Math.sin(spin * q.alt + i * 1.3) * q.s, q.z, 1, Math.sin(spin * q.alt * 0.6 + i) * 0.09);
      else this.child(o, pm, q.x, q.y, q.z, 1, 0);
      this.put(ids[i], o, team, heat, ghost, 0, 0, 0.3, 0, 1000);
    });
  }

  /** Two-bone reach from hip to foot. */
  private legPart(o: Float32Array, R: Float32Array, M: Model, v: Vis, i: number, upper: boolean): void {
    const l0 = M.legs[i], f = v.feet![i], K = v.k ?? 1, l = K === 1 ? l0 : { ...l0, l1: l0.l1 * K, l2: l0.l2 * K };
    const hx = R[0] * l.hx + R[1] * l.hy + R[2] * l.hz + R[3], hy = R[4] * l.hx + R[5] * l.hy + R[6] * l.hz + R[7], hz = R[8] * l.hx + R[9] * l.hy + R[10] * l.hz + R[11];
    let dx = f.x - hx, dy = f.y + 0.06 - hy, dz = f.z - hz;
    const L = Math.hypot(dx, dy, dz) || 1, d = Math.min(L, (l.l1 + l.l2) * 0.995);
    dx /= L; dy /= L; dz /= L;
    const a = (l.l1 * l.l1 - l.l2 * l.l2 + d * d) / (2 * d), q = Math.sqrt(Math.max(0, l.l1 * l.l1 - a * a));
    // Knees bend up and outwards; two-legged machines bend them forward.
    let bx: number, by: number, bz: number;
    if (M.legs.length === 2) { bx = R[0]; by = R[4] + 0.15; bz = R[8]; }
    else { const s = l.hz > 0 ? 1 : -1; bx = R[2] * s * 0.45 + R[1]; by = 1; bz = R[10] * s * 0.45 + R[9]; }
    const k = bx * dx + by * dy + bz * dz;
    bx -= dx * k; by -= dy * k; bz -= dz * k;
    const bl = Math.hypot(bx, by, bz) || 1;
    bx /= bl; by /= bl; bz /= bl;
    const kx = hx + dx * a + bx * q, ky = hy + dy * a + by * q, kz = hz + dz * a + bz * q;
    const ex = hx + dx * d, ey = hy + dy * d, ez = hz + dz * d;
    let x0 = hx, y0 = hy, z0 = hz, vx = kx - hx, vy = ky - hy, vz = kz - hz;
    if (!upper) { x0 = kx; y0 = ky; z0 = kz; vx = ex - kx; vy = ey - ky; vz = ez - kz; }
    const m = Math.hypot(vx, vy, vz) || 1;
    vx /= m; vy /= m; vz /= m;
    // Up axis of the segment: the bend direction made perpendicular.
    const t = bx * vx + by * vy + bz * vz;
    let ux = bx - vx * t, uy = by - vy * t, uz = bz - vz * t;
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul; uy /= ul; uz /= ul;
    const rx = vy * uz - vz * uy, ry = vz * ux - vx * uz, rz = vx * uy - vy * ux;
    o[0] = vx * K; o[1] = ux * K; o[2] = rx * K; o[3] = x0;
    o[4] = vy * K; o[5] = uy * K; o[6] = ry * K; o[7] = y0;
    o[8] = vz * K; o[9] = uz * K; o[10] = rz * K; o[11] = z0;
  }

  /* ───────────── Events from the simulation ───────────── */

  events(team: number): void {
    const { w, fx, r } = this;
    for (let i = 0; i < w.evN; i++) {
      const e = w.ev[i], x = e.x, z = e.y, h = e.z;
      const seen = this.lit(team, x, z);
      switch (e.k) {
        case EK.Shot: {
          if (!seen || !fx.near(x, z, 3)) break;
          const d = DEFS[e.a].weapons[e.b], dx = e.x2 - x, dz = e.y2 - z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
          const rc = DEFS[e.a].race;
          if (d.skin && this.feats.strike(e, d.skin)) break;
          if (rc === 2 ? this.shine.shot(d, e, this.hue(e.o)) : rc === 3 ? this.rust.shot(d, e) : this.alive.shot(d, e)) break;
          if (d.proj === Proj.Bullet) {
            if (Math.random() < 0.75) fx.tracer(x, h, z, e.x2 + (Math.random() - 0.5) * 0.3, e.z2 + (Math.random() - 0.5) * 0.3, e.y2 + (Math.random() - 0.5) * 0.3, [3.2, 2.0, 0.8]);
            fx.muzzle(x, h, z, ux, uz, 0.24);
            if (this.cam.dist < 55 && Math.random() < 0.5) fx.sparks(e.x2, e.z2, e.y2, 2, 1.8);
          } else if (d.proj === Proj.Flak) {
            fx.tracer(x, h, z, e.x2, e.z2, e.y2, [3, 1.8, 0.7], 0.04);
            fx.muzzle(x, h, z, ux * 0.8, uz * 0.8, 0.34, 0.6);
            const ox = (Math.random() - 0.5) * 1.2, oy = (Math.random() - 0.5) * 0.9, oz = (Math.random() - 0.5) * 1.2, c = 0.06;
            r.emit(2, e.x2 + ox, e.z2 + oy, e.y2 + oz, 0, 0, 0, 0.12, 0.7, 0.5, 3, 1.6, 0.6);
            for (let k = 0; k < 2; k++) r.emit(0, e.x2 + ox, e.z2 + oy, e.y2 + oz, Math.random() - 0.5, 0.2, Math.random() - 0.5, 0.9, 0.22, 0.7, c, c, c, 1, 0, 1);
          } else if (d.proj === Proj.Shell) fx.muzzle(x, h, z, ux, uz, 0.35 + Math.min(0.7, d.dmg / 170));
          else if (d.proj === Proj.Arty) fx.muzzle(x, h, z, ux * 0.75, uz * 0.75, d.dmg > 900 ? 3.4 : 0.6 + d.dmg / 300, 0.55);
          else if (d.proj === Proj.Slag) { fx.muzzle(x, h, z, ux, uz, 2.2, 0.35); fx.sparks(x, h, z, 14, 5, [3, 1, 0.2]); }
          else if (d.proj === Proj.Missile) { fx.muzzle(x, h, z, -ux * 0.4, -uz * 0.4, 0.4); }
          break;
        }
        case EK.Flame: if (seen) { const q = w.byId[e.id]; if (q && q.def.race === 1) this.alive.spray(x, h, z, Math.cos(e.b), Math.sin(e.b), e.a); else if (q && q.def.race === 3) { if (q.def.nav === Nav.Air) this.rust.rain(q.x, h, q.y, q.def.r * 0.9); else this.rust.spray(x, h, z, Math.cos(e.b), Math.sin(e.b), e.a); } else if (q && q.def.weapons.some(u => u.cold)) fx.frost(x, h, z, Math.cos(e.b), Math.sin(e.b), e.a); else fx.flame(x, h, z, Math.cos(e.b), Math.sin(e.b), e.a); } break;
        case EK.Beam: {
          if (!seen) break;
          const bw = DEFS[e.a].weapons[e.b];
          if (bw.ramp) {
            // The longer it burns, the wider and whiter.
            const u = w.byId[e.id], q = u?.wp[e.b]?.heat ?? 0;
            if (DEFS[e.a].race === 2) { this.shine.ray(bw, e, Math.min(1, q), this.hue(e.o)); break; }
            const bug = bw.skin === 'svetlo';
            fx.ray(x, h, z, e.x2, e.z2, e.y2, bug ? [1.3 + q * 1.2, 2.4 + q * 0.5, 0.3 + q * 1.3] : [2.6, 0.7 + q * 1.4, 0.25 + q * 1.9], 0.045 + q * 0.085, 0.13);
            if (bug) { r.emit(2, e.x2, e.z2, e.y2, 0, 0, 0, 0.13, 0.5 + q * 0.7, 0.4 + q * 0.4, 1.5, 2.4, 0.4); if (Math.random() < 0.2 + q * 0.3) fx.sparks(e.x2, e.z2, e.y2, 2 + q * 3, 2, [1.8, 2.4, 0.5]); break; }
            if (Math.random() < 0.35 + q * 0.5) fx.sparks(e.x2, e.z2, e.y2, 2 + q * 4, 2 + q * 2.4, [3, 1.4 + q, 0.5 + q]);
            r.emit(2, e.x2, e.z2, e.y2, 0, 0, 0, 0.13, 0.5 + q * 0.7, 0.4 + q * 0.4, 3, 1.2 + q, 0.4 + q);
            if (Math.random() < 0.12) fx.lamp(e.x2, e.z2 + 0.5, e.y2, 3 + q * 2, [2.6, 0.9, 0.3], 0.7 + q * 0.6, 0.16);
            break;
          }
          fx.ray(x, h, z, e.x2, e.z2, e.y2, [0.55, 1.5, 3.4], 0.13, 0.075);
          r.emit(2, x, h, z, 0, 0, 0, 0.08, 0.7, 0.6, 1, 2.2, 4);
          r.emit(2, e.x2, e.z2 + 0.15, e.y2, 0, 0, 0, 0.12, 1.1, 0.7, 1.6, 2.4, 3.6);
          r.splat(e.x2, e.y2, 0.55, Math.random() * 6, 0.18, 0.5, 0);
          if (Math.random() < 0.5) fx.sparks(e.x2, e.z2, e.y2, 5, 3.6, [2.4, 1.8, 1.2]);
          if (Math.random() < 0.3) fx.lamp(e.x2, e.z2 + 0.6, e.y2, 5, [0.6, 1.4, 3], 1.1, 0.12);
          break;
        }
        case EK.Arc: if (seen && e.pts) { const p: number[] = []; for (let k = 0; k < e.pts.length; k += 3) p.push(e.pts[k], e.pts[k + 2], e.pts[k + 1]); if (DEFS[e.a].weapons[e.b].skin === 'sit') { this.alive.web(p); break; } fx.bolt(p, DEFS[e.a].giant ? 0.17 : 0.09); } break;
        case EK.Rail: {
          if (!seen) break;
          if (DEFS[e.a].race === 2) { this.shine.lance(DEFS[e.a].weapons[e.b], e, this.hue(e.o)); break; }
          if (DEFS[e.a].weapons[e.b].skin === 'bodec') {
            // A long spike flies straight through.
            fx.ray(x, h, z, e.x2, e.z2, e.y2, [2.2, 1.7, 0.9], 0.07, 0.22, 0); fx.ray(x, h, z, e.x2, e.z2, e.y2, [1.1, 2.0, 0.3], 0.03, 0.4);
            r.emit(2, e.x2, e.z2, e.y2, 0, 0, 0, 0.16, 1, 0.5, 2, 1.7, 0.8); fx.sparks(e.x2, e.z2, e.y2, 9, 3.6, [2, 1.5, 0.7]); fx.dust(x, z, 0.5, 3);
            break;
          }
          fx.ray(x, h, z, e.x2, e.z2, e.y2, [0.5, 1.2, 3.2], 0.12, 0.34);
          const dx = e.x2 - x, dz = e.y2 - z, l = Math.hypot(dx, dz) || 1;
          fx.muzzle(x, h, z, dx / l, dz / l, 0.8);
          for (let k = 0; k < l; k += 0.7) r.emit(6, x + (dx * k) / l, h + ((e.z2 - h) * k) / l, z + (dz * k) / l, (Math.random() - 0.5) * 0.5, 0.2, (Math.random() - 0.5) * 0.5, 0.7, 0.035, 0.02, 0.8, 1.6, 3.2, 1, 0, 0);
          fx.boom(e.x2, e.z2, e.y2, 0.55, true, 0.4);
          break;
        }
        case EK.Boom: {
          if (!seen && e.a < 4) break;
          const bw = e.id ? DEFS[e.id]?.weapons[e.x2] : undefined;
          if (bw?.emp) { fx.pulse(x, h, z, e.a); break; }
          if (bw?.skin && DEFS[e.id].race === 2) { if (this.shine.hit(bw, x, h, z, e.a, e.y2 !== 0, this.hue(e.o))) break; }
          else if (bw?.skin && (DEFS[e.id].race === 3 ? this.rust.hit(bw, x, h, z, e.a, e.y2 !== 0) : this.alive.hit(bw, x, h, z, e.a, e.y2 !== 0))) break;
          const s = e.b === 1 ? e.a * 0.62 : e.a > 0 ? 0.35 + e.a * 0.42 : 0.38, fire = e.b === 2;
          fx.boom(x, h, z, fire ? 1.7 : s, e.y2 === 0, fire ? 1 : 0.5);
          if (fire) { r.splat(x, z, 2.8, Math.random() * 6, 0.8, 1, 0); fx.sparks(x, h + 0.3, z, 26, 7, [3.2, 1.1, 0.2]); }
          break;
        }
        case EK.Death: {
          const d = DEFS[e.a];
          this.vis.delete(e.id);
          if (!seen && !d.giant) break;
          if (e.x2) { fx.dust(x, z, Math.max(0.6, d.r), 6); break; }
          const R = d.b ? Math.min(d.w, d.h) * 0.5 : d.r;
          if (d.race === 2) { this.shine.shatter(x, h, z, d.wall ? 0.4 : Math.max(0.3, R), d.giant || d.w >= 4, d.b || d.nav !== Nav.Air, this.hue(e.o)); break; }
          if (d.race === 1) { this.alive.goo(x, h, z, d.wall ? 0.4 : Math.max(0.3, R), d.giant || d.w >= 4, d.b || d.nav !== Nav.Air); if (d.giant) fx.at(0.9, () => { this.alive.goo(x, h + 0.6, z, 3, true, true); fx.bump(x, z, 0.9); }); break; }
          if (d.race === 3) {
            this.rust.death(x, h, z, d.wall ? 0.4 : Math.max(0.4, R), d.giant || d.w >= 4, d.b || d.nav !== Nav.Air);
            if (d.giant) fx.at(1.3, () => { fx.boom(x, h + 1, z, 3.4, true, 0.6); fx.bump(x, z, 1); });
            break;
          }
          if (d.wall) { fx.boom(x, h + 0.3, z, 0.6, true, 0.2); for (let k = 0; k < 4; k++) fx.chunk(x, h + 0.4, z, 0.7, 0.2); break; }
          fx.wreck(x, h, z, Math.max(0.45, R), d.giant || d.w >= 4, d.nav === Nav.Air && !d.b);
          if (d.giant) { for (let k = 0; k < 14; k++) fx.at(k * 0.12, () => fx.boom(x + (Math.random() - 0.5) * 4, h + Math.random() * 2.6, z + (Math.random() - 0.5) * 4, 0.9 + Math.random() * 1.4, true, 1)); fx.at(1.5, () => { fx.boom(x, h + 1, z, 4.2, true, 1); fx.bump(x, z, 1.1); fx.white = Math.max(fx.white, 0.3); }); }
          break;
        }
        case EK.Made: {
          const q = w.byId[e.b ? e.b : e.id];
          if (q) { const v = this.look(q); v.heat = 1; if (DEFS[e.a].race === 2 && seen) this.shine.born(q.x, q.z, q.y, q.def.r, e.x2, e.z2, e.y2, this.hue(e.o)); }
          break;
        }
        case EK.Crack: if (seen) { const d = DEFS[e.a]; this.shine.crack(x, h, z, d.b ? d.w * 0.5 : d.r, this.hue(e.o)); } break;
        case EK.Blink: if (seen || this.lit(team, e.x2, e.y2)) { const q = w.byId[e.id], d = DEFS[e.a]; if (q) { const v = this.look(q); v.heat = 0.8; v.lx = q.x; v.lz = q.y; } this.shine.blink(x, h, z, e.x2, e.z2, e.y2, d.r, this.hue(e.o)); if (e.b) this.feats.flash(x, z, 2.9, this.hue(e.o)); } break;
        case EK.Split: if (seen) { const d = DEFS[e.a], c = this.hue(e.o); this.shine.glints(x, h + 0.4, z, 12, d.r, c, 1.2, 1.2); } break;
        case EK.Rise: { const q = w.byId[e.id], d = DEFS[e.a]; if (q) { const v = this.look(q); v.heat = 1; } if (seen) this.rust.rise(x, z, h, d.giant ? 2.6 : Math.max(0.5, d.r * 1.1)); if (d.giant) fx.bump(x, z, 0.8); break; }
        case EK.Toll: if (seen) this.rust.toll(x, h, z, e.a); break;
        case EK.Pack: if (seen) this.rust.clatter(x, h, z, DEFS[e.a].w); if (e.b) this.vis.delete(e.id); break;
        case EK.Crumble: this.vis.delete(e.id); if (seen) { const d = DEFS[e.a]; if (e.b && d.race === 2) { const c = this.hue(e.o); this.shine.glints(x, h + 0.7, z, 16, 0.5, c, 2.4, 0.8); r.emit(2, x, h + 0.8, z, 0, 0, 0, 0.3, 1.6, 0.4, c[0], c[1], c[2]); } else if (e.b && d.race === 1) this.alive.goo(x, h, z, 0.4, false, true); else this.rust.crumble(x, h, z, d.r); } break;
        case EK.Soul: if (seen) this.rust.soul(x, h, z); break;
        case EK.Hook: if (seen || this.lit(team, e.x2, e.y2)) { const q = w.byId[e.id]; this.rust.yank(x, h, z, e.x2, e.z2, e.y2, q ? q.x : e.x2, q ? q.z + 0.9 : e.z2, q ? q.y : e.y2); } break;
        case EK.Doom: fx.bump(x, z, 0.5); break;
        case EK.Still: fx.bump(x, z, 0.4); break;
        case EK.Cloud: fx.bump(x, z, 0.3); break;
        case EK.Hot: { const q = w.byId[e.id]; if (q) this.look(q).heat = 0.9; fx.boom(x, h, z, 1.1, true, 1); fx.dust(x, z, 1.5, 10); break; }
        case EK.Built: case EK.Morph: if (DEFS[e.a].race === 2) {
          const q = w.byId[e.id], c = this.hue(e.o), d = DEFS[e.a];
          if (q) { const v = this.look(q); v.heat = Math.max(v.heat, 0.5); v.flash = 1; }
          if (seen && !d.wall) { this.shine.glints(x, h + d.tall * 0.5, z, 10 + d.w * 6, d.w * 0.5, c, 2.2, 0.5); r.emit(4, x, h + 0.14, z, 0, 0, 0, 0.6, 0.3, d.w * 1.3, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6, 0); fx.lamp(x, h + d.tall, z, 3 + d.w * 2, c, 0.8, 0.5); }
          break;
        } else { const q = w.byId[e.id]; if (q) { const v = this.look(q); v.heat = Math.max(v.heat, e.k === EK.Morph ? 0.75 : 0.4); v.flash = 1; } if (seen && DEFS[e.a].race === 3) this.rust.clatter(x, h, z, DEFS[e.a].w); else if (seen) { fx.dust(x, z, DEFS[e.a].w * 0.4, 8); fx.sparks(x, h + DEFS[e.a].tall * 0.7, z, 16, 3.4, DEFS[e.a].race === 1 ? [1.6, 1.5, 0.3] : [3, 1.6, 0.5]); } break; }
        case EK.Place: if (seen && DEFS[e.a].race === 2) { const c = this.hue(e.o), d = DEFS[e.a]; if (d.wall) { fx.dust(x, z, 0.3, 2); break; } r.emit(4, x, h + 0.14, z, 0, 0, 0, 0.45, d.w * 1.5, 0.2, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6, 0); this.shine.glints(x, h + 0.2, z, 6 + d.w * 3, d.w * 0.4, c, 1.6, 0.3); if (d.key === 'obelisk') fx.ray(x, h, z, x, h + 26, z, [c[0], c[1], c[2]], 0.3, 0.7); fx.dust(x, z, d.w * 0.25, 3); } else if (seen && DEFS[e.a].race === 3) this.rust.clatter(x, h, z, DEFS[e.a].w); else if (seen) fx.dust(x, z, DEFS[e.a].w * 0.35, 7); break;
        case EK.ShieldHit: {
          const q = e.id ? w.byId[e.id] : undefined, v = q ? this.look(q) : null, k = v ? v.hits : this.zoneHits, n = v ? v.hi++ : this.zhi++;
          const o = (n % 6) * 4;
          k[o] = (x - e.x2) / e.b; k[o + 1] = (h - e.z2) / e.b; k[o + 2] = (z - e.y2) / e.b; k[o + 3] = 0;
          const l = Math.hypot(k[o], k[o + 1], k[o + 2]) || 1;
          k[o] /= l; k[o + 1] /= l; k[o + 2] /= l;
          if (seen) { r.emit(2, x, h * 0.8 + e.z2 * 0.2, z, 0, 0, 0, 0.2, 0.8, 1.2, 0.5, 1.3, 2.8); fx.sparks(x, h, z, 4, 2, [0.8, 1.6, 3]); }
          break;
        }
        case EK.ShieldDown: if (seen) { for (let k = 0; k < 40; k++) { const a = Math.random() * 6.28, b = Math.random() * 1.4, c = Math.cos(b) * e.a; r.emit(6, x + Math.cos(a) * c, h + Math.sin(b) * e.a * 0.78, z + Math.sin(a) * c, Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5, 1.1, 0.08, 0.03, 0.7, 1.7, 3.4, 1, 3, 0); } fx.lamp(x, h + 2, z, e.a * 1.4, [0.5, 1.3, 3], 1.5, 0.4); } break;
        case EK.Weld: if (seen && e.a === 3) this.rust.lift(x, h, z, e.x2, e.z2, e.y2); else if (seen && e.a === 2) this.shine.flow(x, h, z, e.x2, e.z2, e.y2, this.hue(e.o)); else if (seen) fx.weld(x, h, z, e.x2, e.z2, e.y2, e.a === 0); break;
        case EK.Salvage: if (seen) { fx.weld(e.x2, e.z2, e.y2, x, h + 0.3, z, false); } break;
        case EK.Crush: if (seen) { fx.sparks(x, h + 0.2, z, 8, 3); fx.dust(x, z, 0.6, 3); } break;
        case EK.Eat: if (seen && e.b) { if (this.cam.dist < 60) { fx.sparks(x + (Math.random() - 0.5) * 0.8, h + 0.3, z + (Math.random() - 0.5) * 0.8, 3, 1.8, [1.8, 1.2, 0.5]); r.emit(6, x, h + 0.3, z, (e.x2 - x) * 1.6, 1.2, (e.y2 - z) * 1.6, 0.6, 0.07, 0.04, 0.5, 0.42, 0.3, 0.6, 2, 0); } break; }
        if (seen) for (let k = 0; k < 5; k++) { const dx = e.x2 - x, dz = e.y2 - z; r.emit(1, x + (Math.random() - 0.5), h + 0.4, z + (Math.random() - 0.5), dx * 1.1, 1.2, dz * 1.1, 0.7, 0.2, 0.45, 1, 1, 1, 0.6, 0); } break;
        case EK.Launch: {
          fx.lamp(x, h + 1.5, z, 14, [2.6, 1.1, 0.3], 3, 3);
          for (let k = 0; k < 60; k++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 5; r.emit(0, x, h + 0.6, z, Math.cos(a) * v, 0.4 + Math.random() * 1.5, Math.sin(a) * v, 2.5 + Math.random() * 2, 0.6, 2.4, 0.35, 0.32, 0.3, 1.3, 0, 1, -99, Math.random() * 1.6); }
          fx.bump(x, z, 0.8);
          break;
        }
        case EK.Nuke: fx.nuke(x, h, z, e.a); break;
        case EK.Intercept: { fx.ray(e.x2, e.z2, e.y2, x, h, z, [3, 2, 1], 0.16, 0.7); fx.boom(x, Math.min(h, 26), z, 3.4, false); fx.boom(x, 13, z, 2.6, false); fx.white = Math.max(fx.white, 0.45); break; }
        case EK.Deform: r.reshape(x, z, e.a * 1.6); if (e.b === 2 && seen) { fx.dust(x, z, 2.4, 9); fx.sparks(x, r.sample(x, z) + 0.6, z, 8, 4); for (let k = 0; k < 3; k++) fx.chunk(x + (Math.random() - 0.5) * 3, r.sample(x, z) + 0.3, z + (Math.random() - 0.5) * 3, 1.3, 0); fx.bump(x, z, 0.12); } for (const p of this.props) if (Math.hypot(p.x - x, p.z - z) < e.a * 1.4) p.h = r.sample(p.x, p.z) - (e.b === 1 ? 9 : 0.1); break;
        case EK.Quake: break;
        case EK.Power: this.feats.cast(e, seen); break;
        case EK.Hero: this.feats.hero(e, seen); break;
        case EK.Aid: this.orbit.call(e, seen); break;
        case EK.Phoenix: this.orbit.phoenix(e); break;
        case EK.Rank: if (seen) { const q = w.byId[e.id]; if (q) for (let k = 0; k < 10; k++) r.emit(6, x + (Math.random() - 0.5), h + 0.3, z + (Math.random() - 0.5), 0, 1.6 + Math.random(), 0, 0.9, 0.05, 0.03, 3, 2.2, 0.7, 0.5, 0, 0); } break;
        case EK.Vein: case EK.Weather: case EK.Drop: case EK.Found: case EK.Lab: this.show.event(e); break;
        default: break;
      }
    }
  }
  private zoneHits: number[] = new Array<number>(24).fill(9);
  private zhi = 0;

  /* ───────────── Whole frame ───────────── */

  frame(a: number, dt: number, V: View): void {
    const { w, r, cam, fx } = this, T = V.team;
    this.time += dt;
    r.time += dt;
    this.steps.length = 0;
    /* What part of the map is on screen */
    const c = cam.corners();
    this.x0 = Math.min(c[0].x, c[3].x) - 3; this.x1 = Math.max(c[1].x, c[2].x) + 3; this.z0 = Math.min(c[0].y, c[1].y) - 5; this.z1 = Math.max(c[2].y, c[3].y) + 5;
    const inside = (x: number, z: number, m: number): boolean => x > this.x0 - m && x < this.x1 + m && z > this.z0 - m && z < this.z1 + m;

    this.fogTick(dt, T);
    fx.update(dt, (x, z) => r.sample(x, z));

    /* Scenery */
    this.slowT -= dt;
    if (this.slowT <= 0) {
      this.slowT = 0.5;
      const o = w.nav.occ, W = w.map.w;
      for (const p of this.props) p.occ = p.r >= 0.9 ? o[Math.floor(p.z - 0.1) * W + Math.floor(p.x - 0.1)] !== 0 : (o[Math.floor(p.z) * W + Math.floor(p.x)] || o[Math.min(W - 1, Math.floor(p.z + 0.5)) * W + Math.min(W - 1, Math.floor(p.x + 0.5))]) !== 0;
      for (const [id] of this.vis) if (!w.byId[id]) this.vis.delete(id);
    }
    const m = this.mats[47], lodP = this.detail(0.7), lodB = this.detail(2.4);
    for (const p of this.props) {
      if (p.occ || !inside(p.x, p.z, p.rad) || p.rad * cam.scale < 2.2) continue;
      let f = 0;
      if (p.flat > 0) { if (p.flat < 1) p.flat = Math.min(1, p.flat + dt * 4.5); f = p.flat * p.flat; }
      this.root(m, p.x, p.h, p.z, p.a, 0, 0, p.tip ? f * 1.42 : 0);
      this.put(p.ids[0] + (p.rad > 2 ? lodB : lodP), m, 11, 0, 0, 0, 0, p.a, 0, 1000, p.s, p.s * p.sh * (p.tip ? 1 : 1 - f * 0.8));
    }
    if (cam.dist < 70) for (let i = 0; i < w.map.vents.length; i++) if (!w.ventUse[i] && Math.random() < dt * 7) { const o = w.map.vents[i]; if (inside(o.x, o.y, 1)) { r.emit(5, o.x + (Math.random() - 0.5) * 0.6, r.sample(o.x, o.y) + 0.1, o.y + (Math.random() - 0.5) * 0.6, 0, 1.5, 0, 2.6, 0.3, 1.5, 0.66, 0.64, 0.62, 0.35, 0, 1); if (Math.random() < 0.3) r.disc(o.x, o.y, 2.6, 1, 1.3, 0.4, 0.07, 0.6); } }

    this.picked = V.sel.size === 1 ? [...V.sel][0] : 0;
    this.aims = !!V.from;
    /* Machines and buildings */
    const icon = Math.min(1, Math.max(0, (11.5 - cam.scale / V.dpr) / 3.5));
    for (const e of w.ents) {
      if (!this.sees(e, T)) continue;
      const v = this.look(e), R = e.def.b ? e.def.w * 0.6 : e.def.r + 1;
      if (!inside(e.x, e.y, R + e.def.tall)) { v.lx = e.x; v.lz = e.y; continue; }
      this.drawEnt(e, a, dt, v);
      if (e.def.shield && e.build >= 1) for (let i = 3; i < 24; i += 4) v.hits[i] += dt * 1.6;
      if (V.overlay) this.badge(e, a, V, icon);
    }

    /* Wrecks */
    for (const q of w.wrecks) {
      if (!inside(q.x, q.y, 3) || !this.lit(T, q.x, q.y)) continue;
      const d = DEFS[q.def], age = (w.tick - q.t) / TPS, left = (q.life - (w.tick - q.t)) / TPS, f = q.metal / q.max, sink = (1 - f) * 0.3 * d.tall + Math.max(0, 1 - left / 6) * d.tall, s = (q.id * 0.37) % 1;
      let heat = Math.max(0, (age < 2.5 ? 1 - age * 0.16 : 0.6) - Math.max(0, age - 2.5) / 16);
      if (d.b) {
        const ids = this.ids(d.race === 1 ? 'slupky' : d.race === 2 ? 'ulomky' : d.race === 3 ? 'plechy' : 'scrap');
        for (let i = 0; i < d.w; i++) { const an = q.id + i * 2.4, rr = d.w * 0.22 * Math.min(1, i); this.root(m, q.x + Math.cos(an) * rr, q.z - sink * 0.5, q.y + Math.sin(an) * rr, an, 0, 0, 0); this.put(ids[0] + lodP, m, 10 + d.race * 64, d.race === 3 ? 0 : heat * 0.8, 0, 0, 0.7, s, 0, 1000, (d.race === 3 ? 1.1 : 0.7) + d.w * 0.28); }
        if (d.race !== 1 && d.race !== 2 && d.race !== 3 && heat > 0 && Math.random() < dt * 5) r.emit(0, q.x + (Math.random() - 0.5) * d.w * 0.6, q.z + 0.5, q.y + (Math.random() - 0.5) * d.w * 0.6, 0, 1.1, 0, 3, 0.4, 1.8, 0.05, 0.045, 0.04, 0.3, 0, 1);
        continue;
      }
      if (d.race === 2) {
        // Splinters around what is left of the setting.
        const k = Math.max(0.5, d.r * 1.35), id = this.ids('ulomky');
        for (let i = 0; i < (d.giant ? 5 : 1); i++) { const an = q.id + i * 2.4, rr = i ? d.r * 0.8 : 0; this.root(m, q.x + Math.cos(an) * rr, q.z - sink * 0.6, q.y + Math.sin(an) * rr, an, 0, 0, 0); this.put(id[0] + this.detail(d.r), m, 10 + 128, 0, 0, -1, 0.3, s, 0, 1000, (d.giant ? 1.5 : k)); }
        continue;
      }
      // Whoever will get up again already has light in him.
      const M = model(d.key), ids = this.ids(d.key), lod = this.detail(d.r), dead = (q.up ? w.players[q.owner].color : 10) + d.race * 64;
      if (d.race === 3) {
        const k = q.up ? 1 - Math.max(0, Math.min(1, (q.up - w.tick) / (TPS * (d.again?.after ?? 4)))) : 0;
        heat = q.up ? 0.2 + 0.5 * k + 0.2 * Math.sin(this.time * (4 + k * 9)) : 0;
        if (q.up) { r.disc(q.x, q.y, d.r * (1.5 + 0.2 * Math.sin(this.time * 5)), 1, 0.14, 0.85, 0.32, 0.4 + k * 0.6, 0, 0.06); r.disc(q.x, q.y, d.r * (2.4 - k * 1.5), 0, 0.3, 1.5, 0.55, 0.35 + k * 0.5, 0.05, 0.08); if (Math.random() < dt * (4 + k * 14)) this.rust.motes(q.x, q.z + 0.2, q.y, 2, d.r * 0.7, 1 + k); }
      }
      this.root(m, q.x, q.z - sink - 0.03 - (M.legs.length ? d.tall * 0.42 : d.race === 1 ? d.tall * 0.14 : 0), q.y, q.dir, Math.sin(q.id) * 0.16, Math.cos(q.id * 1.7) * 0.16, 0);
      for (let i = 0; i < M.parts.length; i++) {
        const p = M.parts[i];
        if (p.k === PK.Body) this.put(ids[i] + lod, m, dead, heat, 0, -1, 1, s, 0, 1000);
        else if (p.k === PK.Turret && (d.giant || i < 2)) { const o = this.mats[46]; this.child(o, m, p.x + (d.giant ? 0 : 0.12), p.y - 0.05, p.z + (d.giant ? 0 : 0.1), 1, Math.sin(q.id * 3) * 2); this.put(ids[i] + lod, o, dead, heat, 0, -1, 1, s, 0, 1000); }
        else if (p.k === PK.Seg || p.k === PK.Pulse) { const o = this.mats[46]; if (p.k === PK.Seg) this.child(o, m, -p.s * 0.9, 0, Math.sin(p.s * 1.7 + q.id) * 0.3, 1, Math.sin(p.s * 1.3 + q.id) * 0.5); else this.child(o, m, p.x, p.y * 0.8, p.z, 1, 0); this.put(ids[i] + lod, o, dead, heat, 0, -1, 1, s, 0, 1000); }
      }
      if (d.race !== 1 && d.race !== 3 && heat > 0.05 && Math.random() < dt * (3 + d.r * 4)) { r.emit(0, q.x + (Math.random() - 0.5) * d.r, q.z + 0.4, q.y + (Math.random() - 0.5) * d.r, 0, 1, 0, 2.6, d.r * 0.3, d.r * 1.2, 0.045, 0.04, 0.037, 0.3, 0, 1); if (heat > 0.4) r.emit(1, q.x + (Math.random() - 0.5) * d.r, q.z + 0.3, q.y + (Math.random() - 0.5) * d.r, 0, 0.9, 0, 0.6, d.r * 0.2, d.r * 0.55, 1, 1, 1, 0.5, -0.3); }
    }

    this.shots(a, dt, T, inside);
    this.zones(a, dt, T, inside);
    this.show.frame(a, dt, T, inside);
    this.orbit.frame(dt, T, inside);

    for (const k of fx.chunks) { this.root(m, k.x, k.y, k.z, k.a, Math.sin(k.b) * 2, Math.cos(k.b) * 2, k.b); this.put(k.mesh, m, k.team, Math.max(0, k.heat * (1 - k.t / 2.2)), 0, 0, 0, k.b, 0, 1000, k.s * Math.min(1, (3.4 - k.t) * 2)); }

    /* Placement preview, aiming circles, rally points */
    r.grid[3] = 0;
    if (V.ghost) for (const g of V.ghost) {
      const M = model(g.def.key), ids = this.ids(g.def.key), x = g.x + g.def.w / 2, z = g.y + g.def.h / 2, wet = g.def.site === 3, h = wet ? LIQ_Y : r.sample(x, z);
      this.root(m, x, h, z, Math.PI / 2, 0, 0, 0);
      M.parts.forEach((p, i) => {
        const o = p.k === PK.Body ? m : this.mats[40];
        if (p.k !== PK.Body) this.child(o, p.parent >= 0 ? this.mats[41] : m, p.x, p.y, p.z, 1, 0);
        if (p.k === PK.Turret) this.mats[41].set(o);
        this.put(ids[i], o, (w.players.find(q => q.team === T)?.color ?? 0) + g.def.race * 64, 0, g.ok ? 1 : 2, 0, 0, 0, 0, 1000);
      });
      const k: [number, number, number] = g.ok ? [0.4, 0.95, 0.65] : [1, 0.22, 0.12];
      r.disc(x, z, g.def.w / 2, 3, k[0], k[1], k[2], 0.8, 0.09);
      const rng = Math.max(0, ...g.def.weapons.map(q => q.range), g.def.shield?.r ?? 0, g.def.heal?.r ?? 0, g.def.reach * (w.players.find(q => q.team === T && q.race === g.def.race)?.m.reach ?? 1));
      if (rng > 1 && V.ghost.length === 1) r.disc(x, z, rng, 2, 0.95, 0.9, 0.78, 0.6, 0.07, 0.12);
      r.grid = [x, z, 13, 1];
    }
    if (V.plans) for (const g of V.plans) if (inside(g.x, g.y, 3)) { r.disc(g.x + g.def.w / 2, g.y + g.def.h / 2, g.def.w / 2, 3, 0.95, 0.85, 0.6, 0.42, 0.06); }
    if (V.marks) for (const q of V.marks) { const k: [number, number, number] = q.k === 1 ? [1.4, 0.3, 0.12] : q.k === 2 ? [1.2, 0.95, 0.4] : [0.55, 1.15, 0.7], f = 1 - q.t, g = Math.max(0.5, cam.dist * 0.022); r.disc(q.x, q.y, g * (0.35 + f * 0.8), 0, k[0], k[1], k[2], f, 0.16, 0.12); r.disc(q.x, q.y, g * 0.18, 1, k[0], k[1], k[2], f * 0.9, 0, 0.12); }
    if (V.beacons) for (const q of V.beacons) { const g = Math.max(2.2, cam.dist * 0.05), hh = r.sample(q.x, q.y); r.disc(q.x, q.y, g, 4, 2.6, 1.3, 0.35, 1, 0.1, 0.14); r.disc(q.x, q.y, g, 4, 2.6, 1.3, 0.35, 1, 0.1, 0.14, 0, 0.5); r.disc(q.x, q.y, g * 0.3, 1, 2.6, 1.2, 0.3, 1, 0, 0.14); r.beam(q.x, hh, q.y, q.x, hh + 7, q.y, 0.35, 0, 2.6, 1.2, 0.3, 0.7); }
    for (const q of this.extra) this.stillExtra(q);
    if (V.aim) { const k: [number, number, number] = V.aim.hostile ? [1.3, 0.3, 0.14] : [0.5, 1, 0.75]; r.disc(V.aim.x, V.aim.y, V.aim.r, 2, k[0], k[1], k[2], 1, 0.1, 0.16); r.disc(V.aim.x, V.aim.y, Math.min(1.1, V.aim.r * 0.3), 0, k[0], k[1], k[2], 0.9, 0.12, 0.16); }
    if (V.from) {
      const q = V.from, A = V.aim;
      r.disc(q.x, q.y, q.r, 2, 0.95, 0.85, 0.55, 0.62, 0.08, 0.13);
      if (A) {
        // From him to where it goes; a ship sails on until it is out of breath.
        const dx = A.x - q.x, dz = A.y - q.y, l = Math.hypot(dx, dz) || 1, L = q.line ? 24.6 : l, k: [number, number, number] = A.hostile ? [1.3, 0.3, 0.14] : [0.5, 1, 0.75];
        for (let t = 0.8; t < L; t += 1.1) { const X = q.x + (dx / l) * t, Z = q.y + (dz / l) * t; if (X > 1 && Z > 1 && X < w.map.w - 1 && Z < w.map.h - 1) r.disc(X, Z, q.line ? 1.6 : 0.2, q.line ? 7 : 1, k[0], k[1], k[2], q.line ? 0.9 : 1.6, 0.1, 0.14, Math.atan2(dz, dx) - Math.PI / 2); }
      }
    }
    for (const q of V.rally) r.disc(q.x, q.y, 0.7, 4, 0.95, 0.9, 0.75, 1, 0.1, 0.1);
    this.air(dt);
  }

  private stillExtra(q: Extra): void {
    if (q.full) { this.still(q.key, q.team, q.x, q.h, q.z, q.a, q.heat, q.spin ?? 0); return; }
    const ids = this.ids(q.key), m = this.mats[43];
    this.root(m, q.x, q.h, q.z, q.a, 0, 0, 0);
    this.put(ids[0], m, q.team, q.heat, 0, 0, 0, 0.37, q.h, 1000, q.s);
  }

  /** Ash, dust or snow drifting past the camera. */
  private air(dt: number): void {
    const k = this.r.look.air, c = this.cam;
    if (k === 2 || c.dist > 62 || this.show.gloom > 0.4) return;
    const n = (k === 3 ? 60 : k === 1 ? 26 : 12) * dt;
    for (let i = 0; i < n || Math.random() < n - i; i++) {
      if (i > n) break;
      const x = c.x + (Math.random() - 0.5) * c.dist * 1.7, z = c.z + (Math.random() - 0.5) * c.dist * 1.3, y = 1 + Math.random() * c.dist * 0.42, s = c.dist * 0.0014;
      if (k === 3) this.r.emit(6, x, y, z, 0.3, -1.1, 0.1, 4, s * 1.2, s * 1.2, 0.9, 0.95, 1, 0, 0, 0.8);
      else if (k === 1) this.r.emit(6, x, y, z, 0.1, -0.4, 0.1, 5, s * 1.1, s * 0.7, Math.random() < 0.25 ? 2.6 : 0.14, Math.random() < 0.1 ? 0.7 : 0.12, 0.11, 0, 0, 0.9);
      else this.r.emit(6, x, y * 0.5, z, 0.6, 0.05, 0.2, 4, s, s * 0.8, 0.7, 0.45, 0.3, 0, 0, 1.4);
    }
  }

  private fogTick(dt: number, T: number): void {
    this.fowT += dt;
    if (this.fowT < 0.045) return;
    const k = Math.min(1, this.fowT * 5.5);
    this.fowT = 0;
    const cur = this.fowCur, out = this.fowOut, vis = this.w.fog.vis[T], exp = this.w.fog.exp[T], n = vis.length, own = this.w.players.filter(p => p.turf), k2 = k * 0.5, turf = this.turf, all = this.open;
    for (let i = 0; i < n; i++) {
      const a = i * 3, o = i * 4;
      if (own.length && (all || vis[i])) { let t = 128; for (const p of own) if (p.turf![i]) t = p.race === 1 ? 255 : 0; turf[i] = t; }
      cur[a] += ((all || vis[i] ? 255 : 0) - cur[a]) * k;
      cur[a + 1] += ((all || exp[i] ? 255 : 0) - cur[a + 1]) * k;
      cur[a + 2] += (turf[i] - cur[a + 2]) * k2;
      out[o] = all ? 255 : cur[a]; out[o + 1] = all ? 255 : cur[a + 1]; out[o + 2] = cur[a + 2]; out[o + 3] = 255;
    }
    this.r.fow(out);
  }

  private shots(a: number, dt: number, T: number, inside: (x: number, z: number, m: number) => boolean): void {
    const { w, r, fx } = this, m = this.mats[45];
    for (const s of w.shots) {
      const x = s.px + (s.x - s.px) * a, z = s.py + (s.y - s.py) * a, h = s.pz + (s.z - s.pz) * a;
      if (s.k !== Proj.Nuke && (!inside(x, z, 4) || !this.lit(T, x, z))) continue;
      let dx = s.x - s.px, dy = s.z - s.pz, dz = s.y - s.py;
      const l = Math.hypot(dx, dy, dz) || 1;
      dx /= l; dy /= l; dz /= l;
      const yaw = Math.atan2(dz, dx), pt = Math.asin(Math.max(-1, Math.min(1, dy)));
      this.root(this.mats[44], x, h, z, yaw, 0, 0, 0);
      this.child(m, this.mats[44], 0, 0, 0, 2, pt);
      const far = this.cam.dist > 60;
      const skin = DEFS[s.def].weapons[s.wi]?.skin;
      if (s.k === Proj.Slag && skin !== 'skala') {
        for (let i = 0; i < 2; i++) r.emit(1, x + (Math.random() - 0.5) * 0.3, h + (Math.random() - 0.5) * 0.3, z + (Math.random() - 0.5) * 0.3, dx * 3, dy * 3, dz * 3, 0.35, 0.75, 0.4, 1, 1, 1, 1, 0);
        r.emit(2, x, h, z, 0, 0, 0, 0.07, 1.6, 1.4, 3, 1, 0.2);
        if (Math.random() < 0.6) r.emit(3, x, h, z, (Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2, 0.8, 0.08, 0.05, 3, 1.1, 0.2, 0.4, 8);
        fx.lamp(x, h, z, 6, [2.6, 0.8, 0.15], 0.9, 0.06);
        continue;
      }
      if (s.k === Proj.Nuke) {
        this.put(this.ids('nuke')[0], m, w.players[s.owner].color, 0, 0, 0, 0, 0, 0, 1000, 1.25);
        for (let i = 0; i < 3; i++) { r.emit(1, x - dx * 1.7, h - dy * 1.7, z - dz * 1.7, -dx * 4 + Math.random() - 0.5, -dy * 4, -dz * 4 + Math.random() - 0.5, 0.35, 0.5, 0.9, 1, 1, 1, 1, 0); r.emit(0, x - dx * 2.2, h - dy * 2.2, z - dz * 2.2, (Math.random() - 0.5) * 0.6, 0.1, (Math.random() - 0.5) * 0.6, 3.2, 0.5, 1.9, 0.5, 0.47, 0.44, 0.6, 0, 1); }
        r.emit(2, x - dx * 1.6, h - dy * 1.6, z - dz * 1.6, 0, 0, 0, 0.08, 2.4, 2, 4, 2, 0.7);
        const left = (s.T - s.t) / TPS;
        if (left < 9 && (this.open || s.team === T || w.fog.exp[T][Math.floor(s.ty) * w.map.w + Math.floor(s.tx)])) { r.disc(s.tx, s.ty, 11, 2, 1.5, 0.25, 0.1, 1, 0.12, 0.2); r.disc(s.tx, s.ty, 11 * Math.max(0.05, left / 9), 0, 1.5, 0.25, 0.1, 0.8, 0.12, 0.2); }
        continue;
      }
      if (DEFS[s.def].race === 2) {
        const c = this.hue(s.owner), tm = this.shine.team;
        if (skin === 'skala' || skin === 'granat' || skin === 'tma') {
          const id = this.ids(skin === 'skala' ? 'balvanek' : skin === 'tma' ? 'temno' : 'krupej'), k = skin === 'skala' ? 1.5 : skin === 'tma' ? 1.5 : 0.9 + Math.min(0.7, s.dmg / 300);
          this.root(m, x, h, z, this.time * 5 + s.id, Math.sin(this.time * 7 + s.id) * 1.2, Math.cos(this.time * 6) * 1.2, 0);
          this.put(id[0], m, tm, 0, 0, 0, 0, 0, 0, 1000, k);
          if (skin === 'tma') { r.emit(0, x, h, z, 0, 0, 0, 0.7, 0.3, 0.9, 0.025, 0.015, 0.05, 0.5, 0, 0.2); r.emit(2, x, h, z, 0, 0, 0, 0.06, 1, 0.7, 0.5, 0.25, 1.1); }
          else { r.emit(2, x, h, z, 0, 0, 0, 0.06, 0.8 * k, 0.5, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6); if (!far && Math.random() < 0.6) this.shine.glints(x, h, z, 1, 0.12, c, 0.2, 0.2); }
        } else {
          const k = 0.75 + Math.min(1, s.dmg / 130);
          if (!far) this.put(this.ids('jehla')[0], m, tm, 0, 0, 0, 0, 0.3, 0, 1000, k);
          r.beam(x, h, z, x - dx * 0.75 * k, h - dy * 0.75 * k, z - dz * 0.75 * k, Math.max(0.07 * k, this.cam.dist * 0.0015), 0, c[0], c[1], c[2], 0.9);
        }
        continue;
      }
      if (DEFS[s.def].race === 3 && skin) {
        const q = w.byId[s.src];
        if (skin === 'hak') {
          this.put(this.ids('hrot')[0], m, 11 + 192, 0, 0, 0, 0, 0.3, 0, 1000, 1.35);
          if (q) this.rust.chain(q.x + Math.cos(yaw) * 0.9, q.z + 0.95, q.y + Math.sin(yaw) * 0.9, x - dx * 0.2, h - dy * 0.2, z - dz * 0.2, 0.25);
        } else if (skin === 'duch') {
          const k = 0.7 + Math.min(0.9, s.dmg / 130);
          r.emit(2, x, h, z, 0, 0, 0, 0.05, 0.5 * k, 0.35 * k, 0.12, 0.95, 0.33); r.beam(x, h, z, x - dx * 1.2 * k, h - dy * 1.2 * k, z - dz * 1.2 * k, Math.max(0.085 * k, this.cam.dist * 0.0018), 0, 0.2, 1.7, 0.6, 0.85);
          if (!far && Math.random() < 0.5) this.rust.motes(x, h, z, 1, 0.1, 0.3);
        } else if (skin === 'lebka') {
          this.root(m, x, h, z, yaw, 0, 0, Math.sin(this.time * 13 + s.id) * 0.3);
          this.put(this.ids('lebka')[0], m, 11 + 192, 0.3, 0, 0, 0, 0.3, 0, 1000, 1.15);
          for (let i = 0; i < 2; i++) r.emit(5, x - dx * 0.3, h, z - dz * 0.3, (Math.random() - 0.5) * 0.4, 0.2, (Math.random() - 0.5) * 0.4, 0.55, 0.3, 0.75, 0.12, 0.6, 0.26, 0.8, 0, 0);
          r.emit(2, x, h, z, 0, 0, 0, 0.05, 0.95, 0.7, 0.12, 0.85, 0.3); if (!far && Math.random() < 0.6) this.rust.motes(x, h, z, 1, 0.2, 0.6);
        } else {
          // Barrels, bodies of cars and lumps of rust turn over as they fly.
          const big = skin === 'vrak', id = this.ids(big ? 'pulauta' : 'sudek');
          this.root(m, x, h, z, yaw + s.id, Math.sin(this.time * (big ? 3.4 : 8) + s.id) * 1.3, Math.cos(this.time * (big ? 2.7 : 7) + s.id) * 1.3, 0);
          this.put(id[0], m, 11 + 192, 0, 0, 0, 0, (s.id * 0.37) % 1, 0, 1000, big ? 1.5 : skin === 'rez' ? 1.25 : 1);
          if (Math.random() < (far ? 0.3 : 0.8)) r.emit(5, x - dx * 0.2, h, z - dz * 0.2, (Math.random() - 0.5) * 0.3, 0.05, (Math.random() - 0.5) * 0.3, 0.9, big ? 0.4 : 0.16, big ? 1.1 : 0.5, 0.42, 0.21, 0.1, 0.8, 0, 0.3);
        }
        continue;
      }
      if (skin === 'torpedo') {
        // Only the wake shows on the water.
        r.emit(5, x, LIQ_Y + 0.05, z, (Math.random() - 0.5) * 0.4, 0.04, (Math.random() - 0.5) * 0.4, 1.5, 0.12, 0.55, 0.72, 0.8, 0.82, 1.2, 0, 0);
        if (!far) { this.root(m, x, LIQ_Y - 0.02, z, Math.atan2(dz, dx), 0, 0, 0); this.put(this.ids('torpedo')[0], m, 11, 0, 0, 0, 0, 0, 0, 1000); }
        continue;
      }
      if (skin === 'dron') {
        this.root(m, x, h, z, Math.atan2(dz, dx), dx * 0.35, dz * 0.35, Math.sin(this.time * 9 + s.id) * 0.2);
        if (this.cam.dist < 85) this.put(this.ids('dron')[0], m, w.players[s.owner].color, 0, 0, 0, 0, (s.id * 0.37) % 1, 0, 1000, 1.2);
        if (Math.random() < 0.5) r.emit(2, x - dx * 0.12, h, z - dz * 0.12, 0, 0, 0, 0.09, 0.26, 0.2, 0.7, 1.7, 3);
        continue;
      }
      if (skin && skin !== 'prach') {
        const key = skin === 'jed' ? 'kapka' : skin === 'bodec' ? 'osten' : skin === 'sit' ? 'klubko' : 'koule', k = skin === 'koule' ? 1.25 : skin === 'jed' ? 0.8 + Math.min(1.5, s.dmg / 190) : skin === 'bodec' ? 0.9 + Math.min(0.8, s.dmg / 200) : 1.1;
        if (!far || s.dmg > 150) this.put(this.ids(key)[0], m, 11, skin === 'koule' ? 0.9 : 0, 0, 0, 0, 0, 0, 1000, k);
        if (skin === 'jed') { r.emit(2, x, h, z, 0, 0, 0, 0.06, 0.5 * k, 0.3 * k, 0.7, 1.6, 0.12); if (!far && Math.random() < 0.55) r.emit(3, x, h, z, (Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8, 0.45, 0.06 * k, 0.03, 1.1, 2.4, 0.2, 0.6, 7); }
        else if (skin === 'koule') { r.emit(1, x, h, z, 0, 0.2, 0, 0.3, 0.4, 0.2, 1, 1, 1, 1, 0); r.emit(0, x, h, z, 0, 0.2, 0, 0.9, 0.2, 0.7, 0.12, 0.1, 0.09, 0.5, 0, 0.6); fx.lamp(x, h, z, 3, [2.4, 0.8, 0.15], 0.6, 0.06); }
        else if (skin === 'sit' && !far) r.beam(x, h, z, x - dx * 0.7, h - dy * 0.7, z - dz * 0.7, 0.05, 0, 0.8, 0.85, 0.8, 0.6);
        else if (skin === 'bodec') r.beam(x, h, z, x - dx * 0.9, h - dy * 0.9, z - dz * 0.9, Math.max(0.05, this.cam.dist * 0.0012), 0, 1.6, 1.3, 0.8, 0.7);
        continue;
      }
      if (skin === 'prach') { if (Math.random() < 0.7) r.emit(5, x, h, z, (Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5, 0.9, 0.14, 0.6, 0.4, 0.28, 0.36, 0.8, 0, 0.3); continue; }
      const big = s.dmg > 500, key = s.k === Proj.Missile ? 'missile' : s.k === Proj.Bomb ? 'bomb' : big ? 'bigshell' : 'shell';
      if (!far || big) this.put(this.ids(key)[0], m, 11, s.k === Proj.Missile || s.k === Proj.Bomb ? 0 : 0.35, 0, 0, 0, 0, 0, 1000, big ? 1.5 : s.k === Proj.Missile ? 1.15 : 1.3);
      if (s.k === Proj.Missile) {
        r.emit(0, x - dx * 0.25, h - dy * 0.25, z - dz * 0.25, 0, 0.05, 0, far ? 0.5 : 0.95, 0.07, far ? 0.3 : 0.34, 0.5, 0.47, 0.44, 0.5, 0, 0.5);
        r.emit(2, x - dx * 0.24, h - dy * 0.24, z - dz * 0.24, 0, 0, 0, 0.05, 0.4, 0.3, 3, 1.4, 0.4);
      } else if (s.k === Proj.Arty || s.k === Proj.Shell) {
        r.beam(x, h, z, x - dx * (big ? 2 : 0.8), h - dy * (big ? 2 : 0.8), z - dz * (big ? 2 : 0.8), Math.max(big ? 0.22 : 0.09, this.cam.dist * 0.0016), 0, 2.8, 1.3, 0.4, 0.9);
        if (big || (s.k === Proj.Arty && !far && Math.random() < 0.5)) r.emit(0, x, h, z, 0, 0, 0, big ? 1.4 : 0.6, big ? 0.2 : 0.07, big ? 0.7 : 0.26, 0.35, 0.32, 0.3, 0.5, 0, 0.6);
      }
    }
    /* Burning ground */
    for (const f of w.fires) {
      if (!inside(f.x, f.y, f.r) || !this.lit(T, f.x, f.y)) continue;
      if (f.k === 3) { this.rust.cloud(f, dt); continue; }
      if (f.k) { this.alive.pool(f, dt); continue; }
      const k = Math.min(1, f.t / 30), h = r.sample(f.x, f.y);
      let n = dt * 9 * f.r * f.r * (this.cam.dist > 60 ? 0.35 : 1) * (r.quality > 1 ? 1 : 0.5);
      while (n > 0 && (n > 1 || Math.random() < n)) { n--; const q = Math.random() * 6.28, g = Math.sqrt(Math.random()) * f.r; r.emit(1, f.x + Math.cos(q) * g, h + 0.08, f.y + Math.sin(q) * g, 0, 0.8 + Math.random() * 0.9, 0, 0.45 + Math.random() * 0.4, 0.14 + f.r * 0.12, (0.3 + f.r * 0.2) * k, 1, 1, 1, 0.5, -0.5); }
      if (Math.random() < dt * 1.6) r.emit(0, f.x, h + 0.6, f.y, 0, 1.2, 0, 2.4, 0.3, 1.4, 0.05, 0.045, 0.04, 0.4, 0, 1);
      if (Math.random() < dt * 3) r.splat(f.x + (Math.random() - 0.5) * f.r, f.y + (Math.random() - 0.5) * f.r, f.r * 0.8, Math.random() * 6, 0.05, 0.22, 0);
      r.disc(f.x, f.y, f.r * 2.2, 1, 1.5, 0.5, 0.1, 0.5 * k * (0.8 + Math.random() * 0.3), 0, 0.05);
    }
  }

  private zones(a: number, dt: number, T: number, inside: (x: number, z: number, m: number) => boolean): void {
    const { w, r, fx } = this, m = this.mats[45];
    /* Shields */
    for (const d of w.domes) {
      if (!inside(d.x, d.y, d.r) || !this.lit(T, d.x, d.y)) continue;
      const c = lin(COLORS[w.players.find(p => p.team === d.team)?.color ?? 0].hex, 1), e = d.e;
      const p = e ? 0.3 + 0.7 * (e.sh / e.shm) : Math.min(1, d.zone!.t / 20);
      const x = e ? e.px + (e.x - e.px) * a : d.x, z = e ? e.py + (e.y - e.py) * a : d.y;
      r.domes.push({ x, y: d.z, z, r: d.r, c: [0.12 + c[0] * 0.5, 0.42 + c[1] * 0.5, 0.95 + c[2] * 0.35], p: p * 0.55, hits: e ? this.look(e).hits : this.zoneHits });
    }
    for (let i = 3; i < 24; i += 4) this.zoneHits[i] += dt * 1.6;
    for (const z of w.zones) {
      const mine = z.team === T, h = r.sample(z.x, z.y), el = (z.t0 - z.t) / TPS;
      if (!inside(z.x, z.y, z.r + 3) || (!mine && !this.lit(T, z.x, z.y) && z.k !== 'krtek' && z.k !== 'mrak' && z.k !== 'zatmeni' && z.k !== 'soud' && z.k !== 'salva')) continue;
      this.feats.zone(z, el, z.t / TPS, dt, mine, a);
      this.orbit.zone(z, el, Math.max(0, z.t - a) / TPS, dt, mine);
      if (z.k === 'nalet') {
        const ids = this.ids('krkavec'), f = (el - 0.7) / 1.7 * 2 - 1;
        for (const [q, s] of [[0, 0], [-1.6, 1.7], [-1.6, -1.7]]) { const g = f * 8.5 + 1.5 + q, x = z.x + Math.cos(z.a) * g - Math.sin(z.a) * s, y = z.y + Math.sin(z.a) * g + Math.cos(z.a) * s; this.root(m, x, h + 5.4, y, z.a, 0, 0, 0); model('krkavec').parts.forEach((_, i) => this.put(ids[i], m, w.players[z.owner].color, 0, 0, 0, 0, s, 0, 1000)); }
      }
      if (z.k === 'zatmeni') this.shine.still(z.x, z.y, z.r, el, z.t / TPS, dt, this.hue(z.owner));
      if (z.k === 'soud') this.rust.doom(z.x, z.y, z.r, el, z.t / TPS, dt);
      if (z.k === 'mrak') this.alive.cloud(z.x, z.y, z.r, el, z.t / TPS, dt, mine);
      if (z.k === 'krtek') {
        fx.bump(z.x, z.y, 0.35 + el * 0.18);
        r.disc(z.x, z.y, z.r, 2, 1.3, 0.5, 0.15, 0.9, 0.1, 0.16);
        for (let i = 0; i < 6; i++) { const q = Math.random() * 6.28, g = Math.sqrt(Math.random()) * z.r, x = z.x + Math.cos(q) * g, y = z.y + Math.sin(q) * g, k = fx.dustC; r.emit(5, x, r.sample(x, y) + 0.1, y, 0, 1.5 + Math.random() * 2, 0, 1.4, 0.4, 1.6, k[0], k[1], k[2], 1, 0, 0.6); if (Math.random() < 0.3) fx.chunk(x, r.sample(x, y), y, 0.8, 0.1); }
        if (z.t === 12) for (let i = 0; i < 12; i++) { const q = Math.random() * 6.28, g = Math.random() * z.r; fx.boom(z.x + Math.cos(q) * g, h, z.y + Math.sin(q) * g, 1.4, true, 0.3); }
      }
    }
    /* The orbital ray */
    for (const e of w.ents) if (e.beam > 0 && (e.team === T || this.lit(T, e.bmx, e.bmy) || this.open)) {
      const x = e.bmx, z = e.bmy, h = r.sample(x, z), warm = Math.min(1, (SUN_T - e.beam) / 18), k = Math.min(1, e.beam / 12) * warm;
      fx.ray(x, h, z, x + 7, h + 70, z - 12, [3.2, 2.2, 1.1], 0.5 + 0.9 * k, 0.05);
      r.disc(x, z, SUN_R * 3.4, 1, 3.4, 1.9, 0.7, k * 1.6, 0, 0.1);
      r.disc(x, z, SUN_R, 0, 3.4, 2, 0.8, k, 0.16, 0.12);
      if (warm < 1) { r.disc(x, z, SUN_R * (3 - 2 * warm), 0, 3, 1.6, 0.6, 0.9, 0.1, 0.14); continue; }
      r.emit(2, x, h + 0.4, z, 0, 0, 0, 0.09, 3.6, 3, 4, 2.4, 1);
      fx.lamp(x, h + 1.5, z, 12, [3, 1.8, 0.8], 2.4, 0.07);
      r.splat(x, z, SUN_R * 1.15, Math.random() * 6, 0.3, 0.8, 0);
      fx.sparks(x + (Math.random() - 0.5) * 2, h + 0.2, z + (Math.random() - 0.5) * 2, 5, 6, [3.2, 1.6, 0.4]);
      for (let i = 0; i < 2; i++) { const q = Math.random() * 6.28; r.emit(1, x + Math.cos(q) * 1.4, h + 0.1, z + Math.sin(q) * 1.4, Math.cos(q) * 2, 2.5, Math.sin(q) * 2, 0.7, 0.6, 1.5, 1, 1, 1, 1, -0.5); r.emit(0, x + Math.cos(q) * 1.6, h + 0.4, z + Math.sin(q) * 1.6, Math.cos(q), 2.4, Math.sin(q), 2.6, 0.7, 2.4, 0.08, 0.07, 0.065, 0.6, 0, 1); }
      fx.bump(x, z, 0.28);
    }
  }

  /** Health bar, strategic icon, selection ring. */
  private badge(e: Ent, a: number, V: View, icon: number): void {
    const { r, cam, w } = this, d = e.def, x = e.px + (e.x - e.px) * a, z = e.py + (e.y - e.py) * a, h = e.pz + (e.z - e.pz) * a, sel = V.sel.has(e.id), hov = V.hover === e.id, foe = e.team !== V.team;
    if (V.pre?.has(e.id)) {
      const k = 1 + 0.08 * Math.sin(r.time * 9);
      if (d.b) r.disc(x, z, d.w / 2 + 0.2, 3, 0.5, 1.35, 1.1, 1, 0.1, 0.07); else r.disc(x, z, d.r * 1.3 * k, 0, 0.5, 1.35, 1.1, 1, Math.max(0.1, cam.dist * 0.0034), d.alt ? 0.08 : 0.07);
      if (icon > 0.3) { const m = cam.project(x, h + d.tall * 0.4, z), s = (d.giant ? 40 : 25) * V.dpr; r.sprite(m[0], m[1], s, s, 0, 0.5, 1, 0.85, 0.55, iconOf(d)); }
    } else if (sel || hov) {
      const c: [number, number, number] = foe ? [1.3, 0.26, 0.14] : [1.05, 0.98, 0.78];
      if (d.b) r.disc(x, z, d.w / 2 + 0.16, 3, c[0], c[1], c[2], sel ? 0.85 : 0.5, 0.075, 0.07);
      else r.disc(x, z, d.r * 1.22, 0, c[0], c[1], c[2], sel ? 1 : 0.55, Math.max(0.065, cam.dist * 0.0022), d.alt ? 0.08 : 0.07);
      if (d.alt && !d.b) r.beam(x, h - 0.2, z, x, r.sample(x, z), z, Math.max(0.03, cam.dist * 0.0009), 1, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5, 0.35);
      if (sel && V.sel.size === 1 && !V.from) { const g = Math.max(0, ...d.weapons.map(q => q.range), d.heal?.r ?? 0); if (g > 1 && !d.shield) r.disc(x, z, g, 2, 0.95, 0.9, 0.78, 0.42, 0.06, 0.1); }
    } else if (d.alt && !d.b && cam.dist < 60) r.disc(x, z, d.r * 0.9, 1, -0.25, -0.25, -0.25, 0.001);
    const p = cam.project(x, h + d.tall * (d.b ? 1 : 1.05) + 0.25, z);
    if (p[2] < 0) return;
    const q = V.dpr, c = rgb(COLORS[w.players[e.owner].color].hex);
    if (icon > 0.02 && !d.wall) {
      const m = cam.project(x, h + d.tall * 0.4, z), s = (d.giant ? 32 : d.hero ? 30 : d.b ? 13 + d.w * 2.6 : d.tier > 1 ? 20 : 16.5) * q;
      r.sprite(m[0], m[1], s, s, 0, c[0], c[1], c[2], icon * (e.build < 1 ? 0.55 : 1) * (e.seen & (1 << V.team) || this.open ? 1 : 0.5), iconOf(d));
      if (sel) r.sprite(m[0], m[1], s * 1.16, s * 1.16, 0, 1, 0.96, 0.8, 0.0, iconOf(d));
    }
    const f = e.hp / e.hpm, hurt = f < 0.985 || (e.gdm > 0 && e.gd < e.gdm * 0.97), show = V.bars === 2 || sel || hov || !!d.hero || (V.bars === 1 && hurt && (w.tick - e.hit < 160 || f < 0.5 || cam.dist < 34));
    if (show && icon < 0.6 && !(d.wall && !sel && !hov) && e.build >= 1) {
      const W = Math.max(18, Math.min(150, (d.b ? d.w * 0.72 : d.r * 1.75) * cam.scale / q)) * q, H = (d.giant ? 6 : d.hero ? 5 : 4) * q;
      const k: [number, number, number] = f > 0.6 ? [0.48, 0.74, 0.3] : f > 0.3 ? [0.9, 0.68, 0.14] : [0.86, 0.2, 0.1];
      r.sprite(p[0], p[1], W, H, 1, k[0], k[1], k[2], 0.95, f);
      if (d.shield) r.sprite(p[0], p[1] + H, W, 3 * q, 1, 0.35, 0.7, 0.95, 0.9, e.shOff > 0 ? 0 : e.sh / e.shm);
      else if (e.gdm > 0) r.sprite(p[0], p[1] + H, W, (d.giant ? 5 : 3) * q, 1, 0.42, 0.78, 1, 0.95, e.gd / e.gdm);
      // His level as a row of studs.
      if (d.hero) { const n = w.players[e.owner].lvl, g = 8 * q; for (let i = 0; i < n; i++) r.sprite(p[0] + (i - (n - 1) / 2) * g, p[1] - 7.5 * q, 6 * q, 5 * q, 1, 1, 0.78, 0.26, 1, 1); }
      else if (e.rank && !foe) r.sprite(p[0] - W / 2 - 7 * q, p[1], 13 * q, 13 * q, 0, 0.98, 0.8, 0.3, 1, 34 + e.rank);
    }
    const mineP = e.build < 1 ? e.build : e.morph >= 0 ? e.morph : e.q.length && !foe ? e.prog : -1;
    if (mineP >= 0 && icon < 0.6 && (!foe || e.build < 1) && cam.dist < 70) r.sprite(p[0], p[1] + 6 * q, Math.max(18 * q, d.w * 0.6 * cam.scale), 4 * q, 1, 0.94, 0.55, 0.16, 0.9, mineP);
    if (d.sup && e.build >= 1 && !foe && icon < 0.6) r.sprite(p[0], p[1] + 11 * q, d.w * 0.6 * cam.scale, 4 * q, 1, 0.95, 0.9, 0.7, 0.95, e.beam > 0 ? e.beam / SUN_T : e.charge);
  }
}
export { Arm, KEY };
