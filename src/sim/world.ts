// World state and the fixed 20 Hz tick. Everything here must stay deterministic.
import { Rng, clamp, dist, wrap, atan2, cos, sin, PI, HPI } from '../core/math.js';
import { Arm, DEFS, DMG_TABLE, Def, Dmg, KEY, Nav, Site, TPS } from './defs.js';
import { BIOMES, GameMap, LIQ_Y, MapCfg, makeMap } from './map.js';
import { NavGrid, sizeClass } from './nav.js';
import { think } from './orders.js';
import { moveAll } from './move.js';
import { area, weapons, shots, fires, auras, feast, addFire, Shot, Fire } from './combat.js';
import { Fog } from './fog.js';
import { Mods, baseMods, powersTick, Zone } from './doctrine.js';
import { Gift, NONE, TRAINED, Twist, basis, settle, witOf } from './gift.js';
import { FEVER, aidsTick, useAid } from './aids.js';
import { HEROES, arrive, asks, fallen, fee, heroDmg, heroHp, heroTick, heroZones, learn, useSkill } from './heroes.js';
import { supersTick, useSuper } from './supers.js';
import { AiState, SKILL, aiTick, newAi } from './ai.js';
import { Life, lifeTick, newLife, onLab } from './events.js';
import { Horde, callWave, hordeTick, newHorde } from './survival.js';
import { PERKS, RACES, SECOND, choosePath, devOf, devRate, drawPaths, nextRow, refreshTree } from './tree.js';
import { crash, grinders, raisers, souls, wither } from './undead.js';

export const enum OT { Move = 1, AMove, Attack, Patrol, Guard, Build, Repair, Reclaim, Cast }
export interface Order {
  t: number;
  /** Private destination (formation slot, building corner). */
  x: number;
  y: number;
  /** Shared destination of the whole group. */
  gx: number;
  gy: number;
  id: number;
  k: number;
  /** Speed cap of the group, 0 = none. */
  v: number;
  /** Group radius. */
  a: number;
}
export const order = (t: number, x: number, y: number, id = 0, k = 0): Order => ({ t, x, y, gx: x, gy: y, id, k, v: 0, a: 0 });

export interface Wpn {
  dir: number;
  pdir: number;
  rel: number;
  /** Shots left in the salvo. */
  bl: number;
  gap: number;
  tgt: number;
  side: number;
  /** Tick of the last shot, for recoil. */
  last: number;
  ax: number;
  ay: number;
  /** How long a beam has been on its target, 0 to 1. */
  heat: number;
}

export class Ent {
  id = 0;
  def: Def;
  owner = 0;
  team = 0;
  x = 0; y = 0; z = 0;
  px = 0; py = 0; pz = 0;
  dir = 0; pdir = 0;
  spd = 0; vx = 0; vy = 0;
  hp = 1; hpm = 1;
  /** Construction progress, 1 = finished. */
  build = 1;
  morph = -1; morphTo = -1;
  dead = false;
  orders: Order[] = [];
  /** Movement request for this tick. */
  mv = 0; mx = 0; my = 0; cap = 0;
  wx = 0; wy = 0; wt = -99;
  stuck = 0; lx = 0; ly = 0;
  hx = 0; hy = 0;
  eng = 0;
  face = 9;
  hold = false;
  wp: Wpn[] = [];
  xp = 0; rank = 0;
  emp = 0;
  /** Ticks of slowdown left, and the tick until which another outage has no effect. */
  cold = 0; numb = 0;
  /** The machine that made this one, and the clock of whoever makes them. */
  mom = 0; bt = 0;
  sh = 0; shm = 0; shOff = 0;
  /** Its own shield of light and the most it can hold. */
  gd = 0; gdm = 0;
  /** A building outside of the light it needs: it neither works nor shoots. */
  dark = false;
  /** Raised from a wreck: strength it loses every tick. Ticks of rust left and whose rust it is; how far it has grown by eating; it has already got up once; tick until which it is scared, and how fast it still shoots. */
  ebb = 0; rust = 0; rusty = 0; fat = 0; back = 0; awe = 0; fear = 1;
  /** Trucks: the building on the back, whether it was paid before and how strong it was. Buildings: ticks since they started to fold, and where they shall go. */
  load = -1; paid = false; lhp = 1; fold = 0; fx = 0; fy = 0;
  /** Commanders: ticks left of a jump and how many it takes, tick of the last skill. What a commander does for those around him, as the tick until which it lasts: tougher, faster fire, faster legs, harder blows, healing by blows, fury, mist. */
  fly = 0; flyT = 0; act = -99;
  firm = 0; brisk = 0; swift = 0; fierce = 0; leech = 0; rage = 0; veil = 0;
  /** Ticks for which it wades through something. */
  mire = 0;
  inc = 0;
  q: number[] = [];
  prog = 0;
  rep = false;
  rx = -1; ry = -1;
  made = 0;
  charge = 0;
  /** Active superweapon beam. */
  beam = 0; bmx = 0; bmy = 0; btx = 0; bty = 0;
  hit = -9999; hitBy = 0;
  seen = 0; known = 0;
  exit = 0;
  bx = 0; by = 0;
  phase = 0; pt = 0;
  born = 0;
  /** Tick in which the building was finished. */
  since = 0;
  auto = 0;
  size = 0;
  constructor(def: Def) {
    this.def = def;
  }
}

export interface Wreck {
  id: number; x: number; y: number; z: number; dir: number; def: number; owner: number; metal: number; max: number; t: number; life: number;
  /** Tick in which it gets up by itself and with which share of its strength; tick until which somebody works on it. */
  up?: number; share?: number; hold?: number;
}

export const enum EK {
  Shot = 1, Tracer, Beam, Arc, Rail, Flame, Boom, Death, Built, Made, Morph, Tech, Under, ShieldHit, ShieldDown, Launch, Nuke,
  Deform, Level, Wave, Note, Place, Rank, Power, Crush, Eat, Weld, Intercept, Over, Quake, SunOn, Salvage, Hot, Gift,
  /** Directions to choose from; a direction chosen. */
  Offer, Path,
  /** Supplies announced or landed, a crate opened, a laboratory taken, weather, a new vein. */
  Drop, Found, Lab, Weather, Vein,
  /** The planet heats up: buildings crack more easily, a = percent. */
  Heat,
  /** A cloud of insects comes down. */
  Cloud,
  /** A shield of light breaks; a jump from x, y to x2, y2; something falls apart; machines are dragged together; time stops. */
  Crack, Blink, Split, Pull, Still,
  /** A wreck gets up; a bell tolls, a = reach, b = how many; a building folds up; a raised machine falls apart; a soul flies out; a chain goes tight from x, y to x2, y2; all the dead. */
  Rise, Toll, Pack, Crumble, Soul, Hook, Doom,
  /** A commander: a = 0 steps out, 1 falls, 2 reaches a new level; b = level. */
  Hero,
  /** Support from orbit was called, a = which, b = giant that comes down + 1, x2 = size of the place; headquarters rise from the ashes. */
  Aid, Phoenix,
}
export interface Ev {
  k: EK;
  x: number; y: number; z: number;
  x2: number; y2: number; z2: number;
  a: number; b: number;
  id: number;
  o: number;
  pts: number[] | null;
}
export const enum Note { NoSpace = 1, Cap, NoMetal, NoPower, NoPath, Req, Ready, NoGeo, NoTurf, NoView, Trucks, Nobody, NoWreck }

export interface SlotCfg {
  kind: 'human' | 'ai' | 'off'; team: number; name: string; color: number; diff: number; style: number; spawn: number;
  race?: number;
  /** Bit mask of directions this player may be offered, 0 or nothing for all. */
  paths?: number;
  /** Direction this player surely gets offered first; a computer takes it. */
  first?: number;
  /** What he brings along: improvements from the conquest, or the strength of a territory. */
  gift?: Gift;
}
export interface MatchCfg {
  map: MapCfg;
  slots: SlotCfg[];
  mode: 'bitva' | 'preziti';
  metal: number;
  cap: number;
  fog: boolean;
  /** Survival difficulty 0..4. */
  diff: number;
  /** Supply drops, laboratories, storms and meteors. */
  events?: boolean;
  /** Survival: race of the attackers, -1 or nothing for another one in every wave. */
  foe?: number;
  /** Survival with an end: this many waves, the first of them as strong as wave number `from`. */
  hold?: number;
  from?: number;
  /** Two armies without supplies: a side that has lost its army gives up. */
  clash?: boolean;
  /** Something about the place that is different for everybody. */
  twist?: Twist;
  /** Battle of a conquest: which one, and about which territory. */
  tour?: { seed: number; land: number; name: string };
}

/** Share of its best days under which an army in a clash counts as gone. */
export const BROKEN = 0.15;

export interface Stats { made: number; lost: number; killed: number; built: number; metal: number; dmg: number; kv: number; lv: number }

export class Player {
  id = 0; team = 0;
  kind: 'human' | 'ai' | 'horde' = 'human';
  name = ''; color = 0;
  metal = 0;
  /** Income and spending per second, for the interface. */
  inc = 0; spend = 0;
  sup = 0; dem = 0; eff = 1;
  pop = 0; cap = 200;
  xp = 0; lvl = 1;
  /** The commander: which entity he is, 0 while he is away; ticks until he comes back; what he has learned in every slot, -1 for nothing yet; ticks until he can do it again; bit mask of slots he uses without being told. */
  hero = 0; away = 0;
  hs: number[] = [-1, -1, -1, -1, -1, -1];
  hc: number[] = [0, 0, 0, 0, 0, 0];
  auto = 1;
  /** What he has brought from the conquest, and training of crews by kind of machine; both come from the settings of the battle. */
  gift: Gift = NONE;
  best: Uint8Array | null = null;
  /** Ticks until each support can be called again, until when everything goes faster, whether the headquarters have risen once. */
  ac: number[] = [];
  fever = 0;
  reborn = false;
  /** Value destroyed by each kind of his machines. */
  deeds: Record<number, number> = {};
  /** How much one learns from weak opponents: small battles shall show everything too. */
  school = 1;
  /* Development. */
  race = 0;
  mask = 0;
  /** Directions on offer right now, with the tree each would have. */
  draw: number[] = [];
  pre: number[][][] = [];
  rolls = 1;
  want = -1;
  /** Main and second direction, -1 until chosen; the two alternatives of every step; which of them was taken. */
  main = -1; side = -1;
  tree: number[][] = []; tree2: number[][] = [];
  got: number[] = []; got2: number[] = [];
  /** Step in work: tree 0 or 1, alternative, share done. */
  devW = -1; devA = 0; devP = 0;
  /** The part of it that was free. */
  devF = 0;
  /** Head start found on the map, spent on the next step. */
  boost = 0;
  /** Speed of development given by the difficulty. */
  wit = 1;
  stage = 1;
  perks: number[] = [];
  /** 1 for everything the player may build now. */
  open: Uint8Array = new Uint8Array(DEFS.length);
  m: Mods = baseMods();
  /** Ground this player has made his own, for races that build only there. */
  turf: Uint8Array | null = null;
  alive = true;
  rate = 1;
  /** Highest income, given by the difficulty. */
  top = 1e9;
  cnt: Uint16Array = new Uint16Array(DEFS.length);
  /** Including unfinished buildings and queued production. */
  all: Uint16Array = new Uint16Array(DEFS.length);
  hq = 0;
  /** One of the headquarters. */
  home = 0;
  /** An easy opponent in its first attacks: its machines leave the headquarters alone. */
  mercy = false;
  sx = 0; sy = 0;
  under = -999;
  st: Stats = { made: 0, lost: 0, killed: 0, built: 0, metal: 0, dmg: 0, kv: 0, lv: 0 };
  ai: AiState | null = null;
  has = (key: string): boolean => this.cnt[KEY[key].id] > 0;
}

