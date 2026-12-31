// Friends: the only place that talks to the server (docs/specs/3.md). Nothing here runs, and the library is not fetched, until the visitor has turned friends on.
// Every call answers with a code from supabase/migrations/20261231000002_functions.sql, plus 'net' when no usable answer came back.
import { reactive, watch } from 'vue';
import { FRIENDS, heard, store, ui, linked, socialOn, start, toast, uuid, wipe } from '../store.js';
import { i18n } from '../i18n/index.js';
import { RULES, owed } from './economy.js'; import { config } from './config.js'; import { modelOf } from './flowers.js'; import { cleanName, cleanNick } from './nickname.js';
import { captchaToken } from './captcha.js'; import { logEvent } from './log.js';

export const on = socialOn;
const disk = {
  getItem: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  setItem: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage is off */ } },
  removeItem: (k) => { try { localStorage.removeItem(k); } catch { /* storage is off */ } },
};
// In memory only: the list of friends is never written to disk. net: the last answer about the list arrived.
const nobody = () => ({ people: [], gifts: 0, open: true, known: false, net: true });
export const circle = reactive(nobody());

// The library throws the sign-in away, and the account with it, after any refusal to renew it: a wrong key, a proxy, a paused project.
// Only these codes mean that the sign-in is really over. Everything else is passed on as "try again later".
const OVER = ['refresh_token_not_found', 'refresh_token_already_used', 'session_not_found', 'session_expired', 'user_not_found'];
async function send(url, o) {
  const r = await fetch(url, { ...o, signal: o?.signal ?? AbortSignal.timeout(15000) });
  if (r.ok || !String(url).includes('/auth/v1/token')) return r;
  const why = await r.clone().json().catch(() => null);
  return OVER.includes(why?.error_code) || OVER.includes(why?.code) ? r : new Response('{}', { status: 503 });
}
let client = null;
async function connect() {
  if (navigator.onLine === false) throw new Error('offline');
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, { global: { fetch: send }, auth: { storageKey: FRIENDS, storage: disk, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false } }));
  try { return await client; } catch (e) { client = null; logEvent({ event: 'library', code: 'net' }); throw e; }
}
// Reads the sign-in and renews it when it is old. One tab at a time: a renewal code works once, so two tabs using the same one would lose the account.
// The library keeps trying for half a minute; the visitor hears "no connection" after 8 seconds, and the next call finds the result.
async function signIn(c, how = 'getSession') {
  const work = () => c.auth[how](), p = navigator.locks ? navigator.locks.request(FRIENDS, work) : work(); let timer = 0;
  try { return await Promise.race([p, new Promise((_, no) => { timer = setTimeout(() => no(new Error('slow')), 8000); })]); } finally { clearTimeout(timer); p.catch(() => {}); }
}
async function call(fn, args) {
  const began = Date.now(); let status = 0;
  try {
    const c = await connect(), { data: { session }, error } = await signIn(c);
    if (session) {
      let r = await c.rpc(fn, args);
      if (r.status === 401 && !(await signIn(c, 'refreshSession')).error) r = await c.rpc(fn, args); // this device's clock is wrong
      if (!r.error && typeof r.data?.code === 'string') return r.data;
      status = r.status;
    } else if (!error) return { code: 'signed_out', here: true }; // here: this device lost its sign-in, the server was not asked
  } catch { /* no connection: told below */ }
  logEvent({ event: fn, code: 'net', status, ms: Date.now() - began });
  return { code: 'net' };
}
// One at a time, so answers about seeds are used in the order the server gave them.
let line = Promise.resolve();
const alone = (job) => { const p = line.then(job); line = p.catch(() => {}); return p; };

