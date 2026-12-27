// In-game interface. Refreshes about ten times a second; every change of the game goes through Control or Session.send.
import { TWISTS } from '../camp/camp.js';
import { DEGREE } from '../camp/ways.js';
import { COLORS, css } from '../render/looks.js';
import type { Scene } from '../render/scene.js';
import { DEFS, Def, KEY, TPS } from '../sim/defs.js';
import { HK } from '../sim/events.js';
import { TRAINED } from '../sim/gift.js';
import { PATHS, PERKS, Path, RACES, Race, Say, devOf, devRate, nextRow } from '../sim/tree.js';
import { AIDS, FEVER_T } from '../sim/aids.js';
import { GIFT, HEROES, LEVELS, SKILLS, TOP, awayFor, opens, pauseOf } from '../sim/heroes.js';
import { SUN_T } from '../sim/supers.js';
import { WAVES, advice, early, waveNo } from '../sim/survival.js';
import { C, EK, Ent, FOLD, Note, OT, World } from '../sim/world.js';
import { AID0, AID_KEYS } from '../play/control.js';
import type { Control, Mode, OrderKind } from '../play/control.js';
import type { Rig } from '../play/rig.js';
import type { Session } from '../play/session.js';
import { Card } from './card.js';
import { IconName, add, attr, btn, clock, flag, h, icon, num, num1, plural, put } from './dom.js';
import { Minimap } from './minimap.js';
import type { Portraits } from './portraits.js';
import { S, save } from './settings.js';
import { ARMOR, SKILL_IC, TABS, extras, moves, reach, short, versus } from './texts.js';
import { PkCard, devKey, pic, pk, waits } from './tree.js';

export type NewsKind = 'info' | 'dobre' | 'pozor' | 'zle';
export interface HudApp {
  pause(): void;
  speed(): void;
  /** Pick a commander card. */
  pick(): void;
  /** Choose a direction; see the whole tree. */
  path(): void;
  tree(): void;
  click(): void;
}
interface News { el: HTMLElement; t: number; key: string; text: string; x: number; y: number }

/** Order of production buttons: what is needed most comes first. */
const ORDER = ['hyena', 'krysa', 'plechac', 'hrebik', 'pohrebak', 'kostlivec', 'rezavec', 'retezak', 'slatanina', 'harpuna', 'dymak', 'strasak', 'pila', 'bludicka', 'lucerna', 'vrakoplan', 'delnice', 'saranc', 'skvor', 'larva', 'knezice', 'rohac', 'prskavec', 'krtonozka', 'vosa', 'komar', 'stonozka', 'stir', 'klistek', 'sklipkan', 'hrobarik', 'svetluska', 'ovad', 'nosorozik', 'skarab', 'mura', 'trubec', 'mravenec', 'cvrcek', 'blecha', 'kladivo', 'dikobraz', 'hmozdir', 'petarda', 'rejnok', 'vazka', 'sokol', 'krkavec', 'stika', 'kovadlina', 'rosomak', 'salamandr', 'kobra', 'perlik', 'prubojnik', 'ostnac', 'namraza', 'jezek', 'svarec', 'stitonos', 'bagr', 'srsen', 'lisaj', 'uhor', 'jeseter', 'golem', 'kudlanka', 'pavouk', 'buldok', 'hrom', 'ul', 'cmelak', 'sup', 'sumec'];
const place = (d: Def): number => { const i = ORDER.indexOf(d.key); return i < 0 ? 100 + d.id : i; };
const KEYS = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyU', 'KeyI', 'KeyO', 'KeyJ', 'KeyK', 'KeyL'];
/** What the weather says when it is announced, begins and ends. */
const WEATHER: Readonly<Record<number, readonly string[]>> = {
  [HK.Storm]: ['Blíží se bouře. Bude vidět jen nablízko a letadla zpomalí.', '', 'Bouře přešla.'],
  [HK.Meteors]: ['Blíží se meteority. Uhni z označených míst, zbude po nich kov.', '', ''],
  [HK.Vein]: ['Země se trhá, otevře se nová žíla.', '', ''],
  [HK.Burst]: ['Průduch se chystá vybuchnout. Odjeď od něj.', '', ''],
};
const NOTE: Partial<Record<Note, string>> = {
  [Note.NoSpace]: 'Tam se stavět nedá, místo je obsazené.', [Note.Cap]: 'Armáda je na maximu, výroba čeká.', [Note.NoMetal]: 'Došel kov.',
  [Note.NoPath]: 'Cesta tam nevede.', [Note.Req]: 'Tohle ještě nemáš vyvinuté.', [Note.NoGeo]: 'Stojí jen na horkém průduchu.', [Note.NoTurf]: 'Mimo vosk Roj stavět nemůže. Rozšíří ho Voskovka.',
  [Note.NoView]: 'Tam není vidět. Nejdřív tam někoho pošli.',
  [Note.Trucks]: 'Na cestě je šestnáct tahačů a víc jich Vrakoviště nevypraví. Počkej, až dojedou.',
};

/** Level of the commander and how far the next one is. */
const s0 = (p: { lvl: number; xp: number }, long: boolean): string => p.lvl >= TOP ? 'Nejvyšší úroveň' : 'Úroveň ' + p.lvl + (long ? ', další za ' + num(Math.max(0, LEVELS[p.lvl - 1] - p.xp)) + ' kovu' : '');

