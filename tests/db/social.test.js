// The SQL of docs/specs/3.md on a real PostgreSQL (harness.js).
import { randomBytes, randomUUID as uuid } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { checkName, checkNickname } from '../../src/services/nickname.js';
import { missing, startCluster } from './harness.js';

const why = missing(); if (why && process.env.CI) throw new Error(`Không chạy được test cơ sở dữ liệu: ${why}`);
if (why) console.warn(`BỎ QUA test cơ sở dữ liệu: ${why}`);
const code = () => randomBytes(32).toString('hex'), TABLE = 'lacquan.data';

describe.skipIf(why)('the shared database', () => {
  let pg, db; beforeAll(async () => { pg = await startCluster(); }, 60000); afterAll(() => pg?.stop());
  beforeEach(async () => { db = await pg.database(); });
  const join = async (nickname, name = 'Mây Nhỏ') => { const key = code(), r = await db.rpc('lq_join', { p_key: key, p_name: name, p_nickname: nickname }); expect(r.code).toBe('ok'); return { key, nickname, id: await db.value(`select id from ${TABLE} where kind = 'person' and nickname = '${nickname}'`) }; };
  const ask = (x, y) => db.rpc('lq_ask', { p_key: x.key, p_nickname: y.nickname }), say = (x, y, yes = true) => db.rpc('lq_answer', { p_key: x.key, p_id: y.id, p_yes: yes }), visit = (x, y) => db.rpc('lq_visit', { p_key: x.key, p_id: y.id }), block = (x, y) => db.rpc('lq_block', { p_key: x.key, p_id: y.id });
  const people = async (x) => (await db.rpc('lq_state', { p_key: x.key })).people.map((p) => [p.nickname, p.state]);
  const friends = async () => { const a = await join('ban.an'), b = await join('ban.binh'); await ask(a, b); await say(b, a); return [a, b]; };
  const links = () => db.value(`select count(*) from ${TABLE} where kind = 'link'`);

  it('has exactly one table, closed to everyone', async () => {
    expect(await db.admin("select tablename from pg_tables where schemaname = 'lacquan'")).toEqual(['data']);
    expect(await db.value("select relrowsecurity from pg_class where oid = 'lacquan.data'::regclass")).toBe('t');
    for (const role of ['anon', 'authenticated']) for (const sql of [`select * from ${TABLE}`, `insert into ${TABLE} (kind) values ('use')`, `delete from ${TABLE}`, 'select * from lacquan.usage_by_day', 'select lacquan.purge()', "select lacquan.who('x')"]) await expect(db.as(sql, role), `${role}: ${sql}`).rejects.toThrow('42501');
    await friends(); // even with every grant, row level security shows nothing
    expect((await db.admin(`begin; grant usage on schema lacquan to anon; grant all on ${TABLE} to anon; set local role anon; select count(*) from ${TABLE}; rollback;`)).at(-1)).toBe('0');
  });
  it('lets anon call exactly these functions, and nobody else any', async () => {
    const all = "select p.proname from pg_proc p where p.pronamespace in ('public'::regnamespace, 'lacquan'::regnamespace) and has_function_privilege('ROLE', p.oid, 'execute') order by 1";
    expect(await db.admin(all.replace('ROLE', 'anon'))).toEqual(['lq_answer', 'lq_ask', 'lq_block', 'lq_delete', 'lq_garden', 'lq_join', 'lq_log', 'lq_rename', 'lq_state', 'lq_visit']);
    expect(await db.admin(all.replace('ROLE', 'authenticated'))).toEqual([]);
    expect(await db.admin("select proname from pg_proc where (proname like 'lq\\_%' or pronamespace = 'lacquan'::regnamespace) and not coalesce(proconfig, '{}') @> array['search_path=\"\"']")).toEqual([]);
  });
  it('leaves the default grants of the other app alone, and can run twice', async () => {
    await db.admin('set role postgres; create function public.of_bibeli() returns int language sql as $$ select 1 $$'); expect(await db.as('select public.of_bibeli()', 'authenticated')).toEqual(['1']);
    const { readFileSync } = await import('node:fs'); await friends(); await db.admin(`set role postgres; ${readFileSync('supabase/migrations/0090_lacquan.sql', 'utf8')}`); expect(await links()).toBe('1');
  });
  it('keeps only a hash of the secret code, and a wrong code opens nothing', async () => {
    const [a, b] = await friends(); expect((await db.admin(`select row_to_json(d) from ${TABLE} d`)).join()).not.toContain(a.key);
    for (const key of [code(), '', null, a.id, a.key.toUpperCase(), `${a.key} `]) for (const [fn, more] of [['lq_state', {}], ['lq_rename', { p_name: 'Kẻ Lạ', p_nickname: 'ke.la' }], ['lq_garden', { p_open: false }], ['lq_ask', { p_nickname: 'ban.binh' }], ['lq_answer', { p_id: b.id, p_yes: true }], ['lq_block', { p_id: b.id }], ['lq_visit', { p_id: b.id }]]) expect(await db.rpc(fn, { p_key: key, ...more }), `${fn} ${key}`).toEqual({ code: 'no_profile' });
    await db.rpc('lq_delete', { p_key: code() }); await db.rpc('lq_delete', {}); expect(await people(a)).toEqual([['ban.binh', 'friends']]);
  });

  it('joining twice with one code makes one person', async () => {
    const args = { p_key: code(), p_name: ' Mây  Nhỏ ', p_nickname: '@May.Nho' }, r = await db.together([['lq_join', args], ['lq_join', args], ['lq_join', args]]);
    for (const x of r) expect(x).toEqual({ code: 'ok', profile: { name: 'Mây Nhỏ', nickname: 'may.nho', garden_open: true } }); expect(await db.value(`select count(*) from ${TABLE}`)).toBe('1');
  });
  it('gives a nickname to one of two people, and offers free ones to the other', async () => {
    const r = await db.together([1, 2].map(() => ['lq_join', { p_key: code(), p_name: 'Mây', p_nickname: 'maynho' }])); expect(r.map((x) => x.code).sort()).toEqual(['ok', 'taken']);
    const { suggest } = r.find((x) => x.code === 'taken'); expect(suggest).toHaveLength(3); for (const s of suggest) { expect(checkNickname(s)).toBe(''); await join(s); }
  });
  it('checks names by the same rules as the app', async () => {
    const nicks = ['admin', 'adm1n', 'the.admin', 'Support', 'abc', '1abc', 'mây', 'a123456', 'ditme', 'anh.vcl', 'x.com', 'lacquanlen1', 'badminton', 'hotrongnghia', 'supporter', 'ecosystem'], names = ['Mây', 'M', 'Hỗ trợ', 'Admin1', 'a@b', 'www.x', '0901234567', 'x'.repeat(21), 'Lạc quan lên', 'Đỗ An', '🌻🌻', 'a\u200bb'];
    for (const n of nicks) expect(await db.value(`select n is not null and not lacquan.nick_banned(n) from lacquan.clean_nick('${n}') n`), n).toBe(checkNickname(n) ? 'f' : 't');
    for (const n of names.filter((x) => !x.includes('\u200b'))) expect(await db.value(`select lacquan.clean_name('${n}') is not null`), n).toBe(checkName(n) ? 'f' : 't');
    expect(await db.value("select lacquan.clean_name(E'a\\u200bb') is null")).toBe('t');
  });
  it('changes both names or neither, and holds the old nickname', async () => {
    const a = await join('ban.an'), b = await join('ban.binh'), rename = (x, n, name = 'Tên Mới') => db.rpc('lq_rename', { p_key: x.key, p_name: name, p_nickname: n });
    expect((await rename(a, 'ban.binh')).code).toBe('taken'); expect((await rename(a, 'admin')).code).toBe('taken'); expect((await db.rpc('lq_state', { p_key: a.key })).profile.name).toBe('Mây Nhỏ');
    expect((await rename(a, 'an.moi')).profile).toEqual({ name: 'Tên Mới', nickname: 'an.moi', garden_open: true }); expect((await rename(b, 'ban.an')).code).toBe('taken');
    expect(await rename(a, 'an.nua')).toEqual({ code: 'wait', days: 30 }); expect((await rename(a, 'an.moi', 'Chỉ Tên')).profile.name).toBe('Chỉ Tên');
    await db.admin(`update ${TABLE} set nick_changed_at = now() - interval '31 days' where nick_changed_at is not null`); expect((await rename(a, 'ban.an')).code).toBe('ok'); // the owner may take it back
    await db.admin(`update ${TABLE} set at = now() - interval '91 days' where kind = 'hold'`); expect((await rename(b, 'an.moi')).code).toBe('ok');
  });

  it('two people become friends only when both agree', async () => {
    const a = await join('ban.an'), b = await join('ban.binh'), c = await join('ban.chi');
    expect(await ask(a, b)).toEqual({ code: 'ok' }); expect(await people(a)).toEqual([]); expect(await people(b)).toEqual([['ban.an', 'asked']]); expect(await visit(a, b)).toEqual({ code: 'none' });
    expect(await say(a, b)).toEqual({ code: 'none' }); expect(await say(c, a)).toEqual({ code: 'none' }); expect(await say(b, a)).toEqual({ code: 'ok' });
    expect(await people(a)).toEqual([['ban.binh', 'friends']]); expect(await people(b)).toEqual([['ban.an', 'friends']]); expect(await people(c)).toEqual([]);
    expect(await ask(a, a)).toEqual({ code: 'self' }); expect(await ask(a, { nickname: 'khong.co' })).toEqual({ code: 'ok' }); expect(await ask(a, { nickname: 'x' })).toEqual({ code: 'bad_nick' });
  });
  it('asking each other at the same moment makes friends, once', async () => {
    for (let i = 0; i < 5; i += 1) { const a = await join(`ban.an${i}`), b = await join(`ban.binh${i}`); await db.together([['lq_ask', { p_key: a.key, p_nickname: b.nickname }], ['lq_ask', { p_key: b.key, p_nickname: a.nickname }]]); expect(await people(a)).toEqual([[b.nickname, 'friends']]); }
    expect(await links()).toBe('5');
  });
  it('a declined invitation stays quiet for 30 days, but the other side may ask', async () => {
    const a = await join('ban.an'), b = await join('ban.binh'); await ask(a, b); await say(b, a, false); await ask(a, b); expect(await people(b)).toEqual([]);
    await db.admin(`update ${TABLE} set at = now() - interval '31 days' where kind = 'link'`); await ask(a, b); expect(await people(b)).toEqual([['ban.an', 'asked']]);
    await say(b, a, false); await ask(b, a); expect(await people(a)).toEqual([['ban.binh', 'asked']]);
  });
  it('blocking ends it for both, and new invitations go nowhere', async () => {
    const [a, b] = await friends(), c = await join('ban.chi'); expect(await block(c, a)).toEqual({ code: 'none' }); expect(await block(b, a)).toEqual({ code: 'ok' });
    expect(await ask(a, b)).toEqual({ code: 'ok' }); expect(await ask(b, a)).toEqual({ code: 'ok' }); for (const x of [a, b]) expect(await people(x)).toEqual([]); expect(await visit(a, b)).toEqual({ code: 'none' }); expect(await block(a, b)).toEqual({ code: 'none' });
    await ask(a, c); expect(await block(a, c)).toEqual({ code: 'none' }); expect(await block(c, a)).toEqual({ code: 'ok' }); expect(await people(c)).toEqual([]);
  });
  it('stops at 100 friends, 50 waiting invitations and 20 tries a day', async () => {
    const a = await join('ban.an'), b = await join('ban.binh'), crowd = (n, state, to) => db.admin(`with p as (insert into ${TABLE} (kind, key_hash, name, nickname, garden_open, bed) select 'person', sha256((i || '${state}')::bytea), 'Bạn', '${state}' || i, true, '{}' from generate_series(1, ${n}) i returning id) insert into ${TABLE} (kind, a, b, state) select 'link', id, '${to.id}', '${state}' from p`);
    await ask(b, a); await crowd(100, 'friends', a); expect(await say(a, b)).toEqual({ code: 'full' }); await crowd(50, 'asked', b); expect(await ask(a, b)).toEqual({ code: 'ok' }); expect((await people(b)).length).toBe(50);
    const c = await join('ban.chi'), r = await db.repeat(21, 'lq_ask', { p_key: c.key, p_nickname: 'khong.co' }); expect(r.map((x) => x.code)).toEqual([...Array(20).fill('ok'), 'slow']);
    const d = await join('ban.dao'); expect(await ask(d, b)).toEqual({ code: 'ok' }); expect((await people(b)).some(([n]) => n === 'ban.dao')).toBe(false);
  });
  it('shows a garden to friends only, while it is open, and only kinds of flowers', async () => {
    const [a, b] = await friends(), c = await join('ban.chi'), garden = (x, more) => db.rpc('lq_garden', { p_key: x.key, ...more });
    expect((await garden(b, { p_bed: ['F01', 'F10'] })).code).toBe('ok'); expect(await visit(a, b)).toEqual({ code: 'ok', name: 'Mây Nhỏ', bed: ['F01', 'F10'] }); expect(await visit(c, b)).toEqual({ code: 'none' });
    expect((await garden(b, { p_open: false })).profile.garden_open).toBe(false); expect(await visit(a, b)).toEqual({ code: 'closed' }); await garden(b, { p_open: true }); expect((await visit(a, b)).bed).toHaveLength(2);
    for (const bad of [['Gọi cho mẹ'], Array(1001).fill('F01')]) expect(await garden(b, { p_bed: bad })).toEqual({ code: 'bad_bed' }); expect((await garden(b, { p_bed: Array(1000).fill('F01') })).code).toBe('ok');
  });

  it('counts each device once per day and part, and nothing else', async () => {
    const [x, y] = [uuid(), uuid()], log = (d, item) => db.rpc('lq_log', { p_device: d, p_item: item });
    await Promise.all([log(x, 'garden'), log(x, 'garden'), log(x, 'garden')]); await log(x, 'let-go'); await log(y, 'garden');
    expect(await db.admin('select item, people from lacquan.usage_by_day')).toEqual(['garden|2', 'let-go|1']);
    for (const [d, i] of [[x, 'Chuyện riêng'], [null, 'jar'], [x, null]]) expect(await log(d, i)).toEqual({ code: 'bad' });
    expect(Object.entries(JSON.parse(await db.value(`select row_to_json(d) from ${TABLE} d where device = '${y}'`))).filter(([, v]) => v !== null).map(([k]) => k).sort()).toEqual(['at', 'day', 'device', 'id', 'item', 'kind']);
    await db.admin('update public.db_health set logging_paused = true'); expect(await log(y, 'jar')).toEqual({ code: 'slow' });
  });
  it('limits one address, and keeps it only in an unreadable form', async () => {
    const log = (ip) => db.rpc('lq_log', { p_device: uuid(), p_item: 'jar' }, ip); await log('203.0.113.7'); expect((await db.admin('select identifier from public.rate_limit_hits')).join()).not.toContain('203.0.113.7');
    await db.admin('update public.rate_limit_hits set count = 600'); expect(await log('203.0.113.7')).toEqual({ code: 'slow' }); expect(await log('203.0.113.8')).toEqual({ code: 'ok' });
  });
  it('deletes everything about one person and nobody else', async () => {
    const [a, b] = await friends(), c = await join('ban.chi'), d = uuid(); await ask(c, a); await ask(c, b); await db.rpc('lq_rename', { p_key: a.key, p_name: 'An', p_nickname: 'an.moi' }); await db.rpc('lq_log', { p_device: d, p_item: 'jar' }); await db.rpc('lq_log', { p_device: uuid(), p_item: 'jar' });
    expect(await db.rpc('lq_delete', { p_key: a.key, p_device: d })).toEqual({ code: 'ok' });
    expect(await db.value(`select count(*) from ${TABLE} where '${a.id}' in (id, a, b) or device = '${d}'`)).toBe('0'); expect(await db.admin(`select kind, count(*) from ${TABLE} group by 1 order by 1`)).toEqual(['link|1', 'person|2', 'use|1']); expect(await people(b)).toEqual([['ban.chi', 'asked']]); await join('ban.an');
  });
  it('deleting while the other side acts never hangs or fails', async () => {
    for (let i = 0; i < 5; i += 1) { const a = await join(`ban.an${i}`), b = await join(`ban.binh${i}`); await ask(a, b); const r = await db.together([['lq_delete', { p_key: a.key }], ['lq_answer', { p_key: b.key, p_id: a.id, p_yes: true }], ['lq_ask', { p_key: b.key, p_nickname: a.nickname }]]); expect(r[0]).toEqual({ code: 'ok' }); expect(await people(b)).toEqual([]); }
  });
  it('clears what is past its time', async () => {
    const [a] = await friends(); await db.rpc('lq_rename', { p_key: a.key, p_name: 'An', p_nickname: 'an.moi' }); for (const n of [30, 31]) await db.admin(`insert into ${TABLE} (kind, day, device, item) values ('use', (now() at time zone 'Asia/Ho_Chi_Minh')::date - ${n}, gen_random_uuid(), 'jar')`);
    expect(await db.value('select lacquan.purge()')).toBe('1'); await db.admin(`update ${TABLE} set at = now() - interval '91 days'`); expect(await db.value('select lacquan.purge()')).toBe('1'); expect(await db.admin(`select kind from ${TABLE} order by 1`)).toEqual(['link', 'person', 'person', 'use']);
  });
  it('writes no typed word into the database log', async () => {
    const word = 'chuyenrieng'; for (const n of [word, `${word}!`, 'ban.an']) { await db.rpc('lq_join', { p_key: code(), p_name: `${word}\u202e`, p_nickname: n }); await db.rpc('lq_join', { p_key: code(), p_name: 'Mây', p_nickname: word }); }
    expect(pg.log()).not.toContain(word);
  });
});