const priceOf = (id) => config.value.flowers.find((f) => f.id === id)?.price ?? 1;
// The server's wallet, plus what it has not heard of yet, plus the seeds that only this device knows.
function settle(w, first) {
  const s = store.social, due = owed(s.ops, priceOf), later = w.day > store.wallet.day;
  Object.assign(store.wallet, { day: w.day, seeds: Math.max(0, w.seeds + due.seeds) + s.old, jar: w.jar + due.jar, challenge: w.challenge + due.challenge, ads: w.ads + due.ads });
  if (later) gifts.clear();
  if (later && !first) { ui.out = false; toast(i18n.global.t('newDay')); }
}
// The account is out of reach for good. Everything on this device stays, and friends can be turned on again.
function lost(r) {
  if (!['signed_out', 'no_profile'].includes(r.code)) return false;
  if (r.code === 'signed_out') disk.removeItem(FRIENDS);
  if (store.social) { store.social = null; toast(i18n.global.t('lostLink')); }
  return true;
}
const ask = async (fn, args) => { if (!linked()) return { code: 'off' }; const r = await call(fn, args); return linked() ? (lost(r), r) : { code: 'off' }; };

// A gift keeps its number until the server has answered, so sending it again never takes a second seed. The number is good for one day.
const gifts = new Map(), serverDay = () => new Date(Date.now() + 25200000).toISOString().slice(0, 10); // Vietnamese time
let timer = 0, due = Infinity, wake = 0; // due: when the timer rings; wake: the server said to wait until then
function quiet() { clearTimeout(timer); due = Infinity; }
function again(ms) { const at = Date.now() + ms; if (at < due) { quiet(); due = at; timer = setTimeout(() => { due = Infinity; catchUp(); }, ms); } }
// Resolves to true when nothing is left to send, otherwise to the reason.
export const flush = () => alone(async () => {
  while (linked()?.ops.length && Date.now() >= wake) {
    const sent = store.social.ops.slice(0, 20).map((o) => ({ ...o })), r = await ask('sync_seeds', { p_ops: sent });
    if (!linked()) return 'off';
    if (r.wallet) { const done = new Set(sent.slice(0, r.n).map((o) => o.id)); store.social.ops = store.social.ops.filter((o) => !done.has(o.id)); settle(r.wallet); }
    if (r.code === 'ok' && r.n) continue;
    const ms = r.code === 'hour' ? r.wait * 1000 + 1000 : r.code === 'net' ? 60000 : 600000;
    if (r.code !== 'net') wake = Date.now() + ms;
    again(ms); return r.code === 'net' ? 'net' : 'later';
  }
  if (linked()?.ops.length) { again(wake - Date.now()); return 'later'; }
  return true;
});
// Flower codes only, whatever is in the saved copy. The count of gardens and flowers says whether anything is new.
const mark = () => `${store.past.length}:${store.bed.length}`;
export const saveGarden = () => alone(async () => {
  if (!linked() || store.social.kept === mark()) return;
  const now = mark(), r = await ask('save_garden', { p_bed: store.bed.map((id) => `F${String(modelOf(id) + 1).padStart(2, '0')}`) });
  if (!linked()) return;
  if (r.code === 'ok' || r.code === 'bad_bed') store.social.kept = now; else again(r.code === 'net' ? 60000 : 600000);
});
function catchUp() { flush(); saveGarden(); }

// What was sent but never answered may already be in the server's wallet. So the queue goes first, and while anything is left in it only the list is used.
export const refresh = () => { flush(); return alone(async () => {
  const had = store.wallet.seeds, r = await ask('my_state');
  if (r.code !== 'ok') { circle.net = r.code !== 'net'; return r; }
  if (!store.social.ops.length && store.wallet.seeds === had) settle(r.wallet); // another tab may have used seeds, and told the server, meanwhile
  for (const p of r.people) if (p.given_today) gifts.delete(p.id);
  Object.assign(circle, { people: r.people, gifts: r.gifts_today, open: r.profile.garden_open, known: true, net: true });
  if (store.name !== r.profile.name || store.nick !== r.profile.nickname) Object.assign(store, { name: r.profile.name, nick: r.profile.nickname }); // a change whose answer never arrived
  return r;
}); };
const shaped = (nick) => /^[a-z][a-z0-9._]{3,19}$/.test(cleanNick(nick)); // anything else never leaves this device
// Half a surrogate pair cannot be stored, and the error would put the name in the server's log.
const nameOf = (x) => cleanName(x).replace(/\p{Cs}/gu, '');

