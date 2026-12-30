<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, ui, start, go } from '../store.js'; import { checkNickname } from '../services/nickname.js'; import { lists } from '../i18n/lists.js';
import LogoMark from '../components/LogoMark.vue'; import LangSwitch from '../components/LangSwitch.vue'; import TopBar from '../components/TopBar.vue'; import phone from '../assets/garden-phone.webp'; import web from '../assets/garden-web.webp';
const { t } = useI18n(), first = !store.ready, nick = ref(store.nick), year = ref(''), n = ref(Math.floor(Math.random() * 8));
const now = new Date().getFullYear(), years = Array.from({ length: 90 }, (_, i) => now - i);
const bad = computed(() => (nick.value ? checkNickname(nick.value) : 'length'));
const hint = computed(() => t({ contact: 'nickContact', word: 'nickWord' }[bad.value] || 'nickHint'));
const ok = computed(() => !bad.value && (!first || year.value));
function suggest() { const l = lists[store.lang].nicks; nick.value = l[n.value++ % l.length]; }
function save() {
  if (!ok.value) return;
  if (first && now - year.value < 14) { ui.blocked = true; return; } // the year itself is never stored
  start(nick.value.trim().replace(/\s+/g, ' ')); go(first ? 'home' : 'me');
}
</script>
<template>
  <div class="hello" :class="{ first }">
    <div v-if="first" class="cover"><picture><source media="(min-width:600px)" :srcset="web"><img :src="phone" alt=""></picture><div class="frame"><div class="brand"><LogoMark /></div><LangSwitch short /></div></div>
    <div class="page slim read"><TopBar v-if="!first" :title="$t('nickname')" back="me" />
      <p v-if="ui.blocked" class="box">{{ $t('blocked') }}</p>
      <form v-else class="col" @submit.prevent="save">
        <template v-if="first"><h1>{{ $t('callYou') }}</h1><p>{{ $t('noAccount') }}</p></template>
        <label for="nick">{{ $t('nickname') }}</label><div class="field"><input id="nick" v-model="nick" maxlength="16" autocomplete="off" :placeholder="$t('nickPh')"><button class="sec" type="button" @click="suggest">{{ $t('suggest') }}</button></div>
        <small aria-live="polite" :class="{ red: bad === 'contact' || bad === 'word' }">{{ hint }}</small>
        <template v-if="first"><label for="nam">{{ $t('birth') }}</label><select id="nam" v-model.number="year"><option value="">{{ $t('birthPick') }}</option><option v-for="y in years" :key="y" :value="y">{{ y }}</option></select></template>
        <button class="pri" type="submit" data-main :disabled="!ok">{{ $t(first ? 'begin' : 'save') }}</button>
      </form>
      <p v-if="first" class="fine">{{ $t('birthNote') }}</p>
    </div>
  </div>
</template>
