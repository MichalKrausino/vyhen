// What only the Rust can do: raise the fallen, let rust eat on, grind wrecks, set souls free, tear machines out of a line.
import { cos, dist, sin } from '../core/math.js';
import { area } from './combat.js';
import { DEFS, Dmg, KEY, Nav, TPS } from './defs.js';
import type { Zone } from './doctrine.js';
import { EK, Ent, OT, World, Wreck, order } from './world.js';

/** Rust lasts at most this many ticks. */
const MOST = 16 * TPS;
/** Share of its strength a machine gets back, and seconds until it falls apart again. Share of the metal in a wreck that jaws get out of it. */
export const WAKE = 0.36, STAY = 36, SCRAP = 0.5, DOOM_R = 9, DOOM_T = Math.round(3.4 * TPS);

const isAir = (e: Ent): boolean => e.def.nav === Nav.Air && !e.def.b;
/** What was never made of iron is worse for grinding and gets up weaker. */
const FLESH = 0.75;
/** Can this wreck get up? Not buildings, giants and creatures without a will, nor what is half eaten, nor what will rise by itself. */
export const able = (q: Wreck): boolean => { const d = DEFS[q.def]; return !d.b && !d.giant && !d.wild && !q.up && q.metal > q.max * 0.35; };

/** A hit that leaves rust. Light keeps it out, whoever is made of rust minds it less, and so does horn. */
export function stain(t: Ent, sec: number, owner: number): void {
  if (t.dead || t.gd > 0 || t.ebb > 0) return;
  t.rust = Math.min(MOST, t.rust + Math.round(sec * TPS * (t.def.race === 3 ? 0.5 : t.def.race === 1 ? 0.55 : 1)));
  t.rusty = owner;
}

/** The wreck stands up in the colours of somebody else. `stay` seconds until it falls apart, 0 for good. */
export function rise(w: World, q: Wreck, owner: number, share: number, stay: number, lead: Ent | null): Ent | null {
  const d = DEFS[q.def], p = w.players[owner];
  let x = q.x, y = q.y;
  if (d.nav !== Nav.Air && !w.nav.free(x, y, d.nav, p.team)) {
    const s = w.nav.nearest(x, y, d.nav, p.team, 4);
    if (!s) return null;
    x = s.x; y = s.y;
  }
  const e = w.make(d, owner, x, y, q.dir);
  e.hp = e.hpm * Math.min(1, share * (d.race === 1 ? FLESH : 1));
  e.gd = e.sh = 0;
  if (stay) e.ebb = e.hp / (stay * TPS);
  e.exit = 14;
  e.pt = 0;
  e.z = e.pz = w.baseZ(e);
  const o = lead?.orders.find(v => v.t === OT.AMove || v.t === OT.Patrol);
  if (o && d.weapons.length) e.orders.push({ ...o, x: o.gx + cos(e.id * 2.4) * 2.5, y: o.gy + sin(e.id * 2.4) * 2.5, v: 0 });
  q.metal = 0;
  w.emit(EK.Rise, x, y, w.nav.height(x, y), d.id, stay ? 1 : 0, e.id, owner);
  return e;
}

/** Is it worth raising anybody now? On the way to an attack always, otherwise only when an enemy is near. */
function called(w: World, e: Ent, r: number): boolean {
  if (!e.def.b && e.orders.some(o => o.t === OT.AMove || o.t === OT.Patrol)) return true;
  const bit = 1 << e.team;
  for (const o of w.around(e.x, e.y, r + 6)) if (o.team !== e.team && !o.dead && o.seen & bit && !o.def.wall) return true;
  return false;
}

/** The dearest wrecks in reach, `n` of them. */
function choose(w: World, e: Ent, r: number, n: number): Wreck[] {
  const a: { q: Wreck; v: number }[] = [];
  for (const q of w.wrecks) {
    const g = dist(q.x, q.y, e.x, e.y);
    if (g > r || (q.hold ?? 0) >= w.tick || !able(q)) continue;
    a.push({ q, v: Math.min(DEFS[q.def].cost, 800) / (1 + g * 0.12) });
  }
  a.sort((x, y) => y.v - x.v || x.q.id - y.q.id);
  return a.slice(0, n).map(v => v.q);
}

