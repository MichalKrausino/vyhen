// The commander on the screen: portrait, skills, aiming, the strip about him, choosing. DEV=land,port,mac RACE=0 OUT=ve
export default async ({ open, snap }) => {
  const E = process.env, o = E.OUT ?? 've', race = +(E.RACE ?? 0);
  for (const dev of (E.DEV ?? 'land,port,mac').split(',')) {
    const p = await open(dev);
    await p.evaluate(async race => {
      const s = await import('./js/ui/screens.js'), { KEY } = await import('./js/sim/defs.js'), c = s.battle({ biome: 0, size: 112, seed: 5, sides: '1v1', diff: 1, style: 0, metal: 0, army: 1, fog: false, events: false, shape: 0 });
      c.slots[0].race = race; c.slots[1].kind = 'human'; vyhen.start(c); step(3);
      const W = vyhen.match.s.w, P = W.players[0], h = W.byId[P.hero], K = ['kladivo', 'saranc', 'jiskra', 'plechac'][race];
      for (let i = 0; i < 6; i++) W.spawn(KEY[K], 0, h.x + 2 + (i % 3) * 1.4, h.y + (i > 2 ? 2 : -2), 0);
      for (let i = 0; i < 4; i++) W.spawn(KEY.kladivo, 1, h.x + 11 + (i % 2) * 1.4, h.y + (i - 1.5) * 1.5, 3.14);
    }, race);
    const run = n => p.evaluate(n => { const M = vyhen.match, W = M.s.w; for (let i = 0; i < n; i++) { W.step(M.s.src.take(W)); M.sc.events(0); M.hud.events(W); step(1, .05); } }, n);
    await run(10); await snap(p, `${o}-${dev}-1`);
    // second level: a choice waits
    await p.evaluate(() => { vyhen.match.s.p.xp = 1600; }); await run(6); await snap(p, `${o}-${dev}-2`);
    await p.click('.pickme'); await run(1); await snap(p, `${o}-${dev}-3`);
    await p.click('.pick.power'); await run(6);
    await p.evaluate(() => { vyhen.match.s.p.xp = 7200; }); await run(6); await p.click('.pickme'); await run(1); await p.click('.pick.power'); await run(4);
    await p.click('.chief'); await run(12); await snap(p, `${o}-${dev}-4`);
    // aim the second skill if it needs a place
    const i = await p.evaluate(() => [...document.querySelectorAll('.pw.um')].length); console.log(dev, 'schopností', i);
    await p.evaluate(() => { vyhen.match.s.p.hc.fill(0); const b = document.querySelectorAll('.pw.um')[1]; b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, clientX: 5, clientY: 5, bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, clientX: 5, clientY: 5, bubbles: true })); const m = vyhen.match.ctl.mode, h = vyhen.match.ctl.hero(); if (m.k === 'um') { m.x = h.x + 6; m.y = h.y + 1; m.set = true; } });
    await run(1); await snap(p, `${o}-${dev}-5`);
    await p.evaluate(() => { const c = vyhen.match.ctl; if (c.mode.k === 'um') c.fire(); }); await run(20); await snap(p, `${o}-${dev}-6`);
    console.log(dev, 'chyby', p.errs.slice(0, 5)); await p.close();
  }
};
