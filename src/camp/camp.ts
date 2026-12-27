// Conquest of the planet: who owns what, what every territory brings, what rivals do between battles, and what battle waits where.
// The state is plain data, so it can be saved as it is.
import { Rng } from '../core/math.js';
import type { Gift, Twist } from '../sim/gift.js';
import { CELLS, V3, dot, steps } from './globe.js';
import { BOON, BOONS, Boon, DRILL, GAINS, Gain, HEAD, HOME, MILE, MILES, Mul, PRIDE, RANK, STEPS, SUPPORT, WAYS, lesson, prize, rankOf, trained } from './ways.js';
export { BOON, GAINS, WAYS } from './ways.js';
export type { Boon, Gain } from './ways.js';

export type Kind = 'dobyt' | 'srazka' | 'branit';
export interface Land {
  id: number; name: string; biome: number; shape: number; seed: number;
  /** 0 the player, 1 to 3 his rivals, -1 nobody. */
  own: number;
  /** Whose capital it is, -1 for an ordinary territory. */
  cap: number;
  /** Strength of its garrison before rivals grow, 1 to 5. */
  base: number;
  gain: Gain;
  twist: Twist | '';
  /** Both armies stand ready and there is no ore: a short battle. */
  clash: boolean;
  /** Attacks this garrison has beaten off; it has not made up for its losses. */
  worn?: number;
}
export interface Rival { race: number; alive: boolean; color: number }
/** What happened, for the player to watch. `to` is whose it was before, `all` what a fallen people left behind, `own` the result of his battle. */
export interface Deed { k: 'zabral' | 'vzal' | 'neuspel' | 'ubranil' | 'utoci' | 'padl' | 'konec'; by: number; land: number; from: number; to?: number; all?: number[]; own?: 1 }
/** The profit of one battle: points before and after, experience of the commander, training of machines, a trophy. */
export interface Spoils { win: boolean; land: number; kind: Kind; before: number[]; after: number[]; hero: [number, number]; kinds: [string, number, number][]; loot: string }
/** What happened in a battle, told by the game. */
export interface Tale { win: boolean; sec: number; /** What the commander learned. */ learned: number; /** Value destroyed by each kind of machine. */ deeds: Record<string, number> }
export interface Camp {
  v: 2;
  seed: number; race: number; color: number; diff: number;
  turn: number;
  lands: Land[];
  /** Index 0 is the player himself. */
  who: Rival[];
  boons: string[];
  /** Which planet it is, the way he started with, rewards he has taken, the most points he has had in every way. */
  planet: number; way: number; miles: string[]; top: number[];
  /** Experience of his commander, what each kind of his machines has destroyed, trophies. */
  hero: number; kinds: Record<string, number>; loot: string[];
  /** What the last battle brought, until he has seen it. */
  gain: Spoils | null;
  /** Somebody attacks this territory: it has to be defended or left. */
  threat: { land: number; by: number } | null;
  /** Improvements to choose from, and how many times more. */
  offer: string[] | null; picks: number;
  /** The battle under way. */
  fight: { land: number; kind: Kind } | null;
  /** Turn of the last attack against the player. */
  hit: number;
  won: number; lost: number; time: number;
  /** Battles lost in a row. */
  row?: number;
  done: boolean;
  /** What happened and the player has not seen yet. */
  news: Deed[];
}

/* ───────────── Territories ───────────── */

