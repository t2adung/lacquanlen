<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, alone, exportJar, importJar, toast, today } from '../store.js';
import TopBar from '../components/TopBar.vue';
const { t } = useI18n(), pick = ref(null);
function save() {
  const url = URL.createObjectURL(new Blob([exportJar()], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: `lacquanlen-${today.value}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000); toast(t('backupSaving')); // some browsers read the file a moment after the click
}
async function restore(e) {
  const file = e.target.files[0]; if (!file) return;
  try { if (file.size > 5e6) throw new Error('size'); const words = await file.text(), n = await alone(() => importJar(words)); toast(t('restored', { n }, n)); } catch { toast(t('restoreBad')); }
  e.target.value = ''; // so the same file can be chosen again
}
</script>
<template><div class="page slim read"><TopBar :title="$t('backup')" back="me" /><p>{{ $t('backupText') }}</p><div class="col"><button class="pri" data-main :disabled="!store.jar.length" @click="save">{{ $t(store.jar.length ? 'backupGo' : 'backupNone') }}</button></div><p>{{ $t('restoreText') }}</p><div class="col"><button class="sec" @click="pick.click()">{{ $t('restoreGo') }}</button><input ref="pick" type="file" accept=".json,application/json" hidden @change="restore"></div></div></template>
