// Battles of the conquest saved in the middle go on exactly the same. node test/uloz_tazeni.mjs
import { pathToFileURL } from 'node:url'; import path from 'node:path';
const D = pathToFileURL(path.resolve(import.meta.dirname, '../dist/js')).href, { World } = await import(D + '/sim/world.js'), T = await import(D + '/camp/camp.js'), { battleCfg } = await import(D + '/camp/battle.js'), { saveWorld, loadWorld } = await import(D + '/sim/save.js');
let bad = 0;
for (const [kind, race, tw, mate] of [['dobyt', 0, 'boure', 0], ['dobyt', 1, 'meteory', 1], ['srazka', 2, 'velitele', 0], ['srazka', 3, 'shon', 1], ['branit', 0, 'zasilky', 1], ['branit', 3, 'noc', 0]]) {
  const c = T.found(900 + race * 7 + mate, race, 0, 2); for (const b of ['predvoj', 'palba', 'krunyr', 'houzev', 'sklady', 'spech']) c.boons.push(b); c.miles.push('vysadek', 'veterani', 'horecka', 'dilna', 'kopule', 'opravari', 'povolani', 'oboji'); c.kinds = { kladivo: 5000, skvor: 5000, ametyst: 5000, plechac: 5000 }; c.loot = ['kovadlina', 'rohac']; c.hero = 700;
  let l = T.open(c)[0]; if (kind === 'branit') { l = c.lands.find(q => q.own === 0 && q.cap < 0); c.threat = { land: l.id, by: 2 }; } l.clash = kind === 'srazka'; l.twist = tw;
  const cfg = battleCfg(c, l, { name: 'A', color: 0, race }, mate ? { name: 'B', color: 1, race: (race + 1) % 4 } : undefined), w = new World(cfg);
  // People are played by computers here, so that something happens.
  const { newAi } = await import(D + '/sim/ai.js'); for (const p of w.players) if (p.kind === 'human') p.ai = newAi(w, p, 2, 0);
  for (let i = 0; i < (kind === 'srazka' ? 700 : 2600) && w.winner < 0; i++) w.step([]);
  // Both players go on from the same copy, so two copies have to agree.
  const z = saveWorld(w), v = loadWorld(z), u = loadWorld(z), h0 = v.hash() === w.hash() && JSON.stringify(v.clash) === JSON.stringify(w.clash); let same = -1; for (let i = 0; i < 1500; i++) { u.step([]); v.step([]); if (same < 0 && u.hash() !== v.hash()) same = i; }
  const m = p => ['ore', 'prod', 'hpV', 'heroHp', 'costV'].map(k => (+p.m[k]).toFixed(3)).join();
  const ok = h0 && same < 0 && m(w.players[0]) === m(v.players[0]); if (!ok) bad++;
  console.log(kind.padEnd(7), tw.padEnd(9), mate ? 've dvou' : 'sám    ', 'po načtení', h0, 'dál', same < 0 ? 'stejné' : 'liší se od tiku ' + same, '| výhody', m(v.players[0]), '| srážka', JSON.stringify(v.clash?.top.map(Math.round) ?? null), 'vlna', v.horde?.wave ?? '-', 'vítěz', v.winner);
}
console.log(bad ? 'CHYBA' : 'v pořádku'); process.exit(bad ? 1 : 0);
