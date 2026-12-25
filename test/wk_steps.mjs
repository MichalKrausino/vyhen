export default async ({ js, shot, wait, call, S }) => {
  await js(async () => { vyhen.hold = true; window.step = (n = 1, dt = .05) => { const v = vyhen; v.hold = false; for (let i = 0; i < n; i++) { const r = v.r.render; if (i < n - 1) v.r.render = function () { this.clear(); this.beams.n = this.over.n = this.ground.n = 0; }; v.last = performance.now() - dt * 1000; v.frame(performance.now()); v.r.render = r; } v.hold = true; }; });
  for (const [n, w, h] of [['land', 844, 390], ['port', 390, 844]]) {
    await call('POST', S + '/window/rect', { width: w, height: h }); await wait(500);
    const g = await js(async () => [innerWidth, innerHeight]); await call('POST', S + '/window/rect', { width: w + (w - g[0]), height: h + (h - g[1]) }); await wait(500); console.log(n, await js(async () => [innerWidth, innerHeight]));
    await js(async () => { vyhen.menu(); vyhen.size(); step(3); }); await wait(500); await shot('wkl-' + n + '-titul');
    await js(async () => { const s = await import('/dist/js/ui/screens.js'); vyhen.start(s.survival({ biome: 0, size: 128, seed: 7, diff: 0, metal: 900, army: 1, fog: true })); step(60, .05); vyhen.match.ctl.choose(vyhen.match.s.w.ents.filter(e => e.owner === 0 && e.def.bp).slice(0, 1)); step(80, .05); }); await wait(400); await shot('wkl-' + n + '-hra');
    await js(async () => { vyhen.menu(); vyhen.screens.open('nastaveni'); step(5, .05); }); await wait(500); await shot('wkl-' + n + '-nast');
  }
};
