// Turns the state of the game world into draw calls. Purely visual, never touches the simulation.
import { fbm, vnoise } from '../core/math.js';
import { DEFS, KEY, TPS } from '../sim/defs.js';
import { LIQ_Y } from '../sim/map.js';
import { CARDS } from '../sim/doctrine.js';
import { SUN_R, SUN_T } from '../sim/supers.js';
import { Fx } from './fx.js';
import { iconOf } from './icons.js';
import { model } from './kit.js';
import './units.js';
import './giants.js';
import './buildings.js';
import { COLORS, lin, rgb } from './looks.js';
/** Chimneys: forward, height, right, size. Factories smoke only while they work. */
const SMOKE = {
    velitelstvi: [[-1.45, 2.0, 1.2, 0.5]], dul3: [[-0.66, 2.05, 0.62, 0.45]], parni: [[-0.5, 2.05, 0.42, 0.55], [-0.5, 2.05, -0.42, 0.55]],
    tavirna: [[-1.05, 2.6, 0.9, 0.6], [-0.5, 2.2, 1.0, 0.5]], dilna: [[-1.62, 2.05, 1.2, 0.5]], strojirna: [[-1.62, 2.45, 1.2, 0.55], [-1.5, 2.7, -1.2, 0.5]],
    zbrojovka: [[-1.62, 2.9, 1.2, 0.6], [-1.62, 2.9, 0.7, 0.6], [-1.5, 2.9, -1.2, 0.5]], kolosarna: [[-2.6, 4.75, 0.9, 0.9], [-2.6, 5.35, 0, 1.0], [-2.6, 4.75, -0.9, 0.9]],
    lodenice: [[-1.6, 1.85, 1.3, 0.5]], pristav: [[-1.6, 2.2, 1.3, 0.55], [-1.6, 2.3, -1.3, 0.55]], kancelar: [[-1.05, 1.75, -0.9, 0.35]],
    svarog: [[-1.75, 3.65, 0.95, 0.8], [-1.75, 3.65, -0.95, 0.8], [-1.2, 3.05, 1.18, 0.6], [-1.2, 3.05, -1.18, 0.6]], triglav: [[-1.15, 4.0, 0.62, 0.4], [-1.15, 4.0, -0.62, 0.4]],
    radegast: [[-2.0, 1.9, 0.68, 0.4], [-2.0, 1.9, -0.68, 0.4]], vodnik: [[-1.2, 2.25, 0.7, 0.4], [-1.2, 2.25, -0.7, 0.4]], sumec: [[-0.34, 1.25, 0, 0.45]], jeseter: [[-0.72, 0.85, 0, 0.3]],
    kovadlina: [[-0.86, 0.9, 0.34, 0.2]], perlik: [], bagr: [[-0.6, 1.05, 0.26, 0.2]],
};
const STEAM = { geo: [0, 1.75, 0, 0.7], fuze: [0, 2.6, 0, 0.5] };
const WORKS = new Set(['dilna', 'strojirna', 'zbrojovka', 'kolosarna', 'lodenice', 'pristav', 'kancelar']);
const M12 = () => new Float32Array(12);
export class Scene {
    r;
    cam;
    w;
    fx;
    vis = new Map();
    mid = new Map();
    props = [];
    mats = Array.from({ length: 48 }, M12);
    fowCur = new Float32Array(0);
    fowOut = new Uint8Array(0);
    fowT = 0;
    slowT = 0;
    time = 0;
    /** Show everything (menu scenes, spectators). */
    open = false;
    x0 = 0;
    x1 = 0;
    z0 = 0;
    z1 = 0;
    constructor(r, cam) {
        this.r = r;
        this.cam = cam;
        this.fx = new Fx(r, cam);
    }
    /** Mesh ids of a model, uploading it on first use. */
    ids(key) {
        let a = this.mid.get(key);
        if (!a) {
            a = [];
            for (const p of model(key).parts)
                a.push(this.r.addPart(p.g));
            this.mid.set(key, a);
        }
        return a;
    }
    setWorld(w) {
        this.w = w;
        this.vis.clear();
        const { map } = w, r = this.r;
        r.setMap(map.w, map.h, map.ht, map.cfg.biome, w.slag, map.cfg.seed);
        this.fowCur = new Float32Array(map.w * map.h * 2);
        this.fowOut = new Uint8Array(map.w * map.h * 2);
        this.fx.later.length = this.fx.lamps.length = this.fx.rays.length = this.fx.chunks.length = 0;
        this.fx.chunkMeshes = [this.ids('chunk')[0]];
        const L = r.look, s = lin(L.c[1], 0.95), k = lin(L.c[3], 1);
        this.fx.dustC = [s[0], s[1], s[2]];
        this.fx.smokeC = [0.05 + k[0] * 0.6, 0.045 + k[1] * 0.6, 0.042 + k[2] * 0.6];
        this.scatter();
        // A tile of bare rock colour for the loose stones.
        for (const e of w.ents)
            this.look(e).heat = 0;
    }
    /** Rocks, scrap and ruins. Decoration only: they never block anything. */
    scatter() {
        const { map, nav } = this.w, n = map.w, S = map.cfg.seed;
        this.props = [];
        let q = S * 7 + 11;
        const rnd = () => { q = (Math.imul(q, 1103515245) + 12345) & 0x7fffffff; return q / 0x7fffffff; };
        const busy = [...map.ores.map(o => ({ ...o, r: 2.2 })), ...map.vents.map(o => ({ ...o, r: 2.6 })), ...map.spawns.map(o => ({ ...o, r: 7 }))];
        const add = (key, x, z, s, sink = 0) => {
            this.props.push({ ids: this.ids(key), x, z, h: this.r.sample(x, z) - sink, a: rnd() * 6.28, s, sh: 0.8 + rnd() * 0.5, r: s, occ: false });
        };
        const N = Math.round((n * n) / 26);
        for (let i = 0; i < N; i++) {
            const x = 2 + rnd() * (n - 4), z = 2 + rnd() * (n - 4), c = Math.floor(z) * n + Math.floor(x);
            if (nav.liq[c] || busy.some(b => (b.x - x) ** 2 + (b.y - z) ** 2 < b.r * b.r))
                continue;
            const steep = nav.slope[c] > 0.6, foot = !steep && nav.clr[0][c] <= 2 && nav.clr[0][c] > 0, v = rnd(), dens = vnoise(x * 0.09, z * 0.09, S + 40);
            if (steep) {
                if (v < 0.42)
                    add(v < 0.2 ? 'rockB' : 'rockA', x, z, 0.7 + rnd() * 1.1, 0.12);
            }
            else if (foot) {
                if (v < 0.5)
                    add(v < 0.2 ? 'rockC' : v < 0.36 ? 'rockA' : 'rockB', x, z, 0.35 + rnd() * 0.5, 0.05);
            }
            else if (dens > 0.62) {
                if (v < 0.055)
                    add('scrap', x, z, 0.7 + rnd() * 0.5, 0.04);
                else if (v < 0.085)
                    add('pipe', x, z, 0.7 + rnd() * 0.4, 0.12);
                else if (v < 0.105)
                    add('ruin', x, z, 0.9 + rnd() * 0.4, 0.02);
                else if (v < 0.2)
                    add('rockA', x, z, 0.16 + rnd() * 0.22, 0.02);
            }
            else if (v < 0.09)
                add(v < 0.05 ? 'rockA' : 'rockC', x, z, 0.12 + rnd() * 0.2, 0.02);
            else if (v < 0.093)
                add('pylon', x, z, 0.9 + rnd() * 0.3, 0);
        }
        for (const o of map.ores)
            this.props.push({ ids: this.ids('ore'), x: o.x, z: o.y, h: this.r.sample(o.x, o.y), a: rnd() * 6.28, s: 1.02, sh: 1, r: 0.9, occ: false });
        for (const o of map.vents)
            this.props.push({ ids: this.ids('vent'), x: o.x, z: o.y, h: this.r.sample(o.x, o.y), a: rnd() * 6.28, s: 1.1, sh: 1, r: 1.2, occ: false });
        void fbm;
    }
    look(e) {
        let v = this.vis.get(e.id);
        if (!v) {
            v = { heat: 0, tr: 0, lx: e.x, lz: e.y, nx: 0, nz: 0, roll: 0, feet: null, flash: 0, hits: new Array(24).fill(9), hi: 0, sm: Math.random(), tk: 0, du: 0, seen: 0, spin: Math.random() * 6, ph: Math.random() * 6, bob: 0 };
            this.vis.set(e.id, v);
        }
        return v;
    }
    /** Detail level for something of radius r: by the size of its parts in real pixels. */
    detail(r) { const s = this.cam.scale * this.r.scale; return s > 78 ? 0 : s * (0.6 + r * 0.55) > 21 ? 1 : 2; }
    sees(e, team) {
        return this.open || (e.seen & (1 << team)) !== 0 || (e.def.b && (e.known & (1 << team)) !== 0);
    }
    lit(team, x, z) {
        if (this.open)
            return true;
        const w = this.w.map.w, X = Math.floor(x), Z = Math.floor(z);
        return X < 0 || Z < 0 || X >= w || Z >= this.w.map.h || this.w.fog.vis[team][Z * w + X] > 0;
    }
    /* ───────────── Matrices ───────────── */
    root(o, x, h, z, yaw, nx, nz, roll) {
        const c = Math.cos(yaw), s = Math.sin(yaw);
        let ux = nx, uy = 1, uz = nz;
        let l = 1 / Math.hypot(ux, uy, uz);
        ux *= l;
        uy *= l;
        uz *= l;
        const d = c * ux + s * uz;
        let fx = c - ux * d, fy = -uy * d, fz = s - uz * d;
        l = 1 / Math.hypot(fx, fy, fz);
        fx *= l;
        fy *= l;
        fz *= l;
        let rx = fy * uz - fz * uy, ry = fz * ux - fx * uz, rz = fx * uy - fy * ux;
        if (roll) {
            const a = Math.cos(roll), b = Math.sin(roll), x1 = ux * a + rx * b, y1 = uy * a + ry * b, z1 = uz * a + rz * b;
            rx = rx * a - ux * b;
            ry = ry * a - uy * b;
            rz = rz * a - uz * b;
            ux = x1;
            uy = y1;
            uz = z1;
        }
        o[0] = fx;
        o[1] = ux;
        o[2] = rx;
        o[3] = x;
        o[4] = fy;
        o[5] = uy;
        o[6] = ry;
        o[7] = h;
        o[8] = fz;
        o[9] = uz;
        o[10] = rz;
        o[11] = z;
    }
    /** Child at a pivot, turned about axis 0=x (roll), 1=y (yaw), 2=z (pitch). */
    child(o, m, x, y, z, axis, a) {
        const c = Math.cos(a), s = Math.sin(a);
        for (let r = 0; r < 12; r += 4) {
            const p = m[r], q = m[r + 1], t = m[r + 2];
            o[r + 3] = p * x + q * y + t * z + m[r + 3];
            if (axis === 1) {
                o[r] = p * c + t * s;
                o[r + 1] = q;
                o[r + 2] = t * c - p * s;
            }
            else if (axis === 0) {
                o[r] = p;
                o[r + 1] = q * c + t * s;
                o[r + 2] = t * c - q * s;
            }
            else {
                o[r] = p * c + q * s;
                o[r + 1] = q * c - p * s;
                o[r + 2] = t;
            }
        }
    }
    put(mesh, m, team, heat, ghost, flash, dmg, seed, scroll, cut, s = 1, sy = s) {
        const d = this.r.inst(mesh, ghost > 0 || cut < 1000), o = this.r.at;
        d[o] = m[0] * s;
        d[o + 1] = m[1] * sy;
        d[o + 2] = m[2] * s;
        d[o + 3] = m[3];
        d[o + 4] = m[4] * s;
        d[o + 5] = m[5] * sy;
        d[o + 6] = m[6] * s;
        d[o + 7] = m[7];
        d[o + 8] = m[8] * s;
        d[o + 9] = m[9] * sy;
        d[o + 10] = m[10] * s;
        d[o + 11] = m[11];
        d[o + 12] = team;
        d[o + 13] = heat;
        d[o + 14] = ghost;
        d[o + 15] = flash;
        d[o + 16] = dmg;
        d[o + 17] = seed;
        d[o + 18] = scroll;
        d[o + 19] = cut;
    }
    /* ───────────── One machine ───────────── */
    drawEnt(e, a, dt, v) {
        const d = e.def, M = model(d.key), ids = this.ids(d.key), p = this.w.players[e.owner], team = p.color, r = this.r, fx = this.fx;
        const x = e.px + (e.x - e.px) * a, z = e.py + (e.y - e.py) * a;
        let h = e.pz + (e.z - e.pz) * a;
        let dd = e.dir - e.pdir;
        if (dd > Math.PI)
            dd -= Math.PI * 2;
        else if (dd < -Math.PI)
            dd += Math.PI * 2;
        const yaw = e.pdir + dd * a, px = this.cam.scale * d.r, lod = this.detail(d.r), close = this.cam.dist < 60;
        const air = d.nav === 4 /* Nav.Air */ && !d.b, spd = Math.hypot(e.vx, e.vy);
        let nx = 0, nz = 0, roll = 0;
        const mx = x - v.lx, mz = z - v.lz, moved = Math.hypot(mx, mz);
        if (moved < 3)
            v.tr += moved * (mx * Math.cos(yaw) + mz * Math.sin(yaw) >= 0 ? 1 : -1);
        v.lx = x;
        v.lz = z;
        const on = e.build >= 1 && e.emp <= 0;
        v.heat = Math.max(0, v.heat - dt * 0.24);
        v.flash = Math.max(0, v.flash - dt * 6);
        if (!d.b && !air && d.nav !== 3 /* Nav.Legs */ && d.nav !== 1 /* Nav.Hover */ && d.nav !== 2 /* Nav.Naval */) {
            const q = d.r * 0.8, nav = this.w.nav, gx = (nav.height(x - q, z) - nav.height(x + q, z)) / (2 * q), gz = (nav.height(x, z - q) - nav.height(x, z + q)) / (2 * q), k = Math.min(1, dt * 9);
            v.nx += (gx - v.nx) * k;
            v.nz += (gz - v.nz) * k;
            nx = v.nx;
            nz = v.nz;
        }
        else if (air) {
            const k = Math.min(1, dt * 5);
            if (d.plane) {
                v.roll += (Math.max(-0.85, Math.min(0.85, dd * TPS * 0.42)) - v.roll) * k;
                roll = v.roll;
            }
            else {
                v.nx += (e.vx * 0.035 - v.nx) * k;
                v.nz += (e.vy * 0.035 - v.nz) * k;
                nx = v.nx;
                nz = v.nz;
                h += Math.sin(this.time * 1.7 + v.ph) * (d.giant ? 0.1 : 0.05);
            }
        }
        else if (d.nav === 2 /* Nav.Naval */ || (d.nav === 1 /* Nav.Hover */ && !d.giant)) {
            nx = Math.sin(this.time * 1.1 + v.ph) * 0.02;
            nz = Math.cos(this.time * 0.9 + v.ph) * 0.025;
            h += Math.sin(this.time * 1.4 + v.ph) * 0.025 + (d.nav === 1 /* Nav.Hover */ ? 0.05 : 0);
        }
        if (M.legs.length) {
            this.walk(e, M, v, x, z, h, yaw, spd, dt);
            h += v.bob;
        }
        if (d.boom && d.giant && spd > 0.1 && !M.legs.length)
            h += Math.sin(v.tr * 9) * 0.015;
        const A = this.mats, R = A[0];
        this.root(R, x, h, z, yaw, nx, nz, roll);
        const dmg = e.hp < e.hpm * 0.72 && e.build >= 1 ? 1 - e.hp / (e.hpm * 0.72) : 0;
        const cut = e.build < 1 ? h + 0.05 + (d.tall * 1.12) * e.build : 1000, seed = (e.id * 0.618) % 1;
        let heat = v.heat;
        if (e.morph >= 0)
            heat = Math.max(heat, 0.16 + 0.1 * Math.sin(this.time * 5));
        const flash = e.emp > 0 || (d.power < 0 && p.eff < 0.4 && d.b) ? -1 : v.flash;
        const work = on && (!WORKS.has(d.key) || e.q.length > 0 || e.tech >= 0);
        v.spin += dt * (on ? (work ? 1 : 0.12) * (d.power < 0 ? p.eff : 1) : 0);
        for (let i = 0; i < M.parts.length; i++) {
            const q = M.parts[i], o = i === 0 && q.k === 0 /* PK.Body */ ? R : A[i], pm = q.parent >= 0 ? A[q.parent] : R;
            if (i === 0) {
                this.put(ids[0] + lod, R, team, heat, 0, flash, dmg, seed, v.tr, cut);
                continue;
            }
            switch (q.k) {
                case 0 /* PK.Body */:
                    this.put(ids[i] + lod, R, team, heat, 0, flash, dmg, seed, v.tr, cut);
                    continue;
                case 1 /* PK.Turret */: {
                    let s = e.wp[q.w];
                    if (q.alt >= 0 && !s.tgt && e.wp[q.alt].tgt)
                        s = e.wp[q.alt];
                    let t = s ? s.dir - s.pdir : 0;
                    if (t > Math.PI)
                        t -= Math.PI * 2;
                    else if (t < -Math.PI)
                        t += Math.PI * 2;
                    this.child(o, R, q.x, q.y, q.z, 1, s ? s.pdir + t * a - yaw : 0);
                    break;
                }
                case 2 /* PK.Barrel */: {
                    const s = e.wp[q.w], t = s ? (this.w.tick + a - s.last) / TPS : 9, k = t >= 0 && t < 0.5 ? (1 - t / 0.5) * (1 - t / 0.5) : 0;
                    this.child(o, pm, q.x - q.s * k, q.y, q.z, 1, 0);
                    break;
                }
                case 3 /* PK.SpinY */:
                    if (px < 7)
                        continue;
                    this.child(o, pm, q.x, q.y, q.z, 1, v.spin * q.s);
                    break;
                case 4 /* PK.SpinX */:
                    if (px < 7)
                        continue;
                    this.child(o, pm, q.x, q.y, q.z, 0, v.spin * q.s);
                    break;
                case 5 /* PK.SpinZ */:
                    if (px < 7)
                        continue;
                    this.child(o, pm, q.x, q.y, q.z, 2, v.spin * q.s);
                    break;
                case 10 /* PK.Tilt */:
                    this.child(o, pm, q.x + (d.key === 'kolosarna' ? Math.sin(v.spin * 0.5) * 1.7 : 0), q.y, q.z + (d.key === 'kolosarna' ? 0 : Math.sin(v.spin * 0.8) * q.s), 1, 0);
                    break;
                case 8 /* PK.Pump */:
                    this.child(o, R, q.x, q.y + (q.s < 0 ? (1 - e.charge) * q.s : Math.sin(v.spin * 2.4) * q.s), q.z, 1, 0);
                    break;
                case 9 /* PK.Claw */: {
                    const s = e.wp[0], t = (this.w.tick + a - s.last) / TPS, k = t < 0.4 ? Math.sin((t / 0.4) * Math.PI) : 0;
                    this.child(o, R, q.x + k * 0.5, q.y, q.z, 1, Math.sin(this.time * 0.9 + q.s) * 0.12 - q.s * k * 0.5);
                    break;
                }
                case 6 /* PK.Leg1 */:
                case 7 /* PK.Leg2 */:
                    this.legPart(o, R, M, v, q.s, q.k === 6 /* PK.Leg1 */);
                    break;
            }
            this.put(ids[i] + lod, o, team, heat, 0, flash, dmg, seed, v.tr, cut);
        }
        /* Life around it */
        if (!close && !d.giant)
            return;
        if (!d.b && !air && e.exit <= 0 && spd > 0.4) {
            v.tk += moved;
            v.du += dt;
            if (d.nav === 0 /* Nav.Ground */ && v.tk > d.r * 1.3) {
                v.tk = 0;
                r.splat(x, z, d.r * 2.05, yaw, 0, 0, 0.11);
            }
            if (v.du > 0.16 && fx.near(x, z)) {
                v.du = 0;
                const bx = x - Math.cos(yaw) * d.r, bz = z - Math.sin(yaw) * d.r, wet = this.w.nav.height(x, z) < LIQ_Y;
                if (wet && !this.w.slag) {
                    for (const s of [1, -1])
                        r.emit(5, bx - Math.sin(yaw) * d.r * 0.4 * s, LIQ_Y + 0.05, bz + Math.cos(yaw) * d.r * 0.4 * s, -Math.sin(yaw) * s * 0.3, 0.05, Math.cos(yaw) * s * 0.3, 1.3, d.r * 0.25, d.r * 0.8, 0.55, 0.6, 0.62, 1.5, 0, 0);
                }
                else if (d.nav === 0 /* Nav.Ground */ && this.cam.dist < 45) {
                    const c = fx.dustC;
                    r.emit(5, bx, h + 0.12, bz, -e.vx * 0.12, 0.25, -e.vy * 0.12, 0.9, d.r * 0.3, d.r * 1.0, c[0], c[1], c[2], 1.4, 0, 0.4);
                }
            }
        }
        v.sm += dt;
        if (v.sm > 0.13 && fx.near(x, z)) {
            v.sm = 0;
            const S = SMOKE[d.key], c = fx.smokeC, cs = Math.cos(yaw), sn = Math.sin(yaw);
            if (S && work && this.cam.dist < 80)
                for (const q of S)
                    if (Math.random() < (d.b ? 0.55 : 0.35 + spd * 0.2)) {
                        const k = 0.7 + Math.random() * 0.5;
                        r.emit(0, x + q[0] * cs - q[2] * sn, h + q[1], z + q[0] * sn + q[2] * cs, 0.1, 0.75 + Math.random() * 0.4, 0, 2.2 + Math.random() * 1.6, q[3] * 0.36, q[3] * 1.6, c[0] * k * 1.7, c[1] * k * 1.7, c[2] * k * 1.7, 0.25, -0.02, 1);
                    }
            const T = STEAM[d.key];
            if (T && on && Math.random() < 0.7)
                r.emit(5, x + T[0] * cs - T[2] * sn, h + T[1], z + T[0] * sn + T[2] * cs, 0.1, 1.1, 0, 2.2, T[3] * 0.4, T[3] * 1.9, 0.62, 0.62, 0.64, 0.3, 0, 1);
            if (dmg > 0.25) {
                const w2 = d.b ? d.w * 0.3 : d.r * 0.4, k = 0.5 + Math.random() * 0.5;
                if (Math.random() < 0.35 + dmg * 0.5)
                    r.emit(0, x + (Math.random() - 0.5) * w2 * 2, h + d.tall * 0.6, z + (Math.random() - 0.5) * w2 * 2, 0, 0.9, 0, 1.6 + dmg, w2 * 0.5, w2 * 1.6, 0.05 * k, 0.045 * k, 0.042 * k, 0.4, 0, 1);
                if (dmg > 0.55)
                    for (let i = 0; i < (d.b ? 3 : 1); i++)
                        r.emit(1, x + (Math.random() - 0.5) * w2 * 2.4, h + d.tall * (0.4 + Math.random() * 0.3), z + (Math.random() - 0.5) * w2 * 2.4, 0, 1.0, 0, 0.5 + Math.random() * 0.3, w2 * 0.35, w2 * 0.9, 1, 1, 1, 0.5, -0.4);
            }
            if (e.build < 1 && Math.random() < 0.6) {
                const g = d.w * 0.42;
                fx.sparks(x + (Math.random() - 0.5) * g * 2, cut, z + (Math.random() - 0.5) * g * 2, 3, 1.4, [3, 1.4, 0.4]);
            }
            if (e.emp > 0) {
                const g = d.b ? d.w * 0.4 : d.r * 0.7;
                for (let i = 0; i < 2; i++)
                    fx.sparks(x + (Math.random() - 0.5) * g * 2, h + d.tall * Math.random(), z + (Math.random() - 0.5) * g * 2, 2, 1.6, [0.7, 1.6, 3.2]);
            }
            if (d.key === 'perun' && Math.random() < 0.25) {
                const q = Math.random() * 6.28;
                fx.bolt([x + Math.cos(q) * 0.8, h - 1.4, z + Math.sin(q) * 0.8, x + Math.cos(q) * 2.6, h - 2.4 - Math.random(), z + Math.sin(q) * 2.6], 0.05, 0.12);
            }
            if ((d.key === 'bleskojem' && on && Math.random() < 0.1) || (d.key === 'pavouk' && Math.random() < 0.06)) {
                const q = Math.random() * 6.28, g = d.b ? 0.7 : 0.5, y0 = h + (d.b ? 2.4 : 1.3);
                fx.bolt([x, y0, z, x + Math.cos(q) * g, y0 - 0.5 + Math.random() * 0.5, z + Math.sin(q) * g], 0.03, 0.1);
            }
        }
        // Hot machines glow on the ground around them.
        if (heat > 0.35 || (d.giant && d.eats))
            r.disc(x, z, d.b ? d.w * 0.9 : d.r * 2.2, 1, 1.3, 0.4, 0.08, d.eats ? 0.55 : Math.min(1, heat), 0, 0.05);
    }
    /* ───────────── Walking ───────────── */
    walk(e, M, v, x, z, h, yaw, spd, dt) {
        const c = Math.cos(yaw), s = Math.sin(yaw), nav = this.w.nav, big = e.def.giant;
        const hov = e.def.nav === 1 /* Nav.Hover */, gy = (X, Z) => { const g = nav.height(X, Z); return hov ? Math.max(g, LIQ_Y - 0.5) : g; };
        if (!v.feet)
            v.feet = M.legs.map(l => { const X = x + l.fx * c - l.fz * s, Z = z + l.fx * s + l.fz * c, Y = gy(X, Z); return { x: X, y: Y, z: Z, sx: X, sy: Y, sz: Z, tx: X, ty: Y, tz: Z, t: 1, T: 1 }; });
        const F = v.feet, stride = (M.legs[0].l1 + M.legs[0].l2) * (M.legs.length === 2 ? 0.5 : 0.36);
        const busy = [false, false];
        F.forEach((f, i) => { if (f.t < 1)
            busy[M.legs[i].ph] = true; });
        let low = 0, lift = 0;
        M.legs.forEach((l, i) => {
            const f = F[i], rx = x + l.fx * c - l.fz * s, rz = z + l.fx * s + l.fz * c;
            const gone = Math.hypot(f.x - rx, f.z - rz);
            if (gone > stride * 4) {
                f.x = f.tx = rx;
                f.z = f.tz = rz;
                f.y = f.ty = gy(rx, rz);
                f.t = 1;
            }
            if (f.t >= 1) {
                const px = rx + e.vx * 0.2, pz = rz + e.vy * 0.2, d = Math.hypot(f.x - px, f.z - pz);
                if ((d > stride || (spd < 0.05 && gone > 0.16 * stride)) && !busy[1 - l.ph]) {
                    const lead = spd > 0.05 ? stride * 0.9 : 0, k = spd > 0.05 ? lead / spd : 0;
                    f.sx = f.x;
                    f.sy = f.y;
                    f.sz = f.z;
                    f.tx = rx + e.vx * k;
                    f.tz = rz + e.vy * k;
                    f.ty = gy(f.tx, f.tz);
                    f.t = 0;
                    f.T = Math.max(big ? 0.34 : 0.16, Math.min(big ? 0.75 : 0.34, (stride / Math.max(0.6, spd)) * 0.62));
                    busy[l.ph] = true;
                }
            }
            else {
                f.t = Math.min(1, f.t + dt / f.T);
                const q = f.t * f.t * (3 - 2 * f.t);
                f.x = f.sx + (f.tx - f.sx) * q;
                f.z = f.sz + (f.tz - f.sz) * q;
                f.y = f.sy + (f.ty - f.sy) * q + Math.sin(f.t * Math.PI) * stride * 0.34;
                if (f.t >= 1) {
                    if (this.cam.dist < 70 || big) {
                        if (big) {
                            this.fx.dust(f.x, f.z, 0.75, 6);
                            this.fx.bump(f.x, f.z, 0.09);
                            this.r.splat(f.x, f.z, 0.75, 0, 0.16, 0, 0);
                            this.steps.push([f.x, f.z, e.def.key === 'vodnik' ? 0.6 : 1]);
                        }
                        else if (this.fx.near(f.x, f.z))
                            this.fx.dust(f.x, f.z, 0.3, 2);
                    }
                }
            }
            low += f.y / M.legs.length;
            if (f.t < 1)
                lift = Math.max(lift, Math.sin(f.t * Math.PI));
        });
        const want = low - h - lift * stride * 0.045 + (M.legs.length === 2 ? lift * 0.03 : 0);
        v.bob += (want - v.bob) * Math.min(1, dt * 10);
    }
    /** Footsteps of giants for the sound engine: x, z, loudness. */
    steps = [];
    extra = [];
    /** Queue a machine standing at rest anywhere in space: portraits and menu scenes. */
    still(key, team, x, h, z, yaw, heat = 0, spin = 0, ghost = 0) {
        const M = model(key), ids = this.ids(key), A = this.mats, R = A[0], c = Math.cos(yaw), s = Math.sin(yaw);
        this.root(R, x, h, z, yaw, 0, 0, 0);
        const v = M.legs.length ? { feet: M.legs.map(l => { const X = x + l.fx * c - l.fz * s, Z = z + l.fx * s + l.fz * c; return { x: X, y: h, z: Z, sx: X, sy: h, sz: Z, tx: X, ty: h, tz: Z, t: 1, T: 1 }; }) } : null;
        M.parts.forEach((q, i) => {
            const o = i === 0 && q.k === 0 /* PK.Body */ ? R : A[i], pm = q.parent >= 0 ? A[q.parent] : R;
            if (q.k === 0 /* PK.Body */) {
                this.put(ids[i], R, team, heat, ghost, 0, 0, 0.3, 0, 1000);
                return;
            }
            if (q.k === 6 /* PK.Leg1 */ || q.k === 7 /* PK.Leg2 */)
                this.legPart(o, R, M, v, q.s, q.k === 6 /* PK.Leg1 */);
            else if (q.k === 3 /* PK.SpinY */)
                this.child(o, pm, q.x, q.y, q.z, 1, spin * q.s);
            else if (q.k === 4 /* PK.SpinX */)
                this.child(o, pm, q.x, q.y, q.z, 0, spin * q.s);
            else if (q.k === 5 /* PK.SpinZ */)
                this.child(o, pm, q.x, q.y, q.z, 2, spin * q.s);
            else
                this.child(o, pm, q.x, q.y, q.z, 1, 0);
            this.put(ids[i], o, team, heat, ghost, 0, 0, 0.3, 0, 1000);
        });
    }
    /** Two-bone reach from hip to foot. */
    legPart(o, R, M, v, i, upper) {
        const l = M.legs[i], f = v.feet[i];
        const hx = R[0] * l.hx + R[1] * l.hy + R[2] * l.hz + R[3], hy = R[4] * l.hx + R[5] * l.hy + R[6] * l.hz + R[7], hz = R[8] * l.hx + R[9] * l.hy + R[10] * l.hz + R[11];
        let dx = f.x - hx, dy = f.y + 0.06 - hy, dz = f.z - hz;
        const L = Math.hypot(dx, dy, dz) || 1, d = Math.min(L, (l.l1 + l.l2) * 0.995);
        dx /= L;
        dy /= L;
        dz /= L;
        const a = (l.l1 * l.l1 - l.l2 * l.l2 + d * d) / (2 * d), q = Math.sqrt(Math.max(0, l.l1 * l.l1 - a * a));
        // Knees bend up and outwards; two-legged machines bend them forward.
        let bx, by, bz;
        if (M.legs.length === 2) {
            bx = R[0];
            by = R[4] + 0.15;
            bz = R[8];
        }
        else {
            const s = l.hz > 0 ? 1 : -1;
            bx = R[2] * s * 0.45 + R[1];
            by = 1;
            bz = R[10] * s * 0.45 + R[9];
        }
        const k = bx * dx + by * dy + bz * dz;
        bx -= dx * k;
        by -= dy * k;
        bz -= dz * k;
        const bl = Math.hypot(bx, by, bz) || 1;
        bx /= bl;
        by /= bl;
        bz /= bl;
        const kx = hx + dx * a + bx * q, ky = hy + dy * a + by * q, kz = hz + dz * a + bz * q;
        const ex = hx + dx * d, ey = hy + dy * d, ez = hz + dz * d;
        let x0 = hx, y0 = hy, z0 = hz, vx = kx - hx, vy = ky - hy, vz = kz - hz;
        if (!upper) {
            x0 = kx;
            y0 = ky;
            z0 = kz;
            vx = ex - kx;
            vy = ey - ky;
            vz = ez - kz;
        }
        const m = Math.hypot(vx, vy, vz) || 1;
        vx /= m;
        vy /= m;
        vz /= m;
        // Up axis of the segment: the bend direction made perpendicular.
        const t = bx * vx + by * vy + bz * vz;
        let ux = bx - vx * t, uy = by - vy * t, uz = bz - vz * t;
        const ul = Math.hypot(ux, uy, uz) || 1;
        ux /= ul;
        uy /= ul;
        uz /= ul;
        const rx = vy * uz - vz * uy, ry = vz * ux - vx * uz, rz = vx * uy - vy * ux;
        o[0] = vx;
        o[1] = ux;
        o[2] = rx;
        o[3] = x0;
        o[4] = vy;
        o[5] = uy;
        o[6] = ry;
        o[7] = y0;
        o[8] = vz;
        o[9] = uz;
        o[10] = rz;
        o[11] = z0;
    }
    /* ───────────── Events from the simulation ───────────── */
    events(team) {
        const { w, fx, r } = this;
        for (let i = 0; i < w.evN; i++) {
            const e = w.ev[i], x = e.x, z = e.y, h = e.z;
            const seen = this.lit(team, x, z);
            switch (e.k) {
                case 1 /* EK.Shot */: {
                    if (!seen || !fx.near(x, z, 3))
                        break;
                    const d = DEFS[e.a].weapons[e.b], dx = e.x2 - x, dz = e.y2 - z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
                    if (d.proj === 0 /* Proj.Bullet */) {
                        if (Math.random() < 0.75)
                            fx.tracer(x, h, z, e.x2 + (Math.random() - 0.5) * 0.3, e.z2 + (Math.random() - 0.5) * 0.3, e.y2 + (Math.random() - 0.5) * 0.3, [3.2, 2.0, 0.8]);
                        fx.muzzle(x, h, z, ux, uz, 0.24);
                        if (this.cam.dist < 55 && Math.random() < 0.5)
                            fx.sparks(e.x2, e.z2, e.y2, 2, 1.8);
                    }
                    else if (d.proj === 9 /* Proj.Flak */) {
                        fx.tracer(x, h, z, e.x2, e.z2, e.y2, [3, 1.8, 0.7], 0.04);
                        fx.muzzle(x, h, z, ux * 0.8, uz * 0.8, 0.34, 0.6);
                        const ox = (Math.random() - 0.5) * 1.2, oy = (Math.random() - 0.5) * 0.9, oz = (Math.random() - 0.5) * 1.2, c = 0.06;
                        r.emit(2, e.x2 + ox, e.z2 + oy, e.y2 + oz, 0, 0, 0, 0.12, 0.7, 0.5, 3, 1.6, 0.6);
                        for (let k = 0; k < 2; k++)
                            r.emit(0, e.x2 + ox, e.z2 + oy, e.y2 + oz, Math.random() - 0.5, 0.2, Math.random() - 0.5, 0.9, 0.22, 0.7, c, c, c, 1, 0, 1);
                    }
                    else if (d.proj === 1 /* Proj.Shell */)
                        fx.muzzle(x, h, z, ux, uz, 0.35 + Math.min(0.7, d.dmg / 170));
                    else if (d.proj === 2 /* Proj.Arty */)
                        fx.muzzle(x, h, z, ux * 0.75, uz * 0.75, d.dmg > 900 ? 3.4 : 0.6 + d.dmg / 300, 0.55);
                    else if (d.proj === 10 /* Proj.Slag */) {
                        fx.muzzle(x, h, z, ux, uz, 2.2, 0.35);
                        fx.sparks(x, h, z, 14, 5, [3, 1, 0.2]);
                    }
                    else if (d.proj === 3 /* Proj.Missile */) {
                        fx.muzzle(x, h, z, -ux * 0.4, -uz * 0.4, 0.4);
                    }
                    break;
                }
                case 6 /* EK.Flame */:
                    if (seen)
                        fx.flame(x, h, z, Math.cos(e.b), Math.sin(e.b), e.a);
                    break;
                case 3 /* EK.Beam */: {
                    if (!seen)
                        break;
                    fx.ray(x, h, z, e.x2, e.z2, e.y2, [0.55, 1.5, 3.4], 0.13, 0.075);
                    r.emit(2, x, h, z, 0, 0, 0, 0.08, 0.7, 0.6, 1, 2.2, 4);
                    r.emit(2, e.x2, e.z2 + 0.15, e.y2, 0, 0, 0, 0.12, 1.1, 0.7, 1.6, 2.4, 3.6);
                    r.splat(e.x2, e.y2, 0.55, Math.random() * 6, 0.18, 0.5, 0);
                    if (Math.random() < 0.5)
                        fx.sparks(e.x2, e.z2, e.y2, 5, 3.6, [2.4, 1.8, 1.2]);
                    if (Math.random() < 0.3)
                        fx.lamp(e.x2, e.z2 + 0.6, e.y2, 5, [0.6, 1.4, 3], 1.1, 0.12);
                    break;
                }
                case 4 /* EK.Arc */:
                    if (seen && e.pts) {
                        const p = [];
                        for (let k = 0; k < e.pts.length; k += 3)
                            p.push(e.pts[k], e.pts[k + 2], e.pts[k + 1]);
                        fx.bolt(p, DEFS[e.a].giant ? 0.17 : 0.09);
                    }
                    break;
                case 5 /* EK.Rail */: {
                    if (!seen)
                        break;
                    fx.ray(x, h, z, e.x2, e.z2, e.y2, [0.5, 1.2, 3.2], 0.12, 0.34);
                    const dx = e.x2 - x, dz = e.y2 - z, l = Math.hypot(dx, dz) || 1;
                    fx.muzzle(x, h, z, dx / l, dz / l, 0.8);
                    for (let k = 0; k < l; k += 0.7)
                        r.emit(6, x + (dx * k) / l, h + ((e.z2 - h) * k) / l, z + (dz * k) / l, (Math.random() - 0.5) * 0.5, 0.2, (Math.random() - 0.5) * 0.5, 0.7, 0.035, 0.02, 0.8, 1.6, 3.2, 1, 0, 0);
                    fx.boom(e.x2, e.z2, e.y2, 0.55, true, 0.4);
                    break;
                }
                case 7 /* EK.Boom */: {
                    if (!seen && e.a < 4)
                        break;
                    const s = e.b === 1 ? e.a * 0.62 : e.a > 0 ? 0.35 + e.a * 0.42 : 0.38, fire = e.b === 2;
                    fx.boom(x, h, z, fire ? 1.7 : s, e.y2 === 0, fire ? 1 : 0.5);
                    if (fire) {
                        r.splat(x, z, 2.8, Math.random() * 6, 0.8, 1, 0);
                        fx.sparks(x, h + 0.3, z, 26, 7, [3.2, 1.1, 0.2]);
                    }
                    break;
                }
                case 8 /* EK.Death */: {
                    const d = DEFS[e.a];
                    this.vis.delete(e.id);
                    if (!seen && !d.giant)
                        break;
                    if (e.x2) {
                        fx.dust(x, z, Math.max(0.6, d.r), 6);
                        break;
                    }
                    const R = d.b ? Math.min(d.w, d.h) * 0.5 : d.r;
                    if (d.wall) {
                        fx.boom(x, h + 0.3, z, 0.6, true, 0.2);
                        for (let k = 0; k < 4; k++)
                            fx.chunk(x, h + 0.4, z, 0.7, 0.2);
                        break;
                    }
                    fx.wreck(x, h, z, Math.max(0.45, R), d.giant || d.w >= 4, d.nav === 4 /* Nav.Air */ && !d.b);
                    if (d.giant) {
                        for (let k = 0; k < 14; k++)
                            fx.at(k * 0.12, () => fx.boom(x + (Math.random() - 0.5) * 4, h + Math.random() * 2.6, z + (Math.random() - 0.5) * 4, 0.9 + Math.random() * 1.4, true, 1));
                        fx.at(1.5, () => { fx.boom(x, h + 1, z, 4.2, true, 1); fx.bump(x, z, 1.1); fx.white = Math.max(fx.white, 0.3); });
                    }
                    break;
                }
                case 10 /* EK.Made */: {
                    const q = w.byId[e.b ? e.b : e.id];
                    if (q) {
                        const v = this.look(q);
                        v.heat = 1;
                    }
                    break;
                }
                case 33 /* EK.Hot */: {
                    const q = w.byId[e.id];
                    if (q)
                        this.look(q).heat = 0.9;
                    fx.boom(x, h, z, 1.1, true, 1);
                    fx.dust(x, z, 1.5, 10);
                    break;
                }
                case 9 /* EK.Built */:
                case 11 /* EK.Morph */: {
                    const q = w.byId[e.id];
                    if (q) {
                        const v = this.look(q);
                        v.heat = Math.max(v.heat, e.k === 11 /* EK.Morph */ ? 0.75 : 0.4);
                        v.flash = 1;
                    }
                    if (seen) {
                        fx.dust(x, z, DEFS[e.a].w * 0.4, 8);
                        fx.sparks(x, h + DEFS[e.a].tall * 0.7, z, 16, 3.4, [3, 1.6, 0.5]);
                    }
                    break;
                }
                case 22 /* EK.Place */:
                    if (seen)
                        fx.dust(x, z, DEFS[e.a].w * 0.35, 7);
                    break;
                case 14 /* EK.ShieldHit */: {
                    const q = e.id ? w.byId[e.id] : undefined, v = q ? this.look(q) : null, k = v ? v.hits : this.zoneHits, n = v ? v.hi++ : this.zhi++;
                    const o = (n % 6) * 4;
                    k[o] = (x - e.x2) / e.b;
                    k[o + 1] = (h - e.z2) / e.b;
                    k[o + 2] = (z - e.y2) / e.b;
                    k[o + 3] = 0;
                    const l = Math.hypot(k[o], k[o + 1], k[o + 2]) || 1;
                    k[o] /= l;
                    k[o + 1] /= l;
                    k[o + 2] /= l;
                    if (seen) {
                        r.emit(2, x, h * 0.8 + e.z2 * 0.2, z, 0, 0, 0, 0.2, 0.8, 1.2, 0.5, 1.3, 2.8);
                        fx.sparks(x, h, z, 4, 2, [0.8, 1.6, 3]);
                    }
                    break;
                }
                case 15 /* EK.ShieldDown */:
                    if (seen) {
                        for (let k = 0; k < 40; k++) {
                            const a = Math.random() * 6.28, b = Math.random() * 1.4, c = Math.cos(b) * e.a;
                            r.emit(6, x + Math.cos(a) * c, h + Math.sin(b) * e.a * 0.78, z + Math.sin(a) * c, Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5, 1.1, 0.08, 0.03, 0.7, 1.7, 3.4, 1, 3, 0);
                        }
                        fx.lamp(x, h + 2, z, e.a * 1.4, [0.5, 1.3, 3], 1.5, 0.4);
                    }
                    break;
                case 27 /* EK.Weld */:
                    if (seen)
                        fx.weld(x, h, z, e.x2, e.z2, e.y2, e.a === 0);
                    break;
                case 32 /* EK.Salvage */:
                    if (seen) {
                        fx.weld(e.x2, e.z2, e.y2, x, h + 0.3, z, false);
                    }
                    break;
                case 25 /* EK.Crush */:
                    if (seen) {
                        fx.sparks(x, h + 0.2, z, 8, 3);
                        fx.dust(x, z, 0.6, 3);
                    }
                    break;
                case 26 /* EK.Eat */:
                    if (seen)
                        for (let k = 0; k < 5; k++) {
                            const dx = e.x2 - x, dz = e.y2 - z;
                            r.emit(1, x + (Math.random() - 0.5), h + 0.4, z + (Math.random() - 0.5), dx * 1.1, 1.2, dz * 1.1, 0.7, 0.2, 0.45, 1, 1, 1, 0.6, 0);
                        }
                    break;
                case 16 /* EK.Launch */: {
                    fx.lamp(x, h + 1.5, z, 14, [2.6, 1.1, 0.3], 3, 3);
                    for (let k = 0; k < 60; k++) {
                        const a = Math.random() * 6.28, v = 2 + Math.random() * 5;
                        r.emit(0, x, h + 0.6, z, Math.cos(a) * v, 0.4 + Math.random() * 1.5, Math.sin(a) * v, 2.5 + Math.random() * 2, 0.6, 2.4, 0.35, 0.32, 0.3, 1.3, 0, 1, -99, Math.random() * 1.6);
                    }
                    fx.bump(x, z, 0.8);
                    break;
                }
                case 17 /* EK.Nuke */:
                    fx.nuke(x, h, z, e.a);
                    break;
                case 28 /* EK.Intercept */: {
                    fx.ray(e.x2, e.z2, e.y2, x, h, z, [3, 2, 1], 0.16, 0.7);
                    fx.boom(x, Math.min(h, 26), z, 3.4, false);
                    fx.boom(x, 13, z, 2.6, false);
                    fx.white = Math.max(fx.white, 0.45);
                    break;
                }
                case 18 /* EK.Deform */:
                    r.reshape(x, z, e.a * 1.6);
                    for (const p of this.props)
                        if (Math.hypot(p.x - x, p.z - z) < e.a * 1.4)
                            p.h = r.sample(p.x, p.z) - (e.b === 1 ? 9 : 0.1);
                    break;
                case 30 /* EK.Quake */: break;
                case 24 /* EK.Power */: {
                    const c = CARDS[e.a];
                    if (c.key === 'emp') {
                        fx.bump(x, z, 0.4);
                        r.emit(4, x, h + 0.3, z, 0, 0, 0, 0.7, 0.6, c.r * 1.15, 0.8, 2, 4, 0);
                        r.emit(4, x, h + 1.2, z, 0, 0, 0, 0.9, 0.4, c.r * 1.0, 0.5, 1.3, 3, 0);
                        fx.lamp(x, h + 2, z, c.r * 2, [0.5, 1.4, 3.4], 2.4, 0.7);
                        for (let k = 0; k < 10; k++) {
                            const a = Math.random() * 6.28, q = Math.random() * c.r;
                            fx.bolt([x, h + 3.5, z, x + Math.cos(a) * q, r.sample(x + Math.cos(a) * q, z + Math.sin(a) * q) + 0.1, z + Math.sin(a) * q], 0.09, 0.3);
                        }
                    }
                    break;
                }
                case 23 /* EK.Rank */:
                    if (seen) {
                        const q = w.byId[e.id];
                        if (q)
                            for (let k = 0; k < 10; k++)
                                r.emit(6, x + (Math.random() - 0.5), h + 0.3, z + (Math.random() - 0.5), 0, 1.6 + Math.random(), 0, 0.9, 0.05, 0.03, 3, 2.2, 0.7, 0.5, 0, 0);
                    }
                    break;
                default: break;
            }
        }
    }
    zoneHits = new Array(24).fill(9);
    zhi = 0;
    /* ───────────── Whole frame ───────────── */
    frame(a, dt, V) {
        const { w, r, cam, fx } = this, T = V.team;
        this.time += dt;
        r.time += dt;
        this.steps.length = 0;
        /* What part of the map is on screen */
        const c = cam.corners();
        this.x0 = Math.min(c[0].x, c[3].x) - 3;
        this.x1 = Math.max(c[1].x, c[2].x) + 3;
        this.z0 = Math.min(c[0].y, c[1].y) - 5;
        this.z1 = Math.max(c[2].y, c[3].y) + 5;
        const inside = (x, z, m) => x > this.x0 - m && x < this.x1 + m && z > this.z0 - m && z < this.z1 + m;
        this.fogTick(dt, T);
        fx.update(dt, (x, z) => r.sample(x, z));
        /* Scenery */
        this.slowT -= dt;
        if (this.slowT <= 0) {
            this.slowT = 0.5;
            const o = w.nav.occ, W = w.map.w;
            for (const p of this.props)
                p.occ = p.r >= 0.9 ? o[Math.floor(p.z - 0.1) * W + Math.floor(p.x - 0.1)] !== 0 : (o[Math.floor(p.z) * W + Math.floor(p.x)] || o[Math.min(W - 1, Math.floor(p.z + 0.5)) * W + Math.min(W - 1, Math.floor(p.x + 0.5))]) !== 0;
            for (const [id] of this.vis)
                if (!w.byId[id])
                    this.vis.delete(id);
        }
        const m = this.mats[47], lodP = this.detail(0.7);
        for (const p of this.props) {
            if (p.occ || !inside(p.x, p.z, p.s) || p.s * cam.scale < 2.2)
                continue;
            this.root(m, p.x, p.h, p.z, p.a, 0, 0, 0);
            this.put(p.ids[0] + lodP, m, 11, 0, 0, 0, 0, p.a, 0, 1000, p.s, p.s * p.sh);
        }
        if (cam.dist < 70)
            for (let i = 0; i < w.map.vents.length; i++)
                if (!w.ventUse[i] && Math.random() < dt * 7) {
                    const o = w.map.vents[i];
                    if (inside(o.x, o.y, 1)) {
                        r.emit(5, o.x + (Math.random() - 0.5) * 0.6, r.sample(o.x, o.y) + 0.1, o.y + (Math.random() - 0.5) * 0.6, 0, 1.5, 0, 2.6, 0.3, 1.5, 0.66, 0.64, 0.62, 0.35, 0, 1);
                        if (Math.random() < 0.3)
                            r.disc(o.x, o.y, 2.6, 1, 1.3, 0.4, 0.07, 0.6);
                    }
                }
        /* Machines and buildings */
        const icon = Math.min(1, Math.max(0, (11.5 - cam.scale / V.dpr) / 3.5));
        for (const e of w.ents) {
            if (!this.sees(e, T))
                continue;
            const v = this.look(e), R = e.def.b ? e.def.w * 0.6 : e.def.r + 1;
            if (!inside(e.x, e.y, R + e.def.tall)) {
                v.lx = e.x;
                v.lz = e.y;
                continue;
            }
            this.drawEnt(e, a, dt, v);
            if (e.def.shield && e.build >= 1)
                for (let i = 3; i < 24; i += 4)
                    v.hits[i] += dt * 1.6;
            if (V.overlay)
                this.badge(e, a, V, icon);
        }
        /* Wrecks */
        for (const q of w.wrecks) {
            if (!inside(q.x, q.y, 3) || !this.lit(T, q.x, q.y))
                continue;
            const d = DEFS[q.def], age = (w.tick - q.t) / TPS, left = (q.life - (w.tick - q.t)) / TPS, f = q.metal / q.max, sink = (1 - f) * 0.3 * d.tall + Math.max(0, 1 - left / 6) * d.tall, heat = Math.max(0, (age < 2.5 ? 1 - age * 0.16 : 0.6) - Math.max(0, age - 2.5) / 16), s = (q.id * 0.37) % 1;
            if (d.b) {
                const ids = this.ids('scrap');
                for (let i = 0; i < d.w; i++) {
                    const an = q.id + i * 2.4, rr = d.w * 0.22 * Math.min(1, i);
                    this.root(m, q.x + Math.cos(an) * rr, q.z - sink * 0.5, q.y + Math.sin(an) * rr, an, 0, 0, 0);
                    this.put(ids[0] + lodP, m, 10, heat * 0.8, 0, 0, 0.7, s, 0, 1000, 0.7 + d.w * 0.28);
                }
                if (heat > 0 && Math.random() < dt * 5)
                    r.emit(0, q.x + (Math.random() - 0.5) * d.w * 0.6, q.z + 0.5, q.y + (Math.random() - 0.5) * d.w * 0.6, 0, 1.1, 0, 3, 0.4, 1.8, 0.05, 0.045, 0.04, 0.3, 0, 1);
                continue;
            }
            const M = model(d.key), ids = this.ids(d.key), lod = this.detail(d.r);
            this.root(m, q.x, q.z - sink - 0.03 - (M.legs.length ? d.tall * 0.42 : 0), q.y, q.dir, Math.sin(q.id) * 0.16, Math.cos(q.id * 1.7) * 0.16, 0);
            for (let i = 0; i < M.parts.length; i++) {
                const p = M.parts[i];
                if (p.k === 0 /* PK.Body */)
                    this.put(ids[i] + lod, m, 10, heat, 0, 0, 1, s, 0, 1000);
                else if (p.k === 1 /* PK.Turret */ && (d.giant || i < 2)) {
                    const o = this.mats[46];
                    this.child(o, m, p.x + (d.giant ? 0 : 0.12), p.y - 0.05, p.z + (d.giant ? 0 : 0.1), 1, Math.sin(q.id * 3) * 2);
                    this.put(ids[i] + lod, o, 10, heat, 0, 0, 1, s, 0, 1000);
                }
            }
            if (heat > 0.05 && Math.random() < dt * (3 + d.r * 4)) {
                r.emit(0, q.x + (Math.random() - 0.5) * d.r, q.z + 0.4, q.y + (Math.random() - 0.5) * d.r, 0, 1, 0, 2.6, d.r * 0.3, d.r * 1.2, 0.045, 0.04, 0.037, 0.3, 0, 1);
                if (heat > 0.4)
                    r.emit(1, q.x + (Math.random() - 0.5) * d.r, q.z + 0.3, q.y + (Math.random() - 0.5) * d.r, 0, 0.9, 0, 0.6, d.r * 0.2, d.r * 0.55, 1, 1, 1, 0.5, -0.3);
            }
        }
        this.shots(a, dt, T, inside);
        this.zones(a, dt, T, inside);
        for (const k of fx.chunks) {
            this.root(m, k.x, k.y, k.z, k.a, Math.sin(k.b) * 2, Math.cos(k.b) * 2, k.b);
            this.put(k.mesh, m, 10, Math.max(0, k.heat * (1 - k.t / 2.2)), 0, 0, 0, k.b, 0, 1000, k.s * Math.min(1, (3.4 - k.t) * 2));
        }
        /* Placement preview, aiming circles, rally points */
        r.grid[3] = 0;
        if (V.ghost)
            for (const g of V.ghost) {
                const M = model(g.def.key), ids = this.ids(g.def.key), x = g.x + g.def.w / 2, z = g.y + g.def.h / 2, wet = g.def.site === 3, h = wet ? LIQ_Y : r.sample(x, z);
                this.root(m, x, h, z, Math.PI / 2, 0, 0, 0);
                M.parts.forEach((p, i) => {
                    const o = p.k === 0 /* PK.Body */ ? m : this.mats[40];
                    if (p.k !== 0 /* PK.Body */)
                        this.child(o, p.parent >= 0 ? this.mats[41] : m, p.x, p.y, p.z, 1, 0);
                    if (p.k === 1 /* PK.Turret */)
                        this.mats[41].set(o);
                    this.put(ids[i], o, w.players.find(q => q.team === T)?.color ?? 0, 0, g.ok ? 1 : 2, 0, 0, 0, 0, 1000);
                });
                const k = g.ok ? [0.4, 0.95, 0.65] : [1, 0.22, 0.12];
                r.disc(x, z, g.def.w / 2, 3, k[0], k[1], k[2], 0.8, 0.09);
                const rng = Math.max(0, ...g.def.weapons.map(q => q.range), g.def.shield?.r ?? 0, g.def.heal?.r ?? 0);
                if (rng > 1 && V.ghost.length === 1)
                    r.disc(x, z, rng, 2, 0.95, 0.9, 0.78, 0.6, 0.07, 0.12);
                r.grid = [x, z, 13, 1];
            }
        if (V.plans)
            for (const g of V.plans)
                if (inside(g.x, g.y, 3)) {
                    r.disc(g.x + g.def.w / 2, g.y + g.def.h / 2, g.def.w / 2, 3, 0.95, 0.85, 0.6, 0.42, 0.06);
                }
        if (V.marks)
            for (const q of V.marks) {
                const k = q.k === 1 ? [1.4, 0.3, 0.12] : q.k === 2 ? [1.2, 0.95, 0.4] : [0.55, 1.15, 0.7], f = 1 - q.t, g = Math.max(0.5, cam.dist * 0.022);
                r.disc(q.x, q.y, g * (0.35 + f * 0.8), 0, k[0], k[1], k[2], f, 0.16, 0.12);
                r.disc(q.x, q.y, g * 0.18, 1, k[0], k[1], k[2], f * 0.9, 0, 0.12);
            }
        if (V.beacons)
            for (const q of V.beacons) {
                const g = Math.max(2.2, cam.dist * 0.05), hh = r.sample(q.x, q.y);
                r.disc(q.x, q.y, g, 4, 2.6, 1.3, 0.35, 1, 0.1, 0.14);
                r.disc(q.x, q.y, g, 4, 2.6, 1.3, 0.35, 1, 0.1, 0.14, 0, 0.5);
                r.disc(q.x, q.y, g * 0.3, 1, 2.6, 1.2, 0.3, 1, 0, 0.14);
                r.beam(q.x, hh, q.y, q.x, hh + 7, q.y, 0.35, 0, 2.6, 1.2, 0.3, 0.7);
            }
        for (const q of this.extra)
            this.stillExtra(q);
        if (V.aim) {
            const k = V.aim.hostile ? [1.3, 0.3, 0.14] : [0.5, 1, 0.75];
            r.disc(V.aim.x, V.aim.y, V.aim.r, 2, k[0], k[1], k[2], 1, 0.1, 0.16);
            r.disc(V.aim.x, V.aim.y, Math.min(1.1, V.aim.r * 0.3), 0, k[0], k[1], k[2], 0.9, 0.12, 0.16);
        }
        for (const q of V.rally)
            r.disc(q.x, q.y, 0.7, 4, 0.95, 0.9, 0.75, 1, 0.1, 0.1);
        this.air(dt);
    }
    stillExtra(q) {
        if (q.full) {
            this.still(q.key, q.team, q.x, q.h, q.z, q.a, q.heat, q.spin ?? 0);
            return;
        }
        const ids = this.ids(q.key), m = this.mats[43];
        this.root(m, q.x, q.h, q.z, q.a, 0, 0, 0);
        this.put(ids[0], m, q.team, q.heat, 0, 0, 0, 0.37, q.h, 1000, q.s);
    }
    /** Ash, dust or snow drifting past the camera. */
    air(dt) {
        const k = this.r.look.air, c = this.cam;
        if (k === 2 || c.dist > 62)
            return;
        const n = (k === 3 ? 60 : k === 1 ? 26 : 12) * dt;
        for (let i = 0; i < n || Math.random() < n - i; i++) {
            if (i > n)
                break;
            const x = c.x + (Math.random() - 0.5) * c.dist * 1.7, z = c.z + (Math.random() - 0.5) * c.dist * 1.3, y = 1 + Math.random() * c.dist * 0.42, s = c.dist * 0.0014;
            if (k === 3)
                this.r.emit(6, x, y, z, 0.3, -1.1, 0.1, 4, s * 1.2, s * 1.2, 0.9, 0.95, 1, 0, 0, 0.8);
            else if (k === 1)
                this.r.emit(6, x, y, z, 0.1, -0.4, 0.1, 5, s * 1.1, s * 0.7, Math.random() < 0.25 ? 2.6 : 0.14, Math.random() < 0.1 ? 0.7 : 0.12, 0.11, 0, 0, 0.9);
            else
                this.r.emit(6, x, y * 0.5, z, 0.6, 0.05, 0.2, 4, s, s * 0.8, 0.7, 0.45, 0.3, 0, 0, 1.4);
        }
    }
    fogTick(dt, T) {
        this.fowT += dt;
        if (this.fowT < 0.045)
            return;
        const k = Math.min(1, this.fowT * 5.5);
        this.fowT = 0;
        const cur = this.fowCur, out = this.fowOut, vis = this.w.fog.vis[T], exp = this.w.fog.exp[T], n = vis.length;
        if (this.open) {
            out.fill(255);
            this.r.fow(out);
            return;
        }
        for (let i = 0; i < n; i++) {
            const a = i * 2, b = a + 1;
            cur[a] += ((vis[i] ? 255 : 0) - cur[a]) * k;
            cur[b] += ((exp[i] ? 255 : 0) - cur[b]) * k;
            out[a] = cur[a];
            out[b] = cur[b];
        }
        this.r.fow(out);
    }
    shots(a, dt, T, inside) {
        const { w, r, fx } = this, m = this.mats[45];
        for (const s of w.shots) {
            const x = s.px + (s.x - s.px) * a, z = s.py + (s.y - s.py) * a, h = s.pz + (s.z - s.pz) * a;
            if (s.k !== 11 /* Proj.Nuke */ && (!inside(x, z, 4) || !this.lit(T, x, z)))
                continue;
            let dx = s.x - s.px, dy = s.z - s.pz, dz = s.y - s.py;
            const l = Math.hypot(dx, dy, dz) || 1;
            dx /= l;
            dy /= l;
            dz /= l;
            const yaw = Math.atan2(dz, dx), pt = Math.asin(Math.max(-1, Math.min(1, dy)));
            this.root(this.mats[44], x, h, z, yaw, 0, 0, 0);
            this.child(m, this.mats[44], 0, 0, 0, 2, pt);
            const far = this.cam.dist > 60;
            if (s.k === 10 /* Proj.Slag */) {
                for (let i = 0; i < 2; i++)
                    r.emit(1, x + (Math.random() - 0.5) * 0.3, h + (Math.random() - 0.5) * 0.3, z + (Math.random() - 0.5) * 0.3, dx * 3, dy * 3, dz * 3, 0.35, 0.75, 0.4, 1, 1, 1, 1, 0);
                r.emit(2, x, h, z, 0, 0, 0, 0.07, 1.6, 1.4, 3, 1, 0.2);
                if (Math.random() < 0.6)
                    r.emit(3, x, h, z, (Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2, 0.8, 0.08, 0.05, 3, 1.1, 0.2, 0.4, 8);
                fx.lamp(x, h, z, 6, [2.6, 0.8, 0.15], 0.9, 0.06);
                continue;
            }
            if (s.k === 11 /* Proj.Nuke */) {
                this.put(this.ids('nuke')[0], m, w.players[s.owner].color, 0, 0, 0, 0, 0, 0, 1000, 1.25);
                for (let i = 0; i < 3; i++) {
                    r.emit(1, x - dx * 1.7, h - dy * 1.7, z - dz * 1.7, -dx * 4 + Math.random() - 0.5, -dy * 4, -dz * 4 + Math.random() - 0.5, 0.35, 0.5, 0.9, 1, 1, 1, 1, 0);
                    r.emit(0, x - dx * 2.2, h - dy * 2.2, z - dz * 2.2, (Math.random() - 0.5) * 0.6, 0.1, (Math.random() - 0.5) * 0.6, 3.2, 0.5, 1.9, 0.5, 0.47, 0.44, 0.6, 0, 1);
                }
                r.emit(2, x - dx * 1.6, h - dy * 1.6, z - dz * 1.6, 0, 0, 0, 0.08, 2.4, 2, 4, 2, 0.7);
                const left = (s.T - s.t) / TPS;
                if (left < 9 && (this.open || s.team === T || w.fog.exp[T][Math.floor(s.ty) * w.map.w + Math.floor(s.tx)])) {
                    r.disc(s.tx, s.ty, 11, 2, 1.5, 0.25, 0.1, 1, 0.12, 0.2);
                    r.disc(s.tx, s.ty, 11 * Math.max(0.05, left / 9), 0, 1.5, 0.25, 0.1, 0.8, 0.12, 0.2);
                }
                continue;
            }
            const big = s.dmg > 500, key = s.k === 3 /* Proj.Missile */ ? 'missile' : s.k === 7 /* Proj.Bomb */ ? 'bomb' : big ? 'bigshell' : 'shell';
            if (!far || big)
                this.put(this.ids(key)[0], m, 11, s.k === 3 /* Proj.Missile */ || s.k === 7 /* Proj.Bomb */ ? 0 : 0.35, 0, 0, 0, 0, 0, 1000, big ? 1.5 : s.k === 3 /* Proj.Missile */ ? 1.15 : 1.3);
            if (s.k === 3 /* Proj.Missile */) {
                r.emit(0, x - dx * 0.25, h - dy * 0.25, z - dz * 0.25, 0, 0.05, 0, far ? 0.5 : 0.95, 0.07, far ? 0.3 : 0.34, 0.5, 0.47, 0.44, 0.5, 0, 0.5);
                r.emit(2, x - dx * 0.24, h - dy * 0.24, z - dz * 0.24, 0, 0, 0, 0.05, 0.4, 0.3, 3, 1.4, 0.4);
            }
            else if (s.k === 2 /* Proj.Arty */ || s.k === 1 /* Proj.Shell */) {
                r.beam(x, h, z, x - dx * (big ? 2 : 0.8), h - dy * (big ? 2 : 0.8), z - dz * (big ? 2 : 0.8), Math.max(big ? 0.22 : 0.09, this.cam.dist * 0.0016), 0, 2.8, 1.3, 0.4, 0.9);
                if (big || (s.k === 2 /* Proj.Arty */ && !far && Math.random() < 0.5))
                    r.emit(0, x, h, z, 0, 0, 0, big ? 1.4 : 0.6, big ? 0.2 : 0.07, big ? 0.7 : 0.26, 0.35, 0.32, 0.3, 0.5, 0, 0.6);
            }
        }
        /* Burning ground */
        for (const f of w.fires) {
            if (!inside(f.x, f.y, f.r) || !this.lit(T, f.x, f.y))
                continue;
            const k = Math.min(1, f.t / 30), h = r.sample(f.x, f.y);
            let n = dt * 9 * f.r * f.r * (this.cam.dist > 60 ? 0.35 : 1) * (r.quality > 1 ? 1 : 0.5);
            while (n > 0 && (n > 1 || Math.random() < n)) {
                n--;
                const q = Math.random() * 6.28, g = Math.sqrt(Math.random()) * f.r;
                r.emit(1, f.x + Math.cos(q) * g, h + 0.08, f.y + Math.sin(q) * g, 0, 0.8 + Math.random() * 0.9, 0, 0.45 + Math.random() * 0.4, 0.14 + f.r * 0.12, (0.3 + f.r * 0.2) * k, 1, 1, 1, 0.5, -0.5);
            }
            if (Math.random() < dt * 1.6)
                r.emit(0, f.x, h + 0.6, f.y, 0, 1.2, 0, 2.4, 0.3, 1.4, 0.05, 0.045, 0.04, 0.4, 0, 1);
            if (Math.random() < dt * 3)
                r.splat(f.x + (Math.random() - 0.5) * f.r, f.y + (Math.random() - 0.5) * f.r, f.r * 0.8, Math.random() * 6, 0.05, 0.22, 0);
            r.disc(f.x, f.y, f.r * 2.2, 1, 1.5, 0.5, 0.1, 0.5 * k * (0.8 + Math.random() * 0.3), 0, 0.05);
        }
    }
    zones(a, dt, T, inside) {
        const { w, r, fx } = this, m = this.mats[45];
        void a;
        /* Shields */
        for (const d of w.domes) {
            if (!inside(d.x, d.y, d.r) || !this.lit(T, d.x, d.y))
                continue;
            const c = lin(COLORS[w.players.find(p => p.team === d.team)?.color ?? 0].hex, 1), e = d.e;
            const p = e ? 0.3 + 0.7 * (e.sh / e.shm) : Math.min(1, d.zone.t / 20);
            const x = e ? e.px + (e.x - e.px) * a : d.x, z = e ? e.py + (e.y - e.py) * a : d.y;
            r.domes.push({ x, y: d.z, z, r: d.r, c: [0.12 + c[0] * 0.5, 0.42 + c[1] * 0.5, 0.95 + c[2] * 0.35], p: p * 0.55, hits: e ? this.look(e).hits : this.zoneHits });
        }
        for (let i = 3; i < 24; i += 4)
            this.zoneHits[i] += dt * 1.6;
        for (const z of w.zones) {
            const mine = z.team === T, h = r.sample(z.x, z.y), el = (z.t0 - z.t) / TPS;
            if (!inside(z.x, z.y, z.r + 3) || (!mine && !this.lit(T, z.x, z.y) && z.k !== 'krtek'))
                continue;
            if (z.k === 'palba' || z.k === 'nalet')
                r.disc(z.x, z.y, z.k === 'nalet' ? 3 : z.r, 2, 1.3, 0.3, 0.14, 0.8, 0.1, 0.14);
            if (z.k === 'nalet') {
                const ids = this.ids('krkavec'), f = (el - 0.7) / 1.7 * 2 - 1;
                for (const [q, s] of [[0, 0], [-1.6, 1.7], [-1.6, -1.7]]) {
                    const g = f * 8.5 + 1.5 + q, x = z.x + Math.cos(z.a) * g - Math.sin(z.a) * s, y = z.y + Math.sin(z.a) * g + Math.cos(z.a) * s;
                    this.root(m, x, h + 5.4, y, z.a, 0, 0, 0);
                    model('krkavec').parts.forEach((_, i) => this.put(ids[i], m, w.players[z.owner].color, 0, 0, 0, 0, s, 0, 1000));
                }
            }
            if (z.k === 'opravy') {
                r.disc(z.x, z.y, z.r, 2, 0.35, 1.1, 0.7, 0.8, 0.08, 0.12);
                for (let i = 0; i < 40 * dt || Math.random() < 0.3; i++) {
                    const q = Math.random() * 6.28, g = Math.sqrt(Math.random()) * z.r;
                    r.emit(6, z.x + Math.cos(q) * g, h + 0.2, z.y + Math.sin(q) * g, Math.sin(q) * 0.8, 1.2 + Math.random(), -Math.cos(q) * 0.8, 1.1, 0.05, 0.03, 0.7, 2.6, 1.5, 0.3, 0, 0);
                    if (i > 6)
                        break;
                }
            }
            if (z.k === 'druzice') {
                r.disc(z.x, z.y, z.r, 0, 0.5, 0.9, 1.3, 0.55, 0.12, 0.2);
                r.disc(z.x, z.y, z.r * ((el * 0.5) % 1), 0, 0.5, 0.9, 1.3, 0.4 * (1 - ((el * 0.5) % 1)), 0.1, 0.2);
            }
            if (z.k === 'vysadek') {
                r.disc(z.x, z.y, 2.6, 2, 0.5, 1, 0.8, 0.9, 0.1, 0.12);
                const ids = this.ids('pod'), f = Math.min(1, el / (z.t0 / TPS));
                for (let i = 0; i < 5; i++) {
                    const q = (i / 5) * 6.283, x = z.x + Math.cos(q) * 2.2, y = z.y + Math.sin(q) * 2.2, H = h + 62 * (1 - f) * (1 - f * 0.4) + i * (1 - f) * 3;
                    this.root(m, x, H, y, q, 0, 0, 0);
                    this.put(ids[0], m, w.players[z.owner].color, 0.8, 0, 0, 0, q, 0, 1000, 1.1);
                    r.emit(1, x, H - 0.3, y, 0, 5, 0, 0.35, 0.5, 0.25, 1, 1, 1, 0.6, 0);
                    r.emit(0, x, H + 1, y, 0, 2, 0, 1.2, 0.3, 0.8, 0.3, 0.27, 0.25, 0.6, 0, 1);
                }
            }
            if (z.k === 'krtek') {
                fx.bump(z.x, z.y, 0.35 + el * 0.18);
                r.disc(z.x, z.y, z.r, 2, 1.3, 0.5, 0.15, 0.9, 0.1, 0.16);
                for (let i = 0; i < 6; i++) {
                    const q = Math.random() * 6.28, g = Math.sqrt(Math.random()) * z.r, x = z.x + Math.cos(q) * g, y = z.y + Math.sin(q) * g, k = fx.dustC;
                    r.emit(5, x, r.sample(x, y) + 0.1, y, 0, 1.5 + Math.random() * 2, 0, 1.4, 0.4, 1.6, k[0], k[1], k[2], 1, 0, 0.6);
                    if (Math.random() < 0.3)
                        fx.chunk(x, r.sample(x, y), y, 0.8, 0.1);
                }
                if (z.t === 12)
                    for (let i = 0; i < 12; i++) {
                        const q = Math.random() * 6.28, g = Math.random() * z.r;
                        fx.boom(z.x + Math.cos(q) * g, h, z.y + Math.sin(q) * g, 1.4, true, 0.3);
                    }
            }
        }
        /* The orbital ray */
        for (const e of w.ents)
            if (e.beam > 0 && (e.team === T || this.lit(T, e.bmx, e.bmy) || this.open)) {
                const x = e.bmx, z = e.bmy, h = r.sample(x, z), warm = Math.min(1, (SUN_T - e.beam) / 18), k = Math.min(1, e.beam / 12) * warm;
                fx.ray(x, h, z, x + 7, h + 70, z - 12, [3.2, 2.2, 1.1], 0.5 + 0.9 * k, 0.05);
                r.disc(x, z, SUN_R * 3.4, 1, 3.4, 1.9, 0.7, k * 1.6, 0, 0.1);
                r.disc(x, z, SUN_R, 0, 3.4, 2, 0.8, k, 0.16, 0.12);
                if (warm < 1) {
                    r.disc(x, z, SUN_R * (3 - 2 * warm), 0, 3, 1.6, 0.6, 0.9, 0.1, 0.14);
                    continue;
                }
                r.emit(2, x, h + 0.4, z, 0, 0, 0, 0.09, 3.6, 3, 4, 2.4, 1);
                fx.lamp(x, h + 1.5, z, 12, [3, 1.8, 0.8], 2.4, 0.07);
                r.splat(x, z, SUN_R * 1.15, Math.random() * 6, 0.3, 0.8, 0);
                fx.sparks(x + (Math.random() - 0.5) * 2, h + 0.2, z + (Math.random() - 0.5) * 2, 5, 6, [3.2, 1.6, 0.4]);
                for (let i = 0; i < 2; i++) {
                    const q = Math.random() * 6.28;
                    r.emit(1, x + Math.cos(q) * 1.4, h + 0.1, z + Math.sin(q) * 1.4, Math.cos(q) * 2, 2.5, Math.sin(q) * 2, 0.7, 0.6, 1.5, 1, 1, 1, 1, -0.5);
                    r.emit(0, x + Math.cos(q) * 1.6, h + 0.4, z + Math.sin(q) * 1.6, Math.cos(q), 2.4, Math.sin(q), 2.6, 0.7, 2.4, 0.08, 0.07, 0.065, 0.6, 0, 1);
                }
                fx.bump(x, z, 0.28);
            }
    }
    /** Health bar, strategic icon, selection ring. */
    badge(e, a, V, icon) {
        const { r, cam, w } = this, d = e.def, x = e.px + (e.x - e.px) * a, z = e.py + (e.y - e.py) * a, h = e.pz + (e.z - e.pz) * a, sel = V.sel.has(e.id), hov = V.hover === e.id, foe = e.team !== V.team;
        if (sel || hov) {
            const c = foe ? [1.3, 0.26, 0.14] : [1.05, 0.98, 0.78];
            if (d.b)
                r.disc(x, z, d.w / 2 + 0.16, 3, c[0], c[1], c[2], sel ? 0.85 : 0.5, 0.075, 0.07);
            else
                r.disc(x, z, d.r * 1.22, 0, c[0], c[1], c[2], sel ? 1 : 0.55, Math.max(0.065, cam.dist * 0.0022), d.alt ? 0.08 : 0.07);
            if (d.alt && !d.b)
                r.beam(x, h - 0.2, z, x, r.sample(x, z), z, Math.max(0.03, cam.dist * 0.0009), 1, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5, 0.35);
            if (sel && V.sel.size === 1) {
                const g = Math.max(0, ...d.weapons.map(q => q.range), d.heal?.r ?? 0);
                if (g > 1 && !d.shield)
                    r.disc(x, z, g, 2, 0.95, 0.9, 0.78, 0.42, 0.06, 0.1);
            }
        }
        else if (d.alt && !d.b && cam.dist < 60)
            r.disc(x, z, d.r * 0.9, 1, -0.25, -0.25, -0.25, 0.001);
        const p = cam.project(x, h + d.tall * (d.b ? 1 : 1.05) + 0.25, z);
        if (p[2] < 0)
            return;
        const q = V.dpr, c = rgb(COLORS[w.players[e.owner].color].hex);
        if (icon > 0.02 && !d.wall) {
            const m = cam.project(x, h + d.tall * 0.4, z), s = (d.giant ? 32 : d.b ? 13 + d.w * 2.6 : d.tier > 1 ? 20 : 16.5) * q;
            r.sprite(m[0], m[1], s, s, 0, c[0], c[1], c[2], icon * (e.build < 1 ? 0.55 : 1) * (e.seen & (1 << V.team) || this.open ? 1 : 0.5), iconOf(d));
            if (sel)
                r.sprite(m[0], m[1], s * 1.16, s * 1.16, 0, 1, 0.96, 0.8, 0.0, iconOf(d));
        }
        const f = e.hp / e.hpm, hurt = f < 0.985, show = V.bars === 2 || sel || hov || (V.bars === 1 && hurt && (w.tick - e.hit < 160 || f < 0.5 || cam.dist < 34));
        if (show && icon < 0.6 && !(d.wall && !sel && !hov) && e.build >= 1) {
            const W = Math.max(18, Math.min(150, (d.b ? d.w * 0.72 : d.r * 1.75) * cam.scale / q)) * q, H = (d.giant ? 6 : 4) * q;
            const k = f > 0.6 ? [0.48, 0.74, 0.3] : f > 0.3 ? [0.9, 0.68, 0.14] : [0.86, 0.2, 0.1];
            r.sprite(p[0], p[1], W, H, 1, k[0], k[1], k[2], 0.95, f);
            if (d.shield)
                r.sprite(p[0], p[1] + H, W, 3 * q, 1, 0.35, 0.7, 0.95, 0.9, e.shOff > 0 ? 0 : e.sh / e.shm);
            if (e.rank && !foe)
                r.sprite(p[0] - W / 2 - 7 * q, p[1], 13 * q, 13 * q, 0, 0.98, 0.8, 0.3, 1, 34 + e.rank);
        }
        const mineP = e.build < 1 ? e.build : e.morph >= 0 ? e.morph : e.tech >= 0 ? e.techP : e.q.length && !foe ? e.prog : -1;
        if (mineP >= 0 && icon < 0.6 && (!foe || e.build < 1) && cam.dist < 70)
            r.sprite(p[0], p[1] + 6 * q, Math.max(18 * q, d.w * 0.6 * cam.scale), 4 * q, 1, 0.94, 0.55, 0.16, 0.9, mineP);
        if (d.sup && e.build >= 1 && !foe && icon < 0.6)
            r.sprite(p[0], p[1] + 11 * q, d.w * 0.6 * cam.scale, 4 * q, 1, 0.95, 0.9, 0.7, 0.95, e.beam > 0 ? e.beam / SUN_T : e.charge);
    }
}
export { KEY };
