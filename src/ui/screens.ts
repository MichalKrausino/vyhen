// Everything outside a match: title, match set-up, arsenal, settings, help. Plus the panels shown over a match.
import { COLORS, css } from '../render/looks.js';
import { DEFS, Def, KEY, TPS } from '../sim/defs.js';
import { HEROES, OPENS, SKILLS, Skill } from '../sim/heroes.js';
import { STYLES } from '../sim/ai.js';
import { BIOMES, BIOME_NAMES, MapCfg, SHAPES, makeMap } from '../sim/map.js';
import type { MatchCfg, SlotCfg } from '../sim/world.js';
import type { Session } from '../play/session.js';
import { IconName, Kid, btn, clock, flag, h, icon, num, num1, plural, put } from './dom.js';
import { group, seg, slider, toggle } from './forms.js';
import { overlay } from './over.js';
import { paintMap } from './minimap.js';
import { S, save } from './settings.js';
import { waveNo } from '../sim/survival.js';
import { ARMOR, ARMS, DIFFS, SKILL_IC, SURV, dps, extras, moves, reach, short, versus } from './texts.js';
import type { Stage } from './stage.js';
import { PATH_IC, mine, order, pathInfo } from './tree.js';
import { PERKS, Path, RACES } from '../sim/tree.js';
import { foePick, raceOk, racePick } from './races.js';
import { loadCamp } from '../camp/store.js';
import type { Portraits } from './portraits.js';

/** What the screens need from the application. */
export interface Shell {
  stage: Stage;
  P: Portraits;
  /** Description of a saved match, or null. */
  saved(): Promise<{ title: string; sub: string } | null>;
  savedHere(): { title: string; sub: string } | null;
  resume(): void;
  start(cfg: MatchCfg, guided?: boolean): void;
  click(): void;
  /** Settings that act immediately. */
  apply(): void;
  /** Twenty seconds of a giant battle to measure the device. */
  test(): void;
  duo(root: HTMLElement, back: () => void): () => void;
  planet(root: HTMLElement, back: () => void): () => void;
  /** Who has the game open right now, and a match that waits for our return. */
  mate(): string | null;
  waiting(): { name: string; go: () => void } | null;
  /** Install or share hint, when the platform offers it. */
  extras(): HTMLElement | null;
}
export type Name = 'titul' | 'bitva' | 'preziti' | 'planeta' | 'dva' | 'arzenal' | 'nastaveni' | 'napoveda';

export interface Setup { biome: number; /** Plan of the map, see SHAPES. */ shape: number; size: number; seed: number; sides: '1v1' | '2v2' | 'ffa'; diff: number; style: number; metal: number; army: number; fog: boolean; /** Supplies, laboratories, weather. */ events: boolean; /** Race of the computer, below zero any. */ foe?: number }
const BASE: Setup = { biome: 0, shape: 0, size: 144, seed: 1, sides: '1v1', diff: 0, style: -1, metal: 900, army: 1, fog: true, events: true, foe: -1 };
export const roll = (): number => 1 + Math.floor(Math.random() * 99999);
const AI_NAMES = ['Kovář', 'Tavič', 'Horník', 'Slévač', 'Strojník', 'Válcíř', 'Palič'];
/** Army limits per number of players, so that phones keep up. */
const CAPS: Record<number, number[]> = { 2: [250, 450, 800], 4: [150, 270, 420] };
export const mapOf = (q: Pick<Setup, 'biome' | 'size' | 'seed' | 'shape'>, slots: number): MapCfg => ({ size: q.size, slots, seed: q.seed, biome: q.biome, liquid: BIOMES[q.biome].liquid, relief: BIOMES[q.biome].relief, ore: 1, shape: q.shape });
export const myName = (): string => S.name.trim() || 'Ty';

/** Race of a computer player: chosen, or drawn with the map. */
const foeRace = (q: Setup, i: number): number => { const f = q.foe ?? 0; return f < 0 ? (((q.seed * 7919) >>> 3) + i * 5) % RACES.length : raceOk(f); };

export function battle(q: Setup): MatchCfg {
  const n = q.sides === '1v1' ? 2 : 4, used = [S.color], pick = (): number => { const c = [1, 0, 2, 3, 4, 6, 8, 5, 7].find(i => !used.includes(i))!; used.push(c); return c; };
  const slots: SlotCfg[] = [];
  for (let i = 0; i < n; i++) {
    const team = q.sides === 'ffa' ? i : i % 2, st = q.style < 0 ? (q.seed + i * 5 + (q.seed >> 3)) % 4 : q.style;
    slots.push({ kind: i ? 'ai' : 'human', team, name: i ? AI_NAMES[(q.seed + i * 3) % AI_NAMES.length] : myName(), color: i ? pick() : S.color, diff: i && q.sides === '2v2' && team === 0 ? Math.max(1, Math.min(3, q.diff)) : q.diff, style: st, spawn: i, race: i ? foeRace(q, i) : raceOk(S.race) });
  }
  // Two against two: partners start next to each other.
  if (n === 4 && q.sides === '2v2') { slots[2].spawn = 1; slots[1].spawn = 2; }
  return { map: mapOf(q, n), slots, mode: 'bitva', metal: q.metal, cap: CAPS[n][q.army], fog: q.fog, diff: q.diff, events: q.events !== false };
}
export function survival(q: Setup, friends = 1): MatchCfg {
  return {
    map: mapOf({ ...q, size: 128 }, 1), mode: 'preziti', metal: q.metal, cap: 500, fog: q.fog, diff: q.diff, events: q.events !== false, foe: q.foe ?? -1,
    slots: Array.from({ length: friends }, (_, i) => ({ kind: 'human' as const, team: 0, name: i ? 'Spoluhráč' : myName(), color: i ? (S.color === 1 ? 0 : 1) : S.color, diff: 1, style: 0, spawn: i, race: i ? 0 : raceOk(S.race) })),
  };
}

/** Which directions of development are open and what opens the rest. */
export function pathRow(race: number): HTMLElement {
  const all = order(race), have = mine(race, S.dirs);
  return h('div', 'field', h('span', 'f-l', 'Směry vývoje'), h('div', 'smery', ...all.map(a => h('span', have.includes(a) ? 'sm' : 'sm ne', icon(have.includes(a) ? PATH_IC[a.key] : 'zamek'), a.name))),
    h('p', 'f-d', have.length < all.length ? 'V bitvě vybíráš ze tří. Každá dohraná bitva otevře další směr.' : 'Máš všechny. V bitvě ti z nich vždycky padnou tři.'));
}

export class Screens {
  readonly root = h('div', 'menu');
  now: Name = 'titul';
  private off: (() => void) | null = null;
  constructor(readonly sh: Shell) {}

  /** Where the screen for two was opened from. */
  private from: Name = 'titul';

