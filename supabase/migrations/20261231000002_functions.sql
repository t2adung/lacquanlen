-- Friends: every way into schema "app".
-- These functions run as the table owner, so row level security does NOT protect anything here.
-- Each one takes the caller from auth.uid() and never from a parameter.
-- Expected problems return a code. "raise" would undo the rate limit count, and errors put user text in the log.
-- Lock order, to avoid deadlocks: people, counter, nickname, pair, wallets.

-- ---------- helpers: granted to nobody ----------

create function app.today() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Ho_Chi_Minh')::date
$$;

create function app.rule(p_key text) returns int language sql stable set search_path = '' as $$
  select n from app.rules where key = p_key
$$;

create function app.lock(p_key text) returns void language sql volatile set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended(p_key, 0))
$$;

-- Shared by everything a person does; delete_account takes the exclusive one, so nothing is half written meanwhile.
create function app.lock_person(p_id uuid) returns void language sql volatile set search_path = '' as $$
  select pg_advisory_xact_lock_shared(hashtextextended('person:' || p_id, 0))
$$;

create function app.lock_pair(p_x uuid, p_y uuid) returns void language plpgsql volatile set search_path = '' as $$
begin
  perform app.lock_person(least(p_x, p_y));
  perform app.lock_person(greatest(p_x, p_y));
  perform app.lock('pair:' || least(p_x, p_y) || ':' || greatest(p_x, p_y));
end $$;

create function app.lock_wallets(p_x uuid, p_y uuid) returns void language plpgsql volatile set search_path = '' as $$
begin
  perform 1 from app.wallets where user_id in (p_x, p_y) order by user_id for update;
end $$;

-- The caller. "err" is filled when the call must stop there. A token outlives its account, so look in auth.users too.
create function app.who(p_need_profile boolean, out id uuid, out err jsonb) language plpgsql volatile set search_path = '' as $$
begin
  id := auth.uid();
  if id is null then err := '{"code":"signed_out"}'; return; end if;
  perform app.lock_person(id);
  if not exists (select from auth.users u where u.id = who.id) then
    err := '{"code":"signed_out"}';
  elsif p_need_profile and not exists (select from app.profiles p where p.id = who.id) then
    err := '{"code":"no_profile"}';
  end if;
end $$;

-- False when the limit is reached. A refused try is not counted, so waiting always helps.
create function app.hit(p_user uuid, p_kind text, p_max int, p_window interval, p_day_max int default null)
returns boolean language plpgsql volatile set search_path = '' as $$
begin
  perform app.lock('hit:' || p_user || ':' || p_kind);
  delete from app.hits where ctid = any (array(
    select h.ctid from app.hits h where h.user_id = p_user and h.at < now() - interval '1 day' for update skip locked));
  if (select count(*) from app.hits where user_id = p_user and kind = p_kind and at > now() - p_window) >= p_max then return false; end if;
  if (select count(*) from app.hits where user_id = p_user and kind = p_kind) >= p_day_max then return false; end if;
  insert into app.hits (user_id, kind) values (p_user, p_kind);
  return true;
end $$;

-- The other functions only tidy up after people who come back. The owner runs this one every day, see docs/specs/3.md part 10:
-- the privacy page promises these times. Rows somebody is using are skipped, so it never waits; they go the next day.
create function app.purge_old() returns bigint language sql volatile set search_path = '' as $$
  with hits as (delete from app.hits where ctid = any (array(
      select h.ctid from app.hits h where h.at < now() - interval '1 day' for update skip locked)) returning 1),
    ops as (delete from app.seed_ops where (user_id, id) in (
      select o.user_id, o.id from app.seed_ops o where o.at < now() - interval '30 days' for update skip locked) returning 1),
    holds as (delete from app.nick_holds where nickname in (
      select n.nickname from app.nick_holds n where n.until <= now() for update skip locked) returning 1)
  select (select count(*) from hits) + (select count(*) from ops) + (select count(*) from holds)
$$;

-- Names: the same rules as src/services/nickname.js (docs/specs/1.11.md), plus the stricter ones in docs/specs/3.md.
create function app.has_domain(p text) returns boolean language sql immutable set search_path = '' as $$
  select p ~* '\.(com|net|org|vn|me|io)($|[^a-z0-9_])'
$$;

create function app.digits(p text) returns int language sql immutable set search_path = '' as $$
  -- digits of any script, as \p{Nd} in src/services/nickname.js
  select length(regexp_replace(p collate "und-x-icu", '[^[:digit:]]', '', 'g'))
