<script setup>
import { computed } from 'vue';
import { store } from '../store.js';
import shapes from '../assets/logo.json';
import Bloom from './Bloom.vue';
const L = computed(() => shapes[store.lang === 'vi' ? 'vi' : 'en']);
const end = computed(() => L.value.d.length * 0.07 + 0.3);
const late = (d) => ({ animationDelay: `${(end.value + d).toFixed(2)}s` });
</script>
<template>
  <svg :key="store.lang" class="logo" role="img" :aria-label="$t('brand')" viewBox="-8 -92 632 124">
    <path v-for="(d, i) in L.d" :key="i" :d="d" class="letter" :style="{ animationDelay: `${i * 0.07}s` }" />
    <template v-if="store.lang === 'vi'">
      <g class="grow" :style="late(0)"><g class="spin"><Bloom :x="87" :y="17" :r="11" /></g></g>
      <path class="leaf l" :style="late(0.1)" d="M486-83c-13 .5-20 9-20.500 23 12-1 20-9 20.500-23z" />
      <path class="leaf r" :style="late(0.2)" d="M487-83c13 .5 20 9 20.500 23-12-1-20-9-20.500-23z" />
    </template>
    <template v-else>
      <g class="grow" :style="late(0)"><g class="spin"><Bloom :x="391.5" :y="-67" :r="10" /></g></g>
      <g class="grow" :style="late(0.12)"><g class="spin"><Bloom :x="453" :y="-67" :r="10" pet="#a596d6" /></g></g>
    </template>
    <g :transform="`translate(${L.w + 8} -88) scale(.94)`">
      <g class="fall" :style="late(0)"><g class="hop">
        <path fill="#2f4a3f" d="M13 9a9.500 9.500 0 0 1 17 1c1 2 1.200 4.500.8 7l-9 39a4.500 4.500 0 0 1-8.900-1L11.500 16c-.2-2.500.2-5 1.500-7z" />
        <path class="leaf b" :style="late(0.5)" d="M25 45c1-11 8-17 19-17 .5 11-6.500 18-19 17z" />
      </g></g>
      <g class="grow" :style="late(0.3)"><g class="spin"><Bloom :x="16" :y="83" :r="15" /></g></g>
    </g>
  </svg>
</template>
