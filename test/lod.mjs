// Same view with every machine in full detail and with the automatic choice.
export default async ({ open, snap }) => {
  const p = await open('mac');
  await p.evaluate(async () => {
    const { battle } = await import('./js/ui/screens.js'), { KEY } = await import('./js/sim/defs.js'); vyhen.start(battle({ biome: 0, size: 144, seed: 21, sides: '1v1', diff: 2, style: 0, metal: 900, army: 2, fog: false }));
    const M = vyhen.match, W = M.s.w, s = W.map.spawns[0]; W.players[0].cap = 999; ['kladivo', 'kovadlina', 'dikobraz', 'cvrcek', 'golem', 'vazka', 'perlik', 'salamandr', 'stitonos', 'pavouk', 'hrom', 'prubojnik', 'bagr', 'ostnac', 'srsen', 'sokol'].forEach((k, i) => W.spawn(KEY[k], 0, s.x + (i % 8) * 2.6 - 10, s.y + 6 + Math.floor(i / 8) * 3, 0.4));
    W.place(KEY.dilna, 0, Math.round(s.x - 9), Math.round(s.y - 3), 1); W.place(KEY.parni, 0, Math.round(s.x + 5), Math.round(s.y - 3), 1); W.place(KEY.delo, 0, Math.round(s.x + 9), Math.round(s.y - 1), 1); W.place(KEY.strojirna, 0, Math.round(s.x + 6), Math.round(s.y + 1), .55);
    W.players[1].alive = true; vyhen.r.scale = 1; vyhen.pace = () => {}; M.hud.root.hidden = true; window.see = d => { M.rig.jump(s.x, s.y + 3, d, true); }; see(31); step(40);
  });
  for (const d of [31, 18, 60]) for (const m of ['plny', 'auto']) { await p.evaluate(([d, m]) => { see(d); const sc = vyhen.sc; if (!sc._d) sc._d = sc.detail; sc.detail = m === 'plny' ? () => 0 : sc._d; step(2, .001); }, [d, m]); await snap(p, `lod-${d}-${m}`); if (m === 'auto') console.log(d, await p.evaluate(() => [vyhen.sc.detail(.62), Math.round(vyhen.r.stats.tris)])); }
};
