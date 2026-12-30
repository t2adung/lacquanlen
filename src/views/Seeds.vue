<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, go, watchAd, toast } from '../store.js'; import { RULES, spend } from '../services/economy.js'; import { rares } from '../services/config.js';
import TopBar from '../components/TopBar.vue'; import Seed from '../components/Seed.vue'; import Sheet from '../components/Sheet.vue';
import r0 from '../assets/rare0.webp'; import r1 from '../assets/rare1.webp'; import r2 from '../assets/rare2.webp'; import r3 from '../assets/rare3.webp';
const { t } = useI18n(), pics = [r0, r1, r2, r3], tint = ['lilac', 'butter', 'rose', 'coral'], ask = ref(false);
const left = computed(() => { const w = store.wallet; return { jar: RULES.jarMax - w.jar, challenge: RULES.challengeMax - w.challenge, ad: RULES.adMax - w.ads }; });
const note = (n) => (n > 0 ? t('leftToday', { n }) : t('enough'));
async function yes() { ask.value = false; if (await watchAd()) toast(t('got5')); }
function trade(i) {
  if (store.rare[i]) return;
  if (!spend(store.wallet, rares()[i].price)) { toast(t('need', { n: rares()[i].price - store.wallet.seeds })); return; }
  store.rare[i] = true; toast(t('gotRare', { x: rares()[i][store.lang] }));
}
</script>
<template>
  <div class="page wide"><TopBar :title="$t('seeds')" back="garden" />
    <div class="split top">
      <div class="col">
        <div class="box purse"><Seed class="mid" /><div aria-live="polite"><strong>{{ $t('seedsShort', { n: store.wallet.seeds }) }}</strong><span>{{ $t('morning') }}</span></div></div>
        <div class="rows">
          <button @click="go('jar')"><span>{{ $t('earnJar') }}<small>{{ note(left.jar) }}</small></span><b>+{{ RULES.jarReward }}</b></button>
          <button @click="go('wheel')"><span>{{ $t('earnDone') }}<small>{{ note(left.challenge) }}</small></span><b>+{{ RULES.challengeReward }}</b></button>
          <button :disabled="left.ad <= 0" @click="ask = true"><span>{{ $t('earnAd') }}<small>{{ note(left.ad) }}</small></span><b>+{{ RULES.adReward }}</b></button>
        </div>
      </div>
      <div v-if="rares().length" class="col"><h2>{{ $t('trade') }}</h2>
        <div class="rares"><button v-for="(p, i) in pics.slice(0, rares().length)" :key="i" :class="tint[i]" :aria-pressed="store.rare[i]" @click="trade(i)"><img :src="p" alt=""><span><b>{{ rares()[i][store.lang] }}</b>{{ store.rare[i] ? $t('owned') : rares()[i].price ? $t('seedsShort', { n: rares()[i].price }) : $t('free') }}</span></button></div>
      </div>
    </div>
    <Sheet v-if="ask" :label="$t('adTitle')" @close="ask = false"><Seed class="big" /><h2>{{ $t('adTitle') }}</h2><p>{{ $t('adText') }}</p><div class="stack"><button class="pri" @click="yes">{{ $t('watch') }}</button><button class="sec" @click="ask = false">{{ $t('later') }}</button></div></Sheet>
  </div>
</template>