  open(n: Name): void {
    this.off?.();
    this.off = null;
    this.from = this.now === 'planeta' ? 'planeta' : 'titul';
    this.now = n;
    this.root.className = 'menu m-' + n;
    this.root.replaceChildren();
    const st = this.sh.stage;
    st.mode = n === 'arzenal' ? 'hala' : 'titul';
    if (n !== 'arzenal') st.inspect(null);
    switch (n) {
      case 'titul': this.title(); break;
      case 'bitva': this.setup(false); break;
      case 'preziti': this.setup(true); break;
      case 'arzenal': this.arsenal(); break;
      case 'nastaveni': this.root.append(this.sheet('Nastavení', settings(this.sh), () => this.open('titul'))); break;
      case 'napoveda': this.root.append(this.sheet('Ovládání', help(), () => this.open('titul'))); break;
      case 'dva': this.off = this.sh.duo(this.root, () => this.open(this.from)); break;
      case 'planeta': this.off = this.sh.planet(this.root, () => this.open('titul')); break;
    }
    this.layout();
  }
  /** A battle begins: whatever ran on the screen stops. */
  leave(): void { this.off?.(); this.off = null; }
  back(): void { if (this.now !== 'titul') { this.sh.click(); this.open(this.now === 'dva' ? this.from : 'titul'); } }

  /** Tell the scene which part of the screen stays free. */
  layout(): void {
    const st = this.sh.stage, W = innerWidth, H = innerHeight, tall = matchMedia('(max-aspect-ratio:13/10) and (max-width:1100px)').matches, p = this.root.querySelector<HTMLElement>('[data-cover]');
    st.pad = { l: 0, r: 0, t: 0, b: 0 };
    if (!p) return;
    const r = p.getBoundingClientRect();
    if (p.dataset.cover === 'l') { if (tall) st.pad.b = H - r.top; else st.pad.l = r.right; }
    if (p.dataset.cover === 'r') { if (tall) st.pad.b = H - r.top; else st.pad.r = W - r.left; }
    const q = this.root.querySelector<HTMLElement>('[data-cover2]');
    if (q) { const o = q.getBoundingClientRect(); if (tall) st.pad.t = o.bottom; else st.pad.l = o.right; }
  }

  private sheet(title: string, body: Kid, back: () => void, foot?: Kid): HTMLElement {
    const x = btn('back', () => { this.sh.click(); back(); }, icon('zpet'), h('span', '', 'Zpět'));
    const s = h('section', 'sheet', h('header', '', x, h('h2', '', title)), h('div', 'body', body), foot && h('footer', '', foot));
    return s;
  }

  /* ───────────── Title ───────────── */

  private title(): void {
    const list = h('nav', 'plates'), sh = this.sh;
    list.dataset.cover = 'l';
    const item = (name: string, sub: string, ic: IconName, f: () => void, main = false): HTMLButtonElement => { const b = btn('plate' + (main ? ' main' : ''), () => { sh.click(); f(); }, h('span', 'pl-i', icon(ic)), h('b', '', name), h('span', '', sub)); list.append(b); return b; };
    this.root.append(h('h1', 'sr', 'Výheň'), list);
    let seen = '';
    const fill = (sv: { title: string; sub: string } | null): void => {
      const wt = sh.waiting(), first = !S.guided && !sv && !wt, ex = sh.extras();
      // Rebuild only when something changed, or a click on its way would get lost.
      const cp = loadCamp(), now = [sh.mate(), wt?.name, sv?.title, sv?.sub, first, S.best.preziti, cp?.seed, cp?.turn, cp?.fight?.land, cp?.done, ex?.textContent].join('|');
      if (now === seen) return;
      seen = now;
      list.replaceChildren();
      if (wt) item('Vrátit se do hry', wt.name + ' na tebe čeká', 'dva', wt.go, true);
      if (sv) item('Pokračovat', sv.title + ', ' + sv.sub, 'hrat', () => sh.resume(), !wt);
      if (first) item('První bitva', 'S průvodcem, asi deset minut', 'vlajka', () => sh.start(guideCfg(), true), true);
      item('Rychlá bitva', 'Proti počítači', 'tank', () => this.open('bitva'), !sv && !first && !wt);
      item('Dobývání planety', !cp ? 'Velké tažení, asi 25 bitev' : cp.done ? 'Planeta je tvoje' : cp.fight ? 'Rozehraná bitva: ' + cp.lands[cp.fight.land].name : cp.threat ? 'Soupeř útočí na tvoje území' : 'Tah ' + cp.turn + ', držíš ' + cp.lands.filter(l => l.own === 0).length + '\u00a0území', 'planeta', () => this.open('planeta'));
      item('Přežití', S.best.preziti ? 'Nejlepší výsledek: vlna ' + S.best.preziti : 'Braň pevnost proti vlnám', 'vez', () => this.open('preziti'));
      item('Ve dvou', sh.mate() ? sh.mate() + ' je teď tady' : 'S kamarádem, spolu i proti sobě', 'dva', () => this.open('dva'));
      const small = h('div', 'small');
      for (const [n, ic, to] of [['Arzenál', 'dilna', 'arzenal'], ['Ovládání', 'prst', 'napoveda'], ['Nastavení', 'nastaveni', 'nastaveni']] as [string, IconName, Name][]) small.append(btn('plate s', () => { sh.click(); this.open(to); }, icon(ic), h('b', '', n)));
      list.append(small);
      if (ex) list.append(ex);
      this.layout();
    };
    let last = sh.savedHere();
    fill(last);
    void sh.saved().then(v => { last = v; if (this.now === 'titul' && list.isConnected) fill(v); });
    this.again = () => fill(last);
  }
  private again: () => void = () => {};
  /** Somebody came or left: update the title only when it says something new. */
  refresh(): void { if (this.now === 'titul' && this.root.isConnected) this.again(); }

  /* ───────────── Match set-up ───────────── */

