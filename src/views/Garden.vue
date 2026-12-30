<script setup>
import { computed, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, ui, go, newDay, useSeed, pace, toast } from '../store.js';
import { RULES } from '../services/economy.js'; import { config } from '../services/config.js'; import { isOpen, plantFlower, progress } from '../services/flowers.js';
import { lists } from '../i18n/lists.js';
import GardenScene from '../components/GardenScene.vue'; import TopBar from '../components/TopBar.vue'; import Seed from '../components/Seed.vue'; import Icon from '../components/Icon.vue'; import Sheet from '../components/Sheet.vue'; import FlowerPic from '../components/FlowerPic.vue';
const { t } = useI18n();
const input = ref(null), said = ref(''), left = ref(0), opened = ref(null);
const now = computed(() => progress(store.flowers, store.level, config.value.flowers));
const flower = computed(() => { const list = config.value.flowers, id = isOpen(ui.pick, store.level, list) ? ui.pick : now.value.id; return list.find((f) => f.id === id); });
const tally = computed(() => { const n = store.flowers[flower.value.id] || 0, need = flower.value.id === now.value.id && now.value.need; return need ? t('bloomsOf', { n, need }) : t('blooms', { n }, n); });
function plant() {
  const x = ui.draft.garden.trim();
  if (!x) { said.value = t('gardenEmpty'); input.value.focus(); return; }
  const f = flower.value, list = config.value.flowers; newDay();
  if (!isOpen(f.id, store.level, list)) return;
  if (store.wallet.seeds < f.price) { ui.out = true; return; }
  const wait = pace('plant');
  if (wait) { if (wait > 0) said.value = t('gardenWait', { n: wait, max: RULES.hourMax }); return; }
  if (!useSeed(f.price)) return;
  const done = plantFlower(store, f.id, list, store.wallet.day); ui.draft.garden = '';
  said.value = t('bloomed', { x }); if (done.archived) toast(t('newBed'));
  if (done.opened) { ui.pick = ''; opened.value = list.find((k) => k.id === done.opened); }
}
const low = (x) => x.charAt(0).toLowerCase() + x.slice(1);
let timer = 0;
const breath = computed(() => t((40 - left.value) % 10 < 4 ? 'inhale' : 'exhale'));
function stop() { clearInterval(timer); left.value = 0; ui.calm = false; }
function rest() { clearInterval(timer); left.value = 40; ui.calm = true; timer = setInterval(() => { left.value -= 1; if (left.value <= 0) stop(); }, 1000); }
onUnmounted(stop);
</script>
<template>
  <div class="garden">
    <div class="view"><GardenScene /><div class="frame"><TopBar v-if="!ui.calm" :title="$t('garden')" back="explore" seeds /></div></div>
    <section class="float">
      <div v-if="ui.calm" class="calm"><strong aria-live="polite">{{ breath }}</strong><span>{{ $t('left', { n: left }) }}</span><button class="sec" @click="stop">{{ $t('stop') }}</button></div>
      <form v-else class="ask" @submit.prevent="plant">
        <button class="kind" type="button" :aria-label="`${$t('pickFlower', { x: flower[store.lang] })}, ${tally}`" @click="go('flowers')"><FlowerPic :id="flower.id" /><b>{{ flower[store.lang] }}</b><span>{{ tally }}</span><Icon name="next" /></button>
        <label for="viec" aria-live="polite">{{ said || $t('gardenAsk') }}</label>
        <div class="field"><input id="viec" ref="input" v-model="ui.draft.garden" @keydown.enter.prevent maxlength="60" autocomplete="off" :placeholder="$t('gardenPh')"><button class="soft" type="submit">{{ $t('plant') }} <small>−{{ flower.price }}</small><Seed /></button></div>
        <div class="chips" role="group" :aria-label="$t('ideas')"><button v-for="i in lists[store.lang].ideas" :key="i" type="button" @click="ui.draft.garden = i">{{ i }}</button></div>
        <button class="pri" type="button" @click="rest">{{ $t('rest') }}</button>
      </form>
    </section>
    <Sheet v-if="opened" :label="$t('opened', { x: opened[store.lang] })" @close="opened = null">
      <FlowerPic :id="opened.id" class="big pop" /><h2>{{ $t('opened', { x: opened[store.lang] }) }}</h2><p v-if="opened.need">{{ $t('openNext', { n: opened.need, x: low(opened[store.lang]) }) }}</p>
      <div class="stack"><button class="pri" @click="opened = null">{{ $t('plantThis') }}</button></div>
    </Sheet>
  </div>
</template>
