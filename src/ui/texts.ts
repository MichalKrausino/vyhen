// Wording shared by several screens: short names for buttons, facts about machines, icons of skills.
import { Arm, DMG_TABLE, Def, KEY, Nav, Tgt } from '../sim/defs.js';
import { IconName, num } from './dom.js';

const SHORT: Record<string, string> = {
  geo: 'Geotermální', parni: 'Parní', fuze: 'Fúzní', kulomet: 'Kulomet', rotak: 'Rotační', plamen: 'Plamenná', delo: 'Dělo', dvojdelo: 'Dvojité dělo', prurazna: 'Průrazná',
  flak: 'Flak', raketova: 'Rakety', balvan: 'Baterie', kopule: 'Štít', kancelar: 'Kancelář', ocelzed: 'Ocelová zeď', dul2: 'Hlubinný důl', letecka: 'Základna', pristav: 'Přístav',
  sosak2: 'Hluboký', sosak3: 'Obří sosák', lihen2: 'Velká líheň', kridelna2: 'Velká křídelna', komnata: 'Komnata', zihadlo2: 'Velké žihadlo', bodlak2: 'Velký bodlák', sirna: 'Sirná jáma',
  krystalizator: 'Krystalizátor', krystalizator2: 'Velký krystal.', zenit2: 'Velký Zenit', kruh: 'Kruh', strep2: 'Velký střep', hranol2: 'Velký hranol', zablesk2: 'Velký záblesk',
  hrebikomet2: 'Hřebíkomet II', strepomet2: 'Střepomet II', garaz2: 'Velká garáž', krypta2: 'Velká krypta',
};
export const short = (d: Def): string => SHORT[d.key] ?? d.name;

/** Accusative for "Přestavět na …". */
export const TABS: readonly { k: string; name: string; ic: IconName }[] = [
  { k: 'stroje', name: 'Stroje', ic: 'tank' },
  { k: 'eko', name: 'Zdroje', ic: 'kov' },
  { k: 'vyroba', name: 'Výroba', ic: 'dilna' },
  { k: 'obrana', name: 'Obrana', ic: 'vez' },
  { k: 'vyvoj', name: 'Vývoj', ic: 'strom' },
];

/** Icons of what commanders can do. */
export const SKILL_IC: Readonly<Record<string, IconName>> = {
  uder: 'buchar', vyhen: 'zar', pancire: 'drzet', rytmus: 'rychle', dilna: 'oprava', nalet: 'letadlo', tavba: 'zar',
  skok: 'skok', snuska: 'vejce', past: 'vir', smecka: 'hejno', krev: 'srdce', hlad: 'kusadla', mracno: 'mracno',
  prulet: 'skok', klenba: 'drzet', odrazy: 'stepy', zare: 'paprsek', ohnisko: 'cil', nova: 'hvezda', cas: 'cas',
  hak: 'hak', vstavejte: 'lebka', mlha: 'duch', prevozne: 'kov', dech: 'rez', lod: 'lod', umrlcizvon: 'zvon',
};

/** Damage per second against each armour class. */
export function dps(d: Def): number[] {
  return [0, 1, 2, 3, 4].map(a => d.weapons.reduce((s, w) => {
    if (!(w.tgt & (a === Arm.Air ? Tgt.Air : Tgt.Ground))) return s;
    return s + ((w.dmg * w.burst * (1 + w.ramp)) / (w.kami ? 1 : w.reload + (w.burst - 1) * w.gap)) * DMG_TABLE[w.type][a];
  }, 0));
}
export const ARMS = ['Lehké', 'Těžké', 'Kolosy', 'Stavby', 'Letadla'];
const AGAINST = ['lehkým strojům', 'těžkým strojům', 'kolosům', 'stavbám', 'letadlům'];

