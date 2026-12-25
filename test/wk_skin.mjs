export default async ({ js, shot, wait, call, S }) => {
  await js(async () => { vyhen.hold = true; window.step = (n = 1, dt = .05) => { const v = vyhen; v.hold = false; for (let i = 0; i < n; i++) { const r = v.r.render; if (i < n - 1) v.r.render = function () { this.clear(); this.beams.n = this.over.n = this.ground.n = 0; }; v.last = performance.now() - dt * 1000; v.frame(performance.now()); v.r.render = r; } v.hold = true; }; step(3); return 1; });
  for (const [n, w, h] of [['land', 874, 402], ['port', 402, 874]]) {
    await call('POST', S + '/window/rect', { width: w, height: h }); await wait(500);
    const g = await js(async () => [innerWidth, innerHeight]); await call('POST', S + '/window/rect', { width: w + (w - g[0]), height: h + (h - g[1]) }); await wait(500);
    await js(async () => { vyhen.menu(); vyhen.size(); step(3); return 1; }); await wait(600); await shot('wks-' + n + '-titul');
    await js(async () => { vyhen.screens.open('bitva'); step(3); return 1; }); await wait(1500); await js(async () => { step(1); return 1; }); await shot('wks-' + n + '-bitva');
    await js(async () => { const { World } = await import('/dist/js/sim/world.js'), { Solo } = await import('/dist/js/play/session.js'), { mapOf } = await import('/dist/js/ui/screens.js'), { KEY } = await import('/dist/js/sim/defs.js');
      const w = new World({ map: mapOf({ biome: 5, size: 112, seed: 21, shape: 0 }, 2), mode: 'bitva', metal: 5000, cap: 300, fog: false, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })) }), s = w.map.spawns[0], put = (k, x, y) => (KEY[k].b ? w.place(KEY[k], 0, Math.round(s.x + x), Math.round(s.y + y), 1) : w.spawn(KEY[k], 0, s.x + x, s.y + y, .6));
      put('strojirna', 6, -4); put('kancelar', -9, 3); for (let i = 0; i < 20; i++) put(['kladivo', 'kobra', 'kudlanka', 'rosomak', 'buldok'][i % 5], -5 + (i % 5) * 2, 7 + Math.floor(i / 5) * 2); w.players[0].pick = 1; w.players[0].offer = [2, 5, 9]; w.players[0].lvl = 2;
      vyhen.play(w, 0, new Solo(0)); vyhen.match.rig.jump(s.x, s.y + 3, innerWidth < innerHeight ? 34 : 26, true); step(8); document.querySelector('.tab[data-t=stroje]')?.click(); step(6); return 1; }); await wait(700); await js(async () => { step(3); return 1; }); await shot('wks-' + n + '-hra');
  }
};
