// Opens the built app like a real visitor, takes a picture of every screen and checks it (docs/specs/1.13.md, part 6, points 1 to 7).
// npm run build && npm run shots              -> anh-chup/<ngôn ngữ>-<cỡ>-<màn>.png and a list of problems
// npm run shots garden past                   -> only these screens or passes
// PORT=4190 DIST=/tmp/a/dist OUT=/tmp/a/anh npm run shots   -> two people can run it at the same time
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';
import vi from '../src/i18n/vi.js';
import en from '../src/i18n/en.js';
import { missing, startCluster } from '../tests/db/harness.js'; import { fakeServer } from '../tests/db/fakeServer.js';

const messages = { vi: vi.messages, en: en.messages };
const { PORT = 4179, DIST = 'dist', OUT = 'anh-chup' } = process.env;
const chrome = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));
const sizes = [[360, 640], [390, 844], [820, 1180], [1440, 900]];
const views = ['home', 'explore', 'garden', 'gaze', 'flowers', 'jar', 'let-go', 'wheel', 'breathe', 'mind', 'self-care', 'seeds', 'friends', 'me', 'alerts', 'nickname', 'rules', 'backup', 'privacy', 'contact'];
const passes = ['first', 'first-privacy', 'first-contact', 'calm', 'share', 'share-save', 'share-empty', 'note', 'note-give', 'note-save', 'out', 'wheel-open', 'wheel-swapped', 'wheel-how', 'jar-check', 'breathe-run', 'breathe-body', 'breathe-held', 'breathe-done', 'self-care-do', 'self-care-done', 'mind-pairs', 'mind-path', 'mind-odd', 'mind-done', 'past']; // no data yet; the two pages open to people who have not signed up; resting for 40 seconds; a browser that can send pictures, one that cannot, a garden with no flowers; no seeds left, seen after a press on the wheel; the longest challenge open, before and after the free swap; how to do a challenge; the one-tap question; breathing, one part of the body, paused, finished; the longest small thing for oneself, and the thanks after it; the three games, played with the keyboard, and the end of one; a garden of 1,000 flowers put away
// Friends switched on: a second build that talks to tests/db/fakeServer.js, with the real SQL on a throwaway PostgreSQL. One visitor goes through all of them, in this order.
const mates = ['friends-start', 'friends-taken', 'friends-on', 'friends-menu', 'friends-asked', 'friends-sure', 'visit', 'nickname-on', 'privacy-on', 'me-wiping', 'first-on'];
// The main button of each screen, marked data-main, and the text it carries.
const main = { home: 'enterGarden', backup: 'backupGo', garden: 'plant', flowers: 'plantThis', jar: 'drop', 'let-go': 'blow', wheel: 'spin', breathe: 'breatheGo', 'breathe-run': 'stop', 'breathe-body': 'stop', 'breathe-done': 'breathMore', 'self-care-do': 'careDid', 'self-care-done': 'careGo', 'mind-done': 'playAgain', 'wheel-open': 'spin', 'wheel-swapped': 'spin', first: 'begin', nickname: 'save', share: 'shareGo', 'share-save': 'savePic', 'share-empty': 'giftGo', 'friends-start': 'turnOn', 'friends-taken': 'turnOn', visit: 'back', 'nickname-on': 'save', 'first-on': 'begin' };
// Words each screen must show, and words it must not.
const says = { note: ['another', 'shareGo'], 'note-give': ['noteShare', 'savePic', 'shareGo'], 'note-save': ['savePic', 'shareNo'], explore: ['angle', 'soon', 'breathe', 'mind', 'care'], mind: ['game_pairs', 'game_path', 'game_odd', 'mindSafe'], 'mind-pairs': ['newGame'], 'mind-path': ['pathShow', 'pathHint'], 'mind-done': ['mindDone', 'otherGame'], 'self-care': ['careSafe', 'careHelp'], 'self-care-do': ['careOther'], 'self-care-done': ['careThanks', 'carePlant', 'toExplore'], 'breathe-body': ['breathLoose'], 'breathe-held': ['breathHeld', 'breathOn', 'stop'], 'breathe-done': ['breathDone', 'toExplore'], me: ['Mây Nhỏ', '@maynho'], friends: ['Mây Nhỏ', '@maynho', 'nickLocal'], first: ['showName', 'nickname', 'startNote', 'privacy'], privacy: ['privacy'], contact: ['contact', 'contactText', 'contactBug', 'contactNote'], 'first-privacy': ['privacy'], 'first-contact': ['contact', 'contactText'], nickname: ['nickLocal'], share: ['showNick', 'savePic', 'shareSafe'], 'share-save': ['shareNo', 'shareSafe'], 'share-empty': ['gazeEmpty'], out: ['outTitle', 'outText', 'outJar', 'tomorrow'], 'wheel-how': ['gotIt'], 'jar-check': ['humanWhy'], 'wheel-open': ['swap', 'challenge', 'didIt', 'howTo'], 'wheel-swapped': ['challenge', 'didIt'], 'friends-start': ['privacy', 'bothAgree'], 'friends-taken': ['taken'], 'friends-on': ['waits', 'hide', 'seenAs', 'letVisit', 'addBy', 'accept', 'decline', 'visitGo', 'gardenShut'], 'friends-menu': ['blockHint', 'block', 'close'], 'friends-asked': ['blockHint', 'block', 'close'], 'friends-sure': ['inviteCheck', 'inviteSend', 'later'], 'first-on': ['startOn'], visit: ['visitSafe'], 'nickname-on': ['nickKeep'], 'privacy-on': ['Supabase'] };
const never = { 'note-save': ['shareGo'], seeds: ['earnAd'], out: ['outAd'], me: ['#1234'], friends: ['#1234'], 'share-save': ['shareGo'], 'share-empty': ['showNick', 'shareGo', 'savePic'], wheel: ['swap', 'didIt'], 'wheel-swapped': ['swap'] };
const still = ['mind', 'mind-pairs', 'mind-path', 'mind-odd', 'mind-done', 'self-care', 'self-care-do', 'self-care-done', 'breathe', 'breathe-run', 'breathe-body', 'breathe-held', 'breathe-done', 'home', 'garden', 'jar', 'let-go', 'wheel', 'wheel-open', 'wheel-swapped']; // never scroll at 360×640
const only = process.argv.slice(2), odd = only.filter((v) => ![...views, ...passes, ...mates].includes(v));
if (odd.length) { console.log(`Không có màn: ${odd.join(', ')}. Chọn trong: ${[...views, ...passes, ...mates].join(', ')}`); process.exit(1); }
const { challenges, care } = JSON.parse(readFileSync(new URL('../server/config.json', import.meta.url)));
const longest = (lang) => challenges.reduce((a, b) => (b[lang].join('').length > a[lang].join('').length ? b : a));
const wanted = (v) => !only.length || only.includes(v);