/** What it is good and bad against, judged by its own average. */
export function versus(d: Def): { good: string[]; bad: string[] } {
  const v = dps(d), g: string[] = [], b: string[] = [], on = v.filter(x => x > 0), m = on.reduce((a, x) => a + x, 0) / Math.max(1, on.length);
  if (!on.length) return { good: [], bad: [] };
  v.forEach((x, i) => { if (x > m * 1.12) g.push(AGAINST[i]); else if (x < m * 0.62) b.push(AGAINST[i]); });
  if (on.length === 1) return { good: [AGAINST[v.findIndex(x => x > 0)]], bad: ['všemu ostatnímu'] };
  return { good: g.slice(0, 3), bad: b.slice(0, 3) };
}
export const reach = (d: Def): number => Math.max(0, ...d.weapons.map(w => w.range));
export const ARMOR = ['lehký', 'těžký', 'kolos', 'stavba', 'letadlo'];
export const moves = (d: Def): string => d.nav === Nav.Air ? 'létá' : d.nav === Nav.Naval ? 'jen po vodě' : d.nav === Nav.Hover ? 'i přes vodu a strusku' : d.nav === Nav.Legs ? 'přeleze útesy' : d.nav === Nav.Drill ? 'i skrz skálu' : 'po zemi';
const BROOD: Record<string, string> = { mina: 'miny', moucha: 'drony', blecha: 'Blechy', larva: 'Larvy', muska: 'mušky', hvezdicka: 'hvězdy' };
const dec = (v: number): string => String(v).replace('.', ',');
/** What makes a machine special, in rows for its card. */
export const extras = (d: Def): [string, string][] => {
  const o: [string, string][] = [], w = d.weapons.find(q => q.emp || q.cold);
  if (d.litter > 1) o.push(d.race === 1 ? ['Vylíhne se najednou', String(d.litter)] : ['Jedna objednávka', d.litter + ' stroje']);
  if (d.brood) o.push([d.brood.key === 'mina' ? 'Klade' : 'Sám vyrábí', BROOD[d.brood.key] + ', nejvýš ' + d.brood.max]);
  if (d.shell) o.push(['Štít', num(d.shell) + ', dobíjí se sám']);
  if (d.mirror) o.push(['Vrací', 'třetinu zásahu']);
  if (d.blink) o.push(['Skočí na', d.blink.r + ' polí, jednou za ' + d.blink.cd + ' s']);
  if (d.split) o.push(['Rozpadne se na', d.split.n + '× ' + KEY[d.split.key].name]);
  if (d.juice) o.push(['Dobíjí štíty', d.juice.n + ' najednou']);
  if (d.ripen) o.push(['Doroste za ' + Math.round(d.ripen.sec / 60) + ' minut', 'na ' + dec(Math.round(d.ripen.to * 10) / 10) + 'násobek']);
  if (d.weapons.some(q => q.pull)) o.push(['Stahuje', 'stroje k sobě']);
  if (d.weapons.some(q => q.ramp >= 1)) o.push(['Paprsek zesílí', dec(1 + Math.max(...d.weapons.map(q => q.ramp))) + '×']);
  if (d.raise) o.push(['Křísí vraky', d.raise.n > 1 ? 'až ' + d.raise.n + ' najednou' : 'do ' + dec(d.raise.r) + ' polí']);
  if (d.again) o.push(['Vstane znovu', 'jednou, za ' + d.again.after + ' s']);
  if (d.soul) o.push(['Chytá duše', 'nejvýš ' + d.soul.max]);
  if (d.awe) o.push(['Strach kolem', 'palba o ' + Math.round((1 - d.awe.k) * 100) + ' % pomalejší']);
  if (d.mist < 1) o.push(['Z kulek a raket projde', Math.round((1 - d.mist) * 100) + ' %']);
  if (d.crash) o.push(['Po sestřelení', 'vybuchne pod sebou']);
  if (d.weapons.some(q => q.hook)) o.push(['Přitáhne cíl', 'o ' + dec(Math.round(Math.max(...d.weapons.map(q => q.hook)))) + ' pole']);
  if (d.weapons.some(q => q.rust >= 1)) o.push(['Zásah rezaví', dec(Math.round(Math.max(...d.weapons.map(q => q.rust)))) + ' s']);
  if (d.weapons.some(q => q.scrap)) o.push(['Po dopadu zůstane', 'vrak s kovem']);
  if (d.grind) o.push(['Mele vraky na kov', 'do ' + dec(d.grind.r) + ' polí']);
  if (d.bulge) o.push(['Sebranými vraky roste', 'až ' + dec(1 + d.bulge.hp) + '×']);
  else if (d.maw) o.push(d.race === 3 && !d.weapons.length ? ['Sbírá vraky', 'a mění je na kov'] : ['Žere vraky', 'a hojí se jimi']);
  if (d.reach) o.push([d.race === 1 ? 'Vosk kolem' : 'Světlo kolem', dec(d.reach) + ' polí']);
  if (d.stealth) o.push(['Vidět je na', d.stealth + ' pole']);
  if (d.sniff) o.push(['Odhalí miny na', d.sniff + ' polí']);
  if (d.heal) o.push([d.race === 1 ? 'Léčí' : d.race === 2 ? 'Zaceluje' : d.race === 3 ? 'Záplatuje' : 'Opravuje', d.heal.n + ' najednou']);
  if (w?.emp) o.push(['Vypne cíl na', String(w.emp).replace('.', ',') + ' s']);
  if (w?.cold) o.push(['Zpomalí cíl', 'na polovinu']);
  return o;
};
export const DIFFS: readonly { name: string; desc: string }[] = [
  { name: 'Klidná', desc: 'Deset minut nikdo nezaútočí a pak přijíždějí jen malé skupinky. Na rozkoukání.' },
  { name: 'Lehká', desc: 'První útok přijde po šesti minutách. Soupeř si drží menší armádu než ty.' },
  { name: 'Střední', desc: 'První útok po čtyřech minutách. Tlačí pravidelně a časem přijede s těžkými stroji.' },
  { name: 'Těžká', desc: 'Útočí už ve třetí minutě, přepadá doly a poškozené stroje si šetří.' },
  { name: 'Brutální', desc: 'Hraje naplno bez omezení a má o 15 % vyšší příjem než ty.' },
];
export const SURV: readonly { name: string; desc: string }[] = [
  { name: 'Klidná', desc: 'Malé vlny s dlouhými přestávkami. Na první máš přes čtyři minuty.' },
  { name: 'Lehká', desc: 'Menší vlny a dost času mezi nimi.' },
  { name: 'Střední', desc: 'Bez pořádné obrany se neobejdeš.' },
  { name: 'Těžká', desc: 'Velké vlny z několika stran a jen krátké přestávky.' },
  { name: 'Brutální', desc: 'Obrovské vlny, víc kolosů a žádný oddech.' },
];
