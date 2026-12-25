// Form controls of the menu: segmented choice, slider, switch.
import { Kid, btn, flag, h, put } from './dom.js';

let uid = 0;
export interface Opt<T> { v: T; name: string; pic?: Node }

/** One choice out of a few, always visible. The line below explains the current one. */
export function seg<T extends string | number>(label: string, opts: readonly Opt<T>[], get: () => T, set: (v: T) => void, desc?: (v: T) => string, cls = ''): HTMLElement & { sync(): void } {
  const id = 'f' + ++uid, g = h('div', 'seg ' + cls), d = h('p', 'f-d'), box = h('div', 'field', h('span', 'f-l', label), g, desc && d) as unknown as HTMLElement & { sync(): void };
  (box.firstElementChild as HTMLElement).id = id;
  g.setAttribute('role', 'radiogroup');
  g.setAttribute('aria-labelledby', id);
  const bs = opts.map((o, i) => {
    const b = btn('', () => { set(o.v); box.sync(); }, o.pic ?? null, h('span', '', o.name));
    b.setAttribute('role', 'radio');
    b.addEventListener('keydown', e => {
      const k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!k) return;
      e.preventDefault(); e.stopPropagation();
      const n = (i + k + opts.length) % opts.length;
      set(opts[n].v); box.sync(); bs[n].focus();
    });
    g.append(b);
    return b;
  });
  box.sync = () => {
    const v = get();
    opts.forEach((o, i) => { const on = o.v === v; flag(bs[i], 'on', on); bs[i].setAttribute('aria-checked', String(on)); bs[i].tabIndex = on ? 0 : -1; });
    if (!opts.some(o => o.v === v)) bs[0].tabIndex = 0;
    if (desc) put(d, desc(v));
  };
  box.sync();
  return box;
}

export function slider(label: string, get: () => number, set: (v: number) => void, show: (v: number) => string): HTMLElement {
  const id = 'f' + ++uid, i = h('input'), o = h('output', '', show(get())), l = h('label', 'f-l', label);
  l.htmlFor = i.id = id;
  i.type = 'range';
  i.min = '0'; i.max = '100'; i.step = '5';
  i.value = String(Math.round(get() * 100));
  const paint = (): void => i.style.setProperty('--v', i.value + '%');
  paint();
  i.addEventListener('input', () => { const v = Number(i.value) / 100; set(v); put(o, show(v)); paint(); });
  return h('div', 'field slide', l, i, o);
}

export function toggle(label: string, desc: string, get: () => boolean, set: (v: boolean) => void): HTMLElement {
  const b = btn('sw', () => { set(!get()); sync(); }, h('span', 'sw-t', h('b', '', label), desc && h('span', '', desc)), h('span', 'sw-k'));
  b.setAttribute('role', 'switch');
  const sync = (): void => { flag(b, 'on', get()); b.setAttribute('aria-checked', String(get())); };
  sync();
  return b;
}

export function group(title: string, ...k: Kid[]): HTMLElement { return h('section', 'grp', h('h3', '', title), ...k); }
