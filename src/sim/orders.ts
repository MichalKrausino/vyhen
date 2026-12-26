// What every mobile unit wants to do this tick.
import { atan2, clamp, cos, dist, sin } from '../core/math.js';
import { DEFS, Dmg, KEY, Nav, Proj, Site, TPS, Tgt, WeaponDef } from './defs.js';
import { acquire, canHit, rangeOf, wet } from './combat.js';
import { RACES } from './tree.js';
import { casting } from './heroes.js';
import { EK, Ent, Note, OT, World } from './world.js';

const REACH = 1.7;
/** Target mask per unit type: what any of its weapons can hit. */
const MASK = DEFS.map(d => d.weapons.reduce((m, w) => m | w.tgt, 0));
/** Eyes of unarmed support units. */
const EYES: WeaponDef = {
  proj: Proj.Bullet, dmg: 1, type: Dmg.Bullet, range: 9, min: 0, reload: 1, burst: 1, gap: 0, speed: 1, splash: 0, tgt: Tgt.Both,
  turn: 1, arc: 3.2, m: [0, 0, 0], len: 0, sep: 0, up: 0, spread: 0, chain: 0, burn: 0, volt: false, still: false,
  cold: 0, emp: 0, ramp: 0, kami: false, sea: false, pull: 0, rust: 0, hook: 0, scrap: 0, skin: '',
};

const isAir = (e: Ent): boolean => e.def.nav === Nav.Air;
/** Buildings of some races only have to be planted, nobody works on them. */
const grows = (e: Ent): boolean => e.build < 1 && RACES[e.def.race].way !== 'stavi';

/** Jumps: who can do them, how far, and whether it is time again. The clock `bt` counts since the last one. */
const leap = (w: World, e: Ent): { r: number; cd: number } | null => e.def.blink ?? (w.players[e.owner].m.hop && e.def.race === 2 && !e.def.b && e.def.tier === 1 && e.def.pop > 1 ? HOP : null);
const HOP = { r: 4.5, cd: 9 };
const ready = (w: World, e: Ent, j: { cd: number }): boolean => e.bt >= j.cd * TPS * w.players[e.owner].m.pause;
/** Vanish and appear up to r away in this direction, wherever there is room. */
function jump(w: World, e: Ent, a: number, r: number): boolean {
  for (let k = r; k > 1.4; k -= 0.8) {
    const x = e.x + cos(a) * k, y = e.y + sin(a) * k;
    if (x < 2 || y < 2 || x > w.map.w - 2 || y > w.map.h - 2 || !w.nav.free(x, y, e.def.nav, e.team)) continue;
    const ox = e.x, oy = e.y, oz = e.z;
    e.x = e.px = e.lx = x; e.y = e.py = e.ly = y;
    e.z = e.pz = w.baseZ(e);
    e.bt = 0;
    e.wt = -99;
    e.stuck = 0;
    w.emit(EK.Blink, ox, oy, oz, e.def.id, 0, e.id, e.owner, x, y, e.z);
    return true;
  }
  return false;
}

