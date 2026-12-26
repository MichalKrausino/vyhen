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
add('vrtani', 'Hluboké vrty', 'Doly vynášejí o 20 % víc kovu.', [], m => { m.ore *= 1.2; });
add('sber', 'Sběrači šrotu', 'Vraky dají dvojnásobek kovu a část ceny zničeného stroje dostaneš hned.', [], m => { m.scrap *= 2; m.loot += 0.12; });
add('letskola', 'Letecká akademie', 'Letadla mají o 18 % silnější zbraně i trup.', [], m => { m.hpA *= 1.18; m.dmgA *= 1.18; });
add('forsaz', 'Přídavné spalování', 'Letadla létají o 22 % rychleji, takže útočí častěji.', [], m => { m.spdA *= 1.22; });
add('pozorovatelny', 'Letecký průzkum', 'Odemkne Radar. Letadla i stroje vidí o čtvrtinu dál.', ['radar'], m => { m.eye *= 1.25; });
add('lodocel', 'Lodní ocel', 'Lodě a vznášedla vydrží o 25 % víc.', [], m => { m.hpN *= 1.25; });
/* The Swarm */
add('chitin', 'Dvojitý chitin', 'Pozemní druhy vydrží o 18 % víc.', [], m => { m.hpV *= 1.18; });
add('kusadla', 'Ostrá kusadla', 'Kousnutí, klepeta i rohy zraní o 24 % víc.', [], m => { m.dmg[Dmg.Bite] *= 1.24; });
add('leptadlo', 'Hustší žíravina', 'Kyselina zraní o desetinu víc a louže vydrží o 60 % déle.', [], m => { m.dmg[Dmg.Acid] *= 1.1; m.pool *= 1.6; });
add('feromony', 'Feromony', 'Pozemní druhy běhají o 18 % rychleji.', [], m => { m.spd *= 1.18; });
add('hojivost', 'Hojivá krev', 'Všechno, co zrovna nebojuje, se samo hojí.', [], m => { m.regen = true; });
add('zravost', 'Žravost', 'Z vraků má Roj dvojnásobek kovu a zahojí se o ně dvakrát víc.', [], m => { m.glut *= 2; });
add('zlatyvosk', 'Zlatý vosk', 'Vosk sahá o třetinu dál, hojí dvakrát rychleji a stavby vydrží o 20 % víc.', [], m => { m.reach *= 1.33; m.wax *= 2; m.hpB *= 1.2; });
add('koreny', 'Hluboké kořeny', 'Sosáky dávají o 30 % víc kovu.', [], m => { m.ore *= 1.3; });
add('plodnost', 'Plodnost', 'Všechno se líhne o 40 % rychleji.', [], m => { m.prod *= 1.4; });
add('instinkt', 'Instinkt', 'Nové druhy se líhnou zkušené: víc zraní a víc vydrží.', [], m => { m.vets = true; });
add('krovky', 'Tvrdé krovky', 'Létající druhy mají o 18 % silnější ostny i tělo.', [], m => { m.hpA *= 1.18; m.dmgA *= 1.18; });
add('povetru', 'Po větru', 'Létající druhy letí o 22 % rychleji, takže útočí častěji.', [], m => { m.spdA *= 1.22; });
add('ostny', 'Dlouhé ostny', 'Věže a minomety dostřelí o 14 % dál.', [], m => { m.rT *= 1.14; m.rA *= 1.14; });
add('nory', 'Nory', 'Kdo z pozemních druhů stojí, zahrabe se. Soupeř ho uvidí, až když na něj skoro šlápne.', [], m => { m.hide = true; });

