<script setup>
import { useI18n } from 'vue-i18n';
import { store, toast } from '../store.js';
import TopBar from '../components/TopBar.vue';
const { t } = useI18n(), rows = [['daily', 'daily', 'dailySub'], ['rest', 'eye', 'eyeSub']], times = ['07:00', '08:00', '09:00', '12:00', '18:00', '20:00'], icon = './icon.svg';
async function flip(k) {
  if (store.alerts[k]) { store.alerts[k] = false; return; }
  let ok = false;
  try { ok = typeof Notification !== 'undefined' && (Notification.permission === 'granted' || (await Notification.requestPermission()) === 'granted'); } catch { ok = false; }
  if (ok) store.alerts[k] = true; else toast(t('alertNo'));
}
</script>
<template>
  <div class="page slim"><TopBar :title="$t('alerts')" back="me" />
    <div class="duo tall"><div class="preview"><div><img :src="icon" alt="" width="44" height="44"><p><b>{{ $t('brand') }}<time>{{ store.alerts.time }}</time></b>{{ $t('alertSample') }}</p></div><small>{{ $t('alertLook') }}</small></div>
    <div class="rows high"><button v-for="[k, a, b] in rows" :key="k" role="switch" :aria-checked="store.alerts[k]" @click="flip(k)"><span>{{ $t(a) }}<small>{{ $t(b) }}</small></span><i class="switch" /></button>
      <div><label for="gio">{{ $t('dailyTime') }}</label><select id="gio" v-model="store.alerts.time"><option v-for="h in times" :key="h">{{ h }}</option></select></div></div>
    <div class="foot"><p class="fine">{{ $t('alertCap') }}</p><p class="fine">{{ $t('alertWeb') }}</p></div></div>
  </div>
</template>
