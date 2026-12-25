// What every mobile unit wants to do this tick.
import { atan2, clamp, cos, dist, sin } from '../core/math.js';
import { DEFS, KEY, TPS } from './defs.js';
import { acquire, rangeOf } from './combat.js';
const REACH = 1.7;
/** Target mask per unit type: what any of its weapons can hit. */
const MASK = DEFS.map(d => d.weapons.reduce((m, w) => m | w.tgt, 0));
/** Eyes of unarmed support units. */
const EYES = {
    proj: 0 /* Proj.Bullet */, dmg: 1, type: 0 /* Dmg.Bullet */, range: 9, min: 0, reload: 1, burst: 1, gap: 0, speed: 1, splash: 0, tgt: 3 /* Tgt.Both */,
    turn: 1, arc: 3.2, m: [0, 0, 0], len: 0, sep: 0, up: 0, spread: 0, chain: 0, burn: 0, volt: false, still: false,
};
const isAir = (e) => e.def.nav === 4 /* Nav.Air */;
export function think(w, e) {
    e.mv = 0;
    e.face = 9;
    e.cap = 0;
    if (e.emp > 0) {
        e.eng = 0;
        return;
    }
    if (e.exit > 0)
        return;
    const o = e.orders[0];
    if (!o) {
        idle(w, e);
        return;
    }
    switch (o.t) {
        case 1 /* OT.Move */: {
            e.eng = 0;
            if (travel(w, e, o.x, o.y, o.gx, o.gy, isAir(e) && e.def.plane ? 2.6 : 0.3, o.a))
                next(e);
            break;
        }
        case 2 /* OT.AMove */:
        case 4 /* OT.Patrol */: {
            if (e.def.weapons.length) {
                const t = foe(w, e, sight(e));
                if (t) {
                    fight(w, e, t);
                    break;
                }
            }
            else if ((w.tick + e.id) % 6 < 6 && support(w, e))
                break;
            e.eng = 0;
            e.cap = o.v;
            if (travel(w, e, o.x, o.y, o.gx, o.gy, isAir(e) && e.def.plane ? 2.6 : 0.4, o.a)) {
                const back = e.orders[0];
                next(e);
                if (o.t === 4 /* OT.Patrol */)
                    e.orders.push(back);
            }
            break;
        }
        case 3 /* OT.Attack */: {
            const t = w.byId[o.id];
            if (!t || t.dead || t.team === e.team) {
                next(e);
                break;
            }
            if (t.seen & (1 << e.team)) {
                o.x = t.x;
                o.y = t.y;
            }
            else if (!t.def.b) {
                // Lost sight: go and look where it was.
                if (travel(w, e, o.x, o.y, o.x, o.y, 2.5, 2))
                    next(e);
                break;
            }
            e.eng = t.id;
            if (!usable(w, e, t)) {
                next(e);
                break;
            }
            fight(w, e, t);
            break;
        }
        case 5 /* OT.Guard */: {
            const t = w.byId[o.id];
            if (!t || t.dead) {
                next(e);
                break;
            }
            e.hx = t.x;
            e.hy = t.y;
            if (e.def.weapons.length && dist(e.x, e.y, t.x, t.y) < 9) {
                const f = foe(w, e, sight(e));
                if (f) {
                    fight(w, e, f);
                    break;
                }
            }
            const g = w.edge(t, e.x, e.y);
            if (g > 2.2)
                travel(w, e, t.x, t.y, Math.floor(t.x / 3) * 3 + 1.5, Math.floor(t.y / 3) * 3 + 1.5, 1.5, 3);
            if (e.def.bp && t.hp < t.hpm - 1 && g < REACH + 1)
                work(w, e, t);
            break;
        }
        case 6 /* OT.Build */:
            construct(w, e, o.k, o.x, o.y);
            break;
        case 7 /* OT.Repair */: {
            const t = w.byId[o.id];
            if (!t || t.dead || (t.build >= 1 && t.hp >= t.hpm - 0.5)) {
                next(e);
                break;
            }
            work(w, e, t);
            break;
        }
        case 8 /* OT.Reclaim */: {
            let best = null, bd = 5.5 * 5.5;
            for (const q of w.wrecks) {
                const a = (q.x - o.x) * (q.x - o.x) + (q.y - o.y) * (q.y - o.y);
                if (a > 26 || q.metal <= 0)
                    continue;
                const d = (q.x - e.x) * (q.x - e.x) + (q.y - e.y) * (q.y - e.y);
                if (!best || d < bd) {
                    best = q;
                    bd = d;
                }
            }
            if (!best) {
                next(e);
                break;
            }
            salvage(w, e, best.id);
            break;
        }
    }
}
function next(e) {
    e.orders.shift();
    e.eng = 0;
    e.stuck = 0;
    e.wt = -99;
    e.hx = e.x;
    e.hy = e.y;
}
const sight = (e) => {
    const r = e.def.weapons[0].range;
    return e.def.plane ? 13 : Math.max(r + 1.5, Math.min(e.def.vision, r + 4));
};
/** Current or newly spotted enemy. */
function foe(w, e, range) {
    let t = e.eng ? w.byId[e.eng] : undefined;
    if (t && (t.dead || t.team === e.team || !(t.seen & (1 << e.team)) || w.edge(t, e.x, e.y) > range + 3.5 || !(MASK[e.def.id] & (isAir(t) && !t.def.b ? 2 : 1))))
        t = undefined;
    if (t && e.stuck > 45) {
        t = undefined;
        e.stuck = 0;
    }
    // Look around regularly: something better may have come closer.
    if ((w.tick + e.id) % (t ? 24 : 8) === 0) {
        const q = acquire(w, e, e.def.weapons[0], range, MASK[e.def.id], t ? t.id : 0);
        if (q)
            t = q;
    }
    e.eng = t ? t.id : 0;
    return t ?? null;
}
/** Unarmed machines stay behind while friends fight. */
function support(w, e) {
    if ((w.tick + e.id) % 8 === 0)
        e.pt = acquire(w, e, EYES, e.def.bp ? 9 : 7.5, 3, 0) ? 1 : 0;
    return e.pt === 1;
}
function usable(w, e, t) {
    const m = isAir(t) && !t.def.b ? 2 : 1;
    for (const d of e.def.weapons)
        if (d.tgt & m)
            return d;
    return null;
}
function fight(w, e, t) {
    const d = usable(w, e, t);
    if (!d) {
        e.eng = 0;
        return;
    }
    const g = w.edge(t, e.x, e.y);
    if (e.def.plane) {
        sortie(w, e, t, d, g);
        return;
    }
    const r = rangeOf(w, e, d, t);
    if (g <= r * 0.95 && g >= d.min) {
        e.face = atan2(t.y - e.y, t.x - e.x);
        e.stuck = 0;
        return;
    }
    if (e.hold)
        return;
    if (g < d.min) {
        const a = atan2(e.y - t.y, e.x - t.x), x = e.x + cos(a) * 3, y = e.y + sin(a) * 3;
        if (isAir(e) || w.nav.free(x, y, e.def.nav, e.team)) {
            e.mx = x;
            e.my = y;
            e.mv = 1;
        }
        return;
    }
    approach(w, e, t);
}
/** Attack runs of fixed-wing aircraft. */
function sortie(w, e, t, d, g) {
    e.mv = 1;
    if (e.phase === 0) {
        const lead = Math.min(1.2, g / Math.max(1, e.spd)) * 0.7;
        e.mx = t.x + t.vx * lead;
        e.my = t.y + t.vy * lead;
        if (g < (d.proj === 7 /* Proj.Bomb */ ? 0.7 : 1.7)) {
            e.phase = 1;
            e.pt = w.tick + (d.proj === 7 /* Proj.Bomb */ ? Math.max(30, Math.min(80, e.wp[0].rel * 0.55 + 26)) : 20);
        }
    }
    else {
        const a = e.dir + (d.proj === 7 /* Proj.Bomb */ ? 0 : e.id % 2 ? 0.7 : -0.7);
        e.mx = clamp(e.x + cos(a) * 7, 3, w.map.w - 3);
        e.my = clamp(e.y + sin(a) * 7, 3, w.map.h - 3);
        if (w.tick >= e.pt)
            e.phase = 0;
    }
}
/** Closest point around a building where a unit of radius r can stand. */
function rim(e, x, y, bw, bh) {
    const m = 0.55 + Math.min(e.def.r, 1) * 0.3;
    let px = clamp(e.x, x - m, x + bw + m), py = clamp(e.y, y - m, y + bh + m);
    if (px > x - m && px < x + bw + m && py > y - m && py < y + bh + m) {
        // Standing inside: leave through the nearest side.
        const l = px - x, r = x + bw - px, t = py - y, b = y + bh - py, k = Math.min(l, r, t, b);
        if (k === l)
            px = x - m;
        else if (k === r)
            px = x + bw + m;
        else if (k === t)
            py = y - m;
        else
            py = y + bh + m;
    }
    return [px, py];
}
/** Walk towards an entity, straight when possible. */
function approach(w, e, t) {
    if (isAir(e)) {
        e.mx = t.x;
        e.my = t.y;
        e.mv = 1;
        return;
    }
    if (t.def.b) {
        toRect(w, e, t.bx, t.by, t.def.w, t.def.h);
        return;
    }
    if (w.tick - e.wt >= 6) {
        const { nav } = w, c = e.def.nav;
        e.wt = w.tick;
        if (dist(e.x, e.y, t.x, t.y) < 20 && nav.clear(e.x, e.y, t.x, t.y, c, e.size, e.team)) {
            e.wx = t.x;
            e.wy = t.y;
        }
        else {
            const f = nav.field(Math.floor(t.x / 3) * 3 + 1, Math.floor(t.y / 3) * 3 + 1, c, e.size, e.team, w.tick);
            if (!f) {
                e.wt = w.tick - 4;
                if (e.wx === 0)
                    return;
            }
            else if (nav.trace(f, e.x, e.y)) {
                e.wx = nav.tx;
                e.wy = nav.ty;
                if (nav.block)
                    e.eng = nav.block;
            }
            else {
                e.eng = 0;
                e.wx = 0;
                return;
            }
        }
    }
    if (e.wx === 0)
        return;
    e.mx = e.wx;
    e.my = e.wy;
    e.mv = 1;
}
function toRect(w, e, x, y, bw, bh) {
    if (isAir(e)) {
        e.mx = x + bw / 2;
        e.my = y + bh / 2;
        e.mv = 1;
        return true;
    }
    if (w.tick - e.wt >= 6) {
        const { nav } = w, c = e.def.nav, [px, py] = rim(e, x, y, bw, bh);
        e.wt = w.tick;
        if (dist(e.x, e.y, px, py) < 20 && nav.free(px, py, c, e.team) && nav.clear(e.x, e.y, px, py, c, e.size > 1 ? 1 : e.size, e.team)) {
            e.wx = px;
            e.wy = py;
        }
        else {
            const f = nav.field(x, y, c, e.size, e.team, w.tick, bw, bh);
            if (!f) {
                e.wt = w.tick - 4;
                if (e.wx === 0)
                    return true;
            }
            else if (nav.trace(f, e.x, e.y)) {
                e.wx = nav.tx;
                e.wy = nav.ty;
                if (nav.block && e.def.weapons.length)
                    e.eng = nav.block;
            }
            else
                return false;
        }
    }
    e.mx = e.wx;
    e.my = e.wy;
    e.mv = 1;
    return true;
}
/** Follow the shared field, then the private slot. True when done (arrived, crowded out or unreachable). */
function travel(w, e, x, y, gx, gy, stop, crowd) {
    const d = dist(e.x, e.y, x, y);
    if (d <= stop)
        return true;
    if (isAir(e)) {
        e.mx = x;
        e.my = y;
        e.mv = 2;
        return false;
    }
    if (e.stuck >= 30 && d < crowd + 2)
        return true;
    if (e.stuck >= 200)
        return true;
    const { nav } = w, c = e.def.nav, near = (e.wx - e.x) * (e.wx - e.x) + (e.wy - e.y) * (e.wy - e.y) < 0.6;
    if (w.tick - e.wt >= 7 || near) {
        e.wt = w.tick - (e.id % 3);
        if (d < 24 && nav.clear(e.x, e.y, x, y, c, e.size, e.team)) {
            e.wx = x;
            e.wy = y;
        }
        else {
            const f = nav.field(gx, gy, c, e.size, e.team, w.tick);
            if (!f) {
                e.wt = w.tick - 6;
                if (e.wx === 0)
                    return false;
            }
            else if (!nav.trace(f, e.x, e.y)) {
                if (w.players[e.owner].kind === 'human')
                    w.note(e.owner, 5 /* Note.NoPath */, e.x, e.y);
                return true;
            }
            else {
                e.wx = nav.tx;
                e.wy = nav.ty;
                if (nav.block) {
                    if (!e.def.weapons.length)
                        return true;
                    e.eng = nav.block;
                }
                // The group point is reached but the slot is behind something.
                if (nav.distAt(f, e.x, e.y) <= 14 && d < crowd + 4)
                    return true;
            }
        }
        if (e.stuck > 60) {
            // Wiggle out of a jam.
            const a = ((e.id * 37 + w.tick) % 628) / 100;
            e.wx = e.x + cos(a) * 2;
            e.wy = e.y + sin(a) * 2;
            e.wt = w.tick + 6;
            e.stuck -= 30;
        }
    }
    if (e.eng && w.byId[e.eng]?.def.b && nav.block === e.eng) {
        const t = w.byId[e.eng], u = usable(w, e, t);
        if (u && w.edge(t, e.x, e.y) <= rangeOf(w, e, u, t) * 0.9)
            return false;
    }
    e.mx = e.wx;
    e.my = e.wy;
    e.mv = e.wx === x && e.wy === y ? 2 : 1;
    return false;
}
function idle(w, e) {
    const d = e.def;
    if (d.bp > 0) {
        autoWork(w, e);
        return;
    }
    if (!d.weapons.length) {
        // A field repairer drives to damaged friends nearby.
        if (d.heal) {
            if ((w.tick + e.id) % 20 === 0) {
                e.auto = 0;
                let bd = 11;
                for (const o of w.around(e.hx, e.hy, 11))
                    if (o.team === e.team && o !== e && !isAir(o) && o.hp < o.hpm * 0.8 && o.build >= 1) {
                        const q = dist(e.x, e.y, o.x, o.y);
                        if (q < bd) {
                            bd = q;
                            e.auto = o.id;
                        }
                    }
            }
            const t = e.auto ? w.byId[e.auto] : undefined;
            if (t && t.hp < t.hpm - 1 && w.edge(t, e.x, e.y) > d.heal.r * 0.6)
                approach(w, e, t);
        }
        return;
    }
    const r = d.weapons[0].range, post = dist(e.x, e.y, e.hx, e.hy);
    let t = e.eng ? w.byId[e.eng] : undefined;
    if (t && (t.dead || t.team === e.team || !(t.seen & (1 << e.team)) || dist(t.x, t.y, e.hx, e.hy) > r + 8 || !(MASK[d.id] & (isAir(t) && !t.def.b ? 2 : 1))))
        t = undefined;
    if (!t && (w.tick + e.id) % 8 === 0) {
        t = acquire(w, e, d.weapons[0], e.hold ? r : d.plane ? 11 : r + 2, MASK[d.id], 0) ?? undefined;
        // Somebody shoots at us from afar: answer.
        if (!t && !e.hold && w.tick - e.hit < 40 && e.hitBy) {
            const a = w.byId[e.hitBy];
            if (a && a.team !== e.team && a.seen & (1 << e.team) && dist(a.x, a.y, e.x, e.y) < 16 && usable(w, e, a))
                t = a;
        }
    }
    if (t) {
        e.eng = t.id;
        if (!e.hold)
            fight(w, e, t);
        else
            e.face = atan2(t.y - e.y, t.x - e.x);
        return;
    }
    e.eng = 0;
    if (!e.hold && !d.plane && post > 2.2) {
        if (e.stuck > 20 || travel(w, e, e.hx, e.hy, e.hx, e.hy, 0.8, 2)) {
            e.hx = e.x;
            e.hy = e.y;
            e.stuck = 0;
        }
    }
}
/* ───────────── Builders ───────────── */
function construct(w, e, k, x, y) {
    const d = DEFS[k], id = w.nav.occ[y * w.nav.w + x], b = id ? w.byId[id] : undefined;
    if (b && b.def.id === k && b.team === e.team && b.bx === x && b.by === y) {
        if (b.build >= 1) {
            next(e);
            return;
        }
        work(w, e, b);
        return;
    }
    const dx = Math.max(x - e.x, e.x - x - d.w, 0), dy = Math.max(y - e.y, e.y - y - d.h, 0), g = Math.sqrt(dx * dx + dy * dy);
    const reach = d.site === 3 /* Site.Water */ ? 6 : d.wall ? 3.2 : REACH;
    if (g > reach) {
        if (d.site === 3 /* Site.Water */) {
            const q = w.nav.nearest(x + d.w / 2, y + d.h / 2, e.def.nav, e.team, 9);
            if (!q || travel(w, e, q.x, q.y, q.x, q.y, 0.6, 2))
                next(e);
        }
        else if (!toRect(w, e, x, y, d.w, d.h) || e.stuck > 220) {
            w.note(e.owner, 5 /* Note.NoPath */, e.x, e.y);
            next(e);
        }
        return;
    }
    const why = w.canPlace(d, x, y, e.owner);
    if (why) {
        if (!d.wall)
            w.note(e.owner, 1 /* Note.NoSpace */, x + d.w / 2, y + d.h / 2);
        next(e);
        return;
    }
    const p = w.players[e.owner];
    if (p.metal < 5)
        return;
    const t = w.place(d, e.owner, x, y, 0.001);
    w.emit(22 /* EK.Place */, t.x, t.y, t.z, k, 0, t.id, e.owner);
}
function work(w, e, t) {
    const g = w.edge(t, e.x, e.y), reach = t.def.site === 3 /* Site.Water */ ? 6 : t.def.wall ? 3.2 : t.def.b ? REACH : 2.4;
    if (g > reach) {
        if (t.def.b && t.def.site !== 3 /* Site.Water */) {
            if (!toRect(w, e, t.bx, t.by, t.def.w, t.def.h)) {
                if (e.orders.length)
                    next(e);
                e.auto = 0;
            }
        }
        else if (t.def.b) {
            const q = w.nav.nearest(t.x, t.y, e.def.nav, e.team, 9);
            if (q)
                travel(w, e, q.x, q.y, q.x, q.y, 0.6, 2);
        }
        else
            approach(w, e, t);
        if (e.stuck > 220) {
            if (e.orders.length)
                next(e);
            e.auto = 0;
            e.stuck = 0;
        }
        return;
    }
    e.face = atan2(t.y - e.y, t.x - e.x);
    e.stuck = 0;
    if (t.build < 1)
        w.jobSite(e, t);
    else
        w.jobRepair(e, t, 38 * e.def.bp);
    if ((w.tick + e.id * 7) % 9 === 0) {
        const a = ((w.tick * 13 + e.id * 29) % 628) / 100, r = t.def.b ? Math.min(t.def.w, t.def.h) * 0.42 : t.def.r * 0.6;
        w.emit(27 /* EK.Weld */, e.x + cos(e.dir) * 0.4, e.y + sin(e.dir) * 0.4, e.z + 0.55, t.build < 1 ? 1 : 0, 0, e.id, e.owner, t.x + cos(a) * r, t.y + sin(a) * r, t.z + (t.def.b ? t.def.tall * Math.max(0.15, t.build) : 0.4));
    }
}
function salvage(w, e, id) {
    const q = w.wrecks.find(r => r.id === id);
    if (!q || q.metal <= 0)
        return false;
    const g = dist(q.x, q.y, e.x, e.y);
    if (g > 1.5 + DEFS[q.def].r) {
        if (isAir(e)) {
            e.mx = q.x;
            e.my = q.y;
            e.mv = 1;
            return true;
        }
        if (travel(w, e, q.x, q.y, q.x, q.y, 1.2, 1.5)) {
            if (dist(q.x, q.y, e.x, e.y) > 3.2 + DEFS[q.def].r)
                return false;
        }
        else
            return true;
    }
    const take = Math.min(q.metal, (48 * e.def.bp) / TPS), p = w.players[e.owner];
    q.metal -= take;
    p.metal += take * p.m.scrap;
    e.face = atan2(q.y - e.y, q.x - e.x);
    e.mv = 0;
    if ((w.tick + e.id * 7) % 9 === 0)
        w.emit(32 /* EK.Salvage */, q.x, q.y, q.z, 0, 0, e.id, e.owner, e.x, e.y, e.z + 0.6);
    return true;
}
/** Is an armed enemy in sight of this place? */
function danger(w, e, x, y, r) {
    const bit = 1 << e.team;
    for (const o of w.around(x, y, r))
        if (o.team !== e.team && o.seen & bit && o.def.weapons.length && o.build >= 1 && !o.dead)
            return true;
    return false;
}
/** Idle builders help, repair and collect scrap by themselves. */
function autoWork(w, e) {
    // Under fire without orders: run for the nearest gun or headquarters.
    if (w.tick - e.hit < 12 && e.phase === 0) {
        let bd = 1e9;
        for (const o of w.ents)
            if (o.owner === e.owner && o.def.b && o.build >= 1 && (o.def.weapons.length || o.def.eye)) {
                const g = dist(o.x, o.y, e.x, e.y);
                if (g < bd && g > 3) {
                    bd = g;
                    e.hx = o.x;
                    e.hy = o.y + o.def.h / 2 + 1;
                }
            }
        e.phase = w.tick + 120;
        e.auto = 0;
        e.wt = -99;
    }
    if (e.phase > 0) {
        if (w.tick >= e.phase || travel(w, e, e.hx, e.hy, e.hx, e.hy, 1.2, 2))
            e.phase = 0;
        return;
    }
    if ((w.tick + e.id) % 14 === 0) {
        const cur = e.auto ? w.byId[e.auto] : undefined;
        if (!cur || cur.dead || (cur.build >= 1 && cur.hp >= cur.hpm - 0.5)) {
            e.auto = 0;
            let bs = 0;
            for (const o of w.around(e.x, e.y, 15)) {
                if (o.team !== e.team || o === e || o.dead || (isAir(o) && !o.def.b))
                    continue;
                if (!o.def.b && w.tick - o.hit < 60)
                    continue;
                const g = w.edge(o, e.x, e.y);
                let v = 0;
                if (o.build < 1)
                    v = g < 14 ? 3 : 0;
                else if (o.hp < o.hpm * 0.97)
                    v = g < 11 ? 1 + (o.def.b ? 0.6 : 0.2) + (1 - o.hp / o.hpm) : 0;
                if (v > 0) {
                    v /= 3 + g;
                    if (v > bs) {
                        bs = v;
                        e.auto = o.id;
                    }
                }
            }
            if (!e.auto) {
                let bd = 9.5;
                for (const q of w.wrecks) {
                    const g = dist(q.x, q.y, e.x, e.y);
                    if (g < bd && q.metal > 4 && dist(q.x, q.y, e.hx, e.hy) < 15 && !danger(w, e, q.x, q.y, 10)) {
                        bd = g;
                        e.auto = q.id;
                    }
                }
            }
        }
    }
    if (!e.auto)
        return;
    const t = w.byId[e.auto];
    if (t)
        work(w, e, t);
    else if (!salvage(w, e, e.auto))
        e.auto = 0;
}
export { KEY };
