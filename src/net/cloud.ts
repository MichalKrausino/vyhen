// Saved game and records in the player's own cloud storage, so that a battle started on the Mac continues on the phone.
import type { Sample } from '../play/session.js';
import { S, save, store } from '../ui/settings.js';

interface Snap { exists: boolean; data(): Record<string, unknown> | undefined; metadata?: { fromCache?: boolean } }
interface Doc { get(): Promise<Snap>; set(v: Record<string, unknown>): Promise<void>; delete(): Promise<void> }
interface Db { doc(p: string): Doc }
const KEY = 'vyhen.hra';
/** `h`: strength of the players so far, for the closing chart. */
export interface SaveHead { t: number; title: string; sub: string; me: number; h?: Sample[] }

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
  /** One write at a time; only the newest state matters. */
  private async pump(): Promise<void> {
    if (this.busy || !(await this.ready)) return;
    this.busy = true;
    while (this.next !== undefined) {
      const v = this.next;
      this.next = undefined;
      try { const d = this.db!.doc(this.base + 'hra'); if (v === null) await d.delete(); else if (v.length < 230000) await d.set(JSON.parse(v) as Record<string, unknown>); } catch { /* the copy in this browser stays */ }
    }
    this.busy = false;
  }
  put(v: string): void { store.set(KEY, v); this.next = v; void this.pump(); }
  drop(): void { store.del(KEY); this.next = null; void this.pump(); }

  private here(): (SaveHead & { z: string }) | null { try { return JSON.parse(store.get(KEY) ?? 'null') as (SaveHead & { z: string }) | null; } catch { return null; } }
  /** The newer of the two copies. */
  async load(): Promise<(SaveHead & { z: string }) | null> {
    const a = this.here();
    if (!(await this.ready)) return a;
    try {
      const s = await this.db!.doc(this.base + 'hra').get(), b = s.exists ? (s.data() as unknown as SaveHead & { z: string }) : null;
      if (b && typeof b.z === 'string' && (!a || b.t > a.t)) return { ...b };
      // Finished on another device: the local copy is out of date.
      if (!s.exists && a && s.metadata?.fromCache === false && a.t < Date.now() - 60000 && store.get(KEY + '.cloud') === '1') { store.del(KEY); return null; }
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
