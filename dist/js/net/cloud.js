import { S, save, store } from '../ui/settings.js';
const KEY = 'vyhen.hra';
export class Cloud {
    db = null;
    base = '';
    ready;
    busy = false;
    next;
    constructor() {
        this.ready = (async () => {
            const c = window.claude;
            if (!c)
                return false;
            try {
                const [db, user] = (await Promise.all([c.use('db'), c.use('user')]));
                const id = await user?.id();
                if (!db || !id)
                    return false;
                this.db = db;
                this.base = 'data/users/' + id + '/';
                return true;
            }
            catch {
                return false;
            }
        })();
    }
    flight = Promise.resolve();
    /** One write at a time; only the newest state matters. */
    pump() {
        if (this.busy)
            return;
        this.busy = true;
        this.flight = (async () => {
            if (await this.ready)
                while (this.next !== undefined) {
                    const v = this.next;
                    this.next = undefined;
                    try {
                        const d = this.db.doc(this.base + 'hra');
                        if (v === null)
                            await d.delete();
                        else if (v.length < 230000)
                            await d.set(JSON.parse(v));
                    }
                    catch { /* the copy in this browser stays */ }
                }
            this.busy = false;
        })();
    }
    /** Copy in this browser, kept in memory too for the case that the browser refuses to store anything. */
    mem = null;
    put(v) { this.mem = v; store.set(KEY, v); this.next = v; this.pump(); }
    /** Only the copy in this browser, written at once. */
    local(v) { this.mem = v; store.set(KEY, v); }
    drop() { this.mem = null; store.del(KEY); this.next = null; this.pump(); }
    here() { try {
        return JSON.parse(store.get(KEY) ?? this.mem ?? 'null');
    }
    catch {
        return null;
    } }
    /** The newer of the two copies. */
    async load() {
        if (!(await this.ready))
            return this.here();
        // Let my own last write or deletion arrive first, or the answer would be the state before it.
        const late = await Promise.race([this.flight.then(() => false), new Promise(r => setTimeout(() => r(true), 5000))]);
        const a = this.here();
        if (late)
            return a;
        try {
            const s = await this.db.doc(this.base + 'hra').get(), b = s.exists ? s.data() : null;
            if (b && typeof b.z === 'string' && (!a || b.t > a.t))
                return { ...b };
            // Finished on another device: the local copy is out of date.
            if (!s.exists && a && s.metadata?.fromCache === false && a.t < Date.now() - 60000 && store.get(KEY + '.cloud') === '1') {
                this.mem = null;
                store.del(KEY);
                return null;
            }
            if (b)
                store.set(KEY + '.cloud', '1');
        }
        catch { /* offline */ }
        return a;
    }
    /** Records and name follow the player to other devices. */
    async profile() {
        if (!(await this.ready))
            return;
        const d = this.db.doc(this.base + 'hrac');
        try {
            const s = await d.get(), o = s.exists ? s.data() : undefined;
            if (o) {
                const best = (o.best ?? {});
                for (const k in best)
                    if (typeof best[k] === 'number')
                        S.best[k] = Math.max(S.best[k] ?? 0, best[k]);
                if (o.guided === true)
                    S.guided = true;
                if (!S.name && typeof o.name === 'string')
                    S.name = o.name.slice(0, 18);
                save();
            }
        }
        catch {
            return;
        }
        this.sent = this.pack();
    }
    sent = '';
    pack() { return JSON.stringify({ best: S.best, guided: S.guided, name: S.name }); }
    async keep() {
        if (!(await this.ready))
            return;
        const v = this.pack();
        if (v === this.sent)
            return;
        this.sent = v;
        try {
            await this.db.doc(this.base + 'hrac').set(JSON.parse(v));
        }
        catch { /* next time */ }
    }
}
