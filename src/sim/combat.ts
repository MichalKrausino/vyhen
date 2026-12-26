// Weapons, projectiles, burning ground, repair auras.
import { atan2, clamp, cos, sin, turnTo, wrap } from '../core/math.js';
import { DEFS, DMG_TABLE, Dmg, KEY, Nav, Proj, Site, TPS, Tgt, WeaponDef } from './defs.js';
import { LIQ_Y } from './map.js';
import { SCRAP, fatten, hook, stain } from './undead.js';
import { Dome, EK, Ent, OT, Player, World, Wpn, order } from './world.js';

export interface Shot {
  k: Proj;
  id: number;
  x: number; y: number; z: number;
  px: number; py: number; pz: number;
  sx: number; sy: number; sz: number;
  tx: number; ty: number; tz: number;
  vx: number; vy: number; vz: number;
  t: number;
  T: number;
  tgt: number;
  air: boolean;
  owner: number;
  team: number;
  src: number;
  def: number;
  wi: number;
  dmg: number;
  type: Dmg;
  splash: number;
  burn: number;
  inc: number;
  arc: number;
  dead: boolean;
}
/** `k`: 0 flames, 1 a pool of acid, 2 poisonous dust, 3 a cloud of rust. */
export interface Fire { x: number; y: number; r: number; dps: number; t: number; owner: number; team: number; k: number }

const isAir = (e: Ent): boolean => e.def.nav === Nav.Air && !e.def.b;
/** Within reach of torpedoes. */
export const wet = (w: World, t: Ent): boolean => (t.def.b ? t.def.site === Site.Water : t.def.nav !== Nav.Air && w.nav.height(t.x, t.y) < LIQ_Y);

/** Weapon range with technologies and the high-ground bonus. */
export function rangeOf(w: World, e: Ent, d: WeaponDef, t: Ent | null): number {
  const m = w.players[e.owner].m;
  let r = d.range * (e.def.b ? m.rT : 1) * (d.min > 0 ? m.rA : 1);
  if (t && !isAir(e) && !isAir(t) && d.range > 4 && e.z - t.z > 1.4) r += 1.4;
  return r;
}

export function canHit(w: World, e: Ent, d: WeaponDef, t: Ent, slack: number): boolean {
  if (t.dead || t.team === e.team || !(t.seen & (1 << e.team))) return false;
  if (!(d.tgt & (isAir(t) ? Tgt.Air : Tgt.Ground)) || (d.sea && !wet(w, t))) return false;
  const q = w.edge(t, e.x, e.y);
  return q <= rangeOf(w, e, d, t) + slack && (d.min === 0 || q >= d.min - slack);
}

/** Pick the best target nearby, closest rings first. */
export function acquire(w: World, e: Ent, d: WeaponDef, range: number, mask: number, last: number): Ent | null {
  const { gs, gi, gw, gh } = w, bit = 1 << e.team, team = e.team;
  const cx = clamp(Math.floor(e.x / 2), 0, gw - 1), cy = clamp(Math.floor(e.y / 2), 0, gh - 1), R = Math.ceil((range + 3) / 2);
  const row = DMG_TABLE[d.type], mercy = w.players[e.owner].mercy;
  let best: Ent | null = null, bs = 0, found = -1;
  for (let r = 0; r <= R; r++) {
    if (found >= 0 && r > found + 2) break;
    for (let b = -r; b <= r; b++) {
      const Y = cy + b;
      if (Y < 0 || Y >= gh) continue;
      const step = b === -r || b === r ? 1 : 2 * r || 1;
      for (let a = -r; a <= r; a += step) {
        const X = cx + a;
        if (X < 0 || X >= gw) continue;
        const c = Y * gw + X, s = gs[c + 1], q = c + 2 < gs.length ? gs[c + 2] : gi.length;
        for (let i = s; i < q; i++) {
          const t = gi[i];
          if (t.team === team || t.dead || !(t.seen & bit) || (mercy && t.def.hq)) continue;
          if (!(mask & (isAir(t) ? Tgt.Air : Tgt.Ground)) || (d.sea && !wet(w, t))) continue;
          const g = w.edge(t, e.x, e.y);
          if (g > range + (e.z - t.z > 1.4 && !isAir(e) && !isAir(t) && d.range > 4 ? 1.4 : 0) || g < d.min) continue;
          const td = t.def;
          let v = row[td.arm] / (0.55 + g / range);
          if (td.wall) v *= d.kami ? 0.5 : 0.12;
          else if (td.wild) v *= 0.45;
          else if (td.weapons.length) v *= 1.7;
          else if (td.b) v *= 0.55;
          else v *= 1.25;
          if (d.proj === Proj.Rail) v *= t.hp > d.dmg * 0.5 ? 1.6 : 0.6;
          if (t.inc >= t.hp) v *= 0.07;
          if (t.id === last) v *= 1.2;
          if (v > bs) { bs = v; best = t; if (found < 0 && !td.wall) found = r; }
        }
      }
    }
  }
  return best;
}

