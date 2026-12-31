import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { KINDS, answer, cancel, check, human } from '../src/services/human.js';
import { listen, staysHere } from '../src/services/voice.js';
import { checkConfig } from '../src/services/checkConfig.js';
import config from '../server/config.json';

describe('the one-tap question', () => {
  it('passes only on the right picture', async () => {
    const p = human(); expect(check.open).toBe(true); expect(new Set(check.picks).size).toBe(3); expect(check.picks).toContain(check.want);
    answer(KINDS.find((k) => k !== check.want)); expect([check.open, check.miss]).toEqual([true, 1]); expect(await human()).toBe(false); // a second press while it is open
    answer(check.want); expect(await p).toBe(true); expect(check.open).toBe(false);
  });
  it('says no when closed', async () => { const p = human(); cancel(); expect(await p).toBe(false); cancel(); });
});

describe('speaking', () => {
  class Rec { constructor() { Rec.last = this; } start() {} stop() {} }
  it('passes words on, and asks for the device only where told to', () => {
    const got = []; listen({ lang: 'vi', local: true, say: { text: (x) => got.push(x), end: (x) => got.push(x) } }, Rec); const r = Rec.last;
    expect([r.lang, r.processLocally]).toEqual(['vi-VN', true]); r.onresult({ results: [[{ transcript: 'trời ' }], [{ transcript: ' đẹp' }]] }); r.onerror({ error: 'no-speech' }); r.onend(); expect(got).toEqual(['trời đẹp', 'no-speech']);
    listen({ lang: 'en', local: false, say: {} }, Rec); expect(Rec.last.processLocally).toBeUndefined();
  });
  it('trusts the device only when it says so', async () => { const chrome = { userAgentData: { mobile: false, brands: [{ brand: 'Google Chrome' }] } }; expect(await staysHere('vi', Rec, chrome)).toBe(false); for (const [x, ok] of [['available', true], ['downloadable', false], ['unavailable', false]]) expect(await staysHere('vi', { available: async () => x }, chrome)).toBe(ok); });
  it('never asks a browser where the question itself can crash the page', async () => { const available = vi.fn(async () => 'available'); for (const nav of [{}, { userAgentData: { mobile: false, brands: [{ brand: 'HeadlessChrome' }] } }, { userAgentData: { mobile: true, brands: [{ brand: 'Google Chrome' }] } }]) expect(await staysHere('vi', { available }, nav)).toBe(false); expect(available).not.toHaveBeenCalled(); });
  it('shows a microphone for joys and good deeds, but not for worries unless the sound stays here', async () => {
    vi.resetModules(); vi.stubGlobal('webkitSpeechRecognition', Rec); page();
    const { change, i18n } = await import('../src/i18n/index.js'); await change('vi'); const draw = async (v) => renderToString(createSSRApp((await import(`../src/views/${v}.vue`)).default).use(i18n));
    expect(await draw('Jar')).toContain('class="mic"'); expect(await draw('Garden')).toContain('class="mic"'); expect(await draw('LetGo')).not.toContain('class="mic"');
  });
});

const page = () => { vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} }); vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}), querySelector: () => null }); vi.stubGlobal('navigator', { language: 'vi' }); vi.stubGlobal('location', { hash: '', search: '', href: 'https://a.b/' }); };
describe('messages', () => {
  beforeEach(() => { vi.resetModules(); page(); });
  it('opens a different one each time, none twice in 30', async () => { const { store, ui, openNote } = await import('../src/store.js'), seen = [store.note % config.quotes.length]; for (let i = 0; i < 30; i += 1) { openNote(); seen.push(store.note); } expect(ui.note).toBe(true); expect(new Set(seen).size).toBe(31); });
});

describe('how to do a challenge', () => {
  it('has three short steps in both languages', () => { for (const c of config.challenges) for (const l of ['vi', 'en']) { expect(c.how[l], c.id).toHaveLength(3); for (const s of c.how[l]) expect(s.length, s).toBeLessThan(70); } });
  it('may be missing, but not broken', () => { const but = (how) => checkConfig({ ...config, challenges: config.challenges.map((c, i) => (i ? c : { ...c, how })) }); expect(but(undefined)).toBe(''); expect(but({ vi: ['a'], en: [] })).toBeTruthy(); expect(but({ vi: 'a', en: 'b' })).toBeTruthy(); });
});
