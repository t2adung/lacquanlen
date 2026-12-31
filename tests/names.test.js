import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkName, checkNickname, cleanName, makeNick, splitNames } from '../src/services/nickname.js';
import viFile from '../src/i18n/vi.js'; import enFile from '../src/i18n/en.js';
const lists = { vi: viFile.lists, en: enFile.lists };

const all = (check, list, code) => { for (const n of list) expect(check(n), JSON.stringify(n)).toBe(code); };
describe('display name', () => {
  it('takes ordinary names', () => all(checkName, ['Mây Nhỏ', '李明', 'Ab', 'Đ'.repeat(20), '  Mây   Nhỏ ', 'Ma\u0302y', 'Mây ❤️', 'O’Hara', 'Ｍây', 'Lạc Quan', 'Hỗ trợ bạn', 'Badminton', 'Dcm', 'may.nho'], ''));
  it('refuses the wrong length', () => all(checkName, ['', '  ', 'A', 'a'.repeat(21), '\u3164\u3164', '\ufe0f\ufe0f', 'a\u200b'], 'length'));
  it('refuses links, symbols and phone numbers, in any disguise', () => all(checkName, ['me@x', '<b>', 'abc.com', 'www.x', 'http://x', 'zalo 0901234', 'zalo ０９０１２３４', 'zalo ٠٩٠١٢٣٤', '०९०१२३४५', 'me＠x', '＜b＞', 'abc．com', 'ｗｗｗ.x', 'zalo 090\u200b1234'], 'contact'));
  it('refuses blocked words', () => all(checkName, ['Admin', 'FUCK you', 'ĐỊT', 'Đi\u0323t', 'Hỗ trợ', 'Quản trị', 'Lạc quan lên', 'Stay positive', 'Admin1', 'Adm1n', 'Support 24', 'Nhóm Lạc Quan Lên', 'ａｄｍｉｎ', 'Ⓐⓓⓜⓘⓝ', 'ad\u200bmin'], 'word'));
  it('is stored clean', () => { expect(cleanName(' \u202eMa\u0302y\n Nhỏ\u200b ')).toBe('Mây Nhỏ'); });
});
describe('nickname', () => {
  it('takes ordinary nicknames', () => all(checkNickname, ['maynho', 'may.nho', 'may_nho1', '@MayNho', ' maynho ', 'a12345', 'badminton', 'hotrongnghia', 'quantrinh', 'supporter', 'ecosystem', 'shitake', 'lon.nuoc', 'cac.ban', 'du.lich', 'buoi.sang', 'bulon', 'editmenu', 'phuc.nguyen'], ''));
  it('refuses the wrong shape', () => all(checkNickname, ['', 'abc', 'a'.repeat(21), '1maynho', 'mây.nhỏ', 'may nho', '.maynho', '@@maynho', 'may\nnho', '\u212aelvin'], 'shape'));
  it('refuses links and phone numbers', () => all(checkNickname, ['may.vn', 'may.com.x', 'a0901234', 'a1b2c3d4e5f6'], 'contact'));
  it('refuses blocked words', () => all(checkNickname, ['admin1', 'ad.min', 'adm1n', 'the.admin', 'Support', 'ad2min', 'quan.tri', 'lacquanlen', 'stay_positive', 'fuck.you', 'you_fuck1', 'sh1t.may', 'yeulacquanlen', 'xmoderatorx', 'theadmin', 'adminhn', 'hotro99', 'ditme', 'd1t_me', 'anh.vcl', 'con_cac'], 'word'));
  it('comes from the name', () => {
    expect(makeNick('Mây Nhỏ', '1234')).toBe('maynho'); expect(makeNick('Bơ', 'x')).toBe('bo1000'); expect(makeNick('2 Con Mèo', '1234')).toBe('conmeo'); expect(makeNick('Admin', '1234')).toBe('vuon1234'); expect(makeNick('a'.repeat(30), '1234')).toBe('a'.repeat(20));
    for (const l of ['vi', 'en']) for (const n of lists[l].names) { expect(checkName(n), n).toBe(''); expect(checkNickname(makeNick(n, '1234')), n).toBe(''); }
  });
});
describe('one name becomes two', () => {
  const split = (s) => { const a = splitNames({ ready: true, ...s }); expect(splitNames(a)).toEqual(a); expect(a).not.toHaveProperty('tag'); return a; };
  it('follows the table', () => { for (const [nick, name, to] of [['Mây Nhỏ', 'Mây Nhỏ', 'maynho'], ['Đỗ An', 'Đỗ An', 'doan'], ['Bơ', 'Bơ', 'bo1234'], ['李明', '李明', 'vuon1234'], ['may.nho', 'may.nho', 'may.nho']]) expect(split({ nick, tag: '1234' })).toEqual({ ready: true, name, nick: to }); });
  it('always ends with two valid names', () => {
    for (const nick of ['', 5, null, undefined, {}, 'me@x', 'Admin', '0901234567', 'x'.repeat(50), '@MayNho']) for (const tag of ['1234', '', 'abc', 12, null, {}, undefined]) for (const name of [undefined, '', 7, 'Mây', 'Admin']) {
      const s = split({ name, nick, tag }), k = JSON.stringify({ name, nick, tag }); expect(checkNickname(s.nick), k).toBe(''); expect(checkName(s.name), k).toBe('');
    }
  });
  it('keeps good names, and leaves them empty before sign-up', () => { expect(split({ name: 'Mây', nick: 'khac_han' })).toMatchObject({ name: 'Mây', nick: 'khac_han' }); expect(split({ ready: false, nick: 'Mây Nhỏ', tag: '1234', name: 'x' })).toEqual({ ready: false, name: '', nick: '' }); });
});
describe('saved names', () => {
  const disk = new Map(), read = () => JSON.parse(disk.get('lacquan.v2')); let hear;
  const open = async () => { vi.resetModules(); return import('../src/store.js'); };
  const rest = { lang: 'vi', ready: true, wallet: { seeds: 6, day: '2026-12-30', jar: 1, challenge: 0, ads: 0 }, jar: [{ t: 'cà phê', d: '2026-12-01T08:00:00.000Z' }], alerts: { daily: true, rest: false, time: '09:00', sent: {} } };
  const v2 = { ...rest, v: 2, flowers: { F01: 2 }, level: 1, bed: ['F01', 'F01'], past: [], noteDay: '2026-12-30', note: 3, deck: [1] };
  beforeEach(() => {
    disk.clear(); vi.stubGlobal('addEventListener', (k, f) => { if (k === 'storage') hear = f; });
    vi.stubGlobal('localStorage', { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) });
    vi.stubGlobal('document', { documentElement: {}, createElement: () => ({}) }); vi.stubGlobal('location', { hash: '' }); vi.stubGlobal('navigator', { language: 'vi' });
  });
  it('moves version 1', async () => {
    disk.set('lacquan.v1', JSON.stringify({ ...rest, v: 1, planted: 2, nick: 'Mây Nhỏ', tag: '1234' })); const { store } = await open();
    expect(store).toMatchObject({ name: 'Mây Nhỏ', nick: 'maynho', bed: ['F01', 'F01'], jar: rest.jar, alerts: rest.alerts, ready: true }); expect(read()).toMatchObject({ ...rest, name: 'Mây Nhỏ', nick: 'maynho' }); expect(read()).not.toHaveProperty('tag');
  });
  it('moves an older version 2 at once, and changes nothing else', async () => {
    disk.set('lacquan.v2', JSON.stringify({ ...v2, nick: 'Bơ', tag: '1234' })); await open(); expect(read()).toEqual({ ...v2, name: 'Bơ', nick: 'bo1234', turn: { id: '', out: '', done: true }, social: null, usage: { id: '', day: '', items: [] }, voice: false, music: true });
  });
  it('moves what an older tab writes', async () => {
    disk.set('lacquan.v2', JSON.stringify({ ...v2, name: 'Mây Nhỏ', nick: 'maynho' })); const { store } = await open();
    disk.set('lacquan.v2', JSON.stringify({ ...v2, nick: 'Đỗ An', tag: '1234' })); hear({ key: 'lacquan.v2' }); expect(store).toMatchObject({ name: 'Đỗ An', nick: 'doan' }); expect(store).not.toHaveProperty('tag');
    // The older app keeps `name` without knowing it: after a rename there, and after wiping and signing up again there.
    for (const [nick, tag, name, id] of [['Đỗ An', '5678', 'Đỗ An', 'doan'], ['Bơ', '4321', 'Bơ', 'bo4321']]) { disk.set('lacquan.v2', JSON.stringify({ ...v2, name: 'Mây Nhỏ', nick, tag })); hear({ key: 'lacquan.v2' }); expect(store).toMatchObject({ name, nick: id }); }
    disk.set('lacquan.v2', JSON.stringify({ ...v2, name: 'Mây Nhỏ', nick: 'maynho', tag: '' })); hear({ key: 'lacquan.v2' }); expect(store).toMatchObject({ name: 'Mây Nhỏ', nick: 'maynho' });
  });
  it('signs up with both names, stored clean', async () => { const { store, start } = await open(); start('  Mây  Nhỏ ', '@MayNho'); expect(store).toMatchObject({ name: 'Mây Nhỏ', nick: 'maynho', ready: true }); });
});
