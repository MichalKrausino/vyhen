// Races, their directions of development, and what every step of a tree opens.
import { DEFS, Dmg, KEY } from './defs.js';
import type { Mods } from './doctrine.js';
import type { Player, World } from './world.js';

/* ───────────── What can be developed ───────────── */

export interface Perk {
  id: number;
  key: string;
  name: string;
  desc: string;
  /** Machines and buildings it opens. */
  open: readonly string[];
  mod: ((m: Mods) => void) | null;
}
const perks: Perk[] = [];
const guns = [Dmg.Bullet, Dmg.Shell, Dmg.HE, Dmg.Missile, Dmg.Rail];
const add = (key: string, name: string, desc: string, open: readonly string[] = [], mod: ((m: Mods) => void) | null = null): void => { perks.push({ id: perks.length, key, name, desc, open, mod }); };

// One machine or building is a perk of its own, named after it.
for (const d of DEFS) if (!d.hq && !d.wild) add(d.key, d.name, d.desc, [d.key]);

add('pancir', 'Vrstvený pancíř', 'Pozemní stroje vydrží o 18 % víc.', [], m => { m.hpV *= 1.18; });
add('tvrdokov', 'Tvrdokov', 'Kulky, granáty a rakety způsobí o 18 % větší škodu.', [], m => { for (const k of guns) m.dmg[k] *= 1.18; });
add('nabijece', 'Rychlonabíječe', 'Všechny zbraně střílí o 15 % rychleji.', [], m => { m.rate *= 1.15; });
add('motor', 'Turbodiesel', 'Pozemní stroje jezdí o 18 % rychleji.', [], m => { m.spd *= 1.18; });
add('veterani', 'Výcvikový tábor', 'Nové stroje vyjíždějí se zkušenou posádkou: víc zraní a víc vydrží.', [], m => { m.vets = true; });
add('polni', 'Polní dílny', 'Odemkne Svářeče. Stroje mimo boj se navíc opravují samy.', ['svarec'], m => { m.regen = true; });
add('dalka2', 'Prodloužené hlavně', 'Věže a dělostřelectvo dostřelí o 14 % dál.', [], m => { m.rT *= 1.14; m.rA *= 1.14; });
add('baterie', 'Dělostřelecké postavení', 'Odemkne Dělostřeleckou baterii a Radar, který jí ukazuje cíle.', ['balvan', 'radar']);
add('zamerovac', 'Zaměřovací počítač', 'Věže dostřelí o 18 % dál.', [], m => { m.rT *= 1.18; });
add('zelezobeton', 'Železobeton', 'Stavby a věže vydrží o 35 % víc.', [], m => { m.hpB *= 1.35; });
add('linky', 'Montážní linky', 'Továrny vyrábějí o 40 % rychleji.', [], m => { m.prod *= 1.4; });
add('vrtani', 'Hluboké vrty', 'Doly vynášejí o 30 % víc kovu.', [], m => { m.ore *= 1.3; });
add('sber', 'Sběrači šrotu', 'Vraky dají dvojnásobek kovu a část ceny zničeného stroje dostaneš hned.', [], m => { m.scrap *= 2; m.loot += 0.12; });
add('letskola', 'Letecká akademie', 'Letadla mají o 18 % silnější zbraně i trup.', [], m => { m.hpA *= 1.18; m.dmgA *= 1.18; });
add('forsaz', 'Přídavné spalování', 'Letadla létají o 22 % rychleji, takže útočí častěji.', [], m => { m.spdA *= 1.22; });
add('pozorovatelny', 'Letecký průzkum', 'Odemkne Radar. Letadla i stroje vidí o čtvrtinu dál.', ['radar'], m => { m.eye *= 1.25; });
add('lodocel', 'Lodní ocel', 'Lodě a vznášedla vydrží o 25 % víc.', [], m => { m.hpN *= 1.25; });

export const PERKS: readonly Perk[] = perks;
export const PERK: Readonly<Record<string, Perk>> = Object.fromEntries(perks.map(p => [p.key, p]));

