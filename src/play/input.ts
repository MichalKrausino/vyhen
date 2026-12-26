// Touch, mouse, trackpad and keyboard. Turns gestures into camera moves and calls on Control.
import { S } from '../ui/settings.js';
import { AID0, AID_KEYS } from './control.js';
import type { Control, OrderKind } from './control.js';

interface Ptr { id: number; x: number; y: number; x0: number; y0: number; t: number; moved: boolean; touch: boolean; button: number }
type Drag = '' | 'mapa' | 'box' | 'laso' | 'duch' | 'zed' | 'cil' | 'paprsek' | 'dva';

export interface InputHooks {
  /** Selection rectangle in CSS pixels, or null. */
  rect(r: { x: number; y: number; w: number; h: number } | null, n?: number): void;
  /** Path of a selecting finger in map coordinates, or null. */
  path(p: readonly number[] | null, loop: boolean, n: number, x: number, y: number): void;
  /** A finger is held still: show that a box can be drawn. */
  held(p: { x: number; y: number } | null): void;
  key(e: KeyboardEvent): boolean;
  /** Any use of the view, wakes the sound and closes panels. */
  touch(): void;
  esc(): void;
  /** Close what the panel has open. False when there was nothing to close. */
  back(): boolean;
  alertJump(): void;
  /** Something may have changed: refresh the panel at once. */
  acted(): void;
}

const HOLD = 260, SLOP = 9;

export class Input {
  private p = new Map<number, Ptr>();
  private drag: Drag = '';
  private hold = 0;
  private last = 0;
  private tapT = 0; private tapX = 0; private tapY = 0; private tapId = 0;
  private pinch = 0; private mx = 0; private my = 0;
  private keys = new Set<string>();
  /** Pointer position for hover, screen edge and ghosts. */
  x = -1; y = -1;
  mouse = false;
  hover = 0;
  private gz = 1;
  /** Path of the selecting finger on the map. */
  private path: number[] = [];
  private tripT = 0; private tripId = 0;
  private groupT = 0; private groupN = -1;
  private off: (() => void)[] = [];
  on = true;

  constructor(readonly cv: HTMLCanvasElement, readonly c: Control, readonly hk: InputHooks) {
    const L = <T extends Event>(t: EventTarget, n: string, f: (e: T) => void, o: AddEventListenerOptions = {}): void => {
      t.addEventListener(n, f as EventListener, o);
      this.off.push(() => t.removeEventListener(n, f as EventListener, o));
    };
    L<PointerEvent>(cv, 'pointerdown', e => this.down(e));
    L<PointerEvent>(cv, 'pointermove', e => this.move(e));
    L<PointerEvent>(cv, 'pointerup', e => { this.up(e); this.hk.acted(); });
    L<PointerEvent>(cv, 'pointercancel', e => this.lose(e));
    L<PointerEvent>(cv, 'pointerleave', () => { this.x = this.y = -1; this.hover = 0; });
    L<Event>(cv, 'contextmenu', e => e.preventDefault());
    L<WheelEvent>(cv, 'wheel', e => this.wheel(e), { passive: false });
    for (const n of ['gesturestart', 'gesturechange', 'gestureend']) L<Event>(cv, n, e => this.gesture(e as Event & { scale: number; clientX: number; clientY: number }), { passive: false });
    L<KeyboardEvent>(window, 'keydown', e => this.kd(e));
    L<KeyboardEvent>(window, 'keyup', e => this.keys.delete(e.code));
    L<Event>(window, 'blur', () => { this.keys.clear(); this.reset(); });
  }
  dispose(): void { for (const f of this.off) f(); clearTimeout(this.hold); }

