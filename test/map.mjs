import { makeMap } from '../dist/js/sim/map.js';
import { NavGrid } from '../dist/js/sim/nav.js';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const cases = [
  { size: 112, slots: 2, seed: 3, biome: 0, liquid: .3, relief: .5, ore: 1 },
  { size: 144, slots: 4, seed: 11, biome: 0, liquid: .2, relief: .6, ore: 1 },
  { size: 144, slots: 2, seed: 5, biome: 2, liquid: .8, relief: .4, ore: 1 },
  { size: 192, slots: 6, seed: 8, biome: 2, liquid: .5, relief: .5, ore: 1 },
  { size: 192, slots: 4, seed: 21, biome: 0, liquid: 0, relief: .9, ore: 1 },
  { size: 128, slots: 2, seed: 99, biome: 0, liquid: .1, relief: .2, ore: 1 },
];
const S = 3; let imgs = [];
for (const c of cases) {
  const t0 = performance.now(); const m = makeMap(c); const t1 = performance.now(); const n = new NavGrid(m); const t2 = performance.now();
  n.newTick(); n.budget = 9; const f = n.field(m.spawns[0].x, m.spawns[0].y + 4, 0, 0, 0, 1); const t3 = performance.now();
  const un = m.spawns.map(s => n.distAt(f, s.x, s.y + 4)); const os = m.ores.filter(o => n.distAt(f, o.x, o.y) === 65535).length;
  console.log(JSON.stringify(c), 'gen', (t1 - t0) | 0, 'nav', (t2 - t1) | 0, 'field', (t3 - t2).toFixed(1), 'spawnDist', un.join(' '), 'ores', m.ores.length, 'unreachable', os, 'sites', m.sites.length, 'vents', m.vents.length);
  const w = m.w * S, buf = Buffer.alloc(w * w * 3);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const X = (x / S) | 0, Y = (y / S) | 0, i = Y * m.w + X; let r, g, b;
    const l = n.lvl[i]; if (n.liq[i]) [r, g, b] = [40, 90, 150]; else if (n.tb[0][i]) [r, g, b] = [50, 45, 45]; else if (l === 2) [r, g, b] = [200, 150, 110]; else [r, g, b] = [150, 100, 70];
    if (!n.tb[0][i] && n.slope[i] > .1) { r = 230; g = 200; b = 120; }
    const o = (y * w + x) * 3; buf[o] = r; buf[o + 1] = g; buf[o + 2] = b;
  }
  const dot = (sx, sy, rad, col) => { for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const x = Math.round(sx * S) + i, y = Math.round(sy * S) + j; if (x >= 0 && y >= 0 && x < w && y < w) { const o = (y * w + x) * 3; buf[o] = col[0]; buf[o + 1] = col[1]; buf[o + 2] = col[2]; } } };
  m.ores.forEach(o => dot(o.x, o.y, 2, [0, 255, 120])); m.vents.forEach(o => dot(o.x, o.y, 3, [255, 60, 220])); m.spawns.forEach(o => dot(o.x, o.y, 5, [255, 255, 255]));
  const p = `/tmp/map${imgs.length}.ppm`; fs.writeFileSync(p, Buffer.concat([Buffer.from(`P6 ${w} ${w} 255\n`), buf])); imgs.push(p);
}
fs.mkdirSync('shots', { recursive: true });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...imgs.flatMap(p => ['-i', p]), '-filter_complex', imgs.map((_, i) => `[${i}]scale=420:420:flags=neighbor[a${i}]`).join(';') + ';' + imgs.map((_, i) => `[a${i}]`).join('') + 'xstack=inputs=6:layout=0_0|420_0|840_0|0_420|420_420|840_420', 'shots/maps.png']);
