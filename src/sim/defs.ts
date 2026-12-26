// All game data: weapons, units, buildings, technologies. Numbers are per second and in map cells.
import { PI } from '../core/math.js';
import { roj } from './roj.js';
import { krystaly } from './krystaly.js';
import { rez } from './rez.js';
import { herodefs } from './herodefs.js';

export const TPS = 20;

export const enum Arm { Light, Heavy, Giant, Build, Air }
export const enum Dmg { Bullet, Shell, HE, Missile, Laser, Flame, Arc, Rail, Crush, Acid, Bite }
export const enum Nav { Ground, Hover, Naval, Legs, Drill, Air }
export const enum Proj { Bullet, Shell, Arty, Missile, Beam, Arc, Flame, Bomb, Rail, Flak, Slag, Nuke }
export const enum Tgt { Ground = 1, Air = 2, Both = 3 }

/** Damage multipliers [damage type][armour class]. */
export const DMG_TABLE: readonly (readonly number[])[] = [
  /* Bullet  */ [1.25, 0.45, 0.3, 0.25, 1.1],
  /* Shell   */ [0.85, 1.15, 1.0, 0.58, 0.6],
  /* HE      */ [1.2, 0.7, 0.55, 1.2, 0.8],
  /* Missile */ [0.8, 1.1, 1.0, 0.62, 1.3],
  /* Laser   */ [1.0, 1.0, 1.0, 0.6, 1.0],
  /* Flame   */ [1.55, 0.65, 0.4, 1.05, 0.5],
  /* Arc     */ [1.25, 0.85, 0.75, 0.42, 1.0],
  /* Rail    */ [0.45, 1.65, 2.0, 0.6, 1.2],
  /* Crush   */ [1.5, 1.0, 0.2, 1.0, 0.0],
  /* Acid    */ [0.8, 1.2, 1.05, 0.68, 0.85],
  /* Bite    */ [1.15, 0.85, 0.7, 0.62, 1.0],
];

export interface WeaponDef {
  proj: Proj;
  dmg: number;
  type: Dmg;
  range: number;
  min: number;
  /** Seconds between salvos. */
  reload: number;
  burst: number;
  /** Seconds between shots inside a salvo. */
  gap: number;
  speed: number;
  splash: number;
  tgt: Tgt;
  /** Turret turn rate in rad/s. 0 = fixed to the hull. */
  turn: number;
  /** Half of the firing arc around the hull direction. */
  arc: number;
  /** Turret pivot in the model: forward, up, right. */
  m: readonly [number, number, number];
  /** Muzzle distance from the pivot and side offset of alternating barrels. */
  len: number;
  sep: number;
  /** Extra height of the muzzle above the pivot. */
  up: number;
  spread: number;
  chain: number;
  /** Damage per second of the burning ground left behind. */
  burn: number;
  /** Uses electricity, slows down in a brownout. */
  volt: boolean;
  /** Must stop to fire. */
  still: boolean;
  /** Seconds for which a hit machine moves and fires at half speed. */
  cold: number;
  /** Seconds for which everything in the blast stops working. */
  emp: number;
  /** Damage grows by up to this multiple while the weapon stays on one target. */
  ramp: number;
  /** The machine itself is the charge. */
  kami: boolean;
  /** Works only against what is on the water. */
  sea: boolean;
  /** Drags machines on the ground this far towards the place of the blast. */
  pull: number;
  /** Seconds of rust that one hit leaves on a machine. */
  rust: number;
  /** Tears its target this far towards the shooter. */
  hook: number;
  /** Metal in the wreck that stays where it lands. */
  scrap: number;
  /** Look of the projectile and its hit: '' steel and powder, 'dron', 'torpedo', 'kus' a bite, 'bodec' a spike, 'jed' acid, 'sit' a web, 'koule' a ball of slag, 'prach' dust, 'svetlo' living light; 'strep' a splinter of crystal, 'zar' and 'mraz' rays, 'cepel' a blade of light, 'kopi' a lance, 'granat' and 'tma' crystals that shatter, 'pest' a fist, 'skala' a rock; 'hreb' nails, 'rez' a cloud of rust, 'hak' a hook on a chain, 'zelezo' and 'kosa' iron at arm's length, 'duch' and 'lebka' cold fire, 'sud' a barrel, 'vrak' half a car, 'chrtan' jaws. */
  skin: string;
}

const W = (o: Partial<WeaponDef> & Pick<WeaponDef, 'proj' | 'dmg' | 'type' | 'range' | 'reload'>): WeaponDef => ({
  min: 0, burst: 1, gap: 0.12, speed: 26, splash: 0, tgt: Tgt.Ground, turn: 3, arc: PI, m: [0, 0.5, 0], len: 0.6, sep: 0,
  up: 0.05, spread: 0, chain: 0, burn: 0, volt: false, still: false, cold: 0, emp: 0, ramp: 0, kami: false, sea: false, pull: 0, rust: 0, hook: 0, scrap: 0, skin: '', ...o,
});

export const enum Site { Any, Ore, Vent, Water }

export interface Def {
  id: number;
  key: string;
  name: string;
  role: string;
  desc: string;
  /** Whose it is: number of the race. */
  race: number;
  /** Headquarters: who loses the last one is out. */
  hq: boolean;
  b: boolean;
  tier: number;
  cost: number;
  time: number;
  hp: number;
  arm: Arm;
  pop: number;
  speed: number;
  turn: number;
  r: number;
  nav: Nav;
  alt: number;
  plane: boolean;
  vision: number;
  w: number;
  h: number;
  /** Visual height, used for health bars and target points. */
  tall: number;
  power: number;
  income: number;
  weapons: WeaponDef[];
  builds: string[];
  /** Speed of production compared to the smallest works. */
  pace: number;
  up: string[];
  bp: number;
  shield: { r: number; hp: number; regen: number } | null;
  heal: { r: number; rate: number; n: number } | null;
  site: Site;
  wall: boolean;
  gate: boolean;
  eye: boolean;
  giant: boolean;
  /** Eats wrecks it touches. */
  eats: boolean;
  boom: number;
  /** Superweapon kind. */
  sup: '' | 'morana' | 'slunovrat' | 'krtek' | 'destnik' | 'rojnice' | 'zatmeni' | 'soud';
  charge: number;
  shot: number;
  /** Which menu tab the building sits in. */
  tab: '' | 'eko' | 'vyroba' | 'obrana';
  hidden: boolean;
  /** Machines that one order delivers. The price is for one of them. */
  litter: number;
  /** Makes these by itself: seconds between two, most alive at once. */
  brood: { key: string; every: number; max: number } | null;
  /** Invisible until somebody comes this close, or until it fires. */
  stealth: number;
  /** Uncovers hidden machines at this distance. */
  sniff: number;
  /** Levels the cliffs it drives through. */
  digs: boolean;
  /** Repairs itself by this share of its strength per second when nobody shoots at it. */
  mend: number;
  /** Has a will of its own: cannot be selected and does not count into the army. */
  wild: boolean;
  /** How far this building lets its race build and live: wax of the Swarm, light of the Crystals. */
  reach: number;
  /** Metal per second it bites off the wrecks it walks over. */
  maw: number;
  /** Strength of its own shield of light. */
  shell: number;
  /** Income grows to this multiple over this many seconds. */
  ripen: { to: number; sec: number } | null;
  /** Jumps this far, once in so many seconds. */
  blink: { r: number; cd: number } | null;
  /** What it falls apart into. */
  split: { key: string; n: number } | null;
  /** Share of every hit it sends back while its shield holds. */
  mirror: number;
  /** Fills the shields of friends. */
  juice: { r: number; rate: number; n: number } | null;
  /** Puts wrecks around it back on their feet: how far it reaches, seconds for one round, how many at once. */
  raise: { r: number; every: number; n: number } | null;
  /** Grinds wrecks around it to metal, so much per second. */
  grind: { r: number; rate: number } | null;
  /** Gets up once by itself: after so many seconds, with this share of its strength. */
  again: { after: number; share: number } | null;
  /** Grows with the metal it eats: how much for the full size, and what it adds to strength and damage. */
  bulge: { per: number; hp: number; dmg: number } | null;
  /** Enemies this close shoot at this share of their speed. */
  awe: { r: number; k: number } | null;
  /** Every machine that falls this close sets a soul free; so many at once. */
  soul: { key: string; r: number; max: number } | null;
  /** Shot down, it comes down on those who did it. */
  crash: { dmg: number; r: number } | null;
  /** Share of the damage that shells and blades do to a ghost. */
  mist: number;
  /** Commander of an army: only one, he grows, and he comes back. */
  hero: boolean;
}

