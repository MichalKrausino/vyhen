// Faces of the commanders and what the phone shows for every race. OUT=tvare
export default async ({ open, snap }) => {
  for (let race = 0; race < 4; race++) {
    const p = await open('land');
    await p.evaluate(async race => { const s = await import('./js/ui/screens.js'), c = s.battle({ biome: 0, size: 112, seed: 5, sides: '1v1', diff: 1, style: 0, metal: 0, army: 1, fog: false, events: false, shape: 0 }); c.slots[0].race = race; c.slots[1].kind = 'human'; vyhen.start(c); step(6); const M = vyhen.match, h = M.ctl.hero(); M.rig.jump(h.x, h.y, 13, true); M.ctl.callHero(); step(4); }, race);
    await snap(p, 'tvar-' + race); console.log(p.errs.slice(0, 3)); await p.close();
  }
};
