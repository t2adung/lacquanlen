import { randomUUID as uuid } from 'node:crypto';
import { readdirSync, readFileSync, writeSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, nextTick } from 'vue';
import { renderToString } from 'vue/server-renderer';
import viFile from '../src/i18n/vi.js';
import { owed } from '../src/services/economy.js'; import { clean, logEvent } from '../src/services/log.js';
import { lit, missing, startCluster } from './db/harness.js'; import { fakeServer } from './db/fakeServer.js';

const say = viFile.messages, V2 = 'lacquan.v2', KEY = 'lacquan.friends';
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
// The app as one visitor has it. env: the two addresses of the build, or nothing.
async function app({ url = '', key = 'khoa', seeds, name = 'Mây Nhỏ', nick = 'may.nho' } = {}) {
  vi.stubEnv('VITE_SUPABASE_URL', url); vi.stubEnv('VITE_SUPABASE_KEY', url && key);
  const s = await import('../src/store.js'), i = await import('../src/i18n/index.js'); await i.change('vi');
  if (!s.store.ready) { s.start(name, nick); if (seeds !== undefined) s.store.wallet.seeds = seeds; }
  return { ...s, plant: () => s.useSeed(1, 'plant', 'F01'), draw: async (view) => renderToString(createSSRApp((await import(`../src/views/${view}.vue`)).default).use(i.i18n)) };
}

describe('log', () => {
  const words = 'Chuyện riêng 0901234567';
  it('lets no word, number or address of a visitor through', () => {
    const all = Object.fromEntries(['event', 'code', 'status', 'ms', 'count', 'lang', 'message', 'nickname', 'url'].map((k) => [k, words]));
    for (const e of [all, { ...all, status: { a: words }, ms: [words], count: 901234567 }, { event: { toString: () => words } }, new Error(words), Object.assign(new Error(words), { code: words, status: 0.5 }), words, null, undefined, [words], 901234567]) expect(clean(e)).toEqual({});
    expect(clean({ event: 'my_state', code: 'net', status: 503, ms: 12, count: 0, lang: 'vi', extra: words })).toEqual({ event: 'my_state', code: 'net', status: 503, ms: 12, count: 0, lang: 'vi' });
    logEvent({ event: 'signin', message: words }); expect(warned.mock.calls).toEqual([['lacquan', { event: 'signin' }]]);
  });
  it('is the only place that uses the console', () => { expect(readdirSync('src', { recursive: true }).filter((f) => /\.(js|vue)$/.test(f) && /\bconsole\b/.test(readFileSync(`src/${f}`, 'utf8')))).toEqual(['services/log.js']); });
});
it('adds up what the server has not seen', () => { expect(owed([{ kind: 'plant', flower: 'F02' }, { kind: 'spin' }, { kind: 'jar' }, { kind: 'challenge' }, { kind: 'ad' }], () => 3)).toEqual({ seeds: -3 - 1 + 1 + 2 + 5, jar: 1, challenge: 1, ads: 1 }); });
it('has no CAPTCHA answer without a key', async () => { expect(await (await import('../src/services/captcha.js')).captchaToken()).toBe(undefined); });

describe('CAPTCHA', () => {
  it('gives up after a minute even when its script never answers, and then starts afresh', async () => {
    vi.stubEnv('VITE_TURNSTILE_KEY', 'khoa'); const tags = []; vi.stubGlobal('window', {}); vi.stubGlobal('document', { createElement: () => { const t = { remove: () => { t.gone = true; } }; tags.push(t); return t; }, head: { append() {} }, body: { append() {} } });
    vi.useFakeTimers(); try {
      const { captchaToken } = await import('../src/services/captcha.js'); let end = ''; captchaToken().then(() => { end = 'ok'; }, () => { end = 'no'; }); await vi.advanceTimersByTimeAsync(61000); expect(end).toBe('no'); expect(tags[0].gone).toBe(true);
      const p = captchaToken(); expect(tags).toHaveLength(2); window.turnstile = { render: (_, o) => { o.callback('mã'); return 1; }, remove() {} }; tags[1].onload(); expect(await p).toBe('mã');
    } finally { vi.useRealTimers(); }
  });
});