export function weapons(w: World): void {
  for (const e of w.ents) {
    const ws = e.wp;
    if (!ws.length || e.dead || e.build < 1 || e.emp > 0 || e.exit > 0 || e.dark || e.fold > 0 || e.fly > 0) continue;
    const p = w.players[e.owner];
    for (let i = 0; i < ws.length; i++) one(w, e, p, i, ws[i], e.def.weapons[i]);
  }
}

function one(w: World, e: Ent, p: Player, i: number, s: Wpn, d: WeaponDef): void {
  if (s.rel > 0) s.rel -= p.m.rate * (d.volt ? p.eff : 1) * (e.cold > 0 ? 0.5 : 1) * (e.awe > w.tick ? e.fear : 1) * (e.brisk > w.tick ? 1.15 : 1) * (e.rage > w.tick ? 2 : 1);
  if (s.gap > 0) s.gap--;
  const was = s.tgt;
  let t: Ent | undefined = s.tgt ? w.byId[s.tgt] : undefined;
  if (t && !canHit(w, e, d, t, 0.5)) t = undefined;
  if (e.eng && e.eng !== s.tgt && s.bl === 0) {
    const o = w.byId[e.eng];
    if (o && canHit(w, e, d, o, 0)) t = o;
  }
  if (!t && s.bl === 0 && (w.tick + e.id * 3 + i * 2) % 8 === 0) t = acquire(w, e, d, rangeOf(w, e, d, null), d.tgt, s.tgt) ?? undefined;
  s.tgt = t ? t.id : 0;
  if (d.ramp && s.tgt !== was) s.heat = 0;
  if (d.kami) { if (t && e.exit <= 0) detonate(w, e, p, d); return; }

  if (d.proj === Proj.Bomb) {
    // Bombers release while flying over the target.
    s.dir = e.dir;
    if (s.bl > 0) {
      if (s.gap <= 0) { s.bl--; s.gap = d.gap * TPS; fire(w, e, p, i, s, d, null); if (s.bl === 0) s.rel = d.reload * TPS; }
    } else if (t && s.rel <= 0) { s.bl = d.burst; s.gap = 0; }
    return;
  }
  if (!t) {
    if (s.bl > 0 && d.proj !== Proj.Beam) { s.bl = 0; s.rel = Math.max(s.rel, d.reload * TPS * 0.5); }
    if (s.bl === 0) { s.dir = d.turn > 0 ? turnTo(s.dir, e.dir, (d.turn / TPS) * 0.5) : e.dir; return; }
  }
  const c = cos(e.dir), n = sin(e.dir), px = e.x + c * d.m[0] - n * d.m[2], py = e.y + n * d.m[0] + c * d.m[2];
  if (t) { s.ax = t.x; s.ay = t.y; }
  let want = atan2(s.ay - py, s.ax - px);
  if (d.arc < 3.1) want = e.dir + clamp(wrap(want - e.dir), -d.arc, d.arc);
  s.dir = d.turn > 0 ? turnTo(s.dir, want, d.turn / TPS) : e.dir;
  const off = Math.abs(wrap(atan2(s.ay - py, s.ax - px) - s.dir));

  if (s.bl > 0) {
    if (s.gap > 0) return;
    s.bl--;
    s.gap = d.gap * TPS;
    fire(w, e, p, i, s, d, t ?? null);
    if (s.bl === 0) s.rel = d.reload * TPS;
    return;
  }
  if (!t || s.rel > 0) return;
  if (d.still && e.spd > 0.2) return;
  const tol = d.proj === Proj.Arc ? 4 : d.proj === Proj.Missile ? (d.turn > 0 ? 0.5 : d.arc) : d.proj === Proj.Flak || d.proj === Proj.Flame ? 0.28 : d.proj === Proj.Beam ? 0.16 : 0.07;
  if (off > tol) return;
  if (d.burst > 1) { s.bl = d.burst - 1; s.gap = d.gap * TPS; }
  else s.rel = d.reload * TPS;
  fire(w, e, p, i, s, d, t);
}

/** A rolling charge or a mine goes off. */
function detonate(w: World, e: Ent, p: Player, d: WeaponDef): void {
  w.emit(EK.Boom, e.x, e.y, e.z + 0.3, d.splash, 1);
  area(w, e.x, e.y, d.splash, d.dmg * p.m.dmg[d.type] * (1 + e.rank * 0.1) * w.blow(p, e), d.type, e.team, e.owner, e, false);
  if (d.burn) addFire(w, e.x, e.y, d.splash * 0.75, d.burn, 5 * p.m.pool, e.owner, e.team, 1);
  w.kill(e, null, -1, true);
}

