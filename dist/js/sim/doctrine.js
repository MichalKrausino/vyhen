// Command level: every promotion offers three cards. Some are passive, some are powers with a cooldown.
import { atan2, cos, dist, sin } from '../core/math.js';
import { KEY, TECH, TPS } from './defs.js';
export const baseMods = () => ({
    dmg: [1, 1, 1, 1, 1, 1, 1, 1, 1], rate: 1, hpV: 1, hpB: 1, hpA: 1, hpG: 1, spd: 1, spdA: 1, dmgA: 1, ore: 1, build: 1, prod: 1,
    power: 1, shield: 1, rT: 1, rA: 1, loot: 0, scrap: 1, costG: 1, volt: 1, vets: false, regen: false,
});
export const CARDS = [
    { key: 'palba', name: 'Dělostřelecký přepad', desc: 'Šest vteřin granátů na označené místo.', cd: 110, r: 5.5 },
    { key: 'vysadek', name: 'Výsadek', desc: 'Z oběžné dráhy dopadne četa tanků. Pozdější úrovně posílají těžší stroje.', cd: 170, r: 4 },
    { key: 'emp', name: 'Elektromagnetický puls', desc: 'Na osm vteřin vypne nepřátelské stroje i věže a oslabí štíty.', cd: 140, r: 6.5 },
    { key: 'opravy', name: 'Opravný roj', desc: 'Během deseti vteřin opraví vše v kruhu skoro o polovinu.', cd: 95, r: 7 },
    { key: 'druzice', name: 'Průzkumná družice', desc: 'Na dvacet vteřin odhalí velkou oblast.', cd: 45, r: 16 },
    { key: 'stit', name: 'Nouzový štít', desc: 'Rozprostře kopuli, která osmnáct vteřin drží palbu.', cd: 130, r: 6 },
    { key: 'nalet', name: 'Kobercový nálet', desc: 'Bombardéry vysypou pás bomb směrem od tvé základny.', cd: 150, r: 3 },
    { key: 'ocel', name: 'Kalená ocel', desc: 'Pozemní stroje a lodě vydrží o 15 % víc.', cd: 0, r: 0 },
    { key: 'hlavne', name: 'Přehřáté hlavně', desc: 'Všechny zbraně střílí o 12 % rychleji.', cd: 0, r: 0 },
    { key: 'motor', name: 'Turbodiesel', desc: 'Pozemní stroje jezdí o 15 % rychleji.', cd: 0, r: 0 },
    { key: 'vrty', name: 'Hluboké vrty', desc: 'Doly vynášejí o 20 % víc kovu.', cd: 0, r: 0 },
    { key: 'serie', name: 'Sériová výroba', desc: 'Dílny, letiště a loděnice vyrábí o 30 % rychleji.', cd: 0, r: 0 },
    { key: 'beton', name: 'Železobeton', desc: 'Stavby a věže vydrží o 30 % víc.', cd: 0, r: 0 },
    { key: 'srot', name: 'Sběrači šrotu', desc: 'Vraky dají o 75 % víc kovu a část ceny zničeného stroje dostaneš hned.', cd: 0, r: 0 },
    { key: 'dalka', name: 'Dlouhé hlavně', desc: 'Věže a dělostřelectvo dostřelí o 12 % dál.', cd: 0, r: 0 },
    { key: 'generatory', name: 'Záložní generátory', desc: 'Elektrárny dají o 35 % víc proudu.', cd: 0, r: 0 },
    { key: 'kolos', name: 'Kolosální projekt', desc: 'Kolosy jsou o čtvrtinu levnější a o 12 % odolnější.', cd: 0, r: 0 },
    { key: 'kridla', name: 'Letecká škola', desc: 'Letadla mají o 15 % silnější zbraně, trup i motor.', cd: 0, r: 0 },
    { key: 'veterani', name: 'Veteráni', desc: 'Nové stroje vyjíždějí se zkušenou posádkou.', cd: 0, r: 0 },
    { key: 'stavari', name: 'Mistři stavaři', desc: 'Stavby i přestavby jdou o 35 % rychleji.', cd: 0, r: 0 },
].map((c, i) => ({ ...c, id: i }));
export const CARD = Object.fromEntries(CARDS.map(c => [c.key, c.id]));
/** Command points needed for each promotion (metal value of destroyed enemies). */
export const LEVELS = [700, 2200, 5000, 9500, 16500, 27000, 42000];
export function applyCards(m, cards, techs) {
    const all = (f, ...t) => { for (const k of t)
        m.dmg[k] *= f; };
    for (const c of cards)
        switch (CARDS[c].key) {
            case 'ocel':
                m.hpV *= 1.15;
                break;
            case 'hlavne':
                m.rate *= 1.12;
                break;
            case 'motor':
                m.spd *= 1.15;
                break;
            case 'vrty':
                m.ore *= 1.2;
                break;
            case 'serie':
                m.prod *= 1.3;
                break;
            case 'beton':
                m.hpB *= 1.3;
                break;
            case 'srot':
                m.scrap *= 1.75;
                m.loot += 0.12;
                break;
            case 'dalka':
                m.rT *= 1.12;
                m.rA *= 1.12;
                break;
            case 'generatory':
                m.power *= 1.35;
                break;
            case 'kolos':
                m.costG *= 0.75;
                m.hpG *= 1.12;
                break;
            case 'kridla':
                m.hpA *= 1.15;
                m.dmgA *= 1.15;
                m.spdA *= 1.1;
                break;
            case 'veterani':
                m.vets = true;
                break;
            case 'stavari':
                m.build *= 1.35;
                break;
        }
    const t = (k) => (techs & (1 << TECH[k])) !== 0;
    if (t('tvrdokov'))
        all(1.15, 0 /* Dmg.Bullet */, 1 /* Dmg.Shell */, 2 /* Dmg.HE */, 3 /* Dmg.Missile */, 7 /* Dmg.Rail */);
    if (t('pancir'))
        m.hpV *= 1.15;
    if (t('samooprava'))
        m.regen = true;
    if (t('zamerovac'))
        m.rT *= 1.15;
    if (t('supravodic')) {
        m.shield *= 1.25;
        m.volt *= 1.25;
        all(1.25, 6 /* Dmg.Arc */, 4 /* Dmg.Laser */);
    }
    if (t('turbina'))
        m.spd *= 1.12;
}
export function offerCards(w, p) {
    const free = CARDS.filter(c => !p.cards.includes(c.id)), out = [];
    const act = p.cards.filter(c => CARDS[c].cd > 0).length;
    // The first two promotions always include a power.
    if (act < 2) {
        const a = free.filter(c => c.cd > 0);
        out.push(a[w.rng.int(a.length)].id);
    }
    while (out.length < 3) {
        const c = free[w.rng.int(free.length)].id;
        if (!out.includes(c))
            out.push(c);
    }
    p.offer = out;
}
export function usePower(w, p, card, x, y) {
    const i = p.cards.indexOf(card), c = CARDS[card];
    if (i < 0 || !c.cd || p.cd[i] > 0)
        return;
    if (c.key === 'vysadek' && !w.nav.nearest(x, y, 0 /* Nav.Ground */, p.team, 4))
        return;
    p.cd[i] = c.cd * TPS;
    const sec = { palba: 6, vysadek: 2.6, emp: 1.2, opravy: 10, druzice: 20, stit: 18, nalet: 2.4 };
    const t = Math.round(sec[c.key] * TPS);
    const z = { k: c.key, x, y, r: c.r, t, t0: t, owner: p.id, team: p.team, hp: 5200, a: atan2(y - p.sy, x - p.sx), n: p.lvl };
    w.zones.push(z);
    w.emit(24 /* EK.Power */, x, y, w.nav.height(x, y), card, z.a, 0, p.id, c.r);
    if (c.key === 'emp') {
        for (const e of w.around(x, y, c.r + 3)) {
            if (e.team === p.team || w.edge(e, x, y) > c.r)
                continue;
            e.emp = (e.def.giant ? 4 : 8) * TPS;
            e.sh *= 0.35;
        }
    }
}
function drop(w, z, x, y, high, T, dmg, splash, k) {
    const tz = w.nav.height(x, y);
    const s = {
        k, id: w.nextId++, x, y, z: tz + high, px: x, py: y, pz: tz + high, sx: x - cos(z.a) * high * 0.35, sy: y - sin(z.a) * high * 0.35, sz: tz + high,
        tx: x, ty: y, tz, vx: 0, vy: 0, vz: 0, t: 0, T, tgt: 0, air: false, owner: z.owner, team: z.team, src: 0, def: KEY.balvan.id, wi: 0,
        dmg, type: 2 /* Dmg.HE */, splash, burn: 0, inc: 0, arc: 0, dead: false,
    };
    s.x = s.sx;
    s.y = s.sy;
    w.shots.push(s);
}
export function powersTick(w) {
    for (const p of w.players)
        for (let i = 0; i < p.cd.length; i++)
            if (p.cd[i] > 0)
                p.cd[i]--;
    let n = 0;
    for (const z of w.zones) {
        z.t--;
        const el = z.t0 - z.t;
        if (z.k === 'palba' && el > 20 && el % 4 === 0) {
            const a = w.rng.next() * 6.283, r = Math.sqrt(w.rng.next()) * z.r;
            drop(w, z, z.x + cos(a) * r, z.y + sin(a) * r, 20, 15, 165, 2.0, 2 /* Proj.Arty */);
        }
        else if (z.k === 'nalet' && el > 14 && el % 2 === 0) {
            const f = ((el - 14) / (z.t0 - 14)) * 2 - 1, s = (w.rng.next() - 0.5) * 2.6;
            drop(w, z, z.x + cos(z.a) * f * 8.5 - sin(z.a) * s, z.y + sin(z.a) * f * 8.5 + cos(z.a) * s, 5, 11, 210, 2.2, 7 /* Proj.Bomb */);
        }
        else if (z.k === 'opravy' && z.t % 5 === 0) {
            for (const e of w.around(z.x, z.y, z.r + 2.5))
                if (e.team === z.team && e.build >= 1 && w.edge(e, z.x, z.y) <= z.r)
                    e.hp = Math.min(e.hpm, e.hp + (e.hpm * 0.45) / 40);
        }
        else if (z.k === 'vysadek' && z.t === 0) {
            const list = z.n >= 5 ? ['golem', 'kovadlina', 'kovadlina', 'ostnac'] : z.n >= 3 ? ['kovadlina', 'kovadlina', 'kladivo', 'kladivo', 'dikobraz'] : ['kladivo', 'kladivo', 'kladivo', 'kladivo', 'dikobraz'];
            list.forEach((k, i) => {
                const a = (i / list.length) * 6.283, q = w.nav.nearest(z.x + cos(a) * 2.2, z.y + sin(a) * 2.2, KEY[k].nav, z.team, 6);
                if (!q)
                    return;
                const e = w.spawn(KEY[k], z.owner, q.x, q.y, z.a);
                w.emit(33 /* EK.Hot */, e.x, e.y, e.z, 1, 0, e.id, z.owner);
                for (const o of w.around(e.x, e.y, 1.6))
                    if (o.team !== z.team && !o.def.b)
                        w.hurt(o, 160, 2 /* Dmg.HE */, null, z.owner);
            });
        }
        if (z.t > 0)
            w.zones[n++] = z;
    }
    w.zones.length = n;
}
export const inRange = dist;
