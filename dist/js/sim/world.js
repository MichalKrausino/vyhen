// World state and the fixed 20 Hz tick. Everything here must stay deterministic.
import { Rng, clamp, dist, wrap, atan2, cos, sin, PI, HPI } from '../core/math.js';
import { DEFS, DMG_TABLE, KEY, TECH, TECHS, TPS, reqMet } from './defs.js';
import { LIQ_Y, makeMap, SLAG_BIOME } from './map.js';
import { NavGrid, sizeClass } from './nav.js';
import { think } from './orders.js';
import { moveAll } from './move.js';
import { weapons, shots, fires, auras } from './combat.js';
import { Fog } from './fog.js';
import { CARDS, LEVELS, baseMods, applyCards, powersTick, usePower, offerCards } from './doctrine.js';
import { supersTick, useSuper } from './supers.js';
import { aiTick, newAi } from './ai.js';
import { callWave, hordeTick, newHorde } from './survival.js';
export const order = (t, x, y, id = 0, k = 0) => ({ t, x, y, gx: x, gy: y, id, k, v: 0, a: 0 });
export class Ent {
    id = 0;
    def;
    owner = 0;
    team = 0;
    x = 0;
    y = 0;
    z = 0;
    px = 0;
    py = 0;
    pz = 0;
    dir = 0;
    pdir = 0;
    spd = 0;
    vx = 0;
    vy = 0;
    hp = 1;
    hpm = 1;
    /** Construction progress, 1 = finished. */
    build = 1;
    morph = -1;
    morphTo = -1;
    dead = false;
    orders = [];
    /** Movement request for this tick. */
    mv = 0;
    mx = 0;
    my = 0;
    cap = 0;
    wx = 0;
    wy = 0;
    wt = -99;
    stuck = 0;
    lx = 0;
    ly = 0;
    hx = 0;
    hy = 0;
    eng = 0;
    face = 9;
    hold = false;
    wp = [];
    xp = 0;
    rank = 0;
    emp = 0;
    sh = 0;
    shm = 0;
    shOff = 0;
    inc = 0;
    q = [];
    prog = 0;
    rep = false;
    rx = -1;
    ry = -1;
    made = 0;
    tech = -1;
    techP = 0;
    charge = 0;
    /** Active superweapon beam. */
    beam = 0;
    bmx = 0;
    bmy = 0;
    btx = 0;
    bty = 0;
    hit = -9999;
    hitBy = 0;
    seen = 0;
    known = 0;
    exit = 0;
    bx = 0;
    by = 0;
    phase = 0;
    pt = 0;
    born = 0;
    auto = 0;
    size = 0;
    constructor(def) {
        this.def = def;
    }
}
export class Player {
    id = 0;
    team = 0;
    kind = 'human';
    name = '';
    color = 0;
    metal = 0;
    /** Income and spending per second, for the interface. */
    inc = 0;
    spend = 0;
    sup = 0;
    dem = 0;
    eff = 1;
    pop = 0;
    cap = 200;
    xp = 0;
    lvl = 0;
    pick = 0;
    offer = [];
    cards = [];
    /** Cooldown in ticks, parallel to cards. */
    cd = [];
    techs = 0;
    m = baseMods();
    alive = true;
    rate = 1;
    cnt = new Uint16Array(DEFS.length);
    /** Including unfinished buildings and queued production. */
    all = new Uint16Array(DEFS.length);
    hq = 0;
    sx = 0;
    sy = 0;
    under = -999;
    st = { made: 0, lost: 0, killed: 0, built: 0, metal: 0, dmg: 0, kv: 0, lv: 0 };
    ai = null;
    has = (key) => this.cnt[KEY[key].id] > 0;
}
const GS = 2;
/** Cells of a wall drawn from one point to another, without diagonal gaps. Shared with the placement preview. */
export function wallLine(x, y, x1, y1) {
    const cells = [], dx = Math.abs(x1 - x), dy = Math.abs(y1 - y), sx = x < x1 ? 1 : -1, sy = y < y1 ? 1 : -1;
    let err = dx - dy;
    for (let i = 0; i < 38; i++) {
        cells.push([x, y]);
        if (x === x1 && y === y1)
            break;
        if (err * 2 > -dy && (err * 2 >= dx - dy || dx >= dy) && x !== x1) {
            err -= dy;
            x += sx;
        }
        else if (y !== y1) {
            err += dx;
            y += sy;
        }
        else {
            err -= dy;
            x += sx;
        }
    }
    return cells;
}
export class World {
    cfg;
    tick = 0;
    map;
    nav;
    rng;
    players = [];
    ents = [];
    byId = [];
    nextId = 1;
    shots = [];
    wrecks = [];
    fires = [];
    zones = [];
    domes = [];
    fog;
    horde = null;
    /** Winning team, -1 while the match runs. */
    winner = -1;
    endAt = 0;
    slag;
    /** Free ore spots: id of the mine or 0. */
    oreUse;
    ventUse;
    ev = [];
    evN = 0;
    jobs = [];
    jobN = 0;
    gw;
    gh;
    gs;
    gi = [];
    constructor(cfg) {
        this.cfg = cfg;
        this.map = makeMap(cfg.map);
        this.nav = new NavGrid(this.map);
        this.slag = SLAG_BIOME[cfg.map.biome];
        this.rng = new Rng(Math.imul(cfg.map.seed + 1, 48271));
        this.gw = Math.ceil(this.map.w / GS);
        this.gh = Math.ceil(this.map.h / GS);
        this.gs = new Int32Array(this.gw * this.gh + 1);
        this.oreUse = this.map.ores.map(() => 0);
        this.ventUse = this.map.vents.map(() => 0);
        this.fog = new Fog(this.map.w, this.map.h, 8, cfg.fog);
        for (const s of cfg.slots) {
            if (s.kind === 'off')
                continue;
            const p = new Player();
            p.id = this.players.length;
            p.team = s.team;
            p.kind = s.kind;
            p.name = s.name;
            p.color = s.color;
            p.metal = cfg.metal;
            p.cap = cfg.cap;
            const sp = this.map.spawns[s.spawn];
            p.sx = sp.x;
            p.sy = sp.y;
            this.players.push(p);
            if (s.kind === 'ai') {
                p.rate = [0.7, 1, 1, 1.3][s.diff];
                p.ai = newAi(this, p, s.diff, s.style);
            }
        }
        if (cfg.mode === 'preziti') {
            const p = new Player();
            p.id = this.players.length;
            p.team = 7;
            p.kind = 'horde';
            p.name = 'Rez';
            p.color = 9;
            p.cap = 9999;
            this.players.push(p);
            this.horde = newHorde(this, p.id);
        }
        for (const p of this.players) {
            if (p.kind === 'horde')
                continue;
            const out = atan2(this.map.h / 2 - p.sy, this.map.w / 2 - p.sx);
            this.place(KEY.velitelstvi, p.id, p.sx - 2, p.sy - 2, 1);
            const n = cfg.mode === 'preziti' ? 4 : 3;
            for (let i = 0; i < n; i++) {
                const a = out + (i - (n - 1) / 2) * 0.5;
                this.spawn(KEY.mravenec, p.id, p.sx + cos(a) * 3.6, p.sy + sin(a) * 3.6, out);
            }
        }
        this.count();
        this.grid();
        for (let t = 0; t < 8; t++)
            this.fog.update(this, t);
    }
    /* ───────────── Events ───────────── */
    emit(k, x, y, z, a = 0, b = 0, id = 0, o = -1, x2 = 0, y2 = 0, z2 = 0) {
        let e = this.ev[this.evN];
        if (!e)
            this.ev[this.evN] = e = { k, x, y, z, x2, y2, z2, a, b, id, o, pts: null };
        else {
            e.k = k;
            e.x = x;
            e.y = y;
            e.z = z;
            e.a = a;
            e.b = b;
            e.id = id;
            e.o = o;
            e.x2 = x2;
            e.y2 = y2;
            e.z2 = z2;
            e.pts = null;
        }
        this.evN++;
        return e;
    }
    note(p, n, x = 0, y = 0) {
        this.emit(21 /* EK.Note */, x, y, 0, n, 0, 0, p);
    }
    /* ───────────── Entities ───────────── */
    make(def, owner, x, y, dir) {
        const e = new Ent(def), p = this.players[owner];
        e.id = this.nextId++;
        e.owner = owner;
        e.team = p.team;
        e.x = e.px = e.hx = e.lx = x;
        e.y = e.py = e.hy = e.ly = y;
        e.dir = e.pdir = dir;
        e.hp = e.hpm = def.hp * this.hpMul(p, def);
        e.size = sizeClass(def.r);
        e.born = this.tick;
        e.z = e.pz = this.baseZ(e);
        this.arm(e);
        this.ents.push(e);
        this.byId[e.id] = e;
        if (!this.cfg.fog)
            e.seen = e.known = 255;
        e.seen |= 1 << e.team;
        return e;
    }
    /** (Re)create weapon state, also after an upgrade. */
    arm(e) {
        e.wp = e.def.weapons.map(() => ({ dir: e.dir, pdir: e.dir, rel: 10, bl: 0, gap: 0, tgt: 0, side: 0, last: -99, ax: 0, ay: 0 }));
        if (e.def.shield) {
            e.shm = e.def.shield.hp * this.players[e.owner].m.shield;
            e.sh = e.shm * 0.5;
        }
        if (e.def.sup)
            e.charge = 0;
    }
    hpMul(p, d) {
        return d.b ? p.m.hpB : d.arm === 4 /* Arm.Air */ ? p.m.hpA : d.giant ? p.m.hpV * p.m.hpG : p.m.hpV;
    }
    baseZ(e) {
        const g = this.nav.height(e.x, e.y);
        if (e.def.nav === 4 /* Nav.Air */)
            return Math.max(g, 0) + (e.exit > 0 ? 0.2 : e.def.alt);
        if (e.def.nav === 2 /* Nav.Naval */ || e.def.nav === 1 /* Nav.Hover */)
            return Math.max(g, LIQ_Y);
        if (e.def.b && e.def.site === 3 /* Site.Water */)
            return LIQ_Y;
        return g;
    }
    spawn(def, owner, x, y, dir) {
        const p = this.players[owner];
        if (def.nav !== 4 /* Nav.Air */ && !this.nav.free(x, y, def.nav, p.team)) {
            const q = this.nav.nearest(x, y, def.nav, p.team, 12);
            if (q) {
                x = q.x;
                y = q.y;
            }
        }
        const e = this.make(def, owner, x, y, dir);
        if (p.m.vets && def.weapons.length)
            this.addXp(e, def.cost * 1.6);
        p.st.made++;
        return e;
    }
    place(def, owner, bx, by, build) {
        const e = this.make(def, owner, bx + def.w / 2, by + def.h / 2, HPI);
        e.bx = bx;
        e.by = by;
        e.build = build;
        if (build < 1) {
            e.hp = e.hpm * 0.06;
            e.sh = 0;
        }
        this.nav.occupy(bx, by, def.w, def.h, e.id, e.team, def.gate);
        if (def.site === 1 /* Site.Ore */)
            this.oreUse[this.siteAt(this.map.ores, e.x, e.y)] = e.id;
        if (def.site === 2 /* Site.Vent */)
            this.ventUse[this.siteAt(this.map.vents, e.x, e.y)] = e.id;
        return e;
    }
    siteAt(a, x, y) {
        for (let i = 0; i < a.length; i++)
            if (Math.abs(a[i].x - x) < 0.6 && Math.abs(a[i].y - y) < 0.6)
                return i;
        return -1;
    }
    /** Placement rules. Returns 0 when fine, otherwise the reason. */
    canPlace(def, bx, by, owner, skip = 0) {
        const { nav } = this, w = nav.w, p = this.players[owner];
        if (bx < 2 || by < 2 || bx + def.w > w - 2 || by + def.h > nav.h - 2)
            return 1;
        const vis = this.fog.exp[p.team];
        if (def.site === 1 /* Site.Ore */) {
            const i = this.siteAt(this.map.ores, bx + def.w / 2, by + def.h / 2);
            if (i < 0)
                return 2;
            if (this.oreUse[i] && this.oreUse[i] !== skip)
                return 3;
        }
        else if (def.site === 2 /* Site.Vent */) {
            const i = this.siteAt(this.map.vents, bx + def.w / 2, by + def.h / 2);
            if (i < 0)
                return 2;
            if (this.ventUse[i] && this.ventUse[i] !== skip)
                return 3;
        }
        let shore = false;
        for (let y = by; y < by + def.h; y++)
            for (let x = bx; x < bx + def.w; x++) {
                const i = y * w + x;
                if (nav.occ[i] && nav.occ[i] !== skip)
                    return 3;
                if (this.cfg.fog && !vis[i])
                    return 4;
                if (def.site === 3 /* Site.Water */) {
                    if (nav.liq[i] === 0)
                        return 1;
                }
                else if (nav.liq[i] || nav.slope[i] > 0.3 || nav.tb[0][i])
                    return 1;
            }
        if (def.site === 3 /* Site.Water */) {
            if (this.slag)
                return 1;
            for (let y = by - 3; y < by + def.h + 3 && !shore; y++)
                for (let x = bx - 3; x < bx + def.w + 3; x++)
                    if (x > 0 && y > 0 && x < w && y < nav.h && !nav.tb[0][y * w + x]) {
                        shore = true;
                        break;
                    }
            if (!shore)
                return 1;
        }
        if (def.site === 0 /* Site.Any */ && !def.wall) {
            // Keep ore and vents free, and leave a lane around bigger buildings.
            for (const a of [this.map.ores, this.map.vents])
                for (const o of a) {
                    const m = a === this.map.ores ? 1 : 1.5;
                    if (o.x + m > bx && o.x - m < bx + def.w && o.y + m > by && o.y - m < by + def.h)
                        return 3;
                }
            if (def.w > 1)
                for (let y = by - 1; y <= by + def.h; y++)
                    for (let x = bx - 1; x <= bx + def.w; x++) {
                        const o = nav.occ[y * w + x];
                        if (!o || o === skip)
                            continue;
                        const t = this.byId[o];
                        if (t && !t.def.wall && t.def.w > 1)
                            return 3;
                    }
        }
        return 0;
    }
    kill(t, src, owner, quiet = false) {
        if (t.dead)
            return;
        t.dead = true;
        this.byId[t.id] = undefined;
        const d = t.def, tp = this.players[t.owner];
        if (d.b) {
            this.nav.occupy(t.bx, t.by, d.w, d.h, 0, -1, false);
            for (let i = 0; i < this.oreUse.length; i++)
                if (this.oreUse[i] === t.id)
                    this.oreUse[i] = 0;
            for (let i = 0; i < this.ventUse.length; i++)
                if (this.ventUse[i] === t.id)
                    this.ventUse[i] = 0;
        }
        const val = d.cost * (d.b ? t.build : 1);
        tp.st.lost++;
        tp.st.lv += val;
        const kp = owner >= 0 ? this.players[owner] : null;
        if (kp && kp.team !== t.team) {
            kp.st.killed++;
            kp.st.kv += val;
            const gain = val * (this.cfg.mode === 'preziti' ? 0.55 : 1);
            kp.xp += gain;
            // The partner learns from the same battle.
            for (const q of this.players)
                if (q.team === kp.team && q !== kp)
                    q.xp += gain * 0.6;
            if (kp.m.loot > 0) {
                kp.metal += val * kp.m.loot;
            }
            if (src && !src.dead)
                this.addXp(src, val);
        }
        this.emit(8 /* EK.Death */, t.x, t.y, t.z, d.id, t.dir, t.id, t.owner, quiet ? 1 : 0, t.build);
        if (quiet)
            return;
        const share = d.wall ? 0 : d.b ? 0.25 : 0.4;
        const m = val * share, liq = this.nav.height(t.x, t.y) < LIQ_Y;
        if (m >= 8 && !liq)
            this.wrecks.push({
                id: this.nextId++, x: t.x, y: t.y, z: this.nav.height(t.x, t.y), dir: t.dir, def: d.id, owner: t.owner, metal: m, max: m, t: this.tick,
                life: (d.giant ? 400 : 140) * TPS,
            });
        if (d.boom > 0 && (t.build >= 1 || !d.b))
            this.blast(t.x, t.y, d.boom, d.giant ? 700 : 420, t.team, t.id);
    }
    /** Explosion that hurts everyone. */
    blast(x, y, r, dmg, _team, skip) {
        this.emit(7 /* EK.Boom */, x, y, this.nav.height(x, y) + 0.5, r, 1);
        for (const o of this.around(x, y, r + 2.5)) {
            if (o.id === skip || o.dead || (o.def.nav === 4 /* Nav.Air */ && !o.def.b))
                continue;
            const d = this.edge(o, x, y);
            if (d < r)
                this.hurt(o, dmg * (1 - (0.7 * d) / r), 2 /* Dmg.HE */, null, -1);
        }
    }
    addXp(e, v) {
        if (!e.def.weapons.length || e.rank >= 3)
            return;
        e.xp += v;
        const c = e.def.cost;
        const r = e.xp >= c * 8 ? 3 : e.xp >= c * 3.5 ? 2 : e.xp >= c * 1.4 ? 1 : 0;
        if (r > e.rank) {
            e.rank = r;
            this.emit(23 /* EK.Rank */, e.x, e.y, e.z, r, 0, e.id, e.owner);
        }
    }
    hurt(t, raw, type, src, owner) {
        if (t.dead)
            return;
        let d = raw * DMG_TABLE[type][t.def.arm];
        if (t.rank)
            d *= 1 - t.rank * 0.07;
        if (t.def.b && t.build < 1)
            d *= 1.25;
        t.hp -= d;
        t.hit = this.tick;
        if (src)
            t.hitBy = src.id;
        if (owner >= 0) {
            const p = this.players[owner];
            if (p.team !== t.team)
                p.st.dmg += d;
        }
        const tp = this.players[t.owner];
        if (this.tick - tp.under > 9 * TPS && (t.def.b || t.def.giant || tp.kind === 'human')) {
            tp.under = this.tick;
            this.emit(13 /* EK.Under */, t.x, t.y, t.z, t.def.b ? 1 : 0, 0, t.id, t.owner);
        }
        if (t.hp <= 0)
            this.kill(t, src, owner);
    }
    /** Distance from a point to the edge of an entity. */
    edge(t, x, y) {
        if (t.def.b) {
            const dx = Math.max(Math.abs(t.x - x) - t.def.w / 2, 0), dy = Math.max(Math.abs(t.y - y) - t.def.h / 2, 0);
            return Math.sqrt(dx * dx + dy * dy);
        }
        return Math.max(0, dist(t.x, t.y, x, y) - t.def.r);
    }
    /* ───────────── Spatial grid ───────────── */
    grid() {
        const { gs, gw, gh, ents, gi } = this;
        gs.fill(0);
        const n = ents.length;
        gi.length = n;
        for (let i = 0; i < n; i++) {
            const e = ents[i];
            gs[clamp(Math.floor(e.y / GS), 0, gh - 1) * gw + clamp(Math.floor(e.x / GS), 0, gw - 1) + 1]++;
        }
        for (let i = 1; i < gs.length; i++)
            gs[i] += gs[i - 1];
        // Fill from the back so that the starts end up in place.
        for (let i = n - 1; i >= 0; i--) {
            const e = ents[i], c = clamp(Math.floor(e.y / GS), 0, gh - 1) * gw + clamp(Math.floor(e.x / GS), 0, gw - 1);
            gi[--gs[c + 1]] = e;
        }
        // gs[c+1] now holds the start of cell c.
    }
    /** All entities whose centre is within r. */
    around(x, y, r) {
        const o = [], { gs, gi, gw, gh } = this;
        const x0 = clamp(Math.floor((x - r) / GS), 0, gw - 1), x1 = clamp(Math.floor((x + r) / GS), 0, gw - 1);
        const y0 = clamp(Math.floor((y - r) / GS), 0, gh - 1), y1 = clamp(Math.floor((y + r) / GS), 0, gh - 1);
        for (let b = y0; b <= y1; b++) {
            const s = gs[b * gw + x0 + 1], t = b * gw + x1 + 2 < gs.length ? gs[b * gw + x1 + 2] : gi.length;
            for (let i = s; i < t; i++) {
                const e = gi[i], dx = e.x - x, dy = e.y - y;
                if (dx * dx + dy * dy <= r * r)
                    o.push(e);
            }
        }
        return o;
    }
    /* ───────────── Economy ───────────── */
    /** Population, power and building counts, recomputed every tick. */
    count() {
        for (const p of this.players) {
            p.sup = p.dem = p.pop = p.hq = 0;
            p.cnt.fill(0);
            p.all.fill(0);
        }
        for (const e of this.ents) {
            const p = this.players[e.owner], d = e.def;
            p.pop += d.pop;
            p.all[d.id]++;
            if (e.build < 1)
                continue;
            p.cnt[d.id]++;
            if (d.key === 'velitelstvi')
                p.hq++;
            if (d.power > 0)
                p.sup += d.power * p.m.power;
            else
                p.dem -= d.power;
        }
        for (const p of this.players)
            p.eff = p.sup >= p.dem ? 1 : Math.max(0.25, p.sup / p.dem);
    }
    job(k, e, t, rate, cost) {
        const j = this.jobs[this.jobN];
        if (!j)
            this.jobs[this.jobN] = { k, e, t, rate, cost, p: e.owner };
        else {
            j.k = k;
            j.e = e;
            j.t = t;
            j.rate = rate;
            j.cost = cost;
            j.p = e.owner;
        }
        this.jobN++;
    }
    /** Builder works on a site. */
    jobSite(e, t) {
        this.job(0 /* JK.Site */, e, t, (e.def.bp * this.players[e.owner].m.build) / (t.def.time * TPS), t.def.cost);
    }
    jobRepair(e, t, hps) {
        this.job(5 /* JK.Repair */, e, t, hps / TPS, (t.def.cost / t.hpm) * 0.22);
    }
    economy() {
        const np = this.players.length, want = new Array(np).fill(0), ratio = new Array(np).fill(1);
        for (const p of this.players)
            p.inc = 0;
        for (const e of this.ents) {
            if (e.def.income > 0 && e.build >= 1 && e.emp <= 0) {
                const p = this.players[e.owner];
                p.inc += e.def.income * p.rate * (e.def.power < 0 ? p.eff : 1) * (e.def.site === 1 /* Site.Ore */ ? p.m.ore : 1);
            }
        }
        for (const p of this.players) {
            p.metal += p.inc / TPS;
            p.st.metal += p.inc / TPS;
        }
        for (let i = 0; i < this.jobN; i++) {
            const j = this.jobs[i];
            want[j.p] += j.rate * j.cost;
        }
        for (let i = 0; i < np; i++) {
            const p = this.players[i];
            ratio[i] = want[i] > p.metal ? Math.max(0, p.metal / want[i]) : 1;
            p.spend += (want[i] * TPS * ratio[i] - p.spend) * 0.06;
        }
        for (let i = 0; i < this.jobN; i++) {
            const j = this.jobs[i], p = this.players[j.p], e = j.e, r = j.rate * ratio[j.p];
            if (r <= 0)
                continue;
            p.metal -= r * j.cost;
            switch (j.k) {
                case 0 /* JK.Site */: {
                    const t = j.t;
                    if (t.dead || t.build >= 1)
                        break;
                    const step = Math.min(r, 1 - t.build);
                    t.build += step;
                    t.hp = Math.min(t.hpm, t.hp + t.hpm * 0.94 * step);
                    if (t.build >= 0.9999) {
                        t.build = 1;
                        p.st.built++;
                        this.emit(9 /* EK.Built */, t.x, t.y, t.z, t.def.id, 0, t.id, t.owner);
                    }
                    break;
                }
                case 1 /* JK.Prod */:
                    e.prog += r;
                    if (e.prog >= 1)
                        this.produce(e);
                    break;
                case 2 /* JK.Morph */:
                    e.morph += r;
                    if (e.morph >= 1)
                        this.finishMorph(e);
                    break;
                case 3 /* JK.Tech */:
                    e.techP += r;
                    if (e.techP >= 1) {
                        p.techs |= 1 << e.tech;
                        this.emit(12 /* EK.Tech */, e.x, e.y, e.z, e.tech, 0, e.id, e.owner);
                        e.tech = -1;
                        e.techP = 0;
                        this.refreshMods(p);
                    }
                    break;
                case 4 /* JK.Charge */:
                    if (e.charge < 1) {
                        e.charge = Math.min(1, e.charge + r);
                        if (e.charge >= 1 && e.def.sup !== 'destnik')
                            this.note(e.owner, 7 /* Note.Ready */, e.x, e.y);
                    }
                    break;
                case 5 /* JK.Repair */: {
                    const t = j.t;
                    if (!t.dead)
                        t.hp = Math.min(t.hpm, t.hp + r);
                    break;
                }
            }
        }
        this.jobN = 0;
    }
    /** Unit prices after doctrines. */
    price(p, d) {
        return d.giant ? d.cost * p.m.costG : d.cost;
    }
    produce(e) {
        const d = DEFS[e.q.shift()], p = this.players[e.owner];
        e.prog = 0;
        if (e.rep)
            e.q.push(d.id);
        // Leave through the side that is open, south first so the player sees it.
        const sides = [[0, 1, HPI], [1, 0, 0], [-1, 0, PI], [0, -1, -HPI]];
        let best = sides[0];
        if (d.nav !== 4 /* Nav.Air */)
            for (const s of sides) {
                const ox = e.x + s[0] * (e.def.w / 2 + 1), oy = e.y + s[1] * (e.def.h / 2 + 1);
                if (this.nav.free(ox, oy, d.nav, e.team)) {
                    best = s;
                    break;
                }
            }
        const air = d.nav === 4 /* Nav.Air */;
        const u = this.make(d, e.owner, e.x + best[0] * 0.6, e.y + best[1] * 0.6, best[2]);
        const len = e.def.w / 2 + d.r + 0.6 - 0.6;
        u.exit = Math.ceil((len / Math.max(1.3, d.speed)) * TPS);
        u.pt = Math.max(1.3, d.speed);
        if (air) {
            u.exit = 24;
            u.z = u.pz = this.nav.height(e.x, e.y) + e.def.tall * 0.6;
        }
        if (p.m.vets && d.weapons.length)
            this.addXp(u, d.cost * 1.6);
        p.st.made++;
        e.made++;
        const n = e.made % 21, a = n * 2.4, r = 0.75 * Math.sqrt(n) * (1 + d.r);
        if (e.rx >= 0) {
            const o = order(d.weapons.length ? 2 /* OT.AMove */ : 1 /* OT.Move */, e.rx + cos(a) * r, e.ry + sin(a) * r);
            o.gx = e.rx;
            o.gy = e.ry;
            o.a = 6;
            u.orders.push(o);
        }
        else {
            const o = order(1 /* OT.Move */, u.x + best[0] * (len + 2.5) + cos(a) * r * 0.8, u.y + best[1] * (len + 2.5) + sin(a) * r * 0.8);
            o.a = 4;
            u.orders.push(o);
        }
        this.emit(10 /* EK.Made */, e.x, e.y, e.z, d.id, 0, u.id, e.owner);
    }
    finishMorph(e) {
        const f = e.hp / e.hpm, d = DEFS[e.morphTo], p = this.players[e.owner];
        e.def = d;
        e.hpm = d.hp * this.hpMul(p, d);
        e.hp = e.hpm * f;
        e.morph = e.morphTo = -1;
        this.arm(e);
        p.st.built++;
        this.emit(11 /* EK.Morph */, e.x, e.y, e.z, d.id, 0, e.id, e.owner);
    }
    refreshMods(p) {
        p.m = baseMods();
        applyCards(p.m, p.cards, p.techs);
        for (const e of this.ents) {
            if (e.owner !== p.id)
                continue;
            const m = e.def.hp * this.hpMul(p, e.def);
            if (Math.abs(m - e.hpm) > 0.01) {
                e.hp = (e.hp / e.hpm) * m;
                e.hpm = m;
            }
            if (e.def.shield)
                e.shm = e.def.shield.hp * p.m.shield;
        }
    }
    /** Can this player build or produce it now? */
    allowed(p, d) {
        for (const r of d.req)
            if (!reqMet(r, p.has))
                return false;
        return true;
    }
    thinkBuilding(e) {
        if (e.build < 1 || e.emp > 0)
            return;
        const p = this.players[e.owner], d = e.def;
        if (e.morph >= 0) {
            const t = DEFS[e.morphTo];
            this.job(2 /* JK.Morph */, e, null, (p.m.build * 1.4) / (t.time * TPS), t.cost);
        }
        if (e.q.length && e.morph < 0) {
            const u = DEFS[e.q[0]];
            if (p.pop + u.pop > p.cap) {
                if ((this.tick + e.id) % (TPS * 12) === 0)
                    this.note(e.owner, 2 /* Note.Cap */);
            }
            else {
                const sp = d.key === 'zbrojovka' ? 1.35 : 1;
                this.job(1 /* JK.Prod */, e, null, (p.eff * p.m.prod * sp) / (u.time * TPS), this.price(p, u));
            }
        }
        if (e.tech >= 0)
            this.job(3 /* JK.Tech */, e, null, p.eff / (TECHS[e.tech].time * TPS), TECHS[e.tech].cost);
        if (d.sup && e.charge < 1 && e.beam <= 0)
            this.job(4 /* JK.Charge */, e, null, p.eff / (d.charge * TPS), d.shot);
    }
    /* ───────────── Tick ───────────── */
    step(cmds) {
        this.evN = 0;
        this.tick++;
        this.nav.newTick();
        this.count();
        for (const c of cmds)
            this.apply(c.p, c.c);
        for (const e of this.ents) {
            e.px = e.x;
            e.py = e.y;
            e.pz = e.z;
            e.pdir = e.dir;
            for (const s of e.wp)
                s.pdir = s.dir;
            if (e.emp > 0)
                e.emp--;
        }
        this.grid();
        this.domes.length = 0;
        for (const e of this.ents) {
            if (e.def.b)
                this.thinkBuilding(e);
            else
                think(this, e);
            const s = e.def.shield;
            if (s && e.build >= 1) {
                const p = this.players[e.owner];
                if (e.shOff > 0) {
                    if (--e.shOff === 0)
                        e.sh = e.shm * 0.3;
                }
                else
                    e.sh = Math.min(e.shm, e.sh + (s.regen * p.m.shield * (e.def.power < 0 ? (p.eff < 0.6 ? -1.5 : p.eff) : 1)) / TPS);
                if (e.sh < 0)
                    e.sh = 0;
                if (e.sh > 0 && e.shOff <= 0 && e.emp <= 0)
                    this.domes.push({ e, x: e.x, y: e.y, z: e.z, r: s.r, team: e.team, zone: null });
            }
        }
        for (const z of this.zones)
            if (z.k === 'stit')
                this.domes.push({ e: null, x: z.x, y: z.y, z: this.nav.height(z.x, z.y), r: z.r, team: z.team, zone: z });
        this.economy();
        moveAll(this);
        weapons(this);
        shots(this);
        fires(this);
        if (this.tick % 5 === 0)
            auras(this);
        powersTick(this);
        supersTick(this);
        this.levels();
        this.sweep();
        this.fog.update(this, this.tick);
        for (const p of this.players)
            if (p.ai && p.alive)
                aiTick(this, p);
        if (this.horde)
            hordeTick(this, this.horde);
        if (this.tick % 10 === 0)
            this.judge();
    }
    levels() {
        for (const p of this.players) {
            if (p.kind === 'horde')
                continue;
            while (p.lvl < LEVELS.length && p.xp >= LEVELS[p.lvl]) {
                p.lvl++;
                p.pick++;
                this.emit(19 /* EK.Level */, 0, 0, 0, p.lvl, 0, 0, p.id);
            }
            if (p.pick > 0 && p.offer.length === 0)
                offerCards(this, p);
        }
    }
    sweep() {
        let n = 0;
        for (const e of this.ents)
            if (!e.dead)
                this.ents[n++] = e;
        this.ents.length = n;
        n = 0;
        for (const w of this.wrecks)
            if (w.metal > 0.5 && this.tick - w.t < w.life)
                this.wrecks[n++] = w;
        this.wrecks.length = n;
    }
    judge() {
        if (this.winner >= 0)
            return;
        for (const p of this.players) {
            if (!p.alive || p.kind === 'horde')
                continue;
            let hq = false;
            for (const q of this.players)
                if (q.team === p.team && q.alive && this.hqOf(q) > 0)
                    hq = true;
            if (!hq)
                this.defeat(p);
        }
        const teams = new Set();
        for (const p of this.players)
            if (p.alive)
                teams.add(p.team);
        if (this.cfg.mode === 'preziti') {
            if (!this.players.some(p => p.alive && p.kind !== 'horde'))
                this.finish(7);
        }
        else if (teams.size <= 1)
            this.finish(teams.size ? [...teams][0] : 0);
    }
    hqOf(p) {
        let n = 0;
        for (const e of this.ents)
            if (e.owner === p.id && e.def.key === 'velitelstvi')
                n++;
        return n;
    }
    finish(team) {
        this.winner = team;
        this.endAt = this.tick;
        this.emit(29 /* EK.Over */, 0, 0, 0, team);
    }
    defeat(p) {
        p.alive = false;
        for (const e of this.ents)
            if (e.owner === p.id && !e.dead)
                this.kill(e, null, -1, e.def.wall);
    }
    /* ───────────── Commands ───────────── */
    mine(p, c, from) {
        const a = [];
        for (let i = from; i < c.length; i++) {
            const e = this.byId[c[i]];
            if (e && e.owner === p && !e.dead)
                a.push(e);
        }
        return a;
    }
    give(e, o, q) {
        if (!q) {
            e.orders.length = 0;
            e.eng = 0;
        }
        if (e.orders.length < 40)
            e.orders.push(o);
        e.hold = false;
        e.auto = 0;
        e.stuck = 0;
        e.wt = -99;
    }
    apply(pi, c) {
        const p = this.players[pi];
        if (!p || !p.alive)
            return;
        switch (c[0]) {
            case 1 /* C.Move */:
            case 2 /* C.AMove */:
            case 3 /* C.Patrol */:
                this.group(this.mine(pi, c, 4).filter(e => !e.def.b), c[2] / 8, c[3] / 8, c[0], c[1]);
                break;
            case 4 /* C.Attack */: {
                const t = this.byId[c[2]];
                if (!t || t.team === p.team)
                    break;
                for (const e of this.mine(pi, c, 3)) {
                    if (e.def.b) {
                        for (const s of e.wp)
                            s.tgt = t.id;
                        e.eng = t.id;
                        continue;
                    }
                    if (!e.def.weapons.length)
                        continue;
                    this.give(e, order(3 /* OT.Attack */, t.x, t.y, t.id), c[1]);
                }
                break;
            }
            case 5 /* C.Stop */:
                for (const e of this.mine(pi, c, 1)) {
                    e.orders.length = 0;
                    e.eng = 0;
                    e.hold = false;
                    e.hx = e.x;
                    e.hy = e.y;
                    e.auto = 0;
                    if (e.def.b) {
                        e.q.length = 0;
                        e.prog = 0;
                        e.rep = false;
                    }
                }
                break;
            case 6 /* C.Hold */:
                for (const e of this.mine(pi, c, 1))
                    if (!e.def.b) {
                        e.orders.length = 0;
                        e.eng = 0;
                        e.hold = true;
                        e.hx = e.x;
                        e.hy = e.y;
                    }
                break;
            case 7 /* C.Build */: {
                const d = DEFS[c[2]];
                if (!d || !d.b || !this.allowed(p, d)) {
                    this.note(pi, 6 /* Note.Req */);
                    break;
                }
                for (const e of this.mine(pi, c, 5))
                    if (e.def.builds.includes(d.key) && !e.def.b)
                        this.give(e, order(6 /* OT.Build */, c[3], c[4], 0, d.id), c[1]);
                break;
            }
            case 20 /* C.Wall */: {
                const d = DEFS[c[2]];
                if (!d || !d.wall || !this.allowed(p, d))
                    break;
                const cells = wallLine(c[3], c[4], c[5], c[6]);
                for (const e of this.mine(pi, c, 7))
                    if (!e.def.b && e.def.builds.includes(d.key)) {
                        let q = c[1];
                        for (const [a, b] of cells) {
                            this.give(e, order(6 /* OT.Build */, a, b, 0, d.id), q);
                            q = 1;
                        }
                    }
                break;
            }
            case 8 /* C.Produce */: {
                const d = DEFS[c[1]], n = c[2];
                const f = this.mine(pi, c, 3).filter(e => e.def.b && e.build >= 1 && e.def.builds.includes(d.key));
                if (!f.length)
                    break;
                if (n > 0) {
                    if (!this.allowed(p, d)) {
                        this.note(pi, 6 /* Note.Req */);
                        break;
                    }
                    for (let i = 0; i < n; i++) {
                        let best = f[0];
                        for (const e of f)
                            if (e.q.length < best.q.length)
                                best = e;
                        if (best.q.length < 30)
                            best.q.push(d.id);
                    }
                }
                else
                    for (let i = 0; i < -n; i++) {
                        let best = null;
                        for (const e of f)
                            if (e.q.includes(d.id) && (!best || e.q.length > best.q.length))
                                best = e;
                        if (!best)
                            break;
                        const at = best.q.lastIndexOf(d.id);
                        best.q.splice(at, 1);
                        if (at === 0) {
                            p.metal += best.prog * this.price(p, d);
                            best.prog = 0;
                        }
                    }
                break;
            }
            case 9 /* C.Rally */:
                for (const e of this.mine(pi, c, 3))
                    if (e.def.builds.length && e.def.b) {
                        e.rx = c[1] / 8;
                        e.ry = c[2] / 8;
                    }
                break;
            case 10 /* C.Morph */: {
                const d = DEFS[c[1]];
                if (!d || !this.allowed(p, d)) {
                    this.note(pi, 6 /* Note.Req */);
                    break;
                }
                for (const e of this.mine(pi, c, 2))
                    if (e.build >= 1 && e.morph < 0 && e.def.up.includes(d.key)) {
                        e.morph = 0;
                        e.morphTo = d.id;
                    }
                break;
            }
            case 11 /* C.Repair */: {
                const t = this.byId[c[2]];
                if (!t || t.team !== p.team)
                    break;
                for (const e of this.mine(pi, c, 3))
                    if (e.def.bp > 0 && e !== t)
                        this.give(e, order(7 /* OT.Repair */, t.x, t.y, t.id), c[1]);
                break;
            }
            case 12 /* C.Reclaim */:
                for (const e of this.mine(pi, c, 4))
                    if (e.def.bp > 0)
                        this.give(e, order(8 /* OT.Reclaim */, c[2] / 8, c[3] / 8), c[1]);
                break;
            case 19 /* C.Guard */: {
                const t = this.byId[c[2]];
                if (!t || t.team !== p.team)
                    break;
                for (const e of this.mine(pi, c, 3))
                    if (!e.def.b && e !== t)
                        this.give(e, order(5 /* OT.Guard */, t.x, t.y, t.id), c[1]);
                break;
            }
            case 13 /* C.Sell */:
                for (const e of this.mine(pi, c, 1)) {
                    if (e.def.key === 'velitelstvi')
                        continue;
                    p.metal += e.def.cost * 0.5 * (e.build < 1 ? e.build : 1) * (e.hp / e.hpm);
                    this.kill(e, null, -1, true);
                }
                break;
            case 22 /* C.Cancel */:
                for (const e of this.mine(pi, c, 1)) {
                    if (e.build < 1) {
                        p.metal += e.def.cost * e.build * 0.9;
                        this.kill(e, null, -1, true);
                    }
                    else if (e.morph >= 0) {
                        p.metal += DEFS[e.morphTo].cost * e.morph;
                        e.morph = e.morphTo = -1;
                    }
                    else if (e.tech >= 0) {
                        p.metal += TECHS[e.tech].cost * e.techP;
                        e.tech = -1;
                        e.techP = 0;
                    }
                }
                break;
            case 18 /* C.Repeat */:
                for (const e of this.mine(pi, c, 2))
                    if (e.def.b)
                        e.rep = c[1] === 1;
                break;
            case 17 /* C.Tech */: {
                const e = this.byId[c[2]], t = TECHS[c[1]];
                if (!e || e.owner !== pi || e.def.key !== 'kancelar' || e.build < 1 || e.tech >= 0 || !t || p.techs & (1 << t.id))
                    break;
                if (this.ents.some(o => o.owner === pi && o.tech === t.id))
                    break;
                e.tech = t.id;
                e.techP = 0;
                break;
            }
            case 15 /* C.Card */: {
                const i = p.offer.indexOf(c[1]);
                if (i < 0 || p.pick <= 0)
                    break;
                p.cards.push(c[1]);
                p.cd.push(CARDS[c[1]].cd ? 5 * TPS : 0);
                p.pick--;
                p.offer = [];
                this.refreshMods(p);
                break;
            }
            case 14 /* C.Power */:
                usePower(this, p, c[1], c[2] / 8, c[3] / 8);
                break;
            case 16 /* C.Super */:
                useSuper(this, p, c[1], c[2] / 8, c[3] / 8);
                break;
            case 23 /* C.NextWave */:
                if (this.horde)
                    callWave(this, this.horde, p);
                break;
            case 24 /* C.Gift */: {
                const q = this.players[c[1]], a = Math.min(Math.max(0, c[2]), Math.floor(p.metal));
                if (q && q !== p && q.team === p.team && q.alive && a > 0) {
                    p.metal -= a;
                    q.metal += a;
                    this.emit(34 /* EK.Gift */, 0, 0, 0, a, pi, 0, q.id);
                }
                break;
            }
            case 21 /* C.GiveUp */:
                this.defeat(p);
                break;
        }
    }
    /** Formation move for any number of units. */
    group(us, x, y, c, q) {
        if (!us.length)
            return;
        x = clamp(x, 2, this.map.w - 2);
        y = clamp(y, 2, this.map.h - 2);
        const t = c === 1 /* C.Move */ ? 1 /* OT.Move */ : c === 2 /* C.AMove */ ? 2 /* OT.AMove */ : 4 /* OT.Patrol */;
        for (const air of [false, true]) {
            const g = us.filter(e => (e.def.nav === 4 /* Nav.Air */) === air);
            if (!g.length)
                continue;
            let cx = 0, cy = 0;
            for (const e of g) {
                cx += e.x;
                cy += e.y;
            }
            cx /= g.length;
            cy /= g.length;
            const f = atan2(y - cy, x - cx), fx = cos(f), fy = sin(f);
            const rank = (e) => {
                const w0 = e.def.weapons[0];
                return w0 ? (w0.still ? 30 : 0) + w0.range : 26;
            };
            g.sort((a, b) => rank(a) - rank(b) || a.id - b.id);
            let area = 0;
            for (const e of g)
                area += (2 * e.def.r + 0.34) * (2 * e.def.r + 0.34);
            const width = Math.sqrt(area * 1.9);
            const rows = [];
            let row = [], rw = 0;
            for (const e of g) {
                const s = 2 * e.def.r + 0.34;
                if (row.length && rw + s > width + 0.01) {
                    rows.push(row);
                    row = [];
                    rw = 0;
                }
                row.push(e);
                rw += s;
            }
            rows.push(row);
            const depth = rows.map(r => Math.max(...r.map(e => 2 * e.def.r + 0.34)));
            let back = -depth.reduce((a, b) => a + b, 0) / 2;
            let slow = 99;
            for (const e of g)
                slow = Math.min(slow, e.def.speed * (air ? 1 : this.players[e.owner].m.spd));
            const rad = Math.sqrt(area) * 0.75;
            for (let r = 0; r < rows.length; r++) {
                const R = rows[r];
                const lat = (e) => -(e.x - cx) * fy + (e.y - cy) * fx;
                R.sort((a, b) => lat(a) - lat(b) || a.id - b.id);
                let tot = 0;
                for (const e of R)
                    tot += 2 * e.def.r + 0.34;
                let s = -tot / 2;
                const bk = back + depth[r] / 2;
                for (const e of R) {
                    const sz = 2 * e.def.r + 0.34, l = s + sz / 2;
                    s += sz;
                    let ox = g.length === 1 ? x : x - fx * bk - fy * l, oy = g.length === 1 ? y : y - fy * bk + fx * l;
                    ox = clamp(ox, 1.6, this.map.w - 1.6);
                    oy = clamp(oy, 1.6, this.map.h - 1.6);
                    if (!air && !this.nav.free(ox, oy, e.def.nav, e.team)) {
                        const n = this.nav.nearest(ox, oy, e.def.nav, e.team, 9);
                        if (n) {
                            ox = n.x;
                            oy = n.y;
                        }
                    }
                    const o = order(t, ox, oy);
                    o.gx = x;
                    o.gy = y;
                    o.a = rad;
                    if (t !== 1 /* OT.Move */ && g.length > 1)
                        o.v = slow * 1.04;
                    this.give(e, o, q);
                    if (t === 4 /* OT.Patrol */ && !q) {
                        const b = order(4 /* OT.Patrol */, e.x, e.y);
                        b.a = rad;
                        b.v = o.v;
                        b.gx = cx;
                        b.gy = cy;
                        e.orders.push(b);
                    }
                }
                back += depth[r];
            }
        }
    }
    /** Change the terrain: crater or a flattened area. */
    deform(kind, x, y, r) {
        const { nav, map } = this, W = map.w + 1, ht = map.ht;
        const R = r * 1.35, x0 = Math.max(1, Math.floor(x - R)), x1 = Math.min(map.w - 1, Math.ceil(x + R));
        const y0 = Math.max(1, Math.floor(y - R)), y1 = Math.min(map.h - 1, Math.ceil(y + R));
        const held = (i, j) => {
            const { occ, w } = nav;
            return (occ[j * w + i] | occ[j * w + i - 1] | occ[(j - 1) * w + i] | occ[(j - 1) * w + i - 1]) !== 0;
        };
        if (kind === 'crater') {
            const base = nav.height(x, y), floor = base > 1.3 ? base - 2 : -1.35;
            for (let j = y0; j <= y1; j++)
                for (let i = x0; i <= x1; i++) {
                    if (held(i, j))
                        continue;
                    const d = dist(i, j, x, y) / r, k = j * W + i;
                    if (d < 1) {
                        const t = clamp((d - 0.42) / 0.58, 0, 1), f = t * t * (3 - 2 * t);
                        ht[k] = Math.min(ht[k], floor + (ht[k] - floor) * f);
                    }
                    else if (d < 1.3)
                        ht[k] += 0.3 * (1 - Math.abs(d - 1.12) / 0.18 > 0 ? 1 - Math.abs(d - 1.12) / 0.18 : 0);
                }
        }
        else {
            const nx = x1 - x0 + 1, tmp = new Float32Array(nx * (y1 - y0 + 1));
            for (let it = 0; it < 26; it++) {
                for (let j = y0; j <= y1; j++)
                    for (let i = x0; i <= x1; i++) {
                        const k = j * W + i;
                        tmp[(j - y0) * nx + i - x0] = (ht[k - 1] + ht[k + 1] + ht[k - W] + ht[k + W]) / 4;
                    }
                for (let j = y0; j <= y1; j++)
                    for (let i = x0; i <= x1; i++) {
                        const d = dist(i, j, x, y) / r;
                        if (d >= 1.3 || held(i, j))
                            continue;
                        const f = d < 0.8 ? 1 : (1.3 - d) / 0.5, k = j * W + i;
                        ht[k] += (tmp[(j - y0) * nx + i - x0] - ht[k]) * f;
                    }
            }
        }
        nav.terrain(x0 - 1, y0 - 1, x1, y1);
        this.emit(18 /* EK.Deform */, x, y, 0, r, kind === 'crater' ? 1 : 0);
    }
    /** Cheap state fingerprint for the two-player mode. */
    hash() {
        let h = this.tick | 0;
        const mix = (v) => { h = Math.imul(h ^ (v | 0), 0x01000193); h ^= h >>> 15; };
        mix(this.rng.s);
        mix(this.nextId);
        for (const p of this.players)
            mix(p.metal * 16);
        for (const e of this.ents) {
            mix(e.id);
            mix(e.x * 256);
            mix(e.y * 256);
            mix(e.hp * 8);
            mix(e.dir * 512);
        }
        mix(this.shots.length);
        return h >>> 0;
    }
    /** Shortest signed angle helper re-exported for callers holding only a world. */
    static ang(a, b) {
        return wrap(b - a);
    }
}
export { TECH, SLAG_BIOME };
