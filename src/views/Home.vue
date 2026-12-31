<script setup>
import { onMounted, onUnmounted, watch } from 'vue';
import { store, ui, go, today } from '../store.js';
import { notes } from '../services/config.js'; import { lang } from '../i18n/index.js'; import { modelOf } from '../services/flowers.js';
import LogoMark from '../components/LogoMark.vue'; import Icon from '../components/Icon.vue'; import Seed from '../components/Seed.vue'; import LangSwitch from '../components/LangSwitch.vue';
import phone from '../assets/garden-phone.webp'; import web from '../assets/garden-web.webp'; import jar from '../assets/jar-tile.webp'; import bub from '../assets/bubbles-tile.webp'; import whe from '../assets/wheel-tile.webp';
const games = [['jar', jar, 'jar', 'sand'], ['let-go', bub, 'letgo', 'sky'], ['wheel', whe, 'wheel', 'lilac']];
// The daily note opens by itself once a day, a moment after the logo has played.
// It follows the day, because the new day may begin just after this screen opens, or while it stays open past midnight.
let late = 0;
watch(today, (d) => {
  if (store.noteDay && store.noteDay !== d) { clearTimeout(late); late = setTimeout(() => { if (!ui.gift && !ui.note) { store.note = (store.note + 1) % notes().length; ui.note = true; } }, 3400); }
  store.noteDay = d;
}, { immediate: true });
onUnmounted(() => clearTimeout(late));
// Fetches the 3D code while nothing else happens and works out trees, places and flowers in short idle slices, so the garden opens sooner. It builds no scene.
const soon = window.requestIdleCallback || ((f) => setTimeout(f, 50)), drop = window.cancelIdleCallback || clearTimeout;
let wait = 0, left = false;
const idle = () => new Promise((go) => { soon(go); });
const early = async () => {
  try {
    const { prepare, work } = await import('../services/gardenField.js');
    await work(prepare(innerWidth >= 900 ? 'web' : 'garden', store.bed.map(modelOf)), { gone: () => left, pause: idle });
  } catch { /* the garden does it all by itself later */ }
};
onMounted(() => { wait = window.requestIdleCallback ? soon(early) : setTimeout(early, 2500); });
onUnmounted(() => { left = true; drop(wait); });
</script>
<template>
  <div class="home">
    <div class="hero"><picture><source media="(min-width:900px),(min-width:600px) and (max-height:900px)" :srcset="web"><img :src="phone" alt=""></picture>
      <div class="frame">
        <div class="brand"><h1><LogoMark /></h1><p :key="lang" class="slogan">{{ $t('slogan') }}</p></div>
        <div class="corner on-phone"><button class="round white" :aria-label="$t('alerts')" @click="go('alerts')"><Icon name="bell" /></button></div>
        <div class="corner on-web"><button class="pill" :aria-label="$t('seedsN', { n: $n(store.wallet.seeds) }, store.wallet.seeds)" @click="go('seeds')"><Seed />{{ $t('seedsShort', { n: $n(store.wallet.seeds) }, store.wallet.seeds) }}</button><LangSwitch short /></div>
      </div>
      <button class="enter" data-main @click="go('garden')">{{ $t('enterGarden') }}</button>
    </div>
    <section><div class="wrap">
      <div class="row"><h2>{{ $t('playLittle') }}</h2><button class="link on-phone" @click="go('explore')">{{ $t('seeAll') }}</button><button class="note-link on-web" @click="ui.note = true">{{ $t('noteFor') }}</button></div>
      <div class="tiles"><button v-for="[id, img, key, tint] in games" :key="id" class="tile" :class="tint" @click="go(id)"><img :src="img" alt="">{{ $t(key) }}</button></div>
      <button class="line on-phone" @click="ui.note = true">{{ $t('noteFor') }}<Icon name="next" /></button>
    </div></section>
  </div>
</template>
