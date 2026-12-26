// Usage: node test/ui.mjs script.mjs  — plays the built page in a simulated device.
import fs from 'node:fs'; import path from 'node:path'; import { serve, launch, root } from './shot.mjs';
export const DEV = { nizky: { viewport: { width: 760, height: 336 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }, mac: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, land: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }, port: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true } };
export const open = async (b, port, dev, log = true) => {
  const cx = await b.newContext(DEV[dev]), page = await cx.newPage(); page.errs = [];
  page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && !/ReadPixels|GL Driver/.test(m.text()))) { if (/404|ERR_/.test(m.text())) return; page.errs.push(m.text()); if (log) console.log(`[${dev}]`, m.text().slice(0, 600)); } });
  page.on('pageerror', e => { page.errs.push(e.message); console.log(`[${dev} pageerror]`, e.message.slice(0, 600), e.stack?.split('\n').slice(1, 4).join(' | ')); });
  await page.goto(`http://localhost:${port}/dist/index.html`); await page.waitForFunction(() => window.vyhen, null, { timeout: 60000 });
  // Software rendering is slow: stop the page's own loop and draw only when asked.
  await page.evaluate(() => { const v = vyhen; v.hold = true; v.calm = () => 0; window.step = (n = 1, dt = .05) => { v.hold = false; for (let i = 0; i < n; i++) { const r = v.r.render; if (i < n - 1) v.r.render = function (c, d) { this.clear(); this.beams.n = this.over.n = this.ground.n = 0; }; v.last = performance.now() - dt * 1000; v.frame(performance.now()); v.r.render = r; } v.hold = true; }; });
  return page;
};
export const snap = async (page, name) => { await page.evaluate(() => step(1)); fs.mkdirSync(path.join(root, 'shots'), { recursive: true });
  // The canvas does not keep its picture, so draw and copy it in one go, then take the overlay on top.
  await page.evaluate(() => { const v = vyhen; let i = document.getElementById('kopie'); if (!i) { i = document.createElement('canvas'); i.id = 'kopie'; i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; v.cv.after(i); } step(1, .016); i.width = v.cv.width; i.height = v.cv.height; i.getContext('2d').drawImage(v.cv, 0, 0); });
  await page.screenshot({ path: path.join(root, 'shots', name + '.jpg'), type: 'jpeg', quality: 86 }); };
if (process.argv[1].endsWith('ui.mjs') && process.argv[2]) { const port = 9100 + Math.floor(Math.random() * 800), s = await serve(port), b = await launch(); try { await (await import(path.resolve(process.argv[2]))).default({ open: (d, l) => open(b, port, d, l), snap }); } finally { await b.close(); s.close(); } }
