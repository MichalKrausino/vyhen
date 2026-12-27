// Support a conqueror of the planet can call into a battle: one button, one place, a long pause. What he has comes with his gift.
import { atan2, clamp, cos, dist, sin } from '../core/math.js';
import { DEFS, KEY, Nav, Proj, TPS } from './defs.js';
import type { Def } from './defs.js';
import type { Zone } from './doctrine.js';
import { drop } from './doctrine.js';
import { troop } from './gift.js';
import { HEROES, arrive, heroOf } from './heroes.js';
import { EK, Note } from './world.js';
import type { Ent, Player, World } from './world.js';

export interface Aid {
  key: string; name: string; short: string; desc: string; ic: string;
  /** 'sam' happens at once, 'misto' at a place he points at. */
  how: 'sam' | 'misto';
  /** Seconds between two uses, and how large a place it takes. */
  cd: number; r: number;
}
const LIST: readonly Aid[] = [
  { key: 'vysadek', name: 'Výsadek', short: 'Výsadek', desc: 'Kam ukážeš, tam z oběžné dráhy přistane oddíl strojů tvé rasy.', ic: 'zasilka', how: 'misto', cd: 210, r: 3.4 },
  { key: 'salva', name: 'Úder z oběžné dráhy', short: 'Salva', desc: 'Za dvě vteřiny dopadne na označené místo salva, která prorazí i zdi.', ic: 'raketa', how: 'misto', cd: 160, r: 4.4 },
  { key: 'zasilka', name: 'Zásilka na zavolání', short: 'Zásilka', desc: 'Z oběžné dráhy ti shodí 450 kovu.', ic: 'kov', how: 'sam', cd: 150, r: 2 },
  { key: 'horecka', name: 'Horečka', short: 'Horečka', desc: 'Na půl minuty se všechno staví a vyrábí dvakrát rychleji.', ic: 'rychle', how: 'sam', cd: 180, r: 0 },
  { key: 'kopule', name: 'Štítová kopule', short: 'Kopule', desc: 'Na označeném místě vyroste kopule, která osmnáct vteřin zastavuje střely.', ic: 'drzet', how: 'misto', cd: 150, r: 6.2 },
  { key: 'opravy', name: 'Vlna oprav', short: 'Opravy', desc: 'V kruhu se během dvanácti vteřin opraví stroje i stavby.', ic: 'oprava', how: 'misto', cd: 130, r: 7 },
  { key: 'povolani', name: 'Povolání', short: 'Povolat', desc: 'Velitel se objeví tam, kam ukážeš, a je mu líp. I když zrovna padl.', ic: 'koruna', how: 'misto', cd: 170, r: 2.2 },
];
export const AIDS: Readonly<Record<string, Aid>> = Object.fromEntries(LIST.map(a => [a.key, a]));
/** Metal an ordered load brings; what a landed squad is worth; how much faster everything goes in a fever. */
export const LOAD = 450, SQUAD = 640, FEVER = 2, FEVER_T = 30;
/** Seconds in which a giant of his own comes down, and the first trophy; the others follow. */
export const GIANT_AT = 420, GUEST_AT = 180, GUEST_GAP = 15;

const put = (w: World, p: Player, k: Zone['k'], x: number, y: number, r: number, sec: number, a: number, n: number, hp = 1): void => { const t = Math.round(sec * TPS); w.zones.push({ k, x, y, r, t, t0: t, owner: p.id, team: p.team, hp, a, n }); };

