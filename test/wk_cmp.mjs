// The same states in Chrome and in WebKit: where do the layouts differ?
import { launch } from './shot.mjs'; import fs from 'node:fs';
const init = async () => { const v = vyhen; v.hold = true; v.calm = () => 0; window.step = (n = 1, dt = .05) => { v.hold = false; for (let i = 0; i < n; i++) { const r = v.r.render; v.r.render = function () { this.clear(); this.beams.n = this.over.n = this.ground.n = 0; }; v.last = performance.now() - dt * 1000; v.frame(performance.now()); v.r.render = r; } v.hold = true; }; step(1);
  window.rects = () => { const o = {}; const seen = {}; for (const e of document.querySelectorAll('#ui *, .hud *, .menu *, .over *')) { if (!(e instanceof HTMLElement) || !e.offsetParent) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue; let k = e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).trim().split(/\s+/).join('.') : ''); const p = e.parentElement; k = (p?.className ? String(p.className).split(' ')[0] + '>' : '') + k; seen[k] = (seen[k] ?? 0) + 1; const r = e.getBoundingClientRect(); o[k + '#' + seen[k]] = [r.x, r.y, r.width, r.height].map(x => +x.toFixed(1)); } return o; }; };
const start = async () => { const s = await import('/dist/js/ui/screens.js'); vyhen.start(s.survival({ biome: 0, size: 128, seed: 7, diff: 0, metal: 9000, army: 1, fog: true })); step(20); };
const STATES = [
  ['titul', async () => { vyhen.menu(); step(2); }],
  ...['bitva', 'preziti', 'nastaveni', 'napoveda', 'dva', 'arzenal'].map(k => ['menu ' + k, new Function('return (async () => { vyhen.screens.open("' + k + '"); step(3); await new Promise(r => setTimeout(r, 300)); step(2); })()')]),
  ['hra', start],
  ...['stroje', 'eko', 'vyroba', 'obrana', 'zbrane'].map(k => ['karta ' + k, new Function('return (async () => { vyhen.match.hud.setTab("' + k + '"); step(3); })()')]),
  ['stavitelé', async () => { const M = vyhen.match; M.hud.setTab(''); M.ctl.choose(M.s.w.ents.filter(e => e.owner === 0 && !e.def.b).slice(0, 4)); step(4); }],
  ['velitelství', async () => { const M = vyhen.match; M.ctl.choose(M.s.w.ents.filter(e => e.owner === 0 && e.def.b).slice(0, 1)); step(4); }],
  ['nic', async () => { vyhen.match.ctl.clear(); step(3); }],
  ['pauza', async () => { vyhen.pause(); step(2); }],
];
const inPage = f => typeof f === 'string' ? f : f.toString();
export default async ({ js, shot, wait, call, S }) => {
  const b = await launch(); let bad = 0;
  await js(init);
  for (const [n, w, h] of [['land', 844, 390], ['port', 447, 844], ['okno', 1000, 640]]) {
    await call('POST', S + '/window/rect', { width: w, height: h }); await wait(400);
    const g = await js(async () => [innerWidth, innerHeight]); await call('POST', S + '/window/rect', { width: w + (w - g[0]), height: h + (h - g[1]) }); await wait(400);
    const [W, H] = await js(async () => [innerWidth, innerHeight]); await js(async () => { vyhen.size(); });
    const cx = await b.newContext({ viewport: { width: W, height: H } }), p = await cx.newPage(); await p.goto('http://localhost:9950/dist/index.html'); await p.waitForFunction(() => window.vyhen); await p.evaluate(`(${init})()`);
    for (const [t, f] of STATES) {
      const src = /^(async )?\s*(function|\()/.test(f.toString()) ? `(${f})()` : f.toString();
      await js(new Function('return ' + src)).catch(e => console.log(t, 'wk', e.message.slice(0, 200))); await p.evaluate(src).catch(e => console.log(t, 'cr', e.message.slice(0, 200)));
      await wait(260); const a = await js(async () => rects()), c = await p.evaluate(() => rects());
      if (!a || a.chyba || !c) { console.log(n, t, 'nešlo', JSON.stringify(a).slice(0, 200)); continue; }
      const diff = []; for (const k in c) { const q = a[k]; if (!q) { diff.push([k, 'chybí ve WebKitu']); continue; } const d = Math.max(...c[k].map((x, i) => Math.abs(x - q[i]))); if (d > 4) diff.push([k, 'cr ' + c[k].join(','), 'wk ' + q.join(',')]); } for (const k in a) if (!c[k]) diff.push([k, 'navíc ve WebKitu']);
      console.log(n, W + '×' + H, t, 'prvků', Object.keys(c).length, 'rozdílů', diff.length); for (const d of diff.slice(0, +(process.env.N ?? 6))) console.log('    ', d.join(' | ')); bad += diff.length;
    }
    await cx.close();
  }
  console.log('celkem rozdílů', bad); await b.close();
};
