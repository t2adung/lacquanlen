import { expect, it } from 'vitest';
import { GET } from '../api/config.js';
import { checkConfig } from '../src/services/checkConfig.js';
const ask = (headers = {}) => GET(new Request('https://vi.du/api/config', { headers }));

it('serves content the app accepts', async () => { const r = ask(); expect(r.status).toBe(200); expect(r.headers.get('content-type')).toContain('application/json'); expect(checkConfig(await r.json())).toBeFalsy(); });
it('answers 304 when the copy is still fresh', async () => { const r = ask({ 'if-none-match': ask().headers.get('etag') }); expect(r.status).toBe(304); expect(await r.text()).toBe(''); });
