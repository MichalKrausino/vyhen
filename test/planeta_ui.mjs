// Conquest on the screen, from the first sheet to the attack of a rival. DEV=mac,land,port OUT=pl STEPS=1,2,3
import fs from 'node:fs'; import path from 'node:path'; import { root } from './shot.mjs';
export default async ({ open }) => {
  const E = process.env, o = E.OUT ?? 'pl', only = E.STEPS?.split(',').map(Number);
  for (const dev of (E.DEV ?? 'mac,land,port').split(',')) {
    const p = await open(dev);
    const fly = (n, dt = .1) => p.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) { const g = vyhen.globe; if (g) g(dt); } }, [n, dt]);
    const snap = async (k, name) => {
      if (only && !only.includes(k)) return;
      await p.evaluate(() => { vyhen.P.tick(60); document.querySelectorAll('.kop').forEach(e => e.remove()); const g = document.querySelector('.pl-gl'); if (!vyhen.globe || !g || !g.width) { step(1); return; } vyhen.globe(.001); const i = document.createElement('canvas'); i.className = 'kop'; i.width = g.width; i.height = g.height; i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; i.getContext('2d').drawImage(g, 0, 0); g.after(i); });
      await p.screenshot({ path: path.join(root, 'shots', `${o}-${dev}-${k}.jpg`), type: 'jpeg', quality: 86 });
      console.log(dev, k, name);
    };
    await p.evaluate(() => vyhen.screens.open('planeta')); await p.waitForTimeout(150); await p.evaluate(() => step(3)); await snap(1, 'začátek');
    await p.evaluate(async () => { const T = await import('./js/camp/store.js'), C = await import('./js/camp/camp.js'); const c = C.found(4242, 0, 0, 1, 0); c.miles.push('vysadek'); T.keepCamp(c); vyhen.screens.open('planeta'); }); await fly(8); await snap(2, 'přehled');
    const id = await p.evaluate(async () => { const T = await import('./js/camp/store.js'), C = await import('./js/camp/camp.js'); const c = T.loadCamp(), o = C.open(c); return (o.find(l => l.twist) ?? o[0]).id; });
    await p.evaluate(async id => { const T = await import('./js/camp/store.js'), c = T.loadCamp(); [...document.querySelectorAll('.pl-it')].find(b => b.textContent.includes(c.lands[id].name)).click(); }, id); await fly(14); await snap(3, 'území');
    // a capital, seen from the other side
    await p.evaluate(async () => { const T = await import('./js/camp/store.js'), C = await import('./js/camp/camp.js'), c = T.loadCamp(); const l = c.lands.find(l => l.cap === 1); window.__cap = l.id; });
    await p.click('.pl-b >> nth=0'); await p.waitForTimeout(80); await snap(4, 'co mám'); await p.click('.pl-over .back');
    // a won battle: result, reward, rivals
    await p.evaluate(async id => { const T = await import('./js/camp/store.js'), C = await import('./js/camp/camp.js'), c = T.loadCamp(); c.boons.push('sklady', 'tezba', 'krunyr'); c.fight = { land: id, kind: C.kindOf(c, c.lands[id]) }; T.keepCamp(c); c.kinds = { kladivo: 3900, dikobraz: 19300, delo: 1300 }; c.hero = 700; T.keepCamp(c); T.report({ seed: c.seed, land: id }, { win: true, sec: 640, learned: 90000, deeds: { kladivo: 7600, dikobraz: 1700, kovadlina: 8900, delo: 900 } }); vyhen.screens.open('planeta'); }, id);
    await fly(9); await snap(5, 'výsledek'); await fly(14); await p.waitForTimeout(1500); await fly(1); await snap(14, 'zisk'); await p.click('.b-zisk .go'); await p.waitForTimeout(400); if (await p.$('.b-mil')) { await snap(15, 'velká odměna'); await p.click('.pick.power'); await fly(8, .08); await snap(16, 'věž roste'); await fly(12, .1); await snap(17, 'věž stojí'); await p.evaluate(() => [...document.querySelectorAll('.pl-foot button')].find(b => b.textContent === 'Dál')?.click()); await p.waitForTimeout(400); } await fly(1); await snap(6, 'odměna');
    await p.click('.pick.power'); await p.waitForTimeout(60); await fly(8); await snap(7, 'soupeři'); await fly(90, .1); await p.waitForTimeout(50); await fly(10); await snap(8, 'potom');
    // an attack on him
    await p.evaluate(async () => { const T = await import('./js/camp/store.js'), G = await import('./js/camp/globe.js'), c = T.loadCamp(); c.threat = null; c.news = []; const l = c.lands.find(l => l.own === 0 && l.cap < 0); c.threat = { land: l.id, by: 2 }; const n = G.CELLS[l.id].next[0]; if (c.lands[n].own !== 0) c.lands[n].own = 2; c.turn = 11; c.gain = null; c.offer = null; c.news = [{ k: 'utoci', by: 2, land: l.id, from: n }]; T.keepCamp(c); vyhen.screens.open('planeta'); });
    await fly(9); await snap(9, 'útočí'); await fly(20); await snap(10, 'bránit');
    // the last capital falls: the rest gives up, the end
    await p.evaluate(async () => { const T = await import('./js/camp/store.js'), C = await import('./js/camp/camp.js'), c = T.loadCamp(); c.threat = null; c.news = []; c.offer = null; c.gain = null; c.miles = ['vysadek', 'veterani', 'zasilka', 'doly', 'kopule', 'povolani']; for (const k of [1, 2]) { c.who[k].alive = false; for (const l of c.lands) if (l.own === k) l.own = l.id % 3 ? -1 : 0; } const l = c.lands.find(l => l.cap === 3); c.won = 21; c.lost = 3; c.time = 21000; c.turn = 25; c.fight = { land: l.id, kind: 'dobyt' }; T.keepCamp(c); T.report({ seed: c.seed, land: l.id }, { win: true, sec: 1300, learned: 140000, deeds: { kladivo: 9000, kovadlina: 14000 } }); vyhen.screens.open('planeta'); });
    await fly(9); await snap(11, 'poslední město'); await fly(27); await fly(17, .1); await snap(12, 'zbytek se vzdává'); await fly(40); await p.waitForTimeout(80); await fly(6); await snap(13, 'konec');
    console.log(dev, 'chyby', p.errs.slice(0, 5));
    await p.close();
  }
};
