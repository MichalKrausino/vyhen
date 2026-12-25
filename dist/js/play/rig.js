export class Rig {
    cam;
    w;
    /** Target values, the camera glides towards them. */
    x;
    z;
    d;
    vx = 0;
    vz = 0;
    hold = false;
    /** Glide speed, lower while jumping across the map. */
    soft = 0;
    constructor(cam, w) {
        this.cam = cam;
        this.w = w;
        this.x = cam.x;
        this.z = cam.z;
        this.d = cam.dist;
    }
    height = (x, z) => Math.max(0, this.w.nav.height(x, z));
    /** Ground under a screen pixel. */
    at(px, py) { return this.cam.ground(px, py, this.height); }
    jump(x, z, d = 0, now = false) {
        this.vx = this.vz = 0;
        this.x = x;
        this.z = z;
        if (d)
            this.d = d;
        this.soft = 0.35;
        this.clamp();
        if (now) {
            this.cam.x = this.x;
            this.cam.z = this.z;
            this.cam.dist = this.d;
            this.cam.y = this.height(this.x, this.z);
        }
    }
    /** Move by screen pixels: the ground follows the finger. */
    drag(dx, dy, dt) {
        const c = this.cam, k = 1 / c.scale, s = Math.sin(c.pitch), mx = -dx * k, mz = -dy * k / s;
        this.x = c.x += mx;
        this.z = c.z += mz;
        this.clamp();
        c.x = this.x;
        c.z = this.z;
        this.soft = 0;
        if (dt > 0) {
            const a = Math.min(1, dt * 22);
            this.vx += (mx / dt - this.vx) * a;
            this.vz += (mz / dt - this.vz) * a;
        }
        this.hold = true;
    }
    release() {
        this.hold = false;
        const v = Math.hypot(this.vx, this.vz), most = this.cam.dist * 3.2;
        if (v > most) {
            this.vx *= most / v;
            this.vz *= most / v;
        }
    }
    still() { this.vx = this.vz = 0; this.hold = true; }
    /** Push by map cells (keyboard, trackpad, screen edge). */
    push(mx, mz) { this.x += mx; this.z += mz; this.soft = 0; this.vx = this.vz = 0; this.clamp(); }
    /** Zoom by a factor around a screen pixel. */
    zoom(f, px, py, now = false) {
        const c = this.cam, d0 = this.d;
        this.d = Math.min(c.maxD, Math.max(c.minD, this.d * f));
        if (this.d === d0)
            return;
        // Work out where the pixel would land and shift the target so that it stays put.
        const a = this.at(px, py), ox = c.x, oz = c.z, od = c.dist, oy = c.y, tm = 0;
        const gx = a.x + (this.x - ox), gz = a.y + (this.z - oz);
        c.x = this.x;
        c.z = this.z;
        c.dist = this.d;
        c.update(tm);
        const b = this.at(px, py);
        this.x += gx - b.x;
        this.z += gz - b.y;
        this.clamp();
        if (now) {
            c.x = this.x;
            c.z = this.z;
            c.update(tm);
        }
        else {
            c.x = ox;
            c.z = oz;
            c.dist = od;
            c.y = oy;
            c.update(tm);
        }
        this.soft = 0;
    }
    clamp() {
        const m = this.w.map, k = Math.min(0.42, (this.d - 11) / 260), a = m.w * k * 0.6 + 2;
        this.x = Math.min(m.w - a, Math.max(a, this.x));
        this.z = Math.min(m.h - a, Math.max(a, this.z));
    }
    update(dt) {
        const c = this.cam;
        if (!this.hold && (Math.abs(this.vx) > 0.02 || Math.abs(this.vz) > 0.02)) {
            this.x += this.vx * dt;
            this.z += this.vz * dt;
            const f = Math.exp(-dt * 4.6);
            this.vx *= f;
            this.vz *= f;
            this.clamp();
            c.x = this.x;
            c.z = this.z;
        }
        const q = 1 - Math.exp(-dt * (this.soft > 0 ? 9 : 16));
        this.soft = Math.max(0, this.soft - dt);
        c.x += (this.x - c.x) * q;
        c.z += (this.z - c.z) * q;
        c.dist += (this.d - c.dist) * (1 - Math.exp(-dt * 15));
        c.y += (this.height(c.x, c.z) - c.y) * (1 - Math.exp(-dt * 6));
    }
}
