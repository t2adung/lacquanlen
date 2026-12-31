<script setup>
import { setLang } from '../store.js'; import { codes, lang } from '../i18n/index.js';
const langs = codes().map((code) => { const name = new Intl.DisplayNames([code], { type: 'language' }).of(code); return [code, name.charAt(0).toLocaleUpperCase(code) + name.slice(1), code.toUpperCase()]; });
defineProps({ short: Boolean });
</script>
<template>
  <div class="lang" role="group" :aria-label="$t('language')">
    <button v-for="[code, name, abbr] in langs" :key="code" :lang="code" :aria-pressed="lang === code" :aria-label="name" @click="setLang(code)">{{ short ? abbr : name }}</button>
  </div>
</template>
