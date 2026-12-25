// Cost of one frame on the processor side with hundreds of machines on screen (drawing replaced by nothing).
export default async ({ open }) => {
  const p = await open('mac');
  console.log(JSON.stringify(await p.evaluate(async () => {
    const { battle } = await import('./js/ui/screens.js'), { KEY } = await import('./js/sim/defs.js');
    vyhen.start(battle({ biome: +(globalThis.BI ?? 4), shape: 0, size: 144, seed: 21, sides: '1v1', diff: 2, style: 0, metal: 900, army: 2, fog: true })); const M = vyhen.match, W = M.s.w; const ks = ['kladivo', 'kovadlina', 'dikobraz', 'cvrcek', 'golem', 'vazka', 'perlik', 'salamandr', 'blecha', 'rosomak', 'kobra', 'kudlanka']; W.players[0].cap = W.players[1].cap = 999;
    for (let i = 0; i < 600; i++) { const o = i % 2, s = W.map.spawns[0]; W.spawn(KEY[ks[i % ks.length]], o, s.x + (i % 30) * 1.1 - 16 + o * 2, s.y - 4 - Math.floor(i / 30) * 1.2, 0); } M.rig.jump(W.map.spawns[0].x, W.map.spawns[0].y - 10, 60, true); M.ctl.army();
    const gl = vyhen.r.gl, R = vyhen.r.render; vyhen.r.render = function () { this.clear(); this.beams.n = this.over.n = this.ground.n = 0; };
    const T = { sim: 0, frame: 0, hud: 0, n: 0, worst: 0 }, st = W.step.bind(W), fr = M.sc.frame.bind(M.sc), hf = M.hud.frame.bind(M.hud), ev = M.sc.events.bind(M.sc); let evT = 0; W.step = c => { const t = performance.now(); st(c); T.sim += performance.now() - t; }; M.sc.frame = (...a) => { const t = performance.now(); fr(...a); T.frame += performance.now() - t; }; M.hud.frame = d => { const t = performance.now(); hf(d); T.hud += performance.now() - t; }; M.sc.events = t => { const q = performance.now(); ev(t); evT += performance.now() - q; };
    vyhen.hold = false; for (let i = 0; i < 300; i++) { const t = performance.now(); vyhen.last = t - 16.7; vyhen.frame(t); const d = performance.now() - t; T.worst = Math.max(T.worst, d); T.n++; } vyhen.hold = true; const o = {}; for (const k of ['sim', 'frame', 'hud']) o[k + ' ms/snímek'] = +(T[k] / T.n).toFixed(2); return { ...o, 'události ms/snímek': +(evT / T.n).toFixed(2), nejhorší: +T.worst.toFixed(1), strojů: W.ents.length, viditelné: W.ents.filter(e => M.sc.sees(e, 0)).length };
  })));
};
