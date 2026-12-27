// Battles of the conquest fought by a scripted person. node test/boje.mjs [dist/js dir] who=novice|learned diffs=0,1,2 race=0 games=4 only=1,2,3,4,5,srazka,branit min=40 seed=1
import { pathToFileURL } from 'node:url'; import path from 'node:path';
import { learned, novice } from './novice_lib.mjs';
import * as L from './tazeni_lib.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.split('=')[1] : d; };
const D = pathToFileURL(path.resolve(import.meta.dirname, '../dist/js')).href;
const { World } = await import(D + '/sim/world.js'), T = await import(D + '/camp/camp.js'), Y = await import(D + '/camp/ways.js'), { battleCfg } = await import(D + '/camp/battle.js'), { TPS, DEFS } = await import(D + '/sim/defs.js'), { waveNo } = await import(D + '/sim/survival.js');
const who = arg('who', 'novice') === 'learned' ? learned : novice, think = +arg('think', who === learned ? 3 : 7), games = +arg('games', 4), max = +arg('min', 40), race0 = arg('race', '');
const NAMES = ['Klidná', 'Lehká', 'Střední', 'Těžká', 'Brutální'], ALL = arg('only', '1,2,3,4,5,srazka,branit').split(',');
/** A conquest that has come this far, with random territories and improvements on the way. */
function camp(seed, race, diff, want) {
  let s = seed; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let t = 0; t < 60; t++) {
    const lean = Math.floor(R() * 4), c = T.found(seed * 101 + t, race, 0, diff, lean); L.picks(c, T, Y, R);
    for (let b = 0; b < 40 && !c.done; b++) {
      const o = c.threat ? [c.lands[c.threat.land]] : T.open(c), late = { 1: 0, 2: 2, 3: 7, 4: 12, 5: 17, srazka: 6, branit: 5 }[want];
      const hit = o.filter(l => { const k = T.kindOf(c, l); return b >= late && (want === 'branit' ? k === 'branit' : want === 'srazka' ? k === 'srazka' : k === 'dobyt' && T.fightAt(c, l).stars === +want); });
      if (hit.length) return { c, l: hit[Math.floor(R() * hit.length)] };
      const l = o.sort((a, b) => T.stars(c, a) - T.stars(c, b))[0]; L.fought(c, T, Y, l, R() < .85, R, lean);
    }
  }
}
const { considerAid } = await import(D + '/sim/aids.js'), AID = {};
for (const diff of arg('diffs', '0,1,2').split(',').map(Number)) for (const want of ALL) {
  const res = [], len = [], info = [], SUM = { xp: [], deeds: [] };
  for (let g = 0; g < games; g++) {
    const race = race0 === '' ? g % 4 : +race0, q = camp(+arg('seed', 1) * 37 + g * 7 + diff, race, diff, want); if (!q) { res.push('?'); continue; }
    const cfg = battleCfg(q.c, q.l, { name: 'Ty', color: 0, race }), w = new World(cfg), p = w.players[0], mode = cfg.mode;
    let s = (g * 7919 + 13) % 233280; const st = { r: () => (s = (s * 9301 + 49297) % 233280) / 233280, next: cfg.map.ore ? 11 * 60 : 60, n: 0 };
    while (w.tick < max * 60 * TPS && w.winner < 0) { w.step([]); if (w.tick % Math.round(think * TPS) === 0 && p.alive) { who(w, p, st, mode); p.gift.aid?.forEach((_, i) => { if (considerAid(w, p, i)) { const k = p.gift.aid[i]; AID[k] = (AID[k] ?? 0) + 1; } }); } }
    res.push(w.winner === 0 ? 'V' : w.winner < 0 ? '=' : 'P'); len.push(Math.round(w.tick / 1200));
    SUM.xp.push(Math.round(p.xp / 1000) + 'k'); SUM.deeds.push(Object.entries(p.deeds).filter(([i]) => !DEFS[i].hero).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([i, v]) => DEFS[i].key + ' ' + Math.round(v / 100) / 10 + 'k').join('+')); info.push('HRKZ'[race] + 'x' + 'HRKZ'[cfg.slots[1]?.race ?? cfg.foe] + (cfg.twist ? ':' + cfg.twist : '') + (w.horde ? ' v' + waveNo(w, w.horde).join('/') : ''));
  }
  console.log(NAMES[diff].padEnd(9), String(want).padEnd(7), res.join(''), '| minut', len.join(' '), '|', info.join(', '), '| zkušenosti', SUM.xp.join(' '), 'zničeno', SUM.deeds.join(' '));
}
console.log('podpora z oběžné dráhy použita', JSON.stringify(AID)); void DEFS;
