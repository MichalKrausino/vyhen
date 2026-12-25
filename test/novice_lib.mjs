// The beginner shared by novice.mjs and trace.mjs.
import { KEY, TPS } from '../dist/js/sim/defs.js';
const C = { Move: 1, AMove: 2, Attack: 4, Build: 7, Produce: 8, Morph: 10 };
/** One decision at a time, every few seconds, the way a newcomer plays: mines, power, one workshop, tanks, a few towers, then attack with everything. */
export function novice(w, p, st, mode) {
  const T = w.tick / TPS, own = w.ents.filter(e => e.owner === p.id), b = own.filter(e => e.def.b), num = k => b.filter(e => e.def.key === k || (k === 'dul' && e.def.key.startsWith('dul'))).length + own.filter(e => e.orders.some(o => o.t === 6 && o.k === KEY[k].id)).length;
  const idle = own.find(e => e.def.bp && !e.orders.length && !e.auto) ?? own.find(e => e.def.bp && !e.orders.length), army = own.filter(e => !e.def.b && !e.def.bp && e.exit <= 0), foe = w.players.find(q => q.team !== p.team && q.kind !== 'horde');
  const go = (k, cx, cy, r0, r1) => { if (!idle || p.metal < KEY[k].cost * .5) return false; for (let i = 0; i < 80; i++) { const a = st.r() * 6.283, r = r0 + st.r() * (r1 - r0), x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r); if (!w.canPlace(KEY[k], x, y, p.id)) { w.apply(p.id, [C.Build, 0, KEY[k].id, x, y, idle.id]); return true; } } return false; };
  const wantM = Math.min(14, 2 + T / 75), wantF = T < 420 ? 1 : T < 800 ? 2 : 3, wantT = mode === 'preziti' ? T / 55 : T / 150;
  if (p.pick > 0 && p.offer.length) { w.apply(p.id, [15, p.offer[0]]); return; }
  const fac = b.filter(e => e.build >= 1 && ['dilna', 'strojirna', 'zbrojovka'].includes(e.def.key));
  if (num('dul') < wantM && idle && p.metal > 45) { let q = null, bd = 34; for (let i = 0; i < w.map.ores.length; i++) { const o = w.map.ores[i], d = Math.hypot(o.x - p.sx, o.y - p.sy); if (!w.oreUse[i] && d < bd && !own.some(e => e.orders.some(r => r.t === 6 && r.x === o.x - 1 && r.y === o.y - 1))) { bd = d; q = o; } } if (q) { w.apply(p.id, [C.Build, 0, KEY.dul.id, q.x - 1, q.y - 1, idle.id]); return; } }
  if (p.sup < p.dem + 8 && num('parni') < 14 && T > 40 && go('parni', p.sx, p.sy, 5, 12)) return;
  if (fac.length + num('dilna') - b.filter(e => e.build >= 1 && e.def.key === 'dilna').length < wantF && go('dilna', p.sx, p.sy, 6, 13)) return;
  const f = fac.find(e => e.q.length < 3 && e.morph < 0);
  if (f && p.metal > 90) { const k = f.def.key === 'dilna' ? ['kladivo', 'kladivo', 'kladivo', 'dikobraz', 'hmozdir', 'cvrcek'][Math.floor(st.r() * 6)] : ['kovadlina', 'kovadlina', 'kladivo', 'salamandr', 'kobra', 'ostnac'][Math.floor(st.r() * 6)]; w.apply(p.id, [C.Produce, KEY[k].id, 5, f.id]); return; }
  if (T > 200 && num('delo') + num('kulomet') + num('flak') < wantT) { const a = mode === 'preziti' ? st.r() * 6.283 : Math.atan2(foe.sy - p.sy, foe.sx - p.sx), k = ['delo', 'kulomet', 'delo', 'flak'][Math.floor(st.r() * 4)]; if (go(k, p.sx + Math.cos(a) * 11, p.sy + Math.sin(a) * 11, 0, 6)) return; }
  if (T > 540 && p.metal > 700) { const d = fac.find(e => e.def.key === 'dilna' && e.morph < 0); if (d && !d.q.length) { w.apply(p.id, [C.Morph, KEY.strojirna.id, d.id]); return; } }
  if (mode !== 'preziti' && T > st.next && army.length > 14 + st.n * 10) { st.next = T + 170; st.n++; const t = w.ents.find(e => e.owner === foe.id && e.def.key === 'velitelstvi') ?? w.ents.find(e => e.owner === foe.id && e.def.b); if (t) w.apply(p.id, [C.AMove, 0, Math.round(t.x * 8), Math.round((t.y + 4) * 8), ...army.map(e => e.id)]); }
}