export const TWISTS: Readonly<Record<Twist, { name: string; desc: string }>> = {
  boure: { name: 'Věčná bouře', desc: 'Nikdo nevidí daleko a letadla se vlečou.' },
  meteory: { name: 'Meteorický roj', desc: 'Kameny z nebe padají každou chvíli. Zbude po nich kov.' },
  ruda: { name: 'Bohaté žíly', desc: 'Doly dávají o polovinu víc, tobě i soupeři.' },
  zasilky: { name: 'Zásobovací trasa', desc: 'Z oběžné dráhy padá jedna zásilka za druhou.' },
  noc: { name: 'Věčná noc', desc: 'Všichni vidí jen kousek před sebe.' },
  velitele: { name: 'Souboj velitelů', desc: 'Oba velitelé začínají na třetí úrovni.' },
  shon: { name: 'Horká půda', desc: 'Všechno se staví a vyrábí skoro dvakrát rychleji.' },
};
const NAMES: readonly string[] = [
  'Rudá pánev|Železné duny|Rezavá brázda|Měděná step|Hliněné kotle|Cihlová poušť|Žhavý břeh|Strusková řeka',
  'Popelové pole|Spálený les|Šedá výheň|Komínová hráz|Sazový kaňon|Uhelné sluje|Černý svah',
  'Solná pláň|Bílé jezero|Solný zub|Křišťálová mělčina|Lesklá pánev|Mléčné pláně|Vápenný práh',
  'Zamrzlá huť|Ledový žlab|Mrazivý výběžek|Tichý ledovec|Sněžná kovárna|Modrá trhlina|Studené doky',
  'Zarostlá šachta|Mechový důl|Liánový hřbet|Zelená propast|Kořenová brána|Dešťový prales|Houbová rokle',
  'Mrtvé město|Prázdné nádraží|Panelové pole|Rozbitý most|Staré předměstí|Tichá továrna|Zhaslé náměstí',
  'Kyselé mokřady|Sirné bahno|Žlutý močál|Jedová zátoka|Leptavé tůně|Hnilobný brod|Bublavá slať',
  'Slané pobřeží|Větrný mys|Majáková kosa|Rybí ostrovy|Útesový záliv|Přílivová hráz|Písečný jazyk',
];
/** Capitals carry the name of their people. */
const CAPITAL: readonly string[] = ['Velká huť', 'Prvotní hnízdo', 'Srdce krystalu', 'Nekonečné vrakoviště'];
/** Colours the peoples like best: forge blue, swarm yellow, crystal violet, rust green, and what to take when it is gone. */
const HUES: readonly (readonly number[])[] = [[0, 1, 8], [2, 8, 1], [4, 3, 5], [6, 3, 1]];

/** A new planet: four capitals as far from each other as they can be, their people around them, and wild land between. */
export function found(seed: number, race: number, color: number, diff: number, way = 0): Camp {
  const r = new Rng(seed * 7919 + 17), N = CELLS.length, far = CELLS.map((_, i) => steps(i));
  /* Landscapes in patches, ice at the poles */
  const seeds: { c: V3; b: number }[] = [];
  const kinds = [0, 1, 2, 4, 5, 6, 7, 0, 7, 4];
  for (const b of kinds) seeds.push({ c: CELLS[r.int(N)].c, b });
  const left = NAMES.map(n => n.split('|')), biome: number[] = [];
  for (let i = 0; i < N; i++) {
    const c = CELLS[i].c, l = seeds.map(s => ({ b: s.b, v: dot(s.c, c) + r.next() * 0.3 })).sort((a, b) => b.v - a.v).map(q => q.b);
    if (Math.abs(c[1]) > 0.84) l.unshift(3);
    biome[i] = l.find(b => biome.filter(q => q === b).length < left[b].length) ?? 3;
  }
  /* Capitals */
  let caps: number[] = [], bs = -1;
  for (let t = 0; t < 400; t++) {
    const q = [r.int(N), r.int(N), r.int(N), r.int(N)];
    let m = 99, sum = 0;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const d = far[q[i]][q[j]]; m = Math.min(m, d); sum += d; }
    if (m * 100 + sum > bs && Math.abs(CELLS[q[0]].c[1]) < 0.7) { bs = m * 100 + sum; caps = q; }
  }
  const races = [race, ...[0, 1, 2, 3].filter(x => x !== race)], used = [color];
  const who = races.map((x, i): Rival => { const c = i ? HUES[x].find(h => !used.includes(h)) ?? [1, 2, 3, 4, 5, 6, 7, 8].find(h => !used.includes(h))! : color; if (i) used.push(c); return { race: x, alive: true, color: c }; });
  const tw = Object.keys(TWISTS) as Twist[];
  /* Every way has about a quarter of the planet, in groups of two or three neighbours, so that a way is also a direction to march. */
  const ways: number[] = CELLS.map(() => -1), quota = [0, 0, 0, 0];
  for (const i of [...CELLS.keys()].sort(() => r.next() - 0.5)) {
    if (ways[i] >= 0) continue;
    const k = quota.indexOf(Math.min(...quota)), g = [i, ...CELLS[i].next.filter(j => ways[j] < 0).sort(() => r.next() - 0.5).slice(0, 1 + r.int(2))];
    for (const j of g) { ways[j] = k; quota[k]++; }
  }
  const of = WAYS.map(w => (Object.keys(GAINS) as Gain[]).filter(g => GAINS[g].way === w.id));
  const lands = CELLS.map((_, i): Land => {
    const l = left[biome[i]], cap = caps.indexOf(i), own = cap >= 0 ? cap : [1, 2, 3].find(k => far[caps[k]][i] === 1) ?? -1, near = far[caps[0]][i], L = Math.min(...[1, 2, 3].map(k => far[caps[k]][i]));
    return {
      id: i, name: cap >= 0 ? CAPITAL[races[cap]] : l.splice(r.int(l.length), 1)[0], biome: biome[i], shape: r.int(6), seed: 1 + r.int(99999), own, cap,
      base: cap > 0 ? 4 : own > 0 ? 3 : near <= 1 ? 1 : L <= 2 ? 2 : 1 + r.int(2), gain: cap === 0 ? HOME[way] : cap > 0 ? PRIDE[races[cap]] : of[ways[i]][r.int(of[ways[i]].length)],
      twist: cap < 0 && r.next() < 0.36 ? tw[r.int(tw.length)] : '', clash: cap < 0 && r.next() < 0.24,
    };
  });
  // Two territories of his own from the start, the ones that lead towards the rivals.
  CELLS[caps[0]].next.map(i => ({ i, v: Math.min(...[1, 2, 3].map(k => far[caps[k]][i])) + r.next() * 0.5 })).sort((a, b) => a.v - b.v).slice(0, 2).forEach(q => { lands[q.i].own = 0; });
  const c: Camp = { v: 2, seed, race, color, diff, turn: 1, lands, who, boons: [], planet: 1, way, miles: [], top: [0, 0, 0, 0], hero: 0, kinds: {}, loot: [], gain: null, threat: null, offer: null, picks: 0, fight: null, hit: 0, won: 0, lost: 0, time: 0, done: false, news: [] };
  grow(c);
  return c;
}

