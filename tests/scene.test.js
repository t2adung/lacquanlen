import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import viFile from '../src/i18n/vi.js'; import enFile from '../src/i18n/en.js';
import { meadow } from '../src/services/gardenField.js';
const messages = { vi: viFile.messages, en: enFile.messages };

let marks, stage;
beforeAll(async () => { // the screen file also loads the store, which looks for a browser
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} }); vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}) }); vi.stubGlobal('location', { hash: '' });
  ({ marks, stage } = await import('../src/views/Gaze.vue'));
});

describe('the whole garden', () => {
  it('offers only real numbers of flowers', () => {
    const want = { 0: [], 1: [1], 9: [9], 10: [10], 28: [10, 28], 29: [10, 29], 30: [10, 30], 100: [10, 100], 149: [10, 100, 149], 150: [10, 100, 150], 450: [10, 100, 450], 499: [10, 100, 450, 499], 500: [10, 100, 450, 500], 1000: [10, 100, 450, 1000] };
    for (const n in want) expect(marks(Number(n)), n).toEqual(want[n]);
  });
  it('has a line for every size', () => {
    const want = { 0: 1, 1: 1, 9: 1, 10: 1, 29: 1, 30: 2, 149: 2, 150: 3, 499: 3, 500: 4, 1000: 4 };
    for (const n in want) { expect(stage(Number(n)), n).toBe(`stage${want[n]}`); for (const l of ['vi', 'en']) expect(messages[l][stage(Number(n))]).toBeTruthy(); }
  });
});
it('counts flowers and seeds in the singular and the plural', () => {
  const { t } = createI18n({ legacy: false, locale: 'en', messages }).global, say = (k, n) => t(k, { n }, n);
  expect(['flowersN', 'plantCost', 'seedsShort', 'growAt', 'pastPic', 'unit'].map((k) => [say(k, 1), say(k, 2)])).toEqual([['1 flower', '2 flowers'], ['Bloom, uses 1 seed', 'Bloom, uses 2 seeds'], ['1 seed', '2 seeds'], ['See it at 1 flower', 'See it at 2 flowers'], ['Picture of a garden with 1 bloom', 'Picture of a garden with 2 blooms'], ['bloom', 'blooms']]);
});

describe('where flowers stand', () => {
  const bed = [...Array(10).fill(0), ...Array(18).fill(1)], at = (m, list) => list.map((f) => { const o = m.add(f); return [o.x, o.z]; });
  // The kind of frame is all it can be told: no size, language, font or panel height.
  for (const kind of ['garden', 'web', 'gaze', 'gazeWeb', 'photo']) it(`${kind}: the same places every time, and a new flower moves nobody`, () => {
    const a = at(meadow(kind), bed); expect(at(meadow(kind), bed)).toEqual(a); expect(at(meadow(kind), [...bed, 2, 9, 4]).slice(0, 28)).toEqual(a);
    const m = meadow(kind); at(m, [3, 3, 3]); m.clear(); expect(at(m, bed)).toEqual(a); expect(new Set(a.map(String)).size).toBe(28);
  });
  it('keeps the first 28 in clear view in every model frame, and has room for 1,000', () => {
    for (const kind of ['garden', 'web', 'gaze', 'gazeWeb']) {
      const m = meadow(kind); expect(m.slots.length, kind).toBeGreaterThanOrEqual(1000); expect(bed.map((f) => m.add(f).hid[f]), kind).toEqual(Array(28).fill(0));
      const all = new Set(); m.clear(); for (let n = 0; n < 1000; n++) all.add(m.add(n % 10)); expect(all.size, kind).toBe(1000);
    }
  });
});