// The button on the "Me" screen, pressed without a browser.
describe('the wipe button', () => {
  async function me(a) { const { default: Me } = await import('../src/views/Me.vue'), { i18n } = await import('../src/i18n/index.js'); let s; await renderToString(createSSRApp({ ...Me, setup(p, c) { s = Me.setup(p, c); return s; } }).use(i18n)); s.ask.value = true; return s; }
  it('works without a connection when friends were never turned on', async () => {
    const a = await app({ url: 'http://x.y' }); navigator.onLine = false; vi.doMock('../src/services/social.js', () => { throw new Error('offline'); }); await (await me(a)).wipe(); expect(a.store.ready).toBe(false);
  });
  it('cannot be called off once the server has been asked', async () => {
    const a = await app({ url: 'http://x.y' }); a.store.social = { old: 0, ops: [], kept: '' }; let end; vi.doMock('../src/services/social.js', () => ({ erase: () => new Promise((r) => { end = r; }) }));
    const s = await me(a), p = s.wipe(); await vi.waitFor(() => expect(end).toBeTruthy()); s.close(); expect(s.ask.value).toBe(true); end('net'); await p; expect(s.ask.value).toBe(false); expect(a.ui.toast).toBe(say.wipeFail); s.ask.value = true; s.close(); expect(s.ask.value).toBe(false);
    s.ask.value = true; const again = s.wipe(); await vi.waitFor(() => expect(s.busy.value).toBe(true)); expect(a.ui.toast).toBe(''); await new Promise((r) => setTimeout(r, 20)); end('ok'); await again;
  });
});
it('the sign-up screen tells the truth with and without friends', async () => {
  for (const [url, there, not] of [['', 'startNote', 'startOn'], ['http://x.y', 'startOn', 'startNote']]) { vi.resetModules(); const a = await app({ url }); a.store.ready = false; const html = await a.draw('Nickname'); expect(html).toContain(say[there]); expect(html).not.toContain(say[not]); }
});

describe('switched off', () => {
  const made = vi.fn();
  beforeEach(() => { made.mockClear(); vi.doMock('@supabase/supabase-js', () => { made(); return { createClient: made }; }); vi.stubGlobal('fetch', made); });
  afterEach(() => { vi.doUnmock('@supabase/supabase-js'); });
  for (const [title, env] of [['no address', {}], ['an address without a key', { url: 'http://x.y', key: '' }]]) it(`stays as it was with ${title}`, async () => {
    const a = await app(env); expect(a.socialOn).toBe(false); a.store.social = { old: 0, ops: [], kept: '' }; // even with data from a build that had friends
    expect(a.linked()).toBe(null); expect(await a.draw('Friends')).toContain(say.friendsTitle);
    a.plant(); a.reward('jar'); expect(a.store.social.ops).toEqual([]);
    a.store.wallet.day = '2020-01-01'; expect(a.newDay()).toBe(5);
    a.go('visit'); location.hash = 'visit'; a.route(); expect(a.ui.view).toBe('home'); expect(made).not.toHaveBeenCalled();
  });
  it('sends nothing with both, until the visitor turns friends on', async () => {
    const a = await app({ url: 'http://x.y' }), soc = await import('../src/services/social.js'); expect(a.socialOn).toBe(true);
    await a.draw('Friends'); a.plant(); a.reward('jar'); a.store.bed.push('F01'); soc.tick(); hear.online.forEach((f) => f());
    for (const f of [soc.flush, soc.saveGarden, soc.refresh]) await f(); expect((await soc.give(uuid())).code).toBe('off'); expect((await soc.invite('ban.toi')).code).toBe('off');
    await new Promise((r) => setTimeout(r, 1200)); expect(a.store.social).toBe(null); expect(made).not.toHaveBeenCalled();
    expect(await soc.erase()).toBe('ok'); expect(a.store.ready).toBe(false); expect(made).not.toHaveBeenCalled();
  });
});