const list: Def[] = [];
const BASE: Omit<Def, 'id' | 'key' | 'name' | 'role' | 'desc'> = {
  race: 0, hq: false, b: false, tier: 1, cost: 100, time: 8, hp: 100, arm: Arm.Light, pop: 1, speed: 0, turn: 3, r: 0.5, nav: Nav.Ground, alt: 0,
  plane: false, vision: 8, w: 0, h: 0, tall: 0.7, power: 0, income: 0, weapons: [], builds: [], pace: 1, up: [], bp: 0,
  shield: null, heal: null, site: Site.Any, wall: false, gate: false, eye: false, giant: false, eats: false, boom: 0,
  sup: '', charge: 0, shot: 0, tab: '', hidden: false, litter: 1, brood: null, stealth: 0, sniff: 0, digs: false, mend: 0, wild: false, reach: 0, maw: 0, shell: 0, ripen: null, blink: null, split: null, mirror: 0, juice: null,
  raise: null, grind: null, again: null, bulge: null, awe: null, soul: null, crash: null, mist: 1, hero: false,
};

function unit(key: string, name: string, role: string, desc: string, o: Partial<Def>): void {
  list.push({ ...BASE, ...o, id: list.length, key, name, role, desc });
}
function bld(key: string, name: string, role: string, desc: string, o: Partial<Def>): void {
  const w = o.w ?? 2, h = o.h ?? w;
  list.push({ ...BASE, arm: Arm.Build, b: true, pop: 0, tall: 1.4, vision: 7, r: Math.min(w, h) / 2, ...o, w, h, id: list.length, key, name, role, desc });
}

/* ───────────── Units: builders and support ───────────── */

const ALL_BUILD = [
  'dul', 'parni', 'geo', 'tavirna', 'fuze',
  'dilna', 'letiste', 'lodenice', 'kancelar', 'kolosarna',
  'kulomet', 'delo', 'flak', 'zed', 'brana', 'opravna', 'radar', 'bleskojem', 'balvan', 'kopule', 'ocelzed',
  'destnik', 'morana', 'slunovrat', 'krtek',
];

unit('mravenec', 'Mravenec', 'Stavitel', 'Staví základnu, opravuje a rozebírá vraky na kov. Bez rozkazů si práci v okolí najde sám.', {
  cost: 70, time: 7, hp: 240, speed: 2.7, turn: 5, r: 0.5, vision: 8, bp: 1, tall: 0.8, builds: ALL_BUILD,
});
unit('bagr', 'Bagr', 'Těžký stavitel', 'Staví třikrát rychleji než Mravenec a něco vydrží. Vyplatí se na velké stavby.', {
  tier: 2, cost: 240, time: 14, hp: 900, arm: Arm.Heavy, pop: 2, speed: 2.1, turn: 3, r: 0.8, vision: 8, bp: 3, tall: 1.1, builds: ALL_BUILD,
});
unit('svarec', 'Svářeč', 'Polní opravář', 'Drží se za armádou a sám svařuje poškozené stroje v okolí.', {
  tier: 2, cost: 210, time: 12, hp: 420, pop: 2, speed: 2.3, turn: 4, r: 0.6, vision: 8, tall: 0.9, heal: { r: 5.5, rate: 26, n: 2 },
});
unit('stitonos', 'Štítonoš', 'Mobilní štít', 'Nese energetickou kopuli, která pohltí střely mířící zvenčí. Kdo vjede dovnitř, střílí volně.', {
  tier: 2, cost: 420, time: 18, hp: 560, arm: Arm.Heavy, pop: 3, speed: 1.8, turn: 2.6, r: 0.8, vision: 8, tall: 1.1,
  shield: { r: 4.6, hp: 1000, regen: 26 },
});

/* ───────────── Units: land ───────────── */

unit('cvrcek', 'Cvrček', 'Průzkumník', 'Nejrychlejší na zemi. Zjistí, co soupeř staví, přepadne nechráněné doly a odhalí miny.', {
  cost: 45, time: 4, hp: 135, speed: 4.6, turn: 6, r: 0.42, vision: 12, tall: 0.6, sniff: 6,
  weapons: [W({ proj: Proj.Bullet, dmg: 5, type: Dmg.Bullet, range: 5.6, reload: 0.7, burst: 3, gap: 0.08, tgt: Tgt.Both, turn: 7, m: [-0.1, 0.46, 0], len: 0.4 })],
});
unit('kladivo', 'Kladivo', 'Bojový tank', 'Páteř armády. Slušný pancíř, spolehlivé dělo, dobrý proti tankům i stavbám.', {
  cost: 110, time: 8, hp: 505, arm: Arm.Heavy, speed: 2.35, turn: 2.8, r: 0.62, vision: 8.5, tall: 0.8,
  weapons: [W({ proj: Proj.Shell, dmg: 47, type: Dmg.Shell, range: 7, reload: 1.7, turn: 2.6, m: [-0.08, 0.5, 0], len: 0.95 })],
});
unit('dikobraz', 'Dikobraz', 'Protiletadlový flak', 'Rychlopalné hlavně roztrhají letadla. Proti pozemním cílům střílí jen slabě.', {
  cost: 95, time: 7, hp: 270, speed: 2.8, turn: 3.6, r: 0.58, vision: 10, tall: 0.9,
  weapons: [
    W({ proj: Proj.Flak, dmg: 15, type: Dmg.HE, range: 9.5, reload: 0.5, splash: 1.3, tgt: Tgt.Air, turn: 5, m: [-0.25, 0.62, 0], len: 0.75, sep: 0.16 }),
    W({ proj: Proj.Bullet, dmg: 4, type: Dmg.Bullet, range: 6, reload: 0.5, tgt: Tgt.Ground, turn: 5, m: [-0.25, 0.62, 0], len: 0.75, sep: 0.16 }),
  ],
});
unit('hmozdir', 'Hmoždíř', 'Lehké dělostřelectvo', 'Střílí přes překážky a drtí věže z bezpečné dálky. Zblízka je bezbranný.', {
  cost: 135, time: 10, hp: 200, speed: 2.1, turn: 2.6, r: 0.6, vision: 8, tall: 0.8,
  weapons: [W({ proj: Proj.Arty, dmg: 76, type: Dmg.HE, range: 12.5, min: 3, reload: 3.9, speed: 11, splash: 1.5, turn: 1.6, m: [-0.2, 0.46, 0], len: 0.7, spread: 0.5, still: true })],
});
unit('rejnok', 'Rejnok', 'Raketové vznášedlo', 'Přejede vodu i strusku, takže přijde, odkud ho nikdo nečeká.', {
  cost: 115, time: 8, hp: 340, speed: 3.6, turn: 3.2, r: 0.62, nav: Nav.Hover, vision: 9, tall: 0.7,
  weapons: [W({ proj: Proj.Missile, dmg: 38, type: Dmg.Missile, range: 7.8, reload: 2.7, burst: 2, gap: 0.2, speed: 13, splash: 0.5, turn: 3, m: [-0.1, 0.5, 0], len: 0.35, sep: 0.2 })],
});
unit('blecha', 'Blecha', 'Roj', 'Jedna objednávka, tři stroje. Sama nic neznamená, po stovkách zahltí každou obranu.', {
  cost: 26.7, time: 5, hp: 88, speed: 4.0, turn: 7, r: 0.3, vision: 7, tall: 0.42, litter: 3,
  weapons: [W({ proj: Proj.Bullet, dmg: 4, type: Dmg.Bullet, range: 4.9, reload: 0.45, burst: 2, gap: 0.07, tgt: Tgt.Both, turn: 9, m: [0, 0.3, 0], len: 0.26 })],
});
unit('petarda', 'Petarda', 'Valivá nálož', 'Rozjede se k cíli a vybuchne. Prorazí zeď i věž, ale rychlá palba ji odpálí předčasně.', {
  cost: 85, time: 7, hp: 260, speed: 4.1, turn: 5, r: 0.46, vision: 7.5, tall: 0.6,
  weapons: [W({ proj: Proj.Shell, dmg: 430, type: Dmg.HE, range: 1.05, reload: 1, splash: 2.3, turn: 9, m: [0, 0.3, 0], len: 0, kami: true })],
});

