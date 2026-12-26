// All GLSL. Colours are authored in sRGB and squared into (approximately) linear light.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow; precision highp sampler2DArray;
`;

/** What hangs over the map at one place: r visible now, g explored, b sunlight between the clouds. Redrawn small every frame by AIR_FS. */
const AIR = `
uniform float uTime;
uniform sampler2D uAir;
uniform vec2 uMap;
uniform sampler2DArray uDet;
vec4 air4(vec2 p){ vec2 q=p/uMap; vec4 a=textureLod(uAir,q,0.); if(q.x<0.||q.y<0.||q.x>1.||q.y>1.){ a.r=0.; a.a=.5; } a.b=.62+.44*a.b; return a; }
vec3 air(vec2 p){ return air4(p).rgb; }
`;
export const AIR_FS = `${HEAD}
in vec2 vU; out vec4 o; uniform sampler2D uFow; uniform sampler2DArray uDet; uniform vec2 uMap; uniform float uTime;
void main(){ vec2 e=vec2(.55)/uMap, p=vU*uMap; vec3 f=(texture(uFow,vU+e*vec2(1,.4)).rgb+texture(uFow,vU+e*vec2(-1,-.4)).rgb+texture(uFow,vU+e*vec2(-.4,1)).rgb+texture(uFow,vU+e*vec2(.4,-1)).rgb)*.25;
  float c=textureLod(uDet,vec3(p*.0062+uTime*.0016,1.),0.).a*.6+textureLod(uDet,vec3(p*.0131-uTime*.0011,0.),0.).a*.4; o=vec4(f.rg,smoothstep(.36,.6,c),f.b); }`;
/** Shared lighting, shadow, heat. */
const LIT = `${AIR}
uniform vec3 uEye, uSun, uSunC, uSkyC, uGndC, uFogC;
uniform float uShOn;
uniform mat4 uSM;
uniform sampler2DShadow uShadow;
vec3 hot(float t){ t=max(t,0.); return vec3(smoothstep(0.,.42,t), smoothstep(.2,.95,t)*.72, smoothstep(.6,1.25,t)*.6)*(t*t*5.5+t*.35); }
float shade(vec3 p, vec3 n){
  if(uShOn<.5) return 1.;
  vec3 q=(uSM*vec4(p+n*.07,1.)).xyz*.5+.5;
  if(q.x<.002||q.y<.002||q.x>.998||q.y>.998||q.z>1.) return 1.;
  q.z-=.0009;
  float e=1./2048.;
  float s=texture(uShadow,vec3(q.xy+vec2(-.7,-1.1)*e,q.z))+texture(uShadow,vec3(q.xy+vec2(1.1,-.6)*e,q.z))
         +texture(uShadow,vec3(q.xy+vec2(-1.0,.8)*e,q.z))+texture(uShadow,vec3(q.xy+vec2(.6,1.2)*e,q.z));
  return s*.25;
}
vec3 veil(vec3 c, vec2 f){
  if(min(f.x,f.y)>.885) return c;
  float v=smoothstep(.12,.88,f.x), e=smoothstep(.1,.85,f.y);
  float l=dot(c,vec3(.3,.55,.15));
  c=mix(mix(vec3(l),c,.45)*.3+uFogC*.012, c, v);
  return mix(uFogC*.028, c, e);
}
vec3 haze(vec3 c, vec3 p){ vec3 q=p-uEye; float d=dot(q,q); return d<3600.?c:mix(c,uFogC*.32,smoothstep(55.,330.,sqrt(d))*.3); }
`;

const LIGHTS = `
uniform vec4 uLP[8]; uniform vec4 uLC[8]; uniform int uLN;
vec3 points(vec3 p, vec3 n){ vec3 s=vec3(0); for(int i=0;i<8;i++){ if(i>=uLN) break; vec3 d=uLP[i].xyz-p; float r=uLP[i].w, q=dot(d,d); if(q>r*r) continue; float a=1.-q/(r*r); s+=uLC[i].rgb*a*a*(.35+.65*max(0.,dot(n,d)/sqrt(q+.01))); } return s; }
`;

export const QUAD_VS = `${HEAD}
out vec2 vU; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vU=p; gl_Position=vec4(p*2.-1.,0,1); }`;

/** Tileable detail layers: 0 sand, 1 gravel, 2 rock, 3 crust, 4 armour plates, 5 moss, 6 paving. xy = normal, z = height, w = variation. Layer 7 is ground of the Crystals: xy = tilt of every plate, z = veins between them, w = tone. */
export const DETAIL_FS = `${HEAD}
in vec2 vU; out vec4 o; uniform int uL;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)+.137); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y*3.71); }
vec2 h2(vec2 p){ return vec2(h1(p+3.1),h1(p+17.7)); }
float vn(vec2 p,float w){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); i=mod(i,w); vec2 j=mod(i+1.,w); return mix(mix(h1(i),h1(vec2(j.x,i.y)),f.x),mix(h1(vec2(i.x,j.y)),h1(j),f.x),f.y); }
float fb(vec2 u,float w,int n){ float a=.5,s=0.,k=0.; for(int i=0;i<n;i++){ s+=a*vn(u*w+float(i)*3.,w); k+=a; w*=2.; a*=.5; } return s/k; }
vec3 vo(vec2 u,float w){ vec2 p=u*w,i=floor(p),f=fract(p); float a=9.,b=9.,c=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),q=mod(i+g,w),r=g+h2(q)-f; float d=dot(r,r); if(d<a){b=a;a=d;c=h1(q+5.);} else if(d<b) b=d; } return vec3(sqrt(a),sqrt(b),c); }
float tone=0.;
/** Welded armour: plates of many sizes, gaps, rivets, vents and hatches. */
float plates(vec2 u){ vec2 a=vec2(0),b=vec2(1); float s=0.;
  for(int i=0;i<8;i++){ vec2 d=b-a; s=h1(a*37.1+b*91.7+float(i)*1.3); if((i>2&&s<.27)||min(d.x,d.y)<.085) break; float k=.26+.48*h1(a*53.+b*17.+3.); bool x=d.x*(.75+.5*h1(a*11.+b*7.))>d.y; if(x){ float m=mix(a.x,b.x,k); if(u.x<m) b.x=m; else a.x=m; } else { float m=mix(a.y,b.y,k); if(u.y<m) b.y=m; else a.y=m; } }
  vec2 c=(a+b)*.5, e=(b-a)*.5, l=u-c, q=e-abs(l); float ed=min(q.x,q.y), z=h1(a*71.3+b*13.9), y=h1(b*31.7+a*5.3), h=.56+.12*(z-.5); tone=z;
  h-=.46*smoothstep(.0052,.0014,ed); h+=.09*smoothstep(.0052,.0085,ed)*smoothstep(.016,.0085,ed);
  float mn=min(e.x,e.y);
  if(y>.4&&mn>.03){ float g=(fract((q.x<q.y?u.y:u.x)/.028)-.5)*.028, r=length(vec2(ed-.0125,g)); h+=.2*smoothstep(.0052,.003,r); }
  if(y>.8&&mn>.034){ vec2 v=abs(l)/e; if(v.x<.6&&v.y<.56){ float t=abs(fract((e.x>e.y?u.x:u.y)/.0165)-.5); h-=.34*smoothstep(.2,.34,t); } }
  else if(y>.62&&mn>.05){ float r=e.x>e.y*1.5||e.y>e.x*1.5?max(abs(l.x)/e.x,abs(l.y)/e.y)*mn:length(l); h-=.3*smoothstep(.0045,.0015,abs(r-mn*.52)); h+=.07*step(r,mn*.52); }
  return h; }
float H(vec2 u){
  if(uL==4) return plates(u);
  if(uL==5){ vec2 w=.05*vec2(fb(u,9.,3)-.5,fb(u+.5,9.,3)-.5); vec3 a=vo(u+w,9.),b=vo(u+w*1.3+.41,23.),c=vo(u+w*.6+.17,47.); float n=fb(u,6.,6); float k=smoothstep(.62,.05,a.x)*(.55+.45*a.z);
    return .36*k+.26*smoothstep(.6,.05,b.x)*(.4+.6*b.z)+.16*smoothstep(.6,.1,c.x)*(.4+.6*c.z)+.34*n; }
  if(uL==6){ vec2 p=u*4., i=mod(floor(p),4.), f=fract(p); f=vec2(fract(p.x+(mod(i.y,2.)>.5?.5:0.)),f.y); i.x=mod(floor(p.x+(mod(i.y,2.)>.5?.5:0.)),4.); vec2 q=min(f,1.-f); float ed=min(q.x,q.y)+(fb(u,24.,3)-.5)*.022, z=h1(i+7.), n=fb(u,12.,5); vec3 a=vo(u+.05*vec2(fb(u,8.,3)-.5,fb(u+.5,8.,3)-.5),5.);
    float cr=smoothstep(.05,.012,a.y-a.x)*smoothstep(.42,.56,fb(u+.2,3.,3)); tone=z;
    float h=.64+.13*(z-.5)+.2*(n-.5); h-=.42*smoothstep(.045,.018,ed); h-=.36*cr; if(z>.86) h-=.3-.35*(n-.3); vec2 l=(f-.5)*3.; h-=.05*smoothstep(.06,.02,abs(fract(l.x)-.5))*step(z,.4); return h; }
  if(uL==0){ float w=fb(u,4.,3); float r=sin((u.y*16.+u.x*4.+w*2.2)*6.2832)*.5+.5; vec3 v=vo(u,34.); float p=smoothstep(.34,.1,v.x)*step(.72,v.z); return .34*fb(u,8.,6)+.18*r*smoothstep(.35,.65,fb(u+.3,3.,2))+.4*p+.22*w; }
  if(uL==1){ vec2 w=.035*vec2(fb(u,20.,3)-.5,fb(u+.5,20.,3)-.5); vec3 a=vo(u+w,11.),b=vo(u+w+.37,27.),c=vo(u+w*.6+.7,52.); float n=fb(u,9.,6);
    float s1=step(.62,a.z)*smoothstep(.42,.24,a.x)*(.5+.5*a.z), s2=step(.45,b.z)*smoothstep(.44,.2,b.x)*(.3+.4*b.z), s3=smoothstep(.45,.15,c.x)*.22*c.z; return max(max(s1*.8,s2*.7),s3)+.4*n; }
  if(uL==2){ vec3 a=vo(u+.02*fb(u,8.,3),7.),b=vo(u,19.); float r=1.-abs(fb(u,5.,5)*2.-1.); return .42*r+.3*smoothstep(0.,.14,a.y-a.x)+.16*smoothstep(0.,.12,b.y-b.x)+.16*fb(u,24.,4); }
  vec2 w=.09*vec2(fb(u,5.,4)-.5,fb(u+.5,5.,4)-.5); vec3 a=vo(u+w,5.),b=vo(u+w*1.4+.3,13.); float n=fb(u,7.,5);
  float c1=smoothstep(.0,.13,a.y-a.x+(n-.5)*.16), c2=smoothstep(.0,.1,b.y-b.x+(n-.5)*.2);
  return .3*c1+.13*c2*step(.45,b.z)+.13*step(b.z,.45)+.42*n+.12*a.z;
}
/** Split into plates; exact distance to the nearest joint and a random number of the plate. */
vec3 split(vec2 u,float w){ vec2 p=u*w,i=floor(p),f=fract(p),mg=vec2(0),mr=vec2(0); float md=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),q=mod(i+g,w),r=g+h2(q)-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;id=h1(q+5.);} }
  md=9.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=mg+vec2(x,y),q=mod(i+g,w),r=g+h2(q)-f; if(dot(mr-r,mr-r)>1e-5) md=min(md,dot(.5*(mr+r),normalize(r-mr))); } return vec3(md,id,h1(vec2(id*91.,id*37.))); }
