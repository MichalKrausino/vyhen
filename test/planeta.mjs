// The planet of the conquest from four sides. SEED=1 RACE=0 OUT=planeta W=900 H=760
import fs from 'node:fs';
export default async ({ open }) => {
  const E = process.env, p = await open('mac'), d = await p.evaluate(async ([seed, race, W, H, views]) => {
    const { Globe } = await import('./js/render/planet.js'), T = await import('./js/camp/camp.js'), { COLORS } = await import('./js/render/looks.js');
    const c = T.found(seed, race, 0, 2), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = new Globe(cv, c.lands.map(l => l.biome), 512);
    g.set(c.lands.map(l => ({ hex: l.own < 0 ? -1 : COLORS[c.who[l.own].color].hex, race: l.own < 0 ? 0 : c.who[l.own].race, capital: l.cap >= 0, can: T.why(c, l) === 0, threat: false })));
    const out = document.createElement('canvas'); out.width = W * 2; out.height = H * Math.ceil(views / 2); const q = out.getContext('2d');
    const caps = c.lands.filter(l => l.cap >= 0).sort((a, b) => a.cap - b.cap);
    for (let i = 0; i < views; i++) { g.face(caps[i % 4].id, true); g.sel = i === 0 ? T.open(c)[0].id : -1; g.time = 5 + i * 9; for (let k = 0; k < 6; k++) g.draw(k ? .1 : 0); q.drawImage(cv, (i % 2) * W, Math.floor(i / 2) * H); }
    const err = g.gl.getError(); return [out.toDataURL('image/jpeg', .9), err];
  }, [+(E.SEED ?? 1), +(E.RACE ?? 0), +(E.W ?? 900), +(E.H ?? 760), +(E.VIEWS ?? 4)]);
  fs.writeFileSync('shots/' + (E.OUT ?? 'planeta') + '.jpg', Buffer.from(d[0].split(',')[1], 'base64')); console.log('ok gl', d[1], p.errs.slice(0, 6));
};
