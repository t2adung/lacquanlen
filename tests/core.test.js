import { describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { newWallet, refill, spend, earn, hold, RULES } from '../src/services/economy.js';
import { tellDate } from '../src/services/when.js'; import { change } from '../src/i18n/index.js';
import viFile from '../src/i18n/vi.js'; import enFile from '../src/i18n/en.js';
import { checkConfig } from '../src/services/checkConfig.js';
import bundled from '../server/config.json';
const messages = { vi: viFile.messages, en: enFile.messages };
const lists = { vi: viFile.lists, en: enFile.lists };

describe('seeds', () => {
  it('gives 10 at sign-up and 5 on a later day only', () => { const w = newWallet('2026-12-30'); expect(w.seeds).toBe(10); expect(refill(w, '2026-12-30')).toBe(0); expect(refill(w, '2026-12-31')).toBe(5); expect(w.seeds).toBe(15); expect(refill(w, '2026-12-29')).toBe(0); });
  it('never goes below zero', () => { const w = { ...newWallet('d'), seeds: 1 }; expect(spend(w)).toBe(true); expect(spend(w)).toBe(false); expect(w.seeds).toBe(0); });
  it('stops rewarding at the daily limit and resets the next day', () => { const w = newWallet('2026-12-30'); for (const k of ['ad', 'jar', 'challenge']) while (earn(w, k)); expect(w.seeds).toBe(10 + 2 * RULES.adReward + 3 + 6); expect(earn(w, 'ad')).toBe(0); refill(w, '2026-12-31'); expect(earn(w, 'ad')).toBe(5); });
  it('allows 10 of each action an hour and ignores double presses', () => {
    const w = newWallet('d'); let now = 1e12;
    expect(hold(w, 'plant', now)).toBe(0); expect(hold(w, 'plant', now + 100)).toBe(700);
    for (let i = 1; i < 10; i++) expect(hold(w, 'plant', now + i * 1000)).toBe(0);
    expect(hold(w, 'plant', now + 60000)).toBe(3540000); expect(hold(w, 'jar', now + 60000)).toBe(0);
    expect(hold(w, 'plant', now + 3600000)).toBe(0); expect(hold(w, 'plant', now + 3600900)).toBe(100);
    const old = newWallet('d'); delete old.hour; expect(hold(old, 'jar', now)).toBe(0);
  });
});
it('tells dates gently', async () => { vi.stubGlobal('document', { documentElement: {}, querySelector: () => null }); await change('vi'); expect(tellDate('2026-03-14T16:20')).toBe('Một chiều thứ Bảy dịu dàng, 14 tháng 3, 2026'); expect(tellDate('2026-03-14T01:00')).toContain('tối'); await change('en'); expect(tellDate('2026-03-14T16:20')).toBe('A soft Saturday afternoon, March 14, 2026'); });
it('has the same text in both languages', () => { expect(Object.keys(messages.vi)).toEqual(Object.keys(messages.en)); for (const k in messages.vi) { expect(messages.vi[k], k).toBeTruthy(); expect(messages.en[k], k).toBeTruthy(); } for (const k in lists.vi) expect(lists.vi[k].length, k).toBe(lists.en[k].length); });

describe('config', () => {
  const store = new Map(); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  it('ships a valid copy inside the app', () => { expect(checkConfig(bundled)).toBe(''); });
  it('ships the approved content', () => { expect([bundled.quotes.length, bundled.flowers.length, bundled.challenges.length, bundled.economy.hourMax]).toEqual([205, 10, 40, 10]); for (const q of bundled.quotes) if (q.by) { expect(q.byVi, q.id).toBeTruthy(); expect(q.by, q.id).not.toContain('Sưu tầm'); } expect(bundled.flowers.slice(0, 9).map((f) => f.need)).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90]); });
  it('takes a new version, and survives bad or missing answers', async () => {
    const { config, loadConfig } = await import('../src/services/config.js');
    const say = (c, ok = true) => async () => ({ ok, json: async () => c });
    const next = { ...bundled, version: 'v2', economy: { ...bundled.economy, adReward: 7 } };
    expect(await loadConfig('x', say(next))).toBe('fresh'); expect(config.value.version).toBe('v2'); expect(RULES.adReward).toBe(7);
    expect(await loadConfig('x', say({ schema: 1, version: 'v3', quotes: [] }))).toBe('invalid');
    expect(await loadConfig('x', say({}, false))).toBe('failed');
    expect(await loadConfig('x', async () => { throw new Error('offline'); })).toBe('failed');
    expect(config.value.version).toBe('v2');
  });
});
it('counts in the singular and the plural', () => {
  const { t } = createI18n({ legacy: false, locale: 'en', messages }).global, say = (k, n) => t(k, { n }, n);
  expect([0, 1, 2].map((n) => say('seedsShort', n))).toEqual(['0 seeds', '1 seed', '2 seeds']);
  expect([1, 2].map((n) => say('seedsN', n))).toEqual(['1 seed', '2 seeds']);
});
