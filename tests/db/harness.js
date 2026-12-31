// Runs the real SQL (supabase/migrations, the same file as in the bibeli repo) on a throwaway PostgreSQL: unix socket only, own folder in the temp dir, removed at the end.
// No driver: everything goes through psql. PG_BIN changes where the programs are looked for.
import { execFileSync, spawn } from 'node:child_process';
import { chownSync, closeSync, existsSync, mkdtempSync, openSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The newest one installed, 16 or later. Debian and Ubuntu keep each version in a folder of its own.
const HOME = '/usr/lib/postgresql', found = existsSync(HOME) ? Math.max(0, ...readdirSync(HOME).map(Number).filter((n) => n >= 16)) : 0;
const BIN = process.env.PG_BIN || `${HOME}/${found || 16}/bin`;
const MIGRATIONS = fileURLToPath(new URL('../../supabase/migrations/', import.meta.url));
const ROOT = process.getuid?.() === 0;

// PostgreSQL refuses to run as root, so root needs the "postgres" system user.
function systemUser() {
  if (!ROOT) return {};
  const id = (flag) => Number(execFileSync('id', [flag, 'postgres'], { stdio: ['ignore', 'pipe', 'ignore'] }));
  return { uid: id('-u'), gid: id('-g') };
}

// '' when the tests can run, otherwise the reason they cannot.
export function missing() {
  for (const p of ['initdb', 'postgres', 'psql']) if (!existsSync(join(BIN, p))) return `không thấy ${join(BIN, p)}`;
  try { systemUser(); } catch { return 'đang chạy bằng root mà máy không có user "postgres"'; }
  return '';
}

// What the shared project has before our SQL. "postgres" is not a superuser there, so it is not one here.
// anon and authenticated start with every default grant in "public", to prove that the SQL takes them away.
const SUPABASE = `
  create role postgres login createdb createrole bypassrls;
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create role authenticator login noinherit; grant anon, authenticated, service_role to authenticator;`;
const PROJECT = `
  create schema cron; create function cron.schedule(text, text, text) returns bigint language sql as 'select 1::bigint'; grant usage on schema cron to postgres;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges for role postgres in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated, service_role;`;

// The three things our SQL borrows from bibeli, copied from its migrations 0033, 0056 and 0078.
const BIBELI = `
  create table public.db_health (id boolean primary key default true check (id), logging_paused boolean not null default false); insert into public.db_health (id) values (true); alter table public.db_health enable row level security;
  create table public.rate_limit_hits (bucket text not null, identifier text not null, window_start timestamptz not null, count int not null default 0, primary key (bucket, identifier, window_start)); alter table public.rate_limit_hits enable row level security;
  create function public.check_rate_limit(p_bucket text, p_identifier text, p_max int, p_window_seconds int) returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
  declare v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds); v_count int;
  begin
    insert into rate_limit_hits (bucket, identifier, window_start, count) values (p_bucket, p_identifier, v_window, 1)
      on conflict (bucket, identifier, window_start) do update set count = rate_limit_hits.count + 1 returning count into v_count;
    return v_count <= p_max;
  end; $$;
  revoke all on function public.check_rate_limit(text, text, int, int) from public, anon, authenticated;`;

export const lit = (v) => {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v === 'object' && v.sql) return v.sql;
  return `'${String(v).replaceAll("'", "''")}'`;
};
export const bed = (list) => ({ sql: `array[${list.map(lit).join(',')}]::text[]` });