const why = missing();
if (why) {
  if (process.env.CI) it('có PostgreSQL để kiểm thử lớp gọi máy chủ', () => { throw new Error(why); });
  else writeSync(2, `\n*** BỎ QUA test kết bạn trên máy khách (tests/social): ${why}. ***\n`);
}
describe.skipIf(why)('switched on, with the real library and the real SQL', { timeout: 60000 }, () => {
  let pg, db, server;
  beforeAll(async () => { pg = await startCluster(); }, 60000);
  afterAll(async () => { await pg?.stop(); });
  beforeEach(async () => { db = await pg.database(); server = await fakeServer(db); });
  afterEach(async () => { await server.stop(); });
  const count = async (table, where = 'true') => Number(await db.value(`select count(*) from app.${table} where ${where}`));
  const seedsOf = async (id) => Number(await db.value(`select seeds from app.wallets where user_id = '${id}'`));
  async function on(o = {}) { const a = await app({ url: server.url, ...o }), soc = await import('../src/services/social.js'); expect(await soc.turnOn(a.store.nick)).toEqual({ code: 'ok' }); await soc.refresh(); return { ...a, soc, id: await db.value(`select id from app.profiles where nickname = ${lit(a.store.nick)}`) }; }
  // Somebody else, straight in the database.
  async function other(nick, name = `Bạn ${nick}`.slice(0, 20)) { const id = uuid(); await db.admin(`insert into auth.users (id) values ('${id}')`); expect((await db.rpc(id, 'create_profile', name, nick, 10)).code).toBe('ok'); return id; }
  const older = () => db.admin(`update app.profiles set created_at = now() - interval '9 days'`);
  const befriend = async (a, nick) => { const id = await other(nick); await db.rpc(id, 'ask_friend', a.store.nick); expect((await a.soc.answer(id, true)).code).toBe('ok'); await older(); return id; };

  it('turning on moves 10 seeds at most, and nobody loses any', async () => {
    const a = await on({ seeds: 99999 }); expect(server.names().slice(0, 2)).toEqual(['signup', 'create_profile']); expect(server.calls[1].body).toEqual({ p_name: 'Mây Nhỏ', p_nickname: 'may.nho', p_seeds: 10 });
    expect([a.store.wallet.seeds, a.store.social.old, await seedsOf(a.id)]).toEqual([99999, 99989, 10]);
    a.plant(); expect(a.store.social).toMatchObject({ old: 99988, ops: [] }); // the old ones go first, and are nobody else's business
    await nextTick(); expect(saved().social.old).toBe(99988); expect([...disk.keys()].sort()).toEqual([KEY, V2].sort());
  });
  it('two seeds stay two, and turning on again changes nothing', async () => {
    const a = await on({ seeds: 2 }); expect([a.store.wallet.seeds, a.store.social.old, await seedsOf(a.id)]).toEqual([2, 0, 2]);
    expect(await a.soc.turnOn('ten.khac')).toEqual({ code: 'ok' }); expect(await count('profiles')).toBe(1);
  });
  it('a lost answer while turning on makes no second account', async () => {
    const a = await app({ url: server.url, seeds: 30 }), soc = await import('../src/services/social.js');
    server.rule = (n) => (n === 'create_profile' ? 'mute' : undefined); expect((await soc.turnOn('may.nho')).code).toBe('net'); expect(a.store.social).toBe(null); expect(a.store.wallet.seeds).toBe(30);
    server.rule = () => undefined; expect((await soc.turnOn('may.nho')).code).toBe('ok'); expect([await count('profiles'), a.store.wallet.seeds, a.store.social.old]).toEqual([1, 30, 20]); expect(server.names().filter((n) => n === 'signup')).toHaveLength(1);
  });
  it('a taken nickname comes with free ones, and a refused sign-in is told', async () => {
    await other('may.nho'); const a = await app({ url: server.url }), soc = await import('../src/services/social.js');
    server.rule = (n) => (n === 'signup' ? 422 : undefined); expect(await soc.turnOn('may.nho')).toEqual({ code: 'refused' }); server.rule = () => undefined;
    const r = await soc.turnOn('may.nho'); expect(r.code).toBe('taken'); expect(r.suggest).toHaveLength(3); expect(a.store.social).toBe(null); expect((await soc.turnOn(r.suggest[0])).code).toBe('ok'); expect(a.store.nick).toBe(r.suggest[0]);
  });
  it('gives up the account it made when friends were never turned on', async () => {
    await other('may.nho'); const a = await app({ url: server.url }), soc = await import('../src/services/social.js'); await soc.turnOn('may.nho'); expect(disk.has(KEY)).toBe(true);
    expect(await soc.erase()).toBe('ok'); expect(disk.has(KEY)).toBe(false); expect(a.store.ready).toBe(false); expect(await db.value('select count(*) from auth.users')).toBe('1');
  });

  it('queues every seed action, sends it once, and ends with the number of the server', async () => {
    const a = await on(); expect(a.plant()).toBe(true); expect(a.useSeed(1, 'spin')).toBe(true); for (const k of ['jar', 'challenge', 'ad']) a.reward(k);
    expect(a.store.wallet).toMatchObject({ seeds: 16, jar: 1, challenge: 1, ads: 1 }); expect(a.store.social.ops.map((o) => [o.kind, o.flower])).toEqual([['plant', 'F01'], ['spin', undefined], ['jar', undefined], ['challenge', undefined], ['ad', undefined]]);
    server.rule = (n) => (n === 'sync_seeds' ? 'mute' : undefined); await a.soc.flush(); expect(await seedsOf(a.id)).toBe(16); expect(a.store.social.ops).toHaveLength(5); expect(a.store.wallet.seeds).toBe(16);
    server.rule = () => undefined; await a.soc.flush(); expect(a.store.social.ops).toEqual([]); expect([a.store.wallet.seeds, await seedsOf(a.id)]).toEqual([16, 16]); expect(await count('seed_ops')).toBe(5);
  });
  it('keeps what happened while an answer was on its way', async () => {
    const a = await on(); let go; a.plant(); server.rule = (n) => (n === 'sync_seeds' ? new Promise((r) => { go = r; }) : undefined);
    const sending = a.soc.flush(); await vi.waitFor(() => expect(go).toBeTruthy()); a.plant(); a.reward('challenge'); server.rule = () => undefined; go(); await sending;
    expect([a.store.wallet.seeds, await seedsOf(a.id), a.store.social.ops.length]).toEqual([10, 10, 0]);
  });
  it('sends on its own a second later, and the garden after five', async () => {
    const a = await on(); await a.soc.saveGarden(); server.calls.length = 0; a.plant(); a.store.bed.push('F01');
    await new Promise((r) => setTimeout(r, 1400)); expect(server.names()).toEqual(['sync_seeds']); await vi.waitFor(() => expect(server.names()).toContain('save_garden'), 6000);
    await a.soc.flush(); await a.soc.saveGarden(); expect(server.names()).toEqual(['sync_seeds', 'save_garden']); expect(await db.value(`select bed from app.gardens where user_id = '${a.id}'`)).toBe('{F01}');
  });
  it('an edited copy on this device goes back to the number of the server', async () => {
    await on(); await nextTick(); const s = saved(); s.wallet.seeds = 5000; s.social.ops = [{ id: 'chữ riêng', kind: 'plant', flower: 'F01' }, { id: uuid(), kind: 'plant', flower: 'chữ riêng' }, { id: uuid(), kind: 'ad', note: 'chữ riêng' }]; s.bed = ['chữ riêng', 'F03']; disk.set(V2, JSON.stringify(s));
    vi.resetModules(); const a = await app({ url: server.url }), soc = await import('../src/services/social.js'); server.calls.length = 0; expect(a.store.social.ops).toHaveLength(1);
    await soc.flush(); await soc.refresh(); await soc.saveGarden(); expect(a.store.wallet.seeds).toBe(15); expect(server.calls.map((c) => c.text).join()).not.toMatch(/riêng/); expect(server.calls.at(-1).body.p_bed).toEqual(['F01', 'F03']);
  });
  it('stops at ten flowers an hour and keeps the rest', async () => {
    const a = await on({ seeds: 10 }); await db.admin(`update app.wallets set seeds = 50`); await a.soc.refresh(); for (let i = 0; i < 12; i++) a.plant(); a.reward('jar');
    await a.soc.flush(); expect(a.store.social.ops).toHaveLength(3); expect([a.store.wallet.seeds, await seedsOf(a.id)]).toEqual([39, 40]);
    server.calls.length = 0; await a.soc.flush(); expect(server.calls).toEqual([]); // told to wait, so it waits
  });
  it('keeps the queue when the server says slow, and stops at 100 without a connection', async () => {
    const a = await on(); await db.admin(`insert into app.hits (user_id, kind) select '${a.id}', 'sync' from generate_series(1, 60)`); a.plant(); await a.soc.flush(); expect(a.store.social.ops).toHaveLength(1); expect(a.store.wallet.seeds).toBe(9);
    while (a.store.social.ops.length < 100) a.store.social.ops.push({ id: uuid(), kind: 'spin' });
    expect(a.plant()).toBe(false); expect(a.ui.toast).toBe(say.needNet); expect(a.reward('jar')).toBe(0); expect(await a.watchAd()).toBe(0); expect(a.store.wallet.seeds).toBe(9); a.store.social.old = 1; expect(a.plant()).toBe(true);
  });
  it('gets the daily seeds from the server, once', async () => {
    const a = await on(); await db.admin(`update app.wallets set day = day - 1`); a.store.wallet.day = '2020-01-01'; expect(a.newDay()).toBe(0); expect(a.store.wallet.seeds).toBe(10);
    a.soc.tick(); await a.soc.refresh(); await a.soc.refresh(); expect(a.store.wallet.seeds).toBe(15); expect(a.ui.toast).toBe(say.newDay);
  });

  it('a gift whose answer was lost is sent again with the same number and costs one seed', async () => {
    const a = await on(), b = await befriend(a, 'nang.som'); server.rule = (n) => (n === 'give_seed' ? 'mute' : undefined); expect((await a.soc.give(b)).code).toBe('net'); expect(a.store.wallet.seeds).toBe(10);
    server.rule = () => undefined; expect((await a.soc.give(b)).code).toBe('ok'); const ops = server.calls.filter((c) => c.name === 'give_seed').map((c) => c.body.p_op); expect(ops).toHaveLength(2); expect(ops[0]).toBe(ops[1]);
    expect([a.store.wallet.seeds, await seedsOf(a.id), await seedsOf(b), await count('seed_gifts')]).toEqual([9, 9, 11, 1]); expect((await a.soc.give(b)).code).toBe('already');
  });
  it('sends the queue before a gift, and never gives old seeds', async () => {
    const a = await on({ seeds: 1 }), b = await befriend(a, 'nang.som'); a.plant(); a.store.social.old = 5; a.store.wallet.seeds += 5; server.calls.length = 0;
    expect((await a.soc.give(b)).code).toBe('old'); expect(server.names()).toEqual(['sync_seeds', 'give_seed']); expect(a.store.wallet.seeds).toBe(5); expect(await count('seed_gifts')).toBe(0);
  });
  it('invites, visits, blocks and closes the garden', async () => {
    const a = await on(), b = await befriend(a, 'nang.som'), c = await other('la.xanh'); await db.rpc(b, 'save_garden', { sql: `array['F02','F05']` });
    expect(a.soc.circle.people).toMatchObject([{ id: b, state: 'friends', garden_open: true, given_today: false }]); expect(await a.soc.visit(b)).toEqual({ code: 'ok', name: 'Bạn nang.som', bed: ['F02', 'F05'] });
    expect([(await a.soc.invite('@La.Xanh')).code, (await a.soc.invite('khong.co.ai')).code, (await a.soc.invite('may.nho')).code]).toEqual(['ok', 'ok', 'self']); expect((await db.rpc(c, 'my_state')).people).toMatchObject([{ id: a.id, state: 'asked' }]);
    await a.soc.setOpen(false); expect(a.soc.circle.open).toBe(false); expect((await db.rpc(b, 'visit_garden', a.id)).code).toBe('closed');
    expect((await a.soc.block(b, true)).code).toBe('ok'); expect(a.soc.circle.people).toEqual([]); expect(await count('reports')).toBe(1); await nextTick(); expect(disk.get(V2)).not.toMatch(/nang\.som/);
  });
  it('renames only when the server agrees', async () => {
    const a = await on(); await other('la.xanh'); expect((await a.soc.rename('Tên Mới', 'la.xanh')).code).toBe('taken'); expect([a.store.name, a.store.nick]).toEqual(['Mây Nhỏ', 'may.nho']);
    expect((await a.soc.rename('Tên Mới', 'ten.moi')).code).toBe('ok'); expect([a.store.name, a.store.nick, await db.value(`select name || nickname from app.profiles where id = '${a.id}'`)]).toEqual(['Tên Mới', 'ten.moi', 'Tên Mớiten.moi']);
    expect(await a.soc.rename('Tên Mới', 'ten.nua')).toMatchObject({ code: 'wait', days: 30 }); expect((await a.soc.rename('A\ud800\u0000b', 'ten.moi')).code).toBe('ok'); expect(a.store.name).toBe('Ab');
  });

  it('deletes on the server first; without a connection nothing goes', async () => {
    const a = await on(); await nextTick(); const before = disk.get(V2); for (const rule of ['lost', 500]) { server.rule = () => rule; expect(await a.soc.erase()).toBe('net'); await nextTick(); expect(disk.get(V2)).toBe(before); expect(disk.has(KEY)).toBe(true); }
    server.rule = () => 'mute'; expect(await a.soc.erase()).toBe('net'); expect(await count('profiles')).toBe(0); // deleted, but this device was not told
    server.rule = () => undefined; expect(await a.soc.erase()).toBe('ok'); expect([a.store.ready, a.store.social, disk.has(KEY)]).toEqual([false, null, false]); expect(await db.value('select count(*) from auth.users')).toBe('0');
  });
  it('keeps everything here when the account is gone, and can start over', async () => {
    const a = await on({ seeds: 30 }); a.plant(); await db.admin('delete from auth.users'); await a.soc.refresh(); expect([a.store.social, a.store.wallet.seeds, a.ui.toast, disk.has(KEY)]).toEqual([null, 29, say.lostLink, false]);
    expect((await a.soc.turnOn('may.nho')).code).toBe('ok'); expect(a.store.wallet.seeds).toBe(29);
  });
  // What a proxy, a wrong key or a paused project may answer. Only a code that says the sign-in is over ends it.
  for (const [status, out] of [[429, {}], [401, { message: 'Invalid API key' }], [403, '<html>no</html>'], [540, { message: 'paused' }], [400, { error_code: 'bad_json', msg: 'x' }]]) it(`a renewal answered with ${status} does not cost the account`, async () => {
    const a = await on(); disk.set(KEY, JSON.stringify({ ...JSON.parse(disk.get(KEY)), expires_at: 1 })); server.rule = (n) => (n === 'token' ? { status, out } : undefined);
    vi.useFakeTimers({ toFake: ['setTimeout'] }); let done; a.soc.refresh().then((r) => { done = r; }); while (!done) { await vi.advanceTimersByTimeAsync(5000); await new Promise((r) => setImmediate(r)); } vi.useRealTimers();
    expect([done.code, disk.has(KEY), !!a.store.social]).toEqual(['net', true, true]);
  });
  it('a renewal refused because the account is gone ends the sign-in', async () => {
    const a = await on(); disk.set(KEY, JSON.stringify({ ...JSON.parse(disk.get(KEY)), expires_at: 1 })); await db.admin('delete from auth.users'); await a.soc.refresh(); await a.soc.refresh(); expect([disk.has(KEY), a.store.social, a.ui.toast]).toEqual([false, null, say.lostLink]);
  });

  it('a gift lost yesterday does not count as given today', async () => {
    const a = await on(), b = await befriend(a, 'nang.som'); server.rule = (n) => (n === 'give_seed' ? 'mute' : undefined); await a.soc.give(b); server.rule = () => undefined;
    await db.admin('update app.seed_gifts set day = day - 1; update app.wallets set gift_day = gift_day - 1, day = day - 1'); a.store.wallet.day = '2020-01-01'; await a.soc.refresh(); expect((await a.soc.give(b)).code).toBe('ok'); expect(await count('seed_gifts')).toBe(2);
  });
  it('a gift seen as given in the list forgets its number', async () => {
    const a = await on(), b = await befriend(a, 'nang.som'); server.rule = (n) => (n === 'give_seed' ? 'mute' : undefined); await a.soc.give(b); server.rule = () => undefined;
    await a.soc.refresh(); await db.admin('update app.seed_gifts set day = day - 1'); expect((await a.soc.give(b)).code).toBe('ok'); expect(await count('seed_gifts')).toBe(2);
  });
  it('gives nothing while seed actions are still waiting', async () => {
    const a = await on(), b = await befriend(a, 'nang.som'); a.plant(); await db.admin(`insert into app.hits (user_id, kind) select '${a.id}', 'sync' from generate_series(1, 60)`); server.calls.length = 0;
    expect((await a.soc.give(b)).code).toBe('later'); expect((await a.soc.give(b)).code).toBe('later'); expect(server.names()).not.toContain('give_seed'); a.store.social.ops = []; a.plant(); server.rule = () => 'lost'; expect(['net', 'later']).toContain((await a.soc.give(b)).code);
  });
  it('never shows a seed taken twice after a lost answer', async () => {
    const a = await on(), seen = []; server.rule = (n) => (n === 'sync_seeds' ? 'mute' : undefined); a.plant(); a.reward('challenge'); await a.soc.flush(); expect(await seedsOf(a.id)).toBe(11);
    await a.soc.refresh(); seen.push(a.store.wallet.seeds); expect(a.store.wallet.challenge).toBe(1); server.rule = () => undefined; await a.soc.refresh(); seen.push(a.store.wallet.seeds, a.store.social.ops.length); expect(seen).toEqual([11, 11, 0]);
  });
  for (const seeds of [8, 30]) it(`counts what is spent and earned while turning on, from ${seeds} seeds`, async () => {
    const a = await app({ url: server.url, seeds }), soc = await import('../src/services/social.js'); let go; const hold = () => { server.rule = (n) => (n === 'create_profile' ? new Promise((r) => { go = r; }) : undefined); };
    hold(); const p = soc.turnOn('may.nho'); await vi.waitFor(() => expect(go).toBeTruthy(), 5000); a.plant(); a.plant(); a.reward('jar'); server.rule = () => undefined; go('mute'); expect((await p).code).toBe('net'); a.plant();
    expect((await soc.turnOn('may.nho')).code).toBe('ok'); expect(a.store.wallet.seeds).toBe(seeds - 2); await soc.flush(); await soc.refresh(); expect(a.store.wallet.seeds).toBe(seeds - 2); expect(await db.value('select seeds from app.wallets')).toBe(String(seeds - 2 - a.store.social.old)); expect(a.store.social.old).toBe(seeds === 30 ? 17 : 0);
  });
  it('makes no account when the browser keeps nothing', async () => {
    const a = await app({ url: server.url }), soc = await import('../src/services/social.js'); localStorage.setItem = () => { throw new Error('off'); }; expect((await soc.turnOn('may.nho')).code).toBe('store'); expect((await soc.turnOn('may.nho')).code).toBe('store'); expect(server.calls).toEqual([]); expect(a.store.social).toBe(null);
  });
  it('wiped in another tab while turning on: the new account goes too', async () => {
    const a = await app({ url: server.url }), soc = await import('../src/services/social.js'); let go; server.rule = (n) => (n === 'create_profile' ? new Promise((r) => { go = r; }) : undefined);
    const p = soc.turnOn('may.nho'); await vi.waitFor(() => expect(go).toBeTruthy(), 5000); expect(a.hasAccount()).toBe(true); a.wipe(); go(); expect((await p).code).toBe('off'); expect(await db.value('select count(*) from auth.users')).toBe('0'); expect(a.hasAccount()).toBe(false);
  });
  it('renews an old sign-in, and a busy or broken server does not cost the account', async () => {
    server.life.seconds = 1; const a = await on(); const kept = () => disk.has(KEY) && !!a.store.social; expect(server.names()).toContain('token'); await new Promise((r) => setTimeout(r, 1100));
    server.rule = (n) => (n === 'token' ? 429 : undefined); vi.useFakeTimers({ toFake: ['setTimeout'] }); let done; const p = a.soc.refresh().then((r) => { done = r; }); while (!done) { await vi.advanceTimersByTimeAsync(5000); await new Promise((r) => setImmediate(r)); } await p; vi.useRealTimers();
    expect([done.code, kept(), a.soc.circle.net]).toEqual(['net', true, false]);
  });
  it('without a connection the list stays and the game goes on', async () => {
    const a = await on(); await befriend(a, 'nang.som'); navigator.onLine = false; expect((await a.soc.refresh()).code).toBe('net'); expect([a.soc.circle.people.length, a.soc.circle.net]).toEqual([1, false]); expect(a.plant()).toBe(true);
    navigator.onLine = true; hear.online.forEach((f) => f()); await a.soc.flush(); await a.soc.refresh(); expect([a.soc.circle.net, await seedsOf(a.id)]).toEqual([true, 9]);
  });
  it('another tab that turns friends on or wipes is followed at once', async () => {
    const a = await on(); await befriend(a, 'nang.som'); await nextTick(); disk.set(V2, JSON.stringify({ ...saved(), ready: false, social: null })); hear.storage.forEach((f) => f({ key: V2 })); expect([a.linked(), a.soc.circle.people]).toEqual([null, []]); server.calls.length = 0; await a.soc.refresh(); expect(server.calls).toEqual([]);
  });

  it('accepting again after a lost answer finds the friend', async () => {
    const a = await on(), id = await other('nang.som'); await db.rpc(id, 'ask_friend', 'may.nho'); await a.soc.refresh(); server.rule = (n) => (n === 'answer_friend' ? 'mute' : undefined); expect((await a.soc.answer(id, true)).code).toBe('net');
    server.rule = () => undefined; expect((await a.soc.answer(id, true)).code).toBe('ok'); expect(a.soc.circle.people).toMatchObject([{ id, state: 'friends' }]);
    expect((await a.soc.answer(uuid(), true)).code).toBe('none');
  });
  it('an old answer never undoes what another tab did meanwhile', async () => {
    const a = await on(); let go; server.rule = (n) => (n === 'my_state' ? { then: (f) => { go = f; } } : undefined); const p = a.soc.refresh(); await vi.waitFor(() => expect(go).toBeTruthy(), 5000);
    const old = await db.rpc(a.id, 'my_state'); a.store.wallet.seeds -= 1; go({ status: 200, out: old }); await p; expect(a.store.wallet.seeds).toBe(9);
  });
  it('renews the sign-in in one tab at a time, and does not keep the visitor waiting', async () => {
    const a = await on(), names = []; navigator.locks = { request: (n, f) => { names.push(n); return f(); } }; await a.soc.refresh(); expect(names).toContain(KEY);
    navigator.locks = { request: () => new Promise(() => {}) }; const began = Date.now(); expect((await a.soc.refresh()).code).toBe('net'); expect(Date.now() - began).toBeLessThan(9500); expect(disk.has(KEY)).toBe(true);
  });

  it('never sends or queues a word that was typed', async () => {
    const mark = 'XƯƠNGRỒNG'; await app({ url: server.url }); expect((await (await import('../src/services/social.js')).turnOn(`ban.toi ${mark}`)).code).toBe('bad_nick'); expect(server.calls).toEqual([]);
    const a = await on(); // let a worry go, the way the screen does it
    const { default: LetGo } = await import('../src/views/LetGo.vue'), { i18n } = await import('../src/i18n/index.js'); let sky;
    await renderToString(createSSRApp({ ...LetGo, setup(p, c) { sky = LetGo.setup(p, c); sky.text.value = `lo ${mark}`; sky.blow(); return sky; } }).use(i18n)); const { answer, check } = await import('../src/services/human.js'); answer(check.want); await nextTick(); expect(sky.list.value[0].x).toBe(`lo ${mark}`); await nextTick(); expect([...disk.values()].join()).not.toContain(mark);
    await a.draw('Garden'); const { plantFlower } = await import('../src/services/flowers.js'), { config } = await import('../src/services/config.js');
    a.ui.draft.garden = `việc ${mark}`; a.plant(); plantFlower(a.store, 'F01', config.value.flowers, '2026-12-30'); a.store.jar.push({ t: `vui ${mark}`, d: '2026-12-30T00:00:00.000Z' }); a.reward('jar'); a.store.past.push({ d: mark, bed: [] });
    await a.soc.flush(); await a.soc.saveGarden(); await a.soc.refresh(); for (const f of [a.soc.invite, a.soc.turnOn, (x) => a.soc.rename('Mây', x)]) await f(`ban.toi ${mark}`); await nextTick();
    expect(server.calls.length).toBeGreaterThan(5); expect(JSON.stringify(a.store.social)).not.toContain(mark); expect(JSON.stringify(warned.mock.calls)).not.toContain(mark);
    for (const c of server.calls) expect(c.text).not.toContain(mark);
  });
  it('draws the list, the invitation and the privacy page', async () => {
    const a = await on(), b = await befriend(a, 'nang.som'), c = await other('soc.nau', '<b>Sóc'.replace(/[<>]/g, '')); await db.rpc(c, 'ask_friend', 'may.nho'); await a.soc.refresh();
    const html = await a.draw('Circle'); for (const k of ['seenAs', 'letVisit', 'invite', 'accept', 'decline', 'giveOne', 'visitGo', 'bothAgree']) expect(html, k).toContain(say[k]); expect(html.indexOf('soc.nau')).toBeLessThan(html.indexOf('nang.som')); expect(b).toBeTruthy();
    expect(await a.draw('Privacy')).toContain('Supabase');
  });
});
