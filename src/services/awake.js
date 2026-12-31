// Keeps the screen on while someone breathes along. Older phones cannot, and that is fine: nothing is reported.
export function stayAwake(nav = globalThis.navigator) {
  let lock = null, over = false;
  try { nav?.wakeLock?.request('screen').then((l) => { if (over) l.release().catch(() => {}); else lock = l; }).catch(() => {}); } catch { /* not here */ }
  return () => { over = true; lock?.release().catch(() => {}); lock = null; };
}
