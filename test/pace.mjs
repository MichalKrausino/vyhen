// Resolution control against made-up devices: cost of a picture = a + b * scale^2 in ms, shown on a screen with a fixed rhythm.
import { Pace } from '../dist/js/render/pace.js';
const run = (name, start, phases, vs = 1000 / 60, floor = 0) => {
  const p = new Pace(start); p.fresh(0); let t = 0, seed = 7, ch = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, out = [];
  for (const [sec, a, b] of phases) {
    let n = 0, late = 0, first = -1; const end = t + sec * 1000, s0 = p.scale;
    while (t < end) { const cost = (a + b * p.scale ** 2) * (0.94 + rnd() * 0.12), ms = Math.max(floor, Math.ceil(cost / vs - 0.02) * vs); t += ms; n++; if (ms > 21) late++; if (p.frame(ms, t)) { ch++; if (first < 0) first = t - (end - sec * 1000); } }
    out.push(`${sec}s ${a}+${b}s² | ${(n / sec).toFixed(0)} sn/s, pozdě ${(100 * late / n).toFixed(0)} %, ${s0.toFixed(2)} → ${p.scale.toFixed(2)}${first >= 0 ? ', první změna za ' + (first / 1000).toFixed(1) + ' s' : ''}`);
  }
  console.log(name + '\n  ' + out.join('\n  ') + '\n  změn celkem ' + ch);
};
run('Mac M2, velká bitva a zase klid', 0.82, [[40, 4, 6], [25, 6, 14], [40, 4, 6], [25, 6, 14], [60, 4, 6]]);
run('Mac M2, pomalý rozjezd bitvy', 0.82, [[2.5, 80, 6], [4, 14, 10], [60, 4, 6]]);
run('Mac M2, dlouhý rozjezd', 0.82, [[7, 60, 6], [60, 4, 6]]);
run('iPhone, zahřátý', 1, [[20, 6, 6], [40, 9, 13], [60, 9, 9], [120, 9, 13]]);
run('Slabý telefon', 1, [[60, 12, 16], [30, 8, 8]]);
run('Úsporný režim, 30 snímků pořád', 1, [[20, 4, 5], [260, 4, 5]], 1000 / 60, 33.3);
run('Displej 120 Hz', 0.9, [[30, 4, 6], [30, 6, 16]], 1000 / 120);
run('Brzdí procesor, ne obraz', 1, [[30, 20, 1], [240, 20, 1]]);
