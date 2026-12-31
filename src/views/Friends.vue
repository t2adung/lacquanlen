<script>
import { shallowRef } from 'vue';
const Circle = shallowRef(null); // stays here once fetched
</script>
<script setup>
import { nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, socialOn, toast } from '../store.js'; import { copyText } from '../services/copy.js';
import TopBar from '../components/TopBar.vue'; import NickCard from '../components/NickCard.vue'; import star from '../assets/star1.webp';
const { t } = useI18n(), failed = ref(false);
async function copy() { toast(t((await copyText(`@${store.nick}`)) ? 'copied' : 'copyFail')); }
// This screen's title or button goes away when the real one arrives; the keyboard moves to the new title.
async function load() {
  failed.value = false; try { Circle.value = (await import('./Circle.vue')).default; } catch { failed.value = true; }
  await nextTick(); const h = document.querySelector('.stage h1'); if (h && document.activeElement === document.body) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
if (socialOn && !Circle.value) load();
</script>
<template><component :is="Circle" v-if="Circle" /><div v-else class="page slim"><TopBar :title="$t('friends')" seeds /><div v-if="!socialOn" class="duo tall"><NickCard><button class="pri small copy" @click="copy">{{ $t('copy') }}</button></NickCard><div class="soon"><img :src="star" alt="" width="96" height="96"><h2>{{ $t('friendsTitle') }}</h2><p>{{ $t('friendsText') }}</p><p>{{ $t('nickLocal') }}</p></div></div><p v-else class="fine none">{{ $t(failed ? 'noNet' : 'loading') }}<button v-if="failed" class="link" @click="load">{{ $t('retry') }}</button></p></div></template>
