// What the player is doing: selection, armed orders, placing buildings, aiming powers. Shared by touch, mouse, keyboard and HUD.
import type { Camera } from '../render/camera.js';
import type { Scene } from '../render/scene.js';
import { DEFS, Def, KEY, Nav, Site } from '../sim/defs.js';
import { AIDS } from '../sim/aids.js';
import { SKILLS, asks, heroOf } from '../sim/heroes.js';
import { CLOUD_R, NUKE_R, QUAKE_R, STILL_R, SUN_R } from '../sim/supers.js';
import { DOOM_R } from '../sim/undead.js';
import { PATHS, PERKS, RACES } from '../sim/tree.js';
import { C, Ent, OT, wallLine } from '../sim/world.js';
import { S } from '../ui/settings.js';
import type { Rig } from './rig.js';
import type { Session } from './session.js';

export type OrderKind = 'postup' | 'presun' | 'hlidka' | 'doprovod' | 'oprava' | 'rozebrat' | 'vlajka';
export type Mode =
  | { k: 'nic' }
  | { k: 'rozkaz'; o: OrderKind }
  | { k: 'ramecek' }
  | { k: 'signal' }
  /** `id`: a finished building that moves house, or a truck that already carries it; 0 for something new. */
  | { k: 'stavba'; def: Def; x: number; y: number; set: boolean; x0: number; y0: number; line: boolean; why: number; id: number }
  /** Aiming a skill of the commander, or support from orbit when the slot is AID0 or more. */
  | { k: 'um'; slot: number; x: number; y: number; set: boolean }
  | { k: 'zbran'; id: number; x: number; y: number; set: boolean }
  | { k: 'paprsek'; id: number; t: number };
export interface Mark { x: number; y: number; t: number; k: number }

const NIC: Mode = { k: 'nic' };
/** Slots from here on are support from orbit, the ones below are skills of the commander. */
export const AID0 = 10;
/** Keys for it, by what is printed on them. */
export const AID_KEYS: readonly string[] = ['z', 'y', ',', '.'];
export const SUPER_R: Record<string, number> = { morana: NUKE_R, slunovrat: SUN_R, krtek: QUAKE_R, rojnice: CLOUD_R, zatmeni: STILL_R, soud: DOOM_R };
/** Goes along with an army although it may have no gun. */
const serves = (d: Def): boolean => d.weapons.length > 0 || !!(d.heal || d.shield || d.raise || d.awe);
/** Somebody with buildings among his orders. */
const builds = (e: Ent): boolean => e.def.bp > 0 || e.load >= 0;

export class Control {
  readonly sel = new Set<number>();
  readonly groups: number[][] = Array.from({ length: 10 }, () => []);
  mode: Mode = NIC;
  /** Short-lived order markers on the ground. */
  marks: Mark[] = [];
  /** Called with a short text when something cannot be done. */
  say: (t: string) => void = () => {};
  /** Show a place to the partner. */
  signal: (x: number, y: number) => void = () => {};
  /** Interface click feedback. */
  beep: (k: 'vyber' | 'rozkaz' | 'stavba' | 'chyba' | 'klik' | 'utok') => void = () => {};
  private idleAt = 0;
  private sunT = 0;

  constructor(readonly s: Session, readonly cam: Camera, readonly rig: Rig, readonly sc: Scene) {}

  get w(): Session['w'] { return this.s.w; }

  /* ───────────── Selection ───────────── */

  /** Mines and drones look after themselves. */
  mine(e: Ent | undefined): e is Ent { return !!e && !e.dead && e.owner === this.s.me && !e.def.wild; }
  /** Living selected entities. */
  ents(): Ent[] {
    const o: Ent[] = [];
    for (const id of this.sel) { const e = this.w.byId[id]; if (e && !e.dead) o.push(e); }
    return o;
  }
  own(): Ent[] { return this.ents().filter(e => e.owner === this.s.me); }
  units(): Ent[] { return this.own().filter(e => !e.def.b); }
  ids(a: Ent[]): number[] { return a.map(e => e.id); }

