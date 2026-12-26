// Turntable of a few models: every row one machine, every column another side. KEYS=a,b N=360 OUT= COLOR= WIDE=1.3 P=0.62
import fs from 'node:fs';
export default async ({ open }) => {
  const p = await open('mac'), d = await p.evaluate(async ([col, keys, N, wide, pitch]) => {
    const { KEY } = await import('./js/sim/defs.js'), { Camera } = await import('./js/render/camera.js');
    const c = new Camera(), Y = [0.72, 2.3, 3.87, 5.44], cv = document.createElement('canvas'), t = document.createElement('canvas');
    cv.width = Y.length * N; cv.height = keys.length * N; t.width = t.height = N;
    const g = cv.getContext('2d'), tg = t.getContext('2d'); g.fillStyle = '#4a4640'; g.fillRect(0, 0, cv.width, cv.height);
    keys.forEach((k, j) => Y.forEach((y, i) => {
      const d = KEY[k] ?? { r: 1.6, tall: 2.4, alt: 0 }, R = Math.max(d.r * 1.25, d.tall * 0.62) * wide;
      c.w = c.h = N * 2; c.fov = 0.42; c.pitchFix = pitch; c.yaw = 0; c.x = c.z = 0; c.y = d.alt > 0 ? 0 : d.tall * 0.45; c.dist = R * 1.12 / Math.tan(c.fov / 2); c.update(0);
      vyhen.sc.still(k, col, 0, 0, 0, y, 0, 0.4); tg.clearRect(0, 0, N, N); vyhen.r.portrait(c, N, tg, 0, 0); g.drawImage(t, i * N, j * N);
    }));
    return cv.toDataURL('image/jpeg', 0.9);
  }, [+(process.env.COLOR ?? 0), process.env.KEYS.split(','), +(process.env.N ?? 360), +(process.env.WIDE ?? 1.3), +(process.env.P ?? 0.62)]);
  fs.writeFileSync('shots/' + (process.env.OUT ?? 'postavy') + '.jpg', Buffer.from(d.split(',')[1], 'base64')); console.log('ok');
};
