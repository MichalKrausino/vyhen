// The live 3D scene behind the menus: the title forged in hot steel, and a hall where every machine can be inspected.
import { fbm } from '../core/math.js';
import { DEFS, KEY, TPS } from '../sim/defs.js';
import { World } from '../sim/world.js';
const CFG = {
    map: { size: 112, slots: 2, seed: 5, biome: 0, liquid: 0.4, relief: 0.3, ore: 0.4 }, mode: 'bitva', metal: 0, cap: 500, fog: false, diff: 0,
    slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })),
};
const LX = 56, LZ = 58, HALL = { x: 56, z: 92 };
const WORD = [['letV', 3.95], ['letY', 4.05], ['letH', 4.25], ['letE', 3.75], ['letN', 4.3]];
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Stage {
    r;
    sc;
    cam;
    w;
    acc = 0;
    time = 0;
    letters = [];
    show = null;
    def = null;
    glow = 1;
    /** Turntable angle and speed, the finger can spin it. */
    yaw = 0.5;
    spin = 0.25;
    zoom = 1;
    view = { team: 0, sel: new Set(), hover: 0, ghost: null, aim: null, rally: [], dpr: 1, bars: 0, overlay: false };
    mode = 'titul';
    /** Screen area covered by panels, in CSS pixels. */
    pad = { l: 0, r: 0, t: 0, b: 0 };
    from = 1;
    constructor(r, sc, cam) {
        this.r = r;
        this.sc = sc;
        this.cam = cam;
    }
    open() {
        const w = (this.w = new World(CFG)), { map, nav } = w, W = map.w + 1;
        for (const e of w.ents)
            w.kill(e, null, -1, true);
        w.wrecks.length = 0;
        w.winner = 0;
        map.ores.length = map.vents.length = 0;
        w.oreUse.length = w.ventUse.length = 0;
        /* A terrace with a river of slag below it and cliffs behind. */
        for (let z = 0; z <= map.h; z++)
            for (let x = 0; x <= map.w; x++) {
                const n = fbm(x * 0.07, z * 0.07, 9, 4) - 0.5, river = LZ + 7.4 + Math.sin(x * 0.11) * 1.9 + Math.sin(x * 0.043 + 1) * 2.2, d = Math.abs(z - river);
                let h = n * 0.22;
                h -= (1 - smooth(2.6, 5.4, d + n * 3)) * 2.1;
                const back = smooth(41 + n * 12, 37 + n * 12, z + Math.abs(x - LX) * -0.03);
                h += back * 2.5 + smooth(30, 22, z) * 2.2 + back * n * 1.6;
                h += smooth(24, 32, Math.abs(x - LX) + n * 9) * smooth(LZ + 6, LZ + 1, z) * 2.4;
                const f = smooth(17, 11, Math.hypot(x - HALL.x, z - HALL.z));
                h = h * (1 - f);
                if (Math.abs(x - LX) < 13 && z > LZ - 3.5 && z < LZ + 2.5)
                    h *= 0.15;
                map.ht[z * W + x] = h;
            }
        nav.terrain(0, 0, map.w - 1, map.h - 1);
        nav.reset();
        const put = (k, x, z) => { const e = w.place(KEY[k], 0, x, z, 1); e.charge = 0.7; };
        put('kolosarna', 53, 43);
        put('tavirna', 44, 45);
        put('parni', 41, 49);
        put('parni', 38, 47);
        put('strojirna', 62, 45);
        put('bleskojem', 71, 50);
        put('parni', 68, 46);
        put('fuze', 47, 38);
        put('dvojdelo', 37, 53);
        put('dvojdelo', 73, 53);
        put('kancelar', 67, 40);
        for (const e of w.ents)
            if (e.def.builds.length) {
                e.q.push(KEY.kladivo.id);
                e.prog = 0.3;
            }
        const sv = w.spawn(KEY.svarog, 0, 44, 53.5, 0.35), tr = w.spawn(KEY.triglav, 0, 70, 49, 2.6);
        const go = (id, x, z) => w.apply(0, [3 /* C.Patrol */, 0, x * 8, z * 8, id]);
        go(sv.id, 48, 53);
        go(tr.id, 60, 50.5);
        const row = ['kovadlina', 'kladivo', 'kladivo', 'perlik'].map((k, i) => w.spawn(KEY[k], 0, 50 + i * 2.6, 51.4, 0).id);
        w.apply(0, [3 /* C.Patrol */, 0, 66 * 8, 51.4 * 8, ...row]);
        w.apply(0, [3 /* C.Patrol */, 0, 74 * 8, 34 * 8, w.spawn(KEY.perun, 0, 42, 33, 0).id]);
        w.wrecks.length = 0;
        /* Letters stand on the edge of the terrace. */
        const S = 4.5, tot = WORD.reduce((a, l) => a + l[1], 0);
        let x = LX - tot / 2;
        this.letters = WORD.map(([key, wd]) => { const e = { key, x: x + wd / 2, z: LZ, h: 0, a: Math.PI / 2, s: S, heat: 0.4, team: 11 }; x += wd; return e; });
        this.sc.open = true;
        this.sc.setWorld(w);
        for (const e of this.letters)
            e.h = this.r.sample(e.x, e.z) - 0.1;
        this.from = 1;
        this.sc.extra = this.letters;
    }
    /** Put a machine on the turntable. */
    inspect(d, color = 0) {
        this.def = d;
        if (!d) {
            this.show = null;
            this.sc.extra = this.letters;
            return;
        }
        const h = this.r.sample(HALL.x, HALL.z);
        this.show = { key: d.key, x: HALL.x, z: HALL.z, h: h + (d.b ? 0 : d.alt ? 1.1 : 0.02), a: 0, s: 1, heat: 0.95, team: color, full: true, spin: 0 };
        this.sc.extra = [this.show];
        this.sc.fx.dust(HALL.x, HALL.z, Math.max(0.6, d.r), 8);
    }
    frame(dt) {
        const { cam, w } = this;
        this.time += dt;
        this.acc = Math.min(this.acc + dt * TPS, 3);
        while (this.acc >= 1) {
            this.acc--;
            w.step([]);
            // The idle works never finish their job, so smoke and lights stay on.
            for (const e of w.ents)
                if (e.q.length)
                    e.prog = 0.3;
            this.sc.events(0);
        }
        const k = cam.h / Math.max(1, this.cssH), p = this.pad;
        cam.padL = p.l * k;
        cam.padR = p.r * k;
        cam.padT = p.t * k;
        cam.padB = p.b * k;
        const fw = Math.max(80, cam.w - cam.padL - cam.padR), fh = Math.max(80, cam.h - cam.padT - cam.padB), T = Math.tan(cam.fov / 2);
        if (this.mode === 'titul') {
            this.from = Math.max(0, this.from - dt * 0.32);
            const e = this.from * this.from * (3 - 2 * this.from);
            // The word has to fit the free width.
            const need = (21.6 / (2 * T)) * (cam.h / fw), high = (9.5 / (2 * T)) * (cam.h / fh);
            cam.dist = Math.max(21, need, high) * (1 + e * 0.16);
            cam.pitchFix = 0.4 + Math.min(0.14, Math.max(0, cam.dist - 34) * 0.004);
            cam.yaw = Math.sin(this.time * 0.13) * 0.07 + e * 0.2;
            cam.x = LX;
            cam.z = LZ;
            cam.y = 2.1;
            this.glow = 1.42 + Math.sin(this.time * 0.6) * 0.1;
            this.letters.forEach((l, i) => { l.heat = this.glow + Math.sin(this.time * 1.3 + i * 1.7) * 0.1 + (Math.sin(this.time * 9 + i * 2.1) * Math.sin(this.time * 5.3 + i)) * 0.04 + e * 0.9; });
            if (Math.random() < dt * 2.4) {
                const l = this.letters[Math.floor(Math.random() * 5)];
                this.sc.fx.sparks(l.x + (Math.random() - 0.5) * 2, l.h + Math.random() * 4.4, l.z + 0.4, 9, 2.4, [3.2, 1.3, 0.3]);
            }
            for (const l of this.letters)
                this.r.disc(l.x, l.z + 0.8, 4.2, 1, 1.5, 0.45, 0.08, 0.34, 0, 0.05);
        }
        else if (this.show && this.def) {
            const d = this.def, s = this.show, big = Math.max(d.b ? d.w * 0.8 : d.r * 1.5, d.tall * 0.85, ...d.weapons.map(g => (g.turn ? g.len + Math.abs(g.m[0]) : 0) * 0.8));
            s.heat = Math.max(0, s.heat - dt * 0.75);
            s.spin = (s.spin ?? 0) + dt;
            this.yaw += this.spin * dt;
            s.a = this.yaw;
            cam.dist = (Math.max((big * 2.5 * cam.h) / fw, (big * 2.4 * cam.h) / fh) / (2 * T)) * this.zoom;
            cam.pitchFix = 0.5;
            cam.yaw = 0;
            cam.x = s.x;
            cam.z = s.z;
            cam.y = s.h + d.tall * 0.42;
            if (d.alt)
                s.h = this.r.sample(HALL.x, HALL.z) + 1.0 + d.tall * 0.4 + Math.sin(this.time * 1.4) * 0.07;
        }
        this.view.dpr = k;
        cam.update(this.time);
        this.sc.frame(this.acc, dt, this.view);
    }
    cssH = 1;
    close() {
        this.sc.extra = [];
        this.sc.open = false;
        const c = this.cam;
        c.pitchFix = c.yaw = c.padL = c.padR = c.padT = c.padB = 0;
    }
}
export { DEFS };