// A sign-in this browser cannot keep would leave an account behind that nobody can reach. The trial is as long as a real one.
function keeps() { const trial = 'x'.repeat(4000); disk.setItem(FRIENDS, trial); const ok = disk.getItem(FRIENDS) === trial; disk.removeItem(FRIENDS); return ok; }
// Seeds spent and earned since the server was first asked: the old ones pay first, the rest is queued. Nothing is given back or taken twice.
function carry(seeds) {
  const cost = (o) => -owed([o], priceOf).seeds; let old = Math.max(0, store.wallet.seeds - owed(heard.ops, priceOf).seeds - seeds);
  const ops = heard.ops.filter((o) => { const n = cost(o); if (n <= 0 || old < n) return true; old -= n; return false; });
  return { old, ops, kept: '' };
}
export async function turnOn(nick) { ui.joining = true; try { return await join(nick); } finally { ui.joining = false; } }
const join = (nick) => alone(async () => {
  if (linked()) return { code: 'ok' };
  if (!shaped(nick)) return { code: 'bad_nick' };
  let r;
  for (const last of [false, true]) {
    try {
      const c = await connect(), { auth } = c, { data, error } = await signIn(c);
      if (error) return { code: 'net' };
      if (!data.session) {
        if (!keeps()) return { code: 'store' };
        let captcha; try { captcha = await captchaToken(); } catch { logEvent({ event: 'captcha', code: 'refused' }); return { code: 'refused' }; }
        const { error: no } = await auth.signInAnonymously({ options: { captchaToken: captcha } });
        if (no) { const code = no.status >= 400 && no.status < 500 ? 'refused' : 'net'; logEvent({ event: 'signin', code, status: no.status }); return { code }; }
      }
    } catch { return { code: 'net' }; }
    heard.ops ??= [];
    r = await call('create_profile', { p_name: nameOf(store.name), p_nickname: cleanNick(nick), p_seeds: Math.min(store.wallet.seeds, RULES.startSeeds) });
    if (r.code !== 'signed_out' || last) break;
    disk.removeItem(FRIENDS); // the sign-in of an account that no longer exists: start over, once
  }
  if (r.code === 'net') return r; // it may have worked, so keep noting
  if (r.code !== 'ok') { heard.ops = null; return r; }
  if (linked()) { heard.ops = null; return { code: 'off' }; } // turned on in another tab meanwhile
  if (!store.ready) { heard.ops = null; if (['ok', 'signed_out'].includes((await call('delete_account')).code)) disk.removeItem(FRIENDS); return { code: 'off' }; } // wiped in another tab meanwhile
  const social = carry(r.wallet.seeds); heard.ops = null;
  Object.assign(store, { name: r.profile.name, nick: r.profile.nickname, social });
  settle(r.wallet, true); circle.open = r.profile.garden_open;
  opened = true; saveGarden(); refresh();
  return { code: 'ok' };
});

const act = (fn, args, then) => alone(async () => { const r = await ask(fn, args); if (r.code === 'ok') then?.(r); return r; });
const drop = (id) => { circle.people = circle.people.filter((p) => p.id !== id); };
export const invite = async (nick) => { if (!shaped(nick)) return { code: 'bad_nick' }; const r = await act('ask_friend', { p_nickname: cleanNick(nick) }); if (r.code === 'ok') refresh(); return r; };
export const setOpen = (open) => act('set_garden_open', { p_open: open }, (r) => { circle.open = r.garden_open; });
export async function answer(id, yes) { const r = await act('answer_friend', { p_id: id, p_yes: yes }, () => { if (!yes) drop(id); });
  if (yes && ['ok', 'none'].includes(r.code)) await refresh();
  if (r.code !== 'none') return r;
  if (yes && circle.people.some((p) => p.id === id && p.state === 'friends')) return { code: 'ok' }; // the first press had worked, only its answer was lost
  drop(id); return r;
}
export async function block(id, report) { const r = await act('block_user', { p_id: id, p_report: report }, () => drop(id)); if (r.code === 'none') drop(id); return r; }
export const visit = (id) => act('visit_garden', { p_id: id });