interface Job { k: number; e: Ent; t: Ent | null; rate: number; cost: number; p: number }
const enum JK { Site, Prod, Morph, Dev, Charge, Repair }

export interface Dome { e: Ent | null; x: number; y: number; z: number; r: number; team: number; zone: Zone | null }

export type Cmd = number[];
export const enum C {
  Move = 1, AMove, Patrol, Attack, Stop, Hold, Build, Produce, Rally, Morph, Repair, Reclaim, Sell, Power, Card, Super,
  /** Choose a direction; start a step of a tree, or stop it; draw the directions again. */
  Path, Dev, Redraw,
  Repeat, Guard, Wall, GiveUp, Cancel, NextWave, Gift,
  /** Fold a building up and set it down elsewhere: x, y, its id. */
  Pack,
  /** The commander uses the skill in this slot by himself, or no more. */
  Auto,
  /** Support from orbit: number, x, y. */
  Aid,
}

const GS = 2;
/** Pieces of something larger that has fallen apart. */
const chip = (d: Def): boolean => d.hidden && !d.b && !d.wild;
/** Trucks with new buildings on the road at once; seconds to fold a building up or to set it down again. */
export const TRUCKS = 16, FOLD = 3;
/** Seconds of a battle after which the planet starts to heat up. */
export const HEAT_FROM = 1200;

/** Cells of a wall drawn from one point to another, without diagonal gaps. Shared with the placement preview. */
export function wallLine(x: number, y: number, x1: number, y1: number): [number, number][] {
  const cells: [number, number][] = [], dx = Math.abs(x1 - x), dy = Math.abs(y1 - y), sx = x < x1 ? 1 : -1, sy = y < y1 ? 1 : -1;
  let err = dx - dy;
  for (let i = 0; i < 38; i++) {
    cells.push([x, y]);
    if (x === x1 && y === y1) break;
    if (err * 2 > -dy && (err * 2 >= dx - dy || dx >= dy) && x !== x1) { err -= dy; x += sx; }
    else if (y !== y1) { err += dx; y += sy; }
    else { err -= dy; x += sx; }
  }
  return cells;
}

export class World {
  cfg: MatchCfg;
  tick = 0;
  map: GameMap;
  nav: NavGrid;
  rng: Rng;
  players: Player[] = [];
  ents: Ent[] = [];
  byId: (Ent | undefined)[] = [];
  nextId = 1;
  shots: Shot[] = [];
  wrecks: Wreck[] = [];
  fires: Fire[] = [];
  zones: Zone[] = [];
  domes: Dome[] = [];
  fog: Fog;
  horde: Horde | null = null;
  /** For every side of a clash: what its machines are worth now, what they were worth at best, and for how many seconds they have been too few. */
  clash: { now: number[]; top: number[]; low: number[] } | null = null;
  /** What happens on the map by itself. */
  life: Life | null = null;
  /** A storm shortens the view and slows whatever flies. */
  sight = 1; wind = 1;
  /** Winning team, -1 while the match runs. */
  winner = -1;
  endAt = 0;
  slag: boolean;
  /** Somebody here raises the dead. */
  rusts = false;
  /** Water that leads from one base to another. */
  sea = false;
  /** Free ore spots: id of the mine or 0. */
  oreUse: number[];
  ventUse: number[];
  ev: Ev[] = [];
  evN = 0;
  private jobs: Job[] = [];
  private jobN = 0;
  gw: number; gh: number;
  gs: Int32Array;
  gi: Ent[] = [];

  constructor(cfg: MatchCfg) {
    this.cfg = cfg;
    this.map = makeMap(cfg.map);
    this.nav = new NavGrid(this.map);
    this.slag = BIOMES[cfg.map.biome].slag;
    this.rng = new Rng(Math.imul(cfg.map.seed + 1, 48271));
    this.gw = Math.ceil(this.map.w / GS);
    this.gh = Math.ceil(this.map.h / GS);
    this.gs = new Int32Array(this.gw * this.gh + 1);
    this.oreUse = this.map.ores.map(() => 0);
    this.ventUse = this.map.vents.map(() => 0);
    this.fog = new Fog(this.map.w, this.map.h, 8, cfg.fog);
    for (const s of cfg.slots) {
      if (s.kind === 'off') continue;
      const p = new Player();
      p.id = this.players.length;
      p.team = s.team;
      p.kind = s.kind;
      p.name = s.name;
      p.color = s.color;
      p.metal = cfg.metal;
      p.cap = Math.round(cfg.cap * (s.gift?.cap ?? 1));
      p.ac = (s.gift?.aid ?? []).map(() => 20 * TPS);
      p.race = s.race ?? 0;
      p.mask = s.paths ?? 0;
      p.want = s.first ?? -1;
      const sp = this.map.spawns[s.spawn];
      p.sx = sp.x;
      p.sy = sp.y;
      this.players.push(p);
      if (s.kind === 'ai') {
        p.rate = SKILL[s.diff].rate;
        p.wit = SKILL[s.diff].wit;
        if (SKILL[s.diff].keep && !SKILL[s.diff].full) p.top = SKILL[s.diff].rich * 1.25;
        p.ai = newAi(this, p, s.diff, s.style);
      }
    }
    if (cfg.mode === 'preziti') {
      const p = new Player();
      p.id = this.players.length;
      p.team = 7;
      p.kind = 'horde';
      p.name = 'Nájezdníci';
      p.color = 9;
      p.cap = 9999;
      this.players.push(p);
      this.horde = newHorde(this, p.id);
    }
    for (const p of this.players) {
      if (p.kind === 'horde') continue;
      p.m = basis(this, p);
      p.wit *= witOf(this, p);
      const out = atan2(this.map.h / 2 - p.sy, this.map.w / 2 - p.sx);
      const R = RACES[p.race];
      if (R.turf) p.turf = new Uint8Array(this.map.w * this.map.h);
      this.place(KEY[R.hq], p.id, p.sx - 2, p.sy - 2, 1).since = -9999;
      const crew = cfg.mode === 'preziti' ? [...R.crew, R.crew[0]] : R.crew, n = crew.length;
      for (let i = 0; i < n; i++) {
        const a = out + (i - (n - 1) / 2) * 0.5;
        this.spawn(KEY[crew[i]], p.id, p.sx + cos(a) * 3.6, p.sy + sin(a) * 3.6, out);
      }
      if (R.cast.scav) this.piles(p);
      p.hs[0] = HEROES[p.race].can[0][0];
      arrive(this, p);
    }
    this.rusts = this.cfg.mode === 'preziti' || this.players.some(p => p.race === 3);
    for (const p of this.players) if (p.kind === 'human') p.school = cfg.mode === 'preziti' ? [2.6, 1.8, 1.4, 1, 0.8][cfg.diff] : Math.min(...this.players.filter(q => q.team !== p.team).map(q => (q.ai ? [4, 2.6, 1.9, 1.15, 1][q.ai.diff] : 1)));
    if (!this.slag && cfg.mode === 'bitva') this.sea = this.findSea();
    if (cfg.events) this.life = newLife(this);
    if (cfg.clash) this.clash = { now: [0, 0], top: [0, 0], low: [0, 0] };
    for (const p of this.players) refreshTree(this, p);
    this.count();
    this.spread();
    this.grid();
    for (let t = 0; t < 8; t++) this.fog.update(this, t);
    if (cfg.twist || cfg.slots.some(s => s.gift)) { settle(this); this.count(); this.spread(); this.grid(); }
  }

  /** Is there water by at least two bases that ships can use to get from one to the other? */
  private findSea(): boolean {
    const at = this.players.filter(p => p.kind !== 'horde').map(p => this.nav.nearest(p.sx, p.sy, Nav.Naval, p.team, 26, 3)).filter(q => !!q);
    for (let i = 0; i + 1 < at.length; i++) {
      this.nav.budget = 5;
      const g = this.nav.field(at[i]!.x, at[i]!.y, Nav.Naval, 1, 0, 0);
      if (g) for (let j = i + 1; j < at.length; j++) if (this.nav.distAt(g, at[j]!.x, at[j]!.y) < 60000) return true;
    }
    return false;
  }

  /** Old wrecks around a junkyard, the first thing its people live from. */
  private piles(p: Player): void {
    const d = KEY.srot;
    for (let i = 0, n = 0; i < 60 && n < 6; i++) {
      const a = i * 2.4 + p.id, r = 11.5 + (i % 5) * 1.9, x = p.sx + cos(a) * r, y = p.sy + sin(a) * r;
      if (!this.nav.free(x, y, Nav.Ground, p.team) || this.map.ores.some(o => dist(o.x, o.y, x, y) < 2) || this.wrecks.some(q => dist(q.x, q.y, x, y) < 4)) continue;
      this.wrecks.push({ id: this.nextId++, x, y, z: this.nav.height(x, y), dir: a, def: d.id, owner: p.id, metal: 80, max: 80, t: 0, life: 900 * TPS });
      n++;
    }
  }

  /* ───────────── Events ───────────── */

