// The computer opponent. It sees only what its team sees, remembers it, and issues the same commands a player would.
import { atan2, clamp, cos, dist, sin } from '../core/math.js';
import { Arm, DEFS, DMG_TABLE, Def, Dmg, KEY, Nav, Site, TPS, Tgt } from './defs.js';
import { CARDS } from './doctrine.js';
import { COSTS, PATHS, PERKS, Path, Perk, RACES, nextRow } from './tree.js';
import { C, Ent, OT, Player, World } from './world.js';

export const STYLES: readonly { name: string; desc: string }[] = [
  { name: 'Stratég', desc: 'Vyvážený, přizpůsobí se tomu, co vidí.' },
  { name: 'Dobyvatel', desc: 'Útočí brzy a často, rád přepadá doly.' },
  { name: 'Stavitel', desc: 'Opevní se, vyroste a přijde s kolosy.' },
  { name: 'Letec', desc: 'Sází na nálety a vzdušnou převahu.' },
];

/** What a difficulty lets the computer do. Times in seconds of the match, strengths in metal. */
export interface Skill {
  /** Share of a normal income, and how much longer it thinks. */
  rate: number; slow: number;
  /** Nobody leaves its base before `calm`, and at least `rest` passes between two attacks. */
  calm: number; rest: number;
  /** Strongest attack against what the enemy has, plus what may come even against nothing. 0 = no limit. */
  push: number; base: number;
  /** Largest army at home against what the enemy has. 0 = no limit. */
  keep: number;
  mines: number; lines: number; towers: number;
  /** Largest share of aircraft and of artillery in the army. */
  air: number; arty: number;
  /** Stops growing its economy at this income per second, and never gets more than a quarter above it. */
  rich: number;
  /** Seconds after which it slowly runs out of breath, so that no battle on an easy level drags on. */
  tire: number;
  /** Earliest seconds of the four steps of development, and its speed. */
  steps: readonly number[]; wit: number;
  /** What it goes for on the map: 1 laboratories, 2 supplies too. */
  greed: number;
  /** From which attack on it goes for the headquarters and for one target after another; until then it only bites at the edges. */
  hq: number;
  /** Superweapons; first raid on mines; plays with everything it has (retreats, saves machines, uses powers). */
  sup: boolean; raid: number; full: boolean;
}
export const SKILL: readonly Skill[] = [
  { rate: 0.5, slow: 3.5, calm: 600, rest: 210, push: 0.25, base: 260, keep: 0.3, mines: 6, lines: 2, towers: 0.3, air: 0.08, arty: 0.08, rich: 34, tire: 1080, steps: [300, 720, 1500, 1e9], wit: 0.6, greed: 0, hq: 7, sup: false, raid: 1e9, full: false },
  { rate: 0.7, slow: 2.6, calm: 390, rest: 150, push: 0.42, base: 420, keep: 0.5, mines: 9, lines: 3, towers: 0.5, air: 0.16, arty: 0.14, rich: 60, tire: 1320, steps: [200, 480, 960, 1800], wit: 0.7, greed: 1, hq: 5, sup: false, raid: 1e9, full: false },
  { rate: 0.75, slow: 1.9, calm: 270, rest: 130, push: 0.48, base: 520, keep: 0.56, mines: 10, lines: 4, towers: 0.55, air: 0.2, arty: 0.16, rich: 80, tire: 1680, steps: [140, 340, 720, 1260], wit: 0.8, greed: 2, hq: 3, sup: true, raid: 600, full: false },
  { rate: 0.95, slow: 1.4, calm: 160, rest: 45, push: 1.1, base: 900, keep: 1.5, mines: 24, lines: 9, towers: 0.9, air: 0.5, arty: 0.22, rich: 260, tire: 0, steps: [60, 200, 460, 840], wit: 1, greed: 2, hq: 2, sup: true, raid: 260, full: true },
  { rate: 1.15, slow: 1, calm: 0, rest: 0, push: 0, base: 0, keep: 0, mines: 40, lines: 16, towers: 1, air: 1, arty: 0.24, rich: 1e9, tire: 0, steps: [0, 0, 0, 0], wit: 1.15, greed: 2, hq: 1, sup: true, raid: 0, full: true },
];

/** A partner of a human does not hold back for the enemy's sake; only its economy follows the level. */
const MATE: readonly Skill[] = SKILL.map(k => ({ ...k, push: 0, keep: 0, tire: 0, hq: 0, lines: Math.max(4, k.lines), air: Math.max(0.3, k.air), arty: 0.24 }));
const skill = (s: AiState): Skill => (s.mate ? MATE : SKILL)[s.diff];
/** Strength left in a long battle, 1 to 0.15. */
const breath = (w: World, K: Skill): number => (K.tire ? clamp(1 - (w.tick / TPS - K.tire) / 1000, 0.15, 1) : 1);
/** How many attacks only bite at the edges of a base. */
const edge = (s: AiState): number => { const n = skill(s).hq; return n ? n + (s.crowd - 1) * 1.5 : 0; };

export interface AiState {
  diff: number;
  style: number;
  bx: number; by: number;
  /** Gathering point in front of the base. */
  fx: number; fy: number;
  ex: number; ey: number;
  road: number[];
  gw: number;
  /** Remembered enemy strength per 8x8 block: ground, anti-air, value. */
  thr: number[]; aa: number[]; val: number[];
  /** Remembered enemy army by armour class. */
  comp: number[];
  mode: number;
  t: number;
  tx: number; ty: number;
  need: number;
  atk: number;
  raid: number[];
  raidT: number;
  airT: number;
  scoutT: number;
  scoutI: number;
  naval: boolean;
  def: number;
  foeSup: boolean;
  /** Real strength of the strongest enemy; easier opponents hold back by it. */
  foe: number;
  /** Plays on the side of a human; how many enemies there are for each of us. */
  mate: boolean; crowd: number;
  /** Machines sent to take a laboratory or to fetch supplies. */
  errand: number[];
  errT: number;
  /** Supplies already dealt with. */
  crates: number[];
  /** Not before this tick another try to put up a dock: an order nobody can reach must not hold up everything else. */
  dockT: number;
  /** When the last beacon was put down; where machines shall appear while the army is away. */
  nodeT: number; ax: number; ay: number;
  /** When somebody was last sent to look at a vein nobody has seen. */
  lookT: number;
  /** The last building found no room on our own ground. */
  tight: boolean;
}

/** Damage per second of a unit type against each armour class, and a rough toughness. */
/** Incomes are this many times higher than the thresholds below were written for. */
const PACE = 2;
const DPS: number[][] = DEFS.map(d => [0, 1, 2, 3, 4].map(a => d.weapons.reduce((s, w) => {
  if (!(w.tgt & (a === Arm.Air ? Tgt.Air : Tgt.Ground))) return s;
  // A charge works once, a laser only gets going after a while.
  const cyc = w.kami ? 7 : w.reload + (w.burst - 1) * w.gap, spl = 1 + Math.min(1.4, w.splash * 0.35) + (w.chain ? 1.1 : 0) + w.ramp * 0.55 + (w.rust ? 0.12 : 0);
  // Iron at arm's length spends half of its time on the way.
  return s + ((w.dmg * w.burst) / cyc) * DMG_TABLE[w.type][a] * spl * (w.type === Dmg.Crush ? 0.65 : 1);
}, 0)));

const BLK = 8;

export function newAi(w: World, p: Player, diff: number, style: number): AiState {
  const gw = Math.ceil(w.map.w / BLK), z = (): number[] => new Array<number>(gw * gw).fill(0);
  return {
    diff, style, bx: p.sx, by: p.sy, fx: p.sx, fy: p.sy, ex: 0, ey: 0, road: [], gw, thr: z(), aa: z(), val: z(), comp: [1, 2, 0, 0, 0.2],
    mode: 0, t: 0, tx: 0, ty: 0, need: [3600, 2300, 5200, 3600][style], atk: 0, raid: [], raidT: (style === 1 ? 110 : 200) * TPS, airT: 0,
    scoutT: 25 * TPS, scoutI: 0, naval: false, def: 0, foeSup: false, foe: 0, mate: false, crowd: 1, errand: [], errT: 0, crates: [], dockT: 0, nodeT: 0, lookT: 0, ax: 0, ay: 0, tight: false,
  };
}

const armed = (e: Ent): boolean => e.def.weapons.length > 0;
const flies = (e: Ent): boolean => e.def.nav === Nav.Air && !e.def.b;
const might = (e: Ent): number => (armed(e) ? e.def.cost * (e.def.b ? 1.7 : 1) * (0.35 + (0.65 * (e.hp + e.gd)) / (e.hpm + e.gdm)) : 0);
/** What it takes to get rid of one: the shield comes back between fights, and pieces fight on. */
const grit = (d: Def): number => (d.hp * (1 + (d.again ? d.again.share * 0.85 : 0) + (d.bulge ? d.bulge.hp * 0.3 : 0))) / d.mist + d.shell * 1.25 + (d.split ? KEY[d.split.key].hp * d.split.n * 0.8 : 0);