void crystal(vec2 u){ vec2 w=.05*vec2(fb(u,5.,4)-.5,fb(u+.5,5.,4)-.5); vec3 a=split(u+w,6.),b=split(u+w*1.7+.3,15.); float n=fb(u,8.,5);
  float v=smoothstep(.045,.01,a.x-(n-.5)*.024)*(.55+.45*smoothstep(.35,.6,n)), t=smoothstep(.05,.015,b.x)*step(.42,b.y)*.42; vec2 tl=(vec2(a.y,a.z)-.5)*.75+(vec2(b.y,b.z)-.5)*.35;
  o=vec4(tl*.5+.5,max(v,t),clamp(a.y*.55+b.y*.3+(n-.4)*.5,0.,1.)); }
void main(){ if(uL==7){ crystal(vU); return; } float e=1./512.; float c=H(vU),x=H(vU+vec2(e,0)),y=H(vU+vec2(0,e)); float k=uL==0?7.:uL==1?6.:uL==2?9.:uL==4?3.5:uL==5?6.:uL==6?4.5:7.; vec2 n=vec2(c-x,c-y)*k; n=n/sqrt(1.+dot(n,n)); if(uL==4||uL==6){ H(vU); o=vec4(n*.5+.5,c,tone); return; } o=vec4(n*.5+.5,c,fb(vU+.21,3.,6)); }`;

/** Bake map-space material weights: r rock, g gravel, b crust, a ambient occlusion. */
export const MACRO_FS = `${HEAD}
in vec2 vU; out vec4 o; uniform sampler2D uH; uniform vec2 uMap; uniform float uLiq; uniform vec4 uGr; uniform sampler2DArray uDet;
float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)+.137); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y*3.71); }
float h(vec2 p){ return texture(uH,(p+.5)/(uMap+1.)).r; }
void main(){ vec2 p=vU*uMap; float c=h(p); float n=texture(uDet,vec3(p*.043,0.)).a, m=texture(uDet,vec3(p*.017+.3,1.)).a, q=texture(uDet,vec3(p*.13,2.)).b;
  vec2 g=vec2(h(p+vec2(.6,0))-h(p-vec2(.6,0)),h(p+vec2(0,.6))-h(p-vec2(0,.6)))/1.2;
  float s=length(g), wide=0., low=0., drop=0.;
  for(int i=0;i<12;i++){ float a=float(i)*2.4,r=.8+float(i)*.26; float v=h(p+vec2(cos(a),sin(a))*r); wide=max(wide,v-c); if(r<2.6) drop=max(drop,c-v); low+=max(0.,v-c-.12)/(r*.8+.5); }
  // Bare rock also along the upper edges of cliffs.
  float rock=max(smoothstep(.34,.72,s+(q-.5)*.3),smoothstep(.95,1.7,drop+(q-.5)*2.2)*.85);
  float grav=smoothstep(.15,1.6,wide+(n-.5)*1.5)*.85+smoothstep(.55,.68,m)*.55;
  float cr=smoothstep(.12,-.32,c+(n-.5)*.24)+smoothstep(.57,.7,n*.6+texture(uDet,vec3(p*.031+.7,3.)).a*.4)*step(-.2,c)*.62;
  if(uGr.w>1.5){ // Dead city: streets in a grid, foundations inside the blocks.
    vec2 u=(p+vec2(5.,9.))/vec2(26.,20.), f=fract(u), i=floor(u), e=min(f,1.-f)*vec2(26.,20.); float ed=min(e.x,e.y), rag=(n-.5)*2.4+(q-.5)*1.6; float street=smoothstep(2.9,2.3,ed+rag*.8);
    float z=hs(i+3.); vec2 c2=abs(f-.5)*vec2(26.,20.)-vec2(6.+z*2.5,4.2+hs(i+9.)*1.6); float slab=smoothstep(.5,-.3,max(c2.x,c2.y)+rag*1.3)*step(.22,z);
    cr=max(street*smoothstep(.75,.55,m*.6+n*.4),slab*.95)*smoothstep(-.3,.1,c)*(1.-rock); grav=max(grav*.6,smoothstep(1.7,.2,max(c2.x,c2.y)+rag*2.)*step(.22,z)*.9);
  } else if(uGr.w>.5){ // Growth: large patches, thick near water and under cliffs.
    cr=clamp(smoothstep(.44,.6,n*.5+texture(uDet,vec3(p*.026+.2,3.)).a*.5+smoothstep(1.4,-.2,c)*.05+min(wide,1.5)*.05),0.,1.)*smoothstep(-.42,-.2,c); grav*=.7; }
  o=vec4(rock,clamp(grav,0.,1.),clamp(cr,0.,1.),clamp(1.-low*.17,.25,1.)); }`;
/** Slow colour variation of the ground, baked once. */
export const TINT_FS = `${HEAD}
in vec2 vU; out vec4 o; uniform vec2 uMap; uniform sampler2DArray uDet;
void main(){ vec2 p=vU*uMap; o=vec4(texture(uDet,vec3(p*.021,0.)).a,texture(uDet,vec3(p*.057+.4,1.)).a,0.,1.); }`;

export const TERRAIN_VS = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN;
uniform mat4 uVP; ${LIGHTS}
out vec3 vW, vN, vL;
void main(){ vW=aP; vN=aN.xyz; vL=points(aP,normalize(aN.xyz)); gl_Position=uVP*vec4(aP,1); }`;

