// Contact sheet of all machines (or buildings with B=1), big enough to judge the models. OUT=name COLOR=0 KEYS=a,b
import fs from 'node:fs';
export default async ({ open }) => {
  const p = await open('mac'), d = await p.evaluate(async ([B, col, keys, N]) => {
    const { DEFS } = await import('./js/sim/defs.js'), { Camera } = await import('./js/render/camera.js'); const c = new Camera(), L = DEFS.filter(d => keys ? keys.includes(d.key) : !!d.b === B), W = Math.min(6, L.length), cv = document.createElement('canvas'); cv.width = W * N; cv.height = Math.ceil(L.length / W) * (N * .86 | 0); const g = cv.getContext('2d'); g.fillStyle = '#39413c'; g.fillRect(0, 0, cv.width, cv.height); const t = document.createElement('canvas'); t.width = t.height = N; const tg = t.getContext('2d');
    L.forEach((d, i) => { const long = d.weapons.length ? Math.max(...d.weapons.map(w => Math.abs(w.m[0]) + (w.turn ? w.len : 0))) : 0, wide = d.b ? d.w * .62 : Math.max(d.r * 1.12, long * .74, d.plane ? d.r * 1.25 : 0), high = d.tall * (d.b ? .62 : .6), R = Math.sqrt(wide * wide + high * high * .6);
      c.w = c.h = N * 2; c.fov = .42; c.pitchFix = d.b ? .62 : .62; c.yaw = d.b ? -.62 : 0; c.x = 0; c.z = 0; c.y = d.alt > 0 ? 0 : d.tall * .4; c.dist = R * 1.12 / Math.tan(c.fov / 2); c.update(0); vyhen.sc.still(d.key, col, 0, 0, 0, d.b ? Math.PI / 2 : .72, 0, .4); tg.clearRect(0, 0, N, N); vyhen.r.portrait(c, N, tg, 0, 0);
      const x = i % W * N, y = Math.floor(i / W) * (N * .86 | 0); g.drawImage(t, x, y - N * .07); g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(d.name, x + 8, y + 18); });
    return cv.toDataURL('image/jpeg', .9); }, [!!process.env.B, +(process.env.COLOR ?? 0), process.env.KEYS?.split(',') ?? null, +(process.env.N ?? 240)]);
  fs.writeFileSync('shots/' + (process.env.OUT ?? 'sheet') + '.jpg', Buffer.from(d.split(',')[1], 'base64')); console.log('ok');
};