/* The Crystals */
add('cistota', 'Čisté světlo', 'Paprsky a čepele pálí o 18 % víc.', [], m => { m.dmg[Dmg.Laser] *= 1.18; });
add('hrany', 'Ostré hrany', 'Střepy, krystaly i světelná kopí zraní o 18 % víc.', [], m => { for (const k of guns) m.dmg[k] *= 1.18; });
add('ohnisko', 'Ohnisko', 'Věže a dělostřelectvo dosáhnou o 16 % dál.', [], m => { m.rT *= 1.16; m.rA *= 1.16; });
add('proudeni', 'Proudění', 'Štíty se začnou dobíjet už po třech vteřinách a plní se o polovinu rychleji.', [], m => { m.lag *= 0.6; m.flow *= 1.5; });
add('silnestity', 'Silné štíty', 'Štíty strojů udrží o 30 % víc.', [], m => { m.guard *= 1.3; });
add('tristeni', 'Tříštění', 'Z každé Drúzy zbude o Střípek víc a Střípky vydrží o polovinu víc.', [], m => { m.chips += 1; });
add('zrani', 'Rychlé zrání', 'Geody dorostou za polovinu času a dávají o 12 % víc.', [], m => { m.ripe *= 2; m.ore *= 1.12; });
add('rezonance', 'Rezonance', 'Krystalizátory a Zenity pracují o 40 % rychleji.', [], m => { m.prod *= 1.4; });
add('krok', 'Bez tření', 'Pozemní stroje se vznášejí o 18 % rychleji.', [], m => { m.spd *= 1.18; });
add('druhyskok', 'Všichni skáčou', 'Opál skáče dvakrát častěji a přeskočit k cíli se naučí i Ametyst a Beryl.', [], m => { m.hop = true; m.pause *= 0.5; });
add('pamet', 'Paměť krystalu', 'Nové stroje si pamatují staré bitvy: víc zraní a víc vydrží.', [], m => { m.vets = true; });
add('jiskreni', 'Hvězdný prach', 'Létající stroje mají o 18 % silnější zbraně i trup.', [], m => { m.hpA *= 1.18; m.dmgA *= 1.18; });
add('slunecnivitr', 'Sluneční vítr', 'Létající stroje letí o 22 % rychleji, takže útočí častěji.', [], m => { m.spdA *= 1.22; });
add('silnepole', 'Silné pole', 'Světlo obelisků sahá o čtvrtinu dál a štíty staveb udrží o polovinu víc.', [], m => { m.reach *= 1.25; m.guardB *= 1.5; });
add('tvrdykamen', 'Tvrdý kámen', 'Stavby a věže vydrží o 35 % víc.', [], m => { m.hpB *= 1.35; });

/* The Rust */
add('zaplaty', 'Další vrstva plechu', 'Pozemní stroje vydrží o 18 % víc.', [], m => { m.hpV *= 1.18; });
add('hreby', 'Kalené hřeby', 'Hřebíky, granáty, sudy i háky zraní o 18 % víc.', [], m => { for (const k of guns) m.dmg[k] *= 1.18; });
add('hladovarez', 'Hladová rez', 'Rez užírá stroje i stavby o 70 % rychleji a žíravina zraní o 12 % víc.', [], m => { m.rot *= 1.7; m.dmg[Dmg.Acid] *= 1.12; });
add('bdeni', 'Dlouhé bdění', 'Vzkříšené stroje se rozpadají skoro dvakrát pomaleji.', [], m => { m.stay *= 1.8; });
add('silamrtvych', 'Síla mrtvých', 'Vzkříšené stroje mají o 45 % víc síly a vstávají o třetinu rychleji.', [], m => { m.wake *= 1.45; m.bell *= 1.33; });
add('nafta', 'Černá nafta', 'Pozemní stroje jezdí o 18 % rychleji.', [], m => { m.spd *= 1.18; });
add('vykup', 'Výkup šrotu', 'Z vraků máš o 45 % víc kovu a část ceny zničeného stroje dostaneš hned.', [], m => { m.glut *= 1.45; m.loot += 0.06; });
add('valce', 'Ostré válce', 'Drtiče dávají o 22 % víc kovu.', [], m => { m.ore *= 1.22; });
add('smeny', 'Noční směny', 'Garáže a Krypty pracují o 40 % rychleji.', [], m => { m.prod *= 1.4; });
add('baleni', 'Rychlé balení', 'Tahače jezdí o polovinu rychleji, stavby se skládají a rozkládají dvakrát rychleji a vydrží o 15 % víc.', [], m => { m.haul *= 1.5; m.build *= 1.6; m.hpB *= 1.15; });
add('pametnici', 'Pamětníci', 'Nové stroje už něco pamatují: víc zraní a víc vydrží.', [], m => { m.vets = true; });
add('mlha', 'Hustá mlha', 'Přízraky a letadla mají o 18 % silnější zbraně i trup.', [], m => { m.hpA *= 1.18; m.dmgA *= 1.18; });
add('pruvan', 'Průvan', 'Přízraky a letadla letí o 22 % rychleji, takže útočí častěji.', [], m => { m.spdA *= 1.22; });
add('dlouhehlavne', 'Nastavené hlavně', 'Věže, Dýmáky a Katapulty dostřelí o 14 % dál.', [], m => { m.rT *= 1.14; m.rA *= 1.14; });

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
  open: ['kovadlina'], text: 'Hned dostaneš těžký tank Kovadlina a pozemní stroje vydrží o čtvrtinu víc.', mod: m => { m.hpV *= 1.25; },
}, [['prubojnik', 'salamandr', 'kobra'], ['pancir', 'tvrdokov', 'polni', 'motor', 'veterani'], ['buldok', 'golem', 'pavouk'], ['triglav', 'svarog']]);
path(0, 'prumysl', 'Průmysl', 'Víc kovu než kdokoli jiný', 'Doly vynášejí víc a stroje sypeš po desítkách.', 'Jednotlivé stroje moc nevydrží a začátek je slabší.', {
  open: ['bagr', 'blecha'], text: 'Doly vynášejí o 10 % víc. Odemkne Blechy a Bagr, který staví třikrát rychleji.', mod: m => { m.ore *= 1.1; },
}, [['rosomak', 'petarda', 'namraza'], ['tavirna', 'linky', 'vrtani', 'sber'], ['ul', 'kudlanka', 'golem'], ['jaga', 'veles', 'krtek']]);
path(0, 'nebe', 'Nebe', 'Útok shora', 'Letadla přeletí hory, vodu i zdi a udeří, kam si vybereš.', 'Dobrá protiletadlová obrana je sestřelí po desítkách.', {
  open: ['letiste', 'vazka', 'sokol'], text: 'Odemkne Letiště, vrtulník Vážka a stíhač Sokol. Letadla vydrží o čtvrtinu víc.', mod: m => { m.hpA *= 1.25; },
}, [['krkavec', 'srsen', 'lisaj'], ['letskola', 'forsaz', 'pozorovatelny'], ['cmelak', 'sup'], ['perun', 'stribog']]);
path(0, 'palba', 'Palba', 'Zničit soupeře dřív, než dojede', 'Dělostřelectvo a rakety dostřelí ze všech nejdál.', 'Zblízka se neubrání, potřebuje krytí.', {
  open: ['hmozdir'], text: 'Odemkne Hmoždíř. Dělostřelectvo dostřelí o 12 % dál a granáty zraní taky o 12 % víc.', mod: m => { m.rA *= 1.12; m.dmg[Dmg.HE] *= 1.12; },
}, [['perlik', 'rejnok', 'ostnac'], ['baterie', 'dalka2', 'nabijece'], ['hrom', 'ul', 'sup'], ['radegast', 'morana']]);
path(0, 'pevnost', 'Pevnost', 'Základna, o kterou si soupeř vyláme zuby', 'Věže, štíty a miny drží území samy a nestojí místo v armádě.', 'Dobývá pomalu, vyhrává trpělivostí.', {
  open: ['opravna', 'rotak', 'plamen', 'dvojdelo', 'prurazna', 'raketova', 'zed', 'brana'], text: 'Věže můžeš hned povyšovat, stojí o 30 % míň a všechny stavby vydrží o pětinu víc.', mod: m => { m.hpB *= 1.2; m.costT *= 0.7; },
}, [['stitonos', 'jezek', 'ostnac'], ['kopule', 'bleskojem', 'baterie', 'zelezobeton'], ['buldok', 'hrom', 'pavouk'], ['svarog', 'slunovrat', 'krtek']]);
path(0, 'more', 'Moře', 'Kdo má vodu, má i pobřeží', 'Lodě jsou silné, daleko střílejí a na suchu je nikdo nedožene.', 'Hluboko do vnitrozemí nedosáhnou.', {
  open: ['lodenice', 'stika', 'rejnok'], text: 'Odemkne Loděnici, hlídkový člun Štika a vznášedlo Rejnok. Co jezdí po vodě, vydrží o 15 % víc.', mod: m => { m.hpN *= 1.15; },
}, [['jeseter', 'uhor'], ['lodocel', 'dalka2', 'nabijece'], ['sumec', 'hrom'], ['vodnik', 'radegast']], true);

