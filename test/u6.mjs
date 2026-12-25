// Superweapons, survival, panels over a match.
const common = async (p, cfg) => p.evaluate(async cfg => {
  Object.assign(window, await import('./js/sim/defs.js')); const s = await import('./js/ui/screens.js'), { newAi } = await import('./js/sim/ai.js');
  vyhen.start(cfg.surv ? s.survival(cfg) : s.battle(cfg)); window.M = vyhen.match; window.W = M.s.w;
  window.fwd = t => { const e = M.sc.events; M.sc.events = () => {}; for (let i = 0; i < t; i++) { W.step(M.s.src.take(W)); for (const f of M.s.hooks) f(W); } M.sc.events = e; };
  window.ai = on => { const me = M.s.p; me.ai = on ? (me.ai ?? newAi(W, me, 2, cfg.st ?? 0)) : null; };
}, cfg);
export default async ({ open, snap }) => {
  const want = (process.env.ONLY ?? 'zbrane,preziti,panely').split(','), dev = process.env.DEV ?? 'mac';
  if (want.includes('zbrane')) {
    const p = await open(dev); await common(p, { biome: 0, size: 112, seed: 21, sides: '1v1', diff: 1, style: 2, metal: 900, army: 1, fog: false });
    await p.evaluate(() => { W.players[0].ai = null; ai(true); fwd(20 * 60 * 8); ai(false); const s = W.map.spawns[0], P = W.players[0]; const put = k => { const d = KEY[k]; for (let r = 5; r < 40; r++) for (let a = 0; a < 40; a++) { const x = Math.round(s.x + Math.cos(a * .157) * r), y = Math.round(s.y + Math.sin(a * .157) * r); if (!W.canPlace(d, x, y, 0)) { const e = W.place(d, 0, x, y, 1); e.charge = 1; return e; } } }; for (let i = 0; i < 5; i++) put('fuze'); window.sup = { morana: put('morana'), slunovrat: put('slunovrat'), krtek: put('krtek') }; P.metal = 9000; M.hud.refresh(); const q = W.ents.find(e => e.owner === 1 && e.def.key === 'velitelstvi'); window.foe = q; M.rig.jump(q.x, q.y, 44, true); M.ctl.startSuper(sup.morana.id); M.ctl.moveAim(q.x + 5, q.y + 2); M.ctl.mode.set = true; step(12); });
    await snap(p, 'z1'); await p.evaluate(() => { M.ctl.fire(); step(4); const s = W.shots.find(s => s.k === 11); window.nk = s; let i = 0; while (s && !s.dead && s.T - s.t > 9 && i++ < 400) step(1); }); await snap(p, 'z2');
    await p.evaluate(() => { let i = 0; while (!nk.dead && i++ < 100) step(1); step(3, .05); }); await snap(p, 'z3'); await p.evaluate(() => step(18)); await snap(p, 'z4'); await p.evaluate(() => step(60)); await snap(p, 'z5');
    await p.evaluate(() => { M.ctl.startSuper(sup.slunovrat.id); const q = W.ents.find(e => e.owner === 1 && e.def.b && !e.def.wall) ?? foe; window.q2 = q; M.rig.jump(q.x, q.y, 34, true); M.ctl.moveAim(q.x, q.y); M.ctl.fire(); step(40); M.ctl.steer(q.x + 5, q.y + 3); step(20); }); await snap(p, 'z6');
    await p.evaluate(() => { const c = [40, 0]; M.ctl.clear(); let best = null; const nav = W.nav; for (let y = 12; y < 100; y++) for (let x = 12; x < 100; x++) { let n = 0; for (let j = -4; j <= 4; j += 2) for (let i = -4; i <= 4; i += 2) n += nav.slope[(y + j) * nav.w + x + i] > .6 ? 1 : 0; if (!best || n > best[2]) best = [x, y, n]; } window.cl = best; M.rig.jump(best[0], best[1], 32, true); step(6); }); await snap(p, 'z7');
    await p.evaluate(() => { M.ctl.startSuper(sup.krtek.id); M.ctl.moveAim(cl[0], cl[1]); M.ctl.fire(); step(66); }); await snap(p, 'z8'); await p.evaluate(() => step(50)); await snap(p, 'z9'); await p.close();
  }
  if (want.includes('preziti')) {
    const p = await open(dev); await common(p, { surv: true, biome: 1, seed: 5, diff: 1, metal: 900, fog: true, st: 2, size: 128, army: 1 });
    const log = []; await p.evaluate(() => { ai(true); });
    for (let m = 1; m <= 16; m++) { const r = await p.evaluate(() => { fwd(1200); return [W.horde.wave, W.players[0].alive, W.players[0].metal | 0, W.players[0].inc | 0, W.ents.filter(e => e.owner === 0 && !e.def.b).length, W.ents.filter(e => e.owner === 0 && e.def.b).length, W.ents.filter(e => e.owner === 1).length]; }); log.push(m + ':' + r.join('/')); if (!r[1]) break; if (r[0] === 9 && !(await p.evaluate(() => window.sh9))) { await p.evaluate(() => { window.sh9 = 1; M.rig.jump(W.map.w / 2, W.map.h / 2 - 8, 52, true); step(30); }); await snap(p, 'p1'); } if (r[0] >= 10 && !(await p.evaluate(() => window.sh10))) { await p.evaluate(() => { window.sh10 = 1; const g = W.ents.find(e => e.def.giant && e.owner === 1); for (let i = 0; i < 40 && g && !M.sc.sees(g, 0); i++) fwd(20); if (g) M.rig.jump(g.x, g.y, 34, true); step(30); }); await snap(p, 'p2'); } }
    console.log('vlna/žije/kov/příjem/stroje/stavby/nepřátelé', log.join('  ')); await p.close();
  }
  if (want.includes('panely')) for (const d of ['mac', 'land', 'port']) {
    const p = await open(d); await common(p, { biome: 3, size: 112, seed: 9, sides: '1v1', diff: 0, style: 0, metal: 900, army: 1, fog: true });
    await p.evaluate(() => { ai(true); fwd(20 * 60 * 6); ai(false); const P = W.players[0]; P.pick = 2; P.offer = [0, 7, 15]; step(4); vyhen.pick(); step(2); }); await snap(p, 'q-' + d + '-1');
    await p.evaluate(() => { vyhen.closePanel(); vyhen.pause(); step(2); }); await snap(p, 'q-' + d + '-2');
    await p.evaluate(() => { vyhen.closePanel(); M.s.paused = false; for (const e of W.ents) if (e.owner === 1 && e.def.key === 'velitelstvi') W.kill(e, null, 0); step(20); vyhen.finish(); step(3); }); await snap(p, 'q-' + d + '-3'); await p.close();
  }
};
