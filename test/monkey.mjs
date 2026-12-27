// RACE=1 FOE=1: my race and the race of the computer.
// A restless player: the computer plays our side while buttons get pressed at random. Looks for errors, not for victory.
export default async ({ open, snap }) => {
  for (const [d, q] of [['land', { biome: 2, size: 112, seed: 11, sides: '1v1', diff: 2, style: 3, metal: 2500, army: 1, fog: true }], ['mac', { biome: 3, size: 144, seed: 4, sides: 'ffa', diff: 1, style: -1, metal: 900, army: 0, fog: true }], ['port', { surv: 1, biome: 0, size: 128, seed: 7, diff: 0, metal: 900, army: 1, fog: true }]]) {
    q.gift = !!process.env.GIFT; q.race = +(process.env.RACE ?? 0); q.foe = +(process.env.FOE ?? 0); const p = await open(d); const r = await p.evaluate(async q => {
      const { S } = await import('./js/ui/settings.js'); S.race = q.race; const s = await import('./js/ui/screens.js'), { newAi } = await import('./js/sim/ai.js'), out = []; const cfg = q.surv ? s.survival(q) : s.battle(q); if (q.gift) cfg.slots[0].gift = { aid: ['vysadek', 'salva', 'kopule', 'povolani'].map((k, i) => q.surv ? ['zasilka', 'horecka', 'opravy', 'vysadek'][i] : k), both: true, auras: true, giant: true, second: true, vets: true, twin: true, guests: ['nosorozik', 'diamant', 'drtikol'], kinds: { kladivo: 5, skvor: 4, delo: 2 }, mines: 2, works: true }; vyhen.start(cfg); const M = vyhen.match, W = M.s.w, me = M.s.p; me.ai = newAi(W, me, 2, 0); let seed = 7; const R = n => (seed = (seed * 1103515245 + 12345) % 2147483648, Math.floor(seed / 4096) % n), err = []; addEventListener('error', e => err.push(e.message));
      const E = M.sc.events; let acts = 0;
      for (let i = 0; i < 20 * 60 * 14 && W.winner < 0; i++) {
        M.sc.events = i % 40 < 3 ? E : () => {}; W.step(M.s.src.take(W)); for (const f of M.s.hooks) f(W);
        if (i % 40 === 0) { try {
          const own = W.ents.filter(e => e.owner === 0); const k = R(16);
          if (k < 5 && own.length) { const e = own[R(own.length)]; M.ctl.choose([e]); if (R(2)) M.rig.jump(e.x, e.y, 18 + R(60)); }
          else if (k === 5) M.ctl.army(); else if (k === 6) M.ctl.clear(); else if (k === 7) M.ctl.nextIdle();
          else if (k < 13) { const b = [...M.hud.root.querySelectorAll('button')].filter(b => b.offsetParent && !b.closest('.top') && !b.classList.contains('sell')); if (b.length) { b[R(b.length)].click(); acts++; } }
          else if (k === 13) { const c = M.cam; M.ctl.smart(R(c.w), R(c.h), false, 'postup', 10); } else if (k === 14) { M.ctl.moveBuild(M.cam.x, M.cam.z); if (M.ctl.mode.k === 'stavba') { M.ctl.mode.set = true; M.ctl.confirmBuild(!!R(2)); } } else if (M.ctl.asks() >= 0) vyhen.pick(), document.querySelector('.pick')?.click(); else { M.ctl.startSkill([0, 1, 3][R(3)]); if (M.ctl.mode.k === 'um') { M.ctl.moveAim(R(W.map.w), R(W.map.h)); M.ctl.mode.set = true; if (R(3)) M.ctl.fire(); } if (!R(4)) M.ctl.autoSkill(R(4)); if (!R(3)) M.ctl.callHero(); }
        } catch (e) { err.push(e.message + ' ' + e.stack.split('\n')[1]); } if (vyhen.panel) vyhen.closePanel(); step(1); }
      }
      M.sc.events = E; step(4); return { winner: W.winner, min: (W.tick / 1200).toFixed(1), ents: W.ents.length, acts, alive: me.alive, err: [...new Set(err)].slice(0, 6), nodes: document.querySelectorAll('*').length, vis: M.sc.vis.size, wave: W.horde?.wave };
    }, q); console.log(d, JSON.stringify(r)); await snap(p, 'x-' + d); await p.close();
  }
};