export function aiTick(w: World, p: Player): void {
  const s = p.ai!, t = w.tick + p.id * 7;
  if (w.tick === 1 + p.id) prepare(w, p, s);
  if (w.tick < 4 + p.id) return;
  const slow = skill(s).slow;
  if (t % Math.round(20 * slow) === 0) remember(w, p, s);
  if (t % Math.round(24 * slow) === 5) build(w, p, s);
  if (t % Math.round(22 * slow) === 11) produce(w, p, s);
  if (t % Math.round(20 * slow) === 15) command(w, p, s);
  if (t % Math.round(30 * slow) === 9) special(w, p, s);
}

/** First look: where is the enemy, where does the road lead. */
function prepare(w: World, p: Player, s: AiState): void {
  aim(w, p, s);
  w.nav.budget = 5;
  const f = w.nav.field(s.ex, s.ey + 3, Nav.Ground, 0, p.team, w.tick);
  let x = p.sx, y = p.sy + 3.2;
  s.road = [];
  for (let i = 0; i < 46 && f; i++) {
    if (!w.nav.trace(f, x, y)) break;
    const d = dist(x, y, w.nav.tx, w.nav.ty);
    if (d < 0.2) break;
    const k = Math.min(1, 1.6 / d);
    x += (w.nav.tx - x) * k; y += (w.nav.ty - y) * k;
    s.road.push(Math.floor(x), Math.floor(y));
    if (dist(x, y, p.sx, p.sy) > 26) break;
  }
  const k = Math.min(s.road.length / 2 - 1, 8);
  if (k > 0) { s.fx = s.road[k * 2] + 0.5; s.fy = s.road[k * 2 + 1] + 0.5; }
  // Is there water that leads somewhere useful?
  if (!w.slag) {
    const q = w.nav.nearest(p.sx, p.sy, Nav.Naval, p.team, 26, 3), r = w.nav.nearest(s.ex, s.ey, Nav.Naval, p.team, 24, 3);
    if (q && r) {
      const g = w.nav.field(r.x, r.y, Nav.Naval, 1, p.team, w.tick);
      s.naval = !!g && w.nav.distAt(g, q.x, q.y) < 60000;
    }
  }
}

/** Closest living enemy headquarters. */
function aim(w: World, p: Player, s: AiState): void {
  let bd = 1e9;
  for (const q of w.players) if (q.team !== p.team && q.alive && q.kind !== 'horde') {
    const d = dist(q.sx, q.sy, p.sx, p.sy) + (q.id * 3) % 5;
    if (d < bd) { bd = d; s.ex = q.sx; s.ey = q.sy; }
  }
}

const at = (s: AiState, a: number[], x: number, y: number, r: number): number => {
  const X = Math.floor(x / BLK), Y = Math.floor(y / BLK);
  let v = 0;
  for (let j = Math.max(0, Y - r); j <= Math.min(s.gw - 1, Y + r); j++) for (let i = Math.max(0, X - r); i <= Math.min(s.gw - 1, X + r); i++) v += a[j * s.gw + i];
  return v;
};

/** Share of aircraft in the enemy army as remembered. */
const airy = (s: AiState): number => s.comp[Arm.Air] / (s.comp[0] + s.comp[1] + s.comp[2] + s.comp[4] + 0.1);
/** Rushing ground machines into bombers is a waste: against a flying enemy the conqueror builds up first. */
const manner = (s: AiState): number => s.style === 1 && airy(s) > 0.22 ? 0 : s.style;

function remember(w: World, p: Player, s: AiState): void {
  const vis = w.fog.vis[p.team], W = w.map.w, n = s.gw * s.gw;
  for (let i = 0; i < n; i++) {
    const x = Math.min(W - 1, (i % s.gw) * BLK + 4), y = Math.min(W - 1, Math.floor(i / s.gw) * BLK + 4), f = vis[y * W + x] ? 0 : 0.985;
    s.thr[i] *= f; s.aa[i] *= f; s.val[i] = 0;
  }
  for (let i = 0; i < 5; i++) s.comp[i] *= 0.985;
  const bit = 1 << p.team, sum: number[] = [];
  // The headquarters guns do not count: everybody has them from the start.
  for (const e of w.ents) if (e.team !== p.team && !e.def.wild && !e.def.hq) sum[e.team] = (sum[e.team] ?? 0) + might(e);
  // Several computers share the force that one of them would send.
  const live = w.players.filter(q => q.alive && q.kind !== 'horde'), mates = live.filter(q => q.team === p.team).length;
  s.crowd = Math.max(1, (live.length - mates) / mates);
  s.mate = live.some(q => q.team === p.team && q.kind === 'human');
  p.mercy = s.atk <= edge(s) && edge(s) > 0;
  s.foe = Math.max(0, ...sum.filter(v => v > 0)) / Math.max(1, mates, (live.length - 1) / 2);
  for (const e of w.ents) {
    if (e.team === p.team || !(e.known & bit)) continue;
    const seen = (e.seen & bit) !== 0, i = clamp(Math.floor(e.y / BLK), 0, s.gw - 1) * s.gw + clamp(Math.floor(e.x / BLK), 0, s.gw - 1);
    if (e.def.b) {
      s.val[i] += e.def.cost;
      if (e.def.sup && e.def.sup !== 'destnik') s.foeSup = true;
      if (!seen && armed(e)) { s.thr[i] = Math.max(s.thr[i], might(e)); }
    }
    if (!seen) continue;
    const m = might(e);
    if (m > 0) {
      if (DPS[e.def.id][Arm.Heavy] > 0) s.thr[i] += m;
      if (DPS[e.def.id][Arm.Air] > 0) s.aa[i] += m * Math.min(1, DPS[e.def.id][Arm.Air] / 30);
      if (!e.def.b) s.comp[e.def.arm] += (e.def.cost / 400) * 0.25;
    }
  }
}

/* ───────────── Economy and construction ───────────── */

