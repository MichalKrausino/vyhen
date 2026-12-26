// Superweapons: Morana (missile), Slunovrat (orbital mirror), Krtek (seismic charge), Deštník (interceptor).
import { atan2, clamp, cos, dist, sin } from '../core/math.js';
import { Dmg, KEY, Nav, Proj, TPS } from './defs.js';
import { addFire, hitDome } from './combat.js';
import { DOOM_R, DOOM_T, doomsday } from './undead.js';
import { EK, Player, World } from './world.js';

export const NUKE_R = 11, SUN_R = 2.4, SUN_T = 12 * TPS, QUAKE_R = 7.5, CLOUD_R = 6.5, CLOUD_T = 15 * TPS, STILL_R = 8, STILL_T = 13 * TPS;

export function useSuper(w: World, p: Player, id: number, x: number, y: number): void {
  const e = w.byId[id];
  if (!e || e.owner !== p.id || !e.def.sup || e.build < 1 || e.emp > 0) return;
  x = clamp(x, 3, w.map.w - 3);
  y = clamp(y, 3, w.map.h - 3);
  if (e.beam > 0) { e.btx = x; e.bty = y; return; }
  if (e.charge < 1) return;
  switch (e.def.sup) {
    case 'morana': {
      e.charge = 0;
      const T = Math.round(clamp(6 + dist(e.x, e.y, x, y) / 12, 8, 15) * TPS), z = w.nav.height(x, y);
      w.shots.push({
        k: Proj.Nuke, id: w.nextId++, x: e.x, y: e.y, z: e.z + 1, px: e.x, py: e.y, pz: e.z, sx: e.x, sy: e.y, sz: e.z + 1, tx: x, ty: y, tz: z,
        vx: 0, vy: 0, vz: 0, t: 0, T, tgt: 0, air: false, owner: p.id, team: p.team, src: e.id, def: e.def.id, wi: 0, dmg: 5600, type: Dmg.HE,
        splash: NUKE_R, burn: 0, inc: 0, arc: 0, dead: false,
      });
      w.emit(EK.Launch, e.x, e.y, e.z, T, 0, e.id, p.id, x, y, z);
      break;
    }
    case 'slunovrat':
      e.charge = 0;
      e.beam = SUN_T;
      e.bmx = e.btx = x;
      e.bmy = e.bty = y;
      w.emit(EK.SunOn, x, y, 0, 0, 0, e.id, p.id);
      break;
    case 'krtek':
      e.charge = 0;
      w.zones.push({ k: 'krtek', x, y, r: QUAKE_R, t: 70, t0: 70, owner: p.id, team: p.team, hp: 1, a: 0, n: 0 });
      w.emit(EK.Quake, x, y, w.nav.height(x, y), QUAKE_R, 0, e.id, p.id);
      break;
    case 'rojnice':
      e.charge = 0;
      w.zones.push({ k: 'mrak', x, y, r: CLOUD_R, t: CLOUD_T, t0: CLOUD_T, owner: p.id, team: p.team, hp: 1, a: 0, n: 0 });
      w.emit(EK.Cloud, x, y, w.nav.height(x, y), CLOUD_R, 0, e.id, p.id);
      break;
    case 'zatmeni':
      e.charge = 0;
      w.zones.push({ k: 'zatmeni', x, y, r: STILL_R, t: STILL_T, t0: STILL_T, owner: p.id, team: p.team, hp: 1, a: 0, n: 0 });
      w.emit(EK.Still, x, y, w.nav.height(x, y), STILL_R, 0, e.id, p.id);
      break;
    case 'soud':
      e.charge = 0;
      w.zones.push({ k: 'soud', x, y, r: DOOM_R, t: DOOM_T, t0: DOOM_T, owner: p.id, team: p.team, hp: 1, a: 0, n: 0 });
      w.emit(EK.Doom, x, y, w.nav.height(x, y), DOOM_R, 0, e.id, p.id);
      break;
  }
}

