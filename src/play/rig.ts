// Smooth camera handling: panning with inertia, zoom that keeps the point under the fingers, map limits.
import type { Camera } from '../render/camera.js';
import type { World } from '../sim/world.js';

export class Rig {
  /** Target values, the camera glides towards them. */
  x: number; z: number; d: number;
  private vx = 0; private vz = 0;
  private hold = false;
  /** Glide speed, lower while jumping across the map. */
  private soft = 0;
  constructor(readonly cam: Camera, public w: World) {
    this.x = cam.x; this.z = cam.z; this.d = cam.dist;
  }
  private height = (x: number, z: number): number => Math.max(0, this.w.nav.height(x, z));

  /** Ground under a screen pixel. */
  at(px: number, py: number): { x: number; y: number } { return this.cam.ground(px, py, this.height); }

  jump(x: number, z: number, d = 0, now = false): void {
    this.vx = this.vz = 0;
    this.x = x; this.z = z;
    if (d) this.d = d;
    this.soft = 0.35;
    this.clamp();
    if (now) { this.cam.x = this.x; this.cam.z = this.z; this.cam.dist = this.d; this.cam.y = this.height(this.x, this.z); }
  }
  /** Move by screen pixels: the ground follows the finger. */
  drag(dx: number, dy: number, dt: number): void {
    const c = this.cam, k = 1 / c.scale, s = Math.sin(c.pitch), mx = -dx * k, mz = -dy * k / s;
    this.x = c.x += mx; this.z = c.z += mz;
    this.clamp();
    c.x = this.x; c.z = this.z;
    this.soft = 0;
    if (dt > 0) { const a = Math.min(1, dt * 22); this.vx += (mx / dt - this.vx) * a; this.vz += (mz / dt - this.vz) * a; }
    this.hold = true;
  }
  release(): void {
    this.hold = false;
    const v = Math.hypot(this.vx, this.vz), most = this.cam.dist * 3.2;
    if (v > most) { this.vx *= most / v; this.vz *= most / v; }
  }
  still(): void { this.vx = this.vz = 0; this.hold = true; }
  /** Push by map cells (keyboard, trackpad, screen edge). */
  push(mx: number, mz: number): void { this.x += mx; this.z += mz; this.soft = 0; this.vx = this.vz = 0; this.clamp(); }

  /** Zoom by a factor around a screen pixel. */
  zoom(f: number, px: number, py: number, now = false): void {
    const c = this.cam, d0 = this.d;
    this.d = Math.min(c.maxD, Math.max(c.minD, this.d * f));
    if (this.d === d0) return;
    // Work out where the pixel would land and shift the target so that it stays put.
    const a = this.at(px, py), ox = c.x, oz = c.z, od = c.dist, oy = c.y, tm = 0;
    const gx = a.x + (this.x - ox), gz = a.y + (this.z - oz);
    c.x = this.x; c.z = this.z; c.dist = this.d;
    c.update(tm);
    const b = this.at(px, py);
    this.x += gx - b.x; this.z += gz - b.y;
    this.clamp();
    if (now) { c.x = this.x; c.z = this.z; c.update(tm); } else { c.x = ox; c.z = oz; c.dist = od; c.y = oy; c.update(tm); }
    this.soft = 0;
  }
  private clamp(): void {
    const m = this.w.map, k = Math.min(0.42, (this.d - 11) / 260), a = m.w * k * 0.6 + 2;
    this.x = Math.min(m.w - a, Math.max(a, this.x));
    this.z = Math.min(m.h - a, Math.max(a, this.z));
  }

  update(dt: number): void {
    const c = this.cam;
    if (!this.hold && (Math.abs(this.vx) > 0.02 || Math.abs(this.vz) > 0.02)) {
      this.x += this.vx * dt; this.z += this.vz * dt;
      const f = Math.exp(-dt * 4.6);
      this.vx *= f; this.vz *= f;
      this.clamp();
      c.x = this.x; c.z = this.z;
    }
    const q = 1 - Math.exp(-dt * (this.soft > 0 ? 9 : 16));
    this.soft = Math.max(0, this.soft - dt);
    c.x += (this.x - c.x) * q; c.z += (this.z - c.z) * q;
    c.dist += (this.d - c.dist) * (1 - Math.exp(-dt * 15));
    c.y += (this.height(c.x, c.z) - c.y) * (1 - Math.exp(-dt * 6));
  }
}
