// Minimap: painted terrain, fog, everybody on it, the current view and pings. The terrain picture also serves the set-up screen.
import { COLORS, LOOKS, css, rgb } from '../render/looks.js';
import { LIQ_Y, SLAG_BIOME } from '../sim/map.js';
/** Terrain picture, k pixels per cell. */
export function paintMap(m, k = 2) {
    const c = document.createElement('canvas'), W = m.w * k, H = m.h * k;
    c.width = W;
    c.height = H;
    const g = c.getContext('2d'), im = g.createImageData(W, H), L = LOOKS[m.cfg.biome], sw = m.w + 1;
    const C = L.c.map(h => rgb(h)), slag = SLAG_BIOME[m.cfg.biome];
    const at = (x, y) => {
        const i = Math.min(m.w - 1, Math.max(0, Math.floor(x))), j = Math.min(m.h - 1, Math.max(0, Math.floor(y))), a = x - i, b = y - j, o = j * sw + i;
        return (m.ht[o] * (1 - a) + m.ht[o + 1] * a) * (1 - b) + (m.ht[o + sw] * (1 - a) + m.ht[o + sw + 1] * a) * b;
    };
    for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
            const X = (x + 0.5) / k, Y = (y + 0.5) / k, h = at(X, Y), dx = at(X + 0.7, Y) - at(X - 0.7, Y), dy = at(X, Y + 0.7) - at(X, Y - 0.7);
            const slope = Math.min(1, Math.hypot(dx, dy) * 0.6), lit = Math.max(0.45, Math.min(1.6, 1 + (dx + dy) * -0.16 + Math.max(0, h) * 0.09));
            let c0, c1, t;
            if (h < LIQ_Y) {
                const e = Math.min(1, (LIQ_Y - h) * 1.1);
                if (slag) {
                    c0 = [1, 0.62, 0.2];
                    c1 = [0.62, 0.2, 0.06];
                }
                else {
                    c0 = [0.24, 0.5, 0.52];
                    c1 = [C[6][0] + 0.03, C[6][1] + 0.05, C[6][2] + 0.07];
                }
                t = e;
            }
            else {
                c0 = C[1];
                c1 = slope > 0.4 ? C[3] : C[0];
                t = slope > 0.4 ? slope : 0.35 + ((Math.imul(x * 7 + y * 131, 2654435) >>> 24) & 15) / 60;
            }
            const o = (y * W + x) * 4, s = h < LIQ_Y ? 1 : lit;
            for (let i = 0; i < 3; i++)
                im.data[o + i] = Math.min(255, (c0[i] + (c1[i] - c0[i]) * t) * s * 255);
            im.data[o + 3] = 255;
        }
    g.putImageData(im, 0, 0);
    return c;
}
export class Minimap {
    cv;
    w;
    team;
    base;
    fog = document.createElement('canvas');
    fd;
    pings = [];
    time = 0;
    constructor(cv, w, team) {
        this.cv = cv;
        this.w = w;
        this.team = team;
        this.fog.width = w.map.w;
        this.fog.height = w.map.h;
        this.fd = this.fog.getContext('2d').createImageData(w.map.w, w.map.h);
        this.terrain();
    }
    terrain() { this.base = paintMap(this.w.map, 2); }
    ping(x, y, c) { this.pings.push({ x, y, t: this.time, c }); if (this.pings.length > 8)
        this.pings.shift(); }
    /** Map position under a point of the element. */
    at(e) {
        const r = this.cv.getBoundingClientRect();
        return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * this.w.map.w, y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * this.w.map.h };
    }
    draw(cam, dt, open, gates) {
        this.time += dt;
        const { w, cv } = this, css0 = cv.clientWidth, q = Math.min(2, devicePixelRatio || 1), n = Math.max(32, Math.round(css0 * q));
        if (cv.width !== n)
            cv.width = cv.height = n;
        const g = cv.getContext('2d'), k = n / w.map.w, T = this.team, bit = 1 << T;
        g.imageSmoothingEnabled = true;
        g.drawImage(this.base, 0, 0, n, n);
        /* Resources */
        const exp = w.fog.exp[T], W = w.map.w, known = (x, y) => open || exp[Math.floor(y) * W + Math.floor(x)] > 0;
        g.fillStyle = '#ffe2ad';
        w.map.ores.forEach((o, i) => { if (!w.oreUse[i] && known(o.x, o.y))
            g.fillRect(o.x * k - q, o.y * k - q, 2 * q, 2 * q); });
        /* Fog */
        if (!open && w.cfg.fog) {
            const d = this.fd.data, vis = w.fog.vis[T];
            for (let i = 0; i < vis.length; i++) {
                d[i * 4] = 14;
                d[i * 4 + 1] = 12;
                d[i * 4 + 2] = 11;
                d[i * 4 + 3] = vis[i] ? 0 : exp[i] ? 96 : 205;
            }
            this.fog.getContext('2d').putImageData(this.fd, 0, 0);
            g.drawImage(this.fog, 0, 0, n, n);
        }
        /* Everybody: buildings as squares, machines as dots, giants large */
        for (const pass of [0, 1])
            for (const e of w.ents) {
                if (e.def.b !== (pass === 0) || (!open && !(e.seen & bit) && !(e.def.b && e.known & bit)))
                    continue;
                if (e.def.wall && e.team !== T)
                    continue;
                g.fillStyle = COL[w.players[e.owner].color];
                if (e.def.b) {
                    const s = Math.max(e.def.wall ? 1 : 2.4 * q, e.def.w * k);
                    g.fillRect(e.x * k - s / 2, e.y * k - s / 2, s, s);
                }
                else {
                    const s = (e.def.giant ? 3.6 : e.def.tier > 1 ? 1.7 : 1.35) * q;
                    g.beginPath();
                    g.arc(e.x * k, e.y * k, s, 0, 7);
                    g.fill();
                    if (e.def.giant) {
                        g.strokeStyle = '#fff4dc';
                        g.lineWidth = q;
                        g.stroke();
                    }
                }
            }
        if (gates)
            for (const p of gates) {
                const a = 0.55 + 0.45 * Math.sin(this.time * 5);
                g.fillStyle = `rgb(255 96 48 / ${a})`;
                g.beginPath();
                g.arc(p.x * k, p.y * k, 4.5 * q, 0, 7);
                g.fill();
            }
        /* Current view */
        const c = cam.corners();
        g.strokeStyle = '#fff4dc';
        g.lineWidth = 1.25 * q;
        g.beginPath();
        for (const p of c)
            g.lineTo(p.x * k, p.y * k);
        g.closePath();
        g.stroke();
        this.pings = this.pings.filter(p => this.time - p.t < 3.2);
        for (const p of this.pings) {
            const a = (this.time - p.t) % 0.8 / 0.8;
            g.strokeStyle = p.c;
            g.globalAlpha = 1 - a;
            g.lineWidth = 2 * q;
            g.beginPath();
            g.arc(p.x * k, p.y * k, (3 + a * 12) * q, 0, 7);
            g.stroke();
            g.globalAlpha = 1;
        }
    }
}
const COL = COLORS.map(c => css(c.hex));
