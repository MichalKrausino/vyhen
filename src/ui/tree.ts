// Development on the screen: cards of the steps, the choice of a direction and the whole tree.
import type { Session } from '../play/session.js';
import { Def, KEY } from '../sim/defs.js';
import { PATHS, PERKS, Path, Perk, RACES, ROW_NAMES, SECOND, devRate, nextRow, stepCost, twin } from '../sim/tree.js';
import type { Player } from '../sim/world.js';
import { IconName, Kid, attr, btn, clock, cz, flag, h, icon, num, put } from './dom.js';
import type { Portraits } from './portraits.js';
import { overlay } from './over.js';
import { reach, versus } from './texts.js';

export const PATH_IC: Readonly<Record<string, IconName>> = { ocel: 'tank', prumysl: 'dilna', nebe: 'letadlo', palba: 'cil', pevnost: 'vez', more: 'lod', krunyr: 'brouk', hejno: 'hejno', kridla: 'kridla', jed: 'kapka', podzemi: 'nora', zare: 'paprsek', ozvena: 'stepy', skok: 'skok', nebesa: 'hvezdy', bazalt: 'kameny', hrbitov: 'lebka', koroze: 'rez', kocovnici: 'kolo', prizraky: 'duch', srotiste: 'magnet' };
const PERK_IC: Readonly<Record<string, IconName>> = {
  pancir: 'drzet', tvrdokov: 'raketa', nabijece: 'rychle', motor: 'postupuj', veterani: 'hvezda', dalka2: 'cil', zamerovac: 'oko', zelezobeton: 'zdivo', linky: 'dilna', vrtani: 'kov', sber: 'rozebrat',
  letskola: 'hvezda', forsaz: 'zar', lodocel: 'drzet',
  chitin: 'drzet', kusadla: 'kusadla', leptadlo: 'kapka', feromony: 'postupuj', hojivost: 'srdce', zravost: 'kusadla', zlatyvosk: 'plastev', koreny: 'kov', plodnost: 'vejce', instinkt: 'hvezda', krovky: 'brouk', povetru: 'kridla', ostny: 'cil', nory: 'nora',
  cistota: 'paprsek', hrany: 'krystal', ohnisko: 'cil', proudeni: 'opakovat', silnestity: 'drzet', tristeni: 'stepy', zrani: 'kov', rezonance: 'dilna', krok: 'postupuj', druhyskok: 'skok', pamet: 'hvezda', jiskreni: 'hvezdy', slunecnivitr: 'rychle', silnepole: 'krystal', tvrdykamen: 'kameny',
  zaplaty: 'zdivo', hreby: 'hreb', hladovarez: 'rez', bdeni: 'cas', silamrtvych: 'lebka', nafta: 'postupuj', vykup: 'magnet', valce: 'kov', smeny: 'dilna', baleni: 'tahac', pametnici: 'hvezda', mlha: 'duch', pruvan: 'kridla', dlouhehlavne: 'cil',
};

/** Whose picture stands for a perk: the machine it opens, or its strongest building. */
export function face(q: Perk): Def | null {
  if (!q.open.length || PERK_IC[q.key]) return null;
  const a = q.open.map(k => KEY[k]), m = a.find(d => !d.b);
  return m ?? a.reduce((x, y) => (y.cost > x.cost ? y : x));
}
/** One line under the name. */
export const line = (q: Perk): string => (q.open.length === 1 && q.open[0] === q.key ? KEY[q.key].role : q.desc);

/** What has become of an alternative: owned, in work, can be started, comes later, lost. */
export type Fate = 'mam' | 'jede' | 'ted' | 'pak' | 'ne';
export function fate(p: Player, t: number, row: number, alt: number): Fate {
  const got = t ? p.got2 : p.got;
  if (row <= got.length) return got[row - 1] === alt || twin(p, t, row) ? 'mam' : 'ne';
  if (row > got.length + 1 || (t ? p.side : p.main) < 0) return 'pak';
  return p.devW < 0 ? 'ted' : p.devW === t && p.devA === alt ? 'jede' : 'pak';
}

/** Picture of a perk: a real machine, or an icon on hot steel. */
export function pic(q: Perk, P: Portraits, color: number): HTMLElement {
  const d = face(q), e = h('span', 'pk-p' + (d ? '' : ' ikona'));
  if (d) { const cv = h('canvas'); P.draw(cv, d, color); e.append(cv); } else e.append(icon(PATH_IC[q.key] ?? PERK_IC[q.key] ?? 'hvezda'));
  return e;
}

