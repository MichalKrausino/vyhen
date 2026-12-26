// Conquest of the planet: who owns what, what every territory brings, what rivals do between battles, and what battle waits where.
// The state is plain data, so it can be saved as it is.
import { Rng } from '../core/math.js';
import type { Gift, Twist } from '../sim/gift.js';
import { CELLS, V3, dot, steps } from './globe.js';

export type Gain = 'kov' | 'prijem' | 'vyvoj' | 'stroje' | 'velitel';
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
export interface Camp {
  v: 1;
  seed: number; race: number; color: number; diff: number;
  turn: number;
  lands: Land[];
  /** Index 0 is the player himself. */
  who: Rival[];
  boons: string[];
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

/** What one ordinary territory brings; a capital brings three times as much. */
export const GAINS: Readonly<Record<Gain, { name: string; one: (n: number) => string }>> = {
  kov: { name: 'Zásoby', one: n => '+' + 120 * n + ' kovu na začátku bitvy' },
  prijem: { name: 'Doly', one: n => '+' + 3 * n + ' % příjmu z dolů' },
  vyvoj: { name: 'Dílny', one: n => 'vývoj o ' + 4 * n + ' % rychlejší' },
  stroje: { name: 'Posádka', one: n => '+' + 2 * n + (n > 2 ? ' strojů' : ' stroje') + ' na začátku bitvy' },
  velitel: { name: 'Cvičiště', one: n => 'velitel o ' + 4 * n + ' % silnější' },
};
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
export function found(seed: number, race: number, color: number, diff: number): Camp {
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
  const gains: Gain[] = ['kov', 'kov', 'prijem', 'prijem', 'stroje', 'stroje', 'vyvoj', 'velitel'], tw = Object.keys(TWISTS) as Twist[];
  const lands = CELLS.map((_, i): Land => {
    const l = left[biome[i]], cap = caps.indexOf(i), own = cap >= 0 ? cap : [1, 2, 3].find(k => far[caps[k]][i] === 1) ?? -1, near = far[caps[0]][i], L = Math.min(...[1, 2, 3].map(k => far[caps[k]][i]));
    return {
      id: i, name: cap >= 0 ? CAPITAL[races[cap]] : l.splice(r.int(l.length), 1)[0], biome: biome[i], shape: r.int(6), seed: 1 + r.int(99999), own, cap,
      base: cap > 0 ? 4 : own > 0 ? 3 : near <= 1 ? 1 : L <= 2 ? 2 : 1 + r.int(2), gain: gains[r.int(gains.length)],
      twist: cap < 0 && r.next() < 0.36 ? tw[r.int(tw.length)] : '', clash: cap < 0 && r.next() < 0.24,
    };
  });
  // Two territories of his own from the start, the ones that lead towards the rivals.
  CELLS[caps[0]].next.map(i => ({ i, v: Math.min(...[1, 2, 3].map(k => far[caps[k]][i])) + r.next() * 0.5 })).sort((a, b) => a.v - b.v).slice(0, 2).forEach(q => { lands[q.i].own = 0; });
  return { v: 1, seed, race, color, diff, turn: 1, lands, who, boons: [], threat: null, offer: null, picks: 0, fight: null, hit: 0, won: 0, lost: 0, time: 0, done: false, news: [] };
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
export function sums(c: Camp): Record<Gain, number> { const o: Record<Gain, number> = { kov: 0, prijem: 0, vyvoj: 0, stroje: 0, velitel: 0 }; for (const l of mine(c)) o[l.gain] += worth(l); return o; }

/* ───────────── Improvements ───────────── */

export interface Boon { id: string; name: string; desc: string; ic: string; max: number; race?: number; hero?: boolean; add: (g: Gift, m: NonNullable<Gift['mul']>) => void }
const by = (m: NonNullable<Gift['mul']>, k: keyof NonNullable<Gift['mul']>, v: number): void => { m[k] = (m[k] ?? 1) * v; };
export const BOONS: readonly Boon[] = [
  { id: 'sklady', name: 'Plné sklady', desc: 'Každou bitvu začínáš s 350 kovu navíc.', ic: 'kov', max: 3, add: g => { g.metal = (g.metal ?? 0) + 350; } },
  { id: 'tezba', name: 'Lepší těžba', desc: 'Doly dávají o 7 % víc.', ic: 'magnet', max: 3, add: (_, m) => by(m, 'ore', 1.07) },
  { id: 'vyvoj', name: 'Bystré hlavy', desc: 'Vývoj běží o 12 % rychleji.', ic: 'strom', max: 3, add: (_, m) => by(m, 'wit', 1.12) },
  { id: 'krunyr', name: 'Silnější pancíře', desc: 'Stroje vydrží o 7 % víc.', ic: 'drzet', max: 3, add: (_, m) => { by(m, 'hpV', 1.07); by(m, 'hpA', 1.07); } },
  { id: 'palba', name: 'Ostřejší palba', desc: 'Všechno, co střílí, zraňuje o 6 % víc.', ic: 'cil', max: 3, add: (_, m) => by(m, 'dmg', 1.06) },
  { id: 'zdivo', name: 'Pevné základy', desc: 'Stavby vydrží o čtvrtinu víc.', ic: 'zdivo', max: 2, add: (_, m) => by(m, 'hpB', 1.25) },
  { id: 'veze', name: 'Levné věže', desc: 'Obrana stojí o pětinu míň.', ic: 'vez', max: 2, add: (_, m) => by(m, 'costT', 0.8) },
  { id: 'predvoj', name: 'Předvoj', desc: 'Na začátku máš s sebou navíc malou armádu za 450 kovu.', ic: 'armada', max: 3, add: g => { g.army = (g.army ?? 0) + 450; } },
  { id: 'dilna', name: 'Hotová dílna', desc: 'První továrna stojí od začátku a směr si vybereš hned.', ic: 'dilna', max: 1, add: g => { g.works = true; } },
  { id: 'hlidky', name: 'Strážní věže', desc: 'Základnu od začátku hlídají tři věže.', ic: 'oko', max: 1, add: g => { g.towers = (g.towers ?? 0) + 3; } },
  { id: 'spech', name: 'Směny navíc', desc: 'Stroje se vyrábějí o 10 % rychleji.', ic: 'rychle', max: 3, add: (_, m) => by(m, 'prod', 0.9) },
  { id: 'opravari', name: 'Opraváři', desc: 'Poškozené stroje se mimo boj samy opravují.', ic: 'oprava', max: 1, add: g => { g.regen = true; } },
  { id: 'dalekohled', name: 'Dalekohledy', desc: 'Stroje vidí o pětinu dál.', ic: 'oko', max: 1, add: (_, m) => by(m, 'eye', 1.2) },
  { id: 'motory', name: 'Silnější motory', desc: 'Stroje jezdí o 8 % rychleji.', ic: 'presun', max: 2, add: (_, m) => { by(m, 'spd', 1.08); by(m, 'spdA', 1.08); } },
  { id: 'kolos', name: 'Obří loděnice', desc: 'Kolosy stojí o čtvrtinu míň.', ic: 'koruna', max: 1, add: (_, m) => by(m, 'costG', 0.75) },
  /* The commander */
  { id: 'veteran', name: 'Veterán', desc: 'Velitel začíná každou bitvu o úroveň výš.', ic: 'hvezda', max: 2, hero: true, add: g => { g.lvl = (g.lvl ?? 1) + 1; } },
  { id: 'dychtivy', name: 'Dychtivý žák', desc: 'Velitel se učí o třetinu rychleji.', ic: 'nahoru', max: 2, hero: true, add: (_, m) => by(m, 'heroXp', 1.33) },
  { id: 'houzev', name: 'Tuhý kořínek', desc: 'Velitel vydrží o pětinu víc.', ic: 'srdce', max: 2, hero: true, add: (_, m) => by(m, 'heroHp', 1.2) },
  { id: 'prudky', name: 'Prudká povaha', desc: 'Schopnosti velitele se dobíjejí o 18 % rychleji.', ic: 'cas', max: 2, hero: true, add: (_, m) => by(m, 'heroCd', 0.82) },
  { id: 'mocny', name: 'Mocné ruce', desc: 'Schopnosti velitele jsou o čtvrtinu silnější.', ic: 'buchar', max: 2, hero: true, add: (_, m) => by(m, 'heroK', 1.25) },
  { id: 'navrat', name: 'Brzy zpátky', desc: 'Když velitel padne, vrátí se za poloviční čas.', ic: 'vratit', max: 1, hero: true, add: (_, m) => by(m, 'heroBack', 0.5) },
  /* Only for one people */
  { id: 'proud', name: 'Přetopené kotle', desc: 'Elektrárny dávají o třetinu víc.', ic: 'proud', max: 1, race: 0, add: (_, m) => by(m, 'power', 1.33) },
  { id: 'ohen', name: 'Dalekonosné hlavně', desc: 'Věže a děla dostřelí o 8 % dál.', ic: 'cil', max: 2, race: 0, add: (_, m) => { by(m, 'rT', 1.08); by(m, 'rA', 1.08); } },
  { id: 'vosk', name: 'Tučný vosk', desc: 'Vosk sahá dál a hojí o čtvrtinu rychleji.', ic: 'plastev', max: 2, race: 1, add: (_, m) => { by(m, 'reach', 1.12); by(m, 'wax', 1.25); } },
  { id: 'hostina', name: 'Hostina', desc: 'Z vraků má Roj o polovinu víc kovu.', ic: 'kusadla', max: 1, race: 1, add: (_, m) => by(m, 'glut', 1.5) },
  { id: 'brus', name: 'Čistý brus', desc: 'Štíty strojů jsou o 12 % silnější.', ic: 'krystal', max: 2, race: 2, add: (_, m) => by(m, 'guard', 1.12) },
  { id: 'zre', name: 'Rychlé zrání', desc: 'Geody dorůstají o polovinu rychleji.', ic: 'vejce', max: 1, race: 2, add: (_, m) => by(m, 'ripe', 1.5) },
  { id: 'bdeni', name: 'Dlouhé bdění', desc: 'Vzkříšené stroje vydrží o třetinu déle.', ic: 'lebka', max: 2, race: 3, add: (_, m) => by(m, 'stay', 1.33) },
  { id: 'rez', name: 'Žíravější rez', desc: 'Rez užírá nepřátele o čtvrtinu rychleji.', ic: 'rez', max: 2, race: 3, add: (_, m) => by(m, 'rot', 1.25) },
];
export const BOON: Readonly<Record<string, Boon>> = Object.fromEntries(BOONS.map(b => [b.id, b]));
export const count = (c: Camp, id: string): number => c.boons.filter(b => b === id).length;

/** Three improvements he can still take; at most one of them is about the commander. */
function draw(c: Camp, r: Rng): string[] {
  const pool = BOONS.filter(b => (b.race ?? c.race) === c.race && count(c, b.id) < b.max), o: Boon[] = [];
  for (let t = 0; o.length < 3 && t < 200 && pool.length; t++) {
    const b = pool[r.int(pool.length)];
    if (o.includes(b) || (b.hero && o.some(q => q.hero)) || (o.length === 2 && !o.some(q => q.hero) && !b.hero && t < 60 && r.next() < 0.5)) continue;
    o.push(b);
  }
  return o.map(b => b.id);
}
export function take(c: Camp, id: string): void {
  c.boons.push(id);
  c.picks--;
  const r = new Rng(c.seed * 31 + c.turn * 101 + c.boons.length * 7);
  c.offer = c.picks > 0 ? draw(c, r) : null;
  if (!c.offer?.length) { c.offer = null; c.picks = 0; }
}

/** What the player brings into every battle. */
export function giftOf(c: Camp): Gift {
  const g: Gift = {}, m: NonNullable<Gift['mul']> = {}, s = sums(c);
  if (s.kov) g.metal = 120 * s.kov;
  if (s.prijem) by(m, 'ore', 1 + 0.03 * s.prijem);
  if (s.vyvoj) by(m, 'wit', 1 + 0.04 * s.vyvoj);
  if (s.stroje) g.army = 110 * s.stroje;
  if (s.velitel) { by(m, 'heroHp', 1 + 0.04 * s.velitel); by(m, 'heroDmg', 1 + 0.04 * s.velitel); }
  for (const b of c.boons) BOON[b].add(g, m);
  g.mul = m;
  return g;
}

/* ───────────── After a battle ───────────── */

/** A territory of this owner next to it, from where he came. */
const beside = (c: Camp, l: Land, by: number): number => CELLS[l.id].next.find(i => c.lands[i].own === by) ?? l.id;
/** The battle is over. Returns its result and what the rivals did then. */
export function settle(c: Camp, win: boolean, sec: number): Deed[] {
  const f = c.fight;
  if (!f) return [];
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
      const all = c.lands.filter(q => q.own === old);
      for (const q of all) { q.own = -1; q.base = 2; }
      o.push({ k: 'padl', by: old, land: l.id, from: l.id, all: all.map(q => q.id), own: 1 });
    }
  }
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
  const want = c.diff + G.up, diff = Math.max(0, Math.min(4, Math.floor(want))), more = want - diff, hp = 1 + 0.1 * more;
  const foe: Gift = { metal: G.metal, army: G.army, towers: G.towers, lvl: G.lvl, mul: { ore: 1 + 0.3 * more, hpV: hp, hpA: hp, dmg: hp } };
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