/* ───────────── Directions ───────────── */

export interface Path {
  id: number;
  key: string;
  race: number;
  name: string;
  motto: string;
  plus: string;
  minus: string;
  /** Comes with the direction at once. */
  root: Perk;
  /** Supplies for the four steps; every match draws two for each. */
  rows: readonly (readonly number[])[];
  /** Offered only where ships have water. */
  sea: boolean;
}
export const ROW_NAMES = ['Základ', 'Stroj', 'Zázemí', 'Těžký stroj', 'Vrchol'] as const;

const paths: Path[] = [];
function path(race: number, key: string, name: string, motto: string, plus: string, minus: string, root: { open: string[]; text: string; mod?: (m: Mods) => void }, rows: string[][], sea = false): void {
  add(key, name, root.text, root.open, root.mod ?? null);
  const r = perks[perks.length - 1];
  (PERK as Record<string, Perk>)[key] = r;
  paths.push({ id: paths.length, key, race, name, motto, plus, minus, root: r, rows: rows.map(a => a.map(k => PERK[k].id)), sea });
}

path(0, 'ocel', 'Ocel', 'Těžké tanky v první řadě', 'Nejodolnější armáda. Přímý střet skoro vždycky ustojí.', 'Je pomalá a drahá. Nájezdům na doly nestačí.', {
  open: ['kovadlina'], text: 'Hned dostaneš těžký tank Kovadlina a pozemní stroje vydrží o 8 % víc.', mod: m => { m.hpV *= 1.08; },
}, [['prubojnik', 'salamandr', 'kobra'], ['pancir', 'tvrdokov', 'polni', 'motor', 'veterani'], ['buldok', 'golem', 'pavouk'], ['triglav', 'svarog']]);
path(0, 'prumysl', 'Průmysl', 'Víc kovu než kdokoli jiný', 'Doly vynášejí víc a stroje sypeš po desítkách.', 'Jednotlivé stroje moc nevydrží a začátek je slabší.', {
  open: ['bagr', 'blecha'], text: 'Doly vynášejí o 20 % víc. Odemkne Blechy a Bagr, který staví třikrát rychleji.', mod: m => { m.ore *= 1.2; },
}, [['rosomak', 'petarda', 'namraza'], ['tavirna', 'linky', 'vrtani', 'sber'], ['ul', 'kudlanka', 'golem'], ['jaga', 'veles', 'krtek']]);
path(0, 'nebe', 'Nebe', 'Útok shora', 'Letadla přeletí hory, vodu i zdi a udeří, kam si vybereš.', 'Dobrá protiletadlová obrana je sestřelí po desítkách.', {
  open: ['letiste', 'vazka', 'sokol'], text: 'Odemkne Letiště, vrtulník Vážka a stíhač Sokol. Letadla vydrží o 10 % víc.', mod: m => { m.hpA *= 1.1; },
}, [['krkavec', 'srsen', 'lisaj'], ['letskola', 'forsaz', 'pozorovatelny'], ['cmelak', 'sup'], ['perun', 'stribog']]);
path(0, 'palba', 'Palba', 'Zničit soupeře dřív, než dojede', 'Dělostřelectvo a rakety dostřelí ze všech nejdál.', 'Zblízka se neubrání, potřebuje krytí.', {
  open: ['hmozdir'], text: 'Odemkne Hmoždíř a dělostřelectvo dostřelí o 8 % dál.', mod: m => { m.rA *= 1.08; },
}, [['perlik', 'rejnok', 'ostnac'], ['baterie', 'dalka2', 'nabijece'], ['hrom', 'ul', 'sup'], ['radegast', 'morana']]);
path(0, 'pevnost', 'Pevnost', 'Základna, o kterou si soupeř vyláme zuby', 'Věže, štíty a miny drží území samy a nestojí místo v armádě.', 'Dobývá pomalu, vyhrává trpělivostí.', {
  open: ['opravna', 'rotak', 'plamen', 'dvojdelo', 'prurazna', 'raketova', 'zed', 'brana'], text: 'Věže můžeš hned povyšovat, stojí o čtvrtinu míň a všechny stavby vydrží o 15 % víc.', mod: m => { m.hpB *= 1.15; m.costT *= 0.75; },
}, [['stitonos', 'jezek', 'ostnac'], ['kopule', 'bleskojem', 'baterie', 'zelezobeton'], ['buldok', 'hrom', 'pavouk'], ['svarog', 'slunovrat', 'krtek']]);
path(0, 'more', 'Moře', 'Kdo má vodu, má i pobřeží', 'Lodě jsou silné, daleko střílejí a na suchu je nikdo nedožene.', 'Hluboko do vnitrozemí nedosáhnou.', {
  open: ['lodenice', 'stika', 'rejnok'], text: 'Odemkne Loděnici, hlídkový člun Štika a vznášedlo Rejnok. Co jezdí po vodě, vydrží o 15 % víc.', mod: m => { m.hpN *= 1.15; },
}, [['jeseter', 'uhor'], ['lodocel', 'dalka2', 'nabijece'], ['sumec', 'hrom'], ['vodnik', 'radegast']], true);

