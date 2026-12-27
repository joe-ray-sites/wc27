/* The loading-screen shield: camo stained glass with one of eight weapons, in 3D (three.js).
   Shared by the WorkCrew app and the Men's Retreat app; tools/build.py copies this folder into each
   publish/assets/shield/. The page loads it with import() and falls back to the flat drawn shield if it
   cannot run (no WebGL, an old browser, no signal on a first visit).
     STYLES           the designs: [id, name]
     createShield()   → { play(el, id, onWhole), rest(el, id), clear() }, one canvas moved between places */
import * as THREE from './three.module.min.js';

/* ── Building blocks ── */
const mats = new Map();
function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshStandardMaterial({
      color, roughness: o.r ?? 0.72, metalness: o.m ?? 0, flatShading: !!o.flat,
      emissive: o.glow ? new THREE.Color(o.glow) : 0x000000, emissiveIntensity: o.gi ?? 1,
      transparent: o.op != null, opacity: o.op ?? 1, side: o.two ? THREE.DoubleSide : THREE.FrontSide,
    }));
  }
  return mats.get(key);
}

const asMat = (c) => (c && c.isMaterial ? c : mat(c ?? '#ffffff'));
function mesh(geo, c, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, Array.isArray(c) ? c : asMat(c));
  m.position.set(x, y, z);
  return m;
}
function group(...kids) { const g = new THREE.Group(); kids.flat().forEach((k) => g.add(k)); return g; }
const at = (o, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); return o; };

// A texture painted on a 2D canvas.
function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const painted = (w, h, draw, o = {}) => new THREE.MeshStandardMaterial({ map: paint(w, h, draw), roughness: o.r ?? 0.7, transparent: !!o.clear, side: o.two ? THREE.DoubleSide : THREE.FrontSide });
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
function rand(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 16807) % 2147483647; return (s & 0xfffffff) / 0x10000000; }; }

// The stage a piece is built on. `part` registers something that comes apart in "why" and together in "built".
class Stage {
  constructor(seed) { this.root = new THREE.Group(); this.parts = []; this.rnd = rand(seed + 3); }
  add(...o) { o.flat().forEach((x) => this.root.add(x)); return o[0]; }
  part(obj, { from, spin, d = 0, s = 1 } = {}) {
    const h = new THREE.Group(); h.add(obj); this.root.add(h);
    const r = this.rnd, a = r() * Math.PI * 2, R = 1.1 + r() * 1.5;
    this.parts.push({
      h, d, s, c: obj.position.clone(), ph: r() * 6.28,
      from: new THREE.Vector3(...(from ?? [Math.cos(a) * R, 0.5 + r() * 1.5, Math.sin(a) * R * 0.7])),
      spin: new THREE.Euler(...(spin ?? [(r() - 0.5) * 1.7, (r() - 0.5) * 2.2, (r() - 0.5) * 1.7])),
    });
    return obj;
  }
  // a = 1 whole, a = 0 in pieces
  pose(a, t) {
    const q = Stage.q, v = Stage.v, e = Stage.e;
    for (const p of this.parts) {
      const k = 1 - ease(clamp(a * 1.5 - p.d * 0.5));
      p.h.visible = true;
      if (k < 0.001) { p.h.position.set(0, 0, 0); p.h.quaternion.identity(); p.h.scale.setScalar(1); continue; }
      e.set(p.spin.x * k, p.spin.y * k + Math.sin(t * 0.4 + p.ph) * 0.12 * k, p.spin.z * k); q.setFromEuler(e);
      const s = mix(1, p.s, k);
      v.copy(p.c).multiplyScalar(-s).applyQuaternion(q).add(p.c);           // turn about the part's own centre
      p.h.position.set(v.x + p.from.x * k, v.y + p.from.y * k + Math.sin(t * 0.7 + p.ph) * 0.12 * k, v.z + p.from.z * k);
      p.h.quaternion.copy(q); p.h.scale.setScalar(s);
    }
  }
}
Stage.q = new THREE.Quaternion(); Stage.v = new THREE.Vector3(); Stage.e = new THREE.Euler();