unit('kovadlina', 'Kovadlina', 'Těžký tank', 'Pomalá pevnost se dvěma děly. V první řadě snese palbu za celou četu.', {
  tier: 2, cost: 330, time: 15, hp: 2000, arm: Arm.Heavy, pop: 3, speed: 1.65, turn: 1.8, r: 0.96, vision: 8.5, tall: 1.1,
  weapons: [
    W({ proj: Proj.Shell, dmg: 80, type: Dmg.Shell, range: 7.8, reload: 2.2, burst: 2, gap: 0.18, turn: 1.8, m: [-0.1, 0.7, 0], len: 1.2, sep: 0.17 }),
    W({ proj: Proj.Bullet, dmg: 6, type: Dmg.Bullet, range: 5.5, reload: 0.4, tgt: Tgt.Both, turn: 6, m: [0.32, 0.72, 0.36], len: 0.35 }),
  ],
});
unit('salamandr', 'Salamandr', 'Plamenomet', 'Vypálí roje lehkých strojů i zástavbu. Musí se ale dostat na dosah.', {
  tier: 2, cost: 240, time: 12, hp: 900, arm: Arm.Heavy, pop: 2, speed: 2.7, turn: 2.8, r: 0.74, vision: 8, tall: 0.95,
  weapons: [W({ proj: Proj.Flame, dmg: 6.6, type: Dmg.Flame, range: 3.9, reload: 0.1, splash: 0.9, turn: 3, m: [0.2, 0.55, 0], len: 0.65, burn: 14 })],
});
unit('perlik', 'Perlík', 'Dělostřelectvo', 'Dostřelí přes půl údolí. Potřebuje, aby mu někdo jiný ukazoval cíle.', {
  tier: 2, cost: 370, time: 17, hp: 450, arm: Arm.Heavy, pop: 3, speed: 1.5, turn: 1.8, r: 0.96, vision: 8, tall: 1.1,
  weapons: [W({ proj: Proj.Arty, dmg: 226, type: Dmg.HE, range: 19, min: 5, reload: 5.6, speed: 14, splash: 2.2, turn: 1.0, m: [-0.35, 0.72, 0], len: 1.5, spread: 0.8, still: true })],
});
unit('prubojnik', 'Průbojník', 'Stíhač tanků', 'Elektromagnetické dělo prorazí i kolosa a trefí všechno v přímce. Proti rojům je pomalý.', {
  tier: 2, cost: 360, time: 16, hp: 600, arm: Arm.Heavy, pop: 3, speed: 1.9, turn: 2.0, r: 0.9, vision: 9, tall: 0.8,
  weapons: [W({ proj: Proj.Rail, dmg: 370, type: Dmg.Rail, range: 12.5, reload: 4.6, turn: 1.3, m: [-0.25, 0.55, 0], len: 1.5, tgt: Tgt.Ground, still: true })],
});
unit('ostnac', 'Ostnáč', 'Raketová obrana', 'Rakety s dlouhým dosahem sestřelí těžké letouny dřív, než shodí bomby.', {
  tier: 2, cost: 250, time: 13, hp: 520, pop: 2, speed: 2.3, turn: 2.8, r: 0.72, vision: 12, tall: 1.0,
  weapons: [W({ proj: Proj.Missile, dmg: 95, type: Dmg.Missile, range: 14, reload: 2.4, burst: 2, gap: 0.3, speed: 17, splash: 0.8, tgt: Tgt.Air, turn: 3, m: [-0.25, 0.7, 0], len: 0.4, sep: 0.26 })],
});
unit('rosomak', 'Rosomák', 'Kolový autokanón', 'Rychlé osmikolo. Obejde frontu, sestřelí vrtulník a zmizí dřív, než dojedou tanky.', {
  tier: 2, cost: 225, time: 11, hp: 640, pop: 2, speed: 3.6, turn: 3.2, r: 0.74, vision: 10, tall: 0.95,
  weapons: [W({ proj: Proj.Bullet, dmg: 17, type: Dmg.Shell, range: 8, reload: 0.9, burst: 4, gap: 0.09, tgt: Tgt.Both, turn: 4, m: [-0.2, 0.72, 0], len: 0.85 })],
});
unit('kobra', 'Kobra', 'Laserový tank', 'Drží paprsek na jednom cíli a čím déle, tím víc pálí. Kolosa rozřízne, s rojem si neporadí.', {
  tier: 2, cost: 390, time: 17, hp: 950, arm: Arm.Heavy, pop: 3, speed: 2.1, turn: 2.2, r: 0.88, vision: 9.5, tall: 1.0,
  weapons: [W({ proj: Proj.Beam, dmg: 5.6, type: Dmg.Laser, range: 9, reload: 0.1, ramp: 3.2, tgt: Tgt.Both, turn: 2.8, m: [-0.15, 0.74, 0], len: 0.8 })],
});
unit('namraza', 'Námraza', 'Mrazicí vůz', 'Stříká chladivo. Zmrzlé stroje i věže jedou napůl, z kolosa je pomalý terč.', {
  tier: 2, cost: 260, time: 12, hp: 760, arm: Arm.Heavy, pop: 2, speed: 2.6, turn: 2.8, r: 0.76, vision: 8.5, tall: 1.0,
  weapons: [W({ proj: Proj.Flame, dmg: 2.4, type: Dmg.Laser, range: 5.4, reload: 0.1, turn: 3, m: [0.1, 0.62, 0], len: 0.7, cold: 2.6 })],
});
unit('jezek', 'Ježek', 'Minér', 'Kudy jede, tam klade neviditelné miny. Zaminuj průsmyk a počkej si.', {
  tier: 2, cost: 230, time: 12, hp: 560, pop: 2, speed: 2.5, turn: 3, r: 0.74, vision: 8, tall: 0.9, brood: { key: 'mina', every: 0.9, max: 14 },
});

unit('golem', 'Golem', 'Útočný mech', 'Kráčející stroj s kanony a raketami. Poradí si se vším, i se vzduchem.', {
  tier: 3, cost: 950, time: 30, hp: 5500, arm: Arm.Heavy, pop: 6, speed: 1.8, turn: 2.2, r: 0.98, nav: Nav.Legs, vision: 10, tall: 2.3,
  weapons: [
    W({ proj: Proj.Shell, dmg: 44, type: Dmg.Shell, range: 8.5, reload: 0.62, burst: 2, gap: 0.16, turn: 2.6, m: [0, 1.45, 0], len: 0.95, sep: 0.62, up: -0.1 }),
    W({ proj: Proj.Missile, dmg: 46, type: Dmg.Missile, range: 10, reload: 4, burst: 4, gap: 0.14, speed: 14, splash: 0.8, tgt: Tgt.Both, turn: 2.6, m: [0, 1.45, 0], len: 0.1, sep: 0.45, up: 0.6 }),
  ],
});
unit('pavouk', 'Pavouk', 'Šplhající mech', 'Vyleze i na útes. Blesky skáčou z cíle na cíl a roj promění ve šrot.', {
  tier: 3, cost: 800, time: 26, hp: 2300, arm: Arm.Heavy, pop: 5, speed: 2.6, turn: 3.0, r: 0.95, nav: Nav.Legs, vision: 9, tall: 1.4,
  weapons: [W({ proj: Proj.Arc, dmg: 84, type: Dmg.Arc, range: 6.8, reload: 0.9, chain: 5, tgt: Tgt.Both, turn: 5, m: [0.1, 1.15, 0], len: 0.35 })],
});
unit('hrom', 'Hrom', 'Salvový raketomet', 'Dvanáct raket najednou pokryje celou základnu. Mezi salvami dlouho nabíjí.', {
  tier: 3, cost: 880, time: 28, hp: 900, arm: Arm.Heavy, pop: 5, speed: 1.7, turn: 1.9, r: 1.0, vision: 9, tall: 1.3,
  weapons: [W({ proj: Proj.Arty, dmg: 86, type: Dmg.HE, range: 25, min: 8, reload: 11, burst: 12, gap: 0.12, speed: 15, splash: 1.7, turn: 1.2, m: [-0.35, 0.8, 0], len: 0.7, sep: 0.3, spread: 2.4, still: true })],
});
unit('kudlanka', 'Kudlanka', 'Šermířský mech', 'Přeskočí útes a rozseká dělostřelectvo dřív, než se otočí. Na dálku je bezbranná.', {
  tier: 3, cost: 620, time: 22, hp: 2450, arm: Arm.Heavy, pop: 4, speed: 4.2, turn: 4.5, r: 0.85, nav: Nav.Legs, vision: 9, tall: 1.8,
  weapons: [W({ proj: Proj.Shell, dmg: 150, type: Dmg.Crush, range: 1.3, reload: 0.45, speed: 60, splash: 0.9, turn: 6, arc: 1.2, m: [0.35, 0.95, 0], len: 0.6, sep: 0.35 })],
});
unit('ul', 'Úl', 'Nosič dronů', 'Vypouští malé drony, které si k cíli najdou cestu i přes hřeben. Na zem i do vzduchu.', {
  tier: 3, cost: 820, time: 27, hp: 1150, arm: Arm.Heavy, pop: 5, speed: 1.8, turn: 2.0, r: 0.98, vision: 10, tall: 1.4,
  weapons: [W({ proj: Proj.Missile, dmg: 44, type: Dmg.HE, range: 15, reload: 4.2, burst: 8, gap: 0.12, speed: 8.5, splash: 0.9, tgt: Tgt.Both, turn: 3, m: [-0.35, 0.95, 0], len: 0.1, sep: 0.36, up: 0.35, skin: 'dron' })],
});
unit('buldok', 'Buldok', 'Supertank', 'Dvě obří děla, rakety a pancíř na dva Golemy. V klidu si poškození sám zacelí.', {
  tier: 3, cost: 1250, time: 36, hp: 9000, arm: Arm.Heavy, pop: 8, speed: 1.35, turn: 1.3, r: 1.3, vision: 9.5, tall: 1.5, mend: 0.012,
  weapons: [
    W({ proj: Proj.Shell, dmg: 118, type: Dmg.Shell, range: 8.8, reload: 1.9, burst: 2, gap: 0.14, turn: 1.5, m: [-0.15, 1.0, 0], len: 1.7, sep: 0.26, splash: 0.6 }),
    W({ proj: Proj.Missile, dmg: 42, type: Dmg.Missile, range: 9.5, reload: 3.4, burst: 4, gap: 0.12, speed: 15, splash: 0.7, tgt: Tgt.Both, turn: 1.5, m: [-0.15, 1.0, 0], len: 0.1, sep: 0.78, up: 0.32 }),
  ],
});

