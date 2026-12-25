// Thin WebGL2 helpers.
export type GL = WebGL2RenderingContext;

export interface Prog { p: WebGLProgram; u: Record<string, WebGLUniformLocation> }

/** Hand a program to the driver. Asking for the result is left for later, so that many can compile side by side. */
export function program(gl: GL, vs: string, fs: string, name = ''): () => Prog {
  const mk = (t: number, src: string): WebGLShader => {
    const s = gl.createShader(t)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram()!, a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, a);
  gl.attachShader(p, b);
  gl.linkProgram(p);
  return () => { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) { check(gl, a, vs, name); check(gl, b, fs, name); throw new Error(`${name} link: ${gl.getProgramInfoLog(p)}`); } return uniforms(gl, p); };
}
function check(gl: GL, s: WebGLShader, src: string, name: string): void {
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      const log = gl.getShaderInfoLog(s) ?? '';
      const n = +(log.match(/0:(\d+)/)?.[1] ?? 0), L = src.split('\n');
      throw new Error(`${name} shader: ${log}\n${L.slice(Math.max(0, n - 3), n + 2).map((l, i) => `${n - 2 + i}: ${l}`).join('\n')}`);
    }
}
function uniforms(gl: GL, p: WebGLProgram): Prog {
  const u: Record<string, WebGLUniformLocation> = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) {
    const a = gl.getActiveUniform(p, i)!, k = a.name.replace(/\[0\]$/, '');
    u[k] = gl.getUniformLocation(p, a.name)!;
  }
  return { p, u };
}

export interface TexOpt { f?: number; i?: number; t?: number; min?: number; mag?: number; wrap?: number; data?: ArrayBufferView | null }
export function texture(gl: GL, w: number, h: number, o: TexOpt = {}): WebGLTexture {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, o.i ?? gl.RGBA8, w, h, 0, o.f ?? gl.RGBA, o.t ?? gl.UNSIGNED_BYTE, o.data ?? null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.min ?? gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.mag ?? gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrap ?? gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.wrap ?? gl.CLAMP_TO_EDGE);
  return t;
}

export function target(gl: GL, tex: WebGLTexture, depth?: WebGLRenderbuffer | null): WebGLFramebuffer {
  const f = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  return f;
}

/** How long the graphics chip works on each pass. Only measures while switched on, and only where the browser allows it. */
export class Timer {
  on = false;
  sum: Record<string, number> = {};
  private n: Record<string, number> = {};
  private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  private wait: { k: string; q: WebGLQuery }[] = [];
  private run = false;
  constructor(readonly gl: GL) { this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; }
  start(): void { this.on = !!this.ext; this.sum = {}; this.n = {}; }
  begin(k: string): void {
    if (!this.on || this.wait.length > 90) return;
    const q = this.gl.createQuery()!;
    this.gl.beginQuery(this.ext!.TIME_ELAPSED_EXT, q);
    this.wait.push({ k, q });
    this.run = true;
  }
  end(): void { if (this.run) { this.gl.endQuery(this.ext!.TIME_ELAPSED_EXT); this.run = false; } }
  poll(): void {
    const gl = this.gl;
    while (this.wait.length) {
      const { k, q } = this.wait[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return;
      if (!gl.getParameter(this.ext!.GPU_DISJOINT_EXT)) { this.sum[k] = (this.sum[k] ?? 0) + (gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6; this.n[k] = (this.n[k] ?? 0) + 1; }
      gl.deleteQuery(q);
      this.wait.shift();
    }
  }
  /** Average milliseconds per frame of every pass. */
  stop(): Record<string, number> | null {
    this.on = false;
    const o: Record<string, number> = {};
    for (const k in this.sum) o[k] = this.sum[k] / this.n[k];
    return Object.keys(o).length ? o : null;
  }
}

/* ───────────── Matrices (column major) ───────────── */

export type M4 = Float32Array;
export const m4 = (): M4 => new Float32Array(16);

export function mul(o: M4, a: M4, b: M4): M4 {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
export function perspective(o: M4, fov: number, asp: number, n: number, f: number): M4 {
  const t = 1 / Math.tan(fov / 2);
  o.fill(0);
  o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = (2 * f * n) / (n - f);
  return o;
}
export function ortho(o: M4, l: number, r: number, b: number, t: number, n: number, f: number): M4 {
  o.fill(0);
  o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
  o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1;
  return o;
}
export function lookAt(o: M4, e: readonly number[], c: readonly number[], up: readonly number[]): M4 {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
  let l = 1 / Math.hypot(zx, zy, zz);
  zx *= l; zy *= l; zz *= l;
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
  l = 1 / (Math.hypot(xx, xy, xz) || 1);
  xx *= l; xy *= l; xz *= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
  o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
  o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
  o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]);
  o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]);
  o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]);
  o[15] = 1;
  return o;
}
export function invert(o: M4, m: M4): M4 {
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d;
  o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
  o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d;
  o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
  o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d;
  o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
  o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d;
  o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
  return o;
}