function build(w: World, p: Player, s: AiState): void {
  const mine: Ent[] = [], free: Ent[] = [], R = RACES[p.race], c = R.cast, alone = R.way !== 'stavi', truck = R.way === 'veze', self = R.way === 'sama' || truck;
  let open = 0, builders = 0;
  const plan = new Uint16Array(DEFS.length);
  for (const e of w.ents) {
    if (e.owner !== p.id) continue;
    if (e.def.b) { mine.push(e); if (e.build < 1) open++; if (e.morph >= 0) { open += 0.5; plan[e.morphTo]++; } }
    else if (e.load >= 0) { if (!e.paid) open++; plan[e.load]++; }
    else if (e.def.bp > 0) {
      builders++;
      if (!e.orders.length) free.push(e);
      else for (const o of e.orders) if (o.t === OT.Build && !w.byId[w.nav.occ[o.y * w.map.w + o.x]]) { open++; plan[o.k]++; }
    }
  }
  const num = (k: string): number => (k ? p.all[KEY[k].id] + plan[KEY[k].id] : 0), sum = (a: readonly string[]): number => a.reduce((n, k) => n + num(k), 0);
  const T = w.tick / TPS, inc = p.inc / PACE, st = manner(s), K = skill(s);
  const hq = mine.find(e => e.def.hq);

  /* Builders */
  const wantB = alone ? Math.min(5, 3 + Math.floor(inc / 45)) : Math.min(8, 3 + Math.floor(inc / 22) + (st === 2 ? 1 : 0));
  if (hq && !self && builders + hq.q.length < wantB && hq.q.length < 2) w.apply(p.id, [C.Produce, KEY[R.worker].id, 1, hq.id]);
  /* Collectors: more of them where more lies about */
  if (c.scav && hq && !hq.q.length && (T > 40 || p.metal > 500)) {
    const n = num(c.scav), want = Math.min(8, 2 + Math.floor(sum(c.mine) / 3.5) + (w.wrecks.length > 14 ? 2 : 0));
    if (n < want) w.apply(p.id, [C.Produce, KEY[c.scav].id, 1, hq.id]);
  }
  if (!free.length && !self) return;
  if (open > (self ? 3.5 : alone ? 2.5 : 1.5) + inc / 24) return;

  const land = sum(c.land), air = sum(c.air), sea = sum(c.sea), t2 = p.stage >= 2;
  const lab = p.has(c.office), mines = sum(c.mine), ore = c.mine[0];
  const spare = R.power ? p.sup - p.dem : 999;
  let coming = 0;
  for (const e of mine) if (e.build < 1 && e.def.power > 0) coming += e.def.power;
  for (const k of [c.plant, c.geo, c.fusion]) if (k) coming += plan[KEY[k].id] * KEY[k].power;
  // Where the first line stands; a race that lives on its own ground keeps closer to home.
  const gx = R.turf ? s.bx + (s.fx - s.bx) * 0.8 : s.fx, gy = R.turf ? s.by + (s.fy - s.by) * 0.8 : s.fy;

  const go = (k: string, x: number, y: number): boolean => {
    const d = KEY[k];
    if (!w.allowed(p, d) || p.metal < Math.min(d.cost * 0.4, 700)) return false;
    if (self) { const why = w.canPlace(d, x, y, p.id); if (why && !(truck && why === 4)) return false; w.apply(p.id, [C.Build, 0, d.id, x, y]); return true; }
    let best: Ent | null = null, bd = 1e9;
    for (const e of free) {
      const q = dist(e.x, e.y, x, y) - e.def.bp * 4;
      if (q < bd) { bd = q; best = e; }
    }
    if (!best) return false;
    w.apply(p.id, [C.Build, 0, d.id, x, y, best.id]);
    // Big sites get helpers.
    if (!alone && d.cost >= 300) for (const e of free) if (e !== best && dist(e.x, e.y, x, y) < 26) w.apply(p.id, [C.Build, 0, d.id, x, y, e.id]);
    return true;
  };
  const near = (k: string, x: number, y: number, r0: number, r1: number): boolean => {
    if (!k || !w.allowed(p, KEY[k])) return false;
    const q = spot(w, p, s, KEY[k], x, y, r0, r1);
    if (!q) { if (c.node && k !== c.node) s.tight = true; return false; }
    return go(k, q[0], q[1]);
  };
  const morph = (from: string, to: string, max: number): boolean => {
    const d = KEY[to];
    if (!w.allowed(p, d) || p.metal < d.cost * 0.45 || num(to) >= max) return false;
    const e = mine.find(m => m.def.key === from && m.build >= 1 && m.morph < 0 && (m.q.length === 0 || d.cost > 600));
    if (!e) return false;
    w.apply(p.id, [C.Morph, d.id, e.id]);
    return true;
  };

  /* Power first: a brownout stops everything. */
  const margin = T < 100 ? 0 : Math.min(120, 12 + inc * 0.7);
  if (spare + coming < margin) {
    if (lab && p.dem > 260 && p.metal > 700 && near(c.fusion, s.bx, s.by, 7, 17)) return;
    if (c.geo && inc > 14) for (let i = 0; i < w.map.vents.length; i++) {
      const v = w.map.vents[i];
      if (w.ventUse[i] || dist(v.x, v.y, s.bx, s.by) > 26 || at(s, s.thr, v.x, v.y, 0) > 60 || plan[KEY[c.geo].id]) continue;
      if (go(c.geo, Math.round(v.x - 1.5), Math.round(v.y - 1.5))) return;
    }
    if (near(c.plant, s.bx, s.by, 5, 15)) return;
  }
  /* Buildings without light do nothing: bring it back before anything else. */
  if (R.fade && w.tick - s.nodeT > 12 * TPS) {
    const e = mine.find(m => m.dark && !mine.some(o => o.build < 1 && o.def.reach > 0 && dist(o.x, o.y, m.x, m.y) < o.def.reach));
    if (e && lamp(w, p, s, KEY[c.node], e.x, e.y, go)) return;
  }
  /* No room left on our own ground: push its edge further. */
  if (s.tight && num(c.node) < 3 + T / 75) { s.tight = false; if (frontier(w, p, s, KEY[c.node], mine, go)) return; }

  /* Ore */
  const greedy = p.inc > K.rich ? 0 : land > 0 ? K.mines : 2;
  if (mines < greedy && plan[KEY[ore].id] < (T < 90 ? 3 : 2)) {
    let bi = -1, bv = 1e9, ui = -1, uv = 1e9;
    const far: [number, number][] = [];
    for (let i = 0; i < w.map.ores.length; i++) {
      if (w.oreUse[i]) continue;
      const o = w.map.ores[i];
      if ((truck || (!self && free.length)) && taken(w, p, KEY[ore].id, o.x - 1, o.y - 1)) continue;
      let q = 1e9;
      for (const e of mine) q = Math.min(q, dist(e.x, e.y, o.x, o.y));
      const danger = at(s, s.thr, o.x, o.y, 0);
      q += danger * 0.12 + Math.max(0, 40 - dist(o.x, o.y, s.ex, s.ey)) * 0.8;
      // Who only points at places has to know them; somebody must fly there first.
      if (self && !truck && !w.fog.exp[p.team][Math.floor(o.y) * w.map.w + Math.floor(o.x)]) { if (q < uv) { uv = q; ui = i; } continue; }
      if (R.fade) far.push([q, i]);
      if (q < bv) { bv = q; bi = i; }
    }
    const lim = 26 + inc * 0.5 + T * 0.05;
    if (ui >= 0 && uv < Math.min(bv + 8, lim) && w.tick - s.lookT > 9 * TPS) {
      const o = w.map.ores[ui], e = w.ents.find(u => u.owner === p.id && c.scout.includes(u.def.key) && !u.orders.length && u.exit <= 0);
      if (e) { s.lookT = w.tick; w.apply(p.id, [C.Move, 0, Math.round(o.x * 8), Math.round(o.y * 8), e.id]); w.apply(p.id, [C.Move, 1, Math.round(s.fx * 8), Math.round(s.fy * 8), e.id]); }
    }
    if (R.fade) {
      // Where light falls, a mine comes at once. Elsewhere light has to come first; one that is still growing counts.
      far.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let tries = 0;
      for (const [q, i] of far) {
        if (q > lim) break;
        const o = w.map.ores[i];
        if (lit(w, p, o.x, o.y)) { if (go(ore, o.x - 1, o.y - 1)) return; continue; }
        if (tries > 3 || w.tick - s.nodeT <= 4 * TPS || mine.some(m => m.build < 1 && m.def.reach > 0 && dist(m.x, m.y, o.x, o.y) < m.def.reach - 1)) continue;
        tries++;
        if (lamp(w, p, s, KEY[c.node], o.x, o.y, go)) return;
      }
    } else if (bi >= 0 && bv < lim) {
      const o = w.map.ores[bi];
      if (go(ore, o.x - 1, o.y - 1)) return;
    }
  }

  /* Factories and technology */
  if (land === 0) { if (near(c.land[0], s.bx, s.by, 5.5, 13)) return; }
  if (c.air.length && air === 0 && w.allowed(p, KEY[c.air[0]])) { if (near(c.air[0], s.bx, s.by, 6, 15)) return; }
  if (c.sea.length && s.naval && w.allowed(p, KEY[c.sea[0]]) && sea === 0) { if (dock(w, p, s, go)) return; }
  if (st === 1 && land < 2 && T > 70 && inc > 14) { if (near(c.land[0], s.bx, s.by, 6, 15)) return; }

  /* Defence */
  const turrets = sum(c.gun) + sum(c.mg), flaks = sum(c.flak);
  const wantT = ((st === 2 ? 3 : 1.2) + T / (st === 2 ? 75 : st === 1 ? 260 : 150)) * K.towers;
  if (T > (st === 2 ? 75 : 130) && turrets < wantT && turrets < 22 * K.towers) {
    const k = turrets % 3 === 1 ? c.mg[0] : c.gun[0], out = turrets % 4 === 3 ? pickOutpost(w, p, s, mine) : null;
    if (out ? near(k, out[0], out[1], 2, 5) : near(k, gx, gy, 0, 6.5)) return;
  }
  const airFear = airy(s);
  if (flaks < Math.min(9, (T > (s.style === 1 ? 140 : 170) ? 1 : 0) + airFear * (s.style === 1 ? 12 : 9) + s.comp[Arm.Air] * 0.5)) {
    const m = mine[w.rng.int(mine.length)];
    if (near(c.flak[0], flaks % 2 ? m.x : s.bx, flaks % 2 ? m.y : s.by, 3, 9)) return;
  }

  if (t2) {
    if (!lab && num(c.office) === 0 && inc > (st === 2 ? 24 : 30) * Math.min(1, K.rate + 0.1)) { if (near(c.office, s.bx, s.by, 5, 15)) return; }
    if (turrets > 2 && inc > 30 && KEY[c.gun[0]].up.length) {
      if (morph(c.gun[0], c.gun[w.rng.next() < 0.6 ? 1 : 2], 9)) return;
      if (morph(c.mg[0], c.mg[w.rng.next() < 0.6 ? 1 : 2], 6)) return;
      if (s.comp[Arm.Air] > 1 && morph(c.flak[0], c.flak[1], 5)) return;
    }
    if (st === 2 || inc > 38) {
      if (num(c.shield) < (st === 2 ? 3 : 1) + Math.floor(inc / 90) && near(c.shield, num(c.shield) % 2 ? s.fx : s.bx, num(c.shield) % 2 ? s.fy : s.by, 3, 9)) return;
      if (num(c.mend) < 1 + Math.floor(inc / 60) && near(c.mend, s.fx, s.fy, 1, 7)) return;
    }
    if (num(c.radar) === 0 && inc > 30 && near(c.radar, s.fx, s.fy, 2, 9)) return;
    if ((st === 2 || !c.shield) && inc > 45 && num(c.arty) < Math.floor(inc / 40) && near(c.arty, gx, gy, 3, 9)) return;
    if (inc > 40 && num(c.arc) < (st === 2 ? 3 : 1) && near(c.arc, gx, gy, 1, 6)) return;
  }
  if (w.allowed(p, KEY[c.hall]) && num(c.hall) < (inc > 130 ? 2 : 1) && near(c.hall, s.bx, s.by, 8, 22)) return;
  if (K.sup) for (const k of c.supers) if (w.allowed(p, KEY[k]) && num(k) < (inc > 160 ? 2 : 1) && near(k, s.bx, s.by, 7, 20)) return;
  if (s.foeSup && c.anti && num(c.anti) < 2 && near(c.anti, s.bx, s.by, 4, 11)) return;
  /* Rich: spend it on what wins late games */
  if (p.metal > 2600 && !K.keep) {
    if (num(c.hall) < 3 && near(c.hall, s.bx, s.by, 8, 24)) return;
    if (num(c.shield) < 5 && near(c.shield, w.rng.next() < 0.5 ? s.fx : s.bx, s.by, 3, 12)) return;
    if (t2 && turrets < 30 && near(w.rng.next() < 0.5 ? c.arty : c.arc, gx, gy, 1, 9)) return;
  }
  /* More production when metal piles up */
  const lines = land + air + sea;
  if ((p.metal > 500 + lines * 120 || inc > lines * 15 + 8) && lines < K.lines) {
    const wantAir = !c.air.length || !w.allowed(p, KEY[c.air[0]]) ? 0 : p.main >= 0 && PATHS[p.main].root.open.includes(c.air[0]) ? 0.5 : 0.3;
    if (c.sea.length && s.naval && w.allowed(p, KEY[c.sea[0]]) && sea < (inc > 90 ? 3 : inc > 40 ? 2 : 1)) { if (dock(w, p, s, go)) return; }
    if (T > 150 && air < lines * wantAir && near(c.air[0], s.bx, s.by, 6, 17)) return;
    if (near(c.land[0], s.bx, s.by, 6, 18)) return;
  }
  /* No ore left: melt slag */
  if (p.inc > K.rich || K.keep || !c.melt) return;
  if (t2 && p.metal > 500 && spare + coming > 60 && inc > 34 && num(c.melt) < 8) { if (near(c.melt, s.bx, s.by, 6, 19)) return; }
  if (t2 && p.metal > 900 && num(c.melt) < 8 && spare + coming < 60 && near(c.plant, s.bx, s.by, 6, 19)) return;
}

