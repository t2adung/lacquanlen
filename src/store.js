import { computed, nextTick, reactive, watch } from 'vue';
import { localDay, newWallet, refill, spend, earn, hold, RULES } from './services/economy.js';
import { showRewarded } from './services/ads.js'; import { used } from './services/usage.js';
import { levelOf, migrate } from './services/flowers.js'; import { splitNames, cleanName, cleanNick } from './services/nickname.js'; import { config } from './services/config.js'; import { isTurn, noTurn } from './services/wheel.js'; import { change, choose, i18n } from './i18n/index.js';

const KEY = 'lacquan.v2', OLD = 'lacquan.v1';
// Friends and counting exist only in a build that knows a server (docs/specs/3.md). `social` stays null until the visitor turns friends on:
// key: the secret code that stands for this person; on: the server has said yes; kept: which garden it has; sent: nicknames invited from here, still waiting.
// usage: a random number for this device, and which parts of the app were counted today (services/usage.js).
export const socialOn = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_KEY);
const fresh = () => ({ v: 2, lang: choose('', ''), ready: false, name: '', nick: '', wallet: newWallet(localDay()), flowers: {}, level: 1, bed: [], past: [], jar: [], noteDay: '', note: Math.floor(Math.random() * 1000), deck: [], turn: noTurn(), social: null, usage: { id: '', day: '', items: [] }, voice: false, music: true, alerts: { daily: false, rest: false, time: '08:00', sent: {} } });
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; /* broken, or storage is off */ } };
let known = null; // the saved text this tab last wrote or took in
const save = (s) => { try { const text = JSON.stringify(s); localStorage.setItem(KEY, text); known = text; return true; } catch { return false; /* private mode: play on without saving */ } };
const dropOld = () => { try { localStorage.removeItem(OLD); } catch { /* storage is off */ } };
const whole = (s) => s?.v === 2 && Number.isInteger(s.level) && s.level > 0 && s.flowers && typeof s.flowers === 'object' && Array.isArray(s.bed) && Array.isArray(s.past);
// Fills in anything missing or damaged, field by field, so one bad value never breaks a screen.
const list = (v, ok) => (Array.isArray(v) ? v.filter(ok) : []);
function mend(s) {
  const f = fresh(), out = { ...f };
  for (const k in s) if (!(k in f) || (typeof s[k] === typeof f[k] && s[k] !== null && Array.isArray(s[k]) === Array.isArray(f[k]))) out[k] = s[k];
  out.wallet = { ...f.wallet, ...out.wallet };
  for (const k of ['seeds', 'jar', 'challenge', 'ads']) if (!(Number.isInteger(out.wallet[k]) && out.wallet[k] >= 0)) out.wallet[k] = f.wallet[k];
  if (!/^\d{4}-\d\d-\d\d$/.test(out.wallet.day)) out.wallet.day = f.wallet.day;
  out.alerts = { ...f.alerts, ...out.alerts }; out.alerts.sent = { ...out.alerts.sent };
  out.jar = list(out.jar, (n) => typeof n?.t === 'string' && !Number.isNaN(Date.parse(n.d)));
  if (!isTurn(out.turn)) out.turn = f.turn;
  if (out.social) { const { key, on, kept, sent } = out.social; out.social = /^[0-9a-f]{64}$/.test(key) ? { key, on: on === true, kept: typeof kept === 'string' ? kept : '', sent: (Array.isArray(sent) ? sent : []).filter((x) => typeof x?.nick === 'string' && Number.isFinite(x.at)).slice(0, 50).map(({ nick, at }) => ({ nick, at })) } : null; }
  { const { id, day, items } = out.usage; out.usage = { id: /^[0-9a-f-]{36}$/.test(id) ? id : '', day: typeof day === 'string' ? day : '', items: list(items, (x) => typeof x === 'string') }; }
  out.past = list(out.past, (p) => Array.isArray(p?.bed));
  return splitNames(out);
}
// The v1 copy stays until a later visit has read v2 safely.
function load() {
  const s = read(KEY); if (whole(s)) { known = localStorage.getItem(KEY); dropOld(); const next = mend(s); if ('tag' in s || next.name !== s.name || next.nick !== s.nick) save(next); return next; }
  const old = read(OLD); if (old?.v !== 1) return fresh();
  const next = mend(migrate(old, config.value.flowers)); 
  // No room for both copies: v2 takes the place of v1, or v1 goes back if even that fails.
  if (!save(next)) { try { const text = localStorage.getItem(OLD); dropOld(); if (!save(next)) localStorage.setItem(OLD, text); } catch { /* storage is off */ } }
  return next;
}
export const store = reactive(load());
export const canSave = () => save(store);
// Short-lived things: never written to disk.
export const ui = reactive({ visit: null, view: 'home', out: false, gift: false, note: false, toast: '', calm: false, pick: '', draft: { jar: '', garden: '', name: '', nick: '', own: false } });
const dropNames = () => Object.assign(ui.draft, { name: '', nick: '', own: false });
const dropDrafts = () => { ui.pick = ''; ui.visit = null; Object.assign(ui.draft, { jar: '', garden: '' }); dropNames(); };

