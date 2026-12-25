import fs from 'node:fs';
export default async ({ open }) => {
  const p = await open('mac');
  const r = await p.evaluate(async () => {
    const { Music } = await import('./js/audio/music.js'), { RECIPES, RATE } = await import('./js/audio/synth.js');
    const make = async (mode, heat, bars, from = 0) => {
      const S16 = 60 / 92 / 4, sec = bars * 16 * S16 + 1.5, c = new OfflineAudioContext(1, Math.ceil(sec * 32000), 32000), B = {};
      for (const k of ['kopak', 'tom', 'rana', 'sykot', 'kovadlina']) B[k] = Array.from({ length: RECIPES[k].n }, (_, v) => { const a = RECIPES[k].make(v), b = c.createBuffer(1, a.length, RATE); b.getChannelData(0).set(a); return b; });
      const m = new Music(c, c.destination, (k, v = 0) => B[k]?.[v] ?? B[k]?.[0]); m.mode = mode; m.heat = heat; m.lvl = heat; for (let i = 0; i < bars * 16; i++) m.play(from + i, .1 + i * S16);
      const o = (await c.startRendering()).getChannelData(0); let pk = 0; const rms = []; for (let s = 0; s + 32000 <= o.length; s += 32000) { let e = 0; for (let i = s; i < s + 32000; i++) { e += o[i] * o[i]; pk = Math.max(pk, Math.abs(o[i])); } rms.push(+Math.sqrt(e / 32000).toFixed(3)); }
      const q = new Int16Array(o.length); for (let i = 0; i < q.length; i++) q[i] = Math.max(-1, Math.min(1, o[i])) * 32767; let b = ''; const u = new Uint8Array(q.buffer); for (let i = 0; i < u.length; i += 8192) b += String.fromCharCode(...u.subarray(i, i + 8192)); return { mode, heat, pk: +pk.toFixed(2), rms, d: btoa(b) };
    };
    return [await make('titul', 0, 8), await make('hra', .16, 8), await make('hra', .5, 8), await make('hra', 1, 8)];
  });
  r.forEach((q, i) => { console.log(q.mode, q.heat, 'peak', q.pk, 'rms', q.rms.slice(0, 20).join(' ')); fs.writeFileSync('shots/hudba' + i + '.raw', Buffer.from(q.d, 'base64')); });
};