/** Is all of a mine there on our own ground? */
const lit = (w: World, p: Player, x: number, y: number): boolean => {
  const g = p.turf;
  if (!g) return true;
  for (let j = -1; j < 1; j++) for (let i = -1; i < 1; i++) if (!g[Math.floor(y + j) * w.map.w + Math.floor(x + i)]) return false;
  return true;
};
/** A beacon that lights this place and as much ore around as possible, on the side away from the enemy. */
function lamp(w: World, p: Player, s: AiState, d: Def, x: number, y: number, go: (k: string, x: number, y: number) => boolean): boolean {
  const R = d.reach * p.m.reach - 1.6;
  let bx = 0, by = 0, bv = -1e9;
  for (let i = 0; i < 40; i++) {
    const a = w.rng.next() * 6.283, r = 1.5 + w.rng.next() * (R - 1.8), X = Math.round(x + cos(a) * r), Y = Math.round(y + sin(a) * r);
    if (w.canPlace(d, X, Y, p.id)) continue;
    let n = 0;
    for (let k = 0; k < w.map.ores.length; k++) { const o = w.map.ores[k]; if (dist(o.x, o.y, X + 0.5, Y + 0.5) < R && !lit(w, p, o.x, o.y)) n++; }
    const v = n * 6 + dist(X, Y, s.ex, s.ey) * 0.25 - r * 0.2 + w.rng.next();
    if (v > bv) { bv = v; bx = X; by = Y; }
  }
  if (bv === -1e9 || !go(d.key, bx, by)) return false;
  s.nodeT = w.tick;
  return true;
}

/** A place at the edge of our own ground, as far as possible from what already spreads it. */
function frontier(w: World, p: Player, s: AiState, d: Def, mine: readonly Ent[], go: (k: string, x: number, y: number) => boolean): boolean {
  let bx = 0, by = 0, bv = -1e9;
  const src = mine.filter(e => e.def.reach > 5);
  for (let i = 0; i < 70; i++) {
    const a = w.rng.next() * 6.283, r = 5 + w.rng.next() * 17, x = Math.round(s.bx + cos(a) * r), y = Math.round(s.by + sin(a) * r);
    if (w.canPlace(d, x, y, p.id)) continue;
    let near = 99;
    for (const e of src) near = Math.min(near, dist(e.x, e.y, x + 0.5, y + 0.5));
    // Flat dry land around counts, and rather away from the enemy.
    let room = 0;
    for (let k = 0; k < 8; k++) if (w.nav.free(x + cos(k * 0.785) * 5, y + sin(k * 0.785) * 5, Nav.Ground, p.team)) room++;
    const v = near + room * 1.1 + dist(x, y, s.ex, s.ey) * 0.04 + w.rng.next() * 2;
    if (v > bv) { bv = v; bx = x; by = y; }
  }
  return bv > -1e9 && go(d.key, bx, by);
}

const taken = (w: World, p: Player, k: number, x: number, y: number): boolean =>
  w.ents.some(e => e.owner === p.id && e.orders.length > 0 && e.orders.some(o => o.t === OT.Build && o.k === k && o.x === x && o.y === y));

function pickOutpost(w: World, p: Player, s: AiState, mine: Ent[]): [number, number] | null {
  const a = mine.filter(e => e.def.site === Site.Ore && dist(e.x, e.y, s.bx, s.by) > 16);
  if (!a.length) return null;
  const e = a[w.rng.int(a.length)];
  for (const o of mine) if (armed(o) && dist(o.x, o.y, e.x, e.y) < 7) return null;
  void p;
  return [e.x, e.y];
}

function dock(w: World, p: Player, s: AiState, go: (k: string, x: number, y: number) => boolean): boolean {
  if (w.tick < s.dockT) return false;
  s.dockT = w.tick + 45 * TPS;
  const d = KEY[RACES[p.race].cast.sea[0]], q = w.nav.nearest(s.bx, s.by, Nav.Naval, p.team, 28, 3), f = w.nav.field(s.bx, s.by + 3.2, Nav.Ground, 0, p.team, w.tick);
  if (!q) return false;
  let best: [number, number] | null = null, bd = 1e9;
  for (let i = 0; i < 90; i++) {
    const k = i < 45 ? 14 : 26, x = Math.floor(q.x + (w.rng.next() - 0.5) * k), y = Math.floor(q.y + (w.rng.next() - 0.5) * k), e = w.canPlace(d, x, y, p.id);
    if (e !== 0 && e !== 4) continue;
    // Builders must be able to walk up to it.
    const g = w.nav.nearest(x + 2, y + 2, Nav.Ground, p.team, 6), way = g && f ? w.nav.distAt(f, g.x, g.y) : 65535;
    if (way < 60000 && way + (e === 4 ? 60 : 0) < bd) { bd = way + (e === 4 ? 60 : 0); best = [x, y]; }
  }
  return best !== null && go(d.key, best[0], best[1]);
}

/** Random search for a good building site that keeps the road and ramps open. */
function spot(w: World, p: Player, s: AiState, d: Def, cx: number, cy: number, r0: number, r1: number): [number, number] | null {
  let best: [number, number] | null = null, bs = -1e9;
  const big = d.builds.length > 0;
  for (let i = 0; i < 46; i++) {
    const a = w.rng.next() * 6.283, r = r0 + (r1 - r0) * Math.sqrt(w.rng.next());
    const x = Math.round(cx + cos(a) * r - d.w / 2), y = Math.round(cy + sin(a) * r - d.h / 2);
    if (w.canPlace(d, x, y, p.id)) continue;
    const mx = x + d.w / 2, my = y + d.h / 2;
    let ok = true;
    if (d.w > 1 || d.weapons.length) for (let k = 0; k < s.road.length && ok; k += 2) if (Math.abs(s.road[k] + 0.5 - mx) < d.w / 2 + 1.6 && Math.abs(s.road[k + 1] + 0.5 - my) < d.h / 2 + 1.6) ok = false;
    if (!ok) continue;
    if (big) {
      // The gate faces south: keep the yard free.
      const j = (y + d.h + 1) * w.map.w + x + 1;
      if (w.nav.tb[0][j] || w.nav.occ[j] || w.nav.occ[j + 2]) continue;
    }
    let v = -r * 0.3 + w.rng.next() * 1.5;
    if (d.weapons.length) v += -dist(mx, my, s.ex, s.ey) * 0.35 + w.nav.lvl[Math.floor(my) * w.map.w + Math.floor(mx)] * 1.5;
    else v += dist(mx, my, s.ex, s.ey) * 0.12;
    if (v > bs) { bs = v; best = [x, y]; }
  }
  return best;
}

/* ───────────── Production ───────────── */

