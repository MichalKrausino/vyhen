// The computer opponent. It sees only what its team sees, remembers it, and issues the same commands a player would.
import { atan2, clamp, cos, dist, sin } from '../core/math.js';
import { Arm, DEFS, DMG_TABLE, Def, KEY, Nav, Site, TECHS, TPS, Tgt, reqMet } from './defs.js';
import { CARDS } from './doctrine.js';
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
  /** Stops growing its economy at this income per second. */
  rich: number;
  /** Earliest second, third level, and giants. */
  t2: number; t3: number; t4: number;
  /** From which attack on it goes for the headquarters and for one target after another; until then it only bites at the edges. */
  hq: number;
  /** Superweapons; first raid on mines; plays with everything it has (retreats, saves machines, uses powers). */
  sup: boolean; raid: number; full: boolean;
}
export const SKILL: readonly Skill[] = [
  { rate: 0.5, slow: 3.5, calm: 600, rest: 210, push: 0.25, base: 260, keep: 0.3, mines: 6, lines: 2, towers: 0.3, air: 0.08, arty: 0.08, rich: 34, t2: 660, t3: 1500, t4: 3600, hq: 7, sup: false, raid: 1e9, full: false },
  { rate: 0.7, slow: 2.6, calm: 390, rest: 150, push: 0.42, base: 420, keep: 0.5, mines: 9, lines: 3, towers: 0.5, air: 0.16, arty: 0.14, rich: 60, t2: 420, t3: 960, t4: 1800, hq: 5, sup: false, raid: 1e9, full: false },
  { rate: 0.75, slow: 1.9, calm: 270, rest: 130, push: 0.48, base: 520, keep: 0.56, mines: 10, lines: 4, towers: 0.55, air: 0.2, arty: 0.16, rich: 74, t2: 360, t3: 780, t4: 1400, hq: 3, sup: true, raid: 600, full: false },
  { rate: 0.95, slow: 1.4, calm: 160, rest: 45, push: 1.1, base: 900, keep: 1.5, mines: 24, lines: 9, towers: 0.9, air: 0.5, arty: 0.22, rich: 260, t2: 200, t3: 480, t4: 840, hq: 2, sup: true, raid: 260, full: true },
  { rate: 1.15, slow: 1, calm: 0, rest: 0, push: 0, base: 0, keep: 0, mines: 40, lines: 16, towers: 1, air: 1, arty: 0.24, rich: 1e9, t2: 0, t3: 0, t4: 0, hq: 0, sup: true, raid: 0, full: true },
];

/** A partner of a human does not hold back for the enemy's sake; only its economy follows the level. */
const MATE: readonly Skill[] = SKILL.map(k => ({ ...k, push: 0, keep: 0, hq: 0, lines: Math.max(4, k.lines), air: Math.max(0.3, k.air), arty: 0.24 }));
const skill = (s: AiState): Skill => (s.mate ? MATE : SKILL)[s.diff];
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
}

/** Damage per second of a unit type against each armour class, and a rough toughness. */
/** Incomes are this many times higher than the thresholds below were written for. */
const PACE = 2;
const DPS: number[][] = DEFS.map(d => [0, 1, 2, 3, 4].map(a => d.weapons.reduce((s, w) => {
  if (!(w.tgt & (a === Arm.Air ? Tgt.Air : Tgt.Ground))) return s;
  // A charge works once, a laser only gets going after a while.
  const cyc = w.kami ? 7 : w.reload + (w.burst - 1) * w.gap, spl = 1 + Math.min(1.4, w.splash * 0.35) + (w.chain ? 1.1 : 0) + w.ramp * 0.4;
  return s + ((w.dmg * w.burst) / cyc) * DMG_TABLE[w.type][a] * spl;
}, 0)));

const BLK = 8;

export function newAi(w: World, p: Player, diff: number, style: number): AiState {
  const gw = Math.ceil(w.map.w / BLK), z = (): number[] => new Array<number>(gw * gw).fill(0);
  return {
    diff, style, bx: p.sx, by: p.sy, fx: p.sx, fy: p.sy, ex: 0, ey: 0, road: [], gw, thr: z(), aa: z(), val: z(), comp: [1, 2, 0, 0, 0.2],
    mode: 0, t: 0, tx: 0, ty: 0, need: [1900, 1200, 3200, 2000][style], atk: 0, raid: [], raidT: (style === 1 ? 110 : 200) * TPS, airT: 0,
    scoutT: 25 * TPS, scoutI: 0, naval: false, def: 0, foeSup: false, foe: 0, mate: false, crowd: 1,
  };
}