/* ───────────── Units: air ───────────── */

unit('vazka', 'Vážka', 'Lehký vrtulník', 'Levná a rychlá. Vidí daleko a dorazí poškozené stroje na ústupu.', {
  cost: 95, time: 7, hp: 205, arm: Arm.Air, speed: 5.2, turn: 5, r: 0.5, nav: Nav.Air, alt: 2.6, vision: 12, tall: 0.6,
  weapons: [W({ proj: Proj.Bullet, dmg: 6.5, type: Dmg.Bullet, range: 5.8, reload: 0.6, burst: 3, gap: 0.08, tgt: Tgt.Both, turn: 4, arc: 1.4, m: [0.25, -0.05, 0], len: 0.35, sep: 0.16 })],
});
unit('sokol', 'Sokol', 'Stíhač', 'Vládce vzduchu. Na pozemní cíle neútočí.', {
  cost: 145, time: 10, hp: 340, arm: Arm.Air, speed: 8.2, turn: 2.9, r: 0.55, nav: Nav.Air, alt: 3.4, plane: true, vision: 11, tall: 0.5,
  weapons: [W({ proj: Proj.Missile, dmg: 58, type: Dmg.Missile, range: 7.5, reload: 1.5, burst: 2, gap: 0.12, speed: 20, tgt: Tgt.Air, turn: 0, arc: 0.7, m: [0, -0.05, 0], len: 0.3, sep: 0.34 })],
});
unit('krkavec', 'Krkavec', 'Bombardér', 'Přeletí nad cílem a vysype bomby. Protiletadlová palba ho rychle srazí.', {
  cost: 230, time: 13, hp: 470, arm: Arm.Air, pop: 2, speed: 6.4, turn: 2.0, r: 0.7, nav: Nav.Air, alt: 3.2, plane: true, vision: 9, tall: 0.6,
  weapons: [W({ proj: Proj.Bomb, dmg: 96, type: Dmg.HE, range: 1.6, reload: 3.2, burst: 4, gap: 0.12, speed: 8, splash: 1.7, turn: 0, arc: PI, m: [0, -0.15, 0], len: 0, sep: 0.1 })],
});
unit('srsen', 'Sršeň', 'Bitevní letoun', 'Visí nad bojištěm a systematicky ničí tanky.', {
  tier: 2, cost: 400, time: 18, hp: 1050, arm: Arm.Air, pop: 3, speed: 3.9, turn: 3, r: 0.85, nav: Nav.Air, alt: 2.8, vision: 10, tall: 0.8,
  weapons: [
    W({ proj: Proj.Missile, dmg: 58, type: Dmg.Missile, range: 7.6, reload: 2.4, burst: 2, gap: 0.2, speed: 14, splash: 0.6, turn: 3, arc: 1.2, m: [0.1, -0.05, 0], len: 0.3, sep: 0.55 }),
    W({ proj: Proj.Bullet, dmg: 9, type: Dmg.Bullet, range: 6.5, reload: 0.25, tgt: Tgt.Both, turn: 5, arc: 1.8, m: [0.5, -0.15, 0], len: 0.35 }),
  ],
});
unit('sup', 'Sup', 'Těžký bombardér', 'Jeden průlet smaže čtvrť. Bez doprovodu stíhačů se nevrátí.', {
  tier: 3, cost: 950, time: 30, hp: 2700, arm: Arm.Air, pop: 6, speed: 4.8, turn: 1.3, r: 1.15, nav: Nav.Air, alt: 3.8, plane: true, vision: 10, tall: 0.8,
  weapons: [
    W({ proj: Proj.Bomb, dmg: 170, type: Dmg.HE, range: 1.8, reload: 5, burst: 10, gap: 0.1, speed: 8, splash: 2.1, turn: 0, arc: PI, m: [0, -0.2, 0], len: 0, sep: 0.25 }),
    W({ proj: Proj.Bullet, dmg: 9, type: Dmg.Bullet, range: 6, reload: 0.3, tgt: Tgt.Air, turn: 6, m: [-0.6, 0.25, 0], len: 0.3, sep: 0.05 }),
  ],
});
unit('lisaj', 'Lišaj', 'Elektromagnetický bombardér', 'Jeho pumy nic nezboří, ale na pár vteřin vypnou věže, štíty i tanky. Ideální začátek útoku.', {
  tier: 2, cost: 320, time: 15, hp: 560, arm: Arm.Air, pop: 2, speed: 6.8, turn: 2.2, r: 0.72, nav: Nav.Air, alt: 3.3, plane: true, vision: 10, tall: 0.5,
  weapons: [W({ proj: Proj.Bomb, dmg: 34, type: Dmg.Arc, range: 1.7, reload: 5, burst: 3, gap: 0.16, speed: 8, splash: 2.4, turn: 0, arc: PI, m: [0, -0.15, 0], len: 0, sep: 0.1, emp: 4.5 })],
});
unit('cmelak', 'Čmelák', 'Létající pevnost', 'Pomalý, tlustý a ježatý hlavněmi. Drží se nad armádou a střílí na všechny strany.', {
  tier: 3, cost: 1080, time: 32, hp: 3950, arm: Arm.Air, pop: 7, speed: 2.9, turn: 1.8, r: 1.25, nav: Nav.Air, alt: 3.2, vision: 11, tall: 1.2,
  weapons: [
    W({ proj: Proj.Arty, dmg: 105, type: Dmg.HE, range: 11, reload: 2.4, burst: 2, gap: 0.2, speed: 15, splash: 1.5, spread: 0.6, turn: 1.8, m: [0.35, -0.42, 0], len: 0.95, sep: 0.13, up: -0.05 }),
    W({ proj: Proj.Bullet, dmg: 12, type: Dmg.Bullet, range: 7.5, reload: 0.14, tgt: Tgt.Both, turn: 5, m: [-0.35, 0.36, -0.52], len: 0.45 }),
    W({ proj: Proj.Bullet, dmg: 12, type: Dmg.Bullet, range: 7.5, reload: 0.14, tgt: Tgt.Both, turn: 5, m: [-0.35, 0.36, 0.52], len: 0.45 }),
  ],
});

/* ───────────── Units: naval ───────────── */

