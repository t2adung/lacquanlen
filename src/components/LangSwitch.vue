<script setup>
import { store } from '../store.js';
const langs = [['vi', 'Tiếng Việt', 'VI'], ['en', 'English', 'EN']];
defineProps({ short: Boolean });
</script>
<template>
  <div class="lang" role="group" :aria-label="$t('language')">
    <button v-for="[code, name, abbr] in langs" :key="code" :lang="code" :aria-pressed="store.lang === code" :aria-label="name" @click="store.lang = code">{{ short ? abbr : name }}</button>
  </div>
</template>