export interface PkCard { el: HTMLButtonElement; up: () => void }
/** A card for one alternative of one step. */
export function pk(s: Session, P: Portraits, t: number, row: number, alt: number, tap: () => void): PkCard {
  const q = PERKS[(t ? s.p.tree2 : s.p.tree)[row - 1][alt]], c = stepCost(s.p, t, row), cost = h('b'), time = h('span'), fill = h('span', 'fill'), foot = h('span', 'pk-c', icon('kov'), cost, icon('cas'), time);
  const el = btn('pk', tap, pic(q, P, s.p.color), h('span', 'pk-t', h('b', '', q.name), h('span', 'pk-d', line(q))), foot, h('span', 'meter', fill));
  el.dataset.q = q.key;
  el.dataset.a = t + '.' + row + '.' + alt;
  const up = (): void => {
    const { p, w } = s, f = fate(p, t, row, alt), left = (c.time * (1 - (f === 'jede' ? p.devP : 0))) / devRate(w, p);
    if (el.dataset.f !== f) el.dataset.f = f;
    flag(el, 'poor', f === 'ted' && p.metal < c.cost * 0.2);
    put(cost, num(c.cost));
    put(time, clock(left));
    if (f === 'jede') fill.style.transform = `scaleX(${Math.min(1, p.devP).toFixed(3)})`;
    attr(el, 'aria-label', q.name + ({ mam: ', vyvinuto', jede: ', právě se vyvíjí', ted: ', můžeš vyvinout za ' + num(c.cost) + ' kovu', pak: ', přijde na řadu později', ne: ', zamčeno' } as const)[f]);
  };
  up();
  return { el, up };
}

/** Everything about the state of development that decides which buttons exist. */
export const devKey = (p: Player): string => [p.draw.join(), p.pre.flat(2).join(), p.main, p.side, p.got.length, p.got2.length, p.devW, p.devA, p.rolls].join('/');

/** Is there something to decide or to start right now? */
export const waits = (p: Player): boolean => p.draw.length > 0 || (p.devW < 0 && (nextRow(p, 0) > 0 || nextRow(p, 1) > 0));

/* ───────────── Choice of a direction ───────────── */

/** Pairs of alternatives as small pictures, one column for each step. */
function pairs(rows: readonly (readonly number[])[], P: Portraits, color: number): HTMLElement {
  return h('span', 'dr-s', ...rows.map((r, i) => h('span', 'dr-c', h('span', 'dr-n', ROW_NAMES[i + 1]), ...r.map(id => { const e = pic(PERKS[id], P, color); e.title = PERKS[id].name; return h('span', 'dr-i', e, h('span', 'dr-x', PERKS[id].name)); }))));
}
export interface PathAsk { take: (id: number) => void; redraw: (() => void) | null; later: () => void }
export function pathPick(s: Session, P: Portraits, f: PathAsk): HTMLElement {
  const box = h('div', 'dirs'), foot = h('div', 'row dr-f'), side = s.p.main >= 0;
  const fill = (): void => {
    const p = s.p;
    box.replaceChildren(...p.draw.map((id, i) => {
      const a = PATHS[id];
      return btn('dir', () => f.take(id), h('span', 'dr-h', pic(a.root, P, p.color), h('span', 'dr-t', h('b', '', a.name), h('span', '', a.motto))),
        h('span', 'dr-g plus', icon('plus'), h('span', '', a.plus)), h('span', 'dr-g minus', icon('minus'), h('span', '', a.minus)),
        pairs(p.pre[i], P, p.color));
    }));
    foot.replaceChildren(...[p.rolls > 0 && f.redraw ? btn('plain', f.redraw, icon('kostka'), h('span', '', 'Vylosovat znovu')) : null, btn('link', f.later, 'Rozhodnout později')].filter((q): q is HTMLButtonElement => !!q));
  };
  fill();
  const o = overlay('b-dir', side ? 'Přiber si druhý směr' : 'Zvol hlavní směr', h('p', 'sub', side ? 'Dostaneš jeho základ a první dva stupně. Hlavní směr ti zůstane celý.' : 'Rozhodne, co budeš v téhle bitvě vyrábět. Z každé dvojice si pak vyvineš jen jedno.'), box, foot);
  // A partner's or our own new draw arrives a moment later.
  let sig = devKey(s.p);
  const t = setInterval(() => { if (!o.isConnected) { clearInterval(t); return; } const k = devKey(s.p); if (k === sig) return; sig = k; if (s.p.draw.length) fill(); else f.later(); }, 120);
  return o;
}

