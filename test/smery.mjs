// Directions that open between battles: set-up, arsenal, end panel, the fresh one comes up next time. DEV=port,land,mac
import { hands } from './hand.mjs';
export default async ({ open, snap }) => {
  for (const d of (process.env.DEV ?? 'port,land,mac').split(',')) {
    const p = await open(d), H = await hands(p, d !== 'mac'), S = (f, a) => p.evaluate(f, a), ok = (c, t, x = '') => console.log(c ? ' ok ' : 'CHYBA', d, t, x), click = r => S(r => { const b = [...document.querySelectorAll('button')].find(b => new RegExp(r).test(b.textContent)); if (!b) return false; b.click(); return true; }, r);
    await H.step(4); await click('^Rychlá bitva'); await H.step(3); await p.waitForTimeout(300); ok(await S(() => document.querySelectorAll('.sm:not(.ne)').length) === 3, 'na začátku tři směry', await S(() => [...document.querySelectorAll('.sm')].map(e => (e.classList.contains('ne') ? '-' : '+') + e.textContent).join(' ')));
    await S(() => document.querySelector('.smery')?.scrollIntoView({ block: 'center' })); await snap(p, 's-bitva-' + d);
    await S(() => vyhen.screens.open('arzenal')); await H.step(20); await snap(p, 's-arzenal-' + d); console.log('  ', await S(() => document.querySelector('.a-info')?.innerText.replace(/\n+/g, ' / ').slice(0, 400)));
    await S(() => { document.querySelectorAll('.a-it')[3].click(); }); await H.step(20); await snap(p, 's-arzenal2-' + d); ok(/Otevře se/.test(await S(() => document.querySelector('.a-info')?.innerText)), 'zamčený směr je v arzenálu označený'); await S(() => vyhen.screens.open('titul')); await H.step(2);
    for (const [win, want] of [[true, 'Palba'], [false, 'Pevnost'], [true, 'Moře'], [true, null]]) {
      await S(async () => { const { battle } = await import('./js/ui/screens.js'); vyhen.start(battle({ biome: 2, shape: 0, size: 112, seed: 5, sides: '1v1', diff: 1, style: 0, metal: 900, army: 1, fog: true, events: true })); });
      await H.step(4); await H.fwd(1); await S(win => { const w = vyhen.match.s.w; w.tick = 4000; for (const e of w.ents) if (e.def.hq && (win ? e.team !== 0 : e.team === 0)) w.hurt(e, 1e9, 0, null, -1); }, win);
      await H.fwd(2); await H.step(4); await p.waitForTimeout(3000); await H.step(6); const t = await S(() => document.querySelector('.b-end')?.innerText.replace(/\n+/g, ' / ')); ok(want ? t?.includes('Nový směr: ' + want) : !/Nový směr/.test(t), 'po bitvě', want ?? 'nic nového'); if (want === 'Palba') await snap(p, 's-konec-' + d);
      await click('^Hrát znovu'); await H.step(3); const q = await S(() => { const w = vyhen.match.s.w, p = w.players[0]; return { mask: p.mask, want: p.want }; }); console.log('   další bitva', JSON.stringify(q));
    }
    console.log(d, 'chyby', p.errs.length, p.errs.slice(0, 3)); await p.close();
  }
};
