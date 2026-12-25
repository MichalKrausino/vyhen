// The metal of the interface: plates, keys, wells and heated steel, drawn once at start and stretched over panels as nine-part frames.

type G = CanvasRenderingContext2D;
/** Outline with cut corners. */
const cut = (g: G, x: number, y: number, w: number, h: number, c: number): void => {
  g.beginPath();
  g.moveTo(x + c, y); g.lineTo(x + w - c, y); g.lineTo(x + w, y + c); g.lineTo(x + w, y + h - c); g.lineTo(x + w - c, y + h); g.lineTo(x + c, y + h); g.lineTo(x, y + h - c); g.lineTo(x, y + c);
  g.closePath();
};
const ramp = (g: G, y0: number, y1: number, s: readonly (readonly [number, string])[]): CanvasGradient => { const q = g.createLinearGradient(0, y0, 0, y1); for (const [k, c] of s) q.addColorStop(k, c); return q; };

interface Kind {
  /** Margin for the shadow, part of the frame that is not stretched, corner cut. */
  m: number; c: number; k: number;
  body: readonly (readonly [number, string])[];
  line: string;
  /** Light along the upper edge, shade along the lower one. */
  hi: string; lo: string; lip: number;
  shadow?: [string, number, number];
  /** Strength of the brushed grain, rivets, an inner groove. */
  grain?: number; rivet?: boolean; groove?: boolean;
  /** Sunk into the plate instead of standing out. */
  sunk?: boolean;
}

export const SKINS: Record<string, Kind> = {
  panel: { m: 9, c: 15, k: 8, body: [[0, '#3d464c'], [0.09, '#31393f'], [0.5, '#272e33'], [1, '#1d2226']], line: '#07090a', hi: 'rgb(255 255 255/.3)', lo: 'rgb(0 0 0/.55)', lip: 1.5, shadow: ['rgb(0 0 0/.62)', 7, 3], grain: 0.05, rivet: true, groove: true },
  small: { m: 6, c: 9, k: 5, body: [[0, '#3d464c'], [0.14, '#30383e'], [1, '#1f2529']], line: '#07090a', hi: 'rgb(255 255 255/.3)', lo: 'rgb(0 0 0/.5)', lip: 1.5, shadow: ['rgb(0 0 0/.6)', 5, 2], grain: 0.045 },
  key: { m: 3, c: 8, k: 4, body: [[0, '#5a666f'], [0.16, '#48535b'], [0.6, '#3a434a'], [1, '#30383e']], line: '#0b0d0f', hi: 'rgb(255 255 255/.36)', lo: '#171c20', lip: 2.5, shadow: ['rgb(0 0 0/.55)', 2, 1], grain: 0.04 },
  over: { m: 3, c: 8, k: 4, body: [[0, '#71808a'], [0.16, '#5b6973'], [0.6, '#4a565f'], [1, '#3d474f']], line: '#0b0d0f', hi: 'rgb(255 255 255/.45)', lo: '#1c2327', lip: 2.5, shadow: ['rgb(0 0 0/.55)', 2, 1], grain: 0.04 },
  down: { m: 3, c: 8, k: 4, body: [[0, '#1f2529'], [0.3, '#2a3237'], [1, '#353e45']], line: '#07090a', hi: 'rgb(0 0 0/.5)', lo: 'rgb(255 255 255/.12)', lip: 1, grain: 0.03, sunk: true },
  hot: { m: 9, c: 9, k: 4, body: [[0, '#ffdc92'], [0.12, '#ffbd54'], [0.5, '#ff9a2b'], [1, '#ec7410']], line: '#3a1602', hi: 'rgb(255 255 255/.85)', lo: '#a34603', lip: 2.5, shadow: ['rgb(255 122 20/.75)', 8, 0], grain: 0.05 },
  go: { m: 13, c: 14, k: 8, body: [[0, '#ffe3a6'], [0.1, '#ffc562'], [0.5, '#ff9b2a'], [1, '#e8690a']], line: '#341301', hi: 'rgb(255 255 255/.95)', lo: '#9a3f02', lip: 3, shadow: ['rgb(255 118 16/.8)', 12, 0], grain: 0.06, rivet: true },
  light: { m: 3, c: 8, k: 4, body: [[0, '#fffaf0'], [0.2, '#f1e7d1'], [1, '#d3c6a8']], line: '#1a1814', hi: 'rgb(255 255 255/.95)', lo: '#8f836a', lip: 2, shadow: ['rgb(0 0 0/.5)', 2, 1], grain: 0.03 },
  well: { m: 1, c: 7, k: 3, body: [[0, '#0a0c0e'], [0.25, '#12161a'], [1, '#1a1f23']], line: '#050607', hi: 'rgb(0 0 0/.7)', lo: 'rgb(255 255 255/.14)', lip: 1, sunk: true },
  red: { m: 9, c: 9, k: 5, body: [[0, '#b0402a'], [0.14, '#8c2b1a'], [1, '#54150b']], line: '#1d0602', hi: 'rgb(255 190 160/.6)', lo: '#2c0a04', lip: 2, shadow: ['rgb(226 60 30/.55)', 8, 0], grain: 0.05 },
  mint: { m: 9, c: 9, k: 4, body: [[0, '#e4fff6'], [0.2, '#b4ffe6'], [1, '#6fdcba']], line: '#0c2a21', hi: 'rgb(255 255 255/.9)', lo: '#2f8a70', lip: 2, shadow: ['rgb(120 255 214/.6)', 8, 0], grain: 0.03 },
};