/* ───────────── The whole tree ───────────── */

export interface TreeAsk { start: (t: number, alt: number) => void; stop: () => void; path: () => void; close: () => void }
export function treePanel(s: Session, P: Portraits, f: TreeAsk, foes: readonly { name: string; path: Path }[]): HTMLElement {
  const body = h('div', 'tree'), about = h('div', 'tr-a'), level = h('span', 'tr-l');
  let cards: PkCard[] = [], cur: [number, number, number] | null = null, tick: () => void = () => {};
  const x = btn('g-x', f.close, icon('zavrit'));
  x.setAttribute('aria-label', 'Zavřít strom vývoje');

  const root = (a: Path): HTMLElement => h('div', 'tr-r', pic(a.root, P, s.p.color), h('div', 'pk-t', h('b', '', a.name), h('span', 'pk-d', a.root.desc)));
  const trunk = (t: number): HTMLElement => {
    const p = s.p, a = PATHS[t ? p.side : p.main], rows = t ? p.tree2 : p.tree, e = h('section', 'tr-t' + (t ? ' druhy' : ''), root(a)), got = t ? p.got2 : p.got;
    rows.forEach((r, i) => {
      const pair = h('div', 'tr-p');
      r.forEach((_, j) => {
        const c = pk(s, P, t, i + 1, j, () => { cur = [t, i + 1, j]; show(); });
        cards.push(c);
        if (j) pair.append(h('span', 'tr-n', 'nebo'));
        pair.append(c.el);
      });
      const st = h('div', 'tr-s', h('span', 'tr-h', h('i', '', String(i + 1)), ROW_NAMES[i + 1]), pair);
      st.dataset.s = i < got.length ? 'mam' : i === got.length ? 'ted' : 'pak';
      e.append(st);
    });
    return e;
  };
  /** Text about the marked card and the button that fits it. */
  const show = (): void => {
    const { p } = s;
    for (const c of cards) flag(c.el, 'cur', !!cur && c.el.dataset.a === cur.join('.'));
    if (!cur) { about.replaceChildren(h('p', 'tr-e', p.main < 0 ? '' : p.devW >= 0 ? 'Klepni na kartu a uvidíš, co umí.' : 'Vyber jednu z dvojice. Druhá se do konce bitvy zamkne.')); tick = () => {}; return; }
    const [t, row, alt] = cur, q = PERKS[(t ? p.tree2 : p.tree)[row - 1][alt]], d = q.open.length === 1 && q.open[0] === q.key ? KEY[q.key] : null, c = stepCost(p, t, row), F = fate(p, t, row, alt);
    const facts: string[] = [];
    if (d) {
      const v = versus(d);
      if (v.good.length && !d.giant) facts.push('Silný proti ' + v.good.join(' a ') + '.');
      facts.push('Výdrž ' + num(d.hp) + (reach(d) ? ', dostřel ' + String(reach(d)).replace('.', ',') : '') + '. ' + (d.b ? 'Stavba' : 'Kus') + ' stojí ' + num(s.w.price(p, d)) + ' kovu.');
    }
    const other = PERKS[(t ? p.tree2 : p.tree)[row - 1][1 - alt]].name, note = h('p', 'tr-e');
    const act = F === 'ted' ? btn('go', () => f.start(t, alt), h('span', '', 'Vyvinout')) : F === 'jede' ? btn('plain bad', f.stop, 'Zrušit, kov se vrátí') : null;
    if (act && F === 'ted') act.dataset.first = '1';
    about.replaceChildren(h('div', 'tr-x', h('b', '', q.name), h('p', 'txt', q.desc + (facts.length ? ' ' + facts.join(' ') : ''))), h('div', 'tr-b', note, act));
    tick = () => put(note, cz(F === 'ted' ? num(c.cost) + ' kovu, ' + clock(c.time / devRate(s.w, p)) : F === 'jede' ? 'Hotovo za ' + clock((c.time * (1 - p.devP)) / devRate(s.w, p)) : F === 'mam' ? 'Vyvinuto' : F === 'ne' ? 'Zamčeno, vybral sis ' + other : p.devW >= 0 && row === (t ? p.got2 : p.got).length + 1 ? 'Nejdřív dokonči rozdělanou práci' : (t ? p.side : p.main) < 0 ? '' : 'Nejdřív vyviň ' + (row - 1) + '. stupeň'));
    tick();
  };
  const fill = (): void => {
    const p = s.p;
    cards = [];
    if (cur && ((cur[0] ? p.side : p.main) < 0)) cur = null;
    body.replaceChildren();
    if (p.main >= 0) body.append(trunk(0));
    const ask = (title: string, text: string, go: boolean): HTMLElement => h('section', 'tr-t druhy prazdny', h('div', 'tr-w', h('b', '', title), h('p', '', text), go && btn('go', f.path, h('span', '', 'Zvolit směr'))));
    if (p.main < 0) body.append(ask('Hlavní směr', p.draw.length ? 'Padly ti tři možnosti. Vyber si jednu, podle ní se bude vyvíjet celá základna.' : 'Vybereš si ho, jakmile bude stát první ' + KEY[RACES[p.race].factory].name + '.', p.draw.length > 0));
    else if (p.side >= 0) body.append(trunk(1));
    else body.append(ask('Druhý směr', p.draw.length ? 'Můžeš si přibrat další směr a kombinovat.' : 'Otevře se po ' + SECOND + '. stupni hlavního směru.', p.draw.length > 0));
    put(level, 'Stupeň základny ' + p.stage + ' z 5');
    show();
  };
  fill();
  const top = h('div', 'tr-top', h('h2', '', 'Strom vývoje'), level, x);
  const o = overlay('b-tree', '', top, body, about, foes.length > 0 && h('p', 'sub tr-f', ...foes.flatMap((q, i): Kid[] => [i ? ', ' : '', q.name + ' jde směrem ' + q.path.name]), '.'));
  o.querySelector('.box > h2')?.remove();
  o.querySelector('.box')!.setAttribute('aria-label', 'Strom vývoje');
  let sig = devKey(s.p);
  const t = setInterval(() => {
    if (!o.isConnected) { clearInterval(t); return; }
    const k = devKey(s.p);
    if (k !== sig) { sig = k; fill(); } else { for (const c of cards) c.up(); tick(); }
  }, 120);
  return o;
}

