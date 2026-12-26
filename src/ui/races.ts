// Choosing a race: a picture of its typical machine and what is different about it.
import { KEY } from '../sim/defs.js';
import { RACES } from '../sim/tree.js';
import { h } from './dom.js';
import { seg } from './forms.js';
import type { Portraits } from './portraits.js';

/** Who stands for each race in pictures. */
export const FACE = ['kovadlina', 'nosorozik', 'diamant', 'kostlivec'] as const;
export const raceFace = (race: number, P: Portraits, color: number): HTMLCanvasElement => { const cv = h('canvas', 'rp'); P.draw(cv, KEY[FACE[race]], color); return cv; };
export const raceOk = (v: unknown): number => (Number.isInteger(v) && RACES[v as number] ? (v as number) : 0);

export function racePick(P: Portraits, color: number, get: () => number, set: (v: number) => void, label = 'Tvoje rasa'): HTMLElement {
  const f = seg(label, RACES.map(r => ({ v: r.id, name: r.name, pic: raceFace(r.id, P, color) })), get, set, v => RACES[v].motto + '. ' + RACES[v].points.join(' '), 'rasy');
  f.classList.add('f-rasa');
  return f;
}
/** `waves`: attackers of survival, who may change with every wave. */
export function foePick(get: () => number, set: (v: number) => void, label = 'Rasa soupeře', waves = false): HTMLElement {
  const f = seg(label, [{ v: -1, name: waves ? 'Pokaždé jiní' : 'Náhodná' }, ...RACES.map(r => ({ v: r.id, name: r.name }))], get, set, v => v < 0 ? (waves ? 'Každá vlna přivede jinou rasu. Kdo přijde příště, uvidíš předem.' : 'Dozvíš se ji na začátku bitvy.') : RACES[v].motto + '.');
  f.classList.add('f-foe');
  return f;
}
