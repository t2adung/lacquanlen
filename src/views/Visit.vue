<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { ui, go, linked } from '../store.js'; import { circle, visit } from '../services/social.js';
import GardenScene from '../components/GardenScene.vue'; import Icon from '../components/Icon.vue';
const { t, n: num } = useI18n(), id = ui.visit, panel = ref(null), got = ref(null), name = ref(circle.people.find((x) => x.id === id)?.name || '');
const ok = computed(() => got.value?.code === 'ok');
const said = computed(() => (!got.value ? t('loading') : !ok.value ? t({ closed: 'gardenShut', none: 'personGone' }[got.value.code] || 'noNet') : !got.value.bed.length ? t('visitEmpty') : t('visitLook', { n: num(got.value.bed.length) }, got.value.bed.length)));
let gone = false;
async function look() { const pressed = !!got.value; got.value = null; const r = await visit(id); if (gone) return; if (!linked()) { go('friends'); return; } got.value = r; if (r.name) name.value = r.name; await nextTick(); if (pressed && document.activeElement === document.body) panel.value?.querySelector('button').focus(); }
onMounted(look); onUnmounted(() => { gone = true; });
</script>
<template>
  <div class="garden visit">
    <div class="view"><GardenScene v-if="ok" :bed="got.bed" :over="[panel]" :label="$t('gardenOf', { x: name })" /><div v-else class="scene" />
      <div class="frame"><button class="round white" :aria-label="$t('back')" @click="go('friends')"><Icon name="back" /></button><h1>{{ name ? $t('gardenOf', { x: name }) : '' }}</h1></div>
    </div>
    <section ref="panel" class="float"><div class="gifts">
      <div aria-live="polite"><strong>{{ said }}</strong><p v-if="ok">{{ $t('visitSafe') }}</p></div>
      <button v-if="got?.code === 'net'" class="pri" data-main @click="look">{{ $t('retry') }}</button>
      <button v-else class="sec" data-main @click="go('friends')">{{ $t('back') }}</button>
    </div></section>
  </div>
</template>
