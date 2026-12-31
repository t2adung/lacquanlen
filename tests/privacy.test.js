import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, nextTick } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { sections } from '../src/services/privacy.js'; import { mailto } from '../src/services/contact.js';
import viFile from '../src/i18n/vi.js'; import enFile from '../src/i18n/en.js';

const files = { vi: viFile, en: enFile };
let disk, hear;
beforeEach(() => {
  disk = new Map(); hear = {}; vi.resetModules(); vi.doUnmock('../src/services/contact.js');
  vi.stubGlobal('localStorage', { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) });
  vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}), querySelector: () => null }); vi.stubGlobal('navigator', { language: 'vi' }); vi.stubGlobal('location', { hash: '', search: '', href: 'https://a.b/' });
  vi.stubGlobal('addEventListener', (k, f) => { hear[k] = f; });
});
async function draw(view, code = 'vi') {
  const { change, i18n } = await import('../src/i18n/index.js'); await change(code);
  return renderToString(createSSRApp((await import(`../src/views/${view}.vue`)).default).use(i18n));
}

describe('the privacy page', () => {
  it('shows what is true for this build', () => {
    expect(sections()).toEqual(['device', 'unsaved', 'voice', 'server', 'ads', 'alerts', 'sharing', 'erase', 'age', 'changes']);
    expect(sections({ social: false, ads: true })).toEqual(sections().map((k) => (k === 'ads' ? 'adsOn' : k)));
    expect(sections({ social: true })).toEqual(['deviceOn', 'unsaved', 'voice', 'friends', 'server', 'ads', 'alerts', 'sharing', 'eraseOn', 'age', 'changes']); expect(sections({ social: true, captcha: true })[4]).toBe('captcha'); expect(sections({ captcha: true })).toEqual(sections());
  });
  it('has every part in both languages, in the same order', () => {
    const ids = files.vi.lists.privacy.map((s) => s[0]); expect(files.en.lists.privacy.map((s) => s[0])).toEqual(ids);
    for (const ads of [false, true]) for (const social of [false, true]) for (const id of sections({ ads, social, captcha: true })) expect(ids).toContain(id);
    for (const f of Object.values(files)) for (const s of f.lists.privacy) { expect(s).toHaveLength(3); for (const x of s) expect(x.trim(), s[0]).toBeTruthy(); }
  });
  it('names the buttons as they are written', () => { for (const { lists, messages } of Object.values(files)) { const say = (id) => lists.privacy.find((s) => s[0] === id)[2]; for (const id of ['erase', 'eraseOn']) { expect(say(id)).toContain(messages.wipe); expect(say(id)).toContain(messages.me); } expect(say('friends')).toContain(messages.turnOn); expect(say('captcha')).toContain(messages.turnOn); expect(say('alerts')).toContain(messages.alerts); } });
  for (const [code, day] of [['vi', '30 tháng 12, 2026'], ['en', 'December 30, 2026']]) it(`is drawn in ${code}`, async () => { vi.doMock('../src/services/contact.js', async (real) => ({ ...await real(), UPDATED: '2026-12-30' })); const html = await draw('Privacy', code); for (const id of sections()) expect(html).toContain(files[code].lists.privacy.find((s) => s[0] === id)[1]); expect(html).toContain(day); expect(html.match(/<section/g)).toHaveLength(10); });
});

