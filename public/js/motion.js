// Turns pose landmarks into game moves: run, jump, lane, hands up. No DOM here, so it can be tested.
// Coordinates: x is mirrored (screen right = player's right) and scaled by aspect, y down, 1 = frame height.
const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function toBody(lm, aspect) {
  const p = lm.map(q => ({ x: (1 - q.x) * aspect, y: q.y, v: q.visibility ?? 1 }));
  const sh = mid(p[11], p[12]), hip = mid(p[23], p[24]);
  const sw = Math.hypot(p[11].x - p[12].x, p[11].y - p[12].y);
  const hipSeen = Math.min(p[23].v, p[24].v) > .4;
  const torso = Math.max(hipSeen ? Math.hypot(sh.x - hip.x, sh.y - hip.y) : 0, sw * 1.1, .03);
  return { p, sh, hip: hipSeen ? hip : { x: sh.x, y: sh.y + torso }, torso, hipSeen, x: hipSeen ? (sh.x + hip.x) / 2 : sh.x, seen: Math.min(p[11].v, p[12].v) > .5 };
}

export class Mover {
  constructor(opt = {}) { this.opt = { jump: .15, ...opt }; this.reset(); }
  reset() {
    this.t = null; this.hist = []; this.moves = []; this.beat = {}; this.torso = 0; this.x = 0; this.vx = 0; this.energy = 0; this.running = false; this.lane = 1; this.center = null;
    this.armed = true; this.lastJump = -9; this.jumps = 0; this.steps = 0; this.side = 0; this.handsUp = false; this.arms = { R: 0, L: 0, bR: 0, bL: 0 }; this.lean = 0; this.rise = 0; this.off = 0; this.body = null; this.seenAt = -9; this.jumped = false;
  }
  calibrate() { this.center = this.x; }
  /** @returns {boolean} true on the frame a jump starts */
  update(b, t, duo, aspect) {
    this.jumped = false;
    const gap = this.t === null ? 9 : t - this.t;
    if (gap <= 0) return false;
    if (gap > .6) { this.hist = []; this.torso = b.torso; this.x = b.x; this.vx = 0; }
    const dt = Math.min(gap, .1), k = 1 - Math.exp(-dt * 14);
    this.t = this.seenAt = t; this.body = b;
    this.torso += (b.torso - this.torso) * (1 - Math.exp(-dt * 1.5));
    const x0 = this.x; this.x += (b.x - this.x) * (1 - Math.exp(-dt * 25)); this.vx += ((this.x - x0) / gap - this.vx) * (1 - Math.exp(-dt * 18));
    const T = this.torso, rel = i => (b.p[i].y - b.hip.y) / T;

    // --- jump: shoulders AND hips must rise together, fast. (Raising arms lifts only the shoulders.)
    const h = this.hist; h.push({ t, s: b.sh.y, h: b.hip.y });
    while (h.length > 2 && t - h[0].t > 1.3) h.shift();
    const old = h.filter(q => t - q.t > .06);
    if (old.length > 4) {
      const rs = (med(h.map(q => q.s)) - b.sh.y) / T, rh = (med(h.map(q => q.h)) - b.hip.y) / T;
      this.rise = Math.min(rs, rh);
      const ref = h.find(q => t - q.t <= .17) || h[0], v = Math.min(ref.s - b.sh.y, ref.h - b.hip.y) / T / Math.max(t - ref.t, .03);
      if (this.armed && this.rise > this.opt.jump && v > .75 && t - this.lastJump > .45) { this.jumped = true; this.armed = false; this.lastJump = t; this.jumps++; }
      if (!this.armed && (this.rise < this.opt.jump * .5 || t - this.lastJump > 1.1)) this.armed = true;
    }

    // --- run: how busy are knees, body bounce and arms
    // measured as distance travelled over the last half second, so camera jitter does not look like running
    const cur = { t, kl: rel(25), kr: rel(26), al: rel(27), ar: rel(28), y: b.sh.y / T, wl: (b.p[15].y - b.sh.y) / T, wr: (b.p[16].y - b.sh.y) / T };
    const legs = this.legs = Math.min(b.p[25].v, b.p[26].v) > .45, feet = legs && Math.min(b.p[27].v, b.p[28].v) > .4, m = this.moves;
    if (gap > .6) { m.length = 0; this.beat = {}; }
    const q = m[m.length - 1], a = 1 - Math.exp(-dt * 22);
    if (q) for (const n of ['kl', 'kr', 'al', 'ar', 'y', 'wl', 'wr']) cur[n] = q[n] + (cur[n] - q[n]) * a;
    m.push(cur); while (t - m[0].t > .55) m.shift();
    const range = n => { let lo = 9e9, hi = -9e9; for (const e of m) { lo = Math.min(lo, e[n]); hi = Math.max(hi, e[n]); } return Math.min(hi - lo, 1.2); };
    const e = legs ? Math.max(range('kl') + range('kr'), feet ? (range('al') + range('ar')) * .8 : 0) * 1.3 + range('y') * 1.2 : range('y') * 6 + Math.min(.12, (range('wl') + range('wr')) * .1);
    this.energy += (e - this.energy) * (1 - Math.exp(-dt * 9));
    const knees = cur.kl - cur.kr, heels = feet ? cur.al - cur.ar : 0, lift = !legs ? 0 : Math.abs(heels) > Math.abs(knees) ? heels : knees, side = lift > .09 ? 1 : lift < -.09 ? -1 : 0;
    if (side && side !== this.side) { if (this.side) this.steps++; this.side = side; }
    // Running or walking in place is a rhythm: something must keep going up and down. One wave, squat, step or hop is not.
    // Slow walkers get a longer pause between steps than fast runners, so runners still stop promptly.
    const turns = (n, v, min) => {
      const s = this.beat[n] ??= { dir: 0, ext: v, at: [] };
      if (s.dir >= 0 && v > s.ext || s.dir <= 0 && v < s.ext) { if (!s.dir) { if (Math.abs(v - s.ext) > min) { s.dir = Math.sign(v - s.ext); s.ext = v; } } else s.ext = v; }
      else if (Math.abs(v - s.ext) > min) { s.dir = -s.dir || Math.sign(v - s.ext); s.ext = v; s.at.push(t); }
      while (s.at.length && t - s.at[0] > 2.2) s.at.shift();
      return s.at;
    };
    const beats = [turns('y', cur.y, .035), ...(legs ? [turns('l', knees, .085), turns('kl', cur.kl, .08), turns('kr', cur.kr, .08), ...(feet ? [turns('a', heels, .13)] : [])] : [])];
    const start = beats.some((b, i) => b.length >= (i ? 3 : 4)), going = beats.some(b => b.length >= 2 && t - b[b.length - 1] < clamp((b[b.length - 1] - b[0]) / (b.length - 1) * 1.7, .5, 1.1));
    this.running = this.running ? going && this.energy > .1 : start && this.energy > .17;

    // --- lane: judged by where the body will be in a moment, so a clear step counts before it is finished
    const ahead = this.vx * .12;
    if (duo) {                                   // two players share the room: the picture is split in three
      const f = (this.x + ahead) / aspect, hy = .02, L = this.lane;
      if (f < .4 - (L > 0 ? hy : -hy)) this.lane = 0; else if (f > .6 + (L < 2 ? hy : -hy)) this.lane = 2; else this.lane = 1;
      this.off = clamp((this.x / aspect - .5) / .25, -1.3, 1.3);
    } else {                                     // solo: steps are measured in body sizes from her starting spot
      this.center ??= this.x;
      const w = clamp(T * 1.1, .06 * aspect, .2 * aspect), d = this.x - this.center, o = (d + ahead) / w, out = .6, back = .36; this.off = clamp(d / w, -1.4, 1.4);
      if (this.lane === 1) { if (o > out) this.lane = 2; else if (o < -out) this.lane = 0; }
      else if (this.lane === 2) { if (o < -out) this.lane = 0; else if (o < back) this.lane = 1; }
      else if (o > out) this.lane = 2; else if (o > -back) this.lane = 1;
      if (this.lane === 1) this.center += (this.x - this.center) * dt * .08;   // forgive slow drifting
    }

    // --- arms
    const up = i => b.p[i].v > .3 && b.p[i].y < b.p[0].y - .12 * T;
    this.handsUp = up(15) && up(16);
    for (const [s, a, e, w, sg] of [['R', 12, 14, 16, 1], ['L', 11, 13, 15, -1]]) {
      const A = b.p[a], E = b.p[e], W = b.p[w]; if (E.v < .3) continue;
      const u = Math.atan2((E.x - A.x) * sg, E.y - A.y), f = W.v < .3 ? u : Math.atan2((W.x - E.x) * sg, W.y - E.y);
      const uu = u < -1.2 ? u + 2 * Math.PI : u; let bend = f - u; bend = Math.atan2(Math.sin(bend), Math.cos(bend));
      this.arms[s] += (clamp(uu, -.4, 3.1) - this.arms[s]) * k; this.arms['b' + s] += (clamp(bend, -2.2, 2.2) - this.arms['b' + s]) * k;
    }
    this.lean += (clamp((b.sh.x - b.hip.x) / T, -.5, .5) - this.lean) * k;
    return this.jumped;
  }
  idle(t) { if (t - this.seenAt > .5) { this.energy *= .9; this.running = false; this.handsUp = false; } this.jumped = false; }
}