export const mine = (c: Camp): Land[] => c.lands.filter(l => l.own === 0);
/** Stars of a territory as it stands now: rivals grow stronger with time and with every capital that falls. */
export function stars(c: Camp, l: Land): number {
  const fallen = c.who.slice(1).filter(q => !q.alive).length, t = Math.floor(Math.max(0, c.turn - 4) / 8);
  if (l.cap > 0 && l.own > 0) return Math.min(5, 4 + (fallen || c.turn > 16 ? 1 : 0));
  return Math.min(l.own > 0 ? 5 : 3, l.base + (l.own > 0 ? Math.min(2, t) : Math.min(1, t)));
}
/** How many territories around a capital he has to hold before he can attack it. */
export const SIEGE = 3;
export const touches = (l: number, f: (id: number) => boolean): boolean => CELLS[l].next.some(f);
/** Why it cannot be attacked now: 0 it can, 1 it is his, 2 too far, 3 a capital needs more territories around it, 4 something else comes first. */
export function why(c: Camp, l: Land): number {
  if (l.own === 0) return 1;
  if (c.threat || c.offer) return 4;
  const n = CELLS[l.id].next.filter(i => c.lands[i].own === 0).length;
  if (!n) return 2;
  return l.cap > 0 && n < SIEGE ? 3 : 0;
}
export const open = (c: Camp): Land[] => c.lands.filter(l => why(c, l) === 0);
export const worth = (l: Land): number => (l.cap >= 0 ? 3 : 1);

/** Everything his territories bring, counted together. */
export function sums(c: Camp): Record<Gain, number> { const o = Object.fromEntries(Object.keys(GAINS).map(k => [k, 0])) as Record<Gain, number>; for (const l of mine(c)) o[l.gain] += worth(l); return o; }

/* ───────────── Four ways ───────────── */

/** Points of every way: one for a territory, three for a capital, one for every improvement. */
export function points(c: Camp): number[] {
  const p = [0, 0, 0, 0];
  for (const l of mine(c)) p[GAINS[l.gain].way] += worth(l);
  for (const b of c.boons) p[BOON[b].way]++;
  return p;
}
/** What he has once reached stays his, even when he loses a territory later. */
function grow(c: Camp): void { points(c).forEach((v, i) => { c.top[i] = Math.max(c.top[i], v); }); }
/** A great reward that waits for his choice. */
export function waits(c: Camp): { way: number; step: number } | null {
  for (let step = 0; step < STEPS.length; step++) for (let way = 0; way < 4; way++) if (c.top[way] >= STEPS[step] && !c.miles.some(m => MILE[m].way === way && MILE[m].step === step)) return { way, step };
  return null;
}
/** Points this way still needs for its next reward, and how many that reward needs in all; null when it has everything. */
export function ahead(c: Camp, way: number): { step: number; from: number; to: number } | null { const step = STEPS.findIndex(q => c.top[way] < q); return step < 0 ? null : { step, from: step ? STEPS[step - 1] : 0, to: STEPS[step] }; }
export function choose(c: Camp, id: string): void { const q = waits(c), m = MILE[id]; if (q && m && m.way === q.way && m.step === q.step) c.miles.push(id); }
/** The way he has gone furthest. */
export const lead = (c: Camp): number => { const p = points(c), v = Math.max(...p); return p[c.way] === v ? c.way : p.indexOf(v); };

