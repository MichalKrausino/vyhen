// Survival with attackers of every race: set-up, what the player reads about the next wave, a wave at the wall. DEV=port,land,mac
import { hands } from './hand.mjs';
export default async ({ open, snap }) => {
  for (const d of (process.env.DEV ?? 'port,land,mac').split(',')) {
    const p = await open(d), H = await hands(p, d !== 'mac'), S = (f, a) => p.evaluate(f, a), wait = async (n = 6) => { await p.waitForTimeout(220); await H.step(n); }, ok = (c, t, x = '') => console.log(c ? ' ok ' : 'CHYBA', d, t, x);
    await S(() => vyhen.screens.open('preziti')); await wait(14); await p.locator('.f-foe').scrollIntoViewIfNeeded(); await wait(2); await snap(p, 'vl-a-' + d);
    ok(await p.locator('.f-foe').textContent().then(t => t.includes('Kdo útočí')), 'volba útočníků', await S(() => document.querySelector('.f-foe').textContent));
    for (const race of [1, 2, 3]) {
      await S(async race => { const { survival } = await import('./js/ui/screens.js'), { S } = await import('./js/ui/settings.js'); S.race = 0; const c = survival({ biome: race * 2, shape: 0, size: 128, seed: 25, sides: '1v1', diff: 2, style: 0, metal: 9000, army: 1, fog: false, events: false, foe: race }); vyhen.start(c); }, race); await wait(6);
      await S(async () => { const { KEY } = await import('./js/sim/defs.js'), M = vyhen.match, w = M.s.w, me = M.s.p; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; for (const [k, r] of [['delo', 11], ['kulomet', 13]]) { const q = KEY[k], x = Math.round(me.sx + Math.cos(a) * r), y = Math.round(me.sy + Math.sin(a) * r); if (!w.canPlace(q, x, y, 0)) w.place(q, 0, x, y, 1); } } for (let i = 0; i < 14; i++) w.spawn(KEY.kladivo, 0, me.sx + 6 + (i % 4) * 1.6, me.sy + 6 + Math.floor(i / 4) * 1.6, 0); w.horde.wave = 11; w.horde.next = w.tick + 60; });
      await H.fwd(.5); await wait(3); console.log('   příště:', await S(() => document.querySelector('.wave').innerText.replace(/\n/g, ' | '))); await snap(p, `vl-b${race}-${d}`);
      ok(await S(() => { const b = document.querySelector('.wave'); return [...b.querySelectorAll('span,b')].every(e => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).overflow !== 'hidden') && b.getBoundingClientRect().right <= innerWidth; }), 'panel vlny se vejde');
      await H.fwd(26); await S(() => { const M = vyhen.match, w = M.s.w, a = w.ents.filter(e => e.owner === w.horde.pid && e.exit <= 0); let b = null, n = -1; for (const e of a) { const k = w.ents.filter(o => o.owner === 0 && Math.hypot(o.x - e.x, o.y - e.y) < 9).length; if (k > n) { n = k; b = e; } } if (b) M.rig.jump(b.x, b.y, 24, true); }); await H.fwd(1.5); await wait(3); await snap(p, `vl-c${race}-${d}`);
      console.log('   útočí:', await S(() => { const w = vyhen.match.s.w, c = {}; for (const e of w.ents) if (e.owner === w.horde.pid) c[e.def.key] = (c[e.def.key] ?? 0) + 1; return JSON.stringify(c); }), await S(() => [...document.querySelectorAll('.nw')].map(e => e.textContent).join(' | ')));
      await S(() => vyhen.menu()); await wait(4);
    }
    console.log(d, 'chyby', p.errs.length, p.errs.slice(0, 3)); await p.close();
  }
};
