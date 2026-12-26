// Support from orbit, trophies, a giant and headquarters from the ashes, on the screen.
// DEV=mac WHAT=vysadek:10,28,38;salva:14,27,32,44;zasilka:12,36;horecka:4,20;kolos:14,36,60;fenix:4,12 RACE=0 DIST=26 OUT=po
export default async ({ open, snap }) => {
  const E = process.env, o = E.OUT ?? 'po', dev = E.DEV ?? 'mac', p = await open(dev);
  for (const q of (E.WHAT ?? 'vysadek:10,28,38;salva:14,27,32,44;zasilka:12,36').split(';')) {
    const [what, times] = q.split(':');
    await p.evaluate(async ([what, race, dist]) => {
      const s = await import('./js/ui/screens.js'), { KEY } = await import('./js/sim/defs.js'), { S } = await import('./js/ui/settings.js'); S.guided = true;
      const c = s.battle({ biome: 0, size: 112, seed: 5, sides: '1v1', diff: 1, style: 0, metal: 900, army: 1, fog: true, events: false, shape: 0 });
      const all = ['vysadek', 'horecka', 'kopule', 'povolani'], aid = what === 'salva' || what === 'zasilka' || what === 'opravy' ? ['salva', 'zasilka', 'opravy', 'povolani'] : all;
      c.slots[0].race = race; c.slots[0].gift = { aid, giant: true, second: true, both: true, early: true, lvl: 3, kinds: { kladivo: 3, dikobraz: 1, kovadlina: 5, delova: 2 }, works: true, metal: 4000, army: 500 };
      vyhen.start(c); step(2);
      const M = vyhen.match, W = M.s.w, P = W.players[0], hq = W.byId[P.home], x = hq.x + 9, y = hq.y + 1; window.__k = 0;
      for (let i = 0; i < 24; i++) { W.step(M.s.src.take(W)); M.sc.events(0); }
      W.players[1].kind = 'human'; P.ac.fill(0);
      if (what === 'salva') for (let i = 0; i < 9; i++) W.spawn(KEY[i % 2 ? 'buldok' : 'kladivo'], 1, x + (i % 3) * 1.5 - 1.5, y + Math.floor(i / 3) * 1.5 - 1.5, 3.1);
      if (what === 'horecka') { P.metal = 5000; for (const e of W.ents) if (e.owner === 0 && e.def.builds.length) { e.q.push(KEY[W.ents.find(q => q.owner === 0 && !q.def.b && !q.def.hero).def.key].id); } }
      if (what === 'kolos') W.tick = 420 * 20 - 1;
      M.rig.jump(what === 'fenix' || what === 'horecka' || what === 'kolos' ? hq.x + 3 : what === 'zasilka' ? hq.x + 4 : x, what === 'zasilka' ? hq.y + 2 : y, dist, true); step(2, .05);
      if (what === 'fenix') W.hurt(hq, 1e7, 0, null, 1);
      else if (what !== 'kolos' && what !== 'nic') M.s.send([29, aid.indexOf(what), Math.round(x * 8), Math.round(y * 8)]);
    }, [what, +(E.RACE ?? 0), +(E.DIST ?? 26)]);
    let was = 0;
    for (const t of (times ?? '1').split(',').map(Number)) { await p.evaluate(n => { const M = vyhen.match, W = M.s.w; for (let i = 0; i < n; i++) { const c = M.s.src.take(W); W.step(c); M.hud.events(W); M.sc.events(0); step(1, .05); } M.hud.refresh(); }, t - was); was = t; await snap(p, `${o}-${dev}-${what}-${t}`); }
    console.log(what, await p.evaluate(() => { const W = vyhen.match.s.w; return W.zones.map(z => z.k + ' ' + z.t).join() + ' ac ' + W.players[0].ac.join() + ' stroje ' + W.ents.filter(e => e.owner === 0 && !e.def.b).length; }));
    await p.evaluate(() => vyhen.menu());
  }
  console.log('chyby', p.errs.slice(0, 5)); await p.close();
};
