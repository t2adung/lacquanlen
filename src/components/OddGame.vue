<script setup>
import { nextTick, onUnmounted, ref } from 'vue';
import { ROUNDS, odd } from '../services/mind.js'; import { flowerName } from '../services/config.js';
import FlowerPic from './FlowerPic.vue';
const emit = defineEmits(['won']), round = ref(0), game = ref(odd(0)), mode = ref('ask'), miss = ref(-1), cells = ref(null); let timer = 0; // mode: ask, wrong, right
function tap(i) {
  if (mode.value === 'right') return;
  if (i !== game.value.at) { mode.value = 'wrong'; miss.value = i; return; }
  mode.value = 'right'; miss.value = -1;
  timer = setTimeout(async () => { if (round.value === ROUNDS.length - 1) { emit('won'); return; } round.value += 1; game.value = odd(round.value); mode.value = 'ask'; await nextTick(); cells.value.firstElementChild.focus(); }, 900);
}
onUnmounted(() => clearTimeout(timer));
</script>
<template>
  <p class="lead want mid" aria-live="polite">{{ $t({ ask: 'oddAsk', wrong: 'oddWrong', right: 'oddRight' }[mode]) }}</p>
  <div class="board" :style="{ '--fit': `${100 * game.cols / game.rows}cqh` }"><div :key="round" ref="cells" class="grid" :style="{ '--cols': game.cols }"><button v-for="(c, i) in game.cells" :key="i" :style="{ '--i': (i % game.cols) + Math.floor(i / game.cols) }" class="sq" :class="{ lit: mode === 'right' && i === game.at, no: miss === i }" :aria-label="$t('cell', { n: i + 1, x: flowerName(c.id) })" @click="tap(i)"><FlowerPic :id="c.id" :style="{ transform: `rotate(${c.tilt}deg) scaleX(${c.flip ? -1 : 1})` }" /></button></div></div>
  <p class="told" aria-live="polite">{{ $t('oddRound', { n: round + 1, max: ROUNDS.length }) }}</p>
</template>
