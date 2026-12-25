export default async ({ open, snap }) => {
  const p = await open('mac');
  await p.evaluate(async () => {
    const { battle } = await import('./js/ui/screens.js'); const q = { biome: 0, size: 112, seed: 21, sides: '1v1', diff: 1, style: 0, metal: 900, army: 1, fog: true };
    vyhen.start(battle(q)); window.M = vyhen.match; window.W = M.s.w; Object.assign(window, await import('./js/sim/defs.js'));
    window.fwd = t => { const e = M.sc.events; M.sc.events = () => {}; for (let i = 0; i < t; i++) { const c = M.s.src.take(W); W.step(c); for (const f of M.s.hooks) f(W); } M.sc.events = e; };
    const { newAi } = await import('./js/sim/ai.js'); const me = M.s.p; me.ai = newAi(W, me, 2, 0); fwd(20 * 60 * 7); step(50); me.ai = null;
    const h = W.wrecks.slice(-12); M.rig.jump(h[0].x, h[0].y, 26); step(30); console.log(JSON.stringify(W.wrecks.map(q => [((W.tick - q.t) / 20) | 0])));
  });
  await snap(p, 'w1');
};
