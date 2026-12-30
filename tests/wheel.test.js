import { beforeEach, describe, expect, it, vi } from 'vitest';
import { canSwap, draw, endTurn, keepKnown, newTurn, noTurn, swap } from '../src/services/wheel.js';

const ids = Array.from({ length: 40 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`);
// The same numbers every time for one seed, so a failure can be repeated.
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const fresh = (deck = []) => ({ deck, turn: noTurn(), wallet: { seeds: 6 } });

describe('the deck', () => {
  it('deals 40 different challenges from a new deck', () => {
    let deck = []; const seen = new Set(), rand = dice(1);
    for (let i = 0; i < 40; i += 1) { const got = draw(deck, ids, [], rand); seen.add(got.id); deck = got.deck; }
    expect([...seen].sort()).toEqual(ids); expect(deck).toEqual([]);
  });
  it('puts the avoided ones last after a shuffle, and drops codes it does not know', () => {
    for (let s = 0; s < 50; s += 1) { const { id, deck } = draw([], ids, ['T03', 'T09'], dice(s)); expect([id, ...deck].slice(-2).sort()).toEqual(['T03', 'T09']); expect(new Set([id, ...deck]).size).toBe(40); }
    expect(draw([0, 5, null, 'T99', 'T07', 'T08'], ids)).toEqual({ id: 'T07', deck: ['T08'] });
    expect(draw([3, 1, 2], ids).deck.length).toBe(39);
  });
});

describe('a turn', () => {
  it('never brings back the open or the swapped challenge, however few cards are left', () => {
    for (const all of [ids, ids.slice(0, 8)]) for (const left of [0, 1, 2, 3, all.length - 1]) for (let seed = 0; seed < 200; seed += 1) {
      const rand = dice(seed), s = fresh(all.slice(0, left)); newTurn(s, all, rand);
      for (let round = 0; round < 12; round += 1) {
        const first = s.turn.id; if ((seed + round) % 3) { expect(swap(s, all, rand)).toBe(true); expect(s.turn.id).not.toBe(first); expect(s.turn.out).toBe(first); }
        const { id, out } = s.turn; newTurn(s, all, rand); expect([id, out]).not.toContain(s.turn.id); expect(all).toContain(s.turn.id);
      }
    }
  });
  it('swaps once, for no seeds, and again on the next turn', () => {
    const s = fresh(); expect([canSwap(s.turn), swap(s, ids)]).toEqual([false, false]); newTurn(s, ids); expect(canSwap(s.turn)).toBe(true);
    swap(s, ids); const was = JSON.stringify(s); expect(swap(s, ids)).toBe(false); expect(JSON.stringify(s)).toBe(was); expect(s.wallet).toEqual({ seeds: 6 });
    newTurn(s, ids); expect(canSwap(s.turn)).toBe(true);
  });
  it('ends once, and cannot be swapped afterwards', () => {
    const s = fresh(); expect(endTurn(s.turn)).toBe(false); newTurn(s, ids); expect([endTurn(s.turn), endTurn(s.turn), swap(s, ids)]).toEqual([true, false, false]);
  });
  it('replaces a challenge that left the content, and remembers the swap', () => {
    for (const out of ['', 'T02']) { const s = { deck: ['T02', 'T05'], turn: { id: 'T99', out, done: false } }; keepKnown(s, ids); expect(s.turn).toEqual({ id: out ? 'T05' : 'T02', out, done: false }); }
    for (const turn of [noTurn(), { id: 'T99', out: '', done: true }, { id: 'T01', out: '', done: false }]) { const s = { deck: ['T02'], turn }; keepKnown(s, ids); expect(s).toEqual({ deck: ['T02'], turn }); }
  });
});

describe('the saved turn', () => {
  const disk = new Map(), read = () => JSON.parse(disk.get('lacquan.v2')); let hear;
  const open = async () => { vi.resetModules(); return import('../src/store.js'); };
  const v2 = { v: 2, lang: 'vi', ready: true, name: 'Mây', nick: 'maynho', flowers: { F01: 1 }, level: 1, bed: ['F01'], past: [], jar: [{ t: 'trà', d: '2026-01-01T10:00' }], wallet: { seeds: 6, day: '2999-01-01', jar: 0, challenge: 0, ads: 0 } };
  beforeEach(() => {
    disk.clear(); vi.stubGlobal('addEventListener', (k, f) => { if (k === 'storage') hear = f; });
    vi.stubGlobal('localStorage', { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) });
    vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}) }); vi.stubGlobal('location', { hash: '' }); vi.stubGlobal('navigator', { language: 'vi' });
  });
  it('is mended when damaged, and nothing else is lost', async () => {
    const { nextTick } = await import('vue');
    for (const turn of [undefined, null, 5, 'x', [], {}, { id: 'T01' }, { id: 5, out: '', done: false }, { id: 'T01', out: null, done: false }, { id: 'T01', out: '', done: 1 }]) for (const deck of [undefined, null, 7, [3, 1, 2]]) {
      disk.set('lacquan.v2', JSON.stringify({ ...v2, turn, deck })); const { store } = await open(), k = JSON.stringify({ turn, deck });
      expect(store.turn, k).toEqual(noTurn()); expect(store, k).toMatchObject(v2); newTurn(store, ids); expect(ids, k).toContain(store.turn.id); expect(store.deck.length, k).toBe(39); await nextTick(); // saved, so it does not land on the next one
    }
  });
  it('survives a reload and reaches the other tab', async () => {
    const { nextTick } = await import('vue'); disk.set('lacquan.v2', JSON.stringify(v2)); let s = await open(); newTurn(s.store, ids); swap(s.store, ids); await nextTick(); const turn = { ...s.store.turn };
    s = await open(); expect(s.store.turn).toEqual(turn); expect(canSwap(s.store.turn)).toBe(false); expect(s.store.wallet.seeds).toBe(6);
    const theirs = { id: 'T07', out: '', done: false }; disk.set('lacquan.v2', JSON.stringify({ ...read(), turn: theirs })); hear({ key: 'lacquan.v2' }); expect(s.store.turn).toEqual(theirs);
  });
  it('stays open on a new day and is rewarded once, on the day it is finished', async () => {
    disk.set('lacquan.v2', JSON.stringify({ ...v2, turn: { id: 'T07', out: 'T01', done: false }, wallet: { seeds: 6, day: '2020-01-01', jar: 0, challenge: 3, ads: 0 } })); const { store, reward, newDay } = await open();
    expect(newDay()).toBe(5); expect(store.turn).toEqual({ id: 'T07', out: 'T01', done: false });
    for (let i = 0; i < 2; i += 1) if (endTurn(store.turn)) reward('challenge');
    expect([store.wallet.seeds, store.wallet.challenge]).toEqual([13, 1]);
  });
});
