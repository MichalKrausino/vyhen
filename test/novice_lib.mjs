// Two scripted people shared by novice.mjs and trace.mjs: a beginner, and somebody who knows the game.
import { DEFS, KEY, TPS } from '../dist/js/sim/defs.js';
import { COSTS, RACES, nextRow } from '../dist/js/sim/tree.js';
export const C = { Move: 1, AMove: 2, Attack: 4, Build: 7, Produce: 8, Morph: 10, Card: 15, Path: 17, Dev: 18 };
const FIGHT = d => !d.b && !d.wild && d.weapons.length && !d.weapons[0].kami && !d.weapons[0].emp;

/** What both of them need to know about their base. */
function look(w, p, st) {
  const T = w.tick / TPS, own = w.ents.filter(e => e.owner === p.id), b = own.filter(e => e.def.b), R = RACES[p.race];
  const plan = k => own.filter(e => e.orders.some(o => o.t === 6 && o.k === KEY[k].id)).length, num = (...ks) => b.filter(e => ks.includes(e.def.key)).length + ks.reduce((s, k) => s + plan(k), 0);
  const idle = own.find(e => e.def.bp && !e.orders.length && !e.auto) ?? own.find(e => e.def.bp && !e.orders.length), foe = w.players.find(q => q.team !== p.team && q.kind !== 'horde' && q.alive), hq = b.find(e => e.def.hq);
  const mines = b.filter(e => e.def.site === 1).length + plan(R.mine), works = b.filter(e => e.build >= 1 && !e.def.hq && e.def.builds.length), pick = a => a[Math.floor(st.r() * a.length)];
  const go = (k, cx, cy, r0, r1) => { if (!idle || !w.allowed(p, KEY[k]) || p.metal < KEY[k].cost * .5) return false; for (let i = 0; i < 80; i++) { const a = st.r() * 6.283, r = r0 + st.r() * (r1 - r0), x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r); if (!w.canPlace(KEY[k], x, y, p.id)) { w.apply(p.id, [C.Build, 0, KEY[k].id, x, y, idle.id]); return true; } } return false; };
  const ore = far => { if (!idle || p.metal < KEY[R.mine].cost * .5) return false; let q = null, bd = far; for (let i = 0; i < w.map.ores.length; i++) { const o = w.map.ores[i], d = Math.hypot(o.x - p.sx, o.y - p.sy); if (!w.oreUse[i] && d < bd && !own.some(e => e.orders.some(r => r.t === 6 && r.x === o.x - 1 && r.y === o.y - 1))) { bd = d; q = o; } } if (q) w.apply(p.id, [C.Build, 0, KEY[R.mine].id, q.x - 1, q.y - 1, idle.id]); return !!q; };
  /** Any machine this works may make now; the newest kinds a bit more often. */
  const make = (f, n) => { const a = f.def.builds.map(k => KEY[k]).filter(d => w.allowed(p, d) && FIGHT(d) && d.weapons[0].tgt !== 2), aa = f.def.builds.map(k => KEY[k]).filter(d => w.allowed(p, d) && FIGHT(d) && d.weapons[0].tgt === 2); if (!a.length) return false; const l = aa.length && st.r() < .15 ? aa : a, d = l[Math.min(l.length - 1, Math.floor(Math.pow(st.r(), .7) * l.length))]; w.apply(p.id, [C.Produce, d.id, d.pop > 4 ? 1 : n, f.id]); return true; };
  const develop = part => { if (p.draw.length) { w.apply(p.id, [C.Path, pick(p.draw)]); return true; } if (p.devW >= 0) return false; const a = nextRow(p, 0), c = nextRow(p, 1), t = c > 0 && (a < 0 || c === 1) ? 1 : 0, row = t ? c : a; if (row < 0 || p.metal < COSTS[t][row].cost * part) return false; w.apply(p.id, [C.Dev, t, st.r() < .5 ? 1 : 0]); return true; };
  return { T, own, b, num, plan, idle, foe, hq, mines, works, pick, go, ore, make, develop, R, army: own.filter(e => FIGHT(e.def) && e.exit <= 0) };
}

