// A pair of hands: real touch and mouse events on the running page.
export const hands = async (page, touch) => {
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const step = (n = 2, dt = .05) => page.evaluate(([n, dt]) => window.step(n, dt), [n, dt]);
  const H = {
    step,
    async at(x, y) { if (touch) { await T('touchStart', [[x, y]]); await page.waitForTimeout(30); await T('touchEnd', []); } else await page.mouse.click(x, y); await step(2); },
    async sel(s) { const b = await page.locator(s).first().boundingBox({ timeout: 4000 }).catch(() => null); if (!b) throw new Error('není vidět: ' + s); const v = page.viewportSize(); if (b.x + b.width / 2 > v.width || b.y + b.height / 2 > v.height || b.x + b.width / 2 < 0) { await page.locator(s).first().scrollIntoViewIfNeeded(); return H.sel(s); } await H.at(b.x + b.width / 2, b.y + b.height / 2); },
    async drag(x0, y0, x1, y1, n = 8, hold = 0) {
      if (touch) { await T('touchStart', [[x0, y0]]); if (hold) await page.waitForTimeout(hold); for (let i = 1; i <= n; i++) { await T('touchMove', [[x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]]); await step(1, .016); } await T('touchEnd', []); }
      else { await page.mouse.move(x0, y0); await page.mouse.down(); for (let i = 1; i <= n; i++) { await page.mouse.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await step(1, .016); } await page.mouse.up(); }
      await step(2);
    },
    async pinch(cx, cy, d0, d1, n = 8) { await T('touchStart', [[cx - d0, cy], [cx + d0, cy]]); for (let i = 1; i <= n; i++) { const d = d0 + (d1 - d0) * i / n; await T('touchMove', [[cx - d, cy], [cx + d, cy]]); await step(1, .016); } await T('touchEnd', []); await step(2); },
    /** Screen position of a map point in CSS pixels. */
    xy: (gx, gy) => page.evaluate(([gx, gy]) => { const M = vyhen.match, p = M.cam.project(gx, Math.max(0, M.s.w.nav.height(gx, gy)), gy); return [p[0] / vyhen.dpr, p[1] / vyhen.dpr]; }, [gx, gy]),
    async map(gx, gy) { const [x, y] = await H.xy(gx, gy); await H.at(x, y); },
    /** Let the game run without drawing. */
    fwd: s => page.evaluate(s => { const M = vyhen.match, W = M.s.w, e = M.sc.events; M.sc.events = () => {}; for (let i = 0; i < s * 20; i++) { W.step(M.s.src.take(W)); for (const f of M.s.hooks) f(W); } M.sc.events = e; M.hud.refresh(); window.step(2); }, s),
    get: f => page.evaluate(f),
  };
  return H;
};
