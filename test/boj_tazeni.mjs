// First seconds of conquest battles on the screen. DEV=land KINDS=srazka,branit,5
export default async ({ open, snap }) => {
  const dev = process.env.DEV ?? 'land', p = await open(dev);
  for (const kind of (process.env.KINDS ?? 'srazka,branit,5').split(',')) {
    const t = await p.evaluate(async ([kind, race]) => {
      const C = await import('./js/camp/camp.js'), { battleCfg } = await import('./js/camp/battle.js'); (await import('./js/ui/settings.js')).S.guided = true; let c, l;
      for (let s = 1; s < 60 && !l; s++) { c = C.found(s * 31, race, 0, 1); for (const b of ['predvoj', 'krunyr', 'sklady', 'hlidky']) c.boons.push(b); if (kind === 'branit') { l = c.lands.find(q => q.own === 0 && q.cap < 0); c.threat = { land: l.id, by: 1 + s % 3 }; } else if (kind === 'srazka') l = C.open(c).find(q => q.clash && q.twist); else { c.turn = 20; l = c.lands.find(q => q.cap === 1); } }
      const cfg = battleCfg(c, l, { name: 'Ty', color: 0, race }); vyhen.start(cfg); for (let i = 0; i < 4; i++) step(1, .05); const w = vyhen.match.s.w, M = vyhen.match; for (let i = 0; i < 40; i++) w.step(M.s.src.take(w)); step(2, .05); if (kind === '5') { M.sc.open = true; const q = w.players[1]; M.rig.jump(q.sx, q.sy, 34, true); } else M.rig.jump(w.players[0].sx, w.players[0].sy, 30, true); step(2, .05);
      return [l.name, kind, l.twist, w.players.map(q => q.name + ' kov ' + Math.round(q.metal) + ' strojů ' + w.ents.filter(e => e.owner === q.id && !e.def.b).length + ' staveb ' + w.ents.filter(e => e.owner === q.id && e.def.b).length + ' velitel ' + q.lvl).join(' × ')];
    }, [kind, +(process.env.RACE ?? 0)]);
    console.log(t.join(' | ')); await snap(p, 'bt-' + kind); await p.evaluate(() => { vyhen.sc.open = false; vyhen.menu(); });
  }
  console.log('chyby', p.errs.slice(0, 4)); await p.close();
};
