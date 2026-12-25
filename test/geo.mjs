// Triangles, corners and build time of every model, per detail level.
import { model } from '../dist/js/render/kit.js'; import '../dist/js/render/units.js'; import '../dist/js/render/buildings.js'; import '../dist/js/render/giants.js'; import '../dist/js/render/units2.js'; import '../dist/js/render/giants2.js'; import { DEFS } from '../dist/js/sim/defs.js';
const tot = [0, 0, 0], rows = []; const t0 = performance.now();
for (const d of DEFS) { const t = performance.now(), M = model(d.key), ms = performance.now() - t; const g = k => M.parts.reduce((a, p) => a + (p.g[k].idx.length) / 3, 0), v = k => M.parts.reduce((a, p) => a + (p.g[k].n), 0); rows.push([d.key, M.parts.length, ...[0, 1, 2].map(k => `${g(k)}/${v(k)}`), ms.toFixed(1)]); }
for (const r of rows) console.log(r.map((x, i) => String(x).padEnd(i ? 12 : 14)).join('')); console.log('celkem ms', (performance.now() - t0).toFixed(0));