  emit(k: EK, x: number, y: number, z: number, a = 0, b = 0, id = 0, o = -1, x2 = 0, y2 = 0, z2 = 0): Ev {
    let e = this.ev[this.evN];
    if (!e) this.ev[this.evN] = e = { k, x, y, z, x2, y2, z2, a, b, id, o, pts: null };
    else { e.k = k; e.x = x; e.y = y; e.z = z; e.a = a; e.b = b; e.id = id; e.o = o; e.x2 = x2; e.y2 = y2; e.z2 = z2; e.pts = null; }
    this.evN++;
    return e;
  }
  note(p: number, n: Note, x = 0, y = 0): void {
    this.emit(EK.Note, x, y, 0, n, 0, 0, p);
  }

  /* ───────────── Entities ───────────── */

  make(def: Def, owner: number, x: number, y: number, dir: number): Ent {
    const e = new Ent(def), p = this.players[owner];
    e.id = this.nextId++;
    e.owner = owner;
    e.team = p.team;
    e.x = e.px = e.hx = e.lx = x;
    e.y = e.py = e.hy = e.ly = y;
    e.dir = e.pdir = dir;
    e.hp = e.hpm = def.hp * this.hpMul(p, def);
    e.gd = e.gdm = this.guardOf(p, def);
    e.size = sizeClass(def.r);
    e.born = this.tick;
    e.z = e.pz = this.baseZ(e);
    this.arm(e);
    this.ents.push(e);
    this.byId[e.id] = e;
    if (!this.cfg.fog && !def.stealth) e.seen = e.known = 255;
    e.seen |= 1 << e.team;
    return e;
  }

  /** (Re)create weapon state, also after an upgrade. */
  arm(e: Ent): void {
    e.wp = e.def.weapons.map(() => ({ dir: e.dir, pdir: e.dir, rel: 10, bl: 0, gap: 0, tgt: 0, side: 0, last: -99, ax: 0, ay: 0, heat: 0 }));
    if (e.def.shield) {
      e.shm = e.def.shield.hp * this.players[e.owner].m.shield;
      e.sh = e.shm * 0.5;
    }
    if (e.def.sup) e.charge = 0;
  }

  hpMul(p: Player, d: Def): number {
    const t = p.best ? 1 + TRAINED * p.best[d.id] : 1;
    if (d.b) return p.m.hpB * t;
    if (d.arm === Arm.Air) return p.m.hpA * t;
    if (d.hero) return p.m.hpV * p.m.heroHp * heroHp(p.lvl);
    return t * (chip(d) && p.m.chips ? 1.5 : 1) * p.m.hpV * (d.giant ? p.m.hpG : 1) * (d.nav === Nav.Naval || d.nav === Nav.Hover ? p.m.hpN : 1);
  }

  /** Most its own shield can hold. */
  guardOf(p: Player, d: Def): number { return d.shell * (d.b ? p.m.guardB : p.m.guard) * (chip(d) && p.m.chips ? 1.5 : 1) * (d.hero ? p.m.heroHp * heroHp(p.lvl) : 1); }
  /** What the commander adds to every blow of his. */
  blow(p: Player, e: Ent): number { return (e.def.hero ? heroDmg(p.lvl) * p.m.heroDmg : 1) * (e.fierce > this.tick ? 1.14 : 1) * (p.best ? 1 + TRAINED * p.best[e.def.id] : 1); }
  /** In a fever everything is built and made twice as fast. */
  private pace(p: Player): number { return p.fever > this.tick ? FEVER : 1; }

  baseZ(e: Ent): number {
    const g = this.nav.height(e.x, e.y);
    if (e.def.nav === Nav.Air) return Math.max(g, 0) + (e.exit > 0 ? 0.2 : e.def.alt);
    if (e.def.nav === Nav.Naval || e.def.nav === Nav.Hover) return Math.max(g, LIQ_Y);
    if (e.def.b && e.def.site === Site.Water) return LIQ_Y;
    return g;
  }

  spawn(def: Def, owner: number, x: number, y: number, dir: number): Ent {
    const p = this.players[owner];
    if (def.nav !== Nav.Air && !this.nav.free(x, y, def.nav, p.team)) {
      const q = this.nav.nearest(x, y, def.nav, p.team, 12);
      if (q) { x = q.x; y = q.y; }
    }
    const e = this.make(def, owner, x, y, dir);
    if (p.m.vets && def.weapons.length) this.addXp(e, def.cost * 1.6);
    p.st.made++;
    return e;
  }

  place(def: Def, owner: number, bx: number, by: number, build: number): Ent {
    const e = this.make(def, owner, bx + def.w / 2, by + def.h / 2, HPI);
    e.bx = bx;
    e.by = by;
    e.build = build;
    e.since = this.tick;
    if (build < 1) { e.hp = e.hpm * 0.06; e.sh = e.gd = 0; }
    this.nav.occupy(bx, by, def.w, def.h, e.id, e.team, def.gate);
    if (def.site === Site.Ore) this.oreUse[this.siteAt(this.map.ores, e.x, e.y)] = e.id;
    if (def.site === Site.Vent) this.ventUse[this.siteAt(this.map.vents, e.x, e.y)] = e.id;
    return e;
  }

  siteAt(a: { x: number; y: number }[], x: number, y: number): number {
    for (let i = 0; i < a.length; i++) if (Math.abs(a[i].x - x) < 0.6 && Math.abs(a[i].y - y) < 0.6) return i;
    return -1;
  }

  /** Placement rules. Returns 0 when fine, otherwise the reason. */
  canPlace(def: Def, bx: number, by: number, owner: number, skip = 0): number {
    const { nav } = this, w = nav.w, p = this.players[owner];
    if (bx < 2 || by < 2 || bx + def.w > w - 2 || by + def.h > nav.h - 2) return 1;
    const vis = this.fog.exp[p.team];
    if (def.site === Site.Ore) {
      const i = this.siteAt(this.map.ores, bx + def.w / 2, by + def.h / 2);
      if (i < 0) return 2;
      if (this.oreUse[i] && this.oreUse[i] !== skip) return 3;
    } else if (def.site === Site.Vent) {
      const i = this.siteAt(this.map.vents, bx + def.w / 2, by + def.h / 2);
      if (i < 0) return 2;
      if (this.ventUse[i] && this.ventUse[i] !== skip) return 3;
    }
    let shore = false;
    for (let y = by; y < by + def.h; y++) for (let x = bx; x < bx + def.w; x++) {
      const i = y * w + x;
      if (nav.occ[i] && nav.occ[i] !== skip) return 3;
      if (this.cfg.fog && !vis[i]) return 4;
      if (def.site === Site.Water) { if (nav.liq[i] === 0) return 1; }
      else if (nav.liq[i] || nav.slope[i] > 0.3 || nav.tb[0][i]) return 1;
    }
    if (def.site === Site.Water) {
      if (this.slag) return 1;
      for (let y = by - 3; y < by + def.h + 3 && !shore; y++) for (let x = bx - 3; x < bx + def.w + 3; x++)
        if (x > 0 && y > 0 && x < w && y < nav.h && !nav.tb[0][y * w + x]) { shore = true; break; }
      if (!shore) return 1;
    }
    if (this.life && onLab(this, bx + def.w / 2, by + def.h / 2, def.w / 2)) return 3;
    if (def.site === Site.Any && !def.wall) {
      // Keep ore and vents free, and leave a lane around bigger buildings.
      for (const a of [this.map.ores, this.map.vents]) for (const o of a) {
        const m = a === this.map.ores ? 1 : 1.5;
        if (o.x + m > bx && o.x - m < bx + def.w && o.y + m > by && o.y - m < by + def.h) return 3;
      }
      if (def.w > 1) for (let y = by - 1; y <= by + def.h; y++) for (let x = bx - 1; x <= bx + def.w; x++) {
        const o = nav.occ[y * w + x];
        if (!o || o === skip) continue;
        const t = this.byId[o];
        if (t && !t.def.wall && t.def.w > 1) return 3;
      }
    }
    if (p.turf && RACES[def.race].beacon === def.key) {
      // An obelisk comes down wherever its people look right now; the computer has to know the place at least.
      if (this.cfg.fog && p.kind === 'human' && !this.fog.vis[p.team][Math.floor(by + def.h / 2) * w + Math.floor(bx + def.w / 2)]) return 6;
      return 0;
    }
    if (p.turf && (def.site === Site.Any || RACES[def.race].fade)) for (let y = by; y < by + def.h; y++) for (let x = bx; x < bx + def.w; x++) if (!p.turf[y * w + x]) return 5;
    return 0;
  }

  /** Ground a race has made its own. It spreads slowly from every finished building. */
  spread(): void {
    const { w, h } = this.map;
    for (const p of this.players) {
      const g = p.turf;
      if (!g) continue;
      g.fill(0);
      for (const e of this.ents) {
        if (e.owner !== p.id || !e.def.reach || e.build < 1 || e.dead) continue;
        const R = Math.min(e.def.reach * p.m.reach, 2 + ((this.tick - e.since) / TPS) * 0.7), r2 = R * R;
        const y1 = Math.min(h - 1, Math.floor(e.y + R)), x1 = Math.min(w - 1, Math.floor(e.x + R));
        for (let y = Math.max(0, Math.floor(e.y - R)); y <= y1; y++) for (let x = Math.max(0, Math.floor(e.x - R)); x <= x1; x++) {
          const dx = x + 0.5 - e.x, dy = y + 0.5 - e.y;
          if (dx * dx + dy * dy <= r2) g[y * w + x] = 1;
        }
      }
    }
    this.shade();
  }
  /** Which buildings have lost the light they live from. */
  private shade(): void { for (const e of this.ents) if (e.def.b) e.dark = RACES[e.def.race].fade && !e.def.reach && !e.def.wall && !this.home(e); }
  /** Does it stand on its own ground? */
  home(e: Ent): boolean { const g = this.players[e.owner].turf; return g !== null && e.def.race === this.players[e.owner].race && g[Math.floor(e.y) * this.map.w + Math.floor(e.x)] === 1; }

  /** It is simply not there any more: no blast, no wreck, nobody's victory. */
  gone(t: Ent): void {
    if (t.dead) return;
    t.dead = true;
    this.byId[t.id] = undefined;
    const d = t.def;
    if (!d.b) return;
    this.nav.occupy(t.bx, t.by, d.w, d.h, 0, -1, false);
    for (let i = 0; i < this.oreUse.length; i++) if (this.oreUse[i] === t.id) this.oreUse[i] = 0;
    for (let i = 0; i < this.ventUse.length; i++) if (this.ventUse[i] === t.id) this.ventUse[i] = 0;
  }