/** A player presses the button of his support number `i`. */
export function useAid(w: World, p: Player, i: number, x: number, y: number): void {
  const a = AIDS[p.gift.aid?.[i] ?? ''];
  if (!a || (p.ac[i] ?? 0) > 0 || !p.alive) return;
  const hq = w.byId[p.home];
  if (a.how === 'misto') {
    x = clamp(x, 2, w.map.w - 2); y = clamp(y, 2, w.map.h - 2);
    if (w.cfg.fog && !w.fog.vis[p.team][Math.floor(y) * w.map.w + Math.floor(x)]) { w.note(p.id, Note.NoView, x, y); return; }
  } else if (hq) {
    // Next to the headquarters, on the side of the enemy.
    const b = atan2(w.map.h / 2 - hq.y, w.map.w / 2 - hq.x) + 0.9;
    x = hq.x + cos(b) * 5; y = hq.y + sin(b) * 5;
  }
  switch (a.key) {
    case 'vysadek': put(w, p, 'vysadek', x, y, a.r, 1.7, 0, SQUAD); break;
    case 'salva': put(w, p, 'salva', x, y, a.r, 2.6, hq ? atan2(y - hq.y, x - hq.x) : 0, 1); break;
    case 'zasilka': put(w, p, 'zasilka', x, y, a.r, 1.7, 0, LOAD); break;
    case 'horecka': p.fever = w.tick + FEVER_T * TPS; break;
    case 'kopule': put(w, p, 'stit', x, y, a.r, 18, 0, 0, 3400); break;
    case 'opravy': put(w, p, 'opravy', x, y, a.r, 12, 0, 1.6); break;
    case 'povolani': {
      const d = KEY[HEROES[p.race].key], q = w.nav.nearest(x, y, d.nav, p.team, 6);
      if (!q) { w.note(p.id, Note.NoPath, x, y); return; }
      let e = heroOf(w, p);
      if (!e) { arrive(w, p); e = heroOf(w, p); }
      if (!e) return;
      e.x = e.px = e.lx = q.x; e.y = e.py = e.ly = q.y;
      e.z = e.pz = w.baseZ(e);
      e.orders.length = 0; e.fly = 0; e.exit = 0; e.eng = 0; e.emp = 0; e.wt = -99; e.stuck = 0; e.hx = q.x; e.hy = q.y;
      e.hp = Math.min(e.hpm, e.hp + e.hpm * 0.5); e.gd = Math.min(e.gdm, e.gd + e.gdm * 0.5);
      w.emit(EK.Hero, e.x, e.y, e.z, 0, p.lvl, e.id, p.id);
      break;
    }
  }
  p.ac[i] = a.cd * TPS;
  w.emit(EK.Aid, x, y, w.nav.height(x, y), LIST.indexOf(a), 0, 0, p.id, a.r);
}

/** A computer presses its button when it is worth it. It only counts on what it can see. */
export function considerAid(w: World, p: Player, i: number): boolean {
  const a = AIDS[p.gift.aid?.[i] ?? ''];
  if (!a || (p.ac[i] ?? 0) > 0 || !p.alive) return false;
  const go = (x: number, y: number): boolean => { useAid(w, p, i, x, y); return true; };
  const sees = (e: Ent): boolean => !w.cfg.fog || w.fog.vis[p.team][Math.floor(e.y) * w.map.w + Math.floor(e.x)] > 0;
  const foes = (x: number, y: number, r: number): number => { let v = 0; for (const o of w.around(x, y, r)) if (o.team !== p.team && !o.dead && !o.def.wall && !o.def.wild && sees(o)) v += o.def.cost; return v; };
  if (a.key === 'zasilka') return p.metal < 500 && go(0, 0);
  if (a.key === 'horecka') { let n = 0; for (const e of w.ents) if (e.owner === p.id && !e.dead && e.def.b && (e.q.length > 0 || e.build < 1)) n++; return n >= 4 && p.metal > 500 && go(0, 0); }
  if (a.key === 'povolani') { const h = heroOf(w, p); if (h && (h.hp + h.gd > (h.hpm + h.gdm) * 0.3 || w.tick - h.hit > 60)) return false; }
  // The best place for it: among enemies for a salvo, among friends under fire for everything else.
  let x = 0, y = 0, most = 0;
  for (const e of w.ents) {
    if (e.dead || e.def.wall || e.def.wild) continue;
    if (a.key === 'salva') {
      // Whatever is driving will be somewhere else in two seconds.
      if (e.team === p.team || e.def.nav === Nav.Air || !sees(e) || (!e.def.b && !e.eng && e.orders.length > 0)) continue;
      const v = foes(e.x, e.y, a.r * 0.8);
      if (v > most) { most = v; x = e.x; y = e.y; }
      continue;
    }
    if (e.team !== p.team || w.tick - e.hit > 50) continue;
    let v = 0;
    if (a.key === 'vysadek' || a.key === 'povolani') { if (e.def.nav === Nav.Air) continue; v = foes(e.x, e.y, 12); }
    else for (const o of w.around(e.x, e.y, a.r * 0.85)) if (o.team === p.team && !o.dead) v += o.def.cost * (a.key === 'opravy' ? 1.6 * (1 - o.hp / o.hpm) : w.tick - o.hit < 60 ? 1 : 0.3);
    if (v > most) { most = v; x = e.x; y = e.y; }
  }
  return most > (a.key === 'salva' ? 800 : a.key === 'opravy' ? 500 : a.key === 'kopule' ? 900 : 450) && go(x, y);
}

