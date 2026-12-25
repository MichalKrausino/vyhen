// The other three landscapes with a base, an army and ships.
export default async ({ open, snap }) => {
  const p = await open('mac');
  for (const b of [1, 2, 3]) {
    console.log(b, await p.evaluate(async b => {
      const { battle } = await import('./js/ui/screens.js'), { KEY } = await import('./js/sim/defs.js'); vyhen.start(battle({ biome: b, size: 144, seed: 12 + b, sides: '1v1', diff: 2, style: 0, metal: 900, army: 2, fog: false }));
      const M = vyhen.match, W = M.s.w, s = W.map.spawns[0], P = W.players; P[0].cap = P[1].cap = 999; const n = W.map.w; let best = null;
      // The widest water nearest to our base.
      for (let y = 4; y < n - 4; y += 2) for (let x = 4; x < n - 4; x += 2) { const c = W.nav.clr[2]?.[y * n + x] ?? 0; const q = Math.min(c, 7) * 6 - Math.hypot(x - s.x, y - s.y) * .35; if (c > 2 && (!best || q > best.q)) best = { x, y, q, c }; }
      ['kladivo', 'kovadlina', 'dikobraz', 'golem', 'perlik', 'salamandr', 'pavouk', 'rejnok'].forEach((k, i) => W.spawn(KEY[k], 0, s.x + (i % 4) * 2.8 - 5, s.y + 6 + Math.floor(i / 4) * 3, 0.4));
      if (best && !W.slag) ['sumec', 'jeseter', 'jeseter', 'stika', 'stika', 'vodnik'].forEach((k, i) => W.spawn(KEY[k], i > 3 ? 1 : 0, best.x + (i % 3) * 3.4 - 3, best.y + Math.floor(i / 3) * 3, 0.6));
      W.place(KEY.dilna, 0, Math.round(s.x - 9), Math.round(s.y - 3), 1); W.place(KEY.fuze, 0, Math.round(s.x + 5), Math.round(s.y - 3), 1); W.place(KEY.kopule, 0, Math.round(s.x + 10), Math.round(s.y), 1);
      vyhen.r.scale = 1; vyhen.pace = () => {}; M.hud.root.hidden = true; window.see = (x, y, d) => M.rig.jump(x, y, d, true); see(s.x, s.y + 3, 32); step(60); window.B = best; window.SS = s; return JSON.stringify([best, W.slag]);
    }, b)); await snap(p, 'bio' + b + '-a');
    await p.evaluate(() => { if (B && !vyhen.match.s.w.slag) see(B.x, B.y, 30); else see(SS.x + 14, SS.y - 12, 62); step(12); }); await snap(p, 'bio' + b + '-b');
  }
};