export function think(w: World, e: Ent): void {
  e.mv = 0;
  e.face = 9;
  e.cap = 0;
  if (e.emp > 0) { e.eng = 0; return; }
  if (e.exit > 0 || e.fly > 0) return;
  const j = leap(w, e);
  if (j) {
    e.bt++;
    // The shield is gone and somebody keeps shooting: away from him.
    if (!e.hold && e.gd <= 0 && e.hp < e.hpm * 0.5 && w.tick - e.hit < 12 && ready(w, e, j)) {
      const f = w.byId[e.hitBy];
      if (f && jump(w, e, atan2(e.y - f.y, e.x - f.x), j.r)) return;
    }
  }
  const o = e.orders[0];
  if (!o) { idle(w, e); return; }
  switch (o.t) {
    case OT.Move: {
      e.eng = 0;
      if (travel(w, e, o.x, o.y, o.gx, o.gy, isAir(e) && e.def.plane ? 2.6 : 0.3, o.a)) next(e);
      break;
    }
    case OT.AMove: case OT.Patrol: {
      if (e.def.weapons.length) {
        const t = foe(w, e, sight(e));
        if (t) { fight(w, e, t); break; }
      } else if ((w.tick + e.id) % 6 < 6 && support(w, e)) break;
      e.eng = 0;
      e.cap = o.v;
      if (travel(w, e, o.x, o.y, o.gx, o.gy, isAir(e) && e.def.plane ? 2.6 : 0.4, o.a)) {
        const back = e.orders[0];
        next(e);
        if (o.t === OT.Patrol) e.orders.push(back);
      }
      break;
    }
    case OT.Attack: {
      const t = w.byId[o.id];
      if (!t || t.dead || t.team === e.team) { next(e); break; }
      if (t.seen & (1 << e.team)) { o.x = t.x; o.y = t.y; }
      else if (!t.def.b) {
        // Lost sight: go and look where it was.
        if (travel(w, e, o.x, o.y, o.x, o.y, 2.5, 2)) next(e);
        break;
      }
      e.eng = t.id;
      if (!usable(w, e, t)) { next(e); break; }
      fight(w, e, t);
      break;
    }
    case OT.Guard: {
      const t = w.byId[o.id];
      if (!t || t.dead) { next(e); break; }
      e.hx = t.x; e.hy = t.y;
      const fly = e.def.wild;
      if (e.def.weapons.length && dist(e.x, e.y, t.x, t.y) < (fly ? 13 : 9 + (t.def.giant ? 3 : 0))) {
        const f = foe(w, e, sight(e));
        if (f) { fight(w, e, f); break; }
      }
      const g = w.edge(t, e.x, e.y);
      if (fly) {
        // Drones circle around whoever sent them out.
        const a = e.id * 2.4 + w.tick * (e.id % 2 ? 0.035 : -0.03), R = t.def.r + 0.8 + (e.id % 3) * 0.6;
        e.mx = t.x + cos(a) * R; e.my = t.y + sin(a) * R; e.mv = 1;
        break;
      }
      if (g > 2.2) travel(w, e, t.x, t.y, Math.floor(t.x / 3) * 3 + 1.5, Math.floor(t.y / 3) * 3 + 1.5, 1.5, 3);
      if (e.def.bp && t.hp < t.hpm - 1 && g < REACH + 1) work(w, e, t);
      break;
    }
    case OT.Cast:
      // The order may already have turned into a jump.
      if (casting(w, e, o.k, o.x, o.y)) { if (e.orders[0] === o) next(e); }
      else if (travel(w, e, o.x, o.y, o.gx, o.gy, 0.6, 1)) next(e);
      break;
    case OT.Build: construct(w, e, o.k, o.x, o.y); break;
    case OT.Repair: {
      const t = w.byId[o.id];
      if (!t || t.dead || (t.build >= 1 && t.hp >= t.hpm - 0.5) || grows(t)) { next(e); break; }
      work(w, e, t);
      break;
    }
    case OT.Reclaim: {
      let best = null, bd = 5.5 * 5.5;
      for (const q of w.wrecks) {
        const a = (q.x - o.x) * (q.x - o.x) + (q.y - o.y) * (q.y - o.y);
        if (a > 26 || q.metal <= 0) continue;
        const d = (q.x - e.x) * (q.x - e.x) + (q.y - e.y) * (q.y - e.y);
        if (!best || d < bd) { best = q; bd = d; }
      }
      if (!best) { next(e); break; }
      salvage(w, e, best.id);
      break;
    }
  }
}

function next(e: Ent): void {
  e.orders.shift();
  e.eng = 0;
  e.stuck = 0;
  e.wt = -99;
  e.hx = e.x;
  e.hy = e.y;
}

const sight = (e: Ent): number => {
  const r = e.def.weapons[0].range;
  if (e.def.weapons[0].kami) return e.def.vision;
  return e.def.plane ? 13 : Math.max(r + 1.5, Math.min(e.def.vision, r + 4));
};

