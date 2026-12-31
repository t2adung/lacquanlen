<script setup>
import { store, go, openNote } from '../store.js';
import Icon from '../components/Icon.vue'; import LogoMark from '../components/LogoMark.vue'; import TopBar from '../components/TopBar.vue';
import gar from '../assets/garden-phone.webp'; import jar from '../assets/jar-tile.webp'; import bub from '../assets/bubbles-tile.webp'; import whe from '../assets/wheel-tile.webp'; import star from '../assets/star0.webp';
import bre from '../assets/breathe-tile.svg'; import ang from '../assets/angle-tile.svg'; import min from '../assets/mind-tile.svg'; import car from '../assets/care-tile.svg';
// One grid, no groups. No screen name yet: shown as coming soon, and cannot be pressed.
const cards = [['garden', gar, 'garden', 'gardenSub', 'sage photo'], ['jar', jar, 'jar', 'jarSub', 'sand'], ['let-go', bub, 'letgo', 'letgoSub', 'sky'], ['wheel', whe, 'wheel', 'wheelSub', 'lilac'], ['breathe', bre, 'breathe', 'breatheSub', 'mint'], ['', ang, 'angle', 'angleSub', 'butter'], ['mind', min, 'mind', 'mindSub', 'sage'], ['self-care', car, 'care', 'careSub', 'rose']];
</script>
<template>
  <div class="page"><TopBar seeds><template #title><LogoMark class="tiny" /></template></TopBar>
    <p class="motto">{{ $t('tagline') }}</p>
    <button class="my-garden" @click="go('gaze')"><b>{{ store.name ? $t('gardenOf', { x: store.name }) : $t('yourGarden') }}</b><span>{{ $t('flowersN', { n: $n(store.bed.length) }, store.bed.length) }}</span><Icon name="next" /></button>
    <div class="cards">
      <component :is="id ? 'button' : 'div'" v-for="[id, img, a, b, c] in cards" :key="a" class="card" :class="[c, { later: !id }]" @click="id && go(id)"><img :src="img" alt=""><b>{{ $t(a) }}</b><span>{{ $t(b) }}</span><span v-if="!id" class="badge">{{ $t('soon') }}</span></component>
    </div>
    <button class="wide butter" @click="openNote()"><img :src="star" alt=""><span><b>{{ $t('noteCard') }}</b><span>{{ $t('noteSub') }}</span></span></button>
  </div>
</template>