export const TERRAIN_FS = `${HEAD}${LIT}
in vec3 vW, vN, vL; out vec4 o;
uniform sampler2D uMacro, uDecal, uTint; uniform vec3 uC[8]; uniform vec4 uGrid, uGr; uniform float uSlag; uniform vec3 uGlow;
vec4 side(vec3 p, vec3 n, vec2 k, vec3 dx, vec3 dy){ vec4 a=textureGrad(uDet,vec3(p.zy*k,2.),dx.zy*k,dy.zy*k),b=textureGrad(uDet,vec3(p.xy*k,2.),dx.xy*k,dy.xy*k); float w=smoothstep(.35,.65,abs(n.x)/(abs(n.x)+abs(n.z)+.001)); return mix(b,a,w); }
void main(){
  vec2 q=clamp(vW.xz/uMap,0.,1.); vec3 n=normalize(vN);
  vec4 m=texture(uMacro,q), d=texture(uDecal,q);
  float ext=max(max(-vW.x,vW.x-uMap.x),max(-vW.z,vW.z-uMap.y));
  vec2 lo=texture(uTint,q).rg; vec3 dx=dFdx(vW), dy=dFdy(vW);
  float up=smoothstep(.62,.86,n.y);
  float wr=clamp(m.r+(1.-smoothstep(.55,.8,n.y)),0.,1.), wg=m.g*(1.-wr), wc=m.b*(1.-wr);
  // Read only the materials that are really here.
  vec4 s0=vec4(.5,.5,0.,.5), s1=s0, s3=s0, r=s0;
  if(wr<.97) s0=textureGrad(uDet,vec3(vW.xz*.23,0.),dx.xz*.23,dy.xz*.23);
  if(wg>.03) s1=textureGrad(uDet,vec3(vW.xz*.31,1.),dx.xz*.31,dy.xz*.31);
  float ck=uGr.x>5.5?.125:uGr.x>4.5?.27:.19;
  if(wc>.03) s3=textureGrad(uDet,vec3(vW.xz*ck,uGr.x),dx.xz*ck,dy.xz*ck);
  if(wr>.03){ if(up>.01) r=textureGrad(uDet,vec3(vW.xz*.26,2.),dx.xz*.26,dy.xz*.26); if(up<.99) r=mix(side(vW,n,vec2(.24,.3),dx,dy),r,up); }
  s1.b*=smoothstep(.03,.12,wg); s3.b*=smoothstep(.03,.12,wc); r.b*=smoothstep(.03,.12,wr);
  // Height blending keeps borders crisp.
  float a0=.5+s0.b*.55, a1=wg*1.35+s1.b*.55, a2=wr*1.9+r.b*.35, a3=wc*1.3+s3.b*.45; float t=max(max(a0,a1),max(a2,a3))-.2;
  vec4 w=max(vec4(a0,a1,a2,a3)-t,0.); w/=w.x+w.y+w.z+w.w;
  vec3 sand=mix(uC[0],uC[1],smoothstep(.3,.7,lo.r*.7+s0.a*.2+s0.b*.25)); sand=mix(sand,uC[2],smoothstep(.56,.72,lo.g)*.55);
  // Layered rock: beds of different stone, a dark line under every ledge.
  float sy=vW.y*1.7+lo.g*3.1+(r.a-.5)*.8, fw=fwidth(sy), sf=fract(sy), bed=fract(sin(floor(sy)*12.9898)*43758.5453); bed=mix(bed,.5,smoothstep(.35,.9,fw)); float line=smoothstep(0.,.2,sf)*smoothstep(1.,.86,sf); line=mix(line,.75,smoothstep(.2,.6,fw));
  vec3 rock=mix(uC[3],uC[4],clamp(bed*.85+(r.a-.5)*.5,0.,1.)); rock=mix(rock,uC[2],smoothstep(.72,.82,bed)*.5); rock*=(.5+.85*r.b)*mix(1.,.66+.46*line,1.-up);
  vec3 cov=mix(uC[5],uC[7],smoothstep(.3,.72,s3.a*(uGr.x>5.5?.5:.55)+lo.r*.3+lo.g*.25))*(uGr.x>5.5?.62+.5*s3.b:.5+.85*s3.b);
  // Whatever lies on the ground also lies on top of the rocks.
  rock=mix(rock,uGr.z>.5?mix(uC[5],uC[7],r.a)*(.6+.7*r.b):sand,uGr.y*smoothstep(.6,.9,n.y+(lo.r-.5)*.5)*smoothstep(.72,.42,r.b));
  vec3 c=sand*w.x+uC[2]*(.68+.6*s1.b)*w.y+rock*w.z+cov*w.w;
  c*=c;
  vec2 dn=(s0.xy-.5)*2.*w.x*.55+(s1.xy-.5)*2.*w.y*.75+(s3.xy-.5)*2.*w.w*.6;
  vec2 rn=(r.xy-.5)*2.*w.z*1.1;
  n=normalize(n+vec3(dn.x,0.,dn.y)*up+(up>.5?vec3(rn.x,0.,rn.y):vec3(rn.x*abs(n.z),rn.y*.8,rn.x*abs(n.x))));
  float hgt=s0.b*w.x+s1.b*w.y+r.b*w.z+s3.b*w.w;
  // Paved yards under buildings, dusty and cracked.
  float pad=d.a*(1.-wr);
  if(pad>.02){ vec4 s=textureGrad(uDet,vec3(vW.xz*.125,6.),dx.xz*.125,dy.xz*.125); float k=smoothstep(.34,.52,pad+(s.b-.55)*.3+(lo.g-.5)*.35); vec3 pc=mix(vec3(.17,.162,.155),c,.22)*(.62+.62*s.b)*(.8+.4*s.a); pc=mix(pc,c,smoothstep(.62,.4,s.b+(lo.r-.5)*.5)*.65);
    c=mix(c,pc,k); hgt=mix(hgt,s.b,k); vec2 pn=(s.xy-.5)*1.5; n=normalize(mix(n,vec3(pn.x,1.,pn.y),k*.9)); }
  // Wear: tracks, scorch, heat.
  c=mix(c,c*vec3(.42,.4,.4),d.b*(.55+.4*hgt));
  if(d.r>.003) c=mix(c,vec3(.012,.0105,.0095)*(.6+hgt),clamp(d.r*(1.25-.5*hgt),0.,.94));
  float wet=smoothstep(-.12,-.5,vW.y)*step(uSlag,.5); c*=1.-wet*.55;
  vec4 a4=air4(vW.xz); vec3 ar=a4.rgb; float wax=0., waxS=0.;
  if(a4.a>.53){ // Wax of the Swarm: poured over the ground, thick around the buildings, torn at the edges; a comb rises from it in islands, honey glows in some cells.
    float th=a4.a+(lo.g-.5)*.34+(hgt-.5)*.24, k=smoothstep(.55,.78,th)*(1.-wr*.7)*smoothstep(-.42,-.2,vW.y);
    if(k>.01){ vec2 q=vW.xz*1.62+(lo.rg-.5)*2.2+(s0.xy-.5)*.16, r6=vec2(1.,1.732), ha=mod(q,r6)-r6*.5, hb=mod(q-r6*.5,r6)-r6*.5, hc=dot(ha,ha)<dot(hb,hb)?ha:hb; vec2 id=floor((q-hc)/r6*2.+.5), ah=abs(hc); float ce=.5-max(dot(ah,vec2(.5,.866)),ah.x), far=smoothstep(.3,.9,max(fwidth(q.x),fwidth(q.y))), wall=mix(smoothstep(.12,.035,ce),.3,far);
      float z=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), isl=smoothstep(.4,.62,lo.r*.55+lo.g*.5+(z-.5)*.24), honey=smoothstep(.84,.93,z)*isl*(1.-wall)*(1.-far*.5), rim=smoothstep(.5,.3,abs(k-.5)*1.2);
      float rel=hgt*.55+.3*s0.a; wall*=isl;
      vec3 w3=mix(vec3(.022,.0125,.0075),vec3(.062,.034,.0165),rel+.25*lo.g)+vec3(.088,.052,.019)*wall; w3=mix(w3,vec3(.017,.009,.005),isl*(1.-wall)*.6); w3=mix(w3,vec3(.17,.07,.009),honey*.75); w3+=vec3(.07,.043,.016)*rim*rel;
      c=mix(c,w3,k); hgt=mix(hgt,.36+.3*rel+.34*wall,k); n=normalize(n+vec3(hc.x,0.,hc.y)*wall*(1.-far)*k*1.3); wax=k*(honey*(.24+.1*sin(uTime*1.2+z*30.))+.006*isl); waxS=k*(1.-wall*.5); } }
  vec3 gl=vec3(0.);
  if(a4.a<.48){ // Light of the Crystals: the ground splits into plates of dark glass, light runs through the joints from the stones outwards.
    float th=(.5-a4.a)*2.+(lo.g-.5)*.4+(hgt-.5)*.18, kv=smoothstep(.04,.42,th)*(1.-wr*.6)*smoothstep(-.42,-.2,vW.y), k=smoothstep(.34,.62,th)*(1.-wr*.75)*smoothstep(-.42,-.2,vW.y);
    if(kv>.01){ vec4 g7=textureGrad(uDet,vec3(vW.xz*.092+(lo.rg-.5)*.06,7.),dx.xz*.092,dy.xz*.092); float ph=.5+.5*sin(uTime*1.15-lo.r*21.-lo.g*13.), v=g7.z*g7.z;
      vec3 g3=mix(c*vec3(.3,.32,.4),vec3(.016,.019,.03),.45)*(.55+.95*g7.w)*(.75+.4*hgt); c=mix(c,g3,k*.9); c*=1.-.5*v*kv; n=normalize(n+vec3(g7.x-.5,0.,g7.y-.5)*k*.62*up); waxS=max(waxS,k*(.25+1.1*g7.w));
      gl=vec3(.24,.6,1.2)*v*kv*(.13+.85*ph*ph*ph)+vec3(.12,.3,.62)*k*smoothstep(.8,.97,g7.w)*(.1+.16*ph); } }
  float ao=m.a*(.62+.45*hgt), sh=shade(vW,normalize(vN)), nl=max(dot(n,uSun),0.), sun=nl*sh;
  float sp=sun>.004?pow(max(dot(n,normalize(normalize(uEye-vW)+uSun)),0.),mix(34.,80.,wet))*(.018+wet*.4+w.w*.03+w.z*.02+waxS*.1):0.;
  vec3 amb=mix(uGndC,uSkyC,n.y*.5+.5)*ao;
  vec3 L=uSunC*(sun*ar.b);
  vec3 e=c*(L+amb+vL*(.5+.7*hgt))+uSunC*(sp*sun);
  if(wax>0.) e+=vec3(1.,.4,.05)*wax*.5;
  e+=gl;
  if(uSlag>.5&&vW.y<.2) e+=c*uGlow*(smoothstep(.2,-.42,vW.y)*(.6+.5*(1.-hgt)));
  if(d.g>.003) e+=hot(d.g*(.98-.62*hgt)*.86);
  e=haze(e,vW);
  if(uGrid.w>0.){ float gd=distance(vW.xz,uGrid.xy); vec2 g=abs(fract(vW.xz-.5)-.5)/fwidth(vW.xz); float li=1.-min(min(g.x,g.y),1.); e+=vec3(.5,.62,.6)*li*.16*uGrid.w*smoothstep(uGrid.z,uGrid.z*.35,gd); }
  e=veil(e,ar.rg);
  e=mix(e,uFogC*.02,smoothstep(.5,11.,ext));
  o=vec4(e,1);
}`;

export const LIQUID_VS = `${HEAD}
layout(location=0) in vec2 aP; uniform mat4 uVP; uniform float uLiq; out vec3 vW;
void main(){ vW=vec3(aP.x,uLiq,aP.y); gl_Position=uVP*vec4(vW,1); }`;

