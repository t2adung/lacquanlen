<script setup>
import { ui, go } from '../store.js';
import TopBar from '../components/TopBar.vue';
import gar from '../assets/garden-home.webp'; import jar from '../assets/jar-tile.webp'; import bub from '../assets/bubbles-tile.webp'; import whe from '../assets/wheel-tile.webp'; import star from '../assets/star0.webp';
const cards = [['garden', gar, 'garden', 'gardenSub', 'sage photo'], ['jar', jar, 'jar', 'jarSub', 'sand'], ['let-go', bub, 'letgo', 'letgoSub', 'sky'], ['wheel', whe, 'wheel', 'wheelSub', 'lilac'], ['', star, 'noteFor', 'noteSub', 'butter']];
</script>
<template>
  <div class="page wide"><TopBar :title="$t('explore')" seeds />
    <div class="cards">
      <button v-for="[id, img, a, b, c] in cards" :key="a" class="card" :class="c" @click="id ? go(id) : (ui.note = true)"><img :src="img" alt=""><b>{{ $t(a) }}</b><span>{{ $t(b) }}</span></button>
      <div class="card empty">{{ $t('soon') }}</div>
    </div>
  </div>
</template>