const joys = {
  vi: ['Cà phê sáng nay rất ngon', 'Mẹ gọi điện hỏi thăm', 'Được khen ở chỗ làm', 'Trời mát, đi bộ về nhà', 'Con mèo nằm cạnh cả buổi', 'Ăn tối cùng cả nhà', 'Ngủ một giấc thật sâu'],
  en: ['The coffee was perfect today', 'Mom called to say hi', 'Got praised at work', 'Walked home in cool air', 'The cat sat with me all day', 'Dinner with the whole family', 'Slept really well'],
};
const sample = (lang, planted, seeds = 6) => ({ v: 1, lang, ready: true, nick: 'Mây Nhỏ', tag: '1234', planted, jar: joys[lang].map((t, i) => ({ t, d: `2026-03-${10 + i}T09:20:00.000Z` })), wallet: { seeds, day: new Date().toLocaleDateString('sv'), jar: 0, challenge: 0, ads: 0 } });

// Runs inside the page. Returns the problems found, in Vietnamese.
function inspect({ view, width, height, need, fixed }) {
  const out = [], $$ = (q, el = document) => [...el.querySelectorAll(q)], box = (el) => el.getBoundingClientRect(), px = (n) => Math.round(n * 10) / 10;
  const stage = document.querySelector('.stage'), area = box(stage);
  const seen = (el) => { const r = box(el); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const name = (el) => `<${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? `.${el.className.trim().replace(/\s+/g, '.')}` : ''}> "${(el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;

  // 1. nothing wider than the screen
  for (const el of [document.documentElement, ...$$('.app,.stage,.scrim')]) if (el.scrollWidth > el.clientWidth) out.push(`1 tràn ngang ${el.scrollWidth - el.clientWidth}px ở ${el === document.documentElement ? 'html' : name(el).split('>')[0]}>`);

  // 2. the main button is in full view and nothing covers it
  if (need) {
    const all = $$('[data-main]').filter(seen);
    if (all.length !== 1) out.push(`2 cần đúng 1 nút data-main, đang có ${all.length}`);
    for (const el of all) {
      const r = box(el);
      if (!el.textContent.includes(need)) out.push(`2 data-main phải là nút "${need}", đang là ${name(el)}`);
      const l = Math.max(0, area.left), t = Math.max(0, area.top), rr = Math.min(width, area.right), b = Math.min(height, area.bottom);
      if (r.left < l - 0.5 || r.top < t - 0.5 || r.right > rr + 0.5 || r.bottom > b + 0.5) out.push(`2 nút chính nằm ngoài vùng nhìn thấy: ${px(r.left)},${px(r.top)} tới ${px(r.right)},${px(r.bottom)}, vùng thấy ${px(l)},${px(t)} tới ${px(rr)},${px(b)}`);
      else if ([0.1, 0.5, 0.9].some((k) => !el.contains(document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2)))) out.push('2 nút chính bị che');
    }
  }

  // 3. no scrolling on the smallest phone
  if (fixed) for (const el of [stage, ...$$('*', stage).filter((e) => !e.matches('textarea,select') && /auto|scroll/.test(getComputedStyle(e).overflowY))]) if (el.scrollHeight > el.clientHeight + 1) out.push(`3 phải cuộn ${el.scrollHeight - el.clientHeight}px ở ${name(el).split('>')[0]}>`);

  // 4. no cut text in buttons, headings and cards. A picture may run past its card on purpose, so the words are measured too.
  const textOut = (el) => {
    const r = box(el), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) { if (!n.data.trim()) continue; range.selectNodeContents(n); for (const q of range.getClientRects()) if (q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1) return true; }
    return false;
  };
  const ask = view === 'garden' ? document.querySelector('label[for=viec]') : null, told = new Set();
  for (const el of $$('button,h1,h2,h3,label,.card,.tile,.box,.bloom,.preview,.preview>div,.rows>*,[data-card]')) {
    if (!seen(el) || el.matches('.unseen') || (ask && (el === ask || ask.contains(el)))) continue;
    for (const e of [el, ...$$('*', el)]) {
      if (told.has(e) || e instanceof SVGElement || e.matches('input,select,textarea,option,img') || (ask && (e === ask || e.contains(ask))) || !e.textContent.trim() || !e.clientWidth) continue;
      const css = getComputedStyle(e); if (e !== el && !/hidden|clip/.test(css.overflow)) continue;
      const dx = e.scrollWidth - e.clientWidth, dy = e.scrollHeight - e.clientHeight;
      if ((dx > 1 || dy > 1) && (css.textOverflow === 'ellipsis' || textOut(e))) { told.add(e); out.push(`4 chữ bị cắt ${dx > 1 ? `ngang ${dx}px ` : ''}${dy > 1 ? `dọc ${dy}px ` : ''}ở ${name(e)}`); }
    }
  }

  // 5. big enough to tap
  for (const el of $$('.app button,.app a[href],.app input[type=range]').filter(seen)) {
    const r = box(el), min = el.closest('.chips') ? 32 : 44;
    if (r.width < min - 0.01 || r.height < min - 0.01) out.push(`5 nút nhỏ ${px(r.width)}×${px(r.height)}, cần ${min}: ${name(el)}`);
  }

  // 6. centred column on the web, short fields on a tablet
  if (width === 1440) {
    const pages = $$('.page').filter(seen);
    if (!pages.length && !['home', 'garden', 'gaze', 'calm', 'visit'].includes(view)) out.push('6 không thấy .page');
    for (const el of pages) { const r = box(el), off = (r.left + r.right) / 2 - (area.left + area.right) / 2; if (r.width > 1080.5) out.push(`6 .page rộng ${px(r.width)}px`); if (Math.abs(off) > 1) out.push(`6 .page lệch giữa ${px(off)}px`); }
  }
  if (width === 820 && ['jar', 'wheel', 'wheel-open', 'wheel-swapped', 'let-go'].includes(view)) for (const el of $$('input,.pri,.sec,.soft', stage).filter(seen)) if (box(el).width > 560.5) out.push(`6 rộng ${px(box(el).width)}px, tối đa 560: ${name(el)}`);

  // 7. enough garden to look at
  for (const m of $$('.mic', stage).filter(seen)) { const b = box(m), i = box(m.parentElement.querySelector('input')); if (b.width > 44.5 || Math.abs(i.right - b.right - 4) > 1.5) out.push(`nút micro lệch khỏi mép phải của ô: rộng ${px(b.width)}px, cách mép ${px(i.right - b.right)}px`); }
  if (view === 'garden' && width === 360) { const c = document.querySelector('.stage .scene canvas'), h = c ? box(c).height : 0; if (h < 270) out.push(`7 cảnh vườn cao ${px(h)}px, cần 270`); }
  if (view.startsWith('wheel')) { const h = box(document.querySelector('.wheel')).height; if (h < 200) out.push(`7 vòng quay cao ${px(h)}px, cần 200`); }
  return out;
}

const server = await preview({ build: { outDir: DIST }, preview: { port: Number(PORT) } }), url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: chrome, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (/^(vi|en)-\d+-[a-z-]+\.png$/.test(f)) rmSync(join(OUT, f)); // only our own pictures, OUT may be any folder
let bad = 0;
const say = (x) => { bad += 1; console.log('LỖI', x); };

// Answers "tap the star" the way a person does: reads the question, then finds that picture.
async function tapRight(page) { const title = await page.locator('.human-check h2').innerText(); for (const b of await page.locator('.picks button').all()) if (title.includes(await b.getAttribute('aria-label'))) { await b.click(); return; } }

// One calm minute, with the clock of the page moved by hand so nobody waits a minute.
async function breathe(page, v, t, say, at) {
  const press = (name) => page.getByRole('button', { name, exact: true }).click(), focused = () => page.evaluate(() => document.activeElement.textContent.trim());
  if (v === 'breathe-body') await page.getByRole('button', { name: t.breath_body }).click();
  await page.clock.install(); await press(t.breatheGo); await page.clock.runFor(v === 'breathe-body' ? 12000 : 2500);
  if (await page.locator('nav,.ad').count()) say(`${at}: còn menu hay quảng cáo khi đang thở`);
  if (v === 'breathe-held') {
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await page.clock.runFor(100);
    const was = await page.locator('.word').innerText(); await page.clock.runFor(30000); if (await page.locator('.word').innerText() !== was) say(`${at}: vẫn đếm khi trang bị ẩn`);
    if (await focused() !== t.breathOn) say(`${at}: bàn phím không ở nút Tiếp tục`);
  } else if (v !== 'breathe-done' && await focused() !== t.stop) say(`${at}: bàn phím không ở nút Dừng lại`);
  if (v === 'breathe-done') { await page.clock.runFor(60000); if (await focused() !== t.breathDone) say(`${at}: bàn phím không ở câu kết`); }
}

// Kind to myself: the feeling with the longest words. Nothing may be saved on the way, and half-typed words in the garden stay.
async function kind(page, v, lang, say, at) {
  const t = messages[lang], press = (name) => page.getByRole('button', { name, exact: true }).click(), saved = () => page.evaluate(() => JSON.stringify(localStorage)), words = () => page.locator('.lens strong').innerText();
  const all = care.map((c) => ({ feel: c.feel, words: c[lang] })), top = all.reduce((a, b) => (b.words[0].length + b.words[1].length > a.words[0].length + a.words[1].length ? b : a)), same = all.filter((c) => c.feel === top.feel);
  const was = await saved(), i = [...new Set(all.map((c) => c.feel))].indexOf(top.feel), open = () => page.locator('.feels button').nth(i).click(); await open();
  if (await page.evaluate(() => document.activeElement.tagName) !== 'STRONG') say(`${at}: tiêu điểm không ở việc vừa hiện`);
  const first = await words(), met = new Set([first]); for (let n = 1; n < same.length; n += 1) { await press(t.careOther); met.add(await words()); } await press(t.careOther);
  if (met.size !== same.length || await words() !== first) say(`${at}: "Việc khác" không đi đủ một vòng ${same.length} việc`);
  const find = async () => { for (let n = 0; n < same.length && await words() !== top.words[0]; n += 1) await press(t.careOther); }; await find();
  if (v === 'self-care-done') {
    await press(t.careDid); await press(t.back); if (await words() !== top.words[0]) say(`${at}: quay lại không về đúng việc`); await press(t.back); if (!await page.locator('.feels').count()) say(`${at}: quay lại không về bước chọn`);
    for (const [typed, want] of [['', top.words[2]], ['Đang gõ dở', 'Đang gõ dở']]) {
      await page.evaluate(() => { location.hash = 'garden'; }); await page.fill('#viec', typed); await page.evaluate(() => { location.hash = 'self-care'; }); await page.waitForSelector('.feels'); await open(); await find(); await press(t.careDid); await press(t.careGo); await page.waitForSelector('#viec');
      if (await page.inputValue('#viec') !== want) say(`${at}: ô ở vườn là "${await page.inputValue('#viec')}", cần "${want}"`);
    }
    await page.evaluate(() => { location.hash = 'self-care'; }); await page.waitForSelector('.feels'); await open(); await find(); await press(t.careDid);
  }
  if (await saved() !== was) say(`${at}: có ghi xuống máy`);
}

// The three games, played to the end with the keyboard alone. The clock of the page is moved by hand.
async function games(page, v, t, say, at) {
  const label = () => page.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim()), key = (k) => page.keyboard.press(k), saved = () => page.evaluate(() => JSON.stringify(localStorage)), was = await saved();
  const labels = () => page.locator('.grid button').evaluateAll((a) => a.map((b) => b.getAttribute('aria-label'))), tail = (x) => x.slice(x.indexOf(',') + 2);
  const to = async (i) => { for (let n = 0; n < 40 && await page.evaluate((k) => document.activeElement !== document.querySelectorAll('.grid button')[k], i); n += 1) { const now = await page.evaluate(() => [...document.querySelectorAll('.grid button')].indexOf(document.activeElement)); await key(now > i ? 'Shift+Tab' : 'Tab'); } };
  const hit = async (i) => { await to(i); await key('Enter'); };
  const open = async (name) => { await page.locator('.opt', { hasText: t[`game_${name}`] }).focus(); await key('Enter'); await page.waitForSelector('.grid'); await page.clock.runFor(50); if (!await page.evaluate(() => document.activeElement.matches('.grid button'))) say(`${at}: mở trò mà bàn phím ở "${await label()}"`); };
  await page.clock.install();
  if (v === 'mind-pairs' || v === 'mind-done') {
    await open('pairs'); const by = new Map(), done = new Set();
    for (let i = 0; i < 12; i += 1) { if (done.has(i)) continue; await hit(i); const x = tail((await labels())[i]), mate = by.get(x); if (mate !== undefined && !done.has(mate) && (await page.locator('.tcard.up:not(.ok)').count()) === 1) { await hit(mate); done.add(i); done.add(mate); } else by.set(x, i); if ((await page.locator('.tcard.up:not(.ok)').count()) === 2) { await page.clock.runFor(950); } }
    if (v === 'mind-pairs') return;
    for (const [x, a] of by) { if (done.has(a)) continue; for (let b = 0; b < 12 && !done.has(a); b += 1) { if (b === a || done.has(b)) continue; if (!await page.locator('.tcard').nth(a).evaluate((e) => e.classList.contains('up'))) await hit(a); await hit(b); if (tail((await labels())[b]).startsWith(x)) { done.add(a); done.add(b); } else await page.clock.runFor(950); } }
    await page.clock.runFor(1000);
  }
  if (v === 'mind-path') {
    await open('path'); const lit = () => page.evaluate(() => [...document.querySelectorAll('.sq')].findIndex((b) => b.classList.contains('lit'))), line = () => page.locator('.want').innerText(); let len = 3, slip = true, shot = [];
    while (len <= 8) {
      const seq = []; let last = -1; for (let n = 0; n < 200 && await line() !== t.pathTap.replace('{n}', len); n += 1) { await page.clock.runFor(100); const now = await lit(); if (await line() === t.pathWatch.replace('{n}', len) && now >= 0 && last < 0) seq.push(now); last = now; }
      if (seq.length !== len) { say(`${at}: chuỗi dài ${seq.length}, cần ${len}`); return; }
      if (shot.length && !seq.join().startsWith(shot.join())) say(`${at}: chuỗi đã đổi`); shot = seq;
      if (slip) { slip = false; await hit((seq[0] + 1) % 4); if (await line() !== t.pathWrong) say(`${at}: chạm sai không có lời nhắc`); await page.clock.runFor(400); continue; }
      for (const i of seq) await hit(i); len += 1; await page.clock.runFor(400);
    }
    await page.clock.runFor(1000); if (await label() !== t.mindDone) say(`${at}: chơi hết mà chưa xong`); await page.getByRole('button', { name: t.playAgain, exact: true }).focus(); await key('Enter'); await page.clock.runFor(1500);
  }
  if (v === 'mind-odd') {
    await open('odd');
    for (let r = 1; r <= 5; r += 1) { const all = (await labels()).map(tail), at_ = all.findIndex((x) => all.indexOf(x) === all.lastIndexOf(x)); await hit(at_ ? 0 : 1); if (await page.locator('.want').innerText() !== t.oddWrong) say(`${at}: chạm sai không có lời nhắc`); if (r === 5) return; await hit(at_); await page.clock.runFor(950); }
  }
  if (await saved() !== was) say(`${at}: có ghi xuống máy`);
}

async function shoot({ lang, size: [width, height], list }) {
  const page = await browser.newPage({ viewport: { width, height }, locale: lang });
  const turn = list[0].startsWith('wheel-') ? { id: longest(lang).id, out: list[0] === 'wheel-swapped' ? challenges.find((c) => c !== longest(lang)).id : '', done: false } : undefined;
  let at = `${lang} ${width}×${height}`;
  try {
    page.on('pageerror', (e) => say(`${at}: ${e.message}`));
    if (!list[0].startsWith('first')) await page.addInitScript((s) => { if (!localStorage.getItem('lacquan.v1') && !localStorage.getItem('lacquan.v2')) localStorage.setItem('lacquan.v1', JSON.stringify(s)); }, { ...sample(lang, { past: 1028, 'share-empty': 0 }[list[0]] ?? 28, list[0] === 'out' ? 0 : 6), turn });
    if (/^(share|note)/.test(list[0])) await page.addInitScript((can) => { navigator.canShare = can ? () => true : undefined; navigator.share = can ? async () => {} : undefined; }, ['share', 'note-give'].includes(list[0]));
    const home = `${url}?lang=${lang}`; // a first visit is in Vietnamese unless the link says otherwise
    await page.goto(list[0].startsWith('first-') ? `${home}#${list[0].slice(6)}` : home); // straight to the page, as from a link
    await page.waitForSelector('.app', { timeout: 10000 }); // drawn once the language file is here
    // Half-typed names survive a visit to the privacy and contact pages, are never saved, and each page opens at its top with the title in focus.
    if (list[0] === 'first') {
      at = `${lang} ${width}×${height} first, đi và về`; const t = messages[lang], link = (name) => page.getByRole('button', { name, exact: true });
      const top = async (what) => { await page.waitForTimeout(100); const [y, tag] = await page.evaluate(() => [document.querySelector('.stage').scrollTop, document.activeElement.tagName]); if (y || tag !== 'H1') say(`${at}: ${what} mở ở ${y}px, tiêu điểm ở ${tag}`); };
      await page.fill('#ten', 'Dở Dang'); await page.fill('#nick', 'tu.go'); await link(t.privacy).click(); await top('riêng tư'); await link(t.contact).click(); await top('liên hệ'); await link(t.back).click(); await page.waitForTimeout(100);
      const got = await page.evaluate(() => [document.querySelector('#ten')?.value, document.querySelector('#nick')?.value, JSON.stringify(localStorage)]);
      if (got[0] !== 'Dở Dang' || got[1] !== 'tu.go') say(`${at}: mất tên đang gõ, còn "${got[0]}" và "${got[1]}"`);
      if (/Dở Dang|tu\.go/.test(got[2])) say(`${at}: tên đang gõ bị ghi xuống máy`);
      await page.goto('about:blank'); await page.goto(home); await page.waitForSelector('.app', { timeout: 10000 });
    }
    for (const v of list) {
      at = `${lang} ${width}×${height} ${v}`;
      if (!v.startsWith('first')) await page.evaluate((h) => { location.hash = h; }, { calm: 'garden', past: 'flowers', 'share-save': 'share', 'share-empty': 'share', note: 'explore', 'note-give': 'explore', 'note-save': 'explore', out: 'wheel', 'wheel-open': 'wheel', 'wheel-swapped': 'wheel', 'wheel-how': 'wheel', 'jar-check': 'jar' }[v] || v.replace(/^(breathe|self-care|mind)-.*/, '$1'));
      await page.waitForTimeout(350);
      await page.evaluate(() => document.fonts.ready);
      // A canvas means a 3D scene: wait until it is built, then give it time to draw.
      const built = await page.waitForFunction(() => { const c = document.querySelector('.stage .scene canvas'); return !c || (c.__garden && c.classList.contains('on')); }, null, { timeout: 60000 }).catch(() => null);
      if (!built) say(`${at}: cảnh 3D không dựng được`);
      // The right screen, not Home after a wrong address, and a scene where there must be one.
      const want = { first: 'nickname', 'first-privacy': 'privacy', 'first-contact': 'contact', calm: 'garden', past: 'flowers', 'share-save': 'share', 'share-empty': 'share', note: 'explore', 'note-give': 'explore', 'note-save': 'explore', out: 'wheel', 'wheel-open': 'wheel', 'wheel-swapped': 'wheel', 'wheel-how': 'wheel', 'jar-check': 'jar' }[v] || v.replace(/^(breathe|self-care|mind)-.*/, '$1');
      if (!await page.locator(`.app.v-${want}`).count()) say(`${at}: không tới được màn ${want}`);
      if (['garden', 'gaze'].includes(want) && !await page.locator('.stage .scene canvas').count()) say(`${at}: không có cảnh 3D`);
      if (main[v] && !messages[lang][main[v]]) say(`${at}: thiếu chữ của nút chính "${main[v]}"`);
      // The logo stands on every activity screen, whole and clear of the title and the buttons.
      if (/^(flowers|past|jar|let-go|wheel|out|breathe|mind|self-care|garden)/.test(v) && !['breathe-run', 'breathe-body', 'breathe-held'].includes(v)) {
        const wrong = await page.evaluate(() => {
          const logo = document.querySelector('.stage .logo.mini'); if (!logo) return 'thiếu logo'; const a = logo.getBoundingClientRect();
          if (a.width < 100 || a.left < 0 || a.top < 0 || a.right > innerWidth) return 'logo nhỏ hoặc bị cắt';
          const hit = [...document.querySelectorAll('.topbar :is(button, h1), .total > :not(.logo)')].find((e) => { const b = e.getBoundingClientRect(); return b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; });
          return hit && `logo đè lên "${hit.innerText || hit.ariaLabel}"`;
        });
        if (wrong) say(`${at}: ${wrong}`);
      }
      const pic = page.locator('.pic img');
      if (v === 'share' || v === 'share-save') {
        const size = await pic.evaluate(async (i) => { await i.decode(); return `${i.naturalWidth}×${i.naturalHeight}`; }, null, { timeout: 60000 }).catch(() => 'không có');
        if (size !== '960×1280') say(`${at}: ảnh chia sẻ ${size}, cần 960×1280`);
        const h = (await pic.boundingBox().catch(() => null))?.height || 0; if (h < 160) say(`${at}: ảnh chia sẻ cao ${h}px, cần 160`);
      }
      if (v.startsWith('note')) {
        const t = messages[lang], card = page.locator('.sheet'), press = (name) => card.getByRole('button', { name, exact: true }).click(), focus = () => page.evaluate(() => document.activeElement.ariaLabel || document.activeElement.textContent.trim());
        await page.locator('.stage').getByRole('button', { name: t.noteCard }).click();
        if (v !== 'note') {
          await press(t.shareGo); if (await focus() !== t.back) say(`${at}: bàn phím không ở nút Quay lại`);
          await press(t.back); if (await focus() !== t.shareGo) say(`${at}: bàn phím không về nút Chia sẻ`); await press(t.shareGo);
          const size = await page.locator('.shot img').evaluate(async (i) => { await i.decode(); return `${i.naturalWidth}×${i.naturalHeight}`; }, null, { timeout: 60000 }).catch(() => 'không có'); if (size !== '960×1280') say(`${at}: ảnh lời nhắn ${size}, cần 960×1280`);
        }
      }
      if (v === 'out') await page.locator('[data-main]').click();
      if (v === 'wheel-how') await page.getByRole('button', { name: messages[lang].howTo, exact: true }).click();
      if (v.startsWith('breathe-')) await breathe(page, v, messages[lang], say, at);
      if (v.startsWith('self-care-')) await kind(page, v, lang, say, at);
      if (v.startsWith('mind-')) await games(page, v, messages[lang], say, at);
      if (v === 'jar-check') { await page.fill('#vui', 'Trà'); await page.locator('[data-main]').click(); }
      const text = await page.locator(['out', 'jar-check', 'note', 'note-give', 'note-save'].includes(v) ? '.sheet' : '.stage').innerText();
      for (const k of says[v] || []) if (!text.includes(messages[lang][k] || k)) say(`${at}: thiếu chữ "${messages[lang][k] || k}"`);
      if (turn && !longest(lang)[lang].every((x) => text.includes(x))) say(`${at}: thiếu chữ của thử thách dài nhất`);
      for (const k of never[v] || []) if (text.split('\n').some((x) => (k === '#1234' ? x.includes(k) : x.trim() === messages[lang][k]))) say(`${at}: thừa chữ "${messages[lang][k] || k}"`);
      if (v === 'calm') await page.getByRole('button', { name: messages[lang].rest, exact: true }).click({ timeout: 60000 });
      if (await page.evaluate(() => !!document.querySelector('.stage .scene canvas'))) await page.waitForTimeout(1500);
      if (await page.locator('.ad').count()) say(`${at}: có khung quảng cáo khi chưa nối quảng cáo thật`);
      if (v === 'calm' && await page.locator('.ad,nav').count()) say(`${at}: còn quảng cáo hoặc menu khi đang ngắm`);
      if (v.startsWith('first') && await page.locator('.ad,nav').count()) say(`${at}: có quảng cáo hoặc menu khi chưa đăng ký`);
      if (v === 'past') {
        const head = page.getByRole('heading', { name: messages[lang].past, exact: true });
        await head.evaluate((h) => h.scrollIntoView({ block: 'start' }), null, { timeout: 10000 });
        const drawn = await head.evaluateHandle((h) => new Promise((done) => { const end = Date.now() + 60000, look = () => { const ok = [...document.querySelectorAll('.stage img')].some((i) => h.compareDocumentPosition(i) & 4 && i.complete && i.naturalWidth >= 900); if (ok || Date.now() > end) done(ok); else setTimeout(look, 250); }; look(); })).then((h) => h.jsonValue());
        if (!drawn) say(`${at}: chưa có ảnh kỷ niệm của vườn đã cất`);
      }
      // Short animations jump to their end, so nothing is caught half way; endless ones keep going.
      await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* endless */ } }));
      const key = main[v];
      for (const x of await page.evaluate(inspect, { view: v, width, height, need: key && messages[lang][key], fixed: width === 360 && still.includes(v) })) say(`${at}: ${x}`);
      await page.screenshot({ path: join(OUT, `${lang}-${width}-${v}.png`) });
    }
  } catch (e) { say(`${at}: ${e.message.split('\n')[0]}`); } finally { await page.close(); }
}
const run = async (jobs, n) => { await Promise.all(Array.from({ length: n }, async () => { while (jobs.length) await shoot(jobs.shift()); })); };
const each = (list) => (list.length ? ['vi', 'en'].flatMap((lang) => sizes.map((size) => ({ lang, size, list }))) : []);
// Four visitors at a time: the 3D garden is drawn by the CPU here, so more would only slow each other down. The garden of 1,000 comes last, two at a time.
await run([...each(views.filter(wanted)), ...['first', 'first-privacy', 'first-contact'].filter(wanted).flatMap((v) => each([v])), ...each(['calm'].filter(wanted))], 4);
for (const v of ['share', 'share-save', 'share-empty', 'note', 'note-give', 'note-save', 'out', 'wheel-open', 'wheel-swapped', 'wheel-how', 'jar-check', 'breathe-run', 'breathe-body', 'breathe-held', 'breathe-done', 'self-care-do', 'self-care-done', 'mind-pairs', 'mind-path', 'mind-odd', 'mind-done'].filter(wanted)) await run(each([v]), 2);
await run(each(['past'].filter(wanted)), 2);