/** Hearses, belfries and the junkyard. Runs four times a second. */
export function raisers(w: World): void {
  for (const e of w.ents) {
    const R = e.def.raise;
    if (!R || e.dead || e.build < 1 || e.emp > 0 || e.exit > 0 || e.fold > 0 || e.ebb > 0) continue;
    const p = w.players[e.owner];
    if ((w.tick + e.id * 5) % 20 === 0) e.phase = called(w, e, R.r) ? 1 : 0;
    if (R.n > 1) {
      // A bell: all at once.
      e.bt = Math.min(R.every * TPS, e.bt + 5 * p.m.bell);
      if (e.phase !== 1 || e.bt < R.every * TPS) continue;
      const l = choose(w, e, R.r, R.n);
      if (!l.length) continue;
      e.bt = 0;
      for (const q of l) rise(w, q, e.owner, WAKE * p.m.wake, STAY * p.m.stay, e);
      w.emit(EK.Toll, e.x, e.y, e.z + e.def.tall * 0.7, R.r, l.length, e.id, e.owner);
      continue;
    }
    if (e.phase !== 1) { e.auto = 0; continue; }
    let q = e.auto ? w.wrecks.find(v => v.id === e.auto) : undefined;
    if (!q || !able(q) || dist(q.x, q.y, e.x, e.y) > R.r + 1.2) {
      q = choose(w, e, R.r, 1)[0];
      e.auto = q ? q.id : 0;
      e.bt = 0;
    }
    if (!q) continue;
    q.hold = w.tick + 9;
    e.bt += 5 * p.m.bell;
    if (w.tick % 10 === 0) w.emit(EK.Weld, e.x, e.y, e.z + e.def.tall * 0.8, 3, 0, e.id, e.owner, q.x, q.y, q.z + 0.3);
    // The bigger it was, the longer it takes.
    if (e.bt >= R.every * TPS * (0.5 + DEFS[q.def].cost / 210)) { rise(w, q, e.owner, WAKE * p.m.wake, STAY * p.m.stay, e); e.auto = 0; e.bt = 0; }
  }
}

/** Raised machines fall apart, rust eats on, and some wrecks get up by themselves. */
export function wither(w: World): void {
  for (const e of w.ents) {
    if (e.dead) continue;
    if (e.ebb > 0) {
      e.hp -= e.ebb * 5;
      if (e.hp <= 0) { w.emit(EK.Crumble, e.x, e.y, e.z, e.def.id, e.mom < 0 ? 1 : 0, e.id, e.owner); w.gone(e); continue; }
    }
    if (e.rust > 0) {
      e.rust = Math.max(0, e.rust - 5);
      if (e.gd > 0 || e.build < 1) continue;
      e.hp -= e.hpm * (e.def.b ? 0.0045 : e.def.giant ? 0.0035 : 0.011) * w.players[e.rusty].m.rot * (5 / TPS);
      if (e.hp <= 0) w.kill(e, null, e.rusty);
    }
  }
  for (const q of w.wrecks) if (q.up && w.tick >= q.up && q.metal > 0) {
    const e = rise(w, q, q.owner, q.share ?? 0.5, 0, null);
    if (e) e.back = 1; else q.up = 0;
  }
}

/** Buildings and jaws that turn every wreck around them into metal. */
export function grinders(w: World): void {
  if (!w.wrecks.length) return;
  for (const e of w.ents) {
    const g = e.def.grind;
    if (!g || e.dead || e.build < 1 || e.emp > 0 || e.fold > 0 || (e.def.raise && e.phase === 1)) continue;
    let a: Wreck | null = null, b: Wreck | null = null, da = g.r, db = g.r;
    for (const q of w.wrecks) {
      if (q.metal <= 0 || (q.hold ?? 0) >= w.tick || (q.up && q.owner === e.owner)) continue;
      const d = dist(q.x, q.y, e.x, e.y);
      if (d < da) { b = a; db = da; a = q; da = d; } else if (d < db) { b = q; db = d; }
    }
    const p = w.players[e.owner];
    for (const q of [a, b]) {
      if (!q) continue;
      const take = Math.min(q.metal, (g.rate * 5) / TPS), v = take * SCRAP * p.m.glut * (DEFS[q.def].race === 1 ? FLESH : 1);
      q.metal -= take;
      p.metal += v; p.st.metal += v;
      if ((w.tick + q.id * 5) % 10 === 0) w.emit(EK.Eat, q.x, q.y, q.z, g.rate, 1, e.id, e.owner, e.x, e.y, e.z);
    }
  }
}

