// The app's side of docs/specs/3.md: friends and counting, with the real SQL behind a fake address (tests/db/fakeServer.js).
import { readdirSync, readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, nextTick } from 'vue';
import { renderToString } from 'vue/server-renderer';
import viFile from '../src/i18n/vi.js';
import { clean, logEvent } from '../src/services/log.js';
import { missing, startCluster } from './db/harness.js'; import { fakeServer } from './db/fakeServer.js';

const say = viFile.messages, V2 = 'lacquan.v2';
let disk, hear, warned;
beforeEach(() => {
  disk = new Map(); hear = {}; vi.resetModules(); vi.unstubAllEnvs(); vi.doUnmock('../src/services/social.js');
  vi.stubGlobal('localStorage', { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) });
  vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}), querySelector: () => null }); vi.stubGlobal('navigator', { language: 'vi' });
  vi.stubGlobal('location', { hash: '', search: '', href: 'https://a.b/' }); vi.stubGlobal('addEventListener', (k, f) => { (hear[k] ??= []).push(f); });
  warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { warned.mockRestore(); vi.unstubAllGlobals(); });
const saved = () => JSON.parse(disk.get(V2));
// The app as one visitor has it. url: the server of the build, or nothing.
async function app({ url = '', name = 'Mây Nhỏ', nick = 'may.nho' } = {}) {
  vi.stubEnv('VITE_SUPABASE_URL', url); vi.stubEnv('VITE_SUPABASE_KEY', url && 'khoa');
  const s = await import('../src/store.js'), i = await import('../src/i18n/index.js'); await i.change('vi');
  if (!s.store.ready) s.start(name, nick);
  return { ...s, draw: async (view) => renderToString(createSSRApp((await import(`../src/views/${view}.vue`)).default).use(i.i18n)) };
}

describe('log', () => {
  const words = 'Chuyện riêng 0901234567';
  it('lets no word, number or address of a visitor through', () => {
    const all = Object.fromEntries(['event', 'code', 'status', 'ms', 'count', 'lang', 'message', 'nickname', 'url'].map((k) => [k, words]));
    for (const e of [all, { ...all, status: { a: words }, ms: [words], count: 901234567 }, { event: { toString: () => words } }, new Error(words), Object.assign(new Error(words), { code: words, status: 0.5 }), words, null, undefined, [words], 901234567]) expect(clean(e)).toEqual({});
    expect(clean({ event: 'lq_state', code: 'net', status: 503, ms: 12, count: 0, lang: 'vi', extra: words })).toEqual({ event: 'lq_state', code: 'net', status: 503, ms: 12, count: 0, lang: 'vi' });
    logEvent({ event: 'lq_log', message: words }); expect(warned.mock.calls).toEqual([['lacquan', { event: 'lq_log' }]]);
  });
  it('is the only place that uses the console', () => { expect(readdirSync('src', { recursive: true }).filter((f) => /\.(js|vue)$/.test(f) && /\bconsole\b/.test(readFileSync(`src/${f}`, 'utf8')))).toEqual(['services/log.js']); });
  it('knows every function that is called', () => { for (const f of ['social', 'usage']) for (const [x] of readFileSync(`src/services/${f}.js`, 'utf8').matchAll(/lq_\w+/g)) expect(clean({ event: x })).toEqual({ event: x }); });
});

describe('a build without a server', () => {
  it('says that friends are not open, sends nothing and counts nothing', async () => {
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch); const a = await app(); (await import('../src/services/usage.js')).used('garden'); a.openNote();
    expect(await a.draw('Friends')).toContain(say.friendsTitle); expect(a.linked()).toBe(null); expect(a.onServer()).toBe(false); expect(a.store.usage).toEqual({ id: '', day: '', items: [] }); expect(fetch).not.toHaveBeenCalled();
  });
});

describe('saved copies', () => {
  const open = async (more) => { disk.set(V2, JSON.stringify({ v: 2, ready: true, name: 'Mây Nhỏ', nick: 'maynho', level: 1, flowers: {}, bed: [], past: [], jar: [], ...more })); return (await app({ url: 'http://127.0.0.1:1' })).store; };
  const key = 'a'.repeat(64);
  it('keep a good code', async () => { expect((await open({ social: { key, on: true, kept: '0:1', extra: 1 } })).social).toEqual({ key, on: true, kept: '0:1', sent: [] }); });
  it('keep only well-formed invitations', async () => { expect((await open({ social: { key, on: true, sent: [{ nick: 'soc.nau', at: 5, x: 1 }, { nick: 3, at: 5 }, null, 'x'] } })).social.sent).toEqual([{ nick: 'soc.nau', at: 5 }]); });
  it('drop a broken one', async () => { const s = await open({ social: { key: 'x', on: true }, usage: { id: 5, day: null, items: ['jar', 3] } }); expect(s.social).toBe(null); expect(s.usage).toEqual({ id: '', day: '', items: ['jar'] }); });
});

