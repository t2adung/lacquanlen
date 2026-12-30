import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { canSend, send } from '../src/services/shareImage.js';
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
