<script setup>
import { onMounted } from 'vue';
import { adsenseClient, adsenseSlot } from '../services/ads.js';
// App.vue draws this only once VITE_ADSENSE_CLIENT is set.
onMounted(() => {
  if (!document.getElementById('adsense')) document.head.append(Object.assign(document.createElement('script'), { id: 'adsense', async: true, crossOrigin: 'anonymous', src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}` }));
  const q = (window.adsbygoogle = window.adsbygoogle || []); q.requestNonPersonalizedAds = 1; q.push({});
});
</script>
<template><aside class="ad"><ins class="adsbygoogle" style="display:inline-block;width:320px;height:50px" :data-ad-client="adsenseClient" :data-ad-slot="adsenseSlot" /></aside></template>