const armed = (e: Ent): boolean => e.def.weapons.length > 0;
const flies = (e: Ent): boolean => e.def.nav === Nav.Air && !e.def.b;
const might = (e: Ent): number => (armed(e) ? e.def.cost * (e.def.b ? 1.7 : 1) * (0.35 + (0.65 * e.hp) / e.hpm) : 0);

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
  for (const e of w.ents) if (e.team !== p.team && !e.def.wild && e.def.key !== 'velitelstvi') sum[e.team] = (sum[e.team] ?? 0) + might(e);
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
  const mine: Ent[] = [], free: Ent[] = [];
  let open = 0, builders = 0;
  const plan = new Uint16Array(DEFS.length);
  for (const e of w.ents) {
    if (e.owner !== p.id) continue;
    if (e.def.b) { mine.push(e); if (e.build < 1) open++; if (e.morph >= 0) { open += 0.5; plan[e.morphTo]++; } }
    else if (e.def.bp > 0) {
      builders++;
      if (!e.orders.length) free.push(e);
      else for (const o of e.orders) if (o.t === OT.Build && !w.byId[w.nav.occ[o.y * w.map.w + o.x]]) { open++; plan[o.k]++; }
    }
  }
  const num = (k: string): number => p.all[KEY[k].id] + plan[KEY[k].id];
  const T = w.tick / TPS, inc = p.inc / PACE, st = manner(s), K = skill(s);
  const hq = mine.find(e => e.def.key === 'velitelstvi');

  /* Builders */
  const wantB = Math.min(8, 3 + Math.floor(inc / 22) + (st === 2 ? 1 : 0));
  if (hq && builders + hq.q.length < wantB && hq.q.length < 2) w.apply(p.id, [C.Produce, KEY.mravenec.id, 1, hq.id]);
  if (!free.length) return;
  if (open > 1.5 + inc / 24) return;

  const land = num('dilna') + num('strojirna') + num('zbrojovka'), air = num('letiste') + num('letecka'), t2 = p.has('strojirna') || p.has('letecka') || p.has('zbrojovka') || p.has('pristav');
  const lab = p.has('kancelar'), mines = num('dul') + num('dul2') + num('dul3');
  const spare = p.sup - p.dem;
  let coming = 0;
  for (const e of mine) if (e.build < 1 && e.def.power > 0) coming += e.def.power;
  coming += plan[KEY.parni.id] * 30 + plan[KEY.geo.id] * 130 + plan[KEY.fuze.id] * 420;

  const go = (k: string, x: number, y: number): boolean => {
    const d = KEY[k];
    if (!w.allowed(p, d) || p.metal < Math.min(d.cost * 0.4, 700)) return false;
    let best: Ent | null = null, bd = 1e9;
    for (const e of free) {
      const q = dist(e.x, e.y, x, y) - e.def.bp * 4;
      if (q < bd) { bd = q; best = e; }
    }
    if (!best) return false;
    w.apply(p.id, [C.Build, 0, d.id, x, y, best.id]);
    // Big sites get helpers.
    if (d.cost >= 300) for (const e of free) if (e !== best && dist(e.x, e.y, x, y) < 26) w.apply(p.id, [C.Build, 0, d.id, x, y, e.id]);
    return true;
  };
  const near = (k: string, x: number, y: number, r0: number, r1: number): boolean => {
    const q = spot(w, p, s, KEY[k], x, y, r0, r1);
    return q !== null && go(k, q[0], q[1]);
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
    if (lab && p.dem > 260 && p.metal > 700 && near('fuze', s.bx, s.by, 7, 17)) return;
    if (inc > 14) for (let i = 0; i < w.map.vents.length; i++) {
      const v = w.map.vents[i];
      if (w.ventUse[i] || dist(v.x, v.y, s.bx, s.by) > 26 || at(s, s.thr, v.x, v.y, 0) > 60 || plan[KEY.geo.id]) continue;
      if (go('geo', Math.round(v.x - 1.5), Math.round(v.y - 1.5))) return;
    }
    if (near('parni', s.bx, s.by, 5, 15)) return;
  }

  /* Ore */
  const greedy = p.inc > K.rich ? 0 : land > 0 ? K.mines : 2;
  if (mines < greedy && plan[KEY.dul.id] < (T < 90 ? 3 : 2)) {
    let bi = -1, bv = 1e9;
    for (let i = 0; i < w.map.ores.length; i++) {
      if (w.oreUse[i]) continue;
      const o = w.map.ores[i];
      if (free.length && w.ents.length && taken(w, p, KEY.dul.id, o.x - 1, o.y - 1)) continue;
      let q = 1e9;
      for (const e of mine) q = Math.min(q, dist(e.x, e.y, o.x, o.y));
      const danger = at(s, s.thr, o.x, o.y, 0);
      q += danger * 0.12 + Math.max(0, 40 - dist(o.x, o.y, s.ex, s.ey)) * 0.8;
      if (q < bv) { bv = q; bi = i; }
    }
    if (bi >= 0 && bv < 26 + inc * 0.5 + T * 0.05) {
      const o = w.map.ores[bi];
      if (go('dul', o.x - 1, o.y - 1)) return;
    }
  }

  /* Factories and technology */
  if (land + air === 0 || (land === 0 && st !== 3)) { if (near('dilna', s.bx, s.by, 5.5, 13)) return; }
  if (st === 3 && air === 0 && T > 60) { if (near('letiste', s.bx, s.by, 6, 15)) return; }
  if (st === 1 && land < 2 && T > 70 && inc > 14) { if (near('dilna', s.bx, s.by, 6, 15)) return; }

  /* Defence */
  const turrets = num('delo') + num('dvojdelo') + num('prurazna') + num('kulomet') + num('rotak') + num('plamen'), flaks = num('flak') + num('raketova');
  const wantT = ((st === 2 ? 3 : 1.2) + T / (st === 2 ? 75 : st === 1 ? 260 : 150)) * K.towers;
  if (T > (st === 2 ? 75 : 130) && turrets < wantT && turrets < 22 * K.towers) {
    const k = turrets % 3 === 1 ? 'kulomet' : 'delo', out = turrets % 4 === 3 ? pickOutpost(w, p, s, mine) : null;
    if (out ? near(k, out[0], out[1], 2, 5) : near(k, s.fx, s.fy, 0, 6.5)) return;
  }
  const airFear = airy(s);
  if (flaks < Math.min(9, (T > (s.style === 1 ? 140 : 170) ? 1 : 0) + airFear * (s.style === 1 ? 12 : 9) + s.comp[Arm.Air] * 0.5)) {
    const m = mine[w.rng.int(mine.length)];
    if (near('flak', flaks % 2 ? m.x : s.bx, flaks % 2 ? m.y : s.by, 3, 9)) return;
  }

  /* Tech up */
  const wantT2 = [22, 27, 20, 21][st];
  if (!t2 && num('strojirna') === 0 && T >= K.t2 && inc > wantT2 * Math.min(1, K.rate + 0.1)) {
    if (st === 3 && morph('letiste', 'letecka', 1)) return;
    if (morph('dilna', 'strojirna', 1)) return;
  }
  if (t2) {
    if (!lab && num('kancelar') === 0 && T >= K.t3 && inc > (st === 2 ? 28 : 34) * Math.min(1, K.rate + 0.1)) { if (near('kancelar', s.bx, s.by, 5, 15)) return; }
    if (inc > 26 && p.inc < K.rich && morph('dul', 'dul2', 40)) return;
    if (num('strojirna') + num('zbrojovka') < land && inc > 40 && morph('dilna', 'strojirna', 3)) return;
    if (turrets > 2 && inc > 30) {
      if (morph('delo', w.rng.next() < 0.6 ? 'dvojdelo' : 'prurazna', 9)) return;
      if (morph('kulomet', w.rng.next() < 0.6 ? 'rotak' : 'plamen', 6)) return;
      if (s.comp[Arm.Air] > 1 && morph('flak', 'raketova', 5)) return;
    }
    if (st === 2 || inc > 38) {
      if (num('kopule') < (st === 2 ? 3 : 1) + Math.floor(inc / 90) && near('kopule', num('kopule') % 2 ? s.fx : s.bx, num('kopule') % 2 ? s.fy : s.by, 3, 9)) return;
      if (num('opravna') < 1 + Math.floor(inc / 60) && near('opravna', s.fx, s.fy, 1, 7)) return;
    }
    if (num('radar') === 0 && inc > 30 && near('radar', s.fx, s.fy, 2, 9)) return;
    if (st === 2 && inc > 45 && num('balvan') < Math.floor(inc / 40) && near('balvan', s.fx, s.fy, 3, 9)) return;
    if (inc > 40 && num('bleskojem') < (st === 2 ? 3 : 1) && near('bleskojem', s.fx, s.fy, 1, 6)) return;
  }
  if (lab) {
    if (num('zbrojovka') === 0 && inc > 44 && morph('strojirna', 'zbrojovka', 2)) return;
    if (inc > 55 && p.inc < K.rich && morph('dul2', 'dul3', 40)) return;
    if (T >= K.t4 && num('kolosarna') < (inc > 130 ? 2 : 1) && inc > (st === 2 ? 56 : 68) && near('kolosarna', s.bx, s.by, 8, 20)) return;
    if (K.sup && inc > 78) {
      const k = ['morana', 'slunovrat', 'krtek'][(p.id + st) % 3], k2 = ['morana', 'slunovrat', 'krtek'][(p.id + st + 1) % 3];
      if (num(k) === 0 && near(k, s.bx, s.by, 7, 18)) return;
      if (inc > 125 && num(k2) === 0 && near(k2, s.bx, s.by, 7, 18)) return;
    }
    if (s.foeSup && num('destnik') < 2 && near('destnik', s.bx, s.by, 4, 11)) return;
    if (inc > 60 && morph('letiste', 'letecka', 2)) return;
  }
  /* Rich: spend it on what wins late games */
  if (p.metal > 2600 && !K.keep) {
    if (lab) {
      if (num('kolosarna') < 3 && near('kolosarna', s.bx, s.by, 8, 24)) return;
      for (const k of ['morana', 'slunovrat', 'krtek']) if (num(k) === 0 && near(k, s.bx, s.by, 7, 22)) return;
    }
    if (t2 && num('kopule') < 5 && near('kopule', w.rng.next() < 0.5 ? s.fx : s.bx, s.by, 3, 12)) return;
    if (t2 && turrets < 30 && near(w.rng.next() < 0.5 ? 'balvan' : 'bleskojem', s.fx, s.fy, 1, 9)) return;
  }
  /* More production when metal piles up */
  const lines = land + air + num('lodenice') + num('pristav');
  if ((p.metal > 500 + lines * 120 || inc > lines * 15 + 8) && lines < K.lines) {
    const wantAir = st === 3 ? 0.65 : st === 1 ? 0.2 : 0.3;
    if (s.naval && num('lodenice') + num('pristav') === 0 && inc > 24) { if (dock(w, p, s, go)) return; }
    if (T > 150 && air < lines * wantAir && near('letiste', s.bx, s.by, 6, 17)) return;
    if (near('dilna', s.bx, s.by, 6, 18)) return;
  }
  if (s.naval && inc > 50 && morph('lodenice', 'pristav', 1)) return;
  /* No ore left: melt slag */
  if (p.inc > K.rich || K.keep) return;
  if (t2 && p.metal > 500 && spare + coming > 60 && inc > 34 && num('tavirna') < 8) { if (near('tavirna', s.bx, s.by, 6, 19)) return; }
  if (t2 && p.metal > 900 && num('tavirna') < 8 && spare + coming < 60 && near('parni', s.bx, s.by, 6, 19)) return;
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
  const d = KEY.lodenice, q = w.nav.nearest(s.bx, s.by, Nav.Naval, p.team, 28, 3);
  if (!q) return false;
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(q.x + (w.rng.next() - 0.5) * 16), y = Math.floor(q.y + (w.rng.next() - 0.5) * 16), e = w.canPlace(d, x, y, p.id);
    if (e === 0 || e === 4) return go('lodenice', x, y);
  }
  return false;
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
  const T = w.tick / TPS;
  let tot = 0;
  for (let i = 0; i < 5; i++) if (i !== Arm.Build) tot += s.comp[i];
  const frac = [s.comp[0] / tot, s.comp[1] / tot, s.comp[2] / tot, 0, s.comp[4] / tot];
  let army = 0, aaV = 0, sup = 0, arty = 0, airV = 0, scouts = 0, bag = 0;
  const have: Record<string, number> = {};
  const f: Ent[] = [];
  for (const e of w.ents) {
    if (e.owner !== p.id) continue;
    if (e.def.b) { if (e.build >= 1 && e.def.builds.length && e.def.key !== 'velitelstvi') f.push(e); continue; }
    if (e.def.wild || e.mom) continue;
    if (e.def.bp) { if (e.def.key === 'bagr') bag++; continue; }
    have[e.def.key] = (have[e.def.key] ?? 0) + 1;
    if (!armed(e)) { sup++; continue; }
    army += e.def.cost;
    if (DPS[e.def.id][Arm.Air] > 20) aaV += e.def.cost;
    if (e.def.weapons[0].min > 0) arty += e.def.cost;
    if (flies(e)) airV += e.def.cost;
    if (e.def.key === 'cvrcek') scouts++;
  }
  const K = skill(s);
  // Easier opponents do not outgrow the player: they wait until he has something to fight with.
  if (K.keep && army > Math.max(K.base * (1.6 + w.tick / TPS / 300), s.foe * K.keep)) return;
  for (const e of f) {
    if (e.q.length >= 2 || e.morph >= 0) continue;
    if (e.rx < 0 || dist(e.rx, e.ry, s.fx, s.fy) > 3) w.apply(p.id, [C.Rally, Math.round(s.fx * 8), Math.round(s.fy * 8), e.id]);
    if (e.def.key === 'kolosarna') {
      if (p.metal > 900 && !e.q.length) {
        const c = e.def.builds.filter(k => k !== 'vodnik' || !w.slag), k = c[w.rng.int(c.length)];
        w.apply(p.id, [C.Produce, KEY[k].id, 1, e.id]);
      }
      continue;
    }
    // Leave metal for construction unless the army is thin.
    if (p.metal < 70 && army > 500 && e.q.length > 0) continue;
    if (p.metal < 30 && army > 900 + p.inc * 25) continue;
    let sum = 0;
    const opt: [number, number][] = [];
    for (const k of e.def.builds) {
      const d = KEY[k];
      if (!w.allowed(p, d) || d.id === KEY.mravenec.id) continue;
      let v: number;
      if (d.key === 'bagr') v = bag < 2 && p.inc > 35 ? 1.2 : 0;
      else if (d.key === 'svarec') v = sup * 700 < army && army > 1600 ? 1.1 : 0;
      else if (d.key === 'stitonos') v = sup * 900 < army && army > 2600 ? 0.9 : 0;
      else if (d.key === 'jezek') v = (have.jezek ?? 0) < (s.style === 2 ? 4 : 2) && army > 1800 ? 0.8 : 0;
      else if (d.key === 'namraza') v = (have.namraza ?? 0) * 1500 < army && army > 2200 ? 1.2 : 0;
      else if (d.key === 'lisaj') v = (have.lisaj ?? 0) < (s.style === 3 ? 5 : 2) && army > 3000 ? 1 : 0;
      else if (d.key === 'petarda') v = s.diff > 0 && (have.petarda ?? 0) * d.cost < army * (s.style === 1 ? 0.12 : 0.06) ? 0.9 : 0;
      else if (d.key === 'uhor') v = w.ents.some(o => o.team !== p.team && o.seen & (1 << p.team) && (o.def.nav === Nav.Naval || o.def.nav === Nav.Hover)) ? 1.1 : 0.12;
      else {
        const q = DPS[d.id];
        let o = 0;
        for (let a = 0; a < 5; a++) if (a !== Arm.Build) o += frac[a] * q[a];
        o += q[Arm.Build] * 0.12;
        v = Math.sqrt((o / d.cost) * 5) * Math.sqrt((d.hp / d.cost) * 0.3);
        if (d.weapons[0].min > 0) v *= arty > army * K.arty ? (K.keep ? 0 : 0.05) : 1.7;
        // Air only pays off against what cannot shoot back.
        if (d.nav === Nav.Air) v *= airV > army * K.air ? 0 : s.style === 3 ? 1.5 : 1;
        if (d.key === 'blecha') v *= p.pop > p.cap * 0.55 ? 0.15 : s.style === 1 ? 0.85 : 0.6;
        if (d.key === 'cvrcek') v = scouts < 2 || (s.style === 1 && T < 300 && scouts < 7) ? v * 1.3 : v * 0.25;
        if (d.weapons[0].tgt === Tgt.Air) v = aaV < army * ((s.style === 1 ? 0.12 : 0.07) + frac[4] * (s.style === 1 ? 1 : 0.8)) ? 2.6 : 0.03;
        // Heavier machines as soon as they are affordable.
        v *= 1 + (d.tier - 1) * (p.inc > 45 ? 0.9 : 0.35);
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
  const T = w.tick, land: Ent[] = [], air: Ent[] = [], navy: Ent[] = [], raid: Ent[] = [], lay: Ent[] = [];
  let hqs = false;
  for (const q of w.players) if (q.team !== p.team && q.alive && q.kind !== 'horde' && dist(q.sx, q.sy, s.ex, s.ey) < 1) hqs = true;
  if (!hqs) aim(w, p, s);
  for (const e of w.ents) {
    if (e.owner !== p.id || e.def.b || e.def.bp || e.exit > 0 || e.def.wild) continue;
    // Fleas stay with the giant that made them.
    if (e.mom && w.byId[e.mom]) continue;
    if (e.def.brood && !e.def.giant) { lay.push(e); continue; }
    if (s.raid.includes(e.id)) raid.push(e);
    else if (flies(e) && !e.def.giant) air.push(e);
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
    const K = skill(s), most = K.push ? Math.max(K.base * (1 + s.atk * 0.3), s.foe * K.push) : 1e9;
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

  /* Careful players pull badly damaged heavy machines out. */
  if (skill(s).full) {
    const hurt = land.filter(e => e.def.tier >= 2 && !e.def.giant && e.hp < e.hpm * 0.24 && T - e.hit < 40 && dist(e.x, e.y, s.bx, s.by) > 20);
    if (hurt.length) send(C.Move, hurt, s.bx, s.by + 4);
  }

  /* Raids on lonely mines */
  if (raid.length < s.raid.length) s.raid = ids(raid);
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
    for (const e of w.ents) if (e.team !== p.team && e.def.b && e.known & bit && !e.def.wall && (e.def.key !== 'velitelstvi' || !p.mercy)) {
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
    const e = [...land, ...air].find(u => (u.def.key === 'cvrcek' || u.def.key === 'vazka') && !u.orders.length);
    const spots = w.map.sites;
    if (e) {
      if (s.scoutI % 2 === 0) send(C.Move, [e], s.ex, s.ey);
      else if (spots.length) { const q = spots[(s.scoutI * 7) % spots.length]; send(C.Move, [e], q.x, q.y); }
      w.apply(p.id, [C.Move, 1, Math.round(s.fx * 8), Math.round(s.fy * 8), e.id]);
      s.scoutI++;
    }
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
    if (e.team === p.team || !e.def.b || e.def.wall || !(e.known & bit) || (soft && e.def.key === 'velitelstvi')) continue;
    const th = at(s, s.thr, e.x, e.y, 0), d = dist(e.x, e.y, cx, cy);
    let v = (e.def.cost + 150) * (e.def.income > 0 ? 1.8 : e.def.builds.length ? 1.3 : 1) * (e.def.key === 'velitelstvi' ? 1.6 : 1);
    v /= (350 + th) * (28 + d);
    if (v > bs) { bs = v; bx = e.x; by = e.y + e.def.h / 2 + 0.6; }
  }
  return [bx, by];
}

/* ───────────── Cards, powers, superweapons, research ───────────── */

function special(w: World, p: Player, s: AiState): void {
  const bit = 1 << p.team;
  if (p.pick > 0 && p.offer.length) {
    const like: Record<string, number> = { palba: 3, vysadek: 3, emp: 2.4, opravy: 2, druzice: 0.6, stit: 1.5, nalet: 3, ocel: 3, hlavne: 3, motor: 1.6, vrty: 2.6, serie: 2.4, beton: s.style === 2 ? 3 : 1.2, srot: 1.8, dalka: 1.8, generatory: 1.2, kolos: s.style === 2 ? 3 : 1.4, kridla: s.style === 3 ? 4 : 0.6, veterani: 2, stavari: 1.2 };
    let best = p.offer[0], bs = -1;
    for (const c of p.offer) { const v = like[CARDS[c].key] + w.rng.next(); if (v > bs) { bs = v; best = c; } }
    w.apply(p.id, [C.Card, best]);
  }
  /* Research */
  const lab = w.ents.find(e => e.owner === p.id && e.def.key === 'kancelar' && e.build >= 1 && e.tech < 0);
  if (lab && p.metal > 350) {
    const t = TECHS.filter(q => !(p.techs & (1 << q.id)));
    if (t.length) w.apply(p.id, [C.Tech, t[w.rng.int(t.length)].id, lab.id]);
  }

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
    if (!c.cd || p.cd[i] > 0) continue;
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
      const q = cluster(e.def.sup === 'morana' ? 9 : 7, false, 1.4);
      if (q[2] > 1400) w.apply(p.id, [C.Super, e.id, Math.round(q[0] * 8), Math.round(q[1] * 8)]);
    }
  }
}

export const styleReq = reqMet;
export const headingTo = atan2;
