import { test, expect } from 'bun:test';
import { Tracker } from '../public/js/motion.js';
const A = 16 / 9;
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5);
// A stick child: x centre 0..1 (as the camera sees it, unmirrored), size = torso in frame heights
function pose({ x = .5, size = .2, up = 0, knee = [0, 0], arms = 0, crouch = 0, noise = .004, legs = 1, heel = [0, 0] }) {
  const y0 = .5 - up * size + crouch * size, S = size, n = () => rnd() * noise * 2, P = Array.from({ length: 33 }, () => ({ x, y: y0, visibility: .9 }));
  const set = (i, dx, dy, v = .95) => P[i] = { x: x + dx * S / A + n(), y: y0 + dy * S + n(), visibility: v };
  set(0, 0, -.55); for (let i = 1; i < 11; i++) set(i, 0, -.6);
  set(11, .4, 0); set(12, -.4, 0); set(23, .25, 1); set(24, -.25, 1);
  const w = arms ? -1.1 : .95, e = arms ? -.5 : .5; set(13, .5, e); set(14, -.5, e); set(15, .5, w); set(16, -.5, w);
  set(25, .25, 1.75 - knee[0] - crouch, legs); set(26, -.25, 1.75 - knee[1] - crouch, legs); set(27, .25, 2.5 - knee[0] - heel[0] - crouch, legs); set(28, -.25, 2.5 - knee[1] - heel[1] - crouch, legs);
  return P;
}
function play(tr, secs, fn, t0 = 0, fps = 30) { let j = tr.movers.map(() => 0); for (let i = 0; i < secs * fps; i++) { const t = i / fps, r = fn(t); tr.update(r, t0 + t, A).forEach((v, k) => v && j[k]++); } return j; }
const run = (t, o = {}) => { const s = Math.sin(t * 2 * Math.PI * 2.2); return pose({ knee: [Math.max(0, s) * .4, Math.max(0, -s) * .4], up: Math.abs(s) * .07, ...o }); };
const hop = (t, at, h = .3, d = .4) => t > at && t < at + d ? h * Math.sin(Math.PI * (t - at) / d) : 0;

