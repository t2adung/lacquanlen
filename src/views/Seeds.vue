<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, go, watchAd, toast } from '../store.js'; import { RULES } from '../services/economy.js';
import { showRewarded } from '../services/ads.js';
import TopBar from '../components/TopBar.vue'; import Seed from '../components/Seed.vue'; import Sheet from '../components/Sheet.vue';
const { t } = useI18n(), ask = ref(false);
const left = computed(() => { const w = store.wallet; return { jar: RULES.jarMax - w.jar, challenge: RULES.challengeMax - w.challenge, ad: RULES.adMax - w.ads }; });
const note = (n) => (n > 0 ? t('leftToday', { n }) : t('enough'));
async function yes() { ask.value = false; if (await watchAd()) toast(t('got5')); }
</script>
<template>
  <div class="page slim"><TopBar :title="$t('seeds')" back="garden" />
    <div class="duo">
      <div class="box purse"><Seed class="mid" /><div aria-live="polite"><strong>{{ $t('seedsShort', { n: $n(store.wallet.seeds) }, store.wallet.seeds) }}</strong><span>{{ $t('morning') }}</span></div></div>
      <div class="rows">
        <button @click="go('jar')"><span>{{ $t('earnJar') }}<small>{{ note(left.jar) }}</small></span><b>+{{ $n(RULES.jarReward) }}</b></button>
        <button @click="go('wheel')"><span>{{ $t('earnDone') }}<small>{{ note(left.challenge) }}</small></span><b>+{{ $n(RULES.challengeReward) }}</b></button>
        <button v-if="showRewarded" :disabled="left.ad <= 0" @click="ask = true"><span>{{ $t('earnAd') }}<small>{{ note(left.ad) }}</small></span><b>+{{ $n(RULES.adReward) }}</b></button>
      </div>
    </div>
    <Sheet v-if="ask" :label="$t('adTitle')" @close="ask = false"><Seed class="big" /><h2>{{ $t('adTitle') }}</h2><p>{{ $t('adText') }}</p><div class="stack"><button class="pri" @click="yes">{{ $t('watch') }}</button><button class="sec" @click="ask = false">{{ $t('later') }}</button></div></Sheet>
  </div>
</template>