/** Outage: guns, engines and shields stop. Then they hold out for a while before it works again. */
export function outage(w: World, x: number, y: number, r: number, sec: number, team: number): void {
  for (const o of w.around(x, y, r + 3)) {
    if (o.dead || o.team === team || w.tick < o.numb || w.edge(o, x, y) > r) continue;
    o.emp = Math.max(o.emp, Math.round(sec * (o.def.giant ? 0.3 : 1) * TPS));
    o.numb = w.tick + o.emp + 5 * TPS;
    o.gd = 0;
  }
}

/** Does an enemy dome protect this point from a shooter outside of it? */
function domeOver(w: World, team: number, fx: number, fy: number, x: number, y: number, z: number): Dome | null {
  for (const m of w.domes) {
    if (m.team === team) continue;
    const dx = x - m.x, dy = y - m.y, dz = z - m.z;
    if (dx * dx + dy * dy + dz * dz > m.r * m.r) continue;
    const ax = fx - m.x, ay = fy - m.y;
    if (ax * ax + ay * ay > m.r * m.r) return m;
  }
  return null;
}
export function hitDome(w: World, m: Dome, dmg: number, x: number, y: number, z: number): void {
  const e = m.e;
  let dx = x - m.x, dy = y - m.y, dz = z - m.z;
  const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
  dx = (dx / l) * m.r; dy = (dy / l) * m.r; dz = (Math.max(0.1, dz) / l) * m.r;
  w.emit(EK.ShieldHit, m.x + dx, m.y + dy, m.z + dz, dmg, m.r, e ? e.id : 0, -1, m.x, m.y, m.z);
  if (e) {
    e.sh -= dmg;
    if (e.sh <= 0) {
      e.sh = 0;
      e.shOff = 12 * TPS;
      w.emit(EK.ShieldDown, m.x, m.y, m.z, m.r, 0, e.id, e.owner);
      w.domes.splice(w.domes.indexOf(m), 1);
    }
  } else if (m.zone) {
    m.zone.hp -= dmg;
    if (m.zone.hp <= 0) { m.zone.t = 0; w.emit(EK.ShieldDown, m.x, m.y, m.z, m.r, 0, 0, -1); w.domes.splice(w.domes.indexOf(m), 1); }
  }
}

/** Splash damage to the enemies of a team (or to everyone). */
export function area(w: World, x: number, y: number, r: number, dmg: number, type: Dmg, team: number, owner: number, src: Ent | null, air: boolean, all = false): void {
  for (const o of w.around(x, y, r + 4.3)) {
    if (o.dead || (!all && o.team === team)) continue;
    if (!all && isAir(o) !== air) continue;
    const g = w.edge(o, x, y);
    if (g <= r) w.hurt(o, dmg * (1 - (0.6 * g) / r), type, src, owner);
  }
}

export function addFire(w: World, x: number, y: number, r: number, dps: number, sec: number, owner: number, team: number, k = 0): void {
  if (w.nav.height(x, y) < -0.6) return;
  for (const f of w.fires) {
    const dx = f.x - x, dy = f.y - y;
    if (f.team === team && f.k === k && dx * dx + dy * dy < 0.3 * r * r + 0.1) { f.t = Math.max(f.t, Math.round(sec * TPS)); f.dps = Math.max(f.dps, dps); return; }
  }
  if (w.fires.length < 170) w.fires.push({ x, y, r, dps, t: Math.round(sec * TPS), owner, team, k });
}

function newShot(w: World, e: Ent, i: number, d: WeaponDef, x: number, y: number, z: number, t: Ent | null, dmg: number): Shot {
  const s: Shot = {
    k: d.proj, id: w.nextId++, x, y, z, px: x, py: y, pz: z, sx: x, sy: y, sz: z,
    tx: t ? t.x : x, ty: t ? t.y : y, tz: t ? t.z + (isAir(t) ? 0 : t.def.tall * 0.4) : 0, vx: 0, vy: 0, vz: 0, t: 0, T: 1, tgt: t ? t.id : 0,
    air: !!t && isAir(t), owner: e.owner, team: e.team, src: e.id, def: e.def.id, wi: i, dmg, type: d.type, splash: d.splash, burn: d.burn, inc: 0, arc: 0, dead: false,
  };
  w.shots.push(s);
  return s;
}

