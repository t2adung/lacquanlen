// Content and rules. Order: bundled copy, then the last copy fetched, then a fresh one from the API.
// The app never waits for the network, so it also opens offline.
import { shallowRef } from 'vue';
import bundled from '../../server/config.json';
import { checkConfig } from './checkConfig.js';
import { RULES } from './economy.js';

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
export const notes = (lang) => config.value.quotes.map((q) => [q[lang], (lang === 'vi' && q.byVi) || [q.by, q.work, q.part].filter(Boolean).join(', ')]);
export const tasks = (lang) => config.value.challenges.map((t) => t[lang]);
export const rares = () => config.value.flowers.filter((f) => f.group === 'rare').slice(0, 4);
