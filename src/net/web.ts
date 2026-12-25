// Two players outside Claude. They find each other in a named room on a small message service and then talk directly, device to device.
// Where the network does not let them connect directly, the message service carries the game too, only a little slower.
import { store } from '../ui/settings.js';
import type { Bag, Peer, Wire } from './wire.js';

/** The game runs as its own web page, not inside Claude. */
export const WEB = !('claude' in window);
const HOST = 'djeadsdsmsurjnneiclx.supabase.co', KEY = 'sb_publishable_cm9PRns1zCIUdS8IitdQtw_xsakMbx2';
const ICE: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478', 'stun:stun1.l.google.com:19302'] }];

/* ───────────── The room both players share ───────────── */

const ROOM = 'vyhen.mistnost', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const tidy = (s: string): string => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export const room = {
  get(): string { const c = tidy(store.get(ROOM) ?? ''); return c.length === 6 ? c : ''; },
  set(c: string): void { if (c) store.set(ROOM, c); else store.del(ROOM); },
  make(): string { const r = crypto.getRandomValues(new Uint8Array(6)); let s = ''; for (const b of r) s += ABC[b % ABC.length]; room.set(s); return s; },
  link(c: string): string { return location.origin + location.pathname.replace(/index\.html$/, '') + '?hra=' + c; },
  /** Code from an invitation link that this device has not seen yet. */
  fresh(): string { const c = tidy(new URLSearchParams(location.search).get('hra') ?? ''); if (c.length !== 6 || c === room.get()) return ''; room.set(c); return c; },
};

/* ───────────── Direct line ───────────── */

interface Sig { k: 'nabidka' | 'odpoved' | 'cesta'; d: unknown; n: number }
class Line {
  pc: RTCPeerConnection;
  dc: RTCDataChannel;
  private queue: RTCIceCandidateInit[] = [];
  private set = false;
  born = Date.now();
  constructor(readonly n: number, private send: (s: Sig) => void, got: (t: string) => void, change: () => void) {
    this.pc = new RTCPeerConnection({ iceServers: ICE });
    this.dc = this.pc.createDataChannel('v', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    this.dc.onmessage = e => got(String(e.data));
    this.dc.onopen = this.dc.onclose = change;
    this.pc.onicecandidate = e => { if (e.candidate) send({ k: 'cesta', d: e.candidate.toJSON(), n }); };
    this.pc.onconnectionstatechange = change;
  }
  get open(): boolean { return this.dc.readyState === 'open' && this.pc.connectionState !== 'disconnected'; }
  get broken(): boolean { const s = this.pc.connectionState; return s === 'failed' || s === 'closed' || this.dc.readyState === 'closed' || (!this.open && Date.now() - this.born > 12000); }
  async offer(): Promise<void> { await this.pc.setLocalDescription(await this.pc.createOffer()); this.send({ k: 'nabidka', d: this.pc.localDescription!.toJSON(), n: this.n }); }
  async take(s: Sig): Promise<void> {
    if (s.k === 'cesta') { if (this.set) await this.pc.addIceCandidate(s.d as RTCIceCandidateInit).catch(() => {}); else this.queue.push(s.d as RTCIceCandidateInit); return; }
    await this.pc.setRemoteDescription(s.d as RTCSessionDescriptionInit);
    this.set = true;
    for (const c of this.queue.splice(0)) await this.pc.addIceCandidate(c).catch(() => {});
    if (s.k === 'nabidka') { await this.pc.setLocalDescription(await this.pc.createAnswer()); this.send({ k: 'odpoved', d: this.pc.localDescription!.toJSON(), n: this.n }); }
  }
  close(): void { this.dc.onclose = this.dc.onopen = this.dc.onmessage = null; this.pc.onconnectionstatechange = this.pc.onicecandidate = null; try { this.pc.close(); } catch { /* already gone */ } }
}

interface Far { bag: Bag; raw: string; at: number; seen: number; line: Line | null; n: number; next: number }

export class WebWire implements Wire {
  readonly id = Math.random().toString(36).slice(2, 12);
  private bag: Bag = {};
  private far = new Map<string, Far>();
  private fs = new Set<() => void>();
  private ws: WebSocket | null = null;
  private joined = false;
  private ref = 0;
  private wait = 400;
  private dirty = true;
  private sentWs = 0; private sentDc = 0; private beat = 0;
  private timer: number;
  private dead = false;
  private wake = (): void => { if (!document.hidden && !this.dead && (!this.ws || this.ws.readyState > 1)) { this.wait = 400; this.open(); } };
  private bye = (): void => { this.cast({ i: this.id, x: 1 }); };
  constructor(readonly code: string, private url = `wss://${HOST}/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`) {
    this.open();
    this.timer = window.setInterval(() => this.tick(), 33);
    document.addEventListener('visibilitychange', this.wake);
    addEventListener('online', this.wake);
    addEventListener('pagehide', this.bye);
  }
  private get topic(): string { return 'realtime:vyhen-' + this.code; }
  private tell(): void { for (const f of this.fs) f(); }

  /* ───────────── Message service ───────────── */