export async function startCluster() {
  const user = systemUser(), dir = mkdtempSync(join(tmpdir(), 'lacquan-pg-')), data = join(dir, 'data'), logFile = join(dir, 'log');
  if (ROOT) chownSync(dir, user.uid, user.gid);
  const env = { PATH: process.env.PATH, LC_ALL: 'C', PGHOST: dir, PGCLIENTENCODING: 'UTF8' };
  // Locale C: the name rules must not depend on the locale of the real server.
  execFileSync(join(BIN, 'initdb'), ['-D', data, '-U', 'super', '--auth=trust', '-E', 'UTF8', '--locale=C', '--no-sync'], { ...user, cwd: dir, env, stdio: 'pipe' });
  const log = openSync(logFile, 'a');
  // Log settings stay at their defaults, because one test reads this log.
  // The shell waits on a pipe from this process. When the pipe closes, by stop() or because the test run died, it stops
  // the server it started and removes the folder. "detached" keeps Ctrl+C from reaching it first.
  const script = '"$0" -D "$1/data" -k "$1" -c listen_addresses= -c fsync=off -c max_connections=60 & cat > /dev/null; kill -INT $!; wait $!; cd /; rm -rf "$1"';
  const server = spawn('/bin/sh', ['-c', script, join(BIN, 'postgres'), dir], { ...user, cwd: dir, env, stdio: ['pipe', log, log], detached: true });
  closeSync(log);
  const gone = new Promise((done) => server.once('exit', done));
  const stop = async () => { server.stdin.end(); await gone; };

  const psql = (role, db) => spawn(join(BIN, 'psql'), ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose', '-U', role, '-d', db], { cwd: '/', env });
  // One connection, one script. Resolves to the output lines, rejects with the PostgreSQL error.
  const run = (role, db, sql) => new Promise((done, fail) => {
    const p = psql(role, db); let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
    p.on('error', fail); p.stdin.on('error', () => {});
    p.on('close', (code) => (code ? fail(new Error(err || `psql ${code}`)) : done(out.split('\n').filter(Boolean))));
    p.stdin.end(sql);
  });

  try {
    for (let i = 0; ; i++) {
      try { await run('super', 'postgres', 'select 1'); break; } catch (e) {
        if (i > 200) throw new Error(`PostgreSQL không khởi động được: ${e.message}\n${readFileSync(logFile, 'utf8')}`);
        await new Promise((r) => setTimeout(r, 50));
      }
    }
    await run('super', 'postgres', SUPABASE);
    await run('super', 'postgres', 'create database base owner postgres');
    await run('super', 'base', PROJECT);
    await run('postgres', 'base', BIBELI);
    for (const f of readdirSync(MIGRATIONS).filter((x) => x.endsWith('.sql')).sort()) await run('postgres', 'base', readFileSync(join(MIGRATIONS, f), 'utf8'));
  } catch (e) { await stop(); throw e; }

  let count = 0;
  // A fresh database for each test.
  async function database() {
    const name = `t${++count}`;
    await run('super', 'postgres', `create database ${name} template base owner postgres`);
    const admin = (sql) => run('super', name, sql);
    // The way PostgREST calls: role anon, named arguments, the visitor's address in a header.
    const login = (role = 'anon', ip = '10.0.0.1') => `set role ${role}; set request.headers = '${JSON.stringify({ 'cf-connecting-ip': ip })}';\n`;
    const call = (fn, args) => `select public.${fn}(${Object.entries(args).map(([k, v]) => `${k} => ${lit(Array.isArray(v) ? bed(v) : v)}`).join(', ')});`;
    const as = (sql, role, ip) => run('authenticator', name, login(role, ip) + sql);
    const rpc = async (fn, args = {}, ip) => JSON.parse((await as(call(fn, args), 'anon', ip)).at(-1));
    const value = async (sql) => (await admin(sql))[0];
    // Many calls on separate connections that all start at the same moment.
    async function together(calls) {
      const at = `select pg_sleep(greatest(0, ${Date.now() / 1000 + 0.35} - extract(epoch from clock_timestamp())));\n`;
      return Promise.all(calls.map(async ([fn, args]) => JSON.parse((await as(at + call(fn, args))).at(-1))));
    }
    // The same call n times, one after another, each in its own transaction.
    const repeat = async (n, fn, args) => (await as(`${call(fn, args)}\n`.repeat(n))).map((l) => JSON.parse(l));
    return { name, admin, as, rpc, value, together, repeat };
  }
  return { database, stop, log: () => readFileSync(logFile, 'utf8') };
}