/* ───────────── Improvements ───────────── */

export const count = (c: Camp, id: string): number => c.boons.filter(b => b === id).length;

/** Three improvements he can still take, each for another way. The one he follows most is always there. */
function draw(c: Camp, r: Rng): string[] {
  const free = (w: number): Boon[] => BOONS.filter(b => b.way === w && (b.race ?? c.race) === c.race && count(c, b.id) < b.max), o: Boon[] = [], main = lead(c);
  const ways = [main, ...[0, 1, 2, 3].filter(w => w !== main).sort(() => r.next() - 0.5)];
  for (const w of [...ways, ...ways]) { const a = free(w).filter(b => !o.includes(b)); if (o.length < 3 && a.length) o.push(r.pick(a)); }
  return o.sort((a, b) => a.way - b.way).map(b => b.id);
}
export function take(c: Camp, id: string): void {
  c.boons.push(id);
  grow(c);
  c.picks--;
  const r = new Rng(c.seed * 31 + c.turn * 101 + c.boons.length * 7);
  c.offer = c.picks > 0 ? draw(c, r) : null;
  if (!c.offer?.length) { c.offer = null; c.picks = 0; }
}

/** What the player brings into every battle. */
export function giftOf(c: Camp): Gift {
  const g: Gift = {}, m: Mul = {}, s = sums(c), rank = rankOf(c.hero);
  for (const k of Object.keys(GAINS) as Gain[]) if (s[k]) GAINS[k].add(g, m, s[k]);
  for (const b of c.boons) BOON[b].add(g, m);
  for (const id of c.miles) { const q = MILE[id]; q.add?.(g, m); if (q.aid) g.aid = [...(g.aid ?? []), q.aid]; }
  if (rank > 1) { m.heroHp = (m.heroHp ?? 1) * (1 + RANK * (rank - 1)); m.heroDmg = (m.heroDmg ?? 1) * (1 + RANK * (rank - 1)); }
  const head = HEAD.filter(q => rank >= q).length;
  if (head) g.lvl = (g.lvl ?? 1) + head;
  const kinds = Object.entries(c.kinds).map(([k, v]) => [k, trained(v)] as const).filter(q => q[1]);
  if (kinds.length) g.kinds = Object.fromEntries(kinds);
  if (c.loot.length) g.guests = [...c.loot];
  g.mul = m;
  return g;
}

/* ───────────── After a battle ───────────── */

