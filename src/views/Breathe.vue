<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'; import { used } from '../services/usage.js';
import { store, ui, go, toast } from '../store.js'; import { useI18n } from 'vue-i18n';
import { KINDS, at, bar, length, watch as stopwatch } from '../services/breath.js'; import { play as tune } from '../services/music.js'; import { stayAwake } from '../services/awake.js'; import { moveTo } from '../services/focus.js';
import { lists } from '../i18n/index.js';
import TopBar from '../components/TopBar.vue'; import BreathFlower from '../components/BreathFlower.vue'; import Drift from '../components/Drift.vue'; import Icon from '../components/Icon.vue';
// Nothing here is saved but music on or off, and nothing is earned.
const kinds = [['easy', '4·6', 'mint'], ['box', '4×4', 'sky'], ['body', '6×', 'butter']];
const kind = ref('easy'), step = ref('pick'), ms = ref(0), held = ref(false); // step: pick, run, done
const main = ref(null), halt = ref(null), on = ref(null), ended = ref(null);
const now = computed(() => at(kind.value, ms.value));
const say = computed(() => (now.value.phase === 'part' ? lists.value.bodyParts[now.value.round - 1] : { in: 'inhale', hold: 'breathHold', out: 'exhale', rest: 'breathRest' }[now.value.phase]));
let clock = null, frame = 0, sleep = null, song = null; const { t } = useI18n();
const sing = () => { if (!store.music) return; if (song) song.go(); else song = tune(bar(kind.value), length(kind.value) / 1000, ms.value / 1000); };
const fade = (s) => { song?.end(s); song = null; };
function flip() { store.music = !store.music; toast(t(store.music ? 'musicOn' : 'musicOff')); if (!store.music) fade(); else if (step.value === 'run' && !held.value) sing(); }
function rest() { cancelAnimationFrame(frame); clock?.pause(performance.now()); sleep?.(); sleep = null; }
function beat() {
  ms.value = clock.ms(performance.now());
  if (now.value.done) { rest(); fade(4); step.value = 'done'; moveTo(() => ended.value); return; }
  frame = requestAnimationFrame(beat);
}
function play() { held.value = false; clock.start(performance.now()); sleep = stayAwake(); sing(); beat(); }
function start() { used('breathe'); rest(); fade(); clock = stopwatch(); ms.value = 0; step.value = 'run'; ui.calm = true; play(); moveTo(() => halt.value); }
function stop() { rest(); fade(); step.value = 'pick'; ui.calm = false; moveTo(() => main.value); }
function resume() { play(); moveTo(() => halt.value); }
// Hidden page: wait here. It goes on only when the person says so.
function seen() { if (document.hidden && step.value === 'run' && !held.value) { rest(); song?.hold(); held.value = true; moveTo(() => on.value); } }
onMounted(() => document.addEventListener('visibilitychange', seen));
onUnmounted(() => { rest(); fade(); document.removeEventListener('visibilitychange', seen); });
</script>
<template>
  <div class="hush" :class="{ sky: step !== 'pick' }"><Drift kind="petal" />
    <div v-if="step === 'pick'" class="page slim fit"><TopBar logo :title="$t('breathe')" back="explore"><button class="round tune" :aria-label="$t('music')" :aria-pressed="store.music" @click="flip"><Icon :name="store.music ? 'music' : 'mute'" /></button></TopBar>
      <div class="slot"><p class="lead want" id="kieu">{{ $t('breatheAsk') }}</p>
        <div class="opts" role="group" aria-labelledby="kieu"><button v-for="([k, mark, c], i) in kinds" :key="k" :style="{ '--i': i }" class="opt" :aria-pressed="kind === k" @click="kind = k"><i :class="c" aria-hidden="true">{{ mark }}</i><span><b>{{ $t(`breath_${k}`) }}</b><small>{{ $t(`breath_${k}Sub`) }}</small></span></button></div>
        <p class="fine end">{{ $t('breatheSafe') }}</p><button ref="main" class="pri" data-main @click="start">{{ $t('breatheGo') }}</button></div>
    </div>
    <div v-else class="page slim fit"><h1 class="unseen">{{ $t('breathe') }}</h1><button v-if="step === 'run'" class="round tune over" :aria-label="$t('music')" :aria-pressed="store.music" @click="flip"><Icon :name="store.music ? 'music' : 'mute'" /></button>
      <template v-if="step === 'run'">
        <BreathFlower :open="now.open"><div aria-hidden="true"><small v-if="now.phase === 'part'">{{ $t('breathLoose') }}</small><strong>{{ now.phase === 'part' ? say : $t(say) }}</strong><span>{{ now.left }}</span></div></BreathFlower>
        <p class="unseen" role="status">{{ now.phase === 'part' ? `${$t('breathLoose')}: ${say}` : $t(say) }}</p>
        <div class="slot low"><div class="dots" aria-hidden="true"><i v-for="i in KINDS[kind].rounds" :key="i" :class="{ y: i <= now.round }" /></div>
          <p class="told">{{ held ? $t('breathHeld') : $t(kind === 'body' ? 'breathPart' : 'breathRound', { n: now.round, max: KINDS[kind].rounds }) }}</p>
          <button v-if="held" ref="on" class="pri" @click="resume">{{ $t('breathOn') }}</button><button ref="halt" class="sec" :data-main="held ? null : ''" @click="stop">{{ $t('stop') }}</button></div>
      </template>
      <template v-else>
        <BreathFlower><strong ref="ended" class="ended">{{ $t('breathDone') }}</strong></BreathFlower>
        <div class="slot low"><p class="told">{{ $t('breathStay') }}</p><button class="pri" data-main @click="start">{{ $t('breathMore') }}</button><button class="sec" @click="go('explore')">{{ $t('toExplore') }}</button></div>
      </template>
    </div>
  </div>
</template>
