// Mixed armies of equal price against each other: node test/smes.mjs faze=1 budget=4000. Cell = share of A left minus share of B left.
import { World } from '../dist/js/sim/world.js';
import { KEY } from '../dist/js/sim/defs.js';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.split('=')[1] : d; };
const budget = +arg('budget', 4000), reps = +arg('reps', 2);
// name: [key, share of the price]…
const ARM = {
  1: { hut: { zaklad: 'kladivo 8 dikobraz 1', rychly: 'cvrcek 3 kladivo 6', ocel: 'kovadlina 6 kladivo 3 dikobraz 1', prumysl: 'blecha 4 kladivo 5 dikobraz 1', nebe: 'vazka 5 sokol 1 kladivo 4', palba: 'hmozdir 5 kladivo 5', more: 'rejnok 6 kladivo 4' },
    roj: { zaklad: 'skvor 8 knezice 1', rychly: 'saranc 3 skvor 6', krunyr: 'rohac 6 skvor 3 knezice 1', hejno: 'larva 5 skvor 4 knezice 1', kridla: 'vosa 5 komar 1 skvor 4', jed: 'prskavec 5 skvor 5', podzemi: 'krtonozka 6 skvor 3 knezice 1' },
    rez: { zaklad: 'plechac 8 hrebik 1 pohrebak 1', rychly: 'krysa 3 plechac 5 pohrebak 1', hrbitov: 'kostlivec 6 plechac 2 pohrebak 2', koroze: 'rezavec 6 plechac 3 pohrebak 1', kocovnici: 'retezak 6 plechac 3 pohrebak 1', prizraky: 'bludicka 6 plechac 4 pohrebak 1', srotiste: 'slatanina 6 plechac 3 pohrebak 1' },
    kry: { zaklad: 'ametyst 8 beryl 1', rychly: 'jiskra 3 ametyst 6', zare: 'topaz 6 ametyst 3 beryl 1', ozvena: 'druza 6 ametyst 3 beryl 1', skok: 'opal 6 ametyst 3 beryl 1', nebesa: 'kometa 6 ametyst 4' } },
  2: { hut: { ocel: 'kovadlina 3 prubojnik 3 salamandr 2 kladivo 2 dikobraz 1', ocel2: 'kovadlina 5 kobra 3 ostnac 1 dikobraz 1', prumysl: 'rosomak 5 blecha 2 petarda 1 kladivo 2 dikobraz 1', nebe: 'srsen 4 krkavec 2 kladivo 3 dikobraz 1', palba: 'perlik 3 hmozdir 2 ostnac 2 kladivo 4', pevnost: 'stitonos 2 kladivo 5 jezek 1 dikobraz 1' },
    roj: { krunyr: 'rohac 5 stir 3 skvor 2 knezice 1', krunyr2: 'rohac 4 stonozka 4 knezice 1', hejno: 'larva 3 klistek 2 stonozka 2 skvor 2 knezice 1', kridla: 'svetluska 3 ovad 3 vosa 1 skvor 3 knezice 1', jed: 'prskavec 4 sklipkan 2 skvor 3 knezice 1', podzemi: 'krtonozka 4 klistek 1 sklipkan 2 skvor 2 knezice 1' },
    rez: { hrbitov: 'kostlivec 5 strasak 1 plechac 2 pohrebak 2 hrebik 1', hrbitov2: 'kostlivec 4 harpuna 3 pohrebak 2 hrebik 1', koroze: 'rezavec 5 dymak 3 pohrebak 1 hrebik 1', koroze2: 'rezavec 4 pila 4 pohrebak 1 hrebik 1', kocovnici: 'retezak 5 harpuna 3 pohrebak 1 hrebik 1', prizraky: 'bludicka 4 lucerna 2 vrakoplan 2 plechac 3', srotiste: 'slatanina 5 pila 2 dymak 2 pohrebak 1 hrebik 1' },
    kry: { zare: 'topaz 4 rubin 3 ametyst 2 beryl 1', zare2: 'topaz 4 safir 2 malachit 1 ametyst 2 beryl 1', ozvena: 'druza 5 granat 3 ametyst 2 beryl 1', ozvena2: 'druza 5 onyx 3 malachit 1 beryl 1', skok: 'opal 5 onyx 3 ametyst 2 beryl 1', skok2: 'opal 5 rubin 2 safir 2 beryl 1', nebesa: 'aurora 5 bolid 2 kometa 2 ametyst 2', bazalt: 'granat 3 malachit 2 ametyst 5 beryl 1' } },
  3: { hut: { ocel: 'buldok 5 kovadlina 3 ostnac 1', ocel2: 'golem 4 kovadlina 3 ostnac 1', prumysl: 'kudlanka 4 rosomak 4 dikobraz 1', nebe: 'cmelak 5 srsen 2 kladivo 3', palba: 'hrom 3 perlik 2 kovadlina 3 ostnac 1', pevnost: 'pavouk 4 stitonos 1 kladivo 4 ostnac 1' },
    roj: { krunyr: 'nosorozik 6 rohac 3 knezice 1', hejno: 'skarab 3 larva 3 stonozka 3 knezice 1', kridla: 'trubec 4 mura 2 svetluska 3', jed: 'skarab 3 prskavec 3 rohac 3 knezice 1', podzemi: 'nosorozik 4 krtonozka 4 knezice 1' },
    rez: { hrbitov: 'umiracek 2 kostlivec 5 drtikol 2 hrebik 1', koroze: 'mrakota 3 rezavec 4 drtikol 3', kocovnici: 'vlecnak 5 retezak 3 hrebik 1', prizraky: 'mrakota 4 lucerna 2 bludicka 3 umiracek 1', srotiste: 'drtikol 5 slatanina 3 pohrebak 1 hrebik 1' },
    kry: { zare: 'diamant 4 topaz 4 beryl 1', zare2: 'obsidian 3 topaz 4 ametyst 2 beryl 1', ozvena: 'diamant 3 druza 5 beryl 1', skok: 'kvazar 4 opal 4 ametyst 2', nebesa: 'souhvezdi 5 aurora 3 kometa 2', bazalt: 'obsidian 3 malachit 1 ametyst 5 beryl 1' } },
}[arg('faze', '1')];
const cfg = seed => ({ map: { size: 112, slots: 2, seed, biome: 0, liquid: 0, relief: 0, ore: 1 }, mode: 'bitva', metal: 0, cap: 9999, fog: false, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i, race: KEY[first[i]].race })) });
let first = ['kladivo', 'skvor'];
// Unarmed machines stay behind.
const far = k => Math.max(...KEY[k].weapons.map(v => v.range), KEY[k].weapons.length ? 0 : 20);
const parse = s => { const p = s.split(' '), o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], +p[i + 1]]); return o; };
function fight(a, b, seed) {
  const X = [parse(a), parse(b)]; first = X.map(q => q[0][0]);
  const w = new World(cfg(seed)), L = [[], []];
  X.forEach((q, o) => { const sum = q.reduce((s, k) => s + k[1], 0); let off = 0;
    for (const [k, sh] of [...q].sort((m, n) => far(m[0]) - far(n[0]))) {
      const d = KEY[k], n = Math.max(1, Math.round((budget * sh) / sum / d.cost)), s = d.r * 2 + .3, c = Math.max(4, Math.floor(17 / s));
      for (let i = 0; i < n; i++) L[o].push(w.spawn(d, o, 56 + (o ? 1 : -1) * (9 + off + Math.floor(i / c) * s), 56 + ((i % c) - (Math.min(c, n) - 1) / 2) * s, o ? 3.14159 : 0));
      off += Math.ceil(n / c) * s;
    } });
  w.apply(0, [2, 0, 66 * 8, 56 * 8, ...L[0].map(e => e.id)]); w.apply(1, [2, 0, 46 * 8, 56 * 8, ...L[1].map(e => e.id)]);
  const val = q => { let s = 0, m = 0; for (const e of q) { m += e.def.cost; if (!e.dead) s += e.def.cost * (.35 + .65 * (e.hp + e.gd) / (e.hpm + e.gdm)); } return s / m; };
  let t = 0; for (; t < 100 * 20; t++) { w.step([]); if (t % 40 === 0 && (!L[0].some(e => !e.dead) || !L[1].some(e => !e.dead))) break; }
  return Math.round((val(L[0]) - val(L[1])) * 100);
}
const A = Object.entries(ARM[arg('a', 'roj')]), B = Object.entries(ARM[arg('b', 'hut')]);
console.log(arg('a', 'roj') + ' × ' + arg('b', 'hut'), 'fáze', arg('faze', '1'), 'rozpočet', budget); console.log(''.padEnd(10) + B.map(q => q[0].slice(0, 8).padStart(9)).join('') + '   průměr');
let all = 0, n = 0;
for (const [k, a] of A) { const r = B.map(([, b]) => { let s = 0; for (let i = 0; i < reps; i++) s += fight(a, b, 4 + i * 7); return Math.round(s / reps); }); for (const v of r) { all += v; n++; } console.log(k.padEnd(10) + r.map(v => String(v).padStart(9)).join('') + String(Math.round(r.reduce((x, y) => x + y, 0) / r.length)).padStart(9)); }
console.log('celkem', Math.round(all / n));
