<script setup>
import { computed, ref, shallowRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, ui, alone, reward, toast, pace, removeNote } from '../store.js'; import { used } from '../services/usage.js';
import { RULES } from '../services/economy.js'; import { tellDate } from '../services/when.js'; import { copyText } from '../services/copy.js';
import { human } from '../services/human.js'; import { lists } from '../i18n/index.js';
import TopBar from '../components/TopBar.vue';
import Mic from '../components/Mic.vue'; import Feel from '../components/Feel.vue';
import glass from '../assets/jar.webp'; import s0 from '../assets/star0.webp'; import s1 from '../assets/star1.webp'; import s2 from '../assets/star2.webp'; import s3 from '../assets/star3.webp'; import s4 from '../assets/star4.webp';
const { t } = useI18n(), src = [s0, s1, s2, s3, s4], cols = [24, 65, 106, 147, 184];
const here = new Set(store.jar.map((n) => n.d)); // the stars that tumble in with the jar; later ones have their own fall
const now = ref(null), shakes = ref(0), fresh = ref(''), input = ref(null), joy = ref(0);
// What was just said, kept as a function, so it changes with the language.
const line = shallowRef(null), said = computed(() => line.value?.() || '');
const stars = computed(() => store.jar.slice(-25).map((n, i) => { const r = Math.floor(i / 5), c = i % 5; return { k: n.d, src: src[(i * 3 + r) % 5], style: { left: `calc(${cols[c] + (r % 2 ? 4 : -2)} * var(--u))`, top: `calc(${268 - r * 37 - (c % 2) * 6} * var(--u))`, '--r': `${(i * 47) % 50 - 25}deg`, '--in': `${0.35 + i * 0.03}s` } }; }));
const label = computed(() => said.value || (now.value ? tellDate(now.value.d) : t('jarYours')));
const text = computed(() => now.value?.t || t(store.jar.length ? 'jarHint' : 'jarNone'));
async function drop() {
  if (!ui.draft.jar.trim()) { now.value = null; line.value = () => t('jarType'); input.value.focus(); return; }
  if (await human()) await alone(put);
}
function put() {
  const x = ui.draft.jar.trim(); if (!x) return;
  const wait = pace('jar');
  if (wait) { if (wait > 0) { now.value = null; line.value = () => t('jarRest', { n: wait, max: RULES.hourMax }); } return; }
  const n = { t: x, d: new Date().toISOString() };
  used('jar'); store.jar.push(n); fresh.value = n.d; now.value = n; ui.draft.jar = '';
  const key = reward('jar') ? 'droppedSeed' : 'dropped', turn = joy.value += 1; line.value = () => `${lists.value.yays[turn % lists.value.yays.length]} ${t(key)}`;
}
function shake() {
  const a = store.jar; shakes.value += 1; fresh.value = ''; line.value = null;
  if (!a.length) return;
  let n = a[Math.floor(Math.random() * a.length)];
  if (a.length > 1 && n.d === now.value?.d) n = a[(a.indexOf(n) + 1) % a.length];
  now.value = n;
}
async function remove() { const { d } = now.value; await alone(() => removeNote(d)); now.value = null; line.value = null; toast(t('removed')); }
async function thank() { toast(t((await copyText(t('thanksText', { x: now.value.t }))) ? 'copied' : 'copyFail')); }
</script>
<template>
  <div class="page slim fit"><TopBar logo :title="$t('jar')" back="explore" seeds />
    <div class="split">
      <div class="jarbox"><div :key="shakes" class="glass" :class="{ shake: shakes }"><img v-for="s in stars" :key="s.k" :src="s.src" alt="" class="star" :class="{ drop: s.k === fresh, tumble: !shakes && here.has(s.k) }" :style="s.style"><img :src="glass" alt=""></div></div>
      <div class="side">
        <div class="say" aria-live="polite"><span>{{ label }}</span><strong>{{ text }}</strong><div v-if="now" class="acts"><button class="link" @click="thank">{{ $t('thanks') }}</button><button class="link quiet" @click="remove">{{ $t('remove') }}</button></div></div>
        <form class="col" @submit.prevent="drop">
          <label for="vui">{{ $t('jarAsk') }}</label><div class="speak"><input id="vui" ref="input" v-model="ui.draft.jar" @keydown.enter.prevent maxlength="60" autocomplete="off" :placeholder="$t('jarPh')"><Mic v-model="ui.draft.jar" :max="60" /></div>
          <div class="pair"><button class="pri" type="submit" data-main>{{ $t('drop') }}</button><button class="sec" type="button" @click="shake">{{ $t('shake') }}</button></div>
        </form>
        <Feel v-if="joy" :key="joy" kind="joy" />
      </div>
    </div>
  </div>
</template>
