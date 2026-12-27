// What a conquest gives: four ways a conqueror can take, what territories bring to each of them, great rewards along the way,
// smaller improvements after every victory, ranks of the commander, training of machines and trophies.
import type { Gift } from '../sim/gift.js';

export type Mul = NonNullable<Gift['mul']>;
export interface Way { id: number; key: string; name: string; ic: string; hex: number; motto: string; desc: string }
export const WAYS: readonly Way[] = [
  { id: 0, key: 'sila', name: 'Síla', ic: 'cil', hex: 0xf06a3c, motto: 'Víc strojů a tvrdší údery', desc: 'Armáda, která přijede dřív, než ji čekají, a zraňuje víc.' },
  { id: 1, key: 'prumysl', name: 'Průmysl', ic: 'dilna', hex: 0xf2bd3f, motto: 'Víc kovu, rychlejší výroba i vývoj', desc: 'Kdo má víc kovu, ten postaví další armádu, než soupeř opraví první.' },
  { id: 2, key: 'obrana', name: 'Obrana', ic: 'drzet', hex: 0x74c3e6, motto: 'Pevné stavby, tuhé pancíře', desc: 'Základna, o kterou si každý vyláme zuby, a pancíře, které ustojí víc.' },
  { id: 3, key: 'velitel', name: 'Velitel', ic: 'koruna', hex: 0xc992ff, motto: 'Hrdina, který rozhoduje bitvy', desc: 'Jeden velitel, který roste rychleji, umí víc a hned se vrací.' },
];
const by = (m: Mul, k: keyof Mul, v: number): void => { m[k] = (m[k] ?? 1) * v; };

/* ───────────── What territories bring ───────────── */

export type Gain = 'stroje' | 'zbrane' | 'kov' | 'prijem' | 'vyvoj' | 'hradby' | 'opravy' | 'velitel' | 'skola';
/** `n`: how many times over; a capital counts three times. */
export const GAINS: Readonly<Record<Gain, { way: number; ic: string; name: string; one: (n: number) => string; add: (g: Gift, m: Mul, n: number) => void }>> = {
  stroje: { way: 0, ic: 'tank', name: 'Posádka', one: n => '+' + 2 * n + (n > 2 ? ' strojů' : ' stroje') + ' na začátku bitvy', add: (g, _, n) => { g.army = (g.army ?? 0) + 110 * n; } },
  zbrane: { way: 0, ic: 'cil', name: 'Zbrojovka', one: n => 'palba o ' + 2 * n + ' % silnější', add: (_, m, n) => by(m, 'dmg', 1 + 0.02 * n) },
  kov: { way: 1, ic: 'kov', name: 'Zásoby', one: n => '+' + 120 * n + ' kovu na začátku bitvy', add: (g, _, n) => { g.metal = (g.metal ?? 0) + 120 * n; } },
  prijem: { way: 1, ic: 'magnet', name: 'Doly', one: n => '+' + 3 * n + ' % příjmu z dolů', add: (_, m, n) => by(m, 'ore', 1 + 0.03 * n) },
  vyvoj: { way: 1, ic: 'strom', name: 'Dílny', one: n => 'vývoj o ' + 4 * n + ' % rychlejší', add: (_, m, n) => by(m, 'wit', 1 + 0.04 * n) },
  hradby: { way: 2, ic: 'zdivo', name: 'Opevnění', one: n => 'stavby vydrží o ' + 6 * n + ' % víc', add: (_, m, n) => by(m, 'hpB', 1 + 0.06 * n) },
  opravy: { way: 2, ic: 'oprava', name: 'Opravna', one: n => 'stroje vydrží o ' + 2 * n + ' % víc', add: (_, m, n) => { by(m, 'hpV', 1 + 0.02 * n); by(m, 'hpA', 1 + 0.02 * n); } },
  velitel: { way: 3, ic: 'koruna', name: 'Cvičiště', one: n => 'velitel o ' + 4 * n + ' % silnější', add: (_, m, n) => { by(m, 'heroHp', 1 + 0.04 * n); by(m, 'heroDmg', 1 + 0.04 * n); } },
  skola: { way: 3, ic: 'nahoru', name: 'Akademie', one: n => 'velitel se učí o ' + 6 * n + ' % rychleji', add: (_, m, n) => by(m, 'heroXp', 1 + 0.06 * n) },
};
/** What the capital of each people is good at. */
export const PRIDE: readonly Gain[] = ['kov', 'stroje', 'opravy', 'velitel'];
/** What his own capital brings, by the way he starts with. */
export const HOME: readonly Gain[] = ['stroje', 'kov', 'hradby', 'velitel'];

