// Opens the built app like a real visitor and takes a picture of every screen.
// npm run build && npm run shots   -> anh-chup/<ngôn ngữ>-<cỡ>-<màn>.png and a list of problems
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const chrome = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));
const only = process.argv.slice(2);
const sizes = [[360, 640], [390, 844], [820, 1180], [1440, 900]];
const views = ['home', 'explore', 'garden', 'flowers', 'jar', 'let-go', 'wheel', 'seeds', 'friends', 'me', 'alerts', 'nickname', 'rules', 'backup'].filter((v) => !only.length || only.includes(v));
const server = await preview({ preview: { port: 4179 } }), url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: chrome, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
rmSync('anh-chup', { recursive: true, force: true }); mkdirSync('anh-chup');
let bad = 0;
const say = (x) => { bad += 1; console.log('LỖI', x); };
async function shoot(lang, [width, height]) {
  const page = await browser.newPage({ viewport: { width, height }, locale: lang });
  let at = '';
  page.on('pageerror', (e) => say(`${at}: ${e.message}`));
  await page.addInitScript(([l, day]) => { if (!localStorage.getItem('lacquan.v1')) localStorage.setItem('lacquan.v1', JSON.stringify({ v: 1, lang: l, ready: true, nick: 'may.nho', tag: '1234', planted: 28, wallet: { seeds: 6, day, jar: 0, challenge: 0, ads: 0 } })); }, [lang, new Date().toLocaleDateString('sv')]);
  await page.goto(url);
  for (const v of views) {
    at = `${lang} ${width}×${height} ${v}`;
    await page.evaluate((h) => { location.hash = h; }, v);
    await page.waitForTimeout(v === 'home' || v === 'garden' ? 1500 : 350);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) say(`${at}: tràn ngang`);
    await page.screenshot({ path: `anh-chup/${lang}-${width}-${v}.png` });
  }
  await page.close();
}
// Four visitors at a time: the 3D garden is drawn by the CPU here, so more would only slow each other down.
const queue = ['vi', 'en'].flatMap((lang) => sizes.map((size) => [lang, size]));
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await shoot(...queue.shift()); }));
await browser.close(); await server.close();
console.log(bad ? `${bad} lỗi` : 'Không có lỗi', '- ảnh ở anh-chup/');
process.exit(bad ? 1 : 0);
