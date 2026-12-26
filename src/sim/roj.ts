// The Swarm: living machines of horn and wax. No electricity, buildings that grow by themselves, everything hatches in litters and eats wrecks.
import { Arm, Dmg, Nav, Proj, Site, Tgt } from './defs.js';
import type { Def, WeaponDef } from './defs.js';

type Add = (key: string, name: string, role: string, desc: string, o: Partial<Def>) => void;
type Arms = (o: Partial<WeaponDef> & Pick<WeaponDef, 'proj' | 'dmg' | 'type' | 'range' | 'reload'>) => WeaponDef;

export function roj(unit: Add, bld: Add, W: Arms): void {
  const u: Add = (k, n, r, d, o) => unit(k, n, r, d, { race: 1, ...o });
  const b: Add = (k, n, r, d, o) => bld(k, n, r, d, { race: 1, mend: 0.0035, ...o });
  /** Jaws and claws: no shot at all, only a short reach. */
  const bite = (dmg: number, reload: number, range: number, o: Partial<WeaponDef> = {}): WeaponDef => W({ proj: Proj.Bullet, dmg, type: Dmg.Bite, range, reload, turn: 7, arc: 1.3, m: [0.25, 0.35, 0], len: 0.2, skin: 'kus', ...o });
  /** A gob of acid that follows its target. */
  const spit = (dmg: number, reload: number, range: number, o: Partial<WeaponDef> = {}): WeaponDef => W({ proj: Proj.Shell, dmg, type: Dmg.Acid, range, reload, speed: 17, turn: 4, m: [0.2, 0.45, 0], len: 0.4, skin: 'jed', ...o });
  /** Horny spikes, the bullets of the Swarm. */
  const spike = (dmg: number, reload: number, range: number, o: Partial<WeaponDef> = {}): WeaponDef => W({ proj: Proj.Bullet, dmg, type: Dmg.Bullet, range, reload, tgt: Tgt.Both, turn: 6, m: [0, 0.5, 0], len: 0.35, skin: 'bodec', ...o });

  const ALL = ['sosak', 'voskovka', 'lihen', 'kridelna', 'komnata', 'kolebka', 'zihadlo', 'plivnik', 'bodlak', 'trni', 'sirna', 'pavucinec', 'rojnice'];

  /* ───────────── From the start ───────────── */

  u('delnice', 'Dělnice', 'Zasévá stavby', 'Stavbu jen zasadí a jde dál, vyroste sama. Vraky rozebírá na kov a poškozené druhy léčí.', {
    cost: 62, time: 7, hp: 215, speed: 3.0, turn: 6, r: 0.46, vision: 8, bp: 1, tall: 0.75, builds: ALL,
  });
  u('saranc', 'Saranče', 'Průzkum a nájezdy', 'Nejrychlejší z celého Roje. Přeskáče i útesy, přepadne doly a odhalí miny.', {
    cost: 37, time: 6, hp: 126, pop: 0.6, speed: 4.7, turn: 7, r: 0.4, nav: Nav.Legs, vision: 11, tall: 0.6, litter: 2, sniff: 6, maw: 12,
    weapons: [bite(11, 0.55, 0.9)],
  });
  u('skvor', 'Škvor', 'Plivač v krunýři', 'Základ každého hejna. Kyselina žere pancíř, ale nedostřelí tak daleko jako tank.', {
    cost: 80, time: 9, hp: 320, arm: Arm.Heavy, pop: 0.8, speed: 2.6, turn: 3.4, r: 0.56, vision: 8.5, tall: 0.65, litter: 2, maw: 14,
    weapons: [spit(26, 1.5, 5.9, { m: [0.22, 0.44, 0], len: 0.42 })],
  });
  u('knezice', 'Kněžice', 'Proti letadlům', 'Vyprskne oblak ostrých šupin, který potrhá celé formace letadel. Na zemi se skoro neubrání.', {
    cost: 72, time: 8, hp: 190, pop: 0.8, speed: 2.9, turn: 3.8, r: 0.52, vision: 10, tall: 0.75, litter: 2, maw: 12,
    weapons: [
      W({ proj: Proj.Flak, dmg: 11.5, type: Dmg.HE, range: 9.2, reload: 0.5, splash: 1.3, tgt: Tgt.Air, turn: 6, m: [-0.16, 0.6, 0], len: 0.3, sep: 0.12, skin: 'bodec' }),
      bite(7, 0.7, 0.9),
    ],
  });

  /* ───────────── What the directions bring at once ───────────── */

  u('larva', 'Larva', 'Hejno', 'Šest za cenu jednoho tanku. Sama nic neznamená, ve stovkách zavalí všechno.', {
    cost: 13.5, time: 6.5, hp: 52, pop: 0.35, speed: 3.9, turn: 7, r: 0.27, vision: 6.5, tall: 0.36, litter: 6, maw: 8,
    weapons: [bite(4.7, 0.5, 0.75, { m: [0.14, 0.2, 0], len: 0.12 })],
  });
  u('rohac', 'Roháč', 'Obrněný brouk', 'Krunýř snese salvu a kusadla rozstříhnou tank. Musí se ale dostat až k němu.', {
    tier: 2, cost: 315, time: 15, hp: 1420, arm: Arm.Heavy, pop: 3, speed: 2.15, turn: 2.6, r: 0.95, vision: 8, tall: 1.05, maw: 30,
    weapons: [bite(86, 1.1, 1.15, { splash: 0.8, m: [0.8, 0.45, 0], len: 0.4 })],
  });
  u('vosa', 'Vosa', 'Lehký letec', 'Rychlá a levná. Obletí obranu, bodá do dolů a dorazí všechno, co ustupuje.', {
    cost: 86, time: 8, hp: 175, arm: Arm.Air, speed: 5.6, turn: 5, r: 0.44, nav: Nav.Air, alt: 2.5, vision: 11, tall: 0.6, litter: 2,
    weapons: [spike(10, 0.5, 3.9, { arc: 1.5, m: [0.1, -0.12, 0], len: 0.3 })],
  });
  u('komar', 'Komár', 'Lovec letadel', 'Vysaje soupeřovo letectvo z oblohy. Na zem neútočí.', {
    cost: 94, time: 9, hp: 235, arm: Arm.Air, speed: 7.2, turn: 5, r: 0.42, nav: Nav.Air, alt: 3.2, vision: 11, tall: 0.6, litter: 2,
    weapons: [spike(26, 0.6, 3.4, { tgt: Tgt.Air, type: Dmg.Bite, arc: 1.6, m: [0.2, -0.05, 0], len: 0.5 })],
  });
  u('prskavec', 'Prskavec', 'Kyselý minomet', 'Vystřeluje žíravinu obloukem přes překážky. Louže po dopadu ještě chvíli leptá všechno, co v ní stojí.', {
    cost: 132, time: 10, hp: 215, speed: 2.2, turn: 2.8, r: 0.6, vision: 8, tall: 0.8, maw: 10,
    weapons: [W({ proj: Proj.Arty, dmg: 37, type: Dmg.Acid, range: 11.8, min: 2.8, reload: 3.7, speed: 10, splash: 1.6, turn: 1.8, m: [-0.3, 0.5, 0], len: 0.4, spread: 0.5, still: true, burn: 8, skin: 'jed' })],
  });
  u('krtonozka', 'Krtonožka', 'Hrabe pod zemí', 'Projde skálou i pod útesem a dokud nekouše, vidí ji jen ten, kdo stojí těsně u ní.', {
    tier: 2, cost: 250, time: 12, hp: 850, arm: Arm.Heavy, pop: 2, speed: 2.8, turn: 3.2, r: 0.76, nav: Nav.Drill, vision: 7.5, tall: 0.75, stealth: 3.2, maw: 18,
    weapons: [bite(54, 0.7, 1.05, { splash: 0.6, m: [0.5, 0.3, 0], len: 0.3 })],
  });

  /* ───────────── Machines of the first step ───────────── */

  u('stir', 'Štír', 'Ostnem na tanky', 'Osten na ocase vystřelí daleko a prorazí i kolosa. Než ho znovu natáhne, chvíli to trvá.', {
    tier: 2, cost: 350, time: 16, hp: 820, arm: Arm.Heavy, pop: 3, speed: 2.0, turn: 2.4, r: 0.92, vision: 9.5, tall: 1.35, maw: 16,
    weapons: [W({ proj: Proj.Rail, dmg: 310, type: Dmg.Rail, range: 11, reload: 4.4, turn: 1.6, m: [-0.35, 1.2, 0], len: 0.7, still: true, skin: 'bodec' })],
  });
  u('klistek', 'Klíště', 'Živá nálož', 'Nasáté kyselinou se rozběhne k cíli a praskne. Nejlíp funguje proti věžím a shlukům.', {
    tier: 2, cost: 60, time: 9, hp: 185, pop: 0.8, speed: 4.2, turn: 6, r: 0.38, vision: 7.5, tall: 0.5, litter: 3,
    weapons: [W({ proj: Proj.Shell, dmg: 195, type: Dmg.Acid, range: 1.0, reload: 1, splash: 2.2, turn: 9, m: [0, 0.3, 0], len: 0, kami: true, burn: 22, skin: 'jed' })],
  });
  u('stonozka', 'Stonožka', 'Rychlý článkovec', 'Přeleze útes, proběhne mezi stroji a kouše na všechny strany. Dělostřelectvo se jí neubrání.', {
    tier: 2, cost: 270, time: 13, hp: 1180, arm: Arm.Heavy, pop: 2, speed: 3.9, turn: 4.4, r: 0.6, nav: Nav.Legs, vision: 8, tall: 0.65, maw: 18,
    weapons: [bite(47, 0.5, 1.1, { splash: 1.3, m: [0.4, 0.3, 0] })],
  });
  u('sklipkan', 'Sklípkan', 'Pavučiny', 'Hází lepkavé sítě. Co se chytí, jede i střílí napůl. Vyleze na útes a nikdy nepřichází sám.', {
    tier: 2, cost: 280, time: 13, hp: 800, arm: Arm.Heavy, pop: 2, speed: 2.9, turn: 3.6, r: 0.82, nav: Nav.Legs, vision: 9.5, tall: 1.0, maw: 14,
    weapons: [
      W({ proj: Proj.Shell, dmg: 25, type: Dmg.Acid, range: 7.8, reload: 1.9, speed: 14, splash: 1.8, turn: 4, m: [0.3, 0.6, 0], len: 0.3, cold: 3.2, skin: 'sit' }),
      bite(35, 0.8, 1.1, { m: [0.5, 0.35, 0] }),
    ],
  });
  u('hrobarik', 'Hrobařík', 'Uklízí bojiště', 'Stáhne k sobě vraky z okolí, část dá do zásob a ze zbytku nakrmí nové Larvy. Raněné druhy léčí.', {
    tier: 2, cost: 240, time: 12, hp: 780, arm: Arm.Heavy, pop: 2, speed: 2.6, turn: 3.2, r: 0.72, vision: 8, tall: 0.8, maw: 90,
    heal: { r: 5.5, rate: 24, n: 2 }, brood: { key: 'larva', every: 4, max: 8 },
  });
  u('svetluska', 'Světluška', 'Žhavý paprsek', 'Visí nad bojištěm a drží světlo na jednom cíli. Čím déle, tím víc pálí.', {
    tier: 2, cost: 400, time: 17, hp: 980, arm: Arm.Air, pop: 3, speed: 3.8, turn: 3.4, r: 0.74, nav: Nav.Air, alt: 2.9, vision: 11, tall: 0.8,
    weapons: [W({ proj: Proj.Beam, dmg: 5.2, type: Dmg.Laser, range: 7.4, reload: 0.1, ramp: 2.8, tgt: Tgt.Both, turn: 3.4, arc: 1.5, m: [-0.4, -0.05, 0], len: 0.25, skin: 'svetlo' })],
  });
  u('ovad', 'Ovád', 'Lovec tanků', 'Zabodne dlouhý osten shora, kde je pancíř nejslabší. Na letadla nestačí.', {
    tier: 2, cost: 330, time: 15, hp: 820, arm: Arm.Air, pop: 2, speed: 5.2, turn: 4, r: 0.66, nav: Nav.Air, alt: 2.8, vision: 10, tall: 0.7,
    weapons: [W({ proj: Proj.Shell, dmg: 140, type: Dmg.Rail, range: 5.6, reload: 1.9, speed: 26, turn: 4, arc: 1.3, m: [0.3, -0.1, 0], len: 0.5, skin: 'bodec' })],
  });

  /* ───────────── Heavy ones ───────────── */

  u('nosorozik', 'Nosorožík', 'Živé beranidlo', 'Největší brouk, který ještě projde údolím. Rohem převrací tanky i věže a krunýř se mu sám hojí.', {
    tier: 3, cost: 1180, time: 34, hp: 8300, arm: Arm.Heavy, pop: 8, speed: 1.95, turn: 1.8, r: 1.3, vision: 9, tall: 1.6, mend: 0.012, maw: 60,
    weapons: [bite(400, 1.6, 1.5, { splash: 1.7, m: [1.2, 0.7, 0], len: 0.6 })],
  });
  u('skarab', 'Skarab', 'Koule strusky', 'Uválí ze strusky žhavou kouli a hodí ji daleko před sebe. Rozbije zeď, věž i celou řadu tanků.', {
    tier: 3, cost: 900, time: 29, hp: 3300, arm: Arm.Heavy, pop: 5, speed: 1.9, turn: 2, r: 1.05, vision: 9, tall: 1.4, maw: 30,
    weapons: [W({ proj: Proj.Arty, dmg: 370, type: Dmg.HE, range: 17, min: 4, reload: 5.4, speed: 12, splash: 2.8, turn: 1.8, m: [0.7, 1.0, 0], len: 0.5, spread: 0.7, still: true, burn: 26, skin: 'koule' })],
  });
  u('mura', 'Můra', 'Noční bombardér', 'Tiše přeletí a setřese z křídel jedovatý prach. Ten leptá všechno pod ní ještě několik vteřin.', {
    tier: 3, cost: 920, time: 30, hp: 2650, arm: Arm.Air, pop: 6, speed: 4.7, turn: 1.6, r: 1.15, nav: Nav.Air, alt: 3.6, plane: true, vision: 10, tall: 0.8,
    weapons: [W({ proj: Proj.Bomb, dmg: 80, type: Dmg.Acid, range: 1.9, reload: 4.6, burst: 9, gap: 0.12, speed: 8, splash: 2.2, turn: 0, m: [0, -0.2, 0], len: 0, sep: 0.4, burn: 30, skin: 'prach' })],
  });
  u('trubec', 'Trubec', 'Létající úl', 'Pomalý tlustý letec, kolem kterého pořád krouží mouchy. Drží se nad armádou a kryje ji.', {
    tier: 3, cost: 1050, time: 32, hp: 3100, arm: Arm.Air, pop: 7, speed: 3.0, turn: 2, r: 1.25, nav: Nav.Air, alt: 3.2, vision: 11, tall: 1.2,
    brood: { key: 'muska', every: 1.5, max: 12 },
    weapons: [spit(96, 1.3, 7.2, { m: [0.7, -0.3, 0], len: 0.3, splash: 1.1 }), spike(12, 0.16, 6.8, { m: [-0.2, 0.3, 0], len: 0.3 })],
  });
  u('muska', 'Muška', 'Doprovod', 'Krouží kolem Trubce a bodá všechno v okolí.', {
    cost: 14, time: 1, hp: 85, arm: Arm.Air, pop: 0, speed: 6.6, turn: 6, r: 0.28, nav: Nav.Air, alt: 3, vision: 8, tall: 0.25, hidden: true, wild: true,
    weapons: [spike(10, 0.55, 3.8, { type: Dmg.Shell, arc: 1.4, m: [0.05, -0.04, 0], len: 0.2 })],
  });

  /* ───────────── Giants ───────────── */

  u('kralovna', 'Královna', 'Matka hejna', 'Za pochodu klade Larvy, léčí celé okolí a na nepřítele chrlí kyselinu. Kde stojí ona, tam je základna.', {
    tier: 4, cost: 5400, time: 112, hp: 25500, arm: Arm.Giant, pop: 20, speed: 1.3, turn: 0.8, r: 2.3, nav: Nav.Legs, vision: 14, tall: 4.4, giant: true, boom: 4, maw: 120,
    brood: { key: 'larva', every: 0.85, max: 34 }, heal: { r: 7.5, rate: 60, n: 5 },
    weapons: [
      W({ proj: Proj.Slag, dmg: 430, type: Dmg.Acid, range: 14, min: 2, reload: 3.2, speed: 13, splash: 2.6, turn: 1.1, m: [1.5, 3.3, 0], len: 0.9, burn: 55, skin: 'jed' }),
      spike(17, 0.12, 9.6, { m: [-0.6, 3.2, -0.9], len: 0.5 }),
      spike(17, 0.12, 9.6, { m: [-0.6, 3.2, 0.9], len: 0.5 }),
    ],
  });
  u('san', 'Saň', 'Obří článkovec', 'Přeleze každý útes, omotá se kolem základny a trhá ji zaživa. Z chřtánu jí šlehá kyselina.', {
    tier: 4, cost: 6000, time: 122, hp: 30500, arm: Arm.Giant, pop: 20, speed: 2.0, turn: 1.5, r: 1.9, nav: Nav.Legs, vision: 13, tall: 2.6, giant: true, boom: 4, maw: 120,
    weapons: [
      bite(540, 0.8, 2.6, { splash: 2.0, m: [1.4, 1.2, 0], len: 0.9 }),
      W({ proj: Proj.Flame, dmg: 27, type: Dmg.Acid, range: 6.8, reload: 0.1, turn: 2.6, m: [1.2, 1.7, 0], len: 0.8, burn: 40, skin: 'jed' }),
      spike(20, 0.14, 9.5, { tgt: Tgt.Air, m: [-1.2, 1.9, 0], len: 0.4 }),
    ],
  });
  u('martinac', 'Martináč', 'Obří můra', 'Zastíní slunce a setřese prach, který leptá i zpomaluje. Oči mu pálí dvěma paprsky.', {
    tier: 4, cost: 5800, time: 120, hp: 16000, arm: Arm.Air, pop: 20, speed: 2.1, turn: 0.9, r: 2.5, nav: Nav.Air, alt: 4.8, vision: 14, tall: 1.8, giant: true, boom: 3,
    weapons: [
      W({ proj: Proj.Arty, dmg: 185, type: Dmg.Acid, range: 9.5, reload: 1.7, burst: 3, gap: 0.16, speed: 9, splash: 2.6, spread: 2.2, turn: 4, m: [-0.4, -0.5, 0], len: 0.3, sep: 1.4, cold: 2.4, burn: 28, skin: 'prach' }),
      W({ proj: Proj.Beam, dmg: 13, type: Dmg.Laser, range: 10.5, reload: 0.1, ramp: 1.6, tgt: Tgt.Both, turn: 2.4, m: [1.5, 0, -0.3], len: 0.3, skin: 'svetlo' }),
      W({ proj: Proj.Beam, dmg: 13, type: Dmg.Laser, range: 10.5, reload: 0.1, ramp: 1.6, tgt: Tgt.Both, turn: 2.4, m: [1.5, 0, 0.3], len: 0.3, skin: 'svetlo' }),
    ],
  });

  /* ───────────── Buildings ───────────── */

  b('hnizdo', 'Hnízdo', 'Srdce Roje', 'Líhne Dělnice, dává základní příjem a rozlévá kolem sebe vosk. Bez staveb hra končí.', {
    hq: true, w: 4, cost: 2500, time: 80, hp: 6300, tall: 3.2, vision: 12, eye: true, income: 7, builds: ['delnice'], tab: 'eko', hidden: true, reach: 12.5,
    weapons: [spit(150, 0.75, 11, { splash: 1.1, tgt: Tgt.Both, m: [0, 2.7, 0], len: 0.6, turn: 3.4 })],
  });
  b('sosak', 'Sosák', 'Příjem kovu', 'Zaboří se do rudné žíly a saje. Rozleje kolem sebe vosk, takže hned vedle něj můžeš stavět dál.', {
    w: 2, cost: 180, time: 18, hp: 780, tall: 1.5, income: 2.75, site: Site.Ore, tab: 'eko', reach: 5.5,
  });
  b('sosak2', 'Hluboký sosák', 'Příjem kovu', 'Dorostl hlouběji a dává o polovinu víc. Změní se sám na třetím stupni základny.', {
    tier: 2, w: 2, cost: 280, time: 12, hp: 1300, tall: 1.9, income: 4.1, site: Site.Ore, tab: 'eko', hidden: true, reach: 6,
  });
  b('sosak3', 'Obří sosák', 'Příjem kovu', 'Nejvyšší výnos z jedné žíly. Taky první cíl každého nájezdu.', {
    tier: 3, w: 2, cost: 360, time: 16, hp: 2100, tall: 2.4, income: 6.9, site: Site.Ore, tab: 'eko', hidden: true, reach: 6.5,
  });
  b('voskovka', 'Voskovka', 'Rozšiřuje vosk', 'Levná voštinová věžička. Vosk se kolem ní rozleze daleko a Roj na něm rychleji běhá, hojí se a může stavět.', {
    w: 1, cost: 55, time: 9, hp: 420, tall: 1.2, vision: 7, tab: 'eko', reach: 9,
  });
  const LAND = ['delnice', 'saranc', 'larva', 'skvor', 'knezice', 'prskavec', 'rohac', 'krtonozka', 'stir', 'klistek', 'stonozka', 'sklipkan', 'hrobarik', 'nosorozik', 'skarab'];
  const SKY = ['vosa', 'komar', 'svetluska', 'ovad', 'mura', 'trubec'];
  b('lihen', 'Líheň', 'Pozemní druhy', 'Líhne všechno, co běhá po zemi, většinou několik kusů naráz. S vyšším stupněm základny sama roste.', {
    w: 4, cost: 300, time: 26, hp: 1950, tall: 1.9, builds: LAND, tab: 'vyroba', reach: 6,
  });
  b('lihen2', 'Velká líheň', 'Pozemní druhy', 'Dorostla a zpevnila. Líhne o desetinu rychleji.', {
    tier: 2, w: 4, cost: 500, time: 18, hp: 3100, tall: 2.4, builds: LAND, pace: 1.1, tab: 'vyroba', hidden: true, reach: 7,
  });
  b('lihen3', 'Pralíheň', 'Pozemní druhy', 'Největší líheň Roje. Líhne o třetinu rychleji než na začátku.', {
    tier: 3, w: 4, cost: 480, time: 22, hp: 4700, tall: 2.9, builds: LAND, pace: 1.35, tab: 'vyroba', hidden: true, reach: 8,
  });
  b('kridelna', 'Křídelna', 'Létající druhy', 'Vosy, Komáři a později těžcí letci.', {
    w: 4, cost: 380, time: 30, hp: 1650, tall: 2.2, builds: SKY, tab: 'vyroba', reach: 6,
  });
  b('kridelna2', 'Velká křídelna', 'Létající druhy', 'Dorostla do výšky. Líhne o pětinu rychleji.', {
    tier: 2, w: 4, cost: 750, time: 20, hp: 2700, tall: 2.8, builds: SKY, pace: 1.2, tab: 'vyroba', hidden: true, reach: 7,
  });
  b('komnata', 'Matčina komnata', 'Rychlejší vývoj', 'Zrychlí vývoj o polovinu. Stačí jedna, další už nepomůže.', {
    tier: 2, w: 3, cost: 740, time: 46, hp: 1700, tall: 2.2, tab: 'vyroba', reach: 6,
  });
  b('kolebka', 'Kolébka', 'Kolosové', 'Obří kukla, ze které se líhnou druhy větší než domy.', {
    tier: 4, w: 6, cost: 1450, time: 78, hp: 7300, tall: 5, builds: ['kralovna', 'san', 'martinac'], tab: 'vyroba', reach: 8,
  });

  b('zihadlo', 'Žihadlo', 'Proti lehkým strojům', 'Rychle chrlí ostny na zem i do vzduchu. Na třetím stupni základny samo vyroste.', {
    w: 1, cost: 74, time: 10, hp: 600, tall: 1.2, vision: 9, tab: 'obrana', reach: 3.5,
    weapons: [spike(8, 0.2, 7.7, { m: [0, 0.95, 0], len: 0.45, sep: 0.06 })],
  });
  b('zihadlo2', 'Velké žihadlo', 'Proti lehkým strojům', 'Trojitý osten s dvojnásobnou palbou.', {
    tier: 2, w: 1, cost: 210, time: 12, hp: 1500, tall: 1.6, vision: 10, tab: 'obrana', hidden: true, reach: 4,
    weapons: [spike(15, 0.11, 8.9, { m: [0, 1.3, 0], len: 0.55, sep: 0.1 })],
  });
  b('plivnik', 'Plivník', 'Proti tankům', 'Základ obrany. Plive kyselinu, která prožere i těžký pancíř. Na třetím stupni základny sám vyroste.', {
    w: 2, cost: 168, time: 16, hp: 1320, tall: 1.6, vision: 10, tab: 'obrana', reach: 4,
    weapons: [spit(78, 1.45, 9.3, { splash: 0.7, turn: 3, m: [0, 1.15, 0], len: 0.6 })],
  });
  b('plivnik2', 'Chrlič', 'Proti tankům a kolosům', 'Dvě hlavy, delší dostřel a louže kyseliny, která po zásahu dál leptá.', {
    tier: 2, w: 2, cost: 430, time: 18, hp: 3000, tall: 2.1, vision: 11, tab: 'obrana', hidden: true, reach: 5,
    weapons: [spit(118, 1.55, 10.8, { burst: 2, gap: 0.22, splash: 1.0, turn: 2.6, m: [0, 1.6, 0], len: 0.7, sep: 0.3, burn: 12 })],
  });
  b('bodlak', 'Bodlák', 'Proti letadlům', 'Vystřeluje svazky ostnů, které zraní celou formaci. Na zem nestřílí.', {
    w: 2, cost: 138, time: 14, hp: 900, tall: 1.6, vision: 12, tab: 'obrana', reach: 4,
    weapons: [W({ proj: Proj.Flak, dmg: 28, type: Dmg.HE, range: 11.5, reload: 0.45, splash: 1.5, tgt: Tgt.Air, turn: 5, m: [0, 1.1, 0], len: 0.7, sep: 0.2, skin: 'bodec' })],
  });
  b('bodlak2', 'Velký bodlák', 'Proti letadlům', 'Dlouhé ostny, které si letadlo najdou samy. Sestřelí bombardéry daleko před základnou.', {
    tier: 2, w: 2, cost: 380, time: 16, hp: 1650, tall: 2.0, vision: 16, tab: 'obrana', hidden: true, reach: 5,
    weapons: [W({ proj: Proj.Missile, dmg: 126, type: Dmg.Missile, range: 16.5, reload: 1.9, burst: 2, gap: 0.25, speed: 20, splash: 1.0, tgt: Tgt.Air, turn: 3, m: [0, 1.3, 0], len: 0.6, sep: 0.35, skin: 'bodec' })],
  });
  b('trni', 'Trní', 'Živá zeď', 'Vlastní druhy jím projdou, nepřítel ne. Táhni prstem a vysadíš celou řadu.', {
    w: 1, cost: 15, time: 3, hp: 950, tall: 1.0, vision: 2, wall: true, gate: true, tab: 'obrana', reach: 2,
  });
  b('sirna', 'Sirná jáma', 'Dálková palba', 'Vrhá obrovské kapky kyseliny přes celé předpolí. K cílům mimo dohled potřebuje průzkum.', {
    tier: 2, w: 3, cost: 880, time: 46, hp: 2300, tall: 1.9, vision: 11, tab: 'obrana', reach: 6,
    weapons: [W({ proj: Proj.Arty, dmg: 235, type: Dmg.Acid, range: 25, min: 6, reload: 5.2, burst: 2, gap: 0.35, speed: 16, splash: 2.7, turn: 1.0, m: [0, 1.3, 0], len: 0.7, sep: 0.4, spread: 1.0, burn: 34, skin: 'jed' })],
  });
  b('pavucinec', 'Pavučinec', 'Zpomalí každý útok', 'Napíná sítě kolem sebe. Kdo vjede dovnitř, jede i střílí napůl a pavouci uvnitř ho koušou.', {
    tier: 2, w: 2, cost: 420, time: 28, hp: 1500, tall: 2.0, vision: 9, tab: 'obrana', reach: 6,
    weapons: [W({ proj: Proj.Arc, dmg: 62, type: Dmg.Acid, range: 8.2, reload: 1.1, chain: 6, turn: 20, m: [0, 1.7, 0], len: 0.1, cold: 2.6, skin: 'sit' })],
  });
  b('rojnice', 'Rojnice', 'Mrak hmyzu', 'Vypustí mrak, který se snese kamkoli na mapu a patnáct vteřin tam žere stroje i stavby.', {
    tier: 4, w: 4, cost: 2600, time: 100, hp: 3800, tall: 3.6, sup: 'rojnice', charge: 170, shot: 800, tab: 'vyroba', reach: 7,
  });
}
