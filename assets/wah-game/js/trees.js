/* Trees, brush, rock and rail, all grown in code. */
import { T, V, rng, mat, inst, join, paint, tube, hex, lerp, clamp, ss, noise, fbm, sin, cos, PI, floor, pow, min, max, abs, sqrt, hypot } from './core.js';

const WOOD = /* glsl */`
in vec3 color;in vec4 aM;in vec4 iT;out vec3 vP,vN,vC,vL;out vec4 vM;
vec3 sway(vec3 p,vec3 base,float k){float t=uTime*(.9+.25*uWind),q=base.x*.11+base.z*.07;return p+vec3(sin(t+q)+.5*sin(t*2.3+q*2.),0.,.6*cos(t*.8+q))*k*uWind;}
void main(){mat3 R=mat3(instanceMatrix);vec3 b=instanceMatrix[3].xyz;vec3 p=(instanceMatrix*vec4(position,1.)).xyz;vL=position;
p=sway(p,b,aM.y*.10);
vN=normalize(R*normal);vC=color*(aM.z>.5?iT.rgb:vec3(1.));vM=aM;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const woodMat = () => mat(WOOD, /* glsl */`
in vec3 vP,vN,vC,vL;in vec4 vM;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing&&vM.z<.9)n=-n;vec3 c=vC;
if(vM.z<.5){float a=atan(vL.z,vL.x);float k=texture(uNoise,vec2(a*.9,vL.y*.16)).a,e=texture(uNoise,vec2(a*2.2,vL.y*.5)).g;c*=.55+.9*k*e*1.3;
 if(vM.x>1.5){float m=sst(.60,.70,texture(uNoise,vec2(a*.22+vL.y*.02,vL.y*.55)).a*.6+e*.4);c=mix(vC*(.86+.2*e),vec3(.035,.03,.028),m*.9);}}
c=mix(c,vec3(.80,.86,.95),uSnow*sst(.25,.75,n.y+.35*(texture(uNoise,vP.xz*.4).g-.5))*(vM.z>1.5?1.:.55));
float back=pow(max(dot(normalize(vP-cameraPosition),uSun),0.),3.)*vM.z*.35;
vec3 l=light(c,n,vP,vM.w)+c*uSunC*back*.35*shade(vP,uSun,2.);
o=vec4(haze(l,vP),1.);}`, { }, { side: T.DoubleSide });
const DEPTH_WOOD = () => mat(WOOD, `void main(){o=vec4(1.);}`, {}, { side: T.DoubleSide });

/* leaves: cards of small leaves that turn a little in the wind and glow when the sun is behind them */
function leafTex(kind) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), r = rng(kind === 'aspen' ? 5 : 11);
  x.clearRect(0, 0, n, n);
  for (let i = 0; i < (kind === 'aspen' ? 90 : 84); i++) { const a = r() * 2 * PI, d = sqrt(r()) * n * .44, px = n / 2 + cos(a) * d, py = n / 2 + sin(a) * d, s = (kind === 'aspen' ? 9.5 : 12.5) * (.7 + r() * .6), v = floor(96 + pow(i / 90, .8) * 100 + r() * 58);
    x.save(); x.translate(px, py); x.rotate(r() * 2 * PI); x.fillStyle = `rgb(${v},${floor(v * (.86 + r() * .14))},${floor(v * (.75 + r() * .25))})`; x.beginPath();
    if (kind === 'aspen') { x.moveTo(0, -s); x.bezierCurveTo(s * .9, -s * .7, s * .95, s * .5, 0, s); x.bezierCurveTo(-s * .95, s * .5, -s * .9, -s * .7, 0, -s); }
    else {                                                               // a five-lobed leaf: tips and notches in turn
      const L = [[0, 1.45], [.30, .72], [.62, .80], [.86, 1.28], [1.12, .66], [1.45, .62], [1.85, .95], [2.35, .52], [2.95, .50]]; L.forEach(([w, l], k) => { const X = sin(w) * l * s, Y = -cos(w) * l * s; k ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.lineTo(0, s * 1.15); for (let k = L.length - 1; k > 0; k--) x.lineTo(-sin(L[k][0]) * L[k][1] * s, -cos(L[k][0]) * L[k][1] * s); x.closePath(); }
    x.fill(); x.strokeStyle = 'rgba(40,18,6,.38)'; x.lineWidth = 1; x.stroke(); x.strokeStyle = 'rgba(255,240,200,.28)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -s); x.lineTo(0, s); x.stroke(); x.restore(); }
  const id = x.getImageData(0, 0, n, n), q = id.data; for (let i = 0; i < q.length; i += 4) if (!q[i + 3]) { q[i] = q[i + 1] = 190; q[i + 2] = 170; } // no dark fringe
  const t = new T.DataTexture(new Uint8Array(q.buffer), n, n, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const LEAF_V = /* glsl */`