/** Current or newly spotted enemy. */
function foe(w: World, e: Ent, range: number): Ent | null {
  let t = e.eng ? w.byId[e.eng] : undefined;
  if (t && (t.dead || t.team === e.team || !(t.seen & (1 << e.team)) || w.edge(t, e.x, e.y) > range + 3.5 || !(MASK[e.def.id] & (isAir(t) && !t.def.b ? 2 : 1)))) t = undefined;
  if (t && e.stuck > 45) { t = undefined; e.stuck = 0; }
  // Look around regularly: something better may have come closer.
  if ((w.tick + e.id) % (t ? 24 : 8) === 0) {
    const q = acquire(w, e, e.def.weapons[0], range, MASK[e.def.id], t ? t.id : 0);
    if (q) t = q;
  }
  e.eng = t ? t.id : 0;
  return t ?? null;
}

/** Unarmed machines stay behind while friends fight. */
function support(w: World, e: Ent): boolean {
  if ((w.tick + e.id) % 8 === 0) e.pt = acquire(w, e, EYES, e.def.bp ? 9 : 7.5, 3, 0) ? 1 : 0;
  return e.pt === 1;
}

function usable(w: World, e: Ent, t: Ent): WeaponDef | null {
  const m = isAir(t) && !t.def.b ? 2 : 1;
  for (const d of e.def.weapons) if (d.tgt & m && (!d.sea || wet(w, t))) return d;
  return null;
}

function fight(w: World, e: Ent, t: Ent): void {
  const d = usable(w, e, t);
  if (!d) { e.eng = 0; return; }
  const g = w.edge(t, e.x, e.y);
  if (e.def.plane) { sortie(w, e, t, d, g); return; }
  const r = rangeOf(w, e, d, t);
  if (g <= r * 0.95 && g >= d.min) {
    e.face = atan2(t.y - e.y, t.x - e.x);
    e.stuck = 0;
    return;
  }
  if (e.hold) return;
  const j = g > r ? leap(w, e) : null;
  if (j && g < j.r + r && (e.gd > e.gdm * 0.4 || e.gdm === 0) && ready(w, e, j) && jump(w, e, atan2(t.y - e.y, t.x - e.x), Math.min(j.r, g - r * 0.5))) return;
  if (g < d.min) {
    const a = atan2(e.y - t.y, e.x - t.x), x = e.x + cos(a) * 3, y = e.y + sin(a) * 3;
    if (isAir(e) || w.nav.free(x, y, e.def.nav, e.team)) { e.mx = x; e.my = y; e.mv = 1; }
    return;
  }
  approach(w, e, t);
}

/** Attack runs of fixed-wing aircraft. */
function sortie(w: World, e: Ent, t: Ent, d: WeaponDef, g: number): void {
  e.mv = 1;
  if (e.phase === 0) {
    const lead = Math.min(1.2, g / Math.max(1, e.spd)) * 0.7;
    e.mx = t.x + t.vx * lead;
    e.my = t.y + t.vy * lead;
    if (g < (d.proj === Proj.Bomb ? 0.7 : 1.7)) {
      e.phase = 1;
      e.pt = w.tick + (d.proj === Proj.Bomb ? Math.max(30, Math.min(80, e.wp[0].rel * 0.55 + 26)) : 20);
    }
  } else {
    const a = e.dir + (d.proj === Proj.Bomb ? 0 : e.id % 2 ? 0.7 : -0.7);
    e.mx = clamp(e.x + cos(a) * 7, 3, w.map.w - 3);
    e.my = clamp(e.y + sin(a) * 7, 3, w.map.h - 3);
    if (w.tick >= e.pt) e.phase = 0;
  }
}

