// Original score, played live by small synthesisers. Four layers join in as the fight heats up.
const BPM = 92, S16 = 60 / BPM / 4;
/** Eight-bar progression in D minor: root as semitones from D, and the third above it. */
const CH: readonly (readonly [number, number])[] = [[0, 3], [0, 3], [-4, 4], [-2, 4], [0, 3], [3, 4], [5, 3], [7, 3]];
/** The theme: [16th step in the 8-bar loop, semitones from D4, length in 16ths]. */
const THEME: readonly (readonly [number, number, number])[] = [
  [0, 0, 6], [6, 7, 2], [8, 8, 6], [14, 7, 2], [16, 3, 8], [24, 2, 4], [28, 0, 4], [32, -4, 6], [38, 3, 2], [40, 8, 6], [46, 7, 2], [48, 5, 12], [60, 3, 2], [62, 2, 2],
  [64, 0, 6], [70, 7, 2], [72, 12, 6], [78, 10, 2], [80, 8, 8], [88, 7, 4], [92, 5, 4], [96, 5, 6], [102, 7, 2], [104, 10, 6], [110, 8, 2], [112, 7, 14],
];
const OST = [0, 12, 7, 12, 3, 12, 7, 10], hz = (n: number): number => 146.83 * Math.pow(2, n / 12);

