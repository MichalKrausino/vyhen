// Commanders: one for every race. He fights in the front line, learns from every enemy that falls, chooses what he can do,
// and when he goes down, he comes back after a while.
import { atan2, clamp, cos, dist, sin } from '../core/math.js';
import { addFire, area, outage } from './combat.js';
import { DEFS, Dmg, KEY, Nav, Proj, TPS } from './defs.js';
import type { Player, Wreck } from './world.js';
import { EK, Ent, Note, OT, World, order } from './world.js';
import type { Zone } from './doctrine.js';
import { STAY, WAKE, able, hook, rise, stain } from './undead.js';

/** Slots: 0 what he can do from the start, 1 second skill, 2 what he does for everybody around him, 3 the greatest one. */
export interface Skill {
  id: number; key: string; race: number; slot: number; name: string; short: string; desc: string;
  /** 'sam' around himself, 'misto' at a place he is told, 'aura' all the time. */
  how: 'sam' | 'misto' | 'aura';
  cd: number; range: number; r: number;
}
const list: Skill[] = [];
const S = (race: number, slot: number, key: string, name: string, short: string, how: Skill['how'], cd: number, range: number, r: number, desc: string): void => { list.push({ id: list.length, key, race, slot, name, short, desc, how, cd, range, r }); };

S(0, 0, 'uder', 'Úder bucharem', 'Úder', 'sam', 17, 0, 4.2, 'Udeří do země. Co stojí do čtyř polí kolem něj, to zraní a na chvíli ochromí.');
S(0, 1, 'vyhen', 'Polní výheň', 'Výheň', 'misto', 55, 14, 7, 'Rozpálí výheň, která dvanáct vteřin opravuje stroje i stavby v kruhu.');
S(0, 1, 'pancire', 'Žhavé pancíře', 'Pancíře', 'sam', 48, 0, 8.5, 'Na deset vteřin zpevní všechno kolem sebe: stroje i stavby vydrží o třetinu víc.');
S(0, 2, 'rytmus', 'Rytmus bucharu', 'Rytmus', 'aura', 0, 0, 9, 'Stroje kolem něj střílejí o 15 % rychleji.');
S(0, 2, 'dilna', 'Dílna v zádech', 'Dílna', 'aura', 0, 0, 9, 'Stroje kolem něj se samy opravují, i když zrovna bojují.');
S(0, 3, 'nalet', 'Kobercový nálet', 'Nálet', 'misto', 105, 26, 3, 'Bombardéry vysypou pás bomb směrem od tvé základny.');
S(0, 3, 'tavba', 'Tavba', 'Tavba', 'misto', 105, 17, 5.4, 'Roztaví zem. Láva dvanáct vteřin pálí stroje i stavby, které v ní stojí.');

S(1, 0, 'skok', 'Skok', 'Skok', 'misto', 13, 12, 3, 'Skočí až na dvanáct polí. Kam dopadne, tam všechno zraní a zpomalí.');
S(1, 1, 'snuska', 'Snůška', 'Snůška', 'misto', 42, 10, 3, 'Ze země se vyhrabe deset Sarančat a půl minuty bojuje po jeho boku.');
S(1, 1, 'past', 'Písečná past', 'Past', 'misto', 40, 11, 5.5, 'Udělá v zemi trychtýř. Sedm vteřin stahuje nepřátele doprostřed a hryže je.');
S(1, 2, 'smecka', 'Smečka', 'Smečka', 'aura', 0, 0, 9, 'Druhy kolem něj běhají o 15 % rychleji a koušou o 12 % víc.');
S(1, 2, 'krev', 'Krvelačnost', 'Krev', 'aura', 0, 0, 9, 'On i druhy kolem něj se hojí z každé rány, kterou dají.');
S(1, 3, 'hlad', 'Hlad', 'Hlad', 'sam', 75, 0, 3, 'Deset vteřin útočí dvakrát rychleji, běží o třetinu rychleji a každá rána ho hojí.');
S(1, 3, 'mracno', 'Mračno', 'Mračno', 'misto', 110, 20, 5.4, 'Zavolá mrak hmyzu, který dvanáct vteřin hryže všechno pod sebou i ve vzduchu.');