/* ───────────── Great rewards: one of two ───────────── */

/** Points a way needs for each of its rewards. */
export const STEPS: readonly number[] = [3, 7, 12, 18];
export interface Mile { id: string; way: number; step: number; name: string; desc: string; ic: string; /** A new button for battles. */ aid?: string; add?: (g: Gift, m: Mul) => void }
const M = (way: number, step: number, id: string, name: string, ic: string, desc: string, add?: Mile['add'], aid?: string): Mile => ({ way, step, id, name, ic, desc, add, aid });
export const MILES: readonly Mile[] = [
  M(0, 0, 'vysadek', 'Výsadek', 'zasilka', 'Kam v bitvě ukážeš, tam z oběžné dráhy přistane oddíl strojů. Jednou za tři a půl minuty.', undefined, 'vysadek'),
  M(0, 0, 'salva', 'Úder z oběžné dráhy', 'raketa', 'Za dvě vteřiny dopadne na označené místo salva, která prorazí i zdi. Jednou za necelé tři minuty.', undefined, 'salva'),
  M(0, 1, 'veterani', 'Ostřílené posádky', 'hvezda', 'Nové stroje mají první hvězdičku hned z výroby: víc zraní a víc vydrží.', g => { g.vets = true; }),
  M(0, 1, 'nastup', 'Prudký nástup', 'presun', 'Stroje jezdí o 12 % rychleji a vidí o 15 % dál. Udeříš dřív, než tě čekají.', (_, m) => { by(m, 'spd', 1.12); by(m, 'spdA', 1.12); by(m, 'eye', 1.15); }),
  M(0, 2, 'tezka', 'Těžká technika', 'koruna', 'Kolosy stojí o třetinu míň a vydrží o pětinu víc.', (_, m) => { by(m, 'costG', 0.67); by(m, 'hpG', 1.2); }),
  M(0, 2, 'presila', 'Přesila', 'armada', 'Do armády se ti vejde o čtvrtinu víc strojů a vyrábějí se o 15 % rychleji.', (g, m) => { g.cap = 1.25; by(m, 'prod', 1.15); }),
  M(0, 3, 'kolos', 'Vlastní kolos', 'koruna', 'V sedmé minutě každé bitvy ti z oběžné dráhy přistane kolos.', g => { g.giant = true; }),
  M(0, 3, 'zkaza', 'Drtivá palba', 'zar', 'Všechno, co střílí, zraňuje o 18 % víc.', (_, m) => by(m, 'dmg', 1.18)),

  M(1, 0, 'zasilka', 'Zásilka na zavolání', 'kov', 'Jedním tlačítkem si z oběžné dráhy zavoláš 450 kovu. Jednou za dvě a půl minuty.', undefined, 'zasilka'),
  M(1, 0, 'horecka', 'Horečka', 'rychle', 'Jedním tlačítkem se na půl minuty všechno staví a vyrábí dvakrát rychleji. Jednou za tři minuty.', undefined, 'horecka'),
  M(1, 1, 'doly', 'Hotové doly', 'magnet', 'Každou bitvu začínáš se třemi doly, které už těží.', g => { g.mines = 3; }),
  M(1, 1, 'dilna', 'Hotová dílna', 'dilna', 'První továrna stojí od začátku a hlavní směr vývoje si vybereš hned.', g => { g.works = true; }),
  M(1, 2, 'vynalezci', 'Vynálezci', 'strom', 'Vývoj stojí o třetinu míň a běží o pětinu rychleji.', (_, m) => { by(m, 'costD', 0.67); by(m, 'wit', 1.2); }),
  M(1, 2, 'uspora', 'Úsporná výroba', 'prodat', 'Všechny stroje kromě kolosů stojí o 12 % míň.', (_, m) => by(m, 'costV', 0.88)),
  M(1, 3, 'obe', 'Obě cesty', 'strom', 'Na prvních dvou stupních vývoje si nevybíráš. Dostaneš obě vylepšení.', g => { g.twin = true; }),
  M(1, 3, 'zlato', 'Zlaté žíly', 'kov', 'Doly dávají o čtvrtinu víc kovu.', (_, m) => by(m, 'ore', 1.25)),

  M(2, 0, 'kopule', 'Štítová kopule', 'drzet', 'Na místě, které ukážeš, vyroste kopule a osmnáct vteřin zastavuje střely. Jednou za dvě a půl minuty.', undefined, 'kopule'),
  M(2, 0, 'vlna', 'Vlna oprav', 'oprava', 'V kruhu, který ukážeš, se za dvanáct vteřin opraví stroje i stavby. Jednou za dvě minuty.', undefined, 'opravy'),
  M(2, 1, 'straz', 'Stráž základny', 'vez', 'Základnu od začátku hlídají čtyři věže a každá další stojí o pětinu míň.', (g, m) => { g.towers = (g.towers ?? 0) + 4; by(m, 'costT', 0.8); }),
  M(2, 1, 'opravari', 'Opraváři', 'oprava', 'Poškozené stroje se mimo boj samy opravují.', g => { g.regen = true; }),
  M(2, 2, 'zdi', 'Nedobytné zdi', 'zdivo', 'Stavby vydrží o 40 % víc a samy se opravují.', (g, m) => { by(m, 'hpB', 1.4); g.mend = true; }),
  M(2, 2, 'kuze', 'Tuhý pancíř', 'drzet', 'Stroje a letadla vydrží o 14 % víc.', (_, m) => { by(m, 'hpV', 1.14); by(m, 'hpA', 1.14); }),
  M(2, 3, 'fenix', 'Druhý život', 'zar', 'Když padne tvoje hlavní stavba, jednou za bitvu vstane z popela a přikryje ji štít.', g => { g.second = true; }),
  M(2, 3, 'delostrelci', 'Dlouhé hlavně', 'cil', 'Věže i děla dostřelí o 15 % dál.', (_, m) => { by(m, 'rT', 1.15); by(m, 'rA', 1.15); }),

  M(3, 0, 'ostrileny', 'Náskok velitele', 'hvezda', 'Velitel začíná každou bitvu o úroveň výš a o jednu schopnost bohatší.', g => { g.lvl = (g.lvl ?? 1) + 1; }),
  M(3, 0, 'povolani', 'Povolání', 'koruna', 'Velitel se na zavolání objeví tam, kam ukážeš, a je mu líp. I když zrovna padl. Jednou za necelé tři minuty.', undefined, 'povolani'),
  M(3, 1, 'oboji', 'Umí obojí', 'plus', 'Na druhé úrovni se nemusí rozhodovat. Naučí se obě schopnosti.', g => { g.both = true; }),
  M(3, 1, 'mocne', 'Mocné ruce', 'buchar', 'Všechny jeho schopnosti jsou o 30 % silnější.', (_, m) => by(m, 'heroK', 1.3)),
  M(3, 2, 'brzy', 'Předčasná síla', 'nahoru', 'Nejsilnější schopnost se mu otevře už na třetí úrovni, ne až na páté.', g => { g.early = true; }),
  M(3, 2, 'aury', 'Obě znamení', 'hvezdy', 'Armáda kolem něj má dvě výhody najednou. Naučí se obě schopnosti třetí úrovně.', g => { g.auras = true; }),
  M(3, 3, 'nesmrtelny', 'Nezdolný', 'srdce', 'Když padne, je za pár vteřin zpátky.', (_, m) => by(m, 'heroBack', 0.18)),
  M(3, 3, 'bourlivak', 'Bouřlivák', 'cas', 'Schopnosti se mu dobíjejí o třetinu rychleji a zraňuje o čtvrtinu víc.', (_, m) => { by(m, 'heroCd', 0.67); by(m, 'heroDmg', 1.25); }),
];
export const MILE: Readonly<Record<string, Mile>> = Object.fromEntries(MILES.map(q => [q.id, q]));
export const pair = (way: number, step: number): readonly Mile[] => MILES.filter(q => q.way === way && q.step === step);

