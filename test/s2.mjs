export default async (page, shot) => {
  const mk = (biome, liquid, seed = 3) => ({ map: { size: 128, slots: 2, seed, biome, liquid, relief: .5, ore: 1 }, mode: 'bitva', metal: 700, cap: 200, fog: false, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })) });
  await page.evaluate(c => boot(c, 1280, 720), mk(0, .4));
  await page.evaluate(() => {
    const { w, KEY, DEFS } = G, s = w.map.spawns[0];
    for (const e of w.ents) if (!e.def.b) w.kill(e, null, -1, true); w.step([]);
    const land = DEFS.filter(d => !d.b && !d.giant && d.alt === 0 && d.nav !== 2);
    land.forEach((d, i) => { const x = s.x - 12 + (i % 8) * 3.1, y = s.y + 6 + Math.floor(i / 8) * 3; const e = w.spawn(d, i % 2 ? 1 : 0, x, y, Math.PI / 2 - .6); e.team = 0; });
    run(3); look(s.x - 1, s.y + 8, 17);
  });
  await shot('b1');
  await page.evaluate(() => { const o = G.w.map; look(64, 64, 60); run(1); }); await shot('b2');
};
