import { reactive, watch } from 'vue';
import { localDay, newWallet, refill, spend, earn, hold, RULES } from './services/economy.js';
import { showRewarded } from './services/ads.js';

const KEY = 'lacquan.v1';
const fresh = () => ({ v: 1, lang: (navigator.language || 'vi').toLowerCase().startsWith('vi') ? 'vi' : 'en', ready: false, nick: '', tag: '', wallet: newWallet(localDay()), planted: 0, rare: [false, false, false, false], jar: [], noteDay: '', note: Math.floor(Math.random() * 1000), deck: [], alerts: { daily: false, rest: false, time: '08:00', sent: {} } });
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v === 1) return { ...fresh(), ...s }; } catch { /* first visit, or storage is off */ }
  return fresh();
}
export const store = reactive(load());
// Short-lived things: never written to disk.
export const ui = reactive({ view: 'home', blocked: false, out: false, gift: false, note: false, toast: '', sceneBottom: 0, calm: false, draft: { jar: '', garden: '' } });

watch(store, () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode: play on without saving */ } }, { deep: true });
watch(() => store.lang, (l) => { document.documentElement.lang = l; }, { immediate: true });

let toastTimer = 0;
export function toast(text) { ui.toast = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { ui.toast = ''; }, 3200); }

const views = ['home', 'explore', 'garden', 'jar', 'let-go', 'wheel', 'seeds', 'friends', 'me', 'alerts', 'nickname', 'rules', 'backup'];
export function go(view) { if (location.hash.slice(1) !== view) location.hash = view; else route(); }
export function route() {
  const v = location.hash.slice(1);
  ui.view = views.includes(v) ? v : 'home';
  Object.assign(ui, { out: false, calm: false });
}
export function newDay() { return store.ready ? refill(store.wallet, localDay()) : 0; }

// Returns true when a seed was spent; otherwise opens the "out of seeds" sheet.
export function useSeed(n = 1) { newDay(); if (spend(store.wallet, n)) return true; ui.out = true; return false; }
export function reward(kind) { newDay(); return earn(store.wallet, kind); }
// Minutes until the next plant or jar note is allowed; 0 means go; -1 means a double press to ignore.
export function pace(kind) { const ms = hold(store.wallet, kind); return ms === 0 ? 0 : ms <= 800 ? -1 : Math.ceil(ms / 60000); }
export async function watchAd() {
  if (store.wallet.ads >= RULES.adMax) return 0;
  return (await showRewarded()) ? reward('ad') : 0;
}
export function start(nick) {
  store.nick = nick;
  store.tag = String(1000 + Math.floor(Math.random() * 9000));
  if (!store.ready) { store.wallet = newWallet(localDay()); store.ready = true; ui.gift = true; }
}
export function wipe() { const lang = store.lang; Object.assign(store, fresh(), { lang }); go('home'); }
export function exportJar() { return JSON.stringify({ app: 'lacquan', v: 1, jar: store.jar }); }
export function importJar(text) {
  const d = JSON.parse(text);
  if (d?.app !== 'lacquan' || !Array.isArray(d.jar)) throw new Error('format');
  const have = new Set(store.jar.map((n) => n.d + n.t));
  const add = d.jar.filter((n) => typeof n?.t === 'string' && !Number.isNaN(Date.parse(n.d)) && !have.has(n.d + n.t)).map((n) => ({ t: n.t.slice(0, 60), d: n.d }));
  store.jar.push(...add);
  store.jar.sort((a, b) => a.d.localeCompare(b.d));
  return add.length;
}
