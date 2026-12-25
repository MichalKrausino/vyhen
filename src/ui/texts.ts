// Wording shared by several screens: short names for buttons, facts about machines, card icons.
import { Arm, DMG_TABLE, Def, Nav, Tgt } from '../sim/defs.js';
import type { IconName } from './dom.js';

const SHORT: Record<string, string> = {
  geo: 'Geotermální', parni: 'Parní', fuze: 'Fúzní', kulomet: 'Kulomet', rotak: 'Rotační', plamen: 'Plamenná', delo: 'Dělo', dvojdelo: 'Dvojité dělo', prurazna: 'Průrazná',
  flak: 'Flak', raketova: 'Rakety', balvan: 'Baterie', kopule: 'Štít', kancelar: 'Kancelář', ocelzed: 'Ocelová zeď', dul2: 'Hlubinný důl', letecka: 'Základna', pristav: 'Přístav',
};
export const short = (d: Def): string => SHORT[d.key] ?? d.name;

/** Accusative for "Přestavět na …". */
export const TABS: readonly { k: string; name: string; ic: IconName }[] = [
  { k: 'stroje', name: 'Stroje', ic: 'tank' },
  { k: 'eko', name: 'Zdroje', ic: 'kov' },
  { k: 'vyroba', name: 'Výroba', ic: 'dilna' },
  { k: 'obrana', name: 'Obrana', ic: 'vez' },
  { k: 'zbrane', name: 'Zbraně', ic: 'raketa' },
];

export const CARD_IC: Record<string, IconName> = {
  palba: 'cil', vysadek: 'raketa', emp: 'proud', opravy: 'oprava', druzice: 'oko', stit: 'drzet', nalet: 'letadlo', ocel: 'tank', hlavne: 'vez', motor: 'rychle', vrty: 'kov',
  serie: 'dilna', beton: 'drzet', srot: 'rozebrat', dalka: 'cil', generatory: 'proud', kolos: 'hvezda', kridla: 'letadlo', veterani: 'hvezda', stavari: 'stavba',
};
export const CARD_SHORT: Record<string, string> = { palba: 'Přepad', vysadek: 'Výsadek', emp: 'Puls', opravy: 'Opravy', druzice: 'Družice', stit: 'Štít', nalet: 'Nálet' };

/** Damage per second against each armour class. */
export function dps(d: Def): number[] {
  return [0, 1, 2, 3, 4].map(a => d.weapons.reduce((s, w) => {
    if (!(w.tgt & (a === Arm.Air ? Tgt.Air : Tgt.Ground))) return s;
    return s + ((w.dmg * w.burst) / (w.reload + (w.burst - 1) * w.gap)) * DMG_TABLE[w.type][a];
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
export const moves = (d: Def): string => d.nav === Nav.Air ? 'létá' : d.nav === Nav.Naval ? 'jen po vodě' : d.nav === Nav.Hover ? 'i přes vodu a strusku' : d.nav === Nav.Legs ? 'přeleze útesy' : 'po zemi';
export const DIFFS: readonly { name: string; desc: string }[] = [
  { name: 'Lehká', desc: 'Soupeř přemýšlí pomaleji a má o 30 % menší příjem.' },
  { name: 'Střední', desc: 'Stejný příjem jako ty, reaguje s malým zpožděním.' },
  { name: 'Těžká', desc: 'Stejný příjem jako ty a hraje naplno.' },
  { name: 'Brutální', desc: 'Hraje naplno a má navíc o 30 % vyšší příjem.' },
];
export const SURV: readonly { name: string; desc: string }[] = [
  { name: 'Lehká', desc: 'Vlny jsou o 30 % menší.' },
  { name: 'Střední', desc: 'Základní síla vln.' },
  { name: 'Těžká', desc: 'Vlny jsou o 35 % větší.' },
  { name: 'Brutální', desc: 'Vlny jsou o 80 % větší a kolosů chodí víc.' },
];