/* ── The shield and its weapons ── */
// style: which weapon is set in the glass; see STYLES for the list
function buildShield(seed = 4, style = 'one') {
  const st = new Stage(seed);
  const S = 0.033, metal = mat('#D2D2A6', { r: 0.3, m: 0.75 });
  const path = new THREE.Shape(); path.moveTo(0, 41.5); path.lineTo(36, 29.5); path.lineTo(36, 3); path.bezierCurveTo(36, -18, 21, -33.5, 0, -42.5); path.bezierCurveTo(-21, -33.5, -36, -18, -36, 3); path.lineTo(-36, 29.5);
  const rim = path.getPoints(20).map((p) => p.multiplyScalar(S)), inset = (k) => rim.map((p) => new THREE.Vector2(p.x * k, p.y * k));
  const clip = (pts, f) => pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], a = f(p), b = f(q), out = a >= 0 ? [p] : []; if (a * b < 0) out.push(p.clone().lerp(q, a / (a - b))); return out; });
  const slab = (shape, d, b, m) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 }); g.translate(0, 0, -d / 2); return mesh(g, m); };
  const inner = inset(0.9), gap = 0.014, r = rand(8);
  const glassOf = (hex, glow = 0.3, k = 0) => { const c = new THREE.Color(hex).offsetHSL(0, 0.05, k); return new THREE.MeshPhysicalMaterial({ color: c, map: ripple, emissive: c, emissiveIntensity: glow, roughness: 0.1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, ior: 1.5, specularIntensity: 1 }); };
  const ripple = painted(256, 256, (g, W, H) => { const q = rand(3); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); for (let k = 0; k < 90; k++) { g.strokeStyle = 'rgba(0,0,0,' + (0.04 + q() * 0.08) + ')'; g.lineWidth = 2 + q() * 6; g.beginPath(); const y = q() * H; g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + (q() - 0.5) * 40, W * 0.7, y + (q() - 0.5) * 40, W, y + (q() - 0.5) * 30); g.stroke(); } }).map;
  ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping; ripple.repeat.set(0.9, 0.9);

  // Stained glass cut like camo. The face is split into cells that are stretched sideways (a Voronoi
  // pattern worked out in a squashed space), then every edge is bent by one smooth wave field, so
  // neighbouring panes keep sharing the same wobbly border and the blobs read as camouflage.
  const SQ = 2.1;                                                  // sideways stretch of each blob
  const toQ = (p) => new THREE.Vector2(p.x, p.y * SQ), fromQ = (p) => new THREE.Vector2(p.x, p.y / SQ);
  const warp = (p) => new THREE.Vector2(
    p.x + 0.075 * Math.sin(p.y * 5.3 + 0.7) + 0.04 * Math.sin(p.y * 11.7 + p.x * 3.1 + 2.0),
    p.y + 0.06 * Math.sin(p.x * 4.6 + 1.9) + 0.035 * Math.sin(p.x * 10.3 - p.y * 4.2 + 0.4));
  const dense = (pts, step = 0.035) => pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(p.distanceTo(q) / step)); return Array.from({ length: n }, (_, k) => p.clone().lerp(q, k / n)); });
  const side = (pts, k = 0) => (p) => Math.min(...pts.map((a, i) => { const b = pts[(i + 1) % pts.length], e = b.clone().sub(a); return -((e.x * (p.y - a.y) - e.y * (p.x - a.x)) / e.length()) - k; }));
  // Panes start from a region larger than the window and are cut to it only after they are bent, so
  // every outer pane runs right under the gold rim and none stops short of it.
  const outerQ = inset(1.3).map(toQ), seeds = [];
  // Cut against one straight edge of the window at a time, so its corners and points stay filled.
  const win = inset(0.935), cut = (pts) => win.reduce((acc, a, i) => { const b = win[(i + 1) % win.length], e = b.clone().sub(a); return acc.length < 3 ? acc : clip(acc, (p) => -(e.x * (p.y - a.y) - e.y * (p.x - a.x)) / e.length()); }, pts);
  while (seeds.length < 24) { const p = new THREE.Vector2((r() - 0.5) * 2.4, (r() - 0.5) * 2.8); if (side(inner)(p) > 0.05) seeds.push(toQ(p)); }
  const greens = ['#45583A', '#55582F', '#2B351C', '#6C7653', '#3F4A26', '#7A7E52', '#5C6B3E', '#1D2613'];
  seeds.forEach((si, i) => {
    let pts = outerQ.map((p) => p.clone());
    seeds.forEach((sj, j) => { if (i === j) return; const d = sj.clone().sub(si), m = si.clone().add(sj).multiplyScalar(0.5), L = d.length(); pts = clip(pts, (p) => -((p.x - m.x) * d.x + (p.y - m.y) * d.y) / L - gap * 1.6); });
    if (pts.length < 3) return;
    pts = cut(dense(pts.map(fromQ)).map(warp));              // bend it, then cut it to the window
    if (pts.length < 3) return;
    const a = r() * 6.283, R = 1.2 + r() * 1.3;
    st.part(group(slab(new THREE.Shape(pts), 0.06, 0.012, glassOf(greens[i % greens.length], 0.3, (r() - 0.5) * 0.06))), { d: 0.1 + (i / seeds.length) * 0.5, from: [Math.cos(a) * R, Math.sin(a) * R * 0.9, 0.4 + r() * 0.8], spin: [(r() - 0.5) * 2.4, (r() - 0.5) * 2.8, (r() - 0.5) * 2.4] });
  });
  // The dark leading behind the glass, which only shows as thin lines between the panes. It is not one
  // of the flying pieces: it stays invisible until the last pane has landed, then fades in behind them.
  const backMat = mat('#15130D', { r: 0.45, m: 0.6 }).clone(), back = st.add(at(slab(new THREE.Shape(inset(0.93)), 0.05, 0.01, backMat), 0, 0, -0.05));
  const pose = st.pose.bind(st);
  st.pose = (a, t) => { pose(a, t); const k = clamp((a - 0.87) / 0.1); back.visible = k > 0; backMat.transparent = k < 1; backMat.opacity = k; };
  // The gold rim
  const frame = new THREE.Shape(inset(1.03)); frame.holes.push(new THREE.Path(inset(0.915))); st.part(group(slab(frame, 0.2, 0.03, metal)), { d: 0.1, from: [0, 0.15, -0.75], spin: [0, 0.35, 0.05] });

  // Swords in glass: each piece leaded on a dark outline set into the window.
  const V = (xy) => xy.map(([x, y]) => new THREE.Vector2(x, y));
  const grow = (pts, k) => { const c = pts.reduce((s, p) => s.add(p), new THREE.Vector2()).multiplyScalar(1 / pts.length); return pts.map((p) => { const v = p.clone().sub(c); return c.clone().add(v.multiplyScalar(1 + k / Math.max(0.05, v.length()))); }); };
  const oval = (cx, cy, rx, ry, n = 8) => Array.from({ length: n }, (_, k) => [cx + Math.cos((k + 0.5) / n * 6.283) * rx, cy + Math.sin((k + 0.5) / n * 6.283) * ry]);
  const lead = mat('#15130D', { r: 0.45, m: 0.6 });
  const leaded = (parts) => group(...parts.flatMap(([xy, hex, glow]) => { const pts = V(xy); return [at(slab(new THREE.Shape(grow(pts, 0.026)), 0.03, 0.008, lead), 0, 0, 0), at(slab(new THREE.Shape(pts), 0.04, 0.01, glassOf(hex, glow)), 0, 0, 0.03)]; }));
  const gladius = () => leaded([
    [[[-0.105, 0.36], [0, 0.36], [0, -1.06], [-0.1, -0.7], [-0.088, -0.15]], '#E2E5D8', 0.42],
    [[[0, 0.36], [0.105, 0.36], [0.088, -0.15], [0.1, -0.7], [0, -1.06]], '#A3AB97', 0.32],
    [[[-0.155, 0.36], [0.155, 0.36], [0.145, 0.44], [0.085, 0.5], [-0.085, 0.5], [-0.145, 0.44]], '#4A2F1B', 0.3],
    [[[-0.052, 0.5], [0.052, 0.5], [0.06, 0.55], [0.052, 0.6], [-0.052, 0.6], [-0.06, 0.55]], '#8A5E38', 0.3],
    [[[-0.052, 0.6], [0.052, 0.6], [0.06, 0.65], [0.052, 0.7], [-0.052, 0.7], [-0.06, 0.65]], '#7A5130', 0.3],
    [oval(0, 0.79, 0.11, 0.095, 12), '#5A3A22', 0.32]
  ]);

  // Tools for the other weapons. Their dark outline is a true offset of the shape, so long shafts and
  // curved axe heads get an even lead line all the way round.
  const outline = (pts) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.03, bevelEnabled: true, bevelSize: 0.026, bevelThickness: 0.008, bevelSegments: 1 }); g.translate(0, 0, -0.015); return mesh(g, lead); };
  const glazed = (parts) => group(...parts.flatMap(([xy, hex, glow]) => { const pts = V(xy); return [outline(pts), at(slab(new THREE.Shape(pts), 0.04, 0.01, glassOf(hex, glow)), 0, 0, 0.03)]; }));
  const curve = ([ax, ay], [cx, cy], [bx, by], n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]; });
  const bar = (w, y0, y1) => [[-w, y0], [w, y0], [w, y1], [-w, y1]];
  const flip = (xy) => xy.map(([x, y]) => [-x, y]), up = (xy, dy) => xy.map(([x, y]) => [x, y + dy]);
  const LIGHT = ['#E2E5D8', 0.42], STEEL = ['#A3AB97', 0.32], SHADE = ['#7F8876', 0.28], DARK = ['#4A2F1B', 0.3], TIP = ['#5A3A22', 0.32], WOOD = ['#8A5E38', 0.3], WOOD2 = ['#7A5130', 0.3];
  // One axe blade, to the right of the shaft: a darker cheek and a bright, curved cutting edge.
  const axeBlade = (dy = 0) => [
    [up([...curve([0.085, 0.8], [0.27, 0.8], [0.42, 0.98]), ...curve([0.42, 0.98], [0.56, 0.62], [0.42, 0.24]).slice(1), ...curve([0.42, 0.24], [0.27, 0.46], [0.085, 0.46]).slice(1)], dy), ...STEEL],
    [up([...curve([0.45, 1.0], [0.59, 0.62], [0.45, 0.22]), ...curve([0.5, 0.17], [0.84, 0.62], [0.5, 1.05])], dy), ...LIGHT]
  ];
  // A wooden shaft with a wrapped grip near the bottom and a round end.
  const haft = (w, y0, y1) => [
    [oval(0, y0 + 0.06, w * 1.7, 0.065, 12), ...TIP],
    [bar(w * 1.08, y0 + 0.14, y0 + 0.24), ...WOOD2], [bar(w * 1.08, y0 + 0.25, y0 + 0.35), ...WOOD], [bar(w * 1.08, y0 + 0.36, y0 + 0.46), ...WOOD2],
    [bar(w, y0 + 0.48, y1), ...WOOD]
  ];
  // The blade sits on `side` (1 right, -1 left), with a small square back opposite.
  const axe = (side = 1) => { const f = side > 0 ? (x) => x : flip; return glazed([...haft(0.052, -1.08, 0.94), ...axeBlade().map(([xy, ...c]) => [f(xy), ...c]), [f([[-0.085, 0.5], [-0.19, 0.53], [-0.19, 0.73], [-0.085, 0.76]]), ...SHADE]]); };
  // Lay a weapon across the shield: turned, scaled, pivoting on the point `pivot` along its length.
  const laid = (w, { turn = 0, k = 1, pivot = 0, y = 0, z = 0.06 }) => { w.position.y = -pivot; const g = group(w); g.scale.setScalar(k); return at(group(g), 0, y, z, 0, 0, turn); };

  if (style === 'axes') {
    // They spin in from either side, blades outward.
    [[0.66, -1, 0.06], [-0.66, 1, 0.14]].forEach(([turn, side, z], i) => st.part(laid(axe(side), { turn, k: 0.86, pivot: 0.02, y: 0.13, z }), { d: 0.8 + i * 0.18, from: [i ? 1.9 : -1.9, 0.9, 0.6], spin: [0, 0, i ? -4.2 : 4.2] }));
  } else if (style === 'doubleaxe') {
    const w = glazed([...haft(0.06, -0.86, 0.94), ...axeBlade(), ...axeBlade().map(([xy, ...c]) => [flip(xy), ...c]), [[[-0.06, 0.97], [0.06, 0.97], [0, 1.2]], ...LIGHT]]);
    st.part(laid(w, { k: 1.0, y: -0.17 }), { d: 0.95, from: [0, 2.1, 0.5], spin: [0, 0, 3.6] });
  } else if (style === 'hammer') {
    const face = [[0.47, 0.37], [0.56, 0.42], [0.56, 0.84], [0.47, 0.89]], cheek = [[0.15, 0.42], [0.44, 0.42], [0.44, 0.84], [0.15, 0.84]];
    const w = glazed([...haft(0.075, -0.9, 0.4), [bar(0.12, 0.42, 0.84), ...DARK], [flip(cheek), ...LIGHT], [cheek, ...STEEL], [flip(face), ...STEEL], [face, ...LIGHT], [[[-0.1, 0.87], [0.1, 0.87], [0.07, 0.95], [-0.07, 0.95]], ...TIP]]);
    // Swings over from high on the right and slams down.
    st.part(laid(w, { k: 1.1, y: -0.02 }), { d: 1, from: [0.9, 1.7, 0.7], spin: [0, 0, -1.7] });
  } else if (style === 'spears') {
    const leafL = [[0, 0.56], ...curve([-0.05, 0.56], [-0.21, 0.78], [0, 1.2])], leafR = flip(leafL);
    const spear = () => glazed([[leafL, ...LIGHT], [leafR, ...STEEL], [bar(0.055, 0.45, 0.53), ...DARK], [bar(0.04, -0.2, 0.43), ...WOOD], [bar(0.046, -0.42, -0.22), ...WOOD2], [bar(0.04, -1.02, -0.44), ...WOOD], [[[-0.04, -1.04], [0.04, -1.04], [0, -1.16]], ...SHADE]]);
    // They thrust up along their own length and cross low.
    [[0.55, 0.06], [-0.55, 0.14]].forEach(([turn, z], i) => { const sx = Math.sin(turn), cy = Math.cos(turn); st.part(laid(spear(), { turn, k: 0.88, pivot: -0.22, y: -0.12, z }), { d: 0.8 + i * 0.18, from: [sx * 2.3, -cy * 2.3, 0.4], spin: [0, 0, 0] }); });
  } else if (style === 'bow') {
    const arc = (a0, a1, n = 18) => { const o = [], q = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, th = 0.026 + 0.05 * Math.sin(a), c = Math.cos(a), h = Math.sin(a); o.push([c * (0.82 + th), h * (0.62 + th)]); q.unshift([c * (0.82 - th), h * (0.62 - th)]); } return [...o, ...q]; };
    const line = ([ax, ay], [bx, by], w) => { const L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L * w, ny = (bx - ax) / L * w; return [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]]; };
    const bow = glazed([[arc(0.05, 1.36), ...WOOD], [arc(1.4, 1.74), ...DARK], [arc(1.78, 3.09), ...WOOD2], [line([0.82, 0.0], [0.02, -0.62], 0.011), ...LIGHT], [line([-0.82, 0.0], [-0.02, -0.62], 0.011), ...LIGHT]]);
    const vane = [[0.045, -0.24], [0.16, -0.36], [0.16, -0.62], [0.045, -0.52]];
    const arrow = glazed([[bar(0.032, -0.66, 0.8), ...WOOD], [[[0, 0.83], [-0.13, 0.83], [0, 1.14]], ...LIGHT], [[[0, 0.83], [0.13, 0.83], [0, 1.14]], ...STEEL], [vane, ...STEEL], [flip(vane), ...LIGHT]]);
    st.part(laid(bow, { y: -0.12 }), { d: 0.75, from: [0, 1.6, 0.4], spin: [0, 0, 0.9] });
    st.part(laid(arrow, { y: -0.12, z: 0.15 }), { d: 1, from: [0, -2.6, 0.3], spin: [0, 0, 0] });      // shot up into place
  } else if (style === 'swordaxe') {
    st.part(laid(axe(1), { turn: -0.68, k: 0.88, pivot: 0.02, y: 0.11, z: 0.06 }), { d: 0.8, from: [1.9, 0.9, 0.6], spin: [0, 0, -4.2] });
    st.part(laid(gladius(), { turn: 0.68, k: 1.01, pivot: -0.175, y: 0.08, z: 0.14 }), { d: 0.98, from: [-1.5, 1.7, 0.6], spin: [0, 0, 1.2] });
  } else if (style === 'crossed') {
    // Two gladii, the short Roman sword: a round pommel, a ridged grip and a half-round guard, all in
    // browns, and a broad blade with a slight waist and a long point. No tip on the pommel.
    // Each sword turns about a point on the upper-middle of its blade, and that is where they cross.
    [[0.7, 0.06], [-0.7, 0.13]].forEach(([turn, z], i) => { const g = gladius(); g.position.y = 0.175; const sw = group(g); sw.scale.setScalar(1.01); st.part(at(group(sw), 0, -0.09, z, 0, 0, turn), { d: 0.8 + i * 0.18, from: [i ? 1.5 : -1.5, 1.7, 0.6], spin: [0, 0, i ? -1.2 : 1.2] }); });
  } else {
    // One upright sword: the blade in two halves, light and shade, a brown guard, and the
    // crossed swords' ridged grip and round pommel.
    const sword = leaded([
      [[[-0.13, 0.26], [0, 0.26], [0, -0.96], [-0.13, -0.7]], '#DCE0D2', 0.42],
      [[[0, 0.26], [0.13, 0.26], [0.13, -0.7], [0, -0.96]], '#9EA693', 0.32],
      [[[-0.48, 0.29], [-0.42, 0.25], [0.42, 0.25], [0.48, 0.29], [0.48, 0.37], [0.42, 0.41], [-0.42, 0.41], [-0.48, 0.37]], '#5A3A22', 0.32],
      [[[-0.062, 0.41], [0.062, 0.41], [0.072, 0.49], [0.062, 0.57], [-0.062, 0.57], [-0.072, 0.49]], '#8A5E38', 0.3],
      [[[-0.062, 0.57], [0.062, 0.57], [0.072, 0.65], [0.062, 0.73], [-0.062, 0.73], [-0.072, 0.65]], '#7A5130', 0.3],
      [oval(0, 0.838, 0.132, 0.114, 12), '#5A3A22', 0.32]
    ]);
    st.part(at(group(sword), 0, 0, 0.06), { d: 0.95, from: [0, 2.0, 0.5], spin: [0, -1.5, 0] });
  }
  st.root.position.y = -0.12;                          // the crest sits a touch high without the sword's weight
  return { st };
}