/** Closest point around a building where a unit of radius r can stand. */
function rim(e: Ent, x: number, y: number, bw: number, bh: number): [number, number] {
  const m = 0.55 + Math.min(e.def.r, 1) * 0.3;
  let px = clamp(e.x, x - m, x + bw + m), py = clamp(e.y, y - m, y + bh + m);
  if (px > x - m && px < x + bw + m && py > y - m && py < y + bh + m) {
    // Standing inside: leave through the nearest side.
    const l = px - x, r = x + bw - px, t = py - y, b = y + bh - py, k = Math.min(l, r, t, b);
    if (k === l) px = x - m; else if (k === r) px = x + bw + m; else if (k === t) py = y - m; else py = y + bh + m;
  }
  return [px, py];
}

/** Walk towards an entity, straight when possible. */
function approach(w: World, e: Ent, t: Ent): void {
  if (isAir(e)) { e.mx = t.x; e.my = t.y; e.mv = 1; return; }
  if (t.def.b) { toRect(w, e, t.bx, t.by, t.def.w, t.def.h); return; }
  if (w.tick - e.wt >= 6) {
    const { nav } = w, c = e.def.nav;
    e.wt = w.tick;
    if (dist(e.x, e.y, t.x, t.y) < 20 && nav.clear(e.x, e.y, t.x, t.y, c, e.size, e.team)) { e.wx = t.x; e.wy = t.y; }
    else {
      const f = nav.field(Math.floor(t.x / 3) * 3 + 1, Math.floor(t.y / 3) * 3 + 1, c, e.size, e.team, w.tick);
      if (!f) { e.wt = w.tick - 4; if (e.wx === 0) return; }
      else if (nav.trace(f, e.x, e.y)) { e.wx = nav.tx; e.wy = nav.ty; if (nav.block) e.eng = nav.block; }
      else { e.eng = 0; e.wx = 0; return; }
    }
  }
  if (e.wx === 0) return;
  e.mx = e.wx; e.my = e.wy; e.mv = 1;
}

function toRect(w: World, e: Ent, x: number, y: number, bw: number, bh: number): boolean {
  if (isAir(e)) { e.mx = x + bw / 2; e.my = y + bh / 2; e.mv = 1; return true; }
  if (w.tick - e.wt >= 6) {
    const { nav } = w, c = e.def.nav, [px, py] = rim(e, x, y, bw, bh);
    e.wt = w.tick;
    if (dist(e.x, e.y, px, py) < 20 && nav.free(px, py, c, e.team) && nav.clear(e.x, e.y, px, py, c, e.size > 1 ? 1 : e.size, e.team)) { e.wx = px; e.wy = py; }
    else {
      const f = nav.field(x, y, c, e.size, e.team, w.tick, bw, bh);
      if (!f) { e.wt = w.tick - 4; if (e.wx === 0) return true; }
      else if (nav.trace(f, e.x, e.y)) {
        e.wx = nav.tx; e.wy = nav.ty;
        if (nav.block && e.def.weapons.length) e.eng = nav.block;
      } else return false;
    }
  }
  e.mx = e.wx; e.my = e.wy; e.mv = 1;
  return true;
}