/** A territory of this owner next to it, from where he came. */
const beside = (c: Camp, l: Land, by: number): number => CELLS[l.id].next.find(i => c.lands[i].own === by) ?? l.id;
/** The battle is over. Returns its result and what the rivals did then. */
export function settle(c: Camp, t: Tale): Deed[] {
  const f = c.fight, { win, sec } = t;
  if (!f) return [];
  const before = points(c), g: Spoils = c.gain = { win, land: f.land, kind: f.kind, before, after: before, hero: [c.hero, c.hero], kinds: [], loot: '' };
  // The commander and the crews learn from a lost battle as well.
  c.hero += lesson(t.learned);
  g.hero[1] = c.hero;
  for (const [k, v] of Object.entries(t.deeds)) if (v >= 1) { const a = c.kinds[k] ?? 0; c.kinds[k] = Math.round(a + Math.min(DRILL, v)); g.kinds.push([k, a, c.kinds[k]]); }
  g.kinds.sort((a, b) => trained(b[2]) - trained(b[1]) - trained(a[2]) + trained(a[1]) || b[2] - b[1] - a[2] + a[1]);
  g.kinds.length = Math.min(4, g.kinds.length);
  const l = c.lands[f.land], r = new Rng(c.seed * 131 + c.turn * 977 + (win ? 1 : 0)), o: Deed[] = [];
  c.fight = null;
  c.time += sec;
  if (win) { c.won++; c.row = 0; } else { c.lost++; c.row = (c.row ?? 0) + 1; }
  if (f.kind === 'branit') {
    const q = c.threat!;
    c.threat = null;
    if (win) { c.picks = 1; c.offer = draw(c, r); o.push({ k: 'ubranil', by: 0, land: l.id, from: l.id, own: 1 }); } else { l.own = q.by; o.push({ k: 'vzal', by: q.by, land: l.id, from: beside(c, l, q.by), to: 0, own: 1 }); }
  } else if (!win) { if (sec > 60) l.worn = Math.min(3, (l.worn ?? 0) + 1); o.push({ k: 'neuspel', by: 0, land: l.id, from: beside(c, l, 0), to: l.own, own: 1 }); }
  else {
    const old = l.own;
    o.push({ k: 'vzal', by: 0, land: l.id, from: beside(c, l, 0), to: old, own: 1 });
    l.own = 0; l.worn = 0;
    c.picks = l.cap > 0 ? 2 : 1;
    c.offer = draw(c, r);
    if (l.cap > 0 && old > 0) {
      // Without their capital the rest of them scatter.
      c.who[old].alive = false;
      if ((g.loot = prize(c.who[old].race, c.loot))) c.loot.push(g.loot);
      const all = c.lands.filter(q => q.own === old);
      for (const q of all) { q.own = -1; q.base = 2; }
      o.push({ k: 'padl', by: old, land: l.id, from: l.id, all: all.map(q => q.id), own: 1 });
    }
  }
  g.after = points(c);
  grow(c);
  c.turn++;
  if (c.who.slice(1).every(q => !q.alive)) {
    // Nobody is left to resist: the rest of the planet gives up.
    c.done = true; c.offer = null; c.picks = 0;
    const far = steps(l.id), all = c.lands.filter(q => q.own !== 0).sort((a, b) => far[a.id] - far[b.id]);
    o.push({ k: 'konec', by: 0, land: l.id, from: l.id, all: all.map(q => q.id), own: 1 });
    for (const q of all) q.own = 0;
    return o;
  }
  o.push(...rivals(c, r, !win));
  return o;
}
/** The next planet: harder, but the commander, the trained crews and the trophies come along. */
export function onward(c: Camp, seed: number, way: number): Camp {
  const n = found(seed, c.race, c.color, c.diff, way);
  n.planet = c.planet + 1; n.hero = c.hero; n.kinds = { ...c.kinds }; n.loot = [...c.loot];
  return n;
}
/** He leaves an attacked territory without a fight. */
export function leave(c: Camp): Deed[] {
  const q = c.threat;
  if (!q) return [];
  const from = beside(c, c.lands[q.land], q.by);
  c.lands[q.land].own = q.by;
  c.threat = null;
  c.turn++;
  return [{ k: 'vzal', by: q.by, land: q.land, from, to: 0, own: 1 }];
}

/** Rivals move: always after a lost battle, otherwise about every second one of them. */
function rivals(c: Camp, r: Rng, all: boolean): Deed[] {
  const o: Deed[] = [], order = [1, 2, 3].sort(() => r.next() - 0.5);
  for (const k of order) {
    if (!c.who[k].alive || (!all && r.next() < 0.45)) continue;
    const edge = c.lands.filter(l => l.own !== k && l.cap < 0 && touches(l.id, i => c.lands[i].own === k)), of = (l: Land): number => CELLS[l.id].next.find(i => c.lands[i].own === k)!;
    const wild = edge.filter(l => l.own < 0), me = edge.filter(l => l.own === 0), them = edge.filter(l => l.own > 0);
    const hold = c.lands.filter(l => l.own === k).length;
    if (me.length && !c.threat && c.turn - c.hit >= 3 && r.next() < (all ? 0.5 : 0.36) + c.diff * 0.04) {
      const l = r.pick(me);
      c.threat = { land: l.id, by: k };
      c.hit = c.turn;
      o.push({ k: 'utoci', by: k, land: l.id, from: of(l) });
    } else if (wild.length && hold < 11 && r.next() < 0.75) {
      const l = r.pick(wild);
      l.own = k; l.worn = 0; l.base = Math.max(l.base, 2);
      o.push({ k: 'zabral', by: k, land: l.id, from: of(l), to: -1 });
    } else if (them.length && r.next() < 0.6) {
      const l = r.pick(them), was = l.own;
      if (r.next() < 0.6) { l.own = k; l.worn = 0; o.push({ k: 'vzal', by: k, land: l.id, from: of(l), to: was }); } else o.push({ k: 'neuspel', by: k, land: l.id, from: of(l), to: was });
    }
  }
  return o;
}

