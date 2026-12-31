<script setup>
import { computed } from 'vue';
import { lang } from '../i18n/index.js';
import { logo, BOX, INK } from '../services/logo.js';
import Bloom from './Bloom.vue';
const L = computed(() => logo(lang.value));
const end = computed(() => L.value.letters.length * 0.07 + 0.3);
const late = (d) => ({ animationDelay: `${(end.value + d).toFixed(2)}s` });
</script>
<template>
  <svg :key="lang" class="logo" role="img" :aria-label="$t('brand')" :viewBox="BOX.join(' ')">
    <path v-for="(d, i) in L.letters" :key="i" :d="d" class="letter" :style="{ animationDelay: `${i * 0.07}s` }" />
    <g v-for="(b, i) in L.blooms" :key="`b${i}`" class="grow" :style="late(i * 0.12)"><g class="spin"><Bloom v-bind="b" /></g></g>
    <path v-for="(f, i) in L.leaves" :key="f.side" class="leaf" :class="f.side" :style="late(0.1 + i * 0.1)" :d="f.d" />
    <g :transform="`translate(${L.mark.at.join(' ')}) scale(${L.mark.size})`">
      <g class="whirl" :style="late(2)"><g class="fall" :style="late(0)"><g class="hop">
        <path :fill="INK" :d="L.mark.stem" />
        <path class="leaf b" :style="late(0.5)" :d="L.mark.leaf" />
      </g></g>
      <g class="grow" :style="late(0.3)"><g class="spin"><Bloom v-bind="L.mark.bloom" /></g></g></g>
    </g>
  </svg>
</template>
