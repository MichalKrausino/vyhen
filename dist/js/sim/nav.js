// Navigation: passability, clearance and shared flow fields. One field serves a whole army.
import { LIQ_Y } from './map.js';
import { clamp } from '../core/math.js';
const INF = 65535;
const DX = [1, -1, 0, 0, 1, 1, -1, -1];
const DY = [0, 0, 1, -1, 1, -1, 1, -1];
const CAP = 4;
/** Extra path cost by [size class][clearance]. Big machines prefer open ground. */
const PEN = [
    [0, 3, 0, 0, 0],
    [0, 45, 5, 0, 0],
    [0, 190, 60, 14, 0],
];
const BREACH = 90;
export const sizeClass = (r) => (r <= 0.66 ? 0 : r <= 1.05 ? 1 : 2);
export class NavGrid {
    w;
    h;
    ht;
    /** Terrain blocks movement, per class Ground/Hover/Naval/Legs. */
    tb;
    /** Distance to the nearest obstacle in cells, capped, per class. */
    clr;
    /** 0 land, 1 shallow, 2 deep. */
    liq;
    /** 0 low, 1 ground, 2 high ground, 3 peaks. */
    lvl;
    /** Largest corner height difference in the cell. */
    slope;
    /** Id of the building on the cell. */
    occ;
    occT;
    gate;
    ver = 1;
    budget = 0;
    fields = new Map();
    head = new Int32Array(256);
    next;
    cell;
    /** Results of trace(). */
    tx = 0;
    ty = 0;
    block = 0;
    constructor(map) {
        const n = map.w * map.h;
        this.w = map.w;
        this.h = map.h;
        this.ht = map.ht;
        this.tb = [0, 1, 2, 3].map(() => new Uint8Array(n));
        this.clr = [0, 1, 2, 3].map(() => new Uint8Array(n));
        this.liq = new Uint8Array(n);
        this.lvl = new Uint8Array(n);
        this.slope = new Float32Array(n);
        this.occ = new Int32Array(n);
        this.occT = new Int8Array(n).fill(-1);
        this.gate = new Uint8Array(n);
        this.next = new Int32Array(n * 2);
        this.cell = new Int32Array(n * 2);
        this.terrain(0, 0, this.w - 1, this.h - 1);
    }
    /** Re-derive passability from heights in a rectangle of cells. */
    terrain(x0, y0, x1, y1) {
        const { w, h, ht } = this, W = w + 1;
        x0 = Math.max(0, x0);
        y0 = Math.max(0, y0);
        x1 = Math.min(w - 1, x1);
        y1 = Math.min(h - 1, y1);
        for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) {
                const i = y * w + x, a = ht[y * W + x], b = ht[y * W + x + 1], c = ht[(y + 1) * W + x], d = ht[(y + 1) * W + x + 1];
                const lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d), av = (a + b + c + d) / 4;
                const s = Math.max(Math.abs(a - b), Math.abs(c - d), Math.abs(a - c), Math.abs(b - d));
                this.slope[i] = s;
                this.liq[i] = hi < LIQ_Y - 0.1 ? 2 : av < LIQ_Y ? 1 : 0;
                this.lvl[i] = av > 3.4 ? 3 : av > 1.3 ? 2 : av > LIQ_Y - 0.1 ? 1 : 0;
                const rim = x < 1 || y < 1 || x >= w - 1 || y >= h - 1;
                const steep = s > 0.62, wet = this.liq[i] > 0;
                this.tb[0 /* Nav.Ground */][i] = rim || steep || wet ? 1 : 0;
                this.tb[1 /* Nav.Hover */][i] = rim || (steep && !(wet || lo < LIQ_Y)) ? 1 : 0;
                this.tb[2 /* Nav.Naval */][i] = rim || !wet ? 1 : 0;
                this.tb[3 /* Nav.Legs */][i] = rim || wet || s > 2.1 || av > 3.9 ? 1 : 0;
            }
        this.clearance(x0, y0, x1, y1);
    }
    clearance(x0, y0, x1, y1) {
        const { w, h, occ } = this;
        x0 = Math.max(0, x0 - CAP);
        y0 = Math.max(0, y0 - CAP);
        x1 = Math.min(w - 1, x1 + CAP);
        y1 = Math.min(h - 1, y1 + CAP);
        for (let c = 0; c < 4; c++) {
            const tb = this.tb[c], v = this.clr[c];
            for (let y = y0; y <= y1; y++)
                for (let x = x0; x <= x1; x++) {
                    const i = y * w + x;
                    v[i] = tb[i] || occ[i] ? 0 : CAP;
                }
            for (let y = y0; y <= y1; y++)
                for (let x = x0; x <= x1; x++) {
                    const i = y * w + x;
                    if (v[i] === 0)
                        continue;
                    let m = v[i] - 1;
                    if (x === 0 || y === 0 || x === w - 1)
                        m = 0;
                    else
                        m = Math.min(m, v[i - 1], v[i - w - 1], v[i - w], v[i - w + 1]);
                    v[i] = m + 1;
                }
            for (let y = y1; y >= y0; y--)
                for (let x = x1; x >= x0; x--) {
                    const i = y * w + x;
                    if (v[i] === 0)
                        continue;
                    let m = v[i] - 1;
                    if (x === w - 1 || y === h - 1 || x === 0)
                        m = 0;
                    else
                        m = Math.min(m, v[i + 1], v[i + w + 1], v[i + w], v[i + w - 1]);
                    v[i] = m + 1;
                }
        }
        this.ver++;
    }
    occupy(x, y, w, h, id, team, gate) {
        for (let j = y; j < y + h; j++)
            for (let i = x; i < x + w; i++) {
                const c = j * this.w + i;
                this.occ[c] = id;
                this.occT[c] = id ? team : -1;
                this.gate[c] = id && gate ? 1 : 0;
            }
        this.clearance(x, y, x + w - 1, y + h - 1);
    }
    height(x, y) {
        const W = this.w + 1;
        x = clamp(x, 0, this.w - 0.001);
        y = clamp(y, 0, this.h - 0.001);
        const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, i = yi * W + xi, t = this.ht;
        return (t[i] * (1 - fx) + t[i + 1] * fx) * (1 - fy) + (t[i + W] * (1 - fx) + t[i + W + 1] * fx) * fy;
    }
    /** Can a unit of this class stand here? Enemy and own buildings block, own gates do not. */
    free(x, y, cls, team) {
        const X = Math.floor(x), Y = Math.floor(y);
        if (X < 1 || Y < 1 || X >= this.w - 1 || Y >= this.h - 1)
            return false;
        const i = Y * this.w + X;
        if (this.tb[cls][i])
            return false;
        return this.occ[i] === 0 || (this.gate[i] === 1 && this.occT[i] === team);
    }
    /** Nearest free cell centre, or null. */
    nearest(x, y, cls, team, max, minClr = 1) {
        const X = Math.floor(x), Y = Math.floor(y), { w, h } = this, clr = this.clr[cls];
        for (let r = 0; r <= max; r++) {
            let best = 1e9, bx = -1, by = -1;
            for (let j = -r; j <= r; j++)
                for (let i = -r; i <= r; i++) {
                    if (Math.max(Math.abs(i), Math.abs(j)) !== r)
                        continue;
                    const a = X + i, b = Y + j;
                    if (a < 1 || b < 1 || a >= w - 1 || b >= h - 1 || clr[b * w + a] < minClr)
                        continue;
                    const dx = a + 0.5 - x, dy = b + 0.5 - y, d = dx * dx + dy * dy;
                    if (d < best) {
                        best = d;
                        bx = a;
                        by = b;
                    }
                }
            if (bx >= 0)
                return { x: bx + 0.5, y: by + 0.5 };
        }
        return null;
    }
    /** Is the straight line passable with enough room for the unit? */
    clear(x0, y0, x1, y1, cls, size, team) {
        const dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy), n = Math.ceil(l / 0.45);
        const tb = this.tb[cls], clr = this.clr[cls], { w, occ, gate, occT } = this;
        let last = -1;
        for (let k = 1; k <= n; k++) {
            const X = Math.floor(x0 + (dx * k) / n), Y = Math.floor(y0 + (dy * k) / n);
            if (X < 1 || Y < 1 || X >= w - 1 || Y >= this.h - 1)
                return false;
            const i = Y * w + X;
            if (i === last)
                continue;
            last = i;
            if (tb[i])
                return false;
            if (occ[i]) {
                if (gate[i] && occT[i] === team)
                    continue;
                return false;
            }
            if (size > 0 && clr[i] <= size && k < n - 2 && k > 3)
                return false;
        }
        return true;
    }
    newTick() {
        this.budget = 3;
    }
    /** Flow field towards a cell, or towards a whole rectangle (a building). Null when the budget is used up. */
    field(x, y, cls, size, team, tick, rw = 0, rh = 0) {
        x = clamp(Math.floor(x), 1, this.w - 2);
        y = clamp(Math.floor(y), 1, this.h - 2);
        if (rw === 0) {
            const i = y * this.w + x;
            if (this.tb[cls][i] || (this.occ[i] && this.occT[i] === team && !this.gate[i])) {
                const p = this.nearest(x + 0.5, y + 0.5, cls, team, 14);
                if (!p)
                    return null;
                x = Math.floor(p.x);
                y = Math.floor(p.y);
            }
        }
        const key = `${x},${y},${cls},${size},${team},${rw},${rh}`;
        let f = this.fields.get(key);
        if (f) {
            f.used = tick;
            if (f.ver !== this.ver && tick - f.t > 50 && this.budget > 0)
                this.compute(f, tick);
            return f;
        }
        if (this.budget <= 0)
            return null;
        if (this.fields.size >= 56) {
            let old = null;
            for (const g of this.fields.values())
                if (!old || g.used < old.used)
                    old = g;
            this.fields.delete(old.key);
            f = { ...old, key, x, y, cls, size, team, w: rw, h: rh, used: tick };
        }
        else
            f = { key, cls, size, team, x, y, w: rw, h: rh, dist: new Uint16Array(this.w * this.h), ver: 0, t: 0, used: tick };
        this.fields.set(key, f);
        this.compute(f, tick);
        return f;
    }
    compute(f, tick) {
        this.budget--;
        const { w, h, occ, occT, gate, head, next, cell } = this;
        const { dist, team } = f, tb = this.tb[f.cls], clr = this.clr[f.cls], pen = PEN[f.size];
        dist.fill(INF);
        head.fill(-1);
        let pool = 0, spare = -1, live = 0, cur = 0;
        const cap = next.length;
        const push = (i, d) => {
            let q;
            if (spare >= 0) {
                q = spare;
                spare = next[q];
            }
            else if (pool < cap)
                q = pool++;
            else
                return;
            cell[q] = i;
            next[q] = head[d & 255];
            head[d & 255] = q;
            live++;
        };
        if (f.w > 0) {
            for (let j = f.y; j < f.y + f.h; j++)
                for (let i = f.x; i < f.x + f.w; i++) {
                    dist[j * w + i] = 0;
                    push(j * w + i, 0);
                }
        }
        else {
            dist[f.y * w + f.x] = 0;
            push(f.y * w + f.x, 0);
        }
        while (live > 0) {
            const q = head[cur & 255];
            if (q < 0) {
                cur++;
                continue;
            }
            head[cur & 255] = next[q];
            next[q] = spare;
            spare = q;
            live--;
            const i = cell[q];
            if (dist[i] !== cur)
                continue;
            const x = i % w, y = (i - x) / w;
            if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1)
                continue;
            for (let k = 0; k < 8; k++) {
                const j = i + DX[k] + DY[k] * w;
                if (tb[j])
                    continue;
                let c = k < 4 ? 10 : 14;
                if (occ[j]) {
                    if (occT[j] === team) {
                        if (!gate[j])
                            continue;
                        c += 4;
                    }
                    else
                        c += BREACH;
                }
                else
                    c += pen[clr[j]];
                if (k >= 4) {
                    const a = i + DX[k], b = i + DY[k] * w;
                    if (tb[a] || tb[b] || occ[a] || occ[b])
                        continue;
                }
                const d = cur + c;
                if (d < dist[j] && d < INF) {
                    dist[j] = d;
                    push(j, d);
                }
            }
        }
        f.ver = this.ver;
        f.t = tick;
    }
    /** Follow the field from a position as far as there is a clear line. Result in tx, ty; block = enemy building in the way. */
    trace(f, x, y) {
        const { w, occ, occT } = this, dist = f.dist;
        let X = Math.floor(x), Y = Math.floor(y), i = Y * w + X;
        this.block = 0;
        if (dist[i] === INF) {
            // Standing in a blocked cell: walk to the closest cell that knows the way.
            let best = INF, bx = -1, by = -1;
            for (let r = 1; r <= 3 && bx < 0; r++)
                for (let b = -r; b <= r; b++)
                    for (let a = -r; a <= r; a++) {
                        const u = X + a, v = Y + b;
                        if (u < 1 || v < 1 || u >= w - 1 || v >= this.h - 1)
                            continue;
                        const d = dist[v * w + u];
                        if (d < best) {
                            best = d;
                            bx = u;
                            by = v;
                        }
                    }
            if (bx < 0)
                return false;
            this.tx = bx + 0.5;
            this.ty = by + 0.5;
            return true;
        }
        this.tx = X + 0.5;
        this.ty = Y + 0.5;
        let first = true;
        for (let s = 0; s < 14; s++) {
            let bd = dist[i], bk = -1;
            for (let k = 0; k < 8; k++) {
                const j = i + DX[k] + DY[k] * w, d = dist[j];
                if (d >= bd)
                    continue;
                if (k >= 4) {
                    const a = i + DX[k], b = i + DY[k] * w;
                    if (dist[a] === INF || dist[b] === INF || occ[a] || occ[b])
                        continue;
                }
                bd = d;
                bk = k;
            }
            if (bk < 0)
                break;
            X += DX[bk];
            Y += DY[bk];
            i = Y * w + X;
            if (occ[i] && occT[i] !== f.team && (f.w === 0 || dist[i] > 0)) {
                if (first || Math.abs(X + 0.5 - x) + Math.abs(Y + 0.5 - y) < 3.2)
                    this.block = occ[i];
                break;
            }
            if (!first && !this.clear(x, y, X + 0.5, Y + 0.5, f.cls, f.size, f.team))
                break;
            this.tx = X + 0.5;
            this.ty = Y + 0.5;
            first = false;
            if (dist[i] === 0)
                break;
        }
        return true;
    }
    distAt(f, x, y) {
        return f.dist[Math.floor(clamp(y, 0, this.h - 1)) * this.w + Math.floor(clamp(x, 0, this.w - 1))];
    }
    /** Forget all fields. Both players do this after loading a snapshot, so they stay identical. */
    reset() {
        this.fields.clear();
    }
}
