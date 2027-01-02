<script setup>
import { onMounted, ref } from 'vue';
import { adsenseClient, adsenseSlot } from '../services/ads.js';
// App.vue draws this only once both VITE_ADSENSE_CLIENT and VITE_ADSENSE_SLOT are set.
const gone = ref(false); // blocked or offline: no empty frame. When Google has no ad to give, style.css hides the frame.
onMounted(() => {
  let tag = document.getElementById('adsense');
  if (!tag) { tag = Object.assign(document.createElement('script'), { id: 'adsense', async: true, crossOrigin: 'anonymous', src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}` }); document.head.append(tag); }
  if (tag.dataset.failed) { gone.value = true; return; }
  tag.addEventListener('error', () => { tag.dataset.failed = '1'; gone.value = true; });
  const q = (window.adsbygoogle = window.adsbygoogle || []); q.requestNonPersonalizedAds = 1; q.push({});
});
</script>
<template><aside v-if="!gone" class="ad" :aria-label="$t('ad')"><ins class="adsbygoogle" style="display:inline-block;width:320px;height:50px" :data-ad-client="adsenseClient" :data-ad-slot="adsenseSlot" /></aside></template>
