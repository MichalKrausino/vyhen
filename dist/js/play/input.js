// Touch, mouse, trackpad and keyboard. Turns gestures into camera moves and calls on Control.
import { KEY } from '../sim/defs.js';
import { S } from '../ui/settings.js';
const HOLD = 260, SLOP = 9;
export class Input {
    cv;
    c;
    hk;
    p = new Map();
    drag = '';
    hold = 0;
    last = 0;
    tapT = 0;
    tapX = 0;
    tapY = 0;
    tapId = 0;
    pinch = 0;
    mx = 0;
    my = 0;
    keys = new Set();
    /** Pointer position for hover, screen edge and ghosts. */
    x = -1;
    y = -1;
    mouse = false;
    hover = 0;
    gz = 1;
    groupT = 0;
    groupN = -1;
    off = [];
    on = true;
    constructor(cv, c, hk) {
        this.cv = cv;
        this.c = c;
        this.hk = hk;
        const L = (t, n, f, o = {}) => {
            t.addEventListener(n, f, o);
            this.off.push(() => t.removeEventListener(n, f, o));
        };
        L(cv, 'pointerdown', e => this.down(e));
        L(cv, 'pointermove', e => this.move(e));
        L(cv, 'pointerup', e => { this.up(e); this.hk.acted(); });
        L(cv, 'pointercancel', e => this.lose(e));
        L(cv, 'pointerleave', () => { this.x = this.y = -1; this.hover = 0; });
        L(cv, 'contextmenu', e => e.preventDefault());
        L(cv, 'wheel', e => this.wheel(e), { passive: false });
        for (const n of ['gesturestart', 'gesturechange', 'gestureend'])
            L(cv, n, e => this.gesture(e), { passive: false });
        L(window, 'keydown', e => this.kd(e));
        L(window, 'keyup', e => this.keys.delete(e.code));
        L(window, 'blur', () => { this.keys.clear(); this.reset(); });
    }
    dispose() { for (const f of this.off)
        f(); clearTimeout(this.hold); }
    get k() { return this.c.dpr; }
    ray(x, y) { return this.c.rig.at(x * this.k, y * this.k); }
    reset() {
        clearTimeout(this.hold);
        this.p.clear();
        this.drag = '';
        this.hk.rect(null);
        this.hk.held(null);
        this.c.rig.release();
    }
    pos(e) { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    /* ───────────── Pointers ───────────── */
    down(e) {
        if (!this.on)
            return;
        e.preventDefault();
        // The game sits in a frame of another page: take the keyboard with the first touch.
        this.cv.focus({ preventScroll: true });
        this.hk.touch();
        const [x, y] = this.pos(e), touch = e.pointerType !== 'mouse';
        this.mouse = !touch;
        try {
            this.cv.setPointerCapture(e.pointerId);
        }
        catch { /* synthetic pointers */ }
        const q = { id: e.pointerId, x, y, x0: x, y0: y, t: e.timeStamp, moved: false, touch, button: e.button };
        this.p.set(q.id, q);
        this.last = e.timeStamp;
        const { c } = this, m = c.mode;
        if (touch && this.p.size === 2) {
            // The second finger always means the camera.
            clearTimeout(this.hold);
            this.hk.held(null);
            this.hk.rect(null);
            if (this.drag === 'zed' && m.k === 'stavba') {
                m.set = false;
                m.line = false;
            }
            this.drag = 'dva';
            const [a, b] = [...this.p.values()];
            this.pinch = Math.hypot(a.x - b.x, a.y - b.y);
            this.mx = (a.x + b.x) / 2;
            this.my = (a.y + b.y) / 2;
            c.rig.still();
            return;
        }
        if (this.p.size > 1)
            return;
        this.drag = '';
        if (!touch) {
            if (e.button === 0) {
                if (m.k === 'stavba' && m.def.wall) {
                    const g = this.ray(x, y);
                    m.line = false;
                    c.moveBuild(g.x, g.y);
                    m.set = true;
                    m.line = true;
                    this.drag = 'zed';
                }
                else if (m.k === 'paprsek') {
                    this.drag = 'paprsek';
                    const g = this.ray(x, y);
                    c.steer(g.x, g.y);
                }
            }
            return;
        }
        c.rig.still();
        const g = this.ray(x, y);
        if (m.k === 'stavba') {
            if (m.def.wall) {
                m.line = false;
                c.moveBuild(g.x, g.y);
                m.set = true;
                m.line = true;
                this.drag = 'zed';
                return;
            }
            if (m.set && this.near(m.x + m.def.w / 2, m.y + m.def.h / 2, x, y, m.def.w / 2))
                this.drag = 'duch';
            return;
        }
        if (m.k === 'sila' || m.k === 'zbran') {
            if (m.set && this.near(m.x, m.y, x, y, Math.min(4, c.aimR())))
                this.drag = 'cil';
            return;
        }
        if (m.k === 'paprsek') {
            this.drag = 'paprsek';
            c.steer(g.x, g.y);
            return;
        }
        if (m.k === 'ramecek' || S.drag === 'vyber')
            return;
        this.hold = window.setTimeout(() => {
            const o = this.p.get(q.id);
            if (!o || o.moved || this.p.size !== 1 || this.drag)
                return;
            this.drag = 'box';
            this.hk.held({ x: o.x, y: o.y });
        }, HOLD);
    }
    /** Is the finger close to a ground position? */
    near(gx, gy, x, y, r) {
        const { c } = this, p = c.cam.project(gx, Math.max(0, c.w.nav.height(gx, gy)), gy);
        return Math.hypot(p[0] / this.k - x, p[1] / this.k - y) < Math.max(34, (r * c.cam.scale) / this.k + 14);
    }
    move(e) {
        const [x, y] = this.pos(e), q = this.p.get(e.pointerId), { c } = this, m = c.mode;
        if (e.pointerType === 'mouse') {
            this.x = x;
            this.y = y;
            this.mouse = true;
            if (!q && this.on) {
                if (m.k === 'stavba') {
                    const g = this.ray(x, y);
                    c.moveBuild(g.x, g.y);
                    m.set = true;
                }
                else if (m.k === 'sila' || m.k === 'zbran') {
                    const g = this.ray(x, y);
                    c.moveAim(g.x, g.y);
                    m.set = true;
                }
                else if (m.k === 'paprsek') {
                    const g = this.ray(x, y);
                    c.steer(g.x, g.y);
                }
            }
        }
        if (!q || !this.on)
            return;
        const dt = Math.max(0.004, (e.timeStamp - this.last) / 1000), dx = x - q.x, dy = y - q.y;
        q.x = x;
        q.y = y;
        if (this.drag === 'dva') {
            if (this.p.size < 2)
                return;
            const [a, b] = [...this.p.values()], d = Math.hypot(a.x - b.x, a.y - b.y), nx = (a.x + b.x) / 2, ny = (a.y + b.y) / 2;
            this.last = e.timeStamp;
            c.rig.drag((nx - this.mx) * this.k, (ny - this.my) * this.k, dt);
            if (d > 8 && this.pinch > 8)
                c.rig.zoom(this.pinch / d, nx * this.k, ny * this.k, true);
            this.pinch = d;
            this.mx = nx;
            this.my = ny;
            return;
        }
        if (!q.moved && Math.hypot(x - q.x0, y - q.y0) > (q.touch ? SLOP : 5)) {
            q.moved = true;
            clearTimeout(this.hold);
            if (!this.drag) {
                if (q.touch) {
                    this.drag = m.k === 'ramecek' || (S.drag === 'vyber' && m.k === 'nic') ? 'box' : 'mapa';
                    // The dead zone must not make the map jump.
                    if (this.drag === 'mapa') {
                        this.last = e.timeStamp;
                        return;
                    }
                }
                else
                    this.drag = q.button === 0 ? (m.k === 'nic' || m.k === 'ramecek' ? 'box' : '') : 'mapa';
            }
        }
        if (!q.moved && this.drag !== 'zed' && this.drag !== 'paprsek')
            return;
        this.last = e.timeStamp;
        switch (this.drag) {
            case 'mapa':
                c.rig.drag(dx * this.k, dy * this.k, dt);
                break;
            case 'box':
                this.hk.held(null);
                this.hk.rect({ x: Math.min(x, q.x0), y: Math.min(y, q.y0), w: Math.abs(x - q.x0), h: Math.abs(y - q.y0) });
                break;
            case 'duch':
            case 'zed': {
                const g = this.ray(x, y);
                c.moveBuild(g.x, g.y);
                break;
            }
            case 'cil': {
                const g = this.ray(x, y);
                c.moveAim(g.x, g.y);
                break;
            }
            case 'paprsek': {
                const g = this.ray(x, y);
                c.steer(g.x, g.y);
                break;
            }
        }
    }
    up(e) {
        const q = this.p.get(e.pointerId);
        if (!q)
            return;
        this.p.delete(e.pointerId);
        clearTimeout(this.hold);
        this.hk.held(null);
        const { c } = this, d = this.drag;
        if (d === 'dva') {
            if (this.p.size === 0) {
                this.drag = '';
                c.rig.release();
            }
            else {
                const o = [...this.p.values()][0];
                o.moved = true;
                this.drag = 'mapa';
                this.last = e.timeStamp;
            }
            return;
        }
        if (this.p.size)
            return;
        this.drag = '';
        const [x, y] = this.pos(e);
        if (d === 'mapa') {
            if (e.timeStamp - this.last > 60)
                c.rig.still();
            c.rig.release();
            if (q.moved)
                return;
        }
        if (d === 'box') {
            this.hk.rect(null);
            if (q.moved) {
                const n = c.box(q.x0 * this.k, q.y0 * this.k, x * this.k, y * this.k, e.shiftKey);
                if (c.mode.k === 'ramecek' && n)
                    c.mode = { k: 'nic' };
            }
            return;
        }
        if (d === 'zed') {
            const w = c.mode;
            if (w.k === 'stavba') {
                const more = q.touch || e.shiftKey || q.moved;
                c.confirmBuild(more);
                if (!q.touch && !more)
                    c.mode = { k: 'nic' };
            }
            return;
        }
        if (d === 'paprsek')
            return;
        if (d === 'duch' && q.moved)
            return;
        if (d === 'cil' && q.moved)
            return;
        c.rig.release();
        if (q.moved)
            return;
        if (q.touch)
            this.tap(x, y, e.timeStamp);
        else if (q.button === 0)
            this.click(x, y, e);
        else if (q.button === 2)
            this.right(x, y, e);
    }
    lose(e) { this.p.delete(e.pointerId); if (!this.p.size)
        this.reset(); }
    tap(x, y, t) {
        const { c } = this, X = x * this.k, Y = y * this.k, R = 15 * this.k, m = c.mode, g = this.ray(x, y);
        const twice = t - this.tapT < 330 && Math.hypot(x - this.tapX, y - this.tapY) < 34;
        this.tapT = twice ? 0 : t;
        this.tapX = x;
        this.tapY = y;
        switch (m.k) {
            case 'stavba':
                if (m.set && this.near(m.x + m.def.w / 2, m.y + m.def.h / 2, x, y, m.def.w / 2))
                    c.confirmBuild(false);
                else {
                    c.moveBuild(g.x, g.y);
                    m.set = true;
                    c.beep('klik');
                }
                return;
            case 'sila':
            case 'zbran':
                if (m.set && Math.hypot(m.x - g.x, m.y - g.y) < Math.max(1.6, c.aimR() * 0.5))
                    c.fire();
                else {
                    c.moveAim(g.x, g.y);
                    m.set = true;
                    c.beep('klik');
                }
                return;
            case 'rozkaz':
                c.finishOrder(X, Y, false, R);
                return;
            case 'signal':
                c.signal(g.x, g.y);
                c.mode = { k: 'nic' };
                return;
            case 'ramecek':
                c.mode = { k: 'nic' };
                break;
            case 'paprsek': return;
        }
        const e = c.pick(X, Y, R);
        if (twice && e && c.mine(e) && this.tapId === e.id) {
            c.sameType(e);
            return;
        }
        if (twice && !e && c.units().length) {
            c.smart(X, Y, false, c.tapMode() === 'postup' ? 'presun' : 'postup', R);
            return;
        }
        this.tapId = e?.id ?? 0;
        const us = c.units();
        if (e && c.mine(e)) {
            const bl = us.some(q => q.def.bp > 0);
            if (bl && !c.sel.has(e.id) && (e.build < 1 || e.hp < e.hpm - 1)) {
                c.smart(X, Y, false, 'presun', R);
                return;
            }
            c.choose([e]);
            return;
        }
        if (us.length) {
            c.smart(X, Y, false, c.tapMode(), R);
            return;
        }
        if (e) {
            c.choose([e]);
            return;
        }
        if (c.sel.size) {
            c.clear();
            c.beep('klik');
        }
    }
    click(x, y, ev) {
        const { c } = this, X = x * this.k, Y = y * this.k, R = 5 * this.k, m = c.mode, q = ev.shiftKey;
        const twice = ev.timeStamp - this.tapT < 330 && Math.hypot(x - this.tapX, y - this.tapY) < 8;
        this.tapT = twice ? 0 : ev.timeStamp;
        this.tapX = x;
        this.tapY = y;
        switch (m.k) {
            case 'stavba': {
                const g = this.ray(x, y);
                c.moveBuild(g.x, g.y);
                m.set = true;
                c.confirmBuild(q);
                return;
            }
            case 'sila':
            case 'zbran': {
                const g = this.ray(x, y);
                c.moveAim(g.x, g.y);
                c.fire();
                return;
            }
            case 'rozkaz':
                c.finishOrder(X, Y, q, R);
                return;
            case 'signal': {
                const g = this.ray(x, y);
                c.signal(g.x, g.y);
                c.mode = { k: 'nic' };
                return;
            }
            case 'paprsek': return;
            case 'ramecek':
                c.mode = { k: 'nic' };
                break;
        }
        const e = c.pick(X, Y, R);
        if (!e) {
            if (!q && c.sel.size)
                c.clear();
            return;
        }
        if (twice && c.mine(e)) {
            c.sameType(e);
            return;
        }
        if (q && c.mine(e)) {
            if (c.sel.has(e.id))
                c.sel.delete(e.id);
            else
                c.choose([e], true);
            return;
        }
        c.choose([e]);
    }
    right(x, y, ev) {
        const { c } = this;
        if (c.cancel())
            return;
        c.smart(x * this.k, y * this.k, ev.shiftKey, ev.ctrlKey || ev.altKey ? 'postup' : c.units().some(e => e.def.weapons.length) ? S.right : 'presun', 5 * this.k);
    }
    /* ───────────── Trackpad and wheel ───────────── */
    wheel(e) {
        if (!this.on)
            return;
        e.preventDefault();
        const { c } = this, [x, y] = [e.offsetX, e.offsetY], u = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1;
        const dx = e.deltaX * u, dy = e.deltaY * u;
        // A classic wheel moves in big even steps and never sideways.
        const click = e.deltaMode !== 0 || (dx === 0 && Math.abs(dy) >= 80 && Number.isInteger(dy));
        const zoom = e.ctrlKey || e.metaKey || S.wheel === 'zoom' || (S.wheel === 'auto' && click);
        if (zoom)
            c.rig.zoom(Math.exp(Math.max(-60, Math.min(60, dy)) * (e.ctrlKey && !click ? 0.011 : 0.0042)), x * this.k, y * this.k);
        else {
            const k = this.k / c.cam.scale;
            c.rig.push(dx * k, (dy * k) / Math.sin(c.cam.pitch));
        }
    }
    /** Safari reports trackpad pinches this way. */
    gesture(e) {
        e.preventDefault();
        if (this.p.size)
            return;
        if (e.type === 'gesturestart')
            this.gz = 1;
        else if (e.scale > 0) {
            const r = this.cv.getBoundingClientRect();
            this.c.rig.zoom(this.gz / e.scale, (e.clientX - r.left) * this.k, (e.clientY - r.top) * this.k);
            this.gz = e.scale;
        }
    }
    /* ───────────── Keyboard ───────────── */
    kd(e) {
        if (!this.on)
            return;
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.isContentEditable))
            return;
        const { c } = this, cmd = e.metaKey || e.ctrlKey, k = e.code;
        if (k.startsWith('Arrow')) {
            this.keys.add(k);
            e.preventDefault();
            return;
        }
        if (e.repeat)
            return;
        const dg = /^(Digit|Numpad)([1-9])$/.exec(k);
        if (dg) {
            const n = Number(dg[2]);
            e.preventDefault();
            if (cmd || e.shiftKey || e.altKey) {
                c.setGroup(n);
                return;
            }
            const twice = this.groupN === n && e.timeStamp - this.groupT < 380;
            this.groupN = n;
            this.groupT = e.timeStamp;
            c.callGroup(n, twice);
            return;
        }
        if (cmd) {
            if (k === 'KeyA') {
                e.preventDefault();
                c.army();
            }
            return;
        }
        if (k === 'Escape') {
            if (!c.cancel()) {
                if (c.sel.size)
                    c.clear();
                else if (!this.hk.back())
                    this.hk.esc();
            }
            e.preventDefault();
            return;
        }
        if (this.hk.key(e)) {
            e.preventDefault();
            return;
        }
        const arms = { KeyA: 'postup', KeyM: 'presun', KeyP: 'hlidka', KeyG: 'doprovod' };
        if (arms[k]) {
            if (c.units().length)
                c.arm(arms[k]);
            e.preventDefault();
            return;
        }
        switch (k) {
            case 'KeyS':
                c.stop();
                break;
            case 'KeyH':
                c.hold();
                break;
            case 'KeyF':
                c.nextIdle();
                break;
            case 'Space':
                e.preventDefault();
                this.hk.alertJump();
                break;
            case 'Home': {
                const q = c.w.ents.find(o => c.mine(o) && o.def === KEY.velitelstvi);
                if (q)
                    c.rig.jump(q.x, q.y);
                break;
            }
            case 'Equal':
            case 'NumpadAdd':
                c.rig.zoom(0.8, (this.cv.width / 2), this.cv.height / 2);
                break;
            case 'Minus':
            case 'NumpadSubtract':
                c.rig.zoom(1.25, this.cv.width / 2, this.cv.height / 2);
                break;
        }
    }
    /** Continuous input: arrow keys, screen edge, hover. */
    tick(dt) {
        const { c } = this, v = c.cam.dist * 1.15 * dt;
        let mx = 0, mz = 0;
        if (this.keys.has('ArrowLeft'))
            mx--;
        if (this.keys.has('ArrowRight'))
            mx++;
        if (this.keys.has('ArrowUp'))
            mz--;
        if (this.keys.has('ArrowDown'))
            mz++;
        if (S.edge && this.mouse && !this.drag && this.x >= 0 && this.on) {
            const w = this.cv.clientWidth, h = this.cv.clientHeight, m = 10;
            if (this.x < m)
                mx--;
            else if (this.x > w - m)
                mx++;
            if (this.y < m)
                mz--;
            else if (this.y > h - m)
                mz++;
        }
        if (mx || mz)
            c.rig.push(mx * v, mz * v);
        if (this.mouse && this.x >= 0 && !this.p.size && this.on) {
            const e = c.pick(this.x * this.k, this.y * this.k, 3 * this.k);
            this.hover = e?.id ?? 0;
        }
        else
            this.hover = 0;
    }
}
