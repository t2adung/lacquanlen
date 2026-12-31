import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { FEELS, SHORT, careOk, seedDraft } from '../src/services/care.js';
import { checkConfig } from '../src/services/checkConfig.js';
import bundled from '../server/config.json';
import viFile from '../src/i18n/vi.js'; import enFile from '../src/i18n/en.js';

const but = (change) => ({ ...bundled, version: 'v2', economy: { ...bundled.economy, adReward: 7 }, care: change });
let disk;
beforeEach(() => {
  disk = new Map(); vi.resetModules();
  vi.stubGlobal('localStorage', { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) });
  vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}), querySelector: () => null }); vi.stubGlobal('navigator', { language: 'vi' }); vi.stubGlobal('location', { hash: '', search: '', href: 'https://a.b/' });
});
describe('the small things', () => {
  it('at least three for each of six feelings, in both languages, short enough for the garden', () => {
    expect(careOk(bundled.care)).toBe(true); expect(new Set(bundled.care.map((c) => c.id)).size).toBe(bundled.care.length);
    for (const f of FEELS) expect(bundled.care.filter((c) => c.feel === f).length, f).toBeGreaterThanOrEqual(3);
    for (const c of bundled.care) for (const l of ['vi', 'en']) { expect(c[l], c.id).toHaveLength(3); expect(c[l][2].length, c.id).toBeLessThanOrEqual(SHORT); }
    for (const f of [viFile, enFile]) expect(f.lists.feels).toHaveLength(FEELS.length);
  });
  it('sees what is broken', () => { const [a, ...rest] = bundled.care; for (const bad of [undefined, null, {}, [], [{}], rest.filter((c) => c.feel !== 'tired'), [{ ...a, feel: 'x' }, ...rest], [{ ...a, en: ['a', 'b'] }, ...rest], [{ ...a, vi: ['a', 'b', 'c'.repeat(61)] }, ...rest], [null, ...rest]]) expect(careOk(bad), JSON.stringify(bad)?.slice(0, 60)).toBe(false); });
});
describe('an older or broken copy', () => {
  for (const [name, care] of [['no list', undefined], ['a broken list', [{ id: 'S01' }]]]) it(`${name}: the rest of it is still used, and the screen still opens`, async () => {
    const next = but(care); expect(checkConfig(next)).toBe('');
    const { loadConfig, cares, config } = await import('../src/services/config.js'), { RULES } = await import('../src/services/economy.js'), { change, i18n } = await import('../src/i18n/index.js'); await change('vi');
    expect(await loadConfig('x', async () => ({ ok: true, json: async () => next }))).toBe('fresh'); expect([config.value.version, RULES.adReward]).toEqual(['v2', 7]);
    for (const f of FEELS) expect(cares(f).length).toBeGreaterThanOrEqual(3);
    expect(await renderToString(createSSRApp((await import('../src/views/SelfCare.vue')).default).use(i18n))).toContain('Đang tự trách');
  });
  it('a good new list is used', async () => { const { loadConfig, cares } = await import('../src/services/config.js'), { change } = await import('../src/i18n/index.js'); await change('en'); await loadConfig('x', async () => ({ ok: true, json: async () => but(bundled.care.map((c) => ({ ...c, en: ['New', 'line', 'short'] }))) })); expect(cares('low')[0].words[0]).toBe('New'); });
});
it('fills the garden box only when it is empty', () => { expect([seedDraft('', 'Vươn vai'), seedDraft('  ', 'Vươn vai'), seedDraft('Gọi cho mẹ', 'Vươn vai')]).toEqual(['Vươn vai', 'Vươn vai', 'Gọi cho mẹ']); });