  /** Drop the dead and what slipped back into the fog. */
  clean(): void {
    for (const id of this.sel) {
      const e = this.w.byId[id];
      if (!e || e.dead || (e.team !== this.s.team && !this.sc.sees(e, this.s.team))) this.sel.delete(id);
    }
    const m = this.mode;
    // Commands take a moment to arrive in a two-player match, so give the ray time to start.
    if (m.k === 'paprsek') { const e = this.w.byId[m.id]; if (!e || (e.beam <= 0 && this.w.tick - m.t > 30)) this.mode = NIC; }
    if (m.k === 'stavba' && m.set && !m.def.wall) {
      // The spot was taken meanwhile: move on to the next vein, or show that it is occupied.
      if ((m.def.site === Site.Ore || m.def.site === Site.Vent) && this.planned(m.x, m.y)) this.moveBuild(m.x + m.def.w / 2, m.y + m.def.h / 2);
      else m.why = this.check(m.def, m.x, m.y);
    }
    if (m.k === 'zbran') { const e = this.w.byId[m.id]; if (!e || e.charge < 1) this.mode = NIC; }
    if (m.k === 'um' && (m.slot >= AID0 ? (this.s.p.ac[m.slot - AID0] ?? 0) > 0 || !this.s.p.alive : !this.hero() || this.s.p.hc[m.slot] > 0)) this.mode = NIC;
    if (m.k === 'stavba' && m.id) { const e = this.w.byId[m.id]; if (!e || e.dead || (!e.def.b && e.load < 0)) this.mode = NIC; }
    this.marks = this.marks.filter(q => this.w.tick - q.t < 12);
  }
  /** Machines the gesture under way would take. */
  readonly pre = new Set<number>();
  /** The group the kind filters work on: whatever was picked last by hand. */
  base: number[] = [];
  /** What was selected before, for one step back. */
  prev: number[] = []; prevT = -1e9;
  choose(a: Ent[], add = false): void {
    const was = [...this.sel];
    if (!add) this.sel.clear();
    for (const e of a) this.sel.add(e.id);
    // A larger group lost by a stray tap can be brought back.
    if (!add && was.length > 2 && was.some(i => !this.sel.has(i))) { this.prev = was; this.prevT = performance.now(); }
    this.base = [...this.sel];
    if (a.length) this.beep('vyber');
    if (this.mode.k === 'rozkaz') this.mode = NIC;
  }
  clear(): void {
    if (this.sel.size > 2) { this.prev = [...this.sel]; this.prevT = performance.now(); }
    this.sel.clear(); this.base = []; this.mode = NIC;
  }
  /** Back to the selection before the last one. */
  again(): void {
    const a = this.prev.map(i => this.w.byId[i]).filter((e): e is Ent => this.mine(e));
    this.prev = []; this.prevT = -1e9;
    if (a.length) this.choose(a);
  }
  /** Living members of the group behind the filters. */
  basis(): Ent[] { return this.base.map(i => this.w.byId[i]).filter((e): e is Ent => this.mine(e) && !e.def.b); }
  private set(a: Ent[]): void { this.sel.clear(); for (const e of a) this.sel.add(e.id); this.beep('vyber'); }
  /** Filter by kind: first touch leaves only that kind, further ones add or remove kinds. */
  kind(d: Def, out = false): void {
    const b = this.basis(), on = new Set(this.units().map(e => e.def)), all = new Set(b.map(e => e.def)).size === on.size;
    if (out) on.delete(d);
    else if (all) { on.clear(); on.add(d); }
    else if (on.has(d)) on.delete(d);
    else on.add(d);
    this.set(on.size ? b.filter(e => on.has(e.def)) : b);
  }
  seen(o: Ent): boolean { const { cam } = this, p = cam.project(o.x, o.z, o.y); return p[2] > 0 && p[0] > 0 && p[0] < cam.w && p[1] > 0 && p[1] < cam.h; }
  /** Keep only what is on the screen right now. */
  onlySeen(): void { const a = this.units().filter(e => this.seen(e)); if (a.length) this.choose(a); else { this.say('Na obrazovce žádný z nich není.'); this.beep('chyba'); } }
  /** Split the group: every other machine of each kind stays. */
  half(): void { const n = new Map<Def, number>(); this.choose(this.units().filter(e => { const k = n.get(e.def) ?? 0; n.set(e.def, k + 1); return k % 2 === 0; })); }


