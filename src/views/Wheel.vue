<script setup>
import { computed, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, useSeed, reward } from '../store.js'; import { tasks } from '../services/config.js'; import { RULES } from '../services/economy.js';
import TopBar from '../components/TopBar.vue'; import Seed from '../components/Seed.vue';
const { t } = useI18n();
const angle = ref(0), dur = ref(0), pick = ref(-1), phase = ref('idle'), got = ref(-1); // idle, spin, open, done
let timer = 0;
const task = computed(() => tasks(store.lang)[pick.value] || ['', '']);
// Like a shuffled deck: no challenge returns until all have been played.
function draw() {
  const n = tasks('vi').length; let d = (store.deck || []).filter((i) => i < n);
  if (!d.length) { d = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } if (d[n - 1] === pick.value) d.reverse(); }
  const got = d.pop(); store.deck = d; return got;
}
const say = computed(() => ({ idle: [t('secret', { n: tasks(store.lang).length }), t('spinAsk'), t('spinHint')], spin: [t('spinning'), t('suspense'), ''], open: [t('challenge'), task.value[0], task.value[1]], done: [t('challenge'), task.value[0], t(got.value ? 'earned2' : 'doneToday')] })[phase.value]);
function spin() {
  if (phase.value === 'spin' || !useSeed(RULES.spinCost)) return;
  pick.value = draw(); const slot = Math.floor(Math.random() * 8);
  dur.value = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 3200;
  angle.value += 1440 - (angle.value % 360) + (360 - slot * 45) % 360;
  phase.value = 'spin'; timer = setTimeout(() => { phase.value = 'open'; }, dur.value + 60);
}
function finish() { got.value = reward('challenge'); phase.value = 'done'; }
onUnmounted(() => clearTimeout(timer));
</script>
<template>
  <div class="page slim fit"><TopBar :title="$t('wheel')" back="explore" seeds />
    <div class="split">
      <div class="wheelbox" aria-hidden="true"><div class="wheel"><div class="disc" :style="{ transform: `rotate(${angle}deg)`, transitionDuration: `${dur}ms` }"><span v-for="i in 8" :key="i" :style="{ '--a': `${(i - 1) * 45}deg` }">?</span></div><svg viewBox="0 0 30 34"><path d="M5 5h20L15 28z" /></svg><i /></div></div>
      <div class="side">
        <div :key="phase" class="say big" :class="{ reveal: phase === 'open' }" aria-live="polite"><span>{{ say[0] }}</span><strong>{{ say[1] }}</strong><p>{{ say[2] }}</p></div>
        <div class="pair flex"><button v-if="phase === 'open'" class="soft" @click="finish">{{ $t('didIt') }} <small>+{{ RULES.challengeReward }}</small><Seed /></button><button class="pri" data-main :disabled="phase === 'spin'" @click="spin">{{ $t('spin') }} <small>−{{ RULES.spinCost }}</small><Seed /></button></div>
      </div>
    </div>
  </div>
</template>
