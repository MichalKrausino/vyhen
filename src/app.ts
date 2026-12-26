// Application shell: start-up, frame loop, switching between menus and matches, saving.
import { dress } from './ui/skin.js';
import { Sound } from './audio/sound.js';
import { Cloud } from './net/cloud.js';
import { Duo } from './net/duo.js';
import { Bench, BenchResult, benchWorld } from './play/bench.js';
import { Match } from './play/match.js';
import { Session, Solo, Source } from './play/session.js';
import { Camera } from './render/camera.js';
import { drawIcons } from './render/icons.js';
import { Pace } from './render/pace.js';
import { Renderer } from './render/renderer.js';
import { Scene } from './render/scene.js';
import { DEFS, TPS } from './sim/defs.js';
import { BIOME_NAMES } from './sim/map.js';
import { V as RULES, loadWorld, pack, saveWorld, unpack } from './sim/save.js';
import type { SaveHead, Saved } from './net/cloud.js';
import { report } from './camp/store.js';
import type { Tale } from './camp/camp.js';
import { LEVELS } from './sim/heroes.js';
import { planetScreen } from './ui/planet.js';
import { C, MatchCfg, World } from './sim/world.js';
import { drawAppIcon } from './ui/appicon.js';
import { btn, clock, h, icon, num } from './ui/dom.js';
import { Portraits } from './ui/portraits.js';
import { overlay } from './ui/over.js';
import { Screens, Shell, skillPick, endPanel, help, news, restep, settings } from './ui/screens.js';
import { mine, next, pathPick, treePanel } from './ui/tree.js';
import { PATH, Path, maskOf } from './sim/tree.js';
import { DIFFS } from './ui/texts.js';
import { S, onSettings, save, store } from './ui/settings.js';
import { Stage } from './ui/stage.js';
import { awake, cropped, full, homeGuide, homeOnly, renew, serve } from './ui/site.js';
import { room } from './net/web.js';


class App implements Shell {
  readonly cv = document.getElementById('hra') as HTMLCanvasElement;
  readonly ui = document.getElementById('ui') as HTMLElement;
  r!: Renderer; sc!: Scene; P!: Portraits; stage!: Stage;
  readonly cam = new Camera();
  readonly snd = new Sound(this.cam);
  screens!: Screens;
  readonly cloud = new Cloud();
  pair!: Duo;
  private veilE: HTMLElement | null = null;
  match: Match | null = null;
  private panel: HTMLElement | null = null;
  private dpr = 1;
  private last = 0;
  private saveT = 0;
  private hold = false;
  private cut: HTMLElement | null = null;
  private lastCfg: MatchCfg | null = null;
  /** The running battle is the guided first one. */
  private lesson = false;
  private raf = 0;

