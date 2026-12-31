-- Lạc quan lên!: kết bạn + đếm mục được dùng. Chạy trên project Supabase riêng của app này.
--
-- Cách chạy: Supabase > SQL Editor > dán cả file > Run. Chạy lại lần nữa cũng không hỏng gì.
--
--   * ĐÚNG 1 BẢNG, lacquan.data, trong schema không mở ra API. RLS bật, không có policy, không cấp quyền cho ai.
--     Đường vào duy nhất là các hàm public.lq_* (security definer, chỉ anon gọi được).
--   * Không dùng Supabase Auth. Máy giữ một mã bí mật 256 bit, bảng chỉ giữ SHA-256 của mã.
--   * Đếm mục được dùng: ngày + mã ngẫu nhiên của máy + tên mục. Không nội dung, không nối với tên hay nickname. Xoá sau 30 ngày.
--
-- Lỗi dự kiến trả về mã, không raise: raise ghi chữ người dùng gõ vào log.
-- Gỡ bỏ: drop schema lacquan cascade; drop các hàm public.lq_*; select cron.unschedule('lacquan_purge').

create schema if not exists lacquan;
revoke all on schema lacquan from public, anon, authenticated;

-- One table, five kinds of rows.
create table if not exists lacquan.data (
  id              uuid primary key default gen_random_uuid(),
  kind            text not null check (kind in ('person', 'link', 'hold', 'use', 'try')),
  at              timestamptz not null default now(),
  -- person: someone who turned friends on. hold: the nickname they had before, kept from others for 90 days (a = owner).
  key_hash        bytea unique,
  name            text check (char_length(name) between 2 and 20),
  nickname        text unique check (nickname ~ '^[a-z][a-z0-9._]{3,19}$'),
  nick_changed_at timestamptz,
  garden_open     boolean,
  bed             text[] check (cardinality(bed) <= 1000 and bed <@ array['F01','F02','F03','F04','F05','F06','F07','F08','F09','F10']),
  -- link: a invited b, or a blocked b. One row for each two people.
  a               uuid references lacquan.data (id) on delete cascade,
  b               uuid references lacquan.data (id) on delete cascade,
  state           text check (state in ('asked', 'friends', 'declined', 'blocked')),
  -- use: this device used this part of the app on this day.
  day             date,
  device          uuid,
  item            text check (item in ('garden', 'jar', 'let-go', 'wheel', 'note', 'breathe', 'mind', 'self-care', 'share', 'friends')),
  -- try: how often one caller tried one thing in one stretch of time. key_hash names all three and cannot be read back.
  tries           int,
  constraint data_shape check (case kind
    when 'person' then num_nonnulls(key_hash, name, nickname, garden_open, bed) = 5 and num_nonnulls(a, b, state, day, device, item, tries) = 0
    when 'link' then num_nonnulls(a, b, state) = 3 and a <> b and num_nonnulls(key_hash, name, nickname, nick_changed_at, garden_open, bed, day, device, item, tries) = 0
    when 'hold' then num_nonnulls(a, nickname) = 2 and num_nonnulls(key_hash, name, nick_changed_at, garden_open, bed, b, state, day, device, item, tries) = 0
    when 'try' then num_nonnulls(key_hash, tries) = 2 and num_nonnulls(name, nickname, nick_changed_at, garden_open, bed, a, b, state, day, device, item) = 0
    else num_nonnulls(day, device, item) = 3 and num_nonnulls(key_hash, name, nickname, nick_changed_at, garden_open, bed, a, b, state, tries) = 0 end)
);
create unique index if not exists data_pair on lacquan.data (least(a, b), greatest(a, b)) where kind = 'link';
create index if not exists data_a on lacquan.data (a) where a is not null;
create index if not exists data_b on lacquan.data (b) where b is not null;
create unique index if not exists data_use on lacquan.data (day, item, device) where kind = 'use';
create index if not exists data_device on lacquan.data (device) where kind = 'use';

alter table lacquan.data enable row level security;
revoke all on lacquan.data from public, anon, authenticated;

