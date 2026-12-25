// How long does a slow player (easy computer) last against each difficulty? Usage: node test/level.mjs
import { World } from '../dist/js/sim/world.js';
for (const foe of [0, 1, 2, 3]) { const t = [], win = [0, 0]; let first = [];
  for (let s = 1; s <= 6; s++) { const w = new World({ map: { size: 144, slots: 2, seed: s * 7, biome: s % 4, liquid: .4, relief: .5, ore: 1 }, mode: 'bitva', metal: 900, cap: 350, fog: true, diff: foe, slots: [0, 1].map(i => ({ kind: 'ai', team: i, name: 'x', color: i, diff: i ? foe : 0, style: i ? s % 4 : 0, spawn: i })) });
    let hit = 0; while (w.tick < 20 * 60 * 45 && w.winner < 0) { w.step([]); if (!hit && w.players[0].st.lost > 3) hit = w.tick; } t.push((w.tick / 1200).toFixed(0)); first.push((hit / 1200).toFixed(1)); if (w.winner >= 0) win[w.winner]++; }
  console.log(['lehká', 'střední', 'těžká', 'brutální'][foe].padEnd(9), 'délka min', t.join(' '), '| první ztráty', first.join(' '), '| pomalý hráč vyhrál', win[0], 'z 6'); }
