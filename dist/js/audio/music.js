// Original score, played live by small synthesisers. Four layers join in as the fight heats up.
const BPM = 92, S16 = 60 / BPM / 4;
/** Eight-bar progression in D minor: root as semitones from D, and the third above it. */
const CH = [[0, 3], [0, 3], [-4, 4], [-2, 4], [0, 3], [3, 4], [5, 3], [7, 3]];
/** The theme: [16th step in the 8-bar loop, semitones from D4, length in 16ths]. */
const THEME = [
    [0, 0, 6], [6, 7, 2], [8, 8, 6], [14, 7, 2], [16, 3, 8], [24, 2, 4], [28, 0, 4], [32, -4, 6], [38, 3, 2], [40, 8, 6], [46, 7, 2], [48, 5, 12], [60, 3, 2], [62, 2, 2],
    [64, 0, 6], [70, 7, 2], [72, 12, 6], [78, 10, 2], [80, 8, 8], [88, 7, 4], [92, 5, 4], [96, 5, 6], [102, 7, 2], [104, 10, 6], [110, 8, 2], [112, 7, 14],
];
const OST = [0, 12, 7, 12, 3, 12, 7, 10], hz = (n) => 146.83 * Math.pow(2, n / 12);
export class Music {
    ctx;
    out;
    buf;
    step = 0;
    next = 0;
    timer = 0;
    /** 0 quiet building, 1 all-out battle. */
    heat = 0;
    mode = 'titul';
    lvl = 0;
    constructor(ctx, out, buf) {
        this.ctx = ctx;
        this.out = out;
        this.buf = buf;
    }
    start() {
        if (this.timer)
            return;
        this.next = this.ctx.currentTime + 0.12;
        this.timer = window.setInterval(() => this.pump(), 90);
    }
    restart(mode) { if (mode !== this.mode) {
        this.mode = mode;
        this.step = 0;
        this.lvl = 0;
        this.next = Math.max(this.next, this.ctx.currentTime + 0.35);
    } }
    pump() {
        const { ctx } = this;
        if (ctx.state !== 'running') {
            this.next = ctx.currentTime + 0.1;
            return;
        }
        if (this.next < ctx.currentTime)
            this.next = ctx.currentTime + 0.05;
        while (this.next < ctx.currentTime + 0.28) {
            if (this.mode !== 'ticho')
                this.play(this.step, this.next);
            this.step = (this.step + 1) % 1024;
            this.next += S16;
        }
    }
    osc(type, f, t, d, g, det = 0) {
        const o = this.ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        o.detune.value = det;
        o.connect(g);
        o.start(t);
        o.stop(t + d);
    }
    amp(t, a, peak, d, rel, out) {
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + a);
        g.gain.setValueAtTime(peak, Math.max(t + a, t + d - rel));
        g.gain.linearRampToValueAtTime(0, t + d);
        g.connect(out);
        return g;
    }
    lp(f, q = 0.7) { const b = this.ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; b.connect(this.out); return b; }
    hit(k, t, vol, rate = 1, v = 0) {
        const b = this.buf(k, v);
        if (!b)
            return;
        const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
        s.buffer = b;
        s.playbackRate.value = rate;
        g.gain.value = vol;
        s.connect(g);
        g.connect(this.out);
        s.start(t);
    }
    play(n, t) {
        const bar = Math.floor(n / 16) % 8, s = n % 16, loop = Math.floor(n / 128), [root, third] = CH[bar], title = this.mode === 'titul';
        if (s === 0)
            this.lvl += (this.heat - this.lvl) * (this.heat > this.lvl ? 0.75 : 0.3);
        const L = title ? 0.24 : this.lvl;
        /* Pad: slow, dark, always there */
        if (s === 0) {
            const f = this.lp(420 + L * 700 + (title ? 260 : 0), 0.9), d = S16 * 16 + 0.7, k = title ? 0.05 : 0.034 + L * 0.014;
            for (const [m, det] of [[root - 12, -6], [root - 12, 7], [root + third - 12, 4], [root - 5, -8], [root, 5]])
                this.osc('sawtooth', hz(m), t, d, this.amp(t, 0.9, k, d, 0.7, f), det);
            this.osc('sine', hz(root - 12), t, d, this.amp(t, 0.5, 0.085, d, 0.6, this.out));
        }
        /* Steel */
        if (title ? s === 8 && bar % 2 === 1 : L < 0.3 ? s === 8 && bar % 4 === 3 : [0, 6, 12].includes(s) && bar % 2 === 1)
            this.hit('kovadlina', t, title ? 0.2 : 0.15 + L * 0.15, Math.pow(2, root / 12), bar % 4 === 3 ? 1 : 0);
        if (title) {
            if (s === 0 && bar % 2 === 0)
                this.hit('tom', t, 0.42, 0.7);
            if (loop % 2 === 1 || loop === 0)
                this.lead(bar * 16 + s, t, 0.052);
            return;
        }
        /* Pulse of the bass: 3 + 3 + 2 */
        if (L > 0.1) {
            const on = L > 0.45 ? s % 2 === 0 : [0, 3, 6, 8, 11, 14].includes(s);
            if (on) {
                const f = this.lp(180, 5), ac = s === 0 || s === 6 || s === 12 ? 1 : 0.62;
                f.frequency.setValueAtTime(240 + L * 900 * ac, t);
                f.frequency.exponentialRampToValueAtTime(120, t + S16 * 1.6);
                const g = this.amp(t, 0.006, (0.1 + L * 0.1) * ac, S16 * 1.8, S16, f);
                this.osc('sawtooth', hz(root - 12), t, S16 * 1.8, g);
                this.osc('square', hz(root - 24), t, S16 * 1.8, g, 9);
            }
        }
        /* Drums */
        if (L > 0.28) {
            const k = 0.35 + L * 0.35;
            if (s === 0 || s === 10 || (L > 0.6 && (s === 6 || s === 3)))
                this.hit('kopak', t, k * (s === 0 ? 1 : 0.8));
            if (s === 4 || s === 12)
                this.hit('rana', t, k * 0.7);
            if (L > 0.42 && s % 2 === 0)
                this.hit('sykot', t, 0.1 + (s % 4 === 2 ? 0.08 : 0));
            if (bar % 4 === 3 && s >= 10 && s % 2 === 0)
                this.hit('tom', t, k * 0.75, 1.3 - (s - 10) * 0.09);
        }
        /* Ostinato and horns in the thick of it */
        if (L > 0.55 && s % 2 === 0) {
            const f = this.lp(900 + L * 1100, 2), m = OST[(s / 2) % 8];
            this.osc('square', hz(root + m), t, S16 * 1.5, this.amp(t, 0.005, 0.022 + L * 0.012, S16 * 1.5, S16, f));
        }
        if (L > 0.62 && loop % 2 === 0)
            this.lead(bar * 16 + s, t, 0.03 + L * 0.022);
    }
    /** Brass-like voice for the theme. */
    lead(at, t, vol) {
        for (const [p, m, d] of THEME)
            if (p === at) {
                const f = this.lp(500, 1.2), len = d * S16 * 0.96;
                f.frequency.setValueAtTime(420, t);
                f.frequency.linearRampToValueAtTime(1500, t + Math.min(0.16, len * 0.4));
                f.frequency.linearRampToValueAtTime(800, t + len);
                const g = this.amp(t, 0.05, vol, len, Math.min(0.12, len * 0.3), f);
                this.osc('sawtooth', hz(m), t, len, g, -5);
                this.osc('sawtooth', hz(m), t, len, g, 6);
                this.osc('sawtooth', hz(m - 12), t, len, this.amp(t, 0.05, vol * 0.8, len, Math.min(0.12, len * 0.3), f));
            }
    }
}
