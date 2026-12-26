// What happens on the map by itself: laboratories to hold, supplies from orbit, storms, meteors, new veins and bursting vents.
import { Rng, cos, dist, sin } from '../core/math.js';
import { addFire } from './combat.js';
import { DEFS, KEY, Nav, TPS } from './defs.js';
import { RACES } from './tree.js';
import { EK, Player, World } from './world.js';

export const enum HK { Storm = 1, Meteors, Vein, Burst }
export interface Lab {
  x: number; y: number;
  /** Who holds it, who is taking it over, and how far they are. */
  team: number; by: number; p: number;
}
/** `t`: ticks until it lands, then below zero while it lies there. `k`: 0 metal, 1 machine, 2 head start in development. */
export interface Drop { id: number; x: number; y: number; t: number; k: number; v: number }
/** `t`: ticks until it starts, then below zero. `pts`: x, y and, for meteors, the tick of the impact. */
export interface Happening { k: HK; t: number; len: number; pts: number[] }
export interface Life {
  labs: Lab[];
  drops: Drop[];
  now: Happening | null;
  /** Ticks of the next supply and of the next turn of the weather. */
  dropAt: number;
  next: number;
  last: number;
  /** Veins that opened during the match: x, y. */
  veins: number[];
}

export const LAB_R = 4.6, LAB_TIME = 8, WARN = 9, DROP_FALL = 15, DROP_LIFE = 110, METEOR_R = 2.7;
const STORM = 50, SHOWER = 15;

/** Cells one can drive to from the bases. */
function reach(w: World): Uint8Array {
  const n = w.map.w, tb = w.nav.tb[0], o = new Uint8Array(n * w.map.h), q: number[] = [];
  for (const s of w.map.spawns) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const c = (Math.floor(s.y) + j) * n + Math.floor(s.x) + i; if (!tb[c] && !o[c]) { o[c] = 1; q.push(c); } }
  for (let k = 0; k < q.length; k++) for (const d of [1, -1, n, -n]) { const c = q[k] + d; if (c >= 0 && c < o.length && !o[c] && !tb[c]) { o[c] = 1; q.push(c); } }
  return o;
}
/** Flat, dry, reachable, away from ore and vents. */
function level(w: World, go: Uint8Array, x: number, y: number, r: number): boolean {
  if (x < 6 || y < 6 || x > w.map.w - 6 || y > w.map.h - 6 || !go[Math.floor(y) * w.map.w + Math.floor(x)]) return false;
  for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) {
    if (i * i + j * j > r * r + 0.5) continue;
    if (!w.nav.free(x + i, y + j, Nav.Ground, 0)) return false;
  }
  const z = w.nav.height(x, y);
  for (let k = 0; k < 8; k++) if (Math.abs(w.nav.height(x + cos(k * 0.785) * r, y + sin(k * 0.785) * r) - z) > 0.35) return false;
  for (const a of [w.map.ores, w.map.vents]) for (const o of a) if (dist(o.x, o.y, x, y) < r + 1.4) return false;
  return true;
}

export function newLife(w: World): Life {
  const tw = w.cfg.twist, L: Life = { labs: [], drops: [], now: null, dropAt: Math.round((200 + w.rng.next() * 50) * (tw === 'zasilky' ? 0.22 : 1) * TPS), next: Math.round((290 + w.rng.next() * 70) * (tw === 'meteory' ? 0.22 : 1) * TPS), last: 0, veins: [] };
  // A place where the storm never ends.
  if (tw === 'boure') L.now = { k: HK.Storm, t: 1, len: 1e9, pts: [] };
  const go = reach(w), N = w.map.w, mid = N / 2, four = w.cfg.map.slots === 4, solo = w.cfg.map.slots === 1, S = w.map.spawns, rng = new Rng(Math.imul(w.cfg.map.seed + 11, 69621));
  const put = (x: number, y: number): void => { L.labs.push({ x, y, team: -1, by: -1, p: 0 }); };
  if (!solo && level(w, go, mid, mid, 2.4)) put(mid, mid);
  // One more on every side of bigger maps, or when nothing fits into the middle.
  if ((solo || N >= 140 || !L.labs.length) && !(four && L.labs.length)) for (let t = 0; t < 700; t++) {
    const x = Math.round(rng.range(10, N - 10)) + 0.5, y = Math.round(rng.range(10, N - 10)) + 0.5;
    if (S.some(s => dist(s.x, s.y, x, y) < (solo ? 26 : 30)) || dist(x, y, mid, mid) < 16) continue;
    if (!level(w, go, x, y, 2.9) || !level(w, go, N - x, N - y, 2.9)) continue;
    put(x, y);
    put(N - x, N - y);
    if (four && level(w, go, N - y, x, 2.9) && level(w, go, y, N - x, 2.9)) { put(N - y, x); put(y, N - x); }
    break;
  }
  return L;
}

