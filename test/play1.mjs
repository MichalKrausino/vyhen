import { hands } from './hand.mjs';
const say = (...a) => console.log(...a);
export default async ({ open, snap }) => {
  for (const d of (process.env.DEV ?? 'land').split(',')) {
    const touch = d !== 'mac', p = await open(d), H = await hands(p, touch), g = () => p.evaluate(() => { const G = vyhen.match.guide; return G.over ? 'konec' : G.steps[G.n].title + ' ' + (document.querySelector('.g-n')?.textContent ?? ''); });
    await H.step(20); await H.sel('.plate.main'); await H.step(20); say(d, 'krok:', await g()); await snap(p, 'g-' + d + '-1');
    const v = p.viewportSize(), cx = v.width / 2, cy = v.height * .42;
    const c0 = await p.evaluate(() => [vyhen.cam.x, vyhen.cam.z, vyhen.cam.dist]);
    if (touch) { await H.drag(cx + 60, cy, cx - 90, cy + 40); await H.pinch(cx, cy, 80, 40); } else { await p.mouse.move(cx, cy); for (let i = 0; i < 6; i++) { await p.mouse.wheel(30, 24); await H.step(1, .016); } await p.keyboard.down('Control'); for (let i = 0; i < 5; i++) { await p.mouse.wheel(0, 9); await H.step(1); } await p.keyboard.up('Control'); }
    await H.step(20); say('kamera', JSON.stringify(c0.map(x => +x.toFixed(1))), '->', JSON.stringify((await p.evaluate(() => [vyhen.cam.x, vyhen.cam.z, vyhen.cam.dist])).map(x => +x.toFixed(1)))); await H.step(40); say('krok:', await g());
    await p.evaluate(() => { const M = vyhen.match; M.rig.jump(M.s.p.sx, M.s.p.sy, 30); }); await H.step(20);
    const build = async (tab, key, gx, gy, more) => { if (!(await p.locator(`.card[data-k=${key}]`).count())) await H.sel(`.tab[data-t=${tab}]`); await H.sel(`.card[data-k=${key}]`); await p.evaluate(([x, y]) => vyhen.match.rig.jump(x, y, 30), [gx, gy]); await H.step(24); await H.map(gx, gy); const st = await p.evaluate(() => { const m = vyhen.match.ctl.mode; return m.k === 'stavba' ? { set: m.set, why: m.why, x: m.x, y: m.y } : m.k; }); if (touch) { if (more) await H.sel('.act.main'); else await H.map(st.x + 1, st.y + 1); } await H.step(3); return st; };
    const ores = await p.evaluate(() => { const M = vyhen.match, w = M.s.w; return w.map.ores.map(o => [o.x, o.y, Math.hypot(o.x - M.s.p.sx, o.y - M.s.p.sy)]).sort((a, b) => a[2] - b[2]).slice(0, 3); });
    say('důl', JSON.stringify(await build('eko', 'dul', ores[0][0] + 1, ores[0][1], true))); await snap(p, 'g-' + d + '-2');
    say('důl 2', JSON.stringify(await build('eko', 'dul', ores[1][0], ores[1][1]))); await H.fwd(6); await H.step(50); say('krok:', await g());
    const sp = await p.evaluate(() => [vyhen.match.s.p.sx, vyhen.match.s.p.sy]);
    const spot = await p.evaluate(async () => { const { KEY } = await import('./js/sim/defs.js'), M = vyhen.match, w = M.s.w, out = {}; for (const [k, r] of [['parni', 5], ['dilna', 7], ['delo', 6]]) { const d = KEY[k]; f: for (let q = r; q < 14; q++) for (let a = 0; a < 24; a++) { const x = Math.round(M.s.p.sx + Math.cos(a * .26) * q), y = Math.round(M.s.p.sy + Math.sin(a * .26) * q); if (!w.canPlace(d, x, y, 0) && !Object.values(out).some(o => Math.abs(o[0] - x) < 6 && Math.abs(o[1] - y) < 6)) { out[k] = [x + d.w / 2, y + d.h / 2]; break f; } } } return out; });
    say('elektrárna', JSON.stringify(await build('eko', 'parni', ...spot.parni))); await H.fwd(12); await H.step(50); say('krok:', await g());
    say('dílna', JSON.stringify(await build('vyroba', 'dilna', ...spot.dilna))); await H.step(4); await snap(p, 'g-' + d + '-3'); await H.fwd(32); await H.step(50); say('krok:', await g());
    await H.sel('.pickme'); await H.step(6); await p.waitForTimeout(250); await H.step(4); await snap(p, 'g-' + d + '-smer'); await p.locator('.dir').nth(1).click(); await H.step(3); await H.fwd(1); await H.step(50); say('krok:', await g());
    await H.sel('.tab[data-t=stroje]'); for (let i = 0; i < 4; i++) await H.sel('.card[data-k=kladivo]'); await snap(p, 'g-' + d + '-4'); await H.fwd(45); await H.step(50); say('krok:', await g());
    if (touch) { await H.sel('.sb[data-t=armada]'); } else { await H.sel('.sb[data-t=armada]'); await p.keyboard.press('a'); }
    const goal = await p.evaluate(() => vyhen.match.guide.beacon()[0]); await p.evaluate(g => vyhen.match.rig.jump(g.x, g.y, 34), goal); await H.step(20); await H.map(goal.x, goal.y); await H.step(3); await snap(p, 'g-' + d + '-5');
    say('rozkazy', await p.evaluate(() => vyhen.match.ctl.units().map(e => e.def.key + ':' + e.orders.map(o => o.t).join('')).join(' '))); await H.fwd(25); await H.step(50); say('krok:', await g());
    await p.evaluate(() => vyhen.match.ctl.clear()); await H.step(3); if (!(await p.locator('.dv-p').count())) await H.sel('.tab[data-t=vyvoj]'); await H.step(4); await snap(p, 'g-' + d + '-vyvoj'); await H.sel('.dv-p .pk'); await H.fwd(2); await H.step(50); say('krok:', await g());
    await p.evaluate(() => { const M = vyhen.match; M.ctl.clear(); M.rig.jump(M.s.p.sx, M.s.p.sy, 30); }); await H.step(20); say('dělo', JSON.stringify(await build('obrana', 'delo', ...spot.delo))); await H.fwd(4); await H.step(50); say('krok:', await g());
    say('chyby', p.errs.length, JSON.stringify(await p.evaluate(() => ({ t: vyhen.match.s.w.tick / 20, m: vyhen.match.s.p.metal | 0, inc: vyhen.match.s.p.inc })))); await p.close();
  }
};
