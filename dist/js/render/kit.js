// A model is a small tree of rigid parts: hull, turrets, recoiling barrels, rotors, legs.
import { DEFS } from '../sim/defs.js';
import { Mesh } from './mesh.js';
export class Kit {
    d;
    parts = [];
    legs = [];
    constructor(d) {
        this.d = d;
    }
    add(k, parent, x, y, z, w, s, f, alt = -1) {
        const lod = [0, 1, 2].map(l => { const m = new Mesh(l); f(m); return m; });
        const ground = k === 0 /* PK.Body */ && (this.d ? this.d.alt === 0 : true);
        this.parts.push({ k, parent, x, y, z, w, alt, s, g: lod.map(m => m.build(ground)) });
        return this.parts.length - 1;
    }
    body(f) { return this.add(0 /* PK.Body */, -1, 0, 0, 0, -1, 0, f); }
    /** Turret at the pivot of weapon i. */
    turret(i, f, alt = -1) {
        const p = this.d.weapons[i].m;
        return this.add(1 /* PK.Turret */, -1, p[0], p[1], p[2], i, 0, f, alt);
    }
    /** Recoiling barrel attached to the turret of weapon i. */
    gun(i, rec, f, x = 0, y = 0, z = 0) {
        let t = this.parts.findIndex(p => p.k === 1 /* PK.Turret */ && p.w === i);
        if (t < 0)
            t = this.parts.findIndex(p => p.k === 1 /* PK.Turret */);
        return this.add(2 /* PK.Barrel */, t, x, y, z, i, rec, f);
    }
    spin(axis, parent, x, y, z, speed, f) { return this.add(axis, parent, x, y, z, -1, speed, f); }
    pump(x, y, z, amp, f) { return this.add(8 /* PK.Pump */, -1, x, y, z, -1, amp, f); }
    leg(l, up, low) {
        const i = this.legs.push(l) - 1;
        this.add(6 /* PK.Leg1 */, -1, 0, 0, 0, -1, i, up);
        this.add(7 /* PK.Leg2 */, -1, 0, 0, 0, -1, i, low);
    }
    claw(side, x, y, z, f) { return this.add(9 /* PK.Claw */, -1, x, y, z, 0, side, f); }
    done() { return { parts: this.parts, legs: this.legs }; }
}
export const BUILD = {};
export const PROPS = {};
const cache = new Map();
export function model(key) {
    let m = cache.get(key);
    if (!m) {
        const d = DEFS.find(q => q.key === key) ?? null, k = new Kit(d);
        if (d)
            (BUILD[key] ?? BUILD.fallback)(k, d);
        else
            k.body(PROPS[key]);
        m = k.done();
        cache.set(key, m);
    }
    return m;
}
