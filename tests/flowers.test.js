import { beforeEach, describe, expect, it, vi } from 'vitest';
import { levelOf, isOpen, progress, plantFlower, migrate, modelOf } from '../src/services/flowers.js';
import { FLOWERS } from '../src/services/gardenField.js';
import viFile from '../src/i18n/vi.js'; import enFile from '../src/i18n/en.js';
import bundled from '../server/config.json';
const messages = { vi: viFile.messages, en: enFile.messages };

const list = bundled.flowers, sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const tally = (s) => { const o = {}; [...s.past.map((p) => p.bed), s.bed].flat().forEach((id) => { o[id] = (o[id] || 0) + 1; }); return o; };
const blank = () => ({ flowers: {}, level: 1, bed: [], past: [] });
const old = (planted, rare) => ({ v: 1, lang: 'vi', ready: true, nick: 'may.nho', tag: '1234', wallet: { seeds: 6, day: '2026-12-30', jar: 1, challenge: 0, ads: 0 }, planted, rare, jar: [{ t: 'cà phê', d: '2026-12-01T08:00:00.000Z' }], alerts: { daily: true, rest: false, time: '09:00', sent: {} } });

describe('levels', () => {
  it('climbs with the flower of the current level only', () => {
    expect(levelOf({ F01: 9 }, list)).toBe(1); expect(levelOf({ F01: 10 }, list)).toBe(2); expect(levelOf({ F01: 60 }, list)).toBe(2); expect(levelOf({ F01: 60, F02: 20 }, list)).toBe(3);
    expect(levelOf({ F01: 9 }, list.map((f) => ({ ...f, need: f.need && 5 })))).toBe(2);
  });
  it('never drops, and stops at the last flower', () => {
    const more = list.map((f) => ({ ...f, need: f.need && 500 }));
    expect(levelOf({ F01: 10 }, more, 2)).toBe(2); expect(levelOf({ F10: 5000 }, list, 10)).toBe(10); expect(progress({ F10: 3 }, 10, list)).toEqual({ id: 'F10', have: 3, need: null });
    expect(levelOf({ F01: 9, F02: 9 }, [{ id: 'F01', need: 1 }, { id: 'F02', need: 1 }])).toBe(2);
  });
  it('refuses a locked flower and changes nothing', () => {
    const s = blank(); expect(isOpen('F02', 1, list)).toBe(false); expect(plantFlower(s, 'F02', list, 'd')).toBe(null); expect(plantFlower(s, 'nope', list, 'd')).toBe(null); expect(s).toEqual(blank());
  });
  it('tells which flower has just opened', () => {
    const s = blank(); for (let i = 0; i < 9; i++) expect(plantFlower(s, 'F01', list, 'd')).toEqual({ opened: '', archived: false });
    expect(plantFlower(s, 'F01', list, 'd').opened).toBe('F02'); expect(plantFlower(s, 'F01', list, 'd').opened).toBe(''); expect(s.level).toBe(2);
  });
  it('puts a garden of 1,000 away and keeps counting', () => {
    const s = { flowers: { F01: 981, F02: 18 }, level: 2, bed: [...Array(981).fill('F01'), ...Array(18).fill('F02')], past: [] };
    expect(plantFlower(s, 'F02', list, 'a')).toEqual({ opened: '', archived: false }); expect([s.bed.length, s.past.length]).toEqual([1000, 0]);
    expect(plantFlower(s, 'F02', list, '2026-12-30')).toEqual({ opened: 'F03', archived: true });
    expect(s.past.map((p) => [p.d, p.bed.length])).toEqual([['2026-12-30', 1000]]); expect(s.bed).toEqual(['F02']); expect(s.flowers).toEqual({ F01: 981, F02: 20 }); expect(s.level).toBe(3);
  });
});