/** Follow the shared field, then the private slot. True when done (arrived, crowded out or unreachable). */
function travel(w: World, e: Ent, x: number, y: number, gx: number, gy: number, stop: number, crowd: number): boolean {
  const d = dist(e.x, e.y, x, y);
  if (d <= stop) return true;
  if (isAir(e)) { e.mx = x; e.my = y; e.mv = 2; return false; }
  if (e.stuck >= 30 && d < crowd + 2) return true;
  if (e.stuck >= 200) return true;
  const { nav } = w, c = e.def.nav, near = (e.wx - e.x) * (e.wx - e.x) + (e.wy - e.y) * (e.wy - e.y) < 0.6;
  if (w.tick - e.wt >= 7 || near) {
    e.wt = w.tick - (e.id % 3);
    if (d < 24 && nav.clear(e.x, e.y, x, y, c, e.size, e.team)) { e.wx = x; e.wy = y; }
    else {
      const f = nav.field(gx, gy, c, e.size, e.team, w.tick);
      if (!f) {
        e.wt = w.tick - 6;
        if (e.wx === 0) return false;
      } else if (!nav.trace(f, e.x, e.y)) {
        if (w.players[e.owner].kind === 'human') w.note(e.owner, Note.NoPath, e.x, e.y);
        return true;
      } else {
        e.wx = nav.tx; e.wy = nav.ty;
        if (nav.block) {
          if (!e.def.weapons.length) return true;
          e.eng = nav.block;
        }
        // The group point is reached but the slot is behind something.
        if (nav.distAt(f, e.x, e.y) <= 14 && d < crowd + 4) return true;
      }
    }
    if (e.stuck > 60) {
      // Wiggle out of a jam.
      const a = ((e.id * 37 + w.tick) % 628) / 100;
      e.wx = e.x + cos(a) * 2; e.wy = e.y + sin(a) * 2;
      e.wt = w.tick + 6;
      e.stuck -= 30;
    }
  }
  if (e.eng && w.byId[e.eng]?.def.b && nav.block === e.eng) {
    const t = w.byId[e.eng]!, u = usable(w, e, t);
    if (u && w.edge(t, e.x, e.y) <= rangeOf(w, e, u, t) * 0.9) return false;
  }
  e.mx = e.wx; e.my = e.wy;
  e.mv = e.wx === x && e.wy === y ? 2 : 1;
  return false;
}

function idle(w: World, e: Ent): void {
  const d = e.def;
  if (d.speed === 0) return;
  if (d.bp > 0) { autoWork(w, e); return; }
  if (d.maw && d.race === 3 && !d.weapons.length) { scavenge(w, e); return; }
  if (!d.weapons.length) {
    // A field repairer drives to damaged friends nearby.
    if (d.heal) {
      if ((w.tick + e.id) % 20 === 0) {
        e.auto = 0;
        let bd = 11;
        for (const o of w.around(e.hx, e.hy, 11)) if (o.team === e.team && o !== e && !isAir(o) && o.hp < o.hpm * 0.8 && o.build >= 1) {
          const q = dist(e.x, e.y, o.x, o.y);
          if (q < bd) { bd = q; e.auto = o.id; }
        }
      }
      const t = e.auto ? w.byId[e.auto] : undefined;
      if (t && t.hp < t.hpm - 1 && w.edge(t, e.x, e.y) > d.heal.r * 0.6) approach(w, e, t);
    }
    return;
  }
  const r = d.weapons[0].range, post = dist(e.x, e.y, e.hx, e.hy);
  // The base is under fire: a player's machines without orders go and defend it, unless told to stand.
  let call: Ent | undefined;
  if (w.alarms.length && !e.hold && !d.plane && !d.weapons[0].kami && w.players[e.owner].kind === 'human') {
    let bd = 26;
    for (let i = 0; i < w.alarms.length; i += 4) if (w.alarms[i] === e.team) {
      const g = dist(w.alarms[i + 1], w.alarms[i + 2], e.hx, e.hy);
      if (g >= bd) continue;
      const a = w.byId[w.alarms[i + 3]];
      if (a && !a.dead && a.seen & (1 << e.team) && dist(a.x, a.y, e.hx, e.hy) < 34 && usable(w, e, a)) { bd = g; call = a; }
    }
  }
  let t = e.eng ? w.byId[e.eng] : undefined;
  if (t && (t.dead || t.team === e.team || !(t.seen & (1 << e.team)) || dist(t.x, t.y, e.hx, e.hy) > (call ? 34 : r + 8) || !(MASK[d.id] & (isAir(t) && !t.def.b ? 2 : 1)))) t = undefined;
  if (!t && (w.tick + e.id) % 8 === 0) {
    t = acquire(w, e, d.weapons[0], e.hold ? r : d.plane ? 11 : d.weapons[0].kami ? 5.5 : r + 2, MASK[d.id], 0) ?? undefined;
    // Somebody shoots at us from afar: answer.
    if (!t && !e.hold && w.tick - e.hit < 40 && e.hitBy) {
      const a = w.byId[e.hitBy];
      if (a && a.team !== e.team && a.seen & (1 << e.team) && dist(a.x, a.y, e.x, e.y) < 16 && usable(w, e, a)) t = a;
    }
    t ??= call;
  }
  if (t) {
    e.eng = t.id;
    if (!e.hold) fight(w, e, t);
    else e.face = atan2(t.y - e.y, t.x - e.x);
    return;
  }
  e.eng = 0;
  if (!e.hold && !d.plane && post > 2.2) {
    if (e.stuck > 20 || travel(w, e, e.hx, e.hy, e.hx, e.hy, 0.8, 2)) { e.hx = e.x; e.hy = e.y; e.stuck = 0; }
  }
}