  /** Entity under a pixel. `r` is the generosity of the finger in pixels. */
  pick(px: number, py: number, r: number): Ent | null {
    const { cam, w, sc } = this, g = this.rig.at(px, py), dpr = this.dpr;
    let best: Ent | null = null, bs = 1e9;
    const strat = cam.scale / dpr < 11.5;
    for (const e of w.ents) {
      if (!sc.sees(e, this.s.team) || e.exit > 0) continue;
      const d = e.def, p = cam.project(e.x, e.z + d.tall * 0.4, e.y);
      if (p[2] < 0) continue;
      let q: number;
      if (d.b && !strat) {
        // Inside the footprint counts, the roof as well.
        const top = cam.project(e.x, e.z + d.tall, e.y), k = (d.w / 2) * cam.scale;
        const on = Math.abs(g.x - e.x) < d.w / 2 + 0.15 && Math.abs(g.y - e.y) < d.h / 2 + 0.15;
        const roof = Math.abs(px - top[0]) < k && py > top[1] - k * 0.5 && py < p[1] + k * 0.6;
        if (!on && !roof) continue;
        q = 40 * dpr + Math.hypot(px - p[0], py - p[1]) * 0.2 + (d.wall ? 14 * dpr : 0);
      } else {
        const R = Math.max(d.r * cam.scale * 1.1, (strat ? 11 : 6) * dpr) + r;
        q = Math.hypot(px - p[0], py - p[1]);
        if (q > R) continue;
        q = (q / R) * 38 * dpr;
        if (e.owner !== this.s.me && e.team === this.s.team) q += 6;
      }
      if (q < bs) { bs = q; best = e; }
    }
    return best;
  }
  dpr = 1;

