// "Một chiều thứ Bảy êm ả, 14 tháng 3, 2026": the date of a memory, told gently.
const parts = { vi: ['sáng', 'trưa', 'chiều', 'tối'], en: ['morning', 'midday', 'afternoon', 'evening'] };
const moods = {
  vi: [['trong trẻo', 'tinh khôi', 'nhẹ tênh'], ['ấm áp', 'thong thả', 'dễ chịu'], ['êm ả', 'dịu dàng', 'thong dong'], ['yên bình', 'lặng lẽ', 'ấm cúng']],
  en: [['bright', 'fresh', 'light'], ['warm', 'unhurried', 'pleasant'], ['gentle', 'soft', 'easygoing'], ['peaceful', 'quiet', 'cozy']],
};
const days = { vi: ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function tellDate(iso, lang) {
  const d = new Date(iso), h = d.getHours(), k = h >= 4 && h < 11 ? 0 : h >= 11 && h < 14 ? 1 : h >= 14 && h < 18 ? 2 : 3;
  const mood = moods[lang][k][(d.getDate() + d.getMonth()) % 3], day = days[lang][d.getDay()], part = parts[lang][k];
  if (lang === 'vi') return `Một ${part} ${day} ${mood}, ${d.getDate()} tháng ${d.getMonth() + 1}, ${d.getFullYear()}`;
  return `${/^[aeiou]/.test(mood) ? 'An' : 'A'} ${mood} ${day} ${part}, ${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