function fire(w: World, e: Ent, p: Player, i: number, s: Wpn, d: WeaponDef, t: Ent | null): void {
  const c = cos(e.dir), n = sin(e.dir), tc = cos(s.dir), ts = sin(s.dir);
  const m = clamp(d.burst, 2, 4), off = d.sep ? (((s.side % m) / (m - 1)) * 2 - 1) * d.sep : 0;
  s.side++;
  s.last = w.tick;
  const x = e.x + c * d.m[0] - n * d.m[2] + tc * d.len - ts * off;
  const y = e.y + n * d.m[0] + c * d.m[2] + ts * d.len + tc * off;
  const z = e.z + d.m[1] + d.up;
  const dmg = d.dmg * p.m.dmg[d.type] * (1 + e.rank * 0.1) * w.blow(p, e) * (isAir(e) ? p.m.dmgA : 1) * (d.volt ? p.m.volt : 1) * (d.ramp ? 1 + d.ramp * s.heat : 1) * (e.fat ? 1 + e.fat * e.def.bulge!.dmg : 1);
  if (d.ramp) s.heat = Math.min(1, s.heat + d.reload / 4.5);
  const tx = t ? t.x : s.ax, ty = t ? t.y : s.ay, tz = t ? t.z + (isAir(t) ? 0 : t.def.tall * 0.4) : w.nav.height(tx, ty);
  const g = Math.sqrt((tx - x) * (tx - x) + (ty - y) * (ty - y));
  switch (d.proj) {
    case Proj.Bullet: {
      w.emit(EK.Shot, x, y, z, e.def.id, i, e.id, e.owner, tx, ty, tz);
      if (!t) break;
      const m2 = domeOver(w, e.team, x, y, tx, ty, tz);
      if (m2) hitDome(w, m2, dmg, x, y, z);
      else { if (d.rust) stain(t, d.rust, e.owner); w.hurt(t, dmg, d.type, e, e.owner); }
      break;
    }
    case Proj.Flak: {
      w.emit(EK.Shot, x, y, z, e.def.id, i, e.id, e.owner, tx, ty, tz);
      if (t) { if (d.rust) stain(t, d.rust, e.owner); area(w, tx, ty, d.splash, dmg, d.type, e.team, e.owner, e, true); }
      break;
    }
    case Proj.Flame: {
      w.emit(EK.Flame, x, y, z, d.range, s.dir, e.id, e.owner);
      for (const o of w.around(e.x, e.y, d.range + 2.5)) {
        if (o.team === e.team || o.dead || isAir(o)) continue;
        if (w.edge(o, e.x, e.y) > d.range) continue;
        if (Math.abs(wrap(atan2(o.y - e.y, o.x - e.x) - s.dir)) < 0.34 + o.def.r * 0.12) { if (d.cold) o.cold = Math.max(o.cold, Math.round(d.cold * TPS)); if (d.rust) stain(o, d.rust, e.owner); w.hurt(o, dmg, d.type, e, e.owner); }
      }
      if (d.burn && s.side % 9 === 0) addFire(w, tx, ty, 1.1, d.burn, 3.5 * (d.type === Dmg.Acid ? p.m.pool : 1), e.owner, e.team, d.type === Dmg.Acid ? 1 : 0);
      break;
    }
    case Proj.Beam: {
      // The ray sweeps across the target.
      const k = d.burst > 1 ? s.bl / (d.burst - 1) - 0.5 : 0, a = atan2(ty - y, tx - x), bx = tx - sin(a) * k * 3, by = ty + cos(a) * k * 3;
      const bz = t && isAir(t) ? tz : w.nav.height(bx, by);
      const m2 = domeOver(w, e.team, x, y, bx, by, bz);
      w.emit(EK.Beam, x, y, z, e.def.id, i, e.id, e.owner, bx, by, bz);
      if (m2) { hitDome(w, m2, dmg * 1.4, x, y, z); break; }
      if (d.splash) area(w, bx, by, d.splash, dmg, d.type, e.team, e.owner, e, !!t && isAir(t));
      else if (t) { if (d.cold) t.cold = Math.max(t.cold, Math.round(d.cold * TPS)); w.hurt(t, dmg, d.type, e, e.owner); }
      if (d.burn && s.bl % 5 === 0 && !(t && isAir(t))) addFire(w, bx, by, 0.9, d.burn, 2.5, e.owner, e.team);
      break;
    }
    case Proj.Arc: {
      const ev = w.emit(EK.Arc, x, y, z, e.def.id, i, e.id, e.owner);
      const pts = [x, y, z];
      let cur: Ent | null = t, pw = dmg;
      const done: number[] = [];
      for (let k = 0; k < d.chain && cur; k++) {
        const hz = cur.z + (isAir(cur) ? 0 : cur.def.tall * 0.4);
        pts.push(cur.x, cur.y, hz);
        const m2 = domeOver(w, e.team, x, y, cur.x, cur.y, hz);
        done.push(cur.id);
        const from: Ent = cur;
        if (m2) { hitDome(w, m2, pw, x, y, z); break; }
        if (d.cold) cur.cold = Math.max(cur.cold, Math.round(d.cold * TPS));
        w.hurt(cur, pw, d.type, e, e.owner);
        pw *= 0.78;
        cur = null;
        let bd = 3.4 * 3.4;
        for (const o of w.around(from.x, from.y, 3.4 + 1)) {
          if (o.team === e.team || o.dead || !(o.seen & (1 << e.team)) || done.includes(o.id) || o.def.wall) continue;
          if (!(d.tgt & (isAir(o) ? Tgt.Air : Tgt.Ground))) continue;
          const q = (o.x - from.x) * (o.x - from.x) + (o.y - from.y) * (o.y - from.y);
          if (q < bd) { bd = q; cur = o; }
        }
      }
      ev.pts = pts;
      break;
    }
    case Proj.Rail: {
      const r = rangeOf(w, e, d, t), ux = (tx - x) / (g || 1), uy = (ty - y) / (g || 1);
      const len = Math.min(r + 1, g + 3.5);
      let ex = x + ux * len, ey = y + uy * len, pw = dmg;
      const hits: { o: Ent; q: number }[] = [];
      for (const o of w.around(x + (ux * len) / 2, y + (uy * len) / 2, len / 2 + 3)) {
        if (o.team === e.team || o.dead || isAir(o)) continue;
        const q = (o.x - x) * ux + (o.y - y) * uy, sd = Math.abs(-(o.x - x) * uy + (o.y - y) * ux);
        if (q < 0 || q > len + o.def.r || sd > o.def.r + 0.12) continue;
        hits.push({ o, q });
      }
      hits.sort((a, b) => a.q - b.q || a.o.id - b.o.id);
      for (const h of hits) {
        const m2 = domeOver(w, e.team, x, y, h.o.x, h.o.y, h.o.z + 0.3);
        if (m2) { hitDome(w, m2, pw, x, y, z); ex = h.o.x; ey = h.o.y; break; }
        w.hurt(h.o, pw, d.type, e, e.owner);
        pw *= 0.75;
      }
      w.emit(EK.Rail, x, y, z, e.def.id, i, e.id, e.owner, ex, ey, tz);
      break;
    }
    case Proj.Shell: {
      const q = newShot(w, e, i, d, x, y, z, t, dmg);
      q.T = Math.max(1, Math.round((g / d.speed) * TPS));
      q.arc = g * 0.02;
      if (t) { q.inc = dmg * DMG_TABLE[d.type][t.def.arm]; t.inc += q.inc; }
      w.emit(EK.Shot, x, y, z, e.def.id, i, e.id, e.owner, tx, ty, tz);
      break;
    }
    case Proj.Arty: case Proj.Slag: {
      const q = newShot(w, e, i, d, x, y, z, t, dmg);
      q.T = Math.max(8, Math.round((g / d.speed) * TPS));
      // Lead a moving target a little and scatter.
      const lead = t && !t.def.b ? (q.T / TPS) * 0.6 : 0, a = w.rng.next() * 6.283, sp = d.spread * Math.sqrt(w.rng.next());
      q.tx = tx + (t ? t.vx : 0) * lead + cos(a) * sp;
      q.ty = ty + (t ? t.vy : 0) * lead + sin(a) * sp;
      q.tz = w.nav.height(clamp(q.tx, 1, w.map.w - 1), clamp(q.ty, 1, w.map.h - 1));
      q.arc = 1.5 + g * 0.27;
      q.tgt = 0;
      w.emit(EK.Shot, x, y, z, e.def.id, i, e.id, e.owner, q.tx, q.ty, q.tz);
      break;
    }
    case Proj.Missile: {
      const q = newShot(w, e, i, d, x, y, z, t, dmg);
      const up = isAir(e) ? 0 : 0.75, sd = (s.side % 2 ? 1 : -1) * 0.28;
      q.vx = tc - ts * sd; q.vy = ts + tc * sd; q.vz = up;
      q.T = Math.round((g / d.speed) * TPS) + 60;
      if (t) { q.inc = dmg * DMG_TABLE[d.type][t.def.arm]; t.inc += q.inc; }
      w.emit(EK.Shot, x, y, z, e.def.id, i, e.id, e.owner, tx, ty, tz);
      break;
    }
    case Proj.Bomb: {
      const q = newShot(w, e, i, d, x, y, e.z - 0.2, null, dmg);
      const fall = Math.sqrt(Math.max(0.4, e.z - w.nav.height(x, y)) / 4.2);
      q.T = Math.max(4, Math.round(fall * TPS));
      q.tx = clamp(x + (e.vx * fall) * 0.75, 1, w.map.w - 1);
      q.ty = clamp(y + (e.vy * fall) * 0.75, 1, w.map.h - 1);
      q.tz = w.nav.height(q.tx, q.ty);
      w.emit(EK.Shot, x, y, z, e.def.id, i, e.id, e.owner, q.tx, q.ty, q.tz);
      break;
    }
  }
}

