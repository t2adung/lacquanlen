<script>
// The marks under the slider, and the line under the title.
export const marks = (n) => (n ? [...[10, 100, 450].filter((k) => k < n), n] : []);
export const stage = (n) => (n < 30 ? 'stage1' : n < 150 ? 'stage2' : n < 500 ? 'stage3' : 'stage4');
</script>
<script setup>
import { computed, ref } from 'vue';
import { store, go } from '../store.js';
import GardenScene from '../components/GardenScene.vue'; import Icon from '../components/Icon.vue';
const all = computed(() => store.bed.length), pick = ref(null), panel = ref(null), told = ref(0); // told: only the marks speak up, the slider already reads its own value
const n = computed(() => Math.min(pick.value ?? all.value, all.value));
</script>
<template>
  <div class="gaze">
    <GardenScene look="gaze" :over="[panel]" :show="n" />
    <div class="frame">
      <button class="round white" :aria-label="$t('back')" @click="go('garden')"><Icon name="back" /></button>
      <template v-if="all"><h1>{{ $t('flowersN', { n: $n(n) }, n) }}</h1><p>{{ $t(stage(n)) }}</p></template>
    </div>
    <section ref="panel" class="ages">
      <template v-if="all > 1">
        <label for="so">{{ $t('grow') }}</label>
        <input id="so" type="range" min="1" :max="all" step="1" :value="n" :aria-valuetext="$t('flowersN', { n: $n(n) }, n)" @input="pick = Number($event.target.value)">
        <div class="marks"><button v-for="k in marks(all)" :key="k" :aria-pressed="k === n" :aria-label="$t('growAt', { n: $n(k) }, k)" @click="pick = k; told = k">{{ $n(k) }}</button></div><span class="unseen" role="status">{{ told ? $t('flowersN', { n: $n(told) }, told) : '' }}</span>
      </template>
      <button v-else-if="all" class="pri" @click="go('garden')">{{ $t('back') }}</button>
      <template v-else><h1>{{ $t('gazeEmpty') }}</h1><button class="pri" @click="go('garden')">{{ $t('giftGo') }}</button></template>
    </section>
  </div>
</template>