  private setup(surv: boolean): void {
    const k = surv ? 'preziti' : 'bitva', q: Setup = { ...BASE, ...(S.last[k] as Partial<Setup> | undefined), seed: roll() };
    if (surv && !(S.last[k])) q.metal = 900;
    const form = h('div', 'form');
    /* Directions belong to a race, so their row changes with it. */
    let row = pathRow(raceOk(S.race));
    form.append(mapPick(q, () => (surv ? 1 : q.sides === '1v1' ? 2 : 4), surv), h('div', 'opts',
      racePick(this.sh.P, S.color, () => raceOk(S.race), v => { S.race = v; save(); const n = pathRow(v); row.replaceWith(n); row = n; }),
      foePick(() => q.foe ?? -1, v => { q.foe = v; }, surv ? 'Kdo útočí' : 'Rasa soupeře', surv),
      !surv && seg('Kdo proti komu', [{ v: '1v1', name: 'Jeden na jednoho' }, { v: '2v2', name: 'Dva na dva' }, { v: 'ffa', name: 'Každý sám' }] as const, () => q.sides, v => { q.sides = v; form.dispatchEvent(new Event('mapa')); }, v => v === '1v1' ? 'Ty proti jednomu soupeři.' : v === '2v2' ? 'Počítač hraje i tvého spojence.' : 'Čtyři hráči, vyhraje poslední základna.'),
      seg('Obtížnost', (surv ? SURV : DIFFS).map((d, i) => ({ v: i, name: d.name })), () => q.diff, v => { q.diff = v; }, v => (surv ? SURV : DIFFS)[v].desc),
      !surv && seg('Povaha soupeře', [{ v: -1, name: 'Náhodná' }, ...STYLES.map((s, i) => ({ v: i, name: s.name }))], () => q.style, v => { q.style = v; }, v => v < 0 ? 'Poznáš ji až podle toho, co na tebe přijede.' : STYLES[v].desc),
      seg('Zásoby kovu na začátku', [{ v: 500, name: '500' }, { v: 900, name: '900' }, { v: 2500, name: '2\u00a0500' }, { v: 8000, name: '8\u00a0000' }], () => q.metal, v => { q.metal = v; }, v => v <= 500 ? 'Pomalý rozjezd, každý důl se počítá.' : v <= 900 ? 'Běžný start.' : v <= 2500 ? 'Rychlá první vlna strojů.' : 'Rovnou k velkým strojům.'),
      !surv && seg('Velikost armád', [{ v: 0, name: 'Menší' }, { v: 1, name: 'Velké' }, { v: 2, name: 'Obří' }], () => q.army, v => { q.army = v; }, v => 'Nejvýš ' + CAPS[q.sides === '1v1' ? 2 : 4][v] + ' bodů armády na hráče. Tank bere 1, kolos 20.'),
      toggle('Mlha války', 'Vidíš jen tam, kde máš stroje nebo stavby.', () => q.fog, v => { q.fog = v; }),
      toggle('Dění na mapě', 'Zásilky z oběžné dráhy, opuštěné laboratoře, bouře a meteority.', () => q.events, v => { q.events = v; }),
      row,
    ));
    const go = btn('go', () => { S.last[k] = { ...q }; save(); this.sh.start(surv ? survival(q) : battle(q)); }, h('span', '', surv ? 'Začít přežití' : 'Začít bitvu'));
    const s = this.sheet(surv ? 'Přežití' : 'Rychlá bitva', form, () => this.open('titul'), [go] as unknown as Kid);
    s.querySelector('footer')!.replaceChildren(h('span', 'f-note', surv ? 'Každá desátá vlna přivede kolosa. Hraje se, dokud stojí tvoje hlavní stavba.' : 'Vyhrává, kdo zničí všechny hlavní stavby soupeře.'), go);
    this.root.append(s);
  }

  /* ───────────── Arsenal ───────────── */

