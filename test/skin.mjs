// Every main screen on every device in one go. OUT=prefix DEV=land,port,mac
export default async ({ open, snap }) => {
  const o = process.env.OUT ?? 'sk';
  for (const d of (process.env.DEV ?? 'land,port,mac').split(',')) {
    const p = await open(d), sn = n => snap(p, `${o}-${d}-${n}`), only = process.env.ONLY?.split(',');
    const want = n => !only || only.includes(n);
    await p.evaluate(() => { localStorage.setItem('vyhen.x', '1'); step(6); });
    if (want('titul')) await sn('titul');
    for (const s of ['bitva', 'arzenal', 'nastaveni']) if (want(s)) { await p.evaluate(s => { vyhen.screens.open(s); }, s); await p.waitForTimeout(400); await p.evaluate(() => step(3)); await p.waitForTimeout(250); await sn(s); }
    if (['stavba', 'vyber', 'stroje', 'pauza', 'karta'].some(want)) {
      await p.evaluate(async () => {
        const { World } = await import('./js/sim/world.js'), { Solo } = await import('./js/play/session.js'), { mapOf } = await import('./js/ui/screens.js'), { KEY } = await import('./js/sim/defs.js');
        const w = new World({ map: mapOf({ biome: 4, size: 112, seed: 21, shape: 0 }, 2), mode: 'bitva', metal: 5000, cap: 300, fog: true, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })) });
        const s = w.map.spawns[0], put = (k, x, y) => (KEY[k].b ? w.place(KEY[k], 0, Math.round(s.x + x), Math.round(s.y + y), 1) : w.spawn(KEY[k], 0, s.x + x, s.y + y, .6));
        put('strojirna', 6, -4); put('dilna', 6, 3); put('kancelar', -9, 3); put('delo', 11, -8); put('parni', -7, -5); put('parni', -9, -5);
        const kinds = ['kladivo', 'kovadlina', 'rosomak', 'kobra', 'kudlanka', 'blecha', 'dikobraz']; for (let i = 0; i < 34; i++) put(kinds[i % kinds.length], -5 + (i % 7) * 1.7, 7 + Math.floor(i / 7) * 1.7);
        w.players[0].pick = 1; w.players[0].offer = [2, 5, 9]; w.players[0].lvl = 2;
        vyhen.play(w, 0, new Solo(0)); for (let i = 0; i < 30; i++) w.step([]); vyhen.match.rig.jump(s.x, s.y + 3, innerWidth < innerHeight ? 34 : 26, true); step(8);
      });
      if (want('stavba')) { await p.evaluate(() => { document.querySelector('.tab[data-t=obrana]')?.click(); step(4); }); await p.waitForTimeout(300); await sn('stavba'); }
      if (want('stroje')) { await p.evaluate(() => { document.querySelector('.tab[data-t=stroje]')?.click(); step(4); }); await p.waitForTimeout(300); await sn('stroje'); }
      if (want('vyber')) { await p.evaluate(() => { const c = vyhen.match.ctl; c.clear?.(); document.querySelector('.sb[data-t=armada]')?.click(); step(5); }); await p.waitForTimeout(300); await sn('vyber'); }
      if (want('karta')) { await p.evaluate(() => { document.querySelector('.pickme')?.click(); step(3); }); await p.waitForTimeout(300); await sn('karta'); await p.evaluate(() => { document.querySelector('.over .link')?.click(); step(2); }); }
      if (want('pauza')) { await p.evaluate(() => { document.querySelector('.tb')?.click(); step(3); }); await p.waitForTimeout(300); await sn('pauza'); }
    }
    console.log(d, 'chyby', p.errs.length, p.errs.slice(0, 2)); await p.close();
  }
};