/* ───────────── Improvements after a victory: one of three ───────────── */

export interface Boon { id: string; way: number; name: string; desc: string; ic: string; max: number; race?: number; add: (g: Gift, m: Mul) => void }
export const BOONS: readonly Boon[] = [
  { id: 'palba', way: 0, name: 'Ostřejší palba', desc: 'Všechno, co střílí, zraňuje o 6 % víc.', ic: 'cil', max: 3, add: (_, m) => by(m, 'dmg', 1.06) },
  { id: 'predvoj', way: 0, name: 'Předvoj', desc: 'Na začátku máš s sebou navíc malou armádu za 450 kovu.', ic: 'armada', max: 3, add: g => { g.army = (g.army ?? 0) + 450; } },
  { id: 'kadence', way: 0, name: 'Rychlé nabíjení', desc: 'Všechny zbraně střílejí o 5 % rychleji.', ic: 'opakovat', max: 3, add: (_, m) => by(m, 'rate', 1.05) },
  { id: 'motory', way: 0, name: 'Silnější motory', desc: 'Stroje jezdí o 6 % rychleji.', ic: 'presun', max: 2, add: (_, m) => { by(m, 'spd', 1.06); by(m, 'spdA', 1.06); } },
  { id: 'letci', way: 0, name: 'Letecká škola', desc: 'Letadla zraňují i vydrží o desetinu víc.', ic: 'letadlo', max: 2, add: (_, m) => { by(m, 'dmgA', 1.1); by(m, 'hpA', 1.1); } },
  { id: 'lodenice', way: 0, name: 'Obří loděnice', desc: 'Kolosy stojí o pětinu míň.', ic: 'koruna', max: 1, add: (_, m) => by(m, 'costG', 0.8) },
  { id: 'sklady', way: 1, name: 'Plné sklady', desc: 'Každou bitvu začínáš s 350 kovu navíc.', ic: 'kov', max: 3, add: g => { g.metal = (g.metal ?? 0) + 350; } },
  { id: 'tezba', way: 1, name: 'Lepší těžba', desc: 'Doly dávají o 7 % víc.', ic: 'magnet', max: 3, add: (_, m) => by(m, 'ore', 1.07) },
  { id: 'vyvoj', way: 1, name: 'Bystré hlavy', desc: 'Vývoj běží o 12 % rychleji.', ic: 'strom', max: 3, add: (_, m) => by(m, 'wit', 1.12) },
  { id: 'spech', way: 1, name: 'Směny navíc', desc: 'Stroje se vyrábějí o 10 % rychleji.', ic: 'rychle', max: 3, add: (_, m) => by(m, 'prod', 1.1) },
  { id: 'stavari', way: 1, name: 'Zkušení stavaři', desc: 'Stavby rostou o 15 % rychleji.', ic: 'stavba', max: 2, add: (_, m) => by(m, 'build', 1.15) },
  { id: 'krunyr', way: 2, name: 'Silnější pancíře', desc: 'Stroje vydrží o 6 % víc.', ic: 'drzet', max: 3, add: (_, m) => { by(m, 'hpV', 1.06); by(m, 'hpA', 1.06); } },
  { id: 'zdivo', way: 2, name: 'Pevné základy', desc: 'Stavby vydrží o čtvrtinu víc.', ic: 'zdivo', max: 2, add: (_, m) => by(m, 'hpB', 1.25) },
  { id: 'veze', way: 2, name: 'Levné věže', desc: 'Obrana stojí o 15 % míň.', ic: 'vez', max: 2, add: (_, m) => by(m, 'costT', 0.85) },
  { id: 'hlidky', way: 2, name: 'Strážní věže', desc: 'Základnu od začátku hlídají další dvě věže.', ic: 'oko', max: 2, add: g => { g.towers = (g.towers ?? 0) + 2; } },
  { id: 'zamerovac', way: 2, name: 'Zaměřovače', desc: 'Věže dostřelí o 7 % dál.', ic: 'hvezdy', max: 2, add: (_, m) => by(m, 'rT', 1.07) },
  { id: 'dychtivy', way: 3, name: 'Dychtivý žák', desc: 'Velitel se učí o čtvrtinu rychleji.', ic: 'nahoru', max: 2, add: (_, m) => by(m, 'heroXp', 1.25) },
  { id: 'houzev', way: 3, name: 'Tuhý kořínek', desc: 'Velitel vydrží o 18 % víc.', ic: 'srdce', max: 3, add: (_, m) => by(m, 'heroHp', 1.18) },
  { id: 'pest', way: 3, name: 'Těžká pěst', desc: 'Velitel zraňuje o 18 % víc.', ic: 'buchar', max: 2, add: (_, m) => by(m, 'heroDmg', 1.18) },
  { id: 'prudky', way: 3, name: 'Prudká povaha', desc: 'Schopnosti velitele se dobíjejí o 12 % rychleji.', ic: 'cas', max: 2, add: (_, m) => by(m, 'heroCd', 0.88) },
  { id: 'mocny', way: 3, name: 'Silnější kouzla', desc: 'Schopnosti velitele jsou o 15 % silnější.', ic: 'hvezdy', max: 2, add: (_, m) => by(m, 'heroK', 1.15) },
  { id: 'navrat', way: 3, name: 'Brzy zpátky', desc: 'Když velitel padne, vrátí se o třetinu dřív.', ic: 'vratit', max: 1, add: (_, m) => by(m, 'heroBack', 0.67) },
  /* Only for one people */
  { id: 'ohen', way: 0, name: 'Dalekonosné hlavně', desc: 'Děla dostřelí o 8 % dál.', ic: 'cil', max: 2, race: 0, add: (_, m) => by(m, 'rA', 1.08) },
  { id: 'proud', way: 1, name: 'Přetopené kotle', desc: 'Elektrárny dávají o třetinu víc.', ic: 'proud', max: 1, race: 0, add: (_, m) => by(m, 'power', 1.33) },
  { id: 'vosk', way: 2, name: 'Tučný vosk', desc: 'Vosk sahá dál a hojí o čtvrtinu rychleji.', ic: 'plastev', max: 2, race: 1, add: (_, m) => { by(m, 'reach', 1.12); by(m, 'wax', 1.25); } },
  { id: 'hostina', way: 1, name: 'Hostina', desc: 'Z vraků má Roj o polovinu víc kovu.', ic: 'kusadla', max: 1, race: 1, add: (_, m) => by(m, 'glut', 1.5) },
  { id: 'brus', way: 2, name: 'Čistý brus', desc: 'Štíty strojů jsou o 12 % silnější.', ic: 'krystal', max: 2, race: 2, add: (_, m) => by(m, 'guard', 1.12) },
  { id: 'zre', way: 1, name: 'Rychlé zrání', desc: 'Geody dorůstají o polovinu rychleji.', ic: 'vejce', max: 1, race: 2, add: (_, m) => by(m, 'ripe', 1.5) },
  { id: 'bdeni', way: 0, name: 'Dlouhé bdění', desc: 'Vzkříšené stroje vydrží o třetinu déle.', ic: 'lebka', max: 2, race: 3, add: (_, m) => by(m, 'stay', 1.33) },
  { id: 'rez', way: 0, name: 'Žíravější rez', desc: 'Rez užírá nepřátele o čtvrtinu rychleji.', ic: 'rez', max: 2, race: 3, add: (_, m) => by(m, 'rot', 1.25) },
];
export const BOON: Readonly<Record<string, Boon>> = Object.fromEntries(BOONS.map(b => [b.id, b]));