// One canvas, one renderer, the portfolio's studio light.
function stage(canvas, { fov = 30, dist = 6.6 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, 0.3, 60);
  cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0);
  {
    const s = new THREE.Scene(), P = (c, i, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color('#8d948a');
    P('#fff4e0', 5, 8, 8, 5, 9, 6); P('#dfe9ea', 2.4, 10, 6, -9, 4, 3); P('#ffffff', 2, 14, 3, 0, 5, -9); P('#5a5140', 1, 20, 20, 0, -8, 0);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.04).texture; pm.dispose();
  }
  const sun = new THREE.DirectionalLight('#fff', 2.4); sun.position.set(3, 5, 6); scene.add(sun);
  const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const api = { renderer, scene, cam, fit, onfit: null };
  let w0 = 0, h0 = 0;
  new ResizeObserver(() => { if (canvas.clientWidth === w0 && canvas.clientHeight === h0) return; w0 = canvas.clientWidth; h0 = canvas.clientHeight; fit(); if (api.onfit) api.onfit(); }).observe(canvas);
  return api;
}
const STYLES = [['one', 'One sword'], ['crossed', 'Crossed swords'], ['axes', 'Crossed battle axes'], ['doubleaxe', 'Double-bladed axe'], ['hammer', 'War hammer'], ['spears', 'Crossed spears'], ['bow', 'Bow and arrow'], ['swordaxe', 'Sword and axe']];

