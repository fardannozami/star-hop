import { LANE } from './world.js'; import { WORLDS, TRAILS, route } from './worlds.js';
const pick = a => a[Math.floor(Math.random() * a.length)], clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const PACE = {
  gentle: { speed: 7, gap: 23, ahead: 7.5, wait: 2.4, magnet: 1.35 },   // age 3-4: the world waits for her
  quick: { speed: 9.5, gap: 19, ahead: 5.5, wait: .35, magnet: 1.0 },    // age 5+
};
export class Game {
  constructor(world, sound, hud) { Object.assign(this, { w: world, s: sound, hud }); this.items = []; this.state = 'off'; }
  begin(players, pace, minutes) {
    this.clear(); this.players = players; this.duo = players.length > 1; this.c = PACE[pace]; this.v = 0; this.dist = 0; this.stars = 0; this.alive = 0; this.idle = 0; this.wait = 0; this.slow = 1; this.dip = 0; this.state = 'run'; this.said = {}; this.good = 0; this.lastSeen = 0;
    this.total = this.c.speed * 60 * minutes * .8; this.plan = []; let d = 30, last = '', n = 0;
    const first = ['jump', 'side', 'reach', 'jump'];
    while (d < this.total - 25) { let k = first[n] || pick(['jump', 'jump', 'jump', 'side', 'side', 'reach']); if (k === last && k !== 'jump') k = 'jump'; this.plan.push({ d, k }); last = k; n++; const gap = this.c.gap * (.9 + Math.random() * .25); if (n > 2 && Math.random() < .6) this.plan.push({ d: d + gap / 2, k: 'trail' }); d += gap; }
    if (this.w.at || this.w.route.length < 4) this.w.travel(route(this.w.route.at(-1)));
    this.w.seams = [.25, .5, .75].map(f => -this.total * f - 9);   // a new world begins at each arch
    for (const f of [.25, .5, .75]) this.items.push({ k: 'arch', o: this.put('arch', 0, -this.total * f - 9), z: -this.total * f - 9 });
    this.items.push({ k: 'castle', o: this.put('castle', 0, -this.total - 25, 1.5), z: -this.total - 25 });
    for (const p of players) { p.a.reset(); p.a.x = 0; p.hits = 0; } this.lineOf(1, -12, 4);
  }
  put(n, x, z, s = 1, y = 0) { const o = this.w.make(n); o.position.set(x, y, z); o.scale.setScalar(s); this.w.scene.add(o); return o; }
  clear() { for (const i of this.items) this.w.scene.remove(i.o); this.items = []; this.hud.cue(null); }
  lineOf(lane, z, n, arc) { for (let i = 0; i < n; i++) { const u = i / (n - 1 || 1), y = arc ? 1.05 + 1.15 * Math.sin(u * Math.PI) : 1, zz = z - (i - (n - 1) / 2) * 1.5; this.star(lane, zz, y, i); } }
  star(lane, z, y, i) { this.items.push({ k: 'star', lane, o: this.put('star', (lane - 1) * LANE, z, 1.15, y), z, y, ph: i * .4 }); }
  spawn({ k }) {
    const z = -46, me = pick(this.players).in.lane ?? 1, W = WORLDS[this.w.worldAt(z)];
    if (k === 'trail') { const flip = Math.random() < .5; pick(Object.values(TRAILS)).forEach(([l, dz], i) => this.star(flip ? 2 - l : l, z - dz, 1, i)); }
    if (k === 'jump') { const n = pick(W.jump); const it = { k, lanes: [0, 1, 2], z, clear: new Set(), parts: [], drop: 0 }; it.o = this.put(n, 0, z); for (const l of [-1, 1]) { const q = this.w.make(n); q.position.x = l * LANE; it.o.add(q); } this.items.push(it); this.lineOf(me, z, 5, true); }
    if (k === 'side') { const it = { k, lanes: [me], z, clear: new Set(), drop: 0, o: this.put(pick(W.side), (me - 1) * LANE, z, 1.08) }; this.items.push(it); const free = me === 1 ? pick([0, 2]) : 1; it.to = free; this.lineOf(free, z, 5); }
    if (k === 'reach') { const o = this.put('balloon', 0, z, 1.25, 2.9), it = { k, lanes: [0, 1, 2], z, clear: new Set(), o, all: [o] }; for (const [x, y] of [[-LANE, .15], [LANE, .15], [-1, .6], [1, .6]]) { const q = this.w.make('balloon'); q.position.set(x * .8, y * .8, 0); o.add(q); } this.items.push(it); }
  }
  /** A player just jumped. Help the landing clear whatever is in front. */
  jump(i) {
    const p = this.players[i]; if (!p || this.state !== 'run' || p.a.air) return;
    const it = this.items.filter(q => q.k === 'jump' && !q.done && !q.clear.has(i) && -q.z < this.c.ahead && q.z < .6).sort((a, b) => b.z - a.z)[0];
    let dur = .72; if (it) { it.clear.add(i); dur = clamp((-it.z + 1.5) / (this.c.speed * .92), .72, 1.4); }
    p.a.leap(dur, 1.3); this.s.sfx('jump', p.a.S > 1.05 ? .85 : 1.08); this.w.burst(p.a.x, .15, .3, 7, .6); this.alive = .3; this.v = Math.max(this.v, this.c.speed * .8);
  }
  update(dt, now) {
    const P = this.players, w = this.w; let move = 0;
    if (this.state === 'run') {
      const running = P.some(p => p.in.running), seen = P.some(p => p.in.present !== false);
      this.alive = running ? .12 : Math.max(0, this.alive - dt); if (P.some(p => p.a.air)) this.alive = Math.max(this.alive, .3);
      const go = this.alive > 0; this.idle = go ? 0 : this.idle + dt;
      if (this.idle > 1.2) { this.hud.cue('run'); if (this.idle > 2) seen ? this.s.say(P.some(p => p.in.legs === false) ? 'knees' : 'run', 1, 7) : this.idle > 3 && this.s.say('lost', 1, 10); }
      // what is coming next?
      let slow = 1, cue = null;
      const next = this.items.filter(q => q.clear && !q.done && q.z < .4).sort((a, b) => b.z - a.z)[0];
      if (next) {
        const d = -next.z, need = P.map((p, i) => i).filter(i => !next.clear.has(i) && next.lanes.includes(P[i].in.lane));
        if (next.k === 'side') for (const i of P.keys()) if (d < 2.4 && !next.lanes.includes(P[i].in.lane)) next.clear.add(i);
        if (next.k === 'reach' && d < 7) for (const i of P.keys()) if (!next.clear.has(i) && (P[i].in.handsUp || (P[i].a.air && d < 3))) { next.clear.add(i); if (!next.popped) this.pop(next); }
        if (need.length && !next.popped) {
          if (d < 17) { cue = next.k === 'side' ? (next.to > next.lanes[0] ? 'right' : 'left') : next.k; if (!next.told) { next.told = true; this.s.sfx('cue'); this.s.say(next.k === 'side' ? 'side' : next.k, 1, 1.5); } }
          if (d < 6.5) slow = this.c.wait > 1 ? .6 : .85;
          if (d < 2.3 && go) { this.wait += dt; if (this.wait < this.c.wait) slow = .07; }
        } else this.wait = 0;
      } else this.wait = 0;
      if (this.idle <= 1.2) this.hud.cue(cue);
      this.slow += (slow - this.slow) * (1 - Math.exp(-dt * 12)); this.dip = Math.max(0, this.dip - dt * 1.6);
      const tv = go ? this.c.speed * (1 - this.dip * .6) : 0; this.v += (tv - this.v) * (1 - Math.exp(-dt * (go ? 3.5 : 8)));
      move = this.v * this.slow * dt; this.dist += move;
      while (this.plan.length && this.plan[0].d - this.dist < 46) this.spawn(this.plan.shift());
      const f = this.dist / this.total; this.hud.progress(f);
      if (f > .5 && !this.said.half) { this.said.half = 1; this.s.say('half', 2); }
      if (this.dist > this.total - 55 && !this.said.near) { this.said.near = 1; this.s.say('near', 2); }
      if (this.duo && !this.said.duo && f > .3) { this.said.duo = 1; this.s.say('duo', 0); }
      if (go && Math.random() < dt * .045) this.s.say(this.duo && Math.random() < .4 ? 'duo' : 'run', 0, 14);
      if (this.dist >= this.total) this.finish();
    } else if (this.state === 'done') { this.v *= Math.exp(-dt * 2.2); move = this.v * dt; this.party += dt; if (this.party > 1 && (this.pt = (this.pt || 0) - dt) < 0) { this.pt = .55; w.burst((Math.random() - .5) * 8, 4 + Math.random() * 2, -1 - Math.random() * 3, 26, 1.5); } }

    const t = now;
    for (const q of this.items) {
      q.z += move; q.o.position.z = q.z;
      if (q.drop !== undefined && q.drop < 1 && q.k !== 'reach') { q.drop = Math.min(1, q.drop + dt * 1.7); const b = q.drop, y = b < .55 ? (1 - (b / .55) ** 2) * 9 : Math.abs(Math.sin((b - .55) / .45 * Math.PI)) * .7 * (1 - b); q.o.position.y = y; }
      if (q.fly) { q.fly.t += dt; q.o.position.y = Math.max(0, 7 * q.fly.t - 8 * q.fly.t ** 2) + .1; q.o.position.z -= q.fly.t * 9; q.o.rotation.x -= dt * 6; q.o.rotation.z += dt * 4 * q.fly.s; q.o.scale.setScalar(Math.max(.001, 1 - q.fly.t * 1.1)); if (q.fly.t > .9) q.o.visible = false; continue; }
      if (q.k === 'star') {
        q.o.rotation.y = Math.sin(t * 2.4 + q.ph) * .6; q.o.position.y = q.y + Math.sin(t * 3 + q.ph) * .07;
        if (!q.done && q.z > -.8 && q.z < .9) for (const p of P) if (Math.abs(p.a.x - q.o.position.x) < this.c.magnet && Math.abs(p.a.y + 1 - q.y) < 1.5) { q.done = true; q.o.visible = false; this.stars++; this.hud.stars(this.stars); this.s.sfx('collect', 1 + (this.stars % 5) * .06, .8); w.burst(q.o.position.x, q.y + .1, 0, 5, .55); break; }
      } else if (q.k === 'arch') { if (!q.done && q.z > -.5) { q.done = true; this.s.sfx('star'); for (const x of [-2.5, 0, 2.5]) w.burst(x, 3, -2, 16, 1.3); } }
      else if (q.k === 'reach') { q.o.rotation.z = Math.sin(t * 1.4) * .05; if (!q.done && q.z > 1) { q.done = true; } }
      else if (q.clear && !q.done && q.z > -.25) {
        q.done = true; this.wait = 0; let hit = false, ok = false;
        for (const i of P.keys()) { if (!q.lanes.includes(P[i].in.lane) || q.clear.has(i)) { ok ||= q.clear.has(i) || q.k === 'side'; continue; } hit = true; P[i].a.stumble = 1; P[i].hits++; }
        if (hit) { q.fly = { t: 0, s: Math.random() < .5 ? 1 : -1 }; this.s.sfx('bump'); this.dip = 1; w.shake = 1; w.burst(q.o.position.x, .7, -.3, 16); this.s.say('oops', 1, 2); }
        else if (ok) { w.burst(P[0].a.x, 1.6, -.4, 14, 1); this.good++; this.s.sfx('star', 1, .55); if (this.good % 2 || this.c.wait > 1) this.s.say('good', 0, 3); }
      }
    }
    this.items = this.items.filter(q => { if (q.z > 12 && q.k !== 'castle') { w.scene.remove(q.o); return false; } return true; });
    // characters
    const same = this.duo && P[0].in.lane === P[1].in.lane, moving = this.v / this.c.speed;
    P.forEach((p, i) => {
      const o = p.in, lx = (o.lane - 1) * LANE, sep = this.duo ? (same ? (i === this.leftIdx() ? -.62 : .62) : 0) : 0;
      const tx = this.state === 'done' ? (this.duo ? (i ? 1 : -1) * 1.0 : 0) : lx * .65 + clamp(o.off ?? o.lane - 1, -1.15, 1.15) * LANE * .35 + sep;
      if (this.state === 'done') { p.a.party = this.party > .9 ? 1 : 0; p.a.turn.rotation.y += (Math.PI * (i ? -1 : 1) - p.a.turn.rotation.y) * (1 - Math.exp(-dt * 3)) * (this.party > .7 ? 1 : 0); }
      // whoever is not running never runs on screen: if a friend keeps the world moving, they ride along on a cloud
      const ride = !o.running && !p.a.air && moving > .12 && (this.duo || this.state === 'done'); p.a.carry(ride, w, dt);
      p.a.update(dt, { run: ride ? 0 : clamp(moving, 0, 1), speed: this.v * Math.max(this.slow, .45), tx, mover: o.arms && this.state === 'run' ? o : null, slow: Math.max(this.slow, .22), onland: () => { this.s.sfx('land'); w.burst(p.a.x, .1, .2, 5, .5); } });
    });
    return move;
  }
  leftIdx() { return (this.players[0].in.x ?? 0) <= (this.players[1].in.x ?? 1) ? 0 : 1; }
  pop(q) { q.popped = true; q.done = true; q.o.visible = false; for (let i = 0; i < 5; i++) setTimeout(() => { this.s.sfx('pop', .9 + i * .07); this.w.burst((i - 2) * 1.2, 3 + (i % 2) * .5, q.z, 14, 1.1); }, i * 75); this.stars += 5; this.hud.stars(this.stars); this.s.sfx('star'); this.s.say('good', 0, 3); }
  finish() { this.state = 'done'; this.party = 0; this.hud.cue(null); this.s.music('menu'); this.s.sfx('fanfare'); this.s.say(this.duo ? 'duoFinish' : 'finish', 2); this.onfinish?.(); }
}