test('standing still is not running or jumping', () => { const tr = new Tracker(1); expect(play(tr, 5, () => [pose({})])).toEqual([0]); expect(tr.movers[0].running).toBe(false); });
test('far away and noisy still counts as standing', () => { const tr = new Tracker(1); expect(play(tr, 5, () => [pose({ size: .13, noise: .0025 })])).toEqual([0]); expect(tr.movers[0].running).toBe(false); });
test('running in place runs, counts steps, does not jump', () => { const tr = new Tracker(1); expect(play(tr, 6, t => [run(t)])).toEqual([0]); expect(tr.movers[0].running).toBe(true); expect(tr.movers[0].steps).toBeGreaterThan(20); });
test('running works when the legs are out of the picture', () => { const tr = new Tracker(1); play(tr, 4, t => [run(t, { legs: .1 })]); expect(tr.movers[0].running).toBe(true); });
const everRuns = (secs, fn) => { const tr = new Tracker(1); let r = false; for (let i = 0; i < secs * 30; i++) { tr.update([fn(i / 30)], i / 30, A); r ||= tr.movers[0].running; } return r; };
test('other movement is not running: wave, squat, one hop, one step, hands up, sway', () => {
  for (const legs of [1, .1]) {
    expect(everRuns(6, t => pose({ legs, arms: Math.sin(t * 9) > 0 }))).toBe(false);
    expect(everRuns(5, t => pose({ legs, crouch: t > 2 && t < 3 ? .4 * Math.sin((t - 2) * Math.PI) : 0 }))).toBe(false);
    expect(everRuns(5, t => pose({ legs, up: hop(t, 2) }))).toBe(false);
    expect(everRuns(5, t => pose({ legs, x: t > 2 ? .5 - Math.min(.17, (t - 2) * .4) : .5, knee: [hop(t, 2), 0] }))).toBe(false);
    expect(everRuns(6, t => pose({ legs, x: .5 + .04 * Math.sin(t * 4) }))).toBe(false);
  }
});
test('running starts within 0.9 s, also slow toddler stomping and at 12 fps', () => {
  for (const [hz, fps] of [[2.2, 30], [1.3, 30], [2.2, 12]]) { const tr = new Tracker(1), f = t => { const s = Math.sin(t * 2 * Math.PI * hz); return [pose({ knee: [Math.max(0, s) * .4, Math.max(0, -s) * .4] })]; }; play(tr, 1, () => [pose({})], 0, fps); play(tr, hz < 2 ? 1.5 : .9, f, 1, fps); expect(tr.movers[0].running).toBe(true); }
});
test('stopping stops within 0.8 seconds', () => { const tr = new Tracker(1); play(tr, 3, t => [run(t)]); play(tr, .8, () => [pose({})], 3); expect(tr.movers[0].running).toBe(false); });
test('three small hops are three jumps', () => { const tr = new Tracker(1); expect(play(tr, 7, t => [pose({ up: hop(t, 2) + hop(t, 3.5) + hop(t, 5) })])).toEqual([3]); });
test('jumping while running', () => { const tr = new Tracker(1); expect(play(tr, 7, t => { const u = hop(t, 3) + hop(t, 5); return [u ? pose({ up: u }) : run(t)]; })).toEqual([2]); });
test('hop works at 15 fps', () => { const tr = new Tracker(1); expect(play(tr, 5, t => [pose({ up: hop(t, 2) + hop(t, 3.5) })], 0, 15)).toEqual([2]); });
test('raising both hands is hands-up, not a jump', () => { const tr = new Tracker(1); expect(play(tr, 4, t => [pose({ arms: t > 2 })])).toEqual([0]); expect(tr.movers[0].handsUp).toBe(true); });
test('lanes: her right is screen right, small sway stays put', () => {
  const tr = new Tracker(1); play(tr, 1, () => [pose({})]); tr.lock(); const m = tr.movers[0];
  play(tr, 2, t => [pose({ x: .5 + .02 * Math.sin(t * 5) })], 1); expect(m.lane).toBe(1);
  play(tr, 1, () => [pose({ x: .33 })], 3); expect(m.lane).toBe(2);
  play(tr, 1, () => [pose({ x: .5 })], 4); expect(m.lane).toBe(1);
  play(tr, 1, () => [pose({ x: .67 })], 5); expect(m.lane).toBe(0);
});
// d = distance in torso lengths, done in .4 s; returns seconds until the lane changes
const stepTo = (tr, from, to, t0, size, fps, i = 0) => {
  const m = tr.movers[i], was = m.lane; let at = null;
  for (let n = 0; n < fps * 1.5; n++) { const t = n / fps, u = Math.min(1, t / .4), e = u * u * (3 - 2 * u); tr.update([pose({ x: .5 - (from + (to - from) * e) * size / A, size, noise: .002 })], t0 + t, A); if (at === null && m.lane !== was) at = t; }
  return at;
};
for (const size of [.13, .2, .28]) for (const fps of [15, 30]) test(`a small step changes lane quickly, and back: size ${size} at ${fps} fps`, () => {
  const tr = new Tracker(1), m = tr.movers[0]; play(tr, 1, () => [pose({ size, noise: .002 })], 0, fps); tr.lock();
  for (const [a, b, lane] of [[0, .8, 2], [.8, 0, 1], [0, -.8, 0], [-.8, 0, 1], [0, 1.2, 2], [1.2, .2, 1]]) { const s = stepTo(tr, a, b, m.t + 1 / fps, size, fps); expect(s).not.toBe(null); expect(s).toBeLessThan(.34); expect(m.lane).toBe(lane); }
});
test('swaying while running does not change lane, in the middle or on the side', () => {
  for (const fps of [15, 30]) for (const hz of [1.1, 2.2]) for (const [at, lane] of [[0, 1], [.9, 2]]) {
    const tr = new Tracker(1), m = tr.movers[0]; play(tr, 1, () => [pose({})], 0, fps); tr.lock(); if (at) stepTo(tr, 0, at, 1, .2, fps);
    const t0 = m.t + 1 / fps; for (let t = 0; t < 6; t += 1 / fps) { tr.update([run(t, { x: .5 - (at + .2 * Math.sin(t * 2 * Math.PI * hz)) * .2 / A })], t0 + t, A); expect(m.lane).toBe(lane); }
  }
});
test('a small shift after a tracking dropout does not change lane', () => {
  const tr = new Tracker(1), m = tr.movers[0]; play(tr, 1, () => [pose({ noise: 0 })]); tr.lock();
  for (let i = 0; i < 20; i++) { tr.update([pose({ x: .5 - .35 * .2 / A, noise: 0 })], 1.5 + i / 30, A); expect(m.lane).toBe(1); }
});
test('duo: a step to the middle and back is quick and leaves the other player alone', () => {
  const tr = new Tracker(2, true), dad = () => pose({ x: .25, size: .28 }), kid = x => pose({ x, size: .16 }), m = tr.movers[0];
  play(tr, 1, () => [dad(), kid(.7)]); tr.lock(); expect(tr.movers.map(q => q.lane)).toEqual([0, 2]);
  play(tr, .4, t => [dad(), kid(.7 - .17 * t / .4)], 1); expect(tr.movers.map(q => q.lane)).toEqual([1, 2]);
  play(tr, .4, t => [dad(), kid(.53 + .17 * t / .4)], 1.4); expect(tr.movers.map(q => q.lane)).toEqual([0, 2]);
});
test('solo ignores a parent walking behind', () => {
  const tr = new Tracker(1); play(tr, 1, () => [pose({})]); tr.lock();
  play(tr, 3, t => [pose({ x: t / 3, size: .34 }), pose({})], 1); expect(tr.movers[0].lane).toBe(1); expect(tr.movers[0].torso).toBeLessThan(.24);
});
test('duo: the smaller person drives the child, each jumps alone', () => {
  const tr = new Tracker(2, true), kid = o => pose({ x: .7, size: .16, ...o }), dad = o => pose({ x: .3, size: .28, ...o });
  play(tr, 1, () => [dad(), kid()]); tr.lock(); expect(tr.movers[0].torso).toBeLessThan(tr.movers[1].torso);
  expect(play(tr, 5, t => [dad({ up: hop(t, 3.5) }), kid({ up: hop(t, 1.5) + hop(t, 2.5) })], 1)).toEqual([2, 1]);
  expect(tr.movers.map(m => m.lane)).toEqual([0, 2]);
});
test('duo: one person leaving keeps the other on their own character', () => {
  const tr = new Tracker(2, true), kid = pose({ x: .7, size: .16 }), dad = pose({ x: .3, size: .28 });
  play(tr, 1, () => [dad, kid]); tr.lock(); play(tr, 2, () => [dad], 1); expect(tr.visible(1, 3)).toBe(true); expect(tr.visible(0, 3)).toBe(false);
});

