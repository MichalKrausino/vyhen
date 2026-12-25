import { DEFS } from '../sim/defs.js';
import { S } from '../ui/settings.js';
import { Music } from './music.js';
import { RATE, RECIPES } from './synth.js';
const MAXV = 26;
export class Sound {
    cam;
    ctx = null;
    fx;
    mus;
    mlp;
    slow;
    bufs = new Map();
    todo = [];
    last = new Map();
    voices = 0;
    music = null;
    fight = 0;
    sun = null;
    wantMode = 'titul';
    constructor(cam) {
        this.cam = cam;
        // Interface sounds first, so that the very first tap is heard.
        const first = ['klik', 'vyber', 'stavba', 'rozkaz', 'kovadlina', 'tom'];
        for (const k of [...first, ...Object.keys(RECIPES).filter(k => !first.includes(k))])
            for (let v = 0; v < RECIPES[k].n; v++)
                this.todo.push([k, v]);
    }
    /** Browsers allow sound only after a touch. */
    wake() {
        if (this.ctx) {
            if (this.ctx.state !== 'running')
                void this.ctx.resume();
            return;
        }
        const A = window.AudioContext ?? window.webkitAudioContext;
        if (!A)
            return;
        const nav = navigator;
        // Respect the silent switch and let the player's own music play on.
        try {
            if (nav.audioSession)
                nav.audioSession.type = 'ambient';
        }
        catch { /* older systems */ }
        const c = (this.ctx = new A({ latencyHint: 'interactive' }));
        const comp = c.createDynamicsCompressor(), top = c.createGain();
        comp.threshold.value = -16;
        comp.knee.value = 14;
        comp.ratio.value = 5;
        comp.attack.value = 0.004;
        comp.release.value = 0.2;
        top.gain.value = 0.85;
        comp.connect(top);
        top.connect(c.destination);
        this.fx = c.createGain();
        this.fx.connect(comp);
        this.mlp = c.createBiquadFilter();
        this.mlp.type = 'lowpass';
        this.mlp.frequency.value = 16000;
        this.mus = c.createGain();
        this.mus.connect(this.mlp);
        this.slow = c.createGain();
        this.mlp.connect(this.slow);
        this.slow.connect(comp);
        this.volume();
        this.music = new Music(c, this.mus, (k, v = 0) => this.bufs.get(k)?.[v] ?? this.bufs.get(k)?.[0]);
        this.music.mode = this.wantMode;
        this.music.start();
        void c.resume();
    }
    volume() {
        if (!this.ctx)
            return;
        const t = this.ctx.currentTime;
        this.fx.gain.setTargetAtTime(S.sound * S.sound * 1.1, t, 0.03);
        this.mus.gain.setTargetAtTime(S.music * S.music * 1.5, t, 0.05);
    }
    scene(m) { this.wantMode = m; this.music?.restart(m); this.fight = 0; if (m !== 'hra')
        this.sunOff(); }
    /** Muffle the music behind a panel. */
    muffle(on) { if (this.ctx)
        this.mlp.frequency.setTargetAtTime(on ? 520 : 16000, this.ctx.currentTime, 0.12); }
    /** Continue after the page was hidden; never the first start. */
    resume() { if (this.ctx)
        void this.ctx.resume(); }
    sleep() { if (this.ctx?.state === 'running')
        void this.ctx.suspend(); }
    /** Called every frame: prepare more sounds, let the music follow the fight. */
    tick(dt, steps) {
        if (!this.ctx)
            return;
        for (let i = 0; i < 2 && this.todo.length; i++) {
            const [k, v] = this.todo.shift(), a = RECIPES[k].make(v), b = this.ctx.createBuffer(1, a.length, RATE);
            b.getChannelData(0).set(a);
            let l = this.bufs.get(k);
            if (!l)
                this.bufs.set(k, (l = []));
            l[v] = b;
        }
        this.fight = Math.max(0, this.fight - dt * 0.055);
        if (this.music)
            this.music.heat = Math.min(1, 0.16 + this.fight);
        for (const [x, z, k] of steps)
            this.play('krok', x, z, k, 0.9 + Math.random() * 0.2);
    }
    /** Play something in the world. Returns quietly when it would not be heard. */
    play(k, x, z, vol = 1, rate = 1, gap = 0.045) {
        const c = this.cam, half = (c.w / 2 / c.scale) || 20, dx = (x - c.x) / half, dz = (z - c.z) / half, d = Math.sqrt(dx * dx + dz * dz * 1.6);
        const near = Math.min(1, 30 / c.dist), g = (vol * (0.32 + 0.68 * near)) / (1 + d * d * 1.5);
        if (g < 0.035)
            return;
        this.out(k, g, rate * (0.96 + Math.random() * 0.08), Math.max(-0.85, Math.min(0.85, dx * 0.7)), gap, false);
    }
    out(k, vol, rate, pan, gap, ui) {
        const c = this.ctx, l = this.bufs.get(k);
        if (!c || c.state !== 'running' || !l || S.sound <= 0)
            return;
        const t = c.currentTime, was = this.last.get(k) ?? -9;
        if (t - was < gap || (this.voices >= MAXV && !ui && vol < 0.6) || this.voices > MAXV + 8)
            return;
        this.last.set(k, t);
        const b = l[Math.floor(Math.random() * l.length)];
        if (!b)
            return;
        const s = c.createBufferSource(), g = c.createGain();
        s.buffer = b;
        s.playbackRate.value = rate;
        g.gain.value = vol * RECIPES[k].vol;
        s.connect(g);
        if (pan && c.createStereoPanner) {
            const p = c.createStereoPanner();
            p.pan.value = pan;
            g.connect(p);
            p.connect(this.fx);
        }
        else
            g.connect(this.fx);
        this.voices++;
        s.onended = () => { this.voices--; };
        s.start();
    }
    ui(k, vol = 1, rate = 1, gap = 0.03) { this.out(k, vol, rate, 0, gap, true); }
    /** Turn what happened in the last tick into sound. */
    events(w, team, me, lit) {
        if (!this.ctx)
            return;
        let guns = 0, sun = null;
        for (const e of w.ents)
            if (e.beam > 0)
                sun = { x: e.bmx, y: e.bmy };
        this.sunAt(sun);
        for (let i = 0; i < w.evN; i++) {
            const e = w.ev[i], x = e.x, z = e.y, mine = e.o === me;
            const see = e.k === 17 /* EK.Nuke */ || e.k === 16 /* EK.Launch */ || mine || lit(x, z);
            if (!see)
                continue;
            switch (e.k) {
                case 1 /* EK.Shot */: {
                    const d = DEFS[e.a].weapons[e.b];
                    guns++;
                    if (d.proj === 0 /* Proj.Bullet */)
                        this.play('kulomet', x, z, 0.75, 1, 0.05);
                    else if (d.proj === 9 /* Proj.Flak */)
                        this.play('flak', x, z, 0.8, 1, 0.06);
                    else if (d.proj === 1 /* Proj.Shell */) {
                        if (d.dmg > 300)
                            this.play('zdrc', x, z, 1, 0.7);
                        else if (d.dmg >= 60)
                            this.play('delo2', x, z, 0.85, d.dmg > 100 ? 0.9 : 1.1, 0.06);
                        else
                            this.play('delo', x, z, 0.75, d.dmg < 30 ? 1.35 : 1.05, 0.05);
                    }
                    else if (d.proj === 2 /* Proj.Arty */)
                        this.play('arty', x, z, d.dmg > 900 ? 1.7 : d.dmg < 100 ? 0.65 : 0.95, d.dmg > 900 ? 0.62 : d.dmg < 100 ? 1.3 : 1, 0.07);
                    else if (d.proj === 3 /* Proj.Missile */)
                        this.play('raketa', x, z, 0.7, 1, 0.07);
                    else if (d.proj === 10 /* Proj.Slag */) {
                        this.play('arty', x, z, 1.1, 0.8);
                        this.play('plamen', x, z, 1.4, 0.7);
                    }
                    break;
                }
                case 6 /* EK.Flame */:
                    this.play('plamen', x, z, 0.8, 1, 0.3);
                    break;
                case 3 /* EK.Beam */:
                    this.play('paprsek', x, z, 0.8, 1, 0.07);
                    break;
                case 4 /* EK.Arc */:
                    guns += 2;
                    this.play('blesk', x, z, DEFS[e.a].giant ? 1.2 : 0.8, DEFS[e.a].giant ? 0.75 : 1, 0.08);
                    break;
                case 5 /* EK.Rail */:
                    guns += 2;
                    this.play('prurazna', x, z, 1, 1, 0.06);
                    break;
                case 7 /* EK.Boom */:
                    if (e.b === 1)
                        this.play('vybuch2', x, z, 0.9, 1, 0.08);
                    else if (e.a > 3)
                        this.play('vybuch2', x, z, 1, 0.9, 0.08);
                    else
                        this.play('vybuch1', x, z, e.a > 0 ? 0.35 + e.a * 0.16 : 0.22, e.a > 1.4 ? 0.9 : 1.25, 0.06);
                    break;
                case 8 /* EK.Death */: {
                    const d = DEFS[e.a];
                    if (e.x2) {
                        if (mine)
                            this.play('stavba', x, z, 0.8, 0.6);
                        break;
                    }
                    if (d.wall)
                        this.play('zdrc', x, z, 0.7, 0.8);
                    else if (d.giant) {
                        this.play('vybuch3', x, z, 1.6, 0.85);
                        this.ui('vybuch3', 0.35, 0.7);
                    }
                    else if (d.b)
                        this.play(d.w >= 3 ? 'vybuch3' : 'vybuch2', x, z, 0.9, d.w >= 4 ? 0.9 : 1.1, 0.12);
                    else
                        this.play(d.tier > 1 || d.arm === 1 /* Arm.Heavy */ ? 'vybuch2' : 'vybuch1', x, z, d.tier > 1 ? 0.75 : 0.55, d.tier > 2 ? 0.9 : 1.15, 0.08);
                    break;
                }
                case 22 /* EK.Place */:
                    if (mine)
                        this.play('stavba', x, z, 0.8, 0.8);
                    break;
                case 9 /* EK.Built */:
                    if (mine) {
                        if (DEFS[e.a].wall)
                            this.play('stavba', x, z, 0.5, 1.2, 0.15);
                        else
                            this.ui('hotovo', 0.75, 1, 0.5);
                    }
                    break;
                case 11 /* EK.Morph */:
                case 12 /* EK.Tech */:
                    if (mine)
                        this.ui('hotovo', 0.9, 0.84, 0.5);
                    break;
                case 10 /* EK.Made */:
                    if (mine) {
                        if (DEFS[e.a].giant) {
                            this.ui('vlna', 0.9, 0.8);
                            this.ui('krok', 1.2, 0.8);
                        }
                        else
                            this.play('stroj', x, z, 0.7, DEFS[e.a].alt ? 1.7 : DEFS[e.a].tier > 1 ? 0.8 : 1.1, 0.2);
                    }
                    break;
                case 13 /* EK.Under */:
                    if (mine) {
                        this.ui('poplach', 0.9, 1, 7);
                        this.fight = Math.min(0.9, this.fight + 0.25);
                    }
                    break;
                case 14 /* EK.ShieldHit */:
                    this.play('stit', x, z, 0.8, 1, 0.05);
                    break;
                case 15 /* EK.ShieldDown */:
                    this.play('stitdolu', x, z, 1);
                    break;
                case 16 /* EK.Launch */:
                    this.play('start', x, z, 1.4);
                    if (w.players[e.o]?.team !== team)
                        this.ui('sirena', 0.8, 1, 2);
                    break;
                case 17 /* EK.Nuke */:
                    this.ui('bomba', Math.max(0.45, 1.2 - Math.hypot(x - this.cam.x, z - this.cam.z) / 110));
                    this.fight = 1;
                    break;
                case 28 /* EK.Intercept */:
                    this.ui('vybuch2', 0.8, 0.8);
                    break;
                case 30 /* EK.Quake */:
                    this.play('zem', x, z, 1.5);
                    break;
                case 19 /* EK.Level */:
                    if (mine)
                        this.ui('povyseni', 0.9);
                    break;
                case 20 /* EK.Wave */:
                    this.ui('vlna', 1, e.b === 7 ? 0.7 : 1);
                    break;
                case 27 /* EK.Weld */:
                    this.play('svar', x, z, 0.8, 1, 0.11);
                    break;
                case 32 /* EK.Salvage */:
                    this.play('svar', x, z, 0.8, 0.7, 0.13);
                    break;
                case 25 /* EK.Crush */:
                    this.play('zdrc', x, z, 0.8);
                    break;
                case 26 /* EK.Eat */:
                    this.play('zdrc', x, z, 0.8, 0.6, 0.3);
                    break;
                case 33 /* EK.Hot */:
                    this.play('vybuch2', x, z, 0.8, 1.1);
                    break;
                case 24 /* EK.Power */:
                    if (mine)
                        this.ui('utok', 0.8);
                    break;
                case 29 /* EK.Over */:
                    this.ui(e.a === team ? 'povyseni' : 'stitdolu', 1, e.a === team ? 0.84 : 0.7);
                    this.fight = 0;
                    break;
            }
        }
        if (guns)
            this.fight = Math.min(0.85, this.fight + guns * 0.0045);
    }
    sunAt(p) {
        if (!p) {
            this.sunOff();
            return;
        }
        const b = this.bufs.get('slunce')?.[0], c = this.ctx;
        if (!this.sun && b) {
            const s = c.createBufferSource(), g = c.createGain();
            s.buffer = b;
            s.loop = true;
            g.gain.value = 0;
            s.connect(g);
            g.connect(this.fx);
            s.start();
            this.sun = { s, g };
        }
        if (this.sun) {
            const d = Math.hypot(p.x - this.cam.x, p.y - this.cam.z) / this.cam.dist;
            this.sun.g.gain.setTargetAtTime(RECIPES.slunce.vol / (1 + d * d * 2), c.currentTime, 0.12);
        }
    }
    sunOff() { if (this.sun && this.ctx) {
        const q = this.sun;
        this.sun = null;
        q.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
        q.s.stop(this.ctx.currentTime + 0.8);
    } }
}