export const LIQUID_FS = `${HEAD}${LIT}
in vec3 vW; out vec4 o; uniform sampler2D uH; uniform float uSlag, uLiq; uniform vec3 uC[8], uGlow;
void main(){
  vec2 q=clamp(vW.xz/uMap,0.,1.); float dep=uLiq-texture(uH,(clamp(vW.xz,vec2(0),uMap)+.5)/(uMap+1.)).r;
  if(dep<-.12) discard;
  float ext=max(max(-vW.x,vW.x-uMap.x),max(-vW.z,vW.z-uMap.y));
  vec2 p=vW.xz; vec3 v=normalize(uEye-vW); vec3 c; float a=1.; float T=uTime;
  if(uSlag>1.5){
    // Acid: thick, glowing from below, with scum and bursting bubbles.
    vec2 fl=vec2(T*.012,-T*.009), w=(texture(uDet,vec3(p*.06-fl,1.)).ba-.5)*.2; vec4 k=texture(uDet,vec3(p*.055+w+fl,5.)), k2=texture(uDet,vec3(p*.16-w-fl*1.6,0.)), n2=texture(uDet,vec3(p*.028-fl*.6,1.));
    float scum=smoothstep(.5,.72,k.b*.55+n2.a*.55), d2=smoothstep(0.,1.05,dep);
    vec3 nn=normalize(vec3((k.x-.5)*.5+(k2.x-.5)*.5,1.,(k.y-.5)*.5+(k2.y-.5)*.5));
    vec2 bp=p*1.15, bi=floor(bp), bf=fract(bp)-.5; float bh=fract(sin(dot(bi,vec2(12.9898,78.233)))*43758.5453), bt=fract(T*(.18+.3*bh)+bh*7.), br=.34*bt; vec2 bo=(vec2(fract(bh*17.),fract(bh*41.))-.5)*.4; float bd=length(bf-bo), bub=step(.62,bh)*smoothstep(.05,.0,abs(bd-br))*(1.-bt)*step(bd,.48);
    vec3 lit=uSunC*max(dot(nn,uSun),0.)*shade(vW,vec3(0,1,0))+uSkyC;
    c=mix(uC[6]*uC[6]*2.2,uC[6]*uC[6],d2)*lit*.9+uGlow*(.1+.16*n2.a)*(1.-scum)*(1.15-.6*d2)+uGlow*smoothstep(.4,.02,dep)*.2+uGlow*bub*.5;
    c=mix(c,uC[7]*uC[7]*lit*(.35+.7*k.b),scum*.72); vec3 hv=normalize(v+uSun); c+=uSunC*pow(max(dot(nn,hv),0.),140.)*.9*(1.-scum)*shade(vW,vec3(0,1,0));
    a=smoothstep(-.12,.1,dep)*.35+.65*smoothstep(-.02,.32,dep);
  } else if(uSlag>.5){
    vec2 fl=vec2(T*.018,T*.011), w=(texture(uDet,vec3(p*.05-fl*.6,1.)).ba-.5)*.16;
    vec4 k=texture(uDet,vec3(p*.075+w+fl,3.)), k2=texture(uDet,vec3(p*.21-w*1.6-fl*1.7,3.)), n=texture(uDet,vec3(p*.03+fl*.5,0.));
    float crust=smoothstep(.3,.78,k.b*.62+k2.b*.34-.02+(n.a-.5)*1.5);
    float edge=smoothstep(.55,.02,dep);
    float ve=1.-abs(k.b-.5)*2., h=(1.-crust)*(.12+.5*k2.b*k2.b+.34*ve*ve+.1*sin(T*.7+n.a*14.))+edge*.34*(1.-crust*.6);
    vec3 nn=normalize(vec3((k.x-.5)*1.3+(k2.x-.5)*.6,1.,(k.y-.5)*1.3+(k2.y-.5)*.6));
    vec3 cr=vec3(.026,.02,.018)*(.6+k2.b)*(uSunC*max(dot(nn,uSun),0.)*shade(vW,vec3(0,1,0))+uSkyC*.8);
    c=cr*crust+hot(.25+h*.42)*(1.-crust*.96)+vec3(.5,.09,.01)*(1.-crust)*.25;
  } else {
    vec2 f1=vec2(T*.022,T*.013), f2=vec2(-T*.017,T*.02);
    vec2 a1=texture(uDet,vec3(p*.09+f1,0.)).xy-.5, a2=texture(uDet,vec3(p*.23+f2,1.)).xy-.5, a3=texture(uDet,vec3(p*.031+f2*.4,2.)).xy-.5;
    vec3 n=normalize(vec3((a1+a2*.7+a3*.8)*.42,1.).xzy);
    float d2=smoothstep(0.,1.05,dep); vec3 deep=uC[6]*uC[6], sh=mix(uC[5]*uC[5]*.6,deep,.45)*1.5;
    vec3 body=mix(sh,deep*.55,d2)*(uSunC*.34*shade(vW,vec3(0,1,0))+uSkyC);
    float fr=.04+.7*pow(1.-max(dot(n,v),0.),4.);
    vec3 r=reflect(-v,n); vec3 sky=mix(uFogC*.8,uSkyC*1.7,clamp(r.y*1.4,0.,1.));
    float s=pow(max(dot(r,uSun),0.),190.)*7.+pow(max(dot(r,uSun),0.),24.)*.18;
    float fo=texture(uDet,vec3(p*.35+f1*1.3,1.)).b, band=sin(dep*21.-T*1.5+fo*5.)*.5+.5;
    float foam=smoothstep(.46,.0,dep)*smoothstep(.34,.75,band*.65+fo*.6)+smoothstep(.09,.0,dep)*.6;
    c=mix(body,sky,fr)+uSunC*s*shade(vW,vec3(0,1,0))+vec3(.62,.66,.66)*foam*(.35*uSunC+uSkyC)*.75;
    a=clamp(smoothstep(-.02,.42,dep)*.95+foam*.5,0.,1.);
  }
  c=haze(c,vW); c=veil(c,air(vW.xz).rg); c=mix(c,uFogC*.02,smoothstep(.5,11.,ext)); o=vec4(c*a,a);
}`;

const INST = `
layout(location=4) in vec4 i0; layout(location=5) in vec4 i1; layout(location=6) in vec4 i2; layout(location=7) in vec4 iA; layout(location=8) in vec4 iB;
`;
/**
 * iA: team, heat, ghost, flash. iB: damage, seed, scroll, build height.
 * Everything constant over a triangle travels packed in four integers: phones and Macs with Apple chips store
 * all corner data of the whole picture before they start painting, so its size decides the speed.
 * Only unfinished or planned things use the CUT variant, because `discard` switches off hidden surface removal.
 * Without FLAT (browsers where flat values are emulated slowly) the same bytes go in pairs, exact enough to survive interpolation.
 */
const pre = (cut: boolean, flat: boolean): string => HEAD + (cut ? '#define CUT\n' : '') + (flat ? '#define FLAT flat\n#define PACKED\n' : '#define FLAT\n');
const meshVs = (cut: boolean, flat: boolean): string => `${pre(cut, flat)}
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aM; ${INST}
uniform mat4 uVP; ${AIR}${LIGHTS}
out vec3 vW, vN, vL, vF; out vec4 vO;
#ifdef PACKED
flat out uvec4 fI;
#else
out vec4 gA, gB; float p2(float a, float b){ return floor(clamp(a,0.,1.)*255.+.5)*256.+floor(clamp(b,0.,1.)*255.+.5); }
#endif
#ifdef CUT
FLAT out vec2 fC;
#endif
uint pk(vec4 v){ uvec4 u=uvec4(clamp(v,0.,1.)*255.+.5); return u.x|(u.y<<8)|(u.z<<16)|(u.w<<24); }
void main(){ vec4 p=vec4(aP,1); vW=vec3(dot(i0,p),dot(i1,p),dot(i2,p)); vN=vec3(dot(i0.xyz,aN.xyz),dot(i1.xyz,aN.xyz),dot(i2.xyz,aN.xyz)); vO=vec4(aP,aN.w);
  vL=points(vW,normalize(vN)); vF=air(vW.xz);
  vec4 s=vec4((iA.x+(iA.w<-2.5?48.:iA.w<-1.5?32.:iA.w<-.5?16.:0.))/255.,max(iA.w,0.),iB.x,fract(iB.y)); vec2 hs=vec2(iA.y,iA.y>1.2?iB.z:mod(iB.z,.1818182));
#ifdef PACKED
  fI=uvec4(pk(aC),pk(aM),pk(s),packHalf2x16(hs));
#else
  gA=vec4(p2(aC.r,aC.g),p2(aC.b,aC.a),p2(aM.r,aM.g),p2(aM.b,aM.a)); gB=vec4(p2(s.x,s.y),p2(s.z,s.w),hs);
#endif
#ifdef CUT
  fC=vec2(iA.z,iB.w);
#endif
  gl_Position=uVP*vec4(vW,1); }`;
