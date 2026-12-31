import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { KINDS, at, bar, length, watch } from '../src/services/breath.js'; import { play, score } from '../src/services/music.js';
import { stayAwake } from '../src/services/awake.js';
import viFile from '../src/i18n/vi.js'; import enFile from '../src/i18n/en.js';

const look = (kind, s) => { const { phase, left, round } = at(kind, s * 1000); return [phase, left, round]; };
describe('the rhythm', () => {
  it('lasts as long as promised', () => { expect(['easy', 'box', 'body'].map((k) => [KINDS[k].rounds, length(k) / 1000])).toEqual([[6, 60], [4, 64], [6, 60]]); });
  it('easy: 4 in, 6 out', () => { expect([0, 3.9, 4, 9.99, 10, 59.99].map((s) => look('easy', s))).toEqual([['in', 4, 1], ['in', 1, 1], ['out', 6, 1], ['out', 1, 1], ['in', 4, 2], ['out', 1, 6]]); });
  it('box: four steps of 4', () => { expect([0, 3.9, 4, 10, 12, 16, 63.9].map((s) => look('box', s))).toEqual([['in', 4, 1], ['in', 1, 1], ['hold', 4, 1], ['out', 2, 1], ['rest', 4, 1], ['in', 4, 2], ['rest', 1, 4]]); });
  it('body: six parts of 10', () => { expect([0, 3.9, 10, 59.9].map((s) => look('body', s))).toEqual([['part', 10, 1], ['part', 7, 1], ['part', 10, 2], ['part', 1, 6]]); for (const f of [viFile, enFile]) expect(f.lists.bodyParts).toHaveLength(6); });
  it('ends, and stays ended', () => { for (const k in KINDS) for (const more of [0, 1, 1e6]) expect(at(k, length(k) + more)).toMatchObject({ phase: 'done', done: true }); });
  it('never jumps: the flower opens and closes without a leap', () => { for (const k in KINDS) for (let ms = 20; ms < length(k); ms += 20) expect(Math.abs(at(k, ms).open - at(k, ms - 20).open), `${k} ${ms}`).toBeLessThan(0.02); });
});
it('goes on where it was after 30 seconds away', () => {
  const w = watch(); w.start(1000); expect(w.ms(6000)).toBe(5000); w.pause(6000); w.pause(9000); expect(w.ms(36000)).toBe(5000); w.start(36000); w.start(37000); expect(w.ms(38000)).toBe(7000);
});
describe('the music', () => {
  it('fills the whole minute, in every kind, and ends on the first chord', () => { for (const k in KINDS) { const full = length(k) / 1000, s = score(bar(k), full), pads = s.filter((n) => n.kind === 'pad'); expect(full % bar(k)).toBe(0); expect(pads).toHaveLength(4 * full / bar(k)); expect(pads.slice(-4).map((n) => n.note)).toEqual(pads.slice(0, 4).map((n) => n.note)); expect(Math.max(...pads.map((n) => n.at + n.long))).toBe(full); } });
  it('can join halfway', () => { const s = score(10, 60, 25); expect(Math.min(...s.map((n) => n.at))).toBe(25); expect(s.filter((n) => n.at === 25 && n.kind === 'pad').map((n) => n.long)).toEqual([5, 5, 5, 5]); });
  it('is quiet where there is no sound', () => { for (const A of [undefined, class { constructor() { throw new Error('no'); } }]) { const p = play(10, 60, 0, A); p.hold(); p.go(); p.end(); } });
});
describe('keeping the screen on', () => {
  const later = () => { let ok; const p = new Promise((a) => { ok = a; }); return { p, ok }; }, flush = () => new Promise((r) => { setTimeout(r); });
  it('lets go when told, even if the answer comes late', async () => {
    const release = vi.fn(async () => {}); let stop = stayAwake({ wakeLock: { request: async () => ({ release }) } }); await flush(); stop(); expect(release).toHaveBeenCalledTimes(1);
    const slow = later(); stop = stayAwake({ wakeLock: { request: () => slow.p } }); stop(); slow.ok({ release }); await flush(); expect(release).toHaveBeenCalledTimes(2);
  });
  it('is quiet where it cannot', async () => { stayAwake({})(); stayAwake({ wakeLock: { request: async () => { throw new Error('no'); } } })(); await flush(); });
});
describe('on Explore', () => {
  beforeEach(() => { vi.resetModules(); vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} }); vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}), querySelector: () => null }); vi.stubGlobal('navigator', { language: 'vi' }); vi.stubGlobal('location', { hash: '', search: '', href: 'https://a.b/' }); });
  it('shows Another angle as coming soon, and not as a button', async () => {
    const { change, i18n } = await import('../src/i18n/index.js'); await change('vi'); const html = await renderToString(createSSRApp((await import('../src/views/Explore.vue')).default).use(i18n));
    const card = html.match(/<(\w+) class="card [^"]*later[^"]*".*?<\/\1>/g); expect(card).toHaveLength(1); expect(card[0]).toMatch(/^<div/); expect(card[0]).toContain('Đổi góc nhìn'); expect(card[0]).toContain('Sắp có'); expect(html).not.toContain('<h2');
  });
});
