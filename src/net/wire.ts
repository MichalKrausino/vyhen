// The thin pipe between two players: each side keeps one small object that the other can always read ("latest state wins").
export type Bag = Record<string, unknown>;
/** `own`: the same person on another device. */
export interface Peer { id: string; bag: Bag; me: boolean; own: boolean; at: number }
export interface Wire {
  /** Merge fields into my object; null removes a field. */
  set(patch: Bag): void;
  peers(): Peer[];
  /** Called when anybody's object changed, someone came or left. */
  on(f: () => void): () => void;
  connected(): boolean;
  close(): void;
}

/* ───────────── Shared page room ───────────── */

interface RPeer { peer: string; isMe: boolean; sameTab: boolean; kind: string; presence: Bag; updatedAt: number }
export interface RoomApi {
  presence(p: Bag): Promise<void>;
  peers(): readonly RPeer[];
  onPeers(f: () => void, err?: (e: { code: string }) => void): () => void;
  connected(): boolean;
  onConnection(f: (on: boolean) => void): () => void;
  join?(name: string): Promise<RoomApi & { leave(): Promise<void> }>;
  leave?(): Promise<void>;
}
export class RoomWire implements Wire {
  private fs = new Set<() => void>();
  private off: (() => void)[] = [];
  dead = false;
  constructor(readonly r: RoomApi) {
    const all = (): void => { for (const f of this.fs) f(); };
    this.off.push(r.onPeers(all, () => { this.dead = true; all(); }), r.onConnection(all));
  }
  set(p: Bag): void { void this.r.presence(p).catch(() => { /* the next state replaces it */ }); }
  peers(): Peer[] { return this.r.peers().filter(p => p.kind === 'viewer' || p.sameTab).map(p => ({ id: p.peer, bag: p.presence, me: p.sameTab, own: p.isMe && !p.sameTab, at: p.updatedAt })); }
  on(f: () => void): () => void { this.fs.add(f); return () => { this.fs.delete(f); }; }
  connected(): boolean { return !this.dead && this.r.connected(); }
  close(): void { for (const f of this.off) f(); void this.r.leave?.().catch(() => {}); }
}

/* ───────────── Two windows on one computer, for testing ───────────── */

export class LocalWire implements Wire {
  private bag: Bag = {};
  private others = new Map<string, { bag: Bag; at: number; seen: number }>();
  private fs = new Set<() => void>();
  private ch: BroadcastChannel;
  private dirty = false;
  private timer: number;
  readonly id = Math.random().toString(36).slice(2, 12);
  constructor(name: string, readonly lag = 90, readonly drop = 0.1) {
    this.ch = new BroadcastChannel('vyhen-' + name);
    this.ch.onmessage = e => {
      const m = e.data as { id: string; bag?: Bag; bye?: boolean };
      setTimeout(() => {
        if (m.bye) this.others.delete(m.id);
        else { const now = Date.now(), old = this.others.get(m.id), same = old && JSON.stringify(old.bag) === JSON.stringify(m.bag); this.others.set(m.id, { bag: m.bag!, at: same ? old.at : now, seen: now }); if (same) return; }
        for (const f of this.fs) f();
      }, this.lag * (0.6 + Math.random() * 0.8));
    };
    let n = 0;
    this.timer = window.setInterval(() => {
      if (this.dirty || ++n % 20 === 0) { this.dirty = false; if (Math.random() >= this.drop) this.ch.postMessage({ id: this.id, bag: this.bag }); else this.dirty = true; }
      for (const [k, o] of this.others) if (Date.now() - o.seen > 5000) { this.others.delete(k); for (const f of this.fs) f(); }
    }, 34);
    addEventListener('pagehide', () => this.ch.postMessage({ id: this.id, bye: true }));
  }
  set(p: Bag): void { for (const k in p) if (p[k] === null) delete this.bag[k]; else this.bag[k] = p[k]; this.bag = { ...this.bag }; this.dirty = true; }
  peers(): Peer[] { return [{ id: this.id, bag: this.bag, me: true, own: false, at: 0 }, ...[...this.others].map(([id, o]) => ({ id, bag: o.bag, me: false, own: false, at: o.at }))]; }
  on(f: () => void): () => void { this.fs.add(f); return () => { this.fs.delete(f); }; }
  connected(): boolean { return true; }
  close(): void { clearInterval(this.timer); this.ch.postMessage({ id: this.id, bye: true }); this.ch.close(); }
}