const meshFs = (cut: boolean, flat: boolean): string => `${pre(cut, flat)}${LIT}
in vec3 vW, vN, vL, vF; in vec4 vO; out vec4 o;
#ifdef PACKED
flat in uvec4 fI;
#else
in vec4 gA, gB; vec2 u2(float v){ v=floor(v+.5); float a=floor(v/256.); return vec2(a,v-a*256.)/255.; }
#endif
#ifdef CUT
FLAT in vec2 fC;
#endif
uniform vec3 uTeam[12]; uniform float uFlat;
vec4 un(uint p){ return vec4(p&255u,(p>>8)&255u,(p>>16)&255u,p>>24)/255.; }
float ggx(float nh,float r){ float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.1416*d*d+.0001); }
void main(){
#ifdef CUT
  if(vW.y>fC.y) discard;
#endif
#ifdef PACKED
  vec4 vC=un(fI.x), fM=un(fI.y), fS=un(fI.z); vec2 fH=unpackHalf2x16(fI.w);
#else
  vec4 vC=vec4(u2(gA.x),u2(gA.y)), fM=vec4(u2(gA.z),u2(gA.w)), fS=vec4(u2(gB.x),u2(gB.y)); vec2 fH=gB.zw;
#endif
  int st=int(fS.x*255.+.5), tm=st&15, rc=st>>6; float vA=vO.w;
  vec3 n=normalize(vN), v=normalize(uEye-vW); int fl=int(fM.w*255.+.5);
  float rough=fM.x, metal=fM.y, em=fM.z, seed=fS.w;
  vec3 c=vC.rgb, tc=uTeam[tm];
  vec3 an=abs(n); vec3 op=vO.xyz+seed*3.7; vec2 u=an.y>.6?op.xz:an.x>.6?op.zy:op.xy, uo=an.y>.6?vO.xz:an.x>.6?vO.zy:vO.xy;
  // Paint lies on the decks, the flanks show the steel underneath: shapes stay readable from above.
  float side=1.-smoothstep(.3,.66,abs(n.y)), deck=smoothstep(.25,.8,n.y), full=step(.5,vC.a);
  float tl=dot(tc,vec3(.3,.59,.11)), glow=0.; tc=mix(vec3(tl),tc,.96)*mix(.72,1.02,deck);
  vec4 g=texture(uDet,vec3(u*.42,2.)), g2=texture(uDet,vec3(u*.13+.31,1.));
  float low=smoothstep(.42,0.,vO.y)*.42, nv0=abs(dot(n,v));
  if(fl==9){ // Horn: grown, not built. Dark growth lines, mottled like a real beetle, wet gloss, light shines through the thin edges.
    vec4 h=texture(uDet,vec3(u*vec2(.8,1.7)+.17,2.)); float sp=smoothstep(-.35,.7,n.y+(h.b-.5)*.35), ln=.5+.5*sin((vO.x*1.7+vO.y*.6)*17.+(g2.a-.5)*9.), k=dot(c,vec3(.333)), mo=smoothstep(.36,.62,g2.a*.62+h.b*.3+.12*sp);
    // Shell in the colour of its owner over a nearly black body, with dark clouds and dark hems.
    vec3 sh=tc*(.3+.62*k)*mix(.4,1.,mo)*(.62+.5*sp); c=mix(c,mix(vec3(.105,.075,.07),sh,mix(.2,1.,sp)*smoothstep(.1,.55,vA+.12)),vC.a);
    c*=(.62+.55*g2.a)*(.7+.4*smoothstep(.12,.72,h.b))*(.84+.2*ln)*(1.-.45*low); rough=clamp(rough+(h.b-.5)*.4,.14,.8);
    if(metal>.3){ // Wing cases: rows of pits from neck to tail and a dark seam between the halves.
      float az=abs(vO.z)*8.6, fz=fract(az), fw=fwidth(az), gr=smoothstep(.17,.03,min(fz,1.-fz))*(1.-smoothstep(.25,.7,fw)), pit=smoothstep(.36,.12,abs(fract(vO.x*8.6+floor(az+.5)*.5)-.5));
      float sm=smoothstep(.034+fw*.06,.012,abs(vO.z)); c*=1.-max(gr*(.34+.42*pit),sm*.86); c*=1.+.16*(fz-.5)*(1.-smoothstep(.25,.7,fw)); rough=mix(rough,.7,max(gr*.6,sm)); }
    glow=(1.-nv0)*(1.-nv0)*(.06+.12*vC.a);
  } else if(fl==10){ // Wax: a comb with honey inside the cells.
    vec2 q=uo*5.4+(g2.xy-.5)*.5, r6=vec2(1.,1.732), ha=mod(q,r6)-r6*.5, hb=mod(q-r6*.5,r6)-r6*.5, hc=dot(ha,ha)<dot(hb,hb)?ha:hb, ah=abs(hc); float ce=.5-max(dot(ah,vec2(.5,.866)),ah.x), wall=smoothstep(.13,.035,ce), far=smoothstep(.35,.9,max(fwidth(q.x),fwidth(q.y))); wall=mix(wall,.36,far);
    vec2 id=floor((q-hc)/r6*2.+.5); float z=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), full=smoothstep(.5,.72,z)*(1.-far*.75);
    // Old wax is dark, fresh wax pale; runs of it hang down the walls.
    float old=smoothstep(.3,.72,g2.a*.75+.35*smoothstep(1.4,0.,vO.y)); c=mix(c,c*vec3(.5,.4,.34),old);
    c*=mix(.34+.24*g2.a,1.06,wall)*(.76+.36*g.b)*(1.-.5*low); rough=mix(.22,.62,wall); em=0.; glow=(1.-wall)*full*(.34+.1*sin(uTime*1.3+z*20.))*(1.-.5*old)+.012;
  } else if(fl==11){ // Gem: we look into the stone. Flat inner planes shift with the eye, some of them flash; edges burn.
    float k=dot(c,vec3(.333)), core=em, rim=1.-nv0; vec3 rd=refract(-v,n,.62), q3=vO.xyz*1.75+rd*1.15+seed*5., w3=vec3(dot(q3,vec3(.8,.5,-.33)),dot(q3,vec3(-.42,.71,.56)),dot(q3,vec3(.3,-.36,.88))), f3=fwidth(w3), a3=abs(fract(w3)-.5);
    float fz=max(max(f3.x,f3.y),f3.z), fd=smoothstep(.6,.18,fz), z=fract(sin(dot(floor(w3),vec3(12.9898,78.233,37.719)))*43758.5453), ln=smoothstep(.485-fz*1.6,.5,max(max(a3.x,a3.y),a3.z))*fd; z=mix(.42,z,fd);
    float up=smoothstep(-.1,1.3,vO.y), sp=smoothstep(.78,1.,z)*(.6+.4*sin(uTime*1.4+seed*20.+z*60.)); rim*=rim;
    c=mix(c,tc*(.42+.72*k),vC.a)*(.16+.5*z*z+.24*up); c*=mix(1.,.6,low*1.6);
    glow=(.05+.62*rim+.85*sp+.3*ln+.12*z)*(.55+.65*up)*(1.+core*2.3)*(.1+.9*smoothstep(.05,.5,k)); rough=.06; metal=0.; em=0.;
  } else if(fl==13){ // Basalt: hewn and polished, dark; light of the stones beats through its cracks from the ground up.
    vec4 h=texture(uDet,vec3(u*.7+.11,0.)), h3=texture(uDet,vec3(uo*.4+seed,3.)); float run=texture(uDet,vec3(uo.x*.9+seed,uo.y*.07,1.)).a, cr=smoothstep(.46,.32,h3.b)*smoothstep(.06,.2,length(h3.xy-.5))*smoothstep(.36,.54,g2.a), be=.5+.5*sin(uTime*1.5-vO.y*2.6+seed*20.);
    c*=(.46+.34*h.a+.3*h.b)*mix(1.,.6+.7*run,side*.75)*(1.+((h.x-.5)*.6+(.5-h.y)*.8))*(1.-.5*low)*mix(.8,1.1,deck); rough=clamp(rough+(.5-h.a)*.4,.2,.9); c*=1.-.6*cr;
    glow=cr*(.2+1.2*be*be*be)*(1.-.4*smoothstep(1.5,4.,vO.y));
  } else if(fl==12){ // Junk: sheets of every origin riveted over each other. Rust runs down from the seams and cold light leaks through some of them.
    vec4 pj=texture(uDet,vec3(uo*.44+vec2(.37,.11),4.)); float z=pj.w, z2=fract(z*7.31+.17), seam=1.-smoothstep(.16,.42,pj.z), k=dot(c,vec3(.333));
    float run=texture(uDet,vec3(uo.x*.8+seed,uo.y*.06,1.)).a, rs=smoothstep(.37,.57,g2.a*.52+g.a*.3+seam*.16+low*.34+(run-.5)*side*.5);
    // Most sheets wear the paint of their owner, the rest whatever they had before.
    vec3 old=z<.24?vec3(.2,.3,.29):z<.44?vec3(.55,.43,.2):z<.68?vec3(.52,.49,.43):vec3(.33,.2,.14);
    float mine=vC.a>.5?step(.2,z2)*(1.-.35*side):vC.a; c=mix(mix(c,old*(.5+k),vC.a>.5?.8:.55),tc*(.27+.64*k),mine);
    vec3 ru=mix(vec3(.15,.068,.036),vec3(.52,.25,.105),smoothstep(.25,.75,g.b*.6+g2.b*.5)); c=mix(c,ru,rs*.92);
    c*=(.78+.34*z2)*(.46+.54*smoothstep(.1,.5,pj.z))*(1.+((pj.x-.5)*.7+(.5-pj.y)*1.1)*1.7)*(1.-.4*low);
    rough=mix(rough,.95,rs); metal*=1.-.75*rs; glow=seam*step(.8,z)*(.45+.3*sin(uTime*1.7+z*50.+seed*20.))*(1.-smoothstep(1.2,3.6,vO.y)*.4);
  } else if(fl==14){ // Old cloth: folds, stains, threadbare hems.
    float fo=.5+.5*sin(uo.x*15.+(g2.a-.5)*9.+seed*30.), st2=smoothstep(.42,.66,g2.a*.6+g.a*.45); c=mix(c*.35,tc*(.24+.52*dot(c,vec3(.333))),vC.a)*(.55+.5*fo)*(.78+.3*g.b); c=mix(c,vec3(.12,.075,.05),st2*.62);
  } else {
  vec4 pl=texture(uDet,vec3(uo*.3+vec2(.13,.41),4.)); float pk=step(.04,max(vC.a,metal*.4))*(1.-step(.01,em));
  // Here and there a bare replacement plate.
  float bare=smoothstep(.83,.86,pl.w)*full;
  c=mix(c,vec3(.41,.39,.37),max(side*.6*full,bare*.75));
  c=mix(c,tc*(.36+.66*dot(c,vec3(.333))),vC.a*(1.-.58*side*full)*(1.-.8*bare));
  // Welded plates with gaps, rivets, vents and hatches; light falls on them from one side.
    c*=mix(1.,(.84+.3*pl.w)*(.5+.5*smoothstep(.12,.5,pl.z))*(1.+((pl.x-.5)*.7+(.5-pl.y)*1.1)*1.5),pk);
  float dirt=smoothstep(.42,.95,g.a*.62+g2.a*.5);
  c*=mix(1.,.62,clamp(dirt*.6+low*.7,0.,1.)*(1.-em));
  c=mix(c,vec3(.33,.19,.115),smoothstep(.56,.8,g2.a*.7+g.a*.3+low*.42)*.5*(1.-em)*step(.05,vC.a+metal));
  // Scratches to the bare metal gather around edges and gaps.
  float chip=smoothstep(.7,.78,g.a*.52+g2.b*.32+(1.-smoothstep(.2,.55,pl.z))*.3)*vC.a*.8; c=mix(c,vec3(.6,.58,.54),chip*.75); metal=mix(metal,.9,chip); rough=mix(rough*(.86+.24*pl.w),.35,chip*.6);
  }
  if(fl==7){ // Cast concrete: slabs, cracks, water stains down the walls.
    vec4 cs=texture(uDet,vec3(uo*.24+.07,6.)); float run=texture(uDet,vec3(uo.x*.31+seed,uo.y*.035,1.)).a; c*=(.42+.72*cs.b)*(.8+.32*cs.a)*(1.+((cs.x-.5)*.7+(.5-cs.y)*1.1)*1.1)*mix(1.,.62+.6*smoothstep(.35,.62,run),side*.8); }
  if(fl==8){ vec2 b=uo*vec2(3.1,6.6); b.x+=.5*mod(floor(b.y),2.); vec2 bi=floor(b), bf=fract(b), fw=fwidth(b); float far=smoothstep(.3,.8,max(fw.x,fw.y)), mo=smoothstep(.03,.1,min(bf.x,1.-bf.x)*2.)*smoothstep(.06,.18,min(bf.y,1.-bf.y)), z=fract(sin(dot(bi,vec2(12.9898,78.233)))*43758.5453); c*=mix(mix(.55,1.,mo)*(.74+.5*z),.9,far)*(.8+.35*g.b); }
  if(fl==1){ float s=fract((vO.x*(vO.y>.17?-1.:1.)+fH.y)*5.5); c*=.45+.9*smoothstep(.12,.3,s)*smoothstep(1.,.82,s); }
  if(fl==2){ float s=step(.5,fract((vO.x+vO.y+vO.z)*4.6)); c=mix(vec3(.09,.085,.08),vec3(.86,.6,.1),s)*(.75+.3*g.b); em=0.; }
  if(fl==6){ metal=1.; rough=.12; }
  // Raised from the dead: rust has eaten into whatever it was, cold light sits in the wounds.
  if(rc==3&&fl!=12&&em<.01&&metal>.01){ float q=smoothstep(.4,.62,g2.a*.55+g.a*.32+low*.4), w=smoothstep(.016,.0,abs(g2.b*.6+g.b*.4-.47))*step(.3,metal); c=mix(c,mix(vec3(.17,.08,.045),vec3(.46,.22,.1),g.b),q*.82); rough=mix(rough,.92,q); metal*=1.-.7*q; glow=max(glow,w*(.3+.2*sin(uTime*2.2+seed*30.))); }
  // Corroded: blisters of rust creep over it.
  if((st&48)==48){ float q=smoothstep(.36,.58,g2.a*.5+g.a*.4+.14*sin(uTime*.7+seed*9.)); c=mix(c,mix(vec3(.2,.085,.03),vec3(.66,.33,.1),g.b),q*.8); rough=mix(rough,.95,q); metal*=1.-.8*q; }
  // Frozen: rime on everything that faces up, blue shade elsewhere.
  else if((st&32)!=0){ float ice=clamp(deck*.55+.3+(g2.a-.5)*1.5+(g.b-.5)*.6,0.,1.); c=mix(c,vec3(.66,.8,.92),ice*.62); rough=mix(rough,.28,ice); metal*=1.-ice*.7; em*=.4; }
  c*=c;
  float dmg=fS.z, hole=0.; if(dmg>=.02){ hole=smoothstep(1.02-dmg*.62,1.12-dmg*.55,g.b*.55+g2.b*.35+g2.a*.35); c=mix(c,rc==3&&tm!=10?mix(vec3(.05,.018,.008),vec3(.12,.045,.016),g.a):vec3(.012),hole*.88); }
  // Machines fill the screen in a big battle, so their light is the dearest part of the picture: no powers, gloss only in the sun.
  float ao=vA*(vA*.35+.65), nl=max(dot(n,uSun),0.), sun=nl>0.?nl*shade(vW,n):0., nr=dot(n,v), nv=max(nr,.05), fr=1.-nv, f2=fr*fr, ry=2.*nr*n.y-v.y;
  vec3 f0=mix(vec3(.04),c,metal), S=uSunC*(sun*vF.z);
  vec3 env=mix(uGndC*.55,mix(uFogC*.85,uSkyC*1.9,smoothstep(0.,.7,ry)),smoothstep(-.25,.2,ry));
  vec3 e=c*(1.-metal*.72)*(S+mix(uGndC,uSkyC,n.y*.5+.5)*ao+vL)+env*(f0+(1.-rough)*.12*f2*fr)*(ao*(1.-rough*.62));
  if(sun>.004){ vec3 h=normalize(v+uSun); float hv=1.-max(dot(h,v),0.), h2=hv*hv; e+=S*(f0+(1.-f0)*(h2*h2*hv))*(min(ggx(max(dot(n,h),0.),max(rough,.16)),24.)*.25); }
  // A cool rim keeps machines apart from the ground and from each other.
  e+=(uSkyC*.9+uSunC*.05)*(f2*(.41+.59*fr)*(.35+.65*deck)*ao*.62);
  float fli=1.;
  if(fl==3) fli=.72+.28*sin(uTime*7.+seed*40.+vO.x*5.)*sin(uTime*11.3+vO.z*7.);
  if(fl==4) fli=.35+.65*step(.32,fract(seed*7.3+floor(vO.x*2.1)*.37+floor(vO.z*2.3)*.61));
  if(fl==5) fli=step(.5,fract(uTime*.8+seed));
  float on=(st&48)==16?.06:1.;
  // What shines through from inside: horn in its own colour, wax like honey, gems in the colour of their owner.
  if(glow>0.) e+=(rc==3?vec3(.2,1.05,.46):fl==10?vec3(1.,.42,.06)*.62:fl==11?mix(vec3(.62,.8,1.05),tc*tc*3.1+vec3(.05,.07,.1),vC.a):fl==13?tc*tc*2.6+vec3(.04,.06,.09):c*2.2+tc*tc*vC.a*.5)*glow*on;
  if(em>0.){ vec3 q=vC.rgb*vC.rgb;
    // Living light is a fluid in a sac: deep in the middle, thin and darker at the rim, with slow clouds in it.
    if(rc==1&&fl!=3){ float d2=nv0*nv0; q=mix(q*vC.rgb*vC.rgb*.7,q,d2)*(.05+.36*d2)*(.3+1.25*smoothstep(.3,.72,g2.a*.55+.45*texture(uDet,vec3(uo*.8+vec2(0.,uTime*.02),1.)).a)); }
    // Cold light of the dead: it flickers and sits deep inside.
    if(rc==3){ if(vC.g<vC.r) q=vec3(.12,1.,.3)*dot(q,vec3(.4)); q*=(.3+.75*nv0)*(.22+1.35*smoothstep(.34,.64,.6*texture(uDet,vec3(uo*.42+vec2(seed,-uTime*.045),1.)).a+.4*texture(uDet,vec3(uo*1.1+vec2(-uTime*.03,uTime*.02),1.)).a))*(.9+.1*sin(uTime*7.3+seed*40.)); }
    e+=(fl==3?hot(.5+.34*fli*em)*(rc==3?vec3(.12,.9,.42):vec3(1.)):q*3.6*em*fli)*on; }
  // Forged steel: red-hot when new, embers in the holes when burning.
  float heat=fH.x;
  // The newborn of the Swarm are still wet, crystals come out of blinding light.
  if(rc==1){ if(heat>0.){ float w=smoothstep(.2,.75,g2.a*.6+g.b*.5+heat*.35-.15)*min(1.,heat*1.6); e=mix(e,e*vec3(.82,.92,.5)+vec3(.05,.062,.01)*(S*.3+uSkyC),w*.55)+vec3(.42,.5,.1)*w*(.01+.7*f2*fr); } heat=0.; }
  else if(rc==2){ if(heat>0.) e=mix(e,(vec3(.22,.34,.5)+tc*tc*.8)*(.6+1.1*heat),min(1.,heat*heat*1.05))+(tc*tc*1.6+.2)*heat*f2; heat=0.; }
  // Rust is not forged: it gathers in cold green light.
  else if(rc==3){ if(heat>0.&&tm!=10){ float q=g2.a*.62+g.b*.5-.12, w=smoothstep(-.03,.07,heat-q), b=smoothstep(.13,.0,abs(heat-q))*step(.02,heat); e=mix(e,e*.2+vec3(.004,.032,.015)*(.6+S*.2)+vec3(.03,.42,.17)*f2*fr,w*.94)+vec3(.1,.9,.34)*b*(.34+.4*fr); heat=0.; } }
  if(tm==10&&heat<=1.2) heat*=.35+.9*smoothstep(.42,.72,g.a*.5+g2.b*.55);
  if(heat>1.2) heat*=clamp(1.06-.085*(vW.y-fH.y)+(g.a-.5)*.5,.45,1.15); if(heat>0.) e=mix(e,vec3(dot(e,vec3(.32)))*vec3(.42,.34,.32),min(heat*2.4,1.))+hot(heat*(.43+.42*(g.a-.5)+.14*(1.-vA)))*.95;
  if(dmg>=.45&&rc!=0){ if(rc<3) e+=(rc==1?vec3(.32,.62,.05):tc*tc*2.4+.1)*hole*dmg*(.22+.1*sin(uTime*2.3+vO.y*6.))*(tm==10?0.:1.); }
  else if(dmg>=.45){ float cold=tm==10?min(heat*1.3,1.):1.; e+=hot(hole*dmg*(.34+.16*sin(uTime*3.+g2.b*17.+vO.y*5.)))*(.8*cold); }
  // A hit on a shield of light runs over the whole stone.
  if(fS.y>0.) e+=rc==2?(vec3(.2,.5,1.05)+tc*tc*.7)*fS.y*(.04+.95*f2*fr):vec3(1.,.85,.6)*fS.y*.55;
#ifdef CUT
  float cut=fC.y-vW.y; if(fC.y<900.){ float q=smoothstep(.2,0.,cut)*.78+smoothstep(1.1,0.,cut)*.24; e+=rc==2?vec3(.55,1.3,2.3)*q*2.2+tc*q:rc==3?vec3(.18,1.,.42)*q*1.1:hot(q); }
  if(fC.x>.5){ float k=fC.x<1.5?0.:1.; vec3 gc=k<.5?vec3(.35,.85,.62):vec3(1.,.2,.12); float s=.55+.45*sin(vW.y*26.-uTime*5.); o=vec4(mix(e*.25,gc*(.35+.5*pow(1.-nv,1.5)+.18*s),.8),1.); if(mod(gl_FragCoord.x+gl_FragCoord.y,2.)<1.) discard; return; }
#endif
  if(uFlat>.5){ o=vec4(e,1); return; }
  e=haze(e,vW); e=veil(e,vF.xy); o=vec4(e,1);
}`;
export const MESH = (cut: boolean, flat: boolean): [string, string] => [meshVs(cut, flat), meshFs(cut, flat)];