export class Music {
  private step = 0;
  private next = 0;
  private timer = 0;
  /** 0 quiet building, 1 all-out battle. */
  heat = 0;
  mode: 'titul' | 'hra' | 'ticho' = 'titul';
  private lvl = 0;
  /** Echo and room, so that single notes do not sound dry. */
  private send: GainNode;
  constructor(readonly ctx: AudioContext, readonly out: AudioNode, readonly buf: (k: string, v?: number) => AudioBuffer | undefined) {
    const s = (this.send = ctx.createGain()), d = ctx.createDelay(1.5), fb = ctx.createGain(), hp = ctx.createBiquadFilter(), room = ctx.createConvolver(), wet = ctx.createGain();
    d.delayTime.value = S16 * 3; fb.gain.value = 0.38; hp.type = 'highpass'; hp.frequency.value = 320;
    s.connect(hp); hp.connect(d); d.connect(fb); fb.connect(d); d.connect(out);
    const n = Math.floor(ctx.sampleRate * 1.7), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    let q = 1;
    for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { q = (q * 16807) % 2147483647; y += ((q / 1073741823 - 1) - y) * (0.62 - 0.45 * (i / n)); a[i] = y * Math.pow(1 - i / n, 2.6); } }
    room.buffer = ir; wet.gain.value = 0.5;
    hp.connect(room); d.connect(room); room.connect(wet); wet.connect(out);
  }

  start(): void {
    if (this.timer) return;
    this.next = this.ctx.currentTime + 0.12;
    this.timer = window.setInterval(() => this.pump(), 90);
  }
  restart(mode: 'titul' | 'hra' | 'ticho'): void { if (mode !== this.mode) { this.mode = mode; this.step = 0; this.lvl = 0; this.next = Math.max(this.next, this.ctx.currentTime + 0.35); } }

  private pump(): void {
    const { ctx } = this;
    if (ctx.state !== 'running') { this.next = ctx.currentTime + 0.1; return; }
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.28) { if (this.mode !== 'ticho') this.play(this.step, this.next); this.step = (this.step + 1) % 1024; this.next += S16; }
  }

  private osc(type: OscillatorType, f: number, t: number, d: number, g: AudioNode, det = 0): void {
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.value = f; o.detune.value = det;
    o.connect(g); o.start(t); o.stop(t + d);
  }
  private amp(t: number, a: number, peak: number, d: number, rel: number, out: AudioNode): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, Math.max(t + a, t + d - rel));
    g.gain.linearRampToValueAtTime(0, t + d);
    g.connect(out);
    return g;
  }
  private lp(f: number, q = 0.7): BiquadFilterNode { const b = this.ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; b.connect(this.out); return b; }
  /** Plucked string of steel: bright at the start, gone in half a second. High enough for the small speaker of a phone. */
  private pluck(m: number, t: number, vol: number, len: number, bright: number): void {
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2.2;
    f.frequency.setValueAtTime(900 + bright * 3200, t); f.frequency.exponentialRampToValueAtTime(480, t + len * 0.8);
    f.connect(this.out); f.connect(this.send);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(vol * 0.012, t + len); g.connect(f);
    this.osc('sawtooth', hz(m), t, len, g, -4); this.osc('triangle', hz(m), t, len, g, 5); this.osc('square', hz(m + 12), t, len * 0.5, this.amp(t, 0.003, vol * 0.18, len * 0.5, len * 0.3, f));
  }
  private hit(k: string, t: number, vol: number, rate = 1, v = 0): void {
    const b = this.buf(k, v);
    if (!b) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g); g.connect(this.out); s.start(t);
  }

  private play(n: number, t: number): void {
    const bar = Math.floor(n / 16) % 8, s = n % 16, loop = Math.floor(n / 128), [root, third] = CH[bar], title = this.mode === 'titul';
    if (s === 0) this.lvl += (this.heat - this.lvl) * (this.heat > this.lvl ? 0.75 : 0.3);
    const L = title ? 0.24 : this.lvl;
    /* Pad: slow, dark, always there */
    if (s === 0) {
      const f = this.lp(1700 + L * 900 + (title ? 300 : 0), 0.8), d = S16 * 16 + 0.7, k = title ? 0.046 : 0.036 + L * 0.01;
      f.connect(this.send);
      for (const [m, det, q] of [[root - 12, -6, 0.8], [root - 12, 7, 0.8], [root + third, 4, 1.05], [root - 5, -8, 0.8], [root, 5, 1.1], [root + 7, -5, 0.95], [root + 12, 6, 0.7]] as const) this.osc('sawtooth', hz(m), t, d, this.amp(t, 0.8, k * q, d, 0.7, f), det);
      this.osc('sine', hz(root - 12), t, d, this.amp(t, 0.5, 0.06, d, 0.6, this.out));
    }
    /* Steel */
    if (title ? s === 8 && bar % 2 === 1 : L < 0.3 ? s === 8 && bar % 4 === 3 : [0, 6, 12].includes(s) && bar % 2 === 1) this.hit('kovadlina', t, title ? 0.2 : 0.15 + L * 0.15, Math.pow(2, root / 12), bar % 4 === 3 ? 1 : 0);
    /* Arpeggio: the voice of the calm hours, steps back when the drums take over */
    if (s % 2 === 0 && L < 0.6) {
      const up = [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 4, 5, 4, 3, 2, 1], i = up[(s / 2 + (bar % 2) * 8) % 16], m = [root, root + third, root + 7, root + 12, root + third + 12, root + 19][i], rest = !title && (bar + loop) % 4 === 3 && s >= 8;
      if (!rest && s % 8 === 4 && L < 0.4) this.pluck(m + 12, t + S16 * 0.02, title ? 0.06 : 0.085, 0.5, 0.7);
      if (!rest) this.pluck(m, t, (title ? 0.135 : 0.18 - L * 0.13) * (s % 8 === 0 ? 1.2 : s % 4 === 0 ? 1 : 0.78), 0.62, (title ? 0.55 : 0.42) + 0.3 * Math.sin((n / 128) * 6.283));
    }
    if (title) {
      if (s === 0 && bar % 2 === 0) this.hit('tom', t, 0.42, 0.7);
      if (s % 4 === 2) this.hit('sykot', t, 0.07);
      this.lead(bar * 16 + s, t, loop % 2 ? 0.17 : 0.14);
      return;
    }
    /* A light pulse and the theme from afar while nothing burns yet */
    if (L <= 0.28) {
      if (s === 4 || s === 12) this.hit('sykot', t, 0.1);
      if (s === 0 && bar % 2 === 0) this.hit('kopak', t, 0.3);
      if (s === 10 && bar % 4 === 3) this.hit('tom', t, 0.26, 1.15);
      if (loop % 2 === 1) this.lead(bar * 16 + s, t, 0.12);
    }
    /* Pulse of the bass: 3 + 3 + 2 */
    if (L > 0.1) {
      const on = L > 0.45 ? s % 2 === 0 : [0, 3, 6, 8, 11, 14].includes(s);
      if (on) {
        const f = this.lp(180, 5), ac = s === 0 || s === 6 || s === 12 ? 1 : 0.62;
        f.frequency.setValueAtTime(240 + L * 900 * ac, t);
        f.frequency.exponentialRampToValueAtTime(120, t + S16 * 1.6);
        const g = this.amp(t, 0.006, (0.1 + L * 0.1) * ac, S16 * 1.8, S16, f);
        this.osc('sawtooth', hz(root - 12), t, S16 * 1.8, g);
        this.osc('square', hz(root - 24), t, S16 * 1.8, g, 9);
      }
    }
    /* Drums */
    if (L > 0.28) {
      const k = 0.35 + L * 0.35;
      if (s === 0 || s === 10 || (L > 0.6 && (s === 6 || s === 3))) this.hit('kopak', t, k * (s === 0 ? 1 : 0.8));
      if (s === 4 || s === 12) this.hit('rana', t, k * 0.7);
      if (L > 0.42 && s % 2 === 0) this.hit('sykot', t, 0.1 + (s % 4 === 2 ? 0.08 : 0));
      if (bar % 4 === 3 && s >= 10 && s % 2 === 0) this.hit('tom', t, k * 0.75, 1.3 - (s - 10) * 0.09);
    }
    /* Ostinato and horns in the thick of it */
    if (L > 0.55 && s % 2 === 0) {
      const f = this.lp(900 + L * 1100, 2), m = OST[(s / 2) % 8];
      this.osc('square', hz(root + m), t, S16 * 1.5, this.amp(t, 0.005, 0.07 + L * 0.03, S16 * 1.5, S16, f));
    }
    if (L > 0.5) this.lead(bar * 16 + s, t, 0.1 + L * 0.06);
  }
  /** Brass-like voice for the theme. */
  private lead(at: number, t: number, vol: number): void {
    for (const [p, m, d] of THEME) if (p === at) {
      const f = this.lp(500, 1.2), len = d * S16 * 0.96;
      f.connect(this.send);
      f.frequency.setValueAtTime(420, t);
      f.frequency.linearRampToValueAtTime(2900, t + Math.min(0.16, len * 0.4));
      f.frequency.linearRampToValueAtTime(1500, t + len);
      const g = this.amp(t, 0.05, vol, len, Math.min(0.12, len * 0.3), f);
      this.osc('sawtooth', hz(m), t, len, g, -5);
      this.osc('sawtooth', hz(m), t, len, g, 6);
      this.osc('sawtooth', hz(m - 12), t, len, this.amp(t, 0.05, vol * 0.8, len, Math.min(0.12, len * 0.3), f));
    }
  }
}