path(1, 'krunyr', 'Krunýř', 'Těžcí brouci v první řadě', 'Nejodolnější druhy Roje. Co se dostane až k nepříteli, to ho rozdrtí.', 'Musí na dosah. Letadla a děla je střílejí cestou.', {
  open: ['rohac'], text: 'Hned se ti líhnou Roháči. Pozemní druhy vydrží o čtvrtinu víc a běží o 6 % rychleji.', mod: m => { m.hpV *= 1.25; m.spd *= 1.06; },
}, [['stir', 'stonozka', 'hrobarik'], ['chitin', 'kusadla', 'hojivost', 'feromony'], ['nosorozik', 'skarab'], ['san', 'kralovna']]);
path(1, 'hejno', 'Hejno', 'Zavalit je počtem', 'Nejlevnější armáda ze všech. Mrtvé nahradíš dřív, než je soupeř spočítá.', 'Plameny, blesky a granáty ho kosí po desítkách.', {
  open: ['larva'], text: 'Odemkne Larvy, které se líhnou po šesti, a všechno se líhne o 15 % rychleji.', mod: m => { m.prod *= 1.15; },
}, [['klistek', 'stonozka', 'hrobarik'], ['plodnost', 'zravost', 'feromony', 'instinkt'], ['skarab', 'nosorozik'], ['kralovna', 'san', 'rojnice']]);
path(1, 'kridla', 'Křídla', 'Útok ze vzduchu', 'Letci obletí hory, vodu i zdi a zmizí dřív, než přijede pomoc.', 'Dobrá protiletadlová obrana je srazí po desítkách.', {
  open: ['kridelna', 'vosa', 'komar'], text: 'Odemkne Křídelnu, Vosy a Komáry. Létající druhy vydrží o 16 % víc.', mod: m => { m.hpA *= 1.16; },
}, [['svetluska', 'ovad'], ['krovky', 'povetru', 'plodnost'], ['mura', 'trubec'], ['martinac', 'kralovna']]);
path(1, 'jed', 'Jed', 'Leptat z dálky', 'Kyselina prožere pancíř i zdi a louže drží soupeře od těla.', 'Střelci moc nevydrží a potřebují krytí.', {
  open: ['prskavec'], text: 'Odemkne Prskavce a louže kyseliny leptají o pětinu déle.', mod: m => { m.pool *= 1.2; },
}, [['stir', 'sklipkan', 'klistek'], ['leptadlo', 'ostny', 'sirna'], ['skarab', 'mura'], ['martinac', 'san', 'rojnice']]);
path(1, 'podzemi', 'Podzemí', 'Vyrazit tam, kde je nikdo nečeká', 'Podhrabou se pod útesy a čekají schovaní v zemi. Soupeř si není jistý ničím.', 'V otevřené bitvě na velké armády nestačí.', {
  open: ['krtonozka', 'pavucinec'], text: 'Odemkne Krtonožku, která projde skálou, a Pavučinec. Vosk sahá o pětinu dál a pozemní druhy vydrží o desetinu víc.', mod: m => { m.reach *= 1.2; m.hpV *= 1.1; },
}, [['klistek', 'sklipkan', 'stonozka'], ['nory', 'zlatyvosk', 'koreny'], ['nosorozik', 'skarab'], ['san', 'rojnice']]);

