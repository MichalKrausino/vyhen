// Unit motion: turning, acceleration, crowd pushing, flight.
import { atan2, clamp, cos, sin, turnTo, wrap } from '../core/math.js';
import { TPS } from './defs.js';
import { LIQ_Y } from './map.js';
let PX = new Float64Array(4096), PY = new Float64Array(4096), IX = new Int32Array(1 << 16);
export function moveAll(w) {
    const { nav, ents } = w, n = ents.length;
    if (PX.length < n) {
        PX = new Float64Array(n * 2);
        PY = new Float64Array(n * 2);
    }
    if (IX.length < w.nextId + 8)
        IX = new Int32Array(w.nextId * 2);
    for (let i = 0; i < n; i++) {
        const e = ents[i];
        IX[e.id] = i;
        PX[i] = PY[i] = 0;
        if (e.def.b || e.dead)
            continue;
        if (e.exit > 0)
            leave(w, e);
        else if (e.def.plane)
            plane(w, e);
        else
            drive(w, e);
    }
    /* Crowd: overlapping machines push each other apart. */
    const { gs, gi, gw, gh } = w;
    for (let i = 0; i < n; i++) {
        const e = ents[i], d = e.def;
        if (d.b || e.exit > 0 || e.dead || d.plane)
            continue;
        const air = d.nav === 4 /* Nav.Air */, big = e.size === 2, R = d.r + (big ? 2.5 : 1.1);
        const x0 = clamp(Math.floor((e.x - R) / 2), 0, gw - 1), x1 = clamp(Math.floor((e.x + R) / 2), 0, gw - 1);
        const y0 = clamp(Math.floor((e.y - R) / 2), 0, gh - 1), y1 = clamp(Math.floor((e.y + R) / 2), 0, gh - 1);
        const mass = d.r * d.r * (e.mv ? 1 : 1.5) * (e.hold ? 5 : 1);
        for (let b = y0; b <= y1; b++) {
            const s = gs[b * gw + x0 + 1], q = b * gw + x1 + 2 < gs.length ? gs[b * gw + x1 + 2] : gi.length;
            for (let k = s; k < q; k++) {
                const o = gi[k];
                if (o === e || o.def.b || o.exit > 0 || o.dead || o.def.plane || (o.def.nav === 4 /* Nav.Air */) !== air)
                    continue;
                if (o.size === 2 && !big)
                    continue;
                const rr = d.r + o.def.r + 0.05;
                let dx = e.x - o.x, dy = e.y - o.y;
                const d2 = dx * dx + dy * dy;
                if (d2 >= rr * rr)
                    continue;
                let l = Math.sqrt(d2);
                if (l < 0.001) {
                    const a = (e.id * 2.399) % 6.283;
                    dx = cos(a);
                    dy = sin(a);
                    l = 1;
                }
                const ov = rr - (d2 < 1e-6 ? 0 : l);
                dx /= l;
                dy /= l;
                if (big && o.size !== 2) {
                    // Giants do not step aside. Enemies below them get crushed.
                    const j = IX[o.id];
                    PX[j] -= dx * ov;
                    PY[j] -= dy * ov;
                    if (o.team !== e.team && !air && ov > 0.25 && e.spd > 0.1) {
                        w.hurt(o, 260 / TPS, 8 /* Dmg.Crush */, e, e.owner);
                        if ((w.tick + o.id) % 8 === 0)
                            w.emit(25 /* EK.Crush */, o.x, o.y, o.z, 0, 0, o.id, o.owner);
                    }
                    continue;
                }
                const om = o.def.r * o.def.r * (o.mv ? 1 : 1.5) * (o.hold ? 5 : 1), sh = (om / (om + mass)) * (e.mv || o.mv ? 0.62 : 0.3);
                PX[i] += dx * ov * sh;
                PY[i] += dy * ov * sh;
                // An idle machine steps sideways to open a lane for a moving friend.
                if (!e.mv && o.mv && o.team === e.team && !e.hold) {
                    const side = o.vx * dy - o.vy * dx > 0 ? 1 : -1, sp = Math.sqrt(o.vx * o.vx + o.vy * o.vy) || 1;
                    PX[i] += (-o.vy / sp) * side * ov * 0.45;
                    PY[i] += (o.vx / sp) * side * ov * 0.45;
                }
            }
        }
    }
    for (let i = 0; i < n; i++) {
        const e = ents[i], d = e.def;
        if (d.b || e.exit > 0 || e.dead || d.plane)
            continue;
        let ax = PX[i], ay = PY[i];
        const l = Math.sqrt(ax * ax + ay * ay);
        if (l > 0.0005) {
            if (l > 0.24) {
                ax *= 0.24 / l;
                ay *= 0.24 / l;
            }
            if (d.nav === 4 /* Nav.Air */) {
                e.x += ax;
                e.y += ay;
            }
            else
                step(w, e, ax, ay);
        }
        e.x = clamp(e.x, 1.3, w.map.w - 1.3);
        e.y = clamp(e.y, 1.3, w.map.h - 1.3);
        if (d.nav === 4 /* Nav.Air */) {
            const g = Math.max(0, nav.height(e.x, e.y)) + d.alt;
            e.z += clamp(g - e.z, -0.06, 0.09);
        }
        else if (d.nav === 1 /* Nav.Hover */ || d.nav === 2 /* Nav.Naval */)
            e.z = Math.max(nav.height(e.x, e.y), LIQ_Y);
        else
            e.z = nav.height(e.x, e.y);
        if ((w.tick + e.id) % 10 === 0) {
            const mx = e.x - e.lx, my = e.y - e.ly, want = d.speed * 0.5 * 0.22;
            if (e.mv && mx * mx + my * my < want * want)
                e.stuck += 10;
            else
                e.stuck = Math.max(0, e.stuck - 20);
            e.lx = e.x;
            e.ly = e.y;
        }
    }
}
/** Move with sliding along obstacles. */
function step(w, e, dx, dy) {
    const { nav } = w, c = e.def.nav, t = e.team;
    if (nav.free(e.x + dx, e.y + dy, c, t)) {
        e.x += dx;
        e.y += dy;
        return true;
    }
    if (Math.abs(dx) > 1e-5 && nav.free(e.x + dx, e.y, c, t)) {
        e.x += dx;
        return true;
    }
    if (Math.abs(dy) > 1e-5 && nav.free(e.x, e.y + dy, c, t)) {
        e.y += dy;
        return true;
    }
    return false;
}
function drive(w, e) {
    const d = e.def, { nav } = w, p = w.players[e.owner], air = d.nav === 4 /* Nav.Air */;
    let max = d.speed * (air ? p.m.spdA : p.m.spd);
    if (e.cap > 0 && e.cap < max)
        max = e.cap;
    let dx = 0, dy = 0, want = 0;
    if (e.mv && e.emp <= 0) {
        dx = e.mx - e.x;
        dy = e.my - e.y;
        const l = Math.sqrt(dx * dx + dy * dy);
        if (l > 0.03) {
            dx /= l;
            dy /= l;
            want = max;
            const brake = max * 0.35;
            if (e.mv === 2 && l < brake)
                want = max * Math.max(0.22, l / brake);
        }
    }
    // Shoved into a wall or built over: walk straight out.
    if (!air && !nav.free(e.x, e.y, d.nav, e.team)) {
        const q = nav.nearest(e.x, e.y, d.nav, e.team, 8);
        if (q) {
            const a = atan2(q.y - e.y, q.x - e.x), v = Math.max(1.6, max) / TPS;
            e.x += cos(a) * v;
            e.y += sin(a) * v;
            e.dir = turnTo(e.dir, a, d.turn / TPS);
            e.spd = max;
            e.vx = cos(a) * max;
            e.vy = sin(a) * max;
            return;
        }
    }
    const omni = air || d.nav === 3 /* Nav.Legs */ || d.nav === 1 /* Nav.Hover */;
    if (omni) {
        const k = d.nav === 3 /* Nav.Legs */ ? 0.22 : d.giant ? 0.06 : 0.11;
        e.vx += (dx * want - e.vx) * k;
        e.vy += (dy * want - e.vy) * k;
        if (Math.abs(e.vx) + Math.abs(e.vy) < 0.02)
            e.vx = e.vy = 0;
        e.spd = Math.sqrt(e.vx * e.vx + e.vy * e.vy);
        const a = e.face < 8 ? e.face : want > 0 ? atan2(dy, dx) : e.dir;
        e.dir = turnTo(e.dir, a, d.turn / TPS);
    }
    else {
        if (want > 0) {
            const a = atan2(dy, dx), f = wrap(a - e.dir), c = cos(f);
            e.dir = turnTo(e.dir, a, d.turn / TPS);
            want *= c > 0.35 ? c : c > -0.2 && d.nav !== 2 /* Nav.Naval */ ? 0.12 : d.nav === 2 /* Nav.Naval */ ? 0.3 : 0;
        }
        else if (e.face < 8)
            e.dir = turnTo(e.dir, e.face, (d.turn * 0.6) / TPS);
        const acc = (max * 2.2) / TPS;
        e.spd += clamp(want - e.spd, -acc * 1.8, acc);
        if (e.spd < 0.01)
            e.spd = 0;
        e.vx = cos(e.dir) * e.spd;
        e.vy = sin(e.dir) * e.spd;
    }
    if (e.spd > 0) {
        if (air) {
            e.x += e.vx / TPS;
            e.y += e.vy / TPS;
        }
        else {
            // Climbing costs speed.
            const g = nav.height(e.x + e.vx * 0.3, e.y + e.vy * 0.3) - e.z, s = d.nav === 3 /* Nav.Legs */ ? 1 : g > 0.02 ? Math.max(0.6, 1 - g * 0.9) : 1;
            if (!step(w, e, (e.vx * s) / TPS, (e.vy * s) / TPS)) {
                e.spd *= 0.6;
                e.stuck++;
            }
        }
    }
}
function leave(w, e) {
    const v = e.pt / TPS;
    e.exit--;
    e.vx = cos(e.dir) * e.pt;
    e.vy = sin(e.dir) * e.pt;
    e.spd = e.pt;
    if (e.def.nav === 4 /* Nav.Air */) {
        const g = Math.max(0, w.nav.height(e.x, e.y)) + e.def.alt;
        e.z += (g - e.z) * 0.09;
        if (e.exit < 14 || e.def.plane) {
            e.x += (cos(e.dir) * v * (24 - e.exit)) / 24;
            e.y += (sin(e.dir) * v * (24 - e.exit)) / 24;
        }
    }
    else {
        e.x += cos(e.dir) * v;
        e.y += sin(e.dir) * v;
        e.z = Math.max(w.nav.height(e.x, e.y), e.def.nav === 2 /* Nav.Naval */ || e.def.nav === 1 /* Nav.Hover */ ? LIQ_Y : -9);
    }
    e.x = clamp(e.x, 1.3, w.map.w - 1.3);
    e.y = clamp(e.y, 1.3, w.map.h - 1.3);
    if (e.exit === 0) {
        e.hx = e.lx = e.x;
        e.hy = e.ly = e.y;
    }
}
function plane(w, e) {
    const d = e.def, p = w.players[e.owner];
    let tx, ty, sp = d.speed * p.m.spdA;
    if (e.mv && e.emp <= 0) {
        tx = e.mx;
        ty = e.my;
    }
    else {
        // Circle over the post.
        let rx = e.x - e.hx, ry = e.y - e.hy;
        const l = Math.sqrt(rx * rx + ry * ry) || 1;
        rx /= l;
        ry /= l;
        const c = 0.7, s = 0.714, R = 3.4 + d.r * 2.4;
        tx = e.hx + (rx * c - ry * s) * R;
        ty = e.hy + (rx * s + ry * c) * R;
        sp *= 0.72;
    }
    e.dir = turnTo(e.dir, atan2(ty - e.y, tx - e.x), d.turn / TPS);
    e.spd += (sp - e.spd) * 0.07;
    e.vx = cos(e.dir) * e.spd;
    e.vy = sin(e.dir) * e.spd;
    e.x = clamp(e.x + e.vx / TPS, 1.3, w.map.w - 1.3);
    e.y = clamp(e.y + e.vy / TPS, 1.3, w.map.h - 1.3);
    // Keep a little distance from wingmen.
    const { gs, gi, gw, gh } = w, cx = clamp(Math.floor(e.x / 2), 0, gw - 1), cy = clamp(Math.floor(e.y / 2), 0, gh - 1), c0 = cy * gw + cx;
    const q = c0 + 2 < gs.length ? gs[c0 + 2] : gi.length;
    for (let k = gs[c0 + 1]; k < q; k++) {
        const o = gi[k];
        if (o === e || !o.def.plane || o.dead)
            continue;
        const dx = e.x - o.x, dy = e.y - o.y, l = Math.sqrt(dx * dx + dy * dy), rr = d.r + o.def.r;
        if (l < rr && l > 0.001) {
            e.x += (dx / l) * 0.05;
            e.y += (dy / l) * 0.05;
        }
    }
    const g = Math.max(0, w.nav.height(e.x, e.y)) + d.alt + ((e.id % 5) - 2) * 0.12;
    e.z += clamp(g - e.z, -0.08, 0.1);
}
