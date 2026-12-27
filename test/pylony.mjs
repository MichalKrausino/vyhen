// Capital with pylons of great rewards. DEV=mac RACE=0 N=10
export default async ({ open }) => {
  const E = process.env, p = await open(E.DEV ?? 'mac');
  for (const race of (E.RACE ?? '0,1,2,3').split(',').map(Number)) {
    await p.evaluate(async ([race, n]) => { const T = await import('./js/camp/store.js'), C = await import('./js/camp/camp.js'), W = await import('./js/camp/ways.js'), c = C.found(4242, race, race === 1 ? 2 : race === 2 ? 4 : race === 3 ? 6 : 0, 1, 0); c.miles = W.MILES.filter((m, i) => i % 2 === 0).slice(0, n).map(m => m.id); c.top = [0, 0, 0, 0]; T.keepCamp(c); vyhen.screens.open('planeta'); }, [race, +(E.N ?? 16)]);
    await p.waitForTimeout(400); await p.evaluate(() => { for (let i = 0; i < 6; i++) vyhen.globe(.1); const g = document.querySelector('.pl-gl'); vyhen.globe(.001); const k = document.createElement('canvas'); k.width = g.width; k.height = g.height; k.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; k.getContext('2d').drawImage(g, 0, 0); g.after(k); });
    await p.screenshot({ path: 'shots/pyl-' + race + '.jpg', type: 'jpeg', quality: 88, clip: (E.DEV ?? 'mac') === 'mac' ? { x: 260, y: 160, width: 520, height: 420 } : undefined });
  }
  console.log('chyby', p.errs.slice(0, 3)); await p.close();
};
