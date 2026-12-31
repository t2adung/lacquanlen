import { describe, expect, it, vi } from 'vitest';
import { FIRST, FLOWERS, LAST, PAIRS, PATH, ROUNDS, TWINS, deal, flip, found, odd, settle, step, way } from '../src/services/mind.js';
import viFile from '../src/i18n/vi.js'; import enFile from '../src/i18n/en.js';

describe('flower pairs', () => {
  it('always has six pairs', () => { for (let n = 0; n < 200; n += 1) { const by = {}; for (const c of deal().cards) by[c.id] = (by[c.id] || 0) + 1; expect(Object.values(by)).toEqual([2, 2, 2, 2, 2, 2]); } });
  it('turns nothing while two different cards are open, or on an open card', () => {
    const s = deal(), other = s.cards.findIndex((c) => c.id !== s.cards[0].id), third = s.cards.findIndex((c, i) => i && i !== other);
    expect(flip(s, 0)).toBe('one'); expect(flip(s, 0)).toBe(''); expect(flip(s, other)).toBe('miss'); expect(flip(s, third)).toBe(''); expect(flip(s, 99)).toBe('');
    settle(s); expect(s.cards.some((c) => c.up)).toBe(false); expect(flip(s, third)).toBe('one'); settle(s); expect(s.cards[third].up).toBe(true);
  });
  it('is won with the sixth pair, and a found pair stays', () => {
    const s = deal(), said = []; for (const id of new Set(s.cards.map((c) => c.id))) s.cards.forEach((c, i) => { if (c.id === id) said.push(flip(s, i)); });
    expect(said.filter((x) => x !== 'one')).toEqual(['match', 'match', 'match', 'match', 'match', 'won']); expect(found(s)).toBe(PAIRS); settle(s); expect(s.cards.every((c) => c.up && c.ok)).toBe(true);
  });
});
describe('follow the flowers', () => {
  it('never has the same flower three times in a row', () => { for (const rand of [Math.random, () => 0, () => 0.999]) for (let n = 0; n < 200; n += 1) { const { seq } = way(rand); expect(seq).toHaveLength(LAST); seq.forEach((k, i) => { expect(PATH[k]).toBeTruthy(); if (i > 1) expect(k === seq[i - 1] && k === seq[i - 2]).toBe(false); }); } });
  it('grows from 3 to 8, and shows the same way after a wrong tap', () => {
    const s = way(), was = [...s.seq], lens = []; expect(step(s, s.seq[0])).toBe('next'); expect(step(s, (s.seq[1] + 1) % 4)).toBe('again'); expect([s.at, s.len]).toEqual([0, FIRST]); expect(s.seq).toEqual(was);
    let got = ''; while (got !== 'won') { lens.push(s.len); for (const k of s.seq.slice(0, s.len)) got = step(s, k); } expect(lens).toEqual([3, 4, 5, 6, 7, 8]); expect(s.seq).toEqual(was);
  });
});
it('odd flower out: only one flower has no match, its look-alike is there, and every board has more kinds', () => {
  expect(ROUNDS).toEqual([[4, 4, 3], [4, 4, 5], [5, 4, 6], [5, 5, 7], [5, 6, 8]]);
  ROUNDS.forEach(([c, r, kinds], k) => { for (let n = 0; n < 200; n += 1) {
    const g = odd(k), by = {}; expect(g.cells).toHaveLength(c * r); for (const { id } of g.cells) { expect(FLOWERS).toContain(id); by[id] = (by[id] || 0) + 1; }
    const one = g.cells[g.at].id, twin = TWINS.find((t) => t.includes(one)).find((x) => x !== one);
    expect(by[one]).toBe(1); expect(by[twin]).toBeGreaterThan(1); expect(Object.values(by).filter((x) => x === 1)).toHaveLength(1); expect(Object.keys(by)).toHaveLength(kinds + 1); expect(by.F07).toBeUndefined();
  } });
});
it('promises nothing about the brain', () => { for (const f of [viFile, enFile]) expect(JSON.stringify(f)).not.toMatch(/tốt cho não|tăng trí nhớ|cải thiện trí nhớ|lão hóa|\bIQ\b|chữa bệnh|good for (your|the) brain|boosts? (your )?memory|improves? (your )?memory|dementia|anti-aging/i); });
it('names every flower, even one the settings no longer have', async () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} }); vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}), querySelector: () => null }); vi.stubGlobal('navigator', { language: 'vi' });
  const { config, flowerName } = await import('../src/services/config.js'), { change } = await import('../src/i18n/index.js'); await change('vi'); config.value = { ...config.value, flowers: config.value.flowers.slice(0, 1) }; expect(new Set(FLOWERS.map(flowerName)).size).toBe(10);
});
