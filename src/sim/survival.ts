// Survival: endless waves against a fortress plateau.
import { cos, dist, sin } from '../core/math.js';
import { DEFS, Def, KEY, Nav, TPS } from './defs.js';
import { baseMods } from './doctrine.js';
import { EK, OT, Player, World, order } from './world.js';

export interface Horde {
  pid: number;
  wave: number;
  /** Tick of the next wave. */
  next: number;
  /** Machines still waiting to enter: [def id, gate]. */
  queue: number[][];
  /** Preview of the coming wave. */
  kind: number;
  gates: number[];
  best: number;
  scale: number;
  cleared: number;
}

export interface WaveKind { name: string; hint: string; from: number; mix: readonly (readonly [string, number, number])[] }
/** mix: unit, weight, first wave in which it appears. */
export const WAVES: readonly WaveKind[] = [
  { name: 'Hlídka', hint: 'Lehké stroje, stačí kulomety.', from: 1, mix: [['cvrcek', 3, 1], ['blecha', 2, 2], ['kladivo', 1, 2]] },
  { name: 'Obrněná kolona', hint: 'Tanky. Postav dělové věže.', from: 3, mix: [['kladivo', 4, 1], ['kovadlina', 3, 9], ['hmozdir', 1, 5], ['buldok', 1, 21]] },
  { name: 'Roj', hint: 'Desítky lehkých strojů. Pomůžou plameny a Bleskojem.', from: 5, mix: [['cvrcek', 4, 1], ['blecha', 4, 1], ['petarda', 1, 7], ['salamandr', 1, 12]] },
  { name: 'Letka', hint: 'Letadla. Zkontroluj protiletadlovou obranu.', from: 6, mix: [['vazka', 3, 1], ['krkavec', 3, 7], ['lisaj', 0.7, 11], ['srsen', 3, 13], ['cmelak', 1.2, 19], ['sup', 2, 22]] },
  { name: 'Obléhání', hint: 'Dělostřelectvo střílí zdaleka. Vyjeď mu naproti.', from: 8, mix: [['hmozdir', 3, 1], ['kladivo', 2, 1], ['perlik', 3, 12], ['ul', 1.2, 16], ['hrom', 2, 20]] },
  { name: 'Mechové', hint: 'Těžké kráčející stroje, někteří přelezou útes.', from: 15, mix: [['golem', 3, 1], ['pavouk', 3, 1], ['kudlanka', 3, 1], ['kovadlina', 2, 1]] },
  { name: 'Nálože', hint: 'Výbušná vozítka. Odstřel je dřív, než dojedou ke zdi.', from: 4, mix: [['petarda', 4, 1], ['cvrcek', 1, 1], ['blecha', 1, 6], ['rosomak', 1, 13]] },
  { name: 'Lovci', hint: 'Rychlá kola a lasery. Drž pohromadě a nenech se obejít.', from: 12, mix: [['rosomak', 4, 1], ['kobra', 2, 1], ['kudlanka', 1, 17], ['namraza', 0.8, 14]] },
  { name: 'Smíšený útok', hint: 'Všechno najednou.', from: 10, mix: [['kladivo', 3, 1], ['cvrcek', 2, 1], ['srsen', 1, 14], ['kovadlina', 2, 11], ['prubojnik', 1, 14], ['kobra', 1, 15], ['rosomak', 1.5, 12], ['namraza', 0.5, 17], ['stitonos', 0.6, 16], ['golem', 1, 19]] },
  { name: 'Kolos', hint: 'Obří stroj s doprovodem. Drž ho pod palbou všeho, co máš.', from: 10, mix: [['kladivo', 2, 1], ['kovadlina', 3, 1], ['ostnac', 1, 1]] },
];
const BOSS = ['svarog', 'jaga', 'triglav', 'perun', 'veles', 'vodnik', 'stribog', 'radegast'];
/** The last kind is the giant that comes every tenth wave. */
export const KOLOS = WAVES.length - 1;
const BREAK = 62;
/** Survival by difficulty: size of waves, seconds before the first one, extra pause, how much later heavy kinds and more gates come, and when machines start to harden. */
export const EASE: readonly { size: number; first: number; gap: number; late: number; hard: number }[] = [
  { size: 0.3, first: 260, gap: 45, late: 2, hard: 40 },
  { size: 0.52, first: 190, gap: 24, late: 1.5, hard: 32 },
  { size: 0.75, first: 145, gap: 12, late: 1.2, hard: 28 },
  { size: 1.15, first: 115, gap: 2, late: 1, hard: 24 },
  { size: 1.8, first: 110, gap: 0, late: 1, hard: 22 },
];
/** Metal value of a wave. Grows with what a decent economy can put up in the same time. */
const grow = (n: number): number => 200 * n + 54 * n * n + 3.1 * n * n * n;

/** Late waves also harden. Rebuilt from the wave number after loading a saved match. */
export function harden(w: World, me: Player, wave: number): void {
  const n = wave - EASE[w.cfg.diff].hard;
  if (n <= 0) return;
  me.m = baseMods();
  me.m.hpV = me.m.hpA = 1 + n * 0.03;
  me.m.dmg = me.m.dmg.map(v => v * (1 + n * 0.015));
}