/** One decision at a time, every few seconds, the way a newcomer plays: mines, power, one workshop, a direction, tanks, a few towers, then attack with everything. */
export function novice(w, p, st, mode) {
  const L = look(w, p, st), { T, num, go } = L, surv = mode === 'preziti';
  if (!surv && !L.foe) return;
  if (p.pick > 0 && p.offer.length) { w.apply(p.id, [C.Card, p.offer[0]]); return; }
  if (L.mines < Math.min(14, 2 + T / 75) && L.ore(34)) return;
  if (p.sup < p.dem + 8 && L.plan(L.R.plant) < 1 && T > 40 && go(L.R.plant, p.sx, p.sy, 5, 12)) return;
  if (num(L.R.factory, 'strojirna', 'zbrojovka') < (T < 420 ? 1 : T < 800 ? 2 : 3) && go(L.R.factory, p.sx, p.sy, 6, 13)) return;
  if (L.develop(.7)) return;
  if (w.allowed(p, KEY.letiste) && num('letiste', 'letecka') < 1 && T > 240 && go('letiste', p.sx, p.sy, 6, 14)) return;
  const f = L.works.filter(e => e.q.length < 3);
  if (f.length && p.metal > 90 && L.make(L.pick(f), 5)) return;
  if (T > 200 && num('delo', 'kulomet', 'flak', 'dvojdelo', 'rotak', 'plamen', 'prurazna', 'raketova') < (surv ? T / 55 : T / 150)) { const a = surv ? st.r() * 6.283 : Math.atan2(L.foe.sy - p.sy, L.foe.sx - p.sx); if (go(L.pick(['delo', 'kulomet', 'delo', 'flak']), p.sx + Math.cos(a) * 11, p.sy + Math.sin(a) * 11, 0, 6)) return; }
  if (!surv && T > st.next && L.army.length > 14 + st.n * 10) { st.next = T + 170; st.n++; storm(w, p, L, L.army); }
}
/** Somebody with a few battles behind him: more builders and works, attacks with most of the army and leaves the rest at home. */
export function learned(w, p, st, mode) { for (let k = 0; k < 2; k++) act(w, p, st, mode); }
function act(w, p, st, mode) {
  const L = look(w, p, st), { T, num, go } = L, surv = mode === 'preziti', men = L.own.filter(e => e.def.bp > 0);
  if (!surv && !L.foe) return;
  if (p.pick > 0 && p.offer.length) { w.apply(p.id, [C.Card, p.offer[0]]); return; }
  if (L.hq && men.length + L.hq.q.length < Math.min(7, 3 + T / 60) && p.metal > 60) { w.apply(p.id, [C.Produce, KEY[L.R.worker].id, 1, L.hq.id]); return; }
  if (L.mines < Math.min(20, 3 + T / 32) && L.ore(46)) return;
  if (p.sup < p.dem + 16 && L.plan(L.R.plant) < 2 && T > 40 && go(L.R.plant, p.sx, p.sy, 5, 13)) return;
  if (num(L.R.factory, 'strojirna', 'zbrojovka') < (T < 160 ? 1 : T < 360 ? 2 : T < 620 ? 3 : 5) && go(L.R.factory, p.sx, p.sy, 6, 14)) return;
  if (L.develop(.35)) return;
  if (w.allowed(p, KEY.kancelar) && num('kancelar') < 1 && go('kancelar', p.sx, p.sy, 6, 14)) return;
  if (w.allowed(p, KEY.letiste) && num('letiste', 'letecka') < (T < 500 ? 1 : 2) && go('letiste', p.sx, p.sy, 6, 14)) return;
  if (w.allowed(p, KEY.kolosarna) && num('kolosarna') < 1 && go('kolosarna', p.sx, p.sy, 8, 18)) return;
  if (T > 170 && num('delo', 'kulomet', 'flak', 'dvojdelo', 'rotak', 'plamen', 'prurazna', 'raketova') < (surv ? T / 40 : T / 110)) { const a = surv ? st.r() * 6.283 : Math.atan2(L.foe.sy - p.sy, L.foe.sx - p.sx); if (go(L.pick(['delo', 'kulomet', 'delo', 'flak']), p.sx + Math.cos(a) * 11, p.sy + Math.sin(a) * 11, 0, 6)) return; }
  const f = L.works.filter(e => e.q.length < 4);
  if (f.length && p.metal > 90 && L.make(L.pick(f), 5)) return;
  if (!surv && T > (st.next2 ?? 480) && L.army.length > 40 + st.n * 14) { st.next2 = T + 150; st.n++; storm(w, p, L, L.army.filter((e, i) => i % 4)); }
}
function storm(w, p, L, a) { const t = w.ents.find(e => e.owner === L.foe?.id && e.def.hq) ?? w.ents.find(e => e.owner === L.foe?.id && e.def.b); if (t) w.apply(p.id, [C.AMove, 0, Math.round(t.x * 8), Math.round((t.y + 4) * 8), ...a.map(e => e.id)]); }
void DEFS;
