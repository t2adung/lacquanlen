import { randomUUID as uuid } from 'node:crypto';
import { writeSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../../server/config.json';
import { bed, json, lit, missing, startCluster } from './harness.js';

const why = missing();
if (why) {
  if (process.env.CI) it('có PostgreSQL để kiểm thử phần máy chủ', () => { throw new Error(why); });
  else writeSync(2, `\n*** BỎ QUA toàn bộ test máy chủ (tests/db): ${why}. Cài PostgreSQL hoặc đặt PG_BIN. ***\n`);
}

const TABLES = ['blocks', 'flowers', 'friendships', 'gardens', 'hits', 'nick_holds', 'nick_words', 'profiles', 'reports', 'rules', 'seed_gifts', 'seed_ops', 'wallets'];
const FUNCTIONS = ['answer_friend', 'ask_friend', 'block_user', 'change_name', 'change_nickname', 'check_nickname', 'create_profile', 'delete_account', 'give_seed', 'my_state', 'save_garden', 'set_garden_open', 'sync_seeds', 'visit_garden'];
const plant = (flower = 'F01') => ({ id: uuid(), kind: 'plant', flower });
const op = (kind) => ({ id: uuid(), kind });
const codes = (list) => list.map((r) => r.code).sort();

describe.skipIf(why)('máy chủ kết bạn (PostgreSQL thật)', { timeout: 60000 }, () => {
  let pg, db;
  beforeAll(async () => { pg = await startCluster(); }, 60000);
  afterAll(async () => { await pg?.stop(); });
  const test = (name, fn) => it(name, async () => { db = await pg.database(); await fn(); });

  // ---- setting the scene ----
  const user = async () => { const id = uuid(); await db.admin(`insert into auth.users (id) values ('${id}')`); return id; };
  // An account made the real way, then aged so it may give seeds.
  async function join(nick, { seeds = 10, days = 10 } = {}) {
    const id = await user();
    expect((await db.rpc(id, 'create_profile', `Ten ${nick}`.slice(0, 20), nick, seeds)).code).toBe('ok');
    await db.admin(`update app.profiles set created_at = now() - interval '${days} days' where id = '${id}'`);
    return id;
  }
  const link = (x, y, state = 'friends', by = x) => db.admin(`insert into app.friendships (a, b, asked_by, state) values (least('${x}'::uuid, '${y}'), greatest('${x}'::uuid, '${y}'), '${by}', '${state}')`);
  const seeds = async (id) => Number(await db.value(`select seeds from app.wallets where user_id = '${id}'`));
  const count = async (table, where = 'true') => Number(await db.value(`select count(*) from app.${table} where ${where}`));
  const relation = (x, y) => db.value(`select state from app.friendships where a = least('${x}'::uuid, '${y}') and b = greatest('${x}'::uuid, '${y}')`);
  // Everything stored about one person, to prove that nothing changed.
  const everything = async (id) => (await db.admin(['profiles where id', 'wallets where user_id', 'gardens where user_id', 'seed_ops where user_id', 'nick_holds where user_id', 'hits where user_id']
    .map((t) => `select '${t}', to_jsonb(x) from (select * from app.${t} = '${id}') x order by 2;`).join('\n'))).join('\n');

  // ---- who may do what ----
  test('không vai trò nào của app đọc hay sửa được bảng nào bằng truy vấn thẳng', async () => {
    const found = await db.admin(`select relname || ' ' || relrowsecurity from pg_class where relnamespace = 'app'::regnamespace and relkind in ('r', 'p') order by 1`);
    expect(found).toEqual(TABLES.map((t) => `${t} true`));
    expect(await count('profiles')).toBe(0); expect(Number(await db.value(`select count(*) from pg_policies where schemaname = 'app'`))).toBe(0);
    const an = await join('an.nho');
    for (const role of ['anon', 'authenticated']) for (const t of TABLES) {
      const col = await db.value(`select attname from pg_attribute where attrelid = 'app.${t}'::regclass and attnum = 1`);
      for (const sql of [`select * from app.${t}`, `insert into app.${t} default values`, `update app.${t} set ${col} = ${col}`, `delete from app.${t}`]) await expect(db.as(an, sql, role), `${role}: ${sql}`).rejects.toThrow('42501');
      // The grant on the schema is not the only thing in the way.
      expect(await db.value(`select has_table_privilege('${role}', 'app.${t}', 'select, insert, update, delete, truncate, references, trigger')`), `${role} ${t}`).toBe('f');
    }
  });

  test('RLS tự chặn được, kể cả khi ai đó lỡ cấp quyền bảng', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho');
    await link(an, binh); await db.rpc(an, 'give_seed', binh, uuid()); await db.rpc(an, 'sync_seeds', json([plant()]));
    await db.admin(`insert into app.nick_holds values ('ten.cu', '${binh}', now() + interval '9 days'); insert into app.blocks values ('${binh}', '${an}'); insert into app.reports values ('${binh}', '${an}', 'x', 'y')`);
    for (const t of TABLES) {
      expect(await count(t), `${t} phải có dữ liệu thì phép thử mới có nghĩa`).toBeGreaterThan(0);
      const col = await db.value(`select attname from pg_attribute where attrelid = 'app.${t}'::regclass and attnum = 1`);
      const open = `reset role; set role super_grant; grant usage on schema app to authenticated; grant all on all tables in schema app to authenticated; set role authenticated;`;
      await db.admin(`do $$ begin if not exists (select from pg_roles where rolname = 'super_grant') then create role super_grant superuser; end if; end $$`);
      const rows = await db.admin(`begin; ${open} set request.jwt.claim.sub = '${an}';
        select 'seen ' || count(*) from app.${t};
        with x as (update app.${t} set ${col} = ${col} returning 1) select 'updated ' || count(*) from x;
        with x as (delete from app.${t} returning 1) select 'deleted ' || count(*) from x;
        rollback;`);
      expect(rows, t).toEqual(['seen 0', 'updated 0', 'deleted 0']);
      const copy = `begin; create temp table one as select * from app.${t} limit 1; grant select on one to public; ${open} insert into app.${t} select * from one;`;
      await expect(db.admin(copy), t).rejects.toThrow('row-level security');
    }
  });

  test('chỉ người đã đăng nhập gọi được đúng 14 hàm, và chỉ 14 hàm đó', async () => {
    const mine = `p.pronamespace in ('app'::regnamespace, 'public'::regnamespace)`;
    const callable = (role) => db.admin(`select p.proname from pg_proc p where ${mine} and has_function_privilege('${role}', p.oid, 'execute') order by 1`);
    expect(await callable('authenticated')).toEqual(FUNCTIONS);
    expect(await callable('anon')).toEqual([]);
    expect(await db.admin(`select p.proname from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a where ${mine} and a.grantee = 0`)).toEqual([]);
    expect(await db.admin(`select p.proname from pg_proc p where ${mine} and not coalesce(p.proconfig, '{}') @> array['search_path=""']`)).toEqual([]);
    expect(await db.admin(`select p.proname from pg_proc p where ${mine} and p.prosecdef order by 1`)).toEqual(FUNCTIONS);
    // A function somebody adds later is closed too.
    await db.admin(`set role postgres; create function public.later() returns int language sql as 'select 1'; create function app.later() returns int language sql as 'select 1';`);
    expect(await callable('anon')).toEqual([]); expect(await callable('authenticated')).toEqual(FUNCTIONS);
  });

  const everyCall = (id) => [['create_profile', 'Ten Moi', 'ten.moi', 10], ['check_nickname', 'ten.moi'], ['change_name', 'Ten Moi'], ['change_nickname', 'ten.moi'], ['my_state'], ['sync_seeds', json([plant()])], ['save_garden', bed(['F01'])], ['set_garden_open', false], ['ask_friend', 'ten.moi'], ['answer_friend', id, true], ['block_user', id, true], ['give_seed', id, uuid()], ['visit_garden', id], ['delete_account']];

  test('anon bị từ chối ở mọi hàm; chưa đăng nhập, đã xóa hay chưa có hồ sơ thì nhận mã', async () => {
    const an = await join('an.nho'), before = await everything(an), ghost = uuid(), fresh = await user();
    expect(everyCall(an).map((c) => c[0]).sort()).toEqual(FUNCTIONS);
    for (const [fn, ...args] of everyCall(an)) {
      const sql = `select public.${fn}(${args.map(lit).join(', ')})`;
      await expect(db.as(an, sql, 'anon'), fn).rejects.toThrow(`permission denied for function ${fn}`);
      expect(await db.rpc(null, fn, ...args), fn).toEqual({ code: 'signed_out' });
      expect(await db.rpc(ghost, fn, ...args), fn).toEqual({ code: 'signed_out' });
      if (!['create_profile', 'check_nickname', 'delete_account'].includes(fn)) expect(await db.rpc(fresh, fn, ...args), fn).toEqual({ code: 'no_profile' });
    }
    expect(await everything(an)).toBe(before);
  });

  for (const [title, state] of [['người lạ', null], ['mình đang mời họ', 'asked'], ['họ đã bỏ lời mời', 'declined'], ['họ đã chặn mình', 'blocked']]) {
    test(`gọi mọi hàm với mã của người khác không đọc hay sửa được gì: ${title}`, async () => {
      const an = await join('an.nho'), binh = await join('binh.nho', { seeds: 7 });
      await db.rpc(binh, 'save_garden', bed(['F03', 'F04']));
      if (state === 'blocked') await db.admin(`insert into app.blocks values ('${binh}', '${an}')`);
      else if (state) await link(an, binh, state);
      const before = await everything(binh), was = await relation(an, binh);
      expect(await db.rpc(an, 'visit_garden', binh)).toEqual({ code: 'none' });
      expect(await db.rpc(an, 'give_seed', binh, uuid())).toEqual({ code: 'none' });
      expect(await db.rpc(an, 'answer_friend', binh, true)).toEqual({ code: 'none' });
      expect(await db.rpc(an, 'answer_friend', binh, false)).toEqual({ code: 'none' });
      expect(await db.rpc(an, 'block_user', binh, true)).toEqual({ code: 'none' });
      const me = await db.rpc(an, 'my_state');
      expect(me.people).toEqual([]); expect(JSON.stringify(me)).not.toContain(binh);
      for (const [fn, ...args] of [['create_profile', 'Binh Gia', 'binh.nho', 9], ['change_name', 'Khac'], ['save_garden', bed(['F01'])], ['set_garden_open', false], ['sync_seeds', json([plant()])], ['change_nickname', 'an.khac'], ['delete_account']]) expect((await db.rpc(an, fn, ...args)).code, fn).toBe('ok');
      expect(await everything(binh)).toBe(before);
      expect(await count('reports')).toBe(0);
      if (was) expect(await relation(an, binh)).toBeUndefined(); // gone with the account of "an"
    });
  }

  test('người thứ ba không trả lời, chặn hay đọc được quan hệ của hai người khác', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho'), chi = await join('chi.nho');
    await db.rpc(an, 'ask_friend', '@Binh.Nho');
    for (const x of [an, binh]) for (const yes of [true, false]) expect((await db.rpc(chi, 'answer_friend', x, yes)).code).toBe('none');
    expect((await db.rpc(chi, 'block_user', an, false)).code).toBe('none');
    expect(await relation(an, binh)).toBe('asked');
    expect((await db.rpc(chi, 'my_state')).people).toEqual([]);
    expect((await db.rpc(binh, 'answer_friend', an, true)).code).toBe('ok');
    expect((await db.rpc(chi, 'visit_garden', an)).code).toBe('none');
  });

  test('bạn bè chỉ thấy đúng những gì được phép, không thấy số hạt', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho', { seeds: 7 }), chi = await join('chi.nho');
    await link(an, binh); await link(chi, an, 'asked', chi); await db.rpc(binh, 'save_garden', bed(['F03', 'F03', 'F01'])); await db.rpc(an, 'give_seed', binh, uuid());
    const me = await db.rpc(an, 'my_state');
    expect(me.people).toEqual([
      { id: chi, name: 'Ten chi.nho', nickname: 'chi.nho', state: 'asked', garden_open: true, given_today: false },
      { id: binh, name: 'Ten binh.nho', nickname: 'binh.nho', state: 'friends', garden_open: true, given_today: true }]);
    expect(me.wallet.seeds).toBe(9); expect((await db.rpc(binh, 'my_state')).gifts_today).toBe(1);
    expect(await db.rpc(an, 'visit_garden', binh)).toEqual({ code: 'ok', name: 'Ten binh.nho', bed: ['F03', 'F03', 'F01'] });
    await db.rpc(binh, 'set_garden_open', false);
    expect(await db.rpc(an, 'visit_garden', binh)).toEqual({ code: 'closed' });
  });

  // ---- giving seeds ----
  test('tặng hai lần tuần tự, cùng op hay khác op, chỉ trừ một lần', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho'), one = uuid();
    await link(an, binh);
    expect(await db.rpc(an, 'give_seed', binh, one)).toMatchObject({ code: 'ok', wallet: { seeds: 9 } });
    expect(await db.rpc(an, 'give_seed', binh, one)).toMatchObject({ code: 'ok', wallet: { seeds: 9 } });
    expect(await db.rpc(an, 'give_seed', binh, uuid())).toEqual({ code: 'already' });
    expect([await seeds(an), await seeds(binh), await count('seed_gifts')]).toEqual([9, 11, 1]);
    await db.admin(`update app.seed_gifts set day = day - 1`);
    expect((await db.rpc(an, 'give_seed', binh, uuid())).code).toBe('ok');
    expect([await seeds(an), await seeds(binh)]).toEqual([8, 12]);
  });

  test('tặng trên hai kết nối chồng nhau thật: kết nối sau phải chờ, chỉ trừ một lần', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho'), one = uuid();
    await link(an, binh);
    expect(codes(await db.overlap([an, 'give_seed', binh, one], [[an, 'give_seed', binh, one], [an, 'give_seed', binh, uuid()]]))).toEqual(['already', 'ok', 'ok']);
    expect([await seeds(an), await seeds(binh), await count('seed_gifts')]).toEqual([9, 11, 1]);
  });

  test('10 kết nối cùng tặng một lúc: trừ đúng 1, cộng đúng 1', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho'), chi = await join('chi.nho'), one = uuid();
    await link(an, binh); await link(an, chi);
    expect(codes(await db.together(Array.from({ length: 10 }, () => [an, 'give_seed', binh, uuid()])))).toEqual([...Array(9).fill('already'), 'ok']);
    expect(codes(await db.together(Array.from({ length: 10 }, () => [an, 'give_seed', chi, one])))).toEqual(Array(10).fill('ok'));
    expect([await seeds(an), await seeds(binh), await seeds(chi), await count('seed_gifts')]).toEqual([8, 11, 11, 2]);
  });

  test('chỉ còn 1 hạt mà tặng hai bạn cùng lúc: một lần được, ví về 0', async () => {
    const an = await join('an.nho', { seeds: 1 }), binh = await join('binh.nho'), chi = await join('chi.nho');
    await link(an, binh); await link(an, chi);
    expect(codes(await db.overlap([an, 'give_seed', binh, uuid()], [[an, 'give_seed', chi, uuid()]]))).toEqual(['no_seeds', 'ok']);
    expect([await seeds(an), await seeds(binh) + await seeds(chi)]).toEqual([0, 21]);
  });

  test('hai người tặng nhau cùng lúc không khóa chéo', async () => {
    const people = []; for (let i = 0; i < 4; i++) people.push(await join(`ban.so${i}`));
    for (const x of people) for (const y of people) if (x < y) await link(x, y);
    const all = people.flatMap((x) => people.filter((y) => y !== x).map((y) => [x, 'give_seed', y, uuid()]));
    expect(codes(await db.together(all))).toEqual(Array(12).fill('ok'));
    for (const x of people) expect(await seeds(x)).toBe(10);
  });

  test('mỗi ngày tặng tối đa 3 và nhận tối đa 3, kể cả khi bấm cùng lúc', async () => {
    const an = await join('an.nho'), others = []; for (let i = 0; i < 4; i++) others.push(await join(`ban.so${i}`));
    for (const x of others) await link(an, x);
    expect(codes(await db.together(others.map((x) => [an, 'give_seed', x, uuid()])))).toEqual(['give_max', 'ok', 'ok', 'ok']);
    expect(await seeds(an)).toBe(7);
    expect(codes(await db.together(others.map((x) => [x, 'give_seed', an, uuid()])))).toEqual(['ok', 'ok', 'ok', 'receive_max']);
    expect(await seeds(an)).toBe(10); expect(await count('seed_gifts')).toBe(6);
  });

  test('nick mới dưới 3 ngày chưa tặng được', async () => {
    const an = await join('an.nho', { days: 0 }), binh = await join('binh.nho'); await link(an, binh);
    const age = (t) => db.admin(`update app.profiles set created_at = now() - interval '${t}' where id = '${an}'`);
    expect(await db.rpc(an, 'give_seed', binh, uuid())).toEqual({ code: 'new', days: 3 });
    await age('2 days 23 hours'); expect(await db.rpc(an, 'give_seed', binh, uuid())).toEqual({ code: 'new', days: 1 });
    expect(await seeds(an)).toBe(10);
    await age('3 days'); expect((await db.rpc(an, 'give_seed', binh, uuid())).code).toBe('ok');
  });

  // ---- seeds kept by the server ----
  test('lần trồng thứ 11 trong một giờ bị từ chối; gửi lại không trừ lần hai', async () => {
    const an = await join('an.nho'); await db.admin(`update app.wallets set seeds = 50`);
    const ops = Array.from({ length: 11 }, () => plant());
    const first = await db.rpc(an, 'sync_seeds', json(ops));
    expect(first).toMatchObject({ code: 'hour', n: 10, wallet: { seeds: 40 } }); expect(first.wait).toBeGreaterThan(3500); expect(first.wait).toBeLessThanOrEqual(3600);
    expect(await db.rpc(an, 'sync_seeds', json(ops))).toMatchObject({ code: 'hour', n: 10, wallet: { seeds: 40 } });
    expect(await db.rpc(an, 'sync_seeds', json([plant()]))).toMatchObject({ code: 'hour', n: 0 });
    expect(await db.rpc(an, 'sync_seeds', json([op('spin'), op('jar')]))).toMatchObject({ code: 'ok', n: 2, wallet: { seeds: 40 } });
    await db.admin(`update app.seed_ops set at = at - interval '61 minutes'`);
    expect(await db.rpc(an, 'sync_seeds', json(ops))).toMatchObject({ code: 'ok', n: 11, wallet: { seeds: 39 } });
    await db.admin(`update app.seed_ops set at = now() - interval '31 days'`); await db.rpc(an, 'sync_seeds', json([]));
    expect(await count('seed_ops')).toBe(0);
  });

  test('gửi hàng đợi trên nhiều kết nối cùng lúc vẫn giữ đúng 10 lần và không trừ trùng', async () => {
    const an = await join('an.nho'); await db.admin(`update app.wallets set seeds = 50`);
    const same = Array.from({ length: 4 }, () => plant());
    await db.together(Array.from({ length: 5 }, () => [an, 'sync_seeds', json(same)])); expect(await seeds(an)).toBe(46);
    await db.together(Array.from({ length: 5 }, () => [an, 'sync_seeds', json(Array.from({ length: 4 }, () => plant()))])); expect(await seeds(an)).toBe(40);
  });

  test('ví không âm và máy khách không tự tạo được hạt', async () => {
    const an = await user();
    expect(await db.rpc(an, 'create_profile', 'An Nho', 'an.nho', 99999)).toMatchObject({ code: 'ok', wallet: { seeds: 10 } });
    expect(await db.rpc(an, 'create_profile', 'An Nho', 'an.khac', 99999)).toMatchObject({ code: 'ok', wallet: { seeds: 10 }, profile: { nickname: 'an.nho' } });
    for (const [n, kept] of [[2, 2], [-5, 0], [null, 0]]) expect((await db.rpc(await user(), 'create_profile', 'Ai Do', `ai.do${Math.abs(n ?? 9)}`, n)).wallet.seeds).toBe(kept);
    // Prices, amounts and kinds sent by the device are ignored.
    const odd = [{ ...plant(), price: -100, seeds: 99 }, { ...op('ad'), amount: 1000 }, op('gift'), op('refill'), { kind: 'jar' }, { id: 'x', kind: 'jar' }, { ...plant('F99') }, { id: uuid(), kind: 'plant' }, 5, 'chu', null, [1], {}];
    expect(await db.rpc(an, 'sync_seeds', json(odd))).toMatchObject({ code: 'ok', n: odd.length, wallet: { seeds: 14, ads: 1 } });
    expect(await count('seed_ops')).toBe(2);
    for (const bad of [json({ a: 1 }), json('chu'), { sql: 'null' }]) expect(await db.rpc(an, 'sync_seeds', bad)).toMatchObject({ code: 'ok', n: 0, wallet: { seeds: 14 } });
    // Rewards stop at the daily limit.
    expect((await db.rpc(an, 'sync_seeds', json(['ad', 'ad', 'jar', 'jar', 'jar', 'jar', 'challenge', 'challenge', 'challenge', 'challenge'].map(op)))).wallet).toMatchObject({ seeds: 14 + 5 + 3 + 6, ads: 2, jar: 3, challenge: 3 });
    // Spending more than there is.
    await db.admin(`update app.wallets set seeds = 2 where user_id = '${an}'`);
    expect(await db.rpc(an, 'sync_seeds', json([op('spin'), op('spin'), op('spin'), plant()]))).toMatchObject({ code: 'ok', n: 4, wallet: { seeds: 0 } });
    await expect(db.admin(`update app.wallets set seeds = -1`)).rejects.toThrow('23514');
  });

  test('mỗi lần gửi tối đa 20 việc', async () => {
    const an = await join('an.nho');
    expect(await db.rpc(an, 'sync_seeds', json(Array.from({ length: 25 }, () => op('spin'))))).toMatchObject({ code: 'ok', n: 20, wallet: { seeds: 0 } });
    expect(await count('seed_ops')).toBe(20);
  });

  test('hạt mỗi ngày chỉ cộng một lần, kể cả nhiều lời gọi cùng lúc', async () => {
    const an = await join('an.nho'); await db.admin(`update app.wallets set day = day - 1, ads = 2, jar = 3`);
    await db.together([...Array(4).fill([an, 'my_state']), ...Array(4).fill([an, 'sync_seeds', json([])])]);
    expect((await db.rpc(an, 'my_state')).wallet).toMatchObject({ seeds: 15, ads: 0, jar: 0 });
    await db.admin(`update app.wallets set day = day + 1`); expect((await db.rpc(an, 'my_state')).wallet.seeds).toBe(15);
    expect(await db.value(`select app.today() = (now() at time zone 'Asia/Ho_Chi_Minh')::date`)).toBe('t');
  });

  test('luật và hoa trong migration khớp server/config.json', async () => {
    expect(JSON.parse(await db.value(`select jsonb_object_agg(key, n) from app.rules`))).toEqual(config.economy);
    expect(JSON.parse(await db.value(`select jsonb_object_agg(id, price) from app.flowers`))).toEqual(Object.fromEntries(config.flowers.map((f) => [f.id, f.price])));
  });

  // ---- names ----
  test('hai người lấy cùng nickname cùng lúc: một người được, người kia có gợi ý dùng được', async () => {
    const [x, y, z] = [await user(), await user(), await user()];
    const all = await db.overlap([x, 'create_profile', 'Ten Mot', 'may.nho', 10], [[y, 'create_profile', 'Ten Hai', '@May.Nho', 10], [z, 'create_profile', 'Ten Ba', 'may.nho', 10]]);
    expect(codes(all)).toEqual(['ok', 'taken', 'taken']); expect(await count('profiles')).toBe(1);
    const { suggest } = all.find((r) => r.code === 'taken'); expect(new Set(suggest).size).toBe(3);
    for (const s of suggest) expect(await db.rpc(y, 'check_nickname', s), s).toEqual({ code: 'ok' });
    expect((await db.rpc(y, 'create_profile', 'Ten Hai', suggest[0], 10)).code).toBe('ok');
    const many = []; for (let i = 0; i < 8; i++) many.push([await user(), 'create_profile', 'Ten Ai', 'cung.ten', 10]);
    expect(codes(await db.together(many))).toEqual(['ok', ...Array(7).fill('taken')]);
    await expect(db.admin(`update app.profiles set nickname = 'may.nho'`)).rejects.toThrow('23505');
  });

  test('tên cũ không bị người khác chen vào lấy đúng lúc chủ đang đổi', async () => {
    const an = await join('an.nho'), binh = await user();
    expect(codes(await db.overlap([an, 'change_nickname', 'an.moi'], [[binh, 'create_profile', 'Binh', 'an.nho', 10]]))).toEqual(['ok', 'taken']);
  });

  test('nickname sai dạng hoặc bị cấm đều bị từ chối, tên thường thì không', async () => {
    const an = await user(), said = {};
    const ask = async (n) => { await db.admin('delete from app.hits'); return (await db.rpc(an, 'check_nickname', n)).code; };
    const bad = ['abc', 'a'.repeat(21), '1maynho', 'mây.nhỏ', 'may nho', 'may.vn', 'may.com.x', 'a0901234', 'a1b2c3d4e5f6', '.maynho', '', null, 'may\nnho', '@@maynho', 'x'.repeat(5000)];
    for (const n of bad) said[n] = await ask(n); expect(said).toEqual(Object.fromEntries(bad.map((n) => [n, 'bad_nick'])));
    for (const n of ['admin', 'adm1n', 'the.admin', 'Support', 'admin1', 'ad.min', 'ad2min', 'h0tr0.vn2', 'quan.tri', 'lacquanlen', 'stay_positive', 'fuck.you', 'you_fuck1', 'sh1t.may', 'fu.ck']) expect(await ask(n), n).toBe('taken');
    for (const n of ['maynho', 'may.nho', 'may_nho1', '@MayNho', ' maynho ', 'shitake', 'a12345']) expect(await ask(n), n).toBe('ok');
    const { suggest } = await db.rpc(an, 'check_nickname', 'admin'); expect(suggest).toHaveLength(3); for (const s of suggest) expect(await ask(s)).toBe('ok');
    expect((await db.rpc(an, 'create_profile', 'An Nho', 'adm1n', 10)).code).toBe('taken'); expect((await db.rpc(an, 'create_profile', 'An Nho', 'an nho', 10)).code).toBe('bad_nick');
  });

  test('tên hiển thị theo cùng luật với máy khách', async () => {
    const an = await join('an.nho'), ask = async (n) => { await db.admin('delete from app.hits'); return db.rpc(an, 'change_name', n); };
    for (const n of ['A', 'a'.repeat(21), 'me@x', '<b>', 'abc.com', 'www.x', 'http://x', 'zalo 0901234', 'Admin', 'FUCK you', 'ĐỊT', 'Đi\u0323t', 'may\u200bnho', '\u202eohn yam', 'may\nnho', '\u3164\u3164', '\ufe0f\ufe0f', '  ', '', null]) expect((await ask(n)).code, JSON.stringify(n)).toBe('bad_name');
    for (const [n, kept] of [['Mây Nhỏ', 'Mây Nhỏ'], ['李明', '李明'], ['Ab', 'Ab'], ['Đ'.repeat(20), 'Đ'.repeat(20)], ['  Mây   Nhỏ ', 'Mây Nhỏ'], ['Ma\u0302y', 'Mây'], ['Mây ❤️', 'Mây ❤️'], ['O’Hara', 'O’Hara'], ["O'Hara", "O'Hara"]]) expect(await ask(n), n).toEqual({ code: 'ok', name: kept });
    expect((await db.rpc(await user(), 'create_profile', 'Admin', 'binh.nho', 10)).code).toBe('bad_name');
  });

  test('đổi nickname cách nhau 30 ngày, tên cũ khóa 90 ngày, chủ cũ lấy lại được', async () => {
    const an = await join('an.nho'), binh = await user();
    const pass = (d) => db.admin(`update app.profiles set nick_changed_at = nick_changed_at - interval '${d} days'; update app.nick_holds set until = until - interval '${d} days'; delete from app.hits`);
    expect(await db.rpc(an, 'change_nickname', 'an.nho')).toMatchObject({ code: 'ok' }); // the same one costs nothing
    expect(await db.rpc(an, 'change_nickname', 'an.moi')).toEqual({ code: 'ok', nickname: 'an.moi' });
    expect(await db.rpc(an, 'change_nickname', 'an.nua')).toEqual({ code: 'wait', days: 30 });
    await pass(29); expect(await db.rpc(an, 'change_nickname', 'an.nho')).toEqual({ code: 'wait', days: 1 });
    await pass(60); // day 89
    expect((await db.rpc(binh, 'check_nickname', 'an.nho')).code).toBe('taken'); expect((await db.rpc(binh, 'create_profile', 'Binh', 'an.nho', 10)).code).toBe('taken');
    expect((await db.rpc(an, 'change_nickname', 'an.nho')).code).toBe('ok'); // the owner takes it back; "an.moi" is held now
    expect(await db.admin('select nickname from app.nick_holds')).toEqual(['an.moi']);
    await pass(91); expect((await db.rpc(binh, 'create_profile', 'Binh', 'an.moi', 10)).code).toBe('ok'); expect(await count('nick_holds')).toBe(0);
  });

  // ---- limits ----
  test('vượt số lần thử thì bị từ chối, và lần bị từ chối không xóa số đếm', async () => {
    const an = await join('an.nho'), loop = async (n, fn, ...args) => { const out = []; for (let i = 0; i < n; i++) out.push((await db.rpc(an, fn, ...args)).code); return out; };
    expect(await loop(22, 'check_nickname', 'ten.khac')).toEqual([...Array(20).fill('ok'), 'slow', 'slow']); expect(await count('hits', `kind = 'check'`)).toBe(20);
    await db.admin(`update app.hits set at = at - interval '61 seconds'`); expect(await loop(1, 'check_nickname', 'ten.khac')).toEqual(['ok']);
    expect(await loop(12, 'ask_friend', 'khong.co')).toEqual([...Array(10).fill('ok'), 'slow', 'slow']);
    await db.admin(`update app.hits set at = at - interval '61 minutes'`); expect(await loop(11, 'ask_friend', 'khong.co')).toEqual([...Array(10).fill('ok'), 'slow']);
    await db.admin(`update app.hits set at = at - interval '61 minutes'`); expect(await loop(1, 'ask_friend', 'khong.co')).toEqual(['slow']); // 20 a day
    await db.admin(`update app.hits set at = at - interval '1 day'`); expect(await loop(1, 'ask_friend', 'khong.co')).toEqual(['ok']); expect(await count('hits')).toBe(1);
    expect(await loop(11, 'change_name', 'Ten Moi')).toEqual([...Array(10).fill('ok'), 'slow']); expect(await loop(1, 'change_nickname', 'ten.khac')).toEqual(['slow']);
    expect(await loop(11, 'block_user', uuid(), true)).toEqual([...Array(10).fill('none'), 'slow']);
    expect(await loop(61, 'save_garden', bed([]))).toEqual([...Array(60).fill('ok'), 'slow']);
    const binh = await user(), out = []; for (let i = 0; i < 11; i++) out.push((await db.rpc(binh, 'create_profile', 'Binh', 'an.nho', 1)).code); expect(out).toEqual([...Array(10).fill('taken'), 'slow']);
  });

  test('còn đúng 1 lượt mà gọi trên hai kết nối chồng nhau: chỉ một lần được', async () => {
    const an = await user(); await db.admin(`insert into app.hits (user_id, kind) select '${an}', 'check' from generate_series(1, 19)`);
    expect(codes(await db.overlap([an, 'check_nickname', 'ten.khac'], [[an, 'check_nickname', 'ten.khac']]))).toEqual(['ok', 'slow']);
  });

  test('tối đa 100 bạn, kể cả khi nhận hai lời mời cùng lúc', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho'), chi = await join('chi.nho');
    await db.admin(`insert into auth.users (id) select gen_random_uuid() from generate_series(1, 99);
      insert into app.profiles (id, name, nickname) select id, 'Dong', 'x' || left(replace(id::text, '-', ''), 12) from auth.users u where not exists (select from app.profiles p where p.id = u.id);
      insert into app.friendships (a, b, asked_by, state) select least(id, '${an}'), greatest(id, '${an}'), id, 'friends' from app.profiles where name = 'Dong'`);
    await link(binh, an, 'asked', binh); await link(chi, an, 'asked', chi);
    expect(codes(await db.overlap([an, 'answer_friend', binh, true], [[an, 'answer_friend', chi, true]]))).toEqual(['full', 'ok']);
    expect((await db.rpc(an, 'ask_friend', 'chi.nho')).code).toBe('ok'); expect(await relation(an, chi)).toBe('asked'); expect(await count('friendships', `state = 'friends'`)).toBe(100);
  });

  // ---- friends, blocks ----
  test('lời mời trả lời giống hệt nhau dù có người đó, không có, hay đã chặn mình', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho'), chi = await join('chi.nho');
    await db.admin(`insert into app.blocks values ('${chi}', '${an}')`);
    for (const n of ['binh.nho', 'khong.co', 'chi.nho', 'admin']) expect(await db.rpc(an, 'ask_friend', n), n).toEqual({ code: 'ok' });
    expect(await db.rpc(an, 'ask_friend', '@An.Nho')).toEqual({ code: 'self' }); expect(await db.rpc(an, 'ask_friend', 'a b')).toEqual({ code: 'bad_nick' });
    expect(await relation(an, binh)).toBe('asked'); expect(await relation(an, chi)).toBeUndefined();
  });

  test('mời, bỏ, mời lại sau 30 ngày, mời lẫn nhau', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho');
    await db.rpc(an, 'ask_friend', 'binh.nho'); expect((await db.rpc(binh, 'my_state')).people.map((p) => [p.id, p.state])).toEqual([[an, 'asked']]);
    expect((await db.rpc(binh, 'answer_friend', an, null)).code).toBe('none'); expect((await db.rpc(binh, 'answer_friend', an, false)).code).toBe('ok');
    expect(await db.rpc(an, 'ask_friend', 'binh.nho')).toEqual({ code: 'ok' }); expect((await db.rpc(binh, 'my_state')).people).toEqual([]);
    await db.admin(`update app.friendships set at = at - interval '30 days'`); await db.rpc(an, 'ask_friend', 'binh.nho'); expect(await relation(an, binh)).toBe('asked');
    await db.rpc(binh, 'answer_friend', an, false); await db.rpc(binh, 'ask_friend', 'an.nho'); expect((await db.rpc(an, 'my_state')).people).toHaveLength(1);
    await db.rpc(an, 'ask_friend', 'binh.nho'); expect(await relation(an, binh)).toBe('friends');
    await db.admin('delete from app.friendships'); await db.together([[an, 'ask_friend', 'binh.nho'], [binh, 'ask_friend', 'an.nho']]); expect(await relation(an, binh)).toBe('friends');
  });

  test('chặn xóa quan hệ, cắt mời, tặng, thăm từ cả hai phía; báo cáo chép tên lúc báo', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho'); await link(an, binh);
    expect(await db.rpc(an, 'block_user', binh, true)).toEqual({ code: 'ok' });
    for (const [x, y, nick] of [[an, binh, 'binh.nho'], [binh, an, 'an.nho']]) {
      expect(await db.rpc(x, 'ask_friend', nick)).toEqual({ code: 'ok' }); expect(await db.rpc(x, 'give_seed', y, uuid())).toEqual({ code: 'none' });
      expect(await db.rpc(x, 'visit_garden', y)).toEqual({ code: 'none' }); expect((await db.rpc(x, 'my_state')).people).toEqual([]);
    }
    expect(await relation(an, binh)).toBeUndefined();
    await db.rpc(binh, 'change_name', 'Ten Khac'); expect(await db.admin('select name, nickname from app.reports')).toEqual(['Ten binh.nho|binh.nho']);
  });

  test('chặn chen giữa lúc mời hoặc tặng không để sót quan hệ', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho'); await link(an, binh, 'asked', an);
    await db.overlap([binh, 'block_user', an, false], [[an, 'ask_friend', 'binh.nho'], [binh, 'answer_friend', an, true]]); expect(await relation(an, binh)).toBeUndefined(); expect(await count('blocks')).toBe(1);
    const chi = await join('chi.nho'); await link(an, chi);
    expect(codes(await db.overlap([chi, 'block_user', an, false], [[an, 'give_seed', chi, uuid()]]))).toEqual(['none', 'ok']); expect(await seeds(an)).toBe(10);
  });

  test('vườn chỉ nhận mã loài hoa', async () => {
    const an = await join('an.nho');
    for (const b of [bed(['chữ của tôi']), bed(['F11']), bed(['F01', null]), bed(Array(1001).fill('F01')), { sql: `array[array['F01'],array['F02']]` }, { sql: 'null' }]) expect((await db.rpc(an, 'save_garden', b)).code).toBe('bad_bed');
    expect((await db.rpc(an, 'save_garden', bed(Array(1000).fill('F10')))).code).toBe('ok'); expect(await db.value('select cardinality(bed) from app.gardens')).toBe('1000');
    await expect(db.admin(`update app.gardens set bed = array['x']`)).rejects.toThrow('23514');
  });

  // ---- leaving ----
  test('xóa tài khoản: không bảng nào còn mã của người đó, người khác còn nguyên', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho'), chi = await join('chi.nho'), dung = await join('dung.nho'), em = await join('em.nho');
    await link(an, binh); await link(an, dung); await link(em, an, 'asked', em); await link(an, chi); await link(binh, chi);
    await db.rpc(an, 'give_seed', binh, uuid()); await db.rpc(binh, 'give_seed', an, uuid()); await db.rpc(binh, 'give_seed', chi, uuid());
    await db.rpc(an, 'block_user', dung, true); await db.rpc(chi, 'block_user', an, true); await db.rpc(an, 'sync_seeds', json([plant()])); await db.rpc(an, 'save_garden', bed(['F01'])); await db.rpc(an, 'change_nickname', 'an.moi');
    const columns = await db.admin(`select c.relname || '|' || a.attname from pg_attribute a join pg_class c on c.oid = a.attrelid where c.relnamespace = 'app'::regnamespace and c.relkind = 'r' and a.atttypid = 'uuid'::regtype and a.attnum > 0`);
    const traces = async () => { const out = []; for (const c of columns) { const [t, col] = c.split('|'); if (await count(t, `${col} = '${an}'`)) out.push(t); } return [...new Set(out)].sort(); };
    const personal = TABLES.filter((t) => !['flowers', 'nick_words', 'rules'].includes(t));
    expect(await traces()).toEqual(personal); // it is everywhere first, or the check below proves nothing
    const before = [await everything(binh), await everything(chi), await everything(dung), await everything(em)];
    expect(await db.rpc(an, 'delete_account')).toEqual({ code: 'ok' });
    expect(await traces()).toEqual([]); expect(await count('nick_holds')).toBe(0); expect(Number(await db.value(`select count(*) from auth.users where id = '${an}'`))).toBe(0);
    expect([await everything(binh), await everything(chi), await everything(dung), await everything(em)]).toEqual(before);
    expect(await relation(binh, chi)).toBe('friends'); expect(await count('seed_gifts')).toBe(1);
    expect(await db.rpc(an, 'my_state')).toEqual({ code: 'signed_out' }); expect((await db.rpc(await user(), 'create_profile', 'Moi', 'an.moi', 10)).code).toBe('ok');
  });

  test('xóa tài khoản đúng lúc bạn đang tặng: không khóa chéo, không sót dòng', async () => {
    const an = await join('an.nho'), binh = await join('binh.nho'); await link(an, binh);
    expect(codes(await db.overlap([an, 'give_seed', binh, uuid()], [[binh, 'delete_account']]))).toEqual(['ok', 'ok']); expect(await count('seed_gifts')).toBe(0);
    const chi = await join('chi.nho'); await link(an, chi);
    expect(codes(await db.overlap([chi, 'delete_account'], [[an, 'give_seed', chi, uuid()], [an, 'ask_friend', 'chi.nho']]))).toEqual(['none', 'ok', 'ok']); expect(await seeds(an)).toBe(9);
  });

  // ---- the log ----
  test('chữ người dùng gõ không lọt vào log PostgreSQL', async () => {
    const mark = 'zqdauvet', an = await join('an.nho'), binh = await join(`${mark}.b`); await link(an, binh);
    const texts = [mark, `${mark}\n`, `${mark}@x.com`, `${mark} 0901234567`, `${mark}'"\\`, `${mark}\u0001`, mark.repeat(400)];
    for (const t of texts) {
      await db.admin('delete from app.hits');
      for (const [fn, ...args] of [['create_profile', t, t, 1], ['check_nickname', t], ['change_name', t], ['change_nickname', t], ['ask_friend', t], ['save_garden', bed([t])], ['sync_seeds', json([t, { id: t, kind: t, flower: t }, { id: uuid(), kind: 'plant', flower: t }, { [t]: t }])], ['sync_seeds', json(t)]]) { await db.rpc(an, fn, ...args); await db.rpc(await user(), fn, ...args); }
    }
    const [x, y] = [await user(), await user()];
    await db.together([[x, 'create_profile', mark, `${mark}.c`, 1], [y, 'create_profile', mark, `${mark}.c`, 1]]);
    await db.rpc(an, 'block_user', binh, true); await db.rpc(binh, 'delete_account');
    // The log is really on, and it does show values when a plain statement breaks a constraint.
    await expect(db.admin(`insert into app.profiles (id, name, nickname) values ('${await user()}', 'x', 'doi.chung')`)).rejects.toThrow('23514');
    expect(pg.log()).toContain('doi.chung'); expect(pg.log()).not.toContain(mark);
  });
});