/** A fair place for supplies: about as far from everybody, never at anybody's door. */
function spot(w: World): { x: number; y: number } | null {
  const S = w.players.filter(p => p.kind !== 'horde' && p.alive), N = w.map.w, go = reach(w);
  let best: { x: number; y: number } | null = null, bs = 1e9;
  for (let t = 0, n = 0; t < 60 && n < 7; t++) {
    const x = 8 + w.rng.next() * (N - 16), y = 8 + w.rng.next() * (N - 16), d = S.map(p => dist(p.sx, p.sy, x, y));
    if (Math.min(...d) < 19 || (S.length === 1 && d[0] > 40) || !level(w, go, x, y, 1.3)) continue;
    n++;
    const v = S.length > 1 ? Math.max(...d) - Math.min(...d) : w.rng.next();
    if (v < bs) { bs = v; best = { x, y }; }
  }
  return best;
}

function open(w: World, d: Drop, p: Player): void {
  let v = d.v;
  if (d.k === 0) { p.metal += d.v; p.st.metal += d.v; }
  else if (d.k === 1) {
    // Whoever opens it finds a machine of his own kind, often one he could never develop.
    const min = w.tick / TPS / 60, pool = RACES[p.race].loot[min < 7 ? 0 : min < 14 ? 1 : 2], m = KEY[pool[d.v % pool.length]];
    const q = w.nav.nearest(d.x, d.y, m.nav, p.team, 8) ?? d;
    const e = w.spawn(m, p.id, q.x, q.y, 1.57);
    v = m.id;
    w.emit(EK.Hot, e.x, e.y, e.z, 1, 0, e.id, p.id);
  } else if (p.devW >= 0) { p.devP = Math.min(0.97, p.devP + d.v / 100); p.devF += d.v / 100; }
  else p.boost = Math.min(0.8, p.boost + d.v / 100);
  w.emit(EK.Found, d.x, d.y, 0, d.k, v, d.id, p.id);
}

function supplies(w: World, L: Life): void {
  const T = w.tick;
  if (T >= L.dropAt) {
    L.dropAt = T + Math.round((140 + w.rng.next() * 70) * (w.cfg.twist === 'zasilky' ? 0.4 : 1) * TPS);
    const q = spot(w), min = T / TPS / 60;
    if (q) {
      const r = w.rng.next(), k = r < 0.42 ? 0 : r < 0.74 ? 1 : 2;
      const v = k === 0 ? Math.round((250 + min * 55) / 10) * 10 : k === 1 ? w.rng.int(840) : 40;
      L.drops.push({ id: w.nextId++, x: q.x, y: q.y, t: DROP_FALL * TPS, k, v });
      w.emit(EK.Drop, q.x, q.y, 0, k, 0, w.nextId - 1);
    }
  }
  let n = 0;
  for (const d of L.drops) {
    d.t--;
    if (d.t === 0) {
      w.emit(EK.Drop, d.x, d.y, w.nav.height(d.x, d.y), d.k, 1, d.id);
      for (const o of w.around(d.x, d.y, 1.4)) if (!o.def.b && o.def.nav !== Nav.Air) o.hp = Math.max(1, o.hp - 60);
    }
    if (d.t <= -20 && T % 3 === 0) {
      let who = null;
      for (const o of w.around(d.x, d.y, 2.6)) if (!o.def.b && !o.dead && o.def.nav !== Nav.Air && !o.def.wild && !o.mom && w.edge(o, d.x, d.y) < 1.1) { who = o; break; }
      if (who) {
        const p = w.players[who.owner];
        if (p.kind === 'horde') w.emit(EK.Boom, d.x, d.y, w.nav.height(d.x, d.y) + 0.4, 1.6, 1); else open(w, d, p);
        continue;
      }
    }
    if (d.t > -DROP_LIFE * TPS) L.drops[n++] = d;
  }
  L.drops.length = n;
}

function labs(w: World, L: Life): void {
  for (const l of L.labs) {
    let a = -1, many = false;
    for (const o of w.around(l.x, l.y, LAB_R)) {
      if (o.def.b || o.dead || o.exit > 0 || o.def.nav === Nav.Air || o.def.wild || !o.def.weapons.length) continue;
      if (a < 0) a = o.team; else if (a !== o.team) many = true;
    }
    if (many) continue;
    if (a < 0 || a === l.team) { l.p = Math.max(0, l.p - 0.05); if (!l.p) l.by = -1; continue; }
    if (l.by !== a) { l.by = a; l.p = 0; }
    l.p += 5 / (LAB_TIME * TPS);
    if (l.p >= 1) {
      const old = l.team;
      l.team = a; l.by = -1; l.p = 0;
      w.emit(EK.Lab, l.x, l.y, w.nav.height(l.x, l.y), a, old);
    }
  }
}

