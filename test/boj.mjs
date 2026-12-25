// A battle of the new machines in a chosen landscape. OUT, B=landscape, SHAPE, T=seconds, D=distance list
export default async ({ open, snap }) => {
  const o = process.env.OUT ?? 'boj', p = await open(process.env.DEV ?? 'mac');
  for (const b of (process.env.B ?? '5').split(',').map(Number)) {
    await p.evaluate(async ([b, shape, T]) => {
      const { World } = await import('./js/sim/world.js'), { Solo } = await import('./js/play/session.js'), { mapOf } = await import('./js/ui/screens.js'), { KEY } = await import('./js/sim/defs.js');
      const w = new World({ map: mapOf({ biome: b, size: 112, seed: 33, shape }, 2), mode: 'bitva', metal: 5000, cap: 900, fog: false, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })) });
      const c = w.map.w / 2, L = ['blecha', 'blecha', 'blecha', 'kladivo', 'kladivo', 'petarda', 'rosomak', 'rosomak', 'kobra', 'namraza', 'kovadlina', 'kudlanka', 'buldok', 'ul', 'lisaj', 'cmelak', 'salamandr', 'golem'];
      for (const s of [0, 1]) { const k = s ? 1 : -1, ids = []; for (let i = 0; i < 90; i++) { const row = Math.floor(i / 12); ids.push(w.spawn(KEY[L[i % L.length]], s, c + k * (9 + row * 1.7), c + (i % 12 - 5.5) * 2, s ? Math.PI : 0).id); } for (const g of s ? ['veles', 'stribog'] : ['jaga', 'svarog']) ids.push(w.spawn(KEY[g], s, c + k * 15, c + (g === 'jaga' || g === 'veles' ? -7 : 8), s ? Math.PI : 0).id); w.apply(s, [2, 0, Math.round((c - k * 12) * 8), Math.round(c * 8), ...ids]); }
      vyhen.play(w, 0, new Solo(0)); for (let i = 0; i < T * 20; i++) { w.step([]); if (i % 4 === 0) step(1, .2); } vyhen.match.rig.jump(c, c, 40, true); step(6, .04);
    }, [b, +(process.env.SHAPE ?? 4), +(process.env.T ?? 9)]);
    for (const d of (process.env.D ?? '38,22').split(',')) { await p.evaluate(d => { const w = vyhen.match.s.w, c = w.map.w / 2; vyhen.match.rig.jump(c - (d < 30 ? 7 : 0), c, d, true); step(6, .04); }, +d); await snap(p, `${o}-${b}-${d}`); }
  }
  console.log('chyby', p.errs.length, p.errs.slice(0, 3)); await p.close();
};
