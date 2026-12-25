// The waiting page of the two-player lobby on every screen shape.
export default async ({ snap }) => {
  const { launch, serve } = await import('./shot.mjs'); const port = 9000 + Math.floor(Math.random() * 90), sv = await serve(port), b = await launch();
  for (const [n, vp] of [['port', { width: 390, height: 844 }], ['land', { width: 844, height: 390 }], ['mac', { width: 1440, height: 800 }]]) {
    const cx = await b.newContext({ viewport: vp, hasTouch: n !== 'mac', isMobile: n !== 'mac' }), p = await cx.newPage();
    p.on('pageerror', e => console.log('chyba', e.message));
    await p.goto(`http://localhost:${port}/dist/index.html?dva=s${n}`); await p.waitForFunction(() => window.vyhen);
    await p.evaluate(() => { const v = vyhen; v.hold = true; v.calm = () => 0; window.step = (n = 1, dt = .05) => { v.hold = false; for (let i = 0; i < n; i++) { v.last = performance.now() - dt * 1000; v.frame(performance.now()); } v.hold = true; }; step(2); });
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /^Ve dvou/.test(b.textContent.trim())); b.click(); });
    await p.waitForTimeout(700); await p.evaluate(() => { const t = document.querySelector('claude-share'); if (t) t.hidden = false; });
    console.log(n, await p.evaluate(() => { const s = document.querySelector('.sheet'), r = s.getBoundingClientRect(), B = s.querySelector('.body'); return JSON.stringify({ cls: s.className, x: r.x | 0, y: r.y | 0, w: r.width | 0, h: r.height | 0, scroll: B.scrollHeight - B.clientHeight }); }));
    await snap(p, 'sam-' + n); await cx.close();
  }
  await b.close(); sv.close?.();
};
