<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { exportJar, importJar, toast } from '../store.js'; import { copyText } from '../services/copy.js';
import TopBar from '../components/TopBar.vue';
const { t } = useI18n(), code = computed(exportJar), paste = ref(''), box = ref(null);
async function copy() { box.value.select(); toast(t((await copyText(code.value)) ? 'copied' : 'copyFail')); }
function restore() { try { const n = importJar(paste.value); toast(t('restored', { n }, n)); paste.value = ''; } catch { toast(t('restoreBad')); } }
</script>
<template><div class="page slim read"><TopBar :title="$t('backup')" back="me" /><p>{{ $t('backupText') }}</p><div class="col"><label for="ma">{{ $t('backupCode') }}</label><textarea id="ma" ref="box" readonly rows="4" :value="code" /><button class="pri" @click="copy">{{ $t('copy') }}</button></div><form class="col" @submit.prevent="restore"><label for="dan">{{ $t('restore') }}</label><textarea id="dan" v-model="paste" rows="3" :placeholder="$t('restorePh')" /><button class="sec" :disabled="!paste.trim()">{{ $t('restoreGo') }}</button></form></div></template>
