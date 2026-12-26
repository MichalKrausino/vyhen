// Somebody who presses everything on the planet, battles decided by a coin. DEV=port N=220 SEED=1
export default async ({ open }) => {
  const E = process.env, p = await open(E.DEV ?? 'port'), N = +(E.N ?? 220); let s = +(E.SEED ?? 1); const R = () => (s = (s * 9301 + 49297) % 233280) / 233280, wait = ms => new Promise(r => setTimeout(r, ms)); let battles = 0, stuck = 0, last = '', log = [];
  await p.evaluate(async () => { (await import('./js/ui/settings.js')).S.guided = true; vyhen.screens.open('planeta'); });
  for (let i = 0; i < N; i++) {
    const r = R(), q = R();
    const now = await p.evaluate(async ([r, q, win]) => {
      const v = vyhen;
      if (v.match) {
        const w = v.match.s.w; v.closePanel(); v.match.s.paused = false; const id = w.cfg.tour?.name;
        if (w.cfg.hold && win) { w.horde.wave = (w.cfg.from ?? 1) - 1 + w.cfg.hold; w.horde.queue.length = 0; w.horde.next = w.tick + 400; for (const e of w.ents) if (e.team) w.hurt(e, 1e6, 0, null, 0); } else for (const o of w.players) if (o.kind !== 'horde' && (win ? o.team === 1 : o.team === 0)) w.defeat(o);
        for (let k = 0; k < 30 && !v.match.over; k++) step(1, .05); if (!v.match.over) return 'bitva neskončila ' + id; v.finish(); const b = document.querySelector('.b-end .go'); if (!b) return 'chybí konec'; b.click(); return 'bitva ' + (win ? 'V ' : 'P ') + id;
      }
      if (v.screens.now !== 'planeta') { v.screens.open('planeta'); return 'zpět na planetu z ' + v.screens.now; }
      for (let k = 0; k < 6; k++) v.globe(.12);
      const over = document.querySelector('.pl-over:not([hidden])'), all = [...(over ?? document.querySelector('.planeta')).querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled && !/Zpět$|Vzdát dobývání|Opravdu/.test(b.textContent.trim()) || (over && b.offsetParent));
      if (!over && r < .25) { const c = document.querySelector('.pl-ov'), a = c.getBoundingClientRect(), x = a.left + a.width * q, y = a.top + a.height * (.2 + .4 * r * 4); const o = { pointerId: 5, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }; c.setPointerCapture = () => {}; c.dispatchEvent(new PointerEvent('pointerdown', o)); if (q > .6) c.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x + 60, clientY: y + 20 })); c.dispatchEvent(new PointerEvent('pointerup', o)); return 'ťuk'; }
      if (!all.length) return document.querySelector('.pl-side:not([hidden])')?.textContent.slice(0, 60) + ' BEZ TLAČÍTEK';
      const b = all[Math.floor(q * all.length)], t = b.textContent.trim().slice(0, 26); if (/S kamarádem|Otevřít hru ve dvou/.test(t) && r < .8) return 'přeskočeno'; b.click(); return t;
    }, [r, q, R() < .72]);
    if (/bitva [VP]/.test(now)) battles++; if (/BEZ TLA|neskon|chybí/.test(now)) { stuck++; log.push(i + ' ' + now); } last = now; await wait(12);
  }
  const c = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('vyhen.tazeni') ?? 'null'); return c && { tah: c.turn, vyhry: c.won, prohry: c.lost, konec: c.done, moje: c.lands.filter(l => l.own === 0).length, vylepšení: c.boons.length, hrozba: c.threat, bitva: c.fight }; });
  console.log(E.DEV ?? 'port', 'semínko', E.SEED ?? 1, 'bitev', battles, 'uvízl', stuck, log.slice(0, 5), JSON.stringify(c), 'chyby', p.errs.slice(0, 5)); await p.close();
};
