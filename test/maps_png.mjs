// Contact sheet of map plans: rows = plans, columns = seeds. node test/maps_png.mjs slots size out.ppm
import { makeMap, SHAPES } from '../dist/js/sim/map.js';
import { writeFileSync } from 'fs';
const slots = +process.argv[2] || 2, size = +process.argv[3] || 144, C = 6, R = SHAPES.length, W = size * C, H = size * R, px = Buffer.alloc(W * H * 3);
for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
  const m = makeMap({ size, slots, seed: 11 + c * 7, biome: 0, liquid: 0.35, relief: 0.45, ore: 1, shape: r }), sw = m.w + 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const h = m.ht[y * sw + x], d = (h - m.ht[Math.min(size, y + 1) * sw + Math.min(size, x + 1)]) * 0.35; let q = h < -0.45 ? [40, 90, 150] : h < 1.1 ? [170, 120, 80] : h < 2.6 ? [205, 160, 115] : [110, 90, 80];
    q = q.map(v => Math.max(0, Math.min(255, v * (1 + d)))); const o = ((r * size + y) * W + c * size + x) * 3; px[o] = q[0]; px[o + 1] = q[1]; px[o + 2] = q[2];
  }
  const dot = (a, rad, col) => { for (const s of a) for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const X = Math.floor(s.x) + i, Y = Math.floor(s.y) + j; if (X < 0 || Y < 0 || X >= size || Y >= size) continue; const o = ((r * size + Y) * W + c * size + X) * 3; px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; } };
  dot(m.ores, 1, [90, 255, 220]); dot(m.vents, 1, [255, 200, 40]); dot(m.spawns, 3, [255, 40, 40]);
}
writeFileSync(process.argv[4] || 'shots/maps.ppm', Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), px]));
