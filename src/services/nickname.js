// Names: `name` is shown and may repeat, `nick` is for adding friends. The server checks again with the same rules (supabase/migrations/0001_lacquan.sql, clean_name to nick_banned).
const reserved = ['admin', 'moderator', 'support', 'system', 'official', 'hotro', 'quantri'], brand = ['lacquanlen', 'staypositive'];
const blocked = ['fuck', 'shit', 'bitch', 'nigger', 'faggot', 'đụ', 'địt', 'lồn', 'cặc'];
// Only for nicknames, where Vietnamese has no accents. Clear phrases only: "lon", "cac", "du", "buoi" are everyday words.
const blockedNick = ['ditme', 'ditmemay', 'ditconme', 'dumemay', 'daubuoi', 'concac', 'matlon', 'vailon', 'ngulon', 'dkm', 'dcm', 'dmm', 'dcmm', 'clmm', 'vcl', 'vkl'];

// Control characters, invisible ones, and those that flip the direction of text. Line breaks and tabs count as spaces.
const unseen = /[\u0000-\u0008\u000e-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0\ufff9-\ufffb\u{e0000}-\u{e0fff}]/gu;
export const cleanName = (raw) => raw.replace(unseen, '').replace(/\s+/g, ' ').trim().normalize('NFC');
export const cleanNick = (raw) => raw.trim().replace(/^@/, '').replace(/[A-Z]/g, (c) => c.toLowerCase());

// Digits of any script count: a phone number in Arabic numerals is still a phone number.
const contact = (t) => /\.(com|net|org|vn|me|io)(?![a-z0-9_])/i.test(t) || t.replace(/\P{Nd}/gu, '').length >= 6;
const plain = (t) => t.toLowerCase().normalize('NFD').replace(/đ/g, 'd'); // no accents: the marks are dropped with everything else that is not a-z
const letters = (t) => plain(t).replace(/[^a-z]/g, ''); // "Hỗ trợ!" gives "hotro"
const unleet = (t) => t.replace(/[013457]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' })[c]); // digits that look like letters
const has = (list, words) => words.some((w) => list.includes(w));

export function checkName(raw) {
  const t = cleanName(raw), n = [...t].length;
  if (n < 2 || n > 20 || !/[^ \ufe00-\ufe0f]/.test(t)) return 'length';
  const k = t.normalize('NFKC'); // full-width or circled letters and digits hide nothing
  if (/[@<>]|https?:|www\./i.test(k) || contact(k)) return 'contact';
  const whole = [letters(k), letters(unleet(k))];
  if (has([...reserved, ...brand, ...blocked], k.toLowerCase().split(/[ ._-]+/)) || has(reserved, whole) || brand.some((b) => whole.some((w) => w.includes(b)))) return 'word';
  return '';
}
export function checkNickname(raw) {
  const t = cleanNick(raw);
  if (!/^[a-z][a-z0-9._]{3,19}$/.test(t)) return 'shape';
  if (contact(t)) return 'contact';
  const whole = [letters(t), letters(unleet(t))];
  if (has([...reserved, ...brand, ...blocked, ...blockedNick], [...whole, ...unleet(t).split(/[._]+/), ...t.split(/[._0-9]+/)])) return 'word';
  return whole.some((w) => /^admin|admin$|moderator/.test(w) || brand.some((b) => w.includes(b))) ? 'word' : '';
}
// "Đỗ An" gives "doan". Too short, not Latin or not allowed: the tag, four digits, helps out.
export function makeNick(name, tag) {
  const end = /^\d{4}$/.test(tag) ? tag : '1000', base = plain(name.normalize('NFKC')).replace(/[^a-z0-9]/g, '').replace(/^\d+/, '').slice(0, 20);
  return [base, base.slice(0, 16) + end].find((n) => !checkNickname(n)) || `vuon${end}`;
}
// Older data had one name, "Mây Nhỏ #1234". Running this again changes nothing.
export function splitNames({ tag, ...s }) {
  if (!s.ready) return { ...s, name: '', nick: '' };
  const text = (v) => (typeof v === 'string' ? v : ''), was = text(s.nick);
  // A four-digit tag means an older app has just set this name, so it wins over the `name` that app carried along unread.
  const name = (/^\d{4}$/.test(tag) ? [was, text(s.name)] : [text(s.name), was]).find((n) => !checkName(n)) || '', nick = checkNickname(was) ? makeNick(name || was, tag) : cleanNick(was);
  return { ...s, name: cleanName(name) || nick, nick };
}
