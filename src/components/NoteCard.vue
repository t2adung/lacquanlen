<script setup>
import { computed } from 'vue';
import { store, ui } from '../store.js';
import { notes } from '../services/config.js';
import Sheet from './Sheet.vue'; import star from '../assets/star0.webp';
const all = computed(() => notes(store.lang)), note = computed(() => all.value[store.note % all.value.length]);
</script>
<template>
  <Sheet center class="note" :label="$t('noteCard')" @close="ui.note = false">
    <img :src="star" alt="" width="60" height="60"><small>{{ $t(note[1] ? 'cited' : 'kind') }}</small>
    <div class="quote" :class="{ long: note[0].length > 90 }" aria-live="polite"><p>{{ note[0] }}</p><cite v-if="note[1]">{{ note[1] }}</cite></div>
    <div class="pair"><button class="sec" @click="store.note = (store.note + 1) % all.length">{{ $t('another') }}</button><button class="pri" @click="ui.note = false">{{ $t('thankYou') }}</button></div>
  </Sheet>
</template>
