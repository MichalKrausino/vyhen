// One running match: feeds commands into the world at a steady 20 ticks per second.
import { TPS } from '../sim/defs.js';
export class Solo {
    me;
    solo = true;
    rate = 1;
    q = [];
    constructor(me) {
        this.me = me;
    }
    take() { const q = this.q; this.q = []; return q; }
    push(c) { this.q.push({ p: this.me, c }); }
    done() { }
}
export class Session {
    w;
    me;
    src;
    paused = false;
    speed = 1;
    /** Position between the last two ticks, 0..1. */
    alpha = 1;
    /** Seconds spent waiting for the partner. */
    wait = 0;
    hist = [];
    acc = 0;
    hooks = [];
    constructor(w, me, src) {
        this.w = w;
        this.me = me;
        this.src = src;
    }
    get p() { return this.w.players[this.me]; }
    get team() { return this.p.team; }
    get over() { return this.w.winner >= 0; }
    send(c) { this.src.push(c); }
    update(dt) {
        if (this.paused && this.src.solo) {
            this.alpha = Math.min(1, this.acc);
            return;
        }
        this.acc += dt * TPS * (this.src.solo ? this.speed : this.src.rate);
        // A slow device plays slower instead of freezing.
        const most = Math.ceil(3 * this.speed) + 2;
        let n = 0;
        while (this.acc >= 1) {
            const c = this.src.take(this.w);
            if (!c) {
                this.wait += dt;
                this.acc = 1;
                break;
            }
            this.wait = 0;
            this.w.step(c);
            this.acc -= 1;
            if (this.w.tick % (TPS * 10) === 1)
                this.sample();
            this.src.done(this.w);
            for (const f of this.hooks)
                f(this.w);
            if (++n >= most) {
                this.acc = Math.min(this.acc, 1);
                break;
            }
        }
        this.alpha = Math.min(1, this.acc);
    }
    sample() {
        const w = this.w, v = w.players.map(() => 0);
        for (const e of w.ents)
            v[e.owner] += e.def.cost * (e.def.b ? e.build : 1);
        this.hist.push({ t: w.tick / TPS, v: v.map(Math.round), m: w.players.map(p => Math.round(p.st.metal)) });
        // Keep the series short: drop every other point of a long match.
        if (this.hist.length > 240)
            this.hist = this.hist.filter((_, i) => i % 2 === 0);
    }
}
