// Tilted top-down camera. Zooming out also looks more steeply down, for the strategic view.
import { invert, lookAt, m4, mul, perspective } from './gl.js';
export class Camera {
    /** Ground point in the middle of the view. */
    x = 0;
    z = 0;
    y = 0;
    dist = 30;
    minD = 11;
    maxD = 160;
    fov = 0.6;
    w = 1;
    h = 1;
    /** Screen area hidden by the interface, in pixels: the focus point is centred in the rest. */
    padL = 0;
    padR = 0;
    padT = 0;
    padB = 0;
    shake = 0;
    yaw = 0;
    /** Fixed pitch for cinematic shots, 0 = automatic. */
    pitchFix = 0;
    eye = [0, 0, 0];
    right = [1, 0, 0];
    up = [0, 1, 0];
    vp = m4();
    inv = m4();
    v = m4();
    p = m4();
    get pitch() {
        if (this.pitchFix)
            return this.pitchFix;
        const t = Math.min(1, Math.max(0, (this.dist - 18) / 95));
        return 0.93 + t * 0.42;
    }
    /** Pixels per map cell at the focus point. */
    get scale() {
        return this.h / (2 * this.dist * Math.tan(this.fov / 2));
    }
    update(time) {
        const p = this.pitch, c = Math.cos(p), s = Math.sin(p), k = this.scale;
        // Shift so that the focus sits in the free part of the screen.
        const ox = (this.padR - this.padL) / 2 / k, oz = (this.padB - this.padT) / 2 / (k * s);
        const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
        let tx = this.x + ox * cy - oz * sy, tz = this.z + oz * cy + ox * sy, ty = this.y;
        if (this.shake > 0.001) {
            const a = this.shake * this.dist * 0.012;
            tx += Math.sin(time * 61) * a;
            tz += Math.cos(time * 53) * a;
            ty += Math.sin(time * 47) * a * 0.6;
        }
        this.eye = [tx - sy * c * this.dist, ty + s * this.dist, tz + cy * c * this.dist];
        perspective(this.p, this.fov, this.w / this.h, Math.max(0.5, this.dist * 0.12), this.dist * 3.4 + 60);
        lookAt(this.v, this.eye, [tx, ty, tz], [0, 1, 0]);
        this.right = [this.v[0], this.v[4], this.v[8]];
        this.up = [this.v[1], this.v[5], this.v[9]];
        mul(this.vp, this.p, this.v);
        invert(this.inv, this.vp);
    }
    /** Screen pixel to a ray. */
    ray(px, py) {
        const x = (px / this.w) * 2 - 1, y = 1 - (py / this.h) * 2, m = this.inv, f = (z) => {
            const w = m[3] * x + m[7] * y + m[11] * z + m[15];
            return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w];
        };
        const a = f(-1), b = f(1), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]);
        return { o: a, d: [d[0] / l, d[1] / l, d[2] / l] };
    }
    /** Ground position under a pixel. */
    ground(px, py, h) {
        const { o, d } = this.ray(px, py);
        if (d[1] > -0.02)
            return { x: o[0] + d[0] * 300, y: o[2] + d[2] * 300 };
        let y = 0, x = 0, z = 0;
        for (let i = 0; i < 5; i++) {
            const t = (y - o[1]) / d[1];
            x = o[0] + d[0] * t;
            z = o[2] + d[2] * t;
            y = y * 0.35 + h(x, z) * 0.65;
        }
        return { x, y: z };
    }
    /** World to screen pixels; z is height. Returns [x, y, depth] with depth < 0 behind the camera. */
    project(x, h, y) {
        const m = this.vp, w = m[3] * x + m[7] * h + m[11] * y + m[15];
        return [((m[0] * x + m[4] * h + m[8] * y + m[12]) / w * 0.5 + 0.5) * this.w, (0.5 - ((m[1] * x + m[5] * h + m[9] * y + m[13]) / w) * 0.5) * this.h, w];
    }
    /** Corners of the visible ground at height 0: top-left, top-right, bottom-right, bottom-left. */
    corners() {
        const z = () => 0;
        return [this.ground(0, 0, z), this.ground(this.w, 0, z), this.ground(this.w, this.h, z), this.ground(0, this.h, z)];
    }
}