export function supersTick(w: World): void {
  for (const e of w.ents) {
    if (e.beam <= 0 || e.dead) continue;
    e.beam--;
    const d = dist(e.bmx, e.bmy, e.btx, e.bty), v = 5.5 / TPS;
    if (d > v) { e.bmx += ((e.btx - e.bmx) / d) * v; e.bmy += ((e.bty - e.bmy) / d) * v; }
    else { e.bmx = e.btx; e.bmy = e.bty; }
    if (e.beam > SUN_T - 18) continue; // the ray focuses first
    const z = w.nav.height(e.bmx, e.bmy);
    let stopped = false;
    for (const m of w.domes) {
      if (m.team === e.team || dist(m.x, m.y, e.bmx, e.bmy) > m.r) continue;
      hitDome(w, m, 1500 / TPS, e.bmx, e.bmy, m.z + m.r);
      stopped = true;
      break;
    }
    if (stopped) continue;
    for (const o of w.around(e.bmx, e.bmy, SUN_R + 4)) {
      const g = w.edge(o, e.bmx, e.bmy);
      if (g < SUN_R && !o.dead) w.hurt(o, (1500 / TPS) * (1 - (0.4 * g) / SUN_R), Dmg.Laser, null, e.owner);
    }
    if (e.beam % 5 === 0) addFire(w, e.bmx, e.bmy, 1.8, 45, 7, e.owner, -1);
    void z;
  }

  for (const s of w.shots) {
    if (s.k !== Proj.Nuke || s.dead) continue;
    const f = s.t / s.T;
    if (f < 0.42) {
      const q = f / 0.42;
      s.z = s.sz + q * q * 60;
    } else {
      if (s.x !== s.tx) { s.x = s.px = s.tx; s.y = s.py = s.ty; s.z = s.pz = 90; }
      const q = (f - 0.42) / 0.58;
      s.z = s.tz + 78 * (1 - q) * (1 - q * 0.35);
    }
    const left = s.T - s.t;
    if (left < 46 && left > 12) for (const e of w.ents) {
      if (e.def.sup !== 'destnik' || e.team === s.team || e.charge < 1 || e.build < 1 || e.emp > 0 || dist(e.x, e.y, s.tx, s.ty) > 20) continue;
      if (w.players[e.owner].eff < 0.5) continue;
      e.charge = 0;
      s.dead = true;
      w.emit(EK.Intercept, s.x, s.y, s.z, 0, 0, e.id, e.owner, e.x, e.y, e.z + 1.5);
      break;
    }
    if (!s.dead && s.t >= s.T) { s.dead = true; nuke(w, s.tx, s.ty, s.dmg, s.owner); }
  }

  for (const z of w.zones) if (z.k === 'soud' && z.t === 14) doomsday(w, z);

  // Time stops for everybody but those who stopped it. A second to get out, then nothing moves.
  for (const z of w.zones) if (z.k === 'zatmeni' && z.t0 - z.t > TPS && z.t % 5 === 0) for (const o of w.around(z.x, z.y, z.r + 4.3)) {
    if (o.dead || o.team === z.team || w.edge(o, z.x, z.y) > z.r) continue;
    o.emp = Math.max(o.emp, 7);
    // What flew or drove in stays in.
    o.vx = o.vy = o.spd = 0;
  }

  // A cloud of insects: it needs a moment to come down, then it gnaws at everything, also in the air.
  for (const z of w.zones) if (z.k === 'mrak' && z.t % 5 === 0 && z.t0 - z.t > 30) for (const o of w.around(z.x, z.y, z.r + 4.3)) {
    if (o.dead || o.team === z.team) continue;
    const g = w.edge(o, z.x, z.y);
    if (g <= z.r) w.hurt(o, (o.def.b ? 210 : 105) * (z.n || 1) * (1 - (0.4 * g) / z.r) * (5 / TPS), Dmg.Bite, null, z.owner);
  }

  for (const z of w.zones) if (z.k === 'krtek' && z.t === 12) {
    for (const o of w.around(z.x, z.y, z.r + 4.5)) {
      const g = w.edge(o, z.x, z.y);
      if (g > z.r || o.dead || (o.def.nav === Nav.Air && !o.def.b)) continue;
      w.hurt(o, (o.def.b ? 3400 : 420) * (1 - (0.55 * g) / z.r), Dmg.Crush, null, z.owner);
    }
    w.deform('quake', z.x, z.y, z.r);
  }
}

function nuke(w: World, x: number, y: number, dmg: number, owner: number): void {
  const hit = w.around(x, y, NUKE_R + 4.5).filter(o => !o.dead);
  const cover = new Map<number, number>();
  // A standing dome takes the worst of it and breaks.
  for (const m of [...w.domes]) {
    if (dist(m.x, m.y, x, y) > m.r + NUKE_R * 0.7) continue;
    for (const o of hit) if (o.team === m.team && dist(o.x, o.y, m.x, m.y) < m.r) cover.set(o.id, 0.4);
    hitDome(w, m, 99999, x, y, m.z + m.r);
  }
  w.emit(EK.Nuke, x, y, w.nav.height(x, y), NUKE_R, 0, 0, owner);
  for (const o of hit) {
    const g = w.edge(o, x, y);
    if (g < NUKE_R) w.hurt(o, dmg * (1 - (0.78 * g) / NUKE_R) * (cover.get(o.id) ?? 1), Dmg.HE, null, owner);
  }
  w.deform('crater', x, y, 5.4);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = 2.2 + Math.sqrt(i) * 1.9;
    addFire(w, x + cos(a) * r, y + sin(a) * r, 1.9, 40, 14, owner, -1);
  }
}

export const aimAt = atan2;
export { KEY };
