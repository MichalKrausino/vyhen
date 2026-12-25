// WebGL2 back end: textures, passes and batches. It knows nothing about the game rules.
import { invert, lookAt, m4, mul, ortho, program, target, texture } from './gl.js';
import * as S from './shaders.js';
import { COLORS, LOOKS, lin, rgb } from './looks.js';
import { LIQ_Y } from '../sim/map.js';
import { fbm, vnoise } from '../core/math.js';
const INST = 20;
const CH = 16;
const PSIZE = 20;
class Floats {
    d;
    n = 0;
    constructor(cap) { this.d = new Float32Array(cap); }
    room(k) {
        const at = this.n;
        this.n += k;
        if (this.n > this.d.length) {
            const q = new Float32Array(Math.max(this.n, this.d.length * 2));
            q.set(this.d);
            this.d = q;
        }
        return at;
    }
}
export class Renderer {
    cv;
    gl;
    lost = false;
    /** Internal resolution relative to the canvas. */
    scale = 1;
    quality = 2;
    look = LOOKS[0];
    time = 0;
    white = 0;
    P = {};
    empty;
    det;
    hdrOk = true;
    w = 0;
    h = 0;
    iw = 0;
    ih = 0;
    hdr = null;
    hdrF = null;
    hdrD = null;
    ldr = null;
    ldrF = null;
    bl = [];
    shT;
    shF;
    shM = m4();
    shOn = false;
    /* Meshes */
    geos = [];
    gv = [];
    gi = [];
    gvn = 0;
    gin = 0;
    gdirty = false;
    vbo;
    ibo;
    vao;
    ins = [];
    insI = 0;
    batch = [];
    used = [];
    /* Map */
    mw = 1;
    mh = 1;
    hTex = null;
    macro = null;
    macroF = null;
    tint = null;
    airT = null;
    airF = null;
    fowT = null;
    dec = null;
    decF = null;
    decN = 1024;
    chunks = [];
    cix = [];
    liqV = null;
    liqN = 0;
    hasLiq = false;
    slag = false;
    ht = new Float32Array(4);
    /* Effects */
    part;
    pcap;
    pAt = 0;
    pLo = 1e9;
    pHi = -1;
    pv;
    pb;
    beams = new Floats(4096);
    bv;
    bb;
    ground = new Floats(4096);
    grV;
    grB;
    grI;
    splats = new Floats(2048);
    spV;
    spB;
    over = new Floats(8192);
    ovV;
    ovB;
    icons = null;
    dV;
    dN;
    lights = [];
    domes = [];
    grid = [0, 0, 0, 0];
    wind = [0.7, 0.25, 0.3];
    fade = 0;
    stats = { draws: 0, tris: 0, inst: 0 };
    constructor(cv, quality = 2) {
        this.cv = cv;
        const gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
        if (!gl)
            throw new Error('WebGL2');
        this.gl = gl;
        this.quality = quality;
        // Values constant over a triangle come from its first corner. Metal knows no other way, and emulating the default is very slow.
        const pv = gl.getExtension('WEBGL_provoking_vertex');
        pv?.provokingVertexWEBGL(pv.FIRST_VERTEX_CONVENTION_WEBGL);
        gl.getExtension('EXT_color_buffer_float');
        gl.getExtension('EXT_color_buffer_half_float');
        gl.getExtension('OES_texture_float_linear');
        const wait = [], mk = (k, v, f) => { wait.push([k, program(gl, v, f, k)]); };
        mk('detail', S.QUAD_VS, S.DETAIL_FS);
        mk('macro', S.QUAD_VS, S.MACRO_FS);
        mk('tint', S.QUAD_VS, S.TINT_FS);
        mk('air', S.QUAD_VS, S.AIR_FS);
        mk('terrain', S.TERRAIN_VS, S.TERRAIN_FS);
        mk('liquid', S.LIQUID_VS, S.LIQUID_FS);
        mk('mesh', ...S.MESH(false, !!pv));
        mk('meshC', ...S.MESH(true, !!pv));
        mk('shadow', S.SHADOW_VS, S.SHADOWT_FS);
        mk('shadowC', S.SHADOWC_VS, S.SHADOWC_FS);
        mk('shadowT', S.SHADOWT_VS, S.SHADOWT_FS);
        mk('part', S.PART_VS, S.PART_FS);
        mk('beam', S.BEAM_VS, S.BEAM_FS);
        mk('ground', S.GROUND_VS, S.GROUND_FS);
        mk('splat', S.SPLAT_VS, S.SPLAT_FS);
        mk('flat', S.QUAD_VS, S.FLATC_FS);
        mk('dome', S.DOME_VS, S.DOME_FS);
        mk('down', S.QUAD_VS, S.DOWN_FS);
        mk('up', S.QUAD_VS, S.UP_FS);
        mk('comp', S.QUAD_VS, S.COMP_FS);
        mk('fxaa', S.QUAD_VS, S.FXAA_FS);
        mk('over', S.OVER_VS, S.OVER_FS);
        for (const [k, f] of wait)
            this.P[k] = f();
        this.empty = gl.createVertexArray();
        this.makeDetail();
        /* Shadow map */
        this.shT = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.shT);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 2048, 2048, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]])
            gl.texParameteri(gl.TEXTURE_2D, k, v);
        this.shF = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shT, 0);
        /* Mesh buffers */
        this.vbo = gl.createBuffer();
        this.ibo = gl.createBuffer();
        for (let i = 0; i < 3; i++)
            this.ins.push(gl.createBuffer());
        this.vao = gl.createVertexArray();
        gl.bindVertexArray(this.vao);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16);
        gl.enableVertexAttribArray(3);
        gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 20);
        for (let i = 4; i < 9; i++) {
            gl.enableVertexAttribArray(i);
            gl.vertexAttribDivisor(i, 1);
        }
        /* Instanced quads for effects */
        const inst = (locs, cap) => {
            const v = gl.createVertexArray(), b = gl.createBuffer();
            gl.bindVertexArray(v);
            gl.bindBuffer(gl.ARRAY_BUFFER, b);
            if (cap)
                gl.bufferData(gl.ARRAY_BUFFER, cap * 4, gl.DYNAMIC_DRAW);
            locs.forEach((l, i) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, locs.length * 16, i * 16); gl.vertexAttribDivisor(l, 1); });
            return [v, b];
        };
        this.pcap = quality > 1 ? 14000 : 7000;
        this.part = new Float32Array(this.pcap * PSIZE);
        for (let i = 0; i < this.pcap; i++)
            this.part[i * PSIZE + 3] = -999;
        [this.pv, this.pb] = inst([0, 1, 2, 3, 4], this.pcap * PSIZE);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.part);
        [this.bv, this.bb] = inst([0, 1, 2], 0);
        [this.spV, this.spB] = inst([0, 1], 0);
        [this.ovV, this.ovB] = inst([0, 1, 2], 0);
        // Ground decals use a small grid so they follow slopes.
        [this.grV, this.grB] = inst([1, 2, 3], 0);
        const G = 14, gp = [], gx = [];
        for (let j = 0; j <= G; j++)
            for (let i = 0; i <= G; i++)
                gp.push((i / G) * 2.1 - 1.05, (j / G) * 2.1 - 1.05);
        for (let j = 0; j < G; j++)
            for (let i = 0; i < G; i++) {
                const a = j * (G + 1) + i;
                gx.push(a, a + G + 1, a + 1, a + 1, a + G + 1, a + G + 2);
            }
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gp), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(gx), gl.STATIC_DRAW);
        this.grI = gx.length;
        // Dome
        this.dV = gl.createVertexArray();
        gl.bindVertexArray(this.dV);
        const dp = [], dx = [], U = 40, V = 14;
        for (let j = 0; j <= V; j++)
            for (let i = 0; i <= U; i++) {
                const a = (i / U) * Math.PI * 2, b = (j / V) * Math.PI * 0.5 - 0.03;
                dp.push(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
            }
        for (let j = 0; j < V; j++)
            for (let i = 0; i < U; i++) {
                const a = j * (U + 1) + i;
                dx.push(a, a + U + 1, a + 1, a + 1, a + U + 1, a + U + 2);
            }
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dp), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(dx), gl.STATIC_DRAW);
        this.dN = dx.length;
        gl.bindVertexArray(null);
        /* Can we render to half floats? */
        const t = texture(gl, 4, 4, { i: gl.R11F_G11F_B10F, f: gl.RGB, t: gl.UNSIGNED_INT_10F_11F_11F_REV }), f = target(gl, t);
        this.hdrOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.deleteFramebuffer(f);
        gl.deleteTexture(t);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    use(k) { const p = this.P[k]; this.gl.useProgram(p.p); return p; }
    tex(unit, t, loc, kind = this.gl.TEXTURE_2D) {
        if (!loc)
            return;
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(kind, t);
        gl.uniform1i(loc, unit);
    }
    quad() { this.gl.bindVertexArray(this.empty); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
    makeDetail() {
        const gl = this.gl, N = 512, p = this.use('detail');
        this.det = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.det);
        gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, N, N, 4);
        const f = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.viewport(0, 0, N, N);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        for (let i = 0; i < 4; i++) {
            gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.det, 0, i);
            gl.uniform1i(p.u.uL, i);
            this.quad();
        }
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
        const an = gl.getExtension('EXT_texture_filter_anisotropic');
        if (an)
            gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, this.quality > 1 ? 4 : 2);
        gl.deleteFramebuffer(f);
    }
    resize(w, h) {
        const gl = this.gl, iw = Math.max(16, Math.round(w * this.scale)), ih = Math.max(16, Math.round(h * this.scale));
        if (w === this.w && h === this.h && iw === this.iw && ih === this.ih)
            return;
        if (this.cv.width !== w)
            this.cv.width = w;
        if (this.cv.height !== h)
            this.cv.height = h;
        this.w = w;
        this.h = h;
        this.iw = iw;
        this.ih = ih;
        for (const t of [this.hdr, this.ldr, ...this.bl.map(b => b.t)])
            if (t)
                gl.deleteTexture(t);
        for (const f of [this.hdrF, this.ldrF, ...this.bl.map(b => b.f)])
            if (f)
                gl.deleteFramebuffer(f);
        if (this.hdrD)
            gl.deleteRenderbuffer(this.hdrD);
        // No alpha needed: the packed format moves half the data.
        const fmt = this.hdrOk ? { i: gl.R11F_G11F_B10F, f: gl.RGB, t: gl.UNSIGNED_INT_10F_11F_11F_REV } : {};
        this.hdr = texture(gl, iw, ih, fmt);
        this.hdrD = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, this.hdrD);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, iw, ih);
        this.hdrF = target(gl, this.hdr, this.hdrD);
        this.ldr = texture(gl, iw, ih);
        this.ldrF = target(gl, this.ldr);
        this.bl = [];
        let bw = iw >> 1, bh = ih >> 1;
        for (let i = 0; i < 6 && bw > 6 && bh > 6; i++) {
            const t = texture(gl, bw, bh, fmt);
            this.bl.push({ t, f: target(gl, t), w: bw, h: bh });
            bw >>= 1;
            bh >>= 1;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    /* ───────────── Meshes ───────────── */
    /** Three detail levels of one part. Returns the id of the closest one, the others follow. */
    addPart(g) {
        const a = this.addGeo(g[0]);
        this.addGeo(g[1]);
        const c = this.addGeo(g[2]);
        this.low[a] = this.low[a + 1] = this.low[c] = c;
        return a;
    }
    low = [];
    addGeo(g) {
        this.geos.push({ first: this.gin, count: g.idx.length, base: this.gvn, n: g.n });
        const ix = new Uint32Array(g.idx.length);
        for (let i = 0; i < ix.length; i++)
            ix[i] = g.idx[i] + this.gvn;
        this.gv.push(g.v);
        this.gi.push(ix);
        this.gvn += g.n;
        this.gin += ix.length;
        this.gdirty = true;
        return this.geos.length - 1;
    }
    uploadGeo() {
        const gl = this.gl, v = new Uint8Array(this.gvn * 24), x = new Uint32Array(this.gin);
        let o = 0;
        for (const b of this.gv) {
            v.set(new Uint8Array(b), o);
            o += b.byteLength;
        }
        o = 0;
        for (const b of this.gi) {
            x.set(b, o);
            o += b.length;
        }
        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW);
        this.gdirty = false;
    }
    /** Reserve one instance of a mesh and return where to write its 20 floats. `cut`: unfinished or only planned. */
    inst(mesh, cut) {
        const k = mesh * 2 + (cut ? 1 : 0);
        let b = this.batch[k];
        if (!b)
            b = this.batch[k] = new Floats(INST * 8);
        if (b.n === 0)
            this.used.push(k);
        this.at = b.room(INST);
        return b.d;
    }
    /** Offset for the array returned by inst(). */
    at = 0;
    /* ───────────── Map ───────────── */
    setMap(w, h, ht, biome, slag, seed) {
        const gl = this.gl;
        this.mw = w;
        this.mh = h;
        this.ht = ht;
        this.slag = slag;
        this.look = LOOKS[biome];
        this.seed = seed;
        for (const t of [this.hTex, this.macro, this.fowT, this.dec, this.tint, this.airT])
            if (t)
                gl.deleteTexture(t);
        for (const f of [this.macroF, this.decF, this.airF])
            if (f)
                gl.deleteFramebuffer(f);
        for (const c of this.chunks) {
            gl.deleteVertexArray(c.v);
            gl.deleteBuffer(c.b);
        }
        this.chunks = [];
        this.hTex = texture(gl, w + 1, h + 1, { i: gl.R16F, f: gl.RED, t: gl.FLOAT, data: ht });
        const N = w > 150 ? 2048 : 1024;
        this.macro = texture(gl, N, N, { min: gl.LINEAR_MIPMAP_LINEAR });
        this.macroF = target(gl, this.macro);
        this.macroN = N;
        this.bakeMacro();
        this.tint = texture(gl, N, N, { i: gl.RG8, f: gl.RG, min: gl.LINEAR_MIPMAP_LINEAR });
        const tf = target(gl, this.tint), tp = this.use('tint');
        gl.viewport(0, 0, N, N);
        this.tex(0, this.det, tp.u.uDet, gl.TEXTURE_2D_ARRAY);
        gl.uniform2f(tp.u.uMap, w, h);
        this.quad();
        gl.bindTexture(gl.TEXTURE_2D, this.tint);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.deleteFramebuffer(tf);
        this.airT = texture(gl, w * 2, h * 2);
        this.airF = target(gl, this.airT);
        this.fowT = texture(gl, w, h, { i: gl.RG8, f: gl.RG, data: new Uint8Array(w * h * 2) });
        this.decN = this.quality > 1 ? 2048 : 1024;
        this.dec = texture(gl, this.decN, this.decN);
        this.decF = target(gl, this.dec);
        gl.viewport(0, 0, this.decN, this.decN);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        /* Terrain chunks reach a little beyond the playable area */
        if (!this.cix.length)
            for (const st of [1, 2, 4]) {
                const x = [], M = CH * 2, r = M + 1;
                for (let j = 0; j < M; j += st)
                    for (let i = 0; i < M; i += st) {
                        const a = j * r + i, b = a + st, c = a + st * r, d = c + st;
                        if (((i + j) / st) & 1)
                            x.push(a, c, b, b, c, d);
                        else
                            x.push(a, d, b, a, c, d);
                    }
                // Skirt hides cracks between detail levels.
                const sk = r * r, edge = (k, a) => { for (let i = 0; i < M; i += st) {
                    const p = a(i), q = a(i + st), P = sk + k * r + i, Q = P + st;
                    x.push(p, q, P, q, Q, P, p, P, q, q, P, Q);
                } };
                edge(0, i => i);
                edge(1, i => M * r + i);
                edge(2, i => i * r);
                edge(3, i => i * r + M);
                const b = gl.createBuffer();
                gl.bindVertexArray(null);
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(x), gl.STATIC_DRAW);
                this.cix.push({ b, n: x.length });
            }
        for (let z = -CH; z < h + CH; z += CH)
            for (let x = -CH; x < w + CH; x += CH) {
                const v = gl.createVertexArray(), b = gl.createBuffer();
                gl.bindVertexArray(v);
                gl.bindBuffer(gl.ARRAY_BUFFER, b);
                gl.enableVertexAttribArray(0);
                gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
                gl.enableVertexAttribArray(1);
                gl.vertexAttribPointer(1, 4, gl.BYTE, true, 16, 12);
                const c = { v, b, x, z, lo: 0, hi: 0 };
                this.chunks.push(c);
                this.fill(c);
            }
        /* Liquid only where it is needed */
        const lq = [];
        this.hasLiq = false;
        const step = 4;
        for (let z = -16; z < h + 16; z += step)
            for (let x = -16; x < w + 16; x += step) {
                let low = false;
                for (let j = 0; j <= step && !low; j++)
                    for (let i = 0; i <= step; i++)
                        if (this.sample(x + i, z + j) < LIQ_Y + 0.15) {
                            low = true;
                            break;
                        }
                if (!low)
                    continue;
                this.hasLiq = true;
                lq.push(x, z, x, z + step, x + step, z, x + step, z, x, z + step, x + step, z + step);
            }
        this.setLiquid(lq);
        gl.bindVertexArray(null);
        this.part.fill(0);
        for (let i = 0; i < this.pcap; i++)
            this.part[i * PSIZE + 3] = -999;
        this.pLo = 0;
        this.pHi = this.pcap - 1;
        this.splats.n = 0;
    }
    seed = 0;
    macroN = 1024;
    setLiquid(lq) {
        const gl = this.gl;
        if (!this.liqV) {
            this.liqV = gl.createVertexArray();
            this.liqB = gl.createBuffer();
        }
        gl.bindVertexArray(this.liqV);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.liqB);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lq), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        this.liqN = lq.length / 2;
        this.liqA = lq;
    }
    liqB = null;
    liqA = [];
    bakeMacro() {
        const gl = this.gl, p = this.use('macro');
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.macroF);
        gl.viewport(0, 0, this.macroN, this.macroN);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        this.tex(0, this.det, p.u.uDet, gl.TEXTURE_2D_ARRAY);
        this.tex(5, this.hTex, p.u.uH);
        gl.uniform2f(p.u.uMap, this.mw, this.mh);
        this.quad();
        gl.bindTexture(gl.TEXTURE_2D, this.macro);
        gl.generateMipmap(gl.TEXTURE_2D);
    }
    /** Smooth height for drawing. Beyond the edge the land rises into darkness. */
    sample(x, z) {
        const W = this.mw + 1, ht = this.ht;
        const cx = Math.min(this.mw, Math.max(0, x)), cz = Math.min(this.mh, Math.max(0, z));
        const xi = Math.min(this.mw - 1, Math.floor(cx)), zi = Math.min(this.mh - 1, Math.floor(cz)), fx = cx - xi, fz = cz - zi, i = zi * W + xi;
        let v = (ht[i] * (1 - fx) + ht[i + 1] * fx) * (1 - fz) + (ht[i + W] * (1 - fx) + ht[i + W + 1] * fx) * fz;
        const out = Math.max(cx - x, x - cx, 0) + Math.max(cz - z, z - cz, 0);
        if (out > 0)
            v = v < LIQ_Y ? v : v + (vnoise(x * 0.21, z * 0.21, this.seed) - 0.35) * Math.min(3.4, out * 0.5);
        return v;
    }
    fill(c) {
        const gl = this.gl, M = CH * 2, r = M + 1, n = r * r + r * 4, buf = new ArrayBuffer(n * 16), f = new Float32Array(buf), b = new Int8Array(buf);
        const E = r + 2, H = new Float32Array(E * E), X = new Float32Array(E * E), Z = new Float32Array(E * E), s = this.seed;
        for (let j = 0; j < E; j++)
            for (let i = 0; i < E; i++) {
                const x = c.x + (i - 1) / 2, z = c.z + (j - 1) / 2, k = j * E + i;
                let h = this.sample(x, z);
                const gx = this.sample(x + 0.5, z) - this.sample(x - 0.5, z), gz = this.sample(x, z + 0.5) - this.sample(x, z - 0.5), sl = Math.min(1.6, Math.hypot(gx, gz));
                let ox = 0, oz = 0;
                if (sl > 0.42) {
                    // Rough rock faces.
                    const q = Math.min(1, (sl - 0.42) * 1.6);
                    ox = (vnoise(x * 1.7, z * 1.7, s + 1) - 0.5) * 0.75 * q;
                    oz = (vnoise(x * 1.7 + 9, z * 1.7, s + 2) - 0.5) * 0.75 * q;
                    h += (fbm(x * 0.9, z * 0.9, s + 3, 3) - 0.5) * 0.9 * q;
                }
                else if (h > LIQ_Y + 0.2)
                    h += (fbm(x * 0.35, z * 0.35, s + 5, 2) - 0.5) * 0.07;
                H[k] = h;
                X[k] = x + ox;
                Z[k] = z + oz;
            }
        c.lo = 1e9;
        c.hi = -1e9;
        const put = (o, k, dy) => {
            const dx = (H[k + 1] - H[k - 1]) / Math.max(0.2, X[k + 1] - X[k - 1]), dz = (H[k + E] - H[k - E]) / Math.max(0.2, Z[k + E] - Z[k - E]), l = 1 / Math.sqrt(dx * dx + dz * dz + 1);
            f[o * 4] = X[k];
            f[o * 4 + 1] = H[k] + dy;
            f[o * 4 + 2] = Z[k];
            b[o * 16 + 12] = -dx * l * 127;
            b[o * 16 + 13] = l * 127;
            b[o * 16 + 14] = -dz * l * 127;
            if (H[k] < c.lo)
                c.lo = H[k];
            if (H[k] > c.hi)
                c.hi = H[k];
        };
        for (let j = 0; j < r; j++)
            for (let i = 0; i < r; i++)
                put(j * r + i, (j + 1) * E + i + 1, 0);
        for (let i = 0; i < r; i++) {
            put(r * r + i, E + i + 1, -1.2);
            put(r * r + r + i, (M + 1) * E + i + 1, -1.2);
            put(r * r + r * 2 + i, (i + 1) * E + 1, -1.2);
            put(r * r + r * 3 + i, (i + 1) * E + M + 1, -1.2);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, c.b);
        gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    }
    /** Heights changed around a point: refresh geometry, height map and material weights. */
    reshape(x, z, r) {
        const gl = this.gl;
        gl.bindVertexArray(null);
        gl.bindTexture(gl.TEXTURE_2D, this.hTex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.mw + 1, this.mh + 1, gl.RED, gl.FLOAT, this.ht);
        for (const c of this.chunks)
            if (c.x < x + r + 2 && c.x + CH > x - r - 2 && c.z < z + r + 2 && c.z + CH > z - r - 2)
                this.fill(c);
        this.bakeMacro();
        const lq = this.liqA, step = 4, have = new Set();
        for (let i = 0; i < lq.length; i += 12)
            have.add(lq[i] + ',' + lq[i + 1]);
        for (let b = Math.floor((z - r) / step) * step; b < z + r; b += step)
            for (let a = Math.floor((x - r) / step) * step; a < x + r; a += step) {
                if (have.has(a + ',' + b))
                    continue;
                let low = false;
                for (let j = 0; j <= step && !low; j++)
                    for (let i = 0; i <= step; i++)
                        if (this.sample(a + i, b + j) < LIQ_Y + 0.15) {
                            low = true;
                            break;
                        }
                if (low) {
                    this.hasLiq = true;
                    lq.push(a, b, a, b + step, a + step, b, a + step, b, a, b + step, a + step, b + step);
                }
            }
        this.setLiquid(lq);
    }
    fow(d) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.fowT);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.mw, this.mh, gl.RG, gl.UNSIGNED_BYTE, d);
    }
    /* ───────────── Effect queues ───────────── */
    /** Spawn a particle. ty: 0 smoke, 1 fire, 2 glow, 3 spark, 4 shock ring, 5 dust, 6 speck. */
    emit(ty, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, drag = 1, grav = 0, extra = 0, floor = -99, delay = 0) {
        const o = this.pAt * PSIZE, p = this.part;
        p[o] = x;
        p[o + 1] = y;
        p[o + 2] = z;
        p[o + 3] = this.time + delay;
        p[o + 4] = vx;
        p[o + 5] = vy;
        p[o + 6] = vz;
        p[o + 7] = life;
        p[o + 8] = s0;
        p[o + 9] = s1;
        p[o + 10] = drag;
        p[o + 11] = grav;
        p[o + 12] = r;
        p[o + 13] = g;
        p[o + 14] = b;
        p[o + 15] = ty;
        p[o + 16] = Math.random() * 6.28;
        p[o + 17] = (Math.random() - 0.5) * 0.8;
        p[o + 18] = floor;
        p[o + 19] = extra;
        if (this.pAt < this.pLo)
            this.pLo = this.pAt;
        if (this.pAt > this.pHi)
            this.pHi = this.pAt;
        this.pAt = (this.pAt + 1) % this.pcap;
    }
    /** kind: 0 tracer, 1 ray, 2 lightning. */
    beam(x0, y0, z0, x1, y1, z1, w, kind, r, g, b, a) {
        const o = this.beams.room(12), d = this.beams.d;
        d[o] = x0;
        d[o + 1] = y0;
        d[o + 2] = z0;
        d[o + 3] = w;
        d[o + 4] = x1;
        d[o + 5] = y1;
        d[o + 6] = z1;
        d[o + 7] = kind;
        d[o + 8] = r;
        d[o + 9] = g;
        d[o + 10] = b;
        d[o + 11] = a;
    }
    /** kind: 0 ring, 1 light pool, 2 dashed range, 3 cell, 4 ping, 5 arrow. */
    disc(x, z, r, kind, cr, cg, cb, a, width = 0.1, lift = 0.06, rot = 0, seed = 0) {
        const o = this.ground.room(12), d = this.ground.d;
        d[o] = x;
        d[o + 1] = z;
        d[o + 2] = r;
        d[o + 3] = lift;
        d[o + 4] = cr;
        d[o + 5] = cg;
        d[o + 6] = cb;
        d[o + 7] = a;
        d[o + 8] = width;
        d[o + 9] = kind;
        d[o + 10] = seed;
        d[o + 11] = rot;
    }
    /** Permanent mark on the ground: scorch, heat, or a pair of tracks. */
    splat(x, z, r, rot, scorch, heat, track) {
        const o = this.splats.room(8), d = this.splats.d;
        d[o] = x;
        d[o + 1] = z;
        d[o + 2] = r;
        d[o + 3] = rot;
        d[o + 4] = scorch;
        d[o + 5] = heat;
        d[o + 6] = track;
        d[o + 7] = track > 0 ? 1 : 0;
    }
    /** kind: 0 icon, 1 bar, 2 rectangle, 3 plain icon. Pixels of the canvas. */
    sprite(x, y, w, h, kind, r, g, b, a, p1 = 0, p2 = 0) {
        const o = this.over.room(12), d = this.over.d;
        d[o] = x;
        d[o + 1] = y;
        d[o + 2] = w;
        d[o + 3] = h;
        d[o + 4] = r;
        d[o + 5] = g;
        d[o + 6] = b;
        d[o + 7] = a;
        d[o + 8] = kind;
        d[o + 9] = p1;
        d[o + 10] = p2;
        d[o + 11] = 0;
    }
    /* ───────────── Frame ───────────── */
    lit(p, cam, vp) {
        const gl = this.gl, L = this.look, u = p.u;
        gl.uniformMatrix4fv(u.uVP, false, vp);
        if (u.uEye)
            gl.uniform3fv(u.uEye, cam.eye);
        if (u.uSun) {
            const s = L.sun, l = Math.hypot(...s);
            gl.uniform3f(u.uSun, s[0] / l, s[1] / l, s[2] / l);
        }
        if (u.uSunC)
            gl.uniform3fv(u.uSunC, L.sunC);
        if (u.uSkyC)
            gl.uniform3fv(u.uSkyC, L.sky);
        if (u.uGndC)
            gl.uniform3fv(u.uGndC, L.gnd);
        if (u.uFogC)
            gl.uniform3fv(u.uFogC, L.fog);
        if (u.uTime)
            gl.uniform1f(u.uTime, this.time);
        if (u.uShOn)
            gl.uniform1f(u.uShOn, this.shOn ? 1 : 0);
        if (u.uSM)
            gl.uniformMatrix4fv(u.uSM, false, this.shM);
        if (u.uMap)
            gl.uniform2f(u.uMap, this.mw, this.mh);
        if (u.uLiq)
            gl.uniform1f(u.uLiq, LIQ_Y);
        if (u.uSlag)
            gl.uniform1f(u.uSlag, this.slag ? 1 : 0);
        if (u.uC)
            gl.uniform3fv(u.uC, this.pal());
        if (u.uLN) {
            const n = Math.min(this.quality > 1 ? 8 : 4, this.lights.length), a = new Float32Array(32), b = new Float32Array(32);
            for (let i = 0; i < n; i++) {
                const l = this.lights[i];
                a.set([l.x, l.y, l.z, l.r], i * 4);
                b.set([l.c[0] * l.k, l.c[1] * l.k, l.c[2] * l.k, 0], i * 4);
            }
            gl.uniform1i(u.uLN, n);
            gl.uniform4fv(u.uLP, a);
            gl.uniform4fv(u.uLC, b);
        }
        this.tex(0, this.det, u.uDet, gl.TEXTURE_2D_ARRAY);
        this.tex(1, this.shT, u.uShadow);
        this.tex(2, this.fowT, u.uFow);
        this.tex(8, this.airT, u.uAir);
        this.tex(9, this.tint, u.uTint);
        this.tex(3, this.macro, u.uMacro);
        this.tex(4, this.dec, u.uDecal);
        this.tex(5, this.hTex, u.uH);
    }
    palC = null;
    palF = new Float32Array(21);
    pal() {
        if (this.palC !== this.look.c) {
            this.palC = this.look.c;
            this.look.c.forEach((h, i) => this.palF.set(rgb(h), i * 3));
        }
        return this.palF;
    }
    shadowMatrix(cam) {
        const c = cam.corners(), L = this.look.sun, l = Math.hypot(...L), sd = [L[0] / l, L[1] / l, L[2] / l];
        let mx = 0, mz = 0;
        for (const p of c) {
            mx += p.x / 4;
            mz += p.y / 4;
        }
        const v = m4(), P = m4();
        lookAt(v, [mx + sd[0] * 80, sd[1] * 80, mz + sd[2] * 80], [mx, 0, mz], [0, 0, -1]);
        let r = 0;
        for (const p of c)
            for (const h of [0, 6]) {
                const x = v[0] * p.x + v[4] * h + v[8] * p.y + v[12], y = v[1] * p.x + v[5] * h + v[9] * p.y + v[13];
                r = Math.max(r, Math.abs(x), Math.abs(y));
            }
        r = Math.ceil((r + 2) / 4) * 4;
        this.shOn = r < 150 && this.quality > 0;
        // Snap to texels so shadows do not crawl while the camera moves.
        const tx = (2 * r) / 2048, ox = Math.round(v[12] / tx) * tx - v[12], oy = Math.round(v[13] / tx) * tx - v[13];
        v[12] += ox;
        v[13] += oy;
        ortho(P, -r, r, -r, r, 10, 170);
        mul(this.shM, P, v);
    }
    some(cut) { for (const k of this.used)
        if ((k & 1) === cut)
            return true; return false; }
    drawBatches(cut, shadow) {
        const gl = this.gl;
        gl.bindVertexArray(this.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.ins[this.insI]);
        for (const k of this.used) {
            if ((k & 1) !== cut)
                continue;
            const b = this.batch[k], m = k >> 1, n = b.n / INST, g = this.geos[shadow ? this.low[m] : m], o = this.offs[k] * 4;
            for (let i = 0; i < 5; i++)
                gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, INST * 4, o + i * 16);
            gl.drawElementsInstanced(gl.TRIANGLES, g.count, gl.UNSIGNED_INT, g.first * 4, n);
            this.stats.draws++;
            this.stats.tris += (g.count / 3) * n;
        }
    }
    offs = [];
    all = new Float32Array(INST * 256);
    uploadInst() {
        const gl = this.gl;
        let n = 0;
        for (const m of this.used) {
            this.offs[m] = n;
            n += this.batch[m].n;
        }
        if (this.all.length < n)
            this.all = new Float32Array(n * 1.5);
        for (const m of this.used) {
            const b = this.batch[m];
            this.all.set(b.d.subarray(0, b.n), this.offs[m]);
        }
        this.insI = (this.insI + 1) % this.ins.length;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.ins[this.insI]);
        gl.bufferData(gl.ARRAY_BUFFER, this.all.subarray(0, Math.max(n, INST)), gl.DYNAMIC_DRAW);
        this.stats.inst = n / INST;
    }
    quads(v, b, f, per) {
        const gl = this.gl;
        gl.bindVertexArray(v);
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, f.d.subarray(0, f.n), gl.DYNAMIC_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.n / per);
        this.stats.draws++;
    }
    terrainPass(cam, vp, step) {
        const gl = this.gl;
        for (const c of this.chunks) {
            if (!boxIn(vp, c.x - 0.6, c.lo - 1.3, c.z - 0.6, c.x + CH + 0.6, c.hi + 0.3, c.z + CH + 0.6))
                continue;
            gl.bindVertexArray(c.v);
            const x = this.cix[step];
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x.b);
            gl.drawElements(gl.TRIANGLES, x.n, gl.UNSIGNED_SHORT, 0);
            this.stats.draws++;
            this.stats.tris += x.n / 3;
        }
        void cam;
    }
    /** Decal texture upkeep: paint new marks, let heat and tracks fade. */
    decals(dt) {
        const gl = this.gl;
        this.fade += dt;
        const cool = this.fade > 0.16;
        if (!cool && !this.splats.n)
            return;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.decF);
        gl.viewport(0, 0, this.decN, this.decN);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        if (cool) {
            this.fade = 0;
            this.fadeN++;
            const p = this.use('flat');
            gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT);
            gl.blendFunc(gl.ONE, gl.ONE);
            gl.uniform4f(p.u.uCol, this.fadeN % 26 === 0 ? 1.01 / 255 : 0, 2.01 / 255, this.fadeN % 5 === 0 ? 1.01 / 255 : 0, 0);
            this.quad();
            gl.blendEquation(gl.FUNC_ADD);
        }
        if (this.splats.n) {
            const p = this.use('splat');
            gl.blendFunc(gl.ONE, gl.ONE);
            gl.uniform2f(p.u.uMap, this.mw, this.mh);
            this.tex(0, this.det, p.u.uDet, gl.TEXTURE_2D_ARRAY);
            this.quads(this.spV, this.spB, this.splats, 8);
            this.splats.n = 0;
        }
        gl.disable(gl.BLEND);
    }
    fadeN = 0;
    /** Draw the frame. All queues are emptied. */
    render(cam, dt, overlay = true) {
        const gl = this.gl;
        if (gl.isContextLost()) {
            this.lost = true;
            return;
        }
        this.stats.draws = this.stats.tris = 0;
        if (this.gdirty)
            this.uploadGeo();
        this.uploadInst();
        this.decals(dt);
        if (this.pHi >= this.pLo) {
            gl.bindBuffer(gl.ARRAY_BUFFER, this.pb);
            gl.bufferSubData(gl.ARRAY_BUFFER, this.pLo * PSIZE * 4, this.part, this.pLo * PSIZE, (this.pHi - this.pLo + 1) * PSIZE);
            this.pLo = 1e9;
            this.pHi = -1;
        }
        const far = cam.dist > 95 ? 2 : cam.dist > 48 ? 1 : 0;
        if (this.airF) {
            const p = this.use('air');
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.airF);
            gl.viewport(0, 0, this.mw * 2, this.mh * 2);
            gl.disable(gl.BLEND);
            gl.disable(gl.DEPTH_TEST);
            this.tex(0, this.det, p.u.uDet, gl.TEXTURE_2D_ARRAY);
            this.tex(2, this.fowT, p.u.uFow);
            gl.uniform2f(p.u.uMap, this.mw, this.mh);
            gl.uniform1f(p.u.uTime, this.time);
            this.quad();
        }
        /* Shadow map */
        this.shadowMatrix(cam);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);
        if (this.shOn) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF);
            gl.viewport(0, 0, 2048, 2048);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.enable(gl.POLYGON_OFFSET_FILL);
            gl.polygonOffset(1.6, 3);
            const q = this.use('shadowT');
            gl.uniformMatrix4fv(q.u.uVP, false, this.shM);
            this.terrainPass(cam, this.shM, Math.max(1, far));
            for (const [cut, name] of [[0, 'shadow'], [1, 'shadowC']])
                if (this.some(cut)) {
                    const p = this.use(name);
                    gl.uniformMatrix4fv(p.u.uVP, false, this.shM);
                    this.drawBatches(cut, true);
                }
            gl.disable(gl.POLYGON_OFFSET_FILL);
        }
        /* Scene */
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.hdrF);
        gl.viewport(0, 0, this.iw, this.ih);
        const F = this.look.fog;
        gl.clearColor(F[0] * 0.02, F[1] * 0.02, F[2] * 0.02, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
        gl.frontFace(gl.CCW);
        let p;
        for (const [cut, name] of [[0, 'mesh'], [1, 'meshC']])
            if (this.some(cut)) {
                p = this.use(name);
                this.lit(p, cam, cam.vp);
                gl.uniform3fv(p.u.uTeam, TEAM);
                gl.uniform1f(p.u.uFlat, 0);
                this.drawBatches(cut, false);
            }
        gl.disable(gl.CULL_FACE);
        p = this.use('terrain');
        this.lit(p, cam, cam.vp);
        gl.uniform4fv(p.u.uGrid, this.grid);
        this.terrainPass(cam, cam.vp, far);
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        if (this.hasLiq) {
            p = this.use('liquid');
            this.lit(p, cam, cam.vp);
            gl.bindVertexArray(this.liqV);
            gl.drawArrays(gl.TRIANGLES, 0, this.liqN);
            this.stats.draws++;
        }
        if (this.ground.n) {
            p = this.use('ground');
            this.lit(p, cam, cam.vp);
            gl.bindVertexArray(this.grV);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.grB);
            gl.bufferData(gl.ARRAY_BUFFER, this.ground.d.subarray(0, this.ground.n), gl.DYNAMIC_DRAW);
            gl.drawElementsInstanced(gl.TRIANGLES, this.grI, gl.UNSIGNED_SHORT, 0, this.ground.n / 12);
            this.stats.draws++;
            this.ground.n = 0;
        }
        if (this.domes.length) {
            p = this.use('dome');
            gl.uniformMatrix4fv(p.u.uVP, false, cam.vp);
            gl.uniform3fv(p.u.uEye, cam.eye);
            gl.uniform1f(p.u.uTime, this.time);
            gl.bindVertexArray(this.dV);
            for (const d of this.domes) {
                gl.uniform4f(p.u.uD, d.x, d.y, d.z, d.r);
                gl.uniform1f(p.u.uSq, 0.78);
                gl.uniform3fv(p.u.uCol, d.c);
                gl.uniform1f(p.u.uP, d.p);
                gl.uniform4fv(p.u.uHit, d.hits);
                gl.drawElements(gl.TRIANGLES, this.dN, gl.UNSIGNED_SHORT, 0);
                this.stats.draws++;
            }
        }
        if (this.beams.n) {
            p = this.use('beam');
            gl.uniformMatrix4fv(p.u.uVP, false, cam.vp);
            gl.uniform3fv(p.u.uEye, cam.eye);
            gl.uniform1f(p.u.uTime, this.time);
            this.quads(this.bv, this.bb, this.beams, 12);
            this.beams.n = 0;
        }
        p = this.use('part');
        this.lit(p, cam, cam.vp);
        gl.uniform3fv(p.u.uRight, cam.right);
        gl.uniform3fv(p.u.uUp, cam.up);
        gl.uniform3fv(p.u.uWind, this.wind);
        gl.bindVertexArray(this.pv);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.pcap);
        this.stats.draws++;
        // Nobody reads the depth again, so it need not leave the chip.
        gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        /* Bloom */
        p = this.use('down');
        let src = this.hdr, sw = this.iw, sh = this.ih;
        this.bl.forEach((b, i) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
            gl.viewport(0, 0, b.w, b.h);
            this.tex(6, src, p.u.uT);
            gl.uniform2f(p.u.uE, 1 / sw, 1 / sh);
            gl.uniform1f(p.u.uFirst, i === 0 ? 1 : 0);
            this.quad();
            src = b.t;
            sw = b.w;
            sh = b.h;
        });
        p = this.use('up');
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        for (let i = this.bl.length - 1; i > 0; i--) {
            const a = this.bl[i], b = this.bl[i - 1];
            gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
            gl.viewport(0, 0, b.w, b.h);
            this.tex(6, a.t, p.u.uT);
            gl.uniform2f(p.u.uE, 1 / a.w, 1 / a.h);
            gl.uniform1f(p.u.uK, 0.82);
            this.quad();
        }
        gl.disable(gl.BLEND);
        /* Tone mapping and edges */
        p = this.use('comp');
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.ldrF);
        gl.viewport(0, 0, this.iw, this.ih);
        this.tex(6, this.hdr, p.u.uT);
        this.tex(7, this.bl[0]?.t ?? this.hdr, p.u.uB);
        gl.uniform1f(p.u.uExp, this.look.exp);
        gl.uniform1f(p.u.uTime, this.time);
        gl.uniform1f(p.u.uBl, 0.17);
        gl.uniform1f(p.u.uVig, 0.42);
        gl.uniform3fv(p.u.uTint, this.look.tint);
        gl.uniform4f(p.u.uWhite, 1, 0.96, 0.9, this.white);
        this.quad();
        p = this.use('fxaa');
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, this.w, this.h);
        this.tex(6, this.ldr, p.u.uT);
        gl.uniform2f(p.u.uE, 1 / this.iw, 1 / this.ih);
        this.quad();
        if (this.over.n && overlay && this.icons) {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            p = this.use('over');
            gl.uniform2f(p.u.uRes, this.w, this.h);
            this.tex(6, this.icons, p.u.uIcons);
            this.quads(this.ovV, this.ovB, this.over, 12);
            gl.disable(gl.BLEND);
        }
        this.over.n = 0;
        this.clear();
    }
    /** Forget queued instances without drawing. */
    clear() {
        for (const m of this.used)
            this.batch[m].n = 0;
        this.used.length = 0;
        this.domes.length = 0;
        this.lights.length = 0;
    }
    /** Render queued instances on a transparent background and return the pixels, for portraits. */
    portrait(cam, n, out, dx, dy) {
        const gl = this.gl;
        if (this.gdirty)
            this.uploadGeo();
        this.uploadInst();
        const S2 = n * 2, t = texture(gl, S2, S2), d = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, d);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, S2, S2);
        const f = target(gl, t, d);
        gl.viewport(0, 0, S2, S2);
        gl.clearColor(0, 0, 0, 0);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.CULL_FACE);
        gl.frontFace(gl.CCW);
        const p = this.use('mesh'), on = this.shOn, look = this.look;
        this.shOn = false;
        this.look = PORTRAIT;
        this.lit(p, cam, cam.vp);
        gl.uniform3fv(p.u.uTeam, TEAM);
        gl.uniform1f(p.u.uFlat, 1);
        this.drawBatches(0, false);
        this.shOn = on;
        this.look = look;
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.DEPTH_TEST);
        const px = new Uint8Array(S2 * S2 * 4);
        gl.readPixels(0, 0, S2, S2, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.deleteFramebuffer(f);
        gl.deleteTexture(t);
        gl.deleteRenderbuffer(d);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        // Box filter 2x2 and tone map on the processor.
        const im = out.createImageData(n, n);
        for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++) {
                let r = 0, g = 0, b = 0, a = 0;
                for (let j = 0; j < 2; j++)
                    for (let i = 0; i < 2; i++) {
                        const o = ((S2 - 1 - (y * 2 + j)) * S2 + x * 2 + i) * 4;
                        r += px[o];
                        g += px[o + 1];
                        b += px[o + 2];
                        a += px[o + 3];
                    }
                const o = (y * n + x) * 4, k = a ? 255 / a : 0, tone = (v) => 255 * Math.pow(Math.min(1, ((v * k) / 255) * 1.02), 0.62);
                im.data[o] = tone(r);
                im.data[o + 1] = tone(g);
                im.data[o + 2] = tone(b);
                im.data[o + 3] = a / 4;
            }
        out.putImageData(im, dx, dy);
        this.clear();
    }
    setIcons(c) {
        const gl = this.gl;
        this.icons = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.icons);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
}
/** Neutral studio light for unit portraits. */
const PORTRAIT = { ...LOOKS[0], sun: [0.5, 0.75, 0.55], sunC: [2.1, 1.95, 1.7], sky: [0.5, 0.56, 0.62], gnd: [0.3, 0.26, 0.22], fog: [0.3, 0.3, 0.32] };
/** Player colours, then 10 = burnt wreck, 11 = neutral. */
const TEAM = new Float32Array(36);
COLORS.forEach((c, i) => TEAM.set(rgb(c.hex), i * 3));
TEAM.set([0.12, 0.1, 0.09], 30);
TEAM.set([0.62, 0.58, 0.52], 33);
function boxIn(m, x0, y0, z0, x1, y1, z1) {
    let a = 0, b = 0, c = 0, d = 0, e = 0;
    for (let i = 0; i < 8; i++) {
        const x = i & 1 ? x1 : x0, y = i & 2 ? y1 : y0, z = i & 4 ? z1 : z0;
        const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (cx < -w)
            a++;
        if (cx > w)
            b++;
        if (cy < -w)
            c++;
        if (cy > w)
            d++;
        if (w < 0)
            e++;
    }
    return a < 8 && b < 8 && c < 8 && d < 8 && e < 8;
}
export { lin, invert };
