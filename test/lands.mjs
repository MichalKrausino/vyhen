// Every landscape from above and close: pictures. OUT=prefix, B=list of landscapes, SHAPE, D=distances
export default async ({ open, snap }) => {
  const o = process.env.OUT ?? 'k', p = await open(process.env.DEV ?? 'mac'), list = (process.env.B ?? '0,1,2,3,4,5,6,7').split(',').map(Number), dist = (process.env.D ?? '62,30').split(',').map(Number), AT = process.env.AT?.split(',').map(Number);
  for (const b of list) {
    const c = await p.evaluate(async ([b, shape]) => {
      const { World } = await import('./js/sim/world.js'), { Solo } = await import('./js/play/session.js'), { mapOf } = await import('./js/ui/screens.js'), { KEY } = await import('./js/sim/defs.js');
      const w = new World({ map: { ...mapOf({ biome: b, size: 112, seed: 21 }, 2), shape }, mode: 'bitva', metal: 5000, cap: 300, fog: false, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })) });
      const s = w.map.spawns[0], put = (k, x, y, own = 0) => { return KEY[k].b ? w.place(KEY[k], own, Math.round(x), Math.round(y), 1) : w.spawn(KEY[k], own, x, y, .6); };
      for (const [k, x, y] of [['dilna', 6, -4], ['strojirna', 6, 3], ['delo', 9, 8], ['delo', 11, -8]]) { try { put(k, s.x + x, s.y + y); } catch (e) { console.log('put ' + k + ' ' + e.message); } }
      for (let i = 0; i < 9; i++) put(['kladivo', 'kovadlina', 'golem'][i % 3], s.x - 5 + (i % 3) * 2, s.y + 6 + Math.floor(i / 3) * 2);
      vyhen.play(w, 0, new Solo(0)); for (let i = 0; i < 10; i++) w.step([]); (vyhen.match.scene ?? vyhen.match.view ?? vyhen.scene ?? {}).open = true; step(8);
      return { x: s.x, y: s.y, n: w.map.w };
    }, [b, +(process.env.SHAPE ?? 0)]);
    for (const [i, d] of dist.entries()) { await p.evaluate(([x, y, d]) => { vyhen.match.rig.jump(x, y, d, true); step(5, .05); }, AT ? [AT[i * 2], AT[i * 2 + 1], d] : i ? [c.x + 3, c.y + 4, d] : [c.n / 2, c.n / 2, d]); await snap(p, `${o}-${b}-${i}`); }
  }
  console.log('chyby', p.errs.length, p.errs.slice(0, 3)); await p.close();
};
