// Pictures of a race in a real battle, both sides led by the computer. RACE=1 FOE=0 MIN=6 BIOME=0 OUT=roj DEV=mac PATHS=krunyr,ocel
export default async ({ open, snap }) => {
  const E = process.env, o = E.OUT ?? 'roj', p = await open(E.DEV ?? 'mac');
  const r = await p.evaluate(async ([race, foe, min, biome, paths, shape]) => {
    const s = await import('./js/ui/screens.js'), { newAi } = await import('./js/sim/ai.js'), { PATH } = await import('./js/sim/tree.js');
    const c = s.battle({ biome, size: 144, seed: 12, sides: '1v1', diff: 3, style: 0, metal: 2500, army: 1, fog: false, events: false, shape }); c.slots[0].race = race; c.slots[1].race = foe; if (paths[0]) c.slots[0].first = PATH[paths[0]].id; if (paths[1]) c.slots[1].first = PATH[paths[1]].id;
    vyhen.start(c); const M = vyhen.match, W = M.s.w, me = M.s.p; me.ai = newAi(W, me, 3, 0); me.rate = 1.2; const E = M.sc.events;
    for (let i = 0; i < 1200 * min && W.winner < 0; i++) { M.sc.events = i > 1200 * min - 300 ? E : () => {}; W.step(M.s.src.take(W)); if (i > 1200 * min - 300 && i % 3 === 0) step(1, .15); }
    M.sc.events = E; step(3);
    const hq = W.ents.find(e => e.owner === 0 && e.def.hq); let best = null, bs = -1; for (const e of W.ents) if (!e.def.b && e.owner === 0 && e.def.weapons.length) { let n = 0; for (const o of W.ents) if (!o.def.b && o.owner !== 0 && Math.hypot(o.x - e.x, o.y - e.y) < 11) n += o.def.cost; if (n > bs) { bs = n; best = e; } }
    const cnt = {}; for (const e of W.ents) if (e.owner === 0) cnt[e.def.key] = (cnt[e.def.key] ?? 0) + 1;
    window.PL = { hq: [hq?.x ?? 60, hq?.y ?? 60], f: best ? [best.x, best.y] : [70, 70], a: me.ai ? [me.ai.fx, me.ai.fy] : null }; return { cnt, bs, winner: W.winner, err: vyhen.r.gl.getError() };
  }, [+(E.RACE ?? 1), +(E.FOE ?? 0), +(E.MIN ?? 6), +(E.BIOME ?? 0), (E.PATHS ?? '').split(','), +(E.SHAPE ?? 0)]);
  console.log(JSON.stringify(r));
  const at = async (n, k, d, t = 6, dx = 0, dy = 0) => { await p.evaluate(([k, d, t, dx, dy]) => { const M = vyhen.match, q = PL[k]; M.rig.jump(q[0] + dx, q[1] + dy, d, true); for (let i = 0; i < t; i++) { const W = M.s.w; W.step(M.s.src.take(W)); M.sc.events(0); step(1, .05); } }, [k, d, t, dx, dy]); await snap(p, o + '-' + n); console.log(n, await p.evaluate(() => { const s = vyhen.r.stats; return JSON.stringify(s); })); };
  await at('zakl', 'hq', 26, 10); await at('blizko', 'hq', 15, 6, 4, 4); await at('dalka', 'hq', 60, 4); await at('boj', 'f', 24, 30); await at('boj2', 'f', 16, 20); await at('sraz', 'a', 22, 6);
  console.log('chyby', p.errs.slice(0, 5)); await p.close();
};