// Fails on anything new that stores or sends data. Then change `lists.privacy` in both languages, UPDATED in contact.js, and this list.
describe('what the privacy page promises', () => {
  const src = readdirSync('src', { recursive: true }).filter((f) => /\.(js|vue)$/.test(f)).map((f) => [f.replaceAll('\\', '/'), readFileSync(`src/${f}`, 'utf8')]);
  const using = (re) => src.filter(([, text]) => re.test(text)).map(([f]) => f).sort();
  const why = 'new storage or network use: update the privacy page';
  it('three keys on this device, and a fourth once friends are on: the sign-in code', () => {
    expect(using(/\blocalStorage\b/), why).toEqual(['services/config.js', 'services/social.js', 'store.js']);
    expect([...new Set(src.flatMap(([, text]) => text.match(/'lacquan\.[\w.]+'/g) || []))].sort(), why).toEqual(["'lacquan.config.v1'", "'lacquan.friends'", "'lacquan.v1'", "'lacquan.v2'"]);
    for (const [f, text] of src) for (const m of text.matchAll(/localStorage\.(?:get|set|remove)Item\(([^,)]+)/g)) expect(['KEY', 'OLD', 'FRIENDS', 'k'], `${f}: ${why}`).toContain(m[1]);
  });
  it('exactly these fields', async () => {
    const { store } = await import('../src/store.js'), keys = (o) => Object.keys(o).sort();
    expect(keys(store), why).toEqual(['alerts', 'bed', 'deck', 'flowers', 'jar', 'lang', 'level', 'name', 'nick', 'note', 'noteDay', 'past', 'ready', 'social', 'turn', 'v', 'voice', 'wallet']); expect(store.social, why).toBe(null);
    expect([keys(store.wallet), keys(store.alerts), keys(store.turn)], why).toEqual([['ads', 'challenge', 'day', 'jar', 'seeds'], ['daily', 'rest', 'sent', 'time'], ['done', 'id', 'out']]);
    expect(src.flatMap(([f, text]) => (text.match(/localStorage\.setItem/g) || []).map(() => f)).sort(), why).toEqual(['services/config.js', 'services/social.js', 'store.js', 'store.js']); // the sign-in code; `save`, and putting v1 back
    expect(using(/localStorage(?!\.(get|set|remove)Item\()/), why).toEqual([]);
  });
  it('nothing outside src/ stores, logs or calls out', () => {
    const rest = ['index.html', ...['api', 'public'].flatMap((d) => readdirSync(d, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`)), ...readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.css')).map((f) => `src/${f}`)];
    for (const f of rest) { const text = readFileSync(f, 'utf8').replaceAll('http://www.w3.org/2000/svg', ''); expect(text, `${f}: ${why}`).not.toMatch(/https?:\/\/|["'(]\/\/\w|set-cookie|document\.cookie|console\.|localStorage/i); }
    expect(using(/console\.|["'`(]\/\/[\w$]/), why).toEqual(['services/log.js']); // fixed words and numbers only, see tests/social.test.js
  });
  it('no cookies and no other way to keep or send', () => { expect(using(/document\.cookie|cookieStore|sendBeacon|XMLHttpRequest|WebSocket|EventSource|sessionStorage|indexedDB|serviceWorker|PushManager|\bcaches\./), why).toEqual([]); });
  it('two places that call out, and two outside addresses, each only when switched on', () => { expect(src.flatMap(([f, text]) => (text.match(/\bfetch\b/g) || []).map(() => f)), why).toEqual(['services/config.js', 'services/social.js', 'services/social.js']); expect(using(/https?:\/\//), why).toEqual(['components/AdSlot.vue', 'services/captcha.js']); });
  // The part "friends" of the page lists what the server gets. Anything new here belongs there too.
  it('friends send exactly these things, from one file', () => {
    expect(using(/@supabase|\.rpc\(|VITE_SUPABASE_KEY\b.*createClient/), why).toEqual(['services/social.js']); const text = src.find(([f]) => f === 'services/social.js')[1];
    expect([...new Set(text.match(/\bp_\w+/g))].sort(), why).toEqual(['p_bed', 'p_id', 'p_name', 'p_nickname', 'p_op', 'p_open', 'p_ops', 'p_report', 'p_seeds', 'p_to', 'p_yes']); expect(text, why).not.toMatch(/store\.(jar|turn|alerts|note|deck)\b|draft/);
  });
});

describe('the contact page', () => {
  it('shows an unfilled address as plain text', async () => { vi.doMock('../src/services/contact.js', async (real) => ({ ...await real(), EMAIL: '[EMAIL]' })); const html = await draw('Contact'); expect(mailto('[EMAIL]')).toBe(''); expect(html).toContain('[EMAIL]'); expect(html).not.toContain('mailto:'); expect(html).not.toContain(`>${viFile.messages.copy}<`); });
  it('links a real address and offers to copy it', async () => { vi.doMock('../src/services/contact.js', async (real) => ({ ...await real(), EMAIL: 'thu@vi.du' })); const html = await draw('Contact'); expect(html).toContain('href="mailto:thu@vi.du"'); expect(html).toContain(`>${viFile.messages.copy}<`); });
});

describe('the social pages', () => {
  const pages = (PAGES) => vi.doMock('../src/services/contact.js', async (real) => ({ ...await real(), PAGES }));
  for (const view of ['Me', 'Contact']) it(`are "coming soon", not links, while no address is filled in: ${view}`, async () => { pages({ youtube: '', tiktok: '', facebook: '' }); const html = await draw(view); for (const n of ['YouTube', 'TikTok', 'Facebook']) expect(html).toContain(`aria-label="${n}"`); expect(html).toContain(viFile.messages.follow); expect(html).toContain(viFile.messages.soon); expect(html).not.toContain('target="_blank"'); });
  it('show only the ones that lead somewhere, once there is one', async () => { pages({ youtube: 'https://vi.du/kenh', tiktok: '', facebook: '' }); const html = await draw('Contact'); expect(html).toMatch(/<a[^>]*href="https:\/\/vi\.du\/kenh"[^>]*rel="noopener noreferrer"/); expect(html).not.toContain('TikTok'); expect(html).not.toContain(viFile.messages.soon); });
});

describe('half-typed names', () => {
  const typed = { name: 'Dở Dang', nick: 'dodang', own: true }, none = { jar: '', garden: '', name: '', nick: '', own: false };
  const other = async (s, change) => { disk.set('lacquan.v2', JSON.stringify({ ...s.store, ...change })); hear.storage({ key: 'lacquan.v2' }); await nextTick(); };
  it('come back in the form and are never saved', async () => { const s = await import('../src/store.js'); Object.assign(s.ui.draft, typed); s.store.level = 2; await nextTick(); expect(await draw('Nickname')).toContain('value="Dở Dang"'); expect([...disk.values()].join()).not.toMatch(/dodang|Dở Dang/); });
  it('go away on sign-up', async () => { const s = await import('../src/store.js'); Object.assign(s.ui.draft, typed); s.start('Mây Nhỏ', 'maynho'); expect(s.ui.draft).toEqual(none); });
  it('go away when another tab signs up, and every draft goes when it wipes', async () => {
    const s = await import('../src/store.js'); Object.assign(s.ui.draft, typed, { jar: 'half' });
    await other(s, { ready: true, name: 'Mây Nhỏ', nick: 'maynho' }); expect(s.ui.draft).toEqual({ ...none, jar: 'half' });
    await other(s, { ready: false, name: '', nick: '' }); expect(s.ui.draft).toEqual(none);
  });
});

describe('ads that are not connected yet', () => {
  it('never offers seeds for one', async () => { const html = await draw('Seeds'); expect(html).toContain(viFile.messages.earnJar); expect(html).not.toContain(viFile.messages.earnAd); });
  it('gives no seeds for one', async () => { const { store, watchAd } = await import('../src/store.js'); const { seeds, ads } = store.wallet; expect(await watchAd()).toBe(0); expect(store.wallet).toMatchObject({ seeds, ads }); });
  it('says so on the privacy page, and has no sample left in the texts', () => { for (const f of Object.values(files)) { expect(sections()).toContain('ads'); expect(JSON.stringify(f)).not.toMatch(/quảng cáo mẫu|chỗ quảng cáo|sample ad|ad space/i); } });
});