/* ───────────── Builders ───────────── */

/** A truck drives right into the middle of the site and unfolds what it carries. */
function deliver(w: World, e: Ent): void {
  const o = e.orders[0], d = DEFS[e.load], x = o.x, y = o.y, cx = x + d.w / 2, cy = y + d.h / 2;
  const dx = Math.max(x - e.x, e.x - x - d.w, 0), dy = Math.max(y - e.y, e.y - y - d.h, 0), g = Math.sqrt(dx * dx + dy * dy), close = d.wall ? g <= 2.6 : dist(e.x, e.y, cx, cy) < 0.7 || (g <= REACH && e.stuck > 30);
  if (!close) {
    const there = d.wall ? !toRect(w, e, x, y, d.w, d.h) || e.stuck > 220 : travel(w, e, cx, cy, cx, cy, 0.6, 1.5);
    if (!there || g <= REACH) { if (!there) return; }
    else { w.note(e.owner, Note.NoPath, e.x, e.y); next(e); if (!e.paid && !e.orders.length) w.gone(e); return; }
  }
  const why = w.canPlace(d, x, y, e.owner);
  if (why) {
    // Somebody took the place meanwhile: the nearest free one will do.
    const q = d.wall || d.site !== Site.Any ? null : w.beside(d, x, y, e.owner);
    if (q) { o.x = o.gx = q[0]; o.y = o.gy = q[1]; e.wt = -99; e.stuck = 0; return; }
    if (!d.wall) w.note(e.owner, Note.NoSpace, cx, cy);
    next(e);
    if (!e.paid && !e.orders.length) w.gone(e);
    return;
  }
  if (!e.paid && w.players[e.owner].metal < 5) return;
  w.unload(e, x, y);
  if (!e.dead) next(e);
}

function construct(w: World, e: Ent, k: number, x: number, y: number): void {
  if (e.load >= 0) { deliver(w, e); return; }
  const d = DEFS[k], id = w.nav.occ[y * w.nav.w + x], b = id ? w.byId[id] : undefined;
  if (b && b.def.id === k && b.team === e.team && b.bx === x && b.by === y) {
    if (b.build >= 1 || grows(b)) { next(e); return; }
    work(w, e, b);
    return;
  }
  const dx = Math.max(x - e.x, e.x - x - d.w, 0), dy = Math.max(y - e.y, e.y - y - d.h, 0), g = Math.sqrt(dx * dx + dy * dy);
  const reach = d.site === Site.Water ? 6 : d.wall ? 3.2 : REACH;
  if (g > reach) {
    if (d.site === Site.Water) {
      const q = w.nav.nearest(x + d.w / 2, y + d.h / 2, e.def.nav, e.team, 9);
      if (!q || travel(w, e, q.x, q.y, q.x, q.y, 0.6, 2)) next(e);
    } else if (!toRect(w, e, x, y, d.w, d.h) || e.stuck > 220) { w.note(e.owner, Note.NoPath, e.x, e.y); next(e); }
    return;
  }
  const why = w.canPlace(d, x, y, e.owner);
  if (why) {
    if (!d.wall) w.note(e.owner, why === 5 ? Note.NoTurf : Note.NoSpace, x + d.w / 2, y + d.h / 2);
    next(e);
    return;
  }
  const p = w.players[e.owner];
  if (p.metal < 5) return;
  const t = w.place(d, e.owner, x, y, 0.001);
  w.emit(EK.Place, t.x, t.y, t.z, k, 0, t.id, e.owner);
}