/* ───────────── What opens between battles ───────────── */

/** Directions of a race in the order in which they open. */
export const order = (race: number): Path[] => { const a = PATHS.filter(q => q.race === race), s = RACES[race].start; return [...a.filter(q => s.includes(q.key)), ...a.filter(q => !s.includes(q.key))]; };
/** The ones this player has: those from the start and whatever his battles opened. */
export const mine = (race: number, dirs: readonly string[]): Path[] => PATHS.filter(q => q.race === race && (RACES[race].start.includes(q.key) || dirs.includes(q.key)));
/** The next one to open, or null when he has them all. */
export const next = (race: number, dirs: readonly string[]): Path | null => { const m = mine(race, dirs); return order(race).find(q => !m.includes(q)) ?? null; };

/** Everything about a direction for the arsenal. */
export function pathInfo(a: Path, open: boolean): HTMLElement[] {
  const rows = h('div', 'pi-r', h('b', '', ROW_NAMES[0]), h('span', '', a.root.desc), ...a.rows.flatMap((r, i) => [h('b', '', ROW_NAMES[i + 1]), h('span', '', r.map(k => PERKS[k].name).join(', '))]));
  return [h('div', 'pi', h('h3', '', a.name), h('p', 'role', a.motto),
    ...(open ? [] : [h('p', 't-why', icon('zamek'), h('span', '', 'Otevře se po některé z dalších dohraných bitev. Ve dvou ho máš hned.'))]),
    h('p', 'dr-g plus', icon('plus'), h('span', '', a.plus)), h('p', 'dr-g minus', icon('minus'), h('span', '', a.minus)), rows,
    h('p', 'dim', 'V bitvě padnou z každého stupně jen dvě možnosti a vyvineš jednu z nich.'))];
}
