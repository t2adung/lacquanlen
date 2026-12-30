import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { messages } from '../src/i18n/messages.js';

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
