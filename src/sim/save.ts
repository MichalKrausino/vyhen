// Complete snapshot of a running match as a JSON string. Used for saves and for resynchronising two players.
import { DEFS } from './defs.js';
import { basis } from './gift.js';
import { makeMap } from './map.js';
import { harden } from './survival.js';
import { refreshTree } from './tree.js';
import { Ent, MatchCfg, Player, World } from './world.js';

/** Grows whenever an older battle could not be played on. */
export const V = 7;
const r5 = (v: number): number => v;

/** Entity fields that hold plain numbers or booleans. */
const EF = [
  'id', 'owner', 'team', 'x', 'y', 'z', 'dir', 'spd', 'vx', 'vy', 'hp', 'hpm', 'build', 'morph', 'morphTo', 'mv', 'mx', 'my', 'cap', 'wx', 'wy', 'wt', 'stuck', 'lx', 'ly', 'hx', 'hy', 'eng', 'face',
  'hold', 'xp', 'rank', 'emp', 'sh', 'shm', 'shOff', 'inc', 'prog', 'rep', 'rx', 'ry', 'made', 'charge', 'beam', 'bmx', 'bmy', 'btx', 'bty', 'hit', 'hitBy', 'seen', 'known', 'exit',
  'bx', 'by', 'phase', 'pt', 'born', 'auto', 'size', 'cold', 'numb', 'mom', 'bt', 'since', 'gd', 'gdm', 'dark',
  'ebb', 'rust', 'rusty', 'fat', 'back', 'awe', 'fear', 'load', 'paid', 'lhp', 'fold', 'fx', 'fy', 'fly', 'flyT', 'act',
  'firm', 'brisk', 'swift', 'fierce', 'leech', 'rage', 'veil', 'mire',
] as const;
const WF = ['dir', 'rel', 'bl', 'gap', 'tgt', 'side', 'last', 'ax', 'ay', 'heat'] as const;
const OF = ['t', 'x', 'y', 'gx', 'gy', 'id', 'k', 'v', 'a'] as const;
const PF = ['id', 'team', 'kind', 'name', 'color', 'metal', 'inc', 'spend', 'sup', 'dem', 'eff', 'pop', 'cap', 'xp', 'lvl', 'hero', 'away', 'hs', 'hc', 'auto', 'school', 'race', 'mask', 'draw', 'pre', 'rolls', 'want', 'main', 'side', 'tree', 'tree2', 'got', 'got2', 'devW', 'devA', 'devP', 'devF', 'boost', 'wit', 'alive', 'rate', 'hq', 'mercy', 'sx', 'sy', 'under', 'st', 'ai', 'ac', 'fever', 'reborn', 'deeds', 'top'] as const;

const b64 = (u: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s);
};
const un64 = (s: string): Uint8Array => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/** Pack a 0/1 array into bits. */
const bits = (a: Uint8Array): string => {
  const o = new Uint8Array(Math.ceil(a.length / 8));
  for (let i = 0; i < a.length; i++) if (a[i]) o[i >> 3] |= 1 << (i & 7);
  return b64(o);
};
const unbits = (s: string, a: Uint8Array): void => {
  const o = un64(s);
  for (let i = 0; i < a.length; i++) a[i] = (o[i >> 3] >> (i & 7)) & 1;
};

export function saveWorld(w: World): string {
  const base = makeMap(w.cfg.map), dh: number[] = [];
  for (let i = 0; i < base.ht.length; i++) if (base.ht[i] !== w.map.ht[i]) dh.push(i, w.map.ht[i]);
  const teams = [...new Set(w.players.map(p => p.team))];
  return JSON.stringify({
    V, cfg: w.cfg, tick: w.tick, rng: w.rng.s, next: w.nextId, dh, winner: w.winner, endAt: w.endAt, ore: w.oreUse, vent: w.ventUse,
    pl: w.players.map(p => PF.map(k => p[k])), tu: w.players.map(p => (p.turf ? bits(p.turf) : '')),
    en: w.ents.map(e => [e.def.id, EF.map(k => { const v = e[k]; return typeof v === 'boolean' ? (v ? 1 : 0) : r5(v); }), e.q, e.orders.map(o => OF.map(k => o[k])), e.wp.map(s => WF.map(k => s[k]))]),
    sh: w.shots, wr: w.wrecks, fi: w.fires, zo: w.zones, al: w.alarms, li: w.life, sg: w.sight, wi: w.wind, ho: w.horde, cl: w.clash ?? undefined,
    fog: w.cfg.fog ? teams.map(t => [t, bits(w.fog.exp[t]), bits(w.fog.vis[t])]) : [],
  });
}