unit('stika', 'Štika', 'Hlídkový člun', 'Hlídá pobřeží, zvládne čluny, vznášedla i lehká letadla.', {
  cost: 105, time: 8, hp: 420, speed: 3.5, turn: 2.6, r: 0.62, nav: Nav.Naval, vision: 10, tall: 0.8,
  weapons: [W({ proj: Proj.Shell, dmg: 20, type: Dmg.Shell, range: 7.5, reload: 0.9, tgt: Tgt.Both, turn: 4, m: [0.25, 0.42, 0], len: 0.5 })],
});
unit('jeseter', 'Jeseter', 'Raketový torpédoborec', 'Rakety na lodě, pobřeží i letadla. Jádro každé flotily.', {
  tier: 2, cost: 390, time: 18, hp: 1700, arm: Arm.Heavy, pop: 3, speed: 2.5, turn: 1.5, r: 0.95, nav: Nav.Naval, vision: 12, tall: 1.3,
  weapons: [
    W({ proj: Proj.Missile, dmg: 70, type: Dmg.Missile, range: 12, reload: 2.6, burst: 2, gap: 0.25, speed: 15, splash: 0.8, tgt: Tgt.Both, turn: 2.5, m: [-0.35, 0.75, 0], len: 0.3, sep: 0.2 }),
    W({ proj: Proj.Shell, dmg: 30, type: Dmg.Shell, range: 8.5, reload: 1.1, turn: 3, m: [0.75, 0.5, 0], len: 0.55 }),
  ],
});
unit('sumec', 'Sumec', 'Bitevní loď', 'Plovoucí dělostřelectvo. Z moře rozstřílí základnu hluboko ve vnitrozemí.', {
  tier: 3, cost: 1250, time: 36, hp: 6000, arm: Arm.Heavy, pop: 8, speed: 1.7, turn: 0.8, r: 1.35, nav: Nav.Naval, vision: 12, tall: 1.8,
  weapons: [
    W({ proj: Proj.Arty, dmg: 150, type: Dmg.HE, range: 21, min: 3, reload: 4.2, burst: 3, gap: 0.14, speed: 17, splash: 1.9, turn: 0.9, m: [1.05, 0.68, 0], len: 1.05, sep: 0.2, spread: 0.9 }),
    W({ proj: Proj.Arty, dmg: 150, type: Dmg.HE, range: 21, min: 3, reload: 4.2, burst: 3, gap: 0.14, speed: 17, splash: 1.9, turn: 0.9, m: [-1.05, 0.68, 0], len: 1.05, sep: 0.2, spread: 0.9 }),
    W({ proj: Proj.Flak, dmg: 15, type: Dmg.HE, range: 9.5, reload: 0.4, splash: 1.2, tgt: Tgt.Air, turn: 5, m: [0, 1.05, 0.35], len: 0.4, sep: 0.06 }),
  ],
});
unit('uhor', 'Úhoř', 'Ponorka', 'Pod hladinou ho nikdo nevidí, dokud nevystřelí nebo nepřijede moc blízko. Torpéda trhají lodě i přístavy.', {
  tier: 2, cost: 340, time: 16, hp: 850, arm: Arm.Heavy, pop: 3, speed: 2.7, turn: 1.8, r: 0.85, nav: Nav.Naval, vision: 8.5, tall: 0.5, stealth: 4,
  weapons: [W({ proj: Proj.Shell, dmg: 230, type: Dmg.Shell, range: 9, reload: 4.2, burst: 2, gap: 0.5, speed: 6.5, splash: 0.9, turn: 1.4, arc: 0.9, m: [0.6, 0.02, 0], len: 0.35, sep: 0.14, sea: true, skin: 'torpedo' })],
});

/* ───────────── With a will of their own ───────────── */

unit('mina', 'Mina', 'Past', 'Leží, dokud na ni někdo nenajede.', {
  cost: 14, time: 1, hp: 45, pop: 0, speed: 0, r: 0.24, vision: 2, tall: 0.14, stealth: 1.4, hidden: true, wild: true,
  weapons: [W({ proj: Proj.Shell, dmg: 290, type: Dmg.HE, range: 0.8, reload: 1, splash: 1.7, turn: 9, m: [0, 0.1, 0], len: 0, kami: true })],
});
unit('moucha', 'Moucha', 'Dron', 'Drží se své mateřské lodi a bodá všechno v okolí.', {
  cost: 14, time: 1, hp: 120, arm: Arm.Air, pop: 0, speed: 6.8, turn: 6, r: 0.3, nav: Nav.Air, alt: 3, vision: 8, tall: 0.25, hidden: true, wild: true,
  weapons: [W({ proj: Proj.Bullet, dmg: 11, type: Dmg.Shell, range: 4.6, reload: 0.55, burst: 2, gap: 0.08, tgt: Tgt.Both, turn: 6, arc: 1.4, m: [0.05, -0.04, 0], len: 0.2, sep: 0.08 })],
});

unit('meteorit', 'Meteorit', 'Zbytek z oblohy', 'Kus kovu, který spadl z nebe. Stavitelé ho rozeberou.', { cost: 100, time: 1, hp: 100, pop: 0, r: 0.8, tall: 0.7, hidden: true, wild: true });

/* ───────────── Giants ───────────── */

