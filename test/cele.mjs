// A whole conquest on the screen, from the first sheet to the next planet: battles decided by a coin, everything else pressed as a person would. DEV=port WIN=.8 SEED=1 MAX=60
export default async ({ open, snap }) => {
  const E = process.env, p = await open(E.DEV ?? 'port'), wait = ms => new Promise(r => setTimeout(r, ms)), W = +(E.WIN ?? .8); let s = +(E.SEED ?? 1); const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  await p.evaluate(async () => { (await import('./js/ui/settings.js')).S.guided = true; vyhen.screens.open('planeta'); }); await wait(200);
  const press = sel => p.evaluate(sel => { const b = document.querySelector(sel); if (!b || !b.offsetParent) return null; const t = b.textContent.trim(); b.click(); return t; }, sel);
  console.log('začátek:', await p.evaluate(i => { const b = document.querySelectorAll('.cesty button')[i]; b.click(); return b.textContent; }, Math.floor(R() * 4)), await press('.pl-foot .go'));
  let battles = 0, log = [], panels = {}, planets = 0;
  for (let i = 0; i < 700 && battles < +(E.MAX ?? 60); i++) {
    await p.evaluate(() => { if (vyhen.globe) vyhen.globe(.09); }); await wait(12);
    const st = await p.evaluate(() => { const o = document.querySelector('.pl-over:not([hidden]) .box'), v = vyhen; return { bitva: !!v.match, box: o && o.className, h: o?.querySelector('h2')?.textContent, foot: [...document.querySelectorAll('.pl-foot button')].map(b => b.textContent), list: document.querySelectorAll('.pl-it').length, c: JSON.parse(localStorage.getItem('vyhen.tazeni') ?? 'null') }; });
    if (st.bitva) {
      const win = R() < W; battles++;
      log.push(await p.evaluate(async win => {
        const m = vyhen.match, w = m.s.w, g = m.s.p.gift; for (let k = 0; k < 24; k++) w.step(m.s.src.take(w)); step(1);
        const P = w.players[0]; P.xp += 40000 + Math.random() * 60000; for (const e of w.ents) if (e.owner === 0 && !e.def.b && !e.def.hero) P.deeds[e.def.id] = (P.deeds[e.def.id] ?? 0) + 1500;
        const t = (w.cfg.hold ? 'O' : w.clash ? 'S' : 'D') + (win ? '+' : '-') + ' aid ' + (g.aid?.length ?? 0) + ' str ' + w.ents.filter(e => e.owner === 0 && !e.def.b).length;
        if (w.cfg.hold && win) { w.horde.wave = (w.cfg.from ?? 1) - 1 + w.cfg.hold; w.horde.queue.length = 0; w.horde.next = w.tick + 200; for (const e of w.ents) if (e.team) w.hurt(e, 1e6, 0, null, 0); } else for (const o of w.players) if (o.kind !== 'horde' && (win ? o.team === 1 : o.team === 0)) w.defeat(o);
        for (let k = 0; k < 60 && !m.over; k++) step(1, .05); if (!m.over) return t + ' NESKONČILA'; vyhen.finish(); document.querySelector('.b-end .go').click(); return t;
      }, win));
      await wait(30); continue;
    }
    if (st.box) { const k = st.box.replace('box ', '') + ': ' + (st.h ?? '').replace(/: .*/, ''); panels[k] = (panels[k] ?? 0) + 1; if (panels[k] === 1 && E.SNAP) await snap(p, 'ce-' + Object.keys(panels).length); if (/b-zisk/.test(st.box)) await press('.b-zisk .go'); else if (/b-pick/.test(st.box)) await p.evaluate(i => { const a = document.querySelectorAll('.pl-over .pick'); a[i % a.length].click(); }, Math.floor(R() * 6)); else await press('.pl-over .back'); await wait(20); continue; }
    if (st.foot.includes('Přeskočit')) { await press('.pl-foot .plain'); await wait(240); continue; }
    if (st.foot.includes('Letět na další planetu')) { planets++; console.log('dobyto po', battles, 'bitvách, tah', st.c.turn, 'vylepšení', st.c.boons.length, 'odměny', st.c.miles.join(','), 'velitel', st.c.hero, 'kořist', st.c.loot.join(','), 'výcvik', JSON.stringify(st.c.kinds)); if (E.SNAP) await snap(p, 'ce-hotovo'); if (planets > 1) break; await press('.pl-foot .go'); await wait(400); await p.evaluate(() => vyhen.globe(.05)); if (E.SNAP) await snap(p, 'ce-dalsi'); console.log('další:', await p.evaluate(() => document.querySelector('.pl-side').textContent.slice(0, 220))); await press('.pl-foot .go'); await wait(200); battles = Math.max(battles, +(E.MAX ?? 60) - 4); continue; }
    if (st.foot.includes('Zaútočit') || st.foot.includes('Bránit')) { await press('.pl-foot .go'); await wait(150); continue; }
    if (st.list) { await p.evaluate(i => { const a = document.querySelectorAll('.pl-it'), c = JSON.parse(localStorage.getItem('vyhen.tazeni')), cap = [...a].findIndex(b => /Velká huť|Prvotní hnízdo|Srdce krystalu|Nekonečné vrakoviště/.test(b.textContent)); a[cap >= 0 ? cap : i % a.length].click(); void c; }, Math.floor(R() * 20)); await wait(20); continue; }
    if (i % 40 === 39) console.log('čeká', JSON.stringify(st).slice(0, 200));
  }
  console.log('bitev', battles, log.join(', ')); console.log('panely', JSON.stringify(panels)); const c = await p.evaluate(() => JSON.parse(localStorage.getItem('vyhen.tazeni'))); console.log('stav', c.planet, 'tah', c.turn, 'body', c.top, 'velitel', c.hero, 'moje', c.lands.filter(l => l.own === 0).length, 'chyby', p.errs.slice(0, 5)); await p.close();
};
