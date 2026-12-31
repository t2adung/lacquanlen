<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, toast } from '../store.js'; import { lang } from '../i18n/index.js'; import { canSpeak, listen, staysHere } from '../services/voice.js';
import Icon from './Icon.vue'; import Sheet from './Sheet.vue';
// local: only where the sound never leaves the device; otherwise there is no button at all.
const props = defineProps({ max: Number, local: Boolean }), words = defineModel({ type: String });
const { t } = useI18n(), here = ref(false), on = ref(false), ask = ref(false);
let stop = null, turn = 0;
async function look() { const me = ++turn; const ok = canSpeak && await staysHere(lang.value); if (me === turn) here.value = ok; }
onMounted(look); watch(lang, () => { quit(); look(); });
function quit() { const f = stop; stop = null; on.value = false; f?.(); }
onUnmounted(() => { turn += 1; quit(); });
function start() {
  let mine = null;
  const live = () => mine && stop === mine; // words that arrive after leaving or stopping are dropped
  try {
    mine = listen({ lang: lang.value, local: here.value, say: {
      text: (x) => { if (live()) words.value = x.slice(0, props.max); },
      end: (why) => { if (!live()) return; stop = null; on.value = false; if (why && why !== 'aborted') toast(t(why === 'no-speech' ? 'micNone' : ['not-allowed', 'service-not-allowed', 'audio-capture'].includes(why) ? 'micOff' : 'micFail')); },
    } });
    stop = mine; on.value = true;
  } catch { toast(t('micFail')); }
}
function press() { if (on.value) quit(); else if (here.value || store.voice) start(); else ask.value = true; }
function agree() { ask.value = false; store.voice = true; start(); }
</script>
<template>
  <button v-if="canSpeak && (here || !local)" class="mic" type="button" :class="{ on }" :aria-pressed="on" :aria-label="$t(on ? 'micStop' : 'mic')" @click="press"><Icon name="mic" /></button>
  <Teleport to="body"><Sheet v-if="ask" center :label="$t('micTitle')" @close="ask = false"><h2>{{ $t('micTitle') }}</h2><p>{{ $t('micText') }}</p><div class="pair"><button class="sec" type="button" @click="ask = false">{{ $t('later') }}</button><button class="pri" type="button" @click="agree">{{ $t('micGo') }}</button></div></Sheet></Teleport>
</template>