/** Keeps each person attached to the same character. */
export class Tracker {
  constructor(n = 1, childFirst = true) { this.set(n, childFirst); }
  set(n, childFirst) { this.n = n; this.childFirst = childFirst; this.movers = Array.from({ length: n }, () => new Mover()); this.locked = false; }
  lock() { this.locked = true; this.movers.forEach(m => m.calibrate()); }
  unlock() { this.locked = false; }
  update(poses, t, aspect) {
    let bs = poses.map(p => toBody(p, aspect)).filter(b => b.seen).sort((a, b) => b.torso - a.torso);
    bs = bs.filter((b, i) => !bs.slice(0, i).some(o => Math.hypot(o.hip.x - b.hip.x, o.hip.y - b.hip.y) < o.torso * .3));
    const m = this.movers, jumps = m.map(() => false), got = new Set();
    const go = (i, b) => { got.add(i); jumps[i] = m[i].update(b, t, this.n > 1, aspect); };
    if (this.n === 1) {
      const last = m[0].body, fresh = last && t - m[0].seenAt < 1.5;
      const cost = b => fresh ? Math.hypot(b.x - last.x, b.sh.y - last.sh.y) / last.torso + Math.abs(Math.log(b.torso / last.torso)) * 1.5
                              : Math.abs(b.x / aspect - .5) * 2 - b.torso * 3;
      const best = bs.sort((a, b) => cost(a) - cost(b))[0];
      if (best && (!fresh || cost(best) < 2.2)) go(0, best);
    } else if (bs.length) {
      const c = (i, b) => { const o = m[i].body; return o && t - m[i].seenAt < 6 ? Math.abs(b.x - o.x) / o.torso + Math.abs(Math.log(b.torso / o.torso)) * 2 : 1.5; };
      if (bs.length === 1) { if (this.locked || m[0].body) go(c(0, bs[0]) <= c(1, bs[0]) ? 0 : 1, bs[0]); else go(0, bs[0]); }
      else {
        let [a, b] = bs;
        if (!this.locked) { const size = q => q.hip.y - q.p[0].y; if (this.childFirst ? size(a) > size(b) : a.x > b.x) [a, b] = [b, a]; }
        else if (c(0, a) + c(1, b) > c(0, b) + c(1, a)) [a, b] = [b, a];
        go(0, a); go(1, b);
      }
    }
    m.forEach((q, i) => got.has(i) || q.idle(t));
    return jumps;
  }
  visible(i, t) { return t - this.movers[i].seenAt < .5; }
}