function produce(w: World, p: Player, s: AiState): void {
  const T = w.tick / TPS, R = RACES[p.race], c = R.cast;
  let tot = 0;
  for (let i = 0; i < 5; i++) if (i !== Arm.Build) tot += s.comp[i];
  const frac = [s.comp[0] / tot, s.comp[1] / tot, s.comp[2] / tot, 0, s.comp[4] / tot];
  let army = 0, aaV = 0, sup = 0, arty = 0, airV = 0, scouts = 0, bag = 0;
  const have: Record<string, number> = {};
  const f: Ent[] = [];
  for (const e of w.ents) {
    if (e.owner !== p.id) continue;
    if (e.def.b) { if (e.build >= 1 && e.def.builds.length && !e.def.hq) f.push(e); continue; }
    if (e.def.wild || e.mom || e.ebb > 0 || e.load >= 0 || e.def.key === c.scav) continue;
    if (e.def.bp) { if (e.def.key !== R.worker) bag++; continue; }
    have[e.def.key] = (have[e.def.key] ?? 0) + 1;
    if (!armed(e)) { sup++; continue; }
    army += e.def.cost;
    if (DPS[e.def.id][Arm.Air] > 20) aaV += e.def.cost;
    if (e.def.weapons[0].min > 0) arty += e.def.cost;
    if (flies(e)) airV += e.def.cost;
    if (e.def.key === c.scout[0]) scouts++;
  }
  const K = skill(s);
  // They do not save either, otherwise a beaten army would be back within a minute.
  if (K.keep) p.metal = Math.min(p.metal, 1600 + p.inc * 25);
  // Easier opponents do not outgrow the player: they wait until he has something to fight with.
  if (K.keep && army > Math.max(K.base * (1.6 + w.tick / TPS / 300), s.foe * K.keep) * breath(w, K)) return;
  // Rich and nearly full: leave room for what is worth it.
  const big = p.cnt[KEY[c.hall].id] > 0 && p.metal > 3500, room = p.cap - p.pop - (big ? 24 : 0), pick = p.metal > 5000 && p.pop > p.cap * 0.7;
  for (const e of f) {
    if (e.q.length >= 2 || (e.morph >= 0 && e.def.up.length > 0)) continue;
    // While the army is away, machines of light may appear right behind it.
    const gx = s.ax || s.fx, gy = s.ax ? s.ay : s.fy;
    if (e.rx < 0 || dist(e.rx, e.ry, gx, gy) > 3) w.apply(p.id, [C.Rally, Math.round(gx * 8), Math.round(gy * 8), e.id]);
    if (e.def.key === c.hall) {
      if (p.metal > 900 && !e.q.length) {
        const a = e.def.builds.filter(k => w.allowed(p, KEY[k]) && (k !== 'vodnik' || !w.slag));
        if (a.length) w.apply(p.id, [C.Produce, KEY[a[w.rng.int(a.length)]].id, 1, e.id]);
      }
      continue;
    }
    // Leave metal for construction unless the army is thin.
    if (p.metal < 70 && army > 500 && e.q.length > 0) continue;
    if (p.metal < 30 && army > 900 + p.inc * 25) continue;
    let sum = 0;
    const opt: [number, number][] = [];
    for (const k of e.def.builds) {
      const d = KEY[k], n = have[k] ?? 0, gun = d.weapons[0];
      if (!w.allowed(p, d) || k === R.worker || d.pop * d.litter > room) continue;
      let v: number;
      if (d.bp) v = bag < 2 && p.inc > 35 ? 1.2 : 0;
      else if (!gun && d.brood && KEY[d.brood.key].speed === 0) v = n < (s.style === 2 ? 4 : 2) && army > 1800 ? 0.8 : 0;
      else if (!gun && d.shield) v = sup * 900 < army && army > 2600 ? 0.9 : 0;
      else if (d.raise) v = n * d.cost * (gun ? 5 : 6.5) < army + (gun ? 0 : 200) ? 1.5 : 0.02;
      else if (d.soul) v = n * d.cost * 7 < army ? 1.2 : 0.04;
      else if (!gun) v = sup * 700 < army && army > 1600 ? 1.1 : 0;
      else if (gun.emp) v = n < (s.style === 3 ? 5 : 2) && army > 3000 ? 1 : 0;
      else if (gun.cold) v = n * 1500 < army && army > 2200 ? 1.2 : 0;
      else if (gun.kami) v = s.diff > 0 && n * d.cost < army * (s.style === 1 ? 0.12 : 0.06) ? 0.9 : 0;
      else if (gun.sea) v = w.ents.some(o => o.team !== p.team && o.seen & (1 << p.team) && (o.def.nav === Nav.Naval || o.def.nav === Nav.Hover)) ? 1.1 : 0.12;
      else {
        const q = DPS[d.id];
        let o = 0;
        for (let a = 0; a < 5; a++) if (a !== Arm.Build) o += frac[a] * q[a];
        o += q[Arm.Build] * 0.12;
        v = Math.sqrt((o / d.cost) * 5) * Math.sqrt((grit(d) / d.cost) * 0.3);
        if (gun.min > 0) v *= arty > army * K.arty ? (K.keep ? 0 : 0.05) : 1.7;
        // Air only pays off against what cannot shoot back.
        if (d.nav === Nav.Air) v *= airV > army * K.air ? 0 : s.style === 3 ? 1.5 : 1;
        // Tiny machines eat up the room for the army; whoever chose them as his direction does not mind.
        if (d.cost < d.pop * 45) v *= p.pop > p.cap * 0.6 ? 0.15 : p.main >= 0 && PATHS[p.main].root.open[0] === k ? 1.1 : s.style === 1 ? 0.85 : 0.6;
        if (k === c.scout[0]) v = scouts < 2 || (s.style === 1 && T < 300 && scouts < 7) ? v * 1.3 : v * 0.25;
        if (gun.tgt === Tgt.Air) v = aaV < army * ((s.style === 1 ? 0.12 : 0.07) + frac[4] * (s.style === 1 ? 1 : 0.8)) ? 2.6 : 0.03;
        // Heavier machines as soon as they are affordable.
        v *= 1 + (d.tier - 1) * (p.inc > 45 ? 0.9 : 0.35);
        if (pick && d.tier < 3 && gun.tgt !== Tgt.Air) v *= 0.3;
      }
      if (v <= 0) continue;
      v *= v;
      opt.push([d.id, v]);
      sum += v;
    }
    if (!opt.length) continue;
    let r = w.rng.next() * sum;
    for (const [id, v] of opt) { r -= v; if (r <= 0) { w.apply(p.id, [C.Produce, id, 1, e.id]); break; } }
  }
}

/* ───────────── War ───────────── */