const why = missing(); if (why && process.env.CI) throw new Error(`Không chạy được test máy chủ: ${why}`);
describe.skipIf(why)('with the server', () => {
  let pg, db, back; beforeAll(async () => { pg = await startCluster(); }, 60000); afterAll(() => pg?.stop());
  beforeEach(async () => { db = await pg.database(); back = await fakeServer(db); }); afterEach(() => back.stop());
  const count = (kind) => db.value(`select count(*) from lacquan.data where kind = '${kind}'`);
  const other = async (nick, name = 'Sóc Nâu') => { const key = [...nick].map((c) => c.charCodeAt(0).toString(16)).join('').padEnd(64, '0'); await db.rpc('lq_join', { p_key: key, p_name: name, p_nickname: nick }); return { key, id: await db.value(`select id from lacquan.data where kind = 'person' and nickname = '${nick}'`) }; };
  const on = async (o) => { const a = await app({ url: back.url, ...o }), s = await import('../src/services/social.js'); expect(await s.turnOn(a.store.nick)).toEqual({ code: 'ok' }); await s.refresh(); return { ...a, ...s, usage: await import('../src/services/usage.js') }; };
  const befriend = async (a, x) => { await db.rpc('lq_ask', { p_key: x.key, p_nickname: a.store.nick }); await a.refresh(); return a.answer(x.id, true); };

  it('sends nothing before "Turn on friends"', async () => { const a = await app({ url: back.url }); await a.draw('Me'); (await import('../src/services/social.js')).tick(); await new Promise((r) => setTimeout(r, 50)); expect(back.calls).toEqual([]); });
  it('turns friends on; the code is random, stays here and is never in an address', async () => {
    const a = await on(); await nextTick(); expect(saved().social).toMatchObject({ key: expect.stringMatching(/^[0-9a-f]{64}$/), on: true }); expect(a.circle).toMatchObject({ people: [], known: true, open: true }); expect(await count('person')).toBe('1');
    expect(back.names().every((n) => /^lq_\w+$/.test(n))).toBe(true);
  });
  it('a lost answer is no lost account: the next press finds the same person', async () => {
    const a = await app({ url: back.url }), s = await import('../src/services/social.js'); back.rule = () => 'mute';
    expect(await s.turnOn('may.nho')).toEqual({ code: 'net' }); expect(a.linked()).toBe(null); expect(a.onServer()).toBe(true); back.rule = () => undefined;
    expect(await s.turnOn('may.nho')).toEqual({ code: 'ok' }); expect(await count('person')).toBe('1');
  });
  it('a taken nickname leaves nothing behind and offers others', async () => { await other('may.nho'); const a = await app({ url: back.url }), s = await import('../src/services/social.js'), r = await s.turnOn('may.nho'); expect(r.code).toBe('taken'); expect(r.suggest).toHaveLength(3); expect(a.store.social).toBe(null); expect(await count('person')).toBe('1'); });
  it('does not start when the browser cannot keep the code', async () => { const a = await app({ url: back.url }), s = await import('../src/services/social.js'); localStorage.setItem = () => { throw new Error('full'); }; expect(await s.turnOn('may.nho')).toEqual({ code: 'store' }); expect(a.store.social).toBe(null); expect(back.calls).toEqual([]); });

  it('invites, agrees, visits and blocks', async () => {
    const a = await on(), x = await other('soc.nau'); expect(await a.invite('@Soc.Nau')).toEqual({ code: 'ok' }); expect(await a.invite('khong.co')).toEqual({ code: 'ok' }); expect(await a.invite('may.nho')).toEqual({ code: 'self' }); const n = back.calls.length; expect(await a.invite('x y')).toEqual({ code: 'bad_nick' }); expect(back.calls.length).toBe(n);
    await db.rpc('lq_answer', { p_key: x.key, p_id: await db.value("select id from lacquan.data where nickname = 'may.nho'"), p_yes: true }); await a.refresh(); expect(a.circle.people).toMatchObject([{ nickname: 'soc.nau', name: 'Sóc Nâu', state: 'friends', garden_open: true }]);
    await db.rpc('lq_garden', { p_key: x.key, p_bed: ['F01', 'F02'] }); expect(await a.visit(x.id)).toEqual({ code: 'ok', name: 'Sóc Nâu', bed: ['F01', 'F02'] });
    a.ui.visit = x.id; const html = await a.draw('Visit'); expect(html).toContain('Vườn của Sóc Nâu'); expect(await a.draw('Circle')).toContain('@soc.nau');
    expect(await a.block(x.id)).toEqual({ code: 'ok' }); expect(a.circle.people).toEqual([]); expect(await a.visit(x.id)).toEqual({ code: 'none' });
  });
  it('an invitation waits on this device until they are friends, it is hidden or 30 days pass', async () => {
    const a = await on(), x = await other('soc.nau'), me = await db.value("select id from lacquan.data where nickname = 'may.nho'"); for (const n of ['soc.nau', 'khong.co', '@Khong.Co']) await a.invite(n); await a.invite('may.nho'); back.rule = () => 'lost'; await a.invite('chua.gui'); back.rule = () => undefined;
    expect(a.waiting.value).toEqual(['khong.co', 'soc.nau']); await nextTick(); expect(saved().social.sent.map((s) => s.nick)).toEqual(['khong.co', 'soc.nau']); const html = await a.draw('Circle'); expect(html).toContain('@khong.co'); expect(html).toContain(say.waits);
    await db.rpc('lq_answer', { p_key: x.key, p_id: me, p_yes: false }); await a.refresh(); expect(a.waiting.value).toContain('soc.nau'); // a refusal is not told
    await db.rpc('lq_ask', { p_key: x.key, p_nickname: 'may.nho' }); await a.refresh(); expect(a.waiting.value).toEqual(['khong.co']); await a.answer(x.id, true); expect(a.store.social.sent.map((s) => s.nick)).toEqual(['khong.co']);
    a.hide('khong.co'); expect(a.waiting.value).toEqual([]); await a.invite('khong.co'); a.store.social.sent[0].at -= 31 * 86400000; await a.refresh(); expect(a.store.social.sent).toEqual([]);
  });
  it('an answer that got lost counts as given', async () => { const a = await on(), x = await other('soc.nau'); await db.rpc('lq_ask', { p_key: x.key, p_nickname: 'may.nho' }); await a.refresh(); back.rule = (n) => (n === 'lq_answer' ? 'mute' : undefined); expect((await a.answer(x.id, true)).code).toBe('net'); back.rule = () => undefined; expect(await a.answer(x.id, true)).toEqual({ code: 'ok' }); });
  it('sends flowers as kinds only, and only when there are new ones', async () => {
    const a = await on(); back.calls.length = 0; await a.saveGarden(); expect(back.calls).toEqual([]);
    a.store.bed.push('F03'); await a.saveGarden(); await a.saveGarden(); expect(back.calls.map((c) => [c.name, c.body.p_bed])).toEqual([['lq_garden', ['F03']]]); expect(await db.value("select bed from lacquan.data where kind = 'person'")).toBe('{F03}');
    expect((await a.setOpen(false)).code).toBe('ok'); expect(a.circle.open).toBe(false); expect(await db.value("select bed from lacquan.data where kind = 'person'")).toBe('{F03}');
  });
  it('seeds stay on this device: playing sends no seeds', async () => { const a = await on(), before = a.store.wallet.seeds; back.calls.length = 0; expect(a.useSeed(1)).toBe(true); expect(a.reward('challenge')).toBe(2); expect(a.store.wallet.seeds).toBe(before + 1); await a.refresh(); expect(a.store.wallet.seeds).toBe(before + 1); expect(JSON.stringify(back.calls)).not.toContain('seed'); });
  it('renames after the server agrees', async () => { const a = await on(); await other('soc.nau'); expect((await a.rename('Mới', 'soc.nau')).code).toBe('taken'); expect(a.store.name).toBe('Mây Nhỏ'); expect((await a.rename('Mới', 'may.moi')).code).toBe('ok'); expect([a.store.name, a.store.nick]).toEqual(['Mới', 'may.moi']); expect(await a.rename('Mới', 'may.nua')).toEqual({ code: 'wait', days: 30 }); });
  it('an account that is gone turns friends off and keeps the garden', async () => { const a = await on(); a.store.bed.push('F01'); await db.admin('delete from lacquan.data'); expect((await a.refresh()).code).toBe('no_profile'); expect(a.store.social).toBe(null); expect(a.ui.toast).toBe(say.lostLink); expect(a.store.bed).toEqual(['F01']); expect(await a.turnOn('may.nho')).toEqual({ code: 'ok' }); });
  it('no connection: the list stays and nothing is lost', async () => { const a = await on(), x = await other('soc.nau'); await befriend(a, x); for (const r of ['lost', 500, 401]) { back.rule = () => r; expect((await a.refresh()).code).toBe('net'); expect(a.circle.net).toBe(false); expect(a.circle.people).toHaveLength(1); expect(a.linked()).toBeTruthy(); } });

  it('counts each part once a day, without a name or any word', async () => {
    const a = await on(); back.calls.length = 0; const { used } = a.usage; await Promise.all([used('garden'), used('garden'), used('let-go')]); a.openNote(false); a.openNote(); await vi.waitFor(async () => expect(await count('use')).toBe('3'));
    const sent = back.calls.filter((c) => c.name === 'lq_log'); expect(sent).toHaveLength(3); for (const c of sent) expect(Object.keys(c.body).sort()).toEqual(['p_device', 'p_item']); expect(sent[0].body.p_device).toBe(a.store.usage.id);
    expect(sent.map((c) => c.text).join()).not.toMatch(new RegExp(`${a.store.nick}|${a.store.name}|${a.store.social.key}`));
    a.store.usage.day = '2026-01-01'; await used('garden'); expect(back.calls.filter((c) => c.name === 'lq_log')).toHaveLength(4); expect(await count('use')).toBe('3');
  });
  it('counts people who never turned friends on, and tries again after a lost connection', async () => { const a = await app({ url: back.url }), { used } = await import('../src/services/usage.js'); back.rule = () => 'lost'; await used('jar'); expect(a.store.usage.items).toEqual([]); back.rule = () => undefined; await used('jar'); expect(await db.admin('select item, people from lacquan.usage_by_day')).toEqual(['jar|1']); expect(await count('person')).toBe('0'); });
  it('every counted name is known to the server', async () => {
    const names = new Set(readdirSync('src', { recursive: true }).filter((f) => /\.(js|vue)$/.test(f)).flatMap((f) => [...readFileSync(`src/${f}`, 'utf8').matchAll(/\bused\('([\w-]+)'\)/g)].map((m) => m[1]))); expect([...names].sort()).toEqual(['breathe', 'friends', 'garden', 'jar', 'let-go', 'mind', 'note', 'self-care', 'share', 'wheel']);
    for (const p_item of names) expect(await db.rpc('lq_log', { p_device: '00000000-0000-4000-8000-000000000000', p_item })).toEqual({ code: 'ok' });
  });

  it('wiping deletes on the server first; without a connection nothing goes', async () => {
    const a = await on(); await a.usage.used('jar'); a.store.jar.push({ t: 'Trà', d: '2026-03-10T09:20:00.000Z' }); back.rule = () => 'lost'; expect(await a.erase()).toBe('net'); expect(a.store.jar).toHaveLength(1);
    back.rule = () => undefined; expect(await a.erase()).toBe('ok'); expect([await count('person'), await count('use')]).toEqual(['0', '0']); expect(a.store).toMatchObject({ ready: false, social: null, usage: { id: '', items: [] }, jar: [] });
  });
  it('counted days alone never stop anyone from wiping this device', async () => { const a = await app({ url: back.url }), s = await import('../src/services/social.js'), { used } = await import('../src/services/usage.js'); await used('jar'); expect(a.onServer()).toBe(true); back.rule = () => 'lost'; expect(await s.erase()).toBe('ok'); expect(a.store.ready).toBe(false); });
  it('wiped in another tab while turning on: the new account goes too', async () => { const a = await app({ url: back.url }), s = await import('../src/services/social.js'); let go; back.rule = (n) => (n === 'lq_join' ? new Promise((ok) => { go = ok; }) : undefined); const p = s.turnOn('may.nho'); await vi.waitFor(() => expect(go).toBeTruthy()); a.wipe(); go(); expect(await p).toEqual({ code: 'off' }); expect(await count('person')).toBe('0'); });
});