  kill(t: Ent, src: Ent | null, owner: number, quiet = false): void {
    if (t.dead) return;
    // Headquarters of whoever has a second life stand up once more, under a dome.
    if (t.def.hq && owner >= 0 && this.players[t.owner].gift.second && !this.players[t.owner].reborn && this.players[t.owner].alive) {
      const p = this.players[t.owner];
      p.reborn = true;
      t.hp = t.hpm * 0.6; t.gd = t.gdm;
      this.zones.push({ k: 'stit', x: t.x, y: t.y, r: 6.5, t: 14 * TPS, t0: 14 * TPS, owner: p.id, team: p.team, hp: 5200, a: 0, n: 0 });
      this.emit(EK.Phoenix, t.x, t.y, t.z, 0, 0, t.id, p.id);
      return;
    }
    this.gone(t);
    const d = t.def, tp = this.players[t.owner];
    // Whoever was raised is worth little, a truck as much as what it carries.
    const val = t.load >= 0 && t.paid ? d.cost + DEFS[t.load].cost * 0.8 : d.cost * (d.b ? t.build : t.ebb > 0 ? 0.2 : 1);
    if (!t.ebb) tp.st.lost++;
    tp.st.lv += val;
    const kp = owner >= 0 ? this.players[owner] : null;
    if (kp && kp.team !== t.team) {
      kp.st.killed++;
      kp.st.kv += val;
      if (src) kp.deeds[src.def.id] = (kp.deeds[src.def.id] ?? 0) + val;
      const gain = (d.hero ? 350 + 200 * tp.lvl : val) * (this.cfg.mode === 'preziti' ? 0.55 : 1);
      learn(this, kp, t, gain);
      // The partner learns from the same battle.
      for (const q of this.players) if (q.team === kp.team && q !== kp) learn(this, q, t, gain * 0.6);
      if (kp.m.loot > 0) { kp.metal += val * kp.m.loot; }
      if (src && !src.dead) this.addXp(src, val);
    }
    this.emit(EK.Death, t.x, t.y, t.z, d.id, t.dir, t.id, t.owner, quiet ? 1 : 0, t.build);
    if (d.hero) fallen(this, t);
    else if (!quiet) fee(this, t, val);
    // Drones fall when nobody leads them any more.
    if (d.brood && KEY[d.brood.key].nav === Nav.Air) for (const o of this.ents) if (o.mom === t.id && !o.dead) this.kill(o, null, -1);
    if (quiet) return;
    if (this.rusts && !d.b && !d.wild && !t.ebb) souls(this, t);
    if (d.crash) crash(this, t);
    // The raised leave nothing behind, and nobody shall touch what is left of a commander.
    if (t.ebb > 0 || d.hero) return;
    if (d.split) this.shatter(t);
    const load = d.weapons[0];
    if (load?.kami) {
      // Shot before it got there: half the bang, still dangerous to those who stand close.
      this.emit(EK.Boom, t.x, t.y, t.z + 0.3, load.splash * 0.8, 1);
      area(this, t.x, t.y, load.splash * 0.8, load.dmg * 0.4, load.type, t.team, t.owner, null, false);
      if (load.burn) addFire(this, t.x, t.y, load.splash * 0.6, load.burn * 0.7, 3 * tp.m.pool, t.owner, t.team, 1);
      return;
    }
    const share = d.wall ? 0 : d.b ? 0.25 : 0.4;
    const m = val * share, liq = this.nav.height(t.x, t.y) < LIQ_Y;
    if (m >= 8 && !liq) {
      const q: Wreck = {
        id: this.nextId++, x: t.x, y: t.y, z: this.nav.height(t.x, t.y), dir: t.dir, def: d.id, owner: t.owner, metal: m, max: m, t: this.tick,
        life: (d.giant ? 400 : 140) * TPS,
      };
      if (d.again && !t.back) { q.up = this.tick + d.again.after * TPS; q.share = d.again.share; }
      this.wrecks.push(q);
    }
    if (d.boom > 0 && (t.build >= 1 || !d.b)) this.blast(t.x, t.y, d.boom, d.giant ? 700 : 420, t.team, t.id);
  }

  /** It falls apart and the pieces fight on. */
  private shatter(t: Ent): void {
    const s = t.def.split!, d = KEY[s.key], p = this.players[t.owner], n = s.n + (chip(d) ? p.m.chips : 0), to = t.orders.find(o => o.t === OT.AMove || o.t === OT.Patrol);
    for (let i = 0; i < n; i++) {
      const a = t.dir + (i / n) * 2 * PI + 0.5, u = this.make(d, t.owner, t.x, t.y, a), q = this.nav.nearest(t.x + cos(a) * (0.5 + t.def.r * 0.7), t.y + sin(a) * (0.5 + t.def.r * 0.7), d.nav, t.team, 4);
      if (q) { u.x = u.px = u.hx = u.lx = q.x; u.y = u.py = u.hy = u.ly = q.y; }
      u.z = u.pz = this.baseZ(u);
      if (to) u.orders.push({ ...to });
    }
    this.emit(EK.Split, t.x, t.y, t.z, t.def.id, n, t.id, t.owner);
  }

  /** Explosion that hurts everyone. */
  blast(x: number, y: number, r: number, dmg: number, _team: number, skip: number): void {
    this.emit(EK.Boom, x, y, this.nav.height(x, y) + 0.5, r, 1);
    for (const o of this.around(x, y, r + 2.5)) {
      if (o.id === skip || o.dead || (o.def.nav === Nav.Air && !o.def.b)) continue;
      const d = this.edge(o, x, y);
      if (d < r) this.hurt(o, dmg * (1 - (0.7 * d) / r), Dmg.HE, null, -1);
    }
  }

  addXp(e: Ent, v: number): void {
    if (!e.def.weapons.length || e.rank >= 3 || e.def.hero) return;
    e.xp += v;
    const c = e.def.cost;
    const r = e.xp >= c * 8 ? 3 : e.xp >= c * 3.5 ? 2 : e.xp >= c * 1.4 ? 1 : 0;
    if (r > e.rank) {
      e.rank = r;
      this.emit(EK.Rank, e.x, e.y, e.z, r, 0, e.id, e.owner);
    }
  }

  hurt(t: Ent, raw: number, type: Dmg, src: Ent | null, owner: number): void {
    if (t.dead) return;
    let d = raw * DMG_TABLE[type][t.def.arm];
    if (t.rank) d *= 1 - t.rank * 0.07;
    if (t.def.b) d *= t.build < 1 ? 1.25 * this.heat : this.heat;
    // Most of what is solid flies through a ghost; rust makes every blow hurt more.
    if (t.def.mist < 1 && type !== Dmg.Laser && type !== Dmg.Flame && type !== Dmg.Arc && type !== Dmg.Acid) d *= t.def.mist;
    if (t.rust > 0 && t.gd <= 0) d *= 1.15;
    if (t.firm > this.tick) d *= 0.68;
    if (t.veil > this.tick) d *= 0.5;
    if (src && src !== t && (src.leech > this.tick || src.rage > this.tick) && !src.dead) src.hp = Math.min(src.hpm, src.hp + d * (src.rage > this.tick ? 0.35 : 0.16));
    if (t.gd > 0) {
      // Light takes the blow first and scatters bullets; a diamond throws part of it back.
      if (t.def.mirror && src && !src.dead && src.team !== t.team) this.hurt(src, raw * t.def.mirror, type, null, t.owner);
      if (t.dead) return;
      if (type === Dmg.Bullet) d *= 0.83;
      const q = Math.min(t.gd, d);
      t.gd -= q;
      t.hp -= d - q;
      if (t.gd <= 0) this.emit(EK.Crack, t.x, t.y, t.z + t.def.tall * 0.5, t.def.id, 0, t.id, t.owner);
    } else t.hp -= d;
    t.hit = this.tick;
    if (src) t.hitBy = src.id;
    if (owner >= 0) {
      const p = this.players[owner];
      if (p.team !== t.team) p.st.dmg += d;
    }
    const tp = this.players[t.owner];
    if (this.tick - tp.under > 9 * TPS && (t.def.b || t.def.giant || tp.kind === 'human')) {
      tp.under = this.tick;
      this.emit(EK.Under, t.x, t.y, t.z, t.def.b ? 1 : 0, 0, t.id, t.owner);
    }
    if (t.hp <= 0) this.kill(t, src, owner);
  }

  /** Distance from a point to the edge of an entity. */
  edge(t: Ent, x: number, y: number): number {
    if (t.def.b) {
      const dx = Math.max(Math.abs(t.x - x) - t.def.w / 2, 0), dy = Math.max(Math.abs(t.y - y) - t.def.h / 2, 0);
      return Math.sqrt(dx * dx + dy * dy);
    }
    return Math.max(0, dist(t.x, t.y, x, y) - t.def.r);
  }

  /* ───────────── Spatial grid ───────────── */

  grid(): void {
    const { gs, gw, gh, ents, gi } = this;
    gs.fill(0);
    const n = ents.length;
    gi.length = n;
    for (let i = 0; i < n; i++) {
      const e = ents[i];
      gs[clamp(Math.floor(e.y / GS), 0, gh - 1) * gw + clamp(Math.floor(e.x / GS), 0, gw - 1) + 1]++;
    }
    for (let i = 1; i < gs.length; i++) gs[i] += gs[i - 1];
    // Fill from the back so that the starts end up in place.
    for (let i = n - 1; i >= 0; i--) {
      const e = ents[i], c = clamp(Math.floor(e.y / GS), 0, gh - 1) * gw + clamp(Math.floor(e.x / GS), 0, gw - 1);
      gi[--gs[c + 1]] = e;
    }
    // gs[c+1] now holds the start of cell c.
  }
  /** All entities whose centre is within r. */
  around(x: number, y: number, r: number): Ent[] {
    const o: Ent[] = [], { gs, gi, gw, gh } = this;
    const x0 = clamp(Math.floor((x - r) / GS), 0, gw - 1), x1 = clamp(Math.floor((x + r) / GS), 0, gw - 1);
    const y0 = clamp(Math.floor((y - r) / GS), 0, gh - 1), y1 = clamp(Math.floor((y + r) / GS), 0, gh - 1);
    for (let b = y0; b <= y1; b++) {
      const s = gs[b * gw + x0 + 1], t = b * gw + x1 + 2 < gs.length ? gs[b * gw + x1 + 2] : gi.length;
      for (let i = s; i < t; i++) {
        const e = gi[i], dx = e.x - x, dy = e.y - y;
        if (dx * dx + dy * dy <= r * r) o.push(e);
      }
    }
    return o;
  }

  /* ───────────── Economy ───────────── */

