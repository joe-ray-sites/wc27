/* How the animals behave: grazing, spooking, crossing, charging, hunting the doe. */
import { V, lerp, clamp, near, sin, cos, atan2, hypot, abs, PI, max, min, sign } from './core.js';
import { Beast } from './beasts.js';
import { figLeaf } from './fx.js';
const wrap = a => atan2(sin(a), cos(a)), R = Math.random;
export class Herd {
  constructor(W) { this.W = W; this.l = []; this.ward = null; }
  clear() { for (const e of this.l) { e.b.free(); if (e.leaf) this.W.scene.remove(e.leaf); } this.l = []; this.ward = null; }
  edge(d, s) { const S = this.W.S; return S.mid(d) + s * (S.half(d) + 7); }
  dry(x, d) { return this.W.h(x, -d) > this.W.lakeY + .45; }
  put(kind, v, x, z, a) { const b = new Beast(this.W, kind, v), e = { b, kind, v, hp: 2, path: [], i: 0, wait: 0, st: 'go', role: 'game', spook: 0, delay: 0, turn: 0 }; b.p.set(x, this.W.h(x, z), z); b.a = a; this.l.push(e); return e; }
  /* one line of a wave */
  spawn([kind, v, how, s, d, delay = 0, extra], reach = 1) {
    d *= how === 'a' ? .92 : how === 'w' ? .80 : 1;
    const S = this.W.S, W = this.W; const X = how === 'g' || how === 'p' ? s * S.half(d) * .8 * reach : 0; while (d > 24 && !(this.dry(S.mid(d) + X, d) && W.seen(S.mid(d) + X, -d, .35))) d -= 2; let e;
    if (how === 'g' || how === 'p') { const x = S.mid(d) + s * S.half(d) * .8 * reach; e = this.put(kind, v, x, -d, how === 'p' ? (R() > .5 ? 1 : -1) * (1.57 + (R() - .5) * .3) : (s > 0 ? -1 : 1) * (1.57 + (R() - .5) * 1.1)); e.b.gr = how === 'g' ? 1 : 0; e.st = 'graze'; e.wait = 9 + R() * 5; if (how === 'p') this.pose_(e); }
    else if (how === 'a') { const x = S.mid(d) + s * S.half(d) * .9; e = this.put(kind, v, x, -d, atan2(-x, d)); e.role = 'charge'; e.st = 'wait'; e.wait = 1.4; e.weave = R() * 6; }
    else if (how === 'w') { e = this.put(kind, v, this.edge(d, s), -d, -s * 1.57); e.role = 'wolf'; e.st = 'stalk'; e.weave = R() * 6; }
    else { const x0 = this.edge(d, s), z1 = d + (R() - .5) * 8, stop = how === 'c'; e = this.put(kind, v, x0, -d, -s * 1.57); const g = how === 'r' ? .82 : .9; e.path = stop ? [{ x: S.mid(z1) + s * S.half(z1) * .22 * reach, z: -z1, g: 'trot', act: R() > .4 ? 'gr' : 'al', wait: 5 + R() * 3 }, { x: this.edge(z1 + 8, -s), z: -z1 - 8, g: 'trot', out: 1 }] : [{ x: S.mid(d), z: -z1, g: 'run', k: g }, { x: this.edge(z1 + 6, -s), z: -z1 - 6, g: 'run', k: g, out: 1 }]; }
    e.delay = delay; e.pace = how === 'r' ? (kind === 'rabbit' ? .9 : .78) : 1; e.target = !extra && !['doe', 'cow', 'rabbit', 'fox'].includes(kind) && how !== 'p'; if (kind === 'rabbit' || kind === 'fox') e.role = 'critter'; if (kind === 'doe' || kind === 'cow') e.role = 'doe'; if (how === 'p') e.role = 'poser'; if (kind === 'bear') e.hp = 3; if (kind === 'moose') e.hp = 3; e.b.mesh.visible = e.b.sh.visible = !delay; return e;
  }
  pose_(e) { const b = e.b, n = new Beast(this.W, e.kind, e.v, 1); n.p.copy(b.p); n.p.y += .05; n.a = b.a; b.free(); e.b = n; n.gr = 0; n.al = .6; n.pose(0); if (R() > .25 || !this.l.some(q => q.leaf)) { const f = e.leaf = figLeaf(); this.W.scene.add(f); n.at(0, .42 * 1, .72, -.36, f.position); f.position.x += 0; f.rotation.y = n.a; const s = b.p.distanceTo(V(0, 8, 0)) > 0 ? 1 : 1; f.scale.setScalar(1.05 * s); const to = V(0, 8, 0).sub(n.p).normalize(); n.at(0, 0, .72, -.40, f.position).addScaledVector(to, .10); } }
  protect(kind, d) { const x = this.W.S.mid(d), e = this.put(kind, 0, x, -d, .4); e.role = 'ward'; e.st = 'ward'; e.b.gr = 1; e.wait = 1e9; this.ward = e; return e; }
  /* a rifle goes off: everything that hears it runs */
  boom() { for (const e of this.l) if (!e.b.dead && !e.gone && (e.role === 'game' || e.role === 'doe' || e.role === 'critter') && !e.delay && !e.spook) e.spook = .12 + R() * .4; if (this.ward) this.ward.fear = 1.6; }
  flee(e) { const b = e.b, S = this.W.S, d = -b.p.z, s = abs(b.p.x - S.mid(d)) > 5 ? sign(b.p.x - S.mid(d)) : (sin(b.a) >= 0 ? 1 : -1); e.st = 'go'; e.i = 0; e.wait = 0; e.pace = max(e.pace, .92); const f = e.path.length && e.path.at(-1).out && b.v > 5 ? sign(e.path.at(-1).x) : R() > .38 ? -s : s, d2 = clamp(d + 4 + R() * 9, 38, 80); e.path = [{ x: S.mid(d2) + f * S.half(d2) * .3, z: -d2, g: 'run' }, { x: this.edge(d2 + 6, f), z: -d2 - 6, g: 'run', out: 1 }]; if (kindSmall(e.kind)) e.path.shift(); }
  step(dt, real) {
    const W = this.W; for (const e of this.l) { const b = e.b; if (e.gone) continue; if (e.delay > 0) { e.delay -= dt; if (e.delay > 0) continue; e.delay = 0; b.mesh.visible = b.sh.visible = true; }
      if (e.role === 'poser') { if (e.fall) { e.ft = min(1, (e.ft || 0) + dt * 1.8); b.lean = e.ft * e.ft * 1.5; b.pose(0); if (e.leaf) e.leaf.visible = e.ft < .05; } continue; }
      if (b.dead) { b.dead = min(1.02, b.dead + dt * (b.K.rack === 'elk' || e.kind === 'moose' ? .85 : 1.12)); b.v *= Math.exp(-2.6 * dt); b.p.x += sin(b.a) * b.v * dt; b.p.z += cos(b.a) * b.v * dt; b.p.y = W.h(b.p.x, b.p.z); b.pose(dt); continue; }
      const K = b.K, sc = b.q.sc, gait = { walk: 1.25 * sc, trot: 3.3 * sc, run: K.run * e.pace }; let want = 0, head = b.a, gr = 0, al = 0, look = 0;
      if (e.spook > 0) { e.spook -= dt; al = 1; if (e.spook <= 0) { e.spook = -1; this.flee(e); } else { b.al = lerp(b.al, 1, near(14, dt)); b.gr = lerp(b.gr, 0, near(12, dt)); } }
      if (e.st === 'graze') { gr = sin(e.wait * .9 + e.b.t * .15) > -.55 ? 1 : 0; al = 1 - gr; look = al * .9 * b.side; e.wait -= dt; if (e.wait < 0) { const s = e.b.p.x > W.S.mid(-b.p.z) ? 1 : -1, d = -b.p.z + 6; e.st = 'go'; e.i = 0; e.path = [{ x: this.edge(d, -s), z: -d, g: 'trot', out: 1 }]; } }
      else if (e.st === 'ward') { e.fear = max(0, (e.fear || 0) - dt * .25); const th = this.l.find(q => q.role === 'wolf' && !q.b.dead && !q.gone && !q.delay); al = th || e.fear > 0 ? 1 : 0; gr = 1 - al; if (th) { const a = wrap(atan2(th.b.p.x - b.p.x, th.b.p.z - b.p.z) - b.a); look = clamp(a, -1.2, 1.2); } }
      else if (e.role === 'charge') { if (e.st === 'wait') { e.wait -= dt; b.up = lerp(b.up, e.kind === 'bear' && e.wait > .35 ? 1 : 0, near(5, dt)); al = 1; if (e.wait < 0 && b.up < .08) { b.up = 0; e.st = 'charge'; } } else { const d = hypot(b.p.x, b.p.z), w = sin(b.t * 1.5 + e.weave) * .32 * clamp((d - 12) / 30); head = atan2(-b.p.x, -b.p.z) + w; want = K.run * (e.kind === 'bear' ? .72 : .78) * (e.slow || 1); if (d < 5.5) { e.gone = 1; b.mesh.visible = b.sh.visible = false; this.onReach?.(e); continue; } } }
      else if (e.role === 'wolf') { const t = this.ward?.b.p || b.p, dx = t.x - b.p.x, dz = t.z - b.p.z, d = hypot(dx, dz); if (e.st === 'stalk') { want = 3.2; head = atan2(dx, dz); if (d < 15 || (e.wait += dt) > 4.2) e.st = 'rush'; } else { want = K.run * .64 * (e.slow || 1); head = atan2(dx, dz) + sin(b.t * 1.8 + e.weave) * .55 * clamp((d - 6) / 14); if (d < 1.7) { this.onWard?.(e); } } }
      else if (e.st === 'go') { const w = e.path[e.i]; if (!w) { want = 0; al = 1; } else if (e.wait > 0) { e.wait -= dt; gr = w.act === 'gr' ? 1 : 0; al = 1 - gr; look = al * -.8 * b.side; if (e.wait <= 0) e.i++; } else { const dx = w.x - b.p.x, dz = w.z - b.p.z, d = hypot(dx, dz); head = atan2(dx, dz); want = gait[w.g] * (w.k || 1); if (w.wait && d < want * 1.1) want = max(.8, d); if (d < (w.wait ? .7 : 3.2)) { if (w.out) { e.gone = 1; b.mesh.visible = b.sh.visible = false; this.onOut?.(e); continue; } if (w.wait) e.wait = w.wait; else e.i++; } } }
      if (b.gr > .35 && want > .5) want = .2; if (b.hurt > .5) want *= .55;
      /* steer around trunks */
      if (want > 1) for (const [x, z, r] of W.trunks) { const dx = x - b.p.x, dz = z - b.p.z, d = hypot(dx, dz); if (d < 5 && d > .1) { const a = wrap(atan2(dx, dz) - b.a); if (abs(a) < .75) head += (a > 0 ? -1 : 1) * (1 - d / 5) * 1.5; } }
      const da = wrap(head - b.a), tr = clamp(da * 3.4, -2.6, 2.6) * (want > .3 ? 1 : 0); e.turn = lerp(e.turn, tr, near(6, dt)); b.a = wrap(b.a + e.turn * dt); b.lean = -e.turn * clamp(b.v / 11) * .10;
      b.v = lerp(b.v, want, near(want > b.v ? 2.6 : 3.6, dt)); if (want === 0 && b.v < .1) b.v = 0; b.gr = lerp(b.gr, gr, near(b.v > 1 ? 9 : 2.6, dt)); b.al = lerp(b.al, al, near(5, dt)); b.look = lerp(b.look, look, near(3.5, dt)); b.hurt = max(0, b.hurt - dt * 1.4);
      b.p.x += sin(b.a) * b.v * dt; b.p.z += cos(b.a) * b.v * dt; b.p.y = W.h(b.p.x, b.p.z); const k = .8 * sc, y1 = W.h(b.p.x + sin(b.a) * k, b.p.z + cos(b.a) * k), y0 = W.h(b.p.x - sin(b.a) * k, b.p.z - cos(b.a) * k); b.slope = lerp(b.slope, -atan2(y1 - y0, 2 * k), near(8, dt)); b.pose(dt); }
  }
  /* the first thing along a line of fire */
  hit(ro, rd, pad) { let best = null; for (const e of this.l) { if (e.gone || e.delay > 0 || e.b.dead || e.fall) continue; const h = e.b.hit(ro, rd, pad); if (h && (!best || h[1] < best.k)) best = { e, part: h[0], k: h[1] }; } return best; }
  live() { return this.l.filter(e => e.target && !e.gone && !e.b.dead); }
}
const kindSmall = k => k === 'rabbit' || k === 'fox';
