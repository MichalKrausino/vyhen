// How commanders do in battles of two computers: node test/hrdina.mjs [dir] a=0 b=1 games=6 diff=3 seed=1 min=45
// For every race: when the levels come, how often he falls, how much of what was destroyed is his, what he used.
const A = Object.fromEntries(process.argv.slice(2).filter(q => q.includes('=')).map(q => q.split('='))), dir = process.argv.slice(2).find(q => !q.includes('=')) ?? '.';
const D = (await import('node:path')).resolve(dir) + '/dist/js';
const { World } = await import(D + '/sim/world.js'), { RACES } = await import(D + '/sim/tree.js'), H = await import(D + '/sim/heroes.js');
const R = [+(A.a ?? 0), +(A.b ?? 1)], G = +(A.games ?? 6), MAX = +(A.min ?? 45) * 1200, ZK = new Set(['tavba', 'past', 'nova', 'lod', 'mrak', 'nalet']);
const S = R.map(() => ({ win: 0, die: 0, own: 0, zone: 0, all: 0, lv: [[], [], [], [], []], use: {}, min: 0, away: 0 }));
let cur = null;
const hurt = World.prototype.hurt;
World.prototype.hurt = function (t, r, k, s, o) {
  const h0 = t.hp + t.gd, dead = t.dead;
  hurt.call(this, t, r, k, s, o);
  if (dead || o < 0 || this.players[o].team === t.team) return;
  const v = ((h0 - Math.max(0, t.hp) - t.gd) / (t.hpm + t.gdm)) * t.def.cost, q = cur[o];
  q.all += v;
  if (s?.def.hero) q.own += v; else if (s && s.mom < 0) q.zone += v; else if (!s && this.zones.some(z => z.owner === o && ZK.has(z.k) && Math.hypot(z.x - t.x, z.y - t.y) < z.r + 2.4)) q.zone += v;
};
for (let g = 0; g < G; g++) {
  const seed = +(A.seed ?? 1) + g, flip = g % 2, P = flip ? [1, 0] : [0, 1];
  const w = new World({ map: { size: 144, slots: 2, seed, biome: seed % 8, liquid: .4, relief: .5, ore: 1, shape: seed % 6 }, mode: 'bitva', metal: 900, cap: 450, fog: true, diff: +(A.diff ?? 3), events: true,
    slots: P.map((r, i) => ({ kind: 'ai', team: i, name: '', color: i, diff: +(A.diff ?? 3), style: 0, spawn: i, race: R[r] })) });
  cur = P.map(r => S[r]);
  const lv = [1, 1], was = [0, 0];
  while (w.tick < MAX && w.winner < 0) {
    w.step([]);
    for (const p of w.players) {
      const q = cur[p.id];
      if (p.lvl > lv[p.id]) { q.lv[p.lvl - 2].push(w.tick / 1200); lv[p.id] = p.lvl; }
      if (p.away > 0) { q.away++; if (!was[p.id]) q.die++; }
      was[p.id] = p.away > 0;
    }
    for (let i = 0; i < w.evN; i++) { const e = w.ev[i]; if (e.x2 && e.id && H.SKILLS[e.a] && e.x2 === H.SKILLS[e.a].r && e.y2 === 0 && w.byId[e.id]?.def.hero && w.byId[e.id].act >= w.tick - 1) cur[e.o].use[H.SKILLS[e.a].key] = (cur[e.o].use[H.SKILLS[e.a].key] ?? 0) + 1; }
  }
  for (const q of cur) q.min += w.tick / 1200;
  if (w.winner >= 0) cur[w.winner].win++;
}
R.forEach((r, i) => { const q = S[i], av = l => (l.length ? (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1) : '-'); console.log(RACES[r].name.padEnd(9), 'vyhrál', q.win, 'z', G, '| úrovně', q.lv.map(av).join(' '), '| pádů', (q.die / G).toFixed(1), `(pryč ${(100 * q.away / q.min / 1200).toFixed(0)} %)`, '| sám', (100 * q.own / q.all).toFixed(1) + ' %', 'schopnosti', (100 * q.zone / q.all).toFixed(1) + ' %', '|', Object.entries(q.use).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + (n / G).toFixed(1)).join(', ')); });