export const SHADOW_VS = `${HEAD}
layout(location=0) in vec3 aP; ${INST} uniform mat4 uVP;
void main(){ vec4 p=vec4(aP,1); gl_Position=uVP*vec4(dot(i0,p),dot(i1,p),dot(i2,p),1); }`;
export const SHADOWC_VS = `${HEAD}
layout(location=0) in vec3 aP; ${INST} uniform mat4 uVP; out float vC;
void main(){ vec4 p=vec4(aP,1); vec3 w=vec3(dot(i0,p),dot(i1,p),dot(i2,p)); vC=iB.w-w.y+(iA.z>.5?-1e4:0.); gl_Position=uVP*vec4(w,1); }`;
export const SHADOWC_FS = `${HEAD} in float vC; void main(){ if(vC<0.) discard; }`;
export const SHADOWT_VS = `${HEAD}
layout(location=0) in vec3 aP; uniform mat4 uVP; void main(){ gl_Position=uVP*vec4(aP,1); }`;
export const SHADOWT_FS = `${HEAD} void main(){}`;

/** Stateless particles: everything follows from birth data. */
export const PART_VS = `${HEAD}
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; layout(location=3) in vec4 a3; layout(location=4) in vec4 a4;
uniform mat4 uVP; uniform vec3 uRight, uUp, uEye; uniform float uTime; uniform vec2 uMap; uniform sampler2D uFow; uniform vec3 uWind;
out vec2 vU; out vec4 vC; out vec4 vF; out float vT;
void main(){
  float t=uTime-a0.w, L=a1.w, k=t/L; vU=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;
  if(t<0.||k>=1.){ gl_Position=vec4(2,2,2,1); return; }
  float dr=a2.z, g=a2.w; float q=dr>.01?(1.-exp(-dr*t))/dr:t;
  vec3 p=a0.xyz+a1.xyz*q+vec3(0,-g*t*t*.5,0)+uWind*t*a4.w; p.y=max(p.y,a4.z);
  float s=mix(a2.x,a2.y,1.-pow(1.-k,2.2)); int ty=int(a3.w+.5);
  float r=a4.x+a4.y*t; vec2 c=vec2(cos(r),sin(r)); vec2 e=vec2(vU.x*c.x-vU.y*c.y,vU.x*c.y+vU.y*c.x)*s;
  vec3 w;
  if(ty==3){ vec3 v=a1.xyz*exp(-dr*t)+vec3(0,-g*t,0); vec3 d=normalize(v+vec3(0,.0001,0)); vec3 sd=normalize(cross(d,normalize(uEye-p))); w=p+d*vU.y*s*(1.+length(v)*.16)+sd*vU.x*s*.22; }
  else if(ty==4){ w=p+vec3(vU.x,0,vU.y)*s; }
  else w=p+uRight*e.x+uUp*e.y;
  float f=smoothstep(.2,.8,texture(uFow,p.xz/uMap).r);
  vC=vec4(a3.rgb,f); vF=vec4(float(ty),a4.x,k,a4.w); vT=k; gl_Position=uVP*vec4(w,1);
  // Pulled towards the eye, so that the ground does not cut them off in a straight line.
  if(ty<3||ty==5){ vec4 z=uVP*vec4(w+normalize(uEye-w)*s*(ty==2?.95:.6),1); gl_Position.z=z.z/z.w*gl_Position.w; }
}`;
export const PART_FS = `${HEAD}
in vec2 vU; in vec4 vC; in vec4 vF; in float vT; out vec4 o; uniform sampler2DArray uDet; uniform vec3 uSunC, uSkyC; uniform float uTime;
vec3 hot(float t){ t=max(t,0.); return vec3(smoothstep(0.,.42,t), smoothstep(.2,.95,t)*.72, smoothstep(.6,1.25,t)*.6)*(t*t*5.5+t*.35); }
void main(){
  int ty=int(vF.x+.5); float r=length(vU), k=vT; if(r>1.&&ty!=3) discard; vec3 c; float a;
  if(ty==0){ // smoke
    vec2 u=vU*.13+vec2(vF.y*.37,vF.y*.71); float n=texture(uDet,vec3(u,0.)).a*.55+texture(uDet,vec3(u*2.6+k*.05,1.)).a*.45;
    a=smoothstep(1.,.15,r+(n-.5)*1.5)*smoothstep(0.,.12,k)*(1.-k)*(1.-k)*1.15; float li=.55+.45*(vU.y*.5+n);
    c=vC.rgb*(uSunC*.36*li+uSkyC*.9)+hot(.75-k*4.)*vF.w; a=clamp(a,0.,.9); o=vec4(c*a,a)*vC.a; return; }
  if(ty==1){ // fire
    vec2 u=vU*.15+vec2(vF.y*.53,vF.y*.29-k*.12); float n=texture(uDet,vec3(u,1.)).a*.6+texture(uDet,vec3(u*2.3,2.)).b*.4;
    float b=smoothstep(1.,.05,r+(n-.5)*1.7)*(1.-k); c=hot(b*1.35*(1.-k*.55))*1.25; a=smoothstep(0.,.5,b)*.55*(1.-k); o=vec4(c*vC.rgb,a)*vC.a; return; }
  if(ty==2){ float b=exp(-r*r*4.5)-.011; b*=(1.-k)*(1.-k); o=vec4(vC.rgb*b,0.)*vC.a; return; } // glow
  if(ty==3){ float q=max(0.,1.-r*r), b=q*q*(1.-k)*(1.-k*k); o=vec4(vC.rgb*b*3.,0.)*vC.a; return; } // spark
  if(ty==4){ float w=mix(.32,.06,k), b=smoothstep(w,0.,abs(r-1.+w))*(1.-k)*(1.-k); o=vec4(vC.rgb*b,b*.12)*vC.a; return; } // shock ring
  if(ty==5){ float n=texture(uDet,vec3(vU*.2+vF.y,1.)).a; a=smoothstep(1.,.1,r+(n-.5)*1.3)*(1.-k)*smoothstep(0.,.2,k)*.55; c=vC.rgb*(uSunC*.42+uSkyC*.8); o=vec4(c*a,a)*vC.a; return; } // dust
  a=smoothstep(1.,.7,r)*(1.-k*k); o=vec4(vC.rgb*(uSunC*.4+uSkyC)*a,a)*vC.a; // speck
}`;

