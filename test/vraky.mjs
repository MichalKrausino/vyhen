// What only the Rust can do, close up: raising, the bell, trucks that unfold and fold up, the harpoon, a skeleton that gets up, judgement day. ONLY=kriseni,zvon BIOME=0 DEV=mac OUT=vr
export default async ({ open, snap }) => {
  const E = process.env, o = E.OUT ?? 'vr', only = E.ONLY?.split(','), p = await open(E.DEV ?? 'mac');
  await p.evaluate(async biome => {
    const s = await import('./js/ui/screens.js'), { KEY, DEFS } = await import('./js/sim/defs.js'); const c = s.battle({ biome, size: 112, seed: 5, sides: '1v1', diff: 1, style: 0, metal: 0, army: 1, fog: false, events: false, shape: 0 });
    c.map.liquid = 0; c.map.relief = 0; c.slots[0].race = 3; c.slots[1].kind = 'human'; vyhen.start(c); step(2);
    const M = vyhen.match, W = M.s.w;
    window.Q = {
      KEY, DEFS, W, M,
      clear() { for (const e of W.ents) if (!e.def.hq) W.kill(e, null, -1, true); W.wrecks.length = 0; W.zones.length = 0; W.players[0].metal = 9999; Q.run(3); W.wrecks.length = 0; },
      run(n, dt = .05) { for (let i = 0; i < n; i++) { W.step(M.s.src.take(W)); M.sc.events(0); step(1, dt); } },
      // A field of wrecks of many kinds, by real deaths.
      field(x, y, keys) { keys.forEach((k, i) => { const e = W.spawn(KEY[k], 1, x + (i % 4) * 2.3, y + Math.floor(i / 4) * 2.3 - 2, i); W.kill(e, null, -1); }); },
      foe(x, y, k = 'bagr', n = 2) { const a = []; for (let i = 0; i < n; i++) { const e = W.spawn(KEY[k], 1, x, y + (i - (n - 1) / 2) * 2.8, 3.14); e.hp *= 40; e.hpm *= 40; a.push(e); } return a; },
    };
  }, +(E.BIOME ?? 0));
  const scene = async (n, x, y, d, prep, times) => {
    if (only && !only.includes(n)) return;
    await p.evaluate(`Q.clear(); Q.M.rig.jump(${x}, ${y}, ${d}, true); (async () => { const { KEY, W, M } = Q; ${prep} })()`);
    let was = 0; for (const t of times) { await p.evaluate(`Q.run(${t - was})`); was = t; await snap(p, `${o}-${n}-${t}`); }
  };
  const mix = "['kladivo', 'dikobraz', 'cvrcek', 'kladivo', 'hrot', 'topaz', 'beryl', 'plechac']";
  await scene('kriseni', 56, 56, 13, `Q.field(54, 56, ${mix}.filter(k => KEY[k])); Q.run(40); W.spawn(KEY.pohrebak, 0, 51, 55, 0); W.spawn(KEY.pohrebak, 0, 51.5, 58, 0); Q.foe(65, 56);`, [30, 70, 90, 130, 190]);
  await scene('zvon', 56, 56, 16, `Q.field(55, 56, ${mix}.filter(k => KEY[k])); Q.run(40); const e = W.spawn(KEY.umiracek, 0, 51, 56, 0); e.bt = 140; Q.foe(65, 56);`, [18, 22, 30, 50]);
  await scene('tahac', 52, 55, 9, `const e = W.spawn(KEY.tahac, 0, 48, 56, 0); e.load = KEY.garaz.id; e.orders.push({ t: 6, x: 52, y: 52, gx: 52, gy: 52, id: 0, v: KEY.garaz.id }); window.T0 = e;`, [12, 60, 90]);
  await scene('harpuna', 57, 56, 13, `W.spawn(KEY.harpuna, 0, 52, 56, 0); W.spawn(KEY.harpuna, 0, 52, 59, 0); Q.foe(62, 57);`, [43, 44, 45]);
  await scene('kostlivec', 55, 56, 10, `const a = [0, 1, 2].map(i => W.spawn(KEY.kostlivec, 0, 53 + i * 2, 56, 0)); Q.run(20); a.forEach(e => W.kill(e, null, 1)); Q.foe(63, 56, 'bagr', 1);`, [4, 40, 70, 82, 96]);
  await scene('soud', 56, 56, 22, `Q.field(52, 54, [...${mix}, ...${mix}].filter(k => KEY[k])); Q.run(50); const { DOOM_R, DOOM_T } = await import('./js/sim/undead.js'); W.zones.push({ k: 'soud', x: 56, y: 56, r: DOOM_R, t: DOOM_T, t0: DOOM_T, owner: 0, team: 0, a: 0, hp: 0 });`, [14, 40, 54, 60, 76]);
  if (!only || only.includes('stavba')) {
    await p.evaluate(`Q.clear(); Q.M.rig.jump(56, 57, 17, true); (() => { const { W, KEY } = Q, ks = ['garaz', 'krypta', 'zvonice', 'drtic', 'hlaven', 'pitevna']; window.B = ks.map((k, i) => W.place(KEY[k], 0, 49 + (i % 3) * 5, 52 + Math.floor(i / 3) * 5, 0.02)); })()`);
    for (const b of [0.1, 0.35, 0.65, 0.95]) { await p.evaluate(b => { for (let i = 0; i < 12; i++) { for (const e of B) { e.build = b; e.hp = e.hpm * b; } step(1, .05); } }, b); await snap(p, `${o}-stavba-${b * 100}`); }
    await p.evaluate(() => { for (const e of B) { e.build = 1; e.hp = e.hpm; } Q.run(20); }); await snap(p, `${o}-stavba-100`);
  }
  console.log('chyby', p.errs.slice(0, 5)); await p.close();
};