function work(w: World, e: Ent, t: Ent): void {
  const g = w.edge(t, e.x, e.y), reach = t.def.site === Site.Water ? 6 : t.def.wall ? 3.2 : t.def.b ? REACH : 2.4;
  if (g > reach) {
    if (t.def.b && t.def.site !== Site.Water) { if (!toRect(w, e, t.bx, t.by, t.def.w, t.def.h)) { if (e.orders.length) next(e); e.auto = 0; } }
    else if (t.def.b) {
      const q = w.nav.nearest(t.x, t.y, e.def.nav, e.team, 9);
      if (q) travel(w, e, q.x, q.y, q.x, q.y, 0.6, 2);
    } else approach(w, e, t);
    if (e.stuck > 220) { if (e.orders.length) next(e); e.auto = 0; e.stuck = 0; }
    return;
  }
  e.face = atan2(t.y - e.y, t.x - e.x);
  e.stuck = 0;
  if (t.build < 1) w.jobSite(e, t);
  else w.jobRepair(e, t, 38 * e.def.bp);
  if ((w.tick + e.id * 7) % 9 === 0) {
    const a = ((w.tick * 13 + e.id * 29) % 628) / 100, r = t.def.b ? Math.min(t.def.w, t.def.h) * 0.42 : t.def.r * 0.6;
    w.emit(EK.Weld, e.x + cos(e.dir) * 0.4, e.y + sin(e.dir) * 0.4, e.z + 0.55, t.build < 1 ? 1 : 0, 0, e.id, e.owner, t.x + cos(a) * r, t.y + sin(a) * r, t.z + (t.def.b ? t.def.tall * Math.max(0.15, t.build) : 0.4));
  }
}

function salvage(w: World, e: Ent, id: number): boolean {
  const q = w.wrecks.find(r => r.id === id);
  if (!q || q.metal <= 0) return false;
  const g = dist(q.x, q.y, e.x, e.y);
  if (g > 1.5 + DEFS[q.def].r) {
    if (isAir(e)) { e.mx = q.x; e.my = q.y; e.mv = 1; return true; }
    if (travel(w, e, q.x, q.y, q.x, q.y, 1.2, 1.5)) { if (dist(q.x, q.y, e.x, e.y) > 3.2 + DEFS[q.def].r) return false; }
    else return true;
  }
  const take = Math.min(q.metal, (48 * e.def.bp) / TPS), p = w.players[e.owner];
  q.metal -= take;
  p.metal += take * p.m.scrap;
  e.face = atan2(q.y - e.y, q.x - e.x);
  e.mv = 0;
  if ((w.tick + e.id * 7) % 9 === 0) w.emit(EK.Salvage, q.x, q.y, q.z, 0, 0, e.id, e.owner, e.x, e.y, e.z + 0.6);
  return true;
}

/** Is an armed enemy in sight of this place? */
function danger(w: World, e: Ent, x: number, y: number, r: number): boolean {
  const bit = 1 << e.team;
  for (const o of w.around(x, y, r)) if (o.team !== e.team && o.seen & bit && o.def.weapons.length && o.build >= 1 && !o.dead) return true;
  return false;
}

/** Under fire without orders: run for the nearest gun or headquarters. */
function flee(w: World, e: Ent, scared = false): boolean {
  if ((scared || w.tick - e.hit < 12) && e.phase === 0) {
    let bd = 1e9;
    for (const o of w.ents) if (o.owner === e.owner && o.def.b && o.build >= 1 && (o.def.weapons.length || o.def.eye)) {
      const g = dist(o.x, o.y, e.x, e.y);
      if (g < bd && g > 3) { bd = g; e.hx = o.x; e.hy = o.y + o.def.h / 2 + 1; }
    }
    e.phase = w.tick + 120;
    e.auto = 0;
    e.wt = -99;
  }
  if (e.phase > 0) {
    if (w.tick >= e.phase || travel(w, e, e.hx, e.hy, e.hx, e.hy, 1.2, 2)) e.phase = 0;
    return true;
  }
  return false;
}

