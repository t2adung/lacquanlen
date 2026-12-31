// Content and rules. Order: bundled copy, then the last copy fetched, then a fresh one from the API.
// The app never waits for the network, so it also opens offline.
import { shallowRef } from 'vue';
import bundled from '../../server/config.json';
import { checkConfig } from './checkConfig.js';
import { careOk } from './care.js';
import { RULES } from './economy.js';
import { lang } from '../i18n/index.js';

const KEY = 'lacquan.config.v1', URL_ = import.meta.env.VITE_CONFIG_URL || '';
export const config = shallowRef(bundled);
function use(c) { config.value = c; Object.assign(RULES, c.economy); }
use(bundled);

export async function loadConfig(url = URL_, get = globalThis.fetch) {
  try { const c = JSON.parse(localStorage.getItem(KEY)); if (c && !checkConfig(c)) use(c); } catch { /* no saved copy */ }
  if (!url) return 'bundled';
  try {
    const r = await get(url, { signal: AbortSignal.timeout(5000), credentials: 'omit' });
    if (!r.ok) return 'failed';
    const c = await r.json();
    if (checkConfig(c)) return 'invalid';
    if (c.version !== config.value.version) use(c);
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* storage is off */ }
    return 'fresh';
  } catch { return 'failed'; }
}
export const inLang = (o) => o[lang.value] ?? o.en; // a language without its own content shows the English one
export const notes = () => config.value.quotes.map((q) => [inLang(q), (lang.value === 'vi' && q.byVi) || [q.by, q.work, q.part].filter(Boolean).join(', ')]);
export const tasks = () => config.value.challenges.map((c) => ({ id: c.id, words: inLang(c), how: c.how ? inLang(c.how) : [] }));
// A copy from before this list existed, or with a broken one, uses the list inside the app.
export const cares = (feel) => (careOk(config.value.care) ? config.value.care : bundled.care).filter((c) => c.feel === feel).map((c) => ({ id: c.id, words: inLang(c) }));
export const flowerName = (id) => inLang(config.value.flowers.find((f) => f.id === id) || bundled.flowers.find((f) => f.id === id) || { en: id });
