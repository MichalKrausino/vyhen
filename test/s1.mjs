export default async (page, shot) => {
  const cfg = { map: { size: 128, slots: 2, seed: 3, biome: 0, liquid: .3, relief: .5, ore: 1 }, mode: 'bitva', metal: 700, cap: 200, fog: false, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })) };
  console.log('boot', await page.evaluate(c => boot(c, 1280, 720), cfg));
  await page.evaluate(() => { const s = G.w.map.spawns[0]; look(s.x, s.y, 30); run(4); });
  console.log(JSON.stringify(await page.evaluate(() => draw())));
  await shot('a1');
};