path(2, 'zare', 'Záře', 'Paprsek, který sílí', 'Čím déle svítí na jeden cíl, tím víc pálí. Tanky, věže i kolosové se před ním taví.', 'Na hejna levných strojů je pomalá.', {
  open: ['topaz'], text: 'Hned dostaneš Topaz a všechny paprsky pálí o pětinu víc.', mod: m => { m.dmg[Dmg.Laser] *= 1.2; },
}, [['rubin', 'safir', 'malachit'], ['cistota', 'cocka', 'proudeni'], ['diamant', 'kvazar', 'obsidian'], ['hvezda', 'monolit', 'zatmeni']]);
path(2, 'ozvena', 'Ozvěna', 'Kdo padne, ten se rozdělí', 'Armáda se drobí, ale nemizí. Z každé ztráty zůstane něco, co bojuje dál.', 'Úlomky jsou slabé a plošné zbraně je zametou.', {
  open: ['druza'], text: 'Odemkne Drúzu, která se po zničení rozpadne na tři Střípky. Stroje rostou o čtvrtinu rychleji.', mod: m => { m.prod *= 1.25; },
}, [['granat', 'onyx', 'malachit'], ['tristeni', 'zrani', 'rezonance', 'hrany'], ['obsidian', 'diamant'], ['zula', 'hvezda']]);
path(2, 'skok', 'Skok', 'Být tam dřív, než si všimnou', 'Přeskočí obranu, udeří do zad a zmizí, než přijede pomoc.', 'V dlouhém čelním boji prohrává.', {
  open: ['opal'], text: 'Odemkne Opál, který se přenese přímo k cíli. Pozemní stroje jsou o 6 % rychlejší a všechny štíty udrží o 22 % víc.', mod: m => { m.spd *= 1.06; m.guard *= 1.22; },
}, [['onyx', 'safir', 'rubin'], ['krok', 'druhyskok', 'pamet', 'silnestity'], ['kvazar', 'diamant'], ['monolit', 'zula']]);
path(2, 'nebesa', 'Nebesa', 'Hvězdy nad bojištěm', 'Letci se štíty přežijí první salvu a na oblohu se dostane jen málokdo.', 'Každá ztráta bolí, jsou drazí.', {
  open: ['zenit', 'kometa'], text: 'Odemkne Zenit a Kometu. Létající stroje vydrží o 5 % víc.', mod: m => { m.hpA *= 1.05; },
}, [['aurora', 'bolid'], ['jiskreni', 'slunecnivitr', 'proudeni'], ['souhvezdi', 'kvazar'], ['hvezda', 'monolit']]);
path(2, 'bazalt', 'Bazalt', 'Kámen, který se nedá prolomit', 'Stavby se štíty, které Achát dobíjí rychleji, než je soupeř stíhá prostřílet.', 'Na útok zbývá málo.', {
  open: ['achat', 'cedic'], text: 'Odemkne Achát, který dobíjí štíty kolem sebe, a čedičovou zeď. Věže stojí o 15 % míň a stavby vydrží o 10 % víc.', mod: m => { m.hpB *= 1.1; m.costT *= 0.85; },
}, [['malachit', 'granat', 'safir'], ['silnepole', 'cocka', 'ohnisko', 'tvrdykamen'], ['obsidian', 'diamant'], ['zula', 'zatmeni', 'monolit']]);

