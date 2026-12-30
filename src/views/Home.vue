<script setup>
import { onMounted } from 'vue';
import { store, ui, go } from '../store.js';
import { notes } from '../services/config.js';
import LogoMark from '../components/LogoMark.vue'; import Icon from '../components/Icon.vue'; import LangSwitch from '../components/LangSwitch.vue';
import phone from '../assets/garden-phone.webp'; import web from '../assets/garden-web.webp'; import jar from '../assets/jar-tile.webp'; import bub from '../assets/bubbles-tile.webp'; import whe from '../assets/wheel-tile.webp';
const games = [['jar', jar, 'jar', 'sand'], ['let-go', bub, 'letgo', 'sky'], ['wheel', whe, 'wheel', 'lilac']];
// The daily note opens by itself once a day, a moment after the logo has played.
onMounted(() => { const d = store.wallet.day; if (store.noteDay && store.noteDay !== d) setTimeout(() => { if (ui.view === 'home' && !ui.gift) { store.note = (store.note + 1) % notes(store.lang).length; ui.note = true; } }, 3400); store.noteDay = d; });
</script>
<template>
  <div class="home">
    <div class="hero"><picture><source media="(min-width:900px)" :srcset="web"><img :src="phone" alt=""></picture>
      <div class="brand"><h1><LogoMark /></h1><p :key="store.lang" class="slogan">{{ $t('slogan') }}</p></div>
      <div class="corner"><LangSwitch short /><button class="round white" :aria-label="$t('alerts')" @click="go('alerts')"><Icon name="bell" /></button></div>
      <button class="enter" @click="go('garden')">{{ $t('enterGarden') }}</button>
    </div>
    <section><div class="wrap">
      <div class="row"><h2>{{ $t('playLittle') }}</h2><button class="link" @click="go('explore')">{{ $t('seeAll') }}</button></div>
      <div class="tiles"><button v-for="[id, img, key, tint] in games" :key="id" class="tile" :class="tint" @click="go(id)"><img :src="img" alt="">{{ $t(key) }}</button></div>
      <button class="line" @click="ui.note = true">{{ $t('noteFor') }}<Icon name="next" /></button>
    </div></section>
  </div>
</template>