  private arsenal(): void {
    const sh = this.sh;
    let cat = 0, race = raceOk(S.race), cats: [string, (d: Def) => boolean][] = [];
    const shown = (d: Def): boolean => d.race === race && !d.hero && d.key !== 'odraz' && (d.tab !== '' || (!d.b && !d.wild));
    const all = (): [string, (d: Def) => boolean][] => ([
      ['Směry', () => false], ['Velitel', () => false], ['Pozemní', d => !d.b && !d.giant && !d.alt && d.nav !== 2], [race ? 'Létající' : 'Letadla', d => !d.b && !d.giant && d.alt > 0], ['Lodě', d => !d.b && !d.giant && d.nav === 2], ['Kolosy', d => d.giant],
      ['Základna', d => d.b && (d.tab === 'eko' || d.tab === 'vyroba') && !d.sup], ['Obrana', d => d.b && d.tab === 'obrana'], ['Superzbraně', d => d.b && !!d.sup],
    ] as [string, (d: Def) => boolean][]).filter((c, i) => i < 2 || DEFS.some(d => shown(d) && c[1](d)));
    const list = h('div', 'a-list'), tabs = h('div', 'a-tabs'), info = h('section', 'a-info'), hd = h('header', 'a-head', btn('back', () => { sh.click(); this.open('titul'); }, icon('zpet'), h('span', '', 'Zpět')), h('h2', '', 'Arzenál'));
    const who = h('div', 'a-rasy', ...RACES.map(r => btn('', () => { sh.click(); race = r.id; fill(); }, h('span', '', r.name))));
    who.setAttribute('role', 'tablist');
    const side = h('div', 'a-side', hd, who, tabs, list);
    side.dataset.cover2 = '1';
    info.dataset.cover = 'r';
    /** A direction of development: its text, with its strongest machine on the stand. */
    const pickPath = (a: Path): void => {
      const top = DEFS.find(d => a.rows[3].some(i => d.name === PERKS[i].name && !d.b)) ?? KEY[a.root.open[0]];
      sh.stage.inspect(top, S.color);
      for (const b of list.children) { const on = (b as HTMLElement).dataset.k === 'smer-' + a.key; flag(b, 'on', on); b.setAttribute('aria-current', String(on)); }
      info.replaceChildren(...pathInfo(a, mine(a.race, S.dirs).includes(a)));
      this.layout();
    };
    const pick = (d: Def): void => {
      sh.stage.inspect(d, S.color);
      for (const b of list.children) { flag(b, 'on', (b as HTMLElement).dataset.k === d.key); b.setAttribute('aria-current', String((b as HTMLElement).dataset.k === d.key)); }
      const v = versus(d), D = dps(d), top = Math.max(1, ...D), row = (a: string, b: string): HTMLElement => h('div', 'tr', h('span', '', a), h('b', '', b));
      info.replaceChildren(h('h3', '', d.name), h('p', 'role', d.role), h('p', 'txt', d.desc));
      const g = h('div', 't-g', row('Cena', num(d.cost * d.litter) + ' kovu'), row('Výroba', num(d.time) + ' s'), row('Výdrž', num(d.hp) + ', ' + ARMOR[d.arm]));
      for (const [a, b] of extras(d)) g.append(row(a, b));
      if (!d.b) g.append(row('Rychlost', num1(d.speed) + ', ' + moves(d)));
      if (reach(d)) g.append(row('Dostřel', num1(reach(d))));
      if (d.power) g.append(row('Elektřina', (d.power > 0 ? '+' : '−') + num(Math.abs(d.power))));
      if (d.income) g.append(row('Příjem', '+' + d.income + ' kovu/s'));
      if (d.shield) g.append(row('Štít', num(d.shield.hp)));
      info.append(g);
      if (D.some(x => x > 0)) { const t = h('div', 'bars'); ARMS.forEach((n, i) => { const f = h('span', 'fill'); f.style.transform = `scaleX(${(D[i] / top).toFixed(3)})`; t.append(h('span', '', n), h('span', 'meter', f), h('b', '', D[i] ? num(D[i]) : '0')); }); info.append(h('h4', '', d.weapons[0].kami ? 'Poškození výbuchem' : 'Poškození za sekundu'), t); }
      if (v.good.length && D.filter(x => x > 0).length > 1) info.append(h('p', 'txt t-ok', 'Silný proti ' + v.good.join(', ') + '.'));
      this.layout();
    };
    /** What the commander can learn. */
    const pickSkill = (k: Skill, slot: number): void => {
      sh.stage.inspect(KEY[HEROES[race].key], S.color);
      for (const b of list.children) { const on = (b as HTMLElement).dataset.k === 'um-' + k.key; flag(b, 'on', on); b.setAttribute('aria-current', String(on)); }
      const row = (a: string, b: string): HTMLElement => h('div', 'tr', h('span', '', a), h('b', '', b)), two = HEROES[race].can[slot].map(q => SKILLS[q]).find(q => q !== k), g = h('div', 't-g', row('Kdy', slot ? 'od ' + OPENS[slot] + '. úrovně' : 'od začátku'));
      if (k.how === 'aura') g.append(row('Působí', 'pořád'), row('Dosah', num1(k.r))); else { g.append(row('Dobíjí se', k.cd + ' s')); if (k.range) g.append(row('Dosah', num1(k.range))); g.append(row('Kolem dokola', num1(k.r))); }
      info.replaceChildren(h('h3', '', k.name), h('p', 'role', k.how === 'aura' ? 'Co z něj má armáda' : slot === 3 ? 'Nejsilnější schopnost' : 'Schopnost velitele'), h('p', 'txt', k.desc), g);
      if (two) info.append(h('p', 'txt', 'Buď tahle, anebo ' + two.name + '. Obě najednou mít nemůže.'));
      this.layout();
    };
    const show = (i: number, d?: Def): void => {
      cat = i;
      [...tabs.children].forEach((b, j) => { flag(b, 'on', j === cat); b.setAttribute('aria-selected', String(j === cat)); });
      if (!i) {
        const a = order(race), have = mine(race, S.dirs);
        list.replaceChildren(...a.map(q => { const b = btn('a-it', () => { sh.click(); pickPath(q); }, h('b', '', q.name), h('span', '', have.includes(q) ? q.motto : 'Zatím zamčený')); b.dataset.k = 'smer-' + q.key; return b; }));
        pickPath(a[0]);
        return;
      }
      if (i === 1) {
        const hd = KEY[HEROES[race].key], l: HTMLButtonElement[] = [btn('a-it', () => { sh.click(); pick(hd); }, h('b', '', hd.name), h('span', '', hd.role))];
        l[0].dataset.k = hd.key;
        HEROES[race].can.forEach((c, slot) => c.forEach(id => { const k = SKILLS[id], b = btn('a-it', () => { sh.click(); pickSkill(k, slot); }, h('b', '', k.name), h('span', '', slot ? 'Od ' + OPENS[slot] + '. úrovně' : 'Umí od začátku')); b.dataset.k = 'um-' + k.key; l.push(b); }));
        list.replaceChildren(...l);
        pick(hd);
        return;
      }
      const some = DEFS.filter(q => shown(q) && cats[i][1](q));
      list.replaceChildren(...some.map(q => { const b = btn('a-it', () => { sh.click(); pick(q); }, h('b', '', q.name), h('span', '', q.role)); b.dataset.k = q.key; return b; }));
      pick(d ?? some[0]);
    };
    const fill = (): void => {
      cats = all();
      [...who.children].forEach((b, i) => { flag(b, 'on', i === race); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(i === race)); });
      tabs.replaceChildren(...cats.map(([n], i) => { const b = btn('', () => { sh.click(); show(i); }, h('span', '', n)); b.setAttribute('role', 'tab'); return b; }));
      show(0);
    };
    tabs.setAttribute('role', 'tablist');
    /* Turn the machine with a finger or mouse. */
    const pad = h('div', 'spinpad');
    let on = false, lx = 0, t = 0;
    pad.addEventListener('pointerdown', e => { on = true; lx = e.clientX; sh.stage.spin = 0; pad.setPointerCapture(e.pointerId); });
    pad.addEventListener('pointermove', e => { if (!on) return; const d = e.clientX - lx; lx = e.clientX; sh.stage.yaw -= d * 0.011; });
    for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, () => { on = false; clearTimeout(t); t = window.setTimeout(() => { sh.stage.spin = 0.25; }, 1600); });
    pad.addEventListener('wheel', e => { e.preventDefault(); sh.stage.zoom = Math.min(1.5, Math.max(0.6, sh.stage.zoom * Math.exp(e.deltaY * 0.002))); }, { passive: false });
    this.root.append(pad, side, info);
    sh.stage.zoom = 1;
    fill();
    this.off = () => { clearTimeout(t); };
  }
}

const tiny = new Map<string, HTMLCanvasElement>();
/** Small picture of a typical map. False when it was ready and cost nothing. */
function thumb(c: HTMLCanvasElement, biome: number, shape: number): boolean {
  const k = biome + '.' + shape;
  let p = tiny.get(k);
  const fresh = !p;
  if (!p) {
    const m = makeMap(mapOf({ biome, shape, size: 112, seed: 25 }, 2)), a = paintMap(m, 1), N = 88;
    p = document.createElement('canvas'); p.width = p.height = N;
    const g = p.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(a, 6, 6, m.w - 12, m.h - 12, 0, 0, N, N);
    tiny.set(k, p);
  }
  if (c.dataset.k !== k) { c.dataset.k = k; c.width = p.width; c.height = p.height; c.getContext('2d')!.drawImage(p, 0, 0); }
  return fresh;
}

