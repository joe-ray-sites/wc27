/* The country: sky, far hills, ground, grass, lake, and where everything is planted. */
import { T, V, U, rng, mat, inst, lerp, clamp, ss, noise, fbm, ridge, sin, cos, tan, PI, floor, pow, min, max, abs, sqrt, hypot, atan2, hex, paint, join, tube } from './core.js';
import { LOOK, LAND } from './looks.js';
import { Growth } from './trees.js';

const FAR = 6000;
export const EYE = 2.05;
export class World {
  constructor(lite) {
    this.lite = lite; this.scene = new T.Scene(); this.stat = new T.Scene(); this.dyn = new T.Scene();
    this.scene.matrixWorldAutoUpdate = true;
    const depth = (n) => { const t = new T.WebGLRenderTarget(n, n, { type: T.UnsignedByteType, format: T.RedFormat }); t.depthTexture = new T.DepthTexture(n, n, T.UnsignedIntType); t.depthTexture.compareFunction = T.LessEqualCompare; t.depthTexture.magFilter = t.depthTexture.minFilter = T.LinearFilter; return t; };
    this.tS = depth(4096); this.tD = depth(2048); U.uShS.value = this.tS.depthTexture; U.uShD.value = this.tD.depthTexture;
    this.camS = new T.OrthographicCamera(-90, 90, 90, -90, 1, 500); this.camD = new T.OrthographicCamera(-60, 60, 60, -60, 1, 500);
    this.sky(); this.hills(); this.ground(); this.grass(); this.lakeMesh(); this.growth = new Growth(); this.scene.add(this.growth.g); this.stat.add(this.growth.sh); this.weather();
  }
  h(x, z) { return this.hf(x, z); }
  /* can the shooter see this spot, or is a rise in the way? */
  seen(x, z, up = .5) { const y = this.h(x, z) + up; for (let t = .15; t < .97; t += .025) if (this.h(x * t, z * t) > lerp(this.eye.y, y, t)) return false; return true; }
  n(x, z) { const e = .5; return V(this.h(x - e, z) - this.h(x + e, z), 2 * e, this.h(x, z - e) - this.h(x, z + e)).normalize(); }
  sky() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.uSky = { uIv: { value: new T.Matrix4() }, uTop: { value: V() }, uMid: { value: V() }, uHor: { value: V() }, uGlow: { value: V() }, uSk: { value: new T.Vector4() } };
    const m = this.skyM = mat(`uniform mat4 uIv;out vec3 vD;void main(){vec4 a=uIv*vec4(position.xy,1.,1.);vD=a.xyz/a.w-cameraPosition;gl_Position=vec4(position.xy,.999999,1.);}`, /* glsl */`
in vec3 vD;uniform vec3 uTop,uMid,uHor,uGlow;uniform vec4 uSk; // cloud, stars, moon, flash
float cl(vec2 p){return texture(uNoise,p).r*.56+texture(uNoise,p*1.9+.2).g*.26+texture(uNoise,p*5.1).g*.12+texture(uNoise,p*11.).b*.06;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.),g=max(dot(d,uSun),0.);
vec3 c=mix(uHor,uMid,sst(-.02,.24,y));c=mix(c,uTop,sst(.14,.78,y));
c=mix(c,uGlow,pow(g,5.)*.42*(1.-.6*y)*(1.-uSk.z*.8)+pow(g,48.)*.35);
if(uSk.y>0.){vec3 q=d*170.;vec3 i=floor(q);float s=h21(i.xy+i.z*7.3);vec3 f=fract(q)-.5;float b=step(.984,s)*sst(.34,.0,length(f))*(.4+.6*sin(uTime*2.+s*900.)*.5+.5);c+=vec3(.9,.95,1.)*b*uSk.y*sst(.02,.25,y)*1.6;
 float mw=texture(uNoise,vec2(d.x*.4+d.y*.55,d.z*.3)).r;c+=vec3(.10,.12,.20)*uSk.y*sst(.45,.9,mw)*sst(.35,.0,abs(d.x*.6+d.y*.5-.32))*.8;}
if(uSk.z>0.){float r=sst(.99925,.99945,g);float e=texture(uNoise,d.xy*9.).g;c+=uSk.z*r*vec3(1.5,1.6,1.8)*(.65+.5*e);}else c+=uSunC*sst(.9994,.99985,g)*3.2;
if(d.y>.005){vec2 p=d.xz/(d.y+.10)*.036+uTime*.0006*vec2(1.,.3);float n=cl(p),n2=cl(p+uSun.xz*.014/(uSun.y+.35));float a=sst(.525-.15*uSk.x,.66-.15*uSk.x,n)*sst(.0,.12,d.y)*min(1.,uSk.x*1.8);
 float L=clamp(.52+(n-n2)*3.6,0.,1.);vec3 cc=mix(mix(uMid,uHor,.5)*.82,uHor*.50+uGlow*(.80+.7*pow(g,7.)),L);cc=mix(cc,mix(uMid,uHor,.6)*.66,clamp(uSk.x-.8,0.,1.)*1.6);c=mix(c,cc,a*.9);
 vec2 w=d.xz/(d.y+.22)*vec2(.05,.16);float ci=sst(.55,.95,texture(uNoise,w+.4).a*.7+texture(uNoise,w*3.).g*.3)*sst(.08,.4,d.y);c=mix(c,uGlow*.9+uHor*.2,ci*.28*(1.-uSk.y));}
c=mix(c,mix(uFogC,uFogS,pow(g,6.)),sst(.06,-.015,d.y)*.8);
o=vec4(c,1.);}`, this.uSky, { depthWrite: false, depthTest: true });
    const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 50; this.scene.add(q); q.onBeforeRender = (r, s, c) => { this.uSky.uIv.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse); };
  }
  /* rings of far country: height field from 280 m out to 4 km */
  hills() {
    const W = this.lite ? 220 : 320, H = 84, A = 1.95; this.hg = new T.PlaneGeometry(1, 1, W, H); this.hW = W; this.hH = H; this.hA = A;
    const n = (W + 1) * (H + 1); this.hg.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
    this.uH = { uK: { value: new T.Vector4() }, uL: { value: V() }, uL2: { value: V() } };
    this.hm = mat(`in vec3 color;out vec3 vP,vN,vC;void main(){vP=position;vN=normal;vC=color;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, /* glsl */`
in vec3 vP,vN,vC;uniform vec4 uK;uniform vec3 uL,uL2; // rock, snow line, bumps, trees
void main(){float l=distance(vP,cameraPosition);vec3 n=normalize(vN);
vec2 u=vP.xz*.0016;vec3 b1=texture(uNoise,u*vec2(1.,1.)+vP.y*.0011).rga;vec3 b2=texture(uNoise,u*4.3+vP.y*.004).rga;vec3 b3=texture(uNoise,vP.xz*.032+vP.y*.021).gba;vec3 b4=texture(uNoise,vec2(vP.x+vP.z,vP.y*1.6-vP.z*.3)*.0052).rga;vec3 b5=texture(uNoise,vec2(vP.x-vP.z*.7,vP.y*1.3+vP.x*.2)*.0021).rga;
vec3 wob=vec3(b1.x+b2.x*.8-.9,0.,b1.z+b2.z*.8-.9);
float st=1.-n.y;vec3 rockc=mix(vec3(.23,.22,.23),vec3(.46,.42,.40),b2.z*.6+b1.y*.4);
vec3 nr=normalize(n+wob*vec3(.9,0.,.9)*uK.z+vec3(b5.x-.5,b5.y-.5,b5.z-.5)*1.5*uK.z+vec3(b4.z-.5,b4.x-.5,b4.y-.5)*1.1*uK.z+vec3(b3.x-.5,0.,b3.z-.5)*.35*uK.z);rockc*=.62+.8*b4.y;
float tree=clamp(uK.w-sst(.62,.80,st)*uK.x-sst(vC.g-60.,vC.g+80.,vP.y+b1.x*120.)*uK.x,0.,1.);
vec3 fc=mix(uL,uL2,sst(.35,.75,b2.y*.5+b3.x*.5));fc*=.52+.85*b3.y;
vec3 nf=normalize(n+vec3(b3.x-.5,.0,b3.z-.5)*1.7);
float sn=sst(.0,1.,(vP.y-uK.y+(b1.x-.5)*300.)/190.)*sst(.60,.42,st+(b5.y-.5)*.55+(b4.y-.5)*.42)*uK.x;
vec3 c=mix(rockc,fc,tree);vec3 nn=normalize(mix(nr,nf,tree));c=mix(c,vec3(.86,.90,.97),max(sn,uSnow*.75*(1.-tree*.55)));
float d=max(dot(nn,uSun),0.);float sh=vC.r;
vec3 q=c*(uSunC*d*sh+amb(nn)*mix(.85,.62+.5*b3.y,tree));o=vec4(haze(q,vP),1.);}`, this.uH);
    const m = new T.Mesh(this.hg, this.hm); m.frustumCulled = false; m.renderOrder = 20; this.scene.add(m);
  }
  layHills(kind, seed) {
    const { hW: W, hH: H, hA: A } = this, p = this.hg.attributes.position, c = this.hg.attributes.color, s = seed * 17.3, dir = U.uSun.value;
    const f = (x, z) => { const r = hypot(x, z), a = atan2(x, -z);
      if (kind === 'ozark') { let y = -14; for (let i = 0; i < 5; i++) { const R = [330, 620, 1050, 1750, 2900][i], w = R * .23, k = exp2(-(((r - R) / w) ** 2)); y = max(y, k * ([34, 74, 138, 235, 390][i] * (.62 + .55 * noise(a * (3.1 + i * .7) + i * 9 + s, i * 4.4) + .14 * noise(a * 11 + i * 5 + s, 3.3)))); } return y + 7 * fbm(x * .012, z * .012, 3); }
      const near = kind === 'mix' ? .72 : 1, t = ss(420, 1900, r), v = -.04 + pow(ridge(x * .00125 + s, z * .00125 + 3.1, 6), 1.25) * 1.62, saddle = 1 - .42 * exp2(-(((a - .10) / .34) ** 2));
      return -10 + t * v * 700 * near * saddle * (1 - .28 * ss(2500, 4000, r)) + ss(260, 700, r) * 46 * (.5 + .7 * noise(a * 4 + s, r * .004)) + 9 * fbm(x * .01, z * .01, 3); };
    const rs = i => 215 * pow(4100 / 215, pow(i / H, kind === 'ozark' ? .92 : .86));
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const a = lerp(-A, A, i / W), r = rs(j), x = sin(a) * r, z = -cos(a) * r, k = j * (W + 1) + i; p.setXYZ(k, x, j ? f(x, z) : -30, z); }
    this.hg.computeVertexNormals(); const nn = this.hg.attributes.normal; if (nn.getY(floor(W / 2) + (W + 1) * 40) < 0) for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
    this.hm.side = T.DoubleSide;
    for (let k = 0; k < p.count; k++) { let sh = 1; const x = p.getX(k), y = p.getY(k), z = p.getZ(k), L = hypot(dir.x, dir.z) || 1, up = dir.y / L; for (let q = 1; q < 8; q++) { const d = q * q * 16, yy = f(x + dir.x / L * d, z + dir.z / L * d) - y - up * d; sh = min(sh, 1 - clamp(yy / (d * .12 + 6))); } c.setXYZ(k, sh, kind === 'mix' ? 330 : 250, 0); }
    p.needsUpdate = c.needsUpdate = nn.needsUpdate = true;
    const al = kind !== 'ozark'; this.uH.uK.value.set(al ? 1 : 0, kind === 'mix' ? 420 : 330, al ? 1 : .7, 1);
    const L = { ozark: ['#6b6a34', '#c4682a'], alps: ['#1c3323', '#3f5530'], mix: ['#2a3d25', '#b98a26'] }[kind]; this.uH.uL.value.copy(hex(L[0])); this.uH.uL2.value.copy(hex(L[1]));
  }
  ground() {
    const NX = 170, NZ = 190; this.gg = new T.PlaneGeometry(1, 1, NX, NZ); this.gx = NX; this.gz = NZ;
    this.uGr = { uLit: { value: .5 }, uL1: { value: V() }, uL2b: { value: V() } };
    this.gm = mat(`out vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, /* glsl */`
in vec3 vP,vN;uniform float uLit;uniform vec3 uL1,uL2b;
void main(){float dry;vec3 c=landColor(vP.xz,dry);float l=distance(vP,cameraPosition);vec3 n=normalize(vN);
vec4 f1=texture(uNoise,vP.xz*.35),f2=texture(uNoise,vP.xz*vec2(1.6,.55)),f0=texture(uNoise,vP.xz*.055);
float nearK=sst(60.,6.,l);
float tuft=f2.a*.55+f1.g*.45;c*=mix(.80+.38*tuft+.18*f1.b,.42+.85*tuft,nearK*uGk.y);
c=mix(c,uG4*.86,sst(.55,.9,f0.g*.6+f2.a*.4)*.42*uGk.y);
float lit=sst(.52,.78,f0.r*.5+f1.b*.32+f1.g*.18+uLit*.22)*uLit;vec3 lc=mix(uL1,uL2b,f1.b);c=mix(c,lc*(.45+.6*f2.g),lit*(.35+.5*sst(26.,60.,abs(vP.x)-.3*abs(vP.z))));
if(uLake.w>-50.){float w=vP.y-uLake.w;c=mix(c,vec3(.24,.20,.15)*(.6+.7*f1.b),sst(1.1,.1,w));c*=mix(.5,1.,sst(-.1,.25,w));}
n=normalize(n+vec3(f2.a-.5+(f1.g-.5)*.8,0.,f1.r-.5+(f2.b-.5)*.5)*mix(.30,.62,nearK));
float sn=uSnow*sst(.18,.5,n.y-.25+f0.g*.35);c=mix(c,vec3(.80,.86,.95)*(.86+.2*f1.g),sn);
vec3 v=normalize(vP-cameraPosition);float tr=pow(max(dot(v,uSun),0.),4.)*uGk.y*(1.-sn);
float s=shade(vP,normalize(vN),2.6);float d=max(dot(n,uSun),0.)*.8+.2*max(uSun.y,0.);
vec3 q=c*(uSunC*s*(d+tr*.55*vec3(1.,.85,.4))+amb(n)*(.62+.45*tuft))+c*uFlash*vec3(1.,.7,.4)*exp(-l*.12)*2.;
if(sn>.3){float sp=step(.997,h21(floor(vP.xz*42.)))*sst(40.,8.,l);q+=uSunC*sp*s*.6*sn;}
o=vec4(haze(q,vP),1.);}`, this.uGr);
    const m = new T.Mesh(this.gg, this.gm); m.frustumCulled = false; m.renderOrder = 10; this.scene.add(m);
    this.stat.add(Object.assign(new T.Mesh(this.gg, mat(`void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position-uSun*.35,1.);}`, `void main(){o=vec4(1.);}`, {}, { side: T.DoubleSide })), { frustumCulled: false }));
  }
  layGround() {
    const { gx: X, gz: Z } = this, p = this.gg.attributes.position, sp = (t, a, b) => { t = t * 2 - 1; return lerp(0, b, sign2(t) * pow(abs(t), a)); };
    for (let j = 0; j <= Z; j++) { const v = j / Z, z = 26 - pow(v, 1.75) * 300 - v * 22; for (let i = 0; i <= X; i++) { const x = sp(i / X, 1.7, 1) * (70 + v * 190); p.setXYZ(j * (X + 1) + i, x, this.h(x, z), z); } }
    this.gg.computeVertexNormals(); const n = this.gg.attributes.normal; if (n.getY(900) < 0) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); this.gm.side = T.DoubleSide; p.needsUpdate = n.needsUpdate = true;
  }
  grass() {
    const N = this.lite ? 20000 : 34000, r = rng(3), pos = [], ix = [], blades = 7; let o = 0;
    for (let b = 0; b < blades; b++) { const a = r() * 6.28, x = (r() - .5) * .34, z = (r() - .5) * .34, h = .7 + r() * .6, le = .18 + r() * .34, w = .0075 + r() * .006; for (const [f, k] of [[0, 1], [.5, .82], [1, 0]]) { for (const e of k ? [-1, 1] : [0]) pos.push(x + cos(a) * le * f * f - sin(a) * w * k * e, h * f, z + sin(a) * le * f * f + cos(a) * w * k * e); } ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); o += 5; }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); this.ga = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.gb = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); g.setAttribute('iA', this.ga); g.setAttribute('iB', this.gb); g.instanceCount = 0; this.gsG = g; this.gN = N;
    this.gs = mat(/* glsl */`in vec4 iA,iB;out vec3 vP,vC;out vec4 vK;
void main(){float y=position.y;float h=iB.x;float c=cos(iA.w),s=sin(iA.w);vec3 p=position;p.xz=mat2(c,-s,s,c)*p.xz*iB.y;p.y*=h;
float g=textureLod(uNoise,iA.xz*.012-vec2(uTime*.045,uTime*.02)*uWind,0.).r;float b=(g-.35)*1.1*uWind;p.x+=b*y*y*h*.8+sin(uTime*3.+iA.x*3.+iA.z*2.)*.035*y*uWind;p.z+=b*.35*y*y*h;
vP=iA.xyz+p;float l=distance(vP,cameraPosition);vP.xz+=vec2(c,s)*(position.x>0.?1.:-1.)*uPx*l*.35*(1.-y);
float d;vec3 gc=landColor(iA.xz,d);vC=mix(gc*.55,mix(gc,uG4,iB.z*.8)*1.02,clamp(y*1.05,0.,1.));vC=mix(vC,vec3(.80,.86,.95),uSnow*sst(.35,1.,y)*.8);
vK=vec4(y,iB.w,l,g);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`, /* glsl */`
in vec3 vP,vC;in vec4 vK;void main(){vec3 v=normalize(vP-cameraPosition);float s=shade(vP,vec3(0.,1.,0.),2.6);float tr=pow(max(dot(v,uSun),0.),3.)*vK.x;
vec3 vCC=vC*(.70+.6*vK.y);vec3 n=normalize(vec3(0.,1.,0.)+vec3(vK.w-.5,0.,.2)*.6);float d=max(dot(n,uSun),0.)*.75+.25;
vec3 q=vCC*(uSunC*s*(d*.86+tr*1.15*vec3(1.,.86,.42))+amb(n)*mix(.45,1.,vK.x))+vC*uFlash*vec3(1.,.7,.4)*exp(-vK.z*.12)*2.;o=vec4(haze(q,vP),1.);}`, {}, { side: T.DoubleSide });
    const m = new T.Mesh(g, this.gs); m.frustumCulled = false; m.renderOrder = 5; this.scene.add(m);
  }
  layGrass(r, amt, clear) {
    const a = this.ga.array, b = this.gb.array; let n = 0, tries = 0; const N = floor(this.gN * min(1, amt));
    while (n < N && tries++ < N * 5) { const u = r(), d = 1.3 + pow(u, 1.25) * 122, w = (r() * 2 - 1) * (.92 + 3 / d), x = sin(w) * d, z = -cos(w) * d; if (clear && clear(x, z)) continue; const y = this.h(x, z); if (y < this.lakeY + .2) continue;
      const k = noise(x * .10, z * .10) * .5 + .5, far = ss(18, 90, d); if (r() > .30 + k * 1.1) continue; const h = (.20 + .34 * k + r() * .14) * (1 + far * .35) * lerp(.55, 1, ss(5, 16, d));
      a.set([x, y - .03, z, r() * 6.28], n * 4); b.set([h, (.9 + r() * .5) * (1 + far * 2.6), r() * .8 + .1, r()], n * 4); n++; }
    this.gsG.instanceCount = n; this.ga.needsUpdate = this.gb.needsUpdate = true;
  }
  lakeMesh() {
    this.rt = new T.WebGLRenderTarget(this.lite ? 768 : 1024, this.lite ? 768 : 1024, { type: T.HalfFloatType, samples: 4 }); this.rc = new T.PerspectiveCamera(100, 1, .5, FAR);
    this.uW = { uRf: { value: this.rt.texture }, uRm: { value: new T.Matrix4() } };
    this.lk = new T.Mesh(new T.PlaneGeometry(260, 200, 1, 1).rotateX(-PI / 2), mat(`out vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`, /* glsl */`
in vec3 vP;uniform sampler2D uRf;uniform mat4 uRm;void main(){vec3 v=normalize(vP-cameraPosition);float l=distance(vP,cameraPosition);
vec2 w=(texture(uNoise,vP.xz*vec2(.030,.10)+uTime*vec2(.006,.014)).ga-.5)+(texture(uNoise,vP.xz*vec2(.11,.30)-uTime*vec2(.011,.02)).gb-.5)*.6;float k=sst(.42,.62,texture(uNoise,vP.xz*.006+uTime*.002).r)*uWind;w*=(.15+.85*k);
vec3 n=normalize(vec3(w.x*.045,1.,w.y*.075));vec3 r=reflect(v,n);r.y=max(r.y,.004);vec4 q=uRm*vec4(cameraPosition*vec3(1.,-1.,1.)+vec3(0.,2.*uLake.w,0.)+r*vec3(1.,1.,1.)*900.,1.);vec2 u=q.xy/q.w*.5+.5;vec3 c=texture(uRf,clamp(u,.002,.998)).rgb;
float f=.04+.96*pow(1.-max(dot(-v,n),0.),4.);vec3 deep=vec3(.012,.055,.065)*(uSkyC+uSunC*.12)*2.2;c=mix(deep,c*vec3(.90,.95,.97),clamp(f*1.5+.12,0.,1.));
float gl=pow(max(dot(normalize(uSun-v),normalize(vec3(w.x*.5,1.,w.y*.7))),0.),260.);c+=uSunC*gl*1.4*shade(vP,vec3(0.,1.,0.),3.);o=vec4(haze(c,vP),1.);}`, this.uW)); this.lk.visible = false; this.scene.add(this.lk);
  }
  weather() {                                                          // what falls and drifts: leaves, snow, fireflies, dust in the light
    const N = 420, g = new T.InstancedBufferGeometry(), a = new Float32Array(N * 4), r = rng(8); for (let i = 0; i < N * 4; i++) a[i] = r();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iA', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
    this.uWe = { uMo: { value: new T.Vector4(1, 0, 0, 0) }, uLf: { value: V() }, uLf2: { value: V() } }; // leaves, snow, fireflies, motes
    this.we = new T.Mesh(g, mat(/* glsl */`in vec4 iA;uniform vec4 uMo;uniform vec3 uLf,uLf2;out vec2 vU;out vec4 vC;out float vK;
void main(){vec3 R=vec3(46.,20.,52.);float i=iA.w;float kind=i<uMo.x*.30?0.:i<.30?9.:i<.30+uMo.y*.70?1.:i<.45+uMo.z*.12?2.:i<.62+uMo.w*.30?3.:9.;float t=uTime;
vec3 v=kind<.5?vec3(1.1*uWind,-1.15,.35):kind<1.5?vec3(1.3*uWind,-1.7,.5):kind<2.5?vec3(.05,.03,.02):vec3(.18,.02,.05);
vec3 b=fract(iA.xyz+v*t/R*(.7+.6*iA.w));vec3 p=(b-vec3(.5,0.,1.))*R;p.y-=8.;p.y+=cameraPosition.y;p.x+=cameraPosition.x+sin(t*1.3+iA.x*40.)*.8;p.z+=sin(t*1.1+iA.y*30.)*.6;
if(kind>1.5&&kind<2.5){p.y=cameraPosition.y-6.5+iA.y*5.;p.x+=sin(t*.5+iA.z*20.)*1.6;}
float s=kind<.5?.085:kind<1.5?.035+.03*iA.x:kind<2.5?.05:.018;if(kind>8.)s=0.;
vec4 q=viewMatrix*vec4(p,1.);float a=t*(2.+iA.x*3.)+iA.y*20.;vec2 c=position.xy;if(kind<.5){c.x*=.55+.45*cos(a*1.3);c=rot(a*.5)*c;}q.xy+=c*max(s,uPx*-q.z*.9);
vU=position.xy;vK=kind;float e=sst(5.,11.,-q.z)*sst(52.,40.,-q.z);float w=kind>1.5&&kind<2.5?pow(max(sin(t*1.1+iA.x*60.),0.),3.):1.;
vC=kind<.5?vec4(mix(uLf,uLf2,iA.x)*(uSunC*.5+uSkyC),e):kind<1.5?vec4((uSkyC*1.1+uSunC*.35),e*.9):kind<2.5?vec4(vec3(2.6,2.4,.7)*w,w*e):vec4(uSunC*.55,e*.35);gl_Position=projectionMatrix*q;}`, /* glsl */`
in vec2 vU;in vec4 vC;in float vK;void main(){float d=length(vU);float a;if(vK<.5){a=sst(1.,.86,length(vU*vec2(1.,.62)+vec2(0.,vU.x*vU.x*.3)));}else a=pow(max(1.-d,0.),vK<1.5?.8:1.6);if(a*vC.a<.01)discard;o=vec4(vC.rgb,a*vC.a);}`, this.uWe, { transparent: true, depthWrite: false }));
    this.we.frustumCulled = false; this.we.renderOrder = 80; this.scene.add(this.we);
  }

  /* lay out one site. returns nothing: the site is this.S */
  build({ land, look, seed, bare, lake }) {
    const L = LAND[land], K = LOOK[look], r = rng(seed * 101 + 7), G = this.growth; this.S = { L, K, seed, land, look };
    /* light */
    U.uSun.value.copy(K.dir); U.uSunC.value.copy(K.sunC); U.uSkyC.value.copy(K.sky); U.uGndC.value.copy(K.gnd); U.uFogC.value.copy(K.fogC); U.uFogS.value.copy(K.fogS); U.uSnow.value = K.white; U.uWind.value = K.wind;
    for (const [i, k] of ['uG1', 'uG2', 'uG3', 'uG4'].entries()) U[k].value.copy(L.g[i]); U.uGk.value.set(land === 'high' ? .8 : .5, L.grass * (1 - .5 * K.white), 0, 0);
    const s = this.uSky; s.uTop.value.copy(K.top); s.uMid.value.copy(K.mid); s.uHor.value.copy(K.hor); s.uGlow.value.copy(K.glow); s.uSk.value.set(K.cloud, K.star, K.moon, 0);
    this.uGr.uLit.value = L.litter; this.uGr.uL1.value.copy(L.leaf[0]); this.uGr.uL2b.value.copy(L.leaf[1 % L.leaf.length]); this.uWe.uLf.value.copy(L.leaf[0]); this.uWe.uLf2.value.copy(L.leaf[1]); this.uWe.uMo.value.set(land === 'high' ? .12 : .8 * (K.white ? .3 : 1), K.snowfall, K.fly, K.snowfall ? 0 : 1);
    /* the lie of the land: a bluff to shoot from, a meadow, timber rising on both sides */
    const q = seed * 31.7, wide = 24 + r() * 8, bend = (r() - .5) * .30, top = bare ? 1.6 : 8.2, lk = !!(lake ?? (L.lake && !bare)), lx = (r() > .5 ? 1 : -1) * 26, lz = -112; this.lakeY = lk ? -1.15 : -99; this.S.half = d => wide * .80 + .24 * max(d, 0); this.S.mid = d => bend * max(0, d - 20);
    this.hf = (x, z) => { const d = -z, cx = x - bend * max(0, d - 20), sd = max(0, abs(cx) - (wide + .30 * max(d, 0)));
      let y = top * (1 - ss(1.2, bare ? 14 : 19, d + x * x * .006)) + 1.25 * noise(x * .024 + q, z * .024) + .30 * noise(x * .10 + q, z * .10) + ss(0, 66, sd) * 17 + ss(125, 250, d) * 16;
      if (lk) { const e = ((x - lx) / 62) ** 2 + ((z - lz) / 27) ** 2; y = lerp(y, -2.8, ss(1.5, .55, e)); } return y; };
    const mist0 = this.hf(0, -70); U.uFogP.value.set(K.fog, K.mist, K.mistH, mist0 - .5); U.uLake.value.w = lk ? this.lakeY : -99;
    this.eye = V(0, this.hf(0, 0) + EYE, 0);
    this.layHills(L.hills, seed); this.layGround(); 
    /* plant it */
    G.clear(); const occ = [], free = (x, z, d) => { for (const o of occ) if ((o[0] - x) ** 2 + (o[1] - z) ** 2 < (o[2] + d) ** 2) return false; return true; }, open = (x, z) => abs(x - bend * max(0, -z - 20)) - (wide * .80 + .24 * max(-z, 0)); this.trunks = [];
    const T3 = L.trees, sum = T3.oak + T3.maple + T3.pine + T3.aspen, tint = k => k.clone().multiplyScalar(.85 + r() * .35), big = (x, z, d) => { let w = r() * sum; const y = this.h(x, z), leaf = tint(L.leaf[floor(r() * L.leaf.length)]), ry = r() * 6.28, v = floor(r() * 3), f = d > 72;
      if ((w -= T3.pine) < 0) { const s2 = .75 + r() * .75, c = V(.85 + r() * .3, .9 + r() * .25, .85 + r() * .3); G.put(f ? 'pineF' : 'pine', v, x, y, z, ry, s2, c, s2 * (.9 + r() * .3)); }
      else if ((w -= T3.aspen) < 0) { const s2 = .8 + r() * .5; if (G.put('aspW', v, x, y, z, ry, s2, null, s2, (r() - .5) * .06)) G.put(f ? 'aspF' : 'aspL', v, x, y, z, ry, s2, leaf); }
      else { const s2 = .85 + r() * .6; if (G.put('oakW', v, x, y, z, ry, s2)) G.put(f ? 'oakF' : 'oakL', v, x, y, z, ry, s2, leaf); } };
    /* two trees frame the view; then timber along the edges, thick behind */
    for (const e of [-1, 1]) { const z = -(14 + r() * 7), x = e * (12 + r() * 2.5); if (free(x, z, 2)) { big(x, z, 15); occ.push([x, z, 2.4]); this.trunks.push([x, z, .4]); } }
    const seen = (x, z) => this.seen(x, z);
    /* a few loners in the meadow for the animals to pass behind */
    const lon = 3 + floor(r() * 3); for (let i = 0, k = 0; i < 80 && k < lon; i++) { const d = 48 + r() * 75, a = (r() * 2 - 1) * .5, x = sin(a) * d, z = -cos(a) * d; if (this.h(x, z) < this.lakeY + .6 || !free(x, z, 7) || !seen(x, z)) continue; occ.push([x, z, 5]); big(x, z, d); this.trunks.push([x, z, .45]); k++; }
    let n = 0; for (let i = 0; i < 2600 && n < 330; i++) { const d = 24 + pow(r(), .8) * 205, a = (r() * 2 - 1) * 1.25, x = sin(a) * d, z = -cos(a) * d, k = open(x, z); if (k < 0 && !(d > 175)) continue; if (this.h(x, z) < this.lakeY + .5) continue; if (noise(x * .03 + q, z * .03) < -.25 - k * .01) continue; if (d < 140 && !seen(x, z)) continue; const gap = lerp(1.9, 3.1, r()) * (T3.aspen > .5 ? .72 : 1); if (!free(x, z, gap)) continue; occ.push([x, z, gap]); big(x, z, d); if (d < 120) this.trunks.push([x, z, .4]); n++; }
    /* far timber on the rise */
    for (let i = 0; i < 420; i++) { const d = 150 + r() * 95, a = (r() * 2 - 1) * 1.0, x = sin(a) * d, z = -cos(a) * d; if (this.h(x, z) < this.lakeY + 1 || open(x, z) < 4 && d < 190) continue; big(x, z, d); }
    for (let i = 0; i < 60 * L.rock; i++) { const d = 7 + r() * 110, a = (r() * 2 - 1) * .9, x = sin(a) * d, z = -cos(a) * d, s2 = .25 + pow(r(), 3) * (d > 25 ? 2.0 : .7); if (this.h(x, z) < this.lakeY - .3 || (d < 16 && abs(x) < 3.5)) continue; G.put('rock', floor(r() * 3), x, this.h(x, z) - s2 * .22, z, r() * 6.28, s2); }
    const fc = land === 'high' ? V(.62, .95, .62) : null; for (let i = 0; i < 380; i++) { const d = 8 + pow(r(), 1.1) * 84, a = (r() * 2 - 1) * 1.0, x = sin(a) * d, z = -cos(a) * d, k = open(x, z); if (r() > .16 + ss(-9, 3, k) || this.h(x, z) < this.lakeY + .15) continue; G.put('fern', floor(r() * 2), x, this.h(x, z) - .03, z, r() * 6.28, .7 + r() * .7, fc); }
    for (let i = 0; i < 5; i++) { const d = 22 + r() * 50, a = (r() * 2 - 1) * .5, x = sin(a) * d, z = -cos(a) * d; if (this.h(x, z) < this.lakeY + .3 || !free(x, z, 3)) continue; G.put('log', 0, x, this.h(x, z), z, (r() - .5) * 1.3 + (r() > .5 ? PI : 0), .8 + r() * .35); }
    if (r() < L.rail || bare) { const z0 = bare ? -10.5 : -(46 + r() * 14), sl = bare ? 0 : (r() - .5) * .5; for (let i = -9; i < 9; i++) { if (!bare && (i === 2 || i === -5)) continue; const x = i * 3 * cos(sl), z = z0 + i * 3 * sin(sl), y0 = this.h(x, z), y1 = this.h(x + 3 * cos(sl), z + 3 * sin(sl)); const o = this.growth.q; G.put('rail', 0, x, min(y0, y1) + abs(y0 - y1) * .3, z, -sl, 1); } this.railZ = z0; }
    G.done(); this.layGrass(r, L.grass * (K.white ? .55 : 1)); this.dirty = true;
  }
  /* shadows of what stands still are drawn once per site; animals are drawn over them every frame */
  shadows(gl, focus) {
    const d = U.uSun.value, fit = (c, x, z, w, m) => { const n = w * 2 / 2048; c.position.set(x, 0, z).addScaledVector(d, 220); c.up.set(0, 1, 0); if (abs(d.y) > .98) c.up.set(0, 0, 1); c.lookAt(x, 0, z); c.updateMatrixWorld(); m.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse.copy(c.matrixWorld).invert()); };
    const t = gl.getRenderTarget();
    if (this.dirty) { this.dirty = false; fit(this.camS, 0, -72, 90, U.uShM.value); gl.setRenderTarget(this.tS); gl.clear(); U.uShK.value = 0; gl.render(this.stat, this.camS); U.uShK.value = 1; if (this.lakeY > -50) this.reflect(gl); else this.lk.visible = false; }
    fit(this.camD, focus ? focus.x : 0, focus ? focus.z : -55, 60, U.uShN.value); gl.setRenderTarget(this.tD); gl.clear(); gl.render(this.dyn, this.camD); gl.setRenderTarget(t);
  }
  reflect(gl) {                                                        // the eye never moves, so the lake needs its mirror image only once
    const c = this.rc, y = this.lakeY; this.lk.visible = false; this.lk.position.set(0, y, -112); c.position.set(0, 2 * y - this.eye.y, 0); c.up.set(0, 1, 0); c.lookAt(0, c.position.y + 22, -100); c.updateMatrixWorld(); c.updateProjectionMatrix(); this.uW.uRm.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const e = this.gsG.instanceCount, w = this.we.visible; this.gsG.instanceCount = 0; this.we.visible = false; const hide = this.scene.children.find(q => q.geometry === this.gg); hide.visible = false; gl.setRenderTarget(this.rt); gl.clear(); gl.render(this.scene, c); hide.visible = true; this.gsG.instanceCount = e; this.we.visible = w; this.lk.visible = true; }
}
const exp2 = x => Math.exp(x), sign2 = x => x < 0 ? -1 : 1;
