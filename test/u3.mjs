export default async ({ open, snap }) => {
  const p = await open('mac');
  const r = await p.evaluate(async () => {
    const { battle } = await import('./js/ui/screens.js'); const q = { biome: 0, size: 112, seed: 21, sides: '1v1', diff: 1, style: 0, metal: 900, army: 1, fog: true };
    vyhen.start(battle(q)); window.M = vyhen.match; window.W = M.s.w;
    window.fwd = t => { for (let i = 0; i < t; i++) { const c = M.s.src.take(W); W.step(c); for (const f of M.s.hooks) f(W); } };
    const { newAi } = await import('./js/sim/ai.js'); const me = M.s.p; me.ai = newAi(W, me, 2, 0); fwd(20 * 60 * 7); me.ai = null; step(5);
    const hq = W.ents.find(e => e.owner === 0 && e.def.key === 'velitelstvi');
    const near = W.ents.filter(e => e.owner === 0 && Math.hypot(e.x - hq.x, e.y - hq.y) < 5).map(e => [e.def.key, (e.x - hq.x).toFixed(1), (e.y - hq.y).toFixed(1), e.hp / e.hpm, e.orders.map(o => o.t).join(), e.emp, (M.sc.vis.get(e.id)?.heat ?? 0).toFixed(2)]);
    const ev = {}; for (let i = 0; i < 40; i++) { fwd(1); for (let k = 0; k < W.evN; k++) { const e = W.ev[k]; if (Math.hypot(e.x - hq.x, e.y - hq.y) < 6) ev[e.k] = (ev[e.k] ?? 0) + 1; } }
    return { near, ev, hp: hq.hp / hq.hpm, lights: M.sc.fx.lamps.length, wrecks: W.wrecks.length };
  });
  console.log(JSON.stringify(r, null, 0));
};
