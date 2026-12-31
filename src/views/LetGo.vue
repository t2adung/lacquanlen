<script setup>
import { computed, nextTick, ref, shallowRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { lists } from '../i18n/index.js';
import { human } from '../services/human.js'; import { used } from '../services/usage.js';
import TopBar from '../components/TopBar.vue'; import Mic from '../components/Mic.vue'; import Feel from '../components/Feel.vue';
import b0 from '../assets/bubble0.webp'; import b1 from '../assets/bubble1.webp'; import b2 from '../assets/bubble2.webp'; import b3 from '../assets/bubble3.webp';
// Nothing written on this screen is saved or sent, on purpose. Only the fact that it was used is counted.
const { t } = useI18n(), src = [b0, b1, b2, b3], slots = [[28, 24, 164], [74, 32, 150], [42, 70, 156], [80, 79, 128]];
// Empty bubbles that drift up once when the screen opens: [left %, size px, delay s, picture].
const drift = [[10, 54, 0, 0], [26, 30, 0.35, 2], [40, 72, 0.15, 1], [55, 38, 0.6, 3], [68, 60, 0.3, 2], [82, 34, 0.05, 1], [90, 48, 0.7, 0]];
const text = ref(''), list = ref([]), bits = ref([]), input = ref(null), care = ref(0);
// What was just said, kept as a function, so it changes with the language.
const line = shallowRef(() => t('popEmpty')), said = computed(() => line.value());
let id = 0;
const room = () => [0, 1, 2, 3].find((n) => !list.value.some((b) => b.s === n));
async function blow() {
  if (!text.value.trim()) { line.value = () => t('letType'); input.value.focus(); return; }
  if (room() === undefined) { line.value = () => t('letFull'); return; }
  if (!await human()) return;
  const x = text.value.trim(), s = room(); if (!x || s === undefined) return;
  list.value.push({ id: id++, s, x }); text.value = ''; used('let-go'); const turn = care.value += 1;
  line.value = () => `${lists.value.comforts[turn % lists.value.comforts.length]} ${t('popHint')}`;
}
async function pop(b, e) {
  const el = e.currentTarget.parentElement, size = el.offsetWidth, x = el.offsetLeft + size / 2, y = el.offsetTop + size / 2; // as drawn: the bubble shrinks with the sky
  const c = ['#a9cbe0', '#c5b8e0', '#efb9b0', '#ecd592'];
  list.value = list.value.filter((q) => q.id !== b.id); bits.value = []; await nextTick();
  bits.value = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283, d = 24 + (i % 4) * 12, s = 5 + (i % 3) * 3; return { k: `${b.id}-${i}`, style: { left: `${x + Math.cos(a) * size * 0.42 - s / 2}px`, top: `${y + Math.sin(a) * size * 0.42 - s / 2}px`, width: `${s}px`, height: `${s}px`, background: c[(i + b.s) % 4], '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d - 26}px` } }; });
  const left = list.value.length; line.value = () => (left ? lists.value.cheers[b.id % lists.value.cheers.length] : t('clear'));
}
</script>
<template>
  <div class="page slim fit letgo"><TopBar logo :title="$t('letgo')" back="explore" />
    <p class="told" aria-live="polite">{{ said }}</p>
    <div class="air">
      <img v-for="[x, size, wait, pic] in drift" :key="x" class="waft" :src="src[pic]" alt="" :style="{ left: `${x}%`, width: `${size}px`, animationDelay: `${wait}s` }">
      <div v-for="b in list" :key="b.id" class="bub" :style="{ left: `${slots[b.s][0]}%`, '--y': `${slots[b.s][1]}%`, '--size': `${slots[b.s][2]}px`, '--t': `${5 + b.s * 0.8}s` }"><button :aria-label="$t('pop', { x: b.x })" @click="pop(b, $event)"><img :src="src[b.s]" alt=""><span>{{ b.x }}</span></button></div>
      <i v-for="p in bits" :key="p.k" :style="p.style" />
    </div>
    <form class="col narrow" @submit.prevent="blow"><label for="lo" class="lead">{{ $t('letAsk') }}</label><div class="speak"><input id="lo" ref="input" v-model="text" maxlength="32" autocomplete="off" :placeholder="$t('letPh')"><Mic v-model="text" :max="32" local /></div><button class="pri" type="submit" data-main>{{ $t('blow') }}</button></form>
    <Feel v-if="care" :key="care" kind="care" />
  </div>
</template>