  /** Population, power and building counts, recomputed every tick. */
  count(): void {
    for (const p of this.players) {
      p.sup = p.dem = p.pop = p.hq = p.home = 0;
      p.cnt.fill(0);
      p.all.fill(0);
    }
    for (const e of this.ents) {
      const p = this.players[e.owner], d = e.def;
      // Whatever a giant makes on the way does not take anybody's place.
      if (!e.mom && !e.ebb) p.pop += d.pop;
      p.all[d.id]++;
      if (e.build < 1) continue;
      p.cnt[d.id]++;
      if (d.hq) { p.hq++; p.home = e.id; }
      if (d.power > 0) p.sup += d.power * p.m.power;
      else p.dem -= d.power;
    }
    for (const p of this.players) p.eff = p.sup >= p.dem ? 1 : Math.max(0.25, p.sup / p.dem);
  }

  job(k: JK | number, e: Ent, t: Ent | null, rate: number, cost: number): void {
    const j = this.jobs[this.jobN];
    if (!j) this.jobs[this.jobN] = { k, e, t, rate, cost, p: e.owner };
    else { j.k = k; j.e = e; j.t = t; j.rate = rate; j.cost = cost; j.p = e.owner; }
    this.jobN++;
  }
  /** Builder works on a site. */
  jobSite(e: Ent, t: Ent): void {
    this.job(JK.Site, e, t, (e.def.bp * this.players[e.owner].m.build * this.pace(this.players[e.owner])) / (t.def.time * TPS), this.price(this.players[t.owner], t.def));
  }
  jobRepair(e: Ent, t: Ent, hps: number): void {
    this.job(JK.Repair, e, t, hps / TPS, (t.def.cost / t.hpm) * 0.22);
  }

  /** Metal per second from one building right now. */
  yields(e: Ent): number {
    const p = this.players[e.owner], d = e.def, g = d.ripen;
    return d.income * p.rate * (d.power < 0 ? p.eff : 1) * (d.site === Site.Ore ? p.m.ore : 1) * (g ? 1 + (g.to - 1) * this.ripe(e) : 1);
  }
  /** How far a geode has grown, 0 to 1. */
  ripe(e: Ent): number { const g = e.def.ripen; return g ? Math.min(1, ((this.tick - e.since) / (g.sec * TPS)) * this.players[e.owner].m.ripe) : 0; }

  private economy(): void {
    const np = this.players.length, want = new Array<number>(np).fill(0), ratio = new Array<number>(np).fill(1);
    for (const p of this.players) p.inc = 0;
    for (const e of this.ents) {
      if (e.def.income > 0 && e.build >= 1 && e.emp <= 0 && !e.dark && !e.fold) this.players[e.owner].inc += this.yields(e);
    }
    for (const p of this.players) { p.inc = Math.min(p.inc, p.top); p.metal += p.inc / TPS; p.st.metal += p.inc / TPS; }
    for (let i = 0; i < this.jobN; i++) { const j = this.jobs[i]; want[j.p] += j.rate * j.cost; }
    for (let i = 0; i < np; i++) {
      const p = this.players[i];
      ratio[i] = want[i] > p.metal ? Math.max(0, p.metal / want[i]) : 1;
      p.spend += (want[i] * TPS * ratio[i] - p.spend) * 0.06;
    }
    for (let i = 0; i < this.jobN; i++) {
      const j = this.jobs[i], p = this.players[j.p], e = j.e, r = j.rate * ratio[j.p];
      if (r <= 0) continue;
      p.metal -= r * j.cost;
      switch (j.k) {
        case JK.Site: {
          const t = j.t!;
          if (t.dead || t.build >= 1) break;
          const step = Math.min(r, 1 - t.build);
          t.build += step;
          t.hp = Math.min(t.hpm, t.hp + t.hpm * 0.94 * step);
          if (t.build >= 0.9999) {
            t.build = 1;
            t.since = this.tick;
            t.gd = t.gdm * 0.5;
            // Brought from elsewhere: as battered as it was.
            if (t.paid) { t.paid = false; t.hp = t.hpm * Math.max(0.04, t.lhp); } else p.st.built++;
            this.emit(EK.Built, t.x, t.y, t.z, t.def.id, 0, t.id, t.owner);
            this.offer(this.players[t.owner]);
          }
          break;
        }
        case JK.Prod:
          e.prog += r;
          if (e.prog >= 1) this.produce(e);
          break;
        case JK.Morph:
          e.morph += r;
          if (e.morph >= 1) this.finishMorph(e);
          break;
        case JK.Dev:
          p.devP += r;
          if (p.devP >= 1) this.developed(p, e);
          break;
        case JK.Charge:
          if (e.charge < 1) {
            e.charge = Math.min(1, e.charge + r);
            if (e.charge >= 1 && e.def.sup !== 'destnik') this.note(e.owner, Note.Ready, e.x, e.y);
          }
          break;
        case JK.Repair: {
          const t = j.t!;
          if (!t.dead) t.hp = Math.min(t.hpm, t.hp + r);
          break;
        }
      }
    }
    this.jobN = 0;
  }

  /** What this player pays for one order. */
  price(p: Player, d: Def): number {
    return d.cost * d.litter * (d.giant ? p.m.costG : d.b && !d.hq && (d.wall || d.weapons.length > 0) ? p.m.costT : d.b ? 1 : p.m.costV);
  }

  private produce(e: Ent): void {
    const d = DEFS[e.q.shift()!], p = this.players[e.owner];
    e.prog = 0;
    if (e.rep) e.q.push(d.id);
    if (RACES[p.race].warp && this.warp(e, d, p)) return;
    // Leave through the side that is open, south first so the player sees it.
    const sides: [number, number, number][] = [[0, 1, HPI], [1, 0, 0], [-1, 0, PI], [0, -1, -HPI]];
    let best = sides[0];
    if (d.nav !== Nav.Air) for (const s of sides) {
      const ox = e.x + s[0] * (e.def.w / 2 + 1), oy = e.y + s[1] * (e.def.h / 2 + 1);
      if (this.nav.free(ox, oy, d.nav, e.team)) { best = s; break; }
    }
    const air = d.nav === Nav.Air;
    for (let k = 0; k < d.litter; k++) this.roll(e, d, p, best, air, d.litter > 1 ? (k - (d.litter - 1) / 2) * d.r * 2.3 : 0);
  }

  /** Machines of light appear at the obelisk nearest to where they shall gather. False when the works itself is the nearest. */
  private warp(e: Ent, d: Def, p: Player): boolean {
    if (e.rx < 0) return false;
    let b: Ent | null = null, bd = dist(e.x, e.y, e.rx, e.ry) - 3;
    for (const o of this.ents) {
      if (o.owner !== e.owner || !o.def.reach || o.build < 1 || o.dead || o.emp > 0) continue;
      const g = dist(o.x, o.y, e.rx, e.ry);
      if (g < bd) { bd = g; b = o; }
    }
    if (!b) return false;
    e.made++;
    const n = e.made % 13, a0 = atan2(e.ry - b.y, e.rx - b.x), a = a0 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.42, R = (b.def.b ? b.def.w / 2 : b.def.r) + d.r + 0.9, air = d.nav === Nav.Air;
    let x = b.x + cos(a) * R, y = b.y + sin(a) * R;
    if (!air) { const q = this.nav.nearest(x, y, d.nav, e.team, 6); if (!q) return false; x = q.x; y = q.y; }
    const u = this.make(d, e.owner, x, y, a0);
    u.exit = 14;
    u.pt = 0;
    u.z = u.pz = this.baseZ(u);
    if (p.m.vets && d.weapons.length) this.addXp(u, d.cost * 1.6);
    p.st.made++;
    const k = e.made % 21, r = 0.75 * Math.sqrt(k) * (1 + d.r), o = order(d.weapons.length ? OT.AMove : OT.Move, e.rx + cos(k * 2.4) * r, e.ry + sin(k * 2.4) * r);
    o.gx = e.rx; o.gy = e.ry; o.a = 6;
    u.orders.push(o);
    this.emit(EK.Made, x, y, u.z, d.id, 0, u.id, e.owner, b.x, b.y, b.z + b.def.tall * 0.8);
    return true;
  }

  /** One new machine drives out of the gate, a little to the side when there are more of them. */
  private roll(e: Ent, d: Def, p: Player, best: readonly number[], air: boolean, side: number): void {
    const u = this.make(d, e.owner, e.x + best[0] * 0.6 - best[1] * side, e.y + best[1] * 0.6 + best[0] * side, best[2]);
    const len = e.def.w / 2 + d.r + 0.6 - 0.6;
    u.exit = Math.ceil((len / Math.max(1.3, d.speed)) * TPS);
    u.pt = Math.max(1.3, d.speed);
    if (air) { u.exit = 24; u.z = u.pz = this.nav.height(e.x, e.y) + e.def.tall * 0.6; }
    if (p.m.vets && d.weapons.length) this.addXp(u, d.cost * 1.6);
    p.st.made++;
    e.made++;
    const n = e.made % 21, a = n * 2.4, r = 0.75 * Math.sqrt(n) * (1 + d.r);
    if (e.rx >= 0) {
      const o = order(d.weapons.length ? OT.AMove : OT.Move, e.rx + cos(a) * r, e.ry + sin(a) * r);
      o.gx = e.rx; o.gy = e.ry; o.a = 6;
      u.orders.push(o);
    } else {
      const o = order(OT.Move, u.x + best[0] * (len + 2.5) + cos(a) * r * 0.8, u.y + best[1] * (len + 2.5) + sin(a) * r * 0.8);
      o.a = 4;
      u.orders.push(o);
    }
    this.emit(EK.Made, e.x, e.y, e.z, d.id, 0, u.id, e.owner);
  }

  private finishMorph(e: Ent): void {
    const f = e.hp / e.hpm, d = DEFS[e.morphTo], p = this.players[e.owner];
    e.def = d;
    e.hpm = d.hp * this.hpMul(p, d);
    e.hp = e.hpm * f;
    const g = e.gdm ? e.gd / e.gdm : 1;
    e.gdm = this.guardOf(p, d);
    e.gd = e.gdm * g;
    e.morph = e.morphTo = -1;
    this.arm(e);
    p.st.built++;
    this.emit(EK.Morph, e.x, e.y, e.z, d.id, 0, e.id, e.owner);
  }

