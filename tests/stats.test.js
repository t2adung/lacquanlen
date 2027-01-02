import { beforeEach, describe, expect, it, vi } from 'vitest';

let tags;
beforeEach(() => {
  tags = []; vi.resetModules(); vi.unstubAllEnvs(); vi.stubGlobal('window', {}); vi.stubGlobal('location', { origin: 'https://a.b', search: '?utm_source=tiktok' });
  vi.stubGlobal('document', { createElement: () => ({}), head: { append: (x) => tags.push(x) } });
});
const calls = () => window.dataLayer.map((a) => [...a]);

describe('Google Analytics', () => {
  it('loads nothing and sends nothing without an id', async () => {
    vi.stubEnv('VITE_GA_ID', ''); const { seen } = await import('../src/services/stats.js'); seen('home');
    expect(tags).toEqual([]); expect(window.dataLayer).toBeUndefined();
  });
  it('loads once and counts each screen by its name only', async () => {
    vi.stubEnv('VITE_GA_ID', 'G-TEST'); const { seen } = await import('../src/services/stats.js'); seen('home'); seen('let-go');
    expect(tags.map((x) => x.src)).toEqual(['https://www.googletagmanager.com/gtag/js?id=G-TEST']);
    expect(calls().filter((c) => c[0] === 'event')).toEqual([['event', 'page_view', { page_title: 'home', page_location: 'https://a.b/?utm_source=tiktok' }], ['event', 'page_view', { page_title: 'let-go', page_location: 'https://a.b/let-go' }]]);
  });
  it('sets consent before anything else, with no cookies in Europe and no ad personalization anywhere', async () => {
    vi.stubEnv('VITE_GA_ID', 'G-TEST'); const { seen } = await import('../src/services/stats.js'); seen('home');
    const [all, eu, next] = calls(); expect(next[0]).toBe('js');
    for (const c of [all, eu]) expect(c[2]).toMatchObject({ ad_user_data: 'denied', ad_personalization: 'denied' });
    expect(all[2].analytics_storage).toBe('granted'); expect(eu[2]).toMatchObject({ analytics_storage: 'denied', ad_storage: 'denied' }); expect(eu[2].region).toHaveLength(32);
    expect(calls().find((c) => c[0] === 'config')[2]).toEqual({ send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  });
});
