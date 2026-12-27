// The next planet right after the end of a conquest: does the new globe appear? DEV=port
export default async ({ open }) => {
  const p = await open(process.env.DEV ?? 'port'), wait = ms => new Promise(r => setTimeout(r, ms));
  await p.evaluate(async () => { const T = await import('./js/camp/store.js'), C = await import('./js/camp/camp.js'), c = C.found(4242, 0, 0, 1, 0); for (const l of c.lands) l.own = 0; for (const q of c.who.slice(1)) q.alive = false; c.done = true; c.hero = 5000; c.loot = ['buldok']; T.keepCamp(c); vyhen.screens.open('planeta'); });
  const look = async n => { console.log(n, await p.evaluate(() => { for (let i = 0; i < 4; i++) vyhen.globe(.05); const g = document.querySelector('.pl-gl'), k = document.createElement('canvas'); k.width = 64; k.height = 64; const x = k.getContext('2d'); vyhen.globe(.01); x.drawImage(g, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return { jas: Math.round(s / 4096), w: g.width, h: g.height, gl: !!g.getContext('webgl2'), lost: g.getContext('webgl2')?.isContextLost() }; })); await p.screenshot({ path: 'shots/dalsi-' + n + '.jpg', type: 'jpeg' }); };
  await wait(200); await look(1); await p.click('.pl-foot .go'); await wait(300); await look(2); await p.click('.pl-foot .plain'); await wait(300); await look(3); await p.click('.pl-foot .go'); await wait(500); await look(4);
  // The browser takes the graphics away and gives them back.
  await p.evaluate(() => { const x = document.querySelector('.pl-gl').getContext('webgl2').getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 120); }); await wait(700); await look('po-ztrate');
  console.log('stav', await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('vyhen.tazeni')); return [c.planet, c.hero, c.loot, c.turn]; }), 'chyby', p.errs.slice(0, 4)); await p.close();
};