  refreshMods(p: Player): void {
    p.m = basis(this, p);
    for (const i of p.perks) PERKS[i].mod?.(p.m);
    for (const e of this.ents) {
      if (e.owner !== p.id) continue;
      const m = e.def.hp * this.hpMul(p, e.def) * (1 + e.fat * (e.def.bulge?.hp ?? 0));
      if (Math.abs(m - e.hpm) > 0.01) { e.hp = (e.hp / e.hpm) * m; e.hpm = m; }
      if (e.def.shield) e.shm = e.def.shield.hp * p.m.shield;
      if (e.def.shell) { const g = this.guardOf(p, e.def); if (Math.abs(g - e.gdm) > 0.01) { e.gd = e.gdm ? (e.gd / e.gdm) * g : g; e.gdm = g; } }
    }
  }

  /** Can this player build or produce it now? */
  allowed(p: Player, d: Def): boolean {
    return p.open[d.id] === 1;
  }

  /* ───────────── Development ───────────── */

  labsOf(team: number): number { let n = 0; if (this.life) for (const l of this.life.labs) if (l.team === team) n++; return n; }

  /** The first works stands, or the main direction is far enough: time to choose. */
  offer(p: Player): void {
    if (p.kind === 'horde' || p.draw.length || p.side >= 0) return;
    if (p.main < 0 ? !this.ents.some(e => e.owner === p.id && e.def.b && e.build >= 1 && !e.def.hq && e.def.builds.length > 0) : p.got.length < SECOND) return;
    drawPaths(this, p);
    if (p.draw.length) this.emit(EK.Offer, p.sx, p.sy, 0, p.main < 0 ? 0 : 1, 0, 0, p.id);
  }
  /** One step at a time; metal flows in while it runs. */
  private develop(): void {
    for (const p of this.players) {
      if (p.devW < 0 || !p.alive) continue;
      const d = devOf(p), hq = this.byId[p.home];
      if (d && hq) this.job(JK.Dev, hq, null, devRate(this, p) / (d.time * TPS), d.cost);
    }
  }
  private developed(p: Player, hq: Ent): void {
    const d = devOf(p)!, w = p.devW;
    (w ? p.got2 : p.got).push(p.devA);
    p.devW = -1;
    p.devP = p.devF = 0;
    refreshTree(this, p);
    this.refreshMods(p);
    this.emit(EK.Tech, hq.x, hq.y, hq.z, d.perk.id, w, hq.id, p.id);
    this.offer(p);
  }
  /** What the building turns into by itself at the present level of the base. */
  grown(e: Ent): Def | null {
    const p = this.players[e.owner], g = p.kind === 'horde' ? undefined : RACES[p.race].grow[e.def.key];
    return g && p.stage >= g.at ? KEY[g.to] : null;
  }

  private thinkBuilding(e: Ent): void {
    if (e.emp > 0) return;
    const p = this.players[e.owner], d = e.def;
    if (e.dark) return;
    if (e.build < 1) {
      if (e.paid) this.job(JK.Site, e, e, p.m.haul / (FOLD * TPS), 0);
      else if (RACES[d.race].way !== 'stavi') this.job(JK.Site, e, e, (p.m.build * this.pace(p)) / (d.time * TPS), this.price(p, d));
      return;
    }
    if (e.fold > 0) { e.fold += p.m.haul; if (e.fold >= FOLD * TPS) this.pack(e, p); return; }
    // Halls and mines grow with the base, free of charge and without stopping; one after another, so that it runs through the base like a wave.
    const self = e.morph >= 0 ? !d.up.includes(DEFS[e.morphTo].key) : false;
    if (e.morph < 0 && (this.tick + e.id * 13) % 60 === 0) { const g = this.grown(e); if (g) { e.morph = 0; e.morphTo = g.id; } }
    if (e.morph >= 0) {
      const t = DEFS[e.morphTo];
      this.job(JK.Morph, e, null, (p.m.build * 1.4 * this.pace(p)) / (t.time * TPS), self ? 0 : this.price(p, t));
    }
    if (e.q.length && (e.morph < 0 || self)) {
      const u = DEFS[e.q[0]];
      if (p.pop + u.pop * u.litter > p.cap) {
        if ((this.tick + e.id) % (TPS * 12) === 0) this.note(e.owner, Note.Cap);
      } else {
        this.job(JK.Prod, e, null, (p.eff * p.m.prod * d.pace * this.pace(p)) / (u.time * TPS), this.price(p, u));
      }
    }
    if (d.sup && e.charge < 1 && e.beam <= 0) this.job(JK.Charge, e, null, p.eff / (d.charge * TPS), d.shot);
  }

  /* ───────────── Tick ───────────── */

  step(cmds: readonly { p: number; c: Cmd }[]): void {
    this.evN = 0;
    this.tick++;
    this.nav.newTick();
    this.count();
    for (const c of cmds) this.apply(c.p, c.c);
    for (const e of this.ents) {
      e.px = e.x; e.py = e.y; e.pz = e.z; e.pdir = e.dir;
      for (const s of e.wp) s.pdir = s.dir;
      if (e.emp > 0) e.emp--;
      if (e.cold > 0) e.cold--;
      if (e.mire > 0) e.mire--;
    }
    this.grid();
    if (this.tick % 10 === 0) this.watch();
    if (this.tick % 20 === 0) this.spread();
    if (this.tick >= HEAT_FROM * TPS && this.tick % (300 * TPS) === 0 && this.cfg.mode === 'bitva') this.emit(EK.Heat, 0, 0, 0, Math.round(this.heat * 100 - 100));
    this.domes.length = 0;
    for (const e of this.ents) {
      if (e.def.b) this.thinkBuilding(e);
      else think(this, e);
      const s = e.def.shield;
      if (s && e.build >= 1) {
        const p = this.players[e.owner];
        if (e.shOff > 0) { if (--e.shOff === 0) e.sh = e.shm * 0.3; }
        else e.sh = Math.min(e.shm, e.sh + (s.regen * p.m.shield * (e.def.power < 0 ? (p.eff < 0.6 ? -1.5 : p.eff) : 1)) / TPS);
        if (e.sh < 0) e.sh = 0;
        if (e.sh > 0 && e.shOff <= 0 && e.emp <= 0) this.domes.push({ e, x: e.x, y: e.y, z: e.z, r: s.r, team: e.team, zone: null });
      }
    }
    for (const z of this.zones) if (z.k === 'stit') this.domes.push({ e: null, x: z.x, y: z.y, z: this.nav.height(z.x, z.y), r: z.r, team: z.team, zone: z });
    this.develop();
    this.economy();
    moveAll(this);
    weapons(this);
    shots(this);
    fires(this);
    if (this.tick % 5 === 0) { auras(this); feast(this); if (this.rusts) { raisers(this); grinders(this); } wither(this); }
    heroZones(this);
    powersTick(this);
    supersTick(this);
    heroTick(this);
    aidsTick(this);
    this.sweep();
    this.fog.update(this, this.tick);
    for (const p of this.players) if (p.ai && p.alive) aiTick(this, p);
    if (this.horde) hordeTick(this, this.horde);
    if (this.life) lifeTick(this);
    if (this.clash && this.tick % TPS === 0) this.broken(this.clash);
    if (this.tick % 10 === 0) this.judge();
  }

  /** No battle for ever: from the twentieth minute every building gets weaker, an eighth of the damage more each minute. */
  get heat(): number { const m = this.cfg.mode === 'bitva' ? Math.max(0, this.tick / TPS - HEAT_FROM) / 60 : 0; return 1 + m / 8 + (m * m) / 200; }

  /** Places where somebody shoots at our homes, as team, x, y, attacker. A player's idle machines nearby come to help. */
  alarms: number[] = [];
  private watch(): void {
    this.alarms.length = 0;
    const used = new Set<number>();
    for (const e of this.ents) {
      if (!e.hitBy || this.tick - e.hit > 25 || e.dead) continue;
      const a = this.byId[e.hitBy], k = (e.team * 64 + (e.y >> 3)) * 64 + (e.x >> 3);
      if (used.has(k) || !a || a.dead || a.team === e.team || !(a.seen & (1 << e.team))) continue;
      let home = e.def.b;
      if (!home) for (const o of this.around(e.x, e.y, 10)) if (o.team === e.team && o.def.b && !o.def.wall) { home = true; break; }
      if (!home) continue;
      used.add(k);
      this.alarms.push(e.team, e.x, e.y, a.id);
    }
  }

  private sweep(): void {
    let n = 0;
    for (const e of this.ents) if (!e.dead) this.ents[n++] = e;
    this.ents.length = n;
    n = 0;
    for (const w of this.wrecks) if (w.metal > 0.5 && this.tick - w.t < w.life) this.wrecks[n++] = w;
    this.wrecks.length = n;
  }

  private judge(): void {
    if (this.winner >= 0) return;
    for (const p of this.players) {
      if (!p.alive || p.kind === 'horde') continue;
      let hq = false;
      for (const q of this.players) if (q.team === p.team && q.alive && this.hqOf(q) > 0) hq = true;
      if (!hq) this.defeat(p);
    }
    const teams = new Set<number>();
    for (const p of this.players) if (p.alive) teams.add(p.team);
    if (this.cfg.mode === 'preziti') {
      if (!this.players.some(p => p.alive && p.kind !== 'horde')) this.finish(7);
    } else if (teams.size <= 1) this.finish(teams.size ? [...teams][0] : 0);
  }
  /** An army that melted away does not come back when there is nothing to build a new one from. */
  private broken(q: NonNullable<World['clash']>): void {
    q.now = [0, 0];
    for (const e of this.ents) if (!e.dead && !e.def.b && !e.def.hero && !e.def.bp && e.def.weapons.length && e.team < 2) q.now[e.team] += (e.def.cost * (e.hp + e.gd)) / (e.hpm + e.gdm);
    for (let t = 0; t < 2; t++) { q.top[t] = Math.max(q.top[t], q.now[t]); q.low[t] = this.tick > 40 * TPS && q.now[t] < q.top[t] * BROKEN ? q.low[t] + 1 : 0; }
    const a = q.low[0] >= 8, b = q.low[1] >= 8;
    if (this.winner >= 0 || (!a && !b)) return;
    const t = a && b ? (q.now[0] * q.top[1] < q.now[1] * q.top[0] ? 0 : 1) : a ? 0 : 1;
    for (const p of this.players) if (p.team === t && p.alive) this.defeat(p);
  }
  private hqOf(p: Player): number {
    let n = 0;
    for (const e of this.ents) if (e.owner === p.id && e.def.hq) n++;
    return n;
  }
  finish(team: number): void {
    this.winner = team;
    this.endAt = this.tick;
    this.emit(EK.Over, 0, 0, 0, team);
  }
  defeat(p: Player): void {
    p.alive = false;
    for (const e of this.ents) if (e.owner === p.id && !e.dead) this.kill(e, null, -1, e.def.wall);
  }

