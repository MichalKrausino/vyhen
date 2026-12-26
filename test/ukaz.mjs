// Machines at work, close up: every kind shoots at a target. KEYS=topaz,opal RACE=2 FOE=buldok TEAM=0 T=40,60 OUT=ukaz DIST=17 HP=4 BIOME=0 DEV=mac
export default async ({ open, snap }) => {
  const E = process.env, keys = (E.KEYS ?? 'topaz').split(','), o = E.OUT ?? 'ukaz', p = await open(E.DEV ?? 'mac');
  await p.evaluate(async ([biome, col, race]) => {
    const s = await import('./js/ui/screens.js'); const c = s.battle({ biome, size: 112, seed: 5, sides: '1v1', diff: 1, style: 0, metal: 0, army: 1, fog: false, events: false, shape: 0 });
    c.map.liquid = 0; c.map.relief = 0; c.slots[0].race = race; c.slots[0].color = col; c.slots[1].kind = 'human'; vyhen.start(c); step(2);
  }, [+(E.BIOME ?? 0), +(E.COLOR ?? 0), +(E.RACE ?? 2)]);
  for (const k of keys) {
    await p.evaluate(async ([k, foe, dist, n, hp]) => {
      const { KEY } = await import('./js/sim/defs.js'), M = vyhen.match, W = M.s.w, d = KEY[k], f = KEY[foe]; for (const e of W.ents) if (!e.def.hq) W.kill(e, null, -1, true); W.wrecks.length = 0;
      const r = Math.max(...d.weapons.map(w => w.range), 3) * .82, x = 52, y = 56, a = [], b = [];
      if (d.b) { const e = W.place(d, 0, x - Math.ceil(d.w / 2), y - Math.ceil(d.h / 2), 1); a.push(e); } else for (let i = 0; i < n; i++) a.push(W.spawn(d, 0, x, y + (i - (n - 1) / 2) * (d.r * 2.6), 0));
      for (let i = 0; i < 3; i++) { const e = W.spawn(f, 1, x + Math.min(r, 13), y + (i - 1) * 2.8, 3.14); e.hp *= +hp; e.hpm *= +hp; b.push(e); }
      M.rig.jump(x + Math.min(r, 13) / 2, y, dist, true);
    }, [k, E.FOE ?? 'buldok', +(E.DIST ?? 17), +(E.N ?? 3), +(E.HP ?? 4)]);
    let was = 0;
    for (const t of (E.T ?? '50').split(',').map(Number)) { await p.evaluate(n => { const M = vyhen.match, W = M.s.w; for (let i = 0; i < n; i++) { W.step(M.s.src.take(W)); M.sc.events(0); step(1, .05); } }, t - was); was = t; await snap(p, `${o}-${k}-${t}`); }
  }
  console.log('chyby', p.errs.slice(0, 5)); await p.close();
};
