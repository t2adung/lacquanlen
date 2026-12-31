<script setup>
import { nextTick, ref } from 'vue'; import { used } from '../services/usage.js';
import { go } from '../store.js'; import { moveTo } from '../services/focus.js';
import TopBar from '../components/TopBar.vue'; import Feel from '../components/Feel.vue'; import Drift from '../components/Drift.vue'; import FlowerPic from '../components/FlowerPic.vue';
import PairGame from '../components/PairGame.vue'; import PathGame from '../components/PathGame.vue'; import OddGame from '../components/OddGame.vue';
import tile from '../assets/mind-tile.svg';
// No score, no clock, nothing saved: a game lives only while it is on the screen.
const games = [['pairs', 'F03', PairGame], ['path', 'F05', PathGame], ['odd', 'F01', OddGame]];
const on = ref(-1), over = ref(false), list = ref(null), box = ref(null), ended = ref(null);
async function play(i) { used('mind'); on.value = i; over.value = false; await nextTick(); moveTo(() => box.value?.querySelector('.grid button')); }
function won() { over.value = true; moveTo(() => ended.value); }
function back() { if (on.value < 0) { go('explore'); return; } const was = on.value; on.value = -1; over.value = false; moveTo(() => list.value.children[was]); }
</script>
<template>
  <div class="page slim fit"><TopBar logo :title="$t(on < 0 ? 'mind' : `game_${games[on][0]}`)" :back="back" /><Drift kind="leaf" />
    <div v-if="on < 0" class="slot"><p id="tro" class="lead want">{{ $t('mindAsk') }}</p>
      <div ref="list" class="opts" role="group" aria-labelledby="tro"><button v-for="([k, id], i) in games" :key="k" :style="{ '--i': i }" class="opt" @click="play(i)"><FlowerPic :id="id" /><span><b>{{ $t(`game_${k}`) }}</b><small>{{ $t(`game_${k}Sub`) }}</small></span></button></div>
      <p class="fine">{{ $t('mindSafe') }}</p></div>
    <div v-else-if="over" class="slot"><div class="lens sage"><img :src="tile" alt=""><strong ref="ended">{{ $t('mindDone') }}</strong><p>{{ $t('mindDoneSub') }}</p></div><button class="pri" data-main @click="play(on)">{{ $t('playAgain') }}</button><button class="sec" @click="back">{{ $t('otherGame') }}</button><Feel kind="joy" /></div>
    <div v-else ref="box" class="slot play"><component :is="games[on][2]" @won="won" /></div>
  </div>
</template>