  private get k(): number { return this.c.dpr; }
  private ray(x: number, y: number): { x: number; y: number } { return this.c.rig.at(x * this.k, y * this.k); }
  private reset(): void {
    clearTimeout(this.hold);
    this.p.clear();
    this.drag = '';
    this.hk.rect(null);
    this.hk.held(null);
    this.unpaint();
    this.c.rig.release();
  }
  private unpaint(): void { if (this.path.length) { this.path = []; this.hk.path(null, false, 0, 0, 0); } this.c.preview(null); }
  /** Width of the finger when it paints over machines, in backing pixels. */
  private get brush(): number { return 17 * this.k; }
  private paint(x: number, y: number): void {
    const g = this.ray(x, y), a = this.path, n = a.length;
    if (n && Math.hypot(g.x - a[n - 2], g.y - a[n - 1]) * this.c.cam.scale < 4 * this.k) return;
    if (n < 1600) a.push(g.x, g.y);
    const r = this.c.inPath(a, this.brush);
    this.c.preview(r.a);
    this.hk.path(a, r.loop, r.a.length, x, y);
  }
  private pos(e: PointerEvent): [number, number] { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  /* ───────────── Pointers ───────────── */

  private down(e: PointerEvent): void {
    if (!this.on) return;
    e.preventDefault();
    // The game sits in a frame of another page: take the keyboard with the first touch.
    this.cv.focus({ preventScroll: true });
    this.hk.touch();
    const [x, y] = this.pos(e), touch = e.pointerType !== 'mouse';
    this.mouse = !touch;
    try { this.cv.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
    const q: Ptr = { id: e.pointerId, x, y, x0: x, y0: y, t: e.timeStamp, moved: false, touch, button: e.button };
    this.p.set(q.id, q);
    this.last = e.timeStamp;
    const { c } = this, m = c.mode;
    if (touch && this.p.size === 2) {
      // The second finger always means the camera.
      clearTimeout(this.hold);
      this.hk.held(null);
      this.hk.rect(null);
      this.unpaint();
      if (this.drag === 'zed' && m.k === 'stavba') { m.set = false; m.line = false; }
      this.drag = 'dva';
      const [a, b] = [...this.p.values()];
      this.pinch = Math.hypot(a.x - b.x, a.y - b.y);
      this.mx = (a.x + b.x) / 2; this.my = (a.y + b.y) / 2;
      c.rig.still();
      return;
    }
    if (this.p.size > 1) return;
    this.drag = '';
    if (!touch) {
      if (e.button === 0) {
        if (m.k === 'stavba' && m.def.wall) { const g = this.ray(x, y); m.line = false; c.moveBuild(g.x, g.y); m.set = true; m.line = true; this.drag = 'zed'; }
        else if (m.k === 'paprsek') { this.drag = 'paprsek'; const g = this.ray(x, y); c.steer(g.x, g.y); }
      }
      return;
    }
    c.rig.still();
    const g = this.ray(x, y);
    if (m.k === 'stavba') {
      if (m.def.wall) { m.line = false; c.moveBuild(g.x, g.y); m.set = true; m.line = true; this.drag = 'zed'; return; }
      if (m.set && this.near(m.x + m.def.w / 2, m.y + m.def.h / 2, x, y, m.def.w / 2)) this.drag = 'duch';
      return;
    }
    if (m.k === 'um') return;
    if (m.k === 'zbran') { if (m.set && this.near(m.x, m.y, x, y, Math.min(4, c.aimR()))) this.drag = 'cil'; return; }
    if (m.k === 'paprsek') { this.drag = 'paprsek'; c.steer(g.x, g.y); return; }
    if (m.k === 'ramecek' || S.drag === 'vyber') return;
    this.hold = window.setTimeout(() => {
      const o = this.p.get(q.id);
      if (!o || o.moved || this.p.size !== 1 || this.drag) return;
      this.drag = 'laso';
      this.hk.held({ x: o.x, y: o.y });
    }, HOLD);
  }
  /** Is the finger close to a ground position? */
  private near(gx: number, gy: number, x: number, y: number, r: number): boolean {
    const { c } = this, p = c.cam.project(gx, Math.max(0, c.w.nav.height(gx, gy)), gy);
    return Math.hypot(p[0] / this.k - x, p[1] / this.k - y) < Math.max(34, (r * c.cam.scale) / this.k + 14);
  }

  private move(e: PointerEvent): void {
    const [x, y] = this.pos(e), q = this.p.get(e.pointerId), { c } = this, m = c.mode;
    if (e.pointerType === 'mouse') {
      this.x = x; this.y = y; this.mouse = true;
      if (!q && this.on) {
        if (m.k === 'stavba') { const g = this.ray(x, y); c.moveBuild(g.x, g.y); m.set = true; }
        else if (m.k === 'um' || m.k === 'zbran') { const g = this.ray(x, y); c.moveAim(g.x, g.y); m.set = true; }
        else if (m.k === 'paprsek') { const g = this.ray(x, y); c.steer(g.x, g.y); }
      }
    }
    if (!q || !this.on) return;
    const dt = Math.max(0.004, (e.timeStamp - this.last) / 1000), dx = x - q.x, dy = y - q.y;
    q.x = x; q.y = y;
    if (this.drag === 'dva') {
      if (this.p.size < 2) return;
      const [a, b] = [...this.p.values()], d = Math.hypot(a.x - b.x, a.y - b.y), nx = (a.x + b.x) / 2, ny = (a.y + b.y) / 2;
      this.last = e.timeStamp;
      c.rig.drag((nx - this.mx) * this.k, (ny - this.my) * this.k, dt);
      if (d > 8 && this.pinch > 8) c.rig.zoom(this.pinch / d, nx * this.k, ny * this.k, true);
      this.pinch = d; this.mx = nx; this.my = ny;
      return;
    }
    if (!q.moved && Math.hypot(x - q.x0, y - q.y0) > (q.touch ? SLOP : 5)) {
      q.moved = true;
      clearTimeout(this.hold);
      if (!this.drag) {
        if (q.touch) {
          this.drag = m.k === 'ramecek' || (S.drag === 'vyber' && m.k === 'nic') ? 'laso' : 'mapa';
          if (this.drag === 'laso') this.paint(q.x0, q.y0);
          // The dead zone must not make the map jump.
          if (this.drag === 'mapa') { this.last = e.timeStamp; return; }
        } else this.drag = q.button === 0 ? (m.k === 'nic' || m.k === 'ramecek' ? 'box' : '') : 'mapa';
      }
    }
    if (!q.moved && this.drag !== 'zed' && this.drag !== 'paprsek') return;
    this.last = e.timeStamp;
    switch (this.drag) {
      case 'mapa': c.rig.drag(dx * this.k, dy * this.k, dt); break;
      case 'laso': this.hk.held(null); if (!this.path.length) this.paint(q.x0, q.y0); this.paint(x, y); break;
      case 'box': { const a = c.inBox(q.x0 * this.k, q.y0 * this.k, x * this.k, y * this.k); c.preview(a); this.hk.held(null); this.hk.rect({ x: Math.min(x, q.x0), y: Math.min(y, q.y0), w: Math.abs(x - q.x0), h: Math.abs(y - q.y0) }, a.length); break; }
      case 'duch': case 'zed': { const g = this.ray(x, y); c.moveBuild(g.x, g.y); break; }
      case 'cil': { const g = this.ray(x, y); c.moveAim(g.x, g.y); break; }
      case 'paprsek': { const g = this.ray(x, y); c.steer(g.x, g.y); break; }
    }
  }

  private up(e: PointerEvent): void {
    const q = this.p.get(e.pointerId);
    if (!q) return;
    this.p.delete(e.pointerId);
    clearTimeout(this.hold);
    this.hk.held(null);
    const { c } = this, d = this.drag;
    if (d === 'dva') {
      if (this.p.size === 0) { this.drag = ''; c.rig.release(); }
      else { const o = [...this.p.values()][0]; o.moved = true; this.drag = 'mapa'; this.last = e.timeStamp; }
      return;
    }
    if (this.p.size) return;
    this.drag = '';
    const [x, y] = this.pos(e);
    if (d === 'mapa') { if (e.timeStamp - this.last > 60) c.rig.still(); c.rig.release(); if (q.moved) return; }
    if (d === 'laso') {
      const a = this.path.length ? c.inPath(this.path, this.brush).a : [];
      this.unpaint();
      // With the selection button on, strokes add up; a quick stroke starts afresh.
      if (a.length) c.choose(a, c.mode.k === 'ramecek' && c.units().length > 0 && !a[0].def.b);
      else if (q.moved && c.mode.k !== 'ramecek' && c.sel.size) c.clear();
      return;
    }
    if (d === 'box') {
      this.hk.rect(null);
      c.preview(null);
      if (q.moved) {
        const a = c.inBox(q.x0 * this.k, q.y0 * this.k, x * this.k, y * this.k);
        if (e.altKey) { for (const u of a) c.sel.delete(u.id); c.base = [...c.sel]; c.beep('vyber'); }
        else c.choose(a, e.shiftKey);
        if (c.mode.k === 'ramecek' && a.length) c.mode = { k: 'nic' };
      }
      return;
    }
    if (d === 'zed') { const w = c.mode; if (w.k === 'stavba') { const more = q.touch || e.shiftKey || q.moved; c.confirmBuild(more); if (!q.touch && !more) c.mode = { k: 'nic' }; } return; }
    if (d === 'paprsek') return;
    if (d === 'duch' && q.moved) return;
    if (d === 'cil' && q.moved) return;
    c.rig.release();
    if (q.moved) return;
    if (q.touch) this.tap(x, y, e.timeStamp);
    else if (q.button === 0) this.click(x, y, e);
    else if (q.button === 2) this.right(x, y, e);
  }
  private lose(e: PointerEvent): void { this.p.delete(e.pointerId); if (!this.p.size) this.reset(); }

  private tap(x: number, y: number, t: number): void {
    const { c } = this, X = x * this.k, Y = y * this.k, R = 15 * this.k, m = c.mode, g = this.ray(x, y);
    const twice = t - this.tapT < 330 && Math.hypot(x - this.tapX, y - this.tapY) < 34;
    this.tapT = twice ? 0 : t; this.tapX = x; this.tapY = y;
    switch (m.k) {
      case 'stavba':
        if (m.set && this.near(m.x + m.def.w / 2, m.y + m.def.h / 2, x, y, m.def.w / 2)) c.confirmBuild(false);
        else { c.moveBuild(g.x, g.y); m.set = true; c.beep('klik'); }
        return;
      // A skill of the commander goes off where the finger touches.
      case 'um': c.moveAim(g.x, g.y); c.fire(); return;
      case 'zbran':
        if (m.set && Math.hypot(m.x - g.x, m.y - g.y) < Math.max(1.6, c.aimR() * 0.5)) c.fire();
        else { c.moveAim(g.x, g.y); m.set = true; c.beep('klik'); }
        return;
      case 'rozkaz': c.finishOrder(X, Y, false, R); return;
      case 'signal': c.signal(g.x, g.y); c.mode = { k: 'nic' }; return;
      case 'paprsek': return;
    }
    const us = c.units(), many = us.length > 1;
    // With machines in hand most taps are orders: the finger must really mean a machine of mine to pick it.
    let e = c.pick(X, Y, R);
    if (e && many && c.mine(e) && !e.def.b) { const p = c.cam.project(e.x, e.z + e.def.tall * 0.4, e.y); if (Math.hypot(p[0] - X, p[1] - Y) > Math.max(9 * this.k, e.def.r * c.cam.scale * 1.15)) e = null; }
    if (m.k === 'ramecek') {
      // Selecting: taps add and remove single machines, the ground takes the order and ends it.
      if (e && c.mine(e) && !e.def.b) { if (c.sel.has(e.id)) { c.sel.delete(e.id); c.base = [...c.sel]; c.beep('klik'); } else c.choose([e], us.length > 0); return; }
      c.mode = { k: 'nic' };
      if (!us.length && !e) return;
    }
    if (e && c.mine(e) && t - this.tripT < 420 && this.tripId === e.id) { this.tripT = 0; c.sameType(e, true); return; }
    if (twice && e && c.mine(e) && this.tapId === e.id) { this.tripT = t; this.tripId = e.id; c.sameType(e); return; }
    if (twice && !e && us.length) { c.smart(X, Y, false, c.tapMode() === 'postup' ? 'presun' : 'postup', R); return; }
    this.tapId = e?.id ?? 0;
    if (e && c.mine(e)) {
      const bl = us.some(q => q.def.bp > 0);
      if (bl && !c.sel.has(e.id) && (e.build < 1 || e.hp < e.hpm - 1)) { c.smart(X, Y, false, 'presun', R); return; }
      // A tap on one of the selected machines must not break up the group.
      if (many && c.sel.has(e.id)) { c.beep('klik'); return; }
      c.choose([e]);
      return;
    }
    if (us.length) { c.smart(X, Y, false, c.tapMode(), R); return; }
    if (e) { c.choose([e]); return; }
    if (c.sel.size) { c.clear(); c.beep('klik'); }
  }

  private click(x: number, y: number, ev: MouseEvent): void {
    const { c } = this, X = x * this.k, Y = y * this.k, R = 5 * this.k, m = c.mode, q = ev.shiftKey;
    const twice = ev.timeStamp - this.tapT < 330 && Math.hypot(x - this.tapX, y - this.tapY) < 8;
    this.tapT = twice ? 0 : ev.timeStamp; this.tapX = x; this.tapY = y;
    switch (m.k) {
      case 'stavba': { const g = this.ray(x, y); c.moveBuild(g.x, g.y); m.set = true; c.confirmBuild(q); return; }
      case 'um': case 'zbran': { const g = this.ray(x, y); c.moveAim(g.x, g.y); c.fire(); return; }
      case 'rozkaz': c.finishOrder(X, Y, q, R); return;
      case 'signal': { const g = this.ray(x, y); c.signal(g.x, g.y); c.mode = { k: 'nic' }; return; }
      case 'paprsek': return;
      case 'ramecek': c.mode = { k: 'nic' }; break;
    }
    const e = c.pick(X, Y, R);
    if (!e) { if (!q && c.sel.size) c.clear(); return; }
    if (c.mine(e) && ev.timeStamp - this.tripT < 450 && this.tripId === e.id) { this.tripT = 0; c.sameType(e, true); return; }
    if (twice && c.mine(e)) { this.tripT = ev.timeStamp; this.tripId = e.id; c.sameType(e, ev.metaKey || ev.ctrlKey); return; }
    if (q && c.mine(e)) { if (c.sel.has(e.id)) c.sel.delete(e.id); else c.choose([e], true); return; }
    c.choose([e]);
  }
  private right(x: number, y: number, ev: MouseEvent): void {
    const { c } = this;
    if (c.cancel()) return;
    c.smart(x * this.k, y * this.k, ev.shiftKey, ev.ctrlKey || ev.altKey ? 'postup' : c.units().some(e => e.def.weapons.length) ? S.right : 'presun', 5 * this.k);
  }

  /* ───────────── Trackpad and wheel ───────────── */

  private wheel(e: WheelEvent): void {
    if (!this.on) return;
    e.preventDefault();
    const { c } = this, [x, y] = [e.offsetX, e.offsetY], u = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1;
    const dx = e.deltaX * u, dy = e.deltaY * u;
    // A classic wheel moves in big even steps and never sideways.
    const click = e.deltaMode !== 0 || (dx === 0 && Math.abs(dy) >= 80 && Number.isInteger(dy));
    const zoom = e.ctrlKey || e.metaKey || S.wheel === 'zoom' || (S.wheel === 'auto' && click);
    if (zoom) c.rig.zoom(Math.exp(Math.max(-60, Math.min(60, dy)) * (e.ctrlKey && !click ? 0.011 : 0.0042)), x * this.k, y * this.k);
    else { const k = this.k / c.cam.scale; c.rig.push(dx * k, (dy * k) / Math.sin(c.cam.pitch)); }
  }
  /** Safari reports trackpad pinches this way. */
  private gesture(e: Event & { scale: number; clientX: number; clientY: number }): void {
    e.preventDefault();
    if (this.p.size) return;
    if (e.type === 'gesturestart') this.gz = 1;
    else if (e.scale > 0) { const r = this.cv.getBoundingClientRect(); this.c.rig.zoom(this.gz / e.scale, (e.clientX - r.left) * this.k, (e.clientY - r.top) * this.k); this.gz = e.scale; }
  }

  /* ───────────── Keyboard ───────────── */

  private kd(e: KeyboardEvent): void {
    if (!this.on) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    const { c } = this, cmd = e.metaKey || e.ctrlKey, k = e.code;
    if (k.startsWith('Arrow')) { this.keys.add(k); e.preventDefault(); return; }
    if (e.repeat) return;
    const dg = /^(Digit|Numpad)([1-9])$/.exec(k);
    if (dg) {
      const n = Number(dg[2]);
      e.preventDefault();
      if (cmd || e.shiftKey || e.altKey) { c.setGroup(n); return; }
      const twice = this.groupN === n && e.timeStamp - this.groupT < 380;
      this.groupN = n; this.groupT = e.timeStamp;
      c.callGroup(n, twice);
      return;
    }
    if (cmd) { if (k === 'KeyA') { e.preventDefault(); c.army(); } return; }
    if (k === 'Escape') { if (!c.cancel()) { if (c.sel.size) c.clear(); else if (!this.hk.back()) this.hk.esc(); } e.preventDefault(); return; }
    if (this.hk.key(e)) { e.preventDefault(); return; }
    const arms: Record<string, OrderKind> = { KeyA: 'postup', KeyM: 'presun', KeyP: 'hlidka', KeyG: 'doprovod' };
    if (arms[k]) { if (c.units().length) c.arm(arms[k]); e.preventDefault(); return; }
    // Support from orbit goes by what is printed on the key, so that Y and Z are right on every keyboard.
    const aid = AID_KEYS.indexOf(e.key.toLowerCase());
    if (aid >= 0 && aid < (c.s.p.gift.aid?.length ?? 0)) { c.startSkill(AID0 + aid); e.preventDefault(); return; }
    switch (k) {
      case 'KeyS': c.stop(); break;
      case 'KeyH': c.hold(); break;
      case 'KeyF': c.nextIdle(); break;
      // The commander and the three things he can do.
      case 'Tab': c.callHero(); e.preventDefault(); break;
      case 'KeyX': c.startSkill(0); break;
      case 'KeyC': c.startSkill(e.shiftKey ? 4 : 1); break;
      case 'KeyD': c.startSkill(3); break;
      case 'Space': e.preventDefault(); this.hk.alertJump(); break;
      case 'Home': { const q = c.w.ents.find(o => c.mine(o) && o.def.hq); if (q) c.rig.jump(q.x, q.y); break; }
      case 'Equal': case 'NumpadAdd': c.rig.zoom(0.8, (this.cv.width / 2), this.cv.height / 2); break;
      case 'Minus': case 'NumpadSubtract': c.rig.zoom(1.25, this.cv.width / 2, this.cv.height / 2); break;
    }
  }

  /** Continuous input: arrow keys, screen edge, hover. */
  tick(dt: number): void {
    const { c } = this, v = c.cam.dist * 1.15 * dt;
    let mx = 0, mz = 0;
    if (this.keys.has('ArrowLeft')) mx--;
    if (this.keys.has('ArrowRight')) mx++;
    if (this.keys.has('ArrowUp')) mz--;
    if (this.keys.has('ArrowDown')) mz++;
    if (S.edge && this.mouse && !this.drag && this.x >= 0 && this.on) {
      const w = this.cv.clientWidth, h = this.cv.clientHeight, m = 10;
      if (this.x < m) mx--; else if (this.x > w - m) mx++;
      if (this.y < m) mz--; else if (this.y > h - m) mz++;
    }
    if (mx || mz) c.rig.push(mx * v, mz * v);
    // Painting near the edge pulls the map along.
    if (this.drag === 'laso' && this.path.length && this.p.size === 1) {
      const q = [...this.p.values()][0], w = this.cv.clientWidth, h = this.cv.clientHeight, m = 30, u = c.cam.dist * 0.75 * dt, dx = q.x < m ? -1 : q.x > w - m ? 1 : 0, dz = q.y < m ? -1 : q.y > h - m ? 1 : 0;
      if (dx || dz) { c.rig.push(dx * u, dz * u); this.paint(q.x, q.y); }
    }
    if (this.mouse && this.x >= 0 && !this.p.size && this.on) { const e = c.pick(this.x * this.k, this.y * this.k, 3 * this.k); this.hover = e?.id ?? 0; } else this.hover = 0;
  }
}
