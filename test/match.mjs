import { World } from '../dist/js/sim/world.js';
import { DEFS } from '../dist/js/sim/defs.js';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.split('=')[1] : d; };
const styles = arg('styles', '0,1').split(',').map(Number), seed = +arg('seed', 3), size = +arg('size', 128), max = +arg('min', 30) * 60 * 20, diff = +arg('diff', 2), biome = +arg('biome', 0), liq = +arg('liq', .25), quiet = arg('q', 0), mode = arg('mode', 'bitva');
const n = styles.length;
const cfg = { map: { size, slots: mode === 'preziti' ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : 6, seed, biome, liquid: liq, relief: +arg('relief', .5), ore: 1 }, mode, metal: 700, cap: +arg('cap', 200), fog: true, diff: 1,
  slots: styles.map((s, i) => ({ kind: 'ai', team: mode === 'preziti' ? 0 : i, name: 'AI' + i, color: i, diff, style: s, spawn: i })) };
const t0 = performance.now(); const w = new World(cfg);
let worst = 0, sum = 0, maxE = 0; const made = {}, bmade = {}; let buckets = [];
for (let t = 0; t < max && w.winner < 0; t++) {
  const a = performance.now(); w.step([]); const d = performance.now() - a; sum += d; if (d > worst) worst = d; maxE = Math.max(maxE, w.ents.length);
  for (let i = 0; i < w.evN; i++) { const e = w.ev[i]; if (e.k === 10) made[DEFS[e.a].key] = (made[DEFS[e.a].key] || 0) + 1; if (e.k === 9 || e.k === 11) bmade[DEFS[e.a].key] = (bmade[DEFS[e.a].key] || 0) + 1; }
  if (!quiet && t % (60 * 20) === 0 && t) {
    const m = t / 1200;
    console.log(`${String(m).padStart(3)}m ents ${String(w.ents.length).padStart(4)} ` + w.players.map(p => `| P${p.id} ${p.alive ? '' : 'DEAD '}kov ${p.metal | 0} +${p.inc.toFixed(0)} pow ${p.sup | 0}/${p.dem | 0} pop ${p.pop} lvl ${p.lvl} k ${p.st.killed}/${p.st.lost}` + (p.ai ? ` mode ${p.ai.mode} atk ${p.ai.atk}` : '')).join(' ') + (w.horde ? ` WAVE ${w.horde.wave}` : ''));
  }
}
console.log(`seed ${seed} styles ${styles} winner ${w.winner} at ${(w.tick / 1200).toFixed(1)}m  avg ${(sum / w.tick).toFixed(2)}ms worst ${worst.toFixed(0)}ms maxEnts ${maxE} hash ${w.hash()} real ${((performance.now() - t0) / 1000).toFixed(0)}s` + (w.horde ? ` wave ${w.horde.wave}` : ''));
if (!quiet) { console.log('units', JSON.stringify(made)); console.log('bld', JSON.stringify(bmade)); }
