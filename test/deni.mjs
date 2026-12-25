// What happens on the map: laboratory, supplies, meteors, storm, vein, bursting vent. DEV=mac,port BIOMES=0,3,5
import { hands } from './hand.mjs';
export default async ({ open, snap }) => {
  for (const d of (process.env.DEV ?? 'mac').split(',')) for (const biome of (process.env.BIOMES ?? '0').split(',').map(Number)) {
    const p = await open(d), H = await hands(p, d !== 'mac'), S = (f, a) => p.evaluate(f, a), T = d + biome;
    await H.step(4);
    await S(async biome => { const { battle } = await import('./js/ui/screens.js'); vyhen.start(battle({ biome, shape: 0, size: 144, seed: 7, sides: '1v1', diff: 0, style: 0, metal: 2500, army: 1, fog: false, events: true })); }, biome);
    await H.step(4);
    const L = await S(() => vyhen.match.s.w.life.labs.map(l => [l.x, l.y])); console.log(T, 'laboratoře', JSON.stringify(L), 'moře', await S(() => vyhen.match.s.w.sea));
    const look = (x, y, dist) => S(([x, y, d]) => { vyhen.match.rig.jump(x, y, d, true); }, [x, y, dist]);
    const [lx, ly] = L[0]; await look(lx, ly, 22);
    await S(async ([x, y]) => { const { KEY } = await import('./js/sim/defs.js'), w = vyhen.match.s.w; for (let i = 0; i < 7; i++) w.spawn(KEY[i % 3 ? 'kladivo' : 'cvrcek'], 0, x - 3 + i, y + 2.5 + (i % 2), -1.5); }, [lx, ly]);
    await H.step(8); await snap(p, 'd-lab1-' + T); await H.fwd(5); await H.step(6); await snap(p, 'd-lab2-' + T); await H.fwd(5); await H.step(6); await snap(p, 'd-lab3-' + T); console.log(T, 'laboratoř patří', await S(() => vyhen.match.s.w.life.labs[0].team), await S(() => [...document.querySelectorAll('.nw')].map(e => e.textContent).join(' | ')));
    // Supplies
    await S(() => { vyhen.match.s.w.life.dropAt = vyhen.match.s.w.tick + 1; }); await H.fwd(8); const D = await S(() => { const q = vyhen.match.s.w.life.drops[0]; return q && [q.x, q.y, q.k, q.t]; }); console.log(T, 'zásilka', JSON.stringify(D));
    if (D) { await look(D[0], D[1] - 3, 34); await H.step(14); await snap(p, 'd-zas1-' + T); await H.fwd(9); await look(D[0], D[1], 20); await H.step(30); await snap(p, 'd-zas2-' + T);
      await S(async ([x, y]) => { const { KEY } = await import('./js/sim/defs.js'), w = vyhen.match.s.w, e = w.spawn(KEY.cvrcek, 0, x + 5, y, 3.1); w.apply(0, [1, 0, Math.round(x * 8), Math.round(y * 8), e.id]); }, D); await H.fwd(4); await H.step(3); await snap(p, 'd-zas3-' + T); console.log(T, 'zásilka vzata', await S(() => vyhen.match.s.w.life.drops.length === 0), await S(() => [...document.querySelectorAll('.nw')].map(e => e.textContent).join(' | '))); }
    // Weather of each kind: call the generator until it draws the kind we want
    const make = k => S(k => { const w = vyhen.match.s.w, L = w.life; for (let i = 0; i < 60; i++) { L.now = null; L.last = 0; L.next = w.tick; w.step([]); for (const f of vyhen.match.s.hooks) f(w); if (L.now && L.now.k === k) return L.now.pts.slice(0, 6); } return null; }, k);
    const M = await make(2); if (M) { await look(M[0], M[1], 30); await H.fwd(6); await H.step(6); await snap(p, 'd-met1-' + T); await H.fwd(3.2); await H.step(4, .05); await snap(p, 'd-met2-' + T); await H.step(5, .05); await snap(p, 'd-met3-' + T); await H.step(8, .05); await snap(p, 'd-met4-' + T); await H.fwd(16); }
    const Z = await make(3); if (Z) { await look(Z[0], Z[1], 24); await H.fwd(7); await H.step(8); await snap(p, 'd-zila1-' + T); await H.fwd(2); await H.step(30); await snap(p, 'd-zila2-' + T); }
    const B = await make(4); if (B) { await look(B[0], B[1], 26); await H.fwd(7); await H.step(20); await snap(p, 'd-pruduch1-' + T); await H.fwd(1); await H.step(4); for (let i = 0; i < 6 && !(await S(() => vyhen.match.s.w.life.now && vyhen.match.s.w.life.now.t < -1)); i++) await H.step(6); await snap(p, 'd-pruduch2-' + T); await H.fwd(5); }
    const W = await make(1); await look(lx, ly, 32); await H.fwd(8); await H.step(40); await snap(p, 'd-boure1-' + T); await H.step(90); await snap(p, 'd-boure2-' + T); console.log(T, 'bouře', !!W, 'temno', await S(() => vyhen.sc.show.gloom.toFixed(2)), 'výhled', await S(() => vyhen.match.s.w.sight));
    console.log(T, 'chyby', p.errs.length, p.errs.slice(0, 3)); await p.close();
  }
};