path(3, 'hrbitov', 'Hřbitov', 'Kdo padl, ten vstane', 'Každá bitva mu armádu přidává. Soupeř ho musí porazit dvakrát.', 'Bez vraků pod nohama je slabý, začátek musí ustát.', {
  open: ['kostlivec'], text: 'Hned dostaneš Kostlivce, který po zničení sám vstane. Vzkříšené stroje mají o pětinu víc síly a vydrží o čtvrtinu déle.', mod: m => { m.wake *= 1.2; m.stay *= 1.25; },
}, [['strasak', 'harpuna', 'pila'], ['bdeni', 'silamrtvych', 'zvonice', 'pametnici'], ['umiracek', 'drtikol'], ['kostej', 'soudnyden']]);
path(3, 'koroze', 'Koroze', 'Počkat, až se rozpadnou', 'Rez užírá procenta síly, takže nejvíc bolí ty největší. Tanky, věže i kolosy.', 'Na hejna levných strojů a na štíty ze světla nestačí.', {
  open: ['rezavec'], text: 'Odemkne Rezavce a rez užírá všechno o třetinu rychleji.', mod: m => { m.rot *= 1.33; },
}, [['dymak', 'harpuna', 'pila'], ['hladovarez', 'katapult', 'dlouhehlavne'], ['mrakota', 'drtikol'], ['moloch', 'kostej']]);
path(3, 'kocovnici', 'Kočovníci', 'Základna na kolech', 'Udeří, sbalí stavby a zmizí. Nikdy nevíš, odkud přijede příště.', 'V dlouhé přestřelce s těžkými tanky prohrává.', {
  open: ['retezak'], text: 'Odemkne Řetězáka. Tahače jezdí o třetinu rychleji a pozemní stroje jsou o 6 % rychlejší.', mod: m => { m.haul *= 1.33; m.spd *= 1.06; },
}, [['harpuna', 'dymak', 'pila'], ['baleni', 'nafta', 'smeny'], ['vlecnak', 'drtikol'], ['holandan', 'moloch', 'soudnyden']]);
path(3, 'prizraky', 'Přízraky', 'Co nejde zastřelit', 'Kulky a rakety jimi z velké části proletí a z padlých vylétají duše.', 'Oheň, blesky a paprsky je rozežene.', {
  open: ['krypta', 'bludicka'], text: 'Odemkne Kryptu a Bludičky. Přízraky a letadla vydrží o 15 % víc.', mod: m => { m.hpA *= 1.15; },
}, [['lucerna', 'vrakoplan'], ['mlha', 'pruvan', 'smeny'], ['mrakota', 'umiracek'], ['holandan', 'kostej']]);
path(3, 'srotiste', 'Šrotiště', 'Všechno se dá znovu použít', 'Nejvíc kovu z každého vraku a stroje, které jím rostou.', 'Rozjíždí se pomalu a potřebuje, aby se bojovalo.', {
  open: ['slatanina'], text: 'Odemkne Slátaninu, která roste s každým vrakem. Z vraků máš o čtvrtinu víc kovu a z žil o 5 %.', mod: m => { m.glut *= 1.25; m.ore *= 1.05; },
}, [['pila', 'dymak', 'strasak'], ['vykup', 'valce', 'zaplaty', 'hreby'], ['drtikol', 'vlecnak'], ['moloch', 'kostej']]);

export const PATHS: readonly Path[] = paths;
export const PATH: Readonly<Record<string, Path>> = Object.fromEntries(paths.map(p => [p.key, p]));

/* ───────────── Races ───────────── */

