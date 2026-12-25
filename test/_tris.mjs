export default async ({ open }) => {
  const p = await open('mac'); await p.setViewportSize({ width: 1495, height: 680 });
  await p.evaluate(() => { vyhen.test(); const B = vyhen.bench, f = B.frame.bind(B); B.frame = (ms, c) => f(50, c); });
  for (const n of [20, 60, 60, 60, 60, 60]) { await p.evaluate(n => step(n, .05), n); console.log(JSON.stringify(await p.evaluate(() => { const r = vyhen.r; vyhen.hold = false; const rr = r.drawBatches.bind(r), log = []; r.drawBatches = (a, b) => { const t0 = r.stats.tris, d0 = r.stats.draws; rr(a, b); log.push([b ? "stín" : "stroje", Math.round(r.stats.tris - t0), r.stats.draws - d0]); }; const used = r.used; step(1, .05); r.drawBatches = rr; return { log, d: Math.round(vyhen.cam.dist), tris: Math.round(r.stats.tris), draws: r.stats.draws, ents: vyhen.match.s.w.ents.length, geos: r.geos.length }; }))); }
  console.log(JSON.stringify(await p.evaluate(async () => { const { KEY } = await import('./js/sim/defs.js'); const sc = vyhen.sc, r = vyhen.r, out = {}; for (const k in KEY) { const m = sc.models?.[KEY[k].id] ?? sc.models?.[k]; if (!m) continue; out[k] = JSON.stringify(m).length; } return [Object.keys(sc).slice(0, 80), out]; })));
};
