<script setup>
import { store, go, openNote } from '../store.js';
import Icon from '../components/Icon.vue'; import LogoMark from '../components/LogoMark.vue'; import TopBar from '../components/TopBar.vue';
import gar from '../assets/garden-phone.webp'; import jar from '../assets/jar-tile.webp'; import bub from '../assets/bubbles-tile.webp'; import whe from '../assets/wheel-tile.webp'; import star from '../assets/star0.webp';
const cards = [['garden', gar, 'garden', 'gardenSub', 'sage photo'], ['jar', jar, 'jar', 'jarSub', 'sand'], ['let-go', bub, 'letgo', 'letgoSub', 'sky'], ['wheel', whe, 'wheel', 'wheelSub', 'lilac'], ['', star, 'noteCard', 'noteSub', 'butter']];
</script>
<template>
  <div class="page"><TopBar seeds><template #title><LogoMark class="tiny" /></template></TopBar>
    <p class="motto">{{ $t('tagline') }}</p>
    <button class="my-garden" @click="go('gaze')"><b>{{ store.name ? $t('gardenOf', { x: store.name }) : $t('yourGarden') }}</b><span>{{ $t('flowersN', { n: $n(store.bed.length) }, store.bed.length) }}</span><Icon name="next" /></button>
    <div class="cards">
      <button v-for="[id, img, a, b, c] in cards" :key="a" class="card" :class="c" @click="id ? go(id) : openNote()"><img :src="img" alt=""><b>{{ $t(a) }}</b><span>{{ $t(b) }}</span></button>
      <div class="card empty">{{ $t('soon') }}</div>
    </div>
  </div>
</template>