describe('version 1 data', () => {
  for (const n of [0, 9, 10, 28, 450, 1005]) for (const rare of [undefined, [false, false, false, false], [true, false, true, true]]) it(`moves ${n} patches, rare: ${rare}`, () => {
    const a = old(n, rare), copy = structuredClone(a), s = migrate(a, list), extra = rare?.filter(Boolean).length || 0;
    expect(a).toEqual(copy); expect(sum(s.flowers)).toBe(n + extra); expect(tally(s)).toEqual(s.flowers); expect(s.bed.length).toBeLessThanOrEqual(1000); for (const p of s.past) expect(p.bed.length).toBe(1000);
    const { planted, rare: r, v, ...rest } = copy; expect(s).toMatchObject(rest); expect(s.v).toBe(2); expect(s).not.toHaveProperty('planted'); expect(s).not.toHaveProperty('rare');
    expect(s.level).toBe({ 0: 1, 9: 1, 10: 2, 28: 2, 450: 10, 1005: 10 }[n]);
  });
  it('fills the levels in order, and ignores a broken count', () => {
    expect(migrate(old(28), list).flowers).toEqual({ F01: 10, F02: 18 }); expect(migrate(old(0, [true, true, true, true]), list).bed).toEqual(['F07', 'F08', 'F09', 'F10']);
    for (const x of [-3, 2.5, '28', null, undefined, NaN]) expect(migrate(old(x), list).bed).toEqual([]);
  });
});

