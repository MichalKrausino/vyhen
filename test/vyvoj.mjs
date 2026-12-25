// Development on the screen: choice of a direction, the strip, the whole tree, what the factories offer. DEV=port,land,mac
import { hands } from './hand.mjs';
export default async ({ open, snap }) => {
  for (const d of (process.env.DEV ?? 'port,land,mac').split(',')) {
    const p = await open(d), H = await hands(p, d !== 'mac'), ok = (c, t, x = '') => console.log(c ? ' ok ' : 'CHYBA', d, t, x), S = f => p.evaluate(f);
    await H.step(4);
    await p.evaluate(async () => { const { battle } = await import('./js/ui/screens.js'); const c = battle({ biome: 0, shape: 0, size: 112, seed: 5, sides: '1v1', diff: 0, style: 0, metal: 2500, army: 1, fog: true, events: true }); c.slots[0].paths = 7; vyhen.start(c); });
    await H.step(6);
    await H.sel('.tab[data-t=vyvoj]'); await H.step(3); await snap(p, 'v1-' + d); ok(await p.locator('.strip .hint').count(), 'před první továrnou je v záložce vysvětlení', await S(() => document.querySelector('.strip')?.textContent));
    // A works appears
    await S(async () => { const { KEY } = await import('./js/sim/defs.js'), w = vyhen.match.s.w, p = vyhen.match.s.p; let a = null; for (let r = 5; r < 14 && !a; r++) for (let k = 0; k < 24 && !a; k++) { const x = Math.round(p.sx + Math.cos(k) * r) - 2, y = Math.round(p.sy + Math.sin(k) * r) - 2; if (!w.canPlace(KEY.dilna, x, y, p.id)) a = w.place(KEY.dilna, p.id, x, y, 1); } w.offer(p); p.metal = 5000; });
    await H.fwd(.2); await H.step(4); await snap(p, 'v2-' + d); ok(await p.locator('.pickme:visible').count(), 'svítí Zvol směr', await S(() => document.querySelector('.pickme')?.textContent));
    await H.sel('.pickme'); await H.step(8); await p.waitForTimeout(250); await H.step(8); await snap(p, 'v3-' + d);
    const fit = s => p.evaluate(s => { const b = document.querySelector(s); if (!b) return 'není'; const r = b.getBoundingClientRect(), out = []; if (b.scrollHeight > b.clientHeight + 1) out.push('roluje o ' + (b.scrollHeight - b.clientHeight)); for (const e of b.querySelectorAll('b,span,p,button')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > innerWidth + 1 || q.left < -1)) out.push('mimo: ' + e.className + ' ' + e.textContent.slice(0, 30)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden' && !/pk-p|dr-x/.test(e.className)) out.push('uříznuto: ' + e.className + ' „' + e.textContent.slice(0, 40) + '“'); } return out.slice(0, 8).join('; ') || 'sedí ' + Math.round(r.width) + '×' + Math.round(r.height); }, s);
    ok(await p.locator('.dir').count() === 3, 'tři směry', await fit('.b-dir'));
    ok(await S(() => vyhen.match.s.paused), 'hra při výběru stojí');
    const pre = await S(() => JSON.stringify(vyhen.match.s.p.pre)); await p.locator('.b-dir .plain').click(); await p.waitForTimeout(300); await H.step(3); ok(pre !== await S(() => JSON.stringify(vyhen.match.s.p.pre)), 'nové losování změní nabídku'); ok(!(await p.locator('.b-dir .plain').count()), 'losovat jde jednou');
    await p.locator('.dir').first().click(); await H.step(4); await H.fwd(.3); await H.step(4); ok(await S(() => vyhen.match.s.p.main) === 0, 'směr Ocel'); await p.waitForTimeout(200); await H.step(6); await snap(p, 'v4-' + d);
    ok(await p.locator('.dv-p .pk').count() === 2, 'v záložce dvojice k vývoji', await fit('.strip'));
    await p.locator('.strip .kq').last().scrollIntoViewIfNeeded(); await p.locator('.strip .kq').last().click(); await H.step(6); await p.waitForTimeout(250); await H.step(8); await snap(p, 'v5-' + d); ok(await p.locator('.b-tree').count(), 'celý strom', await fit('.b-tree'));
    await p.locator('.tree .pk[data-f=ted]').nth(1).click(); await H.step(3); await snap(p, 'v6-' + d); ok(await p.locator('.tr-b .go').count(), 'vyvinout', await fit('.b-tree'));
    await p.locator('.tr-b .go').click(); await H.step(2); await H.fwd(30); await H.step(4); ok(await S(() => vyhen.match.s.p.devW) === 0, 'vyvíjí se'); await snap(p, 'v7-' + d); ok(await p.locator('.dv-r').count(), 'v záložce průběh', await S(() => document.querySelector('.dv-r')?.textContent));
    await S(() => { vyhen.match.s.p.metal = 9000; }); await H.fwd(90); await H.step(3); ok(await S(() => vyhen.match.s.p.stage) === 2, 'druhý stupeň', await S(() => [...document.querySelectorAll('.nw')].map(e => e.textContent).join(' | ')));
    await H.sel('.tab[data-t=stroje]'); await p.waitForTimeout(250); await H.step(6); await snap(p, 'v8-' + d); console.log('   stroje:', await S(() => [...document.querySelectorAll('.strip .card .c-name')].map(e => e.textContent).join(', ') + ' | ' + (document.querySelector('.vic')?.textContent ?? '-')));
    await H.sel('.tab[data-t=vyroba]'); await H.step(2); console.log('   výroba:', await S(() => [...document.querySelectorAll('.strip .card .c-name')].map(e => e.textContent).join(', ') + ' | ' + (document.querySelector('.vic')?.textContent ?? '-')));
    await H.sel('.tab[data-t=obrana]'); await H.step(2); await snap(p, 'v9-' + d); console.log('   obrana:', await S(() => [...document.querySelectorAll('.strip .card .c-name')].map(e => e.textContent).join(', ') + ' | ' + (document.querySelector('.vic')?.textContent ?? '-')));
    // Second step and the second direction
    await S(() => { vyhen.match.s.p.metal = 9000; vyhen.match.s.send([18, 0, 0]); }); await H.fwd(180); await H.step(3); ok(await S(() => vyhen.match.s.p.draw.length) > 0, 'nabídka druhého směru', await S(() => document.querySelector('.pickme')?.textContent));
    await H.sel('.tab[data-t=vyvoj]'); await p.waitForTimeout(200); await H.step(6); await snap(p, 'va-' + d);
    await H.sel('.pickme'); await H.step(4); await p.waitForTimeout(250); await H.step(8); await snap(p, 'vb-' + d); await p.locator('.dir').last().click(); await H.step(3); await H.fwd(.3); await H.step(4); ok(await S(() => vyhen.match.s.p.side) >= 0, 'druhý směr zvolen');
    await p.waitForTimeout(200); await H.step(6); await snap(p, 'vc-' + d); await S(() => vyhen.tree()); await H.step(6); await p.waitForTimeout(250); await H.step(8); await snap(p, 'vd-' + d); ok(true, 'strom se dvěma směry', await fit('.b-tree'));
    await p.keyboard.press('Escape'); await H.step(3); ok(!(await p.locator('.b-tree').count()) && !(await S(() => vyhen.match.s.paused)), 'Esc zavře strom a hra jede');
    console.log(d, 'chyby', p.errs.length, p.errs.slice(0, 3)); await p.close();
  }
};
