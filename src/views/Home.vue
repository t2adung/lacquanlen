<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { store, ui, go, openNote, today } from '../store.js';
import { lang } from '../i18n/index.js'; import { modelOf } from '../services/flowers.js';
import { breeze } from '../services/breeze.js';
import LogoMark from '../components/LogoMark.vue'; import Icon from '../components/Icon.vue'; import Seed from '../components/Seed.vue'; import LangSwitch from '../components/LangSwitch.vue';
import phone from '../assets/garden-phone.webp'; import web from '../assets/garden-web.webp'; import jar from '../assets/jar-tile.webp'; import bub from '../assets/bubbles-tile.webp'; import whe from '../assets/wheel-tile.webp';
const games = [['jar', jar, 'jar', 'sand'], ['let-go', bub, 'letgo', 'sky'], ['wheel', whe, 'wheel', 'lilac']];
// The daily note opens by itself once a day, a moment after the logo has played.
// It follows the day, because the new day may begin just after this screen opens, or while it stays open past midnight.
let late = 0;
watch(today, (d) => {
  if (store.noteDay && store.noteDay !== d) { clearTimeout(late); late = setTimeout(() => { if (!ui.gift && !ui.note) openNote(false); }, 3400); }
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
// The picture moves in a light wind. The plain picture stays underneath, for anyone who asked for less motion or has no WebGL.
const pic = ref(null), air = ref(null), alive = ref(false);
let wind = null;
function blow() {
  wind?.(); wind = null; alive.value = false;
  if (!left && !matchMedia('(prefers-reduced-motion: reduce)').matches) { wind = breeze(air.value, pic.value, pic.value.currentSrc.includes('garden-web') ? 'web' : 'phone', () => { alive.value = false; }); alive.value = !!wind; }
}
onUnmounted(() => wind?.());
</script>
<template>
  <div class="home">
    <div class="hero"><picture><source media="(min-width:900px),(min-width:600px) and (max-height:900px)" :srcset="web"><img ref="pic" :src="phone" alt="" @load="blow"></picture><canvas ref="air" class="air-pic" :class="{ alive }" aria-hidden="true" />
      <i v-for="i in 2" :key="i" class="fly" :class="`f${i}`" aria-hidden="true"><svg viewBox="0 0 24 20"><g><path d="M12 10C8 0 0 1 1 7c1 5 7 5 11 3zM12 10c-5 0-8 4-6 7s6 0 6-7z" /></g><g class="r"><path d="M12 10c4-10 12-9 11-3-1 5-7 5-11 3zM12 10c5 0 8 4 6 7s-6 0-6-7z" /></g></svg></i>
      <div class="frame">
        <div class="brand"><h1><LogoMark /></h1><p :key="lang" class="slogan">{{ $t('slogan') }}</p></div>
        <div class="corner on-phone"><button class="round white" :aria-label="$t('alerts')" @click="go('alerts')"><Icon name="bell" /></button></div>
        <div class="corner on-web"><button class="pill" :aria-label="$t('seedsN', { n: $n(store.wallet.seeds) }, store.wallet.seeds)" @click="go('seeds')"><Seed />{{ $t('seedsShort', { n: $n(store.wallet.seeds) }, store.wallet.seeds) }}</button><LangSwitch short /></div>
      </div>
      <button class="enter" data-main @click="go('garden')">{{ $t('enterGarden') }}</button>
    </div>
    <section><div class="wrap">
      <div class="row"><h2>{{ $t('playLittle') }}</h2><button class="link on-phone" @click="go('explore')">{{ $t('seeAll') }}</button><button class="note-link on-web" @click="openNote()">{{ $t('noteFor') }}</button></div>
      <div class="tiles"><button v-for="[id, img, key, tint] in games" :key="id" class="tile" :class="tint" @click="go(id)"><img :src="img" alt="">{{ $t(key) }}</button></div>
      <button class="line on-phone" @click="openNote()">{{ $t('noteFor') }}<Icon name="next" /></button>
    </div></section>
  </div>
</template>