/** It grows by what it eats. */
export function fatten(e: Ent, take: number): void {
  const B = e.def.bulge!;
  if (e.fat >= 1) return;
  const was = 1 + e.fat * B.hp;
  e.fat = Math.min(1, e.fat + take / B.per);
  const m = (e.hpm * (1 + e.fat * B.hp)) / was;
  e.hp += m - e.hpm;
  e.hpm = m;
}

/** Somebody fell in the light of a lantern: his soul flies on. */
export function souls(w: World, t: Ent): void {
  for (const e of w.around(t.x, t.y, 13)) {
    const s = e.def.soul;
    if (!s || e.dead || e.emp > 0 || e.exit > 0 || dist(e.x, e.y, t.x, t.y) > s.r) continue;
    let n = 0;
    for (const o of w.ents) if (o.mom === e.id && !o.dead) n++;
    if (n >= s.max) continue;
    const u = w.make(KEY[s.key], e.owner, t.x, t.y, t.dir), o = order(OT.Guard, e.x, e.y);
    u.mom = e.id;
    u.ebb = u.hp / (28 * TPS * w.players[e.owner].m.stay);
    u.z = u.pz = t.z + 0.5;
    o.id = e.id;
    u.orders.push(o);
    w.emit(EK.Soul, t.x, t.y, t.z, u.def.id, 0, u.id, e.owner);
    return;
  }
}

/** The chain goes tight and tears the target out of its line. */
export function hook(w: World, t: Ent, src: Ent, by: number): void {
  if (t.dead || t.def.b || t.def.giant || isAir(t) || t.exit > 0) return;
  const dx = src.x - t.x, dy = src.y - t.y, g = Math.sqrt(dx * dx + dy * dy), far = Math.min(by, g - src.def.r - t.def.r - 0.4);
  for (let k = far; k > 0.4; k -= 0.5) {
    const x = t.x + (dx / g) * k, y = t.y + (dy / g) * k;
    if (!w.nav.free(x, y, t.def.nav, t.team)) continue;
    w.emit(EK.Hook, t.x, t.y, t.z + 0.4, k, 0, src.id, src.owner, x, y, t.z + 0.4);
    t.x = x; t.y = y;
    t.z = w.baseZ(t);
    t.wt = -99;
    t.cold = Math.max(t.cold, Math.round(1.3 * TPS));
    return;
  }
}

/** Shot down over the heads of those who did it. */
export function crash(w: World, t: Ent): void {
  const c = t.def.crash!;
  w.emit(EK.Boom, t.x, t.y, w.nav.height(t.x, t.y) + 0.4, c.r, 1);
  area(w, t.x, t.y, c.r, c.dmg * w.players[t.owner].m.dmgA, Dmg.HE, t.team, t.owner, null, false);
}

/** The ground opens and everybody who lies there gets up. */
export function doomsday(w: World, z: Zone): void {
  const p = w.players[z.owner], l = w.wrecks.filter(q => able(q) && dist(q.x, q.y, z.x, z.y) <= z.r + 0.5).sort((a, b) => DEFS[b.def].cost - DEFS[a.def].cost || a.id - b.id);
  let n = 0;
  for (const q of l) { if (n >= 18) break; if (rise(w, q, z.owner, 0.9 * p.m.wake, STAY * 1.7 * p.m.stay, null)) n++; }
  // Too few lie there: others dig themselves out.
  const d = KEY.kostlivec;
  for (let i = 0; n < 10 && i < 24; i++) {
    const a = i * 2.4, r = 1.2 + Math.sqrt(i) * 1.5, q = w.nav.nearest(z.x + cos(a) * r, z.y + sin(a) * r, d.nav, z.team, 3);
    if (!q) continue;
    const e = w.make(d, z.owner, q.x, q.y, a);
    e.hp = e.hpm * Math.min(1, 0.8 * p.m.wake);
    e.ebb = e.hp / (STAY * 1.7 * p.m.stay * TPS);
    e.exit = 14; e.pt = 0; e.back = 1;
    w.emit(EK.Rise, q.x, q.y, w.nav.height(q.x, q.y), d.id, 1, e.id, z.owner);
    n++;
  }
}
