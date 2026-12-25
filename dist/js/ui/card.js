import { attr, flag, h, icon, num, put } from './dom.js';
import { short } from './texts.js';
export class Card {
    d;
    el;
    cv = h('canvas');
    cost = h('span', 'c-cost');
    costT = h('b');
    cnt = h('span', 'c-n');
    fill = h('span', 'c-fill');
    hot;
    timer = 0;
    held = false;
    constructor(d, P, color, f, label = short(d), upgrade = false) {
        this.d = d;
        this.cost.append(icon('kov'), this.costT);
        this.hot = h('kbd', 'c-key');
        const lock = h('span', 'c-lock', icon('zamek'));
        this.el = h('button', 'card' + (upgrade ? ' up' : ''), h('span', 'c-pic', this.cv, this.fill, lock, this.cnt, this.hot, upgrade && h('span', 'c-up', icon('nahoru'))), h('span', 'c-name', label), this.cost);
        P.draw(this.cv, d, color);
        const e = this.el;
        e.dataset.k = d.key;
        e.addEventListener('click', ev => { if (this.held) {
            this.held = false;
            return;
        } f.tap(ev); });
        e.addEventListener('contextmenu', ev => { ev.preventDefault(); if (ev.pointerType !== 'touch')
            f.less?.(); });
        e.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse')
            f.info(true, this, false); });
        e.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse')
            f.info(false, this, false); clearTimeout(this.timer); });
        e.addEventListener('focus', () => { if (e.matches(':focus-visible'))
            f.info(true, this, false); });
        e.addEventListener('blur', () => f.info(false, this, false));
        e.addEventListener('pointerdown', ev => { this.held = false; if (ev.pointerType !== 'mouse')
            this.timer = window.setTimeout(() => { this.held = true; f.info(true, this, true); }, 380); });
        for (const n of ['pointerup', 'pointercancel'])
            e.addEventListener(n, () => clearTimeout(this.timer));
    }
    set(s) {
        put(this.costT, num(s.cost));
        flag(this.el, 'poor', !s.afford);
        flag(this.el, 'locked', !!s.lock);
        flag(this.el, 'on', !!s.on);
        put(this.cnt, s.n ? String(s.n) : '');
        const p = s.prog ?? -1;
        flag(this.fill, 'live', p >= 0);
        if (p >= 0)
            this.fill.style.setProperty('--p', p.toFixed(3));
        attr(this.el, 'aria-disabled', s.lock ? 'true' : null);
    }
}
