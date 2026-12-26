// A slow human-like beginner against every difficulty. node test/novice.mjs think=7 games=6 diffs=0,1,2,3,4 mode=bitva|preziti
import { World } from '../dist/js/sim/world.js';
import { KEY, TPS } from '../dist/js/sim/defs.js';
import { learned, novice } from './novice_lib.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.split('=')[1] : d; };
const who = arg('who', 'novice') === 'learned' ? learned : novice, think = +arg('think', who === learned ? 3 : 7), games = +arg('games', 6), diffs = arg('diffs', '0,1,2,3,4').split(',').map(Number), mode = arg('mode', 'bitva'), maxMin = +arg('min', 45), metal = +arg('metal', 900), sides = arg('sides', '1v1'), race = +arg('race', 0), foe = +arg('foe', 0);
import { battle } from '../dist/js/ui/screens.js';
const NAMES = ['Klidná', 'Lehká', 'Střední', 'Těžká', 'Brutální'];
for (const diff of diffs) {
  const len = [], first = [], hits = [], res = [], waves = [];
  for (let g = 0; g < games; g++) {
    const seed = 11 + g * 13, map = { size: mode === 'preziti' ? 128 : 144, slots: mode === 'preziti' ? 1 : 2, seed, biome: g % 8, liquid: .4, relief: .5, ore: 1, shape: g % 6 };
    const w = new World(sides !== '1v1' ? battle({ biome: g % 8, shape: g % 6, size: 192, seed, sides, diff, style: -1, metal, army: 1, fog: true, foe }) : { map, mode, metal, cap: mode === 'preziti' ? 500 : 450, fog: true, diff, events: true, foe: +arg('foe', -1), slots: mode === 'preziti' ? [{ kind: 'human', team: 0, name: '', color: 0, diff: 1, style: 0, spawn: 0, race }] : [{ kind: 'human', team: 0, name: '', color: 0, diff: 1, style: 0, spawn: 0, race }, { kind: 'ai', team: 1, name: '', color: 1, diff, style: g % 4, spawn: 1, race: foe }] });
    w.players[0].race = race;
    let s = seed * 7919 % 233280; const st = { r: () => (s = (s * 9301 + 49297) % 233280) / 233280, next: 11 * 60, n: 0 }, p = w.players[0]; let fb = 0, nh = 0, lh = -99;
    while (w.tick < maxMin * 60 * TPS && w.winner < 0) { w.step([]); if (w.tick % Math.round(think * TPS) === 0 && p.alive) who(w, p, st, mode); for (let i = 0; i < w.evN; i++) { const e = w.ev[i]; if (e.k === 8 && e.o === 0 && KEY[Object.keys(KEY)[e.a]]?.b) { if (!fb) fb = w.tick; } if (e.k === 13 && e.o === 0 && w.tick - lh > 60 * TPS) { nh++; lh = w.tick; } } }
    len.push((w.tick / 1200).toFixed(0)); first.push(fb ? (fb / 1200).toFixed(1) : '-'); hits.push(nh); res.push(w.winner === 0 ? 'V' : w.winner < 0 ? '=' : 'P'); if (w.horde) waves.push(w.horde.wave);
  }
  console.log(NAMES[diff].padEnd(9), mode === 'preziti' ? 'vlny ' + waves.join(' ') : 'výsledek ' + res.join(' '), '| minut', len.join(' '), '| první ztracená stavba', first.join(' '), '| útoků', hits.join(' '));
}
