/* The rifle in your hands, and the round it fires. */
import { T, V, mat, paint, join, tube, hex, lerp, sin, cos, PI, ss, pow, noise } from './core.js';
const RV = `in vec3 color;in vec4 aM;out vec3 vP,vN,vC,vL;out vec4 vM;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vC=color;vM=aM;vL=position;gl_Position=projectionMatrix*viewMatrix*w;}`;
const RF = /* glsl */`in vec3 vP,vN,vC,vL;in vec4 vM;uniform float uHot;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP);vec3 c=vC;
if(vM.z>.5){float g=texture(uNoise,vec2(vL.z*1.1+vL.y*2.,vL.y*16.+texture(uNoise,vL.zy*2.).r*1.5)).a;c*=.55+.75*g;}
float d=max(dot(n,uSun),0.);vec3 h=normalize(v+uSun);float ro=vM.x;float sp=pow(max(dot(n,h),0.),mix(220.,26.,ro))*mix(2.4,.35,ro);
vec3 r=reflect(-v,n);vec3 env=mix(uGndC*.5,mix(uSkyC,vec3(dot(uSkyC,vec3(.33))),.72),sst(-.25,.35,r.y))+uSunC*.25*pow(max(dot(r,uSun),0.),10.);float f=pow(1.-max(dot(n,v),0.),4.);
vec3 q=c*(uSunC*(d*.85+.06)+mix(amb(n),vec3(dot(amb(n),vec3(.33))),.6)*1.3)+uSunC*sp*.7+env*mix(.55,.07,ro)*(.45+.55*f)+env*f*.25;q+=vec3(1.,.45,.12)*uFlash*max(dot(n,normalize(vec3(0.,.6,0.)+v)),0.)*.9*(.2+c);o=vec4(q,1.);}`;
const box = (x, y, z, w, h, l) => { const g = new T.BoxGeometry(w, h, l, 1, 1, 1); g.translate(x, y, z); return g; };
const cyl = (r0, r1, z0, z1, x, y, s = 20) => { const g = new T.CylinderGeometry(r1, r0, z0 - z1, s, 1); g.rotateX(-PI / 2); g.translate(x, y, (z0 + z1) / 2); return g; };
function side(pts, w, bev = .006) { const s = new T.Shape(pts.map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 8, steps: 1 }); g.translate(0, 0, -(w - bev * 2) / 2); g.rotateY(-PI / 2); return g; }   // drawn in (z back, y up)
const smooth = p => new T.CatmullRomCurve3(p.map(q => V(q[0], q[1], 0)), true, 'centripetal').getPoints(60).map(q => [q.x, q.y]);
export class Rifle {
  constructor() {
    this.scene = new T.Scene(); this.g = new T.Group(); this.scene.add(this.g); this.uHot = { value: 0 }; const m = mat(RV, RF, { uHot: this.uHot }, { side: T.DoubleSide });
    const st = hex('#3a4046'), sl = hex('#6a727a'), wd = hex('#9a5a2c'), br = hex('#c08a35'), or = hex('#ff5a12'), bk = hex('#24282b'), S = [.12, 0, 0, 1], B = [.5, 0, 0, 1], W = [.55, 0, 1, 1], flat = g => { const o = g.index ? g : g; if (!o.index) { const n = o.attributes.position.count; o.setIndex([...Array(n).keys()]); } return o; }, P = [];
    const add = (g, c, k) => P.push(paint(flat(g), c, k));
    add(cyl(.0125, .0098, -.33, -1.04, 0, 0), st, S); add(cyl(.0125, .0125, -1.02, -1.055, 0, 0), sl, S); add(cyl(.0090, .0090, -.36, -.92, 0, -.026), st, S); add(cyl(.0125, .0125, -.915, -.93, 0, -.018), sl, S);
    add(side(smooth([[-.36, .004], [-.36, -.048], [-.44, -.050], [-.60, -.043], [-.665, -.030], [-.66, -.004], [-.5, .006]]), .046, .012), wd, W);
    add(side([[-.355, .017], [-.355, -.044], [-.17, -.050], [-.145, -.020], [-.150, .020], [-.20, .026]], .036, .005), sl, S); add(box(.0185, .000, -.255, .002, .020, .072), bk, B);
    add(side(smooth([[-.165, .014], [-.165, -.038], [-.10, -.072], [-.03, -.090], [.12, -.128], [.17, -.135], [.175, -.02], [.10, -.018], [-.03, -.022], [-.11, -.010]]), .044, .014), wd, W); add(side([[.176, -.018], [.176, -.138], [.196, -.140], [.196, -.016]], .044, .006), bk, B);
    { const c = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * PI * 1.9 + .15; c.push(V(0, -.075 - .024 * sin(a) * .9, -.185 + .046 * cos(a))); } this.lever = new T.Mesh(paint(tube(c, c.map(() => .0045), 8), sl, S), m); this.g.add(this.lever); }
    add(cyl(.0135, .0135, -.10, -.37, 0, .062), bk, [.28, 0, 0, 1]); add(cyl(.0135, .0240, -.37, -.415, 0, .062, 28), bk, [.28, 0, 0, 1]); add(cyl(.0240, .0240, -.415, -.475, 0, .062, 28), bk, [.28, 0, 0, 1]); add(cyl(.0205, .0135, -.075, -.115, 0, .062, 28), bk, [.28, 0, 0, 1]); add(cyl(.0205, .0205, -.045, -.075, 0, .062, 28), bk, [.28, 0, 0, 1]);
    add(cyl(.0242, .0242, -.455, -.460, 0, .062, 28), or, B); add(cyl(.0085, .0085, -.215, -.235, 0, .0805), bk, B); { const g = new T.CylinderGeometry(.0085, .0085, .018, 14); g.translate(0, .083, -.24); add(g, bk, B); } { const g = new T.CylinderGeometry(.0085, .0085, .018, 14); g.rotateZ(PI / 2); g.translate(.021, .062, -.24); add(g, bk, B); }
    for (const z of [-.18, -.31]) add(box(0, .038, z, .018, .034, .016), bk, S); { const g = new T.SphereGeometry(.004, 8, 6); g.translate(0, .020, -1.03); add(g, or, B); }
    add(box(.0, -.066, .055, .049, .034, .092), hex('#3b4426'), [.9, 0, 0, 1]); for (let i = 0; i < 4; i++) { const g = new T.CylinderGeometry(.0058, .0058, .05, 10); g.rotateX(-.1); g.translate(.027, -.058, .024 + i * .0205); add(g, br, [.08, 0, 0, 1]); }
    this.body = new T.Mesh(join(P), m); this.body.frustumCulled = this.lever.frustumCulled = false; this.g.add(this.body); this.cam = new T.PerspectiveCamera(50, 1, .02, 8); this.kick = 0; this.act = 0; this.load = 0; this.yaw = 0; this.pit = 0;
    this.tip = V(0, 0, -1.07);
  }
  /* cam: the eye. z: how far into the scope. ay, ap: where the barrel should point, relative to the view */
  pose(cam, dt, z, ay, ap, t, tall, shy) {
    this.kick *= Math.exp(-7 * dt); this.act = Math.max(0, this.act - dt / .62); this.load = Math.max(0, this.load - dt); const k = 1 - Math.exp(-12 * dt); this.yaw = lerp(this.yaw, ay, k); this.pit = lerp(this.pit, ap, k);
    const a = this.act > 0 ? sin(PI * (1 - this.act)) : 0, L = this.load > 0 ? ss(0, .3, this.load) * ss(1.5, 1.2, this.load) : 0, zz = ss(0, .75, z), x = lerp(tall ? .112 : .25, 0, zz), y = lerp(tall ? -.262 : -.205, -.066, zz) - L * .07 - shy * .5, zp = lerp(tall ? -.50 : -.40, -.04, zz);
    this.g.position.set(x + sin(t * .9) * .0016, y + sin(t * 1.7) * .0018 - a * .012, zp + this.kick * .085 + a * .01); this.g.rotation.order = 'YXZ'; this.g.rotation.set(this.pit * .9 + this.kick * .16 + a * .05 + L * .5 + lerp(tall ? .045 : .03, 0, zz), this.yaw * .9 + lerp(tall ? .02 : .10, 0, zz) + L * .2, a * -.16 + L * -.5 + lerp(-.06, 0, zz)); this.g.updateMatrix(); this.g.matrix.premultiply(cam.matrixWorld); this.g.matrixAutoUpdate = false;
    this.lever.position.set(0, 0, 0); this.lever.rotation.x = 0; this.lever.matrix.makeTranslation(0, -.045, -.24).multiply(new T.Matrix4().makeRotationX(a * .95)).multiply(new T.Matrix4().makeTranslation(0, .045, .24)); this.lever.matrixAutoUpdate = false; this.g.visible = z < .82 && shy < .98; this.g.updateMatrixWorld(true);
    const c = this.cam; c.fov = cam.userData.base || cam.fov; c.aspect = cam.aspect; c.updateProjectionMatrix(); c.matrixWorld.copy(cam.matrixWorld); c.matrixWorldInverse.copy(cam.matrixWorldInverse); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false;
  }
  muzzle(o) { return o.copy(this.tip).applyMatrix4(this.g.matrixWorld); }
}
/* the round itself, for the camera to follow */
export function round_() { const br = hex('#b06a34'), g = new T.LatheGeometry([[0, .062], [.004, .056], [.009, .044], [.0135, .026], [.015, .008], [.015, -.03], [.0135, -.034], [.0148, -.038], [.0148, -.05], [.012, -.058], [0, -.058]].map(p => new T.Vector2(...p)), 28); g.rotateX(PI / 2); g.computeVertexNormals(); const m = new T.Mesh(paint(g, br, [.05, 0, 0, 1]), mat(RV, RF, { uHot: { value: 0 } }, { side: T.DoubleSide })); m.visible = false; m.frustumCulled = false; return m; }
