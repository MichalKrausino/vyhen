// Race 2, the Crystals: minerals that think. Everything floats, wears a shield of light that fills up again, and buildings
// crystallise by themselves wherever the light of an obelisk falls. Few machines, each of them dear.
import type { Def, WeaponDef } from './defs.js';
import { Arm, Dmg, Nav, Proj, Site, Tgt } from './defs.js';

type Add = (key: string, name: string, role: string, desc: string, o: Partial<Def>) => void;
type Arms = (o: Partial<WeaponDef> & Pick<WeaponDef, 'proj' | 'dmg' | 'type' | 'range' | 'reload'>) => WeaponDef;

export function krystaly(unit: Add, bld: Add, W: Arms): void {
  const u: Add = (k, n, r, d, o) => unit(k, n, r, d, { race: 2, nav: Nav.Hover, ...o });
  const b: Add = (k, n, r, d, o) => bld(k, n, r, d, { race: 2, ...o });
  /** A ray that gets hotter the longer it rests on one target. */
  const ray = (dmg: number, range: number, ramp: number, o: Partial<WeaponDef> = {}): WeaponDef => W({ proj: Proj.Beam, dmg, type: Dmg.Laser, range, reload: 0.1, ramp, turn: 3.2, m: [0, 0.8, 0], len: 0.3, skin: 'zar', ...o });
  /** A splinter that finds its target. */
  const bolt = (dmg: number, reload: number, range: number, o: Partial<WeaponDef> = {}): WeaponDef => W({ proj: Proj.Shell, dmg, type: Dmg.Shell, range, reload, speed: 21, turn: 4, m: [0, 0.8, 0], len: 0.3, skin: 'strep', ...o });
  /** A blade of light, only for the closest quarters. */
  const blade = (dmg: number, reload: number, range: number, o: Partial<WeaponDef> = {}): WeaponDef => W({ proj: Proj.Bullet, dmg, type: Dmg.Laser, range, reload, turn: 7, arc: 1.6, m: [0.2, 0.5, 0], len: 0.3, skin: 'cepel', ...o });

  /* ───────────── From the start ───────────── */

  u('jiskra', 'Jiskra', 'Průzkum a nájezdy', 'Rychlé světélko, které přeletí vodu i strusku. Odhalí miny a dorazí osamělé stroje.', {
    cost: 71, time: 7, hp: 92, shell: 70, pop: 0.6, speed: 5.0, turn: 7, r: 0.34, vision: 11, tall: 0.6, sniff: 6,
    weapons: [ray(1.5, 4.7, 0.6, { tgt: Tgt.Both, turn: 6, m: [0, 0.4, 0] })],
  });
  u('ametyst', 'Ametyst', 'Základ každé sestavy', 'Vznáší se, střílí samonaváděcí střepy a mezi souboji si dobije štít. Dva už něco vydrží.', {
    cost: 224, time: 15, hp: 500, shell: 385, arm: Arm.Heavy, pop: 2, speed: 2.4, turn: 3, r: 0.66, vision: 9, tall: 1.35,
    weapons: [bolt(62, 1.3, 7.2, { splash: 0.6, m: [0.1, 0.85, 0], len: 0.45 })],
  });
  u('beryl', 'Beryl', 'Proti letadlům', 'Rozprskne se do vějíře jehel, který potrhá celé formace letadel. Po zemi jen lehce pálí.', {
    cost: 188, time: 13, hp: 330, shell: 250, pop: 1.5, speed: 2.7, turn: 3.6, r: 0.58, vision: 10.5, tall: 1.2,
    weapons: [
      W({ proj: Proj.Flak, dmg: 25, type: Dmg.HE, range: 10, reload: 0.5, splash: 1.5, tgt: Tgt.Air, turn: 5, m: [0, 0.95, 0], len: 0.3, sep: 0.15, skin: 'strep' }),
      ray(1.6, 5.4, 0.4, { m: [0.2, 0.5, 0] }),
    ],
  });

  /* ───────────── What the directions bring at once ───────────── */

  u('topaz', 'Topaz', 'Sílící paprsek', 'Drží paprsek na jednom cíli a ten pálí čím dál víc. Na tanky a stavby výborný, na hejna pomalý.', {
    tier: 2, cost: 380, time: 17, hp: 1120, shell: 860, arm: Arm.Heavy, pop: 3, speed: 1.9, turn: 2.4, r: 0.86, vision: 9, tall: 1.5,
    weapons: [ray(4.8, 7.6, 2.2, { turn: 2.6, m: [0, 0.95, 0], len: 0.55 })],
  });
  u('druza', 'Drúza', 'Rozpadne se na střípky', 'Shluk krystalů, který neumře najednou: když padne, rozletí se na tři Střípky a ty bojují dál.', {
    tier: 2, cost: 300, time: 14, hp: 1120, shell: 300, arm: Arm.Heavy, pop: 2.5, speed: 2.4, turn: 3, r: 0.82, vision: 8, tall: 1.1, split: { key: 'stripek', n: 3 },
    weapons: [bolt(31, 1.6, 6.2, { burst: 3, gap: 0.12, splash: 0.6, sep: 0.3, m: [0.2, 0.7, 0] })],
  });
  u('stripek', 'Střípek', 'Zbytek Drúzy', 'Úlomek, který nechce umřít.', {
    cost: 42, time: 4, hp: 170, shell: 60, pop: 0, speed: 3.6, turn: 6, r: 0.34, vision: 7, tall: 0.5, hidden: true,
    weapons: [bolt(16.5, 0.6, 4.2, { m: [0.05, 0.3, 0], len: 0.2 })],
  });
  u('opal', 'Opál', 'Přeskočí k cíli', 'Zmizí a objeví se rovnou u nepřítele. Když mu dojde štít, skočí zase pryč.', {
    tier: 2, cost: 240, time: 13, hp: 500, shell: 420, pop: 2, speed: 3.3, turn: 5, r: 0.58, vision: 9, tall: 1.2, blink: { r: 6, cd: 6 },
    weapons: [blade(76, 0.9, 2.6, { splash: 0.9 })],
  });
  u('kometa', 'Kometa', 'Lehký letec', 'Obratná a nebojí se letadel ani dolů. Štít jí odpustí první zásahy.', {
    cost: 120, time: 10, hp: 160, shell: 130, arm: Arm.Air, speed: 6.4, turn: 4.6, r: 0.44, nav: Nav.Air, alt: 2.8, vision: 11, tall: 0.6,
    weapons: [bolt(27, 0.9, 4.7, { tgt: Tgt.Both, arc: 1.4, m: [0.2, -0.05, 0] })],
  });

  /* ───────────── Machines of the first step ───────────── */

  u('granat', 'Granát', 'Tříštivé střely', 'Vystřelí rudý krystal, který se při dopadu roztříští do všech stran. Zblízka se neubrání.', {
    tier: 2, cost: 400, time: 17, hp: 420, shell: 320, arm: Arm.Heavy, pop: 3, speed: 1.9, turn: 2.2, r: 0.78, vision: 9, tall: 1.3,
    weapons: [W({ proj: Proj.Arty, dmg: 138, type: Dmg.HE, range: 13, min: 3.4, reload: 3.4, speed: 12, splash: 2.3, turn: 2, m: [0, 0.9, 0], len: 0.5, spread: 0.5, still: true, skin: 'granat' })],
  });
  u('onyx', 'Onyx', 'Neviditelná čepel', 'Černý kámen pohltí světlo, takže ho uvidíš, až když stojí u tebe. Rozřízne dělostřelectvo i věž.', {
    tier: 2, cost: 300, time: 15, hp: 620, shell: 380, pop: 2, speed: 3.5, turn: 5, r: 0.56, vision: 9, tall: 1.2, stealth: 3,
    weapons: [blade(172, 1.3, 1.5)],
  });
  u('malachit', 'Malachit', 'Dobíjí štíty', 'Přelévá světlo do štítů okolo, i uprostřed boje, a pomalu zaceluje praskliny. Sám nestřílí.', {
    tier: 2, cost: 320, time: 14, hp: 480, shell: 420, pop: 2, speed: 2.5, turn: 3, r: 0.66, vision: 9, tall: 1.3, juice: { r: 6, rate: 55, n: 4 }, heal: { r: 5.5, rate: 20, n: 2 },
  });
  u('safir', 'Safír', 'Mrazivý paprsek', 'Modrý paprsek zpomalí stroj i jeho palbu na polovinu. Dosáhne i na letadla.', {
    tier: 2, cost: 350, time: 15, hp: 640, shell: 460, arm: Arm.Heavy, pop: 2.5, speed: 2.4, turn: 3, r: 0.74, vision: 9, tall: 1.4,
    weapons: [ray(3.9, 7.4, 0.5, { tgt: Tgt.Both, cold: 1.1, m: [0, 0.9, 0], len: 0.4, skin: 'mraz' })],
  });
  u('rubin', 'Rubín', 'Světelné kopí', 'Jediný výstřel prorazí celou řadu tanků. Než se znovu rozžhaví, chvíli to trvá.', {
    tier: 2, cost: 430, time: 18, hp: 520, shell: 400, arm: Arm.Heavy, pop: 3, speed: 1.9, turn: 1.9, r: 0.76, vision: 10, tall: 1.6,
    weapons: [W({ proj: Proj.Rail, dmg: 420, type: Dmg.Rail, range: 12.6, reload: 4.6, turn: 1.5, m: [0, 1.0, 0], len: 0.8, still: true, skin: 'kopi' })],
  });
  u('aurora', 'Aurora', 'Paprsek z výšky', 'Prstenec, který visí nad bojištěm a pálí jeden cíl za druhým na zemi i ve vzduchu.', {
    tier: 2, cost: 420, time: 18, hp: 560, shell: 460, arm: Arm.Air, pop: 3, speed: 3.7, turn: 3.2, r: 0.82, nav: Nav.Air, alt: 3.0, vision: 11, tall: 0.7,
    weapons: [ray(4.9, 7.0, 1.7, { tgt: Tgt.Both, turn: 4, m: [0, -0.1, 0], len: 0.1 })],
  });
  u('bolid', 'Bolid', 'Krystalový déšť', 'Přeletí nad cílem a vysype řadu krystalů, které se tříští o zem. Na budovy a kolony.', {
    tier: 2, cost: 340, time: 15, hp: 380, shell: 300, arm: Arm.Air, pop: 2, speed: 6.1, turn: 2.1, r: 0.7, nav: Nav.Air, alt: 3.4, plane: true, vision: 10, tall: 0.6,
    weapons: [W({ proj: Proj.Bomb, dmg: 62, type: Dmg.HE, range: 1.7, reload: 4.2, burst: 5, gap: 0.13, speed: 8, splash: 1.8, turn: 0, m: [0, -0.2, 0], len: 0, sep: 0.25, skin: 'granat' })],
  });

  /* ───────────── Heavy ones ───────────── */

  u('diamant', 'Diamant', 'Odráží palbu', 'Dokud mu drží štít, vrací třetinu každého zásahu tomu, kdo střílel. Nejtvrdší věc na bojišti.', {
    tier: 3, cost: 1300, time: 36, hp: 4300, shell: 4300, arm: Arm.Heavy, pop: 8, speed: 1.55, turn: 1.8, r: 1.2, vision: 9, tall: 2.1, mirror: 0.33,
    weapons: [ray(15.5, 6.9, 0.8, { turn: 2.4, m: [0, 1.4, 0], len: 0.9 })],
  });
  u('obsidian', 'Obsidián', 'Vtáhne všechno k sobě', 'Vrhá daleko černé krystaly. Kam dopadnou, tam se země na okamžik propadne do sebe a stahuje stroje na hromadu.', {
    tier: 3, cost: 1050, time: 32, hp: 1700, shell: 1400, arm: Arm.Heavy, pop: 6, speed: 1.7, turn: 1.8, r: 1.1, vision: 9.5, tall: 1.9,
    weapons: [W({ proj: Proj.Arty, dmg: 400, type: Dmg.HE, range: 19, min: 5, reload: 5.2, speed: 13, splash: 3.0, turn: 1.6, m: [0, 1.5, 0], len: 0.7, spread: 0.7, still: true, pull: 1.7, skin: 'tma' })],
  });
  u('souhvezdi', 'Souhvězdí', 'Létající roj hvězd', 'Pomalý prstenec, ze kterého se pořád odlupují malé hvězdy. Ty létají kolem a střílejí samy.', {
    tier: 3, cost: 1150, time: 34, hp: 1850, shell: 1550, arm: Arm.Air, pop: 8, speed: 2.9, turn: 1.8, r: 1.35, nav: Nav.Air, alt: 3.4, vision: 11, tall: 1.2,
    brood: { key: 'hvezdicka', every: 2.1, max: 8 },
    weapons: [ray(7.5, 8.0, 0.9, { tgt: Tgt.Both, turn: 3, m: [0, 0, 0], len: 0.2 })],
  });
  u('hvezdicka', 'Hvězdička', 'Doprovod', 'Krouží kolem Souhvězdí a střílí po všem v okolí.', {
    cost: 16, time: 1, hp: 72, shell: 50, arm: Arm.Air, pop: 0, speed: 6.4, turn: 6, r: 0.26, nav: Nav.Air, alt: 3, vision: 8, tall: 0.25, hidden: true, wild: true,
    weapons: [bolt(15, 0.55, 4.4, { tgt: Tgt.Both, arc: 1.5, m: [0, 0, 0], len: 0.15 })],
  });
  u('kvazar', 'Kvazar', 'Úder z oblohy', 'Dlouho sbírá světlo a pak ho pošle dolů jediným zášlehem. Věž obvykle druhý nepotřebuje.', {
    tier: 3, cost: 1100, time: 33, hp: 1950, shell: 1700, arm: Arm.Air, pop: 7, speed: 2.5, turn: 1.7, r: 1.25, nav: Nav.Air, alt: 3.9, vision: 11, tall: 1.4,
    weapons: [W({ proj: Proj.Rail, dmg: 700, type: Dmg.HE, range: 10.5, reload: 4.4, turn: 1.6, m: [0, -0.4, 0], len: 0.3, skin: 'kopi' })],
  });

  /* ───────────── Giants ───────────── */

  u('monolit', 'Monolit', 'Putující obelisk', 'Nese s sebou vlastní světlo, takže u něj můžeš stavět i nechat zhmotnit celou armádu. Hlavní paprsek taví kolosy.', {
    tier: 4, cost: 5700, time: 118, hp: 16500, shell: 12500, arm: Arm.Giant, pop: 20, speed: 1.3, turn: 0.8, r: 2.1, vision: 14, tall: 5.4, giant: true, boom: 4, reach: 9,
    weapons: [
      ray(21, 12, 2.2, { tgt: Tgt.Both, turn: 1.5, m: [0, 4.2, 0], len: 0.6 }),
      bolt(92, 0.75, 9.6, { splash: 1.0, m: [0, 2.0, 1.25], len: 0.4 }),
      bolt(92, 0.75, 9.6, { splash: 1.0, m: [0, 2.0, -1.25], len: 0.4 }),
    ],
  });
  u('hvezda', 'Hvězda', 'Druhé slunce', 'Žhavá koule s trny, která visí nad bojištěm a propaluje tři cíle najednou, ve vzduchu i na zemi.', {
    tier: 4, cost: 5600, time: 116, hp: 10500, shell: 9500, arm: Arm.Giant, pop: 20, speed: 2.1, turn: 0.9, r: 2.0, nav: Nav.Air, alt: 4.6, vision: 15, tall: 3.4, giant: true, boom: 5,
    weapons: [
      ray(12, 9, 1.8, { tgt: Tgt.Both, turn: 5, m: [0, 0.3, 0], len: 1.2 }),
      ray(12, 9, 1.8, { tgt: Tgt.Both, turn: 5, m: [0, 0, 0], len: 1.2 }),
      ray(12, 9, 1.8, { turn: 5, m: [0, -0.4, 0], len: 1.2 }),
    ],
  });
  u('zula', 'Žula', 'Kamenný obr', 'Balvany, které drží pohromadě jen světlo. Drtí pěstmi, hází kusy skály, a když padne, rozpadne se na čtyři Drúzy.', {
    tier: 4, cost: 5600, time: 116, hp: 25500, shell: 6500, arm: Arm.Giant, pop: 20, speed: 1.6, turn: 1.1, r: 2.1, nav: Nav.Legs, vision: 13, tall: 4.6, giant: true, boom: 4, split: { key: 'druza', n: 4 },
    weapons: [
      W({ proj: Proj.Bullet, dmg: 600, type: Dmg.HE, range: 2.4, reload: 1.3, splash: 2.3, turn: 3, arc: 1.4, m: [1.4, 1.6, 0], len: 0.6, skin: 'pest' }),
      W({ proj: Proj.Slag, dmg: 520, type: Dmg.HE, range: 15, min: 4, reload: 4.6, speed: 12, splash: 3.0, turn: 1.4, m: [0, 3.4, 0], len: 1.0, skin: 'skala' }),
    ],
  });

  /* ───────────── Buildings ───────────── */

  b('zridlo', 'Zřídlo', 'Srdce Krystalů', 'Pramen světla. Dává základní příjem, osvětluje celou základnu a pálí na každého, kdo se přiblíží. Bez staveb hra končí.', {
    hq: true, w: 4, cost: 2500, time: 80, hp: 4400, shell: 2300, tall: 4.4, vision: 12, eye: true, income: 7, builds: ['jiskra'], tab: 'eko', hidden: true, reach: 12.5,
    weapons: [ray(11, 11, 1.2, { tgt: Tgt.Both, turn: 4, m: [0, 3.5, 0], len: 0.3 })],
  });
  b('geoda', 'Geoda', 'Příjem kovu', 'Vyroste na rudné žíle a roste dál. Po osmi minutách dává skoro třikrát víc než na začátku, takže ji nenech zničit.', {
    w: 2, cost: 175, time: 14, hp: 620, shell: 380, tall: 1.3, income: 2.55, ripen: { to: 2.4, sec: 420 }, site: Site.Ore, tab: 'eko',
  });
  b('obelisk', 'Obelisk', 'Světlo pro stavby', 'Sešleš ho kamkoli, kam zrovna vidíš. Kolem něj rostou stavby a u něj se zhmotní nové stroje. Když padne, všechno v jeho světle zhasne.', {
    w: 1, cost: 75, time: 11, hp: 420, shell: 420, tall: 2.8, vision: 10, tab: 'eko', reach: 9,
  });
  const LAND = ['jiskra', 'ametyst', 'beryl', 'topaz', 'druza', 'opal', 'granat', 'onyx', 'malachit', 'safir', 'rubin', 'diamant', 'obsidian'];
  const SKY = ['kometa', 'aurora', 'bolid', 'souhvezdi', 'kvazar'];
  b('krystalizator', 'Krystalizátor', 'Pozemní stroje', 'Pěstuje všechno, co se vznáší nízko. Hotový stroj se objeví u obelisku, který je nejblíž srazu.', {
    w: 4, cost: 340, time: 26, hp: 1250, shell: 850, tall: 2.3, builds: LAND, tab: 'vyroba',
  });
  b('krystalizator2', 'Velký krystalizátor', 'Pozemní stroje', 'Přibyl druhý prstenec. Pěstuje o třetinu rychleji.', {
    tier: 2, w: 4, cost: 620, time: 20, hp: 2000, shell: 1500, tall: 3.0, builds: LAND, pace: 1.33, tab: 'vyroba', hidden: true,
  });
  b('zenit', 'Zenit', 'Létající stroje', 'Věž, kolem které krouží rodící se hvězdy. Vypouští Komety a později těžké letce.', {
    w: 4, cost: 390, time: 30, hp: 1050, shell: 800, tall: 3.2, builds: SKY, tab: 'vyroba',
  });
  b('zenit2', 'Velký Zenit', 'Létající stroje', 'Vyrostl do výšky a pracuje o čtvrtinu rychleji.', {
    tier: 2, w: 4, cost: 760, time: 22, hp: 1700, shell: 1400, tall: 4.0, builds: SKY, pace: 1.25, tab: 'vyroba', hidden: true,
  });
  b('rezonator', 'Rezonátor', 'Rychlejší vývoj', 'Zrychlí vývoj o polovinu. Stačí jeden, další už nepomůže.', {
    tier: 2, w: 3, cost: 760, time: 46, hp: 1050, shell: 800, tall: 2.6, tab: 'vyroba',
  });
  b('kruh', 'Kamenný kruh', 'Kolosové', 'Prastaré kvádry, mezi kterými se světlo zhustí do něčeho většího než domy.', {
    tier: 4, w: 6, cost: 1500, time: 78, hp: 4200, shell: 3600, tall: 4.2, builds: ['monolit', 'hvezda', 'zula'], tab: 'vyroba',
  });

  b('strep', 'Střep', 'Proti lehkým strojům', 'Rychle střílí jehly na zem i do vzduchu. Na třetím stupni základny sám vyroste.', {
    w: 1, cost: 95, time: 10, hp: 380, shell: 280, tall: 1.5, vision: 9, tab: 'obrana',
    weapons: [W({ proj: Proj.Bullet, dmg: 9.5, type: Dmg.Bullet, range: 7.9, reload: 0.22, tgt: Tgt.Both, turn: 6, m: [0, 1.15, 0], len: 0.35, sep: 0.06, skin: 'strep' })],
  });
  b('strep2', 'Velký střep', 'Proti lehkým strojům', 'Tři hroty místo jednoho a dvojnásobná palba.', {
    tier: 2, w: 1, cost: 240, time: 12, hp: 860, shell: 700, tall: 1.9, vision: 10, tab: 'obrana', hidden: true,
    weapons: [W({ proj: Proj.Bullet, dmg: 17, type: Dmg.Bullet, range: 9.1, reload: 0.12, tgt: Tgt.Both, turn: 6, m: [0, 1.5, 0], len: 0.4, sep: 0.12, skin: 'strep' })],
  });
  b('hranol', 'Hranol', 'Proti tankům', 'Rozloží světlo do paprsku, který na jednom cíli sílí. Na třetím stupni základny sám vyroste.', {
    w: 2, cost: 205, time: 18, hp: 780, shell: 640, tall: 2.0, vision: 10.5, tab: 'obrana',
    weapons: [ray(4.6, 9.4, 2.0, { turn: 2.8, m: [0, 1.6, 0], len: 0.3 })],
  });
  b('hranol2', 'Velký hranol', 'Proti tankům a kolosům', 'Větší prizma, delší dostřel a paprsek, který se rozžhaví až na trojnásobek.', {
    tier: 2, w: 2, cost: 500, time: 18, hp: 1700, shell: 1500, tall: 2.7, vision: 12, tab: 'obrana', hidden: true,
    weapons: [ray(7.6, 10.9, 2.3, { turn: 2.6, m: [0, 2.2, 0], len: 0.35 })],
  });
  b('zablesk', 'Záblesk', 'Proti letadlům', 'Osvítí oblohu salvou jehel, která zraní celou formaci. Na zem nestřílí.', {
    w: 2, cost: 165, time: 15, hp: 560, shell: 460, tall: 1.8, vision: 12, tab: 'obrana',
    weapons: [W({ proj: Proj.Flak, dmg: 30, type: Dmg.HE, range: 11.5, reload: 0.45, splash: 1.6, tgt: Tgt.Air, turn: 5, m: [0, 1.4, 0], len: 0.4, sep: 0.2, skin: 'strep' })],
  });
  b('zablesk2', 'Velký záblesk', 'Proti letadlům', 'Vypouští navádějící střepy, které dostihnou i bombardér vysoko nad základnou.', {
    tier: 2, w: 2, cost: 430, time: 16, hp: 1100, shell: 950, tall: 2.3, vision: 16, tab: 'obrana', hidden: true,
    weapons: [W({ proj: Proj.Missile, dmg: 130, type: Dmg.Missile, range: 16.5, reload: 1.9, burst: 2, gap: 0.25, speed: 21, splash: 1.0, tgt: Tgt.Air, turn: 3, m: [0, 1.9, 0], len: 0.3, sep: 0.3, skin: 'strep' })],
  });
  b('cedic', 'Čedič', 'Kamenná zeď', 'Šestiboké sloupy, které vyrostou ze země. Vlastní stroje se nad nimi přenesou, nepřítel ne. Táhni prstem a postavíš celou řadu.', {
    w: 1, cost: 20, time: 4, hp: 1250, tall: 1.5, vision: 2, wall: true, gate: true, tab: 'obrana',
  });
  b('achat', 'Achát', 'Dobíjí štíty kolem', 'Studna světla. Strojům i stavbám v dosahu dobíjí štíty rychleji, než je stačí prostřílet, a zaceluje praskliny.', {
    tier: 2, w: 2, cost: 480, time: 28, hp: 850, shell: 900, tall: 1.6, vision: 8, tab: 'obrana', juice: { r: 8, rate: 115, n: 6 }, heal: { r: 7.5, rate: 40, n: 3 },
  });
  b('cocka', 'Čočka', 'Dálkový paprsek', 'Zaostří světlo na cíl daleko před základnou. Mimo dohled potřebuje průzkum, ale nikdy nemine.', {
    tier: 2, w: 3, cost: 980, time: 46, hp: 1300, shell: 1000, tall: 2.8, vision: 11, tab: 'obrana',
    weapons: [ray(6.6, 22, 2.0, { min: 5, turn: 1.4, m: [0, 2.1, 0], len: 0.6 })],
  });
  b('zatmeni', 'Zatmění', 'Zastaví čas', 'Kdekoli na mapě ztmaví kruh země a všechno nepřátelské v něm na dvanáct vteřin znehybní. Stroje, věže i kolosové.', {
    tier: 4, w: 4, cost: 2600, time: 100, hp: 2500, shell: 2000, tall: 3.8, sup: 'zatmeni', charge: 165, shot: 800, tab: 'vyroba',
  });
}