describe('storage', () => {
  const disk = new Map(), read = (k) => JSON.parse(disk.get(k));
  const open = async () => { vi.resetModules(); return import('../src/store.js'); };
  beforeEach(() => {
    disk.clear();
    vi.stubGlobal('localStorage', { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) });
    vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}) }); vi.stubGlobal('location', { hash: '' }); vi.stubGlobal('navigator', { language: 'vi' });
  });
  it('writes v2 at once, keeps v1 for one visit, then removes it', async () => {
    const v1 = JSON.stringify(old(28, [true, false, false, false])); disk.set('lacquan.v1', v1);
    await open(); expect(disk.get('lacquan.v1')).toBe(v1); const first = read('lacquan.v2'); expect(first.flowers).toEqual({ F01: 10, F02: 18, F07: 1 });
    const { store } = await open(); expect(disk.has('lacquan.v1')).toBe(false); expect(read('lacquan.v2')).toEqual(first); expect(JSON.parse(JSON.stringify(store))).toEqual(first);
  });
  it('goes back to v1 when v2 is broken', async () => {
    for (const broken of ['{oops', 'null', '{"v":2}', '{"v":2,"level":1,"flowers":{},"bed":5,"past":[]}']) {
      disk.set('lacquan.v1', JSON.stringify(old(28))); disk.set('lacquan.v2', broken);
      const { store } = await open(); expect(store.bed.length, broken).toBe(28); expect(read('lacquan.v2').level).toBe(2); expect(disk.has('lacquan.v1')).toBe(true);
    }
  });
  it('makes room by replacing v1 when both copies do not fit', async () => {
    const { nextTick } = await import('vue'), o = { ...old(28), jar: Array.from({ length: 60 }, (_, i) => ({ t: 'x'.repeat(50), d: `2026-01-01T00:${String(i).padStart(2, '0')}` })) }, cap = JSON.stringify(o).length * 1.5;
    vi.stubGlobal('localStorage', { getItem: (k) => disk.get(k) ?? null, removeItem: (k) => disk.delete(k), setItem: (k, v) => { if ([...disk].reduce((n, [a, b]) => n + (a === k ? 0 : b.length), v.length) > cap) throw new Error('full'); disk.set(k, v); } });
    disk.set('lacquan.v1', JSON.stringify(o)); let { store } = await open(); store.jar.push({ t: 'new', d: '2026-02-01T00:00' }); await nextTick();
    ({ store } = await open()); expect(store.jar.length).toBe(61); expect(disk.has('lacquan.v1')).toBe(false);
  });
  it('follows the other tab, and never lets an old tab bring erased words back', async () => {
    const { nextTick } = await import('vue'); let hear; vi.stubGlobal('addEventListener', (k, f) => { if (k === 'storage') hear = f; });
    const v1 = old(28), more = JSON.stringify({ ...v1, jar: [...v1.jar, { t: 'from the old tab', d: '2026-05-05T10:00' }] });
    disk.set('lacquan.v1', JSON.stringify(v1)); const s = await open(), n = s.store.jar.length;
    disk.set('lacquan.v1', more); hear({ key: 'lacquan.v1', newValue: more }); expect(s.store.jar.length).toBe(n + 1); await nextTick();
    const theirs = JSON.stringify({ ...read('lacquan.v2'), nick: 'other', bed: ['F01'] }); disk.set('lacquan.v2', theirs); hear({ key: 'lacquan.v2', newValue: theirs }); await nextTick();
    expect([s.store.nick, s.store.bed.length]).toEqual(['other', 1]); expect(disk.get('lacquan.v2')).toBe(theirs);
    s.store.nick = 'mine'; await nextTick(); expect(read('lacquan.v2').nick).toBe('mine');
    s.removeNote('2026-05-05T10:00'); disk.set('lacquan.v1', more); hear({ key: 'lacquan.v1', newValue: more }); expect(disk.has('lacquan.v1')).toBe(false); expect(s.store.jar.length).toBe(n);
  });
  it('mends damaged fields and keeps the good ones', async () => {
    for (const bad of [{ wallet: {} }, { wallet: null }, { wallet: { seeds: 'x', day: 5 } }, { jar: null }, { jar: [null, { t: 5 }, { t: 'ok', d: '2026-01-01T10:00' }] }, { alerts: null }, { deck: 3 }]) {
      disk.clear(); disk.set('lacquan.v1', JSON.stringify({ ...old(28), ...bad })); const { store } = await open(), k = JSON.stringify(bad);
      expect(Number.isInteger(store.wallet.seeds), k).toBe(true); expect(store.wallet.day, k).toMatch(/^\d{4}-/); expect(store.jar.every((n) => n.t && n.d), k).toBe(true); expect(store.alerts.time, k).toBeTruthy(); expect(Array.isArray(store.deck), k).toBe(true); expect(store.nick, k).toBe('may.nho'); expect(store.bed.length, k).toBe(28);
    }
    disk.clear(); disk.set('lacquan.v2', JSON.stringify({ v: 2, level: 1, flowers: { F01: 1 }, bed: ['F01'], past: [{}, null, { d: '', bed: ['F01'] }] })); expect((await open()).store.past.length).toBe(1);
  });
  it('closes the out-of-seeds sheet when a new day brings seeds', async () => {
    disk.set('lacquan.v1', JSON.stringify(old(28))); const { store, ui, newDay } = await open(); store.ready = true; store.wallet.day = '2020-01-01'; ui.out = true; expect(newDay()).toBe(5); expect(ui.out).toBe(false);
  });
  it('climbs when a new config asks for less', async () => {
    const { nextTick } = await import('vue'); disk.set('lacquan.v1', JSON.stringify(old(28))); const { store } = await open(); expect(store.level).toBe(2);
    const { config } = await import('../src/services/config.js'), was = config.value; config.value = { ...was, flowers: was.flowers.map((f) => (f.id === 'F02' ? { ...f, need: 10 } : f)) }; await nextTick(); expect(store.level).toBe(3); config.value = was;
  });
  it('starts fresh with nothing saved', async () => { const { store } = await open(); expect([store.v, store.level, store.bed.length, store.ready]).toEqual([2, 1, 0, false]); });
  it('leaves no copy in v1 after wiping, or deleting one note', async () => {
    const { nextTick } = await import('vue');
    disk.set('lacquan.v1', JSON.stringify(old(28))); let s = await open(); expect(disk.has('lacquan.v1')).toBe(true);
    s.ui.draft.jar = 'half'; s.wipe(); await nextTick(); expect(s.ui.draft).toEqual({ jar: '', garden: '', name: '', nick: '', own: false }); expect(disk.has('lacquan.v1')).toBe(false); expect(read('lacquan.v2')).toMatchObject({ nick: '', jar: [], bed: [], past: [], flowers: {}, level: 1 });
    disk.clear(); disk.set('lacquan.v1', JSON.stringify(old(28))); s = await open();
    s.removeNote(s.store.jar[0].d); await nextTick(); expect(disk.has('lacquan.v1')).toBe(false); expect(read('lacquan.v2')).toMatchObject({ nick: 'may.nho', jar: [] });
  });
});