  /* ───────────── Buildings on wheels ───────────── */

  /** A truck leaves the junkyard with a new building, or with a whole line of barricades. */
  private haul(p: Player, d: Def, x: number, y: number, cells: [number, number][] | null = null): void {
    const hq = this.byId[p.home];
    if (d.race !== p.race || d.hidden || !hq) return;
    const why = cells ? 0 : this.canPlace(d, x, y, p.id);
    // Nobody has been there yet: it will see when it gets there.
    if (why && why !== 4) { this.note(p.id, Note.NoSpace, x + d.w / 2, y + d.h / 2); return; }
    let n = 0;
    for (const e of this.ents) if (e.owner === p.id && e.load >= 0 && !e.paid) n++;
    if (n >= TRUCKS) { this.note(p.id, Note.Trucks); return; }
    if (p.metal < 5) { this.note(p.id, Note.NoMetal); return; }
    // Out through the side nearest to where it goes.
    const T = KEY.tahac, tx = x + d.w / 2, ty = y + d.h / 2;
    let a = HPI, bd = 1e9;
    for (let i = 0; i < 4; i++) {
      const q = i * HPI, ox = hq.x + cos(q) * (hq.def.w / 2 + 1), oy = hq.y + sin(q) * (hq.def.w / 2 + 1), g = dist(ox, oy, tx, ty) + (this.nav.free(ox, oy, T.nav, p.team) ? 0 : 500);
      if (g < bd) { bd = g; a = q; }
    }
    const u = this.make(T, p.id, hq.x + cos(a) * 0.6, hq.y + sin(a) * 0.6, a);
    u.exit = Math.ceil(((hq.def.w / 2 + T.r) / T.speed) * TPS);
    u.pt = T.speed;
    u.load = d.id;
    for (const [cx, cy] of cells ?? [[x, y]]) u.orders.push(order(OT.Build, cx, cy, 0, d.id));
    this.emit(EK.Pack, hq.x, hq.y, hq.z, d.id, 0, u.id, p.id);
  }

  /** It is folded: a truck takes its place and drives off with it. */
  private pack(e: Ent, p: Player): void {
    const d = e.def, cx = e.fx + d.w / 2, cy = e.fy + d.h / 2;
    if (e.q.length && e.prog > 0) p.metal += e.prog * this.price(p, DEFS[e.q[0]]);
    this.gone(e);
    const u = this.make(KEY.tahac, e.owner, e.x, e.y, atan2(cy - e.y, cx - e.x));
    u.load = d.id; u.paid = true; u.lhp = e.hp / e.hpm;
    u.xp = e.xp; u.rank = e.rank; u.q = e.q; u.rep = e.rep; u.rx = e.rx; u.ry = e.ry;
    u.orders.push(order(OT.Build, e.fx, e.fy, 0, d.id));
    this.emit(EK.Pack, e.x, e.y, e.z, d.id, 1, u.id, e.owner);
  }

  /** The truck unfolds what it carries. */
  unload(e: Ent, x: number, y: number): void {
    const d = DEFS[e.load], t = this.place(d, e.owner, x, y, 0.001);
    if (e.paid) { t.paid = true; t.lhp = e.lhp; t.xp = e.xp; t.rank = e.rank; t.q = e.q; t.rep = e.rep; t.rx = e.rx; t.ry = e.ry; }
    this.emit(EK.Place, t.x, t.y, t.z, d.id, 0, t.id, e.owner);
    // One truck puts up a whole line of barricades.
    if (d.wall && e.orders.length > 1) return;
    e.q = [];
    this.gone(e);
  }

  /** The nearest free ground for a building whose place somebody took meanwhile. */
  beside(d: Def, x: number, y: number, owner: number): [number, number] | null {
    for (let r = 1; r <= 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && !this.canPlace(d, x + i, y + j, owner)) return [x + i, y + j];
    return null;
  }

  /* ───────────── Commands ───────────── */

  /** A building starts to crystallise by itself. */
  private conjure(p: Player, d: Def, x: number, y: number): void {
    if (d.race !== p.race || d.hidden) return;
    const why = this.canPlace(d, x, y, p.id);
    if (why) { if (!d.wall) this.note(p.id, why === 5 ? Note.NoTurf : why === 6 ? Note.NoView : Note.NoSpace, x + d.w / 2, y + d.h / 2); return; }
    if (p.metal < 5) { this.note(p.id, Note.NoMetal); return; }
    const t = this.place(d, p.id, x, y, 0.001);
    this.emit(EK.Place, t.x, t.y, t.z, d.id, 0, t.id, p.id);
  }
  private mine(p: number, c: Cmd, from: number): Ent[] {
    const a: Ent[] = [];
    for (let i = from; i < c.length; i++) {
      const e = this.byId[c[i]];
      if (e && e.owner === p && !e.dead) a.push(e);
    }
    return a;
  }
  private give(e: Ent, o: Order, q: number): void {
    if (!q) { e.orders.length = 0; e.eng = 0; }
    if (e.orders.length < 40) e.orders.push(o);
    e.hold = false;
    e.auto = 0;
    e.stuck = 0;
    e.wt = -99;
  }

  apply(pi: number, c: Cmd): void {
    const p = this.players[pi];
    if (!p || !p.alive) return;
    switch (c[0]) {
      case C.Move: case C.AMove: case C.Patrol:
        this.group(this.mine(pi, c, 4).filter(e => !e.def.b), c[2] / 8, c[3] / 8, c[0], c[1]);
        break;
      case C.Attack: {
        const t = this.byId[c[2]];
        if (!t || t.team === p.team) break;
        for (const e of this.mine(pi, c, 3)) {
          if (e.def.b) { for (const s of e.wp) s.tgt = t.id; e.eng = t.id; continue; }
          if (!e.def.weapons.length) continue;
          this.give(e, order(OT.Attack, t.x, t.y, t.id), c[1]);
        }
        break;
      }
      case C.Stop:
        for (const e of this.mine(pi, c, 1)) { e.orders.length = 0; e.eng = 0; e.hold = false; e.hx = e.x; e.hy = e.y; e.auto = 0; if (e.def.b) { e.q.length = 0; e.prog = 0; e.rep = false; e.fold = 0; } }
        break;
      case C.Hold:
        for (const e of this.mine(pi, c, 1)) if (!e.def.b) { e.orders.length = 0; e.eng = 0; e.hold = true; e.hx = e.x; e.hy = e.y; }
        break;
      case C.Build: {
        const d = DEFS[c[2]];
        if (!d || !d.b || !this.allowed(p, d)) { this.note(pi, Note.Req); break; }
        if (RACES[p.race].way === 'sama') { this.conjure(p, d, c[3], c[4]); break; }
        if (RACES[p.race].way === 'veze') {
          // A truck that already carries it, or a new one.
          const us = this.mine(pi, c, 5).filter(e => e.load === d.id);
          for (const e of us) this.give(e, order(OT.Build, c[3], c[4], 0, d.id), c[1]);
          if (!us.length) this.haul(p, d, c[3], c[4]);
          break;
        }
        for (const e of this.mine(pi, c, 5)) if (e.def.builds.includes(d.key) && !e.def.b) this.give(e, order(OT.Build, c[3], c[4], 0, d.id), c[1]);
        break;
      }
      case C.Wall: {
        const d = DEFS[c[2]];
        if (!d || !d.wall || !this.allowed(p, d)) break;
        const cells = wallLine(c[3], c[4], c[5], c[6]);
        if (RACES[p.race].way === 'sama') { for (const [a, b] of cells) this.conjure(p, d, a, b); break; }
        if (RACES[p.race].way === 'veze') { this.haul(p, d, cells[0][0], cells[0][1], cells); break; }
        for (const e of this.mine(pi, c, 7)) if (!e.def.b && e.def.builds.includes(d.key)) {
          let q = c[1];
          for (const [a, b] of cells) { this.give(e, order(OT.Build, a, b, 0, d.id), q); q = 1; }
        }
        break;
      }
      case C.Produce: {
        const d = DEFS[c[1]], n = c[2];
        const f = this.mine(pi, c, 3).filter(e => e.def.b && e.build >= 1 && e.def.builds.includes(d.key));
        if (!f.length) break;
        if (n > 0) {
          if (!this.allowed(p, d)) { this.note(pi, Note.Req); break; }
          for (let i = 0; i < n; i++) {
            let best = f[0];
            for (const e of f) if (e.q.length < best.q.length) best = e;
            if (best.q.length < 60) best.q.push(d.id);
          }
        } else for (let i = 0; i < -n; i++) {
          let best: Ent | null = null;
          for (const e of f) if (e.q.includes(d.id) && (!best || e.q.length > best.q.length)) best = e;
          if (!best) break;
          const at = best.q.lastIndexOf(d.id);
          best.q.splice(at, 1);
          if (at === 0) { p.metal += best.prog * this.price(p, d); best.prog = 0; }
        }
        break;
      }
      case C.Rally:
        for (const e of this.mine(pi, c, 3)) if (e.def.builds.length && e.def.b) { e.rx = c[1] / 8; e.ry = c[2] / 8; }
        break;
      case C.Morph: {
        const d = DEFS[c[1]];
        if (!d || !this.allowed(p, d)) { this.note(pi, Note.Req); break; }
        for (const e of this.mine(pi, c, 2)) if (e.build >= 1 && e.morph < 0 && e.def.up.includes(d.key)) { e.morph = 0; e.morphTo = d.id; }
        break;
      }
      case C.Repair: {
        const t = this.byId[c[2]];
        if (!t || t.team !== p.team) break;
        for (const e of this.mine(pi, c, 3)) if (e.def.bp > 0 && e !== t) this.give(e, order(OT.Repair, t.x, t.y, t.id), c[1]);
        break;
      }
      case C.Reclaim:
        for (const e of this.mine(pi, c, 4)) if (e.def.bp > 0) this.give(e, order(OT.Reclaim, c[2] / 8, c[3] / 8), c[1]);
        break;
      case C.Guard: {
        const t = this.byId[c[2]];
        if (!t || t.team !== p.team) break;
        for (const e of this.mine(pi, c, 3)) if (!e.def.b && e !== t) this.give(e, order(OT.Guard, t.x, t.y, t.id), c[1]);
        break;
      }
      case C.Sell:
        for (const e of this.mine(pi, c, 1)) {
          if (e.def.hq) continue;
          p.metal += this.price(p, e.def) * 0.5 * (e.build < 1 ? e.build : 1) * (e.hp / e.hpm);
          this.kill(e, null, -1, true);
        }
        break;
      case C.Cancel:
        for (const e of this.mine(pi, c, 1)) {
          if (e.fold > 0) e.fold = 0;
          else if (e.build < 1) { p.metal += e.paid ? this.price(p, e.def) * 0.5 * e.lhp : this.price(p, e.def) * e.build * 0.9; this.kill(e, null, -1, true); }
          else if (e.morph >= 0 && e.def.up.includes(DEFS[e.morphTo].key)) { p.metal += this.price(p, DEFS[e.morphTo]) * e.morph; e.morph = e.morphTo = -1; }
        }
        break;
      case C.Repeat:
        for (const e of this.mine(pi, c, 2)) if (e.def.b) e.rep = c[1] === 1;
        break;
      case C.Path: if (choosePath(this, p, c[1])) { this.refreshMods(p); this.emit(EK.Path, p.sx, p.sy, 0, c[1], p.side >= 0 ? 1 : 0, 0, pi); this.offer(p); } break;
      case C.Redraw: if (p.rolls > 0 && p.draw.length) { p.rolls--; drawPaths(this, p); } break;
      case C.Dev: {
        // Which tree, which alternative; a negative tree stops the work and returns the metal.
        if (c[1] < 0) { const d = devOf(p); if (d) { p.metal += d.cost * Math.max(0, p.devP - p.devF); p.boost = Math.min(p.devF, p.devP); p.devW = -1; p.devP = p.devF = 0; } break; }
        const t = c[1] ? 1 : 0;
        if (p.devW >= 0 || nextRow(p, t) < 0) break;
        p.devW = t;
        p.devA = c[2] ? 1 : 0;
        p.devP = p.devF = p.boost;
        p.boost = 0;
        break;
      }
      case C.Card: {
        // Which of the two the commander learns.
        const i = asks(p), id = i < 0 ? undefined : HEROES[p.race].can[i][c[1] ? 1 : 0];
        if (id === undefined) break;
        p.hs[i] = id;
        p.hc[i] = 3 * TPS;
        break;
      }
      case C.Aid: useAid(this, p, c[1], c[2] / 8, c[3] / 8); break;
      case C.Power: if (c[1] >= 0 && c[1] < 6) useSkill(this, p, c[1], c[2] / 8, c[3] / 8); break;
      case C.Auto: if (c[1] >= 0 && c[1] < 6) p.auto = c[2] ? p.auto | (1 << c[1]) : p.auto & ~(1 << c[1]); break;
      case C.Super: useSuper(this, p, c[1], c[2] / 8, c[3] / 8); break;
      case C.NextWave: if (this.horde) callWave(this, this.horde, p); break;
      case C.Gift: {
        const q = this.players[c[1]], a = Math.min(Math.max(0, c[2]), Math.floor(p.metal));
        if (q && q !== p && q.team === p.team && q.alive && a > 0) { p.metal -= a; q.metal += a; this.emit(EK.Gift, 0, 0, 0, a, pi, 0, q.id); }
        break;
      }
      case C.Pack: {
        const e = this.mine(pi, c, 3)[0];
        if (!e || !e.def.b || e.def.hq || e.def.wall || e.build < 1 || RACES[e.def.race].way !== 'veze') break;
        const why = this.canPlace(e.def, c[1], c[2], pi, e.id);
        if (why && why !== 4) { this.note(pi, Note.NoSpace, c[1] + e.def.w / 2, c[2] + e.def.h / 2); break; }
        e.fx = c[1]; e.fy = c[2];
        if (!e.fold) { e.fold = 1; if (e.morph >= 0) e.morph = e.morphTo = -1; }
        break;
      }
      case C.GiveUp: this.defeat(p); break;
    }
  }

