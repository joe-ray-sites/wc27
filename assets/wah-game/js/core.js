/* WAH Game: shared math, noise, light and shader pieces. Everything on screen is lit by the code here. */
import * as T from '../../shield/three.module.min.js';
export { T };
export const { sin, cos, tan, exp, abs, min, max, hypot, PI, floor, ceil, sqrt, pow, sign, round, atan2, acos } = Math;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const near = (k, dt) => 1 - exp(-k * dt);                       // how far to move toward a target in dt
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const hex = h => { const n = parseInt(h.slice(1), 16), f = c => { c /= 255; return c <= .04045 ? c / 12.92 : pow((c + .055) / 1.055, 2.4); }; return V(f(n >> 16), f(n >> 8 & 255), f(n & 255)); };

/* value noise for the land (JS side) */
const P = new Uint8Array(512), Gd = new Float32Array(256); { const r = rng(7), a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; for (let i = 0; i < 256; i++) Gd[i] = r() * 2 - 1; }
export function noise(x, y) { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10), h = (a, b) => Gd[P[(P[a & 255] + b) & 255]]; return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); }
export function fbm(x, y, n = 4) { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s; }
export function ridge(x, y, n = 5) { let a = .5, s = 0, w = 1; for (let i = 0; i < n; i++) { let v = 1 - abs(noise(x, y)); v *= v * w; w = clamp(v * 1.8); s += a * v; x = x * 2.07 + 31.7; y = y * 2.07 + 11.3; a *= .5; } return s; }

/* a tiling noise texture for the shaders. r: broad, g: middling, b: fine, a: streaks */
function noiseTex() {
  const n = 256, d = new Uint8Array(n * n * 4), lay = (cells, oct, seed) => {
    const out = new Float32Array(n * n); let amp = 1, tot = 0;
    for (let o = 0; o < oct; o++) { const c = cells << o, r = rng(seed + o * 91), g = new Float32Array(c * c).map(() => r()); tot += amp;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, i = floor(u), j = floor(v); let f = u - i, h = v - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const q = (a, b) => g[(b % c) * c + a % c]; out[y * n + x] += amp * lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), h); } amp *= .5; }
    let lo = 9, hi = -9; for (const v of out) { lo = min(lo, v); hi = max(hi, v); } return out.map(v => (v - lo) / (hi - lo)); };
  const a = lay(4, 5, 1), b = lay(16, 4, 5), c = lay(64, 2, 9), e = lay(8, 5, 23);
  for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = e[i] * 255; }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* every material shares these by reference, so setting one here changes the light everywhere */
export const U = {
  uSun: { value: V(0, 1, 0) }, uSunC: { value: V(1, 1, 1) }, uSkyC: { value: V() }, uGndC: { value: V() }, uFogC: { value: V() }, uFogS: { value: V() },
  uFogP: { value: new T.Vector4(.001, 0, 8, 0) },                      // haze, mist strength, mist depth, mist floor
  uTime: { value: 0 }, uWind: { value: 1 }, uNoise: { value: noiseTex() }, uSnow: { value: 0 }, uPx: { value: .001 },
  uShS: { value: null }, uShD: { value: null }, uShM: { value: new T.Matrix4() }, uShN: { value: new T.Matrix4() }, uShK: { value: 1 },
  uG1: { value: V() }, uG2: { value: V() }, uG3: { value: V() }, uG4: { value: V() }, uGk: { value: new T.Vector4() }, uLake: { value: new T.Vector4(0, 0, 0, -99) },
  uFlash: { value: 0 }
};

