import { hands } from './hand.mjs';
export default async ({ open, snap }) => {
  for (const d of ['port', 'mac']) {
    const p = await open(d), H = await hands(p, d !== 'mac');
    await H.step(6);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /^Přežití/.test(b.textContent.trim())); b.click(); });
    await H.step(4);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /Začít přežití/.test(b.textContent)); b.click(); });
    await H.step(20); await H.fwd(30); await H.step(10);
    await p.evaluate(() => { const v = vyhen; v.match.s.paused = false; });
    await p.evaluate(() => { vyhen.autosave?.(); });
    await p.keyboard.press('Escape'); await H.step(4);
    const t = await p.evaluate(() => [...document.querySelectorAll('button')].map(b => b.textContent.trim()).filter(Boolean).join(' | ')); console.log(d, t);
    for (let i = 0; i < 2; i++) { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /vzdát|Vzdát/.test(b.textContent)); b.click(); }); await H.step(3); }
    await H.fwd(4); await H.step(10); await p.waitForTimeout(3200); await H.step(10);
    console.log(d, await p.evaluate(() => document.querySelector('.b-end')?.innerText.slice(0, 160)));
    await snap(p, 'end0-' + d); console.log('chyby', p.errs.length); await p.close();
  }
};
