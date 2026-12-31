// One friendly tap before something is planted, dropped or blown: "tap the star". It slows down spam and tired thumbs; a determined robot can still pass, so it guards nothing valuable.
import { reactive } from 'vue';
export const KINDS = ['star', 'bubble', 'jar', 'wheel', 'flower'];
export const check = reactive({ open: false, want: '', picks: [], miss: 0 });
let done = null;
const mix = (a, rand) => { const d = [...a]; for (let i = d.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
function end(ok) { const f = done; done = null; check.open = false; f?.(ok); }

// Resolves true after the right picture, false when the person closes it or leaves.
export function human(rand = Math.random) {
  if (check.open) return Promise.resolve(false); // a second press while it is open
  const picks = mix(KINDS, rand).slice(0, 3);
  Object.assign(check, { open: true, picks, want: picks[Math.floor(rand() * 3)], miss: 0 });
  return new Promise((ok) => { done = ok; });
}
export function answer(kind) { if (!check.open) return; if (kind === check.want) end(true); else check.miss += 1; }
export const cancel = () => end(false);
