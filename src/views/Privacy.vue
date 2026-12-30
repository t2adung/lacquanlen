<script setup>
import { computed } from 'vue';
import { store, go, socialOn } from '../store.js'; import { lang, lists } from '../i18n/index.js'; import { adsenseClient } from '../services/ads.js'; import { sections } from '../services/privacy.js'; import { OWNER, UPDATED } from '../services/contact.js';
import TopBar from '../components/TopBar.vue';
const parts = computed(() => sections({ social: socialOn, captcha: !!import.meta.env.VITE_TURNSTILE_KEY, ads: !!adsenseClient }).map((id) => lists.value.privacy.find((s) => s[0] === id)));
const day = computed(() => new Intl.DateTimeFormat(lang.value, { dateStyle: 'long' }).format(new Date(`${UPDATED}T00:00`)));
</script>
<template><div class="page slim read"><TopBar :title="$t('privacy')" :back="store.ready ? 'me' : 'nickname'" /><section v-for="[id, a, b] in parts" :key="id" class="rule"><h2>{{ a }}</h2><p>{{ b }}</p></section><p class="fine by">{{ $t('updated', { d: day }) }}<br>{{ $t('runBy', { x: OWNER }) }}</p><button class="link more" @click="go('contact')">{{ $t('contact') }}</button></div></template>
