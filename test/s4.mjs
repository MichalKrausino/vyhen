export default async (page, shot) => {
  const cfg = { map: { size: 128, slots: 2, seed: 4, biome: 0, liquid: .4, relief: .5, ore: 1 }, mode: 'bitva', metal: 900, cap: 200, fog: true, diff: 1, slots: [0, 1].map(i => ({ kind: 'ai', team: i, name: '', color: i, diff: 2, style: i ? 1 : 0, spawn: i })) };
  await page.evaluate(c => { boot(c, 1280, 720); G.sc.open = false; }, cfg);
  const find = () => page.evaluate(() => { // fast-forward until many shots are in the air
    const { w, sc } = G; let best = null;
    for (let t = 0; t < 1200 * 9; t++) { w.step([]); sc.events(0); const f = w.ents.filter(e => !e.def.b && w.tick - e.hit < 10 && (e.seen & 1)); if (f.length > 8) { const m = f[f.length >> 1]; let n = 0; for (const e of f) if (Math.hypot(e.x - m.x, e.y - m.y) < 9) n++; if (n > 6) { best = [m.x, m.y, w.tick / 1200, f.length]; break; } } }
    return best; });
  await page.evaluate(() => { for (let t = 0; t < 1200 * 7; t++) G.w.step([]); });
  const b = await find(); console.log('battle', b); if (!b) return;
  await page.evaluate(b => { cool(); look(b[0], b[1], 24); run(26, 2); look(b[0], b[1], 24); }, b); await shot('d1');
  await page.evaluate(b => { look(b[0], b[1], 52); run(6, 1); }, b); console.log(JSON.stringify(await page.evaluate(() => draw()))); await shot('d2');
  await page.evaluate(() => { look(64, 66, 150); run(2, 1); }); await shot('d3');
  const s = await page.evaluate(() => { const s = G.w.map.spawns[0]; look(s.x, s.y + 1, 34); run(2, 2); }); await shot('d4');
};