  private open(): void {
    const ws = (this.ws = new WebSocket(this.url));
    ws.onopen = () => { this.beat = Date.now(); this.raw('phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } }); };
    ws.onmessage = e => { try { this.read(JSON.parse(String(e.data)) as { topic: string; event: string; payload: Record<string, unknown> }); } catch { /* not for us */ } };
    ws.onclose = () => { if (this.ws !== ws) return; this.joined = false; this.ws = null; this.tell(); if (this.dead) return; setTimeout(() => { if (!this.ws && !this.dead) this.open(); }, this.wait); this.wait = Math.min(5000, this.wait * 1.8); };
  }
  private raw(event: string, payload: unknown, topic = this.topic): void { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ topic, event, payload, ref: String(++this.ref), join_ref: '1' })); }
  private cast(p: unknown): void { if (this.joined) this.raw('broadcast', { type: 'broadcast', event: 'v', payload: p }); }
  private read(m: { topic: string; event: string; payload: Record<string, unknown> }): void {
    if (m.topic !== this.topic) return;
    if (m.event === 'phx_reply' && !this.joined && (m.payload as { status?: string }).status === 'ok') { this.joined = true; this.wait = 400; this.sentWs = 0; this.dirty = true; this.cast({ i: this.id, h: 1, b: this.bag }); this.tell(); return; }
    if (m.event === 'phx_error' || m.event === 'phx_close') { this.ws?.close(); return; }
    if (m.event !== 'broadcast') return;
    const p = m.payload.payload as { i: string; b?: Bag; x?: number; h?: number; to?: string; s?: Sig } | undefined;
    if (!p || typeof p.i !== 'string' || p.i === this.id) return;
    if (p.x) { this.drop(p.i); return; }
    if (p.b) this.saw(p.i, p.b);
    if (p.h) this.sentWs = 0;
    if (p.s && p.to === this.id) void this.signal(p.i, p.s);
  }
  private drop(i: string): void { const f = this.far.get(i); if (!f) return; f.line?.close(); this.far.delete(i); this.tell(); }
  private saw(i: string, bag: Bag): void {
    const now = Date.now(), raw = JSON.stringify(bag);
    let f = this.far.get(i);
    if (!f) { if (this.far.size > 3) return; f = { bag, raw: '', at: now, seen: now, line: null, n: 0, next: now }; this.far.set(i, f); }
    f.seen = now;
    if (f.raw === raw) return;
    f.raw = raw; f.bag = bag; f.at = now;
    this.tell();
  }

  /* ───────────── Direct line ───────────── */

  private make(i: string, f: Far, n: number): Line {
    f.line?.close();
    f.n = n;
    return (f.line = new Line(n, s => this.cast({ i: this.id, to: i, s }), t => { try { this.saw(i, (JSON.parse(t) as { b: Bag }).b); } catch { /* a torn message, the next one comes at once */ } }, () => { this.dirty = true; this.sentDc = 0; this.tell(); }));
  }
  private async signal(i: string, s: Sig): Promise<void> {
    if (typeof RTCPeerConnection === 'undefined') return;
    let f = this.far.get(i);
    if (!f) { this.saw(i, {}); f = this.far.get(i); }
    if (!f) return;
    try {
      if (s.k === 'nabidka') await this.make(i, f, s.n).take(s);
      else if (f.line && f.line.n === s.n) await f.line.take(s);
    } catch { /* the message service keeps carrying the game */ }
  }
  /** Lines that are open right now. */
  get direct(): boolean { for (const f of this.far.values()) if (f.line?.open) return true; return false; }

  /** Send what changed: directly wherever a line is open, over the message service otherwise. */
  private out(now: number, all: boolean): void {
    if (this.dirty || now - this.sentDc > 400) {
      let any = false, t = '';
      for (const f of this.far.values()) if (f.line?.open && f.line.dc.bufferedAmount < 60000) { t ||= JSON.stringify({ b: this.bag }); try { f.line.dc.send(t); any = true; } catch { /* closing */ } }
      if (any) this.sentDc = now;
      if (all) this.dirty = false;
    }
    // Over the message service: often while it carries the game, rarely otherwise.
    const busy = 'L' in this.bag || 'S' in this.bag;
    if (this.joined && (all ? now - this.sentWs > 12000 : (this.dirty && now - this.sentWs > (busy ? 75 : 250)) || now - this.sentWs > 2500)) { this.sentWs = now; if (!all) this.dirty = false; this.cast({ i: this.id, b: this.bag }); }
  }
  private tick(): void {
    const now = Date.now();
    let all = this.far.size > 0;
    for (const [i, f] of this.far) {
      const on = f.line?.open ?? false;
      if (now - f.seen > (on ? 5000 : 9000)) { this.drop(i); continue; }
      if (!on) all = false;
      // The side with the smaller name calls; it tries again when a line breaks.
      if (this.joined && this.id < i && typeof RTCPeerConnection !== 'undefined' && (!f.line || f.line.broken) && now >= f.next && f.n < 40) { f.next = now + 6000 + f.n * 2500; void this.make(i, f, f.n + 1).offer().catch(() => {}); }
    }
    this.out(now, all);
    if (now - this.beat > 25000) { this.beat = now; this.raw('heartbeat', {}, 'phoenix'); }
  }

  set(p: Bag): void { const b = { ...this.bag }; for (const k in p) if (p[k] === null) delete b[k]; else b[k] = p[k]; this.bag = b; this.dirty = true;
    // At once when there was no message lately: timers of a covered window tick only once a second.
    const now = Date.now();
    if (now - Math.max(this.sentDc, this.sentWs) > 28 && this.far.size) this.out(now, [...this.far.values()].every(f => f.line?.open));
  }
  peers(): Peer[] { return [{ id: this.id, bag: this.bag, me: true, own: false, at: 0 }, ...[...this.far].map(([id, f]) => ({ id, bag: f.bag, me: false, own: false, at: f.at }))]; }
  on(f: () => void): () => void { this.fs.add(f); return () => { this.fs.delete(f); }; }
  connected(): boolean { return this.joined || this.direct; }
  close(): void {
    this.bye();
    this.dead = true;
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.wake);
    removeEventListener('online', this.wake);
    removeEventListener('pagehide', this.bye);
    for (const f of this.far.values()) f.line?.close();
    this.far.clear();
    this.ws?.close();
  }
}