// k = knee lift, h = heel lift, in torso lengths; hz = strides per second
const walk = (t, hz, k, h = 0) => { const s = Math.sin(t * 2 * Math.PI * hz), a = Math.max(0, s), b = Math.max(0, -s); return [pose({ knee: [a * k, b * k], heel: [a * h, b * h], up: Math.abs(s) * .015, noise: .003 })]; };
for (const [name, hz, k, h] of [['slow walk', .8, .2, 0], ['walk with low knees', 1.1, .11, .05], ['heels only', 1.2, .02, .22], ['brisk walk', 1.6, .2, 0]])
  for (const fps of [12, 30]) test(`walking in place counts: ${name} at ${fps} fps`, () => {
    const tr = new Tracker(1); play(tr, 1, () => [pose({ noise: .003 })], 0, fps); play(tr, 2.2, t => walk(t, hz, k, h), 1, fps);
    let on = 0, n = 0; for (let t = 2.2; t < 8; t += 1 / fps) { tr.update(walk(t, hz, k, h), 1 + t, A); n++; on += tr.movers[0].running; } expect(on / n).toBeGreaterThan(.97); expect(tr.movers[0].jumps).toBe(0);
    play(tr, 1.3, () => [pose({ noise: .003 })], 9, fps); expect(tr.movers[0].running).toBe(false);
  });
