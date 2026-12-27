/* The lens: glow, the rifle scope, color and grain. */
import { T, U, V } from './core.js';
const QV = `in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const raw = (f, u) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: QV, fragmentShader: 'precision highp float;in vec2 v;out vec4 o;\n' + f, uniforms: u, depthTest: false, depthWrite: false });
export class Post {
  constructor(gl) {
    this.gl = gl; this.cam = new T.Camera(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q = new T.Mesh(g); this.q.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.q);
    this.d = raw(`uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;vec3 a=min(texture(t,v+q*p).rgb,vec3(24.));float l=k>.5?1./(1.+max(a.r,max(a.g,a.b))):1.;c+=a*l;w+=l;}o=vec4(c/w,1.);}`, { t: { value: null }, p: { value: new T.Vector2() }, k: { value: 0 } });
    this.u = raw(`uniform sampler2D t,b;uniform vec2 p;uniform float k;void main(){vec3 c=texture(t,v).rgb*4.;for(int i=0;i<4;i++){vec2 a=vec2(i&1,i>>1)*2.-1.;c+=texture(t,v+a*p).rgb*2.;}for(int i=0;i<4;i++){vec2 a=i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i-2)*2.-1.);c+=texture(t,v+a*p*1.6).rgb;}o=vec4(mix(texture(b,v).rgb,c/16.,k),1.);}`, { t: { value: null }, b: { value: null }, p: { value: new T.Vector2() }, k: { value: .62 } });
    this.f = { t: { value: null }, b: { value: null }, b2: { value: null }, uS: { value: new T.Vector4(.5, .5, .3, 0) }, uA: { value: 1 }, uE: { value: 1 }, uT: { value: 0 }, uFade: { value: 0 }, uHit: { value: 0 }, uTint: { value: V(1, 1, 1) }, uCut: { value: 0 }, uRes: { value: new T.Vector2() } };
    this.m = raw(/* glsl */`uniform sampler2D t,b,b2;uniform vec4 uS;uniform float uA,uE,uT,uFade,uHit,uCut;uniform vec3 uTint;uniform vec2 uRes;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 film(vec3 x){x*=.86;const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
void main(){vec2 c=(v-uS.xy)*vec2(uA,1.);float r=length(c)/uS.z,s=uS.w;vec2 u=v;float in_=0.;
if(s>0.){in_=1.-smoothstep(.985,1.,r);vec2 n=c/max(length(c),1e-4);u=v-n/vec2(uA,1.)*pow(min(r,1.),7.)*.035*s*in_;}
vec3 q=texture(t,u).rgb,bl=texture(b,u).rgb;
if(s>0.){float e=smoothstep(.72,1.,r)*in_;q.r=mix(q.r,texture(t,u+c*.0045).r,e*s);q.b=mix(q.b,texture(t,u-c*.0045).b,e*s);vec3 bk=texture(b2,v).rgb*mix(1.,.20,s);q=mix(mix(q,bk,s),q,in_);}
q=mix(q,bl,.075)+max(bl-1.1,0.)*.06;q*=uE*uTint;
float vg=1.-dot(v-.5,v-.5)*.62;q*=vg;
q=film(q);float l=dot(q,vec3(.2126,.7152,.0722));q=mix(vec3(l),q,1.13);q=mix(q,q*q*(3.-2.*q),.24);q+=vec3(-.006,.0,.012)*(1.-l);
q=pow(max(q,0.),vec3(1./2.2));
if(s>0.){float w=1.2/(uRes.y*uS.z);float ring=smoothstep(.0,.06,r-.985)*smoothstep(1.13,1.07,r);float a=atan(c.y,c.x);vec3 metal=vec3(.045,.048,.045)+vec3(.20,.21,.19)*pow(max(0.,cos(a-2.1)),6.)*smoothstep(1.02,1.05,r)*smoothstep(1.10,1.06,r);q=mix(q,metal,ring*s);
 float sh=smoothstep(.80,1.,r)*in_;q*=1.-sh*.72*s;
 if(r<.98){vec2 k=abs(c)/uS.z;float fine=max(step(k.y,w*.8)*step(.018,k.x),step(k.x,w*.8)*step(.018,k.y));float duo=max(step(k.y,.0105)*step(.42,k.x),step(k.x,.0105)*step(.42,k.y));float tick=0.;for(int i=1;i<5;i++)tick=max(tick,step(abs(k.y-.085*float(i)),w*.8)*step(k.x,.022)*step(c.y,0.));
  float x=max(max(fine*.86,duo),tick*.8)*s;q=mix(q,vec3(.02,.025,.02),x);float dt=smoothstep(.013,.007,length(c)/uS.z);q=mix(q,vec3(1.,.36,.06)*1.1,dt*s);}}
q=mix(q,vec3(.75,.06,.02),uHit*(.25+.9*dot(v-.5,v-.5)));
if(uCut>0.){float d=(v.x*uA+v.y*.42);float e=uCut<1.?step(d/(uA+.42),uCut):step(uCut-1.,d/(uA+.42));q=mix(q,vec3(.055,.075,.035)*(1.+.25*step(.5,fract(d*9.))*.3),e);}
q+=(h(gl_FragCoord.xy+floor(fract(uT)*60.)*7.)-.5)*.014;o=vec4(mix(q,vec3(.02,.03,.015),uFade),1.);}`, this.f);
  }
  size(w, h) {
    this.w = w; this.h = h; for (const t of [this.rt, ...(this.ch || []), ...(this.up || [])]) t?.dispose(); const o = { type: T.HalfFloatType, depthBuffer: false };
    this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }); this.ch = []; this.up = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.ch.push(new T.WebGLRenderTarget(a, b, o)); if (i < 5) this.up.push(new T.WebGLRenderTarget(a, b, o)); }
    this.f.uA.value = w / h; this.f.uRes.value.set(w, h);
  }
  pass(m, t) { this.q.material = m; this.gl.setRenderTarget(t); this.gl.render(this.sc, this.cam); }
  draw() {
    let s = this.rt; for (let i = 0; i < 6; i++) { const u = this.d.uniforms; u.t.value = s.texture; u.p.value.set(.5 / s.width, .5 / s.height).multiplyScalar(i ? 1.1 : 1); u.k.value = i ? 0 : 1; this.pass(this.d, this.ch[i]); s = this.ch[i]; }
    for (let i = 4; i >= 0; i--) { const u = this.u.uniforms; u.t.value = s.texture; u.b.value = this.ch[i].texture; u.p.value.set(1 / s.width, 1 / s.height); this.pass(this.u, this.up[i]); s = this.up[i]; }
    this.f.t.value = this.rt.texture; this.f.b.value = this.up[0].texture; this.f.b2.value = this.up[1].texture; this.pass(this.m, null);
  }
}
