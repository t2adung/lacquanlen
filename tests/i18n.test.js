import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import bundled from '../server/config.json';

const names = readdirSync('src/i18n').filter((f) => f.endsWith('.js') && f !== 'index.js'), all = {};
for (const f of names) all[f.slice(0, -3)] = (await import(`../src/i18n/${f.slice(0, -3)}.js`)).default;
const en = all.en, tab = {}, link = { setAttribute: (k, v) => { tab[k] = v; } };
let I, disk;
beforeEach(async () => {
  disk = new Map(); vi.resetModules();
  vi.stubGlobal('localStorage', { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) });
  vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}), querySelector: () => link }); vi.stubGlobal('navigator', { language: 'vi-VN' });
  const at = { hash: '', search: '', href: 'https://a.b/' }; vi.stubGlobal('location', at);
  vi.stubGlobal('history', { state: null, replaceState: (_, __, u) => { at.href = String(u); } });
  I = await import('../src/i18n/index.js');
});
const later = () => { let ok, no; const p = new Promise((a, b) => { ok = a; no = b; }); return { p, ok, no }; };

describe('language files', () => {
  const holes = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort();
  const words = (v) => (Array.isArray(v) ? v.flatMap(words) : [v]);
  it('are found by their file name', () => { expect(I.codes()[0]).toBe('vi'); expect([...I.codes()].sort()).toEqual(Object.keys(all).sort()); });
  it('import nothing', () => { for (const f of names) expect(readFileSync(`src/i18n/${f}`, 'utf8'), f).not.toMatch(/^\s*import\b|\bimport\(/m); });
  for (const [code, own] of Object.entries(all)) if (!own.partial) it(`${code} is complete`, () => {
    expect(Object.keys(own.messages).sort()).toEqual(Object.keys(en.messages).sort());
    for (const k in en.messages) { expect(own.messages[k].trim(), k).toBeTruthy(); expect(holes(own.messages[k]), k).toEqual(holes(en.messages[k])); }
    expect(Object.keys(own.lists).sort()).toEqual(Object.keys(en.lists).sort());
    for (const k in en.lists) { expect(own.lists[k].length, k).toBe(en.lists[k].length); expect(words(own.lists[k]).length, k).toBe(words(en.lists[k]).length); for (const w of words(own.lists[k])) expect(w.trim(), k).toBeTruthy(); }
  });
});

it('fills a partial language with English', async () => {
  I.files['./xx.js'] = async () => ({ default: { partial: true, messages: { home: 'Xome' }, lists: { ideas: ['Xa'] } } });
  const { notes, tasks, inLang } = await import('../src/services/config.js'), { tellDate } = await import('../src/services/when.js');
  expect(await I.change('xx')).toBe(true); const { t } = I.i18n.global;
  expect([t('home'), t('explore'), document.title]).toEqual(['Xome', en.messages.explore, en.messages.brand]);
  expect(I.lists.value).toEqual({ ...en.lists, ideas: ['Xa'] });
  expect(notes().map((n) => n[0])).toEqual(bundled.quotes.map((q) => q.en)); expect(tasks()).toEqual(bundled.challenges.map((c) => ({ id: c.id, words: c.en, how: c.how.en }))); expect(bundled.flowers.map(inLang)).toEqual(bundled.flowers.map((f) => f.en));
  expect(tellDate('2026-03-14T16:20')).toBe(new Intl.DateTimeFormat('xx', { dateStyle: 'full' }).format(new Date('2026-03-14T16:20')));
});
it('takes the plural rule of a language with more than two forms', async () => {
  I.files['./ru.js'] = async () => ({ default: { partial: true, messages: { seedsN: '{n} семя | {n} семени | {n} семян' }, plural: (n) => ({ one: 0, few: 1 })[new Intl.PluralRules('ru').select(n)] ?? 2 } });
  await I.change('ru'); expect([1, 2, 5, 21].map((n) => I.i18n.global.t('seedsN', { n }, n))).toEqual(['1 семя', '2 семени', '5 семян', '21 семя']);
  await I.change('en'); expect(I.i18n.global.t('seedsN', { n: 2 }, 2)).toBe('2 seeds');
});
it('does not fetch English for a complete language', async () => { const get = I.files['./en.js'] = vi.fn(I.files['./en.js']); await I.change('vi'); expect(get).not.toHaveBeenCalled(); });

// The function as it was before 1.12, copied word for word.
const parts = { vi: ['sáng', 'trưa', 'chiều', 'tối'], en: ['morning', 'midday', 'afternoon', 'evening'] };
const moods = {
  vi: [['trong trẻo', 'tinh khôi', 'nhẹ tênh'], ['ấm áp', 'thong thả', 'dễ chịu'], ['êm ả', 'dịu dàng', 'thong dong'], ['yên bình', 'lặng lẽ', 'ấm cúng']],
  en: [['bright', 'fresh', 'light'], ['warm', 'unhurried', 'pleasant'], ['gentle', 'soft', 'easygoing'], ['peaceful', 'quiet', 'cozy']],
};
const days = { vi: ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function oldTell(iso, lang) {
  const d = new Date(iso), h = d.getHours(), k = h >= 4 && h < 11 ? 0 : h >= 11 && h < 14 ? 1 : h >= 14 && h < 18 ? 2 : 3;
  const mood = moods[lang][k][(d.getDate() + d.getMonth()) % 3], day = days[lang][d.getDay()], part = parts[lang][k];
  if (lang === 'vi') return `Một ${part} ${day} ${mood}, ${d.getDate()} tháng ${d.getMonth() + 1}, ${d.getFullYear()}`;
  return `${/^[aeiou]/.test(mood) ? 'An' : 'A'} ${mood} ${day} ${part}, ${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
for (const code of ['vi', 'en']) it(`tells every date of 2026 as before, in ${code}`, async () => {
  await I.change(code); const { tellDate } = await import('../src/services/when.js'); let n = 0;
  for (const d = new Date(2026, 0, 1); d.getFullYear() === 2026; d.setDate(d.getDate() + 1)) for (const h of [8, 12, 16, 21]) { const at = new Date(d); at.setHours(h); expect(tellDate(at.toISOString())).toBe(oldTell(at.toISOString(), code)); n += 1; }
  expect(n).toBe(1460);
});

describe('which language', () => {
  it('goes by the link, the saved choice, then Vietnamese', () => {
    for (const [search, saved, want] of [
      ['?lang=en', 'vi', 'en'], ['?lang=EN', 'vi', 'en'], ['?a=1&lang=en-US', 'vi', 'en'], ['?lang=xx', 'en', 'en'], ['?lang=', 'en', 'en'],
      ['', 'vi', 'vi'], ['', 'en', 'en'], ['', '', 'vi'], ['', undefined, 'vi'], ['?lang=xx', '', 'vi'],
      ['', 'xx', 'vi'], ['', null, 'vi'], ['', 5, 'vi'], ['', {}, 'vi'], ['', '__proto__', 'vi'], ['', 'index', 'vi'],
    ]) expect(I.choose(search, saved), JSON.stringify([search, saved])).toBe(want);
  });
  it('is Vietnamese on a first visit, even with an English browser', async () => {
    vi.stubGlobal('navigator', { language: 'en-US' }); const { store } = await import('../src/store.js'); expect(store.lang).toBe('vi'); expect(await I.firstLang(store.lang)).toBe(true); expect(I.lang.value).toBe('vi');
  });
  it('opens with a damaged saved choice', async () => {
    for (const bad of [5, null, {}, [], 'xx', '']) {
      const { store } = await import('../src/store.js'); disk.set('lacquan.v2', JSON.stringify({ ...store, lang: bad })); vi.resetModules();
      const s = await import('../src/store.js'), i = await import('../src/i18n/index.js'); expect(await i.firstLang(s.store.lang)).toBe(true); expect(i.lang.value, String(bad)).toBe('vi'); vi.resetModules();
    }
  });
  it('falls back to English at the start, then gives up', async () => {
    I.files['./vi.js'] = async () => { throw new Error('offline'); }; expect(await I.firstLang('vi')).toBe(true); expect(I.lang.value).toBe('en');
    I.files['./en.js'] = I.files['./vi.js']; expect(await I.firstLang('vi')).toBe(false);
  });
});

describe('switching', () => {
  it('changes everything together, saves, and drops ?lang from the address', async () => {
    const { store, setLang } = await import('../src/store.js'); await I.change('vi'); expect([document.title, document.documentElement.lang, tab.href]).toEqual(['Lạc quan lên!', 'vi', './manifest.webmanifest']);
    location.href = 'https://a.b/x?lang=vi&a=1#jar'; await setLang('en');
    expect([I.lang.value, store.lang, I.i18n.global.locale.value, document.title, document.documentElement.lang, tab.href, location.href]).toEqual(['en', 'en', 'en', 'Stay positive!', 'en', './manifest.en.webmanifest', 'https://a.b/x?a=1#jar']);
  });
  it('changes nothing when the file cannot be fetched', async () => {
    const { store, ui, setLang } = await import('../src/store.js'); await I.change('vi'); location.href = 'https://a.b/?lang=vi'; I.files['./en.js'] = async () => { throw new Error('offline'); };
    await setLang('en'); expect([I.lang.value, store.lang, document.title, location.href, ui.toast]).toEqual(['vi', 'vi', 'Lạc quan lên!', 'https://a.b/?lang=vi', all.vi.messages.langFail]);
  });
  it('listens to the last press only', async () => {
    const { store, ui, setLang } = await import('../src/store.js'); await I.change('vi'); const slow = later(), get = I.files['./en.js']; I.files['./en.js'] = () => slow.p;
    const a = setLang('en'), b = setLang('vi'); await b; slow.ok(await get()); await a; expect([I.lang.value, store.lang]).toEqual(['vi', 'vi']);
    const lost = later(); I.files['./en.js'] = () => lost.p; const c = setLang('en'); await setLang('vi'); lost.no(new Error('offline')); await c; expect([I.lang.value, store.lang, ui.toast]).toEqual(['vi', 'vi', '']);
  });
  it('lets the later of two fetches win, even when the first one ends last', async () => {
    const one = later(), two = later(); I.files['./en.js'] = () => one.p; I.files['./vi.js'] = () => two.p;
    const a = I.change('en'), b = I.change('vi'); two.ok({ default: all.vi }); expect(await b).toBe(true); one.ok({ default: en }); expect(await a).toBe(null); expect(I.lang.value).toBe('vi');
  });
});

it('writes numbers the way each language does', async () => {
  const say = (k, x) => I.i18n.global.t(k, { n: I.i18n.global.n(x) }, x);
  await I.change('en'); expect([say('seedsShort', 1), say('seedsShort', 2), say('flowersN', 1000)]).toEqual(['1 seed', '2 seeds', '1,000 flowers']);
  await I.change('vi'); expect(say('flowersN', 1000)).toBe('1.000 bông hoa');
});