S(2, 0, 'prulet', 'Průlet světlem', 'Průlet', 'misto', 13, 11, 2.9, 'Zmizí a objeví se až o jedenáct polí dál. Na obou místech vybuchne světlo.');
S(2, 1, 'klenba', 'Světelná klenba', 'Klenba', 'misto', 60, 13, 6, 'Rozprostře kopuli, která čtrnáct vteřin zadržuje střely.');
S(2, 1, 'odrazy', 'Zrcadlení', 'Odrazy', 'sam', 46, 0, 3, 'Rozdělí se na tři odrazy, které dvacet vteřin bojují s ním.');
S(2, 2, 'zare', 'Záře', 'Záře', 'aura', 0, 0, 9, 'Štíty strojů kolem něj se dobíjejí i pod palbou.');
S(2, 2, 'ohnisko', 'Ohnisko', 'Ohnisko', 'aura', 0, 0, 9, 'Stroje kolem něj zraňují o 15 % víc.');
S(2, 3, 'nova', 'Supernova', 'Nova', 'misto', 105, 17, 6.3, 'Světlo se dvě vteřiny sbírá na jednom místě a pak vybuchne. Štíty shodí celé.');
S(2, 3, 'cas', 'Zastavený čas', 'Čas', 'misto', 115, 15, 6, 'Na sedm vteřin v kruhu ztuhne všechno, co je proti tobě.');

S(3, 0, 'hak', 'Hák na řetězu', 'Hák', 'misto', 12, 11.5, 2.6, 'Přitáhne nepřátelský stroj až z jedenácti polí, zraní ho a nechá rezivět.');
S(3, 1, 'vstavejte', 'Vstávejte', 'Vstávejte', 'misto', 48, 12, 6, 'Postaví na nohy až šest vraků v kruhu, tvých i nepřátelských.');
S(3, 1, 'mlha', 'Mlha nad řekou', 'Mlha', 'misto', 48, 12, 6.5, 'Deset vteřin leží na bojišti mlha. Tvoje stroje v ní schytají jen polovinu ran.');
S(3, 2, 'prevozne', 'Převozné', 'Převozné', 'aura', 0, 0, 12, 'Z každého stroje, který padne v jeho blízkosti, dostaneš kov a on se zahojí.');
S(3, 2, 'dech', 'Dech rzi', 'Dech', 'aura', 0, 0, 7.5, 'Nepřátelé v jeho blízkosti pořád rezivějí.');
S(3, 3, 'lod', 'Loď mrtvých', 'Loď', 'misto', 105, 22, 2.2, 'Vypluje od něj přízračná loď, projede vším, co má v cestě, a za sebou křísí vraky.');
S(3, 3, 'umrlcizvon', 'Zádušní zvon', 'Zvon', 'sam', 85, 0, 9.5, 'Deset vteřin nepřátelé kolem něj sotva střílejí a všechny je žere rez.');

export const SKILLS: readonly Skill[] = list;
export const SKILL_ID: Readonly<Record<string, number>> = Object.fromEntries(list.map(s => [s.key, s.id]));
/** The commander of every race, and what he may learn in every slot. */
export const HEROES: readonly { key: string; can: readonly (readonly number[])[] }[] = ['hutmistr', 'mravkolev', 'svetlonos', 'prevoznik'].map((key, race) => ({
  key, can: [0, 1, 2, 3].map(slot => list.filter(s => s.race === race && s.slot === slot).map(s => s.id)),
}));

/** Metal value of fallen enemies needed for every level, and the level that opens a slot. */
export const LEVELS: readonly number[] = [1500, 7000, 20000, 46000, 92000];
export const TOP = LEVELS.length + 1;
export const OPENS: readonly number[] = [1, 2, 3, 5];
/** Level on which this player's commander fills a slot. */
export const opens = (p: Player, i: number): number => (i === 3 && p.gift.early ? 3 : OPENS[i]);
/** Slots 4 and 5 hold the other skill of the second level and the other aura, for a commander who does not have to choose. */
export const SLOTS = 6;
const AURAS = [2, 5] as const;
/** Does his commander know this? */
export const knows = (p: Player, id: number): boolean => p.hs.includes(id);
/** What the other levels bring. */
export const GIFT: Readonly<Record<number, string>> = { 4: 'Všechny jeho schopnosti zesílily.', 6: 'Je na vrcholu. Schopnosti zesílily podruhé.' };

/** Strength of a commander on this level against the first one. */
export const heroHp = (lvl: number): number => 1 + 0.34 * (lvl - 1);
export const heroDmg = (lvl: number): number => 1 + 0.24 * (lvl - 1);
/** Strength of his skills. */
export const might = (p: Player): number => (1 + (p.lvl >= 4 ? 0.3 : 0) + (p.lvl >= 6 ? 0.3 : 0)) * p.m.heroK;
export const pauseOf = (p: Player, s: Skill): number => s.cd * (p.lvl >= 4 ? 0.9 : 1) * (p.lvl >= 6 ? 0.9 : 1) * p.m.heroCd * TPS;
/** Seconds he is away after he falls. */
export const awayFor = (p: Player): number => (22 + 7 * p.lvl) * p.m.heroBack;