$$;

-- Null when the text is not a valid display name.
create function app.clean_name(p_raw text) returns text language plpgsql stable set search_path = '' as $$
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
  if k ~ '[@<>]' or k ~* 'https?:|www\.' or app.has_domain(k) or app.digits(k) >= 6 then return null; end if;
  if app.name_banned(k) then return null; end if;
  return v;
end $$;

-- Digits that look like letters, read as those letters.
create function app.unleet(p text) returns text language sql immutable set search_path = '' as $$
  select translate(p, '013457', 'oieast')
$$;

-- Only a-z is left: "Hỗ trợ!" gives "hotro".
create function app.letters(p text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(translate(normalize(lower(p collate "und-x-icu"), NFD), 'đ', 'd'), '[^a-z]', '', 'g')
$$;

create function app.name_banned(p text) returns boolean language sql stable set search_path = '' as $$
  select exists (
    select from app.nick_words w, (select app.letters(p) as a, app.letters(app.unleet(p)) as b) f
    where (w.kind <> 'bad_nick' and w.word = any (regexp_split_to_array(lower(p collate "und-x-icu"), '[ ._-]+')))
      or (w.kind = 'reserved' and w.word in (f.a, f.b))
      or (w.kind = 'brand' and (strpos(f.a, w.word) > 0 or strpos(f.b, w.word) > 0))
  )
$$;

-- Null when the shape is wrong. Reserved words are a separate check, because those answer "taken".
create function app.clean_nick(p_raw text) returns text language plpgsql immutable set search_path = '' as $$
declare v text;
begin
  if p_raw is null or octet_length(p_raw) > 400 then return null; end if;
  v := lower(regexp_replace(regexp_replace(p_raw, '^\s+|\s+$', '', 'g'), '^@', '') collate "C");
  if v !~ '^[a-z][a-z0-9._]{3,19}$' or app.has_domain(v) or app.digits(v) >= 6 then return null; end if;
  return v;
end $$;

create function app.nick_banned(p text) returns boolean language sql stable set search_path = '' as $$
  with f as (select app.letters(p) as a, app.letters(app.unleet(p)) as b)
  select exists (
    select from app.nick_words w, f
    where w.word in (f.a, f.b)
      or w.word = any (regexp_split_to_array(app.unleet(p), '[._]+'))
      or w.word = any (regexp_split_to_array(p, '[._0-9]+'))
      or ((w.kind = 'brand' or w.word = 'moderator') and (strpos(f.a, w.word) > 0 or strpos(f.b, w.word) > 0))
      or (w.word = 'admin' and (f.a ~ '^admin|admin$' or f.b ~ '^admin|admin$'))
  )
$$;

create function app.nick_free(p_nick text, p_user uuid) returns boolean language sql stable set search_path = '' as $$
  select not exists (select from app.profiles where nickname = p_nick and id <> p_user)
    and not exists (select from app.nick_holds where nickname = p_nick and until > now() and user_id <> p_user)
$$;

-- "taken", with up to 3 nicknames that are valid and free right now.
create function app.taken(p_nick text, p_user uuid) returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_base text := left(regexp_replace(p_nick, '[._0-9]+$', ''), 16);
  v_try text;
  v_found text[] := '{}';
begin
  for i in 1..40 loop
    exit when cardinality(v_found) = 3;
    if i = 21 then v_base := 'vuon'; end if;
    v_try := app.clean_nick(v_base || (100 + floor(random() * 9900))::int);
    continue when v_try is null or v_try = any (v_found);
    if not app.nick_banned(v_try) and app.nick_free(v_try, p_user) then v_found := v_found || v_try; end if;
  end loop;
  return jsonb_build_object('code', 'taken', 'suggest', to_jsonb(v_found));
end $$;

create function app.wallet(p_user uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('seeds', seeds, 'day', day, 'jar', jar, 'challenge', challenge, 'ads', ads) from app.wallets where user_id = p_user
$$;

create function app.me(p_user uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('code', 'ok', 'wallet', app.wallet(p_user),
    'profile', jsonb_build_object('id', id, 'name', name, 'nickname', nickname, 'garden_open', garden_open))
  from app.profiles where id = p_user
$$;

-- A later day brings free seeds and fresh limits, once.
create function app.refill(p_user uuid) returns void language sql volatile set search_path = '' as $$
  update app.wallets set day = app.today(), jar = 0, challenge = 0, ads = 0, seeds = seeds + app.rule('dailySeeds')
  where user_id = p_user and day < app.today()
$$;

create function app.are_friends(p_x uuid, p_y uuid) returns boolean language sql stable set search_path = '' as $$
  select exists (select from app.friendships where a = least(p_x, p_y) and b = greatest(p_x, p_y) and state = 'friends')
$$;

-- Call with the pair locked. The wallet locks also stop two pairs from passing the limit together.
create function app.befriend(p_x uuid, p_y uuid) returns boolean language plpgsql volatile set search_path = '' as $$
begin
  perform app.lock_wallets(p_x, p_y);
  if exists (select from unnest(array[p_x, p_y]) as u (id)
    where (select count(*) from app.friendships f where f.state = 'friends' and (f.a = u.id or f.b = u.id)) >= 100) then
    return false;
  end if;
  update app.friendships set state = 'friends', at = now() where a = least(p_x, p_y) and b = greatest(p_x, p_y);
  return true;
end $$;

-- ---------- callable by signed-in people ----------

create function public.create_profile(p_name text, p_nickname text, p_seeds int) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb; v_name text; v_nick text;
begin
  select w.id, w.err into me, stop from app.who(false) w;
  if stop is not null then return stop; end if;
  perform app.lock('hit:' || me || ':profile');
  if exists (select from app.profiles where id = me) then return app.me(me); end if;
  v_name := app.clean_name(p_name);
  if v_name is null then return '{"code":"bad_name"}'; end if;
  v_nick := app.clean_nick(p_nickname);
  if v_nick is null then return '{"code":"bad_nick"}'; end if;
  if not app.hit(me, 'profile', 10, interval '1 hour') then return '{"code":"slow"}'; end if;
  perform app.lock('nick:' || v_nick);
  if app.nick_banned(v_nick) or not app.nick_free(v_nick, me) then return app.taken(v_nick, me); end if;
  delete from app.nick_holds where nickname = v_nick;
  insert into app.profiles (id, name, nickname) values (me, v_name, v_nick) on conflict do nothing;
  if not found then return app.taken(v_nick, me); end if;
  -- The device can claim fewer seeds than a new player gets, never more.
  insert into app.wallets (user_id, seeds, day, gift_day)
    values (me, least(greatest(coalesce(p_seeds, 0), 0), app.rule('startSeeds')), app.today(), app.today());
  insert into app.gardens (user_id) values (me);
  return app.me(me);
end $$;

create function public.check_nickname(p_nickname text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb; v_nick text := app.clean_nick(p_nickname);
begin
  select w.id, w.err into me, stop from app.who(false) w;
  if stop is not null then return stop; end if;
  if v_nick is null then return '{"code":"bad_nick"}'; end if;
  if not app.hit(me, 'check', 20, interval '1 minute', 200) then return '{"code":"slow"}'; end if;
  if app.nick_banned(v_nick) or not app.nick_free(v_nick, me) then return app.taken(v_nick, me); end if;
  return '{"code":"ok"}';
end $$;

create function public.change_name(p_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb; v_name text := app.clean_name(p_name);
begin
  select w.id, w.err into me, stop from app.who(true) w;
  if stop is not null then return stop; end if;
  if v_name is null then return '{"code":"bad_name"}'; end if;
  if not app.hit(me, 'name', 3, interval '1 day') then return '{"code":"slow"}'; end if;
  update app.profiles set name = v_name where id = me;
  return jsonb_build_object('code', 'ok', 'name', v_name);
end $$;

create function public.change_nickname(p_nickname text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb; v_nick text := app.clean_nick(p_nickname); v_old text; v_next timestamptz;
begin
  select w.id, w.err into me, stop from app.who(true) w;
  if stop is not null then return stop; end if;
  if v_nick is null then return '{"code":"bad_nick"}'; end if;
  if not app.hit(me, 'profile', 10, interval '1 hour') then return '{"code":"slow"}'; end if;
  select nickname, nick_changed_at + interval '30 days' into v_old, v_next from app.profiles where id = me;
  if v_old = v_nick then return jsonb_build_object('code', 'ok', 'nickname', v_nick); end if;
  if v_next > now() then
    return jsonb_build_object('code', 'wait', 'days', ceil(extract(epoch from v_next - now()) / 86400)::int);
  end if;
  -- Old and new are both locked, so nobody can take the old one between leaving it and holding it.
  perform app.lock('nick:' || least(v_old collate "C", v_nick));
  perform app.lock('nick:' || greatest(v_old collate "C", v_nick));
  if app.nick_banned(v_nick) or not app.nick_free(v_nick, me) then return app.taken(v_nick, me); end if;
  delete from app.nick_holds where nickname = v_nick;
  update app.profiles set nickname = v_nick, nick_changed_at = now() where id = me;
  insert into app.nick_holds (nickname, user_id, until) values (v_old, me, now() + interval '90 days')
    on conflict (nickname) do update set user_id = excluded.user_id, until = excluded.until;
  return jsonb_build_object('code', 'ok', 'nickname', v_nick);
end $$;

create function public.my_state() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb;
begin
  select w.id, w.err into me, stop from app.who(true) w;
  if stop is not null then return stop; end if;
  perform app.refill(me);
  -- Never tells: other people's seeds, or what became of an invitation the caller sent.
  return app.me(me) || jsonb_build_object(
    'gifts_today', coalesce((select got * app.rule('giftPerFriend') from app.wallets where user_id = me and gift_day = app.today()), 0),
    'people', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', p.id, 'name', p.name, 'nickname', p.nickname, 'state', f.state, 'garden_open', p.garden_open,
          'given_today', exists (select from app.seed_gifts g where g.from_id = me and g.to_id = p.id and g.day = app.today())
        ) order by f.state, p.name, p.id)
      from app.friendships f join app.profiles p on p.id = case when f.a = me then f.b else f.a end
      where (f.a = me or f.b = me) and (f.state = 'friends' or (f.state = 'asked' and f.asked_by <> me))
    ), '[]'));
end $$;

create function public.sync_seeds(p_ops jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid; stop jsonb; w app.wallets;
  v_op jsonb; v_id uuid; v_kind text; v_price int; v_ok boolean; v_oldest timestamptz; v_used int;
  n int := 0;
  v_out jsonb := '{"code":"ok"}';
begin
  select x.id, x.err into me, stop from app.who(true) x;
  if stop is not null then return stop; end if;
  if not app.hit(me, 'sync', 60, interval '1 hour') then return '{"code":"slow"}'; end if;
  if jsonb_typeof(p_ops) = 'array' then
    if jsonb_array_length(p_ops) > 100 then return '{"code":"bad_ops"}'; end if;
  end if;
  perform app.refill(me);
  select * into w from app.wallets where user_id = me for update;
  delete from app.seed_ops where user_id = me and at < now() - interval '30 days';

  for v_op in select e from jsonb_array_elements(case when jsonb_typeof(p_ops) = 'array' then p_ops else '[]' end) with ordinality as x (e, i) order by i limit 20 loop
    v_kind := v_op ->> 'kind';
    v_price := case v_kind when 'plant' then (select price from app.flowers where id = v_op ->> 'flower') when 'spin' then app.rule('spinCost') else 0 end;
    -- Badly shaped: skip it, keep nothing of it.
    if coalesce(v_op ->> 'id', '') !~ '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$'
      or v_kind is null or v_kind not in ('plant', 'spin', 'jar', 'challenge', 'ad') or v_price is null then
      n := n + 1;
      continue;
    end if;
    v_id := (v_op ->> 'id')::uuid;
    if exists (select from app.seed_ops where user_id = me and id = v_id) then n := n + 1; continue; end if;

    v_ok := case v_kind
      when 'jar' then w.jar < app.rule('jarMax')
      when 'challenge' then w.challenge < app.rule('challengeMax')
      when 'ad' then w.ads < app.rule('adMax')
      else w.seeds >= v_price end;

    -- Too many this hour: stop here, so the rest stays queued on the device and nothing is lost.
    if v_kind = 'plant' or (v_kind = 'jar' and v_ok) then
      select count(*), min(at) into v_used, v_oldest from app.seed_ops
        where user_id = me and kind = v_kind and at > now() - interval '1 hour';
      if v_used >= app.rule('hourMax') then
        v_out := jsonb_build_object('code', 'hour', 'wait', greatest(1, ceil(extract(epoch from v_oldest + interval '1 hour' - now())))::int);
        exit;
      end if;
    end if;

    if v_ok then
      insert into app.seed_ops (user_id, id, kind) values (me, v_id, v_kind);
      w.seeds := w.seeds - v_price + case v_kind
        when 'jar' then app.rule('jarReward') when 'challenge' then app.rule('challengeReward') when 'ad' then app.rule('adReward') else 0 end;
      w.jar := w.jar + (v_kind = 'jar')::int;
      w.challenge := w.challenge + (v_kind = 'challenge')::int;
      w.ads := w.ads + (v_kind = 'ad')::int;
    end if;
    n := n + 1;
  end loop;

  update app.wallets set seeds = w.seeds, jar = w.jar, challenge = w.challenge, ads = w.ads where user_id = me;
  return v_out || jsonb_build_object('n', n, 'wallet', app.wallet(me));
end $$;

create function public.save_garden(p_bed text[]) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb;
begin
  select w.id, w.err into me, stop from app.who(true) w;
  if stop is not null then return stop; end if;
  if p_bed is null or cardinality(p_bed) > 1000 or array_ndims(p_bed) > 1
    or not p_bed <@ array['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09', 'F10'] then
    return '{"code":"bad_bed"}';
  end if;
  if not app.hit(me, 'garden', 60, interval '1 hour') then return '{"code":"slow"}'; end if;
  update app.gardens set bed = p_bed, at = now() where user_id = me;
  return '{"code":"ok"}';
end $$;

create function public.set_garden_open(p_open boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb; v_open boolean;
begin
  select w.id, w.err into me, stop from app.who(true) w;
  if stop is not null then return stop; end if;
  update app.profiles set garden_open = coalesce(p_open, garden_open) where id = me returning garden_open into v_open;
  return jsonb_build_object('code', 'ok', 'garden_open', v_open);
end $$;

-- Says "ok" whether or not the nickname exists or has blocked the caller.
create function public.ask_friend(p_nickname text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb; v_nick text := app.clean_nick(p_nickname); v_to uuid; f app.friendships;
begin
  select w.id, w.err into me, stop from app.who(true) w;
  if stop is not null then return stop; end if;
  if v_nick is null then return '{"code":"bad_nick"}'; end if;
  select id into v_to from app.profiles where nickname = v_nick;
  if v_to = me then return '{"code":"self"}'; end if;
  if not app.hit(me, 'ask', 10, interval '1 hour', 20) then return '{"code":"slow"}'; end if;
  if v_to is null then return '{"code":"ok"}'; end if;

  perform app.lock_pair(me, v_to);
  perform app.lock_wallets(me, v_to); -- so that invitations to one person are counted one at a time
  if not exists (select from app.profiles where id = v_to)
    or exists (select from app.blocks where (blocker = me and blocked = v_to) or (blocker = v_to and blocked = me)) then
    return '{"code":"ok"}';
  end if;
  select * into f from app.friendships where a = least(me, v_to) and b = greatest(me, v_to);
  if (f.a is null or f.state = 'declined') and
    (select count(*) from app.friendships x where (x.a = v_to or x.b = v_to) and x.state = 'asked' and x.asked_by <> v_to) >= 50 then
    return '{"code":"ok"}';
  end if;
  if f.a is null then
    insert into app.friendships (a, b, asked_by, state) values (least(me, v_to), greatest(me, v_to), me, 'asked');
  elsif f.state = 'asked' and f.asked_by = v_to then
    perform app.befriend(me, v_to); -- both asked; when someone is full the invitation simply stays
  elsif f.state = 'declined' and (f.asked_by = v_to or f.at <= now() - interval '30 days') then
    update app.friendships set state = 'asked', asked_by = me, at = now() where a = f.a and b = f.b;
  end if;
  return '{"code":"ok"}';
end $$;

create function public.answer_friend(p_id uuid, p_yes boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb;
begin
  select w.id, w.err into me, stop from app.who(true) w;
  if stop is not null then return stop; end if;
  if p_id is null or p_id = me or p_yes is null then return '{"code":"none"}'; end if;
  perform app.lock_pair(me, p_id);
  if not exists (select from app.friendships where a = least(me, p_id) and b = greatest(me, p_id) and state = 'asked' and asked_by = p_id) then
    return '{"code":"none"}';
  end if;
  if not p_yes then
    update app.friendships set state = 'declined', at = now() where a = least(me, p_id) and b = greatest(me, p_id);
  elsif not app.befriend(me, p_id) then
    return '{"code":"full"}';
  end if;
  return '{"code":"ok"}';
end $$;

-- Only someone the caller can see in my_state: a friend, or a person who invited them.
create function public.block_user(p_id uuid, p_report boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb;
begin
  select w.id, w.err into me, stop from app.who(true) w;
  if stop is not null then return stop; end if;
  if not app.hit(me, 'block', 10, interval '1 hour') then return '{"code":"slow"}'; end if;
  if p_id is null or p_id = me then return '{"code":"none"}'; end if;
  perform app.lock_pair(me, p_id);
  delete from app.friendships where a = least(me, p_id) and b = greatest(me, p_id)
    and (state = 'friends' or (state = 'asked' and asked_by = p_id));
  if not found then return '{"code":"none"}'; end if;
  insert into app.blocks (blocker, blocked) values (me, p_id) on conflict do nothing;
  if p_report then
    insert into app.reports (reporter, target, name, nickname) select me, id, name, nickname from app.profiles where id = p_id
      on conflict do nothing;
  end if;
  return '{"code":"ok"}';
end $$;

create function public.give_seed(p_to uuid, p_op uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb; v_ready timestamptz;
begin
  select w.id, w.err into me, stop from app.who(true) w;
  if stop is not null then return stop; end if;
  if p_to is null or p_op is null or p_to = me then return '{"code":"none"}'; end if;
  perform app.lock_pair(me, p_to);
  perform app.lock_wallets(me, p_to);

  if exists (select from app.seed_gifts where from_id = me and op = p_op) then
    return jsonb_build_object('code', 'ok', 'wallet', app.wallet(me));
  end if;
  if not app.are_friends(me, p_to) then return '{"code":"none"}'; end if;
  select created_at + app.rule('giftMinDays') * interval '24 hours' into v_ready from app.profiles where id = me;
  if v_ready > now() then
    return jsonb_build_object('code', 'new', 'days', ceil(extract(epoch from v_ready - now()) / 86400)::int);
  end if;
  if exists (select from app.seed_gifts where from_id = me and to_id = p_to and day = app.today()) then return '{"code":"already"}'; end if;
  update app.wallets set gift_day = app.today(), given = 0, got = 0 where user_id in (me, p_to) and gift_day < app.today();
  if (select given from app.wallets where user_id = me) >= app.rule('giftGiveMax') then return '{"code":"give_max"}'; end if;
  if (select got from app.wallets where user_id = p_to) >= app.rule('giftReceiveMax') then return '{"code":"receive_max"}'; end if;
  if (select seeds from app.wallets where user_id = me) < app.rule('giftCost') then return '{"code":"no_seeds"}'; end if;

  insert into app.seed_gifts (from_id, to_id, day, op) values (me, p_to, app.today(), p_op);
  update app.wallets set seeds = seeds - app.rule('giftCost'), given = given + 1 where user_id = me;
  update app.wallets set seeds = seeds + app.rule('giftPerFriend'), got = got + 1 where user_id = p_to;
  return jsonb_build_object('code', 'ok', 'wallet', app.wallet(me));
end $$;

create function public.visit_garden(p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid; stop jsonb; v_open boolean; v_name text; v_bed text[];
begin
  select w.id, w.err into me, stop from app.who(true) w;
  if stop is not null then return stop; end if;
  if p_id is null or not app.are_friends(me, p_id) then return '{"code":"none"}'; end if;
  select p.garden_open, p.name, g.bed into v_open, v_name, v_bed from app.profiles p join app.gardens g on g.user_id = p.id where p.id = p_id;
  if not found then return '{"code":"none"}'; end if;
  if not v_open then return '{"code":"closed"}'; end if;
  return jsonb_build_object('code', 'ok', 'name', v_name, 'bed', to_jsonb(v_bed));
end $$;

-- Every table points at auth.users, directly or through app.profiles, with "on delete cascade".
create function public.delete_account() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return '{"code":"signed_out"}'; end if;
  perform app.lock('person:' || me);
  delete from auth.users where id = me;
  if not found then return '{"code":"signed_out"}'; end if;
  return '{"code":"ok"}';
end $$;

-- ---------- who may call what ----------

revoke execute on all functions in schema app from public, anon, authenticated;

revoke execute on function
  public.create_profile(text, text, int), public.check_nickname(text), public.change_name(text), public.change_nickname(text),
  public.my_state(), public.sync_seeds(jsonb), public.save_garden(text[]), public.set_garden_open(boolean),
  public.ask_friend(text), public.answer_friend(uuid, boolean), public.block_user(uuid, boolean),
  public.give_seed(uuid, uuid), public.visit_garden(uuid), public.delete_account()
from public, anon, authenticated;

grant execute on function
  public.create_profile(text, text, int), public.check_nickname(text), public.change_name(text), public.change_nickname(text),
  public.my_state(), public.sync_seeds(jsonb), public.save_garden(text[]), public.set_garden_open(boolean),
  public.ask_friend(text), public.answer_friend(uuid, boolean), public.block_user(uuid, boolean),
  public.give_seed(uuid, uuid), public.visit_garden(uuid), public.delete_account()
to authenticated;
