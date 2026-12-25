// Pictures of machines and buildings for buttons, rendered from the real 3D models.
import { Camera } from '../render/camera.js';
const N = 112;
export class Portraits {
    r;
    sc;
    done = new Map();
    jobs = [];
    wait = new Map();
    cam = new Camera();
    constructor(r, sc) {
        this.r = r;
        this.sc = sc;
    }
    /** Paint a portrait into a canvas now or as soon as it is ready. */
    draw(cv, d, color) {
        const k = d.key + color, p = this.done.get(k);
        if (cv.dataset.k === k && p)
            return;
        cv.dataset.k = k;
        if (cv.width !== N) {
            cv.width = N;
            cv.height = N;
        }
        if (p) {
            this.copy(cv, p);
            return;
        }
        cv.getContext('2d').clearRect(0, 0, N, N);
        let w = this.wait.get(k);
        if (!w) {
            this.wait.set(k, (w = new Set()));
            this.jobs.push({ d, color, k });
        }
        w.add(cv);
    }
    copy(cv, p) {
        const g = cv.getContext('2d');
        g.clearRect(0, 0, N, N);
        g.drawImage(p, 0, 0);
    }
    /** Render a few pictures; call before the scene is queued for a frame. */
    tick(n = 2) {
        while (n-- > 0 && this.jobs.length) {
            const j = this.jobs.shift(), c = document.createElement('canvas');
            c.width = c.height = N;
            this.shoot(j.d, j.color, c.getContext('2d'));
            this.done.set(j.k, c);
            for (const cv of this.wait.get(j.k) ?? [])
                if (cv.dataset.k === j.k)
                    this.copy(cv, c);
            this.wait.delete(j.k);
        }
    }
    /** After a lost graphics context everything has to be drawn again. */
    forget() { this.done.clear(); this.jobs = []; this.wait.clear(); }
    shoot(d, color, g) {
        const c = this.cam, air = d.alt > 0, long = d.weapons.length ? Math.max(...d.weapons.map(w => Math.abs(w.m[0]) + (w.turn ? w.len : 0))) : 0;
        const wide = d.b ? d.w * 0.62 : Math.max(d.r * 1.12, long * 0.74, d.plane ? d.r * 1.25 : 0), high = d.tall * (d.b ? 0.62 : 0.6), R = Math.sqrt(wide * wide + high * high * 0.6);
        c.w = c.h = N * 2;
        c.fov = 0.42;
        c.pitchFix = d.b ? 0.62 : 0.52;
        c.yaw = d.b ? -0.62 : 0;
        c.x = d.b ? 0 : long > d.r * 1.3 ? long * 0.12 : 0;
        c.z = 0;
        c.y = air ? 0 : d.tall * (d.b ? 0.36 : 0.42);
        c.dist = (R * 1.06) / Math.tan(c.fov / 2);
        c.update(0);
        this.sc.still(d.key, color, 0, 0, 0, d.b ? Math.PI / 2 : 0.72, 0, 0.4);
        this.r.portrait(c, N, g, 0, 0);
    }
}
