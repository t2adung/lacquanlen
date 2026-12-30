// The only place that writes to the console. Whatever is not on these lists is dropped, so no word a visitor typed can get through.
// Never pass Error.message, an address, a nickname or an id. Nothing is sent anywhere.
const EVENTS = ['library', 'signin', 'captcha', 'create_profile', 'change_name', 'change_nickname', 'my_state', 'sync_seeds', 'save_garden', 'set_garden_open', 'ask_friend', 'answer_friend', 'block_user', 'give_seed', 'visit_garden', 'delete_account'];
const CODES = ['net', 'refused', 'odd'];
export function clean(e) {
  const out = {}, own = (k) => (e && typeof e === 'object' && Object.hasOwn(e, k) ? e[k] : undefined);
  if (EVENTS.includes(own('event'))) out.event = own('event');
  if (CODES.includes(own('code'))) out.code = own('code');
  for (const k of ['status', 'ms', 'count']) if (Number.isSafeInteger(own(k)) && own(k) >= 0 && own(k) < 1e6) out[k] = own(k); // too short for a phone number
  if (['vi', 'en'].includes(own('lang'))) out.lang = own('lang');
  return out;
}
export function logEvent(e) { console.warn('lacquan', clean(e)); }
