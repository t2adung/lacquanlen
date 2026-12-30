// One place for ads. The web build shows a labelled sample until a real network is set up.
// In the Capacitor app, replace showRewarded() with the AdMob plugin and keep the same promise.
import { reactive } from 'vue';

export const adsenseClient = import.meta.env.VITE_ADSENSE_CLIENT || '';
export const adsenseSlot = import.meta.env.VITE_ADSENSE_SLOT || '';
export const player = reactive({ open: false, left: 0 });

let done = null, timer = 0;
export function showRewarded(seconds = 5) {
  finish(false);
  Object.assign(player, { open: true, left: seconds });
  timer = setInterval(() => { player.left -= 1; if (player.left <= 0) clearInterval(timer); }, 1000);
  return new Promise((resolve) => { done = resolve; });
}
// Resolves true only when the ad was watched to the end.
export function finish(watched) {
  clearInterval(timer);
  player.open = false;
  done?.(watched);
  done = null;
}
