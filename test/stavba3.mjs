// Building with the Rust the way a player does it: a truck brings the building, it can move house, a truck can be told to unload elsewhere. DEV=port,mac
import { hands } from './hand.mjs';
export default async ({ open, snap }) => {
  for (const d of (process.env.DEV ?? 'port,mac').split(',')) {
    const p = await open(d), H = await hands(p, d !== 'mac'), ok = (c, t, x = '') => console.log(c ? ' ok ' : 'CHYBA', d, t, x), S = (f, a) => p.evaluate(f, a), wait = async (n = 6) => { await p.waitForTimeout(200); await H.step(n); };
    await S(async () => { const { S } = await import('./js/ui/settings.js'); S.race = 3; const { battle } = await import('./js/ui/screens.js'); vyhen.start(battle({ biome: 0, shape: 0, size: 112, seed: 5, sides: '1v1', diff: 0, style: 0, metal: 4000, army: 1, fog: true, events: false, foe: 0 })); });
    await wait(8); await H.fwd(1); await wait(4);
    const n = k => S(k => vyhen.match.s.w.ents.filter(e => e.owner === vyhen.match.s.me && e.def.key === k).length, k), note = () => S(() => document.querySelector('.note')?.textContent ?? document.querySelector('.news')?.textContent ?? ''), btns = () => S(() => [...document.querySelectorAll('.acts .act')].map(e => e.textContent).join(' | '));
    ok(await p.locator('.sb', { hasText: 'Hyeny' }).count() === 1, 'tlačítko Hyeny', await S(() => document.querySelector('.sb .n')?.textContent));
    await p.locator('.sb', { hasText: 'Hyeny' }).click(); await wait(4); ok(await S(() => vyhen.match.ctl.units().every(e => e.def.key === 'hyena') && vyhen.match.ctl.sel.size === 2), 'vybere obě Hyeny', await btns()); await snap(p, 'st3-' + d + '-hyeny'); await S(() => vyhen.match.ctl.clear());
    const spot = (key, r0, r1) => S(async ([key, r0, r1]) => { const { KEY } = await import('./js/sim/defs.js'), M = vyhen.match, w = M.s.w, q = KEY[key], x = M.s.p.sx, y = M.s.p.sy; for (let r = r0; r < r1; r++) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r); const why = w.canPlace(q, X - q.w / 2, Y - q.h / 2, M.s.me); if (!why || (why === 4 && r0 > 14)) return [X, Y]; } return null; }, [key, r0, r1]);
    // A garage
    const g = await spot('garaz', 11, 15);
    await S(() => vyhen.match.hud.setTab('vyroba', true)); await wait(4); await S(([x, y]) => { vyhen.match.rig.jump(x, y, 24, true); step(3); }, g); await wait(4);
    await p.locator('.strip .card', { hasText: 'Garáž' }).first().click(); await wait(4); const t1 = await note(); await H.map(g[0], g[1]); await wait(4); await snap(p, 'st3-' + d + '-misto');
    { const b = p.locator('.act.main', { hasText: 'Postavit' }); if (await b.count() && await b.isEnabled()) await b.click(); await wait(4); }
    ok(await n('tahac') === 1 && await n('garaz') === 0, 'vyjel tahač', t1);
    ok(await S(() => vyhen.match.ctl.plans().length) === 1, 'na zemi je vidět, kam jede');
    await H.fwd(0.9); await wait(2); await snap(p, 'st3-' + d + '-cesta'); const T = await S(() => { const e = vyhen.match.s.w.ents.find(e => e.def.key === 'tahac'); return e ? [e.x, e.y] : null; });
    if (T) { // stop the truck and unload somewhere else
      await S(([x, y]) => { vyhen.match.rig.jump(x, y, 16, true); step(3); }, T); await wait(3); await H.map(T[0], T[1]); await wait(4);
      const st = await S(() => vyhen.match.ctl.units().map(e => e.def.key).join()); ok(st === 'tahac', 'tahač jde vybrat', st + ' „' + await S(() => document.querySelector('.h-s')?.textContent) + '“ ' + await btns()); await snap(p, 'st3-' + d + '-tahac');
      const b = p.locator('.act.main', { hasText: 'Vybrat místo' }); if (await b.count()) { const z = await spot('garaz', 5, 14); await b.click(); await wait(3); await S(([x, y]) => { vyhen.match.rig.jump(x, y, 24, true); step(3); }, z); await wait(3); await H.map(z[0], z[1]); await wait(4); await snap(p, 'st3-' + d + '-rozloz'); const m = p.locator('.act.main', { hasText: 'Rozložit' }); if (await m.count() && await m.isEnabled()) await m.click(); await wait(3); ok(await S(([x, y]) => { const e = vyhen.match.s.w.ents.find(e => e.def.key === 'tahac'); return !!e && e.orders[0]?.x === x - 2 && e.orders[0]?.y === y - 2; }, z), 'tahač změnil cíl'); }
    }
    await H.fwd(12); await wait(4); ok(await n('garaz') === 1 && await n('tahac') === 0, 'garáž se rozkládá', await S(() => { const e = vyhen.match.s.w.ents.find(e => e.def.key === 'garaz'); return e ? Math.round(e.build * 100) + ' %' : '-'; })); await snap(p, 'st3-' + d + '-rozklada');
    await H.fwd(18); await wait(4); ok(await S(() => vyhen.match.s.w.ents.find(e => e.def.key === 'garaz')?.build === 1), 'garáž stojí');
    // Moving house
    const q = await S(() => { const e = vyhen.match.s.w.ents.find(e => e.def.key === 'garaz'); return [e.x, e.y, Math.round(vyhen.match.s.p.metal)]; });
    await S(([x, y]) => { vyhen.match.ctl.clear(); vyhen.match.rig.jump(x, y, 22, true); step(3); }, q); await S(() => vyhen.app?.closePanel?.()); await wait(3); await H.map(q[0], q[1]); await wait(5); ok(await p.locator('.act', { hasText: 'Přestěhovat' }).count() === 1, 'garáž má tlačítko Přestěhovat', await btns()); await snap(p, 'st3-' + d + '-garaz');
    await p.locator('.act', { hasText: 'Přestěhovat' }).click(); await wait(3); const z2 = await spot('garaz', 12, 20); await S(([x, y]) => { vyhen.match.rig.jump(x, y, 24, true); step(3); }, z2); await wait(3); await H.map(z2[0], z2[1]); await wait(4); await snap(p, 'st3-' + d + '-kam'); const m2 = p.locator('.act.main', { hasText: 'Přestěhovat' }); if (await m2.count() && await m2.isEnabled()) await m2.click(); await wait(3);
    ok(await S(() => vyhen.match.s.w.ents.find(e => e.def.key === 'garaz')?.fold > 0), 'garáž se skládá'); await H.fwd(1.4); await wait(2); await snap(p, 'st3-' + d + '-sklada'); await H.fwd(3); await wait(3); ok(await n('tahac') === 1 && await n('garaz') === 0, 'odjíždí na tahači');
    await H.fwd(16); await wait(3); ok(await S(([x, y]) => { const e = vyhen.match.s.w.ents.find(e => e.def.key === 'garaz'); return !!e && Math.hypot(e.x - x, e.y - y) < 5; }, z2), 'a stojí jinde', await S(() => { const e = vyhen.match.s.w.ents.find(e => e.def.key === 'garaz'); return e ? Math.round(e.build * 100) + ' %, ' + Math.round(e.x) + ',' + Math.round(e.y) : '-'; }));
    console.log(d, 'chyby', p.errs.length, p.errs.slice(0, 3)); await p.close();
  }
};
