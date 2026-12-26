// Skills of the commanders, each in a few moments. SKILLS=uder,skok T=3,10,24,50 OUT=um DIST=19 LVL=4 FOE=buldok BIOME=0
export default async ({ open, snap }) => {
  const E = process.env, keys = (E.SKILLS ?? 'uder').split(','), o = E.OUT ?? 'um', p = await open(E.DEV ?? 'mac');
  for (const k of keys) {
    await p.evaluate(async ([k, biome, dist, lvl, foe]) => {
      const s = await import('./js/ui/screens.js'), H = await import('./js/sim/heroes.js'), { KEY } = await import('./js/sim/defs.js');
      const S = H.SKILLS[H.SKILL_ID[k]], pal = [['kovadlina', 'buldok', 'dikobraz'], ['rohac', 'knezice', 'stir'], ['topaz', 'beryl', 'ametyst'], ['plechac', 'slatanina', 'hrebik']][S.race];
      const c = s.battle({ biome, size: 112, seed: 5, sides: '1v1', diff: 1, style: 0, metal: 0, army: 1, fog: false, events: false, shape: 0 });
      c.map.liquid = 0; c.map.relief = 0; c.slots[0].race = S.race; c.slots[1].kind = 'human'; c.slots[1].race = (S.race + 1) % 2; vyhen.start(c); step(2);
      const M = vyhen.match, W = M.s.w, P = W.players[0];
      for (const e of W.ents) if (!e.def.hq) W.kill(e, null, -1, true);
      W.wrecks.length = 0;
      P.away = 0; P.lvl = lvl; P.xp = 0; for (let i = 0; i < 4; i++) P.hs[i] = i === S.slot ? S.id : -1; P.auto = 0; W.players[1].away = 0; W.players[1].hero = 0;
      const x = 50, y = 56, h = W.spawn(KEY[H.HEROES[S.race].key], 0, x, y, 0); P.hero = h.id;
      for (let i = 0; i < 6; i++) { const u = W.spawn(KEY[pal[i % 3]], 0, x - 2.4 - (i % 2) * 1.6, y + (i - 2.5) * 1.7, 0); u.hp *= 0.6; }
      const far = S.how === 'sam' ? 3 : 8.5;
      for (let i = 0; i < 7; i++) { const u = W.spawn(KEY[i % 2 ? foe : 'kladivo'], 1, x + far + (i % 3) * 1.5, y + (i - 3) * 1.35, 3.14); u.hp *= 3; u.hpm *= 3; }
      if (k === 'vstavejte' || k === 'lod') for (let i = 0; i < 6; i++) { const u = W.spawn(KEY[i % 2 ? 'buldok' : 'kladivo'], 1, x + 5 + (i % 3) * 1.6, y + (i - 2.5) * 1.4, 0); W.kill(u, null, -1); }
      M.rig.jump(x + 4, y, dist, true); step(1, .05);
      const T = ['vyhen', 'mlha', 'klenba'].includes(k) ? [x - 1, y] : k === 'vstavejte' ? [x + 6.5, y] : [x + far + 1, y];
      M.s.send([14, S.slot, Math.round(T[0] * 8), Math.round(T[1] * 8)]);
    }, [k, +(E.BIOME ?? 0), +(E.DIST ?? 19), +(E.LVL ?? 4), E.FOE ?? 'buldok']);
    let was = 0;
    for (const t of (E.T ?? '3,10,24,50').split(',').map(Number)) { await p.evaluate(n => { const M = vyhen.match, W = M.s.w; for (let i = 0; i < n; i++) { W.step(M.s.src.take(W)); M.sc.events(0); step(1, .05); } }, t - was); was = t; await snap(p, `${o}-${k}-${t}`); }
  }
  console.log('chyby', p.errs.slice(0, 5)); await p.close();
};