export function loadWorld(s: string): World {
  const d = JSON.parse(s) as {
    V: number; cfg: MatchCfg; tick: number; rng: number; next: number; dh: number[]; winner: number; endAt: number; ore: number[]; vent: number[];
    pl: unknown[][]; tu: string[]; en: [number, number[], number[], number[][], number[][]][]; sh: World['shots']; wr: World['wrecks']; fi: World['fires']; zo: World['zones']; al: number[]; li: World['life']; sg: number; wi: number; cl?: World['clash']; ho: World['horde']; fog: [number, string, string][];
  };
  if (d.V !== V) throw new Error('Uložená hra je z jiné verze.');
  const w = new World(d.cfg);
  for (const e of w.ents) if (e.def.b) w.nav.occupy(e.bx, e.by, e.def.w, e.def.h, 0, -1, false);
  w.ents = [];
  w.byId = [];
  for (let i = 0; i < d.dh.length; i += 2) w.map.ht[d.dh[i]] = d.dh[i + 1];
  if (d.dh.length) w.nav.terrain(0, 0, w.map.w - 1, w.map.h - 1);
  w.tick = d.tick;
  w.rng.s = d.rng;
  w.nextId = d.next;
  w.winner = d.winner;
  w.endAt = d.endAt;
  w.oreUse = d.ore;
  w.ventUse = d.vent;
  w.shots = d.sh;
  w.wrecks = d.wr;
  w.fires = d.fi;
  w.zones = d.zo;
  w.alarms = d.al;
  w.life = d.li;
  w.sight = d.sg;
  w.wind = d.wi;
  // Veins that opened during the match are not in the map the seed gives.
  if (d.li) for (let i = 0; i < d.li.veins.length; i += 2) w.map.ores.push({ x: d.li.veins[i], y: d.li.veins[i + 1] });
  w.horde = d.ho;
  if (d.cl) w.clash = d.cl;
  w.players = d.pl.map(a => {
    const p = new Player();
    // Fields added since that battle was saved keep what a new player starts with.
    PF.forEach((k, i) => { if (a[i] !== undefined && a[i] !== null) (p as unknown as Record<string, unknown>)[k] = a[i]; });
    p.m = basis(w, p);
    return p;
  });
  // The ground grows in steps of a second: take it exactly as it was, both players have to see the same.
  d.tu.forEach((t, i) => { if (t) unbits(t, (w.players[i].turf = new Uint8Array(w.map.w * w.map.h))); });
  for (const [di, f, q, or, wp] of d.en) {
    const e = new Ent(DEFS[di]);
    EF.forEach((k, i) => { const v = f[i]; (e as unknown as Record<string, unknown>)[k] = k === 'hold' || k === 'rep' || k === 'dark' || k === 'paid' ? v === 1 : v; });
    e.px = e.x; e.py = e.y; e.pz = e.z; e.pdir = e.dir;
    e.q = q;
    e.orders = or.map(a => ({ t: a[0], x: a[1], y: a[2], gx: a[3], gy: a[4], id: a[5], k: a[6], v: a[7], a: a[8] }));
    e.wp = wp.map(a => ({ dir: a[0], pdir: a[0], rel: a[1], bl: a[2], gap: a[3], tgt: a[4], side: a[5], last: a[6], ax: a[7], ay: a[8], heat: a[9] }));
    w.ents.push(e);
    w.byId[e.id] = e;
    if (e.def.b) w.nav.occupy(e.bx, e.by, e.def.w, e.def.h, e.id, e.team, e.def.gate);
  }
  for (const [t, a, b] of d.fog) { unbits(a, w.fog.exp[t]); unbits(b, w.fog.vis[t]); }
  // Hit points already include the bonuses, so only the multipliers are rebuilt.
  for (const p of w.players) { refreshTree(w, p); w.refreshMods(p); }
  if (w.horde) harden(w, w.players[w.horde.pid], w.horde.wave);
  w.count();
  w.grid();
  w.nav.reset();
  w.evN = 0;
  return w;
}

/** Shrink text with the browser's own gzip when it is available. */
export async function pack(s: string): Promise<string> {
  if (typeof CompressionStream === 'undefined') return 'p' + s;
  const b = await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  return 'z' + b64(new Uint8Array(b));
}
export async function unpack(s: string): Promise<string> {
  if (s[0] === 'p') return s.slice(1);
  return new Response(new Blob([un64(s.slice(1)) as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