export function shots(w: World): void {
  const a = w.shots;
  for (let i = 0; i < a.length; i++) {
    const s = a[i];
    s.px = s.x; s.py = s.y; s.pz = s.z;
    s.t++;
    if (s.k === Proj.Nuke) continue;
    const t = s.tgt ? w.byId[s.tgt] : undefined;
    let done = false;
    if (s.k === Proj.Missile) {
      const wd = DEFS[s.def].weapons[s.wi];
      if (t) { s.tx = t.x; s.ty = t.y; s.tz = t.z + (isAir(t) ? 0 : t.def.tall * 0.4); }
      const dx = s.tx - s.x, dy = s.ty - s.y, dz = s.tz - s.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const k = Math.min(1, 0.05 + s.t * 0.022), v = (wd.speed / TPS) * Math.min(1, 0.45 + s.t * 0.06);
      s.vx += (dx / l - s.vx) * k; s.vy += (dy / l - s.vy) * k; s.vz += (dz / l - s.vz) * k;
      const q = Math.sqrt(s.vx * s.vx + s.vy * s.vy + s.vz * s.vz) || 1;
      if (l <= v + 0.35 || s.t > s.T) { s.x = s.tx; s.y = s.ty; s.z = s.tz; done = true; }
      else { s.x += (s.vx / q) * v; s.y += (s.vy / q) * v; s.z = Math.max(s.z + (s.vz / q) * v, w.nav.height(s.x, s.y) + 0.1); }
    } else {
      if (s.k === Proj.Shell && t) { s.tx = t.x; s.ty = t.y; s.tz = t.z + (isAir(t) ? 0 : t.def.tall * 0.4); }
      const f = s.t / s.T;
      s.x = s.sx + (s.tx - s.sx) * f;
      s.y = s.sy + (s.ty - s.sy) * f;
      s.z = s.k === Proj.Bomb ? s.sz + (s.tz - s.sz) * f * f : s.sz + (s.tz - s.sz) * f + 4 * s.arc * f * (1 - f);
      if (s.t >= s.T) done = true;
    }
    // Shields stop whatever crosses them from outside.
    for (const m of w.domes) {
      if (m.team === s.team) continue;
      const r2 = m.r * m.r, ax = s.x - m.x, ay = s.y - m.y, az = s.z - m.z, bx = s.px - m.x, by = s.py - m.y, bz = s.pz - m.z;
      if (ax * ax + ay * ay + az * az < r2 && bx * bx + by * by + bz * bz >= r2) {
        hitDome(w, m, s.dmg * (s.splash > 1 ? 1.2 : 1), s.px, s.py, s.pz);
        s.dead = true;
        break;
      }
    }
    if (s.dead) { if (t) t.inc = Math.max(0, t.inc - s.inc); continue; }
    if (done) { s.dead = true; if (t) t.inc = Math.max(0, t.inc - s.inc); impact(w, s, t); }
  }
  let n = 0;
  for (const s of a) if (!s.dead) a[n++] = s;
  a.length = n;
}

