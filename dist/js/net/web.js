// Two players outside Claude. They find each other in a named room on a small message service and then talk directly, device to device.
// Where the network does not let them connect directly, the message service carries the game too, only a little slower.
import { store } from '../ui/settings.js';
/** The game runs as its own web page, not inside Claude. */
export const WEB = !('claude' in window);
const HOST = 'djeadsdsmsurjnneiclx.supabase.co', KEY = 'sb_publishable_cm9PRns1zCIUdS8IitdQtw_xsakMbx2';
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478', 'stun:stun1.l.google.com:19302'] }];
/* ───────────── The room both players share ───────────── */
const ROOM = 'vyhen.mistnost', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const tidy = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export const room = {
    get() { const c = tidy(store.get(ROOM) ?? ''); return c.length === 6 ? c : ''; },
    set(c) { if (c)
        store.set(ROOM, c);
    else
        store.del(ROOM); },
    make() { const r = crypto.getRandomValues(new Uint8Array(6)); let s = ''; for (const b of r)
        s += ABC[b % ABC.length]; room.set(s); return s; },
    link(c) { return location.origin + location.pathname.replace(/index\.html$/, '') + '?hra=' + c; },
    /** Code from an invitation link that this device has not seen yet. */
    fresh() { const c = tidy(new URLSearchParams(location.search).get('hra') ?? ''); if (c.length !== 6 || c === room.get())
        return ''; room.set(c); return c; },
};
class Line {
    n;
    send;
    pc;
    dc;
    queue = [];
    set = false;
    born = Date.now();
    constructor(n, send, got, change) {
        this.n = n;
        this.send = send;
        this.pc = new RTCPeerConnection({ iceServers: ICE });
        this.dc = this.pc.createDataChannel('v', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
        this.dc.onmessage = e => got(String(e.data));
        this.dc.onopen = this.dc.onclose = change;
        this.pc.onicecandidate = e => { if (e.candidate)
            send({ k: 'cesta', d: e.candidate.toJSON(), n }); };
        this.pc.onconnectionstatechange = change;
    }
    get open() { return this.dc.readyState === 'open' && this.pc.connectionState !== 'disconnected'; }
    get broken() { const s = this.pc.connectionState; return s === 'failed' || s === 'closed' || this.dc.readyState === 'closed' || (!this.open && Date.now() - this.born > 12000); }
    async offer() { await this.pc.setLocalDescription(await this.pc.createOffer()); this.send({ k: 'nabidka', d: this.pc.localDescription.toJSON(), n: this.n }); }
    async take(s) {
        if (s.k === 'cesta') {
            if (this.set)
                await this.pc.addIceCandidate(s.d).catch(() => { });
            else
                this.queue.push(s.d);
            return;
        }
        await this.pc.setRemoteDescription(s.d);
        this.set = true;
        for (const c of this.queue.splice(0))
            await this.pc.addIceCandidate(c).catch(() => { });
        if (s.k === 'nabidka') {
            await this.pc.setLocalDescription(await this.pc.createAnswer());
            this.send({ k: 'odpoved', d: this.pc.localDescription.toJSON(), n: this.n });
        }
    }
    close() { this.dc.onclose = this.dc.onopen = this.dc.onmessage = null; this.pc.onconnectionstatechange = this.pc.onicecandidate = null; try {
        this.pc.close();
    }
    catch { /* already gone */ } }
}
export class WebWire {
    code;
    url;
    id = Math.random().toString(36).slice(2, 12);
    bag = {};
    far = new Map();
    fs = new Set();
    ws = null;
    joined = false;
    ref = 0;
    wait = 400;
    dirty = true;
    sentWs = 0;
    sentDc = 0;
    beat = 0;
    timer;
    dead = false;
    wake = () => { if (!document.hidden && !this.dead && (!this.ws || this.ws.readyState > 1)) {
        this.wait = 400;
        this.open();
    } };
    bye = () => { this.cast({ i: this.id, x: 1 }); };
    constructor(code, url = `wss://${HOST}/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`) {
        this.code = code;
        this.url = url;
        this.open();
        this.timer = window.setInterval(() => this.tick(), 33);
        document.addEventListener('visibilitychange', this.wake);
        addEventListener('online', this.wake);
        addEventListener('pagehide', this.bye);
    }
    get topic() { return 'realtime:vyhen-' + this.code; }
    tell() { for (const f of this.fs)
        f(); }
    /* ───────────── Message service ───────────── */
    open() {
        const ws = (this.ws = new WebSocket(this.url));
        ws.onopen = () => { this.beat = Date.now(); this.raw('phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } }); };
        ws.onmessage = e => { try {
            this.read(JSON.parse(String(e.data)));
        }
        catch { /* not for us */ } };
        ws.onclose = () => { if (this.ws !== ws)
            return; this.joined = false; this.ws = null; this.tell(); if (this.dead)
            return; setTimeout(() => { if (!this.ws && !this.dead)
            this.open(); }, this.wait); this.wait = Math.min(5000, this.wait * 1.8); };
    }
    raw(event, payload, topic = this.topic) { if (this.ws?.readyState === 1)
        this.ws.send(JSON.stringify({ topic, event, payload, ref: String(++this.ref), join_ref: '1' })); }
    cast(p) { if (this.joined)
        this.raw('broadcast', { type: 'broadcast', event: 'v', payload: p }); }
    read(m) {
        if (m.topic !== this.topic)
            return;
        if (m.event === 'phx_reply' && !this.joined && m.payload.status === 'ok') {
            this.joined = true;
            this.wait = 400;
            this.sentWs = 0;
            this.dirty = true;
            this.cast({ i: this.id, h: 1, b: this.bag });
            this.tell();
            return;
        }
        if (m.event === 'phx_error' || m.event === 'phx_close') {
            this.ws?.close();
            return;
        }
        if (m.event !== 'broadcast')
            return;
        const p = m.payload.payload;
        if (!p || typeof p.i !== 'string' || p.i === this.id)
            return;
        if (p.x) {
            this.drop(p.i);
            return;
        }
        if (p.b)
            this.saw(p.i, p.b);
        if (p.h)
            this.sentWs = 0;
        if (p.s && p.to === this.id)
            void this.signal(p.i, p.s);
    }
    drop(i) { const f = this.far.get(i); if (!f)
        return; f.line?.close(); this.far.delete(i); this.tell(); }
    saw(i, bag) {
        const now = Date.now(), raw = JSON.stringify(bag);
        let f = this.far.get(i);
        if (!f) {
            if (this.far.size > 3)
                return;
            f = { bag, raw: '', at: now, seen: now, line: null, n: 0, next: now };
            this.far.set(i, f);
        }
        f.seen = now;
        if (f.raw === raw)
            return;
        f.raw = raw;
        f.bag = bag;
        f.at = now;
        this.tell();
    }
    /* ───────────── Direct line ───────────── */
    make(i, f, n) {
        f.line?.close();
        f.n = n;
        return (f.line = new Line(n, s => this.cast({ i: this.id, to: i, s }), t => { try {
            this.saw(i, JSON.parse(t).b);
        }
        catch { /* a torn message, the next one comes at once */ } }, () => { this.dirty = true; this.sentDc = 0; this.tell(); }));
    }
    async signal(i, s) {
        if (typeof RTCPeerConnection === 'undefined')
            return;
        let f = this.far.get(i);
        if (!f) {
            this.saw(i, {});
            f = this.far.get(i);
        }
        if (!f)
            return;
        try {
            if (s.k === 'nabidka')
                await this.make(i, f, s.n).take(s);
            else if (f.line && f.line.n === s.n)
                await f.line.take(s);
        }
        catch { /* the message service keeps carrying the game */ }
    }
    /** Lines that are open right now. */
    get direct() { for (const f of this.far.values())
        if (f.line?.open)
            return true; return false; }
    tick() {
        const now = Date.now();
        let all = this.far.size > 0;
        for (const [i, f] of this.far) {
            const on = f.line?.open ?? false;
            if (now - f.seen > (on ? 5000 : 9000)) {
                this.drop(i);
                continue;
            }
            if (!on)
                all = false;
            // The side with the smaller name calls; it tries again when a line breaks.
            if (this.joined && this.id < i && typeof RTCPeerConnection !== 'undefined' && (!f.line || f.line.broken) && now >= f.next && f.n < 40) {
                f.next = now + 6000 + f.n * 2500;
                void this.make(i, f, f.n + 1).offer().catch(() => { });
            }
        }
        if (this.dirty || now - this.sentDc > 400) {
            let any = false, t = '';
            for (const f of this.far.values())
                if (f.line?.open && f.line.dc.bufferedAmount < 60000) {
                    t ||= JSON.stringify({ b: this.bag });
                    try {
                        f.line.dc.send(t);
                        any = true;
                    }
                    catch { /* closing */ }
                }
            if (any)
                this.sentDc = now;
            if (all)
                this.dirty = false;
        }
        // Over the message service: often while it carries the game, rarely otherwise.
        const busy = 'L' in this.bag || 'S' in this.bag;
        if (this.joined && (all ? now - this.sentWs > 12000 : (this.dirty && now - this.sentWs > (busy ? 75 : 250)) || now - this.sentWs > 2500)) {
            this.sentWs = now;
            if (!all)
                this.dirty = false;
            this.cast({ i: this.id, b: this.bag });
        }
        if (now - this.beat > 25000) {
            this.beat = now;
            this.raw('heartbeat', {}, 'phoenix');
        }
    }
    set(p) { const b = { ...this.bag }; for (const k in p)
        if (p[k] === null)
            delete b[k];
        else
            b[k] = p[k]; this.bag = b; this.dirty = true; }
    peers() { return [{ id: this.id, bag: this.bag, me: true, own: false, at: 0 }, ...[...this.far].map(([id, f]) => ({ id, bag: f.bag, me: false, own: false, at: f.at }))]; }
    on(f) { this.fs.add(f); return () => { this.fs.delete(f); }; }
    connected() { return this.joined || this.direct; }
    close() {
        this.bye();
        this.dead = true;
        clearInterval(this.timer);
        document.removeEventListener('visibilitychange', this.wake);
        removeEventListener('online', this.wake);
        removeEventListener('pagehide', this.bye);
        for (const f of this.far.values())
            f.line?.close();
        this.far.clear();
        this.ws?.close();
    }
}