function begin(w: World, L: Life): void {
  const free = w.map.vents, kinds: HK[] = [HK.Storm, HK.Meteors];
  if (L.veins.length < 16 && w.cfg.map.ore > 0) kinds.push(HK.Vein);
  if (free.length) kinds.push(HK.Burst);
  const pool = kinds.filter(k => k !== L.last), k = w.cfg.twist === 'meteory' ? HK.Meteors : pool[w.rng.int(pool.length)], N = w.map.w, S = w.players.filter(p => p.kind !== 'horde');
  const h: Happening = { k, t: WARN * TPS, len: 0, pts: [] };
  L.last = k;
  if (k === HK.Storm) h.len = STORM * TPS;
  else if (k === HK.Meteors) {
    h.len = SHOWER * TPS;
    const n = Math.round(10 + (N * N) / 2600);
    for (let i = 0, t = 0; i < n && t < 200; t++) {
      const x = 5 + w.rng.next() * (N - 10), y = 5 + w.rng.next() * (N - 10);
      if (S.some(p => dist(p.sx, p.sy, x, y) < 13)) continue;
      h.pts.push(x, y, Math.round((i / n) * SHOWER * TPS) + 30);
      i++;
    }
  } else if (k === HK.Vein) {
    // A pair of veins, mirrored like the map itself.
    h.len = 4 * TPS;
    const go = reach(w);
    for (let t = 0; t < 200 && !h.pts.length; t++) {
      const x = Math.round(12 + w.rng.next() * (N - 24)), y = Math.round(12 + w.rng.next() * (N - 24));
      if (S.some(p => dist(p.sx, p.sy, x, y) < 17) || dist(x, y, N / 2, N / 2) < 6 || !level(w, go, x, y, 2) || !level(w, go, N - x, N - y, 2)) continue;
      if (L.labs.some(l => dist(l.x, l.y, x, y) < 6 || dist(l.x, l.y, N - x, N - y) < 6)) continue;
      h.pts.push(x, y, N - x, N - y);
    }
    if (!h.pts.length) { L.next = w.tick + 20 * TPS; return; }
  } else {
    h.len = 5 * TPS;
    const i = w.rng.int(free.length), v = free[i];
    h.pts.push(v.x, v.y);
    const o = free.find(q => q !== v && Math.abs(q.x - (N - v.x)) < 1 && Math.abs(q.y - (N - v.y)) < 1);
    if (o) h.pts.push(o.x, o.y);
  }
  L.now = h;
  w.emit(EK.Weather, h.pts[0] ?? 0, h.pts[1] ?? 0, 0, k, 0);
}

export function meteorite(w: World, x: number, y: number): void {
  w.blast(x, y, METEOR_R, 560, -1, 0);
  const m = 70 + w.rng.int(90);
  if (w.nav.height(x, y) > -0.4) w.wrecks.push({ id: w.nextId++, x, y, z: w.nav.height(x, y), dir: w.rng.next() * 6.283, def: KEY.meteorit.id, owner: 0, metal: m, max: m, t: w.tick, life: 200 * TPS });
}

function happen(w: World, L: Life): void {
  const h = L.now;
  if (!h) { if (w.tick >= L.next) begin(w, L); return; }
  h.t--;
  const el = -h.t;
  if (el === 0) {
    w.emit(EK.Weather, h.pts[0] ?? 0, h.pts[1] ?? 0, 0, h.k, 1);
    if (h.k === HK.Storm) { w.sight = 0.62; w.wind = 0.75; }
    if (h.k === HK.Vein) for (let i = 0; i < h.pts.length; i += 2) {
      L.veins.push(h.pts[i], h.pts[i + 1]);
      vein(w, h.pts[i], h.pts[i + 1]);
      w.emit(EK.Vein, h.pts[i], h.pts[i + 1], w.nav.height(h.pts[i], h.pts[i + 1]));
    }
    if (h.k === HK.Burst) for (let i = 0; i < h.pts.length; i += 2) {
      const x = h.pts[i], y = h.pts[i + 1];
      w.blast(x, y, 5, 620, -1, 0);
      addFire(w, x, y, 3.4, 26, 14, -1, -1);
    }
  }
  if (h.k === HK.Meteors && el > 0) for (let i = 0; i < h.pts.length; i += 3) if (h.pts[i + 2] === el) meteorite(w, h.pts[i], h.pts[i + 1]);
  if (el >= h.len + 40) {
    if (h.k === HK.Storm) { w.sight = 1; w.wind = 1; w.emit(EK.Weather, 0, 0, 0, h.k, 2); }
    L.now = null;
    L.next = w.tick + Math.round((190 + w.rng.next() * 90) * (w.cfg.twist === 'meteory' ? 0.32 : 1) * TPS);
  }
}
/** One more place for a mine. */
export function vein(w: World, x: number, y: number): void { w.map.ores.push({ x, y }); w.oreUse.push(0); }

export function lifeTick(w: World): void {
  const L = w.life;
  if (!L || w.winner >= 0) return;
  if (w.tick % 5 === 0) labs(w, L);
  supplies(w, L);
  happen(w, L);
}
/** Is this place kept free for a laboratory? */
export const onLab = (w: World, x: number, y: number, r: number): boolean => !!w.life && w.life.labs.some(l => dist(l.x, l.y, x, y) < 3.4 + r);
