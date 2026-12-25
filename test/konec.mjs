// The end panel offers an easier or tougher opponent, and the offer really starts such a battle. DEV=land,port,mac
import { hands } from './hand.mjs';
export default async ({ open, snap }) => {
  for (const d of (process.env.DEV ?? 'port,land,mac').split(',')) {
    const p = await open(d), H = await hands(p, d !== 'mac'), click = r => p.evaluate(r => { const b = [...document.querySelectorAll('button')].find(b => new RegExp(r).test(b.textContent)); if (!b) return false; b.click(); return true; }, r);
    await H.step(4);
    await click('^Rychlá bitva'); await H.step(3); await p.waitForTimeout(200); await snap(p, 'k-nastaveni-' + d);
    console.log(d, 'výchozí obtížnost', await p.evaluate(() => [...document.querySelectorAll('.seg .on, .seg [aria-checked=true], .seg [aria-pressed=true]')].map(b => b.textContent).join(' | ')));
    for (const [dif, win, want] of [[2, false, 'Lehká'], [1, true, 'Střední'], [0, false, null], [4, true, null]]) {
      await p.evaluate(async dif => { const { battle } = await import('./js/ui/screens.js'); vyhen.start(battle({ biome: 0, shape: 0, size: 112, seed: 5, sides: '2v2', diff: dif, style: 0, metal: 900, army: 1, fog: true })); }, dif);
      await H.step(6); await H.fwd(6);
      await p.evaluate(win => { const w = vyhen.match.s.w; for (const e of w.ents) if (e.def.key === 'velitelstvi' && (win ? e.team !== 0 : e.team === 0)) e.hp = 0, w.hurt(e, 1e9, 0, null, -1); }, win);
      await H.fwd(2); await H.step(6); await p.waitForTimeout(3000); await H.step(6);
      const t = await p.evaluate(() => ({ h: document.querySelector('.b-end h2')?.textContent, s: document.querySelector('.b-end .sub')?.textContent, b: [...document.querySelectorAll('.b-end button')].map(b => b.textContent) }));
      const has = t.b?.find(x => /Zkusit obtížnost/.test(x)); console.log((want ? has?.includes(want) : !has) ? ' ok ' : 'CHYBA', d, dif, win ? 'výhra' : 'prohra', JSON.stringify(t));
      if (dif === 2) await snap(p, 'k-konec-' + d);
      if (want) { await click('Zkusit obtížnost'); await H.step(4); const c = await p.evaluate(() => { const w = vyhen.match.s.w; return { d: w.cfg.diff, ai: w.players.filter(p => p.ai).map(p => p.team + ':' + p.ai.diff), last: JSON.parse(localStorage.getItem('vyhen.nastaveni')).last.bitva.diff, t: w.tick }; }); console.log(c.d === (win ? dif + 1 : dif - 1) && c.last === c.d ? ' ok ' : 'CHYBA', JSON.stringify(c)); }
    }
    console.log(d, 'chyby', p.errs.length, p.errs.slice(0, 2)); await p.close();
  }
};
