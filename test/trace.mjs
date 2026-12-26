// What both sides have, minute by minute, when a slow beginner plays. node test/trace.mjs diff=1 seed=11 min=12
import { World } from '../dist/js/sim/world.js';
import { KEY, TPS } from '../dist/js/sim/defs.js';
import { learned, novice } from './novice_lib.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.split('=')[1] : d; };
const diff = +arg('diff', 1), seed = +arg('seed', 11), g = Math.round((seed - 11) / 13), who = arg('who', 'novice') === 'learned' ? learned : novice, think = +arg('think', who === learned ? 3 : 7), min = +arg('min', 12);
const map = { size: 144, slots: 2, seed, biome: g % 8, liquid: .4, relief: .5, ore: 1, shape: g % 6 };
const w = new World({ map, mode: 'bitva', metal: 900, cap: 450, fog: true, diff, events: true, slots: [{ kind: 'human', team: 0, name: '', color: 0, diff: 1, style: 0, spawn: 0, race: +arg('race', 0) }, { kind: 'ai', team: 1, name: '', color: 1, diff, style: g % 4, spawn: 1, race: +arg('foe', 0) }] });
let s = seed * 7919 % 233280; const st = { r: () => (s = (s * 9301 + 49297) % 233280) / 233280, next: 11 * 60, n: 0 }, p = w.players[0];
const sum = o => { const c = {}; let v = 0; for (const e of w.ents) if (e.owner === o && !e.def.b) { c[e.def.key] = (c[e.def.key] ?? 0) + 1; if (!e.def.bp) v += e.def.cost; } return v + ' ' + Object.entries(c).map(([k, n]) => k + n).join(' '); };
const bld = o => { const c = {}; for (const e of w.ents) if (e.owner === o && e.def.b && e.build >= 1) c[e.def.key] = (c[e.def.key] ?? 0) + 1; return Object.entries(c).map(([k, n]) => k + n).join(' '); };
while (w.tick < min * 1200 && w.winner < 0) {
  w.step([]); if (w.tick % Math.round(think * TPS) === 0 && p.alive) who(w, p, st, 'bitva');
  if (w.tick % 1200 === 0) { const a = w.ais?.[1] ?? w.players[1].ai; console.log((w.tick / 1200) + ' min | hráč kov ' + Math.round(p.metal) + ' příjem ' + p.inc.toFixed(1) + ' st ' + p.stage + ' | ' + sum(0) + ' | ' + bld(0) + '\n        | počítač kov ' + Math.round(w.players[1].metal) + ' příjem ' + w.players[1].inc.toFixed(1) + ' st ' + w.players[1].stage + ' | ' + sum(1) + ' | ' + bld(1) + (a ? ' | režim ' + a.mode + ' útoků ' + a.atk + ' foe ' + Math.round(a.foe) : '')); }
}
console.log('konec', (w.tick / 1200).toFixed(1), 'vítěz', w.winner);
