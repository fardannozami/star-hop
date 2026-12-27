import * as T from 'three';
const L = (a, b, k) => a + (b - a) * k;
export class Actor {
  constructor(gltfScene) {
    this.g = new T.Group(); this.turn = new T.Group(); this.m = gltfScene.clone(true); this.turn.add(this.m); this.g.add(this.turn); this.n = {};
    this.m.traverse(o => { this.n[o.name] ??= o; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    this.root = this.m.children[0] || this.m; this.hipY = this.n.hips.position.y; this.S = this.root.scale.x; this.phase = Math.random() * 6; this.p = {}; this.reset();
  }
  reset() { this.x = 0; this.y = 0; this.jump = null; this.stumble = 0; this.run = 0; this.squash = 0; this.vy = 0; this.sway = 0; this.swayV = 0; this.party = 0; this.lift = 0; if (this.cloud) this.cloud.visible = false; this.turn.rotation.y = 0; }
  leap(dur = .72, h = 1.25) { this.jump = { t: 0, dur, h }; this.squash = -.6; }
  /** Standing on a little cloud while a friend does the running. */
  carry(on, world, dt) {
    if (on && !this.cloud) { this.cloud = world.make('cloud'); this.g.add(this.cloud); }
    this.lift = L(this.lift || 0, on ? 1 : 0, 1 - Math.exp(-dt * 9)); if (this.cloud) { this.cloud.visible = this.lift > .03; this.cloud.scale.setScalar(.62 * this.lift + .001); this.cloud.position.y = -.42 * this.lift; }
  }
  get air() { return !!this.jump; }
  set(k, v, dt, sp = 16) { const c = this.p[k] ?? 0; return this.p[k] = L(c, v, 1 - Math.exp(-dt * sp)); }
  update(dt, s) {                       // s: {run 0..1, speed, tx, mover}
    const n = this.n, m = s.mover, S = this.S, oy = this.y, ox = this.x;
    this.run = L(this.run, s.run, 1 - Math.exp(-dt * 7)); const R = this.run;
    this.x = L(this.x, s.tx, 1 - Math.exp(-dt * 14));
    if (this.jump) { const j = this.jump; j.t += dt * (s.slow ?? 1); const p = Math.min(1, j.t / j.dur); this.y = 4 * j.h * p * (1 - p); if (p >= 1) { this.jump = null; this.y = 0; this.squash = 1; s.onland?.(); } }
    this.phase += dt * (5.5 + s.speed * .95) * (R > .05 ? 1 : 0) / Math.sqrt(S); const f = this.phase, A = this.air ? 1 : 0;
    const sn = Math.sin(f), cs = Math.cos(f), t = performance.now() / 1000, st = this.stumble = Math.max(0, this.stumble - dt * 1.4), P = this.party;
    this.squash = L(this.squash, 0, 1 - Math.exp(-dt * 11));
    const bob = R * Math.abs(cs) * .085 * (1 - A) + (P ? Math.abs(Math.sin(t * 6)) * .22 : 0);
    const fl = this.lift || 0; this.g.position.set(this.x, this.y + bob + fl * (.5 + Math.sin(t * 2.6) * .05), 0);
    this.root.scale.set(S * (1 + this.squash * .10), S * (1 - this.squash * .13), S * (1 + this.squash * .10));
    const br = Math.sin(t * 2.2) * .02;
    // legs
    const lr = L(R * sn * .95, .95, A), ll = L(-R * sn * .95, .55, A);
    n.legR.rotation.x = this.set('lr', lr, dt, 26); n.legL.rotation.x = this.set('ll', ll, dt, 26);
    n.shinR.rotation.x = this.set('sr', L(-R * (.25 + 1.15 * Math.max(0, cs)), -1.45, A), dt, 26); n.shinL.rotation.x = this.set('sl', L(-R * (.25 + 1.15 * Math.max(0, -cs)), -1.15, A), dt, 26);
    // arms: mirror the real player whenever her arms are doing something, otherwise a running swing
    const live = i => m ? Math.max(0, Math.min(1, (m.arms[i] - .55) / .5, 1)) * 1 : 0;
    for (const [i, sg] of [['R', 1], ['L', -1]]) {
      const lv = P ? 0 : Math.max(live(i), m ? (1 - R) * .9 : 0), sw = -sg * sn;
      let az = L(.16 + R * .10, m ? m.arms[i] : 0, lv), bz = (m ? m.arms['b' + i] : 0) * lv, ax = sw * R * 1.0 * (1 - lv), bx = R * 1.35 * (1 - lv);
      if (A && lv < .5) { az = 2.2; ax = .2; bx = .1; } if (P) { az = 2.45 + Math.sin(t * 9 + sg) * .35; ax = 0; bx = 0; bz = 0; } if (st > .3) { az = 1.7 + Math.sin(t * 24) * .4; }
      n['arm' + i].rotation.set(this.set('ax' + i, ax, dt), 0, sg * this.set('az' + i, az, dt)); n['fore' + i].rotation.set(this.set('bx' + i, bx, dt), 0, sg * this.set('bz' + i, bz, dt));
    }
    const vx = (this.x - ox) / Math.max(dt, .001), lean = m && !P ? m.lean : 0;
    n.hips.position.y = this.hipY - (this.squash > 0 ? this.squash * .05 : 0);
    n.hips.rotation.z = this.set('hz', -vx * .035 - lean * .5 * (1 - R) + Math.sin(st * 26) * st * .28, dt, 14); n.hips.rotation.y = this.set('hy', R * sn * .13 * (1 - A) - vx * .036, dt, 20);
    n.torso.rotation.x = this.set('tx', -.13 * R + br - A * .10 + st * .35, dt, 14); n.torso.rotation.y = -n.hips.rotation.y * 1.5;
    n.head.rotation.set(.09 * R - br + (A ? .12 : 0), n.hips.rotation.y * .4, this.set('dz', vx * .022 - lean * .4 + (P ? Math.sin(t * 6) * .12 : R * sn * .045), dt, 12));
    // springy hair and skirt
    const vy = (this.y + bob - oy) / Math.max(dt, .001) * .5; this.swayV += ((-vy * .16 - .25 * R - this.sway) * 95 - this.swayV * 9) * Math.min(dt, .03); this.sway += this.swayV * Math.min(dt, .03); this.sway = Math.max(-1.1, Math.min(1.1, this.sway));
    if (n.tailL) { n.tailR.rotation.set(-this.sway * .35 + .1 * R, 0, -this.sway * .7 - vx * .05); n.tailL.rotation.set(-this.sway * .35 + .1 * R, 0, this.sway * .7 - vx * .05); }
    else if (n.tailR) n.tailR.rotation.set(-this.sway * .30, 0, -vx * .05 + R * sn * .06);
    if (n.skirt) { const w = 1 + R * .06 + Math.max(0, -this.sway) * .12; n.skirt.scale.set(w, 1 / Math.sqrt(w), w); n.skirt.rotation.set(-R * .10, 0, -vx * .03 + R * sn * .05); }
  }
}