  /** Formation move for any number of units. */
  group(us: Ent[], x: number, y: number, c: number, q: number): void {
    if (!us.length) return;
    x = clamp(x, 2, this.map.w - 2);
    y = clamp(y, 2, this.map.h - 2);
    const t = c === C.Move ? OT.Move : c === C.AMove ? OT.AMove : OT.Patrol;
    for (const air of [false, true]) {
      const g = us.filter(e => (e.def.nav === Nav.Air) === air);
      if (!g.length) continue;
      let cx = 0, cy = 0;
      for (const e of g) { cx += e.x; cy += e.y; }
      cx /= g.length; cy /= g.length;
      const f = atan2(y - cy, x - cx), fx = cos(f), fy = sin(f);
      const rank = (e: Ent): number => {
        const w0 = e.def.weapons[0];
        return w0 ? (w0.still ? 30 : 0) + w0.range : 26;
      };
      g.sort((a, b) => rank(a) - rank(b) || a.id - b.id);
      let area = 0;
      for (const e of g) area += (2 * e.def.r + 0.34) * (2 * e.def.r + 0.34);
      const width = Math.sqrt(area * 1.9);
      const rows: Ent[][] = [];
      let row: Ent[] = [], rw = 0;
      for (const e of g) {
        const s = 2 * e.def.r + 0.34;
        if (row.length && rw + s > width + 0.01) { rows.push(row); row = []; rw = 0; }
        row.push(e);
        rw += s;
      }
      rows.push(row);
      const depth = rows.map(r => Math.max(...r.map(e => 2 * e.def.r + 0.34)));
      let back = -depth.reduce((a, b) => a + b, 0) / 2;
      let slow = 99;
      for (const e of g) slow = Math.min(slow, e.def.speed * (air ? 1 : this.players[e.owner].m.spd));
      const rad = Math.sqrt(area) * 0.75;
      for (let r = 0; r < rows.length; r++) {
        const R = rows[r];
        const lat = (e: Ent): number => -(e.x - cx) * fy + (e.y - cy) * fx;
        R.sort((a, b) => lat(a) - lat(b) || a.id - b.id);
        let tot = 0;
        for (const e of R) tot += 2 * e.def.r + 0.34;
        let s = -tot / 2;
        const bk = back + depth[r] / 2;
        for (const e of R) {
          const sz = 2 * e.def.r + 0.34, l = s + sz / 2;
          s += sz;
          let ox = g.length === 1 ? x : x - fx * bk - fy * l, oy = g.length === 1 ? y : y - fy * bk + fx * l;
          ox = clamp(ox, 1.6, this.map.w - 1.6);
          oy = clamp(oy, 1.6, this.map.h - 1.6);
          if (!air && !this.nav.free(ox, oy, e.def.nav, e.team)) {
            const n = this.nav.nearest(ox, oy, e.def.nav, e.team, 9);
            if (n) { ox = n.x; oy = n.y; }
          }
          const o = order(t, ox, oy);
          o.gx = x; o.gy = y; o.a = rad;
          if (t !== OT.Move && g.length > 1) o.v = slow * 1.04;
          this.give(e, o, q);
          if (t === OT.Patrol && !q) {
            const b = order(OT.Patrol, e.x, e.y);
            b.a = rad; b.v = o.v; b.gx = cx; b.gy = cy;
            e.orders.push(b);
          }
        }
        back += depth[r];
      }
    }
  }

  /** Change the terrain: crater or a flattened area. */
  deform(kind: 'crater' | 'quake' | 'drill', x: number, y: number, r: number): void {
    const { nav, map } = this, W = map.w + 1, ht = map.ht;
    const R = r * 1.35, x0 = Math.max(1, Math.floor(x - R)), x1 = Math.min(map.w - 1, Math.ceil(x + R));
    const y0 = Math.max(1, Math.floor(y - R)), y1 = Math.min(map.h - 1, Math.ceil(y + R));
    const held = (i: number, j: number): boolean => {
      const { occ, w } = nav;
      return (occ[j * w + i] | occ[j * w + i - 1] | occ[(j - 1) * w + i] | occ[(j - 1) * w + i - 1]) !== 0;
    };
    if (kind === 'crater') {
      const base = nav.height(x, y), floor = base > 1.3 ? base - 2 : -1.35;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        if (held(i, j)) continue;
        const d = dist(i, j, x, y) / r, k = j * W + i;
        if (d < 1) {
          const t = clamp((d - 0.42) / 0.58, 0, 1), f = t * t * (3 - 2 * t);
          ht[k] = Math.min(ht[k], floor + (ht[k] - floor) * f);
        } else if (d < 1.3) ht[k] += 0.3 * (1 - Math.abs(d - 1.12) / 0.18 > 0 ? 1 - Math.abs(d - 1.12) / 0.18 : 0);
      }
    } else if (kind === 'drill') {
      // A gentle cone around the machine: cuts through mountains, fills steps.
      const z = nav.height(x, y);
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const d = dist(i, j, x, y), k = j * W + i;
        if (d > r * 1.3 || ht[k] < LIQ_Y || held(i, j)) continue;
        const f = d < r ? 1 : (r * 1.3 - d) / (r * 0.3);
        ht[k] += (clamp(ht[k], z - d * 0.4, z + d * 0.4) - ht[k]) * f;
      }
    } else {
      const nx = x1 - x0 + 1, tmp = new Float32Array(nx * (y1 - y0 + 1));
      for (let it = 0; it < 26; it++) {
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
          const k = j * W + i;
          tmp[(j - y0) * nx + i - x0] = (ht[k - 1] + ht[k + 1] + ht[k - W] + ht[k + W]) / 4;
        }
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
          const d = dist(i, j, x, y) / r;
          if (d >= 1.3 || held(i, j)) continue;
          const f = d < 0.8 ? 1 : (1.3 - d) / 0.5, k = j * W + i;
          ht[k] += (tmp[(j - y0) * nx + i - x0] - ht[k]) * f;
        }
      }
    }
    nav.terrain(x0 - 1, y0 - 1, x1, y1);
    this.emit(EK.Deform, x, y, 0, r, kind === 'crater' ? 1 : kind === 'drill' ? 2 : 0);
  }

  /** Cheap state fingerprint for the two-player mode. */
  hash(): number {
    let h = this.tick | 0;
    const mix = (v: number): void => { h = Math.imul(h ^ (v | 0), 0x01000193); h ^= h >>> 15; };
    mix(this.rng.s);
    mix(this.nextId);
    for (const p of this.players) mix(p.metal * 16);
    for (const e of this.ents) { mix(e.id); mix(e.x * 256); mix(e.y * 256); mix(e.hp * 8); mix(e.dir * 512); }
    mix(this.shots.length);
    return h >>> 0;
  }

  /** Shortest signed angle helper re-exported for callers holding only a world. */
  static ang(a: number, b: number): number {
    return wrap(b - a);
  }
}

