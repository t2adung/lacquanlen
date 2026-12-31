// "Một chiều thứ Bảy êm ả, 14 tháng 3, 2026": the date of a memory, told gently.
import { date, lang } from '../i18n/index.js';

export function tellDate(iso) {
  const d = new Date(iso), h = d.getHours(), k = h >= 4 && h < 11 ? 0 : h >= 11 && h < 14 ? 1 : h >= 14 && h < 18 ? 2 : 3;
  const w = date.value, say = (how) => new Intl.DateTimeFormat(lang.value, how).format(d);
  if (!w) return say({ dateStyle: 'full' });
  return w.tell({ part: w.parts[k], mood: w.moods[k][(d.getDate() + d.getMonth()) % 3], weekday: w.weekdays?.[d.getDay()] ?? say({ weekday: 'long' }), date: say({ dateStyle: 'long' }) });
}