/** Slot that waits for a choice, or -1. */
export function asks(p: Player): number {
  for (let i = 1; i < 4; i++) if (p.hs[i] < 0 && p.lvl >= opens(p, i)) return i;
  return -1;
}
export const heroOf = (w: World, p: Player): Ent | undefined => (p.hero ? w.byId[p.hero] : undefined);

/** He steps out in front of the headquarters. */
export function arrive(w: World, p: Player): void {
  const hq = w.byId[p.home] ?? w.ents.find(e => e.owner === p.id && e.def.hq);
  if (!hq || !p.alive) return;
  const d = KEY[HEROES[p.race].key], a = atan2(w.map.h / 2 - hq.y, w.map.w / 2 - hq.x), R = hq.def.w / 2 + 2.6;
  const e = w.spawn(d, p.id, hq.x + cos(a) * R, hq.y + sin(a) * R, a);
  p.st.made--;
  p.hero = e.id;
  p.away = 0;
  for (let i = 0; i < p.hc.length; i++) p.hc[i] = Math.min(p.hc[i], 4 * TPS);
  w.emit(EK.Hero, e.x, e.y, e.z, 0, p.lvl, e.id, p.id);
}

/** He has fallen. Called when the entity dies. */
export function fallen(w: World, t: Ent): void {
  const p = w.players[t.owner];
  if (p.hero !== t.id) return;
  p.hero = 0;
  p.away = Math.round(awayFor(p) * TPS);
  w.emit(EK.Hero, t.x, t.y, t.z, 1, p.lvl, t.id, p.id);
}

/** Experience for a fallen enemy: more when the commander is there. */
export function learn(w: World, p: Player, t: Ent, val: number): void {
  const h = heroOf(w, p);
  p.xp += val * (h && dist(h.x, h.y, t.x, t.y) < 16 ? 1.25 : 0.75) * p.m.heroXp * p.school;
}

/** The ferryman takes his fee from everybody who falls near him. */
export function fee(w: World, t: Ent, val: number): void {
  if (t.def.b || t.ebb > 0 || t.def.wild) return;
  for (const p of w.players) {
    if (p.race !== 3 || !p.hero || !knows(p, SKILL_ID.prevozne)) continue;
    const h = w.byId[p.hero], s = SKILLS[SKILL_ID.prevozne];
    if (!h || h === t || dist(h.x, h.y, t.x, t.y) > s.r) continue;
    const m = val * 0.13 * might(p);
    p.metal += m; p.st.metal += m;
    h.hp = Math.min(h.hpm, h.hp + h.hpm * 0.035);
    w.emit(EK.Soul, t.x, t.y, t.z, t.def.id, 1, h.id, p.id);
  }
}

/* ───────────── Skills ───────────── */

/** A player presses the button, or the computer decides. */
export function useSkill(w: World, p: Player, slot: number, x: number, y: number): void {
  const e = heroOf(w, p), s = SKILLS[p.hs[slot]];
  if (!e || !s || s.how === 'aura' || p.hc[slot] > 0) return;
  if (s.how === 'sam') { if (e.emp <= 0 && e.fly <= 0) act(w, p, e, slot, e.x, e.y); return; }
  x = clamp(x, 2, w.map.w - 2); y = clamp(y, 2, w.map.h - 2);
  // He first walks up to where he can reach it.
  const o = order(OT.Cast, x, y, 0, slot);
  if (dist(e.x, e.y, x, y) <= s.range && e.emp <= 0 && e.fly <= 0) act(w, p, e, slot, x, y);
  else { if (e.orders[0]?.t === OT.Cast) e.orders.shift(); e.orders.unshift(o); e.eng = 0; e.wt = -99; e.stuck = 0; }
}

/** On his way to cast. True when it is done or makes no sense any more. */
export function casting(w: World, e: Ent, slot: number, x: number, y: number): boolean {
  const p = w.players[e.owner], s = SKILLS[p.hs[slot]];
  if (p.hero !== e.id || !s || p.hc[slot] > 0) return true;
  if (dist(e.x, e.y, x, y) > s.range * 0.96) return false;
  act(w, p, e, slot, x, y);
  return true;
}