export class Hud {
  readonly root = h('div', 'hud');
  readonly mid = h('div', 'mid');
  readonly mini: Minimap;
  tab = '';
  private kV = h('b'); private kI = h('i'); private pV = h('b'); private pF = h('span', 'fill'); private aV = h('b'); private tV = h('span');
  private kov: HTMLElement; private proud: HTMLElement; private pop: HTMLElement;
  private chief: HTMLButtonElement; private hC = h('canvas'); private hN = h('b', 'hn'); private hT = h('span', 'ht'); private hH = h('span', 'fill'); private hX = h('span', 'fill'); private pickB: HTMLButtonElement; private pickT = h('span'); private pickI = h('span', 'pi');
  private bSpeed: HTMLButtonElement; private spT = h('b');
  private newsE = h('div', 'news');
  private list: News[] = [];
  private left = h('nav', 'left'); private right = h('div', 'right'); private orbit = h('div', 'orbit');
  private bArmy: HTMLButtonElement; private bIdle: HTMLButtonElement; private idleN = h('span', 'n'); private bBox: HTMLButtonElement; private grp = h('div', 'groups');
  private strip = h('div', 'strip'); private bar = h('div', 'bar'); private dock: HTMLElement;
  private tip = h('div', 'tip');
  private tipFor: Card | null = null; private tipT = 0; private tipTouch = false;
  /** Clash: what is left of both armies, growing from the middle. */
  private duel = h('div', 'duel'); private dA = h('span', 'fill'); private dB = h('span', 'fill'); private dLow = 0;
  private wave = h('div', 'wave'); private wT = h('b'); private wN = h('span', 'w-name'); private wH = h('span', 'w-hint'); private wB: HTMLButtonElement;
  private boss = h('div', 'boss'); private bN = h('span'); private bF = h('span', 'fill');
  private rectE = h('div', 'rect'); private heldE = h('div', 'held'); private cntE = h('div', 'cnt');
  private lasoE = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); private lasoP = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  private undoB: HTMLButtonElement; private undoN = h('b');
  private cards: { c: Card; up: () => void; key: string }[] = [];
  private live: (() => void)[] = [];
  private state = '';
  private t = 0; private mt = 0;
  private lowT = 0;
  private alert: { x: number; y: number } | null = null;
  private grpS = ''; private rightS = '';
  private sellT = 0;
  private wide = false;
  readonly foes: boolean;
  private readonly R: Race; private readonly say: Say;
  /** Partner in a two-player match. */
  private mate: { b: HTMLButtonElement; dot: HTMLElement } | null = null;
  private bPing: HTMLButtonElement | null = null;

  constructor(readonly s: Session, readonly c: Control, readonly rig: Rig, readonly sc: Scene, readonly P: Portraits, readonly app: HudApp) {
    const me = s.p, p0 = (): typeof me => s.p;
    this.foes = s.w.cfg.mode === 'preziti';
    this.R = RACES[me.race]; this.say = this.R.say;
    this.root.style.setProperty('--hrac', css(COLORS[me.color].hex));
    /* Top */
    this.kov = h('div', 'res kov', icon('kov'), this.kV, this.kI);
    this.proud = h('div', 'res proud', icon('proud'), h('span', 'gauge', this.pV, h('span', 'meter', this.pF)));
    this.proud.hidden = !this.R.power;
    this.pop = h('div', 'res pop', icon('armada'), this.aV);
    this.bSpeed = btn('tb speed', () => app.speed(), icon('rychle'), this.spT);
    // Picture of the commander with his strength around it, his level and how far the next one is.
    this.chief = btn('chief', () => c.callHero(), h('span', 'hp', this.hC, this.hT), this.hN, h('span', 'hm', h('span', 'meter', this.hH), h('span', 'meter xp', this.hX)));
    this.chief.dataset.t = 'velitel';
    P.draw(this.hC, KEY[HEROES[me.race].key], me.color, true);
    this.pickB = btn('pickme', () => { if (this.s.p.draw.length) app.path(); else app.pick(); }, this.pickI, this.pickT);
    const menu = btn('tb', () => app.pause(), icon('menu'));
    menu.setAttribute('aria-label', 'Zastavit hru a otevřít nabídku');
    this.bSpeed.setAttribute('aria-label', 'Rychlost hry');
    const top = h('header', 'top', menu, h('div', 'stock', this.kov, this.proud, this.pop), h('div', 'side', h('div', 'time', icon('cas'), this.tV), s.src.solo ? this.bSpeed : this.mateChip(), this.chief));
    /* Left column */
    this.bArmy = btn('sb', () => { if (!c.army()) c.say('Zatím nemáš žádnou armádu.'); }, icon('tank'), h('span', '', 'Armáda'));
    this.bArmy.dataset.t = 'armada';
    this.bIdle = btn('sb', () => c.nextIdle(), icon(c.wheels ? 'magnet' : 'stavitel'), h('span', '', c.wheels ? 'Hyeny' : this.say.worker), this.idleN);
    this.bBox = btn('sb touch vyb', () => { const on = c.mode.k !== 'ramecek'; c.mode = on ? { k: 'ramecek' } : { k: 'nic' }; app.click(); if (on) c.say('Přejeď prstem přes stroje, nebo je zakroužkuj. Klepnutím na zem je pošleš.'); }, icon('vyber'), h('span', '', 'Vybrat'));
    this.bBox.dataset.t = 'vyber';
    this.undoB = btn('undo', () => { c.again(); app.click(); this.refresh(); }, icon('vratit'), h('span', '', 'Předchozí výběr'), this.undoN);
    this.left.append(this.bBox, this.bArmy);
    // Nobody builds for the Crystals, so there is nobody to look for.
    if (this.R.worker || c.wheels) this.left.append(this.bIdle);
    if (!s.src.solo) {
      this.bPing = btn('sb', () => { c.mode = c.mode.k === 'signal' ? { k: 'nic' } : { k: 'signal' }; app.click(); }, icon('cil'), h('span', '', 'Ukázat'));
      this.left.append(this.bPing);
      const q = s.w.players.find(o => o.kind === 'human' && o.id !== s.me);
      if (q && q.team === s.team) this.left.append(btn('sb', () => { const a = Math.min(200, Math.floor(p0().metal)); if (a < 1) { c.say('Nemáš co poslat, kov je na nule.'); c.beep('chyba'); return; } s.send([C.Gift, q.id, a]); this.news('info', 'Posláno ' + num(a) + ' kovu. ' + q.name + ' ho má hned.', undefined, 'dar'); app.click(); }, icon('kov'), h('span', '', 'Dát 200')));
    }
    this.left.append(this.grp);
    this.left.setAttribute('aria-label', 'Výběr');
    /* Minimap */
    const cv = h('canvas'), mm = h('div', 'mini', cv);
    this.mini = new Minimap(cv, s.w, s.team);
    this.miniInput(cv);
    /* Survival */
    this.wB = btn('w-btn', () => { s.send([C.NextWave]); app.click(); });
    this.wave.append(h('div', 'w-top', icon('vlna'), this.wN, this.wT), this.wH, this.wB);
    this.wave.hidden = !this.foes;
    this.boss.append(icon('pozor'), h('span', 'gauge', this.bN, h('span', 'meter', this.bF)));
    this.boss.hidden = true;
    /* Bottom */
    this.dock = h('section', 'dock', this.undoB, this.strip, this.bar);
    this.undoB.hidden = true;
    this.lasoE.setAttribute('class', 'laso'); this.lasoE.append(this.lasoP); this.lasoE.toggleAttribute('hidden', true);
    this.cntE.hidden = true;
    this.dock.setAttribute('aria-label', 'Rozkazy a stavby');
    this.newsE.setAttribute('aria-live', 'polite');
    this.tip.hidden = true;
    this.rectE.hidden = this.heldE.hidden = true;
    this.duel.append(h('span', '', 'Tvoje armáda'), h('span', 'meter ja', this.dA), h('span', 'meter on', this.dB), h('span', '', 'Soupeř'));
    this.duel.hidden = !s.w.clash;
    { const w = s.w, his = w.players.find(q => q.team !== s.team); this.dA.style.background = css(COLORS[s.p.color].hex); if (his) this.dB.style.background = css(COLORS[his.color].hex); }
    this.mid.append(this.duel, this.wave, this.boss, this.newsE);
    // Upright phones: the side buttons start below whatever hangs at the top.
    new ResizeObserver(() => { let b = 0; for (const c of this.mid.children) if (c !== this.newsE) b = Math.max(b, (c as HTMLElement).offsetTop + (c as HTMLElement).offsetHeight); this.root.style.setProperty('--mid', b + 'px'); }).observe(this.mid);
    this.root.append(top, this.mid, this.left, h('div', 'rcol', this.pickB, h('div', 'pws', this.orbit, this.right)), h('div', 'foot', mm, this.dock), this.tip, this.rectE, this.lasoE, this.cntE, this.heldE);
    this.pickB.hidden = true;
    for (const p of s.w.players) if (!p.alive) this.gone.add(p.id);
    c.say = t => this.news('info', t, undefined, t);
    this.tip.addEventListener('pointerdown', e => e.stopPropagation());
    this.refresh();
  }

  /** Name and connection of the partner. */
  private mateChip(): HTMLElement | null {
    const q = this.s.w.players.find(o => o.kind === 'human' && o.id !== this.s.me);
    if (!q) return null;
    const dot = h('span', 'dot'), b = btn('mate', () => { const e = this.s.w.ents.find(o => o.owner === q.id && o.def.hq && this.sc.sees(o, this.s.team)); if (e) this.rig.jump(e.x, e.y); }, dot, h('b', '', q.name));
    dot.style.background = css(COLORS[q.color].hex);
    this.mate = { b, dot };
    return b;
  }
  mateState(ok: boolean): void { if (this.mate) flag(this.mate.b, 'off', !ok); }
  /** Ping from me or the partner. */
  ping(x: number, y: number, who: string, color: number): void { this.mini.ping(x, y, css(COLORS[color].hex)); this.alert = { x, y }; if (who) this.news('info', who + ' ukazuje na mapu.', { x, y }, 'signal'); }

  /* ───────────── Frame ───────────── */

  frame(dt: number): void {
    this.t += dt;
    this.mt += dt;
    if (this.mt > 0.14) { this.mini.draw(this.rig.cam, this.mt, this.sc.open, this.foes && this.s.w.horde ? this.gates() : null); this.mt = 0; }
    if (this.t > 0.1) { this.t = 0; this.refresh(); }
  }
  private gates(): { x: number; y: number }[] { const hd = this.s.w.horde!, left = (hd.next - this.s.w.tick) / TPS; return left < 26 || hd.queue.length ? hd.gates.map(i => this.s.w.map.gates[i]) : []; }

  refresh(): void {
    const { s, c } = this, { w, p } = s;
    c.clean();
    this.wide = innerWidth >= 1000 && innerHeight >= 560;
    put(this.kV, num(p.metal));
    put(this.kI, '+' + (p.inc < 20 ? num1(Math.round(p.inc * 10) / 10) : num(p.inc)));
    flag(this.kov, 'bad', p.metal < 5 && p.spend > p.inc * 0.8 && p.spend > 1);
    put(this.pV, num(p.dem) + '/' + num(p.sup));
    this.pF.style.transform = `scaleX(${Math.min(1, p.dem / Math.max(1, p.sup)).toFixed(3)})`;
    flag(this.proud, 'bad', p.dem > p.sup);
    put(this.aV, num(Math.ceil(p.pop)) + '/' + num(p.cap));
    flag(this.pop, 'bad', p.pop >= p.cap - 1);
    put(this.tV, clock(w.tick / TPS));
    put(this.spT, s.paused ? '0×' : num1(s.speed) + '×');
    const he = c.hero(), a = p.lvl > 1 ? LEVELS[p.lvl - 2] : 0, b = LEVELS[p.lvl - 1] ?? 0;
    put(this.hN, String(p.lvl));
    put(this.hT, he || !p.away ? '' : String(Math.ceil(p.away / TPS)));
    flag(this.chief, 'gone', !he);
    flag(this.chief, 'on', !!he && c.sel.has(he.id));
    flag(this.chief, 'low', !!he && he.hp + he.gd < (he.hpm + he.gdm) * 0.35);
    flag(this.chief, 'top', p.lvl >= TOP);
    this.hH.style.transform = `scaleX(${(he ? (he.hp + he.gd) / (he.hpm + he.gdm) : p.away ? 1 - p.away / (awayFor(p) * TPS) : 0).toFixed(3)})`;
    this.hX.style.transform = `scaleX(${b ? Math.max(0, Math.min(1, (p.xp - a) / (b - a))).toFixed(3) : 1})`;
    attr(this.chief, 'aria-label', KEY[HEROES[p.race].key].name + ', úroveň ' + p.lvl + (he ? '' : ', vrátí se za ' + Math.ceil(p.away / TPS) + ' s'));
    const ask = s.over || !p.alive ? '' : p.draw.length ? 'smer' : c.asks() >= 0 ? 'umeni' : '';
    this.pickB.hidden = !ask;
    if (ask && this.pickB.dataset.k !== ask) { this.pickB.dataset.k = ask; this.pickI.replaceChildren(icon(ask === 'smer' ? 'strom' : 'koruna')); put(this.pickT, ask === 'smer' ? (p.main < 0 ? 'Zvol směr' : 'Druhý směr') : 'Nová schopnost'); }
    flag(this.tV.parentElement!, 'hot', w.heat > 1);
    const idle = c.wheels ? c.scavs().length : c.idleBuilders().length;
    put(this.idleN, idle ? String(idle) : '');
    flag(this.bIdle, 'hot', idle > 0 && !c.wheels);
    flag(this.bBox, 'on', c.mode.k === 'ramecek');
    if (this.bPing) flag(this.bPing, 'on', c.mode.k === 'signal');
    /* Low power is worth a warning once it lasts */
    if (this.R.power && p.eff < 0.97 && w.tick > 100) { if (++this.lowT === 25) this.news('pozor', 'Chybí elektřina: výroba, štíty i věže zpomalují. Postav elektrárnu.', undefined, 'proud'); if (this.lowT > 600) this.lowT = 0; } else this.lowT = Math.min(0, this.lowT);
    this.groups();
    this.powers();
    if (this.foes) this.waves();
    this.armies();
    this.giants();
    const st = this.stateKey();
    if (st !== this.state) { this.state = st; this.build(); }
    const lost = performance.now() - c.prevT < 9000 ? c.prev.reduce((n, i) => n + (c.mine(w.byId[i]) ? 1 : 0), 0) : 0;
    this.undoB.hidden = lost < 3;
    put(this.undoN, String(lost));
    for (const q of this.cards) q.up();
    for (const f of this.live) f();
    this.list = this.list.filter(n => { if (performance.now() - n.t < 5200) return true; n.el.remove(); return false; });
    if (this.tipFor && !this.tipTouch && !this.tipFor.el.isConnected) this.info(false, this.tipFor, false);
  }

  /* ───────────── News ───────────── */

  /** Directions of the enemies as far as we have seen something that only they lead to. */
  readonly spied = new Map<number, Path>();
  private spy(w: World): void {
    for (const e of w.ents) {
      const q = w.players[e.owner];
      if (e.team === this.s.team || q.main < 0 || this.spied.has(q.id) || e.def.wild || !(e.seen & (1 << this.s.team)) || !this.sc.sees(e, this.s.team)) continue;
      const a = PATHS[q.main];
      if (!q.perks.some(i => PERKS[i].open.includes(e.def.key)) || RACES[q.race].base.some(b => b.includes(e.def.key)) || !(a.root.open.includes(e.def.key) || q.tree.some(r => r.some(i => PERKS[i].open.includes(e.def.key))))) continue;
      this.spied.set(q.id, a);
      this.news('info', q.name + ' jde směrem ' + a.name + '. ' + a.minus, { x: e.x, y: e.y }, 'spy' + q.id);
    }
  }
  foesKnown(): { name: string; path: Path }[] { return [...this.spied].map(([i, path]) => ({ name: this.s.w.players[i].name, path })); }

  news(k: NewsKind, text: string, pos?: { x: number; y: number }, key = text): void {
    const now = performance.now(), old = this.list.find(n => n.key === key);
    if (old && old.text === text) { old.t = now; if (pos) { old.x = pos.x; old.y = pos.y; this.alert = pos; } return; }
    // The same matter with something new to say takes the place of the old message.
    if (old) { old.el.remove(); this.list.splice(this.list.indexOf(old), 1); }
    const go = pos ? btn('nw ' + k, () => { this.rig.jump(this.list.find(n => n.key === key)?.x ?? pos.x, this.list.find(n => n.key === key)?.y ?? pos.y); }, icon(k === 'zle' || k === 'pozor' ? 'pozor' : k === 'dobre' ? 'ano' : 'info'), h('span', '', text), h('span', 'jump', icon('cil'))) : h('div', 'nw ' + k, icon(k === 'zle' || k === 'pozor' ? 'pozor' : k === 'dobre' ? 'ano' : 'info'), h('span', '', text));
    if (pos) { this.alert = pos; this.mini.ping(pos.x, pos.y, k === 'zle' || k === 'pozor' ? '#ff5a3c' : '#ffe2ad'); }
    this.newsE.append(go);
    this.list.push({ el: go, t: now, key, text, x: pos?.x ?? 0, y: pos?.y ?? 0 });
    const most = innerHeight < 480 || innerWidth < 700 ? 2 : 3;
    while (this.list.length > most) this.list.shift()!.el.remove();
  }
  /** What is special about this battle of the conquest. */
  brief(): void {
    const c = this.s.w.cfg;
    if (c.hold) this.news('info', 'Vydrž ' + plural(c.hold, 'vlnu', 'vlny', 'vln') + ' a území je zachráněné.', undefined, 'ukol');
    else if (!c.map.ore) this.news('info', 'Ruda tu není. Kdo přijde o armádu, ustoupí.', undefined, 'ukol');
    if (c.twist) this.news('pozor', TWISTS[c.twist].name + '. ' + TWISTS[c.twist].desc, undefined, 'zvlast');
  }
  jumpAlert(): void { if (this.alert) this.rig.jump(this.alert.x, this.alert.y); }

  /** Translate what happened in the last tick into messages. */
  private gone = new Set<number>();
  /** Who has just been knocked out while the others play on. */
  private fallen(w: World): void {
    if (w.winner >= 0) return;
    for (const p of w.players) {
      if (p.alive || p.kind === 'horde' || this.gone.has(p.id)) continue;
      this.gone.add(p.id);
      if (w.tick < 2) continue;
      const mate = w.players.find(q => q.alive && q.team === p.team);
      if (p.id === this.s.me) this.news('zle', 'Vypadl jsi ze hry.' + (mate ? ' ' + mate.name + ' bojuje dál, můžeš se dívat.' : ''));
      else this.news(p.team === this.s.team ? 'zle' : 'dobre', p.name + ' je ze hry.');
    }
  }
  /** The race of every opponent decides what to prepare for, so it is told at the start. */
  private meet(w: World): void {
    const a = w.players.filter(p => p.team !== this.s.team && p.kind !== 'horde');
    if (a.length && RACES.length > 1) this.news('info', a.map(p => p.name + ': ' + RACES[p.race].name).join(', ') + '. ' + (a.length === 1 ? RACES[a[0].race].motto + '.' : ''), undefined, 'rasa');
  }
  events(w: World): void {
    if (w.tick === 20) this.meet(w);
    if (w.tick % 20 === 0) { this.fallen(w); this.spy(w); }
    const me = this.s.me, T = this.s.team;
    for (let i = 0; i < w.evN; i++) {
      const e = w.ev[i], d = DEFS[e.a], mine = e.o === me, at = { x: e.x, y: e.y };
      switch (e.k) {
        case EK.Under: if (mine) this.news('zle', e.a ? 'Základna je pod palbou.' : 'Tvoje armáda je pod palbou.', at, 'palba' + e.a); break;
        case EK.Built: if (mine && d.cost >= 300) this.news('dobre', 'Dokončeno: ' + d.name, at, 'b' + d.key); break;
        case EK.Morph: if (mine) this.news('dobre', 'Přestavěno: ' + d.name, at, 'm' + d.key); break;
        case EK.Made: if (d.giant && (mine || w.players[e.o].team === T)) this.news('dobre', RACES[w.players[e.o].race].say.born + ' ' + d.name + '.', at); break;
        case EK.Tech: if (mine) { const p = this.s.p; this.news('dobre', 'Vyvinuto: ' + PERKS[e.a].name + '.' + (e.b ? '' : ' Základna je na ' + p.stage + '. stupni.'), at, 'tech'); } break;
        case EK.Offer: if (mine) this.news('dobre', e.a ? 'Můžeš si přibrat druhý směr.' : KEY[RACES[this.s.p.race].factory].name + ' stojí. Zvol směr, kterým půjdeš.', undefined, 'smer'); break;
        case EK.Path: if (mine) this.news('dobre', 'Směr ' + PATHS[e.a].name + '. ' + PATHS[e.a].root.desc, undefined, 'smer'); break;
        case EK.Drop: this.news(e.b ? 'dobre' : 'info', e.b ? 'Zásilka dopadla. Dojeď pro ni kterýmkoli strojem.' : 'Z oběžné dráhy letí zásilka.', at, 'zasilka' + e.id); break;
        case EK.Found: {
          if (w.players[e.o].team !== T) { if (this.sc.lit(T, e.x, e.y)) this.news('pozor', 'Zásilku ti vyfoukl ' + w.players[e.o].name + '.', at, 'zas'); break; }
          const who = mine ? '' : w.players[e.o].name + ': ';
          this.news('dobre', who + (e.a === 0 ? 'V zásilce bylo ' + num(e.b) + ' kovu.' : e.a === 1 ? 'V zásilce byl stroj: ' + DEFS[e.b].name + '.' : 'V zásilce byly plány. Vývoj poskočil o ' + e.b + ' %.'), at, 'zas');
          break;
        }
        case EK.Lab: if (e.a === T) this.news('dobre', 'Laboratoř je naše. Vývoj běží o 35 % rychleji.', at, 'lab'); else if (e.b === T) this.news('zle', 'Přišli jsme o laboratoř.', at, 'lab'); else if (this.sc.lit(T, e.x, e.y)) this.news('pozor', 'Nepřítel obsadil laboratoř.', at, 'lab'); break;
        case EK.Weather: { const t = WEATHER[e.a]?.[e.b]; if (t) this.news(e.b === 2 ? 'info' : 'pozor', t, e.a === HK.Storm || e.a === HK.Meteors ? undefined : at, 'pocasi'); break; }
        case EK.Vein: this.news('dobre', 'Otevřela se nová rudná žíla.', at, 'zila'); break;
        case EK.Heat: this.news('pozor', e.a ? 'Žár sílí. Stavby praskají o ' + e.a + ' % snáz.' : 'Planeta se rozžhavila. Stavby odteď každou minutou slábnou, je čas to dotáhnout.', undefined, 'zar'); break;
        case EK.Level: if (mine) { const nm = KEY[HEROES[this.s.p.race].key].name; this.news('dobre', nm + ' je na ' + e.a + '. úrovni. ' + this.learnt(e.a), undefined, 'lvl'); } break;
        case EK.Hero: {
          const own = this.s.w.players[e.o], nm = KEY[HEROES[own.race].key].name;
          if (e.a === 1) this.news(own.team === T ? 'zle' : 'dobre', mine ? nm + ' padl. Vrátí se za ' + Math.round(awayFor(own)) + '\u00a0s.' : own.team === T ? nm + ', velitel hráče ' + own.name + ', padl.' : 'Nepřátelský velitel ' + nm + ' padl.', at, 'velitel' + e.o);
          else if (e.a === 0 && mine && w.tick > 40) this.news('dobre', nm + ' je zpátky.', at, 'velitel' + e.o);
          break;
        }
        case EK.Wave: this.news('pozor', 'Vlna ' + (w.cfg.hold ? e.a - (w.cfg.from ?? 1) + 1 : e.a) + ': ' + WAVES[e.b].name + '. Útočí ' + RACES[e.id].name + '.', undefined, 'vlna'); break;
        case EK.Aid: {
          const q = w.players[e.o], foe = q.team !== T, key = Object.keys(AIDS)[e.a];
          if (e.b) { const g = DEFS[e.b - 1]; this.news(foe ? 'zle' : 'dobre', foe ? 'Soupeři letí z oběžné dráhy ' + g.name + '.' : (mine ? 'Z oběžné dráhy letí ' + (g.giant ? 'tvůj kolos ' : '') : q.name + ': z oběžné dráhy letí ') + g.name + '.', at, 'dar' + e.b); }
          else if (foe && key === 'salva') this.news('zle', 'Míří na tebe salva z oběžné dráhy. Uhni z kruhu.', at, 'salva');
          else if (foe && key === 'vysadek' && this.sc.lit(T, e.x, e.y)) this.news('pozor', 'Soupeři přistává oddíl z oběžné dráhy.', at, 'vysadek');
          else if (mine && key === 'horecka') this.news('dobre', 'Horečka: půl minuty se všechno staví a vyrábí dvakrát rychleji.', undefined, 'horecka');
          break;
        }
        case EK.Phoenix: this.news(w.players[e.o].team === T ? 'dobre' : 'zle', (mine ? 'Tvoje hlavní stavba' : 'Hlavní stavba hráče ' + w.players[e.o].name) + ' vstala z popela. Podruhé už to nepůjde.', at, 'fenix'); break;
        case EK.Launch: {
          const foe = w.players[e.o].team !== T, sec = Math.round(e.a / TPS);
          this.news(foe ? 'zle' : 'info', foe ? 'Soupeř odpálil Moranu. Dopad za ' + sec + ' s.' : 'Morana letí. Dopad za ' + sec + ' s.', { x: e.x2, y: e.y2 }, 'morana' + w.tick);
          break;
        }
        case EK.SunOn: if (w.players[e.o].team !== T) this.news('zle', 'Soupeř zapálil Slunovrat. Uhni z paprsku.', at); break;
        case EK.Cloud: { const foe = w.players[e.o].team !== T; this.news(foe ? 'zle' : 'info', foe ? 'Z Rojnice se snáší mračno. Odejdi z jeho stínu.' : 'Mračno se snáší na cíl.', at, 'mrak' + w.tick); break; }
        case EK.Still: { const foe = w.players[e.o].team !== T; this.news(foe ? 'zle' : 'info', foe ? 'Zatmění. Co zůstane v kruhu, na dvanáct vteřin ztuhne.' : 'Zatmění začíná. Vteřina a v kruhu se nic nepohne.', at, 'tma' + w.tick); break; }
        case EK.Doom: { const foe = w.players[e.o].team !== T; this.news(foe ? 'zle' : 'info', foe ? 'Soudný den. Za tři vteřiny vstanou všechny vraky v kruhu proti tobě.' : 'Země se otevírá. Za tři vteřiny vstanou všechny vraky v kruhu.', at, 'soud' + w.tick); break; }
        case EK.Rise: if (d.giant) this.news(w.players[e.o].team === T ? 'dobre' : 'zle', d.name + ' vstal z mrtvých.', at); break;
        case EK.Quake: if (w.players[e.o].team !== T) this.news('zle', 'Země se třese. Krtek je pod tebou.', at); break;
        case EK.Intercept: this.news('dobre', 'Deštník sestřelil Moranu.', { x: e.x2, y: e.y2 }); break;
        case EK.Death: if (mine && !e.x2 && (d.giant || d.hq)) this.news('zle', (d.giant ? 'Padl tvůj kolos ' : 'Přišel jsi o ') + d.name + '.', at); else if (d.giant && w.players[e.o].team !== T) this.news('dobre', 'Nepřátelský kolos ' + d.name + ' padl.' + (d.again && w.wrecks.some(q => q.up && Math.hypot(q.x - e.x, q.y - e.y) < 1) ? ' Za ' + d.again.after + ' s vstane, jestli jeho vrak nikdo nerozebere.' : ''), at); break;
        case EK.Note: if (mine) { if (e.a === Note.Ready) this.news('dobre', 'Superzbraň je nabitá.', at, 'ready'); else { const t = NOTE[e.a as Note]; if (t) this.news('info', t, undefined, 'n' + e.a); } } break;
        case EK.Deform: this.mini.terrain(); break;
        case EK.Gift: if (mine) this.news('dobre', (w.players[e.b]?.name ?? 'Spoluhráč') + ' ti poslal ' + num(e.a) + ' kovu.', undefined, 'dar2'); break;
      }
    }
  }

  /** What a new level has given him. */
  private learnt(n: number): string {
    const p = this.s.p, g = p.gift, all = (n === 2 && g.both) || (n === 3 && g.auras), pick = [1, 2, 3].some(i => opens(p, i) === n && !(i === 1 && g.both) && !(i === 2 && g.auras));
    return (all ? 'Naučil se obě schopnosti naráz. ' : '') + (pick ? 'Vyber mu novou schopnost.' : GIFT[n] ?? '');
  }

  /* ───────────── Sides ───────────── */

  private groups(): void {
    const { c } = this, on: number[] = [];
    for (let i = 1; i < 10; i++) if (c.group(i).length) on.push(i);
    const max = this.wide ? 9 : 4, free = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(i => !on.includes(i)), has = c.own().length > 0 && free !== undefined && on.length < max;
    const st = on.map(i => i + ':' + c.group(i).length).join() + (has ? '+' + free : '');
    if (st === this.grpS) return;
    this.grpS = st;
    this.grp.replaceChildren();
    for (const i of on) {
      const a = c.group(i), b = btn('gb', () => c.callGroup(i, false), h('b', '', String(i)), h('span', '', String(a.length)));
      b.setAttribute('aria-label', 'Vybrat skupinu ' + i);
      let t = 0;
      b.addEventListener('pointerdown', () => { t = window.setTimeout(() => { c.setGroup(i); c.groups[i].length && this.news('info', 'Skupina ' + i + ' přepsána výběrem.', undefined, 'g'); this.grpS = ''; }, 520); });
      for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => clearTimeout(t));
      b.addEventListener('dblclick', () => c.callGroup(i, true));
      this.grp.append(b);
    }
    if (has) { const b = btn('gb add', () => { c.setGroup(free!); this.grpS = ''; }, icon('plus'), h('b', '', String(free))); b.setAttribute('aria-label', 'Uložit výběr jako skupinu ' + free); this.grp.append(b); }
  }

  /** What the commander can do, and superweapons, with their charge. */
  private powers(): void {
    const { s, c } = this, p = s.p, act = [0, 1, 4, 3].filter(i => p.hs[i] >= 0);
    if (!this.orbit.childElementCount) p.gift.aid?.forEach((k, i) => { if (AIDS[k]) this.orbit.append(this.skillB(AID0 + i)); });
    const sup = s.w.ents.filter(e => c.mine(e) && e.def.sup && e.def.sup !== 'destnik' && e.build >= 1);
    const st = act.map(i => p.hs[i]).join() + '|' + sup.map(e => e.id).join();
    if (st !== this.rightS) {
      this.rightS = st;
      this.right.replaceChildren();
      for (const i of act) this.right.append(this.skillB(i));
      for (const e of sup) { const b = btn('pw sup', () => { if (c.sel.size && !c.sel.has(e.id)) c.sel.clear(); c.startSuper(e.id); }, h('span', 'ring', icon(e.def.key === 'morana' ? 'raketa' : e.def.key === 'krtek' ? 'dilna' : e.def.key === 'rojnice' ? 'hejno' : e.def.key === 'zatmeni' ? 'zatmeni' : e.def.key === 'soudnyden' ? 'lebka' : 'zar')), h('span', '', short(e.def))); b.title = e.def.desc; b.dataset.e = String(e.id); this.right.append(b); }
    }
    const he = c.hero();
    for (const b of this.orbit.children as unknown as HTMLElement[]) {
      const i = Number(b.dataset.i), j = i - AID0, a = AIDS[p.gift.aid?.[j] ?? ''], left = p.ac[j] ?? 0, run = a.key === 'horecka' ? Math.max(0, p.fever - s.w.tick) : 0, on = c.mode.k === 'um' && c.mode.slot === i;
      put(b.querySelector('.cd')!, left > 0 ? String(Math.ceil(left / TPS)) : '');
      attr(b, 'aria-pressed', String(on));
      b.style.setProperty('--p', (run ? run / (FEVER_T * TPS) : 1 - left / (a.cd * TPS)).toFixed(3));
      flag(b, 'ready', left <= 0);
      // The first time each of them is ready, it says what it is for.
      if (left <= 0 && !S.tips.includes(a.key) && s.w.tick > 60) { S.tips = [...S.tips, a.key]; save(); this.news('dobre', 'Nové modré tlačítko: ' + a.name + '. ' + a.desc, undefined, 'tip' + a.key); }
      flag(b, 'bezi', run > 0);
      flag(b, 'on', on);
    }
    for (const b of this.right.children as unknown as HTMLElement[]) {
      let f = 1, on = false;
      if (b.dataset.i) {
        const i = Number(b.dataset.i), k = SKILLS[p.hs[i]];
        f = 1 - p.hc[i] / pauseOf(p, k); on = c.mode.k === 'um' && c.mode.slot === i;
        flag(b, 'gone', !he);
        flag(b, 'auto', (p.auto & (1 << i)) !== 0);
        put(b.querySelector('.cd')!, p.hc[i] > 0 && he ? String(Math.ceil(p.hc[i] / TPS)) : '');
        if (!he) f = 0;
        attr(b, 'aria-pressed', String(on));
      } else { const e = s.w.byId[Number(b.dataset.e)]; if (e) { f = e.beam > 0 ? e.beam / SUN_T : e.charge; on = (c.mode.k === 'zbran' || c.mode.k === 'paprsek') && c.mode.id === e.id; } }
      b.style.setProperty('--p', Math.max(0, Math.min(1, f)).toFixed(3));
      flag(b, 'ready', f >= 1);
      flag(b, 'on', on);
    }
  }
  /** A skill of the commander, or support from orbit. */
  private power(i: number): { name: string; short: string; desc: string; how: string; ic: IconName; aid: boolean } {
    const p = this.s.p;
    if (i >= AID0) { const a = AIDS[p.gift.aid![i - AID0]]; return { name: a.name, short: a.short, desc: a.desc, how: a.how, ic: a.ic as IconName, aid: true }; }
    const k = SKILLS[p.hs[i]];
    return { name: k.name, short: k.short, desc: k.desc, how: k.how, ic: SKILL_IC[k.key], aid: false };
  }
  /** Button of a skill: a tap uses it or starts aiming, pulling the finger out of it aims right away, holding it lets him decide himself. Support from orbit says what it does instead. */
  private skillB(i: number): HTMLButtonElement {
    const { c, s } = this, k = this.power(i), b = btn('pw um' + (k.aid ? ' orb' : ''), () => {}, h('span', 'ring', icon(k.ic), h('span', 'cd')), h('span', '', k.short), k.aid ? null : h('span', 'au', icon('opakovat')), h('kbd', '', k.aid ? AID_KEYS[i - AID0].toUpperCase() : ['X', 'C', '', 'D', '⇧C'][i]));
    b.dataset.i = String(i);
    b.title = k.name + '. ' + k.desc + (this.touch || k.aid ? '' : ' Pravým tlačítkem ho necháš, ať ji používá sám.');
    b.setAttribute('aria-label', k.name);
    let id = -1, x0 = 0, y0 = 0, out = false, done = false, t = 0;
    const lift = (e: PointerEvent): number => (e.pointerType === 'mouse' ? 0 : 52);
    b.addEventListener('pointerdown', e => {
      if (e.button) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; out = done = false;
      try { b.setPointerCapture(id); } catch { /* synthetic */ }
      t = window.setTimeout(() => { if (out) return; done = true; if (k.aid) { this.news('info', k.name + ': ' + k.desc, undefined, 'sam'); return; } c.autoSkill(i); this.news('info', k.name + ((s.p.auto & (1 << i)) ? ': teď čeká na tvůj pokyn.' : ': použije ji sám, když se to hodí.'), undefined, 'sam'); }, 520);
    });
    b.addEventListener('pointermove', e => {
      if (e.pointerId !== id || done) return;
      if (!out && k.how === 'misto' && Math.hypot(e.clientX - x0, e.clientY - y0) > 26) {
        clearTimeout(t);
        if (c.mode.k !== 'um' || c.mode.slot !== i) if (!c.startSkill(i)) { done = true; return; }
        out = true;
      }
      const m = c.mode;
      if (!out || m.k !== 'um') return;
      const g = this.rig.at(e.clientX * c.dpr, (e.clientY - lift(e)) * c.dpr);
      c.moveAim(g.x, g.y); m.set = true;
    });
    const up = (e: PointerEvent): void => {
      if (e.pointerId !== id) return;
      id = -1; clearTimeout(t);
      if (done) return;
      if (!out) { if (e.type === 'pointerup') c.startSkill(i); return; }
      // Back on the button means never mind.
      const r = b.getBoundingClientRect(), back = e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6;
      if (back || e.type === 'pointercancel') c.cancel(); else c.fire();
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    // Keyboard and screen readers have no pointer.
    b.addEventListener('click', e => { if (e.detail === 0) c.startSkill(i); });
    b.addEventListener('contextmenu', e => { e.preventDefault(); if (id < 0 && !k.aid) c.autoSkill(i); });
    return b;
  }

  private waves(): void {
    const hd = this.s.w.horde;
    if (!hd) return;
    const left = Math.max(0, (hd.next - this.s.w.tick) / TPS), [was, of] = waveNo(this.s.w, hd), last = of > 0 && was >= of, k = WAVES[hd.kind], bonus = early(hd.next - this.s.w.tick, hd.wave);
    this.wB.hidden = last || left <= 4 || hd.queue.length > 0;
    if (last) {
      put(this.wN, 'Poslední vlna');
      put(this.wT, clock(Math.max(0, (hd.next - this.s.w.tick) / TPS + 45)));
      put(this.wH, 'Znič, co z ní zbývá, nebo vydrž do konce odpočtu.');
      return;
    }
    put(this.wN, 'Vlna ' + (was + 1) + (of ? ' z ' + of : '') + ' · ' + k.name + ' · ' + RACES[hd.race].name);
    put(this.wT, clock(left));
    put(this.wH, advice(hd));
    flag(this.wave, 'near', left < 12);
    put(this.wB, 'Zavolat hned, +' + num(bonus) + '\u00a0kovu');
  }
  private armies(): void {
    const q = this.s.w.clash;
    if (!q || !q.top[0]) return;
    const me = this.s.team, he = 1 - me, part = (t: number): string => `scaleX(${Math.min(1, q.now[t] / Math.max(1, q.top[t])).toFixed(3)})`;
    this.dA.style.transform = part(me);
    this.dB.style.transform = part(he);
    flag(this.duel, 'zle', q.low[me] > 0);
    const low = q.low[me] ? 1 : q.low[he] ? 2 : 0;
    if (low !== this.dLow && low) this.news(low === 1 ? 'zle' : 'dobre', low === 1 ? 'Z tvé armády skoro nic nezbylo. Za chvíli ustoupí.' : 'Soupeřova armáda je rozbitá. Ustupuje.', undefined, 'armady');
    this.dLow = low;
  }
  /** Health of the enemy giant that matters most right now. */
  private giants(): void {
    const { w, team } = this.s, cam = this.rig.cam;
    let b: Ent | null = null, bd = 1e9;
    for (const e of w.ents) if (e.def.giant && e.team !== team && !e.dead && this.sc.sees(e, team)) { const d = Math.hypot(e.x - cam.x, e.y - cam.z); if (d < bd) { bd = d; b = e; } }
    this.boss.hidden = !b;
    if (b) { put(this.bN, b.def.name + ' · ' + b.def.role.toLowerCase()); this.bF.style.transform = `scaleX(${(b.hp / b.hpm).toFixed(3)})`; }
  }

  private miniInput(cv: HTMLCanvasElement): void {
    let on = false;
    const go = (e: PointerEvent): void => { const p = this.mini.at(e); this.rig.jump(p.x, p.y, 0, e.type === 'pointermove'); };
    cv.addEventListener('pointerdown', e => {
      e.preventDefault();
      const p = this.mini.at(e), m = this.c.mode;
      if (e.button === 2) { this.c.orderAt(p.x, p.y, e.shiftKey, S.right); return; }
      if (m.k === 'signal') { this.c.signal(p.x, p.y); this.c.mode = { k: 'nic' }; return; }
      if (m.k === 'rozkaz') { this.c.orderAt(p.x, p.y, e.shiftKey, 'postup'); return; }
      if (m.k === 'um') { this.c.moveAim(p.x, p.y); this.c.fire(); return; }
      if (m.k === 'zbran') { this.c.moveAim(p.x, p.y); m.set = true; this.rig.jump(p.x, p.y); return; }
      on = true;
      try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
      go(e);
    });
    cv.addEventListener('pointermove', e => { if (on) go(e); });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { on = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
  }

  /** Path of the selecting finger with the number of machines caught. */
  path(p: readonly number[] | null, loop: boolean, n: number, x: number, y: number): void {
    this.lasoE.toggleAttribute('hidden', !p);
    this.count(p ? n : -1, x, y);
    if (!p) return;
    const k = this.c.dpr, cam = this.rig.cam;
    let d = '';
    for (let i = 0; i < p.length; i += 2) { const q = cam.project(p[i], 0, p[i + 1]); d += (i ? 'L' : 'M') + (q[0] / k).toFixed(1) + ' ' + (q[1] / k).toFixed(1); }
    this.lasoP.setAttribute('d', d + (loop ? 'Z' : ''));
    this.lasoE.classList.toggle('loop', loop);
    this.lasoE.classList.toggle('some', n > 0);
  }
  private count(n: number, x: number, y: number): void {
    this.cntE.hidden = n < 0;
    if (n < 0) return;
    put(this.cntE, String(n));
    flag(this.cntE, 'some', n > 0);
    this.cntE.style.transform = `translate(${x}px,${Math.max(54, y - (this.touch ? 74 : 26))}px) translate(-50%,-50%)`;
  }
  rect(r: { x: number; y: number; w: number; h: number } | null, n = 0): void {
    this.rectE.hidden = !r;
    this.count(r ? n : -1, r ? r.x + r.w / 2 : 0, r ? r.y : 0);
    if (r) this.rectE.style.cssText = `transform:translate(${r.x}px,${r.y}px);width:${r.w}px;height:${r.h}px`;
  }
  held(p: { x: number; y: number } | null): void {
    this.heldE.hidden = !p;
    if (p) this.heldE.style.transform = `translate(${p.x}px,${p.y}px)`;
  }

  /* ───────────── Bottom panel ───────────── */

  private stateKey(): string {
    const { c } = this, m = c.mode, w = this.wide ? 'W' : '';
    if (m.k === 'stavba') return 'stavba:' + m.def.key + m.id + w;
    if (m.k === 'um') return 'um:' + m.slot;
    if (m.k === 'zbran' || m.k === 'paprsek') return m.k + ':' + m.id;
    const a = c.ents(), arm = m.k === 'rozkaz' ? '!' + m.o : '';
    if (!a.length) return 'nic:' + this.tab + w + (this.tab === 'vyvoj' ? devKey(this.s.p) : this.facKey() + this.s.p.perks.length);
    const own = a.filter(e => e.owner === this.s.me);
    if (!own.length) return 'cizi:' + a[0].id;
    const us = own.filter(e => !e.def.b);
    if (us.length === 1 && us[0].def.hero) return 'velitel:' + us[0].id + this.s.p.hs.join() + '/' + this.s.p.lvl + arm + w;
    if (us.length) { const k = [...new Set((us.length > 1 || c.base.length > 1 ? c.basis() : us).map(e => e.def.id))].sort((p, q) => p - q); return 'stroje:' + (us.length > 1 ? 'n' : '1') + k.join() + '|' + (us.some(e => e.def.bp > 0) ? 'b' + this.tab + this.s.p.perks.length : '') + w + arm; }
    const d = own[0].def;
    return 'stavba-' + own.map(e => e.id + (e.build < 1 ? 'r' : '') + (e.morph >= 0 ? 'p' : '')).join() + ':' + d.key + w + arm + this.s.p.perks.length;
  }
  /** Which factories exist: decides what the "Stroje" tab offers. */
  private facKey(): string {
    if (this.tab !== 'stroje') return '';
    const k = new Set<string>();
    for (const e of this.s.w.ents) if (this.c.mine(e) && e.def.b && e.build >= 1 && e.def.builds.length) k.add(e.def.key);
    return [...k].sort().join();
  }

  private build(): void {
    const { c, s } = this, m = c.mode;
    this.cards = [];
    this.live = [];
    this.sellT = 0;
    if (this.tipFor && !this.tipTouch) this.info(false, this.tipFor, false);
    if (this.tipTouch) this.closeTip();
    const keep = this.strip.scrollLeft;
    this.strip.replaceChildren();
    this.bar.replaceChildren();
    this.bar.className = 'bar';
    this.dock.dataset.k = 'nic';
    if (m.k === 'stavba') this.barBuild(m);
    else if (m.k === 'um' || m.k === 'zbran' || m.k === 'paprsek') this.barAim(m);
    else {
      const a = c.ents(), own = a.filter(e => e.owner === s.me), us = own.filter(e => !e.def.b);
      if (!a.length) this.barIdle();
      else if (!own.length) this.barForeign(a[0]);
      else if (us.length) this.barUnits(us);
      else this.barHouse(own);
    }
    this.strip.hidden = !this.strip.childElementCount;
    this.hotkeys();
    this.strip.scrollLeft = this.tab === 'vyvoj' ? 0 : keep;
  }
  private hotkeys(): void {
    this.cards.forEach((q, i) => { q.key = KEYS[i] ?? ''; put(q.c.hot, q.key ? q.key.slice(3) : ''); });
  }
  /** Keyboard: card shortcuts and tabs. */
  key(e: KeyboardEvent): boolean {
    if (e.code === 'KeyB') { this.setTab(this.tab === 'eko' ? 'vyroba' : this.tab === 'vyroba' ? 'obrana' : 'eko'); if (this.c.units().length && !this.c.units().some(u => u.def.bp > 0)) this.c.clear(); return true; }
    if (e.code === 'KeyV') { this.c.clear(); this.setTab('stroje'); return true; }
    if (e.code === 'KeyN') { this.app.tree(); return true; }
    const q = this.cards.find(k => k.key === e.code);
    if (!q) return false;
    q.c.el.click();
    return true;
  }
  /** Open a tab; the same one again closes it, unless it has to stay open. */
  setTab(k: string, stay = false): void { if (stay) this.c.clear(); this.tab = this.tab === k && !this.wide && !stay ? '' : k; this.app.click(); this.state = ''; this.refresh(); }

  private tabs(list: readonly (typeof TABS)[number][]): HTMLElement {
    const t = h('div', 'tabs');
    t.setAttribute('role', 'tablist');
    for (const q of list) {
      const b = btn('tab', () => this.setTab(q.k), icon(q.ic), h('span', '', q.k === 'stroje' ? this.say.kinds : q.name));
      b.dataset.t = q.k;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(this.tab === q.k));
      flag(b, 'on', this.tab === q.k);
      if (q.k === 'vyvoj') {
        const f = h('span', 'fill'), m = h('span', 'meter', f);
        b.append(m);
        this.live.push(() => { const { p } = this.s; flag(b, 'ceka', waits(p) && !this.s.over); m.hidden = p.devW < 0; f.style.transform = `scaleX(${Math.min(1, p.devP).toFixed(3)})`; });
      }
      t.append(b);
    }
    return t;
  }

  private barIdle(): void {
    this.bar.append(this.tabs(TABS));
    this.dock.dataset.k = 'nic';
    if (this.tab === 'stroje') this.stripMake(null);
    else if (this.tab === 'vyvoj') this.stripDev();
    else if (this.tab) this.stripBuild(this.tab);
  }

  private stripBuild(tab: string): void {
    const p = this.s.p;
    for (const d of DEFS) if (d.b && d.tab === tab && !d.hidden && !(d.site === 3 && this.s.w.slag) && this.s.w.allowed(p, d)) {
      const c = new Card(d, this.P, p.color, { tap: () => { this.c.startBuild(d); }, info: (on, k, t) => this.info(on, k, t) });
      this.strip.append(c.train(p.best?.[d.id] ?? 0).el);
      this.cards.push({ c, key: '', up: () => { const cost = this.s.w.price(p, d); c.set({ cost, afford: p.metal >= cost * 0.25, lock: !this.s.w.allowed(p, d) }); } });
    }
    // What the next level of the base brings to this tab.
    const next = (RACES[p.race].base[p.stage] ?? []).map(k => KEY[k]).filter(d => d.b && !d.hidden && d.tab === tab && !this.s.w.allowed(p, d));
    if (next.length) this.strip.append(this.more('Na ' + (p.stage + 1) + '. stupni přibude ' + next.map(d => short(d).toLowerCase()).join(', ') + '.'));
  }
  /** A quiet note at the end of a row that leads to development. */
  private more(text: string): HTMLElement { return btn('vic', () => this.setTab('vyvoj'), icon('strom'), h('span', '', text)); }

  /** What can be developed right now, or what is being developed. */
  private stripDev(): void {
    const { s } = this, { p, w } = s, strip = this.strip, all = (): HTMLElement => btn('kq', () => this.app.tree(), icon('strom'), h('span', '', 'Celý strom'));
    if (p.draw.length) {
      strip.append(h('div', 'dv-q', h('p', '', p.main < 0 ? 'Vyber si hlavní směr. Rozhodne, co budeš v téhle bitvě vyrábět.' : 'Přiber si druhý směr a kombinuj.'), btn('act main', () => this.app.path(), icon('strom'), h('span', '', p.main < 0 ? 'Zvolit směr' : 'Zvolit druhý'))));
      if (p.main < 0) return;
    }
    if (p.main < 0) { strip.append(h('p', 'hint', 'Směr vývoje si vybereš, jakmile bude stát první ' + KEY[RACES[p.race].factory].name + '. Do té doby stavěj ' + this.say.mines + '.')); return; }
    const d = devOf(p), cards: PkCard[] = [];
    if (d) {
      const f = h('span', 'fill'), t = h('span', 'pk-d');
      strip.append(h('div', 'dv-r', pic(d.perk, this.P, p.color), h('span', 'pk-t', h('b', '', d.perk.name), t), h('span', 'meter', f)), btn('kq', () => { s.send([C.Dev, -1]); this.app.click(); }, icon('zavrit'), h('span', '', 'Zrušit')), all());
      this.live.push(() => { const q = devOf(p); if (!q) return; f.style.transform = `scaleX(${Math.min(1, p.devP).toFixed(3)})`; put(t, 'Hotovo za ' + clock((q.time * (1 - p.devP)) / devRate(w, p)) + (p.metal < 3 ? ', chybí kov' : '')); });
      return;
    }
    for (const t of [0, 1]) {
      const row = nextRow(p, t);
      if (row < 0) continue;
      const box = h('div', 'dv-p');
      for (const a of [0, 1]) { const c = pk(s, this.P, t, row, a, () => { s.send([C.Dev, t, a]); this.c.beep('stavba'); }); cards.push(c); if (a) box.append(h('span', 'tr-n', 'nebo')); box.append(c.el); }
      if (strip.childElementCount) strip.append(h('span', 'div'));
      strip.append(box);
    }
    if (!cards.length && !p.draw.length) strip.append(h('p', 'hint', p.side < 0 ? 'Hlavní směr je hotový.' : 'Vývoj je hotový. Máš všechno, co tvoje směry nabízejí.'));
    for (const c of cards) this.live.push(c.up);
    strip.append(all());
  }

  /** Production buttons for the given factories, or for all of them. */
  private stripMake(f: Ent[] | null): void {
    const { s, c } = this, p = s.p, all = (): Ent[] => f ? f.filter(e => !e.dead) : s.w.ents.filter(e => c.mine(e) && e.def.b && e.build >= 1 && e.def.builds.length > 0);
    const keys = new Set<string>();
    for (const e of all()) for (const k of e.def.builds) if (s.w.allowed(p, KEY[k])) keys.add(k);
    if (!f && keys.size <= 1) this.strip.append(h('p', 'hint', this.say.make));
    if (keys.size > 1) {
      /* How many at once, and whether the factories go on by themselves */
      const box = h('div', 'mult');
      for (const n of [1, 5, 20]) { const b = btn('', () => { S.batch = n; save(); this.app.click(); }, n + '×'); b.setAttribute('aria-label', 'Vyrábět po ' + n); this.live.push(() => { flag(b, 'on', S.batch === n); attr(b, 'aria-pressed', String(S.batch === n)); }); box.append(b); }
      if (!f) { const b = btn('', () => { const a = all(), on = a.some(e => !e.rep); s.send([C.Repeat, on ? 1 : 0, ...a.map(e => e.id)]); this.app.click(); c.say(on ? 'Všechny továrny teď frontu pořád opakují.' : 'Továrny frontu jen dodělají.'); }, icon('opakovat')); b.setAttribute('aria-label', 'Opakovat výrobu ve všech továrnách'); b.title = 'Opakovat výrobu ve všech továrnách'; this.live.push(() => { const a = all(), on = a.length > 0 && a.every(e => e.rep); flag(b, 'on', on); attr(b, 'aria-pressed', String(on)); }); box.append(b); }
      this.strip.append(box);
    }
    let tier = 0;
    for (const d of DEFS.filter(q => keys.has(q.key)).sort((a, b) => place(a) - place(b))) {
      // A gap between the levels, so that the long row reads in blocks.
      if (tier && d.tier !== tier) this.strip.append(h('span', 'div'));
      tier = d.tier;
      const make = (n: number): void => { const why = c.locked(d); if (why) { c.say(why); c.beep('chyba'); return; } const ids = all().filter(e => e.def.builds.includes(d.key)).map(e => e.id); if (ids.length) { s.send([C.Produce, d.id, n, ...ids]); c.beep(n > 0 ? 'stavba' : 'klik'); } };
      const card = new Card(d, this.P, p.color, { tap: e => make((d.pop > 4 ? Math.ceil(S.batch / 5) : S.batch) * (e.shiftKey ? 5 : 1)), info: (on, k, t) => this.info(on, k, t, make), less: () => make(-S.batch) });
      this.strip.append(card.train(p.best?.[d.id] ?? 0).el);
      this.cards.push({ c: card, key: '', up: () => {
        let n = 0, pr = -1;
        for (const e of all()) { for (const q of e.q) if (q === d.id) n++; if (e.q[0] === d.id && e.prog > pr) pr = e.prog; }
        const cost = s.w.price(p, d);
        card.set({ cost, afford: p.metal >= cost * 0.25, n, prog: n ? Math.max(0, pr) : -1, lock: !s.w.allowed(p, d) });
      } });
    }
    if (keys.size > 1 && (nextRow(p, 0) > 0 || nextRow(p, 1) > 0 || p.draw.length || p.main < 0)) this.strip.append(this.more(p.main < 0 && !p.draw.length ? 'Další ' + this.say.kinds.toLowerCase() + ' přinese směr vývoje.' : 'Další ' + this.say.kinds.toLowerCase() + ' přinese vývoj.'));
  }

  private head(pic: Def, title: string, sub: string, onPic?: () => void): { el: HTMLElement; title: HTMLElement; sub: HTMLElement; fill: HTMLElement; /** Shield of light, only for those who have one. */ guard: (a: readonly Ent[]) => void } {
    const g = pic.race === 2 && pic.shell > 0 ? h('span', 'fill') : null, cv = h('canvas'), t = h('b', 'h-t', title), u = h('span', 'h-s', sub), f = h('span', 'fill'), el = h('div', 'head', onPic ? btn('h-pic', onPic, cv) : h('span', 'h-pic', cv), h('div', 'h-txt', t, u, h('span', 'meter', f), g && h('span', 'meter gd', g)));
    this.P.draw(cv, pic, this.s.p.color);
    if (onPic) (el.firstElementChild as HTMLElement).setAttribute('aria-label', 'Ukázat na mapě');
    return { el, title: t, sub: u, fill: f, guard: a => { if (!g) return; let v = 0, m = 0; for (const e of a) { v += e.gd; m += e.gdm; } g.style.transform = `scaleX(${(m ? v / m : 0).toFixed(3)})`; } };
  }
  private act(ic: IconName, label: string, f: () => void, cls = '', key = ''): HTMLButtonElement {
    const b = btn('act ' + cls, f, icon(ic), h('span', '', label), key && h('kbd', '', key));
    return b;
  }
  private closer(): HTMLButtonElement { const b = btn('act slim', () => { this.c.clear(); this.app.click(); }, icon('zavrit')); b.setAttribute('aria-label', 'Zrušit výběr'); return b; }
  private order(o: OrderKind, ic: IconName, label: string, key = ''): HTMLButtonElement {
    const { c } = this, b = this.act(ic, label, () => c.arm(o), '', key);
    this.live.push(() => { const on = c.mode.k === 'rozkaz' && c.mode.o === o; flag(b, 'on', on); attr(b, 'aria-pressed', String(on)); });
    return b;
  }

  private barUnits(us: Ent[]): void {
    const { c } = this, kinds = new Map<Def, number>(), bl = us.some(e => e.def.bp > 0), fight = us.some(e => e.def.weapons.length > 0);
    for (const e of us) kinds.set(e.def, (kinds.get(e.def) ?? 0) + 1);
    const top = [...kinds.keys()].sort((a, b) => b.cost * (kinds.get(b) ?? 0) - a.cost * (kinds.get(a) ?? 0))[0];
    const hd = this.head(top, '', '', () => c.centre(c.units()));
    this.live.push(() => {
      const a = c.units();
      if (!a.length) return;
      let hp = 0, mx = 0;
      for (const e of a) { hp += e.hp; mx += e.hpm; }
      put(hd.title, a.length === 1 ? a[0].def.name : plural(a.length, ...this.say.unit));
      put(hd.sub, a.length === 1 && a[0].def.hero ? s0(this.s.p, hd.el.clientWidth > 230) : a.length === 1 ? (a[0].rank && !a[0].ebb ? this.say.ranks[a[0].rank - 1] : this.doing(a[0])) : kinds.size === 1 ? top.name : kinds.size + ' druhy'.replace('druhy', kinds.size > 4 ? 'druhů' : 'druhy'));
      hd.fill.style.transform = `scaleX(${(hp / mx).toFixed(3)})`;
      hd.el.dataset.hp = hp / mx > 0.6 ? 'ok' : hp / mx > 0.3 ? 'mid' : 'low';
      hd.guard(a);
    });
    this.dock.dataset.k = 'stroje';
    this.bar.append(hd.el);
    const acts = h('div', 'acts');
    if (bl && !fight) {
      acts.append(this.tabs(TABS.filter(q => q.k !== 'stroje' && q.k !== 'vyvoj')), this.order('oprava', 'oprava', 'Opravit'), this.order('rozebrat', 'rozebrat', 'Rozebrat'));
      if (this.tab && this.tab !== 'stroje' && this.tab !== 'vyvoj') this.stripBuild(this.tab);
    } else {
      /* On touch these two are a switch for what a tap means, with a mouse they arm the next click. */
      const sw = h('div', 'switch');
      for (const [k, ic, label, key] of [['postup', 'postup', 'Postup', 'A'], ['presun', 'presun', 'Přesun', 'M']] as const) {
        const b = btn('act', e => { if ((e as PointerEvent).pointerType === 'mouse') c.arm(k); else { S.tap = k; save(); c.mode = { k: 'nic' }; this.app.click(); } }, icon(ic), h('span', '', label), h('kbd', '', key));
        this.live.push(() => { const armed = c.mode.k === 'rozkaz' && c.mode.o === k, on = this.touch ? S.tap === k : armed; flag(b, 'on', on); attr(b, 'aria-pressed', String(on)); });
        sw.append(b);
      }
      if (fight) acts.append(sw);
      // A truck puts its load down wherever the player points.
      if (us.length === 1 && us[0].load >= 0) acts.append(this.act('stavba', 'Vybrat místo', () => { const e = us[0]; c.startMove(e); }, 'main'));
      acts.append(this.act('drzet', 'Držet', () => c.hold(), '', 'H'), this.act('stop', 'Stát', () => c.stop(), '', 'S'), this.order('hlidka', 'hlidka', 'Hlídka', 'P'), this.order('doprovod', 'doprovod', 'Doprovod', 'G'));
      if (us.length > 1 || c.basis().length > 1) this.stripKinds();
      else if (us.length === 1 && us[0].def.hero) this.stripHero();
    }
    acts.append(this.closer());
    this.bar.append(acts);
  }
  /** What he can do, what it is good for, and whether he decides about it himself. */
  private stripHero(): void {
    const { c, s } = this, p = s.p;
    for (const i of [0, 1, 4, 2, 5, 3]) {
      const k = SKILLS[p.hs[i]];
      if (!k && i > 3) continue;
      if (!k) {
        const now = c.asks() === i, all = (i === 1 && p.gift.both) || (i === 2 && p.gift.auras), two = HEROES[p.race].can[i].map(q => SKILLS[q].name).join(all ? ' i ' : ' nebo ');
        const b = btn('uk', () => { if (c.asks() >= 0) this.app.pick(); else { c.say((all ? 'Tohle se naučí na ' : 'Tuhle schopnost si vybereš na ') + opens(p, i) + '. úrovni.'); c.beep('chyba'); } }, h('span', 'uk-i', icon(now ? 'koruna' : 'zamek')), h('span', 'uk-t', h('b', '', now ? 'Vyber mu schopnost' : 'Na ' + opens(p, i) + '. úrovni'), h('span', '', two)));
        b.dataset.f = now ? 'ted' : 'pak';
        this.strip.append(b);
        continue;
      }
      if (k.how === 'aura') { const b = h('div', 'uk', h('span', 'uk-i', icon(SKILL_IC[k.key])), h('span', 'uk-t', h('b', '', k.name), h('span', '', k.desc))); b.dataset.f = 'aura'; this.strip.append(b); continue; }
      const kn = h('span', 'uk-k', h('i'), h('span', '', 'sám')), b = btn('uk', () => { c.autoSkill(i); }, h('span', 'uk-i', icon(SKILL_IC[k.key])), h('span', 'uk-t', h('b', '', k.name), h('span', '', k.desc)), kn);
      b.dataset.f = 'mam';
      this.live.push(() => { const on = (p.auto & (1 << i)) !== 0; flag(b, 'auto', on); attr(b, 'aria-pressed', String(on)); });
      b.setAttribute('aria-label', k.name + ': používat sám');
      this.strip.append(b);
    }
  }
  /** Filters over the group picked last: by kind, by what is on the screen, by half. */
  private stripKinds(): void {
    const { c } = this, b = c.basis(), kinds = new Map<Def, number>(), strip = this.strip;
    for (const e of b) kinds.set(e.def, (kinds.get(e.def) ?? 0) + 1);
    const quick = (ic: IconName, label: string, f: () => void): HTMLButtonElement => btn('kq', () => { f(); this.refresh(); }, icon(ic), h('span', '', label));
    strip.append(quick('oko', 'Na obrazovce', () => c.onlySeen()), quick('pulka', 'Půlka', () => c.half()));
    if (kinds.size > 1) {
      strip.append(h('span', 'div'));
      for (const d of [...kinds.keys()].sort((x, y) => Number(!!y.giant) - Number(!!x.giant) || x.alt - y.alt || x.id - y.id)) {
        const cv = h('canvas'), t = h('b'), k = btn('kind', e => { c.kind(d, e.shiftKey || e.metaKey); this.refresh(); }, cv, h('span', '', short(d)), t);
        k.title = 'Klepnutím nech jen tenhle druh, dalším klepnutím druhy přidáváš a ubíráš. Shift druh vyřadí.';
        this.P.draw(cv, d, this.s.p.color);
        this.live.push(() => { let n = 0, on = false; for (const e of c.basis()) if (e.def === d) { n++; on ||= c.sel.has(e.id); } put(t, String(n)); flag(k, 'off', !on); attr(k, 'aria-pressed', String(on)); });
        strip.append(k);
      }
    }
  }
  /** Set by the app: did the last input come from a finger? */
  touch = false;
  private doing(e: Ent): string {
    if (e.exit > 0) return this.R.warp ? 'Zhmotňuje se' : 'Vyjíždí';
    if (e.emp > 0) return 'Vyřazen pulsem';
    if (e.ebb > 0) return (e.mom < 0 ? 'Zmizí za ' : 'Vzkříšený, rozpadne se za ') + Math.max(1, Math.round(e.hp / e.ebb / TPS)) + '\u00a0s';
    if (e.load >= 0) return 'Veze: ' + short(DEFS[e.load]);
    if (e.def.raise && e.auto) return 'Křísí';
    if (e.hold) return 'Drží pozici';
    const o = e.orders[0];
    if (!o) return e.eng ? 'Střílí' : e.def.maw && !e.def.weapons.length ? 'Hledá vraky' : e.def.raise ? 'Čeká na vraky' : e.rust > 0 ? 'Užírá ho rez' : 'Čeká na rozkaz';
    switch (o.t) {
      case OT.Move: return 'Přesouvá se';
      case OT.AMove: return e.eng ? 'Bojuje' : 'Postupuje';
      case OT.Attack: return 'Útočí';
      case OT.Patrol: return 'Hlídkuje';
      case OT.Guard: return 'Doprovází';
      case OT.Build: return 'Staví: ' + short(DEFS[o.k]);
      case OT.Repair: return 'Opravuje';
      default: return 'Rozebírá vraky';
    }
  }

  private barHouse(a: Ent[]): void {
    const { s, c } = this, e = a[0], d = e.def, p = s.p, w = s.w, n = a.length;
    const hd = this.head(d, n > 1 ? n + '× ' + d.name : d.name, d.role, () => c.centre(c.own()));
    this.dock.dataset.k = 'stavba';
    this.bar.append(hd.el);
    const alive = (): Ent[] => a.filter(q => !q.dead);
    this.live.push(() => {
      const l = alive();
      if (!l.length) return;
      let hp = 0, mx = 0;
      for (const q of l) { hp += q.hp; mx += q.hpm; }
      let f = hp / mx, t = d.role;
      if (e.dark) t = 'Bez světla nepracuje. Přidej blíž Obelisk.';
      else if (e.build < 1) { f = e.build; t = (this.R.way === 'stavi' ? 'Staví se, ' : this.R.way === 'veze' ? 'Rozkládá se, ' : 'Roste, ') + Math.floor(e.build * 100) + '\u00a0%'; }
      else if (e.fold > 0) { f = 1 - Math.min(1, e.fold / (FOLD * TPS)); t = 'Skládá se na tahač'; }
      else if (e.morph >= 0) { f = e.morph; t = 'Přestavba na ' + short(DEFS[e.morphTo]) + ', ' + Math.floor(e.morph * 100) + '\u00a0%'; }
      else if (d.sup && d.sup !== 'destnik') t = e.beam > 0 ? 'Paprsek hoří' : e.charge >= 1 ? 'Nabito' : 'Nabíjí, ' + Math.floor(e.charge * 100) + '\u00a0%';
      else if (d.sup === 'destnik') t = e.charge >= 1 ? 'Střela připravena' : 'Nabíjí, ' + Math.floor(e.charge * 100) + '\u00a0%';
      else if (d.shield) t = e.shOff > 0 ? 'Štít padl, obnovuje se' : 'Štít ' + num(e.sh) + '/' + num(e.shm);
      else if (d.power < 0 && p.eff < 0.97) t = 'Málo proudu, běží na ' + Math.round(p.eff * 100) + '\u00a0%';
      else if (d.income) { const g = w.ripe(e); t = '+' + num1(l.reduce((v, q) => v + w.yields(q), 0)) + ' kovu za sekundu' + (d.ripen && n === 1 ? (g < 1 ? ', dorostlá ze ' + Math.floor(g * 100) + '\u00a0%' : ', dorostlá') : ''); }
      else if (d.power > 0) t = '+' + num(d.power * p.m.power) + ' elektřiny';
      put(hd.sub, t);
      hd.fill.style.transform = `scaleX(${Math.min(1, f).toFixed(3)})`;
      hd.el.dataset.hp = e.build < 1 || e.morph >= 0 ? 'hot' : f > 0.6 ? 'ok' : f > 0.3 ? 'mid' : 'low';
      hd.guard(l);
    });
    const acts = h('div', 'acts');
    if (e.build < 1 || (e.morph >= 0 && d.up.includes(DEFS[e.morphTo].key))) {
      acts.append(this.act('zavrit', e.build < 1 ? 'Zrušit stavbu' : 'Zrušit přestavbu', () => { s.send([C.Cancel, ...alive().map(q => q.id)]); this.app.click(); }), this.closer());
      this.bar.append(acts);
      return;
    }
    /* Upgrades first, they are the biggest decision */
    const ups = d.up.filter(k => w.allowed(p, KEY[k]));
    if (!ups.length && d.up.length) { const at = RACES[p.race].base.findIndex(b => b.includes(d.up[0])); if (at > 0) this.strip.append(this.more('Přestavba na ' + d.up.map(k => short(KEY[k]).toLowerCase()).join(' nebo ') + ' přijde na ' + (at + 1) + '. stupni základny.')); }
    for (const k of ups) {
      const u = KEY[k], card = new Card(u, this.P, p.color, { tap: () => { const why = c.locked(u); if (why) { c.say(why); c.beep('chyba'); return; } s.send([C.Morph, u.id, ...alive().map(q => q.id)]); c.beep('stavba'); }, info: (on, q, t) => this.info(on, q, t) }, short(u), true);
      this.strip.append(card.el);
      this.cards.push({ c: card, key: '', up: () => { const cost = w.price(p, u); card.set({ cost, afford: p.metal >= cost * 0.25, lock: !w.allowed(p, u) }); } });
    }
    if (ups.length && d.builds.length) this.strip.append(h('span', 'div'));
    if (d.builds.length) {
      this.stripMake(a);
      const q = h('div', 'queue'), sig = { v: '' };
      this.live.push(() => {
        const l = alive(), m = l.reduce((x, y) => (y.q.length > x.q.length ? y : x), l[0]);
        if (!m) return;
        const g: [number, number][] = [];
        for (const id of m.q) if (g.length && g[g.length - 1][0] === id) g[g.length - 1][1]++; else g.push([id, 1]);
        const v = m.id + ':' + g.join(';');
        if (v !== sig.v) {
          sig.v = v;
          q.replaceChildren();
          for (const [i, [id, k]] of g.slice(0, this.wide ? 6 : 3).entries()) {
            const cv = h('canvas'), b = btn('qi', () => { s.send([C.Produce, id, -1, ...alive().map(z => z.id)]); this.app.click(); }, cv, k > 1 && h('b', '', String(k)), i === 0 && h('span', 'meter', h('span', 'fill')));
            b.setAttribute('aria-label', 'Odebrat z fronty: ' + DEFS[id].name);
            this.P.draw(cv, DEFS[id], p.color);
            q.append(b);
          }
          if (!g.length) q.append(h('span', 'q-none', 'Fronta je prázdná'));
        }
        const f = q.querySelector<HTMLElement>('.fill');
        if (f) f.style.transform = `scaleX(${m.prog.toFixed(3)})`;
      });
      const rep = this.act('opakovat', 'Opakovat', () => { s.send([C.Repeat, alive()[0]?.rep ? 0 : 1, ...alive().map(z => z.id)]); this.app.click(); });
      this.live.push(() => { const on = !!alive()[0]?.rep; flag(rep, 'on', on); attr(rep, 'aria-pressed', String(on)); });
      acts.append(q, rep, this.order('vlajka', 'vlajka', 'Sraz'));
    }
    if (d.sup && d.sup !== 'destnik') {
      const f = this.act('cil', 'Zamířit', () => c.startSuper(e.id), 'main');
      this.live.push(() => { const ok = e.charge >= 1 || e.beam > 0; f.disabled = !ok; });
      acts.append(f);
    }
    if (n === 1 && c.wheels && !d.hq && !d.wall) {
      const t = h('span', '', 'Přestěhovat'), b = btn('act', () => { if (e.fold > 0) { s.send([C.Cancel, e.id]); this.app.click(); } else c.startMove(e); }, icon('tahac'), t);
      this.live.push(() => put(t, e.fold > 0 ? 'Nechat stát' : 'Přestěhovat'));
      acts.append(b);
    }
    if (!d.hq) {
      const back = (): number => Math.round(alive().reduce((v, q) => v + w.price(p, q.def) * 0.5 * (q.hp / q.hpm), 0));
      const t = h('span', '', 'Prodat'), b = btn('act sell', () => {
        if (this.sellT && performance.now() - this.sellT < 2600) { s.send([C.Sell, ...alive().map(q => q.id)]); c.clear(); c.beep('klik'); } else { this.sellT = performance.now(); this.app.click(); }
      }, icon('prodat'), t);
      this.live.push(() => { const arm = this.sellT > 0 && performance.now() - this.sellT < 2600; flag(b, 'sure', arm); put(t, arm ? 'Vážně? +' + num(back()) : 'Prodat'); });
      acts.append(b);
    }
    acts.append(this.closer());
    this.bar.append(acts);
  }

  private barForeign(e: Ent): void {
    const p = this.s.w.players[e.owner], hd = this.head(e.def, e.def.name, (e.team === this.s.team ? 'Spojenec ' : 'Nepřítel ') + p.name);
    this.P.draw(hd.el.querySelector('canvas')!, e.def, p.color);
    this.live.push(() => { hd.guard([e]); hd.fill.style.transform = `scaleX(${(e.hp / e.hpm).toFixed(3)})`; hd.el.dataset.hp = e.hp / e.hpm > 0.6 ? 'ok' : e.hp / e.hpm > 0.3 ? 'mid' : 'low'; });
    const v = versus(e.def);
    this.bar.append(hd.el, h('p', 'note', v.good.length ? 'Silný proti ' + v.good.join(' a ') + '.' : e.def.desc), h('div', 'acts', this.closer()));
  }

  private barBuild(m: Mode & { k: 'stavba' }): void {
    const { c } = this, d = m.def, hd = this.head(d, d.name, ''), note = h('p', 'note'), haul = m.id ? this.s.w.byId[m.id] : undefined;
    this.dock.dataset.k = 'mise';
    const ok = this.act('ano', d.wall ? 'Hotovo' : haul ? (haul.def.b ? 'Přestěhovat' : 'Rozložit') : 'Postavit', () => { if (d.wall) c.mode = { k: 'nic' }; else if (m.set) c.confirmBuild(false); }, 'main'), more = this.act('plus', 'A další', () => { if (m.set) c.confirmBuild(true); }, 'touch');
    hd.el.classList.add('bare');
    this.live.push(() => {
      put(hd.sub, haul && (haul.def.b || haul.paid) ? (haul.def.b ? 'Stěhuje se zadarmo' : 'Zaplaceno, stačí najít místo') : num(this.s.w.price(this.s.p, d)) + ' kovu' + (d.power < 0 ? ', bere ' + num(-d.power) + ' elektřiny' : d.power > 0 ? ', dá ' + num(d.power) + ' elektřiny' : ''));
      put(note, c.whyText(m) || (d.wall ? 'Táhni po mapě a postavíš celou řadu.' : !m.set ? (d.site === 1 || d.site === 2 ? 'Klepni poblíž žíly, stavba si sedne sama.' : haul?.def.b ? 'Klepni na mapu, kam ji má tahač odvézt.' : c.wheels ? 'Klepni na mapu, kam ji má tahač přivézt.' : 'Klepni na mapu, kam má přijít.') : this.touch ? 'Posuň ji prstem, nebo potvrď.' : 'Klikni na místo. Se Shiftem jich postavíš víc.'));
      flag(note, 'bad', !!c.whyText(m));
      if (!d.wall) ok.disabled = !m.set || !!m.why;
      more.disabled = ok.disabled;
    });
    const no = this.act('zavrit', 'Zrušit', () => c.cancel());
    this.bar.append(hd.el, note, h('div', 'acts', d.wall ? null : no, !d.wall && !haul && more, ok));
  }

  private barAim(m: Mode): void {
    const { c, s } = this;
    this.dock.dataset.k = 'mise';
    if (m.k === 'paprsek') {
      const f = h('span', 'fill');
      this.live.push(() => { const e = s.w.byId[m.id]; f.style.transform = `scaleX(${e && e.beam > 0 ? (e.beam / SUN_T).toFixed(3) : 1})`; });
      this.bar.append(h('div', 'head bare', h('div', 'h-txt', h('b', 'h-t', 'Slunovrat hoří'), h('span', 'h-s', this.touch ? 'Veď paprsek prstem.' : 'Veď paprsek kurzorem.'), h('span', 'meter big', f))));
      return;
    }
    if (m.k === 'um') {
      const k = this.power(m.slot);
      this.bar.append(h('div', 'head bare', h('div', 'h-txt', h('b', 'h-t', k.name), h('span', 'h-s', this.touch ? 'Klepni, kam to má dopadnout.' : 'Klikni, kam to má dopadnout.'))), h('p', 'note', k.desc), h('div', 'acts', this.act('zavrit', 'Zrušit', () => c.cancel())));
      return;
    }
    const name = s.w.byId[(m as { id: number }).id]?.def.name ?? '', desc = s.w.byId[(m as { id: number }).id]?.def.desc ?? '';
    const go = this.act('cil', 'Odpálit', () => { if ((m as { set: boolean }).set) c.fire(); }, 'main danger');
    this.live.push(() => { go.disabled = !(m as { set: boolean }).set; });
    this.bar.append(h('div', 'head bare', h('div', 'h-txt', h('b', 'h-t', name), h('span', 'h-s', (m as { set: boolean }).set ? desc : 'Klepni na cíl.'))), h('p', 'note', desc), h('div', 'acts', this.act('zavrit', 'Zrušit', () => c.cancel()), go));
  }

  /* ───────────── Details of a card ───────────── */

  private info(on: boolean, k: Card, touch: boolean, make?: (n: number) => void): void {
    clearTimeout(this.tipT);
    if (!on) { if (this.tipFor === k && !this.tipTouch) this.closeTip(); return; }
    const show = (): void => {
      const d = k.d, p = this.s.p, v = versus(d), row = (a: string, b: string): HTMLElement => h('div', 'tr', h('span', '', a), h('b', '', b)), why = this.c.locked(d);
      this.tip.replaceChildren(h('div', 't-h', h('b', '', d.name), h('span', '', d.role)), h('p', '', d.desc));
      if (why) this.tip.append(h('p', 't-why', icon('zamek'), h('span', '', why)));
      const g = h('div', 't-g', row('Cena', num(this.s.w.price(p, d)) + ' kovu'), row('Výroba', num1(d.time / (d.b ? p.m.build : p.m.prod)) + ' s'), row('Výdrž', num(d.hp) + ', ' + ARMOR[d.arm]));
      if (reach(d)) g.append(row('Dostřel', num1(reach(d))));
      if (d.pop > 1) g.append(row('Zabere v armádě', String(d.pop)));
      for (const [a, b] of extras(d)) g.append(row(a, b));
      if (d.power) g.append(row('Elektřina', (d.power > 0 ? '+' : '−') + num(Math.abs(d.power))));
      if (d.income) g.append(row('Příjem', '+' + num1(d.income) + ' kovu/s'));
      if (!d.b) g.append(row('Pohyb', moves(d)));
      { const t = p.best?.[d.id] ?? 0; if (t) g.append(row('Výcvik ' + DEGREE[t], '+' + Math.round(TRAINED * t * 100) + ' % síla i výdrž')); }
      this.tip.append(g);
      if (v.good.length) this.tip.append(h('p', 't-ok', 'Silný proti ' + v.good.join(', ') + '.'));
      if (v.bad.length) this.tip.append(h('p', 't-no', 'Slabý proti ' + v.bad.join(', ') + '.'));
      if (touch) { const b = h('div', 't-b'); if (make) b.append(btn('act', () => make(-1), icon('minus'), h('span', '', 'Ubrat')), btn('act', () => make(5), icon('plus'), h('span', '', 'Přidat 5'))); b.append(btn('act', () => this.closeTip(), icon('zavrit'), h('span', '', 'Zavřít'))); this.tip.append(b); }
      this.tip.hidden = false;
      this.tipFor = k;
      this.tipTouch = touch;
      // Sit above the dock, centred on the card, inside the screen.
      const r = k.el.getBoundingClientRect(), o = this.root.getBoundingClientRect(), dk = this.dock.getBoundingClientRect(), W = this.tip.offsetWidth;
      this.tip.style.left = Math.round(Math.max(8, Math.min(o.width - W - 8, r.left - o.left + r.width / 2 - W / 2))) + 'px';
      this.tip.style.bottom = Math.round(o.bottom - dk.top + 8) + 'px';
    };
    if (touch) show();
    else this.tipT = window.setTimeout(show, this.tip.hidden ? 260 : 0);
  }
  closeTip(): void { clearTimeout(this.tipT); this.tip.hidden = true; this.tipFor = null; this.tipTouch = false; }
  /** Touching the battlefield closes what is only informative. */
  touched(): void { if (this.tipTouch) this.closeTip(); }

  static add = add;
}
