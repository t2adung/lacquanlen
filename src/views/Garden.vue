<script setup>
import { computed, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, ui, useSeed, pace } from '../store.js';
import { RULES } from '../services/economy.js'; import { usePanel } from '../components/usePanel.js';
import { lists } from '../i18n/lists.js';
import TopBar from '../components/TopBar.vue'; import Seed from '../components/Seed.vue';
const { t } = useI18n();
const panel = ref(null), input = ref(null), said = ref(''), left = ref(0); usePanel(panel, true);
function plant() {
  const x = ui.draft.garden.trim();
  if (!x) { said.value = t('gardenEmpty'); input.value.focus(); return; }
  if (store.wallet.seeds < 1) { useSeed(); if (ui.out) return; }
  const wait = pace('plant');
  if (wait) { if (wait > 0) said.value = t('gardenWait', { n: wait, max: RULES.hourMax }); return; }
  if (!useSeed()) return;
  store.planted += 1; ui.draft.garden = '';
  said.value = store.planted === 34 ? t('full') : t('bloomed', { x });
}
let timer = 0;
const breath = computed(() => t((40 - left.value) % 10 < 4 ? 'inhale' : 'exhale'));
function stop() { clearInterval(timer); left.value = 0; ui.calm = false; }
function rest() { clearInterval(timer); left.value = 40; ui.calm = true; timer = setInterval(() => { left.value -= 1; if (left.value <= 0) stop(); }, 1000); }
onUnmounted(stop);
</script>
<template>
  <div class="garden">
    <TopBar v-if="!ui.calm" :title="$t('garden')" back="explore" seeds />
    <section ref="panel" class="panel float">
      <div v-if="ui.calm" class="calm"><strong aria-live="polite">{{ breath }}</strong><span>{{ $t('left', { n: left }) }}</span><button class="sec" @click="stop">{{ $t('stop') }}</button></div>
      <form v-else class="wrap" @submit.prevent="plant">
        <label for="viec" aria-live="polite">{{ said || $t('gardenAsk') }}</label>
        <div class="field"><input id="viec" ref="input" v-model="ui.draft.garden" @keydown.enter.prevent maxlength="60" autocomplete="off" :placeholder="$t('gardenPh')"><button class="soft" type="submit">{{ $t('plant') }} <small>−1</small><Seed /></button></div>
        <div class="chips" role="group" :aria-label="$t('ideas')"><button v-for="i in lists[store.lang].ideas" :key="i" type="button" @click="ui.draft.garden = i">{{ i }}</button></div>
        <button class="pri" type="button" @click="rest">{{ $t('rest') }}</button>
      </form>
    </section>
  </div>
</template>
