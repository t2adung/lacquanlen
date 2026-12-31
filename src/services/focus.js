import { nextTick } from 'vue';
// A step on the same screen replaces the button just pressed: start at the top again and hand the keyboard and screen readers the new words.
export async function moveTo(el) {
  await nextTick(); const e = typeof el === 'function' ? el() : el; if (!e) return;
  const stage = e.closest?.('.stage'); if (stage) stage.scrollTop = 0;
  if (!e.matches('button,input')) e.tabIndex = -1;
  e.focus({ preventScroll: true });
}
