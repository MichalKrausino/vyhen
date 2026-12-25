// Every panel in WebKit on both phone shapes: is anything collapsed, cut or outside the screen?
export default async ({ js, shot, wait, call, S }) => {
  await js(async () => { vyhen.hold = true; vyhen.calm = () => 0; window.step = (n = 1, dt = .05) => { const v = vyhen; v.hold = false; for (let i = 0; i < n; i++) { const r = v.r.render; if (i < n - 1) v.r.render = function () { this.clear(); this.beams.n = this.over.n = this.ground.n = 0; }; v.last = performance.now() - dt * 1000; v.frame(performance.now()); v.r.render = r; } v.hold = true; }; step(1);
    window.look = () => { step(2); const o = []; for (const e of document.querySelectorAll('.sheet,.box,.body,.sheet>footer,.picks,.tw')) { if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue; const r = e.getBoundingClientRect(); o.push(e.className.split(' ').slice(0, 2).join('.') + '/' + e.tagName.toLowerCase() + ' ' + [r.x, r.y, r.width, r.height].map(x => Math.round(x)).join(',') + ' obsah ' + e.scrollHeight + (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.x < -1 || r.y < -1 ? ' MIMO' : '') + (e.scrollHeight > e.clientHeight + 2 && e.clientHeight < 120 ? ' SRAŽENO' : '')); } return o; }; });
  const tap = t => js(async t => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.trim().startsWith(t)).pop(); if (!b) return 'není ' + t; b.click(); return 'ok'; }, t);
  const say = async (n, t) => { await wait(350); console.log(n, t, JSON.stringify(await js(async () => look()))); };
  for (const [n, w, h] of [['land', 844, 390], ['port', 390, 844]]) {
    await call('POST', S + '/window/rect', { width: w, height: h }); await wait(400);
    const g = await js(async () => [innerWidth, innerHeight]); await call('POST', S + '/window/rect', { width: w + (w - g[0]), height: h + (h - g[1]) }); await wait(400);
    await js(async () => { vyhen.size(); vyhen.menu(); });
    for (const k of ['bitva', 'preziti', 'nastaveni', 'napoveda', 'dva', 'arzenal']) { await js(async k => { vyhen.screens.open(k); }, k); await say(n, k); if (process.env.SHOT) await shot(`wkp-${n}-${k}`); }
    await js(async () => { const s = await import('/dist/js/ui/screens.js'); vyhen.start(s.survival({ biome: 0, size: 128, seed: 7, diff: 0, metal: 900, army: 1, fog: true })); step(20); vyhen.pause(); }); await say(n, 'pauza'); await shot(`wkp-${n}-pauza`);
    console.log(await tap('Nastavení')); await say(n, 'pauza: nastavení'); await shot(`wkp-${n}-pn`); console.log(await tap('Zpět'));
    console.log(await tap('Ovládání')); await say(n, 'pauza: ovládání'); await shot(`wkp-${n}-po`); console.log(await tap('Zpět')); console.log(await tap('Pokračovat'));
    await js(async () => { const M = vyhen.match; M.s.p.offer = ['palba', 'turbo', 'veterani'].map(k => k); M.s.p.pick = 1; const D = await import('/dist/js/sim/doctrine.js'); M.s.p.offer = D.CARDS.slice(0, 3).map(c => c.id ?? c.key); vyhen.pick(); }).catch(e => console.log('výběr', e.message)); await say(n, 'posila'); await shot(`wkp-${n}-posila`);
    await js(async () => { vyhen.closePanel(); const M = vyhen.match; for (let i = 0; i < 12; i++) M.s.hist.push({ t: 100 * i, v: M.s.w.players.map((p, j) => 1000 + i * 300 * (j + 1)) }); M.s.w.endAt = 5000; vyhen.wonTeam = 0; vyhen.finish(); }).catch(e => console.log('konec', e.message)); await say(n, 'konec'); await shot(`wkp-${n}-konec`);
    await js(async () => { vyhen.menu(); });
  }
};
