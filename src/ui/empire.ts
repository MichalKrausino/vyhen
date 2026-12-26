// What a conquest has brought, on plates: points of the four ways, profit of a battle, great rewards, and everything he owns together.
import { Camp, Spoils, ahead, count, points, sums, waits } from '../camp/camp.js';
import { BOON, DEGREE, GAINS, Gain, HEAD, MILE, RANK, RANKS, RANK_NAMES, STEPS, TRAIN, WAYS, Way, pair, rankOf, trained } from '../camp/ways.js';
import { css } from '../render/looks.js';
import { Def, KEY } from '../sim/defs.js';
import { TRAINED } from '../sim/gift.js';
import { HEROES } from '../sim/heroes.js';
import { IconName, btn, cap, h, icon, num } from './dom.js';
import type { Portraits } from './portraits.js';

export const tone = (e: HTMLElement, w: Way): HTMLElement => { e.style.setProperty('--smer', css(w.hex)); return e; };
export const sign = (way: number, cls = ''): HTMLElement => tone(h('span', 'sg ' + cls, icon(WAYS[way].ic as IconName)), WAYS[way]);
/** Bar that runs from one share to another once it is on the screen. */
function bar(a: number, b: number, cls = ''): HTMLElement {
  const f = h('span', 'fill'), g = h('span', 'fill nove'), m = h('span', 'meter ' + cls, g, f), at = (v: number): string => `scaleX(${Math.max(0, Math.min(1, v)).toFixed(3)})`;
  f.style.transform = at(a); g.style.transform = at(a);
  setTimeout(() => { g.style.transform = at(b); }, 260);
  return m;
}
const face = (P: Portraits, d: Def, color: number, cls = 'pt'): HTMLElement => { const cv = h('canvas'); P.draw(cv, d, color); return h('span', cls, cv); };

/** Points of the four ways, small enough to lie above the list of territories. */
export function wayStrip(c: Camp, open: () => void): HTMLElement {
  const p = points(c);
  const b = btn('ws', open, ...WAYS.map(w => { const a = ahead(c, w.id), v = a ? (p[w.id] - a.from) / (a.to - a.from) : 1, f = h('span', 'fill'); f.style.transform = `scaleX(${Math.max(0, Math.min(1, v)).toFixed(3)})`; return tone(h('span', 'w1', icon(w.ic as IconName), h('b', '', String(p[w.id])), h('i', '', a ? 'z ' + a.to : 'vše'), h('span', 'meter', f)), w); }));
  b.setAttribute('aria-label', 'Moje říše: ' + WAYS.map(w => w.name + ' ' + p[w.id]).join(', '));
  return b;
}

/** What a territory would add. */
export function gainRow(c: Camp, gain: Gain, n: number, mine: boolean): HTMLElement {
  const g = GAINS[gain], w = WAYS[g.way], p = points(c)[g.way], a = ahead(c, g.way), miss = a ? a.to - p : 0;
  return tone(h('p', 'pl-gain smer', icon(w.ic as IconName), h('span', '', h('b', '', w.name + (mine ? '' : ' +' + n) + '. '), cap(g.one(n)) + '.', !mine && a && miss > 0 ? h('i', '', miss <= n ? ' Dosáhneš na velkou odměnu.' : '') : '')), w);
}

/* ───────────── Profit of a battle ───────────── */