/** Pauses run down, and whatever is on its way from the sky arrives. */
export function aidsTick(w: World): void {
  for (const p of w.players) {
    if (p.kind === 'horde' || !p.alive) continue;
    for (let i = 0; i < p.ac.length; i++) if (p.ac[i] > 0) p.ac[i]--;
    if (p.kind === 'ai' && p.gift.aid && (w.tick + p.id * 7) % 40 === 0) for (let i = 0; i < p.gift.aid.length; i++) considerAid(w, p, i);
    const down = (d: Def | undefined, a: number): void => {
      const hq = w.byId[p.home];
      if (!d || !hq) return;
      const b = atan2(w.map.h / 2 - hq.y, w.map.w / 2 - hq.x) + a, x = hq.x + cos(b) * 8, y = hq.y + sin(b) * 8;
      put(w, p, 'vysadek', x, y, 2.4 + d.r, 2, d.id + 1, 0);
      w.emit(EK.Aid, x, y, w.nav.height(x, y), 0, d.id + 1, 0, p.id, 2.4 + d.r);
    };
    if (p.gift.giant && w.tick === GIANT_AT * TPS) down(DEFS.filter(q => q.giant && !q.b && q.race === p.race && q.nav !== Nav.Air && q.nav !== Nav.Naval).sort((a, b) => a.cost - b.cost || a.id - b.id)[0], 0);
    p.gift.guests?.forEach((k, i) => { if (w.tick === (GUEST_AT + GUEST_GAP * i) * TPS) down(KEY[k], (i % 2 ? -0.7 : 0.7) * (1 + (i >> 1))); });
  }
  for (const z of w.zones) {
    const p = w.players[z.owner], el = z.t0 - z.t;
    if (z.k === 'salva') {
      // One heavy shell in the middle, smaller ones around it.
      if (el === 26) drop(w, z, z.x, z.y, 15, 12, 980 * z.n, 3.1, Proj.Bomb);
      else if (el > 26 && el < 40 && el % 2 === 0) { const b = w.rng.next() * 6.283, d = Math.sqrt(w.rng.next()) * z.r; drop(w, z, z.x + cos(b) * d, z.y + sin(b) * d, 12, 11, 260 * z.n, 1.9, Proj.Bomb); }
    } else if (z.t === 1 && z.k === 'zasilka') {
      p.metal += z.n; p.st.metal += z.n;
      w.emit(EK.Found, z.x, z.y, w.nav.height(z.x, z.y), 0, z.n, 0, p.id);
    } else if (z.t === 1 && z.k === 'vysadek') {
      for (const o of w.around(z.x, z.y, z.r)) if (o.team !== z.team && !o.def.b && !o.dead && o.def.nav !== Nav.Air && dist(o.x, o.y, z.x, z.y) < z.r) w.hurt(o, 90, 0, null, z.owner);
      if (z.a > 0) { const d = DEFS[z.a - 1], q = w.nav.nearest(z.x, z.y, d.nav, p.team, 12) ?? z; w.spawn(d, p.id, q.x, q.y, atan2(w.map.h / 2 - z.y, w.map.w / 2 - z.x)); }
      else troop(w, p, z.x, z.y, z.n, atan2(w.map.h / 2 - z.y, w.map.w / 2 - z.x), 0);
      w.emit(EK.Boom, z.x, z.y, w.nav.height(z.x, z.y) + 0.3, 2, 1);
    }
  }
}
