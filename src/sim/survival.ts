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
  /** Preview of the coming wave: what kind and whose machines. */
  kind: number;
  race: number;
  gates: number[];
  best: number;
  scale: number;
  cleared: number;
}

type Mix = readonly (readonly [string, number, number])[];
export interface WaveKind { name: string; hint: string; from: number; /** Who comes, for each race: unit, weight, first wave in which it appears. */ mix: readonly [Mix, Mix, Mix, Mix]; /** Advice that fits only one race. */ own?: Readonly<Record<number, string>> }
export const WAVES: readonly WaveKind[] = [
  { name: 'Hlídka', hint: 'Lehké stroje, stačí kulomety.', from: 1, mix: [
    [['cvrcek', 3, 1], ['blecha', 2, 2], ['kladivo', 1, 2]],
    [['saranc', 3, 1], ['larva', 2, 2], ['skvor', 1, 2]],
    [['jiskra', 3, 1], ['ametyst', 1, 2]],
    [['krysa', 3, 1], ['plechac', 1, 2]],
  ] },
  { name: 'Obrněná kolona', hint: 'Tanky. Postav dělové věže.', from: 3, mix: [
    [['kladivo', 4, 1], ['kovadlina', 3, 9], ['hmozdir', 1, 5], ['buldok', 1, 21]],
    [['skvor', 4, 1], ['rohac', 3, 9], ['prskavec', 1, 5], ['nosorozik', 1, 21]],
    [['ametyst', 4, 1], ['topaz', 3, 9], ['granat', 0.7, 8], ['diamant', 1, 21]],
    [['plechac', 4, 1], ['kostlivec', 3, 9], ['pohrebak', 0.7, 5], ['drtikol', 1, 21]],
  ], own: { 1: 'Pancéřovaní brouci. Postav dělové věže, ať se nedostanou ke zdi.', 2: 'Tanky se štítem ze světla. Štít padne nejdřív, když pálí všichni na jednoho.', 3: 'Padlé stroje křísí Pohřebák. Sestřel ho jako prvního.' } },
  { name: 'Záplava', hint: 'Desítky lehkých strojů. Pomůže všechno, co zasahuje plochu.', from: 5, mix: [
    [['cvrcek', 4, 1], ['blecha', 4, 1], ['petarda', 1, 7], ['salamandr', 1, 12]],
    [['larva', 4, 1], ['saranc', 4, 1], ['klistek', 1, 7], ['stonozka', 1, 12]],
    [['jiskra', 6, 1], ['druza', 1, 8], ['opal', 1, 12]],
    [['krysa', 7, 1], ['retezak', 1, 9], ['pohrebak', 0.5, 7]],
  ] },
  { name: 'Letka', hint: 'Letadla. Zkontroluj protiletadlovou obranu.', from: 6, mix: [
    [['vazka', 3, 1], ['krkavec', 3, 7], ['lisaj', 0.7, 11], ['srsen', 3, 13], ['cmelak', 1.2, 19], ['sup', 2, 22]],
    [['vosa', 3, 1], ['ovad', 2, 9], ['svetluska', 3, 13], ['trubec', 1.2, 19], ['mura', 2, 22]],
    [['kometa', 4, 1], ['bolid', 2, 9], ['aurora', 3, 13], ['kvazar', 1, 19], ['souhvezdi', 1.2, 22]],
    [['bludicka', 4, 1], ['vrakoplan', 2, 8], ['lucerna', 0.8, 13], ['mrakota', 1.6, 19]],
  ], own: { 1: 'Létající hmyz. Zkontroluj protiletadlovou obranu.', 3: 'Přízraky. Kulky jimi z části proletí, protiletadlové věže stavěj po víc kusech.' } },
  { name: 'Obléhání', hint: 'Dělostřelectvo střílí zdaleka. Vyjeď mu naproti.', from: 8, mix: [
    [['hmozdir', 3, 1], ['kladivo', 2, 1], ['perlik', 3, 12], ['ul', 1.2, 16], ['hrom', 2, 20]],
    [['prskavec', 3, 1], ['skvor', 2, 1], ['stir', 2, 12], ['skarab', 2, 17]],
    [['granat', 3, 1], ['ametyst', 2, 1], ['rubin', 2, 12], ['obsidian', 2, 17]],
    [['dymak', 3, 1], ['plechac', 2, 1], ['harpuna', 2, 11], ['pohrebak', 0.7, 1]],
  ] },
  { name: 'Těžká váha', hint: 'Těžké stroje, někteří přelezou útes.', from: 15, mix: [
    [['golem', 3, 1], ['pavouk', 3, 1], ['kudlanka', 3, 1], ['kovadlina', 2, 1]],
    [['krtonozka', 3, 1], ['sklipkan', 3, 1], ['rohac', 3, 1], ['nosorozik', 1.5, 18]],
    [['topaz', 3, 1], ['druza', 3, 1], ['onyx', 2, 1], ['diamant', 1.5, 18]],
    [['kostlivec', 3, 1], ['slatanina', 3, 1], ['pila', 2, 1], ['umiracek', 1, 18]],
  ], own: { 1: 'Krtonožky se podhrabou i pod zdí. Měj uvnitř zálohu.', 2: 'Těžké krystaly. Některé se po zničení rozpadnou na další.', 3: 'Kostlivci po zničení vstanou ještě jednou.' } },
  { name: 'Nálože', hint: 'Výbušná vozítka. Odstřel je dřív, než dojedou ke zdi.', from: 4, mix: [
    [['petarda', 4, 1], ['cvrcek', 1, 1], ['blecha', 1, 6], ['rosomak', 1, 13]],
    [['klistek', 4, 1], ['larva', 1, 1], ['saranc', 1, 6], ['stonozka', 1, 13]],
    [['opal', 3, 1], ['jiskra', 2, 1], ['onyx', 1, 13]],
    [['retezak', 3, 1], ['krysa', 2, 1], ['pila', 1, 13]],
  ], own: { 1: 'Nafouklá klíšťata, která vybuchnou. Odstřel je dřív, než dolezou ke zdi.', 2: 'Čepele, které skočí rovnou k cíli. Drž obranu pohromadě.', 3: 'Řetězy a pily, které se ženou ke zdi. Odstřel je dřív, než dojedou.' } },
  { name: 'Lovci', hint: 'Rychlá kola a lasery. Drž pohromadě a nenech se obejít.', from: 12, mix: [
    [['rosomak', 4, 1], ['kobra', 2, 1], ['kudlanka', 1, 17], ['namraza', 0.8, 14]],
    [['stonozka', 4, 1], ['sklipkan', 2, 1], ['ovad', 1, 14]],
    [['opal', 4, 1], ['onyx', 2, 1], ['safir', 1, 14]],
    [['retezak', 4, 1], ['harpuna', 2, 1], ['slatanina', 1, 14]],
  ], own: { 1: 'Rychlý hmyz a sítě. Drž pohromadě a nenech se obejít.', 2: 'Skáčou a mrazí. Drž pohromadě a nenech se obejít.', 3: 'Harpuny tahají stroje z řady. Drž je za zdí.' } },
  { name: 'Smíšený útok', hint: 'Všechno najednou.', from: 10, mix: [
    [['kladivo', 3, 1], ['cvrcek', 2, 1], ['srsen', 1, 14], ['kovadlina', 2, 11], ['prubojnik', 1, 14], ['kobra', 1, 15], ['rosomak', 1.5, 12], ['namraza', 0.5, 17], ['stitonos', 0.6, 16], ['golem', 1, 19]],
    [['skvor', 3, 1], ['saranc', 2, 1], ['svetluska', 1, 14], ['rohac', 2, 11], ['stir', 1, 14], ['stonozka', 1.5, 12], ['krtonozka', 1, 15], ['hrobarik', 0.5, 16], ['nosorozik', 1, 19]],
    [['ametyst', 3, 1], ['jiskra', 2, 1], ['aurora', 1, 14], ['topaz', 2, 11], ['rubin', 1, 14], ['druza', 1.5, 12], ['malachit', 0.5, 16], ['diamant', 1, 19]],
    [['plechac', 3, 1], ['krysa', 2, 1], ['bludicka', 1, 14], ['kostlivec', 2, 11], ['rezavec', 1, 14], ['pila', 1, 12], ['pohrebak', 0.8, 6], ['strasak', 0.4, 16], ['drtikol', 1, 19]],
  ] },
  { name: 'Kolos', hint: 'Obří stroj s doprovodem. Drž ho pod palbou všeho, co máš.', from: 10, mix: [
    [['kladivo', 2, 1], ['kovadlina', 3, 1], ['ostnac', 1, 1]],
    [['skvor', 2, 1], ['rohac', 3, 1], ['knezice', 1, 1]],
    [['ametyst', 2, 1], ['topaz', 3, 1], ['beryl', 1, 1]],
    [['plechac', 2, 1], ['kostlivec', 3, 1], ['hrebik', 1, 1]],
  ] },
];
const BOSS: readonly (readonly string[])[] = [['svarog', 'jaga', 'triglav', 'perun', 'veles', 'vodnik', 'stribog', 'radegast'], ['kralovna', 'san', 'martinac'], ['hvezda', 'monolit', 'zula'], ['kostej', 'moloch', 'holandan']];
export const advice = (h: Horde): string => WAVES[h.kind].own?.[h.race] ?? WAVES[h.kind].hint;
/** The last kind is the giant that comes every tenth wave. */
export const KOLOS = WAVES.length - 1;
/** How much bigger the waves of each race are, so that a fortress has the same trouble with all of them. */
const PRESS = [1, 1.12, 1.12, 1.05];
const BREAK = 62;
/** Survival by difficulty: size of waves, seconds before the first one, extra pause, how much later heavy kinds and more gates come, and when machines start to harden. */
export const EASE: readonly { size: number; first: number; gap: number; late: number; hard: number }[] = [
  { size: 0.47, first: 260, gap: 40, late: 2, hard: 32 },
  { size: 0.82, first: 190, gap: 22, late: 1.5, hard: 26 },
  { size: 1.05, first: 145, gap: 12, late: 1.2, hard: 23 },
  { size: 1.5, first: 115, gap: 2, late: 1, hard: 20 },
  { size: 2.2, first: 110, gap: 0, late: 1, hard: 18 },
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

/** Which wave it is, counted from one, and how many there are in all (0: no end). */
export const waveNo = (w: World, h: Horde): [number, number] => [w.cfg.hold ? h.wave - (w.cfg.from ?? 1) + 1 : h.wave, w.cfg.hold ?? 0];

export function newHorde(w: World, pid: number): Horde {
  const h: Horde = { pid, wave: w.cfg.hold ? (w.cfg.from ?? 1) - 1 : 0, next: (w.cfg.hold ? 70 : EASE[w.cfg.diff].first) * TPS, queue: [], kind: 0, race: w.rng.int(4), gates: [0], best: 0, scale: EASE[w.cfg.diff].size, cleared: 0 };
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
  // Somebody else every time, unless the player asked for one race only.
  const who = w.cfg.foe ?? -1;
  h.race = who >= 0 && who < 4 ? who : (h.race + 1 + w.rng.int(3)) % 4;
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
  const me = w.players[h.pid], hold = w.cfg.hold ?? 0;
  if (w.tick >= h.next && !(hold && waveNo(w, h)[0] >= hold)) {
    h.wave++;
    launch(w, h, me);
    w.emit(EK.Wave, 0, 0, 0, h.wave, h.kind, h.race);
    h.next = w.tick + (hold ? 58 + EASE[w.cfg.diff].gap * 0.4 : BREAK + EASE[w.cfg.diff].gap + (h.kind === KOLOS ? 45 : 0) + Math.min(20, h.wave)) * TPS;
    plan(w, h);
  }
  // The last wave is over when nobody of them is left, or when the rest of them lost heart.
  if (hold && waveNo(w, h)[0] >= hold && !h.queue.length && w.tick % 10 === 0 && (w.tick > h.next + 45 * TPS || !w.ents.some(e => e.owner === h.pid && !e.dead && !e.def.wild))) {
    const p = w.players.find(q => q.alive && q.kind !== 'horde');
    if (p) w.finish(p.team);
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
  let budget = grow(n) * h.scale * PRESS[h.race] * (humans > 1 ? 1.75 : 1);
  harden(w, me, n);
  const mix = WAVES[h.kind].mix[h.race].filter(m => n >= 1 + (m[2] - 1) * EASE[w.cfg.diff].late);
  let g = 0;
  if (h.kind === KOLOS) {
    const c = Math.max(1, Math.floor(n / 20) + (h.scale > 1.5 ? 1 : 0));
    for (let i = 0; i < c; i++) {
      const l = BOSS[h.race], b = l[(n / 10 - 1 + i) % l.length];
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
  for (const o of w.ents) if (o.def.hq && o.team !== e.team && !o.dead) {
    const d = dist(o.x, o.y, e.x, e.y);
    if (d < bd) { bd = d; t = o; }
  }
  if (!t) return;
  const o = order(OT.AMove, t.x + ((e.id % 7) - 3) * 0.8, t.y + 3.5);
  o.gx = t.x; o.gy = t.y + 3; o.a = 6;
  e.orders = [o];
  e.dir = e.pdir = 0;
}

