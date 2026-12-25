export class RoomWire {
    r;
    fs = new Set();
    off = [];
    dead = false;
    constructor(r) {
        this.r = r;
        const all = () => { for (const f of this.fs)
            f(); };
        this.off.push(r.onPeers(all, () => { this.dead = true; all(); }), r.onConnection(all));
    }
    set(p) { void this.r.presence(p).catch(() => { }); }
    peers() { return this.r.peers().filter(p => p.kind === 'viewer' || p.sameTab).map(p => ({ id: p.peer, bag: p.presence, me: p.sameTab, own: p.isMe && !p.sameTab, at: p.updatedAt })); }
    on(f) { this.fs.add(f); return () => { this.fs.delete(f); }; }
    connected() { return !this.dead && this.r.connected(); }
    close() { for (const f of this.off)
        f(); void this.r.leave?.().catch(() => { }); }
}
/* ───────────── Two windows on one computer, for testing ───────────── */
export class LocalWire {
    lag;
    drop;
    bag = {};
    others = new Map();
    fs = new Set();
    ch;
    dirty = false;
    timer;
    id = Math.random().toString(36).slice(2, 12);
    constructor(name, lag = 90, drop = 0.1) {
        this.lag = lag;
        this.drop = drop;
        this.ch = new BroadcastChannel('vyhen-' + name);
        this.ch.onmessage = e => {
            const m = e.data;
            setTimeout(() => {
                if (m.bye)
                    this.others.delete(m.id);
                else {
                    const now = Date.now(), old = this.others.get(m.id), same = old && JSON.stringify(old.bag) === JSON.stringify(m.bag);
                    this.others.set(m.id, { bag: m.bag, at: same ? old.at : now, seen: now });
                    if (same)
                        return;
                }
                for (const f of this.fs)
                    f();
            }, this.lag * (0.6 + Math.random() * 0.8));
        };
        let n = 0;
        this.timer = window.setInterval(() => {
            if (this.dirty || ++n % 20 === 0) {
                this.dirty = false;
                if (Math.random() >= this.drop)
                    this.ch.postMessage({ id: this.id, bag: this.bag });
                else
                    this.dirty = true;
            }
            for (const [k, o] of this.others)
                if (Date.now() - o.seen > 5000) {
                    this.others.delete(k);
                    for (const f of this.fs)
                        f();
                }
        }, 34);
        addEventListener('pagehide', () => this.ch.postMessage({ id: this.id, bye: true }));
    }
    set(p) { for (const k in p)
        if (p[k] === null)
            delete this.bag[k];
        else
            this.bag[k] = p[k]; this.bag = { ...this.bag }; this.dirty = true; }
    peers() { return [{ id: this.id, bag: this.bag, me: true, own: false, at: 0 }, ...[...this.others].map(([id, o]) => ({ id, bag: o.bag, me: false, own: false, at: o.at }))]; }
    on(f) { this.fs.add(f); return () => { this.fs.delete(f); }; }
    connected() { return true; }
    close() { clearInterval(this.timer); this.ch.postMessage({ id: this.id, bye: true }); this.ch.close(); }
}
