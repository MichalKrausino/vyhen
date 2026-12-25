// Do lists still scroll under a finger, and does nothing else move?
import { hands } from './hand.mjs';
export default async ({ open }) => {
  for (const d of ['port', 'land']) {
    const p = await open(d), H = await hands(p, true), v = p.viewportSize(); await H.step(4);
    const cdp = await p.context().newCDPSession(p);
    const swipe = async (x, y, dx, dy) => { const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) }); await T('touchStart', [[x, y]]); for (let i = 1; i <= 12; i++) { await T('touchMove', [[x + dx * i / 12, y + dy * i / 12]]); await p.waitForTimeout(16); } await T('touchEnd', []); await p.waitForTimeout(500); };
    const mid = async s => { const b = await p.locator(s).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b]; };
    for (const n of ['nastaveni', 'napoveda', 'bitva', 'arzenal']) {
      await p.evaluate(n => { vyhen.screens.open(n); step(2); }, n); const s = await p.evaluate(() => { const e = [...document.querySelectorAll('.menu *')].filter(e => (e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY)) || (e.scrollWidth > e.clientWidth + 8 && /auto|scroll/.test(getComputedStyle(e).overflowX)))[0]; if (!e) return null; e.dataset.sc = '1'; return e.className + (e.scrollHeight > e.clientHeight + 8 ? ' svisle' : ' vodorovně'); });
      if (!s) { console.log(d, n, 'nic k posunu'); continue; }
      const [x, y] = await mid('[data-sc]'), ver = s.endsWith('svisle'); await swipe(x, y, ver ? 0 : -120, ver ? -120 : 0); console.log(d, n, s, await p.evaluate(() => { const e = document.querySelector('[data-sc]'); return [e.scrollLeft | 0, e.scrollTop | 0, scrollX, scrollY, visualViewport.scale]; }));
    }
    await p.evaluate(async () => { const s = await import('./js/ui/screens.js'); vyhen.start(s.survival({ biome: 0, size: 128, seed: 7, diff: 0, metal: 9000, army: 1, fog: true })); step(20); vyhen.match.hud.setTab('obrana'); step(6); });
    { const [x, y] = await mid('.strip'); await swipe(x, y, -150, 0); console.log(d, 'pás karet', await p.evaluate(() => [document.querySelector('.strip').scrollLeft | 0, visualViewport.scale, [...document.querySelectorAll('.b-pause')].length])); }
    await p.close();
  }
};
