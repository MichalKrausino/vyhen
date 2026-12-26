// A button with a picture of a machine or building: price, queue count, progress, lock.
import type { Def } from '../sim/defs.js';
import { attr, flag, h, icon, num, put } from './dom.js';
import type { Portraits } from './portraits.js';
import { short } from './texts.js';

export interface CardState { cost: number; afford: boolean; n?: number; prog?: number; lock?: boolean; on?: boolean }

export class Card {
  readonly el: HTMLButtonElement;
  readonly cv = h('canvas');
  private cost = h('span', 'c-cost');
  private costT = h('b');
  private cnt = h('span', 'c-n');
  private fill = h('span', 'c-fill');
  hot: HTMLElement;
  private timer = 0;
  private held = false;

  constructor(readonly d: Def, P: Portraits, color: number, f: { tap: (e: MouseEvent) => void; info: (on: boolean, c: Card, touch: boolean) => void; less?: () => void }, label = short(d), upgrade = false) {
    this.cost.append(icon('kov'), this.costT);
    this.hot = h('kbd', 'c-key');
    const lock = h('span', 'c-lock', icon('zamek'));
    this.el = h('button', 'card' + (upgrade ? ' up' : ''), h('span', 'c-pic', this.cv, this.fill, lock, this.cnt, this.hot, d.litter > 1 && h('span', 'c-x', '×' + d.litter), !d.b && d.tier > 1 && d.tier < 4 && h('span', 'c-tier', ...Array.from({ length: d.tier - 1 }, () => h('i'))), upgrade && h('span', 'c-up', icon('nahoru'))), h('span', 'c-name', label), this.cost);
    P.draw(this.cv, d, color);
    const e = this.el;
    e.dataset.k = d.key;
    e.addEventListener('click', ev => { if (this.held) { this.held = false; return; } f.tap(ev); });
    e.addEventListener('contextmenu', ev => { ev.preventDefault(); if ((ev as PointerEvent).pointerType !== 'touch') f.less?.(); });
    e.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') f.info(true, this, false); });
    e.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') f.info(false, this, false); clearTimeout(this.timer); });
    e.addEventListener('focus', () => { if (e.matches(':focus-visible')) f.info(true, this, false); });
    e.addEventListener('blur', () => f.info(false, this, false));
    e.addEventListener('pointerdown', ev => { this.held = false; if (ev.pointerType !== 'mouse') this.timer = window.setTimeout(() => { this.held = true; f.info(true, this, true); }, 380); });
    for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => clearTimeout(this.timer));
  }
  /** How well its crews are trained, from the conquest of the planet. */
  train(n: number): this { if (n) this.cv.parentElement!.append(h('span', 'c-tr', ...Array.from({ length: n }, () => h('i')))); return this; }
  set(s: CardState): void {
    put(this.costT, num(s.cost));
    flag(this.el, 'poor', !s.afford);
    flag(this.el, 'locked', !!s.lock);
    flag(this.el, 'on', !!s.on);
    put(this.cnt, s.n ? String(s.n) : '');
    const p = s.prog ?? -1;
    flag(this.fill, 'live', p >= 0);
    if (p >= 0) this.fill.style.setProperty('--p', p.toFixed(3));
    attr(this.el, 'aria-disabled', s.lock ? 'true' : null);
  }
}