function command(w: World, p: Player, s: AiState): void {
  const T = w.tick, land: Ent[] = [], air: Ent[] = [], navy: Ent[] = [], raid: Ent[] = [], lay: Ent[] = [], pick: Ent[] = [], stray: Ent[] = [], scav = RACES[p.race].cast.scav;
  let hqs = false;
  for (const q of w.players) if (q.team !== p.team && q.alive && q.kind !== 'horde' && dist(q.sx, q.sy, s.ex, s.ey) < 1) hqs = true;
  if (!hqs) aim(w, p, s);
  for (const e of w.ents) {
    if (e.owner !== p.id || e.def.b || e.def.bp || e.exit > 0 || e.def.wild || e.load >= 0) continue;
    if (e.def.key === scav) { pick.push(e); continue; }
    if (e.ebb > 0) { if (!e.orders.length) stray.push(e); continue; }
    // Fleas stay with the giant that made them.
    if (e.mom && w.byId[e.mom]) continue;
    if (e.def.brood && KEY[e.def.brood.key].speed === 0) { lay.push(e); continue; }
    if (s.errand.length && s.errand.includes(e.id)) { if (e.orders.length) continue; s.errand.splice(s.errand.indexOf(e.id), 1); }
    if (s.raid.includes(e.id)) raid.push(e);
    // Slow flying fortresses go with the army, not with the bombers.
    else if (flies(e) && !e.def.giant && (e.def.plane || e.def.speed > 3.2)) air.push(e);
    else if (e.def.nav === Nav.Naval) navy.push(e);
    else land.push(e);
  }
  let mine = 0;
  for (const e of land) mine += might(e);

  /* Enemies in our territory */
  let hx = 0, hy = 0, hv = 0, near = 1e9;
  const bit = 1 << p.team;
  for (const e of w.ents) {
    if (e.team === p.team || !(e.seen & bit) || e.def.b) continue;
    const m = might(e);
    if (m <= 0) continue;
    const d = Math.min(dist(e.x, e.y, s.bx, s.by), dist(e.x, e.y, s.fx, s.fy) + 6);
    let close = d < 24;
    if (!close) for (const b of w.around(e.x, e.y, 9)) if (b.owner === p.id && b.def.b) { close = true; break; }
    if (!close) continue;
    hv += m;
    if (d < near) { near = d; hx = e.x; hy = e.y; }
  }
  s.def = hv;

  const ids = (a: Ent[]): number[] => a.map(e => e.id);
  const send = (c: C, a: Ent[], x: number, y: number): void => { if (a.length) w.apply(p.id, [c, 0, Math.round(x * 8), Math.round(y * 8), ...ids(a)]); };
  let cx = 0, cy = 0, cn = 0;
  // Room a gathered army needs; hundreds of machines do not fit where twenty did.
  const RG = 8 + Math.sqrt(land.length) * 0.75;
  // On the march only the strike force counts, not the fresh machines at home.
  const out = s.mode === 1 ? land.filter(e => dist(e.x, e.y, s.fx, s.fy) > RG * 1.1) : land, grp = out.length >= 4 ? out : land;
  for (const e of grp) { const k = might(e) + 10; cx += e.x * k; cy += e.y * k; cn += k; }
  if (cn) { cx /= cn; cy /= cn; }

  if (hv > 0 && (s.mode !== 1 || hv > mine * 0.45 || dist(cx, cy, hx, hy) < 30)) {
    // Everyone defends, with ships and aircraft that can help.
    const idle = land.filter(e => !e.orders.length || s.mode !== 1 || dist(e.x, e.y, hx, hy) < 34);
    if (T - s.t > 30 || s.mode === 0) {
      const go = idle.filter(e => { const o = e.orders[0]; return !o || dist(o.gx, o.gy, hx, hy) > 6; });
      send(C.AMove, go, hx, hy);
      send(C.AMove, air.filter(e => DPS[e.def.id][Arm.Heavy] > 0 || s.comp[Arm.Air] > 0.5).filter(e => { const o = e.orders[0]; return !o || dist(o.gx, o.gy, hx, hy) > 7; }), hx, hy);
      if (s.mode === 1 && hv > mine * 0.45) { s.mode = 0; s.t = T; }
    }
  } else if (s.mode === 0) {
    /* Gather, then strike when strong enough. */
    const away = land.filter(e => !e.orders.length && dist(e.x, e.y, s.fx, s.fy) > RG * 0.8);
    send(C.AMove, away, s.fx, s.fy);
    const full = p.pop > p.cap * 0.88, home = land.filter(e => dist(e.x, e.y, s.fx, s.fy) < RG * 1.15);
    let hm = 0;
    for (const e of home) hm += might(e);
    /* An easier opponent sends only as much as the player can take, and leaves him time in between. */
    const K = skill(s), most = K.push ? Math.max(K.base * (1 + s.atk * 0.3), s.foe * K.push) * breath(w, K) : 1e9;
    const bigger = K.push ? Math.min(most * 0.8, s.need) : Math.max(s.need, s.style === 1 && manner(s) === 0 ? 1100 : 0);
    if (K.push && (T < K.calm * TPS || T - s.t < K.rest * (0.4 + 0.6 * s.crowd) * TPS)) { /* not yet */ }
    else if (K.push && home.length >= 3 && hm >= bigger) {
      const t = target(w, p, s, cx, cy), go: Ent[] = [];
      let v = 0;
      for (const e of home.sort((a, b) => a.def.cost - b.def.cost || a.id - b.id)) if (v + might(e) <= most) { v += might(e); go.push(e); }
      if (t && go.length >= 3) {
        s.mode = 1; s.t = T; s.tx = t[0]; s.ty = t[1]; s.atk++;
        s.raid = [];
        send(C.AMove, go, s.tx, s.ty);
      }
    } else if (!K.push && home.length >= 5 && (hm > bigger || full)) {
      const t = target(w, p, s, cx, cy);
      if (t) {
        const guard = Math.max(at(s, s.thr, t[0], t[1], 1), 150);
        if (hm > guard * (manner(s) === 1 ? 0.95 : 1.2) || full || (T - s.t > 240 * TPS && hm > guard * 0.7)) {
          s.mode = 1; s.t = T; s.tx = t[0]; s.ty = t[1]; s.atk++;
          s.need = Math.min(34000, s.need * (s.style === 1 ? 1.22 : 1.38) + 350);
          send(C.AMove, home, s.tx, s.ty);
        }
      }
    }
  } else if (s.mode === 1) {
    if (RACES[p.race].warp && skill(s).full) forward(w, p, s, cx, cy);
    /* Compare forces around the army and decide: press on or save the machines. */
    const front = land.filter(e => dist(e.x, e.y, cx, cy) < RG * 1.3);
    let a = 0, b = 0;
    for (const e of front) a += might(e);
    for (const e of w.ents) if (e.team !== p.team && e.seen & bit && e.build >= 1 && dist(e.x, e.y, cx, cy) < RG * 1.3) b += might(e);
    for (const e of w.ents) if (e.team === p.team && e.owner !== p.id && !e.def.b && dist(e.x, e.y, cx, cy) < RG * 1.3) a += might(e);
    if (front.length < 3 || (skill(s).full && b > a * (s.style === 1 ? 2.3 : 1.75))) {
      s.mode = 2; s.t = T;
      send(C.Move, land, s.fx, s.fy);
    } else if (!known(w, p, s.tx, s.ty) || T - s.t > 150 * TPS) {
      const t = p.mercy ? null : target(w, p, s, cx, cy);
      if (t && T - s.t < 420 * TPS) { s.tx = t[0]; s.ty = t[1]; send(C.AMove, land, s.tx, s.ty); s.t = Math.max(s.t, T - 60 * TPS); }
      else { s.mode = 2; s.t = T; send(C.AMove, land, s.fx, s.fy); }
    } else {
      const lost = land.filter(e => !e.orders.length && dist(e.x, e.y, s.tx, s.ty) > 5);
      // Late arrivals join only in groups.
      const join = lost.filter(e => dist(e.x, e.y, cx, cy) < RG * 1.7);
      send(C.AMove, join, s.tx, s.ty);
      const fresh = lost.filter(e => dist(e.x, e.y, s.fx, s.fy) < RG * 1.2);
      if (!skill(s).push && fresh.length >= Math.max(8, out.length * 0.22)) send(C.AMove, fresh, s.tx, s.ty);
    }
  } else if (T - s.t > 12 * TPS) {
    const back = land.filter(e => dist(e.x, e.y, s.fx, s.fy) < RG * 1.1).length;
    if (back > land.length * 0.6 || T - s.t > 40 * TPS) { s.mode = 0; s.t = T; }
  }

  if (s.mode !== 1) s.ax = s.ay = 0;

  /* The raised have not much time: at the nearest enemy, otherwise along with the army. */
  for (const e of stray) {
    let bd = 26, bx = 0, by = 0;
    for (const o of w.ents) if (o.team !== p.team && !o.def.wall && (o.seen | (o.def.b ? o.known : 0)) & bit) { const g = dist(o.x, o.y, e.x, e.y); if (g < bd) { bd = g; bx = o.x; by = o.y; } }
    if (bx) send(C.AMove, [e], bx, by); else if (s.mode === 1) send(C.AMove, [e], s.tx, s.ty); else send(C.AMove, [e], s.fx, s.fy);
  }
  /* Collectors go where the most lies and nobody shoots. */
  const jobless = pick.filter(e => !e.orders.length && !e.auto && e.phase === 0);
  if (jobless.length && w.wrecks.length) {
    let best = null, bv = 0;
    for (const q of w.wrecks) {
      if (q.metal < 12 || q.up || !w.fog.exp[p.team][Math.floor(q.y) * w.map.w + Math.floor(q.x)] || at(s, s.thr, q.x, q.y, 0) > 130) continue;
      const v = q.metal / (24 + dist(q.x, q.y, s.bx, s.by));
      if (v > bv && !pick.some(e => dist(e.hx, e.hy, q.x, q.y) < 12 || (e.orders.length > 0 && dist(e.orders[0].x, e.orders[0].y, q.x, q.y) < 12))) { bv = v; best = q; }
    }
    if (best) send(C.Move, jobless.slice(0, 2), best.x, best.y);
  }

  /* Careful players pull badly damaged heavy machines out. */
  if (skill(s).full) {
    const hurt = land.filter(e => e.def.tier >= 2 && !e.def.giant && e.hp < e.hpm * 0.24 && T - e.hit < 40 && dist(e.x, e.y, s.bx, s.by) > 20);
    if (hurt.length) send(C.Move, hurt, s.bx, s.by + 4);
  }

  /* Raids on lonely mines */
  if (raid.length < s.raid.length) s.raid = ids(raid);
  errands(w, p, s, land);
  if (T > skill(s).raid * TPS && T > s.raidT && s.def === 0) {
    s.raidT = T + (s.style === 1 ? 65 : 120) * TPS;
    const fast = land.filter(e => e.def.speed >= 2.7 && armed(e) && DPS[e.def.id][Arm.Build] > 5 && dist(e.x, e.y, s.fx, s.fy) < 14).slice(0, 6);
    if (fast.length >= 3) {
      let best: Ent | null = null, bs = 0;
      for (const e of w.ents) if (e.team !== p.team && e.def.b && e.known & bit && (e.def.income > 0 || e.def.power > 0) && !armed(e)) {
        const v = e.def.cost / (80 + at(s, s.thr, e.x, e.y, 0)) / (30 + dist(e.x, e.y, s.fx, s.fy));
        if (v > bs) { bs = v; best = e; }
      }
      if (best) { s.raid = ids(fast); send(C.AMove, fast, best.x, best.y); }
    }
  }
  if (raid.length && raid.every(e => !e.orders.length)) {
    s.raid = [];
    send(C.Move, raid, s.fx, s.fy);
  }

  /* Air wing */
  const strike = air.filter(e => DPS[e.def.id][Arm.Build] > 0 || DPS[e.def.id][Arm.Heavy] > 0), hunters = air.filter(e => !strike.includes(e));
  if (hunters.length && T % 5 === 0) {
    let t: Ent | null = null;
    for (const e of w.ents) if (e.team !== p.team && flies(e) && e.seen & bit && dist(e.x, e.y, s.bx, s.by) < 46) { t = e; break; }
    const l = hunters.filter(e => !e.orders.length);
    if (t) send(C.AMove, l, t.x, t.y);
    else if (strike.length && s.airT > 0) send(C.AMove, l, s.tx, s.ty);
    else send(C.AMove, l.filter(e => dist(e.hx, e.hy, s.bx, s.by) > 8), s.bx, s.by);
  }
  let am = 0;
  for (const e of strike) am += might(e);
  const ready = strike.filter(e => !e.orders.length);
  const SK = skill(s);
  if (hv === 0 && s.diff > 0 && T > SK.calm * TPS * 1.4 && ready.length >= (s.style === 3 ? 4 : 5) && ready.length > strike.length * 0.6 && T > s.airT) {
    let best: Ent | null = null, bs = 0;
    for (const e of w.ents) if (e.team !== p.team && e.def.b && e.known & bit && !e.def.wall && (!e.def.hq || !p.mercy)) {
      const aa = at(s, s.aa, e.x, e.y, 0);
      if (aa > am * 0.8) continue;
      let v = e.def.cost * (e.def.sup ? 2.4 : e.def.income > 0 || e.def.power > 0 ? 1.7 : 1) / (120 + aa) / (40 + dist(e.x, e.y, s.bx, s.by));
      if (armed(e)) v *= 0.5;
      if (v > bs) { bs = v; best = e; }
    }
    if (best) {
      s.airT = T + (25 + SK.rest * 0.6) * TPS;
      // Less experienced pilots come in small flights.
      if (SK.push) ready.length = Math.min(ready.length, s.diff === 1 ? 4 : 8);
      w.apply(p.id, [C.Attack, 0, best.id, ...ids(ready)]);
      for (const e of ready) w.apply(p.id, [C.Move, 1, Math.round(s.bx * 8), Math.round(s.by * 8), e.id]);
    }
  }
  const lone = ready.filter(e => dist(e.hx, e.hy, s.bx, s.by) > 14);
  if (lone.length) send(C.Move, lone, s.bx, s.by);

  /* Minelayers wander in front of the gathering point */
  for (const e of lay) if (!e.orders.length) {
    const a = w.rng.next() * 6.283, r = 3 + w.rng.next() * 11, out = atan2(s.ey - s.fy, s.ex - s.fx);
    send(C.Move, [e], clamp(s.fx + cos(out) * 6 + cos(a) * r, 3, w.map.w - 3), clamp(s.fy + sin(out) * 6 + sin(a) * r, 3, w.map.h - 3));
  }

  /* Navy patrols towards the enemy coast */
  if (navy.length >= 3 && T % 3 === 0 && T > SK.calm * TPS * 1.2) {
    const l = navy.filter(e => !e.orders.length), t = w.nav.nearest(s.ex, s.ey, Nav.Naval, p.team, 26, 2);
    if (t && l.length >= Math.min(6, navy.length * 0.7)) send(C.AMove, l, t.x, t.y);
  }

  /* Scouting */
  if (T > s.scoutT) {
    s.scoutT = T + (skill(s).full ? 55 : 110) * TPS;
    const e = [...land, ...air].find(u => RACES[p.race].cast.scout.includes(u.def.key) && !u.orders.length);
    const spots = w.map.sites;
    if (e) {
      if (s.scoutI % 2 === 0) send(C.Move, [e], s.ex, s.ey);
      else if (spots.length) { const q = spots[(s.scoutI * 7) % spots.length]; send(C.Move, [e], q.x, q.y); }
      w.apply(p.id, [C.Move, 1, Math.round(s.fx * 8), Math.round(s.fy * 8), e.id]);
      s.scoutI++;
    }
  }
}

