// The planet in WebKit: does it draw, do its panels fit? STEPS=./wk_planeta.mjs node test/wk.mjs 1000 1000
export default async ({ js, shot, wait, call, S }) => {
  await js(async () => { vyhen.hold = true; vyhen.calm = () => 0; window.__err = []; const e = console.error; console.error = (...a) => { __err.push(a.join(' ').slice(0, 300)); e(...a); }; });
  for (const [n, w, h] of [['port', 390, 844], ['land', 844, 390]]) {
    await call('POST', S + '/window/rect', { width: w, height: h }); await wait(500);
    const go = async (t, f, ...a) => { await js(f, ...a); await wait(400); const r = await js(async () => { const g = vyhen.globe; for (let i = 0; i < 10; i++) g(.08); const c = document.querySelector('.pl-gl'), x = document.createElement('canvas'); x.className = 'kop'; document.querySelectorAll('.kop').forEach(e => e.remove()); x.width = c.width; x.height = c.height; x.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; g(.001); x.getContext('2d').drawImage(c, 0, 0); c.after(x); const d = x.getContext('2d').getImageData(x.width * .4 | 0, x.height * .3 | 0, 8, 8).data; return { platno: c.width + '×' + c.height, barva: [d[0], d[1], d[2]], box: ['.pl-side', '.pl-body', '.pl-foot', '.pl-gain.tw', '.pl-body .t-g'].map(q => { const e = document.querySelector(q); if (!e) return q + ' –'; const r = e.getBoundingClientRect(); return q + ' ' + [r.left, r.top, r.width, r.height].map(Math.round).join() + (e.scrollHeight > e.clientHeight + 2 ? ' roluje ' + e.scrollHeight : ''); }), okno: innerWidth + '×' + innerHeight, err: __err }; }); console.log(n, t, JSON.stringify(r)); await shot('wkp-' + n + '-' + t); };
    await go('zacatek', async () => { localStorage.removeItem('vyhen.tazeni'); vyhen.screens.open('planeta'); });
    await go('prehled', async () => { const T = await import('./js/camp/store.js'), C = await import('./js/camp/camp.js'); const c = C.found(4242, 3, 0, 1, 0); c.miles.push('vysadek'); T.keepCamp(c); vyhen.screens.open('planeta'); });
    await go('uzemi', async () => { document.querySelectorAll('.pl-it')[2].click(); });
  }
};