-- For the owner, in the SQL editor: select * from lacquan.usage_by_day;
create or replace view lacquan.usage_by_day with (security_invoker = true) as
  select day, item, count(*) as people from lacquan.data where kind = 'use' group by day, item order by day desc, people desc;
revoke all on lacquan.usage_by_day from public, anon, authenticated;

-- ---------- helpers: granted to nobody ----------

-- brand: anywhere. reserved: see the functions. bad: a whole word. bad_nick: the same, only for nicknames.
create or replace function lacquan.words() returns table (word text, kind text) language sql immutable set search_path = '' as $$ values
  ('admin', 'reserved'), ('moderator', 'reserved'), ('support', 'reserved'),
  ('system', 'reserved'), ('official', 'reserved'),
  ('hotro', 'reserved'), ('quantri', 'reserved'),
  ('lacquanlen', 'brand'), ('staypositive', 'brand'),
  ('fuck', 'bad'), ('shit', 'bad'), ('bitch', 'bad'), ('nigger', 'bad'), ('faggot', 'bad'),
  ('đụ', 'bad'), ('địt', 'bad'), ('lồn', 'bad'), ('cặc', 'bad'),
  -- Waiting for the owner's approval. Clear phrases only: syllables such as "lon", "cac", "du", "buoi" are everyday words.
  ('ditme', 'bad_nick'), ('ditmemay', 'bad_nick'), ('ditconme', 'bad_nick'), ('dumemay', 'bad_nick'),
  ('daubuoi', 'bad_nick'), ('concac', 'bad_nick'), ('matlon', 'bad_nick'), ('vailon', 'bad_nick'),
  ('ngulon', 'bad_nick'), ('dkm', 'bad_nick'), ('dcm', 'bad_nick'), ('dmm', 'bad_nick'),
  ('dcmm', 'bad_nick'), ('clmm', 'bad_nick'), ('vcl', 'bad_nick'), ('vkl', 'bad_nick')
$$;

-- Names: the same rules as src/services/nickname.js (docs/specs/1.11.md), plus the stricter ones in docs/specs/3.md.
create or replace function lacquan.has_domain(p text) returns boolean language sql immutable set search_path = '' as $$
  select p ~* '\.(com|net|org|vn|me|io)($|[^a-z0-9_])'
$$;

create or replace function lacquan.digits(p text) returns int language sql immutable set search_path = '' as $$
  -- digits of any script, as \p{Nd} in src/services/nickname.js
  select length(regexp_replace(p collate "und-x-icu", '[^[:digit:]]', '', 'g'))
$$;

-- Null when the text is not a valid display name.
create or replace function lacquan.clean_name(p_raw text) returns text language plpgsql stable set search_path = '' as $$
declare v text; k text;
begin
  if p_raw is null or octet_length(p_raw) > 400 then return null; end if;
  v := btrim(regexp_replace(normalize(p_raw, NFC), '[ \u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]+', ' ', 'g'));
  if char_length(v) not between 2 and 20 then return null; end if;
  -- Control characters, invisible characters, and those that flip the direction of text.
  if v ~ '[\u0001-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0\ufff9-\ufffb\U000e0000-\U000e0fff]' then return null; end if;
  -- Emoji may carry a variation selector, but a name cannot be made of those alone.
  if v !~ '[^ \ufe00-\ufe0f]' then return null; end if;
  -- Look at the plain form, so that full-width or circled letters and digits hide nothing. The name is kept as typed.
  k := normalize(v, NFKC);
  if k ~ '[@<>]' or k ~* 'https?:|www\.' or lacquan.has_domain(k) or lacquan.digits(k) >= 6 then return null; end if;
  if lacquan.name_banned(k) then return null; end if;
  return v;
end $$;

-- Digits that look like letters, read as those letters.
create or replace function lacquan.unleet(p text) returns text language sql immutable set search_path = '' as $$
  select translate(p, '013457', 'oieast')
$$;