async function meet(db, back, page0, { lang, size: [width, height] }) {
  const t = messages[lang], page = await browser.newPage({ viewport: { width, height }, locale: lang }); let at = `${lang} ${width}×${height}`;
  const press = (name) => page.getByRole('button', { name, exact: true }).click(), hash = (h) => page.evaluate((x) => { location.hash = x; }, h);
  const person = "from lacquan.data where kind = 'person' and nickname", join_ = async (nick, name, bed = 0) => { const key = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, '0')).join(''); await db.rpc('lq_join', { p_key: key, p_name: name, p_nickname: nick }); if (bed) await db.rpc('lq_garden', { p_key: key, p_bed: [...Array(bed).fill('F01'), ...Array(bed).fill('F02')] }); return { key, id: await db.value(`select id ${person} = '${nick}'`) }; };
  const look = async (v) => {
    at = `${lang} ${width}×${height} ${v}`; if (!wanted(v)) return;
    await page.waitForTimeout(350); await page.evaluate(() => document.fonts.ready);
    if (v === 'visit') { if (!await page.waitForFunction(() => document.querySelector('.stage .scene canvas.on')?.__garden, null, { timeout: 60000 }).catch(() => null)) say(`${at}: cảnh 3D không dựng được`); await page.waitForTimeout(800); }
    const text = await page.locator('.stage').innerText(); for (const k of says[v] || []) if (!text.includes(t[k] || k)) say(`${at}: thiếu chữ "${t[k] || k}"`);
    if (v === 'visit' && await page.locator('.ad,nav').count()) say(`${at}: có quảng cáo hoặc menu khi thăm vườn`);
    await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* endless */ } }));
    for (const x of await page.evaluate(inspect, { view: v, width, height, need: main[v] && t[main[v]] })) say(`${at}: ${x}`);
    await page.screenshot({ path: join(OUT, `${lang}-${width}-${v}.png`) });
  };
  try {
    page.on('pageerror', (e) => say(`${at}: ${e.message}`));
    await page.addInitScript((s) => { if (!localStorage.length) localStorage.setItem('lacquan.v1', JSON.stringify(s)); }, sample(lang, 28, 14));
    await page.goto(page0); await page.waitForSelector('.app'); await hash('friends'); await page.waitForSelector('#nick'); await look('friends-start');
    const held = async (what, want) => { await page.waitForTimeout(120); const got = await page.evaluate(() => { const e = document.activeElement; return e.tagName === 'H1' ? 'H1' : e.id || e.getAttribute('aria-label') || e.textContent.trim(); }); if (got !== want) say(`${at}: bàn phím sau khi ${what} ở "${got}", cần "${want}"`); };
    const key = async (name) => { await page.getByRole('button', { name, exact: true }).focus(); await page.keyboard.press('Enter'); };
    if (back.calls.length || await page.evaluate(() => performance.getEntriesByType('resource').some((r) => /\/rpc\//.test(r.name)))) say(`${at}: đã gọi máy chủ khi chưa bấm bật`);
    await join_('maynho', 'Người Khác'); await press(t.turnOn); await page.waitForSelector('.chips button'); await look('friends-taken');
    await page.locator('.chips button').first().focus(); await page.keyboard.press('Enter'); await held('chọn gợi ý', t.turnOn); await page.keyboard.press('Enter'); await page.waitForSelector('.mates'); await held('bật kết bạn', 'H1');
    const nick = await db.value(`select nickname ${person} like 'maynho_%'`), me = await db.value(`select id ${person} = '${nick}'`);
    const names = lang === 'vi' ? ['Sóc Nâu', 'Nắng Sớm', 'Trà Đào', 'Lá Xanh'] : ['Brown Squirrel', 'Early Sun', 'Peach Tea', 'Green Leaf'];
    const ids = [await join_('socnau', names[0]), await join_('nangsom', names[1], 60), await join_('tradao', names[2], 10), await join_('laxanh', names[3]), await join_('w.mmmmmmmmmmmmmmmmmm', 'WMWMWMWMWMWMWMWMWMWM', 5)];
    for (const x of ids) await db.rpc('lq_ask', { p_key: x.key, p_nickname: nick }); await db.admin(`update lacquan.data set state = 'friends' where kind = 'link' and a <> '${ids[0].id}'`); await db.rpc('lq_garden', { p_key: ids[3].key, p_open: false });
    for (const n of ['khong.co', 'bobeo']) { await page.fill('#ma', n); await press(t.invite); if (n === 'bobeo') { await look('friends-sure'); await page.keyboard.press('Escape'); await held('đóng câu hỏi', t.invite); if (back.calls.some((c) => c.name === 'lq_ask' && c.body.p_nickname === n)) say(`${at}: đã gửi lời mời khi chưa xác nhận`); await press(t.invite); } await press(t.inviteSend); await page.getByText(`@${n}`, { exact: true }).waitFor(); }
    await page.reload(); await page.waitForSelector('.people'); await page.getByText(names[1], { exact: true }).waitFor(); await key(t.hideX.replace('{x}', 'khong.co')); await held('ẩn lời mời', t.hideX.replace('{x}', 'bobeo')); await look('friends-on');
    const blocks = "select count(*) from lacquan.data where state = 'blocked'", dots = page.getByRole('button', { name: t.optionsX.replace('{x}', names[1]), exact: true }); await dots.click(); await page.waitForTimeout(100); await look('friends-menu');
    await press(t.close); await held('đóng bảng chọn', t.optionsX.replace('{x}', names[1]));
    await key(t.optionsX.replace('{x}', names[0])); await held('mở bảng chọn của lời mời', t.blockX.replace('{x}', names[0])); await look('friends-asked'); await page.keyboard.press('Escape'); await held('bấm Esc', t.optionsX.replace('{x}', names[0]));
    await key(t.acceptX.replace('{x}', names[0])); await page.getByRole('button', { name: t.visitX.replace('{x}', names[0]), exact: true }).waitFor(); await held('đồng ý', t.visitX.replace('{x}', names[0]));
    await key(t.optionsX.replace('{x}', 'WMWMWMWMWMWMWMWMWMWM')); await page.keyboard.press('Enter'); await page.waitForTimeout(850); if (await db.value(blocks) !== '0') say(`${at}: bấm dồn vào ••• làm chặn nhầm`); await page.keyboard.press('Enter'); await page.getByText(t.blocked.replace('{x}', 'WMWMWMWMWMWMWMWMWMWM')).waitFor(); await page.waitForTimeout(120);
    if (!await page.evaluate(() => !!document.activeElement.closest('.people li,#ma'))) say(`${at}: bàn phím mất chỗ sau khi chặn`); if (await db.value(blocks) !== '1') say(`${at}: chưa chặn được`);
    await hash('let-go'); await page.fill('.letgo input', 'DAU-NOI-LO'); await page.locator('[data-main]').click(); await tapRight(page); await page.waitForSelector('.bub'); await page.waitForTimeout(200); if (await db.value(`select item || ' ' || people from lacquan.usage_by_day where item = 'let-go'`) !== 'let-go 1') say(`${at}: chưa đếm lượt dùng Nhẹ lòng`); if (back.calls.some((c) => c.text.includes('DAU-NOI-LO')) || await page.evaluate(() => JSON.stringify(localStorage).includes('DAU-NOI-LO'))) say(`${at}: nỗi lo bị lưu hoặc gửi`);
    await hash('friends'); await page.waitForSelector('.people'); await press(t.visitX.replace('{x}', names[1])); await page.waitForSelector('.visit [data-main]'); await look('visit');
    if (await page.evaluate(() => location.href).then((u) => u.includes(ids[1].id))) say(`${at}: mã người bạn nằm trên địa chỉ`);
    await hash('nickname'); await page.waitForSelector('#nick'); await look('nickname-on'); await hash('privacy'); await page.waitForSelector('.by'); await look('privacy-on');
    at = `${lang} ${width}×${height} xóa tài khoản`; const answered = back.rule; await hash('me'); back.rule = () => 'lost'; await press(t.wipe); await press(t.wipeYes); await page.getByText(t.wipeFail).waitFor();
    if (!await page.evaluate(() => JSON.parse(localStorage.getItem('lacquan.v2')).jar.length)) say(`${at}: mất dữ liệu khi không có mạng`);
    let go; back.rule = () => new Promise((ok) => { go = ok; }); await press(t.wipe); await press(t.wipeYes); await look('me-wiping'); at = `${lang} ${width}×${height} đang xóa`;
    await page.keyboard.press('Escape'); await page.locator('.scrim').click({ position: { x: 5, y: 5 } }); await page.getByRole('button', { name: t.keep, exact: true }).click({ force: true }); if (!await page.getByRole('button', { name: t.wiping, exact: true }).count()) say(`${at}: bảng đóng được khi đang xóa`);
    back.rule = answered; go(); await page.waitForSelector('#ten'); if (await page.getByText(t.wipeFail).count()) say(`${at}: còn báo chưa xóa sau khi đã xóa`); await look('first-on'); if (await db.value(`select count(*) from lacquan.data where '${me}' in (id, a, b) or kind = 'use'`) !== '0' || await page.evaluate(() => JSON.parse(localStorage.getItem('lacquan.v2')).social)) say(`${at}: tài khoản vẫn còn`);
  } catch (e) { say(`${at}: ${e.message.split('\n')[0]}`); await page.screenshot({ path: join(OUT, 'loi.png') }).catch(() => {}); } finally { await page.close(); }
}
if (mates.some(wanted)) {
  const why = missing(); if (why) console.log(`BỎ QUA các màn kết bạn: ${why}`);
  else {
    const folder = mkdtempSync(join(tmpdir(), 'lacquan-ban-')), back = Number(PORT) + 2; Object.assign(process.env, { VITE_SUPABASE_URL: `http://127.0.0.1:${back}`, VITE_SUPABASE_KEY: 'khoa' });
    await build({ logLevel: 'error', build: { outDir: folder, emptyOutDir: true } });
    const pg = await startCluster(), site = await preview({ build: { outDir: folder }, preview: { port: Number(PORT) + 1 } });
    try { for (const job of each(['friends-on']).filter((j) => !process.env.ONLY_LANG || j.lang === process.env.ONLY_LANG)) /* two languages can run side by side */ { const db = await pg.database(), fake = await fakeServer(db, back); await meet(db, fake, site.resolvedUrls.local[0], job); await fake.stop(); } } finally { await site.close(); await pg.stop(); rmSync(folder, { recursive: true, force: true }); }
  }
}
await browser.close(); await server.close();
console.log(bad ? `${bad} lỗi` : 'Không có lỗi', `- ảnh ở ${OUT}/`);
process.exit(bad ? 1 : 0);
