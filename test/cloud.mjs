// Saved battle against a slow account storage: leaving, finishing, two devices, a dead network.
import { serve, launch } from './shot.mjs';
const port = 9700 + Math.floor(Math.random() * 90), sv = await serve(port), b = await launch(), wait = ms => new Promise(r => setTimeout(r, ms));
const server = new Map(); let lag = 700, dead = false, writes = 0;
const device = async name => {
  const cx = await b.newContext({ viewport: { width: 900, height: 600 } }); const p = await cx.newPage(); p.on('pageerror', e => console.log(`[${name}]`, e.message));
  await p.exposeFunction('srv', async (op, k, v) => { if (dead) return new Promise(() => {}); await wait(lag); if (op === 'set') { writes++; server.set(k, v); } if (op === 'del') server.delete(k); return server.has(k) ? server.get(k) : null; });
  await p.addInitScript(() => { const snap = v => ({ exists: v !== null, data: () => (v === null ? undefined : JSON.parse(v)), metadata: { fromCache: false } }); window.claude = { use: async n => n === 'db' ? { doc: k => ({ get: async () => snap(await srv('get', k)), set: async v => { await srv('set', k, JSON.stringify(v)); }, delete: async () => { await srv('del', k); } }) } : n === 'user' ? { id: async () => 'u1', me: async () => ({ name: 'Michal' }) } : null }; });
  const go = async () => { await p.goto(`http://localhost:${port}/dist/index.html`); await p.waitForFunction(() => window.vyhen); await p.evaluate(() => { const v = vyhen; v.hold = true; v.calm = () => 0; window.step = (n = 1, dt = .05) => { v.hold = false; for (let i = 0; i < n; i++) { const r = v.r.render; v.r.render = function () { this.clear(); this.beams.n = this.over.n = this.ground.n = 0; }; v.last = performance.now() - dt * 1000; v.frame(performance.now()); v.r.render = r; } v.hold = true; }; step(1); }); };
  await go();
  return { p, go, cx, plates: () => p.evaluate(() => [...document.querySelectorAll('.plate:not(.s)')].map(e => e.innerText.replace('\n', ': ')).join(' | ')),
    start: s => p.evaluate(async s => { const q = await import('./js/ui/screens.js'); vyhen.start(q.survival({ biome: 0, size: 128, seed: 7, diff: 0, metal: 900, army: 1, fog: true })); step(2); const M = vyhen.match, W = M.s.w; for (let i = 0; i < s * 20; i++) W.step(M.s.src.take(W)); step(2); }, s),
    press: t => p.evaluate(t => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.replace(/\u00a0/g, ' ').trim().startsWith(t)).pop(); if (!b) return 'není ' + t; b.click(); return 'ok'; }, t),
    tick: () => p.evaluate(() => vyhen.match ? vyhen.match.s.w.tick : -1) };
};
let bad = 0; const ok = (t, c, x = '') => { console.log(c ? 'v pořádku' : 'CHYBA    ', t, x); if (!c) bad++; };
const A = await device('Mac');
await A.start(30); const t0 = await A.tick(); await A.p.evaluate(() => vyhen.pause()); await A.press('Uložit a odejít');
let s = await A.plates(); ok('po uložení hned nabízí pokračování', /^Pokračovat/.test(s), s.slice(0, 80));
await wait(3500); s = await A.plates(); ok('i po odpovědi účtu', /^Pokračovat/.test(s)); ok('uloženo v účtu', server.has('data/users/u1/hra'));
const B = await device('iPhone'); await wait(2200); s = await B.plates(); ok('druhé zařízení ji vidí', /^Pokračovat/.test(s), s.slice(0, 80));
await B.press('Pokračovat'); await wait(900); ok('a pokračuje od stejného místa', Math.abs(await B.tick() - t0) < 60, t0 + ' -> ' + await B.tick());
await B.p.evaluate(() => { const M = vyhen.match, W = M.s.w; for (let i = 0; i < 1300; i++) W.step(M.s.src.take(W)); step(2); vyhen.pause(); }); await B.press('Uložit a odejít'); await wait(2600);
await A.go(); await wait(2600); await A.press('Pokračovat'); await wait(900); const t1 = await A.tick(); ok('první zařízení převezme novější stav', t1 > t0 + 1200, t1);
await A.p.evaluate(() => { vyhen.pause(); }); await A.press('Vzdát se'); await A.press('Opravdu'); await A.p.evaluate(() => step(20)); await wait(3200); await A.press('Do nabídky'); s = await A.plates(); ok('po konci se nenabízí', !/Pokračovat/.test(s), s.slice(0, 60)); await wait(3000); s = await A.plates(); ok('ani po odpovědi účtu', !/Pokračovat/.test(s)); ok('v účtu smazáno', !server.has('data/users/u1/hra'));
await A.start(3); await A.p.evaluate(() => vyhen.pause()); await A.press('Uložit a odejít'); s = await A.plates(); ok('uloží i bitvu starou tři vteřiny', /^Pokračovat/.test(s)); await wait(2500);
dead = true; await A.go(); s = await A.plates(); ok('bez sítě nabízí místní kopii', /^Pokračovat/.test(s)); await A.press('Pokračovat'); await wait(900); ok('a spustí ji', (await A.tick()) >= 60, await A.tick());
await A.p.evaluate(() => { const M = vyhen.match, W = M.s.w; for (let i = 0; i < 600; i++) W.step(M.s.src.take(W)); step(2); vyhen.pause(); }); await A.press('Uložit a odejít'); s = await A.plates(); ok('bez sítě uloží', /^Pokračovat/.test(s)); await wait(6000); s = await A.plates(); ok('a nezmizí', /^Pokračovat/.test(s));
console.log(bad ? bad + ' chyb' : 'vše v pořádku', 'zápisů', writes); await b.close(); sv.close?.(); process.exit(0);
