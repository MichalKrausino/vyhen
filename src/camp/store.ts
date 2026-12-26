// Where the conquest is kept: in this browser, written after everything that changes it.
import { store } from '../ui/settings.js';
import { CELLS } from './globe.js';
import { BOON, Camp, settle } from './camp.js';

const KEY = 'vyhen.tazeni';

export function loadCamp(): Camp | null {
  try {
    const c = JSON.parse(store.get(KEY) ?? 'null') as Camp | null;
    if (!c || c.v !== 1 || c.lands.length !== CELLS.length) return null;
    c.boons = c.boons.filter(b => BOON[b]);
    if (c.offer) c.offer = c.offer.filter(b => BOON[b]);
    return c;
  } catch { return null; }
}
export const keepCamp = (c: Camp): void => { store.set(KEY, JSON.stringify(c)); };
export const dropCamp = (): void => store.del(KEY);

/** Does this battle belong to the conquest kept here, and is it the one that is under way? */
export function ours(t: { seed: number; land: number } | undefined): Camp | null {
  const c = t ? loadCamp() : null;
  return c && c.seed === t!.seed && c.fight?.land === t!.land ? c : null;
}
/** A battle has ended: write down what it changed. False for a battle of somebody else's conquest. */
export function report(t: { seed: number; land: number } | undefined, win: boolean, sec: number): boolean {
  const c = ours(t);
  if (!c) return false;
  c.news = [...c.news, ...settle(c, win, Math.round(sec))];
  keepCamp(c);
  return true;
}
