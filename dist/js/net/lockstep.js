import { pack, saveWorld, unpack } from '../sim/save.js';
import { decode, encode } from './codec.js';
/** Ticks in one turn. */
export const TURN = 2;
const MAXQ = 1500, WINDOW = 2900, PIECE = 3000;
export class Lockstep {
    wire;
    me;
    mate;
    hk;
    now;
    solo = false;
    /** Turns between giving and executing a command. */
    delay = 4;
    epoch = 0;
    q = [];
    mine = new Map();
    his = new Map();
    pub = -1;
    ack = -1;
    got = -1;
    exec = 0;
    hashes = new Map();
    lastHash = null;
    lastSent = '';
    sentAt = -1e9;
    /** Margin the partner reports: how many of my turns are waiting there. */
    margin = 3;
    mineAvg = 3;
    hisAvg = 3;
    /** Slightly slower for whoever runs ahead, so that both wait equally little. */
    rate = 1;
    low = 0;
    high = 0;
    /** Outgoing copy of the world: pieces go round until the partner has them all. */
    out = null;
    wantSync = false;
    inn = null;
    skip = null;
    pausedMe = false;
    pausedHim = false;
    unpause = 0;
    desyncs = 0;
    off;
    started = false;
    constructor(wire, me, mate, hk, now = () => performance.now()) {
        this.wire = wire;
        this.me = me;
        this.mate = mate;
        this.hk = hk;
        this.now = now;
        this.off = wire.on(() => this.hear());
    }
    /** Begin from tick 0 of a freshly created world. */
    begin() { this.reset(0, 0); }
    reset(epoch, turn) {
        this.epoch = epoch;
        this.mine.clear();
        this.his.clear();
        this.hashes.clear();
        this.pub = this.ack = this.got = turn - 1;
        this.exec = turn;
        this.lastHash = this.theirs = null;
        this.checked = turn * TURN;
        this.delay = 4;
        this.low = this.high = 0;
        this.margin = this.mineAvg = this.hisAvg = 3;
        this.rate = 1;
        this.started = true;
        this.flush(true);
    }
    push(c) { this.q.push(encode(c)); }
    /** Publish turns up to the current one plus the delay. */
    fill(n) {
        while (this.pub < n + this.delay) {
            let s = '';
            let win = 0;
            for (let t = this.ack + 1; t <= this.pub; t++)
                win += (this.mine.get(t) ?? '').length + 3;
            while (this.q.length && s.length + this.q[0].length < MAXQ && win + s.length + this.q[0].length < WINDOW)
                s += this.q.shift();
            if (win + s.length > WINDOW + 200)
                return;
            this.mine.set(++this.pub, s);
        }
    }
    take(w) {
        // An odd tick is finished alone: nobody else can be running from there.
        if (w.tick % TURN !== 0)
            return [];
        const n = w.tick / TURN;
        this.exec = n;
        if (this.wantSync) {
            this.wantSync = false;
            this.sendWorld(w);
        }
        if (!this.started)
            return null;
        if (this.out || this.inn || this.pausedMe || this.pausedHim) {
            this.piece();
            this.flush();
            return null;
        }
        this.fill(n);
        this.flush();
        const his = this.his.get(n), mine = this.mine.get(n);
        if (his === undefined || mine === undefined)
            return null;
        const a = [], b = [];
        try {
            for (const c of decode(mine))
                a.push({ p: this.me, c });
            for (const c of decode(his))
                b.push({ p: 1 - this.me, c });
        }
        catch { /* a damaged message carries no orders */ }
        this.his.delete(n);
        this.mine.delete(n - 40);
        return this.me === 0 ? [...a, ...b] : [...b, ...a];
    }
    done(w) {
        if (w.tick % 40 !== 0)
            return;
        const h = w.hash();
        this.hashes.set(w.tick, h);
        this.hashes.delete(w.tick - 1200);
        this.lastHash = [w.tick, h];
        this.compare();
    }
    theirs = null;
    checked = -1;
    compare() {
        const t = this.theirs;
        if (!t || t[0] <= this.checked)
            return;
        const h = this.hashes.get(t[0]);
        if (h === undefined)
            return;
        this.checked = t[0];
        if (h === t[1])
            return;
        this.desyncs++;
        // Player one owns the truth.
        if (this.me === 0 && !this.out)
            this.wantSync = true;
    }
    /* ───────────── Sending ───────────── */
    flush(force = false) {
        const t = this.now();
        if (!force && t - this.sentAt < 30)
            return;
        const q = [];
        // During a transfer the old turns no longer matter and the room is needed.
        if (!this.out && !this.inn)
            for (let i = this.ack + 1; i <= this.pub; i++)
                q.push(this.mine.get(i) ?? '');
        const m = { e: this.epoch, t: this.ack + 1, q, a: this.got, h: this.lastHash, m: this.got - this.exec, z: this.pausedMe ? 1 : 0, u: this.unpause };
        const s = JSON.stringify(m);
        if (s === this.lastSent && t - this.sentAt < 400)
            return;
        this.lastSent = s;
        this.sentAt = t;
        this.wire.set({ L: m });
    }
    /** Give the partner a complete copy of my world. */
    resync(mate = this.mate) { this.mate = mate; this.wantSync = true; this.his.clear(); }
    sendWorld(w) {
        const e = this.epoch + 1, turn = w.tick / TURN;
        this.out = { e, parts: [], i: -1, ok: new Set(), at: -1e9 };
        this.flush(true);
        this.hk.state();
        const s = saveWorld(w);
        void pack(s).then(z => {
            const p = [];
            for (let i = 0; i < z.length; i += PIECE)
                p.push(z.slice(i, i + PIECE));
            this.out = { e, parts: p, i: -1, ok: new Set(), at: -1e9 };
            this.skip = { e, t: turn, s };
            this.piece();
        });
    }
    piece() {
        const o = this.out;
        if (!o || !o.parts.length || this.now() - o.at < 45)
            return;
        o.at = this.now();
        for (let k = 0; k < o.parts.length; k++) {
            o.i = (o.i + 1) % o.parts.length;
            if (!o.ok.has(o.i))
                break;
        }
        const m = { e: o.e, n: o.parts.length, i: o.i, d: o.parts[o.i] };
        this.wire.set({ S: m });
    }
    /** Progress of a transfer 0..1, or -1. */
    get transfer() { return this.out ? (this.out.parts.length ? this.out.ok.size / this.out.parts.length : 0) : this.inn ? this.inn.c / this.inn.n : -1; }
    /* ───────────── Listening ───────────── */
    hear() {
        const p = this.wire.peers().find(q => q.id === this.mate);
        if (!p) {
            this.hk.state();
            return;
        }
        const L = p.bag.L, S = p.bag.S, A = p.bag.A;
        if (S && typeof S.d === 'string' && S.e > this.epoch)
            this.receive(S);
        if (A && this.out && A[0] === this.out.e && this.out.parts.length) {
            if (A[1] === -1) {
                // The copy is in place on the other side: both go on from the same turn.
                // The sender loads the same copy too, so that not even a cached path can differ.
                const k = this.skip;
                this.out = null;
                this.wire.set({ S: null });
                this.hk.world(k.s);
                this.reset(k.e, k.t);
                this.hk.state();
            }
            else if (typeof A[1] === 'string') {
                const o = this.out, n = o.ok.size;
                for (let i = 0; i < o.parts.length; i++)
                    if (A[1][i] === '1')
                        o.ok.add(i);
                this.piece();
                if (o.ok.size !== n)
                    this.hk.state();
            }
        }
        if (!L || !Array.isArray(L.q))
            return;
        const z = this.pausedHim;
        this.pausedHim = L.z === 1;
        if (L.u > this.heardU) {
            this.heardU = L.u;
            if (this.pausedMe) {
                this.pausedMe = false;
                this.flush(true);
            }
        }
        if (z !== this.pausedHim)
            this.hk.state();
        if (L.e !== this.epoch || !this.started)
            return;
        for (let i = 0; i < L.q.length; i++) {
            const t = L.t + i;
            if (t > this.got && t >= this.exec && !this.his.has(t))
                this.his.set(t, String(L.q[i]));
        }
        while (this.his.has(this.got + 1))
            this.got++;
        if (L.a > this.ack)
            this.ack = Math.min(L.a, this.pub);
        if (L.h) {
            this.theirs = L.h;
            this.compare();
        }
        this.margin = L.m;
        this.hisAvg += (L.m - this.hisAvg) * 0.08;
        this.mineAvg += (this.got - this.exec - this.mineAvg) * 0.08;
        this.rate = 1 + Math.max(-0.05, Math.min(0.02, (this.mineAvg - this.hisAvg) * 0.012));
        this.tune();
    }
    heardU = 0;
    /** Keep just enough turns in reserve: smooth play first, quick response second. */
    tune() {
        if (this.margin < 1) {
            if (++this.low > 3 && this.delay < 9) {
                this.delay++;
                this.low = 0;
                this.high = 0;
            }
        }
        else {
            this.low = Math.max(0, this.low - 1);
            if (this.margin >= 3) {
                if (++this.high > 160 && this.delay > 3) {
                    this.delay--;
                    this.high = 0;
                }
            }
            else
                this.high = 0;
        }
    }
    receive(S) {
        if (!this.inn || this.inn.e !== S.e)
            this.inn = { e: S.e, n: S.n, parts: [], c: 0 };
        const n = this.inn;
        if (!(S.i >= 0 && S.i < n.n))
            return;
        if (n.parts[S.i] === undefined) {
            n.parts[S.i] = S.d;
            n.c++;
        }
        if (n.c < n.n) {
            let s = '';
            for (let i = 0; i < n.n; i++)
                s += n.parts[i] === undefined ? '0' : '1';
            this.wire.set({ A: [S.e, s] });
            this.hk.state();
            return;
        }
        if (this.loading === S.e)
            return;
        this.loading = S.e;
        void unpack(n.parts.join('')).then(s => {
            const tick = JSON.parse(s).tick;
            this.hk.world(s);
            this.inn = null;
            this.reset(S.e, tick / TURN);
            this.wire.set({ A: [S.e, -1] });
            this.hk.state();
        });
    }
    loading = 0;
    /* ───────────── Pause ───────────── */
    pause(on) {
        this.pausedMe = on;
        if (!on && this.pausedHim)
            this.unpause = Math.max(this.unpause, this.heardU) + 1;
        this.flush(true);
        this.hk.state();
    }
    get paused() { return this.pausedMe || this.pausedHim; }
    /** Is the partner still here? */
    get here() { return this.wire.peers().some(p => p.id === this.mate); }
    /** Input delay in milliseconds, for the interface. */
    get ping() { return this.delay * TURN * 50; }
    close() { this.off(); this.wire.set({ L: null, S: null, A: null }); }
}