-- Only a-z is left: "Hỗ trợ!" gives "hotro".
create or replace function lacquan.letters(p text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(translate(normalize(lower(p collate "und-x-icu"), NFD), 'đ', 'd'), '[^a-z]', '', 'g')
$$;

create or replace function lacquan.name_banned(p text) returns boolean language sql stable set search_path = '' as $$
  select exists (
    select from lacquan.words() w, (select lacquan.letters(p) as a, lacquan.letters(lacquan.unleet(p)) as b) f
    where (w.kind <> 'bad_nick' and w.word = any (regexp_split_to_array(lower(p collate "und-x-icu"), '[ ._-]+')))
      or (w.kind = 'reserved' and w.word in (f.a, f.b))
      or (w.kind = 'brand' and (strpos(f.a, w.word) > 0 or strpos(f.b, w.word) > 0))
  )
$$;

-- Null when the shape is wrong. Reserved words are a separate check, because those answer "taken".
create or replace function lacquan.clean_nick(p_raw text) returns text language plpgsql immutable set search_path = '' as $$
declare v text;
begin
  if p_raw is null or octet_length(p_raw) > 400 then return null; end if;
  v := lower(regexp_replace(regexp_replace(p_raw, '^\s+|\s+$', '', 'g'), '^@', '') collate "C");
  if v !~ '^[a-z][a-z0-9._]{3,19}$' or lacquan.has_domain(v) or lacquan.digits(v) >= 6 then return null; end if;
  return v;
end $$;

create or replace function lacquan.nick_banned(p text) returns boolean language sql stable set search_path = '' as $$
  with f as (select lacquan.letters(p) as a, lacquan.letters(lacquan.unleet(p)) as b)
  select exists (
    select from lacquan.words() w, f
    where w.word in (f.a, f.b)
      or w.word = any (regexp_split_to_array(lacquan.unleet(p), '[._]+'))
      or w.word = any (regexp_split_to_array(p, '[._0-9]+'))
      or ((w.kind = 'brand' or w.word = 'moderator') and (strpos(f.a, w.word) > 0 or strpos(f.b, w.word) > 0))
      or (w.word = 'admin' and (f.a ~ '^admin|admin$' or f.b ~ '^admin|admin$'))
  )
$$;

create or replace function lacquan.nick_free(p_nick text, p_user uuid) returns boolean language sql stable set search_path = '' as $$
  select not exists (select from lacquan.data where nickname = p_nick
    and case kind when 'hold' then a is distinct from p_user and at > now() - interval '90 days' else id is distinct from p_user end)
$$;

-- "taken", with up to 3 nicknames that are valid and free right now.
create or replace function lacquan.taken(p_nick text, p_user uuid) returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_base text := left(regexp_replace(p_nick, '[._0-9]+$', ''), 16); v_try text; v_found text[] := '{}';
begin
  for i in 1..40 loop
    exit when cardinality(v_found) = 3;
    if i = 21 then v_base := 'vuon'; end if;
    v_try := lacquan.clean_nick(v_base || (100 + floor(random() * 9900))::int);
    continue when v_try is null or v_try = any (v_found);
    if not lacquan.nick_banned(v_try) and lacquan.nick_free(v_try, p_user) then v_found := v_found || v_try; end if;
  end loop;
  return jsonb_build_object('code', 'taken', 'suggest', to_jsonb(v_found));
end $$;

create or replace function lacquan.hash(p_key text) returns bytea language sql immutable set search_path = '' as $$
  select case when p_key ~ '^[0-9a-f]{64}$' then sha256(convert_to(p_key, 'UTF8')) end
$$;

-- The caller. Null when the code belongs to nobody.
create or replace function lacquan.who(p_key text) returns uuid language sql stable set search_path = '' as $$
  select id from lacquan.data where kind = 'person' and key_hash = lacquan.hash(p_key)
$$;

-- An unreadable form of the caller's address, only for counting tries; the rows of kind 'try' go after a day.
create or replace function lacquan.address() returns text language plpgsql stable set search_path = '' as $$
declare h json;
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  return md5(coalesce(h ->> 'cf-connecting-ip', trim(split_part(h ->> 'x-forwarded-for', ',', 1)), ''));
exception when others then return md5('');
end $$;

-- False when there were too many tries.
create or replace function lacquan.may(p_what text, p_who text, p_max int, p_seconds int) returns boolean language sql volatile set search_path = '' as $$
  insert into lacquan.data as d (kind, key_hash, tries)
    values ('try', sha256(convert_to(concat_ws('|', p_what, p_who, p_seconds, floor(extract(epoch from now()) / p_seconds)), 'UTF8')), 1)
    on conflict (key_hash) do update set tries = d.tries + 1 returning tries <= p_max
$$;

-- Everything between two people happens one at a time: both rows are locked, always in the same order. False when one is gone.
create or replace function lacquan.lock_two(p_x uuid, p_y uuid) returns boolean language plpgsql volatile set search_path = '' as $$
declare n int;
begin
  perform 1 from lacquan.data where id in (p_x, p_y) and kind = 'person' order by id for update;
  get diagnostics n = row_count;
  return n = 2;
end $$;

create or replace function lacquan.me(p_id uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('code', 'ok', 'profile', jsonb_build_object('name', name, 'nickname', nickname, 'garden_open', garden_open))
  from lacquan.data where id = p_id
$$;

-- Call with both people locked.
create or replace function lacquan.befriend(p_x uuid, p_y uuid) returns boolean language plpgsql volatile set search_path = '' as $$
begin
  if exists (select from unnest(array[p_x, p_y]) as u (id)
    where (select count(*) from lacquan.data f where f.kind = 'link' and f.state = 'friends' and (f.a = u.id or f.b = u.id)) >= 100) then
    return false;
  end if;
  update lacquan.data set state = 'friends', at = now() where kind = 'link' and least(a, b) = least(p_x, p_y) and greatest(a, b) = greatest(p_x, p_y);
  return true;
end $$;

-- The privacy page promises these times. Runs every night.
create or replace function lacquan.purge() returns bigint language sql volatile set search_path = '' as $$
  with gone as (delete from lacquan.data where
      (kind = 'use' and day < (now() at time zone 'Asia/Ho_Chi_Minh')::date - 30)
      or (kind = 'hold' and at < now() - interval '90 days')
      or (kind = 'link' and state = 'declined' and at < now() - interval '30 days')
      or (kind = 'try' and at < now() - interval '1 day')
    returning 1) select count(*) from gone
$$;

-- ---------- called by the app ----------

-- Turns friends on. The same code again gives the same person, so a lost answer does no harm.
create or replace function public.lq_join(p_key text, p_name text, p_nickname text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; v_name text; v_nick text;
begin
  if lacquan.hash(p_key) is null then return '{"code":"no_profile"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended('lacquan:' || p_key, 0)); -- the same press sent twice waits here
  me := lacquan.who(p_key);
  if me is not null then return lacquan.me(me); end if;
  if not lacquan.may('join', lacquan.address(), 60, 3600) then return '{"code":"slow"}'; end if;
  v_name := lacquan.clean_name(p_name); v_nick := lacquan.clean_nick(p_nickname);
  if v_name is null then return '{"code":"bad_name"}'; end if;
  if v_nick is null then return '{"code":"bad_nick"}'; end if;
  if lacquan.nick_banned(v_nick) or not lacquan.nick_free(v_nick, null) then return lacquan.taken(v_nick, null); end if;
  delete from lacquan.data where kind = 'hold' and nickname = v_nick and at <= now() - interval '90 days';
  insert into lacquan.data (kind, key_hash, name, nickname, garden_open, bed)
    values ('person', lacquan.hash(p_key), v_name, v_nick, true, '{}') on conflict do nothing returning id into me;
  if me is null then return lacquan.taken(v_nick, null); end if;
  return lacquan.me(me);
end $$;

-- Both names at once: either everything changes or nothing does.
create or replace function public.lq_rename(p_key text, p_name text, p_nickname text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me lacquan.data; v_name text := lacquan.clean_name(p_name); v_nick text := lacquan.clean_nick(p_nickname); v_next timestamptz;
begin
  select * into me from lacquan.data where id = lacquan.who(p_key) for update;
  if me.id is null then return '{"code":"no_profile"}'; end if;
  if v_name is null then return '{"code":"bad_name"}'; end if;
  if v_nick is null then return '{"code":"bad_nick"}'; end if;
  if not lacquan.may('name', me.id::text, 10, 3600) then return '{"code":"slow"}'; end if;
  if v_nick <> me.nickname then
    v_next := me.nick_changed_at + interval '30 days';
    if v_next > now() then return jsonb_build_object('code', 'wait', 'days', ceil(extract(epoch from v_next - now()) / 86400)::int); end if;
    if lacquan.nick_banned(v_nick) or not lacquan.nick_free(v_nick, me.id) then return lacquan.taken(v_nick, me.id); end if;
    begin
      delete from lacquan.data where kind = 'hold' and nickname = v_nick and (a = me.id or at <= now() - interval '90 days');
      update lacquan.data set nickname = v_nick, nick_changed_at = now() where id = me.id;
      insert into lacquan.data (kind, a, nickname) values ('hold', me.id, me.nickname);
    exception when unique_violation then return lacquan.taken(v_nick, me.id); -- someone was faster
    end;
  end if;
  update lacquan.data set name = v_name where id = me.id;
  return lacquan.me(me.id);
end $$;

-- Never tells what became of an invitation the caller sent.
create or replace function public.lq_state(p_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := lacquan.who(p_key);
begin
  if me is null then return '{"code":"no_profile"}'; end if;
  return lacquan.me(me) || jsonb_build_object('people', coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'nickname', p.nickname, 'state', f.state, 'garden_open', p.garden_open) order by f.state, p.name, p.id)
    from lacquan.data f join lacquan.data p on p.id = case when f.a = me then f.b else f.a end
    where f.kind = 'link' and (f.a = me or f.b = me) and (f.state = 'friends' or (f.state = 'asked' and f.b = me))), '[]'));
end $$;

-- The flowers, or whether friends may look at them. What is null stays as it is.
create or replace function public.lq_garden(p_key text, p_bed text[] default null, p_open boolean default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := lacquan.who(p_key);
begin
  if me is null then return '{"code":"no_profile"}'; end if;
  if cardinality(p_bed) > 1000 or array_ndims(p_bed) > 1 or not p_bed <@ array['F01','F02','F03','F04','F05','F06','F07','F08','F09','F10'] then return '{"code":"bad_bed"}'; end if;
  if not lacquan.may('garden', me::text, 120, 3600) then return '{"code":"slow"}'; end if;
  update lacquan.data set bed = coalesce(p_bed, bed), garden_open = coalesce(p_open, garden_open) where id = me;
  return lacquan.me(me);
end $$;

-- Says "ok" whether or not the nickname exists or has blocked the caller.
create or replace function public.lq_ask(p_key text, p_nickname text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := lacquan.who(p_key); v_nick text := lacquan.clean_nick(p_nickname); v_to uuid; f lacquan.data;
begin
  if me is null then return '{"code":"no_profile"}'; end if;
  if v_nick is null then return '{"code":"bad_nick"}'; end if;
  select id into v_to from lacquan.data where kind = 'person' and nickname = v_nick;
  if v_to = me then return '{"code":"self"}'; end if;
  if not lacquan.may('ask', me::text, 20, 86400) then return '{"code":"slow"}'; end if;
  if v_to is null then return '{"code":"ok"}'; end if;
  if not lacquan.lock_two(me, v_to) then return '{"code":"ok"}'; end if;
  select * into f from lacquan.data where kind = 'link' and least(a, b) = least(me, v_to) and greatest(a, b) = greatest(me, v_to);
  if f.state = 'asked' and f.a = v_to then
    perform lacquan.befriend(me, v_to); -- both asked; when someone is full the invitation simply stays
  elsif f.id is null or (f.state = 'declined' and (f.b = me or f.at <= now() - interval '30 days')) then
    if (select count(*) from lacquan.data x where x.b = v_to and x.kind = 'link' and x.state = 'asked') < 50 then
      delete from lacquan.data where id = f.id;
      insert into lacquan.data (kind, a, b, state) values ('link', me, v_to, 'asked');
    end if;
  end if;
  return '{"code":"ok"}';
end $$;

create or replace function public.lq_answer(p_key text, p_id uuid, p_yes boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := lacquan.who(p_key);
begin
  if me is null then return '{"code":"no_profile"}'; end if;
  if p_yes is null or not lacquan.lock_two(me, p_id) then return '{"code":"none"}'; end if;
  if not exists (select from lacquan.data where kind = 'link' and a = p_id and b = me and state = 'asked') then return '{"code":"none"}'; end if;
  if not p_yes then update lacquan.data set state = 'declined', at = now() where kind = 'link' and a = p_id and b = me;
  elsif not lacquan.befriend(me, p_id) then return '{"code":"full"}'; end if;
  return '{"code":"ok"}';
end $$;

-- Only someone the caller can see in lq_state: a friend, or a person who invited them. Ends the friendship; the other person is not told.
create or replace function public.lq_block(p_key text, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := lacquan.who(p_key);
begin
  if me is null then return '{"code":"no_profile"}'; end if;
  if not lacquan.lock_two(me, p_id) then return '{"code":"none"}'; end if;
  update lacquan.data set a = me, b = p_id, state = 'blocked', at = now()
    where kind = 'link' and ((state = 'friends' and ((a = me and b = p_id) or (a = p_id and b = me))) or (state = 'asked' and a = p_id and b = me));
  if not found then return '{"code":"none"}'; end if;
  return '{"code":"ok"}';
end $$;

create or replace function public.lq_visit(p_key text, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := lacquan.who(p_key); p lacquan.data;
begin
  if me is null then return '{"code":"no_profile"}'; end if;
  select x.* into p from lacquan.data x join lacquan.data f on f.kind = 'link' and f.state = 'friends' and ((f.a = me and f.b = x.id) or (f.a = x.id and f.b = me)) where x.id = p_id;
  if p.id is null then return '{"code":"none"}'; end if;
  if not p.garden_open then return '{"code":"closed"}'; end if;
  return jsonb_build_object('code', 'ok', 'name', p.name, 'bed', to_jsonb(p.bed));
end $$;

-- One row for each device, day and part of the app, however often it is used. Skipped when there is too much.
create or replace function public.lq_log(p_device uuid, p_item text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_day date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if p_device is null or p_item is null or p_item not in ('garden', 'jar', 'let-go', 'wheel', 'note', 'breathe', 'mind', 'self-care', 'share', 'friends') then return '{"code":"bad"}'; end if;
  if not lacquan.may('log', lacquan.address(), 600, 3600) then return '{"code":"slow"}'; end if;
  if (select count(*) from lacquan.data where kind = 'use' and day = v_day) >= 10000 then return '{"code":"slow"}'; end if;
  insert into lacquan.data (kind, day, device, item) values ('use', v_day, p_device, p_item) on conflict do nothing;
  return '{"code":"ok"}';
end $$;

-- Everything about this person and this device goes: friends, invitations and old nicknames follow by themselves.
create or replace function public.lq_delete(p_key text default null, p_device uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  delete from lacquan.data where kind = 'person' and key_hash = lacquan.hash(p_key);
  delete from lacquan.data where kind = 'use' and device = p_device;
  return '{"code":"ok"}';
end $$;

-- ---------- who may call what ----------

revoke all on all functions in schema lacquan from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in
    ('lq_join', 'lq_rename', 'lq_state', 'lq_garden', 'lq_ask', 'lq_answer', 'lq_block', 'lq_visit', 'lq_log', 'lq_delete') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;

-- Every night, 03:30 UTC. The privacy page promises these deletions.
do $$ begin if to_regnamespace('cron') is null then create extension pg_cron; end if; end $$;
select cron.schedule('lacquan_purge', '30 3 * * *', $$select lacquan.purge()$$);