let mute = false, erased = false;
watch(store, () => { if (!mute) save(store); }, { deep: true });
// Names signed up, changed or wiped, here or in another tab: half-typed ones are out of date. A wipe takes every half-typed word.
watch(() => [store.ready, store.name, store.nick].join('|'), () => (store.ready ? dropNames() : dropDrafts()), { flush: 'sync' });
watch(config, (c) => { store.level = levelOf(store.flowers, c.flowers, store.level); });
function adopt() {
  const s = read(KEY); if (!whole(s)) return;
  try { known = localStorage.getItem(KEY); } catch { /* storage is off */ }
  mute = true; Object.assign(store, mend(s)); nextTick(() => { mute = false; });
}
// Runs a change to seeds, flowers, notes or the wheel in one tab at a time, on the newest saved copy, and saves before the next tab's turn.
// Without this, two tabs changing things at the same moment each save their own copy, and the last one wipes out the other's change.
// A copy this tab could not save (storage full or off) is kept: it only takes in text that somebody else wrote.
// The turn is held a little longer than the change: tabs can be separate processes, and the saved copy reaches the next one a moment after the lock does.
const SETTLE = 100;
export async function alone(job) {
  const work = async () => {
    await nextTick(); let text = null; try { text = localStorage.getItem(KEY); } catch { /* storage is off */ }
    if (text && text !== known) { adopt(); await nextTick(); }
    const r = job(); await nextTick(); return r;
  };
  const locks = globalThis.navigator?.locks; // missing in old browsers and on pages without https
  if (!locks) return work();
  return new Promise((ok, no) => { locks.request(KEY, async () => { try { ok(await work()); } catch (e) { no(e); } await new Promise((r) => setTimeout(r, SETTLE)); }).catch(no); });
}
// Another tab saved: take its copy, so two open tabs never overwrite each other. Not saved again here, or the tabs would echo forever.
globalThis.addEventListener?.('storage', (e) => {
  if (e.key === KEY) adopt();
  // A tab still running the old app wrote v1: keep its new jar notes, unless words were erased here since.
  if (e.key === OLD && e.newValue) { if (erased) dropOld(); else addNotes(read(OLD)?.jar || []); }
});

// A message is always picked at random, and not one of the last 30 shown on this visit.
let shown = [];
export function nextNote(rand = Math.random) {
  const n = config.value.quotes.length; shown = [store.note % n, ...shown].slice(0, Math.min(30, n - 1));
  const left = Array.from({ length: n }, (_, i) => i).filter((i) => !shown.includes(i));
  store.note = left[Math.floor(rand() * left.length)] ?? 0;
}
export function openNote(pressed = true) { nextNote(); ui.note = true; if (pressed) used('note'); } // not pressed: it opened by itself on a new day