/* ───────────── The battle that waits there ───────────── */

/** What a garrison has by its stars. `up`: how far its difficulty is from the chosen one; halves are made up for by income and toughness. */
const GUARD: readonly { up: number; metal: number; army: number; towers: number; lvl: number; size: number; min: number }[] = [
  { up: -1, metal: 0, army: 0, towers: 1, lvl: 1, size: 112, min: 9 },
  { up: -0.5, metal: 0, army: 150, towers: 2, lvl: 1, size: 112, min: 11 },
  { up: 0, metal: 200, army: 400, towers: 3, lvl: 2, size: 128, min: 14 },
  { up: 0.5, metal: 500, army: 800, towers: 4, lvl: 2, size: 144, min: 19 },
  { up: 1, metal: 900, army: 1300, towers: 6, lvl: 3, size: 144, min: 24 },
];
export const minutes = (c: Camp, l: Land, k: Kind): number => (k === 'srazka' ? 5 : k === 'branit' ? 7 : GUARD[stars(c, l) - 1].min);
export const kindOf = (c: Camp, l: Land): Kind => (c.threat?.land === l.id ? 'branit' : l.clash ? 'srazka' : 'dobyt');
/** Whose machines wait there. Wild land belongs to people without a banner. */
export const raceOf = (c: Camp, l: Land): number => (l.own > 0 ? c.who[l.own].race : (l.seed >> 2) % 4);

export interface Fight {
  kind: Kind; diff: number; size: number; race: number; color: number; stars: number; twist: Twist | '';
  me: Gift; foe: Gift;
  /** Waves of a defence, and how strong the first one is. */
  hold: number; from: number; metal: number;
}
export function fightAt(c: Camp, l: Land): Fight {
  const kind = kindOf(c, l), n = kind === 'branit' ? Math.max(2, Math.min(4, 2 + Math.floor(c.turn / 9))) : stars(c, l), G = GUARD[n - 1], me = giftOf(c), by2 = c.threat?.by ?? -1;
  const want = c.diff + G.up + 0.5 * (c.planet - 1), diff = Math.max(0, Math.min(4, Math.floor(want))), more = want - diff, hp = 1 + 0.1 * more;
  const foe: Gift = { metal: G.metal, army: G.army, towers: G.towers, lvl: G.lvl, mul: { ore: 1 + 0.3 * more, hpV: hp, hpA: hp, dmg: hp } };
  if (kind === 'dobyt' && l.cap > 0 && l.own > 0 && diff > 1) foe.aid = [SUPPORT[c.who[l.own].race]];
  if (kind === 'srazka') {
    // Two armies and whatever they can make of what they brought.
    me.army = (me.army ?? 0) + 2600; me.works = true; me.towers = Math.max(1, me.towers ?? 0);
    foe.army = 2150 + n * 480; foe.works = true; foe.metal = 200 * n; foe.lvl = Math.max(1, n - 1);
  } else if (kind === 'branit') { me.army = (me.army ?? 0) + 600 + 150 * n; me.towers = (me.towers ?? 0) + 4 + n; me.works = true; me.metal = (me.metal ?? 0) + 700; }
  // Whoever has beaten one attack off is weaker for the next one.
  const worn = kind === 'branit' ? 0 : l.worn ?? 0;
  if (worn) { foe.army = Math.round((foe.army ?? 0) * (1 - 0.22 * worn)); foe.towers = Math.max(1, (foe.towers ?? 0) - worn); foe.metal = Math.round((foe.metal ?? 0) * (1 - 0.3 * worn)); for (const k of ['hpV', 'hpA', 'dmg'] as const) foe.mul![k]! *= 1 - 0.045 * worn; foe.mul!.ore! *= 1 - 0.1 * worn; }
  const race = kind === 'branit' ? c.who[by2].race : raceOf(c, l), color = kind === 'branit' ? c.who[by2].color : l.own > 0 ? c.who[l.own].color : [9, 5, 7].find(q => q !== c.color)!;
  return { kind, diff: kind === 'branit' ? c.diff : diff, size: kind === 'srazka' ? 112 : kind === 'branit' ? 128 : G.size, race, color, stars: n, twist: l.twist, me, foe, hold: kind === 'branit' ? 4 + Math.floor(n / 2) : 0, from: kind === 'branit' ? 1 + n : 0, metal: kind === 'srazka' ? 1400 : 900 };
}