const foes = (w: World, team: number, x: number, y: number, r: number, f: (o: Ent, g: number) => void): void => {
  for (const o of w.around(x, y, r + 4.3)) { if (o.dead || o.team === team) continue; const g = w.edge(o, x, y); if (g <= r) f(o, g); }
};
const friends = (w: World, team: number, x: number, y: number, r: number, f: (o: Ent) => void): void => {
  for (const o of w.around(x, y, r + 3)) if (!o.dead && o.team === team && o.build >= 1 && w.edge(o, x, y) <= r) f(o);
};
const flies = (e: Ent): boolean => e.def.nav === Nav.Air && !e.def.b;
const zone = (w: World, p: Player, k: Zone['k'], x: number, y: number, r: number, sec: number, a: number, n: number, hp = 1): void => {
  const t = Math.round(sec * TPS);
  w.zones.push({ k, x, y, r, t, t0: t, owner: p.id, team: p.team, hp, a, n });
};
/** Machines that fight along for a while and then vanish. */
function summon(w: World, p: Player, key: string, x: number, y: number, dir: number, sec: number, k: number, to: [number, number]): Ent | null {
  const d = KEY[key], q = w.nav.nearest(x, y, d.nav, p.team, 5);
  if (!q) return null;
  const e = w.make(d, p.id, q.x, q.y, dir);
  e.hp = e.hpm = e.hpm * k;
  e.gd = e.gdm = e.gdm * k;
  e.mom = -1;
  e.ebb = e.hp / (sec * TPS);
  const o = order(OT.AMove, to[0], to[1]);
  o.a = 3;
  e.orders.push(o);
  return e;
}

/** The enemy machine the hook goes for: the dearest one next to the place that was pointed at. */
export function prey(w: World, team: number, x: number, y: number, r: number): Ent | null {
  let best: Ent | null = null, bv = 0;
  for (const o of w.around(x, y, r + 1.5)) {
    if (o.dead || o.team === team || o.def.b || o.def.wild || flies(o) || !(o.seen & (1 << team))) continue;
    const v = (o.def.cost + 60) / (1 + dist(o.x, o.y, x, y)) * (o.def.giant ? 0.3 : 1);
    if (v > bv) { bv = v; best = o; }
  }
  return best;
}

