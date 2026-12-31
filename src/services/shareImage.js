// The picture of a garden to send to somebody. It takes only these few things and never the store, so nothing a visitor wrote can end up in it.
import { snapshot } from './snapshot.js';
import { logo, petals, BOX, INK, LEAF, PETAL, CORE } from './logo.js';
const W = 960, H = 1280, FONT = 'Lexend, system-ui, sans-serif', NAME = 'lacquanlen.jpg', TYPE = 'image/jpeg';

function drawLogo(c, lang, width, top) {
  const L = logo(lang), k = width / BOX[2], fill = (d, color) => { c.fillStyle = color; c.fill(new Path2D(d)); };
  const dot = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const bloom = ({ x, y, r, pet = PETAL }) => { petals(x, y, r).forEach((p) => dot(p.cx, p.cy, p.r, pet)); dot(x, y, r * 0.36, CORE); };
  c.save(); c.translate((W - width) / 2, top); c.scale(k, k); c.translate(-BOX[0], -BOX[1]);
  L.letters.forEach((d) => fill(d, INK)); L.blooms.forEach(bloom); L.leaves.forEach((f) => fill(f.d, LEAF));
  c.translate(...L.mark.at); c.scale(L.mark.size, L.mark.size); fill(L.mark.stem, INK); fill(L.mark.leaf, LEAF); bloom(L.mark.bloom);
  c.restore();
}
// Breaks a sentence into as few lines as fit, then evens them out so that no word is left alone. size: how wide a text is.
export function wrap(text, width, size) {
  const fit = (w) => text.split(/\s+/).reduce((out, word) => { const longer = out.length ? `${out[out.length - 1]} ${word}` : ''; if (longer && size(longer) <= w) out[out.length - 1] = longer; else out.push(word); return out; }, []);
  const least = fit(width); let w = width;
  while (w > 40 && fit(w - 10).length === least.length && fit(w - 10).every((l) => size(l) <= w - 10)) w -= 10;
  return fit(w);
}
// A postcard: the garden as a framed photo, a note from the app below it with who said it, then the logo. Longer notes are set smaller; the words sit midway between photo and logo.
function drawCard(c, garden, lang, quote, by) {
  c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, W, H);
  c.save(); c.beginPath(); c.roundRect(48, 48, 864, 640, 44); c.clip(); c.drawImage(garden, 0, 270, 960, 711, 48, 48, 864, 640); c.restore();
  drawLogo(c, lang, 380, 1136);
  const px = quote.length > 130 ? 42 : quote.length > 80 ? 48 : 58, step = px * 1.36, size = (s) => c.measureText(s).width, big = `500 ${px}px ${FONT}`, small = `400 29px ${FONT}`;
  c.font = big; const words = wrap(quote, W - 130, size); c.font = small; const who = by ? wrap(by, W - 200, size) : [];
  let y = 908 - (words.length * step + (who.length ? 14 + who.length * 40 : 0)) / 2;
  const put = (lines, font, color, tall) => { c.font = font; c.fillStyle = color; lines.forEach((l) => { c.fillText(l, W / 2, y + tall / 2); y += tall; }); };
  put(words, big, '#24332d', step); y += 14; put(who, small, '#3d5148', 40);
}
// kinds: the shape of each flower. line: the sentence under the logo. nick: empty when it should not show. yaw: how far the camera is turned. quote and by: a note and who said it, which makes the picture a postcard with neither line nor nick.
export async function shareImage({ kinds, lang, line = '', nick, yaw = 0, quote = '', by = '' }) {
  const at = nick && !quote ? `@${nick}` : '';
  const [garden] = await Promise.all([snapshot(kinds, { w: W, h: H, look: 'garden', yaw, keep: !quote }).then((b) => createImageBitmap(b)), document.fonts.load(`500 45px Lexend`, line + at + quote).catch(() => {}), document.fonts.load(`400 29px Lexend`, by || ' ').catch(() => {})]);
  const out = document.createElement('canvas'), c = out.getContext('2d'); Object.assign(out, { width: W, height: H });
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (quote) drawCard(c, garden, lang, quote, by);
  else { c.drawImage(garden, 0, 0); drawLogo(c, lang, 590, 68); c.fillStyle = '#24332d'; c.font = `500 45px ${FONT}`; c.fillText(line, W / 2, 254, W - 96); }
  garden.close();
  if (at) {
    c.font = `500 39px ${FONT}`; const w = c.measureText(at).width + 84;
    c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect((W - w) / 2, H - 126, w, 84, 42); c.fill();
    c.fillStyle = '#24332d'; c.fillText(at, W / 2, H - 82);
  }
  const blob = await new Promise((ok) => { out.toBlob(ok, TYPE, 0.9); });
  if (blob?.type !== TYPE) throw new Error('no picture');
  return new File([blob], NAME, { type: TYPE });
}

// Can this browser hand a picture to other apps? Asked before the real one is ready, so the buttons do not jump.
export function canSend(file = new File(['x'], NAME, { type: TYPE }), nav = navigator) {
  try { return typeof nav.share === 'function' && nav.canShare?.({ files: [file] }) === true; } catch { return false; }
}
// Must run right inside the tap. Gives the key of a message to show, or nothing: closing the share menu is not an error.
export async function send(file, nav = navigator) {
  if (!canSend(file, nav)) return 'shareFail';
  try { await nav.share({ files: [file] }); return ''; } catch (e) { return e?.name === 'AbortError' ? '' : 'shareFail'; }
}