/** Which building or machine plays which part. Lists go from the smallest to the largest; an empty one does not exist for the race. */
export interface Cast {
  mine: readonly string[]; land: readonly string[]; air: readonly string[]; sea: readonly string[];
  plant: string; geo: string; fusion: string; melt: string; office: string; hall: string; node: string;
  /** Small gun, cannon, anti-aircraft, and what else defends. */
  mg: readonly string[]; gun: readonly string[]; flak: readonly string[]; shield: string; mend: string; radar: string; arty: string; arc: string; anti: string; walls: readonly string[];
  supers: readonly string[]; scout: readonly string[];
  /** Collects wrecks by itself. */
  scav: string;
}
/** Words that differ from race to race. */
export interface Say {
  /** Mines in the accusative. */
  mines: string;
  /** How a giant comes out, before its name. */
  born: string;
  /** Button that finds an idle worker, and what to do when there is none. */
  worker: string; noWorker: string;
  /** Tab with machines, their plural forms, and how to get the first ones. */
  kinds: string; unit: readonly [string, string, string]; make: string;
  ranks: readonly [string, string, string];
  /** Why a building cannot stand outside of its ground. */
  turf: string;
}
export interface Race {
  id: number;
  key: string;
  name: string;
  motto: string;
  /** What is different about it, in three short points. */
  points: readonly string[];
  hq: string; /** Empty when nobody builds: the player only shows where. */ worker: string; mine: string; factory: string;
  /** Machines everybody starts with. */
  crew: readonly string[];
  /** Needs electricity. */
  power: boolean;
  /** How buildings come up: builders weld them together, a worker only plants them and they grow by themselves, they appear wherever the player points, or a truck brings them ready-made. */
  way: 'stavi' | 'roste' | 'sama' | 'veze';
  /** Buildings stand only on ground covered by `Def.reach`; mines are the exception. */
  turf: boolean;
  /** Buildings go dark when they lose that ground, mines too. */
  fade: boolean;
  /** The one building that can stand anywhere the player sees. */
  beacon: string;
  /** New machines appear at the beacon nearest to the gathering point. */
  warp: boolean;
  cast: Cast;
  /** Opened by the level of the base, from the first one on. */
  base: readonly (readonly string[])[];
  /** Buildings that rebuild themselves for free: from, to, at which level of the base. */
  grow: Readonly<Record<string, { to: string; at: number }>>;
  /** Directions a newcomer starts with; the others open one by one after battles. */
  start: readonly string[];
  /** Machines that the power "Výsadek" sends, for low, middle and high ranks. */
  drop: readonly (readonly string[])[];
  /** Machines that may sit in a supply crate, by how long the match runs. */
  loot: readonly (readonly string[])[];
  say: Say;
}
export const RACES: readonly Race[] = [
  {
    id: 0, key: 'hut', name: 'Huť', motto: 'Lidé oceli a ohně',
    points: ['Tanky, děla a silné věže na každou situaci.', 'Stavitelé staví ručně, a když jich přijde víc, jde to rychleji.', 'Všechno pohání elektřina. Bez ní výroba i štíty stojí.'],
    hq: 'velitelstvi', worker: 'mravenec', mine: 'dul', factory: 'dilna', crew: ['mravenec', 'mravenec', 'mravenec'], power: true, way: 'stavi', turf: false, fade: false, beacon: '', warp: false,
    cast: {
      mine: ['dul', 'dul2', 'dul3'], land: ['dilna', 'strojirna', 'zbrojovka'], air: ['letiste', 'letecka'], sea: ['lodenice', 'pristav'],
      plant: 'parni', geo: 'geo', fusion: 'fuze', melt: 'tavirna', office: 'kancelar', hall: 'kolosarna', node: '',
      mg: ['kulomet', 'rotak', 'plamen'], gun: ['delo', 'dvojdelo', 'prurazna'], flak: ['flak', 'raketova'], shield: 'kopule', mend: 'opravna', radar: 'radar', arty: 'balvan', arc: 'bleskojem', anti: 'destnik', walls: ['zed', 'brana', 'opravna'],
      supers: ['morana', 'slunovrat', 'krtek'], scout: ['cvrcek', 'vazka'], scav: '',
    },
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
    drop: [['kladivo', 'kladivo', 'kladivo', 'kladivo', 'dikobraz'], ['kovadlina', 'kovadlina', 'kladivo', 'kladivo', 'dikobraz'], ['golem', 'kovadlina', 'kovadlina', 'ostnac']],
    loot: [['rosomak', 'salamandr', 'kobra', 'namraza', 'perlik', 'prubojnik', 'ostnac', 'kovadlina'], ['golem', 'kudlanka', 'hrom', 'ul', 'pavouk', 'kovadlina', 'kobra'], ['buldok', 'golem', 'hrom', 'ul', 'pavouk', 'kudlanka']],
    say: {
      mines: 'doly', born: 'Z kolosárny vyjíždí', worker: 'Stavitel', noWorker: 'Nemáš žádného stavitele. Vyrob ho ve Velitelství.',
      kinds: 'Stroje', unit: ['stroj', 'stroje', 'strojů'], make: 'Bojové stroje vyrábí Dílna. Postav ji v záložce Výroba.', ranks: ['Zkušená posádka', 'Veteráni', 'Elita'], turf: '',
    },
  },
  {
    id: 1, key: 'roj', name: 'Roj', motto: 'Živé stroje z rohoviny a vosku',
    points: ['Líhne se po několika kusech, je levný, rychlý a kouše zblízka.', 'Stavby jen zasadíš a rostou samy, ale jen na vosku kolem základny.', 'Žádná elektřina. Vraky žere a hojí se jimi.'],
    hq: 'hnizdo', worker: 'delnice', mine: 'sosak', factory: 'lihen', crew: ['delnice', 'delnice', 'delnice'], power: false, way: 'roste', turf: true, fade: false, beacon: '', warp: false,
    cast: {
      mine: ['sosak', 'sosak2', 'sosak3'], land: ['lihen', 'lihen2', 'lihen3'], air: ['kridelna', 'kridelna2'], sea: [],
      plant: '', geo: '', fusion: '', melt: '', office: 'komnata', hall: 'kolebka', node: 'voskovka',
      mg: ['zihadlo', 'zihadlo2'], gun: ['plivnik', 'plivnik2'], flak: ['bodlak', 'bodlak2'], shield: '', mend: '', radar: '', arty: 'sirna', arc: 'pavucinec', anti: '', walls: ['trni'],
      supers: ['rojnice'], scout: ['saranc', 'vosa'], scav: '',
    },
    base: [
      ['delnice', 'saranc', 'skvor', 'knezice', 'sosak', 'voskovka', 'lihen', 'zihadlo', 'plivnik', 'bodlak'],
      ['komnata', 'trni'],
      [],
      [],
      [],
    ],
    grow: {
      lihen: { to: 'lihen2', at: 2 }, lihen2: { to: 'lihen3', at: 4 }, kridelna: { to: 'kridelna2', at: 3 }, sosak: { to: 'sosak2', at: 3 }, sosak2: { to: 'sosak3', at: 5 },
      zihadlo: { to: 'zihadlo2', at: 3 }, plivnik: { to: 'plivnik2', at: 3 }, bodlak: { to: 'bodlak2', at: 3 },
    },
    start: ['krunyr', 'hejno', 'kridla'],
    drop: [['skvor', 'skvor', 'skvor', 'skvor', 'knezice', 'knezice'], ['rohac', 'rohac', 'skvor', 'skvor', 'knezice'], ['nosorozik', 'rohac', 'rohac']],
    loot: [['stir', 'stonozka', 'sklipkan', 'rohac', 'krtonozka', 'hrobarik'], ['nosorozik', 'skarab', 'stir', 'rohac', 'stonozka'], ['nosorozik', 'skarab']],
    say: {
      mines: 'sosáky', born: 'Z Kolébky se vylíhl kolos', worker: 'Dělnice', noWorker: 'Nemáš žádnou dělnici. Vylíhne se v Hnízdě.',
      kinds: 'Druhy', unit: ['tvor', 'tvorové', 'tvorů'], make: 'Bojovníky líhne Líheň. Zasaď ji v záložce Výroba.', ranks: ['Zkušený', 'Veterán', 'Elita'], turf: 'Tady není vosk. Rozšíří ho Voskovka.',
    },
  },
  {
    id: 2, key: 'krystaly', name: 'Krystaly', motto: 'Minerály, které myslí',
    points: ['Všechno má štít ze světla, který se mezi souboji sám dobije. Strojů je málo a jsou drahé.', 'Žádní stavitelé. Ukážeš místo ve světle obelisku a stavba tam vykrystalizuje.', 'Nové stroje se zhmotní u obelisku nejblíž srazu. Geody dávají tím víc kovu, čím jsou starší.'],
    hq: 'zridlo', worker: '', mine: 'geoda', factory: 'krystalizator', crew: ['jiskra', 'jiskra', 'ametyst'], power: false, way: 'sama', turf: true, fade: true, beacon: 'obelisk', warp: true,
    cast: {
      mine: ['geoda'], land: ['krystalizator', 'krystalizator2'], air: ['zenit', 'zenit2'], sea: [],
      plant: '', geo: '', fusion: '', melt: '', office: 'rezonator', hall: 'kruh', node: 'obelisk',
      mg: ['strep', 'strep2'], gun: ['hranol', 'hranol2'], flak: ['zablesk', 'zablesk2'], shield: '', mend: 'achat', radar: '', arty: 'cocka', arc: '', anti: '', walls: ['cedic'],
      supers: ['zatmeni'], scout: ['jiskra'], scav: '',
    },
    base: [
      ['jiskra', 'ametyst', 'beryl', 'geoda', 'obelisk', 'krystalizator', 'strep', 'hranol', 'zablesk'],
      ['rezonator', 'cedic'],
      [],
      [],
      [],
    ],
    grow: {
      krystalizator: { to: 'krystalizator2', at: 3 }, zenit: { to: 'zenit2', at: 3 }, strep: { to: 'strep2', at: 3 }, hranol: { to: 'hranol2', at: 3 }, zablesk: { to: 'zablesk2', at: 3 },
    },
    start: ['zare', 'ozvena', 'nebesa'],
    drop: [['ametyst', 'ametyst', 'beryl'], ['topaz', 'ametyst', 'ametyst'], ['diamant', 'ametyst']],
    loot: [['topaz', 'druza', 'opal', 'safir', 'onyx', 'granat'], ['diamant', 'obsidian', 'topaz', 'rubin', 'druza'], ['diamant', 'obsidian']],
    say: {
      mines: 'geody', born: 'Z Kamenného kruhu vystoupil kolos', worker: '', noWorker: '',
      kinds: 'Stroje', unit: ['krystal', 'krystaly', 'krystalů'], make: 'Bojové stroje pěstuje Krystalizátor. Postav ho v záložce Výroba.', ranks: ['Zkušený', 'Veterán', 'Elita'], turf: 'Sem světlo nedosáhne. Přidej blíž Obelisk.',
    },
  },
  {
    id: 3, key: 'rez', name: 'Rez', motto: 'Vraky, které zase vstaly',
    points: ['Padlé stroje obou stran křísí a posílá zpátky do boje. Čím větší bitva, tím víc jich má.', 'Stavby přijedou hotové na tahači. Kdykoli je sbalíš a odvezeš jinam.', 'Vraky mele na kov. Jeho zbraně nechávají na nepříteli rez, která ho užírá dál.'],
    hq: 'vrakoviste', worker: '', mine: 'drtic', factory: 'garaz', crew: ['hyena', 'hyena', 'krysa', 'krysa'], power: false, way: 'veze', turf: false, fade: false, beacon: '', warp: false,
    cast: {
      mine: ['drtic', 'drtic2'], land: ['garaz', 'garaz2'], air: ['krypta', 'krypta2'], sea: [],
      plant: '', geo: '', fusion: '', melt: '', office: 'pitevna', hall: 'kostnice', node: '',
      mg: ['hrebikomet', 'hrebikomet2'], gun: ['hlaven', 'hlaven2'], flak: ['strepomet', 'strepomet2'], shield: '', mend: 'zaplatovna', radar: '', arty: 'katapult', arc: 'zvonice', anti: '', walls: ['barikada', 'zaplatovna'],
      supers: ['soudnyden'], scout: ['krysa', 'bludicka'], scav: 'hyena',
    },
    base: [
      ['hyena', 'krysa', 'plechac', 'hrebik', 'pohrebak', 'drtic', 'garaz', 'hrebikomet', 'hlaven', 'strepomet'],
      ['pitevna', 'barikada', 'zaplatovna'],
      [],
      [],
      [],
    ],
    grow: {
      garaz: { to: 'garaz2', at: 3 }, krypta: { to: 'krypta2', at: 3 }, drtic: { to: 'drtic2', at: 3 }, hrebikomet: { to: 'hrebikomet2', at: 3 }, hlaven: { to: 'hlaven2', at: 3 }, strepomet: { to: 'strepomet2', at: 3 },
    },
    start: ['hrbitov', 'koroze', 'prizraky'],
    drop: [['plechac', 'plechac', 'plechac', 'plechac', 'pohrebak'], ['kostlivec', 'kostlivec', 'rezavec', 'pohrebak'], ['drtikol', 'kostlivec', 'pohrebak']],
    loot: [['kostlivec', 'rezavec', 'retezak', 'harpuna', 'slatanina', 'pila'], ['drtikol', 'vlecnak', 'kostlivec', 'umiracek', 'pila'], ['drtikol', 'vlecnak', 'umiracek']],
    say: {
      mines: 'drtiče', born: 'Z Kostnice vychází', worker: '', noWorker: '',
      kinds: 'Stroje', unit: ['stroj', 'stroje', 'strojů'], make: 'Bojové stroje stlouká Garáž. Postav ji v záložce Výroba.', ranks: ['Zkušený', 'Veterán', 'Legenda'], turf: '',
    },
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

/** Does he get both alternatives of this step? */
export const twin = (p: Player, which: number, row: number): boolean => which === 0 && row <= 2 && !!p.gift.twin;
/** What a step costs him. */
export const stepCost = (p: Player, which: number, row: number): { cost: number; time: number } => { const c = COSTS[which][row]; return p.m.costD === 1 ? c : { cost: Math.round(c.cost * p.m.costD), time: c.time }; };
/** Everything developed so far, in the order of the trees. */
export function owned(p: Player): number[] {
  const o: number[] = [];
  if (p.main >= 0) { o.push(PATHS[p.main].root.id); p.got.forEach((a, i) => { o.push(p.tree[i][a]); if (twin(p, 0, i + 1)) o.push(p.tree[i][1 - a]); }); }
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
  if (w.cfg.mode === 'preziti') R.cast.walls.forEach(on);
  let big = false;
  for (const i of p.perks) for (const k of PERKS[i].open) { on(k); if (KEY[k].giant) big = true; }
  if (big) on(R.cast.hall);
}

/** The step in work: where, what, how much it costs. */
export function devOf(p: Player): { perk: Perk; cost: number; time: number } | null {
  if (p.devW < 0) return null;
  const row = nextRow(p, p.devW);
  if (row < 0) return null;
  return { perk: PERKS[(p.devW ? p.tree2 : p.tree)[row - 1][p.devA]], ...stepCost(p, p.devW, row) };
}
/** Speed of development: the office and laboratories held on the map. */
export const devRate = (w: World, p: Player): number => (1 + (p.has(RACES[p.race].cast.office) ? LAB_BOOST : 0) + w.labsOf(p.team) * 0.35) * p.wit;