function act(w: World, p: Player, e: Ent, slot: number, x: number, y: number): void {
  const s = SKILLS[p.hs[slot]], k = might(p), a = dist(e.x, e.y, x, y) > 0.3 ? atan2(y - e.y, x - e.x) : e.dir;
  let ex = x, ey = y;
  switch (s.key) {
    case 'uder':
      outage(w, x, y, s.r, 1.7, p.team);
      foes(w, p.team, x, y, s.r, (o, g) => { if (!flies(o)) w.hurt(o, 230 * k * (1 - (0.45 * g) / s.r), Dmg.Crush, e, p.id); });
      break;
    case 'vyhen': zone(w, p, 'opravy', x, y, s.r, 12, 0, k); break;
    case 'pancire': friends(w, p.team, x, y, s.r, o => { o.firm = w.tick + Math.round((8 + 2 * k) * TPS); }); break;
    case 'nalet': { const hq = w.byId[p.home]; zone(w, p, 'nalet', x, y, s.r, 2.4, hq ? atan2(y - hq.y, x - hq.x) : a, k); break; }
    case 'tavba': zone(w, p, 'tavba', x, y, s.r, 12, 0, k); break;
    case 'skok': {
      const q = w.nav.nearest(x, y, e.def.nav, p.team, 6);
      if (!q) { w.note(p.id, Note.NoPath, x, y); return; }
      ex = q.x; ey = q.y;
      e.fly = e.flyT = 5 + Math.round(dist(e.x, e.y, q.x, q.y) * 0.75);
      e.fx = q.x; e.fy = q.y;
      e.emp = 0; e.eng = 0;
      break;
    }
    case 'snuska': {
      const n = Math.round(10 * (0.4 + 0.6 * k));
      for (let i = 0; i < n; i++) { const b = (i / n) * 6.283, u = summon(w, p, 'saranc', x + cos(b) * 1.9, y + sin(b) * 1.9, a, 28, 1.6 * k, [x + cos(a) * 3, y + sin(a) * 3]); if (u) { u.exit = 8; u.pt = 0; } }
      break;
    }
    case 'past': zone(w, p, 'past', x, y, s.r, 7, 0, k); break;
    case 'hlad': e.rage = w.tick + 10 * TPS; e.hp = Math.min(e.hpm, e.hp + e.hpm * 0.12); break;
    case 'mracno': zone(w, p, 'mrak', x, y, s.r, 12, 0, 0.62 * k); w.emit(EK.Cloud, x, y, w.nav.height(x, y), s.r, 1, e.id, p.id); break;
    case 'prulet': {
      const q = w.nav.nearest(x, y, e.def.nav, p.team, 6);
      if (!q) { w.note(p.id, Note.NoPath, x, y); return; }
      ex = q.x; ey = q.y;
      const ox = e.x, oy = e.y, oz = e.z;
      for (const [cx, cy] of [[ox, oy], [q.x, q.y]]) {
        outage(w, cx, cy, s.r, 0.8, p.team);
        foes(w, p.team, cx, cy, s.r, (o, g) => w.hurt(o, 145 * k * (1 - (0.4 * g) / s.r), Dmg.Laser, e, p.id));
      }
      e.x = e.px = e.lx = q.x; e.y = e.py = e.ly = q.y;
      e.z = e.pz = w.baseZ(e);
      e.eng = 0; e.wt = -99; e.stuck = 0;
      w.emit(EK.Blink, ox, oy, oz, e.def.id, 1, e.id, p.id, e.x, e.y, e.z);
      break;
    }
    case 'klenba': zone(w, p, 'stit', x, y, s.r, 14, 0, 0, 2600 * k); break;
    case 'odrazy': for (let i = 0; i < 3; i++) { const b = a + 1.57 + i * 2.094; summon(w, p, 'odraz', x + cos(b) * 1.7, y + sin(b) * 1.7, e.dir, 20, 1.4 * k, [x + cos(e.dir) * 3, y + sin(e.dir) * 3]); } break;
    case 'nova': zone(w, p, 'nova', x, y, s.r, 2, 0, k); break;
    case 'cas': zone(w, p, 'zatmeni', x, y, s.r, 1 + 6 * (0.7 + 0.3 * k), 0, 1); w.emit(EK.Still, x, y, w.nav.height(x, y), s.r, 1, e.id, p.id); break;
    case 'hak': {
      const t = prey(w, p.team, x, y, s.r);
      if (!t) { w.note(p.id, Note.Nobody, x, y); return; }
      ex = t.x; ey = t.y;
      w.hurt(t, 175 * k, Dmg.Rail, e, p.id);
      if (!t.dead) { stain(t, 8, p.id); hook(w, t, e, 10); }
      break;
    }
    case 'vstavejte': {
      const l = w.wrecks.filter(q => able(q) && dist(q.x, q.y, x, y) <= s.r).sort((b, c) => DEFS[c.def].cost - DEFS[b.def].cost || b.id - c.id).slice(0, Math.round(3 + 3 * k));
      if (!l.length) { w.note(p.id, Note.NoWreck, x, y); return; }
      for (const q of l) rise(w, q, p.id, WAKE * p.m.wake * (0.65 + 0.35 * k), STAY * p.m.stay, e);
      break;
    }
    case 'mlha': zone(w, p, 'mlha', x, y, s.r, 7 + 3 * k, 0, k); break;
    case 'lod': zone(w, p, 'lod', e.x, e.y, s.r, 2.4, a, k, 9); break;
    case 'umrlcizvon':
      foes(w, p.team, x, y, s.r, o => { if (o.def.weapons.length) { if (o.awe <= w.tick || o.fear > 0.35) o.fear = 0.35; o.awe = w.tick + Math.round((7 + 3 * k) * TPS); } stain(o, 9, p.id); });
      w.emit(EK.Toll, x, y, e.z + e.def.tall, s.r, 1, e.id, p.id);
      break;
  }
  p.hc[slot] = Math.round(pauseOf(p, s));
  e.act = w.tick;
  if (e.fly <= 0) e.dir = a;
  w.emit(EK.Power, ex, ey, w.nav.height(ex, ey), s.id, a, e.id, p.id, s.r, 0, k);
}

/** In the air between two places. Called instead of driving. */
export function soar(w: World, e: Ent): void {
  const n = e.flyT, i = n - e.fly;
  if (e.fly === n) { e.hx = e.x; e.hy = e.y; }
  e.fly--;
  const f = (i + 1) / n, x0 = e.hx, y0 = e.hy;
  e.x = x0 + (e.fx - x0) * f; e.y = y0 + (e.fy - y0) * f;
  e.dir = atan2(e.fy - y0, e.fx - x0);
  const g0 = w.nav.height(x0, y0), g1 = w.nav.height(e.fx, e.fy);
  e.z = g0 + (g1 - g0) * f + 4 * f * (1 - f) * (1.6 + n * 0.09);
  e.vx = ((e.fx - x0) / n) * TPS; e.vy = ((e.fy - y0) / n) * TPS;
  if (e.fly > 0) return;
  const p = w.players[e.owner], k = might(p), s = SKILLS[SKILL_ID.skok];
  e.x = e.lx = e.hx = e.fx; e.y = e.ly = e.hy = e.fy; e.z = w.baseZ(e);
  e.vx = e.vy = e.spd = 0;
  e.wt = -99; e.stuck = 0;
  foes(w, p.team, e.x, e.y, s.r, (o, g) => { if (flies(o)) return; o.mire = Math.max(o.mire, Math.round(2.4 * TPS)); w.hurt(o, 190 * k * (1 - (0.4 * g) / s.r), Dmg.Bite, e, p.id); });
  w.emit(EK.Power, e.x, e.y, e.z, s.id, e.dir, e.id, p.id, s.r, 1, k);
}

