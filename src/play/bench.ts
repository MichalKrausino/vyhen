// A staged giant battle: twenty seconds that show how smoothly the game runs on this very device.
import { KEY } from '../sim/defs.js';
import { C, World } from '../sim/world.js';
import type { Match } from './match.js';

const ARMY: [string, number][] = [['cvrcek', 26], ['kladivo', 44], ['dikobraz', 12], ['salamandr', 12], ['kovadlina', 18], ['prubojnik', 8], ['golem', 8], ['perlik', 10], ['hrom', 5], ['vazka', 18], ['srsen', 8]];
const LONG = 20, WARM = 1.5;

export function benchWorld(color: number): World {
  const side = (i: number) => ({ kind: 'human' as const, team: i, name: '', color: i ? (color === 1 ? 0 : 1) : color, diff: 1, style: 0, spawn: i });
  const w = new World({ map: { size: 112, slots: 2, seed: 21, biome: 0, liquid: 0.3, relief: 0.4, ore: 1 }, mode: 'bitva', metal: 0, cap: 999, fog: false, diff: 1, slots: [side(0), side(1)] });
  const [a, b] = w.map.spawns, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, d = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
  for (const s of [0, 1]) {
    const k = s ? 1 : -1, ids: number[] = [];
    for (const [key, n] of [...ARMY, [s ? 'triglav' : 'svarog', 1], ['perun', 1]] as [string, number][]) for (let i = 0; i < n; i++) {
      const row = Math.floor(ids.length / 16), col = (ids.length % 16) - 7.5, f = 8 + row * 1.6;
      ids.push(w.spawn(KEY[key], s, mx + ux * f * k - uy * col * 1.5, my + uy * f * k + ux * col * 1.5, Math.atan2(-uy * k, -ux * k)).id);
    }
    w.apply(s, [C.AMove, 0, Math.round((mx - ux * 16 * k) * 8), Math.round((my - uy * 16 * k) * 8), ...ids]);
  }
  return w;
}

export interface BenchResult { fps: number; low: number; units: number; cpu: number; gpu: Record<string, number> | null; w: number; h: number }

export class Bench {
  private t = 0;
  private ms: number[] = [];
  private cpu = 0;
  private readonly units: number;
  private readonly cx: number; private readonly cz: number;
  constructor(readonly m: Match) {
    const w = m.s.w, [a, b] = w.map.spawns;
    this.units = w.ents.filter(e => !e.def.b).length;
    this.cx = (a.x + b.x) / 2; this.cz = (a.y + b.y) / 2;
    this.fly();
    m.rig.jump(m.rig.x, m.rig.z, m.rig.d, true);
    m.r.timer.start();
  }
  get part(): number { return Math.min(1, this.t / LONG); }
  /** From the commander's view down among the machines and back. */
  private fly(): void {
    const r = this.m.rig, p = this.part, ease = (a: number, b: number): number => { const q = Math.min(1, Math.max(0, (p - a) / (b - a))); return q * q * (3 - 2 * q); };
    r.d = 74 - 44 * ease(0, 0.3) - 8 * ease(0.45, 0.6) + 34 * ease(0.78, 1);
    r.x = this.cx + Math.sin(p * 7) * 9 * ease(0.2, 0.4) * (1 - ease(0.8, 1));
    r.z = this.cz + Math.cos(p * 5) * 5 * ease(0.2, 0.4) * (1 - ease(0.8, 1));
  }
  /** One drawn frame: real time since the previous one and processor time spent. Returns the result at the end. */
  frame(ms: number, cpu: number): BenchResult | null {
    if (ms > 1000) return null;
    this.t += ms / 1000;
    this.fly();
    if (this.t > WARM) { this.ms.push(ms); this.cpu += cpu; }
    if (this.t < LONG) return null;
    const s = [...this.ms].sort((a, b) => a - b), n = s.length, c = this.m.cam;
    const gpu = this.m.r.timer.stop();
    return { gpu, fps: Math.round(1000 / (s.reduce((a, b) => a + b, 0) / n)), low: Math.round(1000 / s[Math.min(n - 1, Math.floor(n * 0.95))]), units: this.units, cpu: this.cpu / n, w: Math.round(c.w * this.m.r.scale), h: Math.round(c.h * this.m.r.scale) };
  }
}