export function newHorde(w: World, pid: number): Horde {
  const h: Horde = { pid, wave: 0, next: EASE[w.cfg.diff].first * TPS, queue: [], kind: 0, gates: [0], best: 0, scale: EASE[w.cfg.diff].size, cleared: 0 };
  plan(w, h);
  return h;
}

function plan(w: World, h: Horde): void {
  const n = h.wave + 1, q = 1 + (n - 1) / EASE[w.cfg.diff].late;
  if (n % 10 === 0) h.kind = KOLOS;
  else {
    const c: number[] = [];
    for (let i = 0; i < KOLOS; i++) if (q >= WAVES[i].from && i !== h.kind) c.push(i);
    h.kind = n <= 2 || !c.length ? 0 : c[w.rng.int(c.length)];
  }
  const g = [0, 1, 2, 3], k = q < 4 ? 1 : q < 12 ? 1 + w.rng.int(2) : 1 + w.rng.int(4);
  h.gates = [];
  for (let i = 0; i < k; i++) h.gates.push(g.splice(w.rng.int(g.length), 1)[0]);
}

/** Metal for calling a wave early; the long pauses of the easy levels must not turn into a gold mine. */
export const early = (left: number, wave: number): number => Math.round(Math.max(0, Math.min(80, left / TPS)) * (4 + wave));
export function callWave(w: World, h: Horde, p: Player): void {
  const left = h.next - w.tick;
  if (left < 3 * TPS || h.queue.length) return;
  const bonus = early(left, h.wave);
  for (const q of w.players) if (q.team === p.team) q.metal += bonus;
  h.next = w.tick + 1;
}

export function hordeTick(w: World, h: Horde): void {
  if (w.winner >= 0) return;
  const me = w.players[h.pid];
  if (w.tick >= h.next) {
    h.wave++;
    launch(w, h, me);
    w.emit(EK.Wave, 0, 0, 0, h.wave, h.kind);
    h.next = w.tick + (BREAK + EASE[w.cfg.diff].gap + (h.kind === KOLOS ? 45 : 0) + Math.min(20, h.wave)) * TPS;
    plan(w, h);
  }
  // Enter in small groups so the gates do not clog.
  if (h.queue.length && w.tick % 5 === 0) for (let i = 0; i < 7 && h.queue.length; i++) {
    const [id, g] = h.queue.shift()!;
    enter(w, h, id, g);
  }
  // Stragglers get a new order.
  if (w.tick % 100 === 0) for (const e of w.ents) if (e.owner === h.pid && !e.orders.length && e.exit <= 0 && !e.def.wild) send(w, e.id);
}

function launch(w: World, h: Horde, me: Player): void {
  const n = h.wave, humans = w.players.filter(p => p.kind !== 'horde' && p.alive).length;
  let budget = grow(n) * h.scale * (humans > 1 ? 1.75 : 1);
  harden(w, me, n);
  const k = WAVES[h.kind], mix = k.mix.filter(m => n >= 1 + (m[2] - 1) * EASE[w.cfg.diff].late);
  let g = 0;
  if (h.kind === KOLOS) {
    const c = Math.max(1, Math.floor(n / 20) + (h.scale > 1.5 ? 1 : 0));
    for (let i = 0; i < c; i++) {
      const b = BOSS[(n / 10 - 1 + i) % BOSS.length];
      h.queue.push([KEY[b].id, h.gates[i % h.gates.length]]);
    }
    budget *= 0.45;
  }
  let sum = 0;
  for (const m of mix) sum += m[1];
  while (budget > 0 && h.queue.length < 700) {
    let r = w.rng.next() * sum, d: Def = KEY[mix[0][0]];
    for (const m of mix) { r -= m[1]; if (r <= 0) { d = KEY[m[0]]; break; } }
    budget -= d.cost;
    h.queue.push([d.id, h.gates[g++ % h.gates.length]]);
  }
}

function enter(w: World, h: Horde, id: number, gate: number): void {
  const d = DEFS[id], g = w.map.gates[gate], a = w.rng.next() * 6.283, r = w.rng.next() * 3.4;
  let x = g.x + cos(a) * r, y = g.y + sin(a) * r;
  if (d.nav === Nav.Air) { x = g.x; y = g.y; }
  const e = w.spawn(d, h.pid, x, y, 0);
  send(w, e.id);
}

function send(w: World, id: number): void {
  const e = w.byId[id];
  if (!e) return;
  // Head for the closest headquarters.
  let t = null, bd = 1e9;
  for (const o of w.ents) if (o.def.key === 'velitelstvi' && o.team !== e.team && !o.dead) {
    const d = dist(o.x, o.y, e.x, e.y);
    if (d < bd) { bd = d; t = o; }
  }
  if (!t) return;
  const o = order(OT.AMove, t.x + ((e.id % 7) - 3) * 0.8, t.y + 3.5);
  o.gx = t.x; o.gy = t.y + 3; o.a = 6;
  e.orders = [o];
  e.dir = e.pdir = 0;
}

