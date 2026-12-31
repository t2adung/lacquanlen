// The language on screen. Each language is one file here, named by its code, and only the one in use is fetched.
import { ref, shallowRef } from 'vue';
import { createI18n } from 'vue-i18n';

export const files = import.meta.glob(['./*.js', '!./index.js']);
export const codes = () => Object.keys(files).map((f) => f.slice(2, -3)).sort((a, b) => (b === 'vi') - (a === 'vi')); // Vietnamese first
const plurals = {}; // filled by languages with their own `plural(n, forms)`, for more than "one | many"
export const i18n = createI18n({ legacy: false, locale: 'en', fallbackLocale: 'en', messages: {}, pluralRules: plurals });
// `lang` is what is showing now; the saved choice is store.lang. All of these change together, once the file is here.
export const lang = ref(''), lists = shallowRef({}), date = shallowRef(null);

// 'EN' and 'en-US' both find 'en'. Anything unknown gives undefined.
function find(x) {
  const s = String(x ?? '').toLowerCase(), all = codes();
  return all.find((c) => c.toLowerCase() === s) || all.find((c) => c.toLowerCase() === s.split('-')[0]);
}
// The link, then the saved choice, then Vietnamese for everyone, whatever the browser speaks.
export const choose = (search, saved) => find(new URLSearchParams(search).get('lang')) || find(saved) || 'vi';

async function load(code) {
  const own = (await files[`./${code}.js`]()).default;
  if (!own.partial) return own;
  const en = (await files['./en.js']()).default;
  return { ...own, messages: { ...en.messages, ...own.messages }, lists: { ...en.lists, ...own.lists } };
}
function show(code, words) {
  if (words.plural) plurals[code] = words.plural;
  i18n.global.setLocaleMessage(code, words.messages); i18n.global.locale.value = code;
  lang.value = code; lists.value = words.lists; date.value = words.date || null;
  document.documentElement.lang = code; document.title = words.messages.brand;
  document.querySelector('link[rel=manifest]')?.setAttribute('href', code === 'vi' ? './manifest.webmanifest' : './manifest.en.webmanifest');
}
// true: now showing; false: could not be fetched, nothing changed; null: a later call took over.
let last = 0;
export async function change(to) {
  const code = find(to); if (!code) return false;
  const me = last += 1; let words;
  try { words = await load(code); } catch { return me === last ? false : null; }
  if (me !== last) return null;
  show(code, words); return true;
}
// Before the first screen: the right language, or else English. false when neither can be fetched.
export async function firstLang(saved) {
  const code = choose(location.search, saved);
  return (await change(code)) || (code !== 'en' && (await change('en')));
}
