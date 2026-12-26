// Conquest of the planet on the screen: the globe, what is known about a territory, moves of both sides, improvements.
import { Boon, BOON, Camp, Deed, GAINS, Gain, Land, SIEGE, TWISTS, count, fightAt, found, kindOf, leave, mine, minutes, open, raceOf, stars, sums, take, why, worth } from '../camp/camp.js';
import { battleCfg } from '../camp/battle.js';
import { CELLS, V3 } from '../camp/globe.js';
import { dropCamp, keepCamp, loadCamp, report } from '../camp/store.js';
import { COLORS, css } from '../render/looks.js';
import { Globe } from '../render/planet.js';
import { BIOMES, SHAPES } from '../sim/map.js';
import { RACES } from '../sim/tree.js';
import type { MatchCfg } from '../sim/world.js';
import { IconName, btn, h, icon, num, plural } from './dom.js';
import { seg } from './forms.js';
import type { Portraits } from './portraits.js';
import { raceOk, racePick } from './races.js';
import { S, save } from './settings.js';
import { DIFFS } from './texts.js';

/** A battle of the conquest that a friend may join. */
export interface Job { name: string; rows: [string, string][]; race: number; color: number; make: (mate: { name: string; color: number; race: number }) => MatchCfg }
export interface PlanetShell {
  P: Portraits;
  click(): void;
  sound(k: string, vol?: number, rate?: number): void;
  /** Fight alone. */
  start(cfg: MatchCfg): void;
  /** Wait for a friend and fight together. */
  invite(job: Job): void;
  /** Where the battle under way was left: saved here, saved with a friend, or nowhere. */
  left(c: Camp): Promise<'sam' | 'dva' | ''>;
  /** Throw that saved battle away. */
  forget(how: 'sam' | 'dva'): void;
  resume(): void;
  duo(): void;
  me(): string;
}

const GAIN_IC: Readonly<Record<Gain, IconName>> = { kov: 'kov', prijem: 'magnet', vyvoj: 'strom', stroje: 'tank', velitel: 'koruna' };
/** What peoples do, with the right endings. */
const DID: Readonly<Record<Exclude<Deed['k'], 'ubranil' | 'konec'>, readonly string[]>> = {
  zabral: ['Huť obsadila', 'Roj obsadil', 'Krystaly obsadily', 'Rez obsadila'],
  vzal: ['Huť vzala území', 'Roj vzal území', 'Krystaly vzaly území', 'Rez vzala území'],
  neuspel: ['Huť neuspěla proti', 'Roj neuspěl proti', 'Krystaly neuspěly proti', 'Rez neuspěla proti'],
  utoci: ['Huť na tebe útočí', 'Roj na tebe útočí', 'Krystaly na tebe útočí', 'Rez na tebe útočí'],
  padl: ['Huť padla', 'Roj padl', 'Krystaly padly', 'Rez padla'],
};
const TOOK_ME = ['Huť ti vzala území', 'Roj ti vzal území', 'Krystaly ti vzaly území', 'Rez ti vzala území'], TO = ['Huti', 'Roji', 'Krystalům', 'Rzi'], GONE = ['padla', 'padl', 'padly', 'padla'];
export const KINDS = { dobyt: 'Dobytí základny', srazka: 'Srážka armád', branit: 'Obrana' } as const;
/** Seconds one move stays on the screen. */
const STEP = 1.8;