unit('svarog', 'Svarog', 'Pojízdná výheň', 'Obří pec na pásech. Plive roztavený kov, polyká vraky a jimi se sama opravuje.', {
  tier: 4, cost: 5200, time: 110, hp: 28000, arm: Arm.Giant, pop: 20, speed: 1.05, turn: 0.6, r: 2.3, vision: 13, tall: 4.2, giant: true, eats: true, boom: 5,
  weapons: [
    W({ proj: Proj.Slag, dmg: 620, type: Dmg.Flame, range: 14, min: 2, reload: 3.4, speed: 13, splash: 2.6, turn: 0.8, m: [-0.2, 3.1, 0], len: 2.3, burn: 60 }),
    W({ proj: Proj.Shell, dmg: 62, type: Dmg.Shell, range: 10, reload: 1.0, burst: 2, gap: 0.12, turn: 1.8, m: [1.35, 1.75, -1.25], len: 1.0, sep: 0.13 }),
    W({ proj: Proj.Shell, dmg: 62, type: Dmg.Shell, range: 10, reload: 1.0, burst: 2, gap: 0.12, turn: 1.8, m: [1.35, 1.75, 1.25], len: 1.0, sep: 0.13 }),
    W({ proj: Proj.Flak, dmg: 20, type: Dmg.HE, range: 10.5, reload: 0.4, splash: 1.4, tgt: Tgt.Air, turn: 5, m: [-1.7, 2.35, -0.95], len: 0.7, sep: 0.1 }),
    W({ proj: Proj.Flak, dmg: 20, type: Dmg.HE, range: 10.5, reload: 0.4, splash: 1.4, tgt: Tgt.Air, turn: 5, m: [-1.7, 2.35, 0.95], len: 0.7, sep: 0.1 }),
  ],
});
unit('triglav', 'Triglav', 'Trojhlavý kolos', 'Tři hlavy, tři paprsky. Přejíždí jimi přes bojiště a nechává za sebou roztavenou stopu.', {
  tier: 4, cost: 6200, time: 125, hp: 22000, arm: Arm.Giant, pop: 20, speed: 1.55, turn: 0.9, r: 2.1, nav: Nav.Legs, vision: 14, tall: 5.6, giant: true, boom: 5,
  weapons: [
    W({ proj: Proj.Beam, dmg: 38, type: Dmg.Laser, range: 13, reload: 3.0, burst: 24, gap: 0.05, splash: 0.9, tgt: Tgt.Both, turn: 1.3, m: [1.0, 4.3, 0], len: 0.95, burn: 25 }),
    W({ proj: Proj.Beam, dmg: 38, type: Dmg.Laser, range: 13, reload: 3.0, burst: 24, gap: 0.05, splash: 0.9, tgt: Tgt.Both, turn: 1.3, m: [0.55, 4.3, -1.15], len: 0.95, burn: 25 }),
    W({ proj: Proj.Beam, dmg: 38, type: Dmg.Laser, range: 13, reload: 3.0, burst: 24, gap: 0.05, splash: 0.9, tgt: Tgt.Both, turn: 1.3, m: [0.55, 4.3, 1.15], len: 0.95, burn: 25 }),
  ],
});
unit('perun', 'Perun', 'Bouřková vzducholoď', 'Přináší vlastní bouřku. Blesky bijí do všeho pod ním, proto ho zastaví jen silná protiletadlová obrana.', {
  tier: 4, cost: 5800, time: 120, hp: 15000, arm: Arm.Air, pop: 20, speed: 1.75, turn: 0.7, r: 2.4, nav: Nav.Air, alt: 4.6, vision: 14, tall: 2.2, giant: true, boom: 4,
  weapons: [
    W({ proj: Proj.Arc, dmg: 230, type: Dmg.Arc, range: 8.5, reload: 0.8, chain: 5, tgt: Tgt.Both, turn: 8, m: [0.9, -0.8, 0], len: 0.2 }),
    W({ proj: Proj.Arc, dmg: 230, type: Dmg.Arc, range: 8.5, reload: 0.8, chain: 5, tgt: Tgt.Both, turn: 8, m: [-0.9, -0.8, 0], len: 0.2 }),
    W({ proj: Proj.Flak, dmg: 20, type: Dmg.HE, range: 10, reload: 0.35, splash: 1.4, tgt: Tgt.Air, turn: 5, m: [0, 0.9, 0], len: 0.5, sep: 0.1 }),
  ],
});
unit('radegast', 'Radegast', 'Obří houfnice', 'Dostřelí přes celou mapu a každý granát udělá kráter. Zblízka se neubrání.', {
  tier: 4, cost: 5600, time: 115, hp: 11000, arm: Arm.Giant, pop: 18, speed: 0.95, turn: 0.5, r: 2.2, vision: 12, tall: 3.2, giant: true, boom: 5,
  weapons: [
    W({ proj: Proj.Arty, dmg: 1500, type: Dmg.HE, range: 46, min: 12, reload: 9.5, speed: 20, splash: 4.4, turn: 0.4, m: [-0.6, 2.0, 0], len: 4.0, spread: 1.6, still: true, burn: 30 }),
    W({ proj: Proj.Flak, dmg: 18, type: Dmg.HE, range: 9.5, reload: 0.4, splash: 1.3, tgt: Tgt.Air, turn: 5, m: [-2.0, 1.75, 0], len: 0.6, sep: 0.1 }),
  ],
});
unit('vodnik', 'Vodník', 'Obojživelný kolos', 'Krabí stroj, který vyleze z vody rovnou do základny. Klepeta drtí zdi i tanky.', {
  tier: 4, cost: 5900, time: 120, hp: 28000, arm: Arm.Giant, pop: 20, speed: 1.4, turn: 0.9, r: 2.3, nav: Nav.Hover, vision: 13, tall: 3.0, giant: true, boom: 5,
  weapons: [
    W({ proj: Proj.Shell, dmg: 400, type: Dmg.Crush, range: 3.6, reload: 0.9, speed: 60, splash: 1.4, turn: 2, arc: 1.3, m: [1.3, 1.1, 0], len: 1.2, sep: 0.9 }),
    W({ proj: Proj.Shell, dmg: 105, type: Dmg.Shell, range: 11, reload: 1.3, burst: 3, gap: 0.12, turn: 1.6, m: [-0.3, 2.2, 0], len: 1.5, sep: 0.26 }),
    W({ proj: Proj.Missile, dmg: 62, type: Dmg.Missile, range: 12, reload: 3.2, burst: 6, gap: 0.12, speed: 15, splash: 1.0, tgt: Tgt.Both, turn: 2.5, m: [-1.3, 2.0, 0], len: 0.2, sep: 0.5 }),
  ],
});
unit('jaga', 'Baba Jaga', 'Chodící dílna', 'Továrna na kuřích nohách. Cestou chrlí Blechy, opravuje okolí a z komína střílí ohnivé kule.', {
  tier: 4, cost: 5500, time: 115, hp: 23000, arm: Arm.Giant, pop: 20, speed: 1.4, turn: 0.9, r: 2.1, nav: Nav.Legs, vision: 13, tall: 5.4, giant: true, boom: 5,
  brood: { key: 'blecha', every: 1.7, max: 24 }, heal: { r: 7, rate: 60, n: 4 },
  weapons: [
    W({ proj: Proj.Slag, dmg: 260, type: Dmg.HE, range: 17, min: 2, reload: 3.8, burst: 3, gap: 0.3, speed: 14, splash: 2.0, spread: 1.4, turn: 1.0, m: [-0.75, 5.1, 0.6], len: 0.35, burn: 24 }),
    W({ proj: Proj.Bullet, dmg: 15, type: Dmg.Bullet, range: 9.5, reload: 0.12, tgt: Tgt.Both, turn: 5, m: [1.35, 3.35, -0.85], len: 0.6 }),
    W({ proj: Proj.Bullet, dmg: 15, type: Dmg.Bullet, range: 9.5, reload: 0.12, tgt: Tgt.Both, turn: 5, m: [1.35, 3.35, 0.85], len: 0.6 }),
  ],
});
unit('veles', 'Veles', 'Vrtný kolos', 'Projede skálou a nechá za sebou průjezd pro celou armádu. Vrták žere zdi, věže i jiné kolosy.', {
  tier: 4, cost: 5700, time: 118, hp: 31000, arm: Arm.Giant, pop: 20, speed: 1.25, turn: 0.8, r: 2.3, nav: Nav.Drill, vision: 12, tall: 3.0, giant: true, digs: true, boom: 5,
  weapons: [
    W({ proj: Proj.Shell, dmg: 460, type: Dmg.Shell, range: 2.3, reload: 0.45, speed: 60, splash: 1.8, turn: 3, arc: 0.8, m: [1.9, 1.15, 0], len: 1.3 }),
    W({ proj: Proj.Flame, dmg: 27, type: Dmg.Flame, range: 6.4, reload: 0.1, turn: 2.4, m: [-0.35, 2.75, 0], len: 1.0, burn: 40 }),
    W({ proj: Proj.Flak, dmg: 20, type: Dmg.HE, range: 10, reload: 0.4, splash: 1.4, tgt: Tgt.Air, turn: 5, m: [-1.75, 2.35, 0], len: 0.6, sep: 0.1 }),
  ],
});
unit('stribog', 'Stribog', 'Vznášející se letiště', 'Obří vznášedlo s vlastní letkou dronů. Přejede moře i pevninu a nikdy nepřijde samo.', {
  tier: 4, cost: 6000, time: 122, hp: 19000, arm: Arm.Giant, pop: 20, speed: 1.55, turn: 0.7, r: 2.4, nav: Nav.Hover, vision: 15, tall: 3.2, giant: true, boom: 5,
  brood: { key: 'moucha', every: 1.3, max: 22 },
  weapons: [
    W({ proj: Proj.Missile, dmg: 80, type: Dmg.Missile, range: 14, reload: 3.4, burst: 6, gap: 0.14, speed: 15, splash: 1.0, tgt: Tgt.Both, turn: 2.2, m: [1.55, 1.35, -1.0], len: 0.2, sep: 0.3, up: 0.2 }),
    W({ proj: Proj.Flak, dmg: 22, type: Dmg.HE, range: 11, reload: 0.35, splash: 1.5, tgt: Tgt.Air, turn: 5, m: [-1.7, 1.35, -1.15], len: 0.6, sep: 0.1 }),
    W({ proj: Proj.Shell, dmg: 90, type: Dmg.Shell, range: 11, reload: 1.3, burst: 2, gap: 0.14, turn: 1.8, m: [1.75, 1.35, 1.05], len: 1.1, sep: 0.14 }),
  ],
});

/* ───────────── Buildings: economy ───────────── */

