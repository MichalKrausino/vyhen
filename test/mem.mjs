// How much graphics memory and script heap the game holds on a phone-sized screen at full density.
import { serve, launch } from './shot.mjs';
const port = 9900 + Math.floor(Math.random() * 90), s = await serve(port), b = await launch();
try {
  for (const [name, vp] of [['iPhone na šířku', { width: 844, height: 390 }], ['iPhone na výšku', { width: 390, height: 844 }], ['Mac', { width: 1495, height: 845 }]]) {
    const cx = await b.newContext({ viewport: vp, deviceScaleFactor: name === 'Mac' ? 2 : 3, hasTouch: name !== 'Mac', isMobile: name !== 'Mac' }), p = await cx.newPage();
    await p.addInitScript(() => {
      const G = WebGL2RenderingContext.prototype, M = window.__m = { tex: new Map(), buf: new Map(), rb: new Map(), up: 0 };
      const bpp = f => ({ 0x8058: 4, 0x8C43: 4, 0x8C3A: 4, 0x881A: 8, 0x8814: 16, 0x822D: 2, 0x8229: 1, 0x822B: 2, 0x8D7C: 4, 0x81A5: 2, 0x81A6: 4, 0x8CAC: 4, 0x88F0: 4, 0x1908: 4, 0x1907: 3, 0x1903: 1, 0x8227: 2, 0x822F: 4, 0x822E: 4, 0x8230: 8, 0x8D62: 2, 0x8D48: 1 }[f] ?? (console.log('neznámý formát', f.toString(16)), 4));
      const bound = new Map(); let unit = 0;
      const wrap = (n, f) => { const o = G[n]; G[n] = function (...a) { const r = o.apply(this, a); try { f.call(this, a, r); } catch (e) { console.log(n + ' ' + e.message); } return r; }; };
      wrap('activeTexture', a => { unit = a[0]; }); wrap('bindTexture', a => bound.set(unit + ':' + a[0], a[1]));
      wrap('texStorage2D', a => { const t = bound.get(unit + ':' + a[0]); let q = 0; for (let l = 0; l < a[1]; l++) q += Math.max(1, a[3] >> l) * Math.max(1, a[4] >> l); M.tex.set(t, q * bpp(a[2]) * (a[0] === 0x8513 ? 6 : 1)); });
      wrap('texStorage3D', a => { const t = bound.get(unit + ':' + a[0]); let q = 0; for (let l = 0; l < a[1]; l++) q += Math.max(1, a[3] >> l) * Math.max(1, a[4] >> l) * a[5]; M.tex.set(t, q * bpp(a[2])); });
      wrap('texImage2D', a => { const t = bound.get(unit + ':' + a[0]); if (a.length >= 9) M.tex.set(t, Math.max(M.tex.get(t) ?? 0, a[3] * a[4] * bpp(a[2]) * 1.0)); else M.tex.set(t, Math.max(M.tex.get(t) ?? 0, (a[5].width || 0) * (a[5].height || 0) * bpp(a[2]) * 1.34)); });
      wrap('deleteTexture', a => M.tex.delete(a[0]));
      const bb = new Map(); let vao = null; wrap('bindBuffer', a => bb.set(a[0], a[1])); wrap('bindVertexArray', a => { vao = a[0]; });
      wrap('bufferData', a => { const n = typeof a[1] === 'number' ? a[1] : a[1]?.byteLength ?? 0; M.buf.set(bb.get(a[0]), n); });
      wrap('deleteBuffer', a => M.buf.delete(a[0]));
      let rb = null; wrap('bindRenderbuffer', a => { rb = a[1]; }); wrap('renderbufferStorage', a => M.rb.set(rb, a[2] * a[3] * bpp(a[1]))); wrap('renderbufferStorageMultisample', a => M.rb.set(rb, a[1] * a[3] * a[4] * bpp(a[2]))); wrap('deleteRenderbuffer', a => M.rb.delete(a[0]));
      window.__sum = () => { const S = m => [...m.values()].reduce((x, y) => x + y, 0) / 1048576; const c = vyhen.cv; return { textury: +S(M.tex).toFixed(1), buffery: +S(M.buf).toFixed(1), rb: +S(M.rb).toFixed(1), platno: [c.width, c.height], platnoMB: +(c.width * c.height * 4 * 3 / 1048576).toFixed(1), kusu: [M.tex.size, M.buf.size, M.rb.size], nej: [...M.tex.values()].sort((a, b) => b - a).slice(0, 8).map(x => +(x / 1048576).toFixed(1)) }; };
    });
    p.on('console', m => { if (/neznámý|texS|bufferD|texI/.test(m.text())) console.log(m.text().slice(0, 200)); });
    await p.goto(`http://localhost:${port}/dist/index.html`); await p.waitForFunction(() => window.vyhen, null, { timeout: 90000 });
    await p.evaluate(() => { const v = vyhen; v.hold = true; v.calm = () => 0; window.step = (n = 1, dt = .05) => { v.hold = false; for (let i = 0; i < n; i++) { v.last = performance.now() - dt * 1000; v.frame(performance.now()); } v.hold = true; }; });
    await p.evaluate(() => step(2)); const cdp = await cx.newCDPSession(p); await cdp.send('HeapProfiler.enable');
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); const u = await cdp.send('Runtime.getHeapUsage'); return { js: +(u.usedSize / 1048576).toFixed(1), pole: +((u.backingStorageSize ?? 0) / 1048576).toFixed(1) }; };
    console.log(name, 'titul', JSON.stringify({ ...(await p.evaluate(() => __sum())), ...(await heap()) }));
    await p.evaluate(() => { vyhen.test ? 0 : 0; const b = [...document.querySelectorAll('button')].find(b => /^Rychlá bitva/.test(b.textContent.trim())); b.click(); }); await p.evaluate(() => step(1));
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /Začít|Do bitvy|Spustit/.test(b.textContent)); b.click(); }); await p.evaluate(() => step(3));
    console.log(name, 'bitva', JSON.stringify({ ...(await p.evaluate(() => __sum())), ...(await heap()) }));
    // Start several battles in a row: nothing may pile up.
    for (let i = 0; i < 4; i++) { await p.evaluate(() => { vyhen.start({ ...vyhen.lastCfg, map: { ...vyhen.lastCfg.map, seed: (vyhen.lastCfg.map.seed + 1) | 0 } }); step(2); }); }
    console.log(name, 'pátá bitva', JSON.stringify({ ...(await p.evaluate(() => __sum())), ...(await heap()) }));
    await p.evaluate(() => { vyhen.test(); step(3); }); console.log(name, 'zkouška výkonu', JSON.stringify({ ...(await p.evaluate(() => __sum())), ...(await heap()) }));
    await cx.close();
  }
} finally { await b.close(); s.close(); }
