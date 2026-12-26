// Plays the synthesised effects with position and distance, limits voices, and runs the music.
import { KOLOS } from '../sim/survival.js';
import type { Camera } from '../render/camera.js';
import { Arm, DEFS, Dmg, Proj, WeaponDef } from '../sim/defs.js';
import { AIDS } from '../sim/aids.js';
import { SKILLS } from '../sim/heroes.js';
import { EK, World } from '../sim/world.js';
import { S } from '../ui/settings.js';
import { Music } from './music.js';
import { RATE, RECIPES } from './synth.js';

const MAXV = 26;
/** Sound of every skill: recipe, loudness, speed, delay in seconds. A second list for the moment it hits. */
type Hit = readonly [string, number, number, number?];
const CAST: Readonly<Record<string, readonly Hit[]>> = {
  uder: [['kovadlina', 1.6, 0.5], ['vybuch2', 1, 0.8], ['zdrc', 1.2, 0.5, 0.05]],
  vyhen: [['plamen', 1.8, 0.7], ['kovadlina', 1.1, 0.8, 0.1], ['kovadlina', 0.9, 1, 0.42]],
  pancire: [['kovadlina', 1.1, 0.7], ['kovadlina', 1.1, 0.84, 0.15], ['kovadlina', 1.3, 1.05, 0.32], ['plamen', 1.3, 0.8, 0.1]],
  nalet: [['radio', 0.9, 1], ['svist', 1.2, 0.8, 0.5]],
  tavba: [['zem', 1.1, 1.5], ['plamen', 2, 0.5], ['vybuch2', 0.8, 0.7]],
  skok: [['bodec', 1.6, 0.45], ['krunyr', 1, 0.7]],
  snuska: [['vylihnuti', 1.5, 0.8], ['vylihnuti', 1.5, 1, 0.12], ['vylihnuti', 1.4, 1.2, 0.24], ['zem', 0.6, 2]],
  past: [['zem', 1, 1.7], ['rozprsk', 1.1, 0.6]],
  hlad: [['rev', 1.3, 1.2], ['kous', 1.4, 0.6, 0.1]],
  prulet: [['strepeni', 0.8, 0.8]],
  klenba: [['stit', 1.8, 0.5], ['jadro', 0.8, 1]],
  odrazy: [['zjeveni', 1.3, 1.1], ['zjeveni', 1.1, 1.35, 0.1], ['cink', 1, 0.6]],
  nova: [['temno', 1.3, 0.6], ['jadro', 1, 1.2]],
  hak: [['retez', 1.4, 1.1], ['bodec', 1.3, 0.5]],
  vstavejte: [['vstan', 1.6, 0.6], ['zvon', 0.6, 1.25]],
  mlha: [['duse', 1.4, 0.55], ['duch', 1.2, 0.4, 0.1]],
  lod: [['vstan', 1.8, 0.5], ['zvon', 0.9, 0.7], ['duse', 1.2, 0.6, 0.3]],
};
/** Support from orbit. */
const ORBIT: Readonly<Record<string, readonly Hit[]>> = {
  vysadek: [['svist', 1.4, 0.55, 0.35], ['plamen', 1.6, 0.6, 1]],
  salva: [['cink', 0.9, 0.7], ['cink', 0.9, 0.7, 0.4], ['cink', 0.9, 0.7, 0.8], ['svist', 1.6, 0.5, 0.9]],
  zasilka: [['svist', 0.8, 0.9, 0.4]],
  horecka: [['plamen', 2, 0.5], ['kovadlina', 1.3, 0.7], ['kovadlina', 1.3, 0.9, 0.16], ['kovadlina', 1.5, 1.15, 0.32]],
  kopule: [['stit', 1.8, 0.5], ['jadro', 0.8, 1]],
  opravy: [['kovadlina', 1.2, 0.8], ['svar', 1, 0.8, 0.12], ['kovadlina', 1, 1, 0.4]],
};
const LAND: Readonly<Record<string, readonly Hit[]>> = {
  skok: [['zdrc', 1.5, 0.5], ['krunyr', 1.4, 0.55], ['vybuch1', 0.8, 0.7]],
  nova: [['vybuch3', 1.4, 0.85], ['strepeni', 2, 0.5], ['kopi', 1.2, 0.6]],
};

