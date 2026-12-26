// One battle told minute by minute: node test/stopa.mjs . a b dirA dirB seed g
const [,, base, a, b, da, db, seed0, g] = process.argv, dir = (await import('node:path')).resolve(base);
const { World } = await import(dir + '/dist/js/sim/world.js'), { DEFS } = await import(dir + '/dist/js/sim/defs.js'), { PATHS, RACES, PERKS } = await import(dir + '/dist/js/sim/tree.js');
const seed = +seed0 + g * 31, P = [da, db].map(k => PATHS.find(p => p.key === k)), R = [+a, +b];
const w = new World({ map: { size: 144, slots: 2, seed, biome: g % 8, liquid: .4, relief: .5, ore: 1, shape: g % 6 }, mode: 'bitva', metal: 900, cap: 450, fog: true, diff: 3, events: true,
  slots: [0, 1].map(i => ({ kind: 'ai', team: i, name: RACES[R[i]].name, color: i, diff: 3, style: 0, spawn: i, race: R[i], first: P[i].id })) });
const made = [{}, {}], lost = [{}, {}]; 
const short = o => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 7).map(([k, n]) => k + ' ' + n).join(' ');
while (w.tick < 45 * 1200 && w.winner < 0) {
  const before = new Map(w.ents.map(e => [e.id, e]));
  w.step([]);
  for (let i = 0; i < w.evN; i++) { const e = w.ev[i]; if (e.k === 10) { const k = DEFS[e.a].key; made[e.o][k] = (made[e.o][k] ?? 0) + 1; } }
  for (const [id, e] of before) if (e.dead && !e.def.b) lost[e.owner][e.def.key] = (lost[e.owner][e.def.key] ?? 0) + 1;
  if (w.tick % 1200 === 0) {
    const v = [0, 0], n = [0, 0], bl = [0, 0]; for (const e of w.ents) { if (e.def.b) bl[e.owner]++; else if (e.def.weapons.length) { v[e.owner] += e.def.cost; n[e.owner]++; } }
    console.log(String(w.tick / 1200).padStart(2), 'min'); for (const o of [0, 1]) { const p = w.players[o]; console.log('   ', RACES[R[o]].name.padEnd(8), 'příjem', p.inc.toFixed(0).padStart(4), 'kov', p.metal.toFixed(0).padStart(5), 'armáda', String(v[o]).padStart(6), `(${n[o]})`, 'stavby', bl[o], '| vyrobil', short(made[o]), '| ztratil', short(lost[o])); }
    made.forEach((_, i) => { made[i] = {}; lost[i] = {}; });
  }
}
console.log('vyhrál', w.winner < 0 ? 'nikdo' : RACES[R[w.winner]].name, (w.tick / 1200).toFixed(1));