export function spoilsBox(c: Camp, q: Spoils, P: Portraits, title: string, go: () => void): HTMLElement {
  const rows: HTMLElement[] = [], hero = KEY[HEROES[c.race].key], line = (pic: HTMLElement, a: string, b: string, m: HTMLElement | null, up = false): void => { rows.push(h('div', 'zr' + (up ? ' up' : ''), pic, h('span', 'zt', h('b', '', a), h('span', '', b), m))); };
  // On a conquered planet there is nothing left to reach.
  if (!c.done) WAYS.forEach(w => {
    const a = q.before[w.id], b = q.after[w.id];
    if (b <= a) return;
    const s = STEPS.findIndex(v => a < v), to = s < 0 ? b : STEPS[s], from = s > 0 ? STEPS[s - 1] : 0, hit = s >= 0 && b >= to;
    line(sign(w.id, 'big'), w.name + ' +' + (b - a), s < 0 ? 'Máš z ní už všechno' : hit ? 'Čeká tě velká odměna' : 'Do velké odměny ' + (to - b === 1 ? 'chybí bod' : 'chybí ' + (to - b) + (to - b < 5 ? ' body' : ' bodů')), s < 0 ? null : tone(bar((a - from) / (to - from), (b - from) / (to - from)), w), hit);
  });
  { const [a, b] = q.hero, ra = rankOf(a), rb = rankOf(b), lo = rb > 1 ? RANKS[rb - 2] : 0, hi = RANKS[rb - 1] ?? b;
    line(face(P, hero, c.color), hero.name + ': ' + RANK_NAMES[rb - 1].toLowerCase(), rb > ra ? 'Nová hodnost! Je silnější o další ' + Math.round(RANK * 100) + ' %' + (HEAD.includes(rb) ? ' a začíná o úroveň výš' : '') : '+' + num(b - a) + ' zkušeností, hodnost ' + rb + ' z ' + RANK_NAMES.length, bar(rb > ra ? 0 : (a - lo) / Math.max(1, hi - lo), (b - lo) / Math.max(1, hi - lo)), rb > ra); }
  for (const [k, a, b] of q.kinds) {
    const d = KEY[k];
    if (!d) continue;
    const ta = trained(a), tb = trained(b), lo = tb ? TRAIN[tb - 1] : 0, hi = TRAIN[tb] ?? b;
    line(face(P, d, c.color), d.name + (tb ? ' ' + DEGREE[tb] : ''), tb > ta ? 'Výcvik ' + DEGREE[tb] + '. ' + 'Zraní i vydrží o ' + Math.round(TRAINED * tb * 100) + ' % víc' : tb >= TRAIN.length ? 'Lepší posádku už nenajdeš' : 'Zničeno za ' + num(b - a) + ' kovu, učí se dál', bar(tb > ta ? 0 : (a - lo) / Math.max(1, hi - lo), (b - lo) / Math.max(1, hi - lo)), tb > ta);
  }
  if (q.loot && KEY[q.loot]) line(face(P, KEY[q.loot], c.color), 'Kořist: ' + KEY[q.loot].name, 'Ve třetí minutě každé bitvy ti přistane z oběžné dráhy', null, true);
  const b = btn('go', go, h('span', '', 'Dál'));
  b.dataset.first = '1';
  return h('div', 'box b-zisk', h('h2', '', title), h('div', 'zisk', ...rows), h('div', 'row', b));
}

/* ───────────── A great reward ───────────── */

export function mileBox(c: Camp, take: (id: string) => void): HTMLElement | null {
  const q = waits(c);
  if (!q) return null;
  const w = WAYS[q.way];
  return h('div', 'box b-pick b-mil', h('div', 'mh', sign(q.way, 'big'), h('h2', '', w.name + ': ' + ['první', 'druhá', 'třetí', 'vrcholná'][q.step] + ' velká odměna')), h('p', 'sub', 'Vyber si jednu. Druhou už v tomhle dobývání nezískáš.'),
    h('div', 'picks two', ...pair(q.way, q.step).map(m => tone(btn('pick power', () => take(m.id), h('span', 'p-ic', icon(m.ic as IconName)), h('b', '', m.name), h('span', 'p-d', m.desc), h('span', 'p-k', m.aid ? 'Nové tlačítko do bitvy' : 'Platí v každé bitvě')), w))));
}

/* ───────────── Everything together ───────────── */