/** Camera-facing ribbons: tracers, rays, lightning. */
export const BEAM_VS = `${HEAD}
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; uniform mat4 uVP; uniform vec3 uEye; out vec2 vU; out vec4 vC; out float vK; out float vL;
void main(){ float x=float(gl_VertexID&1)*2.-1., y=float(gl_VertexID>>1); vec3 p=mix(a0.xyz,a1.xyz,y), d=a1.xyz-a0.xyz; vec3 s=normalize(cross(d,uEye-p)+vec3(1e-5)); float len=length(d); p+=s*x*a0.w+normalize(d+vec3(1e-6))*(y*2.-1.)*a0.w*.6; vU=vec2(x,y); vC=a2; vK=a1.w; vL=len; gl_Position=uVP*vec4(p,1); }`;
export const BEAM_FS = `${HEAD}
in vec2 vU; in vec4 vC; in float vK; in float vL; out vec4 o; uniform float uTime;
void main(){ float x=abs(vU.x), b; int k=int(vK+.5);
  if(k==0){ b=exp(-x*x*7.)*smoothstep(0.,.55,vU.y)*smoothstep(1.,.96,vU.y); o=vec4(vC.rgb*b*vC.a,0.); return; }
  if(k==1){ float core=exp(-x*x*38.), hal=exp(-x*x*4.)*.32; float f=.86+.14*sin(vU.y*vL*5.-uTime*38.); o=vec4((vC.rgb*hal+(vC.rgb*.5+.5)*core*1.7)*f*vC.a,0.); return; }
  b=exp(-x*x*26.)*1.5+exp(-x*x*3.)*.25; o=vec4((vC.rgb*b+vec3(.8)*exp(-x*x*70.))*vC.a,0.); }`;

/** Rings, ranges and light pools that hug the terrain. */
export const GROUND_VS = `${HEAD}
layout(location=0) in vec2 aP; layout(location=1) in vec4 a0; layout(location=2) in vec4 a1; layout(location=3) in vec4 a2; uniform mat4 uVP; uniform sampler2D uH; uniform vec2 uMap; uniform float uLiq; out vec2 vU; out vec4 vC, vP; out vec2 vX;
void main(){ vec2 q=aP*a0.z; float c=cos(a2.w),s=sin(a2.w); q=vec2(q.x*c-q.y*s,q.x*s+q.y*c); vec2 p=a0.xy+q; vX=p; float h=max(texture(uH,(clamp(p,vec2(0),uMap)+.5)/(uMap+1.)).r,uLiq); vU=aP; vC=a1; vP=vec4(a0.z,a2.xyz); gl_Position=uVP*vec4(p.x,h+a0.w,p.y,1); gl_Position.z-=.0012*gl_Position.w; }`;
export const GROUND_FS = `${HEAD}
in vec2 vU; in vec4 vC, vP; in vec2 vX; out vec4 o; uniform float uTime; uniform sampler2D uFow; uniform vec2 uMap;
void main(){ float r=length(vU), R=vP.x, t=vP.y; int k=int(vP.z+.5); float w=t/R, aa=fwidth(r)*1.2;
  if(k==0){ w*=.62; float b=smoothstep(w+aa,w,abs(r-1.+w)); float in_=step(r,1.)*.05; float a=(b+in_)*vC.a; if(a<.004) discard; o=vec4(vC.rgb*a,a*.75); return; }   // selection ring
  if(k==1){ if(r>1.) discard; float b=exp(-r*r*4.)*(1.-r)*vC.a; o=vec4(vC.rgb*b*smoothstep(.2,.8,texture(uFow,vX/uMap).r),0.); return; }        // light pool
  if(k==2){ float an=atan(vU.y,vU.x); float d=step(.5,fract(an*R*.42+uTime*.35)); float b=smoothstep(w+aa,w,abs(r-1.+w))*(.35+.65*d); float f=step(r,1.)*(.045+.05*smoothstep(.5,1.,r)); float a=(b+f)*vC.a; if(a<.004) discard; o=vec4(vC.rgb*a,a*.6); return; } // dashed range
  if(k==3){ vec2 q=abs(vU); float m=max(q.x,q.y); float b=smoothstep(1.-w-aa,1.-w,m)*step(m,1.); float a=(b*.9+.09*step(m,1.))*vC.a; if(a<.004) discard; o=vec4(vC.rgb*a,a*.7); return; }   // cell square
  if(k==4){ float q=fract(uTime*.9+vP.w), rr=1.-q*.62; float b=smoothstep(.09,.0,abs(r-rr))*(q)*(1.-q)*4.; float a=b*vC.a; if(a<.004) discard; o=vec4(vC.rgb*a,a*.4); return; }  // order ping
  if(k==5){ float an=atan(vU.x,-vU.y)/6.2831853+.5; float b=smoothstep(w+aa,w,abs(r-1.+w)); float a=b*(.16+.84*step(an,vP.w))*vC.a; if(a<.004) discard; o=vec4(vC.rgb*a,a*.7); return; }  // progress around a circle
  if(k==6){ if(r>1.) discard; float b=smoothstep(w+aa,w,abs(r-1.+w)), c=smoothstep(w*.8+aa,w*.8,abs(r-1.+vP.w))*step(.02,1.-vP.w); float s6=smoothstep(.45,.55,abs(fract((vU.x+vU.y)*R*.55-uTime*.5)-.5)*2.); float a=min(1.,b+c*.9+.14+.24*s6)*vC.a; if(a<.004) discard; o=vec4(vC.rgb*a*(1.+(b+c)*1.6),a); return; }  // danger, closing in
  if(k==8){ if(r>1.) discard; float a0=atan(vU.y,vU.x), e=.8+.09*sin(a0*3.+vP.w)+.06*sin(a0*7.-vP.w*2.)+.03*sin(a0*13.+uTime*.7); float in_=smoothstep(e,e-.13,r); vec2 q=vX*2.3; float w1=sin(q.x*2.1+uTime*1.1+sin(q.y*1.7))*sin(q.y*2.4-uTime*.9), b=smoothstep(.86,.97,sin(q.x*5.3+vP.w*3.)*sin(q.y*4.7+uTime*.35)*sin(uTime*2.1+q.x+q.y)*.5+.5);
    float rim=smoothstep(.2,.0,abs(r-e+.07)); vec3 c=vC.rgb*(.28+.16*w1)+vC.rgb*rim*.5+vec3(.8,1.3,.3)*b*.6; float a=in_*vC.a*smoothstep(.2,.8,texture(uFow,vX/uMap).r); if(a<.004) discard; o=vec4(c*a,a*.86); return; }  // puddle of acid
  if(k==9){ if(r>1.) discard; float a0=atan(vU.y,vU.x), e=vP.w*(.9+.05*sin(a0*5.+2.)+.035*sin(a0*11.+1.)); if(r>e) discard; float in_=smoothstep(e,e-.1,r); vec2 q=vX*1.25; float n1=sin(q.x*2.3+sin(q.y*1.9+uTime*.4)*1.7)*sin(q.y*2.1+sin(q.x*1.7-uTime*.33)*1.7), cr=smoothstep(.34,.0,abs(n1)), pu=.5+.5*sin(uTime*1.9+q.x*2.6+q.y*2.);
    vec3 c=mix(vec3(.055,.02,.016),vec3(1.7,.3,.018)*(.6+.4*pu),cr*cr*cr)+vec3(1.9,.62,.09)*pow(cr,9.)*.7+vec3(1.5,.3,.03)*smoothstep(.13,.0,abs(r-e+.05))*.7; float a=in_*vC.a*smoothstep(.2,.8,texture(uFow,vX/uMap).r); if(a<.004) discard; o=vec4(c*a,a*.96); return; }  // molten ground
  if(k==10){ if(r>1.) discard; float an=atan(vU.y,vU.x), sw=.5+.5*sin(an*4.+7.*log(r+.05)+uTime*8.), dk=smoothstep(.95,.05,r); vec3 c=vC.rgb*(.3+.75*sw*sw)*(1.-dk*.94); float a=smoothstep(1.,.86,r)*vC.a*(.62+.36*dk)*smoothstep(.2,.8,texture(uFow,vX/uMap).r); if(a<.004) discard; o=vec4(c*a,a); return; }  // pit that draws everything in
  float s=abs(vU.x), y=vU.y; float ch=smoothstep(.16,.08,abs(s*.62+fract(y*2.-uTime*1.1)*.5-.42))*step(s,.72)*smoothstep(1.,.6,abs(y)); float a=ch*vC.a; if(a<.004) discard; o=vec4(vC.rgb*a,a*.5); }`;