/** What lies on the battlefield for a while: lava, a pit in the sand, gathering light, mist, a ship of ghosts. */
export function heroZones(w: World): void {
  for (const z of w.zones) {
    const el = z.t0 - z.t, p = w.players[z.owner];
    switch (z.k) {
      case 'tavba':
        // Molten ground spreads from the middle.
        if (el % 5 === 0) foes(w, z.team, z.x, z.y, z.r * Math.min(1, 0.35 + el / 26), o => { if (!flies(o)) w.hurt(o, (o.def.b ? 165 : 95) * z.n * (5 / TPS), Dmg.Flame, null, z.owner); });
        if (el === 8) for (let i = 0; i < 7; i++) { const a = i * 2.4, r = Math.sqrt(i / 7) * z.r * 0.85; addFire(w, z.x + cos(a) * r, z.y + sin(a) * r, 1.5, 6, z.t / TPS, z.owner, z.team); }
        break;
      case 'past':
        if (el % 3 === 0) foes(w, z.team, z.x, z.y, z.r, (o, g) => {
          if (flies(o)) return;
          if (el % 6 === 0) w.hurt(o, 62 * z.n * (6 / TPS), Dmg.Bite, null, z.owner);
          if (o.dead || o.def.b || o.def.giant || o.exit > 0 || o.fly > 0) return;
          o.mire = Math.max(o.mire, 8);
          if (g < 0.5) return;
          const d = dist(o.x, o.y, z.x, z.y), v = Math.min(0.32, d), nx = o.x + ((z.x - o.x) / d) * v, ny = o.y + ((z.y - o.y) / d) * v;
          if (w.nav.free(nx, ny, o.def.nav, o.team)) { o.x = nx; o.y = ny; }
        });
        break;
      case 'nova':
        if (z.t === 1) {
          foes(w, z.team, z.x, z.y, z.r, (o, g) => { o.gd = 0; w.hurt(o, (o.def.b ? 1050 : 760) * z.n * (1 - (0.5 * g) / z.r), Dmg.Laser, null, z.owner); });
          w.emit(EK.Power, z.x, z.y, w.nav.height(z.x, z.y), SKILL_ID.nova, 0, 0, z.owner, z.r, 1, z.n);
        }
        break;
      case 'mlha':
        if (el % 4 === 0) friends(w, z.team, z.x, z.y, z.r, o => { o.veil = w.tick + 6; });
        break;
      case 'lod': {
        const v = 10.2 / TPS;
        z.x += cos(z.a) * v; z.y += sin(z.a) * v;
        if (z.x < 1 || z.y < 1 || z.x > w.map.w - 1 || z.y > w.map.h - 1) { z.t = 1; break; }
        foes(w, z.team, z.x, z.y, z.r, o => { if (!flies(o)) w.hurt(o, (o.def.b ? 92 : 67) * z.n, Dmg.Arc, null, z.owner); });
        if (z.hp > 1) for (const q of w.wrecks) if (z.hp > 1 && able(q) && dist(q.x, q.y, z.x, z.y) < 2.4) { if (rise(w, q, z.owner, WAKE * p.m.wake * z.n, STAY * p.m.stay, null)) z.hp--; }
        break;
      }
    }
  }
}

/* ───────────── Every tick ───────────── */

export function heroTick(w: World): void {
  for (const p of w.players) {
    if (p.kind === 'horde' || !p.alive) continue;
    for (let i = 0; i < p.hc.length; i++) if (p.hc[i] > 0) p.hc[i]--;
    if (p.away > 0 && --p.away === 0) arrive(w, p);
    let up = false;
    while (p.lvl < TOP && p.xp >= LEVELS[p.lvl - 1]) { p.lvl++; up = true; w.emit(EK.Level, 0, 0, 0, p.lvl, 0, 0, p.id); }
    // Some do not have to choose: they learn both.
    if (p.gift.both && p.lvl >= 2 && p.hs[1] < 0) { [p.hs[1], p.hs[4]] = HEROES[p.race].can[1]; p.hc[1] = p.hc[4] = 3 * TPS; }
    if (p.gift.auras && p.lvl >= 3 && p.hs[2] < 0) [p.hs[2], p.hs[5]] = HEROES[p.race].can[2];
    const e = heroOf(w, p);
    if (up && e) {
      const m = e.def.hp * w.hpMul(p, e.def);
      e.hp = Math.min(m, e.hp + (m - e.hpm) + m * 0.2); e.hpm = m;
      const g = w.guardOf(p, e.def);
      e.gd += g - e.gdm; e.gdm = g;
      w.emit(EK.Hero, e.x, e.y, e.z, 2, p.lvl, e.id, p.id);
    }
    if (!e || e.dead) continue;
    if (w.tick % 5 === 0) around(w, p, e);
    if (p.auto && p.kind === 'human' && w.tick % 10 === p.id % 10) for (let i = 0; i < p.hs.length; i++) if (p.auto & (1 << i) && p.hc[i] <= 0) consider(w, p, e, i);
  }
}

