const mk = (biome, liquid, seed = 3) => ({ map: { size: 128, slots: 2, seed, biome, liquid, relief: .5, ore: 1 }, mode: 'bitva', metal: 700, cap: 200, fog: false, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })) });
export default async (page, shot) => {
  await page.evaluate(c => boot(c, 1280, 720), mk(0, .3));
  await page.evaluate(() => {
    const { w, KEY, DEFS } = G, s = w.map.spawns[0]; w.fog.on; for (const e of w.ents) w.kill(e, null, -1, true); w.winner = 0; w.step([]); w.map.ores.length = 0; G.sc.setWorld(w);
    const cx = 64, cy = 40; const flat = (x, y) => w.nav.free(x, y, 0, 0);
    ['svarog', 'triglav', 'radegast', 'vodnik', 'perun'].forEach((k, i) => { w.spawn(KEY[k], i % 2, s.x - 13 + i * 6.6, s.y + (i % 2) * 2, Math.PI / 2 - .5); });
    run(14); look(s.x - 1, s.y + 1, 26);
  });
  await shot('c1');
  await page.evaluate(() => {
    const { w, DEFS } = G, s = w.map.spawns[0]; for (const e of w.ents) w.kill(e, null, -1, true); w.wrecks.length = 0; w.step([]);
    const B = DEFS.filter(d => d.b); let x = -20, y = -15, row = 0; const c = { x: s.x + 2, y: s.y + 3 };
    for (const d of B) { if (x + d.w > 22) { x = -20; y += row + 1; row = 0; } const e = w.place(d, 0, Math.round(c.x + x), Math.round(c.y + y), 1); e.charge = 1; x += d.w + 1; row = Math.max(row, d.h); }
    run(3); look(c.x + 1, c.y - 6, 27);
  });
  await shot('c2'); await page.evaluate(() => { const s = G.w.map.spawns[0]; look(s.x + 3, s.y + 9, 27); }); await shot('c3');
};
