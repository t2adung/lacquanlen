import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { canSend, send, wrap } from '../src/services/shareImage.js';
import { randomGarden } from '../src/services/flowers.js';
import viFile from '../src/i18n/vi.js'; import enFile from '../src/i18n/en.js';
const messages = { vi: viFile.messages, en: enFile.messages };

const file = new File(['x'], 'lacquanlen.jpg', { type: 'image/jpeg' });
const phone = (share, can = true) => ({ share: vi.fn(share), canShare: vi.fn(() => can) });
describe('sending the picture', () => {
  it('sends one JPEG and nothing else', async () => { const nav = phone(async () => {}); expect(await send(file, nav)).toBe(''); expect(nav.share.mock.calls).toEqual([[{ files: [file] }]]); expect(nav.share.mock.calls[0][0].files[0].type).toBe('image/jpeg'); });
  it('says nothing when the visitor changes their mind', async () => { expect(await send(file, phone(async () => { throw new DOMException('', 'AbortError'); }))).toBe(''); });
  it('tells about any other problem', async () => { const nav = phone(async () => { throw new DOMException('', 'NotAllowedError'); }); expect(await send(file, nav)).toBe('shareFail'); expect(messages.vi.shareFail).toBeTruthy(); });
  it('never calls share when files cannot be sent', async () => {
    const share = vi.fn();
    for (const nav of [{}, { share }, { share, canShare: () => false }, { share, canShare: () => { throw new Error('x'); } }, { canShare: () => true }]) { expect(canSend(file, nav)).toBe(false); await send(file, nav); }
    expect(share).not.toHaveBeenCalled(); expect(canSend(undefined, phone())).toBe(true);
  });
});
it('has no way to reach the jar or the worries', () => { for (const f of ['shareImage', 'snapshot', 'logo']) expect(readFileSync(`src/services/${f}.js`, 'utf8')).not.toMatch(/store\.js|localStorage/); });
// The privacy page may say that the app does not ask.
it('no longer asks for a birth year or keeps a tag', () => { for (const f of readdirSync('src', { recursive: true }).filter((n) => /\.(js|vue)$/.test(n))) expect(readFileSync(`src/${f}`, 'utf8').replace(/^ *\['age', .*$/m, ''), f).not.toMatch(/birth|năm sinh|store\.tag|ui\.blocked/i); });
describe('breaking a note into lines', () => {
  const size = (s) => s.length * 10, quotes = JSON.parse(readFileSync('server/config.json', 'utf8')).quotes;
  it('keeps every word in order and inside the width', () => { for (const q of quotes) for (const text of [q.vi, q.en]) { const lines = wrap(text, 400, size); expect(lines.join(' ')).toBe(text.trim().split(/\s+/).join(' ')); lines.forEach((l) => expect(size(l)).toBeLessThanOrEqual(400)); } });
  it('evens the lines out without adding any', () => { expect(wrap('aaaa bbbb cccc dddd', 150, size)).toEqual(['aaaa bbbb', 'cccc dddd']); expect(wrap('one', 400, size)).toEqual(['one']); });
  it('gives a word too long for the line a line of its own', () => { expect(wrap('a bbbbbbbbbb c', 50, size)).toEqual(['a', 'bbbbbbbbbb', 'c']); });
});
describe('the made-up garden behind a note', () => {
  it('stays inside its limits and differs from one time to the next', () => {
    const seen = new Set();
    for (let i = 0; i < 300; i += 1) { const { kinds, yaw } = randomGarden(), n = new Set(kinds).size; expect(kinds.length).toBeGreaterThanOrEqual(40); expect(kinds.length).toBeLessThanOrEqual(300); expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThanOrEqual(6); expect(kinds.every((k) => Number.isInteger(k) && k >= 0 && k < 10)).toBe(true); expect(Math.abs(yaw)).toBeLessThanOrEqual(0.12); seen.add(kinds.join() + yaw); }
    expect(seen.size).toBeGreaterThan(290);
  });
  it('never breaks at the ends of the dice', () => { for (const r of [0, 0.999999]) expect(randomGarden(() => r).kinds.every((k) => k >= 0 && k < 10)).toBe(true); });
});