/** Four times a second: he mends himself, and whoever stands close to him has something from it. */
function around(w: World, p: Player, e: Ent): void {
  const home = w.byId[p.home], near = home && dist(home.x, home.y, e.x, e.y) < 9;
  if (e.hp < e.hpm && w.tick - e.hit > (near ? 3 : 7) * TPS) e.hp = Math.min(e.hpm, e.hp + e.hpm * (near ? 0.05 : 0.014) * (5 / TPS));
  for (const i of AURAS) aura(w, p, e, SKILLS[p.hs[i]]);
}
function aura(w: World, p: Player, e: Ent, s: Skill | undefined): void {
  if (!s) return;
  const t = w.tick + 9, k = might(p);
  switch (s.key) {
    case 'rytmus': friends(w, p.team, e.x, e.y, s.r, o => { o.brisk = t; }); break;
    case 'smecka': friends(w, p.team, e.x, e.y, s.r, o => { if (!o.def.b) { o.swift = t; o.fierce = t; } }); break;
    case 'ohnisko': friends(w, p.team, e.x, e.y, s.r, o => { o.fierce = t; }); break;
    case 'krev': friends(w, p.team, e.x, e.y, s.r, o => { if (!o.def.b) o.leech = t; }); break;
    case 'dilna': friends(w, p.team, e.x, e.y, s.r, o => { if (!o.def.b && !o.ebb && o.hp < o.hpm) o.hp = Math.min(o.hpm, o.hp + o.hpm * 0.011 * k * (o.def.giant ? 0.35 : 1) * (5 / TPS)); }); break;
    case 'zare': friends(w, p.team, e.x, e.y, s.r, o => { if (o.gd < o.gdm) o.gd = Math.min(o.gdm, o.gd + o.gdm * 0.03 * k * (o.def.giant ? 0.4 : 1) * (5 / TPS)); }); break;
    case 'dech': foes(w, p.team, e.x, e.y, s.r, o => { if (o.rust < 2 * TPS) stain(o, 1.2 * k, p.id); }); break;
  }
}

/* ───────────── When to use what: for the computer, and for a player who leaves it to him ───────────── */

/** Value of the enemies, or of friends, in a circle. */
const worthOf = (w: World, team: number, x: number, y: number, r: number, mine: boolean, bld = 0.6): number => {
  let v = 0;
  const bit = 1 << team;
  for (const o of w.around(x, y, r)) if (!o.dead && !o.def.wall && (o.team === team) === mine && (mine || o.seen & bit)) v += o.def.cost * (o.def.b ? (mine ? 0 : bld) : 1);
  return v;
};
/** The place in reach where it hits most, as x, y, value. */
function thick(w: World, e: Ent, range: number, r: number, bld: number, air: boolean): [number, number, number] {
  let bv = 0, bx = 0, by = 0;
  const bit = 1 << e.team, l = w.around(e.x, e.y, range).filter(o => o.team !== e.team && !o.dead && !o.def.wall && o.seen & bit && (air || !flies(o)));
  for (let i = 0; i < l.length; i += 1 + Math.floor(l.length / 14)) {
    const q = l[i];
    let v = 0;
    for (const o of w.around(q.x, q.y, r)) if (o.team !== e.team && !o.dead && !o.def.wall && o.seen & bit && (air || !flies(o))) v += o.def.cost * (o.def.b ? bld : 1);
    if (v > bv) { bv = v; bx = q.x; by = q.y; }
  }
  return [bx, by, bv];
}

