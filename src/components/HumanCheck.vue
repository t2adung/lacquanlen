<script setup>
import { ref } from 'vue';
import { answer, cancel, check } from '../services/human.js';
import Sheet from './Sheet.vue';
import star from '../assets/star0.webp'; import bubble from '../assets/bubble1.webp'; import jar from '../assets/jar-tile.webp'; import wheel from '../assets/wheel-tile.webp'; import flower from '../assets/flowers/f01.webp';
const pics = { star, bubble, jar, wheel, flower }, wrong = ref('');
function tap(k) { wrong.value = ''; answer(k); if (check.open) requestAnimationFrame(() => { wrong.value = k; }); }
</script>
<template>
  <Sheet center class="human-check" :label="$t('humanAsk', { x: $t(`pick_${check.want}`) })" @close="cancel">
    <h2>{{ $t('humanAsk', { x: $t(`pick_${check.want}`) }) }}</h2><p aria-live="polite">{{ $t(check.miss ? 'humanMiss' : 'humanWhy') }}</p>
    <div class="picks"><button v-for="k in check.picks" :key="k" type="button" :data-pick="k" :class="{ no: wrong === k }" :aria-label="$t(`pick_${k}`)" @click="tap(k)"><img :src="pics[k]" alt=""></button></div>
  </Sheet>
</template>
