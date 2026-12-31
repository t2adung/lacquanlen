// Friends (docs/specs/3.md). Nothing here runs until the visitor has turned friends on. Who they are is one secret code, kept on this device; the server has only its hash.
import { computed, reactive, watch } from 'vue';
import { canSave, linked, socialOn, start, store, toast, wipe } from '../store.js';
import { i18n } from '../i18n/index.js';
import { modelOf } from './flowers.js'; import { cleanName, cleanNick } from './nickname.js'; import { rpc } from './api.js'; import { used } from './usage.js';

// In memory only: the list of friends is never written to disk. net: the last answer about the list arrived.
const nobody = () => ({ people: [], open: true, known: false, net: true });
export const circle = reactive(nobody());

// Nicknames this visitor invited, newest first, kept on this device only. The server never says whether a nickname exists or what became of an invitation,
// so each one waits here until they are friends, the visitor hides it, or 30 days pass.
const lasts = 30 * 86400000, young = (x) => x.at > Date.now() - lasts;
export const waiting = computed(() => (linked()?.sent || []).filter((x) => young(x) && !circle.people.some((p) => p.nickname === x.nick)).map((x) => x.nick));
export const hide = (nick) => { if (linked()) store.social.sent = store.social.sent.filter((x) => x.nick !== nick); };
const remember = (nick) => { hide(nick); store.social.sent = [{ nick, at: Date.now() }, ...store.social.sent].slice(0, 50); };

// One at a time, so answers are used in the order the server gave them.
let line = Promise.resolve();
const alone = (job) => { const p = line.then(job); line = p.catch(() => {}); return p; };
const newKey = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');

// 'off': friends were turned off, or everything was wiped, while the answer was on its way.
async function ask(fn, args) {
  const key = linked()?.key; if (!key) return { code: 'off' };
  const r = await rpc(fn, { p_key: key, ...args });
  if (linked()?.key !== key) return { code: 'off' };
  if (r.code === 'no_profile') { store.social = null; toast(i18n.global.t('lostLink')); } // gone for good. Everything on this device stays, and friends can be turned on again
  return r;
}
function take(p) { circle.open = p.garden_open; if (store.name !== p.name || store.nick !== p.nickname) Object.assign(store, { name: p.name, nick: p.nickname }); }

export const refresh = () => alone(async () => {
  const r = await ask('lq_state');
  if (r.code === 'ok') { take(r.profile); Object.assign(circle, { people: r.people, known: true, net: true }); store.social.sent = store.social.sent.filter((x) => young(x) && !r.people.some((p) => p.state === 'friends' && p.nickname === x.nick)); } else circle.net = r.code !== 'net';
  return r;
});

// Flower codes only, whatever is in the saved copy. The count of gardens and flowers says whether anything is new.
const mark = () => `${store.past.length}:${store.bed.length}`;
let timer = 0; const later = (ms) => { clearTimeout(timer); timer = setTimeout(saveGarden, ms); };
export const saveGarden = () => alone(async () => {
  if (!linked() || store.social.kept === mark()) return;
  const now = mark(), r = await ask('lq_garden', { p_bed: store.bed.map((id) => `F${String(modelOf(id) + 1).padStart(2, '0')}`) });
  if (!linked()) return;
  if (r.code === 'ok' || r.code === 'bad_bed') store.social.kept = now; else later(r.code === 'net' ? 60000 : 600000);
});

export const shaped = (nick) => /^[a-z][a-z0-9._]{3,19}$/.test(cleanNick(nick)); // anything else never leaves this device
const nameOf = (x) => cleanName(x).replace(/\p{Cs}/gu, ''); // half a surrogate pair cannot be stored

// The code is saved before it is sent. If the answer gets lost, the next press sends the same code and finds the same person.
export const turnOn = (nick) => alone(async () => {
  if (linked()) return { code: 'ok' };
  if (!shaped(nick)) return { code: 'bad_nick' };
  if (!store.social) { store.social = { key: newKey(), on: false, kept: '', sent: [] }; if (!canSave()) { store.social = null; return { code: 'store' }; } }
  const { key } = store.social, r = await rpc('lq_join', { p_key: key, p_name: nameOf(store.name), p_nickname: cleanNick(nick) });
  if (store.social?.key !== key) { if (r.code === 'ok') await rpc('lq_delete', { p_key: key }); return { code: 'off' }; } // wiped in another tab meanwhile
  if (r.code === 'net') return r;
  if (r.code !== 'ok') { store.social = null; return r; }
  store.social.on = true; take(r.profile); saveGarden(); refresh();
  return { code: 'ok' };
});

const act = (fn, args, then) => alone(async () => { const r = await ask(fn, args); if (r.code === 'ok') then?.(r); return r; });
const drop = (id) => { circle.people = circle.people.filter((p) => p.id !== id); };
export const invite = async (nick) => { if (!shaped(nick)) return { code: 'bad_nick' }; const r = await act('lq_ask', { p_nickname: cleanNick(nick) }, () => remember(cleanNick(nick))); if (r.code === 'ok') { used('friends'); refresh(); } return r; };
export const setOpen = (open) => act('lq_garden', { p_open: open }, (r) => { circle.open = r.profile.garden_open; });
export async function answer(id, yes) {
  const r = await act('lq_answer', { p_id: id, p_yes: yes }, () => { if (!yes) drop(id); });
  if (r.code === 'ok') used('friends');
  if (yes && ['ok', 'none'].includes(r.code)) await refresh();
  if (r.code !== 'none') return r;
  if (yes && circle.people.some((p) => p.id === id && p.state === 'friends')) return { code: 'ok' }; // the first press had worked, only its answer was lost
  drop(id); return r;
}
export async function block(id) { const r = await act('lq_block', { p_id: id }, () => drop(id)); if (r.code === 'none') drop(id); return r; }
export const visit = (id) => act('lq_visit', { p_id: id }, () => { used('friends'); });
// Nothing changes here before the server agrees, and it changes both names or neither.
export const rename = (name, nick) => (shaped(nick) ? act('lq_rename', { p_name: nameOf(name), p_nickname: cleanNick(nick) }, (r) => { start(r.profile.name, r.profile.nickname); }) : Promise.resolve({ code: 'bad_nick' }));

// With a friends code the server goes first: without the code nobody could delete that part any more.
// The counted days have no name on them and go by themselves after 30 days, so they never stop anyone from wiping this device.
export const erase = () => alone(async () => {
  const { social, usage } = store;
  if (socialOn && (social || usage.id)) { const r = await rpc('lq_delete', { p_key: social?.key ?? null, p_device: usage.id || null }); if (social && r.code !== 'ok') return 'net'; }
  wipe(); return 'ok';
});

let opened = false;
export function tick() { if (opened || !linked()) return; opened = true; refresh(); saveGarden(); }
if (socialOn) {
  globalThis.addEventListener?.('online', () => { if (linked()) saveGarden(); });
  watch(mark, () => { if (linked()) later(5000); });
  watch(() => !!linked(), (is) => { if (!is) { Object.assign(circle, nobody()); clearTimeout(timer); } }, { flush: 'sync' });
}
