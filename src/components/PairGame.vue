<script setup>
import { onUnmounted, reactive, ref, shallowRef } from 'vue';
import { PAIRS, deal, flip, found, settle } from '../services/mind.js'; import { flowerName } from '../services/config.js';
import FlowerPic from './FlowerPic.vue';
const emit = defineEmits(['won']), game = ref(reactive(deal())), told = shallowRef(''), cards = ref(null); let timer = 0;
function tap(i) {
  const got = flip(game.value, i); if (!got) return;
  told.value = flowerName(game.value.cards[i].id); clearTimeout(timer);
  if (got === 'miss') timer = setTimeout(() => settle(game.value), 900);
  if (got === 'won') timer = setTimeout(() => emit('won'), 900);
}
function again() { clearTimeout(timer); game.value = reactive(deal()); told.value = ''; cards.value.firstElementChild.focus(); }
onUnmounted(() => clearTimeout(timer));
</script>
<template>
  <p class="told" aria-live="polite">{{ $t('pairsFound', { n: found(game), max: PAIRS }) }}</p><p class="unseen" role="status">{{ told }}</p>
  <div class="board" :style="{ '--fit': '106.6cqh' }"><div ref="cards" class="grid" style="--cols:4"><button v-for="(c, i) in game.cards" :key="i" class="tcard" :class="{ up: c.up, ok: c.ok }" :aria-label="c.up ? $t(c.ok ? 'cardOk' : 'cardUp', { n: i + 1, x: flowerName(c.id) }) : $t('cardDown', { n: i + 1 })" @click="tap(i)"><FlowerPic v-if="c.up" :id="c.id" /><svg v-else viewBox="0 0 24 36" aria-hidden="true"><path d="M12 2c11 9 11 23 0 32C1 25 1 11 12 2z" /></svg></button></div></div>
  <button class="sec" @click="again">{{ $t('newGame') }}</button>
</template>