/** Draw the frames and hand them to the stylesheet as variables: --k-name for the picture, --s-name for its cut. */
export function dress(root: HTMLElement = document.documentElement): void {
  const z = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 1)));
  for (const [name, q] of Object.entries(SKINS)) {
    const mid = 8, n = (q.m + q.c) * 2 + mid, cv = document.createElement('canvas');
    cv.width = cv.height = n * z;
    const g = cv.getContext('2d')!, a = q.m, w = n - q.m * 2;
    g.scale(z, z);
    if (q.shadow) { g.save(); g.shadowColor = q.shadow[0]; g.shadowBlur = q.shadow[1] * z; g.shadowOffsetY = q.shadow[2] * z; g.fillStyle = q.line; cut(g, a, a, w, w, q.k); g.fill(); g.fill(); g.restore(); }
    g.fillStyle = q.line; cut(g, a, a, w, w, q.k); g.fill();
    // Body with a lip below that makes it stand out
    g.save();
    cut(g, a + 1, a + 1, w - 2, w - 2, q.k - 0.4); g.clip();
    g.fillStyle = q.lo; g.fillRect(a, a, w, w);
    if (q.sunk) { g.fillStyle = ramp(g, a, a + w, q.body); g.fillRect(a, a, w, w); } else { g.fillStyle = ramp(g, a, a + w - q.lip, q.body); cut(g, a + 1, a + 1, w - 2, w - 2 - q.lip, q.k - 0.4); g.fill(); }
    if (q.grain) { let s = 7; for (let y = a; y < a + w; y += 1 / z) { s = (s * 9301 + 49297) % 233280; const v = s / 233280; g.fillStyle = v > 0.5 ? `rgb(255 255 255/${((v - 0.5) * q.grain).toFixed(3)})` : `rgb(0 0 0/${((0.5 - v) * q.grain * 1.6).toFixed(3)})`; g.fillRect(a, y, w, 1 / z); } }
    g.restore();
    // Edges: light from above
    g.lineWidth = 1;
    const e = a + 1.5, l = w - 3, k = q.k - 0.6;
    g.strokeStyle = q.hi;
    g.beginPath(); g.moveTo(e, e + k); g.lineTo(e + k, e); g.lineTo(e + l - k, e); g.lineTo(e + l, e + k); g.stroke();
    if (q.sunk) { g.strokeStyle = q.lo; g.beginPath(); g.moveTo(e, e + l - k); g.lineTo(e + k, e + l); g.lineTo(e + l - k, e + l); g.lineTo(e + l, e + l - k); g.stroke(); g.fillStyle = 'rgb(0 0 0/.34)'; g.fillRect(e + k, e + 0.5, l - k * 2, 1.4); }
    else { g.globalAlpha = 0.3; g.beginPath(); g.moveTo(e, e + k); g.lineTo(e, e + l - k); g.stroke(); g.globalAlpha = 1; }
    if (q.groove) { const i = 4; g.strokeStyle = 'rgb(0 0 0/.42)'; cut(g, a + i, a + i, w - i * 2, w - i * 2, q.k - 1); g.stroke(); g.strokeStyle = 'rgb(255 255 255/.07)'; cut(g, a + i + 1, a + i + 1, w - i * 2 - 2, w - i * 2 - 2, q.k - 1.4); g.stroke(); }
    if (q.rivet) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const o = q.k + 1.2, X = x ? a + w - o : a + o, Y = y ? a + w - o - (q.lip > 2 ? q.lip : 0) : a + o, r = 1.9, t = g.createRadialGradient(X - 0.6, Y - 0.7, 0.2, X, Y, r);
      t.addColorStop(0, name === 'go' ? '#ffe9bd' : '#aab4ba'); t.addColorStop(1, name === 'go' ? '#9a4a08' : '#3c454b');
      g.fillStyle = 'rgb(0 0 0/.5)'; g.beginPath(); g.arc(X, Y + 0.5, r + 0.6, 0, 7); g.fill(); g.fillStyle = t; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill();
    }
    root.style.setProperty('--k-' + name, `url(${cv.toDataURL()})`);
    root.style.setProperty('--s-' + name, String((q.m + q.c) * z));
  }
}