in vec4 aC;in vec3 aO;in vec4 iT;out vec3 vP,vN,vC;out vec2 vU;out float vA;
void main(){mat3 R=mat3(instanceMatrix);vec3 b=instanceMatrix[3].xyz;float t=uTime*(.9+.25*uWind),q=b.x*.11+b.z*.07;
vec3 p=(instanceMatrix*vec4(position,1.)).xyz;float h=aC.x;
p+=vec3(sin(t+q)+.5*sin(t*2.3+q*2.),0.,.6*cos(t*.8+q))*h*.10*uWind;
p+=vec3(sin(uTime*5.+aC.y*40.),cos(uTime*4.3+aC.y*31.),sin(uTime*3.7+aC.y*23.))*.035*uWind*length(R[0]);
vN=normalize(R*normal);vU=uv;vA=aC.z;vC=iT.rgb*(.78+.44*aC.w)*mix(vec3(1.),vec3(1.12,.94,.8),aC.y-.5);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const leafMat = kind => { const own = { uTex: { value: leafTex(kind) } }; return [mat(LEAF_V, /* glsl */`
in vec3 vP,vN,vC;in vec2 vU;in float vA;uniform sampler2D uTex;
void main(){vec4 t=texture(uTex,vU);float m=textureQueryLod_(vU);float a=(t.a-.42)/max(fwidth(t.a),.0001)+.5;a=max(a,(t.a*(1.+m*.32)-.42)*3.);if(a<.08)discard;
vec3 c=vC*t.rgb*1.15,n=normalize(vN);c=mix(c,vec3(.80,.86,.95),uSnow*.5*sst(.3,.9,n.y));
vec3 v=normalize(vP-cameraPosition);float s=shade(vP+n*.25,n,3.5);float d=clamp(dot(n,uSun)*.62+.38,0.,1.);
float tr=pow(max(dot(v,uSun),0.),2.5)*.85+.16;
vec3 l=c*(uSunC*s*(d*.85+tr*vec3(1.,.82,.42)*.95)*mix(.45,1.,vA)+amb(n)*vA)+c*uFlash*.3*exp(-distance(vP,cameraPosition)*.1);
o=vec4(haze(l,vP),clamp(a,0.,1.));}`.replace('void main', 'float textureQueryLod_(vec2 u){vec2 a=dFdx(u*256.),b=dFdy(u*256.);return max(0.,.5*log2(max(dot(a,a),dot(b,b))));}\nvoid main'), own, { side: T.DoubleSide, alphaToCoverage: true }),
  mat(LEAF_V, `in vec2 vU;uniform sampler2D uTex;void main(){if(texture(uTex,vU).a<.4)discard;o=vec4(1.);}`, own, { side: T.DoubleSide })]; };

function cards(list, center) {                                          // list: {p, s, n?}
  const pos = [], nor = [], uv = [], c = [], ix = [], a = V(), b = V(), n = V(), r = rng(99); let k = 0;
  for (const q of list) {
    a.set(r() - .5, r() - .5, r() - .5).normalize(); b.set(r() - .5, r() - .5, r() - .5).cross(a).normalize(); n.copy(q.p).sub(center).normalize();
    const s = q.s * .5, w = r(), v = r();
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(q.p.x + (a.x * i + b.x * j) * s, q.p.y + (a.y * i + b.y * j) * s, q.p.z + (a.z * i + b.z * j) * s); nor.push(n.x * .8 + a.x * i * .25, n.y * .8 + .25 + a.y * i * .25, n.z * .8 + a.z * i * .25); uv.push(i * .5 + .5, j * .5 + .5); c.push(max(0, q.p.y - 1.5) * .35, w, q.ao, v); }
    ix.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aC', new T.Float32BufferAttribute(c, 4)); g.setAttribute('aO', new T.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(ix); return g;
}
/* a broad tree: trunk, limbs, and balls of leaves at the ends of the limbs */
function broad(seed, o) {
  const r = rng(seed), wood = [], leaf = [], blobs = [], bark = o.bark, sh = [0, 0, 0, 1];
  const limb = (p, d, len, rad, lv) => { const n = 5, pts = [], rr = [], q = p.clone(), e = d.clone(); for (let i = 0; i <= n; i++) { pts.push(q.clone()); rr.push(rad * lerp(1, lv ? .42 : .55, i / n) * (lv || i ? 1 : 1.5)); e.x += (r() - .5) * o.bend; e.z += (r() - .5) * o.bend; e.y += o.up * (lv ? 1 : 0); e.normalize(); q.addScaledVector(e, len / n); }
    wood.push(paint(tube(pts, rr, lv ? 5 : 9, false), bark, v => [o.white && !lv ? 2 : 0, max(0, v.y - 1.5) * .35, 0, ss(-.2, 1.2, v.y) * .5 + .5]));
    if (lv >= o.lv) { blobs.push([q.clone(), o.blob * (.75 + r() * .5)]); return; }
    const kids = lv ? 2 + (r() > .6) : o.kids, a0 = r() * 6.28; for (let i = 0; i < kids; i++) { const f = lv ? 1 - .3 * i / kids : lerp(o.from, 1, i / (kids - 1 || 1)), at = pts[floor(f * n)].clone(), w = a0 + i * 2.4, t = lerp(o.tilt, o.tilt * .55, f) * (.8 + r() * .4); limb(at, V(cos(w) * sin(t), cos(t), sin(w) * sin(t)).lerp(e, .25).normalize(), len * lerp(o.shrink, o.shrink * .75, f) * (.8 + r() * .4), rad * .5, lv + 1); } if (lv) blobs.push([q.clone(), o.blob * .7]); };
  limb(V(0, -.3, 0), V((r() - .5) * .12, 1, (r() - .5) * .12).normalize(), o.h, o.rad, 0);
  const C = V(); let top = 0, low = 99; for (const [p] of blobs) { C.add(p); top = max(top, p.y); low = min(low, p.y); } C.multiplyScalar(1 / blobs.length); C.y = lerp(low, C.y, .6);
  const R = blobs.reduce((m, [p, s]) => max(m, p.distanceTo(C) + s), 0), far = [];
  for (const [p, s] of blobs) for (let i = 0; i < o.cards; i++) { const d = V(r() - .5, (r() - .5) * .85 + .06, r() - .5).normalize().multiplyScalar(s * pow(r(), .4)), q = p.clone().add(d), ao = clamp(.30 + .75 * ss(.35, 1, q.distanceTo(C) / R) * (.55 + .45 * ss(low - 1, top, q.y))); leaf.push({ p: q, s: o.card * (.75 + r() * .5), ao }); if (i % o.skip === 0) far.push({ p: q, s: o.card * 1.75, ao }); }
  return { wood: join(wood), leaf: cards(leaf, C), far: cards(far, C) };
}
/* an evergreen: a leader with ring after ring of drooping boughs, dark inside and lighter at the tips */
function pine(seed, h, w, tiers, lean = 0) {
  const r = rng(seed), pos = [], nor = [], col = [], m = [], ix = [], dk = hex('#152a1c'), md = hex('#35552f'), lt = hex('#7a9550'), k = V(); let o = 0;
  for (let t = 0; t < tiers; t++) { const f = t / (tiers - 1), y = lerp(h * .10, h * .97, pow(f, .92)), R = w * pow(1 - f, .82) + .10, n = max(5, floor(lerp(19, 6, f))), a0 = r() * 6.28;
    for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + (r() - .5) * .35, L = R * (.72 + r() * .48), dr = L * (.42 + r() * .22), wd = L * .36 + .13, cx = cos(a), sz = sin(a), y0 = y + r() * .25;
      const P = (d, s, u) => [cx * d - sz * s, y0 + u, sz * d + cx * s];
      const v = [P(0, 0, .12), P(L * .5, -wd, -dr * .62), P(L * .55, 0, -dr * .20 + .05), P(L * .5, wd, -dr * .62), P(L * .84, -wd * .62, -dr * 1.02), P(L * 1.02, 0, -dr * .98), P(L * .84, wd * .62, -dr * 1.02)];
      const sh = [.0, .55, .5, .55, .85, 1, .85];
      v.forEach((p, j) => { pos.push(...p); const e = j === 1 || j === 4 ? -.55 : j === 3 || j === 6 ? .55 : 0; k.set(cx * .55 - sz * e, .8, sz * .55 + cx * e).normalize(); nor.push(k.x, k.y, k.z); const c = sh[j] < .5 ? k.copy(dk).lerp(md, sh[j] * 2) : k.copy(md).lerp(lt, (sh[j] - .5) * 1.5 * (.6 + r() * .6)); col.push(c.x, c.y, c.z); m.push(0, max(0, p[1] - 1) * .22 + sh[j] * .10, 2, .28 + .72 * sh[j]); });
      ix.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 1, o + 4, o + 2, o + 2, o + 6, o + 3, o + 2, o + 4, o + 5, o + 2, o + 5, o + 6); o += 7; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(m, 4)); g.setIndex(ix);
  const tr = paint(tube([V(0, -.4, 0), V(0, h * .3, 0), V(0, h * .96, 0)], [h * .022 + .05, h * .017 + .03, .02], 7, false), hex('#4a3626'), v => [0, max(0, v.y - 1) * .22, 0, .6]);
  return join([g, tr]);
}
function rock(seed) {
  const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, q = V(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).normalize(); const s = seed * 13.7, k = 1 + .55 * fbm(q.x * 1.3 + s, q.y * 1.3 + q.z * 1.7 + s, 4); const f = floor(k * 7) / 7 * .5 + k * .5; q.multiplyScalar(f); q.y *= .68; p.setXYZ(i, q.x, q.y, q.z); }
  g.computeVertexNormals(); { const m = new Map(), no = g.attributes.normal, key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();   // soften: blend each facet with its neighbors
    for (let i = 0; i < p.count; i++) { const k = key(i); (m.get(k) || m.set(k, V()).get(k)).add(V().fromBufferAttribute(no, i)); }
    for (let i = 0; i < p.count; i++) { const k = m.get(key(i)).clone().normalize().multiplyScalar(2.4).add(V().fromBufferAttribute(no, i)).normalize(); no.setXYZ(i, k.x, k.y, k.z); } }
  const a = hex('#aaa496'), b = hex('#7c776a'), moss = hex('#6b7034'); return paint(g, v => { const n = noise(v.x * 3 + seed, v.z * 3 + v.y * 4), k = b.clone().lerp(a, clamp(.5 + n)); return v.y > .25 ? k.lerp(moss, clamp(n * .9 + .15)) : k; }, v => [0, 0, .6, clamp(.45 + v.y * .9 + .35)]);
}
function rail() {                                                      // one bay of split-rail fence, 3 m, runs along x
  const c = hex('#c4b292'), out = [], r = rng(4), bar = (a, b, q) => out.push(paint(tube([a, a.clone().lerp(b, .5).add(V(0, (r() - .5) * .06, (r() - .5) * .05)), b], [q, q * 1.08, q * .9], 6), v => c.clone().multiplyScalar(.7 + .5 * noise(v.x * 6, v.y * 9)), [0, 0, 0, .95]));
  bar(V(0, -.3, 0), V(.02, 1.25, .02), .085); for (const y of [.42, .74, 1.05]) bar(V(-.2, y, .07), V(3.2, y + .03, -.07), .058); return join(out);
}
function log() { const c = hex('#b0906a'), o = []; o.push(paint(tube([V(-1.9, .24, 0), V(-.6, .27, .08), V(.8, .25, -.03), V(2, .22, .05)], [.27, .26, .24, .19], 11), v => c.clone().multiplyScalar(.75 + .5 * noise(v.x * 4, v.y * 8 + v.z * 3)), v => [0, 0, 0, .45 + clamp(v.y) * 1.1])); o.push(paint(tube([V(.6, .4, .1), V(.9, .8, .35), V(1.2, 1.05, .5)], [.08, .05, .02], 6), c, [0, 0, 0, .9])); return join(o); }
/* brush and fern: arching blades from a root */
function brush(seed, n, h, sp, c1, c2) {
  const r = rng(seed), pos = [], nor = [], col = [], m = [], ix = [], k = V(); let o = 0;
  for (let i = 0; i < n; i++) { const a = r() * 6.28, l = h * (.6 + r() * .6), s = sp * (.5 + r() * .7), w = .010 + r() * .010, bx = cos(a), bz = sin(a), rx = (r() - .5) * sp * .5, rz = (r() - .5) * sp * .5;
    for (let j = 0; j < 4; j++) { const f = j / 3, y = l * sin(f * 1.35), d = s * f * f, ww = w * (1 - f * f) + .004; for (const e of [-1, 1]) { pos.push(rx + bx * d - bz * ww * e, y, rz + bz * d + bx * ww * e); nor.push(bx * .4, .85, bz * .4); k.copy(c1).lerp(c2, f * (.6 + r() * .5)); col.push(k.x, k.y, k.z); m.push(0, f * .5, 1, .35 + .65 * f); } if (j) ix.push(o + j * 2 - 2, o + j * 2 - 1, o + j * 2, o + j * 2, o + j * 2 - 1, o + j * 2 + 1); } o += 8; }
  const g = new T.BufferGeometry(); for (const [n2, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aM', m, 4]]) g.setAttribute(n2, new T.Float32BufferAttribute(a, s)); g.setIndex(ix); return g;
}

/* one bank of everything that grows, made once and laid out again for each site */
export class Growth {
  constructor() {
    this.g = new T.Group(); this.sh = new T.Group(); this.k = {}; const wm = this.wm = woodMat(), wd = DEPTH_WOOD(), oakL = leafMat('oak'), aspL = leafMat('aspen');
    const oakO = { bark: hex('#5b4634'), h: 4.6, rad: .24, bend: .22, up: .05, lv: 2, kids: 6, from: .42, tilt: 1.02, shrink: .78, blob: 1.55, cards: 15, card: 1.18, skip: 5 },
      aspO = { bark: hex('#d9d6c6'), white: 1, h: 9.2, rad: .15, bend: .07, up: .04, lv: 1, kids: 13, from: .40, tilt: .92, shrink: .23, blob: .95, cards: 17, card: .80, skip: 5 };
    const add = (name, list, cap, m, d, shadow = true) => { const e = this.k[name] = list.map(q => { const i = inst(q, m, cap); i.geometry = q.clone(); const a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); i.geometry.setAttribute('iT', a); this.g.add(i); let s = null; if (shadow) { s = new T.InstancedMesh(i.geometry, d, cap); s.instanceMatrix = i.instanceMatrix; s.frustumCulled = false; s.count = 0; this.sh.add(s); } return { i, s, a }; }); return e; };
    const oaks = [1, 2, 3].map(s => broad(s * 7, oakO)), asp = [1, 2, 3].map(s => broad(s * 5 + 40, aspO));
    add('oakW', oaks.map(q => q.wood), 130, wm, wd); add('oakL', oaks.map(q => q.leaf), 34, oakL[0], oakL[1]); add('oakF', oaks.map(q => q.far), 150, oakL[0], oakL[1]);
    add('aspW', asp.map(q => q.wood), 210, wm, wd); add('aspL', asp.map(q => q.leaf), 46, aspL[0], aspL[1]); add('aspF', asp.map(q => q.far), 190, aspL[0], aspL[1]);
    add('pine', [pine(3, 9.5, 2.5, 20), pine(8, 12, 2.3, 25)], 90, wm, wd); add('pineF', [pine(5, 10.5, 2.6, 11)], 560, wm, wd);
    add('rock', [rock(1), rock(2), rock(3)], 40, wm, wd); add('rail', [rail()], 40, wm, wd); add('log', [log()], 8, wm, wd);
    add('fern', [brush(2, 60, .55, .55, hex('#4b4a20'), hex('#a5742c')), brush(6, 80, .95, .34, hex('#5a5226'), hex('#cba85a'))], 420, wm, wd, false);
    this.q = new T.Object3D();
  }
  clear() { for (const n in this.k) for (const e of this.k[n]) { e.i.count = 0; if (e.s) e.s.count = 0; } }
  put(name, v, x, y, z, ry, s, c, sy = s, tilt = 0) { const e = this.k[name][v % this.k[name].length], n = e.i.count; if (n >= e.a.count) return false; const q = this.q; q.position.set(x, y, z); q.rotation.set(tilt, ry, tilt * .6); q.scale.set(s, sy, s); q.updateMatrix(); e.i.setMatrixAt(n, q.matrix); e.a.setXYZW(n, c ? c.x : 1, c ? c.y : 1, c ? c.z : 1, 0); e.i.count = n + 1; if (e.s) e.s.count = n + 1; return true; }
  done() { for (const n in this.k) for (const e of this.k[n]) { e.i.instanceMatrix.needsUpdate = true; e.a.needsUpdate = true; } }
}
