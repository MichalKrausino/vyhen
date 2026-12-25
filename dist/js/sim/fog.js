const SPAN = [];
for (let r = 0; r <= 40; r++) {
    const a = [];
    for (let y = -r; y <= r; y++) {
        let x = 0;
        while ((x + 1) * (x + 1) + y * y <= r * r + r * 0.6)
            x++;
        a.push(x);
    }
    SPAN.push(a);
}
export class Fog {
    w;
    h;
    on;
    vis = [];
    exp = [];
    /** Bumped whenever a team's picture changes. */
    ver = [];
    constructor(w, h, teams, on) {
        this.w = w;
        this.h = h;
        this.on = on;
        for (let i = 0; i < teams; i++) {
            this.vis.push(new Uint8Array(w * h).fill(on ? 0 : 1));
            this.exp.push(new Uint8Array(w * h).fill(on ? 0 : 1));
            this.ver.push(1);
        }
    }
    stamp(w, team, x, y, r, lvl) {
        const vis = this.vis[team], exp = this.exp[team], L = w.nav.lvl, W = this.w, H = this.h;
        const cx = Math.floor(x), cy = Math.floor(y), R = Math.min(40, Math.round(r)), sp = SPAN[R];
        for (let j = -R; j <= R; j++) {
            const Y = cy + j;
            if (Y < 0 || Y >= H)
                continue;
            const s = sp[j + R], x0 = Math.max(0, cx - s), x1 = Math.min(W - 1, cx + s);
            for (let i = Y * W + x0, e = Y * W + x1; i <= e; i++)
                if (L[i] <= lvl || (j >= -1 && j <= 1 && i - Y * W - cx <= 1 && i - Y * W - cx >= -1)) {
                    vis[i] = 1;
                    exp[i] = 1;
                }
        }
    }
    update(w, tick) {
        if (!this.on) {
            for (const e of w.ents) {
                e.seen = 255;
                e.known = 255;
            }
            return;
        }
        const slot = tick % 4;
        for (let t = slot; t < this.vis.length; t += 4) {
            if (!w.players.some(p => p.team === t))
                continue;
            const vis = this.vis[t], bit = 1 << t, W = this.w;
            vis.fill(0);
            for (const e of w.ents) {
                if (e.team !== t || e.dead)
                    continue;
                const c = Math.floor(e.y) * W + Math.floor(e.x), high = e.def.eye || e.def.nav === 4 /* Nav.Air */;
                this.stamp(w, t, e.x, e.y, e.build < 1 ? 3 : e.def.vision, high ? 9 : w.nav.lvl[c]);
            }
            for (const z of w.zones)
                if (z.team === t && (z.k === 'druzice' || z.k === 'palba' || z.k === 'nalet' || z.k === 'emp'))
                    this.stamp(w, t, z.x, z.y, z.r + (z.k === 'druzice' ? 0 : 2), 9);
            this.ver[t]++;
            for (const e of w.ents) {
                if (e.team === t) {
                    e.seen |= bit;
                    continue;
                }
                let v = vis[Math.floor(e.y) * W + Math.floor(e.x)];
                if (!v && e.def.b && e.def.w > 1)
                    v = vis[e.by * W + e.bx] | vis[e.by * W + e.bx + e.def.w - 1] | vis[(e.by + e.def.h - 1) * W + e.bx] | vis[(e.by + e.def.h - 1) * W + e.bx + e.def.w - 1];
                if (v) {
                    e.seen |= bit;
                    e.known |= bit;
                }
                else
                    e.seen &= ~bit;
            }
        }
    }
}
