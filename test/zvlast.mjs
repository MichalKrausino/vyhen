// Special conditions of territories: does each of them really change the battle? node test/zvlast.mjs
import { pathToFileURL } from 'node:url'; import path from 'node:path';
const D = pathToFileURL(path.resolve(import.meta.dirname, '../dist/js')).href, { World } = await import(D + '/sim/world.js'), T = await import(D + '/camp/camp.js'), { battleCfg } = await import(D + '/camp/battle.js'), { KEY } = await import(D + '/sim/defs.js');
const c = T.found(77, 0, 0, 2), l = T.open(c).find(l => !l.clash);
for (const tw of process.argv[2]?.split(',') ?? ['', 'boure', 'meteory', 'ruda', 'zasilky', 'noc', 'velitele', 'shon']) {
  l.twist = tw; const cfg = battleCfg(c, l, { name: 'Ty', color: 0, race: 0 }), w = new World({ ...cfg, slots: cfg.slots.map((s, i) => ({ ...s, kind: 'ai', diff: 2 })) }); let met = 0, drops = 0, storm = 0;
  const p = w.players[0]; let first = 0, was = null; const seen = new Set();
  for (let t = 0; t < 1200 * 8; t++) { w.step([]); for (let i = 0; i < w.evN; i++) { const e = w.ev[i]; if (e.k === undefined) continue; } if (w.life?.now) { if (w.life.now.k === 1) storm++; else if (w.life.now.k === 2 && was !== w.life.now) met++; } was = w.life?.now; for (const d of w.life?.drops ?? []) if (!seen.has(d)) { seen.add(d); drops++; } if (!first && w.ents.filter(e => e.owner === 0 && !e.def.b && !e.def.hero).length > 8) first = t; }
  console.log((tw || 'nic').padEnd(9), 'úroveň velitele', w.players.map(q => q.lvl).join('/'), '| dohled', w.sight.toFixed(2), 'vítr', w.wind.toFixed(2), '| oko', p.m.eye.toFixed(2), 'doly', p.m.ore.toFixed(2), 'výroba', p.m.prod.toFixed(2), '| bouře', (storm / 20).toFixed(0) + ' s', 'meteorů', met, 'zásilek', drops, '| osm strojů za', (first / 20).toFixed(0) + ' s', '| vytěženo', Math.round(p.st.metal), 'strojů', w.ents.filter(e => !e.def.b).length);
}
void KEY;