export function planetScreen(root: HTMLElement, sh: PlanetShell, back: () => void): { off: () => void; frame: (dt: number) => void } {
  let c = loadCamp(), young = false, g: Globe | null = null, gl = h('canvas', 'pl-gl'), view: number[] | null = null, sel = -1, dead = false, idle = 0, left: 'sam' | 'dva' | '' | null = null;
  let show: { d: Deed; t: number }[] = [], arcs: { a: number; b: number; t: number; hex: number; hit: boolean }[] = [], then: () => void = () => {};
  const ov = h('canvas', 'pl-ov'), top = h('header', 'pl-top'), side = h('aside', 'pl-side'), feed = h('div', 'pl-feed'), over = h('div', 'over pl-over'), box = h('section', 'planeta', gl, ov, top, feed, side, over);
  feed.setAttribute('aria-live', 'polite');
  over.hidden = true;
  root.append(box);
  const tall = (): boolean => matchMedia('(max-aspect-ratio:13/10) and (max-width:1100px)').matches;

  /* ───────────── Beginning ───────────── */

  /** The planet that waits is already there; only its people change with the chosen race. */
  const begin = (): void => {
    const last = S.last as Record<string, { diff?: number } | undefined>, set = (): void => { c = found(seed, race, S.color, diff); head(); paint(); };
    let race = raceOk(S.race), diff = Number(last.tazeni?.diff ?? last.bitva?.diff ?? 0), seed = 1 + Math.floor(Math.random() * 99999);
    if (!DIFFS[diff]) diff = 0;
    young = true;
    side.classList.add('nova');
    c = found(seed, race, S.color, diff);
    side.hidden = top.hidden = false;
    make(); head(); paint();
    const go = btn('go', () => {
      sh.click();
      S.last.tazeni = { diff }; S.race = race; save();
      set();
      young = false;
      keepCamp(c!);
      side.classList.remove('nova');
      ready(true);
    }, h('span', '', 'Začít dobývat'));
    const other = btn('plain', () => { sh.click(); seed = 1 + Math.floor(Math.random() * 99999); const y = g?.yaw ?? 0; g?.dispose(); g = null; fresh(); set(); make(); if (g) (g as Globe).yaw = y; paint(); size(); }, icon('kostka'), h('span', '', 'Jiná planeta'));
    fill([
      h('div', 'pl-h', h('h3', '', 'Celá planeta čeká'), h('p', 'pl-who', '42 území a tři nepřátelská hlavní města')),
      h('ul', 'tips',
        h('li', '', 'Na každém území je jiná bitva. Co dobudeš, pomáhá ti ve všech dalších.'),
        h('li', '', 'Po každém vítězství si vybereš jedno ze tří vylepšení.'),
        h('li', '', 'Prohra ti nic nevezme, ale soupeři mezitím hrají.'),
        h('li', '', 'Kamaráda můžeš přizvat do kterékoli bitvy.')),
      racePick(sh.P, S.color, () => race, v => { race = v; set(); }),
      seg('Obtížnost', DIFFS.map((d, i) => ({ v: i, name: d.name })), () => diff, v => { diff = v; }, () => 'Slabá území jsou snadnější, hlavní města těžší. Změnit ji můžeš kdykoli.'),
    ], [go, other]);
    size();
  };

  /* ───────────── The globe ───────────── */

  const owner = (i: number): number => view?.[i] ?? c!.lands[i].own;
  /** Nothing else waits for a decision. */
  const free = (): boolean => !young && !show.length && !c!.offer && !c!.fight && !c!.done;
  const paint = (): void => {
    if (!g || !c) return;
    const f = free();
    g.set(c.lands.map((l, i) => { const o = owner(i), w = o < 0 ? null : c!.who[o]; return { hex: w ? COLORS[w.color].hex : -1, race: w?.race ?? 0, capital: l.cap >= 0, can: f && why(c!, l) === 0, threat: f && c!.threat?.land === i }; }));
  };
  const size = (): void => {
    const w = box.clientWidth, H = box.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(1, Math.sqrt(2.4e6 / Math.max(1, w * H * dpr * dpr)));
    if (!w || !H) return;
    const set = (cv: HTMLCanvasElement, W: number, HH: number): void => { if (cv.width !== W) cv.width = W; if (cv.height !== HH) cv.height = HH; };
    set(gl, Math.round(w * dpr * k), Math.round(H * dpr * k)); set(ov, Math.round(w * dpr), Math.round(H * dpr));
    if (!g) return;
    // The disc sits in the middle of what the panel leaves free.
    const s = side.hidden ? null : side.getBoundingClientRect(), r = box.getBoundingClientRect(), low = tall(), T = top.hidden ? 0 : top.getBoundingClientRect().bottom - r.top, R = s && !low ? s.left - r.left : w, B = s && low ? s.top - r.top : H, up = low ? T : T * 0.6;
    goal = { x: R / w - 1, y: 1 - (up + B) / H, f: Math.min(R * (low ? 0.97 : 0.9), (B - up) * (low ? 0.95 : 0.88)) / Math.min(w, H) };
    head0 = T;
    if (!placed) { placed = true; settle(1); }
  };
  /** The disc slides to its new place when the panel changes. */
  let goal = { x: 0, y: 0, f: 0.8 }, placed = false, head0 = 0;
  const settle = (k: number): void => { if (!g) return; g.sx += (goal.x - g.sx) * k; g.sy += (goal.y - g.sy) * k; g.fit += (goal.f - g.fit) * k; };
  const make = (): void => {
    if (!c) return;
    placed = false;
    try { g = new Globe(gl, c.lands.map(l => l.biome), matchMedia('(pointer:coarse)').matches ? 640 : 1024); } catch { g = null; }
    if (!g) return;
    gl.addEventListener('webglcontextlost', e => { if (!g?.dead) { e.preventDefault(); g!.dead = true; } });
    gl.addEventListener('webglcontextrestored', () => { if (!dead) { const y = g!.yaw, p = g!.pitch; fresh(); make(); if (g) { g.yaw = y; g.pitch = p; } paint(); size(); } });
    g.face(c.news[0]?.land ?? c.threat?.land ?? c.fight?.land ?? c.lands.find(l => l.cap === 0)!.id, true);
  };
  /** A used canvas cannot start again. */
  const fresh = (): void => { const n = h('canvas', 'pl-gl'); gl.replaceWith(n); gl = n; };

  /* ───────────── What is known about a territory ───────────── */

  const starsE = (n: number): HTMLElement => { const s = h('span', 'pl-st'); for (let i = 0; i < 5; i++) s.append(h('i', i < n ? 'on' : '')); s.setAttribute('role', 'img'); s.setAttribute('aria-label', n + ' z 5'); return s; };
  const row = (a: string, b: HTMLElement | string): HTMLElement => h('div', 'tr', h('span', '', a), typeof b === 'string' ? h('b', '', b) : b);
  const dot = (o: number): HTMLElement => { const d = h('span', 'dot'); d.style.background = o < 0 ? '#8b8a84' : css(COLORS[c!.who[o].color].hex); return d; };
  const people = (o: number): string => RACES[c!.who[o].race].name;
  const whose = (l: Land): string => (l.own === 0 ? (l.cap === 0 ? 'Tvoje hlavní město' : 'Tvoje území') : l.own < 0 ? 'Nikomu nepatří' : l.cap > 0 ? 'Hlavní město, ' + people(l.own) : people(l.own));
  const attack = (l: Land, mate = false): void => {
    if (!c) return;
    sh.click();
    const k = kindOf(c, l), me = { name: sh.me(), color: c.color, race: c.race }, now = c, go = (): void => { now.fight = { land: l.id, kind: k }; keepCamp(now); };
    if (!mate) { const cfg = battleCfg(c, l, me); go(); sh.start(cfg); return; }
    const f = fightAt(c, l);
    sh.invite({
      name: l.name, race: c.race, color: c.color,
      rows: [['Bitva', KINDS[k]], ['Proti komu', RACES[f.race].name], ['Síla soupeře', f.stars + ' z 5'], ['Krajina', BIOMES[l.biome].name], ['Typ mapy', SHAPES[l.shape].name], ...(l.twist ? [['Zvláštnost', TWISTS[l.twist].name] as [string, string]] : []), ['Obtížnost', DIFFS[c.diff].name]],
      make: m => { const cfg = battleCfg(now, l, me, m); go(); return cfg; },
    });
  };
  const fill = (kids: (HTMLElement | false | '')[], foot: HTMLElement[] = []): void => { side.replaceChildren(h('div', 'pl-body', ...kids), foot.length ? h('div', 'pl-foot', ...foot) : ''); };
  const land = (l: Land): void => {
    if (!c) return;
    const y = why(c, l), th = c.threat?.land === l.id, k = kindOf(c, l), f = l.own !== 0 || th ? fightAt(c, l) : null, t = h('div', 't-g'), t2 = h('div', 't-g', row('Krajina', BIOMES[l.biome].name), row('Typ mapy', SHAPES[l.shape].name)), n = CELLS[l.id].next.filter(i => c!.lands[i].own === 0).length;
    if (f) t.append(row('Síla soupeře', starsE(f.stars)), row('Bitva', KINDS[k] + ', asi ' + minutes(c, l, k) + '\u00a0minut'), l.own < 0 && !th ? row('Brání ho', RACES[raceOf(c, l)].name) : '');
    const x = btn('pl-x', () => { sh.click(); pick(-1); }, icon('zavrit'));
    x.setAttribute('aria-label', 'Zavřít');
    fill([
      x, h('div', 'pl-h', h('h3', '', l.name), h('p', 'pl-who', dot(th ? c.threat!.by : l.own), th ? people(c.threat!.by) + ' útočí' : whose(l))),
      y === 3 && h('p', 'pl-no', `Napadneš ho, až budeš držet ${SIEGE} území kolem něj. Teď ${n === 1 ? 'držíš jedno' : n ? 'držíš ' + n : 'nedržíš žádné'}.`),
      y === 2 && h('p', 'pl-no', 'Nesousedí s žádným tvým územím.'),
      y === 4 && !th && !!c.threat && h('p', 'pl-no', 'Nejdřív rozhodni o napadeném území ' + c.lands[c.threat.land].name + '.'),
      !!f && t,
      !!f && !th && !!l.worn && h('p', 'pl-gain', icon('rozebrat'), h('span', '', h('b', '', 'Posádka je oslabená. '), 'Z minulého boje se ještě nevzpamatovala.')),
      th && h('p', 'txt', 'Musíš vydržet ' + plural(f!.hold, 'vlnu', 'vlny', 'vln') + '. Věže, posádka i dílna už tam stojí.'),
      k === 'srazka' && !!f && h('p', 'txt', 'Obě armády už stojí proti sobě a ruda tu není. Kdo o svou armádu přijde, ustoupí.'),
      h('p', 'pl-gain', icon(GAIN_IC[l.gain]), h('span', '', h('b', '', l.own === 0 ? 'Přináší ti ' : 'Přinese ti '), GAINS[l.gain].one(worth(l)))),
      !!l.twist && h('p', 'pl-gain tw', icon('boure'), h('span', '', h('b', '', TWISTS[l.twist].name + '. '), TWISTS[l.twist].desc)),
      t2,
    ], th ? [btn('go', () => attack(l), h('span', '', 'Bránit')), btn('plain', () => attack(l, true), icon('dva'), h('span', '', 'S kamarádem')), btn('link', () => { sh.click(); c!.news = leave(c!); keepCamp(c!); play(); }, 'Nechat ho být')]
      : y === 0 ? [btn('go', () => attack(l), h('span', '', 'Zaútočit')), btn('plain', () => attack(l, true), icon('dva'), h('span', '', 'S kamarádem'))] : []);
  };
  const item = (l: Land): HTMLElement => btn('pl-it', () => { sh.click(); pick(l.id, true); }, dot(l.own), h('span', 'pl-n', h('b', '', l.name), h('span', '', GAINS[l.gain].one(worth(l)))), starsE(stars(c!, l)));
  const overview = (): void => {
    if (!c) return;
    if (c.done) {
      fill([h('div', 'pl-h', h('h3', '', 'Planeta je tvoje'), h('p', 'pl-who', 'Všechna tři hlavní města padla')), h('div', 't-g', row('Vyhrané bitvy', String(c.won)), row('Prohrané bitvy', String(c.lost)), row('Čas v boji', num(Math.round(c.time / 60)) + '\u00a0minut'), row('Tvoje území', mine(c).length + ' ze 42'), row('Obtížnost', DIFFS[c.diff].name))],
        [btn('go', () => { sh.click(); dropCamp(); restart(); }, h('span', '', 'Nové dobývání'))]);
      return;
    }
    if (c.fight) {
      const l = c.lands[c.fight.land];
      if (left === null) { fill([h('div', 'pl-h', h('h3', '', l.name)), h('p', 'txt', 'Hledám rozehranou bitvu…')]); return; }
      if (left) fill([h('div', 'pl-h', h('h3', '', l.name), h('p', 'pl-who', 'Bitva ještě neskončila')), h('p', 'txt', left === 'sam' ? 'Čeká na tebe přesně tam, kde jsi skončil.' : 'Rozehrál jsi ji s kamarádem. Dohrajete ji, až se zase sejdete ve hře ve dvou.')],
        [btn('go', () => { sh.click(); if (left === 'sam') sh.resume(); else sh.duo(); }, h('span', '', left === 'sam' ? 'Vrátit se do bitvy' : 'Otevřít hru ve dvou')), btn('link', () => { sh.click(); sure(l); }, 'Vzdát ji')]);
      else fill([h('div', 'pl-h', h('h3', '', l.name)), h('p', 'txt', 'Rozehraná bitva se nestihla uložit. Nic se neděje, můžeš do ní jít znovu.')], [btn('go', () => { sh.click(); c!.fight = null; keepCamp(c!); done(l.id); }, h('span', '', 'Pokračovat'))]);
      return;
    }
    const o = open(c).sort((a, b) => stars(c!, a) - stars(c!, b));
    const down = (c.row ?? 0) >= 2 && c.diff > 0 && DIFFS[c.diff - 1];
    fill([h('div', 'pl-h', h('h3', '', 'Kam teď?'), h('p', 'pl-who', 'Klepni na území na planetě nebo tady')),
      down && h('div', 'pl-easy', h('span', '', 'Poslední bitvy nevyšly.'), btn('plain', () => { sh.click(); c!.diff--; c!.row = 0; keepCamp(c!); overview(); }, 'Snížit obtížnost na ' + down.name)),
      h('div', 'pl-list', ...o.map(item))]);
  };
  const lose = (): void => { if (left) sh.forget(left); left = null; };
  const sure = (l: Land): void => {
    ask('Vzdát bitvu?', h('p', 'txt', c!.fight!.kind === 'branit' ? `Počítá se jako prohra. Přijdeš o území ${l.name} a soupeři budou hrát.` : 'Počítá se jako prohra. O nic nepřijdeš, ale soupeři budou hrát.'),
      [btn('plain bad', () => { sh.click(); report({ seed: c!.seed, land: l.id }, false, 0); lose(); c = loadCamp(); shut(); play(); }, 'Vzdát'), btn('go', () => { sh.click(); shut(); }, h('span', '', 'Zpět'))]);
  };
  const pick = (i: number, face = false): void => {
    sel = i;
    if (g) { g.sel = i; if (i >= 0 && face) g.face(i); }
    if (i >= 0 && c) land(c.lands[i]); else overview();
    side.classList.toggle('jedno', i >= 0);
    side.scrollTop = 0;
    size();
  };

  /* ───────────── Head, benefits, improvements ───────────── */

  const head = (): void => {
    if (!c) return;
    const riv = h('div', 'pl-riv', ...c.who.map((q, i) => { const n = c!.lands.filter((_, j) => owner(j) === i).length; return h('span', q.alive || !i ? '' : 'pryc', dot(i), i ? RACES[q.race].name : 'Ty', h('b', '', q.alive || !i ? String(n) : GONE[q.race])); }));
    const bb = btn('back', () => { sh.click(); back(); }, icon('zpet'), h('span', '', 'Zpět')), up = btn('back pl-b', () => { sh.click(); owned(); }, icon('hvezda'), h('span', '', 'Co mám')), op = btn('back pl-b ik', () => { sh.click(); options(); }, icon('nastaveni'));
    op.setAttribute('aria-label', 'Nastavení dobývání');
    top.replaceChildren(bb, h('div', 'pl-tt', h('h2', '', 'Dobývání planety'), h('span', '', young ? '' : c.done ? 'Hotovo' : 'Tah ' + c.turn)), young ? '' : up, young ? '' : op, riv);
  };
  const shut = (): void => { over.hidden = true; over.replaceChildren(); };
  const ask = (title: string, body: HTMLElement, acts: HTMLElement[], cls = ''): void => { over.replaceChildren(h('div', 'box ' + cls, h('h2', '', title), body, h('div', 'row', ...acts))); over.hidden = false; };
  const owned = (): void => {
    if (!c) return;
    const s = sums(c), line = (ic: IconName, a: string, b: string): HTMLElement => h('div', 'pl-bo', h('span', 'uk-i', icon(ic)), h('span', 'uk-t', h('b', '', a), h('span', '', b)));
    const gains = (Object.keys(GAINS) as Gain[]).filter(k => s[k]).map(k => line(GAIN_IC[k], GAINS[k].name, GAINS[k].one(s[k]))), up = [...new Set(c.boons)].map(b => BOON[b]).map(b => line(b.ic as IconName, b.name + (count(c!, b.id) > 1 ? ' ×' + count(c!, b.id) : ''), b.desc));
    ask('Co si neseš do každé bitvy', h('div', 'pl-own', h('h4', '', 'Z tvých území'), h('div', 'pl-gr', ...gains), h('h4', '', 'Vylepšení'), up.length ? h('div', 'pl-gr', ...up) : h('p', 'txt', 'Zatím žádná. Po každé vyhrané bitvě si jedno ze tří vybereš.')), [btn('go', () => { sh.click(); shut(); }, h('span', '', 'Zpět'))], 'b-own');
  };
  const options = (): void => {
    if (!c) return;
    let sureT = false;
    const end = btn('plain bad', () => { sh.click(); if (!sureT) { sureT = true; end.textContent = 'Opravdu začít znovu? Klepni ještě jednou'; return; } lose(); dropCamp(); shut(); restart(); }, 'Vzdát dobývání a začít nové');
    ask('Nastavení dobývání', h('div', 'opts', seg('Obtížnost', DIFFS.map((q, i) => ({ v: i, name: q.name })), () => c!.diff, v => { c!.diff = v; keepCamp(c!); }, v => 'Platí od příští bitvy. ' + DIFFS[v].desc), end), [btn('go', () => { sh.click(); shut(); if (!show.length) pick(sel); }, h('span', '', 'Hotovo'))], 'b-own');
  };
  const reward = (): void => {
    if (!c?.offer) return;
    const card = (b: Boon): HTMLElement => btn('pick power', () => { sh.click(); sh.sound('hotovo', 0.9, 0.8); take(c!, b.id); keepCamp(c!); if (c!.offer) reward(); else { shut(); play(); } }, h('span', 'p-ic', icon(b.ic as IconName)), h('b', '', b.name), h('span', 'p-d', b.desc), h('span', 'p-k', b.race !== undefined ? 'Umí jen tvoje rasa' : b.hero ? 'Pro velitele' : count(c!, b.id) ? 'Už ho máš, zesílí' : 'Do každé další bitvy'));
    over.replaceChildren(h('div', 'box b-pick', h('h2', '', c.picks > 1 ? 'Hlavní město padlo. Vyber si dvě vylepšení' : 'Vyber si vylepšení'), h('div', 'picks', ...c.offer.map(i => card(BOON[i])))));
    over.hidden = false;
  };

  /* ───────────── Moves of both sides ───────────── */

  /** Owners as they were before all this happened. */
  const before = (d: readonly Deed[]): number[] => { const v = c!.lands.map(l => l.own); for (const q of [...d].reverse()) if (q.k === 'padl') for (const i of q.all ?? []) v[i] = q.by; else if (q.k === 'konec') for (const i of q.all ?? []) v[i] = -1; else if (q.k === 'zabral' || q.k === 'vzal') v[q.land] = q.to ?? -1; return v; };
  /** First the result of the battle, then the reward, then what rivals did. */
  const play = (): void => {
    if (!c) return;
    const own = c.news.filter(d => d.own), now = own.length ? own : c.offer ? [] : c.news;
    pick(-1);
    if (!now.length) { view = null; done(); return; }
    view = before(c.news);
    show = now.map(d => ({ d, t: 0 }));
    then = () => { c!.news = c!.news.filter(d => !now.includes(d)); keepCamp(c!); if (c!.offer) { view = before(c!.news); head(); paint(); overview(); setTimeout(() => { if (!dead) reward(); }, 250); } else if (c!.news.length) play(); else { view = null; done(); } };
    feed.replaceChildren();
    head(); paint();
    fill([h('div', 'pl-h', h('h3', '', own.length ? 'Výsledek bitvy' : 'Soupeři jsou na tahu'))], [btn('plain', () => { sh.click(); skip(); }, 'Přeskočit')]);
    size();
  };
  const step = (q: Deed): void => {
    const R = c!.who[q.by].race, l = c!.lands[q.land], me = q.by === 0, lost = q.k === 'vzal' && q.to === 0, at = q.to !== undefined && q.to >= 0 ? TO[c!.who[q.to].race] : '';
    const t = me ? (q.k === 'konec' ? 'Planeta je tvoje' : q.k === 'vzal' ? 'Dobyl jsi území' : q.k === 'ubranil' ? 'Ubránil jsi území' : 'Útok se nepovedl') : lost ? TOOK_ME[R] : q.k === 'vzal' || q.k === 'neuspel' ? DID[q.k][R] + ' ' + at : DID[q.k as 'padl'][R];
    feed.append(h('div', 'nw' + (q.k === 'utoci' || lost || (me && q.k === 'neuspel') ? ' zle' : ''), dot(q.by), h('span', '', h('b', '', t), h('span', '', q.k === 'padl' ? 'Zbylá území zůstala bez pána' : q.k === 'konec' ? 'Zbytek se vzdal bez boje' : l.name))));
    while (feed.children.length > 3) feed.firstElementChild!.remove();
    g?.face(q.land);
    if (q.from !== q.land) arcs.push({ a: q.from, b: q.land, t: 0, hex: COLORS[c!.who[q.by].color].hex, hit: q.k !== 'neuspel' });
    if (q.k === 'utoci' || lost) sh.sound('poplach', 0.8); else if (me || q.k === 'padl') sh.sound(q.k === 'neuspel' ? 'stitdolu' : 'povyseni', 0.7, q.k === 'neuspel' ? 0.7 : 0.9); else sh.sound('start', 0.3, 1.8);
  };
  const land2 = (q: Deed): void => { if (!view) return; if (q.k === 'padl' || q.k === 'konec') for (const i of q.all ?? []) view[i] = q.k === 'padl' ? -1 : 0; else if (q.k === 'zabral' || q.k === 'vzal') view[q.land] = q.by; };
  const skip = (): void => { for (const s of show) { if (s.t === 0) step(s.d); land2(s.d); } arcs = []; show = []; then(); };
  /** All seen: the player is on the move. */
  const done = (i = -1): void => {
    head(); paint();
    setTimeout(() => { if (!dead && !show.length) feed.replaceChildren(); }, 4500);
    if (c!.offer) { overview(); reward(); return; }
    if (c!.threat && !c!.fight) i = c!.threat.land;
    pick(i, true);
  };

  /* ───────────── Fingers and mouse ───────────── */

  const P = new Map<number, { x: number; y: number }>();
  let moved = 0, lt = 0, pinch = 0;
  const zoom = (z: number): void => { if (g) g.zoom = Math.max(0.85, Math.min(2.2, z)); };
  ov.addEventListener('pointerdown', e => { ov.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 1) moved = 0; lt = e.timeStamp; pinch = 0; g?.hold(); idle = 0; });
  ov.addEventListener('pointermove', e => {
    const q = P.get(e.pointerId);
    if (g && !P.size && e.pointerType === 'mouse') { const r = ov.getBoundingClientRect(); g.hover = young || show.length || c?.fight || c?.done ? -1 : g.pick(e.clientX - r.left, e.clientY - r.top, r.width, r.height); ov.style.cursor = g.hover >= 0 ? 'pointer' : ''; }
    if (!q || !g) return;
    const dx = e.clientX - q.x, dy = e.clientY - q.y;
    q.x = e.clientX; q.y = e.clientY;
    if (P.size > 1) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom(g.zoom * d / pinch); pinch = d; moved = 99; return; }
    moved += Math.hypot(dx, dy);
    if (moved > 5) g.drag(dx, dy, ov.clientHeight, (e.timeStamp - lt) / 1000);
    lt = e.timeStamp;
  });
  const up = (e: PointerEvent): void => {
    const q = P.get(e.pointerId);
    P.delete(e.pointerId);
    pinch = 0;
    if (e.timeStamp - lt > 90) g?.hold();
    if (!q || !g || !c || e.type !== 'pointerup' || moved > 8 || young || show.length || c.fight || c.done) return;
    const r = ov.getBoundingClientRect(), i = g.pick(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
    if (i !== sel) sh.click();
    pick(i);
  };
  ov.addEventListener('pointerleave', () => { if (g) g.hover = -1; });
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
  ov.addEventListener('wheel', e => { e.preventDefault(); if (g) zoom(g.zoom * Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
  const key = (e: KeyboardEvent): void => {
    const a = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (a && g && over.hidden && !(e.target as HTMLElement).closest?.('.seg')) { g.nudge(a[0] * 0.35, a[1] * 0.3); idle = 0; e.preventDefault(); return; }
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    const shutIt = !over.hidden && !c?.offer;
    if (!shutIt && sel < 0) return;
    if (shutIt) shut(); else pick(-1);
    e.preventDefault(); e.stopImmediatePropagation();
  };
  addEventListener('keydown', key, true);
  const ro = new ResizeObserver(size);
  ro.observe(box); ro.observe(side);

  /* ───────────── Marks above the ground ───────────── */

  const star = (q: CanvasRenderingContext2D, x: number, y: number, s: number): void => { q.beginPath(); for (let a = 0; a < 10; a++) { const r = a % 2 ? s * 0.45 : s, u = -Math.PI / 2 + (a * Math.PI) / 5; q.lineTo(x + Math.cos(u) * r, y + Math.sin(u) * r); } q.closePath(); q.fill(); };
  const marks = (): void => {
    const q = ov.getContext('2d')!, w = ov.clientWidth, H = ov.clientHeight, k = ov.width / Math.max(1, w);
    q.setTransform(k, 0, 0, k, 0, 0);
    q.clearRect(0, 0, w, H);
    if (!g || !c) return;
    const f = free();
    c.lands.forEach((l, i) => {
      const th = f && c!.threat?.land === i;
      if (!th && i !== sel && !(f && why(c!, l) === 0)) return;
      const p = g!.project(CELLS[i].c.map(v => v * (l.cap >= 0 ? 1.2 : 1.1)) as unknown as V3, w, H);
      if (p.z < 0.44) return;
      q.globalAlpha = 1;
      if (th) { const z = 14 + 2 * Math.sin(g!.time * 6); q.fillStyle = '#e2482e'; q.beginPath(); q.moveTo(p.x, p.y - z * 1.5); q.lineTo(p.x + z, p.y - z * 0.3); q.lineTo(p.x, p.y + z * 0.9); q.lineTo(p.x - z, p.y - z * 0.3); q.closePath(); q.fill(); q.fillStyle = '#fff'; q.fillRect(p.x - 1.7, p.y - z * 0.95, 3.4, z * 0.8); q.fillRect(p.x - 1.7, p.y + z * 0.05, 3.4, 3.4); return; }
      if (l.own === 0 || (p.y < head0 + 12 && i !== sel)) return;
      const n = stars(c!, l), s = (i === sel ? 5.6 : 4.4) * Math.min(1.25, Math.max(1, p.k / 190)), W = n * s * 2.5;
      q.fillStyle = 'rgb(14 12 11/.74)';
      q.beginPath(); q.roundRect(p.x - W / 2 - 5, p.y - s - 4, W + 10, s * 2 + 8, 4); q.fill();
      q.fillStyle = n > 3 ? '#ff8a6e' : '#ffc774';
      for (let j = 0; j < n; j++) star(q, p.x + (j - (n - 1) / 2) * s * 2.5, p.y + s * 0.08, s);
    });
    q.lineCap = 'round';
    for (const a of arcs) {
      const A = CELLS[a.a].c, B = CELLS[a.b].c, col = css(a.hex), part = Math.min(1, a.t / 0.9);
      q.globalAlpha = Math.max(0, Math.min(1, (STEP - a.t) * 2.5));
      // A dark edge keeps the line readable on ice and sand.
      for (const [lw, st] of [[7, 'rgb(10 8 7/.6)'], [3.6, col]] as const) {
        q.lineWidth = lw; q.strokeStyle = st;
        q.beginPath();
        let on = false;
        for (let j = 0; j <= 24; j++) { const t = (j / 24) * part, m = [0, 1, 2].map(z => A[z] * (1 - t) + B[z] * t), r = (1.04 + 0.17 * Math.sin(Math.PI * t)) / Math.hypot(...m), p = g.project([m[0] * r, m[1] * r, m[2] * r], w, H); if (!p.front) { on = false; continue; } if (on) q.lineTo(p.x, p.y); else q.moveTo(p.x, p.y); on = true; }
        q.stroke();
      }
      if (a.t > 0.85) { const p = g.project(B.map(v => v * 1.02) as unknown as V3, w, H), u = Math.min(1, (a.t - 0.85) / 0.7); if (p.front) { q.lineWidth = 4.5 * (1 - u); q.strokeStyle = a.hit ? '#fff3d8' : col; q.beginPath(); q.arc(p.x, p.y, 6 + u * p.k * 0.3, 0, 7); q.stroke(); } }
      q.globalAlpha = 1;
    }
  };

  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const frame = (dt: number): void => {
    if (dead) return;
    idle += dt;
    if (show.length && over.hidden) {
      const s = show[0], was = s.t;
      if (was === 0) step(s.d);
      s.t += dt;
      if (s.d.k === 'konec') {
        // A wave of his colour runs over the whole planet.
        const a = s.d.all ?? [], n = (t: number): number => Math.max(0, Math.min(a.length, Math.ceil(((t - 0.4) / 2.2) * a.length)));
        if (n(s.t) > n(was)) { for (let i = n(was); i < n(s.t); i++) view![a[i]] = 0; head(); paint(); if (n(was) % 4 === 0) sh.sound('hotovo', 0.35, 0.7 + s.t * 0.25); }
      } else if (was < 0.95 && s.t >= 0.95) { land2(s.d); head(); paint(); }
      if (s.t > (s.d.k === 'konec' ? 3.4 : STEP)) { show.shift(); if (!show.length) then(); }
    }
    for (const a of arcs) a.t += dt;
    arcs = arcs.filter(a => a.t < STEP - 0.1);
    settle(1 - Math.exp(-dt * 8));
    if (g && !g.dead) { g.draw(dt, sel < 0 && !show.length && !P.size && (young || idle > 5) && over.hidden && !still.matches ? 0.05 : 0); marks(); }
    if (P.size || g?.busy) idle = 0;
  };

  const ready = (made = false): void => {
    side.hidden = top.hidden = false;
    if (!made) make();
    head();
    size();
    play();
    if (c!.fight) void sh.left(c!).then(v => { left = v; if (!dead && c?.fight) overview(); });
  };
  const restart = (): void => { g?.dispose(); g = null; fresh(); c = null; view = null; sel = -1; show = []; arcs = []; feed.replaceChildren(); begin(); };
  if (c) ready(); else begin();
  return { off: () => { dead = true; removeEventListener('keydown', key, true); ro.disconnect(); g?.dispose(); }, frame };
}