/* ── In the page ──
   One canvas serves both places: it plays the assembly on the loading screen, then moves to the Home
   photo as the watermark, where it turns slowly. It draws only while it can be seen. */
function createShield({ still = false } = {}) {
  const canvas = document.createElement('canvas'), S = stage(canvas);
  let now = null, id = null, mode = '', t = 0, e = 0, last = 0, raf = 0, whole = null, seen = true;
  canvas.setAttribute('aria-hidden', 'true');
  function load(next) {
    if (next === id && now) return;
    if (now) { S.scene.remove(now.root); now.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    id = next; now = buildShield(4, id).st; S.scene.add(now.root);
  }
  function draw() {
    const a = mode === 'play' && !still ? clamp((e - 0.15) / 2.1) : 1, r = now.root.rotation;
    now.pose(a, t);
    if (mode === 'play') { r.x = 0; r.y = still ? 0 : (1 - ease(a)) * 0.9 + Math.sin(e * 0.6) * 0.12 * ease(a); }
    else { r.y = -0.32 + (still ? 0 : Math.sin(t * 0.45) * 0.14); r.x = still ? 0 : Math.sin(t * 0.3) * 0.04; }
    S.renderer.render(S.scene, S.cam);
    if (a >= 1 && whole) { const f = whole; whole = null; f(); }
  }
  function tick(ms) {
    raf = requestAnimationFrame(tick);
    const dt = (ms - last) / 1000;
    if (mode === 'rest' && dt < 0.03) return;                    // the slow turn needs only 30 frames a second
    last = ms; t += Math.min(dt, 0.05); e += Math.min(dt, 0.05);  // a stall while the page loads never skips the assembly
    draw();
  }
  function run() {
    cancelAnimationFrame(raf); raf = 0;
    if (!mode || !seen || document.hidden || canvas.clientWidth === 0) return;
    if (still) { draw(); return; }
    last = performance.now(); raf = requestAnimationFrame(tick);
  }
  function put(el, m, dist) { mode = m; el.appendChild(canvas); S.cam.position.z = dist; S.fit(); seen = true; }
  S.onfit = () => { if (now && mode) { if (!raf) run(); if (now) draw(); } };
  document.addEventListener('visibilitychange', run);
  new IntersectionObserver((en) => { seen = en[en.length - 1].isIntersecting; run(); }).observe(canvas);
  return {
    canvas,
    play(el, next, onWhole) { load(next); put(el, 'play', 11.8); e = 0; whole = onWhole || null; draw(); run(); },
    rest(el, next) { load(next || id); whole = null; put(el, 'rest', 6.6); draw(); run(); },
    get id() { return id; }
  };
}

export { STYLES, createShield };
