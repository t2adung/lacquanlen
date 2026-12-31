<script setup>
import { computed, ref } from 'vue'; import { used } from '../services/usage.js';
import { ui, go } from '../store.js';
import { cares } from '../services/config.js'; import { FEELS, seedDraft } from '../services/care.js'; import { mix } from '../services/mind.js'; import { moveTo } from '../services/focus.js';
import { lists } from '../i18n/index.js';
import TopBar from '../components/TopBar.vue'; import Feel from '../components/Feel.vue'; import Drift from '../components/Drift.vue';
import heart from '../assets/care-tile.svg';
// How someone feels lives in this screen only: not in the store, never sent.
const look = [['sand', 'M10 30h24M14 30V18a8 8 0 0 1 16 0v12'], ['sky', 'M10 26c6-16 12 12 18-4s8 4 6 8'], ['lilac', 'M15 18a5 5 0 1 0 .1 0M29 18a5 5 0 1 0 .1 0M7 34c0-6 16-6 16 0M21 34c0-6 16-6 16 0'], ['rose', 'M22 34C8 24 10 12 17 12q4 0 5 4 1-4 5-4c7 0 9 12-5 22z'], ['butter', 'M8 16h24v14H8zM35 21v4M13 21v4'], ['mint', 'M22 15a7 7 0 1 0 .1 0M22 6v3M22 35v3M7 22h3M34 22h3']];
const step = ref('pick'), feel = ref(0), turn = ref(0), order = ref([]); // step: pick, do, done; order: every idea once, in a new order each time, then around again
const words = ref(null), ways = ref(null);
const all = computed(() => cares(FEELS[feel.value])), task = computed(() => (all.value.find((c) => c.id === order.value[turn.value % order.value.length]) || all.value[0]).words);
function choose(i) { used('self-care'); feel.value = i; turn.value = 0; order.value = mix(all.value.map((c) => c.id), Math.random); step.value = 'do'; moveTo(() => words.value); }
function finish() { step.value = 'done'; moveTo(() => words.value); }
function back() {
  if (step.value === 'pick') go('explore');
  else if (step.value === 'done') { step.value = 'do'; moveTo(() => words.value); }
  else { step.value = 'pick'; moveTo(() => ways.value.children[feel.value]); }
}
// Only fills the box in the garden. Planting, and its seed, stay the person's own press there.
function plant() { ui.draft.garden = seedDraft(ui.draft.garden, task.value[2]); go('garden'); }
</script>
<template>
  <div class="page slim fit"><TopBar logo :title="$t('care')" :back="back" /><Drift kind="heart" />
    <div v-if="step === 'pick'" class="slot"><p id="cam" class="lead want">{{ $t('careAsk') }}</p>
      <div ref="ways" class="feels" role="group" aria-labelledby="cam"><button v-for="([name], i) in lists.feels" :key="i" :style="{ '--i': i }" :class="look[i][0]" @click="choose(i)"><svg viewBox="0 0 44 44" aria-hidden="true"><path :d="look[i][1]" /></svg>{{ name }}</button></div>
      <p class="fine">{{ $t('careSafe') }}</p><button class="link end" @click="go('rules')">{{ $t('careHelp') }}</button></div>
    <div v-else class="slot">
      <div v-if="step === 'do'" class="lens rose"><img :src="heart" alt=""><p>{{ lists.feels[feel][1] }}</p><div aria-live="polite" aria-atomic="true"><strong ref="words">{{ task[0] }}</strong><p class="ex">{{ task[1] }}</p></div></div>
      <div v-else class="lens rose"><img :src="heart" alt=""><strong ref="words">{{ $t('careThanks') }}</strong><p class="ex">{{ $t('carePlant') }}</p></div>
      <template v-if="step === 'do'"><button v-if="all.length > 1" class="link" @click="turn += 1">{{ $t('careOther') }}</button><button class="pri" data-main @click="finish">{{ $t('careDid') }}</button></template>
      <template v-else><button class="pri" data-main @click="plant">{{ $t('careGo') }}</button><button class="sec" @click="go('explore')">{{ $t('toExplore') }}</button><Feel kind="care" /></template>
    </div>
  </div>
</template>
