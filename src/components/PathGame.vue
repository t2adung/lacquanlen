<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import { PATH, step, way } from '../services/mind.js'; import { flowerName } from '../services/config.js';
import FlowerPic from './FlowerPic.vue';
const emit = defineEmits(['won']), game = reactive(way()), lit = ref(-1), mode = ref('watch'), told = ref(''); // mode: watch, tap, wrong, right
let timers = []; const wait = (ms) => new Promise((ok) => { timers.push(setTimeout(ok, ms)); });
const stop = () => { timers.forEach(clearTimeout); timers = []; lit.value = -1; }; // a stopped wait never comes back, so an old show ends with it
const line = computed(() => ({ watch: 'pathWatch', tap: 'pathTap', wrong: 'pathWrong', right: 'pathRight' })[mode.value]);
async function show(pause = 700) {
  stop(); game.at = 0; await wait(pause); mode.value = 'watch'; await wait(600);
  for (const [k, i] of game.seq.slice(0, game.len).entries()) { lit.value = i; told.value = `${k + 1}. ${flowerName(PATH[i])}`; await wait(750); lit.value = -1; await wait(250); }
  told.value = ''; mode.value = 'tap';
}
async function tap(i) {
  if (mode.value !== 'tap') return;
  const got = step(game, i); stop(); lit.value = i;
  if (got === 'won') { mode.value = 'right'; await wait(900); emit('won'); return; }
  if (got === 'next') { await wait(250); lit.value = -1; return; }
  mode.value = got === 'again' ? 'wrong' : 'right'; await wait(350); lit.value = -1; show(900);
}
onMounted(() => show(0)); onUnmounted(stop);
</script>
<template>
  <p class="lead want mid" aria-live="polite">{{ $t(line, { n: game.len }) }}</p><p class="unseen" aria-live="assertive">{{ told }}</p>
  <div class="board" :style="{ '--fit': '100cqh' }"><div class="grid big" style="--cols:2"><button v-for="(id, i) in PATH" :key="id" :style="{ '--i': i }" class="sq" :class="{ lit: lit === i }" :aria-label="flowerName(id)" :aria-disabled="mode !== 'tap'" @click="tap(i)"><FlowerPic :id="id" /></button></div></div>
  <p class="told">{{ $t('pathHint') }}</p><button class="sec" :aria-disabled="mode !== 'tap' || null" @click="mode === 'tap' && show(0)">{{ $t('pathShow') }}</button>
</template>