  /** Fighters first, then builders, then buildings of one kind. */
  private best(all: Ent[]): Ent[] {
    let a = all.filter(e => !e.def.b && serves(e.def));
    if (!a.length) a = all.filter(e => !e.def.b);
    if (!a.length) { a = all.filter(e => e.def.b && !e.def.wall); const k = a[0]?.def; a = a.filter(e => e.def === k); }
    return a;
  }
  /** What a rectangle in backing pixels holds. */
  inBox(x0: number, y0: number, x1: number, y1: number): Ent[] {
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (y1 < y0) [y0, y1] = [y1, y0];
    return this.best(this.w.ents.filter(e => { if (!this.mine(e)) return false; const p = this.cam.project(e.x, e.z + e.def.tall * 0.4, e.y), m = e.def.r * this.cam.scale * 0.5; return p[2] > 0 && p[0] > x0 - m && p[0] < x1 + m && p[1] > y0 - m && p[1] < y1 + m; }));
  }
  /**
   * What a finger painted over or circled. The path is given in map coordinates, so the view may move meanwhile.
   * `r` is the width of the finger in backing pixels.
   */
  inPath(path: readonly number[], r: number): { a: Ent[]; loop: boolean } {
    const n = path.length / 2, q = new Float64Array(path.length);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) { const p = this.cam.project(path[i * 2], 0, path[i * 2 + 1]); q[i * 2] = p[0]; q[i * 2 + 1] = p[1]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const gap = Math.hypot(q[0] - q[n * 2 - 2], q[1] - q[n * 2 - 1]), loop = n > 6 && Math.min(x1 - x0, y1 - y0) > r * 1.6 && gap < Math.hypot(x1 - x0, y1 - y0) * 0.55;
    const a = this.w.ents.filter(e => {
      if (!this.mine(e) || e.exit > 0) return false;
      const p = this.cam.project(e.x, e.z + e.def.tall * 0.35, e.y), R = r + e.def.r * this.cam.scale * 0.7, px = p[0], py = p[1];
      if (p[2] < 0 || px < x0 - R || px > x1 + R || py < y0 - R || py > y1 + R) return false;
      let odd = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ax = q[j * 2], ay = q[j * 2 + 1], bx = q[i * 2], by = q[i * 2 + 1];
        if (loop && ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) odd = !odd;
        if (i === 0) continue;
        const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
        if ((px - ax - dx * t) ** 2 + (py - ay - dy * t) ** 2 < R * R) return true;
      }
      return odd || (n === 1 && (px - q[0]) ** 2 + (py - q[1]) ** 2 < R * R);
    });
    return { a: this.best(a), loop };
  }
  preview(a: Ent[] | null): void { this.pre.clear(); if (a) for (const e of a) this.pre.add(e.id); }
  sameType(e: Ent, all = false): void {
    this.choose(this.w.ents.filter(o => this.mine(o) && o.def === e.def && (all || this.seen(o))));
  }
  army(): number {
    const a = this.w.ents.filter(e => this.mine(e) && !e.def.b && e.exit <= 0 && serves(e.def));
    this.choose(a);
    return a.length;
  }
  /** Buildings of this race appear wherever the player points, nobody has to come. */
  get alone(): boolean { return RACES[this.s.p.race].way !== 'stavi'; }
  /** Its buildings come on trucks and can move house. */
  get wheels(): boolean { return RACES[this.s.p.race].way === 'veze'; }
  idleBuilders(): Ent[] { return this.w.ents.filter(e => this.mine(e) && e.def.bp > 0 && !e.def.b && !e.orders.length && e.exit <= 0); }
  /** Those who live on wrecks and have no gun. */
  scavs(): Ent[] { const k = RACES[this.s.p.race].cast.scav; return k ? this.w.ents.filter(e => this.mine(e) && e.def.key === k && e.exit <= 0) : []; }
  nextIdle(): void {
    if (this.wheels) {
      const a = this.scavs();
      if (!a.length) { this.say('Nemáš žádnou Hyenu. Vyrobí ji Vrakoviště.'); this.beep('chyba'); return; }
      this.choose(a);
      this.say('Pošli je na bojiště. Vraky v okolí si pak najdou samy.');
      return;
    }
    if (this.alone) { this.say('Stavitele nepotřebuješ. Vyber stavbu a ukaž místo ve světle.'); return; }
    let a = this.idleBuilders();
    if (!a.length) a = this.w.ents.filter(e => this.mine(e) && e.def.bp > 0 && !e.def.b);
    if (!a.length) { this.say(RACES[this.s.p.race].say.noWorker); this.beep('chyba'); return; }
    const e = a[this.idleAt++ % a.length];
    this.choose([e]);
    this.rig.jump(e.x, e.y);
  }
  setGroup(n: number, a = this.ids(this.own())): void {
    if (!a.length) return;
    this.groups[n] = a;
    this.beep('klik');
  }
  group(n: number): Ent[] { return this.groups[n].map(id => this.w.byId[id]).filter((e): e is Ent => this.mine(e)); }
  callGroup(n: number, center: boolean): void {
    const a = this.group(n);
    if (!a.length) return;
    this.choose(a);
    if (center) this.centre(a);
  }
  centre(a: Ent[]): void {
    let x = 0, y = 0;
    for (const e of a) { x += e.x; y += e.y; }
    if (a.length) this.rig.jump(x / a.length, y / a.length);
  }

  /* ───────────── Orders ───────────── */

  mark(x: number, y: number, k: number): void { this.marks.push({ x, y, t: this.w.tick, k }); }

  order(o: OrderKind, x: number, y: number, q: boolean, t: Ent | null = null): void {
    const us = this.units(), Q = q ? 1 : 0, X = Math.round(x * 8), Y = Math.round(y * 8);
    if (o === 'vlajka') {
      const f = this.own().filter(e => e.def.b && e.def.builds.length);
      if (f.length) { this.s.send([C.Rally, X, Y, ...this.ids(f)]); this.mark(x, y, 2); this.beep('rozkaz'); }
      return;
    }
    if (!us.length) return;
    const arm = us.filter(e => e.def.weapons.length > 0), soft = us.filter(e => !e.def.weapons.length);
    switch (o) {
      case 'postup':
        // Unarmed machines simply come along.
        this.s.send([C.AMove, Q, X, Y, ...this.ids(us)]);
        this.mark(x, y, arm.length ? 1 : 0);
        this.beep(arm.length ? 'utok' : 'rozkaz');
        break;
      case 'presun': this.s.send([C.Move, Q, X, Y, ...this.ids(us)]); this.mark(x, y, 0); this.beep('rozkaz'); break;
      case 'hlidka': this.s.send([C.Patrol, Q, X, Y, ...this.ids(us)]); this.mark(x, y, 1); this.beep('rozkaz'); break;
      case 'doprovod':
        if (t && t.team === this.s.team) { this.s.send([C.Guard, Q, t.id, ...this.ids(us)]); this.mark(t.x, t.y, 2); this.beep('rozkaz'); }
        else this.say('Vyber vlastní stroj nebo stavbu, kterou mají hlídat.');
        break;
      case 'oprava': {
        const b = us.filter(e => e.def.bp > 0);
        if (t && t.team === this.s.team && b.length) { this.s.send([C.Repair, Q, t.id, ...this.ids(b)]); this.mark(t.x, t.y, 2); this.beep('rozkaz'); }
        else this.say('Vyber poškozený vlastní stroj nebo stavbu.');
        break;
      }
      case 'rozebrat': {
        const b = us.filter(e => e.def.bp > 0);
        if (b.length) { this.s.send([C.Reclaim, Q, X, Y, ...this.ids(b)]); this.mark(x, y, 2); this.beep('rozkaz'); }
        break;
      }
    }
    void soft;
  }

  /** Context order at a pixel. */
  smart(px: number, py: number, q: boolean, how: 'postup' | 'presun', r: number): void {
    const t = this.pick(px, py, r), g = this.rig.at(px, py), us = this.units();
    if (!us.length) { if (this.own().some(e => e.def.b && e.def.builds.length)) this.order('vlajka', g.x, g.y, false); return; }
    const Q = q ? 1 : 0, bl = us.filter(e => e.def.bp > 0);
    if (t && t.team !== this.s.team) {
      const a = us.filter(e => e.def.weapons.length > 0);
      if (a.length) { this.s.send([C.Attack, Q, t.id, ...this.ids(a)]); this.mark(t.x, t.y, 1); this.beep('utok'); }
      const o = us.filter(e => !e.def.weapons.length);
      if (o.length && !bl.length) this.s.send([C.AMove, Q, Math.round(t.x * 8), Math.round(t.y * 8), ...this.ids(o)]);
      return;
    }
    if (t && t.team === this.s.team && !this.sel.has(t.id)) {
      if (bl.length && (t.build < 1 || t.hp < t.hpm - 1)) { this.order('oprava', t.x, t.y, q, t); return; }
      this.order('doprovod', t.x, t.y, q, t);
      return;
    }
    if (bl.length && bl.length === us.length) {
      const wr = this.w.wrecks.find(v => Math.hypot(v.x - g.x, v.y - g.y) < 1.4);
      if (wr) { this.order('rozebrat', wr.x, wr.y, q); return; }
    }
    this.order(how, g.x, g.y, q);
  }

  /** Armed order (button or key first, then a place). */
  finishOrder(px: number, py: number, q: boolean, r: number): void {
    if (this.mode.k !== 'rozkaz') return;
    const o = this.mode.o, g = this.rig.at(px, py), t = this.pick(px, py, r);
    if (o === 'postup' && t && t.team !== this.s.team) this.smart(px, py, q, 'postup', r);
    else this.order(o, g.x, g.y, q, t);
    if (!q) this.mode = NIC;
  }
  /** Order given on the minimap. */
  orderAt(x: number, y: number, q: boolean, how: 'postup' | 'presun'): void {
    const o: OrderKind = this.mode.k === 'rozkaz' ? this.mode.o : how;
    this.order(o === 'doprovod' || o === 'oprava' ? how : o, x, y, q);
    if (this.mode.k === 'rozkaz' && !q) this.mode = NIC;
  }
  arm(o: OrderKind): void {
    this.mode = this.mode.k === 'rozkaz' && this.mode.o === o ? NIC : { k: 'rozkaz', o };
    this.beep('klik');
  }
  stop(): void { const a = this.own(); if (a.length) { this.s.send([C.Stop, ...this.ids(a)]); this.beep('klik'); } }
  hold(): void { const a = this.units(); if (a.length) { this.s.send([C.Hold, ...this.ids(a)]); this.beep('klik'); } }

  /* ───────────── Building ───────────── */

  /** Why a building cannot be started, or an empty string. */
  locked(d: Def): string {
    const p = this.s.p;
    if (this.w.allowed(p, d)) return '';
    const at = RACES[p.race].base.findIndex(b => b.includes(d.key)), in_ = PATHS.filter(q => q.race === p.race && (q.root.open.includes(d.key) || q.rows.some(r => r.some(i => PERKS[i].open.includes(d.key))))).map(q => q.name);
    return at > 0 ? 'Otevře se na ' + (at + 1) + '. stupni základny.' : in_.length ? 'Odemyká se ve Vývoji, směr ' + in_.join(' nebo ') + '.' : 'Tohle tvoje rasa nestaví.';
  }
  startBuild(d: Def, now: { x: number; y: number } | null = null): void {
    const why = this.locked(d);
    if (why) { this.say(why); this.beep('chyba'); return; }
    if (!this.alone && !this.w.ents.some(e => this.mine(e) && e.def.bp > 0 && !e.def.b)) { this.say(RACES[this.s.p.race].say.noWorker); this.beep('chyba'); return; }
    this.mode = { k: 'stavba', def: d, x: 0, y: 0, set: false, x0: 0, y0: 0, line: false, why: 0, id: 0 };
    this.beep('klik');
    if (now) { this.moveBuild(now.x, now.y); this.mode.set = true; }
  }
  /** Ask where a building shall move, or where a truck shall put down its load. */
  startMove(e: Ent): void {
    if (!this.mine(e) || (e.def.b ? !this.wheels || e.def.hq || e.def.wall || e.build < 1 : e.load < 0)) return;
    this.mode = { k: 'stavba', def: e.def.b ? e.def : DEFS[e.load], x: 0, y: 0, set: false, x0: 0, y0: 0, line: false, why: 0, id: e.id };
    this.beep('klik');
  }
  /** Snap the preview to the grid, or to the nearest free ore or vent. */
  moveBuild(gx: number, gy: number): void {
    const m = this.mode;
    if (m.k !== 'stavba') return;
    const d = m.def, w = this.w;
    let x = Math.round(gx - d.w / 2), y = Math.round(gy - d.h / 2);
    if (d.site === Site.Ore || d.site === Site.Vent) {
      const a = d.site === Site.Ore ? w.map.ores : w.map.vents, use = d.site === Site.Ore ? w.oreUse : w.ventUse;
      let bd = 1e9;
      const exp = w.fog.exp[this.s.team];
      a.forEach((o, i) => {
        const known = !w.cfg.fog || exp[Math.floor(o.y) * w.map.w + Math.floor(o.x)] > 0;
        const q = Math.hypot(o.x - gx, o.y - gy) + (use[i] || this.planned(o.x - d.w / 2, o.y - d.h / 2) ? 500 : 0) + (known ? 0 : 1000);
        if (q < bd) { bd = q; x = Math.round(o.x - d.w / 2); y = Math.round(o.y - d.h / 2); }
      });
    }
    m.x = x; m.y = y;
    if (!m.line) { m.x0 = x; m.y0 = y; }
    m.why = this.check(d, x, y);
  }
  /** Is somebody already on the way to build here? */
  private planned(x: number, y: number): boolean {
    for (const e of this.w.ents) if (this.mine(e) && builds(e)) for (const o of e.orders) if (o.t === OT.Build && Math.abs(o.x - x) < 1 && Math.abs(o.y - y) < 1) return true;
    return false;
  }
  private check(d: Def, x: number, y: number): number {
    const id = this.mode.k === 'stavba' ? this.mode.id : 0, why = this.w.canPlace(d, x, y, this.s.me, id);
    // A truck drives into the dark and looks when it gets there.
    if (why && !(why === 4 && this.wheels)) return why;
    for (const e of this.w.ents) if (this.mine(e) && builds(e) && e.id !== id) for (const o of e.orders) if (o.t === OT.Build) {
      const q = DEFS[o.k], g = d.wall || q.wall ? 0 : Math.min(1, d.w > 1 && q.w > 1 ? 1 : 0);
      if (x < o.x + q.w + g && x + d.w + g > o.x && y < o.y + q.h + g && y + d.h + g > o.y) return 3;
    }
    return 0;
  }
  readonly WHY = ['', 'Tady je terén moc strmý nebo mokrý.', 'Stojí jen na žíle nebo průduchu.', 'Místo je obsazené.', 'Sem ještě nevidíš.', 'Tady není vosk. Rozšíří ho Voskovka.', 'Obelisk sešleš jen tam, kam zrovna vidíš.'];
  whyText(m: Mode): string {
    if (m.k !== 'stavba' || !m.why) return '';
    if (m.why === 1 && m.def.site === Site.Water) return this.w.slag ? 'Na strusce lodě nejezdí.' : 'Musí stát na vodě u břehu.';
    if (m.why === 2) return m.def.site === Site.Vent ? 'Stojí jen na horkém průduchu.' : 'Stojí jen na rudné žíle.';
    return m.why === 5 ? RACES[this.s.p.race].say.turf : this.WHY[m.why];
  }

  /** Builders for a job: the selected ones, otherwise the closest free one. */
  private crew(d: Def, x: number, y: number): Ent[] {
    const s = this.units().filter(e => e.def.builds.includes(d.key));
    if (s.length) return s;
    const a = this.w.ents.filter(e => this.mine(e) && !e.def.b && e.def.builds.includes(d.key) && e.exit <= 0);
    const cost = (e: Ent): number => Math.hypot(e.x - x, e.y - y) / e.def.speed + e.orders.length * 9 - e.def.bp * 2;
    a.sort((p, q) => cost(p) - cost(q));
    return a.slice(0, d.cost >= 500 ? 2 : 1);
  }
  /** Order the previewed building. Keeps the tool in hand when `more`. */
  confirmBuild(more: boolean): boolean {
    const m = this.mode;
    if (m.k !== 'stavba') return false;
    const d = m.def, s = this.w;
    if (d.wall) {
      const cells = wallLine(m.x0, m.y0, m.x, m.y).filter(([x, y]) => s.canPlace(d, x, y, this.s.me) === 0);
      if (!cells.length) { this.say(this.whyText(m) || 'Tady zeď stát nemůže.'); this.beep('chyba'); return false; }
      const c = this.alone ? [] : this.crew(d, m.x, m.y), busy = c.some(e => e.orders.some(o => o.t === OT.Build));
      if (!c.length && !this.alone) return false;
      this.s.send([C.Wall, busy ? 1 : 0, d.id, m.x0, m.y0, m.x, m.y, ...this.ids(c)]);
      m.line = false; m.set = false; m.x0 = m.x; m.y0 = m.y;
      this.beep('stavba');
      return true;
    }
    m.why = this.check(d, m.x, m.y);
    if (m.why) { this.say(this.whyText(m)); this.beep('chyba'); return false; }
    if (m.id) {
      const e = this.w.byId[m.id];
      if (this.mine(e)) this.s.send(e.def.b ? [C.Pack, m.x, m.y, e.id] : [C.Build, 0, d.id, m.x, m.y, e.id]);
      this.beep('stavba');
      this.mode = NIC;
      return true;
    }
    const c = this.alone ? [] : this.crew(d, m.x + d.w / 2, m.y + d.h / 2);
    if (!c.length && !this.alone) { this.say('Žádný volný stavitel to neumí postavit.'); return false; }
    const busy = c.some(e => e.orders.some(o => o.t === OT.Build));
    this.s.send([C.Build, busy ? 1 : 0, d.id, m.x, m.y, ...this.ids(c)]);
    this.beep('stavba');
    if (!more) this.mode = NIC;
    return true;
  }

  /* ───────────── The commander and superweapons ───────────── */

  hero(): Ent | undefined { return heroOf(this.w, this.s.p); }
  /** Select the commander; once more, and the camera goes to him. */
  callHero(): void {
    const e = this.hero();
    if (!e) { this.say(this.away()); this.beep('chyba'); return; }
    if (this.sel.size === 1 && this.sel.has(e.id)) { this.rig.jump(e.x, e.y); this.beep('klik'); return; }
    this.choose([e]);
    if (!this.seen(e)) this.rig.jump(e.x, e.y);
  }
  private away(): string { const p = this.s.p; return p.away > 0 ? 'Velitel se vrátí za ' + Math.ceil(p.away / 20) + '\u00a0s.' : 'Velitel je pryč.'; }

  /** Pressed the button of a skill. Whatever needs no place happens at once. */
  startSkill(slot: number): boolean {
    if (slot >= AID0) return this.startAid(slot - AID0);
    const p = this.s.p, k = SKILLS[p.hs[slot]];
    if (!k || k.how === 'aura') return false;
    if (!this.hero()) { this.say(this.away()); this.beep('chyba'); return false; }
    if (p.hc[slot] > 0) { this.say(k.name + ' bude za ' + Math.ceil(p.hc[slot] / 20) + '\u00a0s.'); this.beep('chyba'); return false; }
    if (k.how === 'sam') { this.s.send([C.Power, slot, 0, 0]); this.mode = NIC; this.beep('utok'); return true; }
    this.mode = this.mode.k === 'um' && this.mode.slot === slot ? NIC : { k: 'um', slot, x: 0, y: 0, set: false };
    this.beep('klik');
    return true;
  }
  /** The same for support from orbit. */
  private startAid(i: number): boolean {
    const p = this.s.p, a = AIDS[p.gift.aid?.[i] ?? ''], slot = AID0 + i;
    if (!a || !p.alive) return false;
    if ((p.ac[i] ?? 0) > 0) { this.say(a.name + ' bude za ' + Math.ceil(p.ac[i] / 20) + '\u00a0s.'); this.beep('chyba'); return false; }
    if (a.how === 'sam') { this.s.send([C.Aid, i, 0, 0]); this.mode = NIC; this.beep('utok'); return true; }
    this.mode = this.mode.k === 'um' && this.mode.slot === slot ? NIC : { k: 'um', slot, x: 0, y: 0, set: false };
    this.beep('klik');
    return true;
  }
  /** Leave a skill to him, or take it back. */
  autoSkill(slot: number): void { const on = !(this.s.p.auto & (1 << slot)); this.s.send([C.Auto, slot, on ? 1 : 0]); this.beep('klik'); }
  /** Something to choose for him? */
  asks(): number { return asks(this.s.p); }
  startSuper(id: number): void {
    const e = this.w.byId[id];
    if (!this.mine(e) || !e.def.sup || e.def.sup === 'destnik') return;
    if (e.beam > 0) { this.mode = { k: 'paprsek', id, t: this.w.tick }; return; }
    if (e.charge < 1) { this.say('Zbraň se ještě nabíjí.'); this.beep('chyba'); return; }
    this.mode = this.mode.k === 'zbran' && this.mode.id === id ? NIC : { k: 'zbran', id, x: 0, y: 0, set: false };
    this.beep('klik');
  }
  aimR(): number {
    const m = this.mode;
    if (m.k === 'um') return (m.slot >= AID0 ? AIDS[this.s.p.gift.aid?.[m.slot - AID0] ?? ''] : SKILLS[this.s.p.hs[m.slot]])?.r ?? 3;
    if (m.k === 'zbran') return SUPER_R[this.w.byId[m.id]?.def.sup ?? ''] ?? 5;
    return 0;
  }
  moveAim(x: number, y: number): void { const m = this.mode; if (m.k === 'um' || m.k === 'zbran') { m.x = x; m.y = y; } }
  fire(): void {
    const m = this.mode;
    if (m.k === 'um') {
      this.s.send([m.slot >= AID0 ? C.Aid : C.Power, m.slot >= AID0 ? m.slot - AID0 : m.slot, Math.round(m.x * 8), Math.round(m.y * 8)]);
      this.mode = NIC;
      this.beep('utok');
    } else if (m.k === 'zbran') {
      const e = this.w.byId[m.id];
      this.s.send([C.Super, m.id, Math.round(m.x * 8), Math.round(m.y * 8)]);
      this.mode = e?.def.sup === 'slunovrat' ? { k: 'paprsek', id: m.id, t: this.w.tick } : NIC;
      this.beep('utok');
    }
  }
  /** Steer the orbital ray; at most eight times a second. */
  steer(x: number, y: number): void {
    const m = this.mode;
    if (m.k !== 'paprsek' || this.w.tick - this.sunT < 3) return;
    this.sunT = this.w.tick;
    this.s.send([C.Super, m.id, Math.round(x * 8), Math.round(y * 8)]);
  }
  cancel(): boolean {
    if (this.mode.k === 'nic') return false;
    if (this.mode.k === 'paprsek') return false;
    this.mode = NIC;
    this.beep('klik');
    return true;
  }

  /* ───────────── What the scene should draw ───────────── */

  ghosts(): { def: Def; x: number; y: number; ok: boolean }[] | null {
    const m = this.mode;
    if (m.k !== 'stavba' || !m.set) return null;
    if (m.def.wall) return wallLine(m.x0, m.y0, m.x, m.y).map(([x, y]) => ({ def: m.def, x, y, ok: this.w.canPlace(m.def, x, y, this.s.me) === 0 }));
    return [{ def: m.def, x: m.x, y: m.y, ok: m.why === 0 }];
  }
  /** Buildings the selected builders still have to put up. */
  plans(): { def: Def; x: number; y: number }[] {
    const o: { def: Def; x: number; y: number }[] = [];
    for (const e of this.w.ents) if (this.mine(e) && builds(e)) for (const q of e.orders) if (q.t === OT.Build && o.length < 60 && !o.some(p => p.x === q.x && p.y === q.y)) {
      const c = Math.floor(q.y + 0.5) * this.w.map.w + Math.floor(q.x + 0.5);
      if (!this.w.nav.occ[c]) o.push({ def: DEFS[q.k], x: q.x, y: q.y });
    }
    return o;
  }
  /** Where the selected folding buildings are going. */
  rallies(): { x: number; y: number }[] { return this.own().filter(e => e.rx >= 0).map(e => ({ x: e.rx, y: e.ry })); }
  tapMode(): 'postup' | 'presun' { return this.units().some(e => e.def.weapons.length > 0) ? S.tap : 'presun'; }
}
export { NIC, Nav };
