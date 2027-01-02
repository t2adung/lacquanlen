<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, alone, useSeed, reward } from '../store.js'; import { tasks } from '../services/config.js'; import { RULES } from '../services/economy.js'; import { canSwap, endTurn, isOpen, keepKnown, newTurn, swap } from '../services/wheel.js'; import { used } from '../services/usage.js';
import TopBar from '../components/TopBar.vue'; import Seed from '../components/Seed.vue'; import Sheet from '../components/Sheet.vue';
const { t } = useI18n();
const angle = ref(0), dur = ref(0), spinning = ref(false), ended = ref(''), got = ref(-1), doneBtn = ref(null), help = ref(false); // ended: the challenge finished on this screen
let timer = 0, swappedAt = -800, spunAt = -800; // performance.now(), so changing the clock does no harm
const ids = computed(() => tasks().map((x) => x.id));
watch([ids, () => store.turn], () => keepKnown(store, ids.value), { immediate: true });
// The turn lives in the store, so a reload or another tab shows the same challenge.
const phase = computed(() => (spinning.value ? 'spin' : isOpen(store.turn) ? 'open' : ended.value && ended.value === store.turn.id ? 'done' : 'idle'));
const found = computed(() => tasks().find((x) => x.id === store.turn.id)), task = computed(() => found.value?.words || ['', '']), steps = computed(() => (phase.value === 'open' && found.value?.how) || []);
const say = computed(() => ({ idle: [t('secret', { n: tasks().length }), t('spinAsk'), t('spinHint')], spin: [t('spinning'), t('suspense'), ''], open: [t('challenge'), task.value[0], task.value[1]], done: [t('challenge'), task.value[0], t(got.value ? 'earned2' : 'doneToday')] })[phase.value]);
const spin = () => alone(() => {
  if (spinning.value || performance.now() - spunAt < 800 || !useSeed(RULES.spinCost)) return; // with reduced motion there is no spin to wait for, so a double press would pay twice
  used('wheel');
  spunAt = performance.now();
  spinning.value = true; ended.value = ''; newTurn(store, ids.value); const slot = Math.floor(Math.random() * 8);
  dur.value = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 3200;
  angle.value += 1440 - (angle.value % 360) + (360 - slot * 45) % 360;
  timer = setTimeout(() => { spinning.value = false; }, dur.value + 60);
});
// The press was for the challenge on the screen then, not for one that another tab has dealt since.
async function change() { const { id } = store.turn; if (!await alone(() => store.turn.id === id && swap(store, ids.value))) return; swappedAt = performance.now(); await nextTick(); doneBtn.value?.focus(); }
// The focus has just moved here from the swap button: a second quick press, or a key held down, must not finish the new challenge.
const finish = () => { const { id } = store.turn; return alone(() => { if (performance.now() - swappedAt < 800 || store.turn.id !== id || !endTurn(store.turn)) return; ended.value = id; got.value = reward('challenge'); }); };
onUnmounted(() => clearTimeout(timer));
</script>
<template>
  <div class="page slim fit"><TopBar logo :title="$t('wheel')" back="explore" seeds />
    <div class="split">
      <div class="wheelbox" aria-hidden="true"><div class="wheel"><div class="disc" :style="{ transform: `rotate(${angle}deg)`, transitionDuration: `${dur}ms` }"><span v-for="i in 8" :key="i" :style="{ '--a': `${(i - 1) * 45}deg`, '--n': i }">?</span></div><svg viewBox="0 0 30 34"><path d="M5 5h20L15 28z" /></svg><i /></div></div>
      <div class="side">
        <div class="say big">
          <div class="turnrow" :class="{ tall: phase === 'open' }"><span aria-live="polite">{{ say[0] }}</span><button v-if="phase === 'open' && canSwap(store.turn)" class="link" @click="change">{{ $t('swap') }}</button></div>
          <div class="turntext" aria-live="polite" aria-atomic="true"><div :key="phase + (phase === 'open' ? store.turn.id : '')" :class="{ reveal: phase === 'open' }"><strong>{{ say[1] }}</strong><p>{{ say[2] }}</p></div></div>
          <button v-if="steps.length" class="link" type="button" @click="help = true">{{ $t('howTo') }}</button>
        </div>
        <div class="pair flex"><button v-if="phase === 'open'" ref="doneBtn" class="soft" @click="finish" @keydown="$event.repeat && $event.preventDefault()">{{ $t('didIt') }} <small>+{{ $n(RULES.challengeReward) }}</small><Seed /></button><button class="pri" data-main :disabled="phase === 'spin'" @click="spin">{{ $t('spin') }} <small>−{{ $n(RULES.spinCost) }}</small><Seed /></button></div>
      </div>
    </div>
    <Sheet v-if="help && steps.length" center :label="$t('howTo')" @close="help = false"><h2>{{ task[0] }}</h2><ol class="steps"><li v-for="s in steps" :key="s">{{ s }}</li></ol><div class="stack"><button class="pri" type="button" @click="help = false">{{ $t('gotIt') }}</button></div></Sheet>
  </div>
</template>
