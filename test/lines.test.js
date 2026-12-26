import { test, expect } from 'bun:test'; import { script, plain } from '../public/js/lines.js';
test('names go in, tags stay out of captions, both languages match', () => {
  for (const l of ['en', 'id']) { const s = script(l, 'Luna', 'Mama'), all = Object.values(s).flat(); expect(all.some(x => x.includes('{'))).toBe(false); expect(all.join().includes('Luna')).toBe(true); expect(all.every(x => x.length <= 300)).toBe(true); expect(plain(s.run[0])).not.toContain('['); }
  expect(Object.keys(script('en', 'a'))).toEqual(Object.keys(script('id', 'a'))); expect(script('en', 'a').duo).toBeUndefined();
  console.log('credits per name ~', Object.values(script('id','Luna')).flat().join('').length);
});