/* ───────────── The commander, crews and trophies ───────────── */

/** Experience for ranks 2 to 10. A long battle brings about 300, a short one half of that: seven ranks on the first planet, the rest on the next ones. */
export const RANKS: readonly number[] = [250, 750, 1500, 2500, 3800, 5400, 7300, 9500, 12000];
export const RANK_NAMES: readonly string[] = ['Nováček', 'Bojovník', 'Zkušený', 'Ostřílený', 'Obávaný', 'Vítěz', 'Proslulý', 'Legenda', 'Mýtus', 'Nesmrtelný'];
/** What every rank adds to his strength and damage. */
export const RANK = 0.04;
/** Ranks that let him start one level higher. */
export const HEAD: readonly number[] = [4, 8];
export const rankOf = (xp: number): number => 1 + RANKS.filter(q => xp >= q).length;
/** Experience from what he has learned in one battle. */
export const lesson = (learned: number): number => Math.round(Math.sqrt(Math.max(0, learned)) * 1.05);

/** Value of enemies a kind of machine has to destroy for each degree of training, and how much of it counts from one battle. */
export const TRAIN: readonly number[] = [5000, 20000, 50000, 95000, 160000], DRILL = 15000;
export const DEGREE: readonly string[] = ['', 'I', 'II', 'III', 'IV', 'V'];
export const trained = (v: number): number => TRAIN.filter(q => v >= q).length;

/** What helps the capital of each people from orbit, once the conquest is on the middle difficulty or a later planet. */
export const SUPPORT: readonly string[] = ['salva', 'vysadek', 'kopule', 'povolani'];

/** The machine each beaten people has to hand over, on the first planet and on the second one. */
export const ELITE: readonly (readonly string[])[] = [['buldok', 'golem'], ['nosorozik', 'skarab'], ['diamant', 'kvazar'], ['drtikol', 'umiracek']];
export const prize = (race: number, have: readonly string[]): string => ELITE[race].find(k => !have.includes(k)) ?? '';
