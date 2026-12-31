<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { go, hasAccount, linked, social, socialOn, toast, ui, wipe as wipeHere } from '../store.js';
import TopBar from '../components/TopBar.vue'; import NickCard from '../components/NickCard.vue'; import Icon from '../components/Icon.vue'; import LangSwitch from '../components/LangSwitch.vue'; import Sheet from '../components/Sheet.vue'; import SocialLinks from '../components/SocialLinks.vue'; import Coffee from '../components/Coffee.vue';
const { t } = useI18n(), ask = ref(false), coffee = ref(false), busy = ref(false);
// Once the server has been asked there is no way back, so the sheet stays and its buttons wait.
const close = () => { if (!busy.value) ask.value = false; };
async function wipe() {
  if (busy.value) return;
  if (!socialOn || !hasAccount()) { wipeHere(); return; } // nothing of theirs is on the server
  ui.toast = ''; // an earlier "nothing was deleted" must not outlive this try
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
      <button @click="coffee = true"><span>{{ $t('coffee') }}</span><Icon name="next" /></button>
      <SocialLinks />
    </div>
    <button class="link danger" @click="ask = true">{{ $t('wipe') }}</button></div>
    <Coffee v-if="coffee" @close="coffee = false" />
    <Sheet v-if="ask" :label="$t('wipeTitle')" @close="close"><h2>{{ $t('wipeTitle') }}</h2><p>{{ $t(linked() ? 'wipeOn' : 'wipeText') }}</p><div class="stack"><button class="pri" :aria-disabled="busy || null" @click="close">{{ $t('keep') }}</button><button class="sec red" :aria-disabled="busy || null" @click="wipe">{{ $t(busy ? 'wiping' : 'wipeYes') }}</button><span class="unseen" role="status">{{ busy ? $t('wiping') : '' }}</span></div></Sheet>
  </div>
</template>
