// Pictures of the current look: battle, base, close view, phone. OUT=prefix
export default async ({ open, snap }) => {
  const o = process.env.OUT ?? 'v', p = await open('mac');
  await p.evaluate(async () => { const { benchWorld } = await import('./js/play/bench.js'), { Solo } = await import('./js/play/session.js'); const w = benchWorld(0); vyhen.play(w, 0, new Solo(0)); for (let i = 0; i < 220; i++) { const M = vyhen.match; M.s.w.step(M.s.src.take(M.s.w)); } step(6); });
  const at = async (n, x, y, d, t = 4) => { await p.evaluate(([x, y, d, t]) => { const M = vyhen.match; M.rig.jump(x, y, d, true); step(t, .04); }, [x, y, d, t]); await snap(p, o + '-' + n); };
  const c = await p.evaluate(() => { const w = vyhen.match.s.w; const u = w.ents.filter(e => !e.def.b && e.owner === 0), b = w.ents.filter(e => e.def.b && e.owner === 0); const m = a => [a.reduce((s, e) => s + e.x, 0) / a.length, a.reduce((s, e) => s + e.y, 0) / a.length]; return { u: m(u), b: b.length ? m(b) : m(u), n: [u.length, b.length], size: w.map.w }; }); console.log(JSON.stringify(c));
  await at('bitva', c.size / 2, c.size / 2, 44, 10); await at('blizko', c.u[0], c.u[1], 20); await at('baze', c.b[0], c.b[1], 30); console.log('chyby', p.errs.length); await p.close();
};