export const PATHS: readonly Path[] = paths;
export const PATH: Readonly<Record<string, Path>> = Object.fromEntries(paths.map(p => [p.key, p]));

/* ───────────── Races ───────────── */

export interface Race {
  id: number;
  key: string;
  name: string;
  motto: string;
  desc: string;
  hq: string; worker: string; mine: string; plant: string; factory: string;
  /** Opened by the level of the base, from the first one on. */
  base: readonly (readonly string[])[];
  /** Buildings that rebuild themselves for free: from, to, at which level of the base. */
  grow: Readonly<Record<string, { to: string; at: number }>>;
  /** Directions a newcomer starts with; the others open one by one after battles. */
  start: readonly string[];
}
export const RACES: readonly Race[] = [
  {
    id: 0, key: 'hut', name: 'Huť', motto: 'Lidé oceli a ohně', desc: 'Tanky, děla a pevnosti. Stavitelé staví ručně, doly těží, elektrárny pohánějí všechno ostatní.',
    hq: 'velitelstvi', worker: 'mravenec', mine: 'dul', plant: 'parni', factory: 'dilna',
    base: [
      ['mravenec', 'cvrcek', 'kladivo', 'dikobraz', 'dul', 'parni', 'dilna', 'kulomet', 'delo', 'flak'],
      ['kancelar', 'geo', 'zed', 'brana', 'opravna'],
      ['radar', 'rotak', 'plamen', 'dvojdelo', 'prurazna', 'raketova', 'ocelzed'],
      ['fuze', 'destnik'],
      [],
    ],
    grow: {
      dilna: { to: 'strojirna', at: 2 }, strojirna: { to: 'zbrojovka', at: 4 }, letiste: { to: 'letecka', at: 3 }, lodenice: { to: 'pristav', at: 3 },
      dul: { to: 'dul2', at: 3 }, dul2: { to: 'dul3', at: 5 },
    },
    start: ['ocel', 'prumysl', 'nebe'],
  },
];

/* ───────────── Prices of the steps ───────────── */

/** Metal and seconds for steps 1 to 4 of the main direction, and 1 to 2 of the second one. */
export const COSTS: readonly { cost: number; time: number }[][] = [
  [{ cost: 0, time: 0 }, { cost: 600, time: 110 }, { cost: 1700, time: 170 }, { cost: 5000, time: 260 }, { cost: 11500, time: 340 }],
  [{ cost: 0, time: 0 }, { cost: 1100, time: 110 }, { cost: 2600, time: 150 }],
];
/** The second direction opens once the main one has this many steps. */
export const SECOND = 2;
export const LAB_BOOST = 0.5;

/* ───────────── State of a player ───────────── */

/** Bit mask of the directions a player may meet. 0 means all of his race. */
export const maskOf = (keys: readonly string[]): number => keys.reduce((m, k) => m | (PATH[k] ? 1 << PATH[k].id : 0), 0);

