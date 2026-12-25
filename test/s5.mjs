// All portraits in one sheet.
export default async (page, shot) => {
  await page.evaluate(() => boot({ map: { size: 112, slots: 2, seed: 3, biome: 0, liquid: .3, relief: .5, ore: 1 }, mode: 'bitva', metal: 700, cap: 200, fog: false, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })) }, 1280, 720));
  const d = await page.evaluate(async () => {
    const { Portraits } = await import('../dist/js/ui/portraits.js'), P = new Portraits(G.r, G.sc), all = G.DEFS; const o = document.createElement('canvas'); o.width = 12 * 116; o.height = Math.ceil(all.length / 12) * 116; const g = o.getContext('2d'); g.fillStyle = '#3a483d'; g.fillRect(0, 0, o.width, o.height);
    const cs = all.map(d => { const c = document.createElement('canvas'); P.draw(c, d, 0); return c; }); const t = performance.now(); P.tick(99); const ms = performance.now() - t; cs.forEach((c, i) => g.drawImage(c, (i % 12) * 116 + 2, Math.floor(i / 12) * 116 + 2)); console.log(ms); return [o.toDataURL('image/jpeg', .92), ms];
  });
  (await import('node:fs')).writeFileSync('shots/p1.jpg', Buffer.from(d[0].split(',')[1], 'base64')); console.log('portraits ms', d[1] | 0);
};
