<script setup>
import { computed, nextTick, onUnmounted, ref, shallowRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, ui, alone, go, newDay, useSeed, pace, toast } from '../store.js'; import { used } from '../services/usage.js';
import { RULES } from '../services/economy.js'; import { config, inLang } from '../services/config.js'; import { isOpen, plantFlower, progress } from '../services/flowers.js';
import { lists } from '../i18n/index.js';
import { human } from '../services/human.js';
import GardenScene from '../components/GardenScene.vue'; import Mic from '../components/Mic.vue'; import Seed from '../components/Seed.vue'; import LogoMark from '../components/LogoMark.vue'; import Drift from '../components/Drift.vue'; import Sheet from '../components/Sheet.vue'; import FlowerPic, { tintOf } from '../components/FlowerPic.vue';
const { t, n: num } = useI18n();
const input = ref(null), left = ref(0), opened = ref(null), panel = ref(null), looks = ref(null), halt = ref(null);
// What was just said, kept as a function, so it changes with the language.
const line = shallowRef(null), said = computed(() => line.value?.() || '');
const now = computed(() => progress(store.flowers, store.level, config.value.flowers));
const flower = computed(() => { const list = config.value.flowers, id = isOpen(ui.pick, store.level, list) ? ui.pick : now.value.id; return list.find((f) => f.id === id); });
const have = computed(() => store.flowers[flower.value.id] || 0), need = computed(() => (flower.value.id === now.value.id && now.value.need) || 0); // only the flower of this level has a goal
const tally = computed(() => (need.value ? t('bloomsOf', { n: num(have.value), need: num(need.value) }) : t('blooms', { n: num(have.value) }, have.value)));
async function plant() {
  if (!ui.draft.garden.trim()) { line.value = () => t('gardenEmpty'); input.value.focus(); return; }
  if (store.wallet.seeds < flower.value.price) { ui.out = true; return; }
  if (await human()) await alone(grow);
}
function grow() {
  const x = ui.draft.garden.trim(); // everything is looked at again: time has passed
  if (!x) return;
  const f = flower.value, list = config.value.flowers; newDay();
  if (!isOpen(f.id, store.level, list)) return;
  if (store.wallet.seeds < f.price) { ui.out = true; return; }
  const wait = pace('plant');
  if (wait) { if (wait > 0) line.value = () => t('gardenWait', { n: wait, max: RULES.hourMax }); return; }
  if (!useSeed(f.price)) return;
  used('garden');
  const done = plantFlower(store, f.id, list, store.wallet.day); ui.draft.garden = '';
  line.value = () => t('bloomed', { x }); if (done.archived) toast(t('newBed'));
  if (done.opened) { ui.pick = ''; opened.value = list.find((k) => k.id === done.opened); }
}
const low = (x) => x.charAt(0).toLowerCase() + x.slice(1);
let timer = 0;
const breath = computed(() => t((40 - left.value) % 10 < 4 ? 'inhale' : 'exhale'));
function stop() { clearInterval(timer); left.value = 0; ui.calm = false; }
// The button just pressed goes away, so the keyboard moves to the one that takes its place.
async function wake() { const here = document.activeElement === halt.value; stop(); await nextTick(); if (here) looks.value?.firstElementChild.focus(); }
async function rest() { clearInterval(timer); left.value = 40; ui.calm = true; timer = setInterval(() => { left.value -= 1; if (left.value <= 0) wake(); }, 1000); await nextTick(); halt.value?.focus({ preventScroll: true }); }
onUnmounted(stop);
</script>
<template>
  <div class="garden">
    <div class="view"><GardenScene look="garden" :over="[panel, looks]" /><Drift kind="petal" />
      <div v-if="!ui.calm" class="frame">
        <div class="total"><LogoMark class="mini" /><h1>{{ $t('flowersN', { n: $n(store.bed.length) }, store.bed.length) }}</h1><p>{{ store.name ? $t('gardenOf', { x: store.name }) : $t('yourGarden') }}</p></div>
        <div ref="looks" class="looks"><button type="button" @click="rest">{{ $t('rest') }}</button><button type="button" @click="go('gaze')">{{ $t('gaze') }}</button></div>
        <button class="pill" :aria-label="$t('seedsN', { n: $n(store.wallet.seeds) }, store.wallet.seeds)" @click="go('seeds')"><Seed />{{ $t('seedsShort', { n: $n(store.wallet.seeds) }, store.wallet.seeds) }}</button>
      </div>
    </div>
    <section ref="panel" class="float">
      <div v-if="ui.calm" class="calm"><strong aria-live="polite">{{ breath }}</strong><span>{{ $t('left', { n: left }, left) }}</span><button ref="halt" class="sec" @click="wake">{{ $t('stop') }}</button></div>
      <form v-else class="ask" @submit.prevent="plant">
        <button class="kind" type="button" :aria-label="`${$t('pickFlower', { x: inLang(flower) })}, ${tally}`" @click="go('flowers')">
          <FlowerPic :id="flower.id" :style="{ background: tintOf(flower.id) }" />
          <span><span><b>{{ inLang(flower) }}</b><b>{{ tally }}</b></span><i v-if="need"><i :style="{ width: `${Math.min(100, have / need * 100)}%` }" /></i></span>
        </button>
        <label for="viec" :class="{ said }" aria-live="polite">{{ said || $t('gardenAsk') }}</label>
        <div class="field"><div class="speak"><input id="viec" ref="input" v-model="ui.draft.garden" @keydown.enter.prevent maxlength="60" autocomplete="off" :placeholder="$t('gardenPh')"><Mic v-model="ui.draft.garden" :max="60" /></div><button class="pri" type="submit" data-main :aria-label="$t('plantCost', { n: $n(flower.price) }, flower.price)">{{ $t('plant') }}<small v-if="flower.price !== 1">−{{ $n(flower.price) }}</small></button></div>
        <div class="chips" role="group" :aria-label="$t('ideas')"><button v-for="i in lists.ideas" :key="i" type="button" @click="ui.draft.garden = i">{{ i }}</button></div>
      </form>
    </section>
    <Sheet v-if="opened" :label="$t('opened', { x: inLang(opened) })" @close="opened = null">
      <div class="won pop" :style="{ background: tintOf(opened.id) }"><FlowerPic :id="opened.id" /></div><h2>{{ $t('opened', { x: inLang(opened) }) }}</h2><p v-if="opened.need">{{ $t('openNext', { n: $n(opened.need), x: low(inLang(opened)) }) }}</p>
      <div class="stack"><button class="pri" @click="opened = null">{{ $t('plantThis') }}</button></div>
    </Sheet>
  </div>
</template>
