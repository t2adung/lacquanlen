<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { go, linked, social, socialOn, toast, wipe as wipeHere } from '../store.js';
import TopBar from '../components/TopBar.vue'; import NickCard from '../components/NickCard.vue'; import Icon from '../components/Icon.vue'; import LangSwitch from '../components/LangSwitch.vue'; import Sheet from '../components/Sheet.vue';
const { t } = useI18n(), ask = ref(false), busy = ref(false);
async function wipe() {
  if (!socialOn) { wipeHere(); return; }
  if (busy.value) return;
  busy.value = true; const end = await social().then((m) => m.erase()).catch(() => 'net'); busy.value = false; ask.value = false;
  if (end === 'net') toast(t('wipeFail'));
}
</script>
<template>
  <div class="page slim"><TopBar :title="$t('me')" />
    <div class="duo tall mine"><NickCard><button class="pri small" @click="go('nickname')">{{ $t('change') }}</button></NickCard>
    <div class="rows">
      <button @click="go('alerts')"><span>{{ $t('alerts') }}</span><Icon name="next" /></button>
      <button @click="go('share')"><span>{{ $t('share') }}</span><Icon name="next" /></button>
      <div><span>{{ $t('language') }}</span><LangSwitch short /></div>
      <button @click="go('backup')"><span>{{ $t('backup') }}</span><Icon name="next" /></button>
      <button @click="go('privacy')"><span>{{ $t('privacy') }}</span><Icon name="next" /></button>
      <button @click="go('rules')"><span>{{ $t('rules') }}</span><Icon name="next" /></button>
      <button @click="go('contact')"><span>{{ $t('contact') }}</span><Icon name="next" /></button>
    </div>
    <button class="link danger" @click="ask = true">{{ $t('wipe') }}</button></div>
    <Sheet v-if="ask" :label="$t('wipeTitle')" @close="ask = false"><h2>{{ $t('wipeTitle') }}</h2><p>{{ $t(linked() ? 'wipeOn' : 'wipeText') }}</p><div class="stack"><button class="pri" @click="ask = false">{{ $t('keep') }}</button><button class="sec red" :aria-disabled="busy || null" @click="wipe">{{ $t('wipeYes') }}</button></div></Sheet>
  </div>
</template>
