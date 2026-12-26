// Command level: every promotion offers three powers to choose from. Lasting bonuses belong to the tree of development.
import { atan2, cos, dist, sin } from '../core/math.js';
import { KEY, Nav, Proj, Dmg, TPS } from './defs.js';
import type { Shot } from './combat.js';
import { RACES } from './tree.js';
import { EK, Player, World } from './world.js';

export interface Mods {
  /** Damage per damage type. */
  dmg: number[];
  rate: number;
  /** Strength of ground machines and ships, buildings, aircraft, giants, and whatever swims or hovers. */
  hpV: number; hpB: number; hpA: number; hpG: number; hpN: number;
  spd: number; spdA: number; dmgA: number;
  ore: number; build: number; prod: number; power: number; shield: number;
  /** Turret and artillery range. */
  rT: number; rA: number;
  loot: number; scrap: number;
  /** Prices of giants, and of towers with walls. */
  costG: number; costT: number; volt: number;
  /** How far everybody sees. */
  eye: number;
  vets: boolean; regen: boolean;
  /** The Swarm: metal and healing from wrecks, strength and reach of the wax, how long acid stays, machines that stand still hide in the ground. */
  glut: number; wax: number; reach: number; pool: number; hide: boolean;
  /** The Crystals: strength of shields of machines and of buildings, how fast they fill and how long they wait after a hit; jumps for everybody and their pause; more and stronger splinters; faster growth of geodes. */
  guard: number; guardB: number; flow: number; lag: number; hop: boolean; pause: number; chips: number; ripe: number;
  /** The Rust: how fast rust eats, strength of the raised and how long they last, speed of raising, speed of trucks and of packing. */
  rot: number; wake: number; stay: number; bell: number; haul: number;
}
export const baseMods = (): Mods => ({
  dmg: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], rate: 1, hpV: 1, hpB: 1, hpA: 1, hpG: 1, hpN: 1, spd: 1, spdA: 1, dmgA: 1, ore: 1, build: 1, prod: 1,
  power: 1, shield: 1, rT: 1, rA: 1, loot: 0, scrap: 1, costG: 1, costT: 1, volt: 1, eye: 1, vets: false, regen: false, glut: 1, wax: 1, reach: 1, pool: 1, hide: false,
  guard: 1, guardB: 1, flow: 1, lag: 1, hop: false, pause: 1, chips: 0, ripe: 1, rot: 1, wake: 1, stay: 1, bell: 1, haul: 1,
});

export interface Card { id: number; key: string; name: string; desc: string; cd: number; r: number }
export const CARDS: readonly Card[] = [
  { key: 'palba', name: 'Dělostřelecký přepad', desc: 'Šest vteřin granátů na označené místo.', cd: 110, r: 5.5 },
  { key: 'vysadek', name: 'Výsadek', desc: 'Z oběžné dráhy dopadne četa strojů. Pozdější úrovně posílají těžší stroje.', cd: 170, r: 4 },
  { key: 'emp', name: 'Elektromagnetický puls', desc: 'Na osm vteřin vypne nepřátelské stroje i věže a oslabí štíty.', cd: 140, r: 6.5 },
  { key: 'opravy', name: 'Opravný roj', desc: 'Během deseti vteřin opraví vše v kruhu skoro o polovinu.', cd: 95, r: 7 },
  { key: 'druzice', name: 'Průzkumná družice', desc: 'Na dvacet vteřin odhalí velkou oblast.', cd: 45, r: 16 },
  { key: 'stit', name: 'Nouzový štít', desc: 'Rozprostře kopuli, která osmnáct vteřin drží palbu.', cd: 130, r: 6 },
  { key: 'nalet', name: 'Kobercový nálet', desc: 'Bombardéry vysypou pás bomb směrem od tvé základny.', cd: 150, r: 3 },
].map((c, i) => ({ ...c, id: i }));
export const CARD: Readonly<Record<string, number>> = Object.fromEntries(CARDS.map(c => [c.key, c.id]));

/** Command points needed for each promotion (metal value of destroyed enemies). */
export const LEVELS: readonly number[] = [1800, 7000, 20000, 48000];

export function offerCards(w: World, p: Player): void {
  const free = CARDS.filter(c => !p.cards.includes(c.id)), out: number[] = [];
  while (out.length < 3 && free.length) out.push(free.splice(w.rng.int(free.length), 1)[0].id);
  p.offer = out;
}

export interface Zone {
  k: 'palba' | 'vysadek' | 'emp' | 'opravy' | 'druzice' | 'stit' | 'nalet' | 'krtek' | 'mrak' | 'zatmeni' | 'soud';
  x: number; y: number; r: number;
  t: number; t0: number;
  owner: number; team: number;
  hp: number;
  a: number;
  n: number;
}

