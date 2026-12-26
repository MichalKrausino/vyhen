// Building with the Crystals the way a player does it: no builders, light first. DEV=port,mac
import { hands } from './hand.mjs';
export default async ({ open, snap }) => {
  for (const d of (process.env.DEV ?? 'port,mac').split(',')) {
    const p = await open(d), H = await hands(p, d !== 'mac'), ok = (c, t, x = '') => console.log(c ? ' ok ' : 'CHYBA', d, t, x), S = (f, a) => p.evaluate(f, a), wait = async (n = 6) => { await p.waitForTimeout(200); await H.step(n); };
    await S(async () => { const { S } = await import('./js/ui/settings.js'); S.race = 2; const { battle } = await import('./js/ui/screens.js'); vyhen.start(battle({ biome: 0, shape: 0, size: 112, seed: 5, sides: '1v1', diff: 0, style: 0, metal: 1500, army: 1, fog: true, events: false, foe: 0 })); });
    await wait(8); await H.fwd(1); await wait(4);
    const n = k => S(k => vyhen.match.s.w.ents.filter(e => e.owner === vyhen.match.s.me && e.def.key === k).length, k), note = () => S(() => document.querySelector('.note')?.textContent ?? document.querySelector('.news')?.textContent ?? '');
    ok(await p.locator('.sb', { hasText: 'Stavitel' }).count() === 0 && await S(() => [...document.querySelectorAll('.left .sb')].every(b => b.textContent.trim())), 'žádné tlačítko stavitele');
    // The closest free ore inside the light, by the menu
    const where = await S(() => { const M = vyhen.match, w = M.s.w, me = M.s.p, g = me.turf, W = w.map.w; const a = w.map.ores.map((o, i) => ({ x: o.x, y: o.y, i, d: Math.hypot(o.x - me.sx, o.y - me.sy), lit: g[Math.floor(o.y) * W + Math.floor(o.x)] })).filter(o => !w.oreUse[o.i]).sort((a, b) => a.d - b.d); return { near: a.find(o => o.lit), dark: a.find(o => !o.lit && w.fog.exp[M.s.team][Math.floor(o.y) * W + Math.floor(o.x)]) }; });
    const place = async (key, x, y, press) => {
      await S(k => { vyhen.match.hud.setTab(k, true); }, key === 'krystalizator' ? 'vyroba' : 'eko'); await wait(4);
      await S(([k, x, y]) => { const M = vyhen.match; M.rig.jump(x, y, 24, true); step(3); }, [key, x, y]); await wait(4);
      await p.locator('.strip .card', { hasText: { geoda: 'Geoda', obelisk: 'Obelisk', krystalizator: 'Krystalizátor' }[key] }).first().click(); await wait(4);
      await H.map(x, y); await wait(4); await snap(p, `st2-${d}-${key}-${press}`);
      const why = await note(); if (press) { const b = p.locator('.act.main', { hasText: 'Postavit' }); if (await b.count() && await b.isEnabled()) await b.click(); await wait(3); } return why;
    };
    if (where.near) { const a = await n('geoda'); const t = await place('geoda', where.near.x, where.near.y, 1); ok(await n('geoda') === a + 1, 'geoda ve světle roste', t); }
    if (where.dark) { const a = await n('geoda'); await S(() => vyhen.match.ctl.cancel()); const t = await place('geoda', where.dark.x, where.dark.y, 1); ok(await n('geoda') === a, 'mimo světlo nejde', t); await S(() => vyhen.match.ctl.cancel()); }
    const s = await S(() => { const me = vyhen.match.s.p; return [me.sx, me.sy]; }), a = await n('obelisk'); const t = await place('obelisk', s[0] + 8, s[1] + 3, 1); ok(await n('obelisk') === a + 1, 'obelisk se sešle', t);
    const b = await n('krystalizator'); const z = await S(async ([x, y]) => { const { KEY } = await import('./js/sim/defs.js'), M = vyhen.match, w = M.s.w; for (let r = 5; r < 11; r++) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r); if (!w.canPlace(KEY.krystalizator, X - 2, Y - 2, M.s.me)) return [X, Y]; } return null; }, s), u = await place('krystalizator', z[0], z[1], 1); ok(await n('krystalizator') === b + 1, 'krystalizátor roste sám', u);
    if (!where.dark) { const q = await S(() => { const M = vyhen.match, w = M.s.w, me = M.s.p, W = w.map.w; return w.map.ores.map((o, i) => ({ x: o.x, y: o.y, i })).find(o => !w.oreUse[o.i] && !me.turf[Math.floor(o.y) * W + Math.floor(o.x)] && w.fog.exp[M.s.team][Math.floor(o.y) * W + Math.floor(o.x)]) ?? null; }); if (q) { const a = await n('geoda'), t = await place('geoda', q.x, q.y, 1); ok(await n('geoda') === a, 'mimo světlo nejde', t); await S(() => vyhen.match.ctl.cancel()); } else console.log('   žádná známá žíla ve tmě'); }
    await H.fwd(20); await wait(6); await snap(p, 'st2-' + d + '-pak');
    console.log('   postaveno', await S(() => vyhen.match.s.w.ents.filter(e => e.owner === vyhen.match.s.me && e.def.b).map(e => e.def.key + ' ' + Math.round(e.build * 100) + '%').join(', ')));
    console.log(d, 'chyby', p.errs.length, p.errs.slice(0, 3)); await p.close();
  }
};
