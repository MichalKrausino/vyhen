// An iPhone held sideways: the page under the notch, the page beside it, upright, and a Mac.
import { serve, launch } from './shot.mjs';
const port = 9560, sv = await serve(port), b = await launch(), UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
for (const [n, w, h, ua] of [['pod výřezem', 852, 393, UA], ['vedle výřezu', 734, 340, UA], ['na výšku', 393, 700, UA], ['Mac', 1200, 700, undefined]]) {
  const cx = await b.newContext({ viewport: { width: w, height: h }, screen: ua ? { width: 393, height: 852 } : { width: 1470, height: 956 }, userAgent: ua, hasTouch: !!ua, isMobile: !!ua, deviceScaleFactor: 1 }), p = await cx.newPage(); p.on('pageerror', e => console.log('chyba', e.message));
  await p.goto(`http://localhost:${port}/dist/index.html`); await p.waitForFunction(() => window.vyhen); await p.evaluate(() => { const v = vyhen; v.hold = true; v.calm = () => 0; window.step = (n = 1, dt = .05) => { v.hold = false; for (let i = 0; i < n; i++) { v.last = performance.now() - dt * 1000; v.frame(performance.now()); } v.hold = true; }; step(1); });
  const box = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x, r.y, innerWidth - r.right, innerHeight - r.bottom].map(Math.round); }, s);
  const t = await box('.plates'); await p.evaluate(async () => { const q = await import('./js/ui/screens.js'); vyhen.start(q.survival({ biome: 0, size: 128, seed: 7, diff: 0, metal: 900, army: 1, fog: true })); step(3); });
  console.log(n, 'nabídka', t, 'lišta', await box('.top'), 'spodek', await box('.foot'), 'obrazovka', await p.evaluate(() => [screen.width, screen.height, innerWidth])); await cx.close();
}
await b.close(); sv.close?.(); process.exit(0);
