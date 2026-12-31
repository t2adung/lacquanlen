// Cloudflare Turnstile, only when the owner has set a key. Without one there is no token at all, never a made-up one.
const key = import.meta.env.VITE_TURNSTILE_KEY || '', SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let script = null;
function load() {
  if (window.turnstile) return Promise.resolve();
  return new Promise((ok, no) => { script = Object.assign(document.createElement('script'), { src: SRC, async: true, onload: ok, onerror: no }); document.head.append(script); });
}
// Rejects when the check fails, or when all of it, fetching the script included, takes longer than a minute.
export async function captchaToken() {
  if (!key) return undefined;
  let id, box, timer = 0, over = false;
  try {
    return await new Promise((ok, no) => {
      const bad = () => no(new Error('captcha')); timer = setTimeout(bad, 60000);
      load().then(() => {
        if (over) return;
        box = Object.assign(document.createElement('div'), { className: 'human' }); document.body.append(box);
        id = window.turnstile.render(box, { sitekey: key, appearance: 'interaction-only', callback: ok, 'error-callback': bad, 'timeout-callback': bad });
      }).catch(bad);
    });
  } finally {
    over = true; clearTimeout(timer); if (id) window.turnstile.remove(id); box?.remove();
    if (!window.turnstile) { script?.remove(); script = null; } // the next press fetches it again
  }
}