function impact(w: World, s: Shot, t: Ent | undefined): void {
  const src = w.byId[s.src] ?? null;
  w.emit(EK.Boom, s.x, s.y, s.z, s.splash, s.k === Proj.Slag ? 2 : 0, s.def, s.owner, s.wi, s.air ? 1 : 0);
  if (s.splash > 0) area(w, s.x, s.y, s.splash, s.dmg, s.type, s.team, s.owner, src, s.air);
  else if (t) w.hurt(t, s.dmg, s.type, src, s.owner);
  const d = DEFS[s.def].weapons[s.wi];
  if (d?.emp) outage(w, s.x, s.y, s.splash, d.emp, s.team);
  // Jaws pull into the mouth, everything else to the place where it hit.
  if (d?.pull) { const own = d.skin === 'chrtan' ? src : null; drag(w, own ? own.x + cos(own.dir) * (own.def.r + 0.7) : s.x, own ? own.y + sin(own.dir) * (own.def.r + 0.7) : s.y, own ? d.range - 1 : s.splash + 1.4, d.pull, s.team); }
  if (d?.hook && t && src) hook(w, t, src, d.hook);
  if (d?.rust) {
    if (s.splash > 0) { for (const o of w.around(s.x, s.y, s.splash + 3)) if (o.team !== s.team && isAir(o) === s.air && w.edge(o, s.x, s.y) <= s.splash) stain(o, d.rust, s.owner); }
    else if (t) stain(t, d.rust, s.owner);
  }
  // Half a car stays where it came down.
  if (d?.scrap && w.nav.height(s.x, s.y) > LIQ_Y && w.wrecks.length < 400) w.wrecks.push({ id: w.nextId++, x: s.x, y: s.y, z: w.nav.height(s.x, s.y), dir: s.id * 2.4, def: KEY.plechac.id, owner: s.owner, metal: d.scrap, max: d.scrap, t: w.tick, life: 90 * TPS });
  // Webs and dust cling to whatever stands in them.
  if (d?.cold) for (const o of w.around(s.x, s.y, s.splash + 3)) if (o.team !== s.team && !o.dead && isAir(o) === s.air && w.edge(o, s.x, s.y) <= s.splash) o.cold = Math.max(o.cold, Math.round(d.cold * TPS));
  if (s.burn > 0 && !s.air) {
    const acid = s.type === Dmg.Acid;
    addFire(w, s.x, s.y, s.k === Proj.Slag || acid ? s.splash * 0.8 : 1.6, s.burn, (s.k === Proj.Slag ? 6 : 4) * (acid ? w.players[s.owner].m.pool : 1), s.owner, s.team, acid ? (d?.skin === 'prach' ? 2 : d?.skin === 'rez' ? 3 : 1) : 0);
  }
}

