-- Friends: schema, tables, rules. Run before 20261231000002_functions.sql.
-- Nobody reads these tables through the API: schema "app" is not exposed, no role has a grant,
-- and every table has row level security with no policy. The only way in is the functions in the next file.

-- New functions must not be open to everyone. The first line is needed: "in schema" cannot remove PUBLIC's default.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

create schema app;
revoke all on schema app from public, anon, authenticated;

-- Copied from "economy" and "flowers" in server/config.json. tests/db compares them.
create table app.rules (key text primary key, n int not null check (n >= 0));
insert into app.rules (key, n) values
  ('startSeeds', 10), ('dailySeeds', 5), ('spinCost', 1),
  ('jarReward', 1), ('jarMax', 3), ('challengeReward', 2), ('challengeMax', 3), ('adReward', 5), ('adMax', 2),
  ('giftCost', 1), ('giftPerFriend', 1), ('giftGiveMax', 3), ('giftReceiveMax', 3), ('giftMinDays', 3),
  ('hourMax', 10);

create table app.flowers (id text primary key, price int not null check (price >= 0));
insert into app.flowers (id, price) values
  ('F01', 1), ('F02', 1), ('F03', 1), ('F04', 1), ('F05', 1), ('F06', 1), ('F07', 1), ('F08', 1), ('F09', 1), ('F10', 1);

create table app.nick_words (
  word text not null,
  lang text not null check (lang in ('vi', 'en')),
  kind text not null check (kind in ('reserved', 'bad')),
  primary key (word, lang)
);
insert into app.nick_words (word, lang, kind) values
  ('admin', 'en', 'reserved'), ('moderator', 'en', 'reserved'), ('support', 'en', 'reserved'),
  ('system', 'en', 'reserved'), ('official', 'en', 'reserved'), ('staypositive', 'en', 'reserved'),
  ('hotro', 'vi', 'reserved'), ('quantri', 'vi', 'reserved'), ('lacquanlen', 'vi', 'reserved'),
  ('fuck', 'en', 'bad'), ('shit', 'en', 'bad'), ('bitch', 'en', 'bad'), ('nigger', 'en', 'bad'), ('faggot', 'en', 'bad'),
  ('đụ', 'vi', 'bad'), ('địt', 'vi', 'bad'), ('lồn', 'vi', 'bad'), ('cặc', 'vi', 'bad');

create table app.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 20),
  nickname text not null unique check (nickname ~ '^[a-z][a-z0-9._]{3,19}$'),
  created_at timestamptz not null default now(),
  nick_changed_at timestamptz,
  garden_open boolean not null default true
);

create table app.nick_holds (
  nickname text primary key,
  user_id uuid not null references app.profiles (id) on delete cascade,
  until timestamptz not null
);
create index on app.nick_holds (user_id);

create table app.wallets (
  user_id uuid primary key references app.profiles (id) on delete cascade,
  seeds int not null check (seeds >= 0),
  day date not null,
  jar int not null default 0 check (jar >= 0),
  challenge int not null default 0 check (challenge >= 0),
  ads int not null default 0 check (ads >= 0)
);

create table app.seed_ops (
  user_id uuid not null references app.profiles (id) on delete cascade,
  id uuid not null,
  kind text not null check (kind in ('plant', 'spin', 'jar', 'challenge', 'ad')),
  ok boolean not null,
  at timestamptz not null default now(),
  primary key (user_id, id)
);
create index on app.seed_ops (user_id, kind, at);

create table app.friendships (
  a uuid not null references app.profiles (id) on delete cascade,
  b uuid not null references app.profiles (id) on delete cascade,
  asked_by uuid not null,
  state text not null check (state in ('asked', 'friends', 'declined')),
  at timestamptz not null default now(),
  primary key (a, b),
  check (a < b),
  check (asked_by in (a, b))
);
create index on app.friendships (b);

create table app.blocks (
  blocker uuid not null references app.profiles (id) on delete cascade,
  blocked uuid not null references app.profiles (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index on app.blocks (blocked);

create table app.seed_gifts (
  from_id uuid not null references app.profiles (id) on delete cascade,
  to_id uuid not null references app.profiles (id) on delete cascade,
  day date not null,
  op uuid not null,
  at timestamptz not null default now(),
  primary key (from_id, to_id, day),
  unique (from_id, op),
  check (from_id <> to_id)
);
create index on app.seed_gifts (to_id, day);

create table app.gardens (
  user_id uuid primary key references app.profiles (id) on delete cascade,
  bed text[] not null default '{}' check (
    cardinality(bed) <= 1000
    and bed <@ array['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09', 'F10']
  ),
  at timestamptz not null default now()
);

create table app.reports (
  reporter uuid not null references app.profiles (id) on delete cascade,
  target uuid not null references app.profiles (id) on delete cascade,
  name text not null,
  nickname text not null,
  at timestamptz not null default now(),
  primary key (reporter, target),
  check (reporter <> target)
);
create index on app.reports (target);

-- Counts tries. Points at auth.users because people check nicknames before they have a profile.
create table app.hits (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  at timestamptz not null default now()
);
create index on app.hits (user_id, kind, at);

alter table app.rules enable row level security;
alter table app.flowers enable row level security;
alter table app.nick_words enable row level security;
alter table app.profiles enable row level security;
alter table app.nick_holds enable row level security;
alter table app.wallets enable row level security;
alter table app.seed_ops enable row level security;
alter table app.friendships enable row level security;
alter table app.blocks enable row level security;
alter table app.seed_gifts enable row level security;
alter table app.gardens enable row level security;
alter table app.reports enable row level security;
alter table app.hits enable row level security;

revoke all on all tables in schema app from public, anon, authenticated;
