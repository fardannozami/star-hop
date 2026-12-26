import { test, expect } from 'bun:test';
import { Tracker } from '../public/js/motion.js';
const A = 16 / 9;
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5);
// A stick child: x centre 0..1 (as the camera sees it, unmirrored), size = torso in frame heights
function pose({ x = .5, size = .2, up = 0, knee = [0, 0], arms = 0, crouch = 0, noise = .004, legs = 1 }) {
  const y0 = .5 - up * size + crouch * size, S = size, n = () => rnd() * noise * 2, P = Array.from({ length: 33 }, () => ({ x, y: y0, visibility: .9 }));
  const set = (i, dx, dy, v = .95) => P[i] = { x: x + dx * S / A + n(), y: y0 + dy * S + n(), visibility: v };
  set(0, 0, -.55); for (let i = 1; i < 11; i++) set(i, 0, -.6);
  set(11, .4, 0); set(12, -.4, 0); set(23, .25, 1); set(24, -.25, 1);
  const w = arms ? -1.1 : .95, e = arms ? -.5 : .5; set(13, .5, e); set(14, -.5, e); set(15, .5, w); set(16, -.5, w);
  set(25, .25, 1.75 - knee[0] - crouch, legs); set(26, -.25, 1.75 - knee[1] - crouch, legs); set(27, .25, 2.5 - knee[0] - crouch, legs); set(28, -.25, 2.5 - knee[1] - crouch, legs);
  return P;
}
function play(tr, secs, fn, t0 = 0, fps = 30) { let j = tr.movers.map(() => 0); for (let i = 0; i < secs * fps; i++) { const t = i / fps, r = fn(t); tr.update(r, t0 + t, A).forEach((v, k) => v && j[k]++); } return j; }
const run = (t, o = {}) => { const s = Math.sin(t * 2 * Math.PI * 2.2); return pose({ knee: [Math.max(0, s) * .4, Math.max(0, -s) * .4], up: Math.abs(s) * .07, ...o }); };
const hop = (t, at, h = .3, d = .4) => t > at && t < at + d ? h * Math.sin(Math.PI * (t - at) / d) : 0;

test('standing still is not running or jumping', () => { const tr = new Tracker(1); expect(play(tr, 5, () => [pose({})])).toEqual([0]); expect(tr.movers[0].running).toBe(false); });
test('far away and noisy still counts as standing', () => { const tr = new Tracker(1); expect(play(tr, 5, () => [pose({ size: .13, noise: .0025 })])).toEqual([0]); expect(tr.movers[0].running).toBe(false); });
test('running in place runs, counts steps, does not jump', () => { const tr = new Tracker(1); expect(play(tr, 6, t => [run(t)])).toEqual([0]); expect(tr.movers[0].running).toBe(true); expect(tr.movers[0].steps).toBeGreaterThan(20); });
test('running works when the legs are out of the picture', () => { const tr = new Tracker(1); play(tr, 4, t => [run(t, { legs: .1 })]); expect(tr.movers[0].running).toBe(true); });
test('stopping stops within about a second', () => { const tr = new Tracker(1); play(tr, 3, t => [run(t)]); play(tr, 1.3, () => [pose({})], 3); expect(tr.movers[0].running).toBe(false); });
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
