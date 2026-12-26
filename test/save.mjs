// A loaded game must continue exactly like a second loaded copy, and look the same as the original.
import { World } from '../dist/js/sim/world.js'; import { saveWorld, loadWorld, pack, unpack } from '../dist/js/sim/save.js';
for (const [mode, styles, seed, races] of (process.env.ONLY3 ? a => a.filter(q => q[3].includes(3)) : a => a)([['bitva', [0, 2], 4, [0, 0]], ['preziti', [2], 3, [1]], ['bitva', [1, 3], 9, [1, 0]], ['bitva', [0, 1], 14, [1, 1]], ['bitva', [0, 3], 21, [2, 0]], ['preziti', [2], 6, [2]], ['bitva', [2, 1], 33, [1, 2]], ['bitva', [0, 2], 41, [3, 0]], ['bitva', [1, 3], 52, [3, 1]], ['bitva', [3, 0], 63, [3, 3]], ['bitva', [0, 1], 74, [2, 3]], ['preziti', [2], 8, [3]]])) {
  const cfg = { map: { size: 128, slots: mode === 'preziti' ? 1 : 2, seed, biome: seed % 4, liquid: .4, relief: .5, ore: 1 }, mode, metal: 900, events: true, cap: 200, fog: true, diff: 1, slots: styles.map((s, i) => ({ kind: 'ai', team: mode === 'preziti' ? 0 : i, name: 'A' + i, color: i, diff: 2, style: s, spawn: i, race: races[i] })) };
  const w = new World(cfg); for (let t = 0; t < 1200 * 11; t++) w.step([]);
  const s = saveWorld(w), z = await pack(s), a = loadWorld(await unpack(z)), b = loadWorld(s);
  const h0 = [w.hash(), a.hash()]; for (let t = 0; t < 1200 * 3; t++) { a.step([]); b.step([]); }
  console.log(mode, races.join('×'), 'laboratoře', w.life?.labs.length, 'žíly', w.life?.veins.length, 'stupně', w.players.map(p => p.stage + '/' + p.got2.length).join(' '), 'ents', w.ents.length, 'json', (s.length / 1024) | 0, 'kB gzip', (z.length / 1024) | 0, 'kB same at load', h0[0] === h0[1], 'copies agree', a.hash() === b.hash(), 'alive', a.players.map(p => p.alive).join());
}