/** A collector without orders looks for wrecks around the place where it was sent last. */
function scavenge(w: World, e: Ent): void {
  // It runs before anybody shoots at it.
  if (flee(w, e, (w.tick + e.id) % 12 === 0 && e.phase === 0 && danger(w, e, e.x, e.y, 8.5))) return;
  let q = e.auto ? w.wrecks.find(r => r.id === e.auto) : undefined;
  if (q && (q.metal <= 0 || q.up || (q.hold ?? 0) >= w.tick)) q = undefined;
  if (!q || (w.tick + e.id) % 60 === 0) {
    if ((w.tick + e.id) % 12 && !q) { if (!e.auto) home(w, e); return; }
    let bs = 0;
    q = undefined;
    for (const r of w.wrecks) {
      const g = dist(r.x, r.y, e.x, e.y);
      if (r.metal < 3 || r.up || (r.hold ?? 0) >= w.tick || dist(r.x, r.y, e.hx, e.hy) > 21) continue;
      const v = (r.metal + 14) / (5 + g) * (r.id === e.auto ? 1.3 : 1);
      if (v > bs && !danger(w, e, r.x, r.y, 12)) { bs = v; q = r; }
    }
    e.auto = q ? q.id : 0;
  }
  if (!q) { home(w, e); return; }
  if (dist(q.x, q.y, e.x, e.y) > 2.5) { if (travel(w, e, q.x, q.y, q.x, q.y, 1.6, 2) && dist(q.x, q.y, e.x, e.y) > 3.3) e.auto = 0; }
  else { e.face = atan2(q.y - e.y, q.x - e.x); e.stuck = 0; }
}
/** Back to where it belongs. */
function home(w: World, e: Ent): void { if (dist(e.x, e.y, e.hx, e.hy) > 3.5 && e.stuck < 60) travel(w, e, e.hx, e.hy, e.hx, e.hy, 2.5, 3); }

/** Idle builders help, repair and collect scrap by themselves. */
function autoWork(w: World, e: Ent): void {
  if (flee(w, e)) return;
  if ((w.tick + e.id) % 14 === 0) {
    const cur = e.auto ? w.byId[e.auto] : undefined;
    if (!cur || cur.dead || grows(cur) || (cur.build >= 1 && cur.hp >= cur.hpm - 0.5)) {
      e.auto = 0;
      let bs = 0;
      for (const o of w.around(e.x, e.y, 15)) {
        if (o.team !== e.team || o === e || o.dead || (isAir(o) && !o.def.b)) continue;
        if (!o.def.b && w.tick - o.hit < 60) continue;
        const g = w.edge(o, e.x, e.y);
        let v = 0;
        if (o.build < 1) v = g < 14 && !grows(o) ? 3 : 0;
        else if (o.hp < o.hpm * 0.97 && !o.ebb) v = g < 11 ? 1 + (o.def.b ? 0.6 : 0.2) + (1 - o.hp / o.hpm) : 0;
        if (v > 0) { v /= 3 + g; if (v > bs) { bs = v; e.auto = o.id; } }
      }
      if (!e.auto) {
        let bd = 9.5;
        for (const q of w.wrecks) {
          const g = dist(q.x, q.y, e.x, e.y);
          if (g < bd && q.metal > 4 && dist(q.x, q.y, e.hx, e.hy) < 15 && !danger(w, e, q.x, q.y, 10)) { bd = g; e.auto = q.id; }
        }
      }
    }
  }
  if (!e.auto) return;
  const t = w.byId[e.auto];
  if (t) work(w, e, t);
  else if (!salvage(w, e, e.auto)) e.auto = 0;
}

export { KEY };
