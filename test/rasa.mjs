// Choosing a race and the first minutes with it, as a player would do it. DEV=port,land,mac RACE=1
import { hands } from './hand.mjs';
export default async ({ open, snap }) => {
  const R = +(process.env.RACE ?? 1), N = 'rs' + R;
  for (const d of (process.env.DEV ?? 'port,land,mac').split(',')) {
    const p = await open(d), H = await hands(p, d !== 'mac'), ok = (c, t, x = '') => console.log(c ? ' ok ' : 'CHYBA', d, t, x), S = (f, a) => p.evaluate(f, a), wait = async (n = 6) => { await p.waitForTimeout(220); await H.step(n); };
    const fit = s => p.evaluate(s => { const b = document.querySelector(s); if (!b) return 'není'; const r = b.getBoundingClientRect(), out = []; for (const e of b.querySelectorAll('b,span,p,button')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > innerWidth + 1 || q.left < -1)) out.push('mimo: ' + e.className + ' ' + e.textContent.slice(0, 30)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden' && !/pk-p|dr-x/.test(e.className)) out.push('uříznuto: ' + e.className + ' „' + e.textContent.slice(0, 40) + '“'); } return out.slice(0, 8).join('; ') || 'sedí ' + Math.round(r.width) + '×' + Math.round(r.height); }, s);
    await H.step(4);
    // Set-up of a battle
    await S(() => vyhen.screens.open('bitva')); await wait(14); await snap(p, N + 'a-' + d);
    ok(await p.locator('.seg.rasy button').count() >= 2, 'výběr rasy v nabídce', await fit('.sheet'));
    await p.locator('.seg.rasy button').nth(R).click(); await wait(4); await snap(p, N + 'b-' + d);
    ok((await S(() => JSON.parse(localStorage.getItem('vyhen.nastaveni') ?? '{}').race)) === R, 'rasa se pamatuje', await S(() => document.querySelector('.smery')?.textContent));
    // Arsenal
    await S(() => vyhen.screens.open('arzenal')); await wait(12); await snap(p, N + 'c-' + d); ok(await p.locator('.a-rasy .on').textContent() !== 'Huť', 'arzenál otevře mou rasu', await S(() => [...document.querySelectorAll('.a-tabs button')].map(e => e.textContent).join(', ')));
    await p.locator('.a-tabs button').nth(1).click(); await wait(8); await snap(p, N + 'd-' + d); await p.locator('.a-tabs button', { hasText: 'Kolosy' }).click(); await wait(10); await snap(p, N + 'e-' + d);
    console.log('   arzenál', await S(() => [...document.querySelectorAll('.a-tabs button')].map(b => { b.click(); return b.textContent + ' ' + document.querySelectorAll('.a-it').length; }).join(', ')));
    // Battle
    await S(async R => { const { battle } = await import('./js/ui/screens.js'); const c = battle({ biome: 0, shape: 0, size: 112, seed: 5, sides: '1v1', diff: 0, style: 0, metal: 1500, army: 1, fog: true, events: true }); vyhen.start(c); }, R);
    await wait(10); await H.fwd(1.5); await wait(6); await snap(p, N + 'f-' + d);
    ok(await S(R => vyhen.match.s.p.race === R, R), 'hraju za rasu', await S(() => [...document.querySelectorAll('.nw')].map(e => e.textContent).join(' | ')));
    console.log('   elektřina vidět:', await p.locator('.proud:visible').count(), '| záložky:', await S(() => [...document.querySelectorAll('.tab')].map(e => e.textContent).join(', ')));
    for (const t of ['eko', 'vyroba', 'obrana', 'stroje']) { await H.sel(`.tab[data-t=${t}]`); await wait(5); await snap(p, N + 'g-' + t + '-' + d); console.log('   ' + t + ':', await S(() => [...document.querySelectorAll('.strip .card .c-name')].map(e => e.textContent).join(', ') + ' | ' + (document.querySelector('.vic')?.textContent ?? document.querySelector('.strip .hint')?.textContent ?? '-')), await fit('.strip')); }
    console.log(d, 'chyby', p.errs.length, p.errs.slice(0, 3)); await p.close();
  }
};