/** A beacon behind an army on its way: fresh machines appear next to it instead of walking across the map. */
function forward(w: World, p: Player, s: AiState, cx: number, cy: number): void {
  const d = KEY[RACES[p.race].beacon];
  let b: Ent | null = null, bd = 17;
  for (const e of w.ents) if (e.owner === p.id && e.def.reach && !e.def.hq) { const g = dist(e.x, e.y, cx, cy); if (g < bd) { bd = g; b = e; } }
  if (b) {
    if (b.build >= 1 && at(s, s.thr, b.x, b.y, 0) < 900) { const a = atan2(s.ty - b.y, s.tx - b.x); s.ax = clamp(b.x + cos(a) * 3, 3, w.map.w - 3); s.ay = clamp(b.y + sin(a) * 3, 3, w.map.h - 3); }
    return;
  }
  s.ax = s.ay = 0;
  if (w.tick - s.nodeT < 25 * TPS || p.metal < d.cost * 2 || dist(cx, cy, s.bx, s.by) < 26) return;
  const back = atan2(cy - s.ty, cx - s.tx);
  for (let i = 0; i < 24; i++) {
    const a = back + (w.rng.next() - 0.5) * 2.4, r = 4 + w.rng.next() * 7, x = Math.round(cx + cos(a) * r), y = Math.round(cy + sin(a) * r);
    if (w.canPlace(d, x, y, p.id)) continue;
    w.apply(p.id, [C.Build, 0, d.id, x, y]);
    s.nodeT = w.tick;
    return;
  }
}

const known = (w: World, p: Player, x: number, y: number): boolean => {
  for (const e of w.around(x, y, 7)) if (e.team !== p.team && e.def.b && !e.def.wall && e.known & (1 << p.team)) return true;
  // Never been there yet: keep going.
  return !w.fog.exp[p.team][Math.floor(clamp(y, 0, w.map.h - 1)) * w.map.w + Math.floor(clamp(x, 0, w.map.w - 1))];
};

/** Most rewarding known enemy position for the land army. */
function target(w: World, p: Player, s: AiState, cx: number, cy: number): [number, number] | null {
  let bs = 0, bx = s.ex, by = s.ey;
  const bit = 1 << p.team, soft = s.atk < edge(s);
  if (soft) { const a = atan2(s.by - s.ey, s.bx - s.ex); bx += cos(a) * 15; by += sin(a) * 15; }
  for (const e of w.ents) {
    if (e.team === p.team || !e.def.b || e.def.wall || !(e.known & bit) || (soft && e.def.hq)) continue;
    const th = at(s, s.thr, e.x, e.y, 0), d = dist(e.x, e.y, cx, cy);
    let v = (e.def.cost + 150) * (e.def.income > 0 ? 1.8 : e.def.builds.length ? 1.3 : 1) * (e.def.hq ? 1.6 : 1);
    v /= (350 + th) * (28 + d);
    if (v > bs) { bs = v; bx = e.x; by = e.y + e.def.h / 2 + 0.6; }
  }
  return [bx, by];
}

/* ───────────── Development ───────────── */

/** What each manner likes: strategist, conqueror, builder, flyer. */
const TASTE: Readonly<Record<string, readonly number[]>> = {
  krunyr: [1, 1.5, 1.2, 0.5], hejno: [1, 1.5, 0.8, 0.7], kridla: [1, 1.1, 0.6, 6], jed: [1, 0.8, 1.4, 0.6], podzemi: [0.8, 0.8, 1.4, 0.4],
  hrbitov: [1.1, 1.3, 1.1, 0.6], koroze: [1, 1, 1.3, 0.6], kocovnici: [0.9, 1.5, 0.7, 0.7], prizraky: [1, 1.1, 0.6, 6], srotiste: [1, 0.9, 1.5, 0.6],
  zare: [1, 1.1, 1.2, 0.6], ozvena: [1, 1.4, 0.8, 0.5], skok: [1, 1.4, 0.6, 0.8], nebesa: [1, 1.1, 0.6, 6], bazalt: [0.8, 0.3, 1.8, 0.5],
  ocel: [1, 1.6, 1, 0.5], prumysl: [1.1, 0.9, 1.4, 0.7], nebe: [1, 1.1, 0.6, 6], palba: [1, 0.7, 1.3, 0.6], pevnost: [0.8, 0.3, 1.8, 0.5], more: [0.7, 0.5, 0.5, 0.3],
};
const BONUS: Readonly<Record<string, number>> = {
  pancir: 1, tvrdokov: 1, nabijece: 1, polni: 0.8, dalka2: 0.9, baterie: 0.9, zamerovac: 0.6, zelezobeton: 0.7, linky: 1.1, vrtani: 1.2, tavirna: 0.8, sber: 0.8,
  motor: 0.9, veterani: 1, letskola: 1.1, forsaz: 0.8, pozorovatelny: 0.6, lodocel: 1, kopule: 1, bleskojem: 0.9, morana: 0.9, slunovrat: 0.9, krtek: 0.7,
  chitin: 1, kusadla: 1, leptadlo: 1, feromony: 1, hojivost: 0.8, zravost: 0.9, zlatyvosk: 0.8, koreny: 1.2, plodnost: 1.1, instinkt: 1, krovky: 1.1, povetru: 0.8, ostny: 0.7, nory: 0.6, sirna: 0.9, pavucinec: 0.8, rojnice: 0.9, hrobarik: 1,
  zaplaty: 1, hreby: 1, hladovarez: 1.1, bdeni: 1.1, silamrtvych: 1.2, nafta: 0.8, vykup: 1, valce: 1.2, smeny: 1.1, baleni: 0.6, pametnici: 1, mlha: 1.1, pruvan: 0.8, dlouhehlavne: 0.8, strasak: 1, zvonice: 0.9, katapult: 0.9, umiracek: 1.2, soudnyden: 1,
  cistota: 1.1, hrany: 1, ohnisko: 0.7, proudeni: 1.1, silnestity: 1.1, tristeni: 1, zrani: 1.1, rezonance: 1, krok: 0.8, druhyskok: 0.9, pamet: 1, jiskreni: 1.1, slunecnivitr: 0.8, silnepole: 0.8, tvrdykamen: 0.7, cocka: 0.9, zatmeni: 1, malachit: 1,
};
/** Worth of a machine for its price against what this enemy fields. */
function fits(s: AiState, d: Def): number {
  const q = DPS[d.id];
  let tot = 0, o = 0;
  for (let a = 0; a < 5; a++) if (a !== Arm.Build) { tot += s.comp[a]; o += s.comp[a] * q[a]; }
  return Math.sqrt((Math.max(o / tot, 1) + q[Arm.Build] * 0.12) / d.cost * 5) * Math.sqrt((grit(d) / d.cost) * 0.3);
}
/** Does this direction bring aircraft at once? */
const flying = (a: Path): boolean => a.root.open.some(k => KEY[k].nav === Nav.Air);
const taste = (s: AiState, a: Path): number => (TASTE[a.key]?.[s.style] ?? 1) * (flying(a) && airy(s) > 0.3 ? 1.2 : 1);

