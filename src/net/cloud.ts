// Saved game and records in the player's own cloud storage, so that a battle started on the Mac continues on the phone.
import type { Sample } from '../play/session.js';
import { S, save, store } from '../ui/settings.js';

interface Snap { exists: boolean; data(): Record<string, unknown> | undefined; metadata?: { fromCache?: boolean } }
interface Doc { get(): Promise<Snap>; set(v: Record<string, unknown>): Promise<void>; delete(): Promise<void> }
interface Db { doc(p: string): Doc }
const KEY = 'vyhen.hra';
/** A battle of the conquest has a place of its own, only in the browser where its planet is. */
const TOUR = 'vyhen.boj';
export type Saved = SaveHead & { z: string };
/** `h`: strength of the players so far, for the closing chart. */
export interface SaveHead { /** Version of the game rules, missing in the oldest saves. */ v?: number; t: number; title: string; sub: string; me: number; h?: Sample[]; /** The battle belongs to a conquest. */ tour?: { seed: number; land: number } }

export class Cloud {
  private db: Db | null = null;
  private base = '';
  private ready: Promise<boolean>;
  private busy = false;
  private next: string | null | undefined;
  constructor() {
    this.ready = (async () => {
      const c = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
      if (!c) return false;
      try {
        const [db, user] = (await Promise.all([c.use('db'), c.use('user')])) as [Db | null, { id(): Promise<string | null> } | null];
        const id = await user?.id();
        if (!db || !id) return false;
        this.db = db;
        this.base = 'data/users/' + id + '/';
        return true;
      } catch { return false; }
    })();
  }
  private flight: Promise<void> = Promise.resolve();
  /** One write at a time; only the newest state matters. */
  private pump(): void {
    if (this.busy) return;
    this.busy = true;
    this.flight = (async () => {
      if (await this.ready) while (this.next !== undefined) {
        const v = this.next;
        this.next = undefined;
        try { const d = this.db!.doc(this.base + 'hra'); if (v === null) await d.delete(); else if (v.length < 230000) await d.set(JSON.parse(v) as Record<string, unknown>); } catch { /* the copy in this browser stays */ }
      }
      this.busy = false;
    })();
  }
  /** Copy in this browser, kept in memory too for the case that the browser refuses to store anything. */
  private mem: string | null = null;
  put(v: string): void { this.mem = v; store.set(KEY, v); this.next = v; this.pump(); }
  /** Only the copy in this browser, written at once. */
  local(v: string): void { this.mem = v; store.set(KEY, v); }
  drop(): void { this.mem = null; store.del(KEY); this.next = null; this.pump(); }

  private memT: string | null = null;
  keepTour(v: string): void { this.memT = v; store.set(TOUR, v); }
  dropTour(): void { this.memT = null; store.del(TOUR); }
  tour(): Saved | null { try { return JSON.parse(store.get(TOUR) ?? this.memT ?? 'null') as Saved | null; } catch { return null; } }

  here(): (SaveHead & { z: string }) | null { try { return JSON.parse(store.get(KEY) ?? this.mem ?? 'null') as (SaveHead & { z: string }) | null; } catch { return null; } }
  /** The newer of the two copies. */
  async load(): Promise<(SaveHead & { z: string }) | null> {
    if (!(await this.ready)) return this.here();
    // Let my own last write or deletion arrive first, or the answer would be the state before it.
    const late = await Promise.race([this.flight.then(() => false), new Promise<boolean>(r => setTimeout(() => r(true), 5000))]);
    const a = this.here();
    if (late) return a;
    try {
      const s = await this.db!.doc(this.base + 'hra').get(), b = s.exists ? (s.data() as unknown as SaveHead & { z: string }) : null;
      if (b && typeof b.z === 'string' && (!a || b.t > a.t)) return { ...b };
      // Finished on another device: the local copy is out of date.
      if (!s.exists && a && s.metadata?.fromCache === false && a.t < Date.now() - 60000 && store.get(KEY + '.cloud') === '1') { this.mem = null; store.del(KEY); return null; }
      if (b) store.set(KEY + '.cloud', '1');
    } catch { /* offline */ }
    return a;
  }

  /** Records and name follow the player to other devices. */
  async profile(): Promise<void> {
    if (!(await this.ready)) return;
    const d = this.db!.doc(this.base + 'hrac');
    try {
      const s = await d.get(), o = s.exists ? s.data() : undefined;
      if (o) {
        const best = (o.best ?? {}) as Record<string, number>;
        for (const k in best) if (typeof best[k] === 'number') S.best[k] = Math.max(S.best[k] ?? 0, best[k]);
        if (o.guided === true) S.guided = true;
        if (!S.name && typeof o.name === 'string') S.name = o.name.slice(0, 18);
        save();
      }
    } catch { return; }
    this.sent = this.pack();
  }
  private sent = '';
  private pack(): string { return JSON.stringify({ best: S.best, guided: S.guided, name: S.name }); }
  async keep(): Promise<void> {
    if (!(await this.ready)) return;
    const v = this.pack();
    if (v === this.sent) return;
    this.sent = v;
    try { await this.db!.doc(this.base + 'hrac').set(JSON.parse(v) as Record<string, unknown>); } catch { /* next time */ }
  }
}