export function usePower(w: World, p: Player, card: number, x: number, y: number): void {
  const i = p.cards.indexOf(card), c = CARDS[card];
  if (i < 0 || !c.cd || p.cd[i] > 0) return;
  if (c.key === 'vysadek' && !w.nav.nearest(x, y, Nav.Ground, p.team, 4)) return;
  p.cd[i] = c.cd * TPS;
  const sec: Record<string, number> = { palba: 6, vysadek: 2.6, emp: 1.2, opravy: 10, druzice: 20, stit: 18, nalet: 2.4 };
  const t = Math.round(sec[c.key] * TPS);
  const z: Zone = { k: c.key as Zone['k'], x, y, r: c.r, t, t0: t, owner: p.id, team: p.team, hp: 5200, a: atan2(y - p.sy, x - p.sx), n: p.lvl };
  w.zones.push(z);
  w.emit(EK.Power, x, y, w.nav.height(x, y), card, z.a, 0, p.id, c.r);
  if (c.key === 'emp') {
    for (const e of w.around(x, y, c.r + 3)) {
      if (e.team === p.team || w.edge(e, x, y) > c.r) continue;
      e.emp = (e.def.giant ? 4 : 8) * TPS;
      e.sh *= 0.35;
      e.gd = 0;
    }
  }
}

function drop(w: World, z: Zone, x: number, y: number, high: number, T: number, dmg: number, splash: number, k: Proj): void {
  const tz = w.nav.height(x, y);
  const s: Shot = {
    k, id: w.nextId++, x, y, z: tz + high, px: x, py: y, pz: tz + high, sx: x - cos(z.a) * high * 0.35, sy: y - sin(z.a) * high * 0.35, sz: tz + high,
    tx: x, ty: y, tz, vx: 0, vy: 0, vz: 0, t: 0, T, tgt: 0, air: false, owner: z.owner, team: z.team, src: 0, def: KEY.balvan.id, wi: 0,
    dmg, type: Dmg.HE, splash, burn: 0, inc: 0, arc: 0, dead: false,
  };
  s.x = s.sx; s.y = s.sy;
  w.shots.push(s);
}

export function powersTick(w: World): void {
  for (const p of w.players) for (let i = 0; i < p.cd.length; i++) if (p.cd[i] > 0) p.cd[i]--;
  let n = 0;
  for (const z of w.zones) {
    z.t--;
    const el = z.t0 - z.t;
    if (z.k === 'palba' && el > 20 && el % 4 === 0) {
      const a = w.rng.next() * 6.283, r = Math.sqrt(w.rng.next()) * z.r;
      drop(w, z, z.x + cos(a) * r, z.y + sin(a) * r, 20, 15, 165, 2.0, Proj.Arty);
    } else if (z.k === 'nalet' && el > 14 && el % 2 === 0) {
      const f = ((el - 14) / (z.t0 - 14)) * 2 - 1, s = (w.rng.next() - 0.5) * 2.6;
      drop(w, z, z.x + cos(z.a) * f * 8.5 - sin(z.a) * s, z.y + sin(z.a) * f * 8.5 + cos(z.a) * s, 5, 11, 210, 2.2, Proj.Bomb);
    } else if (z.k === 'opravy' && z.t % 5 === 0) {
      for (const e of w.around(z.x, z.y, z.r + 2.5)) if (e.team === z.team && e.build >= 1 && w.edge(e, z.x, z.y) <= z.r) { e.hp = Math.min(e.hpm, e.hp + (e.hpm * 0.45) / 40); e.gd = Math.min(e.gdm, e.gd + e.gdm / 40); }
    } else if (z.k === 'vysadek' && z.t === 0) {
      const list = RACES[w.players[z.owner].race].drop[z.n >= 4 ? 2 : z.n >= 3 ? 1 : 0];
      list.forEach((k, i) => {
        const a = (i / list.length) * 6.283, q = w.nav.nearest(z.x + cos(a) * 2.2, z.y + sin(a) * 2.2, KEY[k].nav, z.team, 6);
        if (!q) return;
        const e = w.spawn(KEY[k], z.owner, q.x, q.y, z.a);
        w.emit(EK.Hot, e.x, e.y, e.z, 1, 0, e.id, z.owner);
        for (const o of w.around(e.x, e.y, 1.6)) if (o.team !== z.team && !o.def.b) w.hurt(o, 160, Dmg.HE, null, z.owner);
      });
    }
    if (z.t > 0) w.zones[n++] = z;
  }
  w.zones.length = n;
}

export const inRange = dist;