/** Landscape, size and a real preview of the generated map. */
export interface Seats { me: number; mate: number; mine: () => number; color: () => number; pick?: boolean }
export function mapPick(q: Setup, slots: () => number, fixed: boolean, two?: Seats): HTMLElement {
  const mine = two?.me ?? 0, look = !!two && !two.pick;
  const cv = h('canvas', 'pv'), info = h('p', 'pv-i'), box = h('div', 'mapbox');
  let job = 0;
  box.addEventListener('barva', () => draw());
  const draw = (): void => {
    clearTimeout(job);
    flag(cv, 'busy', true);
    job = window.setTimeout(() => {
      const n = slots(), m = makeMap(mapOf(fixed ? { ...q, size: 128 } : q, n)), p = paintMap(m, 2), g = cv.getContext('2d')!;
      cv.width = p.width; cv.height = p.height;
      g.drawImage(p, 0, 0);
      g.fillStyle = '#ffe2ad';
      for (const o of m.ores) g.fillRect(o.x * 2 - 2, o.y * 2 - 2, 4, 4);
      const R = m.w * 0.052, sp = fixed ? m.spawns.slice(0, 1).map(() => ({ x: m.w / 2, y: m.h / 2 })) : m.spawns;
      sp.forEach((s, i) => { const me = fixed || i === mine, mate = !me && i === two?.mate; g.beginPath(); g.arc(s.x * 2, s.y * 2, R * 1.5, 0, 7); g.fillStyle = me ? css(COLORS[two ? two.mine() : S.color].hex) : mate ? css(COLORS[two!.color()]?.hex ?? 0xd8322a) : '#2b1f1a'; g.fill(); g.lineWidth = R * 0.4; g.strokeStyle = '#f3ebd8'; g.stroke(); if (me) { g.fillStyle = '#f3ebd8'; g.font = `700 ${R * 1.9}px "Barlow Condensed",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TY', s.x * 2, s.y * 2 + R * 0.1); } });
      if (fixed) for (const s of m.gates) { g.beginPath(); g.arc(s.x * 2, s.y * 2, R * 0.9, 0, 7); g.fillStyle = '#e2482e'; g.fill(); g.lineWidth = R * 0.35; g.strokeStyle = '#f3ebd8'; g.stroke(); }
      put(info, plural(m.ores.length, 'žíla', 'žíly', 'žil') + (m.vents.length ? ', ' + plural(m.vents.length, 'průduch', 'průduchy', 'průduchů') : '') + (fixed ? ', vlny přijdou z červených míst' : ''));
      flag(cv, 'busy', false);
    }, 30);
  };
  const pb = BIOMES.map(() => h('canvas', 'mt')), ps = SHAPES.map(() => h('canvas', 'mt'));
  const names = seg('Krajina', BIOME_NAMES.map((n, i) => ({ v: i, name: n, pic: pb[i] })), () => q.biome, v => { q.biome = v; thumbs(); draw(); }, v => BIOMES[v].desc, 'two pics'), shapes = seg('Typ mapy', SHAPES.map((n, i) => ({ v: i, name: n.name, pic: ps[i] })), () => q.shape, v => { q.shape = v; thumbs(); draw(); }, v => SHAPES[v].desc, 'two pics');
  /* Pictures of every choice: real maps of that kind, one at a time so that the menu stays smooth. */
  const thumbs = (): void => {
    const jobs: [HTMLCanvasElement, number, number][] = [...ps.map((c, i): [HTMLCanvasElement, number, number] => [c, q.biome, i]), ...pb.map((c, i): [HTMLCanvasElement, number, number] => [c, i, q.shape])];
    const go = (): void => { const j = jobs.shift(); if (!j || (!box.isConnected && tried++ > 40)) return; if (thumb(...j)) requestAnimationFrame(() => setTimeout(go, 12)); else go(); };
    let tried = 0;
    setTimeout(go, 60);
  };
  if (look) { box.append(h('div', 'pv-w', cv), info); draw(); return box; }
  box.append(h('div', 'pv-w', cv), h('div', 'pv-r', info, btn('dice', () => { q.seed = roll(); draw(); }, icon('kostka'), h('span', '', 'Jiná mapa'))), names, shapes, ...(fixed ? [] : [seg('Rozloha', [{ v: 112, name: 'Malá' }, { v: 144, name: 'Střední' }, { v: 192, name: 'Velká' }], () => q.size, v => { q.size = v; draw(); })]));
  thumbs();
  /* The number of players changes the map as well. */
  queueMicrotask(() => box.parentElement?.addEventListener('mapa', draw));
  draw();
  return box;
}

export function guideCfg(): MatchCfg {
  return {
    map: { size: 112, slots: 2, seed: 21, biome: 0, liquid: 0.3, relief: 0.4, ore: 1 }, mode: 'bitva', metal: 1200, cap: 200, fog: true, diff: 0, events: false,
    slots: [{ kind: 'human', team: 0, name: myName(), color: S.color, diff: 1, style: 0, spawn: 0 }, { kind: 'ai', team: 1, name: 'Učeň', color: S.color === 1 ? 0 : 1, diff: 0, style: 2, spawn: 1 }],
  };
}

export function settings(sh: Pick<Shell, 'apply' | 'click' | 'test'>, inGame = false): HTMLElement {
  const set = <T>(f: (v: T) => void) => (v: T): void => { f(v); save(); sh.apply(); };
  const name = h('input'), nl = h('label', 'f-l', 'Tvoje jméno');
  name.id = nl.htmlFor = 'jmeno';
  name.type = 'text'; name.maxLength = 18; name.value = S.name; name.placeholder = 'Třeba Michal'; name.autocomplete = 'off';
  name.addEventListener('input', () => { S.name = name.value; save(); });
  const pc = (v: number): string => v ? Math.round(v * 100) + '\u00a0%' : 'Vypnuto', touch = matchMedia('(pointer:coarse)').matches;
  return h('div', 'cols',
    group('Zvuk', slider('Zvuky', () => S.sound, set(v => { S.sound = v; }), pc), slider('Hudba', () => S.music, set(v => { S.music = v; }), pc),
      /iPhone|iPad/.test(navigator.userAgent) && toggle('Mlčet v tichém režimu', 'Když má telefon vypnuté zvonění, ztichne i hra a nezastaví ti vlastní hudbu.', () => S.silent, set(v => { S.silent = v; }))),
    !inGame && group('Hráč', h('div', 'field', nl, name, h('p', 'f-d', 'Uvidí ho spoluhráč ve hře ve dvou.')), seg('Barva', COLORS.slice(0, 9).map((c, i) => { const p = h('span', 'sw-c'); p.style.background = css(c.hex); return { v: i, name: c.name, pic: p }; }), () => S.color, set(v => { S.color = v; }), v => COLORS[v].name, 'colors')),
    group('Obraz',
      seg('Kvalita', [{ v: 0, name: 'Automaticky' }, { v: 1, name: 'Úsporná' }, { v: 2, name: 'Vysoká' }], () => S.quality, set(v => { S.quality = v; }), v => ['Přizpůsobí se výkonu zařízení.', 'Šetří baterii, bez stínů.', 'Plné rozlišení a stíny pořád.'][v]),
      seg('Ukazatele zdraví', [{ v: 0, name: 'Jen vybrané' }, { v: 1, name: 'Poškozené' }, { v: 2, name: 'Všechny' }], () => S.bars, set(v => { S.bars = v; })),
      toggle('Otřesy obrazu', 'Při výbuších a krocích kolosů.', () => S.shake, set(v => { S.shake = v; })),
      !inGame && h('div', 'field', btn('plain', () => { sh.click(); sh.test(); }, 'Vyzkoušet výkon'), h('p', 'f-d', 'Dvacet vteřin obří bitvy. Pak uvidíš, jak plynule hra na tomhle zařízení běží.'))),
    group('Ovládání',
      touch && seg('Tažení jedním prstem', [{ v: 'mapa', name: 'Posouvá mapu' }, { v: 'vyber', name: 'Vybírá stroje' }] as const, () => S.drag, set(v => { S.drag = v; }), v => v === 'mapa' ? 'Výběr začneš podržením prstu na místě.' : 'Mapu posuneš dvěma prsty.'),
      touch && seg('Klepnutí na zem', [{ v: 'postup', name: 'Postup' }, { v: 'presun', name: 'Přesun' }] as const, () => S.tap, set(v => { S.tap = v; }), v => v === 'postup' ? 'Stroje cestou bojují. Dvojité klepnutí je jen přesune.' : 'Stroje jen jedou. Dvojité klepnutí je pošle bojovat.'),
      !touch && seg('Pravé tlačítko na zem', [{ v: 'presun', name: 'Přesun' }, { v: 'postup', name: 'Postup' }] as const, () => S.right, set(v => { S.right = v; }), v => v === 'presun' ? 'Stroje jen jedou. Bojovat je pošleš klávesou A.' : 'Stroje cestou bojují.'),
      !touch && seg('Kolečko a dva prsty', [{ v: 'auto', name: 'Automaticky' }, { v: 'posun', name: 'Posouvá' }, { v: 'zoom', name: 'Přibližuje' }] as const, () => S.wheel, set(v => { S.wheel = v; }), v => v === 'auto' ? 'Trackpad posouvá, kolečko myši přibližuje.' : v === 'posun' ? 'Přiblížíš sevřením prstů.' : 'Mapu posuneš šipkami nebo pravým tlačítkem.'),
      !touch && toggle('Posun u okraje', 'Mapa jede, když najedeš kurzorem na kraj.', () => S.edge, set(v => { S.edge = v; })),
      toggle('Pauza při rozhodování', 'Hra pro jednoho počká, než vybereš směr nebo schopnost velitele.', () => S.autopause, set(v => { S.autopause = v; }))),
  );
}

export function help(): HTMLElement {
  const t = (a: [string, string][]): HTMLElement => h('dl', 'keys', ...a.flatMap(([k, v]) => [h('dt', '', k), h('dd', '', v)]));
  const touch = matchMedia('(pointer:coarse)').matches;
  const T = group('Dotykem', t([['Jeden prst', 'Posouvá mapu'], ['Dva prsty', 'Přiblíží nebo oddálí, až do velitelského pohledu s ikonami'], ['Podržet a táhnout', 'Vybere stroje, přes které přejedeš nebo které zakroužkuješ'], ['Tlačítko Vybrat', 'Jeden prst teď vybírá a každý tah přidává další stroje. Klepnutím na zem je pošleš'], ['Klepnutí na stroj', 'Vybere ho. Podruhé všechny stejné na obrazovce, potřetí na celé mapě'], ['Obrázky strojů nad panelem', 'Nechají ve skupině jen druhy, které chceš'], ['Klepnutí na zem', 'Pošle tam vybrané stroje, cestou bojují'], ['Dvojité klepnutí na zem', 'Rychlý přesun bez boje'], ['Klepnutí na nepřítele', 'Zaútočí na něj'], ['Podržet tlačítko stavby', 'Ukáže, co umí a proti čemu je dobrá']]));
  const M = group('Na počítači', t([['Levé tlačítko', 'Vybere, tažením vybere rámečkem. S Alt z výběru ubírá'], ['Dvojklik na stroj', 'Vybere všechny stejné na obrazovce, trojklik na celé mapě'], ['Obrázky strojů nad panelem', 'Nechají ve skupině jen druhy, které chceš'], ['Pravé tlačítko', 'Přesun, na nepříteli útok, na poškozené stavbě oprava'], ['Dva prsty na trackpadu', 'Posouvají mapu, sevřením přiblíží'], ['Shift', 'Přidá k výběru, řetězí rozkazy a staví víc kusů'], ['A, M', 'Postup s bojem, přesun'], ['S, H, P, G', 'Stát, držet pozici, hlídka, doprovod'], ['B, V, N', 'Stavby po záložkách, výroba strojů, strom vývoje'], ['Q až L', 'Karty ve spodním panelu zleva'], ['F', 'Další nečinný stavitel, u Rzi všechny Hyeny'], ['Cmd + A', 'Celá armáda'], ['Shift + 1 až 9', 'Uloží skupinu, číslo ji vyvolá'], ['Mezerník', 'Skočí na poslední hlášení'], ['Esc', 'Zruší, nebo otevře nabídku']]));
  const R = group('Co se vyplatí vědět', h('ul', 'tips', h('li', '', 'Stavitele nemusíš hledat. Když žádného nevybereš, stavbu vezme nejbližší volný.'), h('li', '', 'Stroje bez rozkazu jedou bránit základnu samy a pak se vrátí. Mají-li zůstat stát, dej jim rozkaz Držet.'), h('li', '', 'Z vyvýšeniny vidíš dál a kdo stojí dole, nahoru nevidí. Radar a letadla ano.'), h('li', '', 'Vraky jsou kov. Stavitelé je sbírají, Svarog je rovnou polyká.'), h('li', '', 'Když dojde elektřina, zpomalí výroba, štíty i tavírny.')));
  const V = group('Vývoj', h('ul', 'tips', h('li', '', 'Až bude stát první Dílna, vybereš si hlavní směr ze tří. Po jeho druhém stupni si přibereš ještě jeden.'), h('li', '', 'Každý stupeň nabídne dvojici a vyvineš jedno z ní. Rozdělaný vývoj jde zrušit a kov se vrátí.'), h('li', '', 'S hlavním směrem roste i základna: přibývají stavby a doly s továrnami se přestaví samy.'), h('li', '', 'Vývoj zrychlí Konstrukční kancelář o polovinu a každá laboratoř na mapě o 35 %. Laboratoř je tvoje, když u ní osm vteřin stojí jen tvoje stroje.'), h('li', '', 'Zásilku z oběžné dráhy sebere první stroj, který k ní dojede.'), h('li', '', 'Od dvacáté minuty stavby pomalu slábnou, takže bitva vždycky skončí.')));
  const P = group('Dobývání planety', h('ul', 'tips', h('li', '', 'Napadnout můžeš území, která sousedí s tvými. Hvězdičky říkají, jak silný tam čeká soupeř.'), h('li', '', 'Hlavní město napadneš, až budeš držet tři území kolem něj. Když padne, zbylá území jeho rasy zůstanou bez pána.'), h('li', '', 'Kde ruda není, čekají proti sobě dvě hotové armády. Kdo o svou přijde, ustoupí.'), h('li', '', 'Napadené území ubráníš, když vydržíš všechny vlny. Můžeš ho i nechat být a vzít si ho později zpátky.'), h('li', '', 'Barevný znak u území říká, kterému ze čtyř směrů dá bod. Hlavní město jich dá tři a jeden přidá každé vylepšení. Za 3, 7, 12 a 18 bodů přijde velká odměna.'), h('li', '', 'Body, na které jsi jednou dosáhl, ti zůstanou, i když o území přijdeš.'), h('li', '', 'Velitel sbírá hodnosti a stroje se učí tím, že bojují, i v bitvě, kterou prohraješ. Letí s tebou i na další planetu.'), h('li', '', touch ? 'Podpora z oběžné dráhy má v bitvě modrá tlačítka vpravo. Podržením ti každé řekne, co umí.' : 'Podpora z oběžné dráhy má v bitvě modrá tlačítka vpravo a klávesy Z, Y, čárku a tečku.')));
  const H = group('Velitel', h('ul', 'tips', h('li', '', touch ? 'Jeho obrázek je vpravo nahoře. Klepnutím ho vybereš, druhým tě obraz vezme k němu.' : 'Jeho obrázek je vpravo nahoře. Kliknutím nebo klávesou Tab ho vybereš, podruhé tě obraz vezme k němu.'), h('li', '', 'Sílí s každým nepřítelem, který padne. Když je u toho, učí se o dost rychleji.'), h('li', '', 'Na 2., 3. a 5. úrovni mu vybereš jednu ze dvou schopností. Na 4. a 6. zesílí všechny.'), h('li', '', touch ? 'Schopnosti máš pod jeho obrázkem. Když potřebují místo, klepni pak na mapu, nebo na něj z tlačítka rovnou přetáhni prst.' : 'Schopnosti máš pod jeho obrázkem a na klávesách X, C a D. Když potřebují místo, klikni pak na mapu.'), h('li', '', touch ? 'Podržením tlačítka mu schopnost svěříš a používá ji sám. Stejně ji zase vezmeš zpátky.' : 'Pravým tlačítkem myši mu schopnost svěříš a používá ji sám. Stejně ji zase vezmeš zpátky.'), h('li', '', 'Když padne, za chvíli se vrátí k tvé hlavní stavbě i se vším, co umí.')));
  const J = group('Roj', h('ul', 'tips', h('li', '', 'Staví jen na vosku. Vosk šíří Hnízdo a Voskovky; sosák postavíš na žíle kdekoli a rozlije si kolem sebe vlastní.'), h('li', '', 'Dělnice stavbu jen zasadí a jde dál. Rostoucí stavba nic nevydrží, tak ji nesázej na ránu.'), h('li', '', 'Na vlastním vosku se hojí a běhá rychleji. Bojuj radši doma.'), h('li', '', 'Kdo umí žrát, najde si vraky sám. Kov z nich jde rovnou tobě.')));
  const X = group('Krystaly', h('ul', 'tips', h('li', '', 'Nemají stavitele. Vybereš stavbu, ukážeš místo ve světle a ona tam vyroste sama.'), h('li', '', 'Světlo šíří Zřídlo a Obelisky. Obelisk sešleš kamkoli, kam zrovna vidíš, třeba i za frontu.'), h('li', '', 'Když Obelisk padne, všechno v jeho světle zhasne. Hlídej si je a u soupeře na ně miř.'), h('li', '', 'Nové stroje se zhmotní u Obelisku, který je nejblíž srazu.'), h('li', '', 'Štít rozptýlí část kulek a po pěti vteřinách bez zásahu se začne dobíjet. Vyplatí se stroje na chvíli stáhnout. Stavby se ve světle samy i zacelí.')));
  const Z = group('Rez', h('ul', 'tips', h('li', '', 'Nestaví, vozí. Vybereš stavbu, ukážeš místo a z Vrakoviště s ní vyjede tahač. Cestou ho může někdo zničit, tak ho neposílej kolem nepřítele.'), h('li', '', 'Hotovou stavbu vyber a dej Přestěhovat. Složí se, odjede a jinde se zase rozloží. Nic to nestojí.'), h('li', '', 'Pohřebák postaví vraky kolem sebe zpátky na kola, i nepřátelské. Mají necelou polovinu síly a za tři čtvrtě minuty se rozpadnou, proto ho drž hned za armádou.'), h('li', '', 'Tlačítko Hyeny vybere všechny sběrače. Pošli je po bitvě mezi vraky, zbytek udělají samy.'), h('li', '', 'Hraješ-li proti Rzi, rozebírej vraky dřív než ona. Jinak ti vlastní stroje vstanou za zády.'), h('li', '', 'Rohovina nerezaví jako železo. Na druhy Roje rez působí jen asi polovinu doby, ze schránek je míň kovu a vzkříšené jsou slabší.')));
  return h('div', 'cols', ...(touch ? [T, H, V, P, R, J, X, Z, M] : [M, H, V, P, R, J, X, Z, T]));
}

/* ───────────── Panels over a match ───────────── */

/** What a big update brought. `stale`: a battle from the older version is gone; `seen`: the update he read about last. */
export function news(stale: boolean, close: () => void, seen: string | null): HTMLElement {
  const li = (a: string, b: string): HTMLElement => h('li', '', h('b', '', a), ' ' + b);
  const go = btn('go', close, h('span', '', 'Jdeme na to'));
  const touch = matchMedia('(pointer:coarse)').matches;
  if (!touch) go.dataset.first = '1';
  return overlay('b-news', 'Nová verze hry', h('ul', 'tips',
    li('Dobývání planety.', 'Celá planeta, 42 území a tři nepřátelská hlavní města. Kam zaútočíš, si vybíráš sám, a soupeři mezitím taky nespí.'),
    li('Čtyři směry.', 'Síla, Průmysl, Obrana a Velitel. Území i vylepšení tě v nich posouvají a za to přijdou velké odměny. Vždycky jedna ze dvou.'),
    li('Podpora z oběžné dráhy.', 'Výsadek strojů, salva, štítová kopule a další. V bitvě jsou z nich modrá tlačítka.'),
    li('Co si neseš dál.', 'Velitel získává hodnosti, stroje se učí bojem a za hlavní město dostaneš elitní stroj poražené rasy.'),
    li('Kamarád na pomoc.', 'Do kterékoli bitvy si ho můžeš přizvat, hraje za svoji rasu.'),
    seen !== '7' && li('Velitelé.', touch ? 'Každá rasa má svého, sílí s bitvou a učí se schopnosti. Najdeš ho vpravo nahoře. Klepneš na schopnost a pak na mapu, nebo ji podržíš a použije ji sám.' : 'Každá rasa má svého, sílí s bitvou a učí se schopnosti. Najdeš ho vpravo nahoře a na klávesách X, C a D.')),
    stale && h('p', 'sub', 'Rozehranou bitvu ze starší verze už bohužel nejde dohrát.'), h('div', 'row', go));
}

/** What the commander learns: one of two. */
export function skillPick(P: Portraits, race: number, color: number, slot: number, take: (i: number) => void, later: () => void): HTMLElement {
  const d = KEY[HEROES[race].key], cv = h('canvas');
  P.draw(cv, d, color, true);
  const row = h('div', 'picks two', ...HEROES[race].can[slot].map((id, i) => {
    const k = SKILLS[id];
    return btn('pick power', () => take(i), h('span', 'p-ic', icon(SKILL_IC[k.key])), h('b', '', k.name), h('span', 'p-d', k.desc), h('span', 'p-k', k.how === 'aura' ? 'Působí pořád' : 'Dobíjí se ' + k.cd + ' s'));
  }));
  return overlay('b-pick b-hero', d.name + ' se učí', h('div', 'uci', h('span', 'uci-p', cv), h('p', 'sub', slot === 2 ? 'Co z něj má mít armáda, když stojí poblíž?' : slot === 3 ? 'Jeho nejsilnější schopnost. Vyber jednu.' : 'Vyber jednu ze dvou, druhá v téhle bitvě propadne.')), row, btn('link', later, 'Vybrat později'));
}

/** The same battle against an easier or a tougher opponent. */
export const restep = (c: MatchCfg, diff: number): MatchCfg => ({ ...c, map: { ...c.map }, diff, slots: c.slots.map(s => (s.kind === 'ai' ? { ...s, diff: s.team === c.slots[0].team ? Math.max(1, Math.min(3, diff)) : diff } : { ...s })) });
export interface EndInfo { /** A direction this battle has just opened. */ opened: Path | null; win: boolean; draw: boolean; s: Session; best: number; newBest: boolean; again: (() => void) | null; /** Offer of the next level up or down. */ step: { diff: number; go: () => void } | null; menu: () => void; look: () => void; /** Battle of a conquest: what was fought for, and the way back to the planet. */ camp: { name: string; go: (() => void) | null } | null }
export function endPanel(q: EndInfo): HTMLElement {
  const { w } = q.s, surv = w.cfg.mode === 'preziti', ps = w.players.filter(p => p.kind !== 'horde'), t = clock(w.endAt / TPS), wave = w.horde?.wave ?? 0;
  const us = ps.filter(p => p.team === q.s.team).length > 1;
  const hq = (r = 0): string => KEY[RACES[r].hq].name;
  const C = q.camp, hold = w.cfg.hold ?? 0;
  const title = C ? (hold ? (q.win ? 'Ubráněno' : 'Území padlo') : q.win ? 'Území dobyto' : 'Útok se nepovedl') : surv ? (wave ? (us ? 'Vydrželi jste do vlny ' : 'Vydržel jsi do vlny ') + wave : 'Konec před první vlnou') : q.win ? 'Vítězství' : 'Porážka';
  const sub = C ? C.name + (hold ? (q.win ? ', všechny vlny odražené v čase ' : ', padlo ve vlně ' + waveNo(w, w.horde!)[0] + ' z ' + hold + ' v čase ') : ', čas ') + t : surv ? (q.newBest ? 'Tvůj nový rekord, čas ' : q.best ? 'Rekord je vlna ' + q.best + ', čas ' : 'Čas ') + t : (q.win ? 'Poslední nepřátelské ' + hq(ps.find(p => p.team !== q.s.team)?.race) + ' padlo v čase ' : us ? 'Vaše poslední základna padla v čase ' : 'Tvoje ' + hq(q.s.p.race) + ' padlo v čase ') + t;
  const LV = surv ? SURV : DIFFS, level = surv || ps.some(p => p.kind === 'ai') ? ', obtížnost ' + LV[w.cfg.diff].name : '';
  const cols: [string, (p: (typeof ps)[number]) => string][] = [['Vyrobeno', p => num(p.st.made)], ['Ztraceno', p => num(p.st.lost)], ['Zničeno', p => num(p.st.killed)], ['Staveb', p => num(p.st.built)], ['Vytěženo', p => num(p.st.metal)]];
  const tb = h('table', '', h('thead', '', h('tr', '', h('th', '', 'Hráč'), ...cols.map(c => h('th', '', c[0])))), h('tbody', '', ...ps.map(p => { const d = h('span', 'dot'); d.style.background = css(COLORS[p.color].hex); return h('tr', '', h('td', '', d, p.name), ...cols.map(c => h('td', '', c[1](p)))); })));
  const acts = C ? h('div', 'row', btn('go', C.go ?? q.menu, h('span', '', C.go ? 'Zpět na planetu' : 'Do nabídky')), btn('plain', q.look, h('span', '', 'Prohlédnout bojiště'))) : h('div', 'row', q.again && btn('go', q.again, h('span', '', surv ? 'Zkusit znovu' : 'Hrát znovu')), q.step && btn('plain', q.step.go, h('span', '', 'Zkusit obtížnost ' + LV[q.step.diff].name)), btn(q.again ? 'plain' : 'go', q.menu, h('span', '', 'Do nabídky')), btn('plain', q.look, h('span', '', 'Prohlédnout bojiště')));
  const got = q.opened && h('div', 'novy', h('span', 'pk-p ikona', icon(PATH_IC[q.opened.key])), h('span', 'pk-t', h('b', '', 'Nový směr: ' + q.opened.name), h('span', 'pk-d', q.opened.motto + '. ' + q.opened.plus)));
  return overlay('b-end' + (q.win ? ' win' : ''), title, h('p', 'sub', sub + level), got, chart(q.s), h('div', 'tw', tb), acts);
}

/** Strength of everybody over time: value of machines and buildings. */
function chart(s: Session): HTMLElement | null {
  const H = s.hist, ps = s.w.players;
  if (H.length < 4) return null;
  // Drawn at its real size, so that the labels stay readable on a phone. On a phone held sideways it stands beside the table.
  const low = innerHeight <= 430 && innerWidth > innerHeight, W = low ? 330 : Math.max(280, Math.min(600, innerWidth - 56)), T = low ? 128 : 150, L = 44, B = 20, top = Math.max(1, ...H.flatMap(q => q.v)), end = H[H.length - 1].t, NS = 'http://www.w3.org/2000/svg';
  const step = [500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000].find(v => top / v <= 4) ?? 500000, max = Math.ceil(top / step) * step;
  const el = (n: string, a: Record<string, string | number>, t = ''): SVGElement => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, String(a[k])); if (t) e.textContent = t; return e; };
  const g = el('svg', { viewBox: `0 0 ${W} ${T + B}`, role: 'img', 'aria-label': 'Hodnota strojů a staveb v čase' });
  const X = (t: number): number => L + ((W - L - 6) * t) / end, Y = (v: number): number => T - ((T - 10) * v) / max;
  for (let v = 0; v <= max; v += step) { g.append(el('line', { x1: L, x2: W - 6, y1: Y(v), y2: Y(v), class: 'gl' }), el('text', { x: L - 7, y: Y(v) + 4, 'text-anchor': 'end' }, v >= 1000 ? num1(v / 1000) + '\u00a0tis.' : num(v))); }
  const m = [60, 120, 300, 600, 900, 1800].find(v => end / v <= 6) ?? 3600;
  for (let t = m; t < end; t += m) g.append(el('text', { x: X(t), y: T + 16, 'text-anchor': 'middle' }, clock(t)));
  ps.forEach((p, i) => { const c = css(COLORS[p.color].hex); g.append(el('polyline', { points: H.map(q => X(q.t).toFixed(1) + ',' + Y(q.v[i]).toFixed(1)).join(' '), fill: 'none', stroke: c, 'stroke-width': 2.5, 'stroke-linejoin': 'round' })); });
  return h('figure', 'chart', h('figcaption', '', 'Síla hráčů: hodnota strojů a staveb v kovu'), g);
}
export { short };
