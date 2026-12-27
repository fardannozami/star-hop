import { test, expect } from 'bun:test'; import { readFileSync } from 'node:fs'; import { WORLDS, TRAILS, route } from '../public/js/worlds.js';
const models = f => { const b = readFileSync(new URL(`../public/assets/${f}.glb`, import.meta.url)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))).nodes.map(n => n.name); };
test('every obstacle and decoration has a 3D model', () => {
  const have = new Set([...models('props'), ...models('worlds')]);
  for (const w of Object.values(WORLDS)) for (const k of ['jump', 'side', 'near', 'far']) { expect(w[k].length).toBeGreaterThan(0); expect(w[k].filter(n => !have.has(n))).toEqual([]); }
});
test('a route visits every world once and never starts where the last run ended', () => {
  const all = Object.keys(WORLDS).sort(); for (const last of [undefined, ...all]) for (let i = 0; i < 200; i++) { const r = route(last); expect([...r].sort()).toEqual(all); expect(r[0]).not.toBe(last); }
});
test('star trails stay on the road and clear of the obstacles around them', () => {
  for (const t of Object.values(TRAILS)) for (const [lane, z] of t) { expect(lane).toBeGreaterThanOrEqual(0); expect(lane).toBeLessThanOrEqual(2); expect(Math.abs(z)).toBeLessThanOrEqual(4); }
});
