// Panels of a battle in the conquest: machine cards with training, the commander with both skills, a tip about support. DEV=mac,land,port
export default async ({ open, snap }) => {
  for (const dev of (process.env.DEV ?? 'mac,land,port').split(',')) {
    const p = await open(dev);
    await p.evaluate(async () => {
      const s = await import('./js/ui/screens.js'), { KEY } = await import('./js/sim/defs.js'), { S } = await import('./js/ui/settings.js'); S.guided = true; S.tips = [];
      const c = s.battle({ biome: 0, size: 112, seed: 5, sides: '1v1', diff: 1, style: 0, metal: 900, army: 1, fog: true, events: false, shape: 0 });
      c.slots[0].gift = { aid: ['vysadek', 'horecka'], both: true, auras: true, early: true, lvl: 4, kinds: { kladivo: 3, dikobraz: 1, cvrcek: 5, kovadlina: 2, delo: 2, kulomet: 4 }, works: true, metal: 4000, army: 300 };
      vyhen.start(c); step(2); const M = vyhen.match, W = M.s.w; for (let i = 0; i < 420; i++) W.step(M.s.src.take(W)); step(2); M.ctl.choose([M.ctl.hero()]); M.hud.refresh(); step(1); void KEY;
    });
    await snap(p, 'pas-' + dev + '-velitel'); await p.evaluate(() => { vyhen.match.ctl.clear(); vyhen.match.hud.setTab('stroje'); step(2); vyhen.P.tick(60); vyhen.match.hud.refresh(); }); await snap(p, 'pas-' + dev + '-stroje'); await p.evaluate(() => { vyhen.match.hud.setTab('obrana'); step(2); vyhen.P.tick(60); vyhen.match.hud.refresh(); }); await snap(p, 'pas-' + dev + '-obrana');
    console.log(dev, 'chyby', p.errs.slice(0, 4)); await p.close();
  }
};
