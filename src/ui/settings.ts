// Player preferences, kept in this browser.
export interface Settings {
  name: string;
  color: number;
  /** Race I play for. */
  race: number;
  /** 0 automatic, 1 low, 2 medium, 3 high. */
  quality: number;
  sound: number;
  music: number;
  /** Obey the silent mode of the phone. */
  silent: boolean;
  /** One-finger drag: move the map or draw a selection box. */
  drag: 'mapa' | 'vyber';
  /** What a tap on the ground (or right click) means for fighting machines. */
  tap: 'postup' | 'presun';
  right: 'postup' | 'presun';
  wheel: 'auto' | 'posun' | 'zoom';
  bars: number;
  /** Machines ordered with one tap. */
  batch: number;
  shake: boolean;
  edge: boolean;
  autopause: boolean;
  guided: boolean;
  /** Last used match set-up, so that a rematch is one tap away. */
  last: Record<string, unknown>;
  best: Record<string, number>;
  /** Directions of development that may come up in a battle against the computer; more open after every finished battle. */
  dirs: string[];
  /** The one opened last: the next battle surely offers it. */
  fresh: string;
  /** What has been explained already. */
  tips: string[];
}
const KEY = 'vyhen.nastaveni';
const DEF: Settings = {
  name: '', color: 0, race: 0, quality: 0, sound: 0.8, music: 0.7, silent: false, drag: 'mapa', tap: 'postup', right: 'presun', wheel: 'auto', bars: 1, batch: 5, shake: true, edge: false,
  autopause: true, guided: false, last: {}, best: {}, dirs: [], fresh: '', tips: [],
};
export const store = {
  get(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string): boolean { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k: string): void { try { localStorage.removeItem(k); } catch { /* private mode */ } },
};
function load(): Settings {
  try { return { ...DEF, ...(JSON.parse(store.get(KEY) ?? '{}') as Partial<Settings>) }; } catch { return { ...DEF }; }
}
export const S: Settings = load();
const subs = new Set<() => void>();
export function save(): void {
  store.set(KEY, JSON.stringify(S));
  for (const f of subs) f();
}
export const onSettings = (f: () => void): void => { subs.add(f); };