export async function give(id) {
  const sent = await flush(); if (sent !== true) return { code: sent };
  return alone(async () => {
    const day = serverDay(), was = gifts.get(id), op = was?.day === day ? was.op : uuid(); gifts.set(id, { op, day });
    const r = await ask('give_seed', { p_to: id, p_op: op }), p = circle.people.find((x) => x.id === id);
    if (r.code !== 'net') gifts.delete(id);
    if (r.code === 'ok') settle(r.wallet);
    if (p && ['ok', 'already'].includes(r.code)) p.given_today = true;
    if (r.code === 'none') drop(id);
    return r.code === 'no_seeds' && store.social.old ? { code: 'old' } : r;
  });
}
// What to say after giving a seed, as a function, so it changes with the language. Used by the list of friends and by a friend's garden.
export const giftSay = (t, r, x) => () => ({ ok: () => t('gave', { x }), already: () => t('giveAlready', { x }), new: () => t('giveNew', { n: r.days }, r.days), give_max: () => t('giveMax'), receive_max: () => t('giveFull', { x }), no_seeds: () => t('giveNone'), old: () => t('oldSeeds'), later: () => t('giveLater'), none: () => t('personGone') }[r.code] || (() => t('noNet')))();
// The nickname first, because it is the one that can be refused. Nothing changes here before the server agrees.
export const rename = (name, nick) => alone(async () => {
  const now = { name: store.name, nick: store.nick }; let r = { code: 'ok' };
  if (!shaped(nick)) return { code: 'bad_nick' };
  if (cleanNick(nick) !== now.nick) { r = await ask('change_nickname', { p_nickname: cleanNick(nick) }); if (r.code !== 'ok') return r; now.nick = r.nickname; }
  if (nameOf(name) !== now.name) { r = await ask('change_name', { p_name: nameOf(name) }); if (r.code === 'ok') now.name = r.name; }
  if (linked()) start(now.name, now.nick);
  return r;
});
// The server goes first: without a sign-in nobody could delete that part any more. Also when an account was made but friends never got turned on.
export const erase = () => alone(async () => {
  if (on && (store.social || disk.getItem(FRIENDS))) {
    const r = await call('delete_account');
    if (r.here && store.social) { lost(r); return 'lost'; }
    if (!['ok', 'signed_out'].includes(r.code)) return 'net';
    disk.removeItem(FRIENDS);
  }
  wipe(); return 'ok';
});

// Asks again when a new day has begun on the server. Every 10 minutes at most, in case this device's clock is ahead.
let asked = 0, opened = false;
function daily() {
  if (!linked() || Date.now() - asked < 600000 || serverDay() <= store.wallet.day) return;
  asked = Date.now(); refresh();
}
const open = () => { if (linked()) { refresh(); saveGarden(); } };
export function tick() { if (opened) daily(); else { opened = true; open(); } }

if (on) {
  globalThis.addEventListener?.('online', open);
  let soon = 0, bed = 0;
  watch(() => ui.acts, () => { if (!linked()) return; clearTimeout(soon); soon = setTimeout(flush, 1000); clearTimeout(bed); bed = setTimeout(saveGarden, 5000); });
  watch(() => !!store.social, (is) => { if (!is) { Object.assign(circle, nobody()); gifts.clear(); quiet(); wake = 0; } }, { flush: 'sync' });
}