/** Somebody with a few battles behind him: more builders and factories, second level at six minutes, attacks with most of the army and leaves the rest at home. */
export function learned(w, p, st, mode) {
  for (let k = 0; k < 2; k++) act(w, p, st, mode);
}
function act(w, p, st, mode) {
  const T = w.tick / TPS, own = w.ents.filter(e => e.owner === p.id), b = own.filter(e => e.def.b), plan = k => own.filter(e => e.orders.some(o => o.t === 6 && o.k === KEY[k].id)).length;
  const num = (...ks) => b.filter(e => ks.includes(e.def.key)).length + ks.reduce((s, k) => s + plan(k), 0), pick = a => a[Math.floor(st.r() * a.length)];
  const men = own.filter(e => e.def.bp > 0), idle = men.find(e => !e.orders.length), army = own.filter(e => !e.def.b && !e.def.bp && e.exit <= 0), foe = w.players.find(q => q.team !== p.team && q.kind !== 'horde'), hq = b.find(e => e.def.key === 'velitelstvi');
  const go = (k, cx, cy, r0, r1) => { if (!idle || p.metal < KEY[k].cost * .5 || !w.allowed(p, KEY[k])) return false; for (let i = 0; i < 80; i++) { const a = st.r() * 6.283, r = r0 + st.r() * (r1 - r0), x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r); if (!w.canPlace(KEY[k], x, y, p.id)) { w.apply(p.id, [C.Build, 0, KEY[k].id, x, y, idle.id]); return true; } } return false; };
  if (p.pick > 0 && p.offer.length) { w.apply(p.id, [15, p.offer[0]]); return; }
  if (hq && men.length + hq.q.length < Math.min(7, 3 + T / 45) && p.metal > 60) { w.apply(p.id, [C.Produce, KEY.mravenec.id, 1, hq.id]); return; }
  const fac = b.filter(e => e.build >= 1 && ['dilna', 'strojirna', 'zbrojovka', 'letiste', 'letecka'].includes(e.def.key)), gnd = num('dilna', 'strojirna', 'zbrojovka');
  if (num('dul', 'dul2', 'dul3') < Math.min(18, 3 + T / 32) && idle && p.metal > 45) { let q = null, bd = 44; for (let i = 0; i < w.map.ores.length; i++) { const o = w.map.ores[i], d = Math.hypot(o.x - p.sx, o.y - p.sy); if (!w.oreUse[i] && d < bd && !own.some(e => e.orders.some(r => r.t === 6 && r.x === o.x - 1 && r.y === o.y - 1))) { bd = d; q = o; } } if (q) { w.apply(p.id, [C.Build, 0, KEY.dul.id, q.x - 1, q.y - 1, idle.id]); return; } }
  if (p.sup < p.dem + 16 && plan('parni') < 2 && T > 40 && go('parni', p.sx, p.sy, 5, 13)) return;
  if (gnd < (T < 140 ? 1 : T < 300 ? 2 : T < 540 ? 3 : 5) && go('dilna', p.sx, p.sy, 6, 14)) return;
  if (T > 330) { const d = b.find(e => e.build >= 1 && e.def.key === 'dilna' && e.morph < 0); if (d && num('strojirna') < (T < 500 ? 1 : 3) && p.metal > 350) { w.apply(p.id, [C.Produce + 2, KEY.strojirna.id, d.id]); return; } }
  if (T > 400 && p.metal > 300) { const d = b.find(e => e.build >= 1 && e.def.key === 'dul' && e.morph < 0); if (d && p.has('strojirna') && st.r() < .5) { w.apply(p.id, [C.Morph, KEY.dul2.id, d.id]); return; } }
  if (T > 150 && num('delo', 'kulomet', 'flak') < (mode === 'preziti' ? T / 40 : T / 110)) { const a = mode === 'preziti' ? st.r() * 6.283 : Math.atan2(foe.sy - p.sy, foe.sx - p.sx); if (go(pick(['delo', 'kulomet', 'delo', 'flak']), p.sx + Math.cos(a) * 11, p.sy + Math.sin(a) * 11, 0, 6)) return; }
  const f = fac.filter(e => e.q.length < 4 && e.morph < 0);
  if (f.length && p.metal > 90) { const e = pick(f), k = pick(e.def.key === 'dilna' ? ['kladivo', 'kladivo', 'kladivo', 'dikobraz', 'hmozdir', 'cvrcek'] : ['kovadlina', 'kovadlina', 'salamandr', 'kobra', 'ostnac', 'perlik']); if (e.def.builds.includes(k) && w.allowed(p, KEY[k])) { w.apply(p.id, [C.Produce, KEY[k].id, 5, e.id]); return; } }
  if (mode !== 'preziti' && T > (st.next2 ?? 480) && army.length > 40 + st.n * 14) { st.next2 = T + 150; st.n++; const t = w.ents.find(e => e.owner === foe.id && e.def.key === 'velitelstvi') ?? w.ents.find(e => e.owner === foe.id && e.def.b); if (t) w.apply(p.id, [C.AMove, 0, Math.round(t.x * 8), Math.round((t.y + 4) * 8), ...army.filter((e, i) => i % 4).map(e => e.id)]); }
}
