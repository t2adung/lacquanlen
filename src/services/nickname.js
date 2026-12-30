// A first filter only. A server must check again, with a word list per language.
const blocked = ['admin', 'moderator', 'support', 'fuck', 'shit', 'bitch', 'nigger', 'faggot', 'đụ', 'địt', 'lồn', 'cặc'];
export function checkNickname(raw) {
  const t = raw.trim().replace(/\s+/g, ' ');
  if ([...t].length < 2 || [...t].length > 16) return 'length';
  if (/[@<>]|https?:|www\.|\.(com|net|org|vn|me|io)\b/i.test(t) || t.replace(/\D/g, '').length >= 6) return 'contact';
  const words = t.toLowerCase().split(/[\s._-]+/);
  if (words.some((w) => blocked.includes(w))) return 'word';
  return '';
}