  boot(): void {
    this.graphics();
    dress();
    this.screens = new Screens(this);
    this.link();
    addEventListener('resize', () => this.size());
    addEventListener('orientationchange', () => { for (const t of [120, 400, 900]) setTimeout(() => this.size(), t); });
    window.visualViewport?.addEventListener('resize', () => this.size());
    document.addEventListener('fullscreenchange', () => { this.size(); this.screens.refresh(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.snd.sleep(); this.saveNow(); this.autosave(); if (this.bench) this.benchEnd(null); else if (this.match?.s.src.solo && !this.panel) this.pause(); } else { this.snd.resume(); this.size(); if (this.match) awake(true); } this.pulse(); });
    for (const n of ['pointerup', 'touchend', 'keydown']) document.addEventListener(n, () => this.snd.wake(), { passive: true });
    addEventListener('pointerdown', () => { if (!document.hasFocus()) window.focus(); }, { passive: true, capture: true });
    // Two fingers that land on the panels must not enlarge the whole page.
    for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
    for (const n of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(n, () => { this.touched = performance.now(); }, { passive: true, capture: true });
    addEventListener('pagehide', () => this.saveNow());
    addEventListener('keydown', e => { if (e.key === 'Escape' && !this.match && !e.defaultPrevented) this.screens.back(); });
    this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.r.lost = true; this.autosave(); });
    this.cv.addEventListener('webglcontextrestored', () => this.restore());
    const invited = room.fresh();
    this.menu();
    if (invited) this.screens.open('dva');
    const g = homeGuide(false, () => this.closePanel());
    if (g) this.show(g); else if (!invited) this.news();
    serve(() => !this.match && !this.panel && this.screens.now === 'titul');
    this.last = performance.now();
    const loop = (t: number): void => { this.raf = requestAnimationFrame(loop); this.frame(t); };
    this.raf = requestAnimationFrame(loop);
    document.getElementById('boot')?.remove();
  }
  /** Once after a big update, for those who have played before. */
  private news(): void {
    const k = 'vyhen.novinky', now = '8', seen = store.get(k), before = store.get('vyhen.nastaveni') !== null;
    if (seen === now) return;
    store.set(k, now);
    if (before) this.show(news(this.stale, () => { this.click(); this.closePanel(); }, seen));
  }
  private link(): void {
    const app = this;
    this.pair = new Duo({
      play: (w, me, src) => this.play(w, me, src), get match() { return app.match; }, get P() { return app.P; }, menu: () => this.menu(), click: () => this.click(), resumed: () => this.closePanel(),
      veil: e => { this.veilE?.remove(); this.veilE = e; if (e) this.ui.append(e); if (this.match) this.match.input.on = !e && !this.panel; },
    });
    this.pair.onChange = () => { if (!this.match) this.screens.refresh(); };
    void this.pair.connect();
    void this.desktop();
    this.hot();
    void this.cloud.profile().then(() => { if (!this.match) this.screens.refresh(); });
    onSettings(() => void this.cloud.keep());
  }
  private graphics(): void {
    const low = S.quality === 1 || (S.quality === 0 && matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 700);
    this.r = new Renderer(this.cv, S.quality === 1 ? 0 : low ? 1 : 2);
    this.r.setIcons(drawIcons());
    this.sc = new Scene(this.r, this.cam);
    this.P = new Portraits(this.r, this.sc);
    this.stage = new Stage(this.r, this.sc, this.cam);
    // Start sharp on phones and moderate on big screens; the frame timer corrects it either way.
    if (S.quality === 0) this.r.scale = Math.max(0.6, Math.min(1, Math.sqrt(2.9e6 / Math.max(1, innerWidth * innerHeight * Math.min(2, devicePixelRatio || 1) ** 2))));
    this.size();
    this.apply();
  }
  /** The browser threw the graphics away (common on phones after a while in the background). */
  private restore(): void {
    this.graphics();
    const at = this.screens.now;
    if (this.match) this.mount(this.match.s, true); else { this.menu(); if (at === 'planeta') this.screens.open(at); }
  }
  /** An iPhone held sideways whose page reaches under the notch, but is not told about it because it runs inside another page. */
  private notch(): void {
    const long = Math.max(screen.width, screen.height), on = /iPhone/.test(navigator.userAgent) && innerWidth > innerHeight && long >= 780 && innerWidth >= long - 1, o = (window as unknown as { orientation?: number }).orientation, st = document.documentElement.style;
    st.setProperty('--nl', on ? (o === -90 ? '20px' : '50px') : '0px');
    st.setProperty('--nr', on ? (o === 90 ? '20px' : '50px') : '0px');
  }
  private size(): void {
    this.notch();
    const w = this.cv.clientWidth || innerWidth, hh = this.cv.clientHeight || innerHeight;
    this.dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(w * this.dpr), H = Math.round(hh * this.dpr);
    this.cam.w = W; this.cam.h = H;
    this.stage.cssH = hh;
    this.r.resize(W, H);
    this.screens?.layout();
    // iOS gives a shorter screen to a game started sideways; one turn of the phone repairs it.
    const cut = cropped() && !this.match;
    if (cut !== !!this.cut) { this.cut?.remove(); this.cut = cut ? h('p', 'otoc', 'Otoč telefon na výšku a zpět, hra pak zabere celý displej.') : null; if (this.cut) document.body.append(this.cut); }
  }
  apply(): void {
    this.sc.fx.shakeOn = S.shake;
    this.snd.volume();
    if (S.quality === 2 && this.r.scale !== 1) { this.r.scale = 1; this.size(); }
  }
  click(): void { this.snd.wake(); this.snd.ui('klik'); }

  /* ───────────── Frame ───────────── */

  private frame(t: number): void {
    if (this.hold || this.r.lost) { this.last = t; return; }
    const calm = this.calm(t);
    if (t - this.last < calm) return;
    const raw = (t - this.last) / 1000, dt = Math.min(0.1, Math.max(0.001, raw));
    this.last = t;
    const c0 = performance.now();
    this.P.tick(this.match ? 2 : 1);
    if (this.pair.active) this.pair.tick();
    if (this.match) this.match.frame(dt, this.dpr);
    else if (this.globe) this.globe(dt);
    else this.stage.frame(dt);
    this.snd.tick(dt, this.sc.steps, this.match ? this.sc.show : undefined);
    if (this.globe && !this.match) return;
    this.r.render(this.cam, dt, true);
    if (!calm) this.pace(raw * 1000);
    if (this.bench) { this.benchBar!.style.transform = `scaleX(${this.bench.part.toFixed(3)})`; const q = this.bench.frame(raw * 1000, performance.now() - c0); if (q) this.benchEnd(q); return; }
    if (this.match && !this.match.over && t - this.saveT > 45000) { this.saveT = t; this.autosave(); }
  }
  /** Menus and pauses do not need every frame, least of all when nobody touches them. Shortest time between two frames in ms. */
  private calm(t: number): number {
    if (this.bench || (this.match && !this.panel && !this.veilE)) return 0;
    const idle = t - this.touched, live = !this.match && ['titul', 'arzenal', 'planeta'].includes(this.screens.now);
    return idle > 60000 ? 95 : idle > 12000 || !live ? 30 : 0;
  }
  private touched = 0;
  /** Lower the internal resolution when frames take too long, raise it when there is room. */
  private pace(ms: number): void {
    if (S.quality === 2 || document.hidden) return;
    if (this.pacer?.of !== this.r) { this.pacer = { of: this.r, p: new Pace(this.r.scale) }; this.pacer.p.fresh(this.last); }
    if (this.pacer.p.frame(ms, this.last)) { this.r.scale = this.pacer.p.scale; this.size(); }
  }
  private pacer: { of: Renderer; p: Pace } | null = null;

  /** While this window is covered the browser stops drawing. A match for two must go on, so a small worker keeps its pulse. */
  private pulse(): void {
    const need = document.hidden && this.pair.active && !!this.match;
    if (!need) { this.beat?.terminate(); this.beat = null; this.last = performance.now(); return; }
    if (this.beat) return;
    try {
      const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }));
      this.beat = new Worker(u);
      URL.revokeObjectURL(u);
    } catch { return; }
    this.last = performance.now();
    this.beat.onmessage = () => {
      const t = performance.now(), dt = Math.min(0.25, (t - this.last) / 1000);
      if (!document.hidden || !this.pair.active || !this.match) { this.pulse(); return; }
      this.last = t;
      this.pair.poll();
      this.pair.tick();
      this.match?.s.update(dt);
      if (this.match && t - this.saveT > 45000) { this.saveT = t; this.autosave(); }
    };
  }
  private beat: Worker | null = null;

  /* ───────────── Performance test ───────────── */

  private bench: Bench | null = null;
  private benchBar: HTMLElement | null = null;
  test(): void {
    this.play(benchWorld(S.color), 0, new Solo(0));
    const m = this.match!;
    this.bench = new Bench(m);
    m.input.on = false;
    m.hud.root.hidden = true;
    this.benchBar = h('span', 'fill');
    this.ui.append(h('div', 'zk', h('span', '', 'Zkouška výkonu'), h('span', 'meter', this.benchBar), btn('plain', () => { this.click(); this.benchEnd(null); }, 'Zrušit')));
  }
  private benchEnd(q: BenchResult | null): void {
    this.bench = null;
    this.menu();
    this.screens.open('nastaveni');
    if (!q) return;
    const row = (a: string, b: string): HTMLElement => h('div', 'tr', h('span', '', a), h('b', '', b));
    const say = q.low >= 50 ? 'Hra poběží plynule i v největších bitvách.' : q.fps >= 40 ? 'Běžně plynulé. V největších bitvách se obraz občas zadrhne.' : 'Velké bitvy tu budou trhat. Zkus v nastavení kvalitu Úsporná.';
    const main = btn('go', () => { this.click(); this.closePanel(); }, h('span', '', 'Hotovo'));
    main.dataset.first = '1';
    this.show(overlay('b-zk', q.fps + ' snímků za sekundu', h('p', 'sub', say), h('div', 't-g', row('Nejslabší chvíle', q.low + ' snímků za sekundu'), row('Strojů v bitvě', num(q.units)), row('Výpočet na snímek', q.cpu.toFixed(1).replace('.', ',') + '\u00a0ms'), row('Rozlišení obrazu', q.w + '\u00a0×\u00a0' + q.h)), h('div', 'row', main, btn('plain', () => { this.click(); this.test(); }, h('span', '', 'Zopakovat')))));
  }

  /* ───────────── Menus ───────────── */

  menu(): void {
    this.bench = null;
    if (this.pair.active) { this.pair.autosave(); this.pair.leave(); }
    this.veilE?.remove();
    this.veilE = null;
    this.match?.dispose();
    this.match = null;
    this.closePanel();
    this.ui.replaceChildren(this.screens.root);
    this.stage.open();
    this.screens.open('titul');
    this.snd.scene('titul');
    this.snd.muffle(false);
    awake(false);
    this.size();
    renew(true);
  }
  /** Offer the Mac app where Claude can install one. */
  private inst: { request(): Promise<string>; open?(): Promise<string> } | null = null;
  private instState = '';
  private async desktop(): Promise<void> {
    interface Desk { install?: { state(): Promise<string>; request(): Promise<string>; open?(): Promise<string> }; app?: { dock?: { setIcon(p: string): Promise<unknown> } }; window?: { setOptions(o: Record<string, unknown>): Promise<unknown> } }
    const c = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude, d = c ? ((await c.use('desktop').catch(() => null)) as Desk | null) : null;
    if (!d) return;
    // Inside the installed app: its own icon and a sensible window.
    if (d.app?.dock) { void d.app.dock.setIcon(drawAppIcon()).catch(() => {}); void d.window?.setOptions({ titleBarStyle: 'default', backgroundColor: '#120f0d', width: 1440, height: 900, minWidth: 760, minHeight: 480 }).catch(() => {}); return; }
    const s = await d.install?.state().catch(() => 'unavailable');
    if (!d.install || (s !== 'available' && s !== 'installed')) return;
    this.inst = d.install; this.instState = s;
    if (!this.match) this.screens.refresh();
  }
  extras(): HTMLElement | null {
    if (homeOnly) return btn('link inst', () => { this.click(); this.show(homeGuide(true, () => this.closePanel())!); }, icon('celek'), h('span', '', 'Na celou obrazovku'));
    if (full.can) return btn('link inst', () => { this.click(); full.flip(); }, icon('celek'), h('span', '', full.on ? 'Ukončit celou obrazovku' : 'Na celou obrazovku'));
    const i = this.inst;
    if (!i || (this.instState === 'installed' && !i.open)) return null;
    const open = this.instState === 'installed';
    return btn('link inst', () => { this.click(); void (open ? i.open!() : i.request()).then(r => { if (r === 'installed') { this.instState = 'installed'; this.screens.open('titul'); } }).catch(() => {}); }, open ? 'Otevřít v aplikaci na Macu' : 'Nainstalovat jako aplikaci na Mac');
  }
  duo(root: HTMLElement, back: () => void): () => void {
    return this.pair.screen(root, back);
  }
  /** The planet has a renderer of its own; the one of the menu rests meanwhile. */
  private globe: ((dt: number) => void) | null = null;
  planet(root: HTMLElement, back: () => void): () => void {
    const q = planetScreen(root, {
      P: this.P, click: () => this.click(), sound: (k, v, r) => this.snd.ui(k, v, r), me: () => S.name.trim() || 'Ty',
      start: cfg => this.start(cfg), resume: () => this.resume(this.fits(this.cloud.tour())), duo: () => this.screens.open('dva'),
      invite: job => { this.pair.job = job; this.screens.open('dva'); },
      left: async c => {
        const same = (t: { seed: number; land: number } | undefined): boolean => !!t && t.seed === c.seed && t.land === c.fight?.land;
        await this.writing;
        const t = same(this.fits(this.cloud.tour())?.tour), two = same(this.pair.savedTour());
        return t ? 'sam' : two ? 'dva' : '';
      },
      forget: how => { if (how === 'sam') this.cloud.dropTour(); else this.pair.dropSave(); },
    }, back);
    this.globe = q.frame;
    return () => { this.globe = null; q.off(); };
  }
  mate(): string | null { return this.pair.online(); }
  waiting(): { name: string; go: () => void } | null { const g = this.pair.waiting(); return g ? { name: g.n, go: () => this.pair.rejoin() } : null; }

  start(cfg: MatchCfg, guided = false): void {
    // Alone against the computer only the directions opened so far come up; the newest one for certain.
    const me = cfg.slots[0], race = me.race ?? 0, fresh = PATH[S.fresh];
    cfg = { ...cfg, slots: [{ ...me, paths: maskOf(mine(race, S.dirs).map(q => q.key)), first: fresh?.race === race ? fresh.id : undefined }, ...cfg.slots.slice(1)] };
    if (S.fresh) { S.fresh = ''; save(); }
    this.lastCfg = cfg;
    this.lesson = guided;
    this.play(new World(cfg), 0, new Solo(0));
    if (guided) this.match!.startGuide();
  }
  play(w: World, me: number, src: Source): void {
    awake(true);
    this.pacer?.p.fresh(performance.now());
    this.screens.leave();
    this.stage.close();
    this.match?.dispose();
    this.closePanel();
    this.ui.replaceChildren();
    this.mount(new Session(w, me, src), false);
    if (w.cfg.tour && w.tick < 5) this.match!.hud.brief();
  }
  /** Put a session on screen. With `keep` the view, selection and groups stay as they were. */
  private mount(s: Session, keep: boolean): void {
    const old = this.match, me = s.me;
    if (keep) { old?.dispose(); this.ui.replaceChildren(); s.hooks.length = 0; }
    this.match = new Match(s, this.r, this.cam, this.sc, this.P, this.cv, {
      pause: () => this.pause(), pick: () => this.pick(), path: () => this.path(), tree: () => this.tree(), over: t => this.over(t), sound: (q, t) => this.snd.events(q, t, me, (x, z) => { const m = q.map; const i = Math.floor(z) * m.w + Math.floor(x); return this.sc.open || q.fog.vis[t][i] > 0; }), beep: k => this.snd.ui(k), click: () => this.click(), wake: () => this.snd.wake(),
    });
    this.ui.append(this.match.hud.root);
    if (keep && old) this.match.like(old);
    this.snd.scene('hra');
    this.saveT = performance.now();
    this.pulse();
  }

  /* ───────────── Panels ───────────── */

  private show(o: HTMLElement): void {
    this.closePanel();
    this.panel = o;
    this.ui.append(o);
    this.ui.classList.add('has-panel');
    this.snd.muffle(true);
    if (this.match) this.match.input.on = false;
    (o.querySelector<HTMLElement>('[data-first]') ?? o.querySelector<HTMLElement>('.box'))?.focus({ preventScroll: true });
  }
  closePanel(): void {
    if (this.panel) this.snd.muffle(false);
    this.panel?.remove();
    this.panel = null;
    this.ui.classList.remove('has-panel');
    if (this.match) this.match.input.on = !this.veilE;
  }
  pause(): void {
    const m = this.match;
    if (!m || m.over) { if (m?.over) this.finish(); return; }
    if (this.panel) return;
    const solo = m.s.src.solo;
    if (solo) m.s.paused = true; else this.pair.pause(true);
    const go = (): void => { if (solo) m.s.paused = false; else this.pair.pause(false); this.closePanel(); };
    const main = btn('go', () => { this.click(); go(); }, h('span', '', 'Pokračovat'));
    main.dataset.first = '1';
    let sure = false;
    const up = btn('plain bad', () => { this.click(); if (!sure) { sure = true; up.textContent = 'Opravdu vzdát? Klepni znovu'; return; } m.s.send([C.GiveUp]); go(); }, 'Vzdát se');
    const o = overlay('b-pause', 'Pauza', !solo && h('p', 'sub', 'Hra stojí oběma. Odezva spojení je teď ' + this.pair.ping + '\u00a0ms.'), h('div', 'col', main,
      btn('plain', () => { this.click(); this.sub('Nastavení', settings(this, true), () => { this.closePanel(); this.pause(); }); }, 'Nastavení'),
      btn('plain', () => { this.click(); this.sub('Ovládání', help(), () => { this.closePanel(); this.pause(); }); }, 'Ovládání'),
      btn('plain', () => { this.click(); this.saveNow(true); this.autosave(true); this.menu(); }, 'Uložit a odejít do nabídky'), up));
    o.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); go(); } });
    this.show(o);
  }
  private sub(title: string, body: HTMLElement, back: () => void): void {
    const o = overlay('b-wide', title, h('div', 'body', body), h('div', 'row', btn('go', () => { this.click(); back(); }, h('span', '', 'Zpět'))));
    o.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); back(); } });
    this.show(o);
  }
  pick(): void {
    const m = this.match;
    const slot = m ? m.ctl.asks() : -1;
    if (!m || slot < 0) return;
    const stop = S.autopause && m.s.src.solo;
    if (stop) m.s.paused = true;
    const end = (): void => { if (stop) m.s.paused = false; this.closePanel(); };
    this.show(skillPick(this.P, m.s.p.race, m.s.p.color, slot, i => { m.s.send([C.Card, i]); this.snd.ui('stavba'); end(); }, () => { this.click(); end(); }));
  }
  /** Choice of a direction of development. */
  path(): void {
    const m = this.match;
    if (!m || !m.s.p.draw.length) return;
    const stop = S.autopause && m.s.src.solo;
    if (stop) m.s.paused = true;
    const end = (): void => { if (stop) m.s.paused = false; this.closePanel(); };
    this.click();
    this.show(pathPick(m.s, this.P, {
      take: id => { m.s.send([C.Path, id]); this.snd.ui('stavba'); end(); m.hud.setTab('vyvoj', true); },
      redraw: () => { this.click(); m.s.send([C.Redraw]); m.s.nudge(); },
      later: () => { this.click(); end(); },
    }));
  }
  /** The whole tree. */
  tree(): void {
    const m = this.match;
    if (!m || m.over) return;
    const stop = S.autopause && m.s.src.solo;
    if (stop) m.s.paused = true;
    const end = (): void => { if (stop) m.s.paused = false; this.closePanel(); };
    this.click();
    const o = treePanel(m.s, this.P, {
      start: (t, a) => { m.s.send([C.Dev, t, a]); this.snd.ui('stavba'); end(); },
      stop: () => { this.click(); m.s.send([C.Dev, -1]); m.s.nudge(); },
      path: () => { end(); this.path(); },
      close: () => { this.click(); end(); },
    }, m.hud.foesKnown());
    o.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } });
    o.addEventListener('pointerdown', e => { if (e.target === o) end(); });
    this.show(o);
  }
  private over(team: number): void {
    const m = this.match!;
    const tour = m.s.w.cfg.tour;
    if (!m.s.src.solo) this.pair.dropSave(); else if (tour) this.cloud.dropTour(); else this.cloud.drop();
    this.campOf = tour ? { name: tour.name, mine: report(tour, this.tale(team === m.s.team)) } : null;
    this.newBest = false;
    if (m.s.w.cfg.mode === 'preziti' && !tour) { const n = m.s.w.horde?.wave ?? 0; this.newBest = n > (S.best.preziti ?? 0); if (this.newBest) { S.best.preziti = n; save(); } }
    this.wonTeam = team;
    // Every battle that was really fought opens one more direction.
    const w = m.s.w, race = m.s.p.race, a = next(race, S.dirs);
    this.opened = a && (w.cfg.mode === 'preziti' ? (w.cfg.hold ? w.tick > 180 * TPS : (w.horde?.wave ?? 0) >= 5) : w.tick > 180 * TPS) ? a : null;
    if (this.opened) { S.dirs = [...S.dirs, this.opened.key]; S.fresh = this.opened.key; save(); }
    setTimeout(() => { if (this.match === m) this.finish(); }, 2600);
  }
  /** What a battle of the conquest was like: experience and deeds of his own people. */
  private tale(win: boolean): Tale {
    const w = this.match!.s.w, p = this.match!.s.p, from = Math.max(p.gift.lvl ?? 1, w.cfg.twist === 'velitele' ? 3 : 1), deeds: Record<string, number> = {};
    for (const [id, v] of Object.entries(p.deeds)) { const d = DEFS[Number(id)]; if (d && !d.hero && !(d.hidden && !d.b) && d.key !== 'odraz' && (d.race === p.race || p.gift.guests?.includes(d.key))) deeds[d.key] = v; }
    return { win, sec: w.tick / TPS, learned: p.xp - (from > 1 ? LEVELS[from - 2] : 0), deeds };
  }
  private opened: Path | null = null;
  private campOf: { name: string; mine: boolean } | null = null;
  private newBest = false;
  private wonTeam = -1;
  private finish(): void {
    const m = this.match!, c = this.lastCfg, win = this.wonTeam === m.s.team, surv = m.s.w.cfg.mode === 'preziti';
    // After a loss offer an easier opponent, after a win a tougher one.
    const to = c ? c.diff + ((surv ? (m.s.w.horde?.wave ?? 0) >= 12 : win) ? 1 : -1) : -1;
    this.sc.open = true;
    this.show(endPanel({
      camp: this.campOf && { name: this.campOf.name, go: this.campOf.mine ? () => { this.click(); this.menu(); this.screens.open('planeta'); } : null },
      step: m.s.src.solo && c && !this.campOf && !this.lesson && to >= 0 && to < DIFFS.length ? {
        diff: to, go: () => { this.click(); const k = surv ? 'preziti' : 'bitva'; S.last[k] = { ...(S.last[k] as object | undefined), diff: to }; save(); this.start(restep(c, to)); },
      } : null,
      opened: this.opened, win, draw: false, s: m.s, best: S.best.preziti ?? 0, newBest: this.newBest,
      again: m.s.src.solo && this.lastCfg ? () => { this.click(); this.start({ ...this.lastCfg!, map: { ...this.lastCfg!.map } }); } : null,
      menu: () => { this.click(); this.menu(); }, look: () => { this.click(); this.closePanel(); },
    }));
  }

  /* ───────────── Saving ───────────── */

  private head(w: World, me: number): SaveHead {
    const surv = w.cfg.mode === 'preziti', foes = w.players.filter(p => p.team !== w.players[me].team && p.kind === 'ai').length;
    return { v: RULES, t: Date.now(), me, h: this.match?.s.hist, tour: w.cfg.tour, title: w.cfg.tour ? 'Dobývání planety' : surv ? (w.horde?.wave ? 'Přežití, vlna ' + w.horde.wave : 'Přežití, první vlna se blíží') : foes > 1 ? 'Bitva proti ' + foes + ' soupeřům' : 'Bitva', sub: (w.cfg.tour?.name ?? BIOME_NAMES[w.cfg.map.biome]) + ', ' + clock(w.tick / TPS) };
  }
  private writing: Promise<void> = Promise.resolve();
  /** `asked`: the player wants to leave, so even a battle that has just begun is kept. */
  autosave(asked = false): void {
    const m = this.match;
    if (!m || m.over || this.bench || (!asked && m.s.w.tick < TPS * 20)) return;
    if (!m.s.src.solo) { this.pair.autosave(); return; }
    const hd = this.head(m.s.w, m.s.me), s = saveWorld(m.s.w);
    this.writing = pack(s).then(z => { if (m.over) return; const v = JSON.stringify({ ...hd, z }); if (hd.tour) this.cloud.keepTour(v); else this.cloud.put(v); }).catch(() => { /* the plain copy stays */ });
  }
  /** What this browser knows at once, before the account answers. */
  /** A battle from an older version cannot be played on. */
  private stale = false;
  private fits(d: Saved | null): Saved | null {
    if (d && d.v !== RULES) { this.stale = true; return null; }
    return d;
  }
  /** The battle he left last: an ordinary one, or one of the conquest. */
  private later(d: Saved | null): Saved | null { const a = this.fits(d), b = this.fits(this.cloud.tour()); return a && b ? (b.t > a.t ? b : a) : a ?? b; }
  savedHere(): { title: string; sub: string } | null {
    const d = this.found = this.later(this.cloud.here());
    return d ? { title: d.title, sub: d.sub } : null;
  }
  async saved(): Promise<{ title: string; sub: string } | null> {
    await this.writing;
    const d = this.later(await this.cloud.load());
    this.found = d;
    return d ? { title: d.title, sub: d.sub } : null;
  }
  /** Write an uncompressed copy without waiting for anything: the page may be about to go. */
  private saveNow(asked = false): void {
    const m = this.match;
    if (!m || m.over || this.bench || !m.s.src.solo || (!asked && m.s.w.tick < TPS * 20)) return;
    const hd = this.head(m.s.w, m.s.me), v = JSON.stringify({ ...hd, z: 'p' + saveWorld(m.s.w) });
    if (hd.tour) this.cloud.keepTour(v); else this.cloud.local(v);
  }
  /** A new version of the page replaces this one while it is open: come back to the same battle. */
  private hot(): void {
    interface Hot { snapshot(f: () => unknown): void; ready?(f: (d: { hra?: number } | undefined) => void): void; data?: { hra?: number } }
    const q = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
    if (!q) return;
    q.snapshot(() => { const on = !!this.match && this.match.s.src.solo && !this.match.over; this.saveNow(); return { hra: on ? 1 : 0 }; });
    const back = (d: { hra?: number } | undefined): void => { if (d?.hra) void this.saved().then(s => { if (s && !this.match) this.resume(); }); };
    if (q.ready) q.ready(back); else back(q.data);
  }
  resume(d: Saved | null = this.found): void {
    if (!d) return;
    void unpack(d.z).then(s => { const w = loadWorld(s); this.lastCfg = w.cfg; this.lesson = false; this.play(w, d.me, new Solo(d.me)); this.match!.s.hist = d.h ?? []; this.match!.s.paused = false; }).catch(() => { if (d.tour) this.cloud.dropTour(); else this.cloud.drop(); this.screens.open('titul'); });
  }
  private found: Saved | null = null;
}

const app = new App();
try {
  app.boot();
} catch (e) {
  const b = document.getElementById('boot');
  if (b) b.textContent = (e as Error).message === 'WebGL2' ? 'Tenhle prohlížeč neumí WebGL 2. Otevři hru v aktuálním Safari nebo Chrome.' : 'Hru se nepodařilo spustit: ' + (e as Error).message;
  throw e;
}
(window as unknown as { vyhen: App }).vyhen = app;
