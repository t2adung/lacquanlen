// Counts how many people use which part of the app: the day, a random number of this device and the name of the part, once a day each.
// Never what was typed, and never next to a name, a nickname or the friends code. The privacy page tells about it ("usage").
import { socialOn, store, uuid } from '../store.js'; import { localDay } from './economy.js'; import { rpc } from './api.js';

export async function used(item) {
  if (!socialOn || !store.ready) return;
  const u = store.usage, day = localDay();
  if (u.day !== day) Object.assign(u, { day, items: [] });
  if (u.items.includes(item)) return;
  const id = u.id ||= uuid(); u.items.push(item);
  const { code } = await rpc('lq_log', { p_device: id, p_item: item });
  if (code !== 'ok' && store.usage.id === id) store.usage.items = store.usage.items.filter((x) => x !== item); // the next use tries again
}
