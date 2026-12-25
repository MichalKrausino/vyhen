export default async ({ js, shot, wait, call, S }) => {
  await js(async () => { vyhen.hold = true; vyhen.calm = () => 0; window.step = (n = 1, dt = .05) => { const v = vyhen; v.hold = false; for (let i = 0; i < n; i++) { v.last = performance.now() - dt * 1000; v.frame(performance.now()); } v.hold = true; }; step(1); });
  for (const [n, w, h] of [['land', 844, 390], ['port', 390, 844]]) {
    await call('POST', S + '/window/rect', { width: w, height: h }); await wait(500);
    const g = await js(async () => [innerWidth, innerHeight]); await call('POST', S + '/window/rect', { width: w + (w - g[0]), height: h + (h - g[1]) }); await wait(500);
    await js(async () => { vyhen.size(); vyhen.menu(); step(2); vyhen.screens.open('dva'); step(2); }).catch(e => console.log(e.message));
    console.log(n, await js(async () => { step(2); const s = document.querySelector('.sheet'); if (!s) return document.body.innerText.slice(0, 200); const r = s.getBoundingClientRect(); return [innerWidth, innerHeight, s.className, r.x | 0, r.y | 0, r.width | 0, r.height | 0, s.innerText.slice(0, 80)]; }));
    await shot('wks-' + n);
  }
};
