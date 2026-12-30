<script setup>
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { ui, go, linked } from '../store.js'; import { circle, give, giftSay, visit } from '../services/social.js';
import FriendScene from '../components/FriendScene.vue'; import Icon from '../components/Icon.vue'; import Seed from '../components/Seed.vue';
const { t } = useI18n(), id = ui.visit, panel = ref(null), got = ref(null), busy = ref(false), line = shallowRef(null);
const p = computed(() => circle.people.find((x) => x.id === id)), given = computed(() => !!p.value?.given_today), name = ref(p.value?.name || '');
const ok = computed(() => got.value?.code === 'ok');
const said = computed(() => line.value?.() || (!got.value ? t('loading') : !ok.value ? t({ closed: 'gardenShut', none: 'personGone' }[got.value.code] || 'noNet') : !got.value.bed.length ? t('visitEmpty') : t(given.value ? 'visitGave' : 'visitAsk')));
let gone = false;
async function look() { got.value = null; const r = await visit(id); if (gone) return; if (!linked()) { go('friends'); return; } got.value = r; if (r.name) name.value = r.name; }
async function gift() { if (busy.value) return; busy.value = true; const r = await give(id); busy.value = false; if (!gone && linked()) line.value = r.code === 'ok' ? null : giftSay(t, r, name.value); }
onMounted(look); onUnmounted(() => { gone = true; });
</script>
<template>
  <div class="garden visit">
    <div class="view"><FriendScene v-if="ok" :bed="got.bed" :over="[panel]" :label="$t('gardenOf', { x: name })" /><div v-else class="scene" />
      <div class="frame"><button class="round white" :aria-label="$t('back')" @click="go('friends')"><Icon name="back" /></button><h1>{{ name ? $t('gardenOf', { x: name }) : '' }}</h1></div>
    </div>
    <section ref="panel" class="float"><div class="gifts">
      <div aria-live="polite"><strong>{{ said }}</strong><p v-if="ok">{{ $t('visitSafe') }}</p></div>
      <button v-if="ok" class="pri" data-main :disabled="busy || given" @click="gift">{{ $t(given ? 'visitGiven' : 'visitGive') }}<Seed /></button>
      <button v-else-if="got?.code === 'net'" class="pri" @click="look">{{ $t('retry') }}</button>
      <button v-else class="sec" @click="go('friends')">{{ $t('back') }}</button>
    </div></section>
  </div>
</template>