it('draws all ten flowers with their own shape', () => { expect(list.map((f) => FLOWERS[modelOf(f.id)].id)).toEqual(list.map((f) => f.id)); expect(modelOf('F99')).toBe(0); });
it('has the flower words in both languages', () => { for (const k of ['flowers', 'level', 'blooms', 'opened', 'openNext', 'hintNeed', 'hintLeft', 'hintFree', 'plantThis', 'past']) for (const l of ['vi', 'en']) expect(messages[l][k], `${l} ${k}`).toBeTruthy(); });

describe('two tabs at the same moment', () => {
  const disk = new Map(), read = () => JSON.parse(disk.get('lacquan.v2')); let queue;
  const v2 = { v: 2, lang: 'vi', ready: true, name: 'Mây', nick: 'maynho', flowers: {}, level: 1, bed: [], past: [], jar: [], wallet: { seeds: 6, day: '2999-01-01', jar: 0, challenge: 0, ads: 0 } };
  const open = async () => { vi.resetModules(); const s = await import('../src/store.js'); return { ...s, nextTick: (await import('vue')).nextTick }; }; // each copy has its own memory, like a tab; neither hears the other's "storage" event
  beforeEach(() => {
    disk.clear(); disk.set('lacquan.v2', JSON.stringify(v2)); queue = Promise.resolve(); vi.stubGlobal('addEventListener', () => {});
    vi.stubGlobal('localStorage', { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) });
    vi.stubGlobal('navigator', { language: 'vi', locks: { request: (_, f) => { const p = queue.then(f); queue = p.catch(() => {}); return p; } } });
  });
  const put = (s, t) => s.alone(() => { s.store.jar.push({ t, d: `2026-01-01T10:00:0${t}` }); return s.reward('jar'); });
  it('keep both changes', async () => {
    const a = await open(), b = await open(); await Promise.all([put(a, '1'), put(b, '2'), put(a, '3'), put(b, '4')]);
    expect(read().jar.map((n) => n.t)).toEqual(['1', '2', '3', '4']); expect(read().wallet).toMatchObject({ seeds: 9, jar: 3 });
  });
  it('remove a note only once, never its neighbour', async () => {
    const a = await open(), b = await open(); await put(a, '1'); await put(a, '2'); await b.alone(() => {});
    const d = a.store.jar[1].d; await Promise.all([a, b].map((s) => s.alone(() => s.removeNote(d)))); expect(read().jar.map((n) => n.t)).toEqual(['1']);
  });
  it('a failed change lets the next one through', async () => { const a = await open(); await expect(a.alone(() => { throw new Error('x'); })).rejects.toThrow('x'); await put(a, '1'); expect(read().jar.length).toBe(1); });
  it('keeps what could not be saved', async () => {
    const a = await open(), { setItem } = localStorage; localStorage.setItem = () => { throw new Error('full'); }; await put(a, '1'); await put(a, '2'); expect(a.store.jar.length).toBe(2);
    localStorage.setItem = setItem; await put(a, '3'); expect(read().jar.length).toBe(3);
  });
  it('works without locks', async () => { vi.stubGlobal('navigator', { language: 'vi' }); const a = await open(), b = await open(); await put(a, '1'); await put(b, '2'); expect(read().jar.length).toBe(2); });
});