export class Sound {
  private ctx: AudioContext | null = null;
  private fx!: GainNode; private mus!: GainNode; private mlp!: BiquadFilterNode; private slow!: GainNode;
  private bufs = new Map<string, AudioBuffer[]>();
  private todo: [string, number][] = [];
  private last = new Map<string, number>();
  private voices = 0;
  music: Music | null = null;
  private fight = 0;
  private sun: { s: AudioBufferSourceNode; g: GainNode } | null = null;
  private wind: { s: AudioBufferSourceNode; g: GainNode } | null = null;
  private wantMode: 'titul' | 'hra' | 'ticho' = 'titul';

  constructor(readonly cam: Camera) {
    // Interface sounds first, so that the very first tap is heard.
    const first = ['klik', 'vyber', 'stavba', 'rozkaz', 'kovadlina', 'tom'];
    for (const k of [...first, ...Object.keys(RECIPES).filter(k => !first.includes(k))]) for (let v = 0; v < RECIPES[k].n; v++) this.todo.push([k, v]);
  }

  /** Browsers allow sound only after a touch. */
  wake(): void {
    if (this.ctx) { if (this.ctx.state !== 'running') void this.ctx.resume(); return; }
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!A) return;
    const nav = navigator as unknown as { audioSession?: { type: string } };
    try { if (nav.audioSession) nav.audioSession.type = S.silent ? 'ambient' : 'playback'; } catch { /* older systems */ }
    const c = (this.ctx = new A({ latencyHint: 'interactive' }));
    const comp = c.createDynamicsCompressor(), top = c.createGain();
    comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    top.gain.value = 0.85;
    comp.connect(top); top.connect(c.destination);
    this.fx = c.createGain(); this.fx.connect(comp);
    this.mlp = c.createBiquadFilter(); this.mlp.type = 'lowpass'; this.mlp.frequency.value = 16000;
    this.mus = c.createGain(); this.mus.connect(this.mlp);
    this.slow = c.createGain(); this.mlp.connect(this.slow); this.slow.connect(comp);
    this.volume();
    this.music = new Music(c, this.mus, (k, v = 0) => this.bufs.get(k)?.[v] ?? this.bufs.get(k)?.[0]);
    this.music.mode = this.wantMode;
    this.music.start();
    void c.resume();
  }
  volume(): void {
    if (!this.ctx) return;
    // 'playback' is heard even when the phone is switched to silent; 'ambient' obeys the switch and lets other music play on.
    try { const a = (navigator as unknown as { audioSession?: { type: string } }).audioSession, q = S.silent ? 'ambient' : 'playback'; if (a && a.type !== q) a.type = q; } catch { /* older systems */ }
    const t = this.ctx.currentTime;
    this.fx.gain.setTargetAtTime(S.sound * S.sound * 1.1, t, 0.03);
    this.mus.gain.setTargetAtTime(S.music * S.music * 1.5, t, 0.05);
  }
  scene(m: 'titul' | 'hra' | 'ticho'): void { this.wantMode = m; this.music?.restart(m); this.fight = 0; if (m !== 'hra') this.sunOff(); }
  /** Muffle the music behind a panel. */
  muffle(on: boolean): void { if (this.ctx) this.mlp.frequency.setTargetAtTime(on ? 520 : 16000, this.ctx.currentTime, 0.12); }
  /** Continue after the page was hidden; never the first start. */
  resume(): void { if (this.ctx) void this.ctx.resume(); }
  sleep(): void { if (this.ctx?.state === 'running') void this.ctx.suspend(); }

  /** Called every frame: prepare more sounds, let the music follow the fight. */
  tick(dt: number, steps: readonly [number, number, number][], show?: { gloom: number; cues: { k: string; x: number; z: number; v: number }[] }): void {
    if (!this.ctx) return;
    for (let i = 0; i < 2 && this.todo.length; i++) {
      const [k, v] = this.todo.shift()!, a = RECIPES[k].make(v), b = this.ctx.createBuffer(1, a.length, RATE);
      b.getChannelData(0).set(a);
      let l = this.bufs.get(k);
      if (!l) this.bufs.set(k, (l = []));
      l[v] = b;
    }
    this.fight = Math.max(0, this.fight - dt * 0.055);
    if (this.music) this.music.heat = Math.min(1, 0.16 + this.fight);
    for (const [x, z, k] of steps) this.play('krok', x, z, k, 0.9 + Math.random() * 0.2);
    if (show) {
      for (const q of show.cues) if (q.k === 'hrom') this.play('hrom', this.cam.x, this.cam.z, q.v * (0.5 + Math.random() * 0.4), 0.8 + Math.random() * 0.3, 1.2); else this.play('svist', q.x, q.z, 1, 1, 0.12);
      show.cues.length = 0;
      this.blow(show.gloom);
    }
  }

  /** Play something in the world. Returns quietly when it would not be heard. */
  play(k: string, x: number, z: number, vol = 1, rate = 1, gap = 0.045): void {
    const c = this.cam, half = (c.w / 2 / c.scale) || 20, dx = (x - c.x) / half, dz = (z - c.z) / half, d = Math.sqrt(dx * dx + dz * dz * 1.6);
    const near = Math.min(1, 30 / c.dist), g = (vol * (0.32 + 0.68 * near)) / (1 + d * d * 1.5);
    if (g < 0.035) return;
    this.out(k, g, rate * (0.96 + Math.random() * 0.08), Math.max(-0.85, Math.min(0.85, dx * 0.7)), gap, false);
  }
  private out(k: string, vol: number, rate: number, pan: number, gap: number, ui: boolean): void {
    const c = this.ctx, l = this.bufs.get(k);
    if (!c || c.state !== 'running' || !l || S.sound <= 0) return;
    const t = c.currentTime, was = this.last.get(k) ?? -9;
    if (t - was < gap || (this.voices >= MAXV && !ui && vol < 0.6) || this.voices > MAXV + 8) return;
    this.last.set(k, t);
    const b = l[Math.floor(Math.random() * l.length)];
    if (!b) return;
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.value = vol * RECIPES[k].vol;
    s.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.fx); } else g.connect(this.fx);
    this.voices++;
    s.onended = () => { this.voices--; };
    s.start();
  }
  ui(k: string, vol = 1, rate = 1, gap = 0.03): void { this.out(k, vol, rate, 0, gap, true); }

  /** Turn what happened in the last tick into sound. */
  events(w: World, team: number, me: number, lit: (x: number, z: number) => boolean): void {
    if (!this.ctx) return;
    let guns = 0, sun: { x: number; y: number } | null = null;
    for (const e of w.ents) if (e.beam > 0) sun = { x: e.bmx, y: e.bmy };
    this.sunAt(sun);
    for (let i = 0; i < w.evN; i++) {
      const e = w.ev[i], x = e.x, z = e.y, mine = e.o === me;
      const see = e.k === EK.Nuke || e.k === EK.Launch || e.k === EK.Doom || e.k === EK.Weather || e.k === EK.Drop || e.k === EK.Lab || mine || lit(x, z);
      if (!see) continue;
      switch (e.k) {
        case EK.Shot: {
          const d = DEFS[e.a].weapons[e.b];
          guns++;
          if (this.beast(d, x, z)) break;
          if (d.skin === 'torpedo') this.play('start', x, z, 0.35, 1.9, 0.2);
          else if (d.skin === 'dron') this.play('raketa', x, z, 0.45, 1.75, 0.08);
          else if (d.type === Dmg.Crush && d.dmg < 300) this.play('zdrc', x, z, 0.55, 1.9, 0.07);
          else if (d.proj === Proj.Bullet) this.play(d.dmg > 14 ? 'delo' : 'kulomet', x, z, d.dmg > 14 ? 0.5 : 0.75, d.dmg > 14 ? 1.7 : 1, 0.05);
          else if (d.proj === Proj.Flak) this.play('flak', x, z, 0.8, 1, 0.06);
          else if (d.proj === Proj.Shell) { if (d.dmg > 300) this.play('zdrc', x, z, 1, 0.7); else if (d.dmg >= 60) this.play('delo2', x, z, 0.85, d.dmg > 100 ? 0.9 : 1.1, 0.06); else this.play('delo', x, z, 0.75, d.dmg < 30 ? 1.35 : 1.05, 0.05); }
          else if (d.proj === Proj.Arty) this.play('arty', x, z, d.dmg > 900 ? 1.7 : d.dmg < 100 ? 0.65 : 0.95, d.dmg > 900 ? 0.62 : d.dmg < 100 ? 1.3 : 1, 0.07);
          else if (d.proj === Proj.Missile) this.play('raketa', x, z, 0.7, 1, 0.07);
          else if (d.proj === Proj.Slag) { this.play('arty', x, z, 1.1, 0.8); this.play('plamen', x, z, 1.4, 0.7); }
          break;
        }
        case EK.Flame: { const q = w.byId[e.id]; if (q?.def.race === 1) { this.play('rozprsk', x, z, 0.7, 0.72, 0.22); break; } if (q?.def.race === 3) { this.play('rez', x, z, 0.9, q.def.tier > 2 ? 0.75 : 1, 0.2); break; } const ice = q?.def.weapons.some(u => u.cold); this.play('plamen', x, z, ice ? 0.55 : 0.8, ice ? 1.8 : 1, 0.3); break; }
        case EK.Beam: { const d = DEFS[e.a].weapons[e.b]; if (DEFS[e.a].race === 2) { this.play('zpev', x, z, 0.5 + Math.min(0.7, d.dmg / 30), (d.skin === 'mraz' ? 1.35 : 0.78 - Math.min(0.2, d.dmg / 90)) + 0.5 * (w.byId[e.id]?.wp[e.b]?.heat ?? 0), 0.12); guns += 0.2; break; } if (d.ramp) this.play('paprsek', x, z, 0.34, 0.75 + 0.6 * (w.byId[e.id]?.wp[e.b]?.heat ?? 0), 0.15); else this.play('paprsek', x, z, 0.8, 1, 0.07); break; }
        case EK.Arc: guns += 2; if (DEFS[e.a].weapons[e.b].skin === 'sit') { this.play('sit', x, z, 0.9, 1, 0.1); break; } this.play('blesk', x, z, DEFS[e.a].giant ? 1.2 : 0.8, DEFS[e.a].giant ? 0.75 : 1, 0.08); break;
        case EK.Rail: guns += 2; if (DEFS[e.a].race === 2) { this.play('kopi', x, z, DEFS[e.a].tier > 2 ? 1.3 : 0.9, DEFS[e.a].tier > 2 ? 0.75 : 1, 0.06); break; } if (DEFS[e.a].weapons[e.b].skin === 'bodec') { this.play('bodec', x, z, 1.5, 0.55, 0.07); this.play('kous', x, z, 0.8, 0.7, 0.07); break; } this.play('prurazna', x, z, 1, 1, 0.06); break;
        case EK.Deform: if (e.b === 2) this.play('zem', x, z, 0.5, 1.5, 0.7); break;
        case EK.Boom: { const s = e.id ? DEFS[e.id].weapons[e.x2]?.skin : '';
          if (e.id && DEFS[e.id].race === 2) {
            if (s === 'skala') this.play('kamen', x, z, 1.3, 0.8, 0.08);
            else if (s === 'tma') { this.play('temno', x, z, 1, 1, 0.1); setTimeout(() => this.play('strepeni', x, z, 0.9, 0.62, 0.08), 300); }
            else this.play('strepeni', x, z, s === 'granat' ? 0.9 : 0.34 + Math.min(0.4, e.a * 0.3), s === 'granat' ? 0.85 : 1.5, 0.055);
            break;
          }
          if (e.id && DEFS[e.id].race === 3 && s) {
            if (s === 'vrak') { this.play('plech', x, z, 1.5, 0.62, 0.08); this.play('vybuch2', x, z, 0.7, 0.9, 0.1); }
            else if (s === 'hak') { this.play('retez', x, z, 1.1, 1, 0.07); this.play('kous', x, z, 0.7, 0.7, 0.07); }
            else if (s === 'rez') this.play('rozprsk', x, z, 0.9, 0.62, 0.08);
            else if (s === 'duch' || s === 'lebka') { this.play('duch', x, z, s === 'lebka' ? 1.3 : 0.7, s === 'lebka' ? 0.55 : 0.8, 0.06); if (s === 'lebka') this.play('vybuch1', x, z, 0.7, 0.8, 0.07); }
            else if (s === 'sud') this.play('vybuch1', x, z, 0.55, 0.95, 0.06);
            break;
          }
          if (s === 'jed' || s === 'prach' || s === 'sit') { this.play(s === 'sit' ? 'sit' : 'rozprsk', x, z, 0.5 + Math.min(1, e.a * 0.2), e.a > 2.4 ? 0.7 : e.a > 1.4 ? 0.88 : 1.15, 0.06); break; } if (s === 'bodec') { if (e.a > 0) this.play('krunyr', x, z, 0.35, 1.5, 0.08); break; } }
          if (e.id && DEFS[e.id].weapons[e.x2]?.emp) this.play('blesk', x, z, 1, 0.62, 0.1); else if (e.b === 1) this.play('vybuch2', x, z, 0.9, 1, 0.08); else if (e.a > 3) this.play('vybuch2', x, z, 1, 0.9, 0.08); else this.play('vybuch1', x, z, e.a > 0 ? 0.35 + e.a * 0.16 : 0.22, e.a > 1.4 ? 0.9 : 1.25, 0.06); break;
        case EK.Death: {
          const d = DEFS[e.a];
          if (e.x2) { if (mine && !d.weapons[0]?.kami) this.play('stavba', x, z, 0.8, 0.6); break; }
          if (d.race === 1) {
            const big = d.giant || d.w >= 4, k = d.b ? (d.wall ? 0.9 : 0.72) : d.arm === Arm.Heavy ? 0.78 : d.tier > 1 ? 0.95 : 1.25;
            this.play('krunyr', x, z, big ? 1.6 : d.b ? 1.1 : 0.45 + d.r * 0.5, big ? 0.5 : k, 0.05);
            if (d.b || d.r > 0.8) this.play('rozprsk', x, z, 0.9, big ? 0.55 : 0.8, 0.08);
            if (d.giant) { this.play('rev', x, z, 1.5, 0.8); this.ui('vybuch3', 0.2, 0.6); }
            break;
          }
          if (d.race === 2) {
            const big = d.giant || d.w >= 4;
            this.play('strepeni', x, z, big ? 1.7 : d.b ? 1.1 : 0.5 + d.r * 0.5, big ? 0.55 : d.b ? 0.75 : d.tier > 2 ? 0.7 : 1.05 - d.r * 0.15, 0.05);
            if (d.b || d.arm === Arm.Heavy) this.play('kamen', x, z, big ? 1.4 : 0.6, big ? 0.7 : 1.1, 0.08);
            if (d.giant) { this.play('vybuch3', x, z, 1.2, 0.8); this.ui('strepeni', 0.6, 0.5); }
            break;
          }
          if (d.race === 3) {
            const big = d.giant || d.w >= 4;
            this.play(d.wall ? 'rozpad' : 'plech', x, z, big ? 1.8 : d.b ? 1.1 : 0.5 + d.r * 0.45, big ? 0.55 : d.b ? 0.8 : d.arm === Arm.Heavy ? 0.9 : 1.2, 0.05);
            if (d.giant) { this.play('vybuch3', x, z, 1.4, 0.8); this.play('vstan', x, z, 1.5, 0.5); this.ui('plech', 0.5, 0.45); }
            break;
          }
          if (d.wall) this.play('zdrc', x, z, 0.7, 0.8);
          else if (d.giant) { this.play('vybuch3', x, z, 1.6, 0.85); this.ui('vybuch3', 0.35, 0.7); }
          else if (d.b) this.play(d.w >= 3 ? 'vybuch3' : 'vybuch2', x, z, 0.9, d.w >= 4 ? 0.9 : 1.1, 0.12);
          else this.play(d.tier > 1 || d.arm === Arm.Heavy ? 'vybuch2' : 'vybuch1', x, z, d.tier > 1 ? 0.75 : 0.55, d.tier > 2 ? 0.9 : 1.15, 0.08);
          break;
        }
        case EK.Crack: this.play('prasknuti', x, z, DEFS[e.a].giant || DEFS[e.a].w > 2 ? 1.3 : 0.7, DEFS[e.a].giant || DEFS[e.a].w > 2 ? 0.65 : 1.05, 0.06); break;
        case EK.Blink: this.play('skok', x, z, 0.9, 1, 0.07); break;
        case EK.Still: this.ui('zatmeni', mine ? 0.7 : 0.9, 1, 1); break;
        case EK.Rise: this.play('vstan', x, z, DEFS[e.a].giant ? 1.8 : 0.75, DEFS[e.a].giant ? 0.55 : DEFS[e.a].tier > 1 ? 0.9 : 1.1, 0.09); if (DEFS[e.a].giant) this.ui('vstan', 0.6, 0.5); break;
        case EK.Toll: this.play('zvon', x, z, e.a > 10 ? 1.2 : 1, DEFS[w.byId[e.id]?.def.id ?? e.a]?.b ? 0.84 : 1, 0.3); break;
        case EK.Pack: this.play('skladani', x, z, e.b ? 1.1 : mine ? 0.6 : 0.3, e.b ? 0.85 : 1.1, 0.15); break;
        case EK.Crumble: this.play('rozpad', x, z, 0.5 + DEFS[e.a].r * 0.4, 1.1 - DEFS[e.a].r * 0.12, 0.07); break;
        case EK.Soul: this.play('duse', x, z, 0.75, 1, 0.09); break;
        case EK.Hook: this.play('retez', x, z, 1.2, 0.8, 0.09); break;
        case EK.Doom: this.ui('soud', mine ? 0.85 : 1, 1, 1); break;
        case EK.Place: if (mine) if (DEFS[e.a].race === 1) this.play('vylihnuti', x, z, 1, 0.75); else if (DEFS[e.a].race === 2) { if (DEFS[e.a].wall) this.play('kamen', x, z, 0.4, 1.4, 0.12); else this.play('zjeveni', x, z, 0.8, 0.8); } else if (DEFS[e.a].race === 3) this.play('skladani', x, z, DEFS[e.a].wall ? 0.4 : 0.9, DEFS[e.a].wall ? 1.4 : 1, 0.12); else this.play('stavba', x, z, 0.8, 0.8); break;
        case EK.Built: if (mine) { if (DEFS[e.a].wall) this.play('stavba', x, z, 0.5, 1.2, 0.15); else this.ui('hotovo', 0.75, 1, 0.5); } break;
        case EK.Morph: case EK.Tech: if (mine) this.ui('hotovo', 0.9, 0.84, 0.5); break;
        case EK.Made: if (mine) { if (DEFS[e.a].race === 2) { if (DEFS[e.a].giant) { this.ui('zjeveni', 1, 0.5); this.ui('jadro', 0.7, 0.8); } else this.play('zjeveni', x, z, 0.75, DEFS[e.a].tier > 2 ? 0.7 : DEFS[e.a].tier > 1 ? 0.9 : 1.15, 0.12); } else if (DEFS[e.a].race === 1) { if (DEFS[e.a].giant) { this.ui('rev', 0.8, 1); this.ui('krok', 1, 0.8); } else { this.play('vylihnuti', x, z, 0.8, DEFS[e.a].tier > 1 ? 0.8 : 1.05, 0.12); if (DEFS[e.a].alt) this.play('bzukot', x, z, 0.5, 1.2, 0.6); } } else if (DEFS[e.a].race === 3) { if (DEFS[e.a].giant) { this.ui('vstan', 1, 0.5); this.ui('zvon', 0.6, 0.7); } else { this.play('skripot', x, z, 0.8, DEFS[e.a].tier > 2 ? 0.7 : DEFS[e.a].tier > 1 ? 0.9 : 1.15, 0.12); if (DEFS[e.a].alt) this.play('duch', x, z, 0.6, 0.6, 0.3); } } else if (DEFS[e.a].giant) { this.ui('vlna', 0.9, 0.8); this.ui('krok', 1.2, 0.8); } else this.play('stroj', x, z, 0.7, DEFS[e.a].alt ? 1.7 : DEFS[e.a].tier > 1 ? 0.8 : 1.1, 0.2); } break;
        case EK.Under: if (mine) { this.ui('poplach', 0.9, 1, 7); this.fight = Math.min(0.9, this.fight + 0.25); } break;
        case EK.ShieldHit: this.play('stit', x, z, 0.8, 1, 0.05); break;
        case EK.ShieldDown: this.play('stitdolu', x, z, 1); break;
        case EK.Launch: this.play('start', x, z, 1.4); if (w.players[e.o]?.team !== team) this.ui('sirena', 0.8, 1, 2); break;
        case EK.Nuke: this.ui('bomba', Math.max(0.45, 1.2 - Math.hypot(x - this.cam.x, z - this.cam.z) / 110)); this.fight = 1; break;
        case EK.Intercept: this.ui('vybuch2', 0.8, 0.8); break;
        case EK.Quake: this.play('zem', x, z, 1.5); break;
        case EK.Cloud: this.ui('rev', 0.5, 1.3); for (let k = 0; k < 9; k++) setTimeout(() => this.play('bzukot', x, z, 1.5, 0.8 + Math.random() * 0.4, 0.2), k * 1500); break;
        case EK.Level: if (mine) this.ui('povyseni', 0.9); break;
        case EK.Offer: if (mine) this.ui('povyseni', 0.7, 1.12); break;
        case EK.Path: if (mine) { this.ui('vlna', 0.6, 1.3); this.ui('hotovo', 0.8, 0.75); } break;
        case EK.Drop: if (e.b) this.play('vybuch1', x, z, 0.7, 0.8); else this.ui('radio', 0.7, 1, 1); break;
        case EK.Found: this.play('hotovo', x, z, mine ? 1 : 0.6, 1.3); break;
        case EK.Lab: if (e.a === team) this.ui('jadro', 0.9); else if (e.b === team) this.ui('stitdolu', 0.6, 0.8); break;
        case EK.Weather: if (e.b === 0) this.ui('sirena', 0.34, e.a === 1 ? 0.8 : 1.1, 2); break;
        case EK.Vein: this.play('zem', x, z, 1, 1.2); break;
        case EK.Heat: this.ui('vlna', 0.8, 0.7); break;
        case EK.Wave: this.ui('vlna', 1, e.b === KOLOS ? 0.7 : 1); break;
        case EK.Weld: if (e.a === 3) this.play('duch', e.x2, e.y2, 0.45, 0.5, 0.35); else if (e.a === 2) this.play('zpev', x, z, 0.3, 1.9, 0.3); else this.play('svar', x, z, 0.8, 1, 0.11); break;
        case EK.Salvage: this.play('svar', x, z, 0.8, 0.7, 0.13); break;
        case EK.Crush: this.play('zdrc', x, z, 0.8); break;
        case EK.Eat: if (e.b) { if (DEFS[w.byId[e.id]?.def.id ?? 0].race === 3) this.play('zdrc', x, z, 0.4, 1.3, 0.24); else this.play('kous', x, z, 0.4, 0.85, 0.12); } else this.play('zdrc', x, z, 0.8, 0.6, 0.3); break;
        case EK.Hot: this.play('vybuch2', x, z, 0.8, 1.1); break;
        case EK.Power: this.chord((e.y2 === 1 ? LAND : CAST)[SKILLS[e.a]?.key ?? ''], x, z); if (mine && e.y2 !== 1) this.fight = Math.min(0.9, this.fight + 0.05); break;
        case EK.Aid: {
          const k = Object.keys(AIDS)[e.a];
          if (e.b) { if (mine) this.ui('radio', 0.8, 0.85, 1); setTimeout(() => this.play('svist', x, z, 1.5, 0.45), 700); }
          else this.chord(ORBIT[k], x, z);
          if (mine && !e.b && k !== 'horecka' && k !== 'opravy') this.ui('radio', 0.7, k === 'salva' ? 1.2 : 1, 0.6);
          break;
        }
        case EK.Phoenix: this.ui('vlna', 1, 0.8); this.chord([['vybuch3', 1.4, 0.7], ['plamen', 2, 0.45], ['stit', 1.8, 0.5, 0.35]], x, z); if (mine) setTimeout(() => this.ui('povyseni', 0.9, 0.7), 500); break;
        case EK.Hero:
          if (e.a === 1) { this.play('vybuch3', x, z, 0.8, 0.8); if (mine) { this.ui('stitdolu', 0.9, 0.62); this.ui('zvon', 0.4, 0.75, 1); } else this.ui('hotovo', 0.7, 0.62, 0.5); }
          else if (e.a === 0 && w.tick > 40) { if (mine) this.ui('povyseni', 0.7, 0.75); this.play('vlna', x, z, 0.6, 1.4); }
          else if (e.a === 2) this.play('jadro', x, z, 0.7, 1.3);
          break;
        case EK.Over: this.ui(e.a === team ? 'povyseni' : 'stitdolu', 1, e.a === team ? 0.84 : 0.7); this.fight = 0; break;
      }
    }
    if (guns) this.fight = Math.min(0.85, this.fight + guns * 0.0045);
  }

  /** Several sounds one after another, all at one place. */
  private chord(l: readonly Hit[] | undefined, x: number, z: number): void { for (const [k, v, q, t] of l ?? []) if (t) setTimeout(() => this.play(k, x, z, v, q), t * 1000); else this.play(k, x, z, v, q); }

  /** Weapons that are parts of a body. True when it made a sound. */
  private beast(d: WeaponDef, x: number, z: number): boolean {
    switch (d.skin) {
      case 'strep': this.play('cink', x, z, d.proj === Proj.Bullet ? 0.45 : 0.4 + Math.min(0.7, d.dmg / 130), d.dmg > 80 ? 0.62 : d.dmg > 40 ? 0.85 : d.dmg > 20 ? 1.05 : 1.45, 0.05); return true;
      case 'granat': this.play('cink', x, z, 1, 0.5, 0.07); this.play('kopi', x, z, 0.4, 0.8, 0.09); return true;
      case 'tma': this.play('temno', x, z, 0.9, 1.25, 0.1); return true;
      case 'cepel': this.play('cepel', x, z, 0.55 + Math.min(0.7, d.dmg / 220), d.dmg > 120 ? 0.8 : 1.05, 0.05); return true;
      case 'pest': case 'skala': this.play('kamen', x, z, 1.2, d.skin === 'pest' ? 0.85 : 1.1, 0.07); return true;
      case 'kus': this.play('kous', x, z, 0.5 + Math.min(0.9, d.dmg / 160), d.dmg > 200 ? 0.62 : d.dmg > 60 ? 0.8 : d.dmg > 20 ? 1 : 1.3, 0.045); return true;
      case 'bodec': this.play('bodec', x, z, d.proj === Proj.Missile ? 1 : 0.8, d.dmg > 100 ? 0.7 : 1.1, 0.045); return true;
      case 'jed': case 'prach': this.play('plivnuti', x, z, 0.6 + Math.min(0.9, d.dmg / 220), d.dmg > 200 ? 0.62 : d.dmg > 60 ? 0.8 : 1.12, 0.06); return true;
      case 'sit': this.play('sit', x, z, 0.8, 1, 0.08); return true;
      case 'hreb': this.play('hreby', x, z, d.proj === Proj.Flak ? 0.85 : 0.6 + Math.min(0.4, d.dmg / 30), d.dmg > 12 ? 0.75 : d.proj === Proj.Flak ? 0.85 : 1.1, 0.05); return true;
      case 'duch': this.play('duch', x, z, 0.6 + Math.min(0.7, d.dmg / 110), d.dmg > 60 ? 0.62 : d.dmg > 20 ? 0.9 : 1.15, 0.055); if (d.dmg > 60) this.play('delo2', x, z, 0.4, 0.8, 0.07); return true;
      case 'zelezo': if (d.dmg < 30) this.play('svar', x, z, 0.9, 0.62, 0.1); else { this.play('retez', x, z, 0.7, d.dmg > 80 ? 0.6 : 0.9, 0.09); this.play('zdrc', x, z, 0.6, d.dmg > 80 ? 0.9 : 1.3, 0.09); } return true;
      case 'buchar': this.play('kovadlina', x, z, 0.9, 0.62, 0.1); this.play('zdrc', x, z, 0.9, 0.6, 0.1); return true;
      case 'srp': this.play('cepel', x, z, 0.9, 0.7, 0.1); return true;
      case 'kosa': this.play('cepel', x, z, 1.4, 0.5, 0.08); this.play('zdrc', x, z, 1.1, 0.6, 0.08); return true;
      case 'hak': this.play('retez', x, z, 1.1, 1.25, 0.08); this.play('bodec', x, z, 1.2, 0.5, 0.08); return true;
      case 'rez': this.play('arty', x, z, 0.6, 1.35, 0.08); this.play('rez', x, z, 0.8, 0.8, 0.1); return true;
      case 'lebka': this.play('duch', x, z, 1.3, 0.42, 0.08); return true;
      case 'vrak': this.play('skripot', x, z, 1.3, 1.3, 0.1); this.play('arty', x, z, 0.8, 0.9, 0.1); return true;
      case 'chrtan': this.play('zdrc', x, z, 1.4, 0.5, 0.1); this.play('vstan', x, z, 0.7, 1.6, 0.2); return true;
      case 'sud': this.play('skripot', x, z, 0.4, 1.7, 0.2); return true;
      case 'koule': this.play('arty', x, z, 0.8, 0.8, 0.08); this.play('krunyr', x, z, 0.7, 0.7, 0.1); return true;
    }
    return false;
  }
  /** Wind of a storm. */
  private blow(k: number): void {
    const c = this.ctx!, b = this.bufs.get('vitr')?.[0];
    if (k > 0.03 && !this.wind && b) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.fx); s.start(); this.wind = { s, g }; }
    if (!this.wind) return;
    if (k > 0.03) this.wind.g.gain.setTargetAtTime(RECIPES.vitr.vol * k, c.currentTime, 0.4);
    else { const q = this.wind; this.wind = null; q.g.gain.setTargetAtTime(0, c.currentTime, 0.3); q.s.stop(c.currentTime + 1.5); }
  }
  private sunAt(p: { x: number; y: number } | null): void {
    if (!p) { this.sunOff(); return; }
    const b = this.bufs.get('slunce')?.[0], c = this.ctx!;
    if (!this.sun && b) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.fx); s.start(); this.sun = { s, g }; }
    if (this.sun) { const d = Math.hypot(p.x - this.cam.x, p.y - this.cam.z) / this.cam.dist; this.sun.g.gain.setTargetAtTime(RECIPES.slunce.vol / (1 + d * d * 2), c.currentTime, 0.12); }
  }
  private sunOff(): void { if (this.sun && this.ctx) { const q = this.sun; this.sun = null; q.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15); q.s.stop(this.ctx.currentTime + 0.8); } }
}
