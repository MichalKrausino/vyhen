// Who does the work: value destroyed by each kind of machine or building, against the metal put into it. node test/skody.mjs . a b direction games seed
const [,, base, a, b, da, games, seed0] = process.argv, dir = (await import('node:path')).resolve(base);
const { World } = await import(dir + '/dist/js/sim/world.js'), { DEFS, KEY } = await import(dir + '/dist/js/sim/defs.js'), { PATHS, RACES } = await import(dir + '/dist/js/sim/tree.js');
const pa = PATHS.find(p => p.key === da), B = PATHS.filter(p => p.race === +b && !p.sea), out = {}, spent = {}; let me = 0, win = [0, 0, 0];
const hurt = World.prototype.hurt;
World.prototype.hurt = function (t, raw, type, src, owner) {
  const h0 = t.hp + t.gd, dead = t.dead; hurt.call(this, t, raw, type, src, owner);
  if (dead || owner !== me || t.team === this.players[me].team) return;
  const d = Math.min(h0, h0 - Math.max(0, t.hp) - t.gd), k = src ? src.def.key : 'louže a ostatní';
  (out[k] ??= [0, 0])[t.def.b ? 1 : 0] += d / (t.hpm + t.gdm) * t.def.cost;
};
for (let g = 0; g < +games; g++) {
  const seed = +seed0 + g * 31, flip = g % 2, pb = B[g % B.length], R = flip ? [+b, +a] : [+a, +b], P = flip ? [pb, pa] : [pa, pb]; me = flip ? 1 : 0;
  const w = new World({ map: { size: 144, slots: 2, seed, biome: g % 8, liquid: .4, relief: .5, ore: 1, shape: g % 6 }, mode: 'bitva', metal: 900, cap: 450, fog: true, diff: 3, events: true,
    slots: [0, 1].map(i => ({ kind: 'ai', team: i, name: '', color: i, diff: 3, style: 0, spawn: i, race: R[i], first: P[i].id })) });
  const seen = new Set();
  while (w.tick < 45 * 1200 && w.winner < 0) { w.step([]); for (let i = 0; i < w.evN; i++) { const e = w.ev[i]; if (e.k === 10 && e.o === me) spent[DEFS[e.a].key] = (spent[DEFS[e.a].key] ?? 0) + DEFS[e.a].cost; } if (w.tick % 20 === 0) for (const e of w.ents) if (e.owner === me && e.def.b && !seen.has(e.id)) { seen.add(e.id); spent[e.def.key] = (spent[e.def.key] ?? 0) + e.def.cost; } }
  win[w.winner < 0 ? 2 : w.winner === me ? 0 : 1]++;
}
console.log(da, win.join(':')); const tot = Object.values(out).reduce((s, v) => s + v[0] + v[1], 0);
for (const [k, [u, v]] of Object.entries(out).sort((x, y) => y[1][0] + y[1][1] - x[1][0] - x[1][1]).slice(0, 16)) console.log(k.padEnd(18), 'podíl', ((u + v) / tot * 100).toFixed(1).padStart(5) + ' %', ' stroje', (u / games / 1000).toFixed(1).padStart(6), ' stavby', (v / games / 1000).toFixed(1).padStart(6), ' vloženo', ((spent[k] ?? 0) / games / 1000).toFixed(1).padStart(6), ' výtěžnost', spent[k] ? ((u + v) / spent[k]).toFixed(2) : '–');
