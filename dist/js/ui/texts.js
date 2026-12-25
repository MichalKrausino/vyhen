// Wording shared by several screens: short names for buttons, facts about machines, card icons.
import { DMG_TABLE } from '../sim/defs.js';
const SHORT = {
    geo: 'Geotermální', parni: 'Parní', fuze: 'Fúzní', kulomet: 'Kulomet', rotak: 'Rotační', plamen: 'Plamenná', delo: 'Dělo', dvojdelo: 'Dvojité dělo', prurazna: 'Průrazná',
    flak: 'Flak', raketova: 'Rakety', balvan: 'Baterie', kopule: 'Štít', kancelar: 'Kancelář', ocelzed: 'Ocelová zeď', dul2: 'Hlubinný důl', letecka: 'Základna', pristav: 'Přístav',
};
export const short = (d) => SHORT[d.key] ?? d.name;
/** Accusative for "Přestavět na …". */
export const TABS = [
    { k: 'stroje', name: 'Stroje', ic: 'tank' },
    { k: 'eko', name: 'Zdroje', ic: 'kov' },
    { k: 'vyroba', name: 'Výroba', ic: 'dilna' },
    { k: 'obrana', name: 'Obrana', ic: 'vez' },
    { k: 'zbrane', name: 'Zbraně', ic: 'raketa' },
];
export const CARD_IC = {
    palba: 'cil', vysadek: 'raketa', emp: 'proud', opravy: 'oprava', druzice: 'oko', stit: 'drzet', nalet: 'letadlo', ocel: 'tank', hlavne: 'vez', motor: 'rychle', vrty: 'kov',
    serie: 'dilna', beton: 'drzet', srot: 'rozebrat', dalka: 'cil', generatory: 'proud', kolos: 'hvezda', kridla: 'letadlo', veterani: 'hvezda', stavari: 'stavba',
};
export const CARD_SHORT = { palba: 'Přepad', vysadek: 'Výsadek', emp: 'Puls', opravy: 'Opravy', druzice: 'Družice', stit: 'Štít', nalet: 'Nálet' };
/** Damage per second against each armour class. */
export function dps(d) {
    return [0, 1, 2, 3, 4].map(a => d.weapons.reduce((s, w) => {
        if (!(w.tgt & (a === 4 /* Arm.Air */ ? 2 /* Tgt.Air */ : 1 /* Tgt.Ground */)))
            return s;
        return s + ((w.dmg * w.burst) / (w.reload + (w.burst - 1) * w.gap)) * DMG_TABLE[w.type][a];
    }, 0));
}
export const ARMS = ['Lehké', 'Těžké', 'Kolosy', 'Stavby', 'Letadla'];
const AGAINST = ['lehkým strojům', 'těžkým strojům', 'kolosům', 'stavbám', 'letadlům'];
/** What it is good and bad against, judged by its own average. */
export function versus(d) {
    const v = dps(d), g = [], b = [], on = v.filter(x => x > 0), m = on.reduce((a, x) => a + x, 0) / Math.max(1, on.length);
    if (!on.length)
        return { good: [], bad: [] };
    v.forEach((x, i) => { if (x > m * 1.12)
        g.push(AGAINST[i]);
    else if (x < m * 0.62)
        b.push(AGAINST[i]); });
    if (on.length === 1)
        return { good: [AGAINST[v.findIndex(x => x > 0)]], bad: ['všemu ostatnímu'] };
    return { good: g.slice(0, 3), bad: b.slice(0, 3) };
}
export const reach = (d) => Math.max(0, ...d.weapons.map(w => w.range));
export const ARMOR = ['lehký', 'těžký', 'kolos', 'stavba', 'letadlo'];
export const moves = (d) => d.nav === 4 /* Nav.Air */ ? 'létá' : d.nav === 2 /* Nav.Naval */ ? 'jen po vodě' : d.nav === 1 /* Nav.Hover */ ? 'i přes vodu a strusku' : d.nav === 3 /* Nav.Legs */ ? 'přeleze útesy' : 'po zemi';
export const DIFFS = [
    { name: 'Lehká', desc: 'Soupeř přemýšlí pomaleji a má o 30 % menší příjem.' },
    { name: 'Střední', desc: 'Stejný příjem jako ty, reaguje s malým zpožděním.' },
    { name: 'Těžká', desc: 'Stejný příjem jako ty a hraje naplno.' },
    { name: 'Brutální', desc: 'Hraje naplno a má navíc o 30 % vyšší příjem.' },
];
export const SURV = [
    { name: 'Lehká', desc: 'Vlny jsou o 30 % menší.' },
    { name: 'Střední', desc: 'Základní síla vln.' },
    { name: 'Těžká', desc: 'Vlny jsou o 35 % větší.' },
    { name: 'Brutální', desc: 'Vlny jsou o 80 % větší a kolosů chodí víc.' },
];
