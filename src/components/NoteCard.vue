<script setup>
import { computed, nextTick, ref } from 'vue';
import { store, ui, nextNote } from '../store.js';
import { notes } from '../services/config.js'; import { modelOf } from '../services/flowers.js'; import { usePicture } from '../services/picture.js';
import { lang } from '../i18n/index.js';
import Sheet from './Sheet.vue'; import Icon from './Icon.vue'; import star from '../assets/star0.webp';
const all = computed(() => notes()), note = computed(() => all.value[store.note % all.value.length]);
// giving: the card shows the picture to send instead of the words. A garden with no flowers yet borrows one of each early kind, so the picture is never bare.
const giving = ref(false), backTo = ref(null), give = ref(null), SAMPLE = [0, 1, 2, 3, 4, 0, 2, 1, 3, 4, 0, 1];
const { file, url, bad, busy, make, share, savePic, can: ask } = usePicture(() => (giving.value ? { kinds: store.bed.length ? store.bed.map(modelOf) : SAMPLE, lang: lang.value, quote: note.value[0], by: note.value[1] } : null));
const can = computed(ask), said = computed(() => (bad.value ? 'shareBad' : url.value ? '' : 'shareWait'));
// The pressed button goes away, so the keyboard moves to its counterpart.
async function turn(on) { giving.value = on; await nextTick(); (on ? backTo : give).value?.focus(); }
function again() { backTo.value?.focus(); make(); }
</script>
<template>
  <Sheet center class="note" :class="{ giving }" :label="$t(giving ? 'noteShare' : 'noteCard')" @close="ui.note = false">
    <button v-if="giving" ref="backTo" class="corner left" :aria-label="$t('back')" @click="turn(false)"><Icon name="back" /></button>
    <button class="corner" :aria-label="$t('close')" @click="ui.note = false"><Icon name="close" /></button>
    <template v-if="!giving">
      <img :src="star" alt="" width="60" height="60"><small>{{ $t(note[1] ? 'cited' : 'kind') }}</small>
      <div class="quote" :class="{ long: note[0].length > 90 }" aria-live="polite"><p>{{ note[0] }}</p><cite v-if="note[1]">{{ note[1] }}</cite></div>
      <div class="pair"><button class="sec" @click="nextNote()">{{ $t('another') }}</button><button ref="give" class="pri" @click="turn(true)">{{ $t('shareGo') }}</button></div>
    </template>
    <template v-else>
      <strong>{{ $t('noteShare') }}</strong>
      <div class="shot" :class="{ less: !can }">
        <img v-if="url" :src="url" :alt="$t('notePic', { x: note[0] })">
        <template v-else><p role="status">{{ $t(said) }}</p><button v-if="bad" class="sec small" @click="again">{{ $t('retry') }}</button></template>
      </div>
      <div v-if="can" class="pair"><button class="sec" :disabled="!file" :aria-disabled="busy || null" @click="savePic">{{ $t('savePic') }}</button><button class="pri" :disabled="!file" :aria-disabled="busy || null" @click="share">{{ $t('shareGo') }}</button></div>
      <template v-else><button class="pri whole" :disabled="!file" @click="savePic">{{ $t('savePic') }}</button><p class="fine">{{ $t('shareNo') }}</p></template>
    </template>
  </Sheet>
</template>