/** A strategist takes on the manners of the direction he has chosen. */
const settle = (s: AiState, id: number): void => { if (s.style === 0) s.style = flying(PATHS[id]) ? 3 : PATHS[id].key === 'pevnost' || PATHS[id].key === 'bazalt' ? 2 : 0; };

function develop(w: World, p: Player, s: AiState): void {
  const K = skill(s), T = w.tick / TPS;
  if (p.draw.length) {
    let best = p.draw[0], bv = -1;
    if (p.main < 0 && p.draw.includes(p.want)) { w.apply(p.id, [C.Path, p.want]); settle(s, p.want); return; }
    for (const id of p.draw) { const v = taste(s, PATHS[id]) * (0.5 + w.rng.next()); if (v > bv) { bv = v; best = id; } }
    w.apply(p.id, [C.Path, best]);
    settle(s, best);
    return;
  }
  if (p.devW >= 0) return;
  const a = nextRow(p, 0), b = nextRow(p, 1);
  // The second direction is cheaper: take its next step first, unless the main one is about to bring heavy machines.
  const t = b > 0 && (a < 0 || b === 1 || COSTS[1][b].cost < COSTS[0][a].cost * 0.6) ? 1 : 0, row = t ? b : a;
  if (row < 0 || T < K.steps[t ? Math.min(3, row + 1) : row - 1]) return;
  const c = COSTS[t][row];
  // Not while the enemy stands in the base, and only when the economy can feed both the step and the army.
  if (s.def > 600 || p.metal + p.inc * c.time * 0.55 < c.cost) return;
  const val = (q: Perk): number => { const d = q.open.length === 1 ? KEY[q.open[0]] : null; return (d && !d.b && d.weapons.length && !d.giant ? fits(s, d) * 1.1 : BONUS[q.key] ?? 0.8) * (0.65 + w.rng.next() * 0.7); };
  const o = (t ? p.tree2 : p.tree)[row - 1];
  w.apply(p.id, [C.Dev, t, val(PERKS[o[1]]) > val(PERKS[o[0]]) ? 1 : 0]);
}

/** Small parties for whatever lies about on the map. */
function errands(w: World, p: Player, s: AiState, land: readonly Ent[]): void {
  const L = w.life, K = skill(s);
  if (!L || !K.greed || s.def > 0 || w.tick < Math.max(100, K.calm * 0.5) * TPS || land.length < 7) return;
  const go = (x: number, y: number, n: number, fast: boolean): void => {
    const a = land.filter(e => !e.orders.length && !s.errand.includes(e.id) && !e.def.giant && e.def.weapons[0]?.min === 0 && !e.def.weapons[0].kami && e.def.tier < 3 && (!fast || e.def.speed >= 2.3));
    if (a.length < n) return;
    a.sort((q, r) => (fast ? r.def.speed - q.def.speed : 0) || dist(q.x, q.y, x, y) - dist(r.x, r.y, x, y) || q.id - r.id);
    const ids = a.slice(0, n).map(e => e.id);
    s.errand.push(...ids);
    w.apply(p.id, [C.AMove, 0, Math.round(x * 8), Math.round(y * 8), ...ids]);
  };
  const mine = (x: number, y: number): number => dist(x, y, s.fx, s.fy), his = (x: number, y: number): number => dist(x, y, s.ex, s.ey);
  if (K.greed > 1) for (const d of L.drops) if (d.t < 13 * TPS && !s.crates.includes(d.id) && mine(d.x, d.y) < his(d.x, d.y) * 1.15) { s.crates.push(d.id); go(d.x, d.y, s.diff > 2 ? 4 : 2, true); return; }
  if (w.tick < s.errT) return;
  s.errT = w.tick + (s.diff > 2 ? 35 : 75) * TPS;
  let best = null, bd = 1e9;
  for (const l of L.labs) if (l.team !== p.team && mine(l.x, l.y) < bd && at(s, s.thr, l.x, l.y, 0) < 900) { bd = mine(l.x, l.y); best = l; }
  if (best) go(best.x, best.y, s.diff > 2 ? 6 : 4, false);
}

/* ───────────── Cards, powers, superweapons ───────────── */

function special(w: World, p: Player, s: AiState): void {
  const bit = 1 << p.team;
  if (p.pick > 0 && p.offer.length) {
    const like: Record<string, number> = { palba: 3, vysadek: 3, emp: 2.4, opravy: 2, druzice: 0.6, stit: 1.5, nalet: 3 };
    let best = p.offer[0], bs = -1;
    for (const c of p.offer) { const v = like[CARDS[c].key] + w.rng.next(); if (v > bs) { bs = v; best = c; } }
    w.apply(p.id, [C.Card, best]);
  }
  develop(w, p, s);

  /** Densest visible or known enemy cluster. */
  const cluster = (r: number, seen: boolean, bld: number): [number, number, number] => {
    let bv = 0, bx = 0, by = 0, n = 0;
    for (const e of w.ents) {
      if (e.team === p.team || e.def.wall || !((seen ? e.seen : e.known) & bit) || (!e.def.b && !(e.seen & bit))) continue;
      if (++n % 3) continue;
      let v = 0, own = 0;
      for (const o of w.around(e.x, e.y, r)) {
        if (o.team === p.team) own += o.def.cost;
        else if ((o.seen | (o.def.b ? o.known : 0)) & bit) v += o.def.cost * (o.def.b ? bld : 1);
      }
      v -= own * 1.5;
      if (v > bv) { bv = v; bx = e.x; by = e.y; }
    }
    return [bx, by, bv];
  };
  if (skill(s).full || (s.diff === 2 && w.tick > 600 * TPS)) for (let i = 0; i < p.cards.length; i++) {
    const c = CARDS[p.cards[i]];
    if (p.cd[i] > 0) continue;
    const use = (x: number, y: number): void => w.apply(p.id, [C.Power, c.id, Math.round(x * 8), Math.round(y * 8)]);
    if (c.key === 'palba' || c.key === 'nalet') { const q = cluster(5, true, 0.8); if (q[2] > 700) use(q[0], q[1]); }
    else if (c.key === 'emp') { const q = cluster(6, true, 0.6); if (q[2] > 1100 && (s.mode === 1 || s.def > 0)) use(q[0], q[1]); }
    else if (c.key === 'opravy' || c.key === 'stit') {
      let best: Ent | null = null, bv = 0;
      for (const e of w.ents) {
        if (e.owner !== p.id || w.tick - e.hit > 40) continue;
        let v = 0;
        for (const o of w.around(e.x, e.y, c.r)) if (o.team === p.team) v += o.def.cost * (c.key === 'opravy' ? 1 - o.hp / o.hpm : 0.35);
        if (v > bv) { bv = v; best = e; }
      }
      if (best && bv > 420) use(best.x, best.y);
    } else if (c.key === 'vysadek') {
      if (s.def > 0) use(s.fx, s.fy);
      else if (s.mode === 1 && w.tick - s.t > 15 * TPS) {
        const e = w.ents.find(o => o.owner === p.id && o.orders.length > 0 && o.orders[0].t === OT.AMove && w.tick - o.hit < 60);
        if (e) use(e.x, e.y);
      }
    } else if (c.key === 'druzice' && w.tick % 3 === 0) use(s.ex, s.ey);
  }
  for (const e of w.ents) {
    if (e.owner !== p.id || !e.def.sup || e.def.sup === 'destnik' || e.build < 1) continue;
    if (e.beam > 0) {
      // Drag the ray from building to building.
      let best: Ent | null = null, bd = 1e9;
      for (const o of w.ents) if (o.team !== p.team && !o.def.wall && (o.seen | (o.def.b ? o.known : 0)) & bit) {
        const d = dist(o.x, o.y, e.bmx, e.bmy) - o.def.cost * 0.004;
        if (d > 1.5 && d < bd) { bd = d; best = o; }
      }
      if (best) w.apply(p.id, [C.Super, e.id, Math.round(best.x * 8), Math.round(best.y * 8)]);
    } else if (e.charge >= 1) {
      // Stopped time only pays off where somebody is there to use it.
      const still = e.def.sup === 'zatmeni', q = still ? cluster(8, true, 0.6) : cluster(e.def.sup === 'morana' ? 9 : 7, false, 1.4);
      if (q[2] > (still ? 2600 : 1400) && (!still || s.mode === 1 || s.def > 0)) w.apply(p.id, [C.Super, e.id, Math.round(q[0] * 8), Math.round(q[1] * 8)]);
    }
  }
}

export const headingTo = atan2;