/** Persistent marks painted into the map-space decal texture. */
export const SPLAT_VS = `${HEAD}
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; uniform vec2 uMap; out vec2 vU; out vec4 vC; out float vK;
void main(){ vec2 u=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.; float c=cos(a0.w),s=sin(a0.w), k=floor(a1.w+.5); vec2 q=u*a0.z*(k==1.?vec2(1.,.5):k==2.?a1.xy:vec2(1.)); q=vec2(q.x*c-q.y*s,q.x*s+q.y*c); vU=u; vC=vec4(a1.xyz,a0.w); vK=k; gl_Position=vec4((a0.xy+q)/uMap*2.-1.,0,1); }`;
export const SPLAT_FS = `${HEAD}
in vec2 vU; in vec4 vC; in float vK; out vec4 o; uniform sampler2DArray uDet;
void main(){ float r=length(vU); if(vK>1.5){ vec2 e=(1.-abs(vU))*vC.xy; o=vec4(0.,0.,0.,smoothstep(0.,.75,min(e.x,e.y))); return; } if(vK>.5){ float t=smoothstep(.5,.25,abs(abs(vU.y)-.62))*smoothstep(1.,.7,abs(vU.x)); o=vec4(0.,0.,t*vC.b,0.); return; }
  float n=texture(uDet,vec3(vU*.17+vC.w,1.)).a, a=smoothstep(1.,.12,r+(n-.5)*1.25), ray=smoothstep(.42,.75,texture(uDet,vec3(atan(vU.y,vU.x)*.48,vC.w*.3,0.)).a)*smoothstep(1.,.35,r)*.6; o=vec4((a+ray*.5)*vC.r,smoothstep(.72,.0,r+(n-.5)*.7)*vC.g,0.,0.); }`;
export const FLATC_FS = `${HEAD} uniform vec4 uCol; out vec4 o; void main(){ o=uCol; }`;

export const DOME_VS = `${HEAD}
layout(location=0) in vec3 aP; uniform mat4 uVP; uniform vec4 uD; uniform float uSq; out vec3 vN, vW; void main(){ vN=aP; vW=uD.xyz+aP*uD.w*vec3(1,uSq,1); gl_Position=uVP*vec4(vW,1); }`;
export const DOME_FS = `${HEAD}
in vec3 vN, vW; out vec4 o; uniform vec3 uEye, uCol; uniform float uTime, uP; uniform vec4 uHit[6]; uniform sampler2DArray uDet;
void main(){ vec3 v=normalize(uEye-vW), n=normalize(vN); float f=pow(1.-abs(dot(n,v)),2.4); vec2 u=vec2(atan(n.z,n.x)*1.9099,n.y*4.5);
  vec2 q=u*vec2(1.6,1.2); vec2 r=vec2(1.,1.732), h=r*.5, a=mod(q,r)-h, b=mod(q-h,r)-h, g=dot(a,a)<dot(b,b)?a:b; g=abs(g); float e=.5-max(dot(g,normalize(r)),g.x); float hex=smoothstep(.055,.0,e);
  float s=0.; for(int i=0;i<6;i++){ float t=uHit[i].w; if(t>1.) continue; float d=distance(n,uHit[i].xyz); s+=smoothstep(.16,.0,abs(d-t*.85))*(1.-t)*1.6+exp(-d*d*40.)*(1.-t)*2.5; }
  float sc=.5+.5*sin(vW.y*5.-uTime*1.6); float base=.012+f*.55+hex*(.045+.16*f+s*.5)+sc*.012; float lo=smoothstep(-.02,.1,n.y);
  o=vec4(uCol*(base*uP+s*.75)*lo,(.04+f*.1)*uP*lo); }`;

/* ───────────── Post ───────────── */
export const DOWN_FS = `${HEAD}
in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uE; uniform float uFirst;
vec3 s(vec2 d){ vec3 c=min(texture(uT,vU+d*uE).rgb,vec3(24.)); if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.85,2.2,l); } return c; }
void main(){ vec3 c=s(vec2(0))*.25+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625; o=vec4(c,1); }`;
export const UP_FS = `${HEAD}
in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uE; uniform float uK;
void main(){ vec3 c=texture(uT,vU).rgb*4.; c+=(texture(uT,vU+vec2(-1,0)*uE).rgb+texture(uT,vU+vec2(1,0)*uE).rgb+texture(uT,vU+vec2(0,-1)*uE).rgb+texture(uT,vU+vec2(0,1)*uE).rgb)*2.; c+=texture(uT,vU+vec2(-1,-1)*uE).rgb+texture(uT,vU+vec2(1,-1)*uE).rgb+texture(uT,vU+vec2(-1,1)*uE).rgb+texture(uT,vU+vec2(1,1)*uE).rgb; o=vec4(c/16.*uK,1); }`;
const comp = (storm: boolean): string => `${HEAD}
in vec2 vU; out vec4 o; uniform sampler2D uT, uB; uniform float uExp, uTime, uBl, uVig; uniform vec3 uTint; uniform vec4 uWhite;
${storm ? 'uniform sampler2DArray uDet; uniform vec4 uPan, uHaze; uniform float uStorm;' : ''}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec3 c=texture(uT,vU).rgb+texture(uB,vU).rgb*uBl; vec2 q=vU-.5; c*=1.-dot(q,q)*uVig; c=c*uExp*uTint; c=aces(c); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.02); c=mix(c,c*c*(3.-2.*c),.22);
${storm ? `  // Banks of sand, snow or mist race over the ground: three layers of noise fixed to the map, each with its own wind.
  vec2 p=uPan.xy+q*uPan.zw; float t=uTime;
  float n1=texture(uDet,vec3(p*vec2(.011,.016)+vec2(-t*.05,t*.006),1.)).a, n2=texture(uDet,vec3(p*vec2(.02,.055)+vec2(-t*.17,t*.02),1.)).a, n3=texture(uDet,vec3(p*vec2(.045,.24)+vec2(-t*.5,0.),1.)).a;
  float hz=smoothstep(.34,.72,n1)*.55+smoothstep(.42,.8,n2)*.4+smoothstep(.52,.9,n3)*.3+dot(q,q)*.5; c=mix(c,uHaze.rgb*(.8+.35*n2),clamp(hz,0.,1.)*uStorm*uHaze.a);` : ''}
  c=mix(c,uWhite.rgb,uWhite.a);
  float n=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453); o=vec4(c+(n-.5)/170.,l); }`;
export const COMP_FS = comp(false);
export const STORM_FS = comp(true);
export const FXAA_FS = `${HEAD}
in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uE;
float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
void main(){ vec3 m=texture(uT,vU).rgb; float a=L(texture(uT,vU+vec2(-1,-1)*uE).rgb),b=L(texture(uT,vU+vec2(1,-1)*uE).rgb),c=L(texture(uT,vU+vec2(-1,1)*uE).rgb),d=L(texture(uT,vU+vec2(1,1)*uE).rgb),e=L(m);
  float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d))); if(hi-lo<max(.032,hi*.11)){ o=vec4(m,1); return; }
  vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float r=max((a+b+c+d)*.03125,.0078),k=1./(min(abs(v.x),abs(v.y))+r); v=clamp(v*k,-8.,8.)*uE;
  vec3 x=.5*(texture(uT,vU+v*(1./3.-.5)).rgb+texture(uT,vU+v*(2./3.-.5)).rgb), y=x*.5+.25*(texture(uT,vU-v*.5).rgb+texture(uT,vU+v*.5).rgb); float q=L(y); o=vec4(q<lo||q>hi?x:y,1); }`;

/** Screen-space sprites: strategic icons, health bars, selection box. */
export const OVER_VS = `${HEAD}
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; uniform vec2 uRes; out vec2 vU, vT; out vec4 vC; out vec4 vP;
void main(){ vec2 u=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)); vU=u; vec2 p=a0.xy+(u-.5)*a0.zw; vT=u; vC=a1; vP=vec4(a2.xyz,a0.z/a0.w); gl_Position=vec4(p/uRes*2.-1.,0,1); gl_Position.y=-gl_Position.y; vT=(vec2(mod(a2.y,8.),floor(a2.y/8.))+u)/8.; }`;
export const OVER_FS = `${HEAD}
in vec2 vU, vT; in vec4 vC, vP; out vec4 o; uniform sampler2D uIcons;
void main(){ int k=int(vP.x+.5);
  if(k==0){ vec4 t=texture(uIcons,vT); float a=max(t.a,0.)*vC.a; o=vec4(mix(vec3(.05,.045,.04),vC.rgb,t.r)*a,a); return; }   // icon: r = fill, a = coverage
  if(k==1){ vec2 b=vec2(.5)-abs(vU-.5); float ed=min(b.x*vP.w,b.y); vec3 c=vU.x<vP.y?vC.rgb*(vU.y<.45?1.12:.86):vec3(.06,.055,.05); if(ed<.2) c=vec3(.03,.028,.025); o=vec4(c*vC.a,vC.a); return; }  // bar
  if(k==2){ o=vec4(vC.rgb*vC.a,vC.a); return; }
  vec4 t=texture(uIcons,vT); o=vec4(vC.rgb*t.r*vC.a,t.r*vC.a); }`;
