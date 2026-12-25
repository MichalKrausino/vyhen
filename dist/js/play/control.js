import { DEFS, KEY } from '../sim/defs.js';
import { CARDS } from '../sim/doctrine.js';
import { NUKE_R, QUAKE_R, SUN_R } from '../sim/supers.js';
import { wallLine } from '../sim/world.js';
import { S } from '../ui/settings.js';
const NIC = { k: 'nic' };
export const SUPER_R = { morana: NUKE_R, slunovrat: SUN_R, krtek: QUAKE_R };
export class Control {
    s;
    cam;
    rig;
    sc;
    sel = new Set();
    groups = Array.from({ length: 10 }, () => []);
    mode = NIC;
    /** Short-lived order markers on the ground. */
    marks = [];
    /** Called with a short text when something cannot be done. */
    say = () => { };
    /** Show a place to the partner. */
    signal = () => { };
    /** Interface click feedback. */
    beep = () => { };
    idleAt = 0;
    sunT = 0;
    constructor(s, cam, rig, sc) {
        this.s = s;
        this.cam = cam;
        this.rig = rig;
        this.sc = sc;
    }
    get w() { return this.s.w; }
    /* ───────────── Selection ───────────── */
    mine(e) { return !!e && !e.dead && e.owner === this.s.me; }
    /** Living selected entities. */
    ents() {
        const o = [];
        for (const id of this.sel) {
            const e = this.w.byId[id];
            if (e && !e.dead)
                o.push(e);
        }
        return o;
    }
    own() { return this.ents().filter(e => e.owner === this.s.me); }
    units() { return this.own().filter(e => !e.def.b); }
    ids(a) { return a.map(e => e.id); }
    /** Drop the dead and what slipped back into the fog. */
    clean() {
        for (const id of this.sel) {
            const e = this.w.byId[id];
            if (!e || e.dead || (e.team !== this.s.team && !this.sc.sees(e, this.s.team)))
                this.sel.delete(id);
        }
        const m = this.mode;
        // Commands take a moment to arrive in a two-player match, so give the ray time to start.
        if (m.k === 'paprsek') {
            const e = this.w.byId[m.id];
            if (!e || (e.beam <= 0 && this.w.tick - m.t > 30))
                this.mode = NIC;
        }
        if (m.k === 'stavba' && m.set && !m.def.wall) {
            // The spot was taken meanwhile: move on to the next vein, or show that it is occupied.
            if ((m.def.site === 1 /* Site.Ore */ || m.def.site === 2 /* Site.Vent */) && this.planned(m.x, m.y))
                this.moveBuild(m.x + m.def.w / 2, m.y + m.def.h / 2);
            else
                m.why = this.check(m.def, m.x, m.y);
        }
        if (m.k === 'zbran') {
            const e = this.w.byId[m.id];
            if (!e || e.charge < 1)
                this.mode = NIC;
        }
        this.marks = this.marks.filter(q => this.w.tick - q.t < 12);
    }
    choose(a, add = false) {
        if (!add)
            this.sel.clear();
        for (const e of a)
            this.sel.add(e.id);
        if (a.length)
            this.beep('vyber');
        if (this.mode.k === 'rozkaz')
            this.mode = NIC;
    }
    clear() { this.sel.clear(); this.mode = NIC; }
    /** Entity under a pixel. `r` is the generosity of the finger in pixels. */
    pick(px, py, r) {
        const { cam, w, sc } = this, g = this.rig.at(px, py), dpr = this.dpr;
        let best = null, bs = 1e9;
        const strat = cam.scale / dpr < 11.5;
        for (const e of w.ents) {
            if (!sc.sees(e, this.s.team) || e.exit > 0)
                continue;
            const d = e.def, p = cam.project(e.x, e.z + d.tall * 0.4, e.y);
            if (p[2] < 0)
                continue;
            let q;
            if (d.b && !strat) {
                // Inside the footprint counts, the roof as well.
                const top = cam.project(e.x, e.z + d.tall, e.y), k = (d.w / 2) * cam.scale;
                const on = Math.abs(g.x - e.x) < d.w / 2 + 0.15 && Math.abs(g.y - e.y) < d.h / 2 + 0.15;
                const roof = Math.abs(px - top[0]) < k && py > top[1] - k * 0.5 && py < p[1] + k * 0.6;
                if (!on && !roof)
                    continue;
                q = 40 * dpr + Math.hypot(px - p[0], py - p[1]) * 0.2 + (d.wall ? 14 * dpr : 0);
            }
            else {
                const R = Math.max(d.r * cam.scale * 1.1, (strat ? 11 : 6) * dpr) + r;
                q = Math.hypot(px - p[0], py - p[1]);
                if (q > R)
                    continue;
                q = (q / R) * 38 * dpr;
                if (e.owner !== this.s.me && e.team === this.s.team)
                    q += 6;
            }
            if (q < bs) {
                bs = q;
                best = e;
            }
        }
        return best;
    }
    dpr = 1;
    /** Box selection in backing pixels: fighters first, then builders, then buildings. */
    box(x0, y0, x1, y1, add) {
        if (x1 < x0)
            [x0, x1] = [x1, x0];
        if (y1 < y0)
            [y0, y1] = [y1, y0];
        const hit = (e) => { const p = this.cam.project(e.x, e.z + e.def.tall * 0.4, e.y), m = e.def.r * this.cam.scale * 0.5; return p[2] > 0 && p[0] > x0 - m && p[0] < x1 + m && p[1] > y0 - m && p[1] < y1 + m; };
        const all = this.w.ents.filter(e => this.mine(e) && hit(e));
        let a = all.filter(e => !e.def.b && (e.def.weapons.length > 0 || e.def.heal || e.def.shield));
        if (!a.length)
            a = all.filter(e => !e.def.b);
        if (!a.length) {
            a = all.filter(e => e.def.b && !e.def.wall);
            const k = a[0]?.def;
            a = a.filter(e => e.def === k);
        }
        this.choose(a, add);
        return a.length;
    }
    sameType(e) {
        const { cam } = this, on = (o) => { const p = cam.project(o.x, o.z, o.y); return p[2] > 0 && p[0] > 0 && p[0] < cam.w && p[1] > 0 && p[1] < cam.h; };
        this.choose(this.w.ents.filter(o => this.mine(o) && o.def === e.def && on(o)));
    }
    army() {
        const a = this.w.ents.filter(e => this.mine(e) && !e.def.b && e.exit <= 0 && (e.def.weapons.length > 0 || e.def.heal || e.def.shield));
        this.choose(a);
        return a.length;
    }
    idleBuilders() { return this.w.ents.filter(e => this.mine(e) && e.def.bp > 0 && !e.def.b && !e.orders.length && e.exit <= 0); }
    nextIdle() {
        let a = this.idleBuilders();
        if (!a.length)
            a = this.w.ents.filter(e => this.mine(e) && e.def.bp > 0 && !e.def.b);
        if (!a.length) {
            this.say('Nemáš žádného stavitele. Vyrob ho ve Velitelství.');
            this.beep('chyba');
            return;
        }
        const e = a[this.idleAt++ % a.length];
        this.choose([e]);
        this.rig.jump(e.x, e.y);
    }
    setGroup(n, a = this.ids(this.own())) {
        if (!a.length)
            return;
        this.groups[n] = a;
        this.beep('klik');
    }
    group(n) { return this.groups[n].map(id => this.w.byId[id]).filter((e) => this.mine(e)); }
    callGroup(n, center) {
        const a = this.group(n);
        if (!a.length)
            return;
        this.choose(a);
        if (center)
            this.centre(a);
    }
    centre(a) {
        let x = 0, y = 0;
        for (const e of a) {
            x += e.x;
            y += e.y;
        }
        if (a.length)
            this.rig.jump(x / a.length, y / a.length);
    }
    /* ───────────── Orders ───────────── */
    mark(x, y, k) { this.marks.push({ x, y, t: this.w.tick, k }); }
    order(o, x, y, q, t = null) {
        const us = this.units(), Q = q ? 1 : 0, X = Math.round(x * 8), Y = Math.round(y * 8);
        if (o === 'vlajka') {
            const f = this.own().filter(e => e.def.b && e.def.builds.length);
            if (f.length) {
                this.s.send([9 /* C.Rally */, X, Y, ...this.ids(f)]);
                this.mark(x, y, 2);
                this.beep('rozkaz');
            }
            return;
        }
        if (!us.length)
            return;
        const arm = us.filter(e => e.def.weapons.length > 0), soft = us.filter(e => !e.def.weapons.length);
        switch (o) {
            case 'postup':
                // Unarmed machines simply come along.
                this.s.send([2 /* C.AMove */, Q, X, Y, ...this.ids(us)]);
                this.mark(x, y, arm.length ? 1 : 0);
                this.beep(arm.length ? 'utok' : 'rozkaz');
                break;
            case 'presun':
                this.s.send([1 /* C.Move */, Q, X, Y, ...this.ids(us)]);
                this.mark(x, y, 0);
                this.beep('rozkaz');
                break;
            case 'hlidka':
                this.s.send([3 /* C.Patrol */, Q, X, Y, ...this.ids(us)]);
                this.mark(x, y, 1);
                this.beep('rozkaz');
                break;
            case 'doprovod':
                if (t && t.team === this.s.team) {
                    this.s.send([19 /* C.Guard */, Q, t.id, ...this.ids(us)]);
                    this.mark(t.x, t.y, 2);
                    this.beep('rozkaz');
                }
                else
                    this.say('Vyber vlastní stroj nebo stavbu, kterou mají hlídat.');
                break;
            case 'oprava': {
                const b = us.filter(e => e.def.bp > 0);
                if (t && t.team === this.s.team && b.length) {
                    this.s.send([11 /* C.Repair */, Q, t.id, ...this.ids(b)]);
                    this.mark(t.x, t.y, 2);
                    this.beep('rozkaz');
                }
                else
                    this.say('Vyber poškozený vlastní stroj nebo stavbu.');
                break;
            }
            case 'rozebrat': {
                const b = us.filter(e => e.def.bp > 0);
                if (b.length) {
                    this.s.send([12 /* C.Reclaim */, Q, X, Y, ...this.ids(b)]);
                    this.mark(x, y, 2);
                    this.beep('rozkaz');
                }
                break;
            }
        }
        void soft;
    }
    /** Context order at a pixel. */
    smart(px, py, q, how, r) {
        const t = this.pick(px, py, r), g = this.rig.at(px, py), us = this.units();
        if (!us.length) {
            if (this.own().some(e => e.def.b && e.def.builds.length))
                this.order('vlajka', g.x, g.y, false);
            return;
        }
        const Q = q ? 1 : 0, bl = us.filter(e => e.def.bp > 0);
        if (t && t.team !== this.s.team) {
            const a = us.filter(e => e.def.weapons.length > 0);
            if (a.length) {
                this.s.send([4 /* C.Attack */, Q, t.id, ...this.ids(a)]);
                this.mark(t.x, t.y, 1);
                this.beep('utok');
            }
            const o = us.filter(e => !e.def.weapons.length);
            if (o.length && !bl.length)
                this.s.send([2 /* C.AMove */, Q, Math.round(t.x * 8), Math.round(t.y * 8), ...this.ids(o)]);
            return;
        }
        if (t && t.team === this.s.team && !this.sel.has(t.id)) {
            if (bl.length && (t.build < 1 || t.hp < t.hpm - 1)) {
                this.order('oprava', t.x, t.y, q, t);
                return;
            }
            this.order('doprovod', t.x, t.y, q, t);
            return;
        }
        if (bl.length && bl.length === us.length) {
            const wr = this.w.wrecks.find(v => Math.hypot(v.x - g.x, v.y - g.y) < 1.4);
            if (wr) {
                this.order('rozebrat', wr.x, wr.y, q);
                return;
            }
        }
        this.order(how, g.x, g.y, q);
    }
    /** Armed order (button or key first, then a place). */
    finishOrder(px, py, q, r) {
        if (this.mode.k !== 'rozkaz')
            return;
        const o = this.mode.o, g = this.rig.at(px, py), t = this.pick(px, py, r);
        if (o === 'postup' && t && t.team !== this.s.team)
            this.smart(px, py, q, 'postup', r);
        else
            this.order(o, g.x, g.y, q, t);
        if (!q)
            this.mode = NIC;
    }
    /** Order given on the minimap. */
    orderAt(x, y, q, how) {
        const o = this.mode.k === 'rozkaz' ? this.mode.o : how;
        this.order(o === 'doprovod' || o === 'oprava' ? how : o, x, y, q);
        if (this.mode.k === 'rozkaz' && !q)
            this.mode = NIC;
    }
    arm(o) {
        this.mode = this.mode.k === 'rozkaz' && this.mode.o === o ? NIC : { k: 'rozkaz', o };
        this.beep('klik');
    }
    stop() { const a = this.own(); if (a.length) {
        this.s.send([5 /* C.Stop */, ...this.ids(a)]);
        this.beep('klik');
    } }
    hold() { const a = this.units(); if (a.length) {
        this.s.send([6 /* C.Hold */, ...this.ids(a)]);
        this.beep('klik');
    } }
    /* ───────────── Building ───────────── */
    /** Why a building cannot be started, or an empty string. */
    locked(d) {
        const p = this.s.p;
        if (this.w.allowed(p, d))
            return '';
        const miss = d.req.find(r => !r.split('|').some(p.has));
        return 'Nejdřív postav: ' + miss.split('|').map(k => KEY[k].name).join(' nebo ') + '.';
    }
    startBuild(d, now = null) {
        const why = this.locked(d);
        if (why) {
            this.say(why);
            this.beep('chyba');
            return;
        }
        if (!this.w.ents.some(e => this.mine(e) && e.def.bp > 0 && !e.def.b)) {
            this.say('Nemáš žádného stavitele. Vyrob ho ve Velitelství.');
            this.beep('chyba');
            return;
        }
        this.mode = { k: 'stavba', def: d, x: 0, y: 0, set: false, x0: 0, y0: 0, line: false, why: 0 };
        this.beep('klik');
        if (now) {
            this.moveBuild(now.x, now.y);
            this.mode.set = true;
        }
    }
    /** Snap the preview to the grid, or to the nearest free ore or vent. */
    moveBuild(gx, gy) {
        const m = this.mode;
        if (m.k !== 'stavba')
            return;
        const d = m.def, w = this.w;
        let x = Math.round(gx - d.w / 2), y = Math.round(gy - d.h / 2);
        if (d.site === 1 /* Site.Ore */ || d.site === 2 /* Site.Vent */) {
            const a = d.site === 1 /* Site.Ore */ ? w.map.ores : w.map.vents, use = d.site === 1 /* Site.Ore */ ? w.oreUse : w.ventUse;
            let bd = 1e9;
            const exp = w.fog.exp[this.s.team];
            a.forEach((o, i) => {
                const known = !w.cfg.fog || exp[Math.floor(o.y) * w.map.w + Math.floor(o.x)] > 0;
                const q = Math.hypot(o.x - gx, o.y - gy) + (use[i] || this.planned(o.x - d.w / 2, o.y - d.h / 2) ? 500 : 0) + (known ? 0 : 1000);
                if (q < bd) {
                    bd = q;
                    x = Math.round(o.x - d.w / 2);
                    y = Math.round(o.y - d.h / 2);
                }
            });
        }
        m.x = x;
        m.y = y;
        if (!m.line) {
            m.x0 = x;
            m.y0 = y;
        }
        m.why = this.check(d, x, y);
    }
    /** Is somebody already on the way to build here? */
    planned(x, y) {
        for (const e of this.w.ents)
            if (this.mine(e) && e.def.bp > 0)
                for (const o of e.orders)
                    if (o.t === 6 /* OT.Build */ && Math.abs(o.x - x) < 1 && Math.abs(o.y - y) < 1)
                        return true;
        return false;
    }
    check(d, x, y) {
        const why = this.w.canPlace(d, x, y, this.s.me);
        if (why)
            return why;
        for (const e of this.w.ents)
            if (this.mine(e) && e.def.bp > 0)
                for (const o of e.orders)
                    if (o.t === 6 /* OT.Build */) {
                        const q = DEFS[o.k], g = d.wall || q.wall ? 0 : Math.min(1, d.w > 1 && q.w > 1 ? 1 : 0);
                        if (x < o.x + q.w + g && x + d.w + g > o.x && y < o.y + q.h + g && y + d.h + g > o.y)
                            return 3;
                    }
        return 0;
    }
    WHY = ['', 'Tady je terén moc strmý nebo mokrý.', 'Stojí jen na žíle nebo průduchu.', 'Místo je obsazené.', 'Sem ještě nevidíš.'];
    whyText(m) {
        if (m.k !== 'stavba' || !m.why)
            return '';
        if (m.why === 1 && m.def.site === 3 /* Site.Water */)
            return this.w.slag ? 'Na strusce lodě nejezdí.' : 'Musí stát na vodě u břehu.';
        if (m.why === 2)
            return m.def.site === 2 /* Site.Vent */ ? 'Stojí jen na horkém průduchu.' : 'Stojí jen na rudné žíle.';
        return this.WHY[m.why];
    }
    /** Builders for a job: the selected ones, otherwise the closest free one. */
    crew(d, x, y) {
        const s = this.units().filter(e => e.def.builds.includes(d.key));
        if (s.length)
            return s;
        const a = this.w.ents.filter(e => this.mine(e) && !e.def.b && e.def.builds.includes(d.key) && e.exit <= 0);
        const cost = (e) => Math.hypot(e.x - x, e.y - y) / e.def.speed + e.orders.length * 9 - e.def.bp * 2;
        a.sort((p, q) => cost(p) - cost(q));
        return a.slice(0, d.cost >= 500 ? 2 : 1);
    }
    /** Order the previewed building. Keeps the tool in hand when `more`. */
    confirmBuild(more) {
        const m = this.mode;
        if (m.k !== 'stavba')
            return false;
        const d = m.def, s = this.w;
        if (d.wall) {
            const cells = wallLine(m.x0, m.y0, m.x, m.y).filter(([x, y]) => s.canPlace(d, x, y, this.s.me) === 0);
            if (!cells.length) {
                this.say(this.whyText(m) || 'Tady zeď stát nemůže.');
                this.beep('chyba');
                return false;
            }
            const c = this.crew(d, m.x, m.y), busy = c.some(e => e.orders.some(o => o.t === 6 /* OT.Build */));
            if (!c.length)
                return false;
            this.s.send([20 /* C.Wall */, busy ? 1 : 0, d.id, m.x0, m.y0, m.x, m.y, ...this.ids(c)]);
            m.line = false;
            m.set = false;
            m.x0 = m.x;
            m.y0 = m.y;
            this.beep('stavba');
            return true;
        }
        m.why = this.check(d, m.x, m.y);
        if (m.why) {
            this.say(this.whyText(m));
            this.beep('chyba');
            return false;
        }
        const c = this.crew(d, m.x + d.w / 2, m.y + d.h / 2);
        if (!c.length) {
            this.say('Žádný volný stavitel to neumí postavit.');
            return false;
        }
        const busy = c.some(e => e.orders.some(o => o.t === 6 /* OT.Build */));
        this.s.send([7 /* C.Build */, busy ? 1 : 0, d.id, m.x, m.y, ...this.ids(c)]);
        this.beep('stavba');
        if (!more)
            this.mode = NIC;
        return true;
    }
    /* ───────────── Powers and superweapons ───────────── */
    startPower(card) {
        const p = this.s.p, i = p.cards.indexOf(card);
        if (i < 0)
            return;
        if (p.cd[i] > 0) {
            this.say('Posila se ještě nabíjí.');
            this.beep('chyba');
            return;
        }
        this.mode = this.mode.k === 'sila' && this.mode.card === card ? NIC : { k: 'sila', card, x: 0, y: 0, set: false };
        this.beep('klik');
    }
    startSuper(id) {
        const e = this.w.byId[id];
        if (!this.mine(e) || !e.def.sup || e.def.sup === 'destnik')
            return;
        if (e.beam > 0) {
            this.mode = { k: 'paprsek', id, t: this.w.tick };
            return;
        }
        if (e.charge < 1) {
            this.say('Zbraň se ještě nabíjí.');
            this.beep('chyba');
            return;
        }
        this.mode = this.mode.k === 'zbran' && this.mode.id === id ? NIC : { k: 'zbran', id, x: 0, y: 0, set: false };
        this.beep('klik');
    }
    aimR() {
        const m = this.mode;
        if (m.k === 'sila')
            return CARDS[m.card].r;
        if (m.k === 'zbran')
            return SUPER_R[this.w.byId[m.id]?.def.sup ?? ''] ?? 5;
        return 0;
    }
    moveAim(x, y) { const m = this.mode; if (m.k === 'sila' || m.k === 'zbran') {
        m.x = x;
        m.y = y;
    } }
    fire() {
        const m = this.mode;
        if (m.k === 'sila') {
            this.s.send([14 /* C.Power */, m.card, Math.round(m.x * 8), Math.round(m.y * 8)]);
            this.mode = NIC;
            this.beep('utok');
        }
        else if (m.k === 'zbran') {
            const e = this.w.byId[m.id];
            this.s.send([16 /* C.Super */, m.id, Math.round(m.x * 8), Math.round(m.y * 8)]);
            this.mode = e?.def.sup === 'slunovrat' ? { k: 'paprsek', id: m.id, t: this.w.tick } : NIC;
            this.beep('utok');
        }
    }
    /** Steer the orbital ray; at most eight times a second. */
    steer(x, y) {
        const m = this.mode;
        if (m.k !== 'paprsek' || this.w.tick - this.sunT < 3)
            return;
        this.sunT = this.w.tick;
        this.s.send([16 /* C.Super */, m.id, Math.round(x * 8), Math.round(y * 8)]);
    }
    cancel() {
        if (this.mode.k === 'nic')
            return false;
        if (this.mode.k === 'paprsek')
            return false;
        this.mode = NIC;
        this.beep('klik');
        return true;
    }
    /* ───────────── What the scene should draw ───────────── */
    ghosts() {
        const m = this.mode;
        if (m.k !== 'stavba' || !m.set)
            return null;
        if (m.def.wall)
            return wallLine(m.x0, m.y0, m.x, m.y).map(([x, y]) => ({ def: m.def, x, y, ok: this.w.canPlace(m.def, x, y, this.s.me) === 0 }));
        return [{ def: m.def, x: m.x, y: m.y, ok: m.why === 0 }];
    }
    /** Buildings the selected builders still have to put up. */
    plans() {
        const o = [];
        for (const e of this.w.ents)
            if (this.mine(e) && e.def.bp > 0)
                for (const q of e.orders)
                    if (q.t === 6 /* OT.Build */ && o.length < 60 && !o.some(p => p.x === q.x && p.y === q.y)) {
                        const c = Math.floor(q.y + 0.5) * this.w.map.w + Math.floor(q.x + 0.5);
                        if (!this.w.nav.occ[c])
                            o.push({ def: DEFS[q.k], x: q.x, y: q.y });
                    }
        return o;
    }
    rallies() { return this.own().filter(e => e.rx >= 0).map(e => ({ x: e.rx, y: e.ry })); }
    tapMode() { return this.units().some(e => e.def.weapons.length > 0) ? S.tap : 'presun'; }
}
export { NIC };