let toastTimer = 0;
export function toast(text) { ui.toast = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { ui.toast = ''; }, 3200); }

// The language buttons. The choice is saved only once its words are here; from then on `?lang=` in the address no longer counts.
let picked = false;
function dropParam() { const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u); } }
export async function setLang(code) {
  const done = await change(code);
  if (done) { store.lang = code; picked = true; dropParam(); } else if (done === false) toast(i18n.global.t('langFail'));
}

const views = ['home', 'explore', 'garden', 'gaze', 'flowers', 'jar', 'let-go', 'wheel', 'breathe', 'mind', 'self-care', 'seeds', 'friends', 'me', 'alerts', 'share', 'nickname', 'rules', 'backup', 'privacy', 'contact', 'visit'];
export function go(view) { if (location.hash.slice(1) !== view) location.hash = view; else route(); }
export function route() {
  if (picked) dropParam(); // the Back button may bring an older address
  const v = location.hash.slice(1);
  ui.view = v === 'visit' && !ui.visit ? (socialOn ? 'friends' : 'home') : views.includes(v) ? v : 'home'; // whose garden it is lives in memory only
  Object.assign(ui, { out: false, calm: false });
}
export const social = () => import('./services/social.js'); // fetched only once friends matter
export const linked = () => (socialOn && store.social?.on ? store.social : null);
export const onServer = () => socialOn && !!(store.social || store.usage.id); // something of this visitor may be there
export const today = computed(() => store.wallet.day);
export const uuid = () => globalThis.crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)); // the second way is for pages without https

export function newDay() { const n = store.ready ? refill(store.wallet, localDay()) : 0; if (n) ui.out = false; return n; }

// Returns true when a seed was spent; otherwise opens the "out of seeds" sheet.
export function useSeed(n) { newDay(); if (spend(store.wallet, n)) return true; ui.out = true; return false; }
export function reward(kind) { newDay(); return earn(store.wallet, kind); }
// Minutes until the next plant or jar note is allowed; 0 means go; -1 means a double press to ignore.
export function pace(kind) { const ms = hold(store.wallet, kind); return ms === 0 ? 0 : ms <= 800 ? -1 : Math.ceil(ms / 60000); }
export async function watchAd() {
  if (!showRewarded || store.wallet.ads >= RULES.adMax) return 0;
  return (await showRewarded()) ? alone(() => reward('ad')) : 0;
}
export function start(name, nick) {
  store.name = cleanName(name); store.nick = cleanNick(nick);
  if (!store.ready) { store.wallet = newWallet(localDay()); store.ready = true; ui.gift = true; }
}
export function wipe() { const lang = store.lang; Object.assign(store, fresh(), { lang }); dropDrafts(); erased = true; dropOld(); go('home'); }
export function removeNote(d) { const i = store.jar.findIndex((n) => n.d === d); if (i >= 0) store.jar.splice(i, 1); /* -1: another tab removed it first */ erased = true; dropOld(); }
export function exportJar() { return JSON.stringify({ app: 'lacquan', v: 1, jar: store.jar }); }
export function importJar(text) {
  const d = JSON.parse(text);
  if (d?.app !== 'lacquan' || !Array.isArray(d.jar)) throw new Error('format');
  return addNotes(d.jar);
}
function addNotes(jar) {
  const have = new Set(store.jar.map((n) => n.d + n.t));
  const add = jar.filter((n) => typeof n?.t === 'string' && !Number.isNaN(Date.parse(n.d)) && !have.has(n.d + n.t)).map((n) => ({ t: n.t.slice(0, 60), d: n.d }));
  store.jar.push(...add);
  store.jar.sort((a, b) => a.d.localeCompare(b.d));
  return add.length;
}
