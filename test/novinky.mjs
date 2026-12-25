// The panel after the big update: once, only for those who played before, and an old saved battle is not offered.
export default async ({ open }) => {
  const ok = (a, b, c = '') => console.log(a ? ' ok ' : 'CHYBA', b, c);
  for (const d of ['port', 'land', 'mac']) {
    const p = await open(d), again = async () => { await p.reload(); await p.waitForFunction(() => window.vyhen, null, { timeout: 60000 }); await p.waitForTimeout(1200); };
    const look = () => p.evaluate(() => ({ news: document.querySelector('.b-news')?.innerText ?? null, menu: [...document.querySelectorAll('.plate b')].map(b => b.textContent) }));
    let q = await look(); ok(!q.news, d, 'nový hráč ji nevidí');
    await p.evaluate(() => { localStorage.removeItem('vyhen.novinky'); localStorage.setItem('vyhen.nastaveni', JSON.stringify({ name: 'Michal', guided: true, last: { bitva: { diff: 3 } }, best: { preziti: 6 } })); localStorage.setItem('vyhen.hra', JSON.stringify({ t: Date.now(), me: 0, title: 'Bitva', sub: 'Rudá pánev, 3:20', z: 'zAAAA' })); });
    await again(); q = await look(); ok(q.news && /starší verze/.test(q.news), d, 'starý hráč ji vidí i s poznámkou'); ok(!q.menu.includes('Pokračovat'), 'stará bitva se nenabízí', q.menu.join('|'));
    await p.screenshot({ path: `shots/nov-${d}.png` });
    await p.click('.b-news .go'); await p.waitForTimeout(200); q = await look(); ok(!q.news, 'zavřela se'); await again(); q = await look(); ok(!q.news, 'podruhé už nepřijde');
    await p.evaluate(() => { vyhen.screens.open('bitva'); }); await p.waitForTimeout(600); console.log('uložená obtížnost', await p.evaluate(() => [...document.querySelectorAll('.seg .on')].map(b => b.textContent).join('|')));
    console.log(d, 'chyby', p.errs.length, p.errs.slice(0, 2)); await p.close();
  }
};
