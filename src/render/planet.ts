// The planet of the conquest, drawn by its own small renderer: 42 plates with real landscapes, glowing borders in the colours of their owners,
// towns and capitals, clouds, an atmosphere and stars. The surface is painted once into a cube texture.
import { CELLS, V3, cross, dot } from '../camp/globe.js';

const N = CELLS.length;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp samplerCube;`;
const NOISE = `
float h3(ivec3 p){ uint n=uint(p.x)*1597334677u^uint(p.y)*3812015801u^uint(p.z)*2798796415u; n^=n>>15; n*=2246822519u; n^=n>>13; return float(n&0xffffffu)/16777215.; }
float vn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); ivec3 q=ivec3(i);
  return mix(mix(mix(h3(q),h3(q+ivec3(1,0,0)),f.x),mix(h3(q+ivec3(0,1,0)),h3(q+ivec3(1,1,0)),f.x),f.y),mix(mix(h3(q+ivec3(0,0,1)),h3(q+ivec3(1,0,1)),f.x),mix(h3(q+ivec3(0,1,1)),h3(q+ivec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec3(7.1,3.3,5.7); a*=.5; } return s; }
float ridge(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ float v=1.-abs(vn(p)*2.-1.); s+=a*v*v; p=p*2.1+vec3(3.1,9.2,1.7); a*=.5; } return s; }`;

/** Paints colour and height; blue-green light of what glows by itself is kept in a second picture. */
const BAKE_FS = `${HEAD}
uniform vec3 uX, uY, uZ; uniform vec4 uC[${N}]; uniform int uPass; in vec2 vU; out vec4 o; ${NOISE}
void main(){ vec3 d=normalize(uZ+uX*vU.x+uY*vU.y), ct=d; int b=0; float m=-2.; for(int i=0;i<${N};i++){ float v=dot(d,uC[i].xyz); if(v>m){ m=v; b=int(uC[i].w+.5); ct=uC[i].xyz; } }
  vec3 p=d*6.5; float n=fbm(p*1.3), r=ridge(p*1.15+n), f=fbm(p*6.), g=fbm(p*17.); vec3 c; float h=n*.55+r*.5, w=0., e=0.; float wet=smoothstep(.46,.43,n);
  if(b==0){ float du=.5+.5*sin(p.x*9.+p.y*5.+n*16.); c=mix(vec3(.50,.20,.09),vec3(.83,.46,.20),smoothstep(.25,.8,n*.7+du*.35)); c=mix(c,vec3(.33,.13,.08),smoothstep(.45,.75,r)); h+=du*.05; float l=smoothstep(.405,.385,n), cr=abs(vn(p*7.)-.5)*2.; e=l*(.30+.75*smoothstep(.45,.0,cr))*.8; c=mix(c,vec3(.13,.05,.035),l); h=mix(h,.3,l); }
  else if(b==1){ c=mix(vec3(.13,.12,.13),vec3(.36,.33,.32),n*.7+f*.4); c=mix(c,vec3(.08,.07,.08),smoothstep(.4,.7,r)); float k=smoothstep(.055,.0,abs(vn(p*3.2+f)-.5))*smoothstep(.52,.4,n+r*.2); float l=smoothstep(.40,.37,n), cr=abs(vn(p*7.)-.5)*2.; e=max(k*.8,l*(.32+.75*smoothstep(.45,.0,cr))*.8); c=mix(c,vec3(.1,.03,.02),max(k,l)); }
  else if(b==2){ c=mix(vec3(.74,.72,.68),vec3(.95,.93,.88),f); c*=1.-.16*smoothstep(.05,.0,abs(vn(p*5.)-.5)); w=wet; c=mix(c,vec3(.24,.50,.58),w); h=mix(h*.5,.24,w); }
  else if(b==3){ c=mix(vec3(.66,.78,.88),vec3(.96,.98,1.),smoothstep(.25,.7,n+f*.2)); c=mix(c,vec3(.36,.44,.52),smoothstep(.52,.78,r)*.8); w=wet; c=mix(c,vec3(.13,.29,.42),w*.85); h=mix(h,.24,w); }
  else if(b==4){ c=mix(vec3(.10,.24,.09),vec3(.33,.46,.14),smoothstep(.3,.75,f*.6+g*.5)); c=mix(c,vec3(.36,.29,.20),smoothstep(.52,.75,r)); w=smoothstep(.42,.40,n); c=mix(c,vec3(.07,.26,.30),w); h=mix(h+f*.12,.26,w); }
  else if(b==5){ vec3 q=p*9., tu=normalize(cross(vec3(.13,1.,.21),ct)), tv=cross(ct,tu); vec2 u=vec2(dot(q,tu*.86+tv*.5),dot(q,tv*.86-tu*.5)); vec2 k=abs(fract(u)-.5); float st=smoothstep(.40,.46,max(k.x,k.y)), bl=h3(ivec3(floor(u.x),floor(u.y),3)); c=mix(vec3(.30,.29,.28)*(.65+.6*bl),vec3(.16,.15,.15),st); c=mix(c,vec3(.42,.35,.27),smoothstep(.5,.72,n+.1)); e=(1.-st)*step(.74,bl)*step(.45,vn(q*3.))*.34*smoothstep(.62,.40,n); h=.3+bl*.32*(1.-st); w=smoothstep(.39,.37,n); c=mix(c,vec3(.12,.22,.24),w); e*=1.-w; h=mix(h,.26,w); }
  else if(b==6){ c=mix(vec3(.28,.27,.11),vec3(.56,.52,.20),f); w=smoothstep(.50,.46,n); c=mix(c,vec3(.55,.68,.08),w); e=w*.16; h=mix(h*.7,.26,w); c=mix(c,vec3(.18,.16,.09),smoothstep(.5,.8,g)*.5*(1.-w)); }
  else { c=mix(vec3(.80,.68,.44),vec3(.40,.52,.22),smoothstep(.54,.62,n+f*.1)); w=smoothstep(.535,.52,n); float sh=smoothstep(.50,.53,n)*w; c=mix(c,mix(vec3(.05,.27,.42),vec3(.18,.62,.62),sh),w); h=mix(h,.26,w); }
  c*=.82+.36*g; if(uPass==0) o=vec4(c,h); else o=vec4(e,w,0.,1.); }`;
const QUAD_VS = `${HEAD} out vec2 vU; void main(){ vU=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.; gl_Position=vec4(vU,0,1); }`;

const LAND_VS = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aI;
uniform mat3 uR; uniform vec4 uV; uniform vec2 uS; uniform vec4 uA[${N}], uB[${N}]; out vec3 vL, vN, vP; out vec4 vA, vB; out float vE;
void main(){ int i=int(aI.x+.5); vA=uA[i]; vB=uB[i]; vE=aI.y; float up=.018*vB.y; vec3 q=aP*(1.+up); vL=aP; vN=uR*aN; vP=uR*q; float w=uV.x-vP.z; gl_Position=vec4(vP.x*uV.y/uV.z+uS.x*w,vP.y*uV.y+uS.y*w,((w-.1)/(uV.x+2.)*2.-1.)*w,w); }`;
const LAND_FS = `${HEAD}
in vec3 vL, vN, vP; in vec4 vA, vB; in float vE; out vec4 o; uniform samplerCube uT, uE; uniform float uTime; uniform vec4 uV; ${NOISE}
void main(){ vec3 d=normalize(vL), n=normalize(vN), v=normalize(vec3(0,0,uV.x)-vP); vec4 t=texture(uT,d); vec2 e2=texture(uE,d).rg;
  // Slope of the painted height, seen from two sides, bends the light.
  vec3 tx=normalize(cross(vec3(.13,1.,.21),d)), ty=cross(d,tx); float k=.012, hx=texture(uT,normalize(d+tx*k)).a-t.a, hy=texture(uT,normalize(d+ty*k)).a-t.a;
  vec3 up=normalize(vP), rx=normalize(cross(vec3(0,1,.001),up)), ry=cross(up,rx); n=normalize(n-(rx*dot(vec2(hx,hy),vec2(.8,.6))+ry*dot(vec2(hx,hy),vec2(-.6,.8)))*5.*(1.-e2.g));
  vec3 L=normalize(vec3(-.52,.62,.60)); float df=dot(n,L), day=smoothstep(-.18,.35,dot(up,L)); float li=max(df,0.)*1.75+.10;
  vec3 c=t.rgb*t.rgb*1.15; c=mix(c,c*.5+vA.rgb*.20,.42*vB.x);
  // Clouds drift over everything and throw a shadow.
  vec3 cp=d*3.1+vec3(uTime*.012,0.,uTime*.007); float cl=smoothstep(.54,.80,vn(cp)*.55+vn(cp*2.3+1.7)*.3+vn(cp*5.1)*.2)*.62;
  c*=1.-cl*.55; vec3 col=c*(vec3(1.,.95,.86)*li+vec3(.10,.13,.20)*(.5+.5*n.y));
  vec3 H=normalize(L+v); col+=vec3(1.,.93,.8)*pow(max(dot(normalize(mix(n,up,.8)),H),0.),70.)*e2.g*1.4*day;
  col+=mix(vec3(1.,.13,.015),vec3(1.,.42,.08),e2.r)*e2.r*(1.5+.3*sin(uTime*1.6+d.x*40.+d.y*31.))*mix(1.15,.8,day);
  col=mix(col,vec3(.93,.95,1.)*(.13+li*.62),cl*day);
  // Borders: dark groove, then a band of light in the colour of the owner.
  float ed=vE; float band=smoothstep(.035,.06,ed)*smoothstep(.155,.075,ed); float glow=smoothstep(.34,.05,ed)*.20; col*=smoothstep(.0,.045,ed)*.86+.14;
  float pul=.5+.5*sin(uTime*3.4);
  col*=1.-vB.x*(band*.7+smoothstep(.30,.04,ed)*.35); col+=vA.rgb*(band*(1.7*vB.x)+glow*1.5*vB.x)*(.75+.25*day); col+=vec3(1.,.86,.5)*band*vB.z*(.35+.5*pul);
  col=mix(col,vec3(1.,.10,.03)*(.12+dot(col,vec3(.5))),vB.w*(.22+.3*pul)); col+=vec3(1.6,.25,.1)*band*vB.w*(.6+.8*pul);
  float s2=smoothstep(.0,.03,ed)*smoothstep(.115,.07,ed); col=mix(col,vec3(1.5,1.42,1.2),s2*vB.y); col*=1.+.12*vB.y;
  float rim=pow(1.-max(dot(up,v),0.),3.); col=mix(col,vec3(.32,.55,.95)*(.12+1.0*day),clamp(rim*.85,0.,.8));
  col=col/(1.+col*.42)*1.24; o=vec4(pow(max(col,0.),vec3(1./2.1)),1.); }`;

const TOWN_VS = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; uniform mat3 uR; uniform vec4 uV; uniform vec2 uS; out vec3 vN, vP, vO; out vec4 vC;
void main(){ vN=uR*aN; vP=uR*aP; vO=aP; vC=aC; float w=uV.x-vP.z; gl_Position=vec4(vP.x*uV.y/uV.z+uS.x*w,vP.y*uV.y+uS.y*w,((w-.1)/(uV.x+2.)*2.-1.)*w,w); }`;
const TOWN_FS = `${HEAD}
in vec3 vN, vP, vO; in vec4 vC; out vec4 o; uniform float uTime; uniform vec4 uV;
void main(){ vec3 n=normalize(vN), L=normalize(vec3(-.52,.62,.60)), v=normalize(vec3(0,0,uV.x)-vP), H=normalize(L+v); float day=smoothstep(-.18,.35,dot(normalize(vP),L)); vec3 c=vC.rgb*vC.rgb;
  vec3 col=c*(max(dot(n,L),0.)*1.8+.16+.12*n.y)+vec3(1.,.9,.7)*pow(max(dot(n,H),0.),40.)*.35*day; col+=vC.rgb*vC.a*(1.4+.3*sin(uTime*2.3+vO.x*50.)); float rim=pow(1.-max(dot(normalize(vP),v),0.),3.); col=mix(col,vec3(.32,.55,.95)*(.12+day),clamp(rim*.6,0.,.6));
  col=col/(1.+col*.42)*1.24; o=vec4(pow(max(col,0.),vec3(1./2.1)),1.); }`;

/** Stars, a faint river of gas and the light of the atmosphere around the disc. */
const SKY_FS = `${HEAD}
in vec2 vU; out vec4 o; uniform vec4 uV; uniform vec2 uS; uniform float uTime, uPx; uniform vec2 uYP; ${NOISE}
void main(){ vec2 q=(vU-uS)*vec2(uV.z,1.); vec3 d=normalize(vec3(q,-uV.y)); float cy=cos(uYP.x*.35), sy=sin(uYP.x*.35), cp=cos(uYP.y*.35), sp=sin(uYP.y*.35); d.yz=mat2(cp,-sp,sp,cp)*d.yz; d.xz=mat2(cy,-sy,sy,cy)*d.xz;
  vec3 c=vec3(.012,.013,.022); float g=vn(d*2.6+4.)*.6+vn(d*6.)*.4; c+=vec3(.11,.045,.03)*smoothstep(.42,.85,g)*.8+vec3(.02,.035,.075)*smoothstep(.45,.9,vn(d*3.4+9.));
  for(int l=0;l<2;l++){ float S=l==0?70.:150.; vec3 p=d*S; ivec3 i=ivec3(floor(p)); float r=h3(i); if(r>.985){ vec3 f=fract(p)-.5; float s=(r-.985)/.015; c+=mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h3(i+7))*smoothstep(.34*(l==0?1.:1.3),.0,length(f))*(.25+s)*(.75+.25*sin(uTime*(1.+s*2.)+r*900.)); } }
  // Radius of the disc in these units.
  float R=uV.y/sqrt(uV.x*uV.x-1.), l=length(q), a=(l-R)/R; vec2 u=q/max(l,1e-4); float sun=.5+.5*dot(u,normalize(vec2(-.52,.62))); float at=exp(-max(a,0.)*13.)*step(-.02,a); c+=vec3(.26,.50,.98)*at*(.16+1.05*sun*sun)+vec3(.9,.45,.25)*exp(-max(a,0.)*30.)*step(-.02,a)*sun*.25;
  o=vec4(pow(c,vec3(1./2.1)),1.); }`;

export interface CellLook { /** Colour of the owner as 0xrrggbb, or -1 for nobody. */ hex: number; race: number; capital: boolean; can: boolean; threat: boolean; /** Pylons of great rewards around his own capital: colour of the way and the place in the ring, 0 to 15. */ pylons?: readonly { hex: number; slot: number }[] }

const lin = (h: number): V3 => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map(v => Math.pow(v, 2.2)) as unknown as V3;
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], plus = (...a: V3[]): V3 => a.reduce((s, q) => [s[0] + q[0], s[1] + q[1], s[2] + q[2]] as V3), unit = (a: V3): V3 => scale(a, 1 / (Math.hypot(...a) || 1));

export class Globe {
  /** Which side of the planet looks at us, and how close we are. */
  yaw = 0; pitch = 0.25; zoom = 1;
  private vy = 0; private vp = 0; private goal: { y: number; p: number } | null = null;
  /** Middle of the free part of the screen, in clip space, and how much of the height the disc takes. */
  sx = 0; sy = 0; fit = 0.8;
  sel = -1; hover = -1;
  private gl: WebGL2RenderingContext;
  private land: { p: WebGLProgram; vao: WebGLVertexArrayObject; n: number }; private town: { p: WebGLProgram; vao: WebGLVertexArrayObject; b: WebGLBuffer; n: number }; private sky: WebGLProgram;
  private tex: WebGLTexture; private etex: WebGLTexture;
  private look: CellLook[] = [];
  private lift = new Float32Array(N);
  private loc = new Map<string, WebGLUniformLocation | null>();
  time = 0;
  dead = false;

  constructor(readonly cv: HTMLCanvasElement, biomes: readonly number[], size = 768) {
    const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    this.land = { p: this.prog(LAND_VS, LAND_FS), ...this.plates() };
    const vao = gl.createVertexArray()!, b = gl.createBuffer()!;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    for (const [i, k, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]] as const) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 40, o); }
    this.town = { p: this.prog(TOWN_VS, TOWN_FS), vao, b, n: 0 };
    this.sky = this.prog(QUAD_VS, SKY_FS);
    [this.tex, this.etex] = this.paint(biomes, size);
  }
  private prog(vs: string, fs: string): WebGLProgram {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const q = gl.createShader(t)!; gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(q)); }
    gl.linkProgram(p);
    return p;
  }
  private u(p: WebGLProgram, n: string): WebGLUniformLocation | null { const k = n + (p === this.land.p ? 'l' : p === this.town?.p ? 't' : p === this.sky ? 's' : 'b'); if (!this.loc.has(k)) this.loc.set(k, this.gl.getUniformLocation(p, n)); return this.loc.get(k)!; }

  /** Every territory as a plate with a slanted edge, fine enough to be round. */
  private plates(): { vao: WebGLVertexArrayObject; n: number } {
    const gl = this.gl, V: number[] = [], I: number[] = [], SEG = 8, F = [[1, 0.982, 0], [0.955, 0.998, 0.05], [0.9, 1.003, 0.11], [0.7, 1.003, 0.3], [0.45, 1.003, 0.55], [0.2, 1.003, 0.8]] as const;
    CELLS.forEach((c, id) => {
      const n = c.ring.length * SEG, o = V.length / 8, rim: V3[] = [];
      for (let i = 0; i < c.ring.length; i++) { const a = c.ring[i], b = c.ring[(i + 1) % c.ring.length]; for (let j = 0; j < SEG; j++) rim.push(unit(plus(scale(a, 1 - j / SEG), scale(b, j / SEG)))); }
      F.forEach(([f, r, e], k) => rim.forEach(q => { const d = unit(plus(scale(q, f), scale(c.c, 1 - f))), out = unit(plus(q, scale(c.c, -dot(q, c.c)))), m = k === 0 ? unit(plus(d, scale(out, 1.5))) : k === 1 ? unit(plus(d, scale(out, 0.6))) : d; V.push(...scale(d, r), ...m, id, e); }));
      V.push(...scale(c.c, 1.003), ...c.c, id, 1);
      const mid = o + F.length * n;
      for (let k = 0; k + 1 < F.length; k++) for (let i = 0; i < n; i++) { const a = o + k * n + i, b = o + k * n + ((i + 1) % n), p = a + n, q = b + n; I.push(a, b, q, a, q, p); }
      for (let i = 0; i < n; i++) I.push(o + (F.length - 1) * n + i, o + (F.length - 1) * n + ((i + 1) % n), mid);
    });
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    for (const [i, k, of] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]] as const) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, of); }
    return { vao, n: I.length };
  }

  private paint(biomes: readonly number[], S: number): [WebGLTexture, WebGLTexture] {
    const gl = this.gl, p = this.prog(QUAD_VS, BAKE_FS), fb = gl.createFramebuffer(), U = (n: string): WebGLUniformLocation | null => gl.getUniformLocation(p, n);
    gl.useProgram(p);
    gl.uniform4fv(U('uC'), new Float32Array(CELLS.flatMap((c, i) => [...c.c, biomes[i]])));
    gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    const D: [V3, V3, V3][] = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]];
    const out = [0, 1].map(pass => {
      const t = gl.createTexture()!, s = pass ? S / 2 : S;
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
      for (let f = 0; f < 6; f++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGBA8, s, s, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, s, s); gl.uniform1i(U('uPass'), pass);
      for (let f = 0; f < 6; f++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, t, 0); gl.uniform3fv(U('uX'), D[f][0]); gl.uniform3fv(U('uY'), D[f][1]); gl.uniform3fv(U('uZ'), D[f][2]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteProgram(p);
    return [out[0], out[1]];
  }

  /* ───────────── Towns ───────────── */

  set(look: readonly CellLook[]): void { this.look = [...look]; this.towns(); }
  /** The pylon in this place grows out of the ground. */
  raise(slot: number): void { this.up = { slot, t: 0 }; }
  private up: { slot: number; t: number } | null = null;
  private towns(): void {
    const V: number[] = [], gl = this.gl;
    this.look.forEach((q, i) => {
      if (q.hex < 0) return;
      const c = CELLS[i].c, u = unit(cross(Math.abs(c[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], c)), v = cross(c, u), own = lin(q.hex).map(x => Math.pow(x, 1 / 2)) as unknown as V3;
      /** Prism or cone standing on the ground at (x, y) of the plate; `lean` tilts it, `g` makes it glow. */
      const post = (x: number, y: number, r0: number, r1: number, h0: number, h1: number, n: number, col: V3, g = 0, turn = 0, lx = 0, ly = 0): void => {
        const at = (a: number, r: number, h: number): V3 => { const X = x + Math.cos(a) * r + lx * h, Y = y + Math.sin(a) * r + ly * h; return scale(unit(plus(c, scale(u, X), scale(v, Y))), 1.002 + h); };
        const tri = (a: V3, b: V3, d: V3): void => { const m = unit(cross(plus(b, scale(a, -1)), plus(d, scale(a, -1)))); for (const p of [a, b, d]) V.push(...p, ...m, ...col, g); };
        for (let k = 0; k < n; k++) {
          const a = turn + (k / n) * 6.2832, b = turn + ((k + 1) / n) * 6.2832, A = at(a, r0, h0), B = at(b, r0, h0), C = at(b, r1, h1), D = at(a, r1, h1);
          tri(A, B, C); if (r1 > 0.0005) { tri(A, C, D); tri(D, C, at(0, 0, h1)); }
        }
      };
      const s = i * 1.7, big = q.capital, R = (k: number): number => ((Math.sin(s * 13.7 + k * 78.2) * 43758.5) % 1 + 1) % 1;
      const dark: V3 = [0.32, 0.31, 0.32], K = big ? 1.55 : 0.72, spot = big ? [[0, 0]] : [[(R(1) - 0.5) * 0.1, (R(2) - 0.5) * 0.1]], [ox, oy] = spot[0];
      if (big) {
        // A walled city: ramp, a ring of light in the colour of its people, and houses along the wall.
        const n = q.race === 2 ? 6 : q.race === 3 ? 8 : 16, stone: V3 = q.race === 1 ? [0.62, 0.45, 0.24] : q.race === 2 ? [0.36, 0.38, 0.48] : q.race === 3 ? [0.40, 0.30, 0.24] : [0.40, 0.40, 0.41];
        post(0, 0, 0.142, 0.126, -0.006, 0.010, n, stone.map(v => v * 0.72) as unknown as V3, 0, 0.3); post(0, 0, 0.124, 0.121, 0.010, 0.0145, n, own, 0.55, 0.3); post(0, 0, 0.115, 0.113, 0.0145, 0.018, n, stone, 0, 0.3);
        for (let k = 0; k < 13; k++) { const a = (k / 13) * 6.283 + s, r = 0.098, w = 0.007 + 0.004 * R(k), t = 0.012 + 0.020 * R(k + 20); post(Math.cos(a) * r, Math.sin(a) * r, w, w * (q.race === 2 ? 0.6 : 0.9), 0.018, 0.018 + t, q.race === 1 ? 7 : 4, R(k + 40) < 0.4 ? own : stone.map(v => v * 1.15) as unknown as V3, 0, a + 0.785); post(Math.cos(a) * r, Math.sin(a) * r, w * 0.55, w * 0.4, 0.018 + t, 0.0215 + t, 4, [1, 0.78, 0.42], 0.8, a); }
      }
      // Every great reward is a pylon in front of the walls, taller with each step of its way.
      for (const o of q.pylons ?? []) {
        const e = this.up?.slot === o.slot ? Math.min(1, this.up.t / 1.1) : 1, k = 1 - (1 - e) ** 3, a = 0.35 + (o.slot / 16) * 6.283, r = 0.182, x = Math.cos(a) * r, y = Math.sin(a) * r, st = o.slot % 4, h = (0.066 + 0.027 * st) * k, w = 0.0125 + 0.0018 * st, col = lin(o.hex).map(v => Math.pow(v * 0.82, 0.62)) as unknown as V3;
        post(x, y, w * 1.75, w * 1.5, -0.004, 0.007, 6, [0.42, 0.42, 0.43], 0, a); post(x, y, w * 1.42, w * 1.38, 0.007, 0.0098, 6, col, 0.4, a);
        if (h < 0.004) continue;
        post(x, y, w, w * 0.62, 0.0098, h, 4, dark, 0, a); post(x, y, w * 1.05, w * 1.05, h, h + 0.004, 4, [0.5, 0.5, 0.52], 0, a); post(x, y, w * 0.5, w * 1.3, h + 0.004, h + 0.021, 6, col, 0.28, a); post(x, y, w * 1.3, 0, h + 0.021, h + 0.05 + 0.006 * st, 6, col, 0.42, a);
      }
      if (q.race === 0) {
        post(ox, oy, 0.040 * K, 0.034 * K, 0, 0.040 * K, 4, own, 0, 0.785 + s); post(ox, oy, 0.026 * K, 0.018 * K, 0.040 * K, 0.066 * K, 4, own, 0, 0.785 + s); post(ox, oy, 0.013 * K, 0.0, 0.066 * K, 0.1 * K, 4, [1, 0.6, 0.2], 0.7, s);
        for (let k = 0; k < (big ? 5 : 2); k++) { const a = s + (k / (big ? 5 : 2)) * 6.28, r = 0.058 * K; post(ox + Math.cos(a) * r, oy + Math.sin(a) * r, 0.009 * K, 0.007 * K, 0, (0.05 + 0.03 * R(k)) * K, 7, dark); post(ox + Math.cos(a) * r, oy + Math.sin(a) * r, 0.0075 * K, 0.006 * K, (0.05 + 0.03 * R(k)) * K, (0.054 + 0.03 * R(k)) * K, 7, [1, 0.45, 0.12], 1); }
      } else if (q.race === 1) {
        const wax: V3 = [0.86, 0.60, 0.24];
        for (let k = 0; k < 4; k++) post(ox, oy, (0.046 - k * 0.009) * K, (0.050 - k * 0.012) * K, k * 0.019 * K, (k + 1) * 0.019 * K, 9, k % 2 ? own : wax, 0, k * 0.3); post(ox, oy, 0.013 * K, 0.004, 0.076 * K, 0.088 * K, 7, [1, 0.75, 0.2], 0.9);
        for (let k = 0; k < (big ? 6 : 3); k++) { const a = s + k * (big ? 1.05 : 2.1), r = (0.066 + 0.014 * R(k)) * K, z = 0.013 + 0.007 * R(k + 9); post(ox + Math.cos(a) * r, oy + Math.sin(a) * r, z * K, z * 0.5 * K, 0, 0.028 * K, 7, k % 2 ? wax : own); post(ox + Math.cos(a) * r, oy + Math.sin(a) * r, z * 0.5 * K, 0, 0.028 * K, 0.045 * K, 6, [0.9, 0.8, 0.6]); }
      } else if (q.race === 2) {
        post(ox, oy, 0.018 * K, 0.022 * K, 0, 0.085 * K, 6, own, 0.35); post(ox, oy, 0.022 * K, 0, 0.085 * K, 0.132 * K, 6, own, 0.6);
        for (let k = 0; k < (big ? 7 : 3); k++) { const a = s + k * (big ? 0.9 : 2.1), r = 0.036 * K, h = (0.04 + 0.035 * R(k)) * K, l = 0.35; post(ox + Math.cos(a) * r, oy + Math.sin(a) * r, 0.010 * K, 0.012 * K, 0, h, 5, own, 0.25, 0, Math.cos(a) * l, Math.sin(a) * l); post(ox + Math.cos(a) * r, oy + Math.sin(a) * r, 0.012 * K, 0, h, h * 1.5, 5, [0.9, 0.95, 1], 0.4, 0, Math.cos(a) * l, Math.sin(a) * l); }
      } else {
        const rust: V3 = [0.52, 0.30, 0.19];
        let z = 0; for (let k = 0; k < (big ? 6 : 4); k++) { const w = (0.036 - k * 0.0045) * (0.8 + 0.4 * R(k)) * K, d = 0.019 * K; post(ox + (R(k + 3) - 0.5) * 0.014, oy + (R(k + 5) - 0.5) * 0.014, w, w * 0.94, z, z + d, 4, k % 3 === 1 ? own : rust, 0, R(k) * 3); z += d; } post(ox, oy, 0.006 * K, 0, z, z + 0.045 * K, 4, [0.75, 0.7, 0.58]); post(ox, oy, 0.012 * K, 0.010 * K, z, z + 0.007 * K, 6, [0.3, 1, 0.5], 1);
        for (let k = 0; k < (big ? 6 : 3); k++) { const a = s + k * (big ? 1.05 : 2.1), r = 0.062 * K; post(ox + Math.cos(a) * r, oy + Math.sin(a) * r, 0.013 * K, 0.012 * K, 0, (0.012 + 0.014 * R(k)) * K, 4, k % 2 ? rust : own, 0, R(k) * 3); post(ox + Math.cos(a) * r, oy + Math.sin(a) * r, 0.004 * K, 0, 0, 0.05 * K, 4, [0.7, 0.66, 0.55], 0, 0, Math.cos(a) * 0.5, Math.sin(a) * 0.5); }
      }
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.town.b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.DYNAMIC_DRAW);
    this.town.n = V.length / 10;
  }

  /* ───────────── View ───────────── */

  private get dist(): number { return 3.6; }
  /** Focal length so that the disc fills the wished share of the height, or of the width when that is smaller. */
  private get focal(): number { const a = this.cv.width / Math.max(1, this.cv.height); return this.fit * this.zoom * Math.min(1, a) * Math.sqrt(this.dist * this.dist - 1); }
  private mat(): number[] {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    // Turn around the axis of the planet, then tilt towards the viewer. Rows:
    return [cy, 0, sy, sp * sy, cp, -sp * cy, -cp * sy, sp, cp * cy];
  }
  private turn(p: V3): V3 { const m = this.mat(); return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]]; }
  /** Place on the canvas in CSS pixels, and whether it faces us. */
  project(p: V3, w: number, h: number): { x: number; y: number; k: number; /** How much it faces us: 1 in the middle, 0.28 on the edge. */ z: number; front: boolean } {
    const q = this.turn(p), z = this.dist - q[2], f = this.focal, a = w / h, l = Math.hypot(...p);
    return { x: ((q[0] * f / a / z + this.sx) * 0.5 + 0.5) * w, y: (0.5 - (q[1] * f / z + this.sy) * 0.5) * h, k: (f / z) * 0.5 * h, z: q[2] / l, front: q[2] / l > 1.12 / this.dist };
  }
  /** The territory under a pixel, or -1. */
  pick(x: number, y: number, w: number, h: number): number {
    const f = this.focal, a = w / h, dx = ((x / w) * 2 - 1 - this.sx) * a / f, dy = (1 - (y / h) * 2 - this.sy) / f, D = this.dist;
    // Ray from (0, 0, D) in the direction (dx, dy, -1) against the unit ball.
    const A = dx * dx + dy * dy + 1, B = -D, C = D * D - 1, q = B * B - A * C;
    if (q < 0) return -1;
    const t = (-B - Math.sqrt(q)) / A, p: V3 = [dx * t, dy * t, D - t], m = this.mat(), o: V3 = [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]];
    let b = -1, bv = -2;
    CELLS.forEach((c, i) => { const v = dot(c.c, o); if (v > bv) { bv = v; b = i; } });
    return b;
  }
  /** Drag by pixels. */
  drag(dx: number, dy: number, h: number, dt: number): void { const k = 2 / (this.focal / (this.dist - 1) * h); this.goal = null; this.yaw += dx * k; this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch + dy * k)); const q = 1 / Math.max(0.008, dt); this.vy = this.vy * 0.6 + dx * k * q * 0.4; this.vp = this.vp * 0.6 + dy * k * q * 0.4; }
  hold(): void { this.vy = this.vp = 0; this.goal = null; }
  /** Turn a little by a key. */
  nudge(y: number, p: number): void { const g = this.goal ?? { y: this.yaw, p: this.pitch }; this.goal = { y: g.y + y, p: Math.max(-1.35, Math.min(1.35, g.p + p)) }; this.vy = this.vp = 0; }
  /** Turn this territory towards the viewer. */
  face(i: number, now = false): void {
    const c = CELLS[i].c;
    let y = Math.atan2(-c[0], c[2]);
    while (y - this.yaw > Math.PI) y -= Math.PI * 2;
    while (y - this.yaw < -Math.PI) y += Math.PI * 2;
    // A little above the middle, so that its buildings are seen from the side.
    const p = Math.max(-1.25, Math.min(1.2, Math.asin(c[1]) - 0.2));
    this.vy = this.vp = 0;
    if (now) { this.yaw = y; this.pitch = p; this.goal = null; } else this.goal = { y, p };
  }
  get busy(): boolean { return this.goal !== null || Math.abs(this.vy) + Math.abs(this.vp) > 0.02; }

  draw(dt: number, spin = 0): void {
    if (this.dead) return;
    const { gl } = this, W = this.cv.width, H = this.cv.height;
    this.time += dt;
    if (this.up) { this.up.t += dt; this.towns(); if (this.up.t > 1.2) this.up = null; }
    if (this.goal) { const k = 1 - Math.exp(-dt * 5.5), g = this.goal; this.yaw += (g.y - this.yaw) * k; this.pitch += (g.p - this.pitch) * k; if (Math.abs(g.y - this.yaw) + Math.abs(g.p - this.pitch) < 0.002) this.goal = null; }
    else { const f = Math.exp(-dt * 2.6); this.yaw += (this.vy + spin) * dt; this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch + this.vp * dt)); this.vy *= f; this.vp *= f; }
    for (let i = 0; i < N; i++) { const t = i === this.sel ? 1 : i === this.hover ? 0.4 : 0; this.lift[i] += (t - this.lift[i]) * Math.min(1, dt * 11); }
    const V = [this.dist, this.focal, W / Math.max(1, H), 0], m = this.mat();
    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.useProgram(this.sky); gl.bindVertexArray(null);
    gl.uniform4fv(this.u(this.sky, 'uV'), V); gl.uniform2f(this.u(this.sky, 'uS'), this.sx, this.sy); gl.uniform1f(this.u(this.sky, 'uTime'), this.time); gl.uniform2f(this.u(this.sky, 'uYP'), this.yaw, this.pitch);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT);
    const A = new Float32Array(N * 4), B = new Float32Array(N * 4);
    this.look.forEach((q, i) => { const c = q.hex < 0 ? [0.5, 0.5, 0.5] : lin(q.hex); A.set([c[0], c[1], c[2], 0], i * 4); B.set([q.hex < 0 ? 0 : 1, this.lift[i], q.can ? 1 : 0, q.threat ? 1 : 0], i * 4); });
    for (const o of [this.land, this.town]) {
      if (!o.n) continue;
      gl.useProgram(o.p); gl.bindVertexArray(o.vao);
      gl.uniformMatrix3fv(this.u(o.p, 'uR'), true, m); gl.uniform4fv(this.u(o.p, 'uV'), V); gl.uniform2f(this.u(o.p, 'uS'), this.sx, this.sy); gl.uniform1f(this.u(o.p, 'uTime'), this.time);
      if (o === this.land) {
        gl.uniform4fv(this.u(o.p, 'uA'), A); gl.uniform4fv(this.u(o.p, 'uB'), B);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.tex); gl.uniform1i(this.u(o.p, 'uT'), 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.etex); gl.uniform1i(this.u(o.p, 'uE'), 1);
        gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_SHORT, 0);
      } else gl.drawArrays(gl.TRIANGLES, 0, o.n);
    }
  }
  /** Give the graphics card everything back. */
  dispose(): void { this.dead = true; this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
