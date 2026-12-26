// The conquest without battles: how planets look and how many battles it takes. node test/tazeni.mjs [dir] win=0.8 n=40
const A = Object.fromEntries(process.argv.slice(2).filter(q => q.includes('=')).map(q => q.split('='))), dir = process.argv.slice(2).find(q => !q.includes('=')) ?? '.';
const D = (await import('node:path')).resolve(dir) + '/dist/js/camp/', { CELLS, steps } = await import(D + 'globe.js'), T = await import(D + 'camp.js'), Y = await import(D + 'ways.js'), L = await import('./tazeni_lib.mjs'); const lean = !!A.lean;
console.log('území', CELLS.length, 'pětiúhelníků', CELLS.filter(c => c.next.length === 5).length, 'sousedé v pořádku', CELLS.every((c, i) => c.next.every(n => CELLS[n].next.includes(i))));
const N = +(A.n ?? 40), W = +(A.win ?? 0.8), out = [], S = { def: 0, att: 0, clash: 0, lose: 0, min: 0, mine: 0, boons: 0, pts: [0, 0, 0, 0], miles: 0, rank: 0, tr: 0, when: [[], [], [], []] }; let s = 7; const R = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (let g = 0; g < N; g++) {
  const way = (g >> 2) % 4, c = T.found(100 + g, g % 4, 0, 2, way), caps = c.lands.filter(l => l.cap >= 0).map(l => l.id), d = steps(caps[0]);
  if (g < 3) console.log('planeta', g, 'hlavní města', caps.map(i => c.lands[i].name).join(', '), 'vzdálenosti', caps.slice(1).map(i => d[i]).join(' '), 'držení', [-1, 0, 1, 2, 3].map(k => c.lands.filter(l => l.own === k).length).join('/'), 'krajiny', [0, 1, 2, 3, 4, 5, 6, 7].map(b => c.lands.filter(l => l.biome === b).length).join(' '), 'jmen', new Set(c.lands.map(l => l.name)).size);
  let b = 0; L.picks(c, T, Y, R);
  while (!c.done && b < 90) {
    let l;
    if (c.threat) { l = c.lands[c.threat.land]; S.def++; }
    else { const o = T.open(c); if (!o.length) { console.log('není kam!'); break; }
      // Goes for capitals when it can, otherwise towards the nearest one.
      const goal = c.lands.filter(q => q.cap > 0 && q.own > 0), far = goal.map(q => steps(q.id)); o.sort((x, y) => (y.cap > 0) - (x.cap > 0) || Math.min(...far.map(f => f[x.id])) - Math.min(...far.map(f => f[y.id])) + (R() - .5) * 2.4 - (lean ? .9 * ((Y.GAINS[x.gain].way === way) - (Y.GAINS[y.gain].way === way)) : 0)); l = o[0]; S.att++; }
    const f = T.fightAt(c, l); if (f.kind === 'srazka') S.clash++; S.min += T.minutes(c, l, f.kind); c.fight = { land: l.id, kind: f.kind };
    const win = R() < W, had = c.miles.length; if (!win) S.lose++; L.fought(c, T, Y, l, win, R, lean ? way : -1); b++;
    for (const m of c.miles.slice(had)) S.when[Y.MILE[m].step].push(b);
  }
  S.mine += T.mine(c).length; S.boons += c.boons.length; T.points(c).forEach((v, i) => { S.pts[c.way === i ? 0 : 1 + (i > c.way ? i - 1 : i)] += (S.end?.[g]?.[i] ?? v); }); S.miles += c.miles.length; S.rank += Y.rankOf(c.hero); S.tr += Math.max(...Object.values(c.kinds).map(Y.trained)); out.push(b); if (g === 0) console.log('na konci má', JSON.stringify(T.giftOf(c)), 'součty', JSON.stringify(T.sums(c)));
}
out.sort((a, b) => a - b); console.log('bitev do konce: nejmíň', out[0], 'obvykle', out[N >> 1], 'nejvíc', out[N - 1], '| obran na tažení', (S.def / N).toFixed(1), 'srážek', (S.clash / N).toFixed(1), 'proher', (S.lose / N).toFixed(1), 'území na konci', (S.mine / N).toFixed(1), 'vylepšení', (S.boons / N).toFixed(1), 'hodin hraní', (S.min / N / 60).toFixed(1));
console.log('velkých odměn', (S.miles / N).toFixed(1), 'hodnost velitele', (S.rank / N).toFixed(1), 'nejlepší výcvik', (S.tr / N).toFixed(1), '| stupeň odměny přijde obvykle v bitvě', S.when.map(q => q.length ? q.sort((a, b) => a - b)[q.length >> 1] + ' (' + (q.length / N).toFixed(1) + '×)' : '–').join(', '));
