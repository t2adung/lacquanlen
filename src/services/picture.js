// A picture ready to send: drawn again whenever job() changes, and let go when the screen closes. Used by Share.vue and NoteCard.vue.
import { onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from '../store.js'; import { used } from './usage.js'; import { shareImage, canSend, send } from './shareImage.js';

// job: gives what shareImage takes, or null when there is nothing to draw.
export function usePicture(job) {
  const { t } = useI18n(), file = ref(null), url = ref(''), bad = ref(false), busy = ref(false);
  let last = 0;
  function drop() { last += 1; if (url.value) URL.revokeObjectURL(url.value); url.value = ''; file.value = null; bad.value = false; }
  // The preview is the very file that will be sent. Only the latest request counts.
  async function make() {
    drop(); const j = job(); if (!j) return;
    const me = last;
    try { const f = await shareImage(j); if (me === last) { file.value = f; url.value = URL.createObjectURL(f); } } catch { if (me === last) bad.value = true; }
  }
  watch(() => JSON.stringify(job()), make, { immediate: true });
  onUnmounted(drop);
  async function share() {
    if (busy.value || !file.value) return;
    used('share'); busy.value = true; const said = await send(file.value); busy.value = false;
    if (said) toast(t(said));
  }
  function savePic() {
    if (busy.value || !file.value) return;
    used('share');
    Object.assign(document.createElement('a'), { href: url.value, download: file.value.name }).click(); toast(t('saving'));
  }
  return { file, url, bad, busy, make, share, savePic, can: () => canSend(file.value || undefined) };
}
