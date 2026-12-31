<script setup>
import { useI18n } from 'vue-i18n';
import { store, toast } from '../store.js'; import { copyText } from '../services/copy.js'; import { EMAIL, OWNER, mailto } from '../services/contact.js';
import TopBar from '../components/TopBar.vue'; import SocialLinks from '../components/SocialLinks.vue';
const { t } = useI18n(), link = mailto(EMAIL);
async function copy() { toast(t((await copyText(EMAIL)) ? 'copied' : 'copyFail')); }
</script>
<template><div class="page slim read"><TopBar :title="$t('contact')" :back="store.ready ? 'me' : 'nickname'" /><p>{{ $t('contactText') }}</p><div class="box mail"><a v-if="link" :href="link">{{ EMAIL }}</a><b v-else>{{ EMAIL }}</b><button v-if="link" class="sec small" @click="copy">{{ $t('copy') }}</button></div><p>{{ $t('contactBug') }}</p><p>{{ $t('contactNote') }}</p><SocialLinks /><p class="fine by">{{ $t('runBy', { x: OWNER }) }}</p></div></template>
