// Minimap: painted terrain, fog, everybody on it, the current view and pings. The terrain picture also serves the set-up screen.
import { COLORS, LOOKS, css, rgb } from '../render/looks.js';
import type { Camera } from '../render/camera.js';
import { GameMap, LIQ_Y } from '../sim/map.js';
import { HK } from '../sim/events.js';
import type { World } from '../sim/world.js';

/** Terrain picture, k pixels per cell. */
export function paintMap(m: GameMap, k = 2): HTMLCanvasElement {
  const c = document.createElement('canvas'), W = m.w * k, H = m.h * k;
  c.width = W; c.height = H;
  const g = c.getContext('2d')!, im = g.createImageData(W, H), L = LOOKS[m.cfg.biome], sw = m.w + 1;
  const C = L.c.map(h => rgb(h)), G = (L.mini ?? [L.c[1], L.c[0]]).map(h => rgb(h));
  const at = (x: number, y: number): number => {
    const i = Math.min(m.w - 1, Math.max(0, Math.floor(x))), j = Math.min(m.h - 1, Math.max(0, Math.floor(y))), a = x - i, b = y - j, o = j * sw + i;
    return (m.ht[o] * (1 - a) + m.ht[o + 1] * a) * (1 - b) + (m.ht[o + sw] * (1 - a) + m.ht[o + sw + 1] * a) * b;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = (x + 0.5) / k, Y = (y + 0.5) / k, h = at(X, Y), dx = at(X + 0.7, Y) - at(X - 0.7, Y), dy = at(X, Y + 0.7) - at(X, Y - 0.7);
    const slope = Math.min(1, Math.hypot(dx, dy) * 0.6), lit = Math.max(0.45, Math.min(1.6, 1 + (dx + dy) * -0.16 + Math.max(0, h) * 0.09));
    let c0: number[], c1: number[], t: number;
    if (h < LIQ_Y) { const e = Math.min(1, (LIQ_Y - h) * 1.1); if (L.liq === 1) { c0 = [1, 0.62, 0.2]; c1 = [0.62, 0.2, 0.06]; } else if (L.liq === 2) { c0 = [0.78, 0.92, 0.25]; c1 = [0.38, 0.6, 0.08]; } else { c0 = [0.24, 0.5, 0.52]; c1 = [C[6][0] + 0.03, C[6][1] + 0.05, C[6][2] + 0.07]; } t = e; }
    else { c0 = G[0]; c1 = slope > 0.4 ? C[3] : G[1]; t = slope > 0.4 ? slope : 0.35 + ((Math.imul(x * 7 + y * 131, 2654435) >>> 24) & 15) / 60; }
    const o = (y * W + x) * 4, s = h < LIQ_Y ? 1 : lit;
    for (let i = 0; i < 3; i++) im.data[o + i] = Math.min(255, (c0[i] + (c1[i] - c0[i]) * t) * s * 255);
    im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}

export interface Ping { x: number; y: number; t: number; c: string }

export class Minimap {
  private base!: HTMLCanvasElement;
  private fog = document.createElement('canvas');
  private fd!: ImageData;
  pings: Ping[] = [];
  private time = 0;
  constructor(readonly cv: HTMLCanvasElement, readonly w: World, readonly team: number) {
    this.fog.width = w.map.w; this.fog.height = w.map.h;
    this.fd = this.fog.getContext('2d')!.createImageData(w.map.w, w.map.h);
    this.base = paintMap(w.map, 2);
  }
  /** Repaint soon. While a giant drill works, not after every bite. */
  terrain(): void { this.stale = true; }
  private stale = false;
  private last = -9;
  ping(x: number, y: number, c: string): void { this.pings.push({ x, y, t: this.time, c }); if (this.pings.length > 8) this.pings.shift(); }
  /** Map position under a point of the element. */
  at(e: { clientX: number; clientY: number }): { x: number; y: number } {
    const r = this.cv.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * this.w.map.w, y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * this.w.map.h };
  }

  draw(cam: Camera, dt: number, open: boolean, gates: { x: number; y: number }[] | null): void {
    this.time += dt;
    if (this.stale && this.time - this.last > 1.6) { this.stale = false; this.last = this.time; this.base = paintMap(this.w.map, 2); }
    const { w, cv } = this, css0 = cv.clientWidth, q = Math.min(2, devicePixelRatio || 1), n = Math.max(32, Math.round(css0 * q));
    if (cv.width !== n) cv.width = cv.height = n;
    const g = cv.getContext('2d')!, k = n / w.map.w, T = this.team, bit = 1 << T;
    g.imageSmoothingEnabled = true;
    g.drawImage(this.base, 0, 0, n, n);
    /* Resources */
    const exp = w.fog.exp[T], W = w.map.w, known = (x: number, y: number): boolean => open || exp[Math.floor(y) * W + Math.floor(x)] > 0;
    g.fillStyle = '#ffe2ad';
    w.map.ores.forEach((o, i) => { if (!w.oreUse[i] && known(o.x, o.y)) g.fillRect(o.x * k - q, o.y * k - q, 2 * q, 2 * q); });
    /* Fog */
    if (!open && w.cfg.fog) {
      const d = this.fd.data, vis = w.fog.vis[T];
      for (let i = 0; i < vis.length; i++) { d[i * 4] = 14; d[i * 4 + 1] = 12; d[i * 4 + 2] = 11; d[i * 4 + 3] = vis[i] ? 0 : exp[i] ? 96 : 205; }
      this.fog.getContext('2d')!.putImageData(this.fd, 0, 0);
      g.drawImage(this.fog, 0, 0, n, n);
    }
    if (w.life) this.life(g, k, q, known);
    /* Everybody: buildings as squares, machines as dots, giants large */
    for (const pass of [0, 1]) for (const e of w.ents) {
      if (e.def.b !== (pass === 0) || (!open && !(e.seen & bit) && !(e.def.b && e.known & bit))) continue;
      if ((e.def.wall && e.team !== T) || e.def.speed === 0 && !e.def.b) continue;
      g.fillStyle = COL[w.players[e.owner].color];
      if (e.def.b) { const s = Math.max(e.def.wall ? 1 : 2.4 * q, e.def.w * k); g.fillRect(e.x * k - s / 2, e.y * k - s / 2, s, s); }
      else { const s = (e.def.giant ? 3.6 : e.def.wild || e.def.litter > 1 ? 1 : e.def.tier > 1 ? 1.7 : 1.35) * q; g.beginPath(); g.arc(e.x * k, e.y * k, s, 0, 7); g.fill(); if (e.def.giant) { g.strokeStyle = '#fff4dc'; g.lineWidth = q; g.stroke(); } }
    }
    if (gates) for (const p of gates) { const a = 0.55 + 0.45 * Math.sin(this.time * 5); g.fillStyle = `rgb(255 96 48 / ${a})`; g.beginPath(); g.arc(p.x * k, p.y * k, 4.5 * q, 0, 7); g.fill(); }
    /* Current view */
    const c = cam.corners();
    g.strokeStyle = '#fff4dc';
    g.lineWidth = 1.25 * q;
    g.beginPath();
    for (const p of c) g.lineTo(p.x * k, p.y * k);
    g.closePath();
    g.stroke();
    this.pings = this.pings.filter(p => this.time - p.t < 3.2);
    for (const p of this.pings) { const a = (this.time - p.t) % 0.8 / 0.8; g.strokeStyle = p.c; g.globalAlpha = 1 - a; g.lineWidth = 2 * q; g.beginPath(); g.arc(p.x * k, p.y * k, (3 + a * 12) * q, 0, 7); g.stroke(); g.globalAlpha = 1; }
  }

  /** Laboratories, supplies and places to keep away from. */
  private life(g: CanvasRenderingContext2D, k: number, q: number, known: (x: number, y: number) => boolean): void {
    const L = this.w.life!, beat = 0.55 + 0.45 * Math.sin(this.time * 6);
    for (const l of L.labs) if (known(l.x, l.y)) {
      const p = this.w.players.find(o => o.team === l.team), s = 4.2 * q;
      g.beginPath(); g.moveTo(l.x * k, l.y * k - s); g.lineTo(l.x * k + s, l.y * k); g.lineTo(l.x * k, l.y * k + s); g.lineTo(l.x * k - s, l.y * k); g.closePath();
      g.fillStyle = p ? COL[p.color] : '#8b97a0'; g.fill(); g.strokeStyle = '#fff4dc'; g.lineWidth = 1.2 * q; g.stroke();
    }
    for (const d of L.drops) { const s = 2.8 * q; g.fillStyle = `rgb(255 196 84 / ${d.t > 0 ? beat : 1})`; g.fillRect(d.x * k - s, d.y * k - s, s * 2, s * 2); g.fillStyle = '#5a2c04'; g.fillRect(d.x * k - s, d.y * k - q * 0.6, s * 2, q * 1.2); g.fillRect(d.x * k - q * 0.6, d.y * k - s, q * 1.2, s * 2); }
    const h = L.now;
    if (!h || h.k === HK.Storm) return;
    g.fillStyle = `rgb(255 84 44 / ${beat})`;
    if (h.k === HK.Meteors) { for (let i = 0; i < h.pts.length; i += 3) if (h.pts[i + 2] > -h.t) { g.beginPath(); g.arc(h.pts[i] * k, h.pts[i + 1] * k, 1.9 * q, 0, 7); g.fill(); } }
    else if (h.t > 0) for (let i = 0; i < h.pts.length; i += 2) { g.strokeStyle = h.k === HK.Vein ? `rgb(255 226 173 / ${beat})` : g.fillStyle; g.lineWidth = 1.6 * q; g.beginPath(); g.arc(h.pts[i] * k, h.pts[i + 1] * k, 4.5 * q, 0, 7); g.stroke(); }
  }
}
const COL = COLORS.map(c => css(c.hex));
