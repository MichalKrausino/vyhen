import { CARDS } from '../sim/doctrine.js';
import { Guide } from '../ui/guide.js';
import { Hud } from '../ui/hud.js';
import { S } from '../ui/settings.js';
import { Control } from './control.js';
import { Input } from './input.js';
import { Rig } from './rig.js';
export class Match {
    s;
    r;
    cam;
    sc;
    hk;
    rig;
    ctl;
    input;
    hud;
    view;
    ended = false;
    guide = null;
    constructor(s, r, cam, sc, P, cv, hk) {
        this.s = s;
        this.r = r;
        this.cam = cam;
        this.sc = sc;
        this.hk = hk;
        const w = s.w, p = s.p, hq = w.ents.find(e => e.owner === s.me && e.def.key === 'velitelstvi');
        sc.open = false;
        sc.extra = [];
        sc.setWorld(w);
        cam.dist = innerHeight < 520 ? 27 : 31;
        cam.x = hq?.x ?? p.sx;
        cam.z = (hq?.y ?? p.sy) + 1.5;
        this.rig = new Rig(cam, w);
        this.rig.jump(cam.x, cam.z, cam.dist, true);
        this.ctl = new Control(s, cam, this.rig, sc);
        this.ctl.beep = k => hk.beep(k);
        this.hud = new Hud(s, this.ctl, this.rig, sc, P, {
            pause: () => hk.pause(), pick: () => hk.pick(), click: () => hk.click(),
            speed: () => { s.speed = s.speed === 1 ? 1.5 : s.speed === 1.5 ? 2 : s.speed === 2 ? 0.5 : 1; hk.click(); },
        });
        this.input = new Input(cv, this.ctl, {
            rect: q => this.hud.rect(q), held: q => this.hud.held(q), key: e => this.hud.key(e), esc: () => hk.pause(), back: () => { if (!this.hud.tab)
                return false; this.hud.setTab(''); return true; }, alertJump: () => this.hud.jumpAlert(), acted: () => this.hud.refresh(),
            touch: () => { hk.wake(); this.hud.touched(); this.hud.touch = !this.input.mouse; },
        });
        this.hud.touch = matchMedia('(pointer:coarse)').matches;
        this.view = { team: s.team, sel: this.ctl.sel, hover: 0, ghost: null, aim: null, rally: [], dpr: 1, bars: S.bars, overlay: true };
        s.hooks.push(() => {
            sc.events(s.team);
            hk.sound(w, s.team);
            this.hud.events(w);
            if (w.winner >= 0 && !this.ended)
                for (let i = 0; i < w.evN; i++)
                    if (w.ev[i].k === 29 /* EK.Over */) {
                        this.ended = true;
                        hk.over(w.winner);
                    }
        });
    }
    get over() { return this.ended; }
    frame(dt, dpr) {
        const { s, cam, ctl, input, view, hud, rig } = this;
        ctl.dpr = dpr;
        input.tick(dt);
        s.update(dt);
        rig.update(dt);
        this.pads(dpr);
        cam.update(this.r.time);
        view.dpr = dpr;
        view.bars = S.bars;
        view.hover = input.hover;
        view.ghost = ctl.ghosts();
        const m = ctl.mode;
        view.aim = (m.k === 'sila' || m.k === 'zbran') && m.set ? { x: m.x, y: m.y, r: ctl.aimR(), hostile: m.k === 'zbran' || !['opravy', 'druzice', 'stit', 'vysadek'].includes(cardKey(m.card)) } : null;
        view.rally = ctl.rallies();
        view.marks = ctl.marks.map(q => ({ x: q.x, y: q.y, k: q.k, t: Math.min(1, (s.w.tick + s.alpha - q.t) / 12) }));
        view.plans = ctl.units().some(e => e.def.bp > 0) || m.k === 'stavba' ? ctl.plans() : [];
        view.beacons = this.guide?.beacon() ?? [];
        this.sc.frame(s.alpha, s.paused ? 0 : dt * (s.src.solo ? s.speed : 1), view);
        hud.frame(dt);
        this.guide?.frame(s.paused ? 0 : dt);
    }
    startGuide() { this.guide = new Guide(this); }
    /** The middle of the free part of the screen is where the camera looks. */
    pads(dpr) {
        const c = this.cam;
        c.padT = 40 * dpr;
        c.padB = (innerHeight < 520 ? 56 : innerHeight > innerWidth ? 190 : 90) * dpr;
        c.padL = c.padR = 0;
    }
    /** Take over the view and choices of an earlier screen of the same match. */
    like(o) {
        this.rig.jump(o.rig.x, o.rig.z, o.rig.d, true);
        for (const i of o.ctl.sel)
            this.ctl.sel.add(i);
        o.ctl.groups.forEach((a, i) => { this.ctl.groups[i] = [...a]; });
        this.ctl.signal = o.ctl.signal;
        this.hud.tab = o.hud.tab;
        this.ended = o.ended;
        if (o.guide && !o.guide.over)
            this.startGuide();
    }
    dispose() { this.input.dispose(); this.hud.root.remove(); }
}
const cardKey = (id) => CARDS[id].key;
