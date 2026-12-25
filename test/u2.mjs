// HUD states in a real match.
export default async ({ open, snap }) => {
  for (const d of (process.env.DEV ?? 'mac,land,port').split(',')) {
    const p = await open(d);
    await p.evaluate(async () => {
      const { battle } = await import('./js/ui/screens.js'); const q = { biome: +(new URLSearchParams(location.search).get('b') ?? 0), size: 112, seed: 21, sides: '1v1', diff: 1, style: 0, metal: 900, army: 1, fog: true };
      vyhen.start(battle(q)); window.M = vyhen.match; window.W = M.s.w; Object.assign(window, await import('./js/sim/defs.js'));
      window.fwd = t => { const e = M.sc.events; M.sc.events = () => {}; for (let i = 0; i < t; i++) { const c = M.s.src.take(W); W.step(c); for (const f of M.s.hooks) f(W); } M.sc.events = e; };
      const { newAi } = await import('./js/sim/ai.js'); const me = M.s.p; me.ai = newAi(W, me, 2, 0); fwd(20 * 60 * 7); step(50); me.ai = null; for (const n of M.hud.list) n.t = 0; step(3);
    });
    const want = process.env.ONLY?.split(',') ?? ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    const go = async (k, f) => { if (want.includes(k)) { await p.evaluate(f); await snap(p, 'h-' + d + '-' + k); } };
    await go('a', () => { M.ctl.army(); step(20); });
    await go('b', () => { const f = W.ents.find(e => e.owner === 0 && ['dilna', 'strojirna', 'zbrojovka'].includes(e.def.key) && e.build >= 1); M.ctl.choose([f]); M.ctl.centre([f]); step(26); });
    await go('c', () => { M.ctl.clear(); M.ctl.startBuild(KEY.delo, { x: M.cam.x + 6, y: M.cam.z + 5 }); step(10); });
    await go('d', () => { M.ctl.mode = { k: 'nic' }; M.ctl.choose(W.ents.filter(e => e.owner === 0 && e.def.bp > 0 && !e.def.b).slice(0, 2)); M.ctl.centre(M.ctl.units()); M.hud.setTab('obrana'); step(24); });
    await go('e', () => { const f = W.ents.find(e => e.owner === 0 && e.def.key === 'kancelar'); if (f) { M.ctl.choose([f]); M.ctl.centre([f]); } step(24); });
    await go('f', () => { M.ctl.clear(); M.rig.jump(W.map.w / 2, W.map.h / 2, 120); step(40); });
    await go('g', () => { M.ctl.clear(); M.hud.tab = ''; M.hud.setTab('stroje'); M.rig.jump(W.map.spawns[0].x, W.map.spawns[0].y, 30); step(30); const c = M.hud.cards[4].c; M.hud.info(true, c, true, () => {}); step(1); });
    await p.close();
  }
};