bld('velitelstvi', 'Velitelství', 'Srdce základny', 'Vyrábí stavitele, dává základní příjem a trochu elektřiny. Bez staveb hra končí.', {
  hq: true, w: 4, cost: 2500, time: 80, hp: 7000, tall: 3.2, vision: 12, eye: true, power: 30, income: 7, builds: ['mravenec'], boom: 3, tab: 'eko', hidden: true,
  weapons: [W({ proj: Proj.Shell, dmg: 150, type: Dmg.Shell, range: 11, reload: 0.75, splash: 1.1, tgt: Tgt.Both, turn: 3, m: [0, 2.75, 0], len: 0.8 })],
});
bld('dul', 'Důl', 'Příjem kovu', 'Stojí jen na rudné žíle. Základ celé ekonomiky. S vyšším stupněm základny těží víc.', {
  w: 2, cost: 200, time: 12, hp: 900, tall: 1.6, income: 3, site: Site.Ore, tab: 'eko',
});
bld('dul2', 'Hlubinný důl', 'Příjem kovu', 'O polovinu větší těžba. Doly se na něj přestaví samy na třetím stupni základny.', {
  tier: 2, w: 2, cost: 280, time: 12, hp: 1500, tall: 2.0, income: 4.5, site: Site.Ore, tab: 'eko', hidden: true,
});
bld('dul3', 'Velkodůl', 'Příjem kovu', 'Nejvyšší výnos z jedné žíly. Taky první cíl každého nájezdu.', {
  tier: 3, w: 2, cost: 360, time: 16, hp: 2400, tall: 2.6, income: 7.5, site: Site.Ore, tab: 'eko', hidden: true,
});
bld('parni', 'Parní elektrárna', 'Elektřina', 'Levný proud pro začátek. Když elektřina dojde, výroba i věže zpomalí.', {
  w: 2, cost: 120, time: 9, hp: 600, tall: 2.0, power: 30, boom: 1.5, tab: 'eko',
});
bld('geo', 'Geotermální elektrárna', 'Elektřina', 'Stojí na horkém průduchu a dá čtyřikrát víc proudu než pára.', {
  w: 3, cost: 380, time: 18, hp: 1300, tall: 2.2, power: 130, site: Site.Vent, boom: 2, tab: 'eko',
});
bld('fuze', 'Fúzní reaktor', 'Elektřina', 'Uživí celou zbrojovku i superzbraně. Když padne, vezme s sebou okolí.', {
  tier: 3, w: 4, cost: 1700, time: 45, hp: 2600, tall: 3.0, power: 420, boom: 6.5, tab: 'eko',
});
bld('tavirna', 'Tavírna', 'Kov z elektřiny', 'Taví hlušinu na kov. Nepotřebuje žílu, jen hodně proudu.', {
  tier: 2, w: 3, cost: 620, time: 24, hp: 1400, tall: 2.6, income: 8, power: -55, boom: 2, tab: 'eko',
});

/* ───────────── Buildings: production ───────────── */

/** What a works can make at all. What it may make is decided by the tree of development. */
const LAND = [
  'mravenec', 'cvrcek', 'blecha', 'kladivo', 'dikobraz', 'hmozdir', 'petarda', 'rejnok',
  'kovadlina', 'rosomak', 'salamandr', 'kobra', 'namraza', 'perlik', 'prubojnik', 'ostnac', 'jezek', 'svarec', 'stitonos', 'bagr',
  'golem', 'kudlanka', 'pavouk', 'buldok', 'hrom', 'ul',
];
const SKY = ['vazka', 'sokol', 'krkavec', 'srsen', 'lisaj', 'cmelak', 'sup'], SEA = ['stika', 'rejnok', 'uhor', 'jeseter', 'sumec'];
bld('dilna', 'Dílna', 'Pozemní stroje', 'Vyrábí všechno, co jezdí po zemi. S vyšším stupněm základny se sama přestaví na Strojírnu.', {
  w: 4, cost: 320, time: 16, hp: 2000, tall: 2.0, power: -8, builds: LAND, tab: 'vyroba',
});
bld('strojirna', 'Strojírna', 'Pozemní stroje', 'Větší dílna s pevnějšími zdmi. Vyrábí o desetinu rychleji.', {
  tier: 2, w: 4, cost: 500, time: 18, hp: 3200, tall: 2.6, power: -12, builds: LAND, pace: 1.1, tab: 'vyroba', hidden: true,
});
bld('zbrojovka', 'Zbrojovka', 'Pozemní stroje', 'Největší továrna na stroje. Vyrábí o třetinu rychleji než Dílna.', {
  tier: 3, w: 4, cost: 480, time: 22, hp: 4800, tall: 3.0, power: -20, builds: LAND, pace: 1.35, tab: 'vyroba', hidden: true,
});
bld('letiste', 'Letiště', 'Letadla', 'Vrtulníky, stíhače a bombardéry.', {
  w: 4, cost: 400, time: 20, hp: 1700, tall: 1.6, power: -12, builds: SKY, tab: 'vyroba',
});
bld('letecka', 'Letecká základna', 'Letadla', 'Rozšířené letiště s kryty. Vyrábí o pětinu rychleji.', {
  tier: 2, w: 4, cost: 750, time: 20, hp: 2800, tall: 2.2, power: -18, builds: SKY, pace: 1.2, tab: 'vyroba', hidden: true,
});
bld('lodenice', 'Loděnice', 'Lodě', 'Staví se na vodě u břehu.', {
  w: 4, cost: 380, time: 18, hp: 1900, tall: 1.8, power: -10, builds: SEA, site: Site.Water, tab: 'vyroba',
});
bld('pristav', 'Válečný přístav', 'Lodě', 'Velké doky. Vyrábí o pětinu rychleji.', {
  tier: 2, w: 4, cost: 750, time: 20, hp: 3200, tall: 2.6, power: -16, builds: SEA, pace: 1.2, site: Site.Water, tab: 'vyroba', hidden: true,
});
bld('kancelar', 'Konstrukční kancelář', 'Rychlejší vývoj', 'Zrychlí vývoj o polovinu. Stačí jedna, další už nepomůže.', {
  tier: 2, w: 3, cost: 750, time: 30, hp: 1500, tall: 2.4, power: -25, tab: 'vyroba',
});
bld('kolosarna', 'Kolosárna', 'Kolosy', 'Hala, ze které vyjíždějí stroje větší než domy.', {
  tier: 4, w: 6, cost: 1500, time: 50, hp: 7500, tall: 5.2, power: -60, builds: ['svarog', 'triglav', 'jaga', 'veles', 'perun', 'stribog', 'radegast', 'vodnik'], boom: 4, tab: 'vyroba',
});

/* ───────────── Buildings: defence ───────────── */

