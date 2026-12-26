// Race 3, the Rust: wrecks that got up again. They raise whatever falls, whoever it belonged to, grind the rest for metal,
// bring their buildings ready-made on trucks and leave rust on everything they hit.
import type { Def, WeaponDef } from './defs.js';
import { Arm, Dmg, Nav, Proj, Site, Tgt } from './defs.js';

type Add = (key: string, name: string, role: string, desc: string, o: Partial<Def>) => void;
type Arms = (o: Partial<WeaponDef> & Pick<WeaponDef, 'proj' | 'dmg' | 'type' | 'range' | 'reload'>) => WeaponDef;

export function rez(unit: Add, bld: Add, W: Arms): void {
  const u: Add = (k, n, r, d, o) => unit(k, n, r, d, { race: 3, ...o });
  const b: Add = (k, n, r, d, o) => bld(k, n, r, d, { race: 3, ...o });
  /** A blow of iron at arm's length. */
  const hit = (dmg: number, reload: number, range: number, o: Partial<WeaponDef> = {}): WeaponDef => W({ proj: Proj.Shell, dmg, type: Dmg.Crush, range, reload, speed: 60, turn: 6, arc: 1.2, m: [0.4, 0.5, 0], len: 0.4, skin: 'zelezo', ...o });
  /** Nails out of a pipe. */
  const nails = (dmg: number, reload: number, range: number, o: Partial<WeaponDef> = {}): WeaponDef => W({ proj: Proj.Bullet, dmg, type: Dmg.Bullet, range, reload, tgt: Tgt.Both, turn: 6, m: [0, 0.6, 0], len: 0.4, skin: 'hreb', ...o });
  /** Cold fire that stays rust behind. */
  const ghost = (dmg: number, reload: number, range: number, o: Partial<WeaponDef> = {}): WeaponDef => W({ proj: Proj.Bullet, dmg, type: Dmg.Arc, range, reload, tgt: Tgt.Both, turn: 5, m: [0.2, 0, 0], len: 0.25, skin: 'duch', ...o });

  /* ───────────── From the start ───────────── */

  u('hyena', 'Hyena', 'Sběrač vraků', 'Sama jezdí po okolí a rozemílá vraky na kov. Pošli ji na bojiště a začne sklízet. Neumí se bránit.', {
    cost: 85, time: 8, hp: 300, speed: 3.5, turn: 5, r: 0.6, vision: 9, tall: 0.9, maw: 30,
  });
  u('krysa', 'Krysa', 'Průzkum a nájezdy', 'Dvě za cenu jednoho tanku. Rychlé bugyny najdou vraky, miny i nehlídané doly.', {
    cost: 36, time: 4.4, hp: 118, pop: 0.6, speed: 4.8, turn: 6.5, r: 0.36, vision: 11, tall: 0.6, sniff: 6, litter: 2,
    weapons: [nails(4.4, 0.55, 5.1, { burst: 2, gap: 0.08, turn: 7, m: [-0.05, 0.44, 0], len: 0.3 })],
  });
  u('plechac', 'Plecháč', 'Tank ze šrotu', 'Snýtovaný z toho, co se zrovna našlo. Moc nevydrží, ale z jeho vraku udělá Pohřebák nový stroj.', {
    cost: 94, time: 7.4, hp: 370, arm: Arm.Heavy, speed: 2.4, turn: 3, r: 0.64, vision: 8.5, tall: 0.95,
    weapons: [W({ proj: Proj.Shell, dmg: 37, type: Dmg.Shell, range: 6.7, reload: 1.75, turn: 2.8, m: [-0.05, 0.62, 0], len: 0.85, rust: 2 })],
  });
  u('hrebik', 'Hřebík', 'Proti letadlům', 'Prská k obloze hrsti hřebíků, po kterých letadla rezaví za letu. Po zemi střílí jen slabě.', {
    cost: 92, time: 7, hp: 250, speed: 2.8, turn: 3.6, r: 0.58, vision: 10, tall: 1.0,
    weapons: [
      W({ proj: Proj.Flak, dmg: 13.3, type: Dmg.HE, range: 9.4, reload: 0.5, splash: 1.4, tgt: Tgt.Air, turn: 5, m: [-0.2, 0.7, 0], len: 0.7, sep: 0.18, rust: 1.2, skin: 'hreb' }),
      nails(4.6, 0.5, 5.8, { tgt: Tgt.Ground, m: [-0.2, 0.7, 0], len: 0.7, sep: 0.18 }),
    ],
  });
  u('pohrebak', 'Pohřebák', 'Křísí padlé stroje', 'Drž ho za armádou. Vraky kolem sebe postaví zpátky na kola, vlastní i nepřátelské. Mají necelou polovinu síly a za chvíli se rozpadnou.', {
    cost: 160, time: 11, hp: 420, pop: 1.5, speed: 2.5, turn: 3.4, r: 0.72, vision: 9, tall: 1.1, raise: { r: 7.5, every: 3.25, n: 1 },
  });
  u('tahac', 'Tahač', 'Veze stavbu', 'Na korbě má složenou stavbu. Dojede na místo, rozloží ji a zmizí.', {
    cost: 60, time: 4, hp: 520, arm: Arm.Heavy, pop: 0, speed: 3.5, turn: 3.6, r: 0.78, vision: 7, tall: 1.4, hidden: true,
  });
  u('srot', 'Hromada šrotu', 'Kov na zemi', 'Zbytky starých strojů. Stačí je posbírat.', { cost: 100, time: 1, hp: 100, pop: 0, r: 0.9, tall: 0.8, hidden: true, wild: true });

  /* ───────────── What the directions bring at once ───────────── */

  u('kostlivec', 'Kostlivec', 'Vstane i sám', 'Holá kostra stroje. Když padne, za pár vteřin se poskládá a jde dál. Napodruhé už zůstane ležet.', {
    tier: 2, cost: 260, time: 13, hp: 1005, arm: Arm.Heavy, pop: 2, speed: 2.5, turn: 3.4, r: 0.72, vision: 9, tall: 1.7, again: { after: 4, share: 0.6 },
    weapons: [W({ proj: Proj.Shell, dmg: 48, type: Dmg.Shell, range: 6.6, reload: 1.5, burst: 2, gap: 0.16, turn: 3, m: [0.1, 1.15, 0], len: 0.7, sep: 0.3, rust: 2 })],
  });
  u('rezavec', 'Rezavec', 'Rozežere pancíř', 'Stříká žíravou rez. Co zasáhne, to se rozpadá ještě dlouho potom a každý další zásah bolí víc.', {
    tier: 2, cost: 255, time: 13, hp: 860, arm: Arm.Heavy, pop: 2, speed: 2.5, turn: 2.8, r: 0.76, vision: 8.5, tall: 1.05,
    weapons: [W({ proj: Proj.Flame, dmg: 4.2, type: Dmg.Acid, range: 4.7, reload: 0.1, turn: 3, m: [0.1, 0.72, 0], len: 0.7, rust: 1.2, skin: 'rez' })],
  });
  u('retezak', 'Řetězák', 'Rychlé nájezdy', 'Žene se vpřed a mlátí kolem sebe řetězy. Smete lehké stroje, doly i dělostřelectvo, ale tanky ho cestou rozstřílejí.', {
    tier: 2, cost: 215, time: 11, hp: 720, pop: 2, speed: 3.9, turn: 4.6, r: 0.7, vision: 9, tall: 1.0,
    weapons: [hit(45, 0.75, 1.5, { splash: 1.1, m: [0.5, 0.5, 0], rust: 2 })],
  });
  u('bludicka', 'Bludička', 'Lehký přízrak', 'Studené světlo, které bloudí nad bojištěm. Střely jí z velké části proletí skrz, oheň a paprsky ji ale raní.', {
    cost: 112, time: 9, hp: 172, arm: Arm.Air, speed: 5.8, turn: 5, r: 0.44, nav: Nav.Air, alt: 2.5, vision: 11, tall: 0.7, mist: 0.62,
    weapons: [ghost(16, 0.6, 4.6, { arc: 1.5, m: [0.15, 0, 0] })],
  });
  u('slatanina', 'Slátanina', 'Roste s každým vrakem', 'Co leží na cestě, to si přidělá na sebe. Z malého tanku je po pár bitvách obluda.', {
    tier: 2, cost: 290, time: 14, hp: 1080, arm: Arm.Heavy, pop: 2.5, speed: 2.1, turn: 2.6, r: 0.86, vision: 8.5, tall: 1.3, maw: 18, bulge: { per: 420, hp: 1.6, dmg: 0.9 },
    weapons: [
      W({ proj: Proj.Shell, dmg: 56, type: Dmg.Shell, range: 6.6, reload: 1.6, turn: 2.6, m: [-0.05, 0.95, 0], len: 0.9, rust: 2 }),
      nails(5, 0.4, 5.4, { m: [0.25, 0.9, 0.35], len: 0.35 }),
    ],
  });

  /* ───────────── Machines of the first step ───────────── */

  u('harpuna', 'Harpuna', 'Přitáhne si oběť', 'Vystřelí háčisko na řetězu a vytrhne z řady jeden stroj. Než se vzpamatuje, stojí uprostřed tvé armády.', {
    tier: 2, cost: 330, time: 15, hp: 640, arm: Arm.Heavy, pop: 3, speed: 2.1, turn: 2.2, r: 0.84, vision: 10, tall: 1.2,
    weapons: [W({ proj: Proj.Shell, dmg: 270, type: Dmg.Rail, range: 10.5, reload: 4.2, speed: 24, turn: 1.9, m: [-0.1, 0.8, 0], len: 1.1, rust: 4, hook: 3.4, skin: 'hak' })],
  });
  u('dymak', 'Dýmák', 'Rezavý mrak', 'Komín na kolech. Vrhá daleko sudy, ze kterých se vyvalí mračno rzi. Kdo v něm stojí, ten se rozpadá.', {
    tier: 2, cost: 350, time: 16, hp: 430, arm: Arm.Heavy, pop: 3, speed: 1.9, turn: 2.2, r: 0.82, vision: 8.5, tall: 1.5,
    weapons: [W({ proj: Proj.Arty, dmg: 80, type: Dmg.Acid, range: 13.6, min: 3.6, reload: 3.8, speed: 12, splash: 2.2, burn: 17, turn: 1.8, m: [-0.15, 1.0, 0], len: 0.7, spread: 0.5, still: true, rust: 4, skin: 'rez' })],
  });
  u('strasak', 'Strašák', 'Bere odvahu', 'Skřípe, bliká a klátí se. Nepřátelé kolem něj střílejí o třetinu pomaleji. Sám zbraň nemá.', {
    tier: 2, cost: 300, time: 13, hp: 780, arm: Arm.Heavy, pop: 2, speed: 2.4, turn: 3, r: 0.72, vision: 9, tall: 2.3, awe: { r: 7.5, k: 0.68 },
  });
  u('pila', 'Pila', 'Řeže zdi a věže', 'Kotouč vysoký jako dům projede zdí, věží i tankem. Jen se k nim musí dostat.', {
    tier: 2, cost: 330, time: 15, hp: 1250, arm: Arm.Heavy, pop: 3, speed: 2.4, turn: 2.6, r: 0.86, vision: 8, tall: 1.5,
    weapons: [hit(21.5, 0.2, 1.2, { arc: 0.8, splash: 0.7, m: [0.75, 0.6, 0], len: 0.3, rust: 1 })],
  });
  u('lucerna', 'Lucerna', 'Chytá duše', 'Pluje nad armádou. Za každý stroj, který padne v jejím světle, vyletí Dušička a bojuje za tebe.', {
    tier: 2, cost: 370, time: 16, hp: 430, arm: Arm.Air, pop: 3, speed: 3.3, turn: 3, r: 0.72, nav: Nav.Air, alt: 3.2, vision: 11, tall: 1.4, mist: 0.62, soul: { key: 'dusicka', r: 9.5, max: 9 },
    weapons: [ghost(26, 0.7, 6.0, { m: [0, -0.2, 0], len: 0.2 })],
  });
  u('dusicka', 'Dušička', 'Duch padlého stroje', 'Půl minuty krouží kolem Lucerny a pálí studeným ohněm.', {
    cost: 16, time: 1, hp: 70, arm: Arm.Air, pop: 0, speed: 6.4, turn: 6, r: 0.28, nav: Nav.Air, alt: 2.9, vision: 8, tall: 0.35, hidden: true, wild: true, mist: 0.62,
    weapons: [ghost(12, 0.55, 4.2, { arc: 1.5, m: [0, 0, 0], len: 0.15 })],
  });
  u('vrakoplan', 'Vrakoplán', 'Když spadne, spadne na nepřítele', 'Bombardér z plechu a drátu. Vysype sudy a když ho sestřelí, vybuchne mezi těmi, kdo stříleli.', {
    tier: 2, cost: 305, time: 14, hp: 500, arm: Arm.Air, pop: 2, speed: 5.9, turn: 2.0, r: 0.74, nav: Nav.Air, alt: 3.2, plane: true, vision: 9, tall: 0.7, crash: { dmg: 200, r: 2.4 },
    weapons: [W({ proj: Proj.Bomb, dmg: 64, type: Dmg.HE, range: 1.7, reload: 3.8, burst: 4, gap: 0.14, speed: 8, splash: 1.8, turn: 0, m: [0, -0.18, 0], len: 0, sep: 0.16, rust: 4, skin: 'sud' })],
  });

  /* ───────────── Heavy ones ───────────── */

  u('umiracek', 'Umíráček', 'Zvon, který budí mrtvé', 'Pojízdná zvonice. Každý úder zvonu postaví na nohy až šest vraků najednou a nepřátelům se roztřesou hlavně.', {
    tier: 3, cost: 1060, time: 32, hp: 3000, arm: Arm.Heavy, pop: 6, speed: 1.7, turn: 1.8, r: 1.15, vision: 10, tall: 3.4, raise: { r: 9.5, every: 8, n: 6 }, awe: { r: 7, k: 0.8 },
    weapons: [nails(10, 0.16, 7.4, { m: [0.7, 1.1, -0.55], len: 0.5 }), nails(10, 0.16, 7.4, { m: [0.7, 1.1, 0.55], len: 0.5 })],
  });
  u('drtikol', 'Drtikol', 'Válec, který se hojí vraky', 'Před sebou tlačí buben s hřeby. Co přejede, to rozemele, a z každého vraku si opraví pancíř.', {
    tier: 3, cost: 1160, time: 34, hp: 5850, arm: Arm.Heavy, pop: 7, speed: 1.8, turn: 1.7, r: 1.2, vision: 9, tall: 1.9, maw: 48,
    weapons: [
      hit(104, 0.36, 1.2, { splash: 1.5, arc: 0.9, m: [1.15, 0.55, 0], len: 0.3, rust: 2 }),
      W({ proj: Proj.Shell, dmg: 74, type: Dmg.Shell, range: 7.6, reload: 1.5, turn: 2, m: [-0.45, 1.45, 0], len: 1.0, rust: 2 }),
    ],
  });
  u('mrakota', 'Mrákota', 'Rezavý déšť', 'Vzducholoď ze záplat. Visí nad nepřítelem a sype na něj rez, dokud se nerozpadne.', {
    tier: 3, cost: 1120, time: 33, hp: 2300, arm: Arm.Air, pop: 7, speed: 3.2, turn: 1.7, r: 1.3, nav: Nav.Air, alt: 3.7, vision: 11, tall: 1.6, mist: 0.75,
    weapons: [
      W({ proj: Proj.Flame, dmg: 15, type: Dmg.Acid, range: 3.7, reload: 0.1, turn: 5, m: [0, -0.7, 0], len: 0.1, rust: 1.6, skin: 'rez' }),
      nails(9, 0.2, 6.4, { tgt: Tgt.Air, m: [-0.6, 0.3, 0], len: 0.35 }),
    ],
  });
  u('vlecnak', 'Vlečňák', 'Pojízdná pevnost', 'Obrněný vlak bez kolejí. Tři vozy plné hlavní a dílna, která za jízdy látá stroje kolem.', {
    tier: 3, cost: 1090, time: 32, hp: 4600, arm: Arm.Heavy, pop: 7, speed: 2.1, turn: 2.0, r: 1.05, vision: 10, tall: 1.7, heal: { r: 6.5, rate: 34, n: 3 },
    weapons: [
      W({ proj: Proj.Shell, dmg: 62, type: Dmg.Shell, range: 8.4, reload: 1.2, burst: 2, gap: 0.16, turn: 2.2, m: [0.1, 1.25, 0], len: 1.0, sep: 0.2, rust: 2 }),
      nails(9.5, 0.16, 7.2, { m: [-0.75, 1.15, 0.3], len: 0.5 }),
      nails(9.5, 0.16, 7.2, { m: [-0.75, 1.15, -0.3], len: 0.5 }),
    ],
  });

  /* ───────────── Giants ───────────── */

  u('kostej', 'Kostěj', 'Nesmrtelný kolos', 'Obr s kosou. Když ho zničíš, za dvanáct vteřin vstane znovu, pokud jeho vrak mezitím někdo nesežere.', {
    tier: 4, cost: 5600, time: 117, hp: 17500, arm: Arm.Giant, pop: 20, speed: 1.5, turn: 1.1, r: 2.1, nav: Nav.Legs, vision: 14, tall: 5.6, giant: true, boom: 4, again: { after: 12, share: 0.5 },
    weapons: [
      W({ proj: Proj.Shell, dmg: 540, type: Dmg.Shell, range: 2.9, reload: 1.5, speed: 60, splash: 2.6, turn: 3, arc: 1.3, m: [1.2, 1.8, 0], len: 0.8, rust: 5, skin: 'kosa' }),
      W({ proj: Proj.Slag, dmg: 240, type: Dmg.Arc, range: 14, min: 2, reload: 3.4, burst: 3, gap: 0.26, speed: 13, splash: 1.9, spread: 1.0, turn: 1.4, m: [0.3, 4.4, 0], len: 0.7, rust: 4, skin: 'lebka' }),
      nails(17, 0.12, 9.4, { m: [-0.3, 3.6, -0.9], len: 0.5 }),
    ],
  });
  u('moloch', 'Moloch', 'Požírač strojů', 'Vtáhne do chřtánu, co je blízko, rozemele to a zahojí se tím. Na dálku střílí z hlavní, které spolkl dřív.', {
    tier: 4, cost: 5700, time: 118, hp: 26500, arm: Arm.Giant, pop: 20, speed: 1.2, turn: 0.8, r: 2.35, vision: 13, tall: 4.0, giant: true, eats: true, boom: 5, grind: { r: 6, rate: 60 },
    weapons: [
      W({ proj: Proj.Arty, dmg: 330, type: Dmg.Crush, range: 6.5, reload: 1.7, speed: 60, splash: 2.6, turn: 2, arc: 1.0, m: [2.1, 1.0, 0], len: 0.6, pull: 2.2, rust: 4, skin: 'chrtan' }),
      W({ proj: Proj.Shell, dmg: 112, type: Dmg.Shell, range: 11, reload: 1.2, burst: 3, gap: 0.14, turn: 1.6, m: [-0.4, 3.0, 0], len: 1.5, sep: 0.3, rust: 3 }),
      W({ proj: Proj.Flak, dmg: 20, type: Dmg.HE, range: 10, reload: 0.36, splash: 1.5, tgt: Tgt.Air, turn: 5, m: [-1.8, 2.6, 0], len: 0.7, sep: 0.14, skin: 'hreb' }),
    ],
  });
  u('holandan', 'Bludný Holanďan', 'Loď duchů', 'Plachetnice, která potopila sama sebe, a pluje dál vzduchem. Střílí z obou boků a duše padlých bere na palubu.', {
    tier: 4, cost: 5600, time: 117, hp: 10800, arm: Arm.Air, pop: 20, speed: 2.0, turn: 0.8, r: 2.3, nav: Nav.Air, alt: 4.4, vision: 15, tall: 4.4, giant: true, boom: 4, mist: 0.75, soul: { key: 'dusicka', r: 12, max: 16 },
    weapons: [
      W({ proj: Proj.Shell, dmg: 96, type: Dmg.Arc, range: 9.5, reload: 1.5, burst: 4, gap: 0.12, speed: 22, splash: 1.0, turn: 6, m: [0.6, -0.2, 0.6], len: 0.5, sep: 0.5, rust: 3, skin: 'duch' }),
      W({ proj: Proj.Shell, dmg: 96, type: Dmg.Arc, range: 9.5, reload: 1.5, burst: 4, gap: 0.12, speed: 22, splash: 1.0, turn: 6, m: [-0.6, -0.2, -0.6], len: 0.5, sep: 0.5, rust: 3, skin: 'duch' }),
      ghost(17, 0.16, 9.0, { tgt: Tgt.Air, m: [-1.4, 1.0, 0], len: 0.3 }),
    ],
  });

  /* ───────────── Buildings ───────────── */

  b('vrakoviste', 'Vrakoviště', 'Srdce Rzi', 'Vyrábí Hyeny, vypravuje tahače se stavbami a vraky kolem sebe mele na kov. Když přijde nepřítel, postaví je na nohy. Bez staveb hra končí.', {
    hq: true, w: 4, cost: 2500, time: 80, hp: 6800, tall: 3.8, vision: 12, eye: true, income: 7, builds: ['hyena'], boom: 3, tab: 'eko', hidden: true, grind: { r: 9, rate: 26 }, raise: { r: 12, every: 4, n: 1 },
    weapons: [W({ proj: Proj.Shell, dmg: 146, type: Dmg.Shell, range: 11, reload: 0.75, splash: 1.1, tgt: Tgt.Both, turn: 3, m: [0, 3.0, 0], len: 0.9, rust: 3 })],
  });
  b('drtic', 'Drtič', 'Příjem kovu', 'Vrtá žílu a při tom mele vraky v okolí. Čím víc se kolem bojuje, tím víc dává.', {
    w: 2, cost: 200, time: 10, hp: 880, tall: 1.7, income: 2.6, site: Site.Ore, tab: 'eko', grind: { r: 8, rate: 16 },
  });
  b('drtic2', 'Velký drtič', 'Příjem kovu', 'Druhý pár válců. Těží o dvě třetiny víc a dosáhne dál. Drtiče se na něj přestaví samy.', {
    tier: 2, w: 2, cost: 290, time: 13, hp: 1700, tall: 2.3, income: 4.5, site: Site.Ore, tab: 'eko', hidden: true, grind: { r: 10, rate: 28 },
  });
  const LAND = ['krysa', 'plechac', 'hrebik', 'pohrebak', 'kostlivec', 'rezavec', 'retezak', 'slatanina', 'harpuna', 'dymak', 'strasak', 'pila', 'umiracek', 'drtikol', 'vlecnak'];
  const SKY = ['bludicka', 'lucerna', 'vrakoplan', 'mrakota'];
  b('garaz', 'Garáž', 'Pozemní stroje', 'Stlouká všechno, co jezdí. Na třetím stupni základny se sama rozšíří.', {
    w: 4, cost: 300, time: 16, hp: 1850, tall: 2.3, builds: LAND, tab: 'vyroba',
  });
  b('garaz2', 'Velká garáž', 'Pozemní stroje', 'Přibyla druhá hala a jeřáb. Vyrábí o třetinu rychleji.', {
    tier: 2, w: 4, cost: 560, time: 20, hp: 3400, tall: 3.0, builds: LAND, pace: 1.33, tab: 'vyroba', hidden: true,
  });
  b('krypta', 'Krypta', 'Přízraky a letadla', 'Z její věže vylétají Bludičky a později všechno, co se drží ve vzduchu jen silou zvyku.', {
    w: 4, cost: 380, time: 20, hp: 1600, tall: 3.2, builds: SKY, tab: 'vyroba',
  });
  b('krypta2', 'Velká krypta', 'Přízraky a letadla', 'Věž povyrostla a pracuje o čtvrtinu rychleji.', {
    tier: 2, w: 4, cost: 740, time: 20, hp: 2700, tall: 4.2, builds: SKY, pace: 1.25, tab: 'vyroba', hidden: true,
  });
  b('pitevna', 'Pitevna', 'Rychlejší vývoj', 'Rozebírá padlé stroje na šroubky a učí se z nich. Zrychlí vývoj o polovinu, stačí jedna.', {
    tier: 2, w: 3, cost: 750, time: 32, hp: 1500, tall: 2.6, tab: 'vyroba',
  });
  b('kostnice', 'Kostnice', 'Kolosové', 'Z kostí tisíce strojů tu složí jediný, větší než domy.', {
    tier: 4, w: 6, cost: 1500, time: 54, hp: 7200, tall: 5.0, builds: ['kostej', 'moloch', 'holandan'], boom: 4, tab: 'vyroba',
  });

  b('hrebikomet', 'Hřebíkomet', 'Proti lehkým strojům', 'Sype hřebíky na zem i do vzduchu. Na třetím stupni základny sám zesílí.', {
    w: 1, cost: 74, time: 7, hp: 580, tall: 1.4, vision: 9, tab: 'obrana',
    weapons: [nails(7.8, 0.2, 7.7, { m: [0, 1.05, 0], len: 0.55, sep: 0.07, rust: 0.3 })],
  });
  b('hrebikomet2', 'Velký hřebíkomet', 'Proti lehkým strojům', 'Tři svazky trubek místo jednoho.', {
    tier: 2, w: 1, cost: 200, time: 11, hp: 1450, tall: 1.8, vision: 10, tab: 'obrana', hidden: true,
    weapons: [nails(14.5, 0.11, 8.9, { m: [0, 1.35, 0], len: 0.6, sep: 0.12, rust: 0.3 })],
  });
  b('hlaven', 'Stará hlaveň', 'Proti tankům', 'Dělo vymontované z vraku a zapuštěné do hromady pneumatik. Zásah navíc rezaví.', {
    w: 2, cost: 165, time: 11, hp: 1250, tall: 1.5, vision: 10, tab: 'obrana',
    weapons: [W({ proj: Proj.Shell, dmg: 73, type: Dmg.Shell, range: 9.3, reload: 1.5, turn: 2.4, m: [0, 1.0, 0], len: 1.3, rust: 3 })],
  });
  b('hlaven2', 'Dvě hlavně', 'Proti tankům a kolosům', 'K první hlavni přibyla druhá, delší. Střílejí jedna po druhé.', {
    tier: 2, w: 2, cost: 440, time: 17, hp: 2900, tall: 1.9, vision: 11.5, tab: 'obrana', hidden: true,
    weapons: [W({ proj: Proj.Shell, dmg: 122, type: Dmg.Shell, range: 10.7, reload: 1.6, burst: 2, gap: 0.24, turn: 2.2, m: [0, 1.3, 0], len: 1.5, sep: 0.26, splash: 0.6, rust: 4 })],
  });
  b('strepomet', 'Střepomet', 'Proti letadlům', 'Vystřelí hrst střepů, která roztrhá celou formaci. Na zem nestřílí.', {
    w: 2, cost: 142, time: 10, hp: 880, tall: 1.7, vision: 12, tab: 'obrana',
    weapons: [W({ proj: Proj.Flak, dmg: 27, type: Dmg.HE, range: 11.5, reload: 0.45, splash: 1.6, tgt: Tgt.Air, turn: 5, m: [0, 1.15, 0], len: 0.95, sep: 0.24, rust: 2, skin: 'hreb' })],
  });
  b('strepomet2', 'Velký střepomet', 'Proti letadlům', 'Odpaluje výfuky s náloží, které si letadlo najdou.', {
    tier: 2, w: 2, cost: 390, time: 15, hp: 1650, tall: 2.2, vision: 16, tab: 'obrana', hidden: true,
    weapons: [W({ proj: Proj.Missile, dmg: 126, type: Dmg.Missile, range: 16.5, reload: 1.9, burst: 2, gap: 0.25, speed: 20, splash: 1.0, tgt: Tgt.Air, turn: 3, m: [0, 1.45, 0], len: 0.5, sep: 0.36, rust: 4 })],
  });
  b('barikada', 'Barikáda', 'Překážka', 'Dráty, pneumatiky a dveře od aut. Levná zeď, kterou jeden tahač postaví celou. Táhni prstem a postavíš řadu.', {
    w: 1, cost: 12, time: 1.6, hp: 820, tall: 1.0, vision: 2, wall: true, tab: 'obrana',
  });
  b('zaplatovna', 'Záplatovna', 'Opravy v okolí', 'Přivaří záplatu na všechno, co je v dosahu děravé. Vzkříšeným strojům už nepomůže.', {
    w: 2, cost: 250, time: 15, hp: 1000, tall: 2.0, heal: { r: 7.5, rate: 42, n: 3 }, tab: 'obrana',
  });
  b('zvonice', 'Zvonice', 'Budí padlé kolem', 'Když se blíží nepřítel, zvoní a vraky v okolí vstávají. Obrana, kterou musí soupeř porazit dvakrát.', {
    tier: 2, w: 2, cost: 480, time: 22, hp: 1500, tall: 3.4, vision: 10, tab: 'obrana', raise: { r: 11, every: 7, n: 4 }, awe: { r: 8, k: 0.82 },
  });
  b('katapult', 'Katapult', 'Hází vraky', 'Popadne kus šrotu a pošle ho přes půl mapy. Kam dopadne, tam zůstane ležet vrak, který může vstát.', {
    tier: 2, w: 3, cost: 910, time: 32, hp: 2100, tall: 2.6, vision: 11, tab: 'obrana',
    weapons: [W({ proj: Proj.Arty, dmg: 330, type: Dmg.HE, range: 25, min: 6, reload: 5.6, speed: 15, splash: 2.6, turn: 0.9, m: [0, 1.5, 0], len: 1.4, spread: 1.0, rust: 4, scrap: 38, skin: 'vrak' })],
  });
  b('soudnyden', 'Soudný den', 'Vstaňte, mrtví', 'Kdekoli na mapě rozevře zem. Všechny vraky v kruhu vstanou v plné síle, a když jich je málo, vyhrabou se další.', {
    tier: 4, w: 4, cost: 2700, time: 74, hp: 3700, tall: 4.4, boom: 3, sup: 'soud', charge: 180, shot: 800, tab: 'vyroba',
  });
}