export function empireBox(c: Camp, P: Portraits, close: () => void): HTMLElement {
  const p = points(c), s = sums(c), hero = KEY[HEROES[c.race].key], rank = rankOf(c.hero), hi = RANKS[rank - 1];
  const cols = h('div', 'ri', ...WAYS.map(w => {
    const a = ahead(c, w.id), from = (Object.keys(GAINS) as Gain[]).filter(g => GAINS[g].way === w.id && s[g]).map(g => GAINS[g].one(s[g])), up = [...new Set(c.boons)].filter(b => BOON[b].way === w.id).map(b => BOON[b].name + (count(c, b) > 1 ? ' ×' + count(c, b) : ''));
    const steps = STEPS.map((need, i) => {
      const got = c.miles.map(m => MILE[m]).find(m => m.way === w.id && m.step === i), next = a?.step === i, [x, y] = pair(w.id, i);
      return h('div', 'rm' + (got ? ' mam' : next ? ' dal' : ''), h('span', 'rn', got ? icon(got.ic as IconName) : String(need)), h('span', 'rt', h('b', '', got ? got.name : x.name + ' / ' + y.name), got ? h('span', '', got.desc) : next ? h('span', '', x.desc + ' Nebo: ' + y.desc) : null));
    });
    return tone(h('section', 'rw' + (p[w.id] === Math.max(...p) ? ' hlavni' : ''), h('header', '', sign(w.id, 'big'), h('span', '', h('b', '', w.name), h('span', '', w.motto)), h('strong', '', String(p[w.id]))), a ? bar((p[w.id] - a.from) / (a.to - a.from), (p[w.id] - a.from) / (a.to - a.from)) : h('span', 'meter plny', h('span', 'fill')), h('div', 'rs', ...steps), from.length || up.length ? h('p', 'rf', cap([...from, ...up].join(', '))) : null), w);
  }));
  const kinds = Object.entries(c.kinds).filter(([k]) => KEY[k]).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const team = h('div', 'rk', ...kinds.map(([k, v]) => { const t = trained(v), lo = t ? TRAIN[t - 1] : 0, to = TRAIN[t], f = to ? (v - lo) / (to - lo) : 1; return h('div', 'rkk', face(P, KEY[k], c.color), h('b', '', KEY[k].name), h('span', 'pips', ...TRAIN.map((_, i) => h('i', i < t ? 'on' : ''))), bar(f, f), h('span', '', t ? '+' + Math.round(TRAINED * t * 100) + ' % síla i výdrž' : 'Zatím bez výcviku')); }));
  const lo = rank > 1 ? RANKS[rank - 2] : 0, hf = hi ? (c.hero - lo) / (hi - lo) : 1, head = HEAD.filter(q => rank >= q).length;
  const chief = h('div', 'zr', face(P, hero, c.color), h('span', 'zt', h('b', '', hero.name + ', ' + RANK_NAMES[rank - 1].toLowerCase()), h('span', '', (rank > 1 ? 'Silnější o ' + Math.round(RANK * (rank - 1) * 100) + ' %' : 'Zkušenosti si nese z bitvy do bitvy') + (head ? ', začíná o ' + (head > 1 ? head + ' úrovně' : 'úroveň') + ' výš' : '') + '. Hodnost ' + rank + ' z ' + RANK_NAMES.length + (hi ? ', do další ' + num(hi - c.hero) : '')), bar(hf, hf)));
  const loot = c.loot.filter(k => KEY[k]).map(k => h('div', 'zr', face(P, KEY[k], c.color), h('span', 'zt', h('b', '', KEY[k].name), h('span', '', 'Ve třetí minutě ti přistane z oběžné dráhy'))));
  const box = h('div', 'box b-rise', h('div', 'rh', h('h2', '', 'Moje říše'), btn('back', close, icon('zavrit'), h('span', '', 'Zavřít'))), h('div', 'rb', h('p', 'txt', 'Území i vylepšení dávají body čtyřem směrům. U každé velké odměny si vybereš jednu ze dvou.'), cols, h('h3', '', 'Velitel'), chief, loot.length ? h('h3', '', 'Kořist z hlavních měst') : null, loot.length ? h('div', 'rl', ...loot) : null, h('h3', '', 'Vycvičené posádky'), kinds.length ? team : h('p', 'txt', 'Stroje a věže se učí tím, že bojují. Čím víc toho zničí, tím víc zraní a vydrží v dalších bitvách.')));
  return box;
}
