// Cloudflare Turnstile, only when the owner has set a key. Without one there is no token at all, never a made-up one.
const key = import.meta.env.VITE_TURNSTILE_KEY || '', SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let script = null;
const load = () => (script ??= new Promise((ok, no) => {
  const s = Object.assign(document.createElement('script'), { src: SRC, async: true, onload: ok, onerror: () => { script = null; s.remove(); no(new Error('captcha')); } }); document.head.append(s);
}));
// Rejects when the check fails or takes longer than a minute.
export async function captchaToken() {
  if (!key) return undefined;
  await load();
  const box = Object.assign(document.createElement('div'), { className: 'human' }); document.body.append(box);
  let id, timer = 0;
  try {
    return await new Promise((ok, no) => {
      const bad = () => no(new Error('captcha')); timer = setTimeout(bad, 60000);
      id = window.turnstile.render(box, { sitekey: key, appearance: 'interaction-only', callback: ok, 'error-callback': bad, 'timeout-callback': bad });
    });
  } finally { clearTimeout(timer); if (id) window.turnstile.remove(id); box.remove(); }
}