bld('kulomet', 'Kulometné hnízdo', 'Proti lehkým strojům', 'Levné a rychlé. Později z něj uděláš rotační kanón, nebo plamennou věž.', {
  w: 1, cost: 75, time: 6, hp: 620, tall: 1.1, vision: 9, up: ['rotak', 'plamen'], tab: 'obrana',
  weapons: [W({ proj: Proj.Bullet, dmg: 8, type: Dmg.Bullet, range: 7.8, reload: 0.2, tgt: Tgt.Both, turn: 6, m: [0, 0.82, 0], len: 0.6, sep: 0.08 })],
});
bld('rotak', 'Rotační kanón', 'Proti rojům a vrtulníkům', 'Stěna olova. Těžký pancíř ale jen škrábe.', {
  tier: 2, w: 1, cost: 210, time: 11, hp: 1300, tall: 1.4, vision: 10, tab: 'obrana', hidden: true,
  weapons: [W({ proj: Proj.Bullet, dmg: 15, type: Dmg.Bullet, range: 9, reload: 0.1, tgt: Tgt.Both, turn: 6, m: [0, 0.98, 0], len: 0.75, sep: 0.05 })],
});
bld('plamen', 'Plamenná věž', 'Proti náporu zblízka', 'Kdo se dostane ke zdi, shoří. Dosah má krátký.', {
  tier: 2, w: 1, cost: 200, time: 10, hp: 2400, tall: 1.3, vision: 8, tab: 'obrana', hidden: true,
  weapons: [W({ proj: Proj.Flame, dmg: 19, type: Dmg.Flame, range: 5.3, reload: 0.1, splash: 1.0, turn: 4, m: [0, 0.95, 0], len: 0.65, burn: 18 })],
});
bld('delo', 'Dělová věž', 'Proti tankům', 'Základ obrany. Dá se přestavět na dvojité dělo, nebo průraznou věž.', {
  w: 2, cost: 170, time: 10, hp: 1300, tall: 1.4, vision: 10, up: ['dvojdelo', 'prurazna'], tab: 'obrana',
  weapons: [W({ proj: Proj.Shell, dmg: 78, type: Dmg.Shell, range: 9.5, reload: 1.5, turn: 2.6, m: [0, 0.95, 0], len: 1.25 })],
});
bld('dvojdelo', 'Dvojité dělo', 'Proti tankům', 'Dvě těžké hlavně a silný plášť. Zastaví i vlnu Kovadlin.', {
  tier: 2, w: 2, cost: 430, time: 18, hp: 3000, tall: 1.6, vision: 10.5, tab: 'obrana', hidden: true,
  weapons: [W({ proj: Proj.Shell, dmg: 120, type: Dmg.Shell, range: 10.5, reload: 1.6, burst: 2, gap: 0.2, turn: 2.2, m: [0, 1.1, 0], len: 1.4, sep: 0.2, splash: 0.6 })],
});
bld('prurazna', 'Průrazná věž', 'Proti kolosům', 'Elektromagnetické dělo s velkým dosahem. Bere proud.', {
  tier: 2, w: 2, cost: 640, time: 22, hp: 1900, tall: 1.8, vision: 12, power: -25, tab: 'obrana', hidden: true,
  weapons: [W({ proj: Proj.Rail, dmg: 600, type: Dmg.Rail, range: 15.5, reload: 4.2, turn: 1.6, m: [0, 1.2, 0], len: 1.7, volt: true })],
});
bld('flak', 'Protiletadlová věž', 'Proti letadlům', 'Tříštivé granáty zraňují celé formace. Na zem nestřílí.', {
  w: 2, cost: 140, time: 9, hp: 900, tall: 1.4, vision: 12, up: ['raketova'], tab: 'obrana',
  weapons: [W({ proj: Proj.Flak, dmg: 28, type: Dmg.HE, range: 11.5, reload: 0.45, splash: 1.5, tgt: Tgt.Air, turn: 5, m: [0, 0.95, 0], len: 1.0, sep: 0.2 })],
});
bld('raketova', 'Raketová baterie', 'Proti letadlům', 'Sestřelí bombardéry daleko před základnou.', {
  tier: 2, w: 2, cost: 380, time: 16, hp: 1500, tall: 1.8, vision: 16, tab: 'obrana', hidden: true,
  weapons: [W({ proj: Proj.Missile, dmg: 130, type: Dmg.Missile, range: 17, reload: 1.9, burst: 2, gap: 0.25, speed: 20, splash: 1.0, tgt: Tgt.Air, turn: 3, m: [0, 1.05, 0], len: 0.5, sep: 0.35 })],
});
bld('zed', 'Zeď', 'Překážka', 'Zdrží nápor pod palbou věží. Táhni prstem a postavíš celou řadu.', {
  w: 1, cost: 14, time: 1.2, hp: 900, tall: 0.9, vision: 2, wall: true, up: ['ocelzed'], tab: 'obrana',
});
bld('ocelzed', 'Ocelová zeď', 'Překážka', 'Třikrát odolnější než obyčejná zeď.', {
  tier: 2, w: 1, cost: 42, time: 2.4, hp: 2800, tall: 1.1, vision: 2, wall: true, tab: 'obrana',
});
bld('brana', 'Brána', 'Průchod ve zdi', 'Vlastní a spojenecké stroje projedou, nepřítel ne. Pro tanky postav dvě vedle sebe.', {
  w: 1, cost: 40, time: 2.5, hp: 1200, tall: 0.9, vision: 2, wall: true, gate: true, tab: 'obrana',
});
bld('opravna', 'Opravna', 'Opravy v okolí', 'Ramena samočinně svařují stroje, věže i zdi v dosahu.', {
  w: 2, cost: 260, time: 14, hp: 1000, tall: 1.8, power: -12, heal: { r: 7.5, rate: 42, n: 3 }, tab: 'obrana',
});
bld('radar', 'Radar', 'Průzkum', 'Vidí přes útesy do velké dálky. Dělostřelectvu ukazuje cíle, odhalí miny i ponorky.', {
  w: 2, cost: 190, time: 11, hp: 600, tall: 2.6, vision: 24, eye: true, power: -10, sniff: 14, tab: 'obrana',
});
bld('bleskojem', 'Bleskojem', 'Proti hustým rojům', 'Výboj přeskakuje mezi pěti cíli. Když dochází proud, slábne.', {
  tier: 2, w: 2, cost: 460, time: 18, hp: 1500, tall: 2.6, vision: 9, power: -30, tab: 'obrana',
  weapons: [W({ proj: Proj.Arc, dmg: 175, type: Dmg.Arc, range: 8.5, reload: 0.95, chain: 5, tgt: Tgt.Both, turn: 20, m: [0, 2.35, 0], len: 0.1, volt: true })],
});
bld('balvan', 'Dělostřelecká baterie', 'Dálková palba', 'Pokryje celé předpolí. K cílům mimo dohled potřebuje radar nebo průzkum.', {
  tier: 2, w: 3, cost: 900, time: 30, hp: 2200, tall: 1.8, vision: 11, tab: 'obrana',
  weapons: [W({ proj: Proj.Arty, dmg: 230, type: Dmg.HE, range: 26, min: 6, reload: 5.2, burst: 2, gap: 0.3, speed: 17, splash: 2.4, turn: 0.9, m: [0, 1.15, 0], len: 2.0, sep: 0.35, spread: 1.0 })],
});
bld('kopule', 'Štítová kopule', 'Kryje základnu', 'Pohltí střely, rakety i část superzbraní. Bez proudu zhasne.', {
  tier: 2, w: 3, cost: 820, time: 28, hp: 1500, tall: 2.4, power: -50, shield: { r: 8.5, hp: 4200, regen: 70 }, tab: 'obrana',
});

/* ───────────── Buildings: superweapons ───────────── */

bld('destnik', 'Deštník', 'Protiraketová obrana', 'Sestřelí přilétající Moranu. Jedna střela na jednu raketu.', {
  tier: 3, w: 2, cost: 950, time: 32, hp: 1500, tall: 2.0, power: -30, vision: 9, sup: 'destnik', charge: 60, shot: 0, tab: 'vyroba',
});
bld('morana', 'Morana', 'Raketové silo', 'Raketa, po které zbude kráter plný žhavé strusky. Nabíjí čtyři minuty.', {
  tier: 4, w: 4, cost: 3200, time: 75, hp: 4200, tall: 2.2, power: -100, boom: 4, sup: 'morana', charge: 240, shot: 1500, tab: 'vyroba',
});
bld('slunovrat', 'Slunovrat', 'Orbitální zrcadlo', 'Dvanáct vteřin vedeš prstem paprsek z oběžné dráhy a taviš všechno, čeho se dotkne.', {
  tier: 4, w: 4, cost: 3400, time: 80, hp: 3600, tall: 4.2, power: -140, boom: 4, sup: 'slunovrat', charge: 210, shot: 1200, tab: 'vyroba',
});
bld('krtek', 'Krtek', 'Seismická zbraň', 'Otřes pod zemí srovná útesy, zboří stavby a otevře cestu tam, kde žádná nebyla.', {
  tier: 4, w: 4, cost: 2400, time: 60, hp: 3600, tall: 3.4, power: -80, boom: 3, sup: 'krtek', charge: 150, shot: 800, tab: 'vyroba',
});

/* ───────────── Other races ───────────── */

roj(unit, bld, W);
krystaly(unit, bld, W);
rez(unit, bld, W);
herodefs(unit, W);

/*
 * Pace of the big battles. Mines give far more and factories work far faster than a classic strategy would allow,
 * so armies grow into hundreds; what decides the late game costs more, so that the masses come first.
 */
const INCOME = 2, r5 = (v: number): number => Math.max(5, Math.round(v / 5) * 5);
for (const d of list) {
  if (d.b) {
    d.income *= INCOME;
    const gun = d.weapons.length > 0 && !d.hq;
    d.time *= d.wall ? 0.7 : d.sup ? 1.1 : 0.62;
    // Defences have to stand up to many more guns.
    if (gun || d.wall) { d.hp = Math.round(d.hp * (d.wall ? 1.5 : 1.7)); d.shell = Math.round(d.shell * 1.7); }
    if (gun) for (const w of d.weapons) w.dmg *= 1.3;
    if (d.income === 0 && d.power <= 0 && !gun && !d.wall) d.cost = r5(d.cost * (d.sup ? 1.9 : d.tier >= 3 ? 1.6 : 1.2));
    if (d.hq) { d.hp = Math.round(d.hp * 3.4); d.shell = Math.round(d.shell * 3.4); }
  } else {
    d.time *= d.tier === 1 ? 0.45 : d.tier === 2 ? 0.52 : d.tier === 3 ? 0.6 : 1.1;
    d.cost = d.tier === 1 ? r5(d.cost * 0.85) : d.tier === 3 ? r5(d.cost * 1.15) : d.tier === 4 ? r5(d.cost * 2.1) : d.cost;
  }
}

export const DEFS: readonly Def[] = list;
export const KEY: Readonly<Record<string, Def>> = Object.fromEntries(list.map(d => [d.key, d]));

/** A rough strength value used by the AI, veterancy and command points. */
export const worth = (d: Def): number => d.cost;