const two = (w: World, pool: readonly number[], not: readonly number[]): number[] => {
  let a = pool.filter(p => !not.includes(p));
  if (a.length < 2) a = [...a, ...pool.filter(p => !a.includes(p))];
  const i = w.rng.int(a.length), x = a.splice(i, 1)[0];
  return [x, a[w.rng.int(a.length)]];
};

/** Draw up to three directions, each with its tree for this match. */
export function drawPaths(w: World, p: Player): void {
  const race = p.race, sea = w.sea, free = PATHS.filter(q => q.race === race && q.id !== p.main && (!p.mask || p.mask & (1 << q.id)) && (!q.sea || sea));
  const pick: Path[] = [], w0 = p.main < 0 ? free.findIndex(q => q.id === p.want) : -1;
  if (w0 >= 0) pick.push(free.splice(w0, 1)[0]);
  while (pick.length < 3 && free.length) pick.push(free.splice(w.rng.int(free.length), 1)[0]);
  pick.sort((a, b) => a.id - b.id);
  p.draw = pick.map(q => q.id);
  // The second tree must not repeat what the first one already offers.
  const not = p.main >= 0 ? p.tree.flat() : [];
  p.pre = pick.map(q => (p.main < 0 ? q.rows : q.rows.slice(0, 2)).map(r => two(w, r, not)));
}

/** Which decision is waiting: 0 main direction, 1 second direction, -1 none. */
export const choice = (p: Player): number => (p.draw.length ? (p.main < 0 ? 0 : 1) : -1);
/** The next step of a tree, or -1 when it is finished or not chosen yet. */
export const nextRow = (p: Player, which: number): number => {
  const have = which ? p.got2.length : p.got.length, all = which ? p.tree2.length : p.tree.length;
  return (which ? p.side : p.main) >= 0 && have < all ? have + 1 : -1;
};

export function choosePath(w: World, p: Player, id: number): boolean {
  const i = p.draw.indexOf(id);
  if (i < 0) return false;
  if (p.main < 0) { p.main = id; p.tree = p.pre[i]; } else { p.side = id; p.tree2 = p.pre[i]; }
  p.draw = [];
  p.pre = [];
  refreshTree(w, p);
  return true;
}

/** Everything developed so far, in the order of the trees. */
export function owned(p: Player): number[] {
  const o: number[] = [];
  if (p.main >= 0) { o.push(PATHS[p.main].root.id); p.got.forEach((a, i) => o.push(p.tree[i][a])); }
  if (p.side >= 0) { o.push(PATHS[p.side].root.id); p.got2.forEach((a, i) => o.push(p.tree2[i][a])); }
  return o;
}

/** Recompute what the player may build. */
export function refreshTree(w: World, p: Player): void {
  p.stage = 1 + p.got.length;
  p.perks = owned(p);
  p.open.fill(0);
  if (p.kind === 'horde') { p.open.fill(1); return; }
  const on = (k: string): void => { p.open[KEY[k].id] = 1; }, R = RACES[p.race];
  for (let i = 0; i < p.stage && i < R.base.length; i++) R.base[i].forEach(on);
  // A fortress against waves needs walls from the start.
  if (w.cfg.mode === 'preziti' && p.race === 0) ['zed', 'brana', 'opravna'].forEach(on);
  let big = false;
  for (const i of p.perks) for (const k of PERKS[i].open) { on(k); if (KEY[k].giant) big = true; }
  if (big && KEY.kolosarna) on('kolosarna');
}

/** The step in work: where, what, how much it costs. */
export function devOf(p: Player): { perk: Perk; cost: number; time: number } | null {
  if (p.devW < 0) return null;
  const row = nextRow(p, p.devW);
  if (row < 0) return null;
  return { perk: PERKS[(p.devW ? p.tree2 : p.tree)[row - 1][p.devA]], ...COSTS[p.devW][row] };
}
/** Speed of development: the office and laboratories held on the map. */
export const devRate = (w: World, p: Player): number => (1 + (p.has('kancelar') ? LAB_BOOST : 0) + w.labsOf(p.team) * 0.35) * p.wit;
