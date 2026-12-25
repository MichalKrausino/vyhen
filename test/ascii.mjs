import { World } from '../dist/js/sim/world.js';
const cfg = JSON.parse(process.argv[2]); const mins = +process.argv[3];
const w = new World(cfg); for (let t = 0; t < mins * 1200 && w.winner < 0; t++) w.step([]);
const n = w.nav, S = 2, rows = [];
for (let y = 0; y < w.map.h; y += S) { let r = ''; for (let x = 0; x < w.map.w; x += S) { const i = y * w.map.w + x; r += n.liq[i] ? '~' : n.tb[0][i] ? '#' : n.lvl[i] === 2 ? (n.slope[i] > .1 ? '/' : ':') : (n.slope[i] > .1 ? '/' : '.'); } rows.push(r.split('')); }
for (const e of w.ents) { const c = e.def.b ? (e.owner ? 'B' : 'A') : (e.owner ? 'b' : 'a'); rows[Math.floor(e.y / S)][Math.floor(e.x / S)] = c; }
console.log(rows.map(r => r.join('')).join('\n'));
for (const p of w.players) console.log(p.id, 'base', p.sx, p.sy, 'front', p.ai.fx, p.ai.fy, 'enemy', p.ai.ex, p.ai.ey, 'mode', p.ai.mode, 'need', p.ai.need | 0, 'atk', p.ai.atk, 'road', p.ai.road.length / 2);
const u = w.ents.filter(e => !e.def.b && e.owner === 0).slice(0, 12); console.log(u.map(e => `${e.def.key} ${e.x.toFixed(1)},${e.y.toFixed(1)} o:${e.orders.map(o => o.t + '@' + o.x.toFixed(0) + ',' + o.y.toFixed(0)).join('|')} st ${e.stuck} eng ${e.eng}`).join('\n'));