/** Uses the skill in this slot if it is worth it. */
export function consider(w: World, p: Player, e: Ent, slot: number): boolean {
  const s = SKILLS[p.hs[slot]];
  if (!s || s.how === 'aura' || p.hc[slot] > 0 || e.emp > 0 || e.fly > 0 || e.exit > 0) return false;
  const hot = w.tick - e.hit < 50 || e.wp.some(q => w.tick - q.last < 40), life = (e.hp + e.gd) / (e.hpm + e.gdm);
  const go = (x: number, y: number): boolean => { useSkill(w, p, slot, x, y); return true; };
  switch (s.key) {
    case 'uder': return worthOf(w, e.team, e.x, e.y, s.r, false, 0.5) >= 210 && go(e.x, e.y);
    case 'pancire': return hot && worthOf(w, e.team, e.x, e.y, s.r, true) > 850 && worthOf(w, e.team, e.x, e.y, 13, false) > 700 && go(e.x, e.y);
    case 'umrlcizvon': return hot && worthOf(w, e.team, e.x, e.y, s.r, false, 0.8) > 1100 && go(e.x, e.y);
    case 'hlad': return hot && worthOf(w, e.team, e.x, e.y, 5, false, 0.7) > 600 && go(e.x, e.y);
    case 'odrazy': return hot && worthOf(w, e.team, e.x, e.y, 11, false) > 350 && go(e.x, e.y);
    case 'vyhen': case 'mlha': case 'klenba': {
      if (!hot) return false;
      let best: Ent | null = null, bv = 0;
      for (const o of w.around(e.x, e.y, s.range)) {
        if (o.team !== e.team || o.dead || w.tick - o.hit > 40) continue;
        let v = 0;
        for (const u of w.around(o.x, o.y, s.r)) if (u.team === e.team && !u.dead) v += u.def.cost * (s.key === 'vyhen' ? 1 - u.hp / u.hpm : 0.4) * (u.def.b ? 0.6 : 1);
        if (v > bv) { bv = v; best = o; }
      }
      return best !== null && bv > 380 && go(best.x, best.y);
    }
    case 'skok': case 'prulet': {
      // Out of trouble, or into the thick of it with friends behind him.
      if (life < 0.3 && w.tick - e.hit < 20) {
        const f = w.byId[e.hitBy], a = f ? atan2(e.y - f.y, e.x - f.x) : 0;
        return go(e.x + cos(a) * s.range * 0.9, e.y + sin(a) * s.range * 0.9);
      }
      // A player who has just sent him somewhere, or told him to stand, does not want him to jump away.
      if (life < 0.68 || (p.kind === 'human' && (!hot || e.hold || e.orders[0]?.t === OT.Move))) return false;
      const q = thick(w, e, s.range, s.r, 0.5, false);
      return q[2] >= 260 && dist(e.x, e.y, q[0], q[1]) > (p.kind === 'human' ? 2 : 3) && worthOf(w, e.team, e.x, e.y, 9, true) > worthOf(w, e.team, q[0], q[1], 7, false) * 0.9 && go(q[0], q[1]);
    }
    case 'hak': { const t = prey(w, e.team, e.x, e.y, s.range - 0.5); return t !== null && t.def.cost >= 60 && dist(t.x, t.y, e.x, e.y) > 2.5 && go(t.x, t.y); }
    case 'vstavejte': {
      let n = 0, x = 0, y = 0, best: Wreck | null = null;
      for (const q of w.wrecks) if (able(q) && dist(q.x, q.y, e.x, e.y) < s.range) { let c = 0; for (const u of w.wrecks) if (able(u) && dist(u.x, u.y, q.x, q.y) < s.r) c += DEFS[u.def].cost; if (c > n) { n = c; best = q; x = q.x; y = q.y; } }
      return best !== null && n > 420 && worthOf(w, e.team, e.x, e.y, 18, false) > 200 && go(x, y);
    }
    default: {
      // Everything that falls on a place: snuska, past, nalet, tavba, mracno, nova, cas, lod.
      const small = slot === 1 || slot === 4, q = thick(w, e, s.range, s.key === 'lod' ? 3 : s.r, s.key === 'snuska' ? 0.7 : small || s.key === 'cas' ? 0.2 : 1, s.key === 'nova' || s.key === 'mracno' || s.key === 'cas');
      return q[2] >= (small ? 380 : 1150) && (s.key !== 'cas' || worthOf(w, e.team, e.x, e.y, 12, true) > 900) && go(q[0], q[1]);
    }
  }
}

/** Which of two skills the computer learns: whatever suits the enemy, with a bit of whim. */
export function prefer(w: World, p: Player, slot: number, airy: number): number {
  const l = HEROES[p.race].can[slot], like: Record<string, number> = { mracno: 0.1 + airy, nova: 0.1 + airy * 0.5, vstavejte: 0.35, nalet: 0.1 };
  let best = 0, bv = -1;
  l.forEach((id, i) => { const v = (like[SKILLS[id].key] ?? 0) + w.rng.next(); if (v > bv) { bv = v; best = i; } });
  return best;
}
export { Proj, area };
