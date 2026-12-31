<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, go } from '../store.js'; import { modelOf } from '../services/flowers.js'; import { usePicture } from '../services/picture.js';
import { lang } from '../i18n/index.js'; import TopBar from '../components/TopBar.vue';
const { t, n: num } = useI18n(), named = ref(false), flip = ref(null);
const n = computed(() => store.bed.length);
const job = computed(() => ({ kinds: store.bed.map(modelOf), lang: lang.value, line: t('shareLine', { n: num(n.value) }, n.value), nick: named.value ? store.nick : '' }));
const { file, url, bad, busy, make, share, savePic, can: ask } = usePicture(() => (n.value ? job.value : null)), can = computed(ask);
// The button goes away once pressed, so the keyboard moves to the switch above it.
function again() { flip.value?.focus(); make(); }
</script>
<template>
  <div class="page slim fit"><TopBar :title="$t('share')" back="me" />
    <div v-if="!n" class="soon"><h2>{{ $t('gazeEmpty') }}</h2><button class="pri" data-main @click="go('garden')">{{ $t('giftGo') }}</button></div>
    <div v-else class="duo give">
      <div class="pic"><div>
        <img v-if="url" :src="url" :alt="$t('sharePic')">
        <p v-else aria-hidden="true">{{ $t(bad ? 'shareBad' : 'shareWait') }}</p>
        <button v-if="bad" class="sec small" @click="again">{{ $t('retry') }}</button>
      </div></div>
      <div class="col"><span class="unseen" role="status">{{ $t(bad ? 'shareBad' : url ? 'sharePic' : 'shareWait') }}</span>
        <button ref="flip" class="flip" role="switch" :aria-checked="named" @click="named = !named"><span>{{ $t('showNick') }}</span><i class="switch" /></button>
        <button v-if="can" class="pri" data-main :disabled="!file" :aria-disabled="busy || null" @click="share">{{ $t('shareGo') }}</button>
        <button :class="can ? 'sec' : 'pri'" :data-main="can ? null : ''" :disabled="!file" :aria-disabled="busy || null" @click="savePic">{{ $t('savePic') }}</button>
        <p v-if="!can" class="fine">{{ $t('shareNo') }}</p>
        <p class="fine">{{ $t('shareSafe') }}</p>
      </div>
    </div>
  </div>
</template>
