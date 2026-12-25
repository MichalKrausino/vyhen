// The performance test: staged battle, look at a few moments and the result panel.
export default async ({ open, snap }) => {
  for (const d of ['mac', 'land']) {
    const p = await open(d); await p.evaluate(() => { vyhen.screens.open('nastaveni'); }); await snap(p, 'zk0-' + d);
    await p.evaluate(() => vyhen.test());
    for (const [i, n] of [[1, 40], [2, 110], [3, 90], [4, 90]]) { await p.evaluate(n => { const B = vyhen.bench, f = B.frame.bind(B); if (!B._o) { B._o = 1; B.frame = (ms, c) => f(50, c); } step(n, .05); }, n); await snap(p, `zk${i}-${d}`); }
    await p.evaluate(() => step(80, .05)); await snap(p, 'zk5-' + d); console.log(d, await p.evaluate(() => document.querySelector('.b-zk')?.innerText)); await p.close();
  }
};
