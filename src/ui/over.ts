// A dialog over the game with everything a keyboard needs.
import { Kid, h } from './dom.js';

export function overlay(cls: string, title: string, ...k: Kid[]): HTMLElement {
  const b = h('div', 'box ' + cls, h('h2', '', title), ...k), o = h('div', 'over', b);
  b.setAttribute('role', 'dialog');
  b.setAttribute('aria-modal', 'true');
  b.setAttribute('aria-label', title);
  b.tabIndex = -1;
  // Keep the keyboard inside the panel.
  o.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...b.querySelectorAll<HTMLElement>('button:not(:disabled),input,[tabindex="0"]')].filter(x => x.offsetParent);
    if (!f.length) return;
    const a = document.activeElement as HTMLElement, i = f.indexOf(a);
    if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  return o;
}
