// Application shell: start-up, frame loop, switching between menus and matches, saving.
import { Sound } from './audio/sound.js';
import { Match } from './play/match.js';
import { Session, Solo } from './play/session.js';
import { Camera } from './render/camera.js';
import { drawIcons } from './render/icons.js';
import { Renderer } from './render/renderer.js';
import { Scene } from './render/scene.js';
import { TPS } from './sim/defs.js';
import { BIOME_NAMES } from './sim/map.js';
import { loadWorld, pack, saveWorld, unpack } from './sim/save.js';
import { World } from './sim/world.js';
import { btn, clock, h, icon } from './ui/dom.js';
import { Portraits } from './ui/portraits.js';
import { Screens, cardPick, endPanel, help, overlay, settings } from './ui/screens.js';
import { S, save, store } from './ui/settings.js';
import { Stage } from './ui/stage.js';
const SAVE = 'vyhen.hra';
class App {
    cv = document.getElementById('hra');
    ui = document.getElementById('ui');
    r;
    sc;
    P;
    stage;
    cam = new Camera();
    snd = new Sound(this.cam);
    screens;
    match = null;
    panel = null;
    dpr = 1;
    last = 0;
    slow = 0;
    fast = 0;
    avg = 16;
    saveT = 0;
    hold = false;
    lastCfg = null;
    raf = 0;
    boot() {
        this.graphics();
        this.screens = new Screens(this);
        addEventListener('resize', () => this.size());
        addEventListener('orientationchange', () => setTimeout(() => this.size(), 120));
        document.addEventListener('visibilitychange', () => { if (document.hidden) {
            this.snd.sleep();
            this.autosave();
            if (this.match?.s.src.solo && !this.panel)
                this.pause();
        }
        else
            this.snd.resume(); });
        for (const n of ['pointerup', 'touchend', 'keydown'])
            document.addEventListener(n, () => this.snd.wake(), { passive: true });
        addEventListener('pagehide', () => this.autosave());
        addEventListener('keydown', e => { if (e.key === 'Escape' && !this.match && !e.defaultPrevented)
            this.screens.back(); });
        this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.r.lost = true; });
        this.cv.addEventListener('webglcontextrestored', () => this.restore());
        this.menu();
        this.last = performance.now();
        const loop = (t) => { this.raf = requestAnimationFrame(loop); this.frame(t); };
        this.raf = requestAnimationFrame(loop);
        document.getElementById('boot')?.remove();
    }
    graphics() {
        const low = S.quality === 1 || (S.quality === 0 && matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 700);
        this.r = new Renderer(this.cv, S.quality === 1 ? 0 : low ? 1 : 2);
        this.r.setIcons(drawIcons());
        this.sc = new Scene(this.r, this.cam);
        this.P = new Portraits(this.r, this.sc);
        this.stage = new Stage(this.r, this.sc, this.cam);
        this.size();
        this.apply();
    }
    /** The browser threw the graphics away (common on phones after a while in the background). */
    restore() {
        const w = this.match?.s.w, open = this.sc.open;
        this.graphics();
        if (this.match && w)
            location.reload();
        else {
            this.sc.open = open;
            this.menu();
        }
    }
    size() {
        const w = this.cv.clientWidth || innerWidth, hh = this.cv.clientHeight || innerHeight;
        this.dpr = Math.min(2, devicePixelRatio || 1);
        const W = Math.round(w * this.dpr), H = Math.round(hh * this.dpr);
        this.cam.w = W;
        this.cam.h = H;
        this.stage.cssH = hh;
        this.r.resize(W, H);
        this.screens?.layout();
    }
    apply() {
        this.sc.fx.shakeOn = S.shake;
        this.snd.volume();
        if (S.quality === 2 && this.r.scale !== 1) {
            this.r.scale = 1;
            this.size();
        }
    }
    click() { this.snd.wake(); this.snd.ui('klik'); }
    /* ───────────── Frame ───────────── */
    frame(t) {
        if (this.hold || this.r.lost) {
            this.last = t;
            return;
        }
        const raw = (t - this.last) / 1000, dt = Math.min(0.1, Math.max(0.001, raw));
        this.last = t;
        this.P.tick(this.match ? 2 : 1);
        if (this.match)
            this.match.frame(dt, this.dpr);
        else
            this.stage.frame(dt);
        this.snd.tick(dt, this.sc.steps);
        this.r.render(this.cam, dt, true);
        this.pace(raw * 1000);
        if (this.match && this.match.s.src.solo && !this.match.over && t - this.saveT > 45000) {
            this.saveT = t;
            this.autosave();
        }
    }
    /** Lower the internal resolution when frames take too long, raise it when there is room. */
    pace(ms) {
        if (S.quality === 2 || ms > 250 || document.hidden)
            return;
        this.avg += (ms - this.avg) * 0.05;
        if (this.avg > 21.5) {
            this.slow++;
            this.fast = 0;
        }
        else if (this.avg < 17.6) {
            this.fast++;
            this.slow = 0;
        }
        else
            this.slow = this.fast = 0;
        if (this.slow > 45 && this.r.scale > 0.55) {
            this.r.scale = Math.max(0.55, this.r.scale - 0.1);
            this.slow = 0;
            this.avg = 18;
            this.size();
        }
        else if (this.fast > 600 && this.r.scale < 1) {
            this.r.scale = Math.min(1, this.r.scale + 0.1);
            this.fast = 0;
            this.size();
        }
    }
    /* ───────────── Menus ───────────── */
    menu() {
        this.match?.dispose();
        this.match = null;
        this.closePanel();
        this.ui.replaceChildren(this.screens.root);
        this.stage.open();
        this.screens.open('titul');
        this.snd.scene('titul');
        this.snd.muffle(false);
    }
    extras() { return null; }
    duo(root, back) {
        root.append(h('section', 'sheet', h('header', '', btn('back', () => { this.click(); back(); }, icon('zpet'), h('span', '', 'Zpět')), h('h2', '', 'Ve dvou'))));
        return () => { };
    }
    start(cfg, guided = false) {
        this.lastCfg = cfg;
        this.play(new World(cfg), 0, new Solo(0));
        if (guided)
            this.match.startGuide();
    }
    play(w, me, src) {
        this.stage.close();
        this.match?.dispose();
        this.closePanel();
        this.ui.replaceChildren();
        const s = new Session(w, me, src);
        this.match = new Match(s, this.r, this.cam, this.sc, this.P, this.cv, {
            pause: () => this.pause(), pick: () => this.pick(), over: t => this.over(t), sound: (q, t) => this.snd.events(q, t, me, (x, z) => { const m = q.map; const i = Math.floor(z) * m.w + Math.floor(x); return this.sc.open || q.fog.vis[t][i] > 0; }), beep: k => this.snd.ui(k), click: () => this.click(), wake: () => this.snd.wake(),
        });
        this.ui.append(this.match.hud.root);
        this.snd.scene('hra');
        this.saveT = performance.now();
    }
    /* ───────────── Panels ───────────── */
    show(o) {
        this.closePanel();
        this.panel = o;
        this.ui.append(o);
        this.snd.muffle(true);
        if (this.match)
            this.match.input.on = false;
        (o.querySelector('[data-first]') ?? o.querySelector('.box'))?.focus({ preventScroll: true });
    }
    closePanel() {
        if (this.panel)
            this.snd.muffle(false);
        this.panel?.remove();
        this.panel = null;
        if (this.match)
            this.match.input.on = true;
    }
    pause() {
        const m = this.match;
        if (!m || m.over) {
            if (m?.over)
                this.finish();
            return;
        }
        if (this.panel)
            return;
        const solo = m.s.src.solo;
        if (solo)
            m.s.paused = true;
        const go = () => { if (solo)
            m.s.paused = false; this.closePanel(); };
        const main = btn('go', () => { this.click(); go(); }, h('span', '', 'Pokračovat'));
        main.dataset.first = '1';
        let sure = false;
        const up = btn('plain bad', () => { this.click(); if (!sure) {
            sure = true;
            up.textContent = 'Opravdu vzdát? Klepni znovu';
            return;
        } m.s.send([21 /* C.GiveUp */]); go(); }, 'Vzdát se');
        const o = overlay('b-pause', solo ? 'Pauza' : 'Nabídka', !solo && h('p', 'sub', 'Hra běží dál, spoluhráč nečeká.'), h('div', 'col', main, btn('plain', () => { this.click(); this.sub('Nastavení', settings(this, true), () => { this.closePanel(); this.pause(); }); }, 'Nastavení'), btn('plain', () => { this.click(); this.sub('Ovládání', help(), () => { this.closePanel(); this.pause(); }); }, 'Ovládání'), solo && btn('plain', () => { this.click(); this.autosave(); this.menu(); }, 'Uložit a odejít do nabídky'), up));
        o.addEventListener('keydown', e => { if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            go();
        } });
        this.show(o);
    }
    sub(title, body, back) {
        const o = overlay('b-wide', title, h('div', 'body', body), h('div', 'row', btn('go', () => { this.click(); back(); }, h('span', '', 'Zpět'))));
        o.addEventListener('keydown', e => { if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            back();
        } });
        this.show(o);
    }
    pick() {
        const m = this.match;
        if (!m || !m.s.p.offer.length)
            return;
        const stop = S.autopause && m.s.src.solo;
        if (stop)
            m.s.paused = true;
        const end = () => { if (stop)
            m.s.paused = false; this.closePanel(); };
        this.show(cardPick(m.s.p.offer, m.s.p.pick, id => { m.s.send([15 /* C.Card */, id]); this.snd.ui('stavba'); end(); }, () => { this.click(); end(); }));
    }
    over(team) {
        const m = this.match;
        store.del(SAVE);
        void this.cloudDrop();
        if (m.s.w.cfg.mode === 'preziti') {
            const n = m.s.w.horde?.wave ?? 0;
            this.newBest = n > (S.best.preziti ?? 0);
            if (this.newBest) {
                S.best.preziti = n;
                save();
            }
        }
        this.wonTeam = team;
        setTimeout(() => { if (this.match === m)
            this.finish(); }, 2600);
    }
    newBest = false;
    wonTeam = -1;
    finish() {
        const m = this.match;
        this.sc.open = true;
        this.show(endPanel({
            win: this.wonTeam === m.s.team, draw: false, s: m.s, best: S.best.preziti ?? 0, newBest: this.newBest,
            again: m.s.src.solo && this.lastCfg ? () => { this.click(); this.start({ ...this.lastCfg, map: { ...this.lastCfg.map } }); } : null,
            menu: () => { this.click(); this.menu(); }, look: () => { this.click(); this.closePanel(); },
        }));
    }
    /* ───────────── Saving ───────────── */
    head(w, me) {
        const surv = w.cfg.mode === 'preziti', foes = w.players.filter(p => p.team !== w.players[me].team && p.kind === 'ai').length;
        return { t: Date.now(), me, title: surv ? 'Přežití, vlna ' + (w.horde?.wave ?? 0) : foes > 1 ? 'Bitva proti ' + foes + ' soupeřům' : 'Bitva', sub: BIOME_NAMES[w.cfg.map.biome] + ', ' + clock(w.tick / TPS) };
    }
    autosave() {
        const m = this.match;
        if (!m || !m.s.src.solo || m.over || m.s.w.tick < TPS * 20)
            return;
        const hd = this.head(m.s.w, m.s.me), s = saveWorld(m.s.w);
        // The plain copy is written at once, because the page may be closing.
        void pack(s).then(z => { const v = JSON.stringify({ ...hd, z }); store.set(SAVE, v); void this.cloudPut(v); });
    }
    async cloudPut(_v) { }
    async cloudDrop() { }
    async saved() {
        const v = store.get(SAVE);
        if (!v)
            return null;
        try {
            const d = JSON.parse(v);
            return { title: d.title, sub: d.sub };
        }
        catch {
            return null;
        }
    }
    resume() {
        const v = store.get(SAVE);
        if (!v)
            return;
        const d = JSON.parse(v);
        void unpack(d.z).then(s => { const w = loadWorld(s); this.lastCfg = w.cfg; this.play(w, d.me, new Solo(d.me)); this.match.s.paused = false; }).catch(() => { store.del(SAVE); this.screens.open('titul'); });
    }
}
const app = new App();
try {
    app.boot();
}
catch (e) {
    const b = document.getElementById('boot');
    if (b)
        b.textContent = e.message === 'WebGL2' ? 'Tenhle prohlížeč neumí WebGL 2. Otevři hru v aktuálním Safari nebo Chrome.' : 'Hru se nepodařilo spustit: ' + e.message;
    throw e;
}
window.vyhen = app;