/** The ground falls into itself for a moment and drags machines together. */
function drag(w: World, x: number, y: number, r: number, by: number, team: number): void {
  w.emit(EK.Pull, x, y, w.nav.height(x, y), r);
  for (const o of w.around(x, y, r + 1.5)) {
    if (o.team === team || o.dead || o.def.b || o.def.giant || isAir(o) || o.exit > 0) continue;
    const dx = x - o.x, dy = y - o.y, g = Math.sqrt(dx * dx + dy * dy);
    if (g > r + o.def.r || g < 0.3) continue;
    const k = Math.min(by, g - 0.2) / g, nx = o.x + dx * k, ny = o.y + dy * k;
    if (!w.nav.free(nx, ny, o.def.nav, o.team)) continue;
    o.x = nx; o.y = ny;
    o.z = w.baseZ(o);
    o.wt = -99;
  }
}

export function fires(w: World): void {
  let n = 0;
  for (const f of w.fires) {
    f.t--;
    if (f.t % 6 === 0) for (const o of w.around(f.x, f.y, f.r + 2.6)) {
      if (o.team === f.team || o.dead || isAir(o)) continue;
      if (w.edge(o, f.x, f.y) <= f.r) { if (f.k === 3) stain(o, 1, f.owner); w.hurt(o, (f.dps * 6) / TPS, f.k ? Dmg.Acid : Dmg.Flame, null, f.owner); }
    }
    if (f.t > 0) w.fires[n++] = f;
  }
  w.fires.length = n;
}

/** Repair fields, wreck eating and self-repair. Runs four times a second. */
export function auras(w: World): void {
  for (const e of w.ents) {
    if (e.dead || e.build < 1 || e.emp > 0) continue;
    const p = w.players[e.owner], h = e.def.heal, j = e.def.juice;
    // Shields of light fill up by themselves some time after the last hit.
    if (e.gd < e.gdm && !e.dark && w.tick - e.hit > 5 * TPS * p.m.lag) e.gd = Math.min(e.gdm, e.gd + (e.gdm * 0.085 * p.m.flow * (5 / TPS)) / (e.def.b ? w.heat : 1));
    // Cracks in their buildings close by themselves as long as light falls on them; nobody else would mend them.
    if (e.def.race === 2 && e.def.b && e.hp < e.hpm && e.build >= 1 && !e.dark && w.tick - e.hit > 8 * TPS) e.hp = Math.min(e.hpm, e.hp + (e.hpm * 0.008 * 5) / TPS / w.heat);
    if (j && !e.dark) {
      const c: Ent[] = [];
      for (const o of w.around(e.x, e.y, j.r + 2)) if (o.team === e.team && o !== e && o.gd < o.gdm - 0.5 && o.build >= 1 && w.edge(o, e.x, e.y) <= j.r) c.push(o);
      c.sort((a, b) => a.gd / a.gdm - b.gd / b.gdm || a.id - b.id);
      for (let i = 0; i < Math.min(j.n, c.length); i++) {
        const o = c[i];
        o.gd = Math.min(o.gdm, o.gd + (j.rate * p.m.flow * 5) / TPS);
        if ((w.tick + i * 5) % 10 === 0) w.emit(EK.Weld, e.x, e.y, e.z + e.def.tall * 0.8, 2, 0, e.id, e.owner, o.x, o.y, o.z + o.def.tall * 0.5);
      }
    }
    if (h && !e.dark) {
      const c: Ent[] = [];
      for (const o of w.around(e.x, e.y, h.r + 2)) {
        if (o.team !== e.team || o === e || o.hp >= o.hpm - 0.5 || o.build < 1 || o.ebb > 0 || w.edge(o, e.x, e.y) > h.r) continue;
        c.push(o);
      }
      c.sort((a, b) => a.hp / a.hpm - b.hp / b.hpm || a.id - b.id);
      const eff = e.def.power < 0 ? p.eff : 1;
      for (let i = 0; i < Math.min(h.n, c.length); i++) {
        const o = c[i];
        o.hp = Math.min(o.hpm, o.hp + (h.rate * eff * 5) / TPS);
        if ((w.tick + i * 5) % 10 === 0) w.emit(EK.Weld, e.x, e.y, e.z + e.def.tall * 0.8, 0, 0, e.id, e.owner, o.x, o.y, o.z + o.def.tall * 0.4);
      }
    }
    if (e.def.eats) for (const q of w.wrecks) {
      const dx = q.x - e.x, dy = q.y - e.y;
      if (q.metal > 0 && dx * dx + dy * dy < 9.6) {
        const take = Math.min(q.metal, 60);
        q.metal -= take;
        p.metal += take * 0.5;
        e.hp = Math.min(e.hpm, e.hp + take * 5);
        w.emit(EK.Eat, q.x, q.y, q.z, take, 0, e.id, e.owner, e.x, e.y, e.z);
      }
    }
    if (e.def.brood) brood(w, e, e.def.brood);
    if (e.def.awe && !e.fold) for (const o of w.around(e.x, e.y, e.def.awe.r + 1)) if (o.team !== e.team && !o.dead && o.def.weapons.length && w.edge(o, e.x, e.y) <= e.def.awe.r) { if (o.awe <= w.tick || e.def.awe.k < o.fear) o.fear = e.def.awe.k; o.awe = w.tick + 8; }
    if (e.ebb > 0) continue;
    // Wax heals whoever rests on it.
    if (e.def.race === 1 && p.turf && !e.def.b && e.hp < e.hpm && w.tick - e.hit > 3 * TPS && w.home(e)) e.hp = Math.min(e.hpm, e.hp + e.hpm * 0.011 * p.m.wax * (5 / TPS));
    if (e.def.mend && e.hp < e.hpm && w.tick - e.hit > 6 * TPS) e.hp = Math.min(e.hpm, e.hp + (e.hpm * e.def.mend * 5) / TPS);
    if (!e.def.b && e.hp < e.hpm && w.tick - e.hit > 7 * TPS && (e.rank >= 3 || p.m.regen)) e.hp = Math.min(e.hpm, e.hp + e.hpm * 0.012 * (5 / TPS) * (e.rank >= 3 && p.m.regen ? 2 : 1));
    if (e.def.b && p.gift.mend && e.build >= 1 && e.hp < e.hpm && w.tick - e.hit > 6 * TPS) e.hp = Math.min(e.hpm, e.hp + e.hpm * 0.012 * (5 / TPS));
  }
}

