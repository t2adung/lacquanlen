// The picture of a garden to send to somebody. It takes only these four things and never the store, so nothing a visitor wrote can end up in it.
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
// kinds: the shape of each flower. line: the sentence under the logo. nick: empty when it should not show.
export async function shareImage({ kinds, lang, line, nick }) {
  const at = nick ? `@${nick}` : '';
  const [garden] = await Promise.all([snapshot(kinds, { w: W, h: H, look: 'garden' }).then((b) => createImageBitmap(b)), document.fonts.load(`500 45px Lexend`, line + at).catch(() => {})]);
  const out = document.createElement('canvas'), c = out.getContext('2d'); Object.assign(out, { width: W, height: H });
  c.drawImage(garden, 0, 0); garden.close();
  drawLogo(c, lang, 590, 68);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#24332d'; c.font = `500 45px ${FONT}`; c.fillText(line, W / 2, 254, W - 96);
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