export const GL = /* glsl */`
precision highp sampler2DShadow;
uniform vec3 uSun,uSunC,uSkyC,uGndC,uFogC,uFogS,uG1,uG2,uG3,uG4;uniform vec4 uFogP,uGk,uLake;uniform float uTime,uWind,uSnow,uPx,uShK,uFlash;
uniform sampler2D uNoise;uniform sampler2DShadow uShS,uShD;uniform mat4 uShM,uShN;
float sst(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
/* one look at the land's color, used by the ground and by the grass that grows on it */
vec3 landColor(vec2 q,out float dry){
  vec4 a=textureLod(uNoise,q*.0042,0.),b=textureLod(uNoise,q*.021+.3,0.);
  dry=sst(.30,.72,a.r*.65+b.g*.35);
  vec3 c=mix(uG1,uG2,dry);c=mix(c,uG3,sst(.56,.80,b.r*.6+a.a*.4)*uGk.x);
  return c*(.80+.40*b.a);}
float shade(vec3 p,vec3 n,float soft){
  if(uShK<=0.)return 1.;
  float gz=1.-clamp(dot(n,uSun),0.,1.);vec3 q=p+n*(.05+.16*gz)+uSun*(.05+.14*gz);vec4 s=uShM*vec4(q,1.);vec4 e=uShN*vec4(q,1.);float r=6.283*h21(gl_FragCoord.xy),o=0.;
  if(max(abs(s.x-.5),abs(s.y-.5))<.498&&s.z<1.){float t=soft/4096.;mat2 m=rot(r);
    for(int i=0;i<6;i++){float a=float(i)*2.4;vec2 k=m*(vec2(cos(a),sin(a))*sqrt((float(i)+.5)/6.))*t;o+=texture(uShS,vec3(s.xy+k,s.z-.0006));}o/=6.;}else o=1.;
  if(max(abs(e.x-.5),abs(e.y-.5))<.498&&e.z<1.){float d=0.;mat2 m=rot(r);for(int i=0;i<4;i++){float a=float(i)*2.4;vec2 k=m*(vec2(cos(a),sin(a))*sqrt((float(i)+.5)/4.))*(1.4/2048.);d+=texture(uShD,vec3(e.xy+k,e.z-.0008));}o=min(o,d*.25);}
  return mix(1.,o,uShK);}
vec3 amb(vec3 n){return mix(uGndC,uSkyC,.5+.5*n.y);}
vec3 light(vec3 alb,vec3 n,vec3 p,float ao){float d=max(dot(n,uSun),0.);float s=d>0.?shade(p,n,2.2):0.;return alb*(uSunC*d*s+amb(n)*ao)+alb*uFlash*vec3(1.,.72,.42)*exp(-distance(p,cameraPosition)*.12)*2.;}
vec3 haze(vec3 c,vec3 p){
  vec3 d=p-cameraPosition;float l=length(d);d/=l;float g=pow(max(dot(d,uSun),0.),6.);vec3 f=mix(uFogC,uFogS,g);
  float a=1.-exp(-l/(1.+l*.0007)*uFogP.x);
  float m=uFogP.y*exp(-max(p.y-uFogP.w,0.)/uFogP.z)*(1.-exp(-max(l-18.,0.)*.018));
  m*=.55+.9*textureLod(uNoise,p.xz*.004+vec2(uTime*.0012,0.),0.).r;
  return mix(c,f,1.-(1.-a)*(1.-clamp(m,0.,.92)));}
`;
/* make a material: v and f are the bodies, extra uniforms are the material's own */
export function mat(v, f, own = {}, opt = {}) {
  return new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, ...own }, vertexShader: GL.replaceAll('gl_FragCoord.xy', 'vec2(0.)') + v, fragmentShader: GL + 'out vec4 o;\n' + f, ...opt });
}
export const inst = (g, m, n) => { const i = new T.InstancedMesh(g, m, n); i.frustumCulled = false; i.count = 0; return i; };

/* join geometries that carry the same attributes */
export function join(list) {
  const out = new T.BufferGeometry(), names = Object.keys(list[0].attributes); let vn = 0, inn = 0;
  for (const g of list) { vn += g.attributes.position.count; inn += g.index ? g.index.count : g.attributes.position.count; }
  for (const k of names) { const s = list[0].attributes[k].itemSize, a = new Float32Array(vn * s); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, s)); }
  const ix = new Uint32Array(inn); let o = 0, b = 0; for (const g of list) { const n = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) ix[o++] = g.index.array[i] + b; else for (let i = 0; i < n; i++) ix[o++] = i + b; b += n; }
  out.setIndex(new T.BufferAttribute(ix, 1)); return out;
}
/* give every vertex of a geometry a color and a material note (x: rough or shiny, y: sway, z: kind, w: shade) */
export function paint(g, c, m = [0, 0, 0, 1]) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 4), p = g.attributes.position, q = V();
  for (let i = 0; i < n; i++) { q.fromBufferAttribute(p, i); const k = typeof c === 'function' ? c(q, i) : c, e = typeof m === 'function' ? m(q, i) : m; a[i * 3] = k.x; a[i * 3 + 1] = k.y; a[i * 3 + 2] = k.z; b.set(e, i * 4); }
  g.setAttribute('color', new T.BufferAttribute(a, 3)); g.setAttribute('aM', new T.BufferAttribute(b, 4)); if (g.attributes.uv) g.deleteAttribute('uv'); return g;
}
/* a tapering tube through points. r: radius at each point */
export function tube(pts, r, seg = 7, cap = true) {
  const n = pts.length, pos = [], nor = [], ix = [], t = V(), a = V(1, 0, 0), b = V();
  for (let i = 0; i < n; i++) {
    t.copy(pts[min(i + 1, n - 1)]).sub(pts[max(i - 1, 0)]).normalize(); if (!i && abs(t.x) > .9) a.set(0, 0, 1);
    a.addScaledVector(t, -a.dot(t)).normalize(); b.crossVectors(t, a);
    for (let j = 0; j < seg; j++) { const w = j / seg * 2 * PI, c = cos(w), s = sin(w), x = a.x * c + b.x * s, y = a.y * c + b.y * s, z = a.z * c + b.z * s; pos.push(pts[i].x + x * r[i], pts[i].y + y * r[i], pts[i].z + z * r[i]); nor.push(x, y, z); }
    if (i) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg, p = (i - 1) * seg, q = i * seg; ix.push(p + j, p + k, q + j, q + j, p + k, q + k); }
  }
  if (cap) for (const e of [0, n - 1]) { const o = pos.length / 3; t.copy(pts[e]).sub(pts[e ? e - 1 : 1]).normalize(); pos.push(pts[e].x, pts[e].y, pts[e].z); nor.push(t.x, t.y, t.z); for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; e ? ix.push(o, e * seg + j, e * seg + k) : ix.push(o, k, j); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return g;
}