/** Machines with jaws bite off the wrecks they stand on: metal for the store, healing for themselves. */
export function feast(w: World): void {
  for (const q of w.wrecks) {
    if (q.metal <= 0) continue;
    let who: Ent | null = null;
    for (const e of w.around(q.x, q.y, 3.4)) {
      if (!e.def.maw || e.dead || e.exit > 0 || e.emp > 0 || q.metal <= 0) continue;
      // The scavenger pulls wrecks closer from afar, the others have to stand right there.
      const near = e.def.weapons.length ? e.def.r + 0.95 : 3.4;
      if ((q.x - e.x) * (q.x - e.x) + (q.y - e.y) * (q.y - e.y) > near * near) continue;
      // The Rust leaves alone what somebody is just raising or what will get up by itself.
      if (e.def.race === 3 && ((q.hold ?? 0) >= w.tick || (q.up && q.owner === e.owner))) continue;
      const p = w.players[e.owner], take = Math.min(q.metal, (e.def.maw * 5) / TPS), v = take * SCRAP * p.m.glut;
      q.metal -= take;
      p.metal += v;
      p.st.metal += v;
      if (e.def.bulge) fatten(e, take);
      if (!e.ebb) e.hp = Math.min(e.hpm, e.hp + take * 4 * p.m.glut);
      who = e;
    }
    if (who && (w.tick + q.id * 5) % 10 === 0) w.emit(EK.Eat, q.x, q.y, q.z, who.def.maw, 1, who.id, who.owner, who.x, who.y, who.z);
  }
}

/** Mines laid on the way, fleas and drones made by giants. */
function brood(w: World, e: Ent, b: { key: string; every: number; max: number }): void {
  if (e.exit > 0) return;
  e.bt += 5;
  if (e.bt < b.every * TPS) return;
  const d = KEY[b.key], mine = d.speed === 0;
  let n = 0, x = e.x, y = e.y;
  if (mine) { x -= cos(e.dir) * (e.def.r + 0.3); y -= sin(e.dir) * (e.def.r + 0.3); }
  for (const o of w.ents) if (!o.dead && o.def === d && o.owner === e.owner) {
    if (o.mom === e.id) n++;
    // Mines keep their distance from each other, whoever laid them.
    if (mine && (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < 3.2) return;
  }
  if (n >= b.max) return;
  if (mine && (!w.nav.free(x, y, Nav.Ground, e.team) || w.nav.occ[Math.floor(y) * w.nav.w + Math.floor(x)])) return;
  if (!mine) { const a = w.tick * 0.7 + e.id; x += cos(a) * (e.def.r + 0.4); y += sin(a) * (e.def.r + 0.4); }
  e.bt = 0;
  const u = w.spawn(d, e.owner, x, y, e.dir);
  u.mom = e.id;
  if (mine) return;
  if (d.nav === Nav.Air) u.z = u.pz = e.z + e.def.tall * 0.7;
  const o = order(OT.Guard, e.x, e.y);
  o.id = e.id;
  u.orders.push(o);
}
